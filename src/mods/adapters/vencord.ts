import { tauriModFsBridge } from "../bridge";
import { fallbackNameFromFile, parseModHeader, sanitizeModFileName } from "../headerParser";
import {
  parseJsonObjectSafe,
  updateJsonPreservingKeys,
  type JsonRecord,
} from "../jsonMerge";
import type {
  ClientModAdapter,
  ModConfigFileKind,
  ModFolderPaths,
  ModFsBridge,
  PluginMeta,
  ThemeMeta,
} from "../types";

const SETTINGS_REL = "settings/settings.json";
const QUICK_CSS_REL = "settings/quickCss.css";
const THEMES_DIR_REL = "themes";

export const VENCORD_INSTALLER_URL = "https://vencord.dev/download/";

function joinPath(root: string, rel: string): string {
  const sep = root.includes("\\") ? "\\" : "/";
  const cleanRoot = root.replace(/[/\\]+$/, "");
  return `${cleanRoot}${sep}${rel.replace(/\//g, sep)}`;
}

function remoteThemeLabel(url: string): string {
  try {
    const parsed = new URL(url);
    const tail = parsed.pathname.split("/").filter(Boolean).pop();
    if (tail) return fallbackNameFromFile(decodeURIComponent(tail));
    return parsed.hostname;
  } catch {
    return url;
  }
}

export class VencordAdapter implements ClientModAdapter {
  readonly id = "vencord" as const;
  readonly displayName = "Vencord";
  readonly installerUrl = VENCORD_INSTALLER_URL;
  readonly rootDir: string;
  private readonly fs: ModFsBridge;

  constructor(rootDir: string, fs: ModFsBridge = tauriModFsBridge) {
    this.rootDir = rootDir;
    this.fs = fs;
  }

  getFolderPaths(): ModFolderPaths {
    return {
      rootDir: this.rootDir,
      themesDir: joinPath(this.rootDir, THEMES_DIR_REL),
      settingsPath: joinPath(this.rootDir, SETTINGS_REL),
      customCssPath: joinPath(this.rootDir, QUICK_CSS_REL),
    };
  }

  private async readSettings(): Promise<JsonRecord> {
    const res = await this.fs.readText(this.rootDir, SETTINGS_REL);
    if (!res.exists) return {};
    return parseJsonObjectSafe(res.content, res.fullPath, "settings", res.hasBackup);
  }

  private async mutateSettings(mutator: (draft: JsonRecord) => void): Promise<void> {
    const existing = await this.readSettings();
    const nextJson = updateJsonPreservingKeys(existing, mutator);
    // Atomic write with .bak backup enabled for JSON config files.
    await this.fs.writeText(this.rootDir, SETTINGS_REL, nextJson, true);
  }

  async listThemes(): Promise<ThemeMeta[]> {
    const [files, settings] = await Promise.all([
      this.fs.listDir(this.rootDir, THEMES_DIR_REL, ".theme.css"),
      this.readSettings(),
    ]);

    const enabledThemes = new Set<string>(
      Array.isArray(settings.enabledThemes)
        ? settings.enabledThemes.filter((x): x is string => typeof x === "string")
        : [],
    );

    const localThemes: ThemeMeta[] = files.map((file) => {
      const header = parseModHeader(file.content);
      return {
        id: file.fileName,
        mod: "vencord",
        source: "local",
        fileName: file.fileName,
        filePath: file.fullPath,
        name: header.name || fallbackNameFromFile(file.fileName),
        author: header.author,
        version: header.version,
        description: header.description,
        enabled: enabledThemes.has(file.fileName),
      };
    });

    const themeLinks: ThemeMeta[] = Array.isArray(settings.themeLinks)
      ? settings.themeLinks
          .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
          .map((url) => ({
            id: url,
            mod: "vencord",
            source: "remote",
            remoteUrl: url,
            name: remoteThemeLabel(url),
            description: url,
            enabled: true,
          }))
      : [];

    return [...localThemes, ...themeLinks];
  }

  async setThemeEnabled(themeId: string, enabled: boolean): Promise<void> {
    await this.mutateSettings((draft) => {
      const current = Array.isArray(draft.enabledThemes)
        ? draft.enabledThemes.filter((x): x is string => typeof x === "string")
        : [];
      const set = new Set(current);
      if (enabled) set.add(themeId);
      else set.delete(themeId);
      draft.enabledThemes = Array.from(set);
    });
  }

  async importThemeFile(fileName: string, cssContent: string): Promise<ThemeMeta> {
    const safeName = sanitizeModFileName(fileName, ".theme.css");
    await this.fs.writeText(this.rootDir, `${THEMES_DIR_REL}/${safeName}`, cssContent, false);
    const header = parseModHeader(cssContent);
    return {
      id: safeName,
      mod: "vencord",
      source: "local",
      fileName: safeName,
      filePath: joinPath(this.rootDir, `${THEMES_DIR_REL}/${safeName}`),
      name: header.name || fallbackNameFromFile(safeName),
      author: header.author,
      version: header.version,
      description: header.description,
      enabled: false,
    };
  }

  async deleteTheme(themeId: string): Promise<void> {
    if (/^https?:\/\//i.test(themeId)) {
      await this.removeThemeLink(themeId);
      return;
    }
    await this.fs.deleteFile(this.rootDir, `${THEMES_DIR_REL}/${themeId}`);
    await this.mutateSettings((draft) => {
      if (Array.isArray(draft.enabledThemes)) {
        draft.enabledThemes = draft.enabledThemes.filter((x) => x !== themeId);
      }
    });
  }

  async addThemeLink(rawUrl: string): Promise<ThemeMeta> {
    const url = rawUrl.trim();
    if (!/^https?:\/\/.+/i.test(url)) {
      throw new Error("Theme URL must start with https:// or http://.");
    }
    await this.mutateSettings((draft) => {
      const current = Array.isArray(draft.themeLinks)
        ? draft.themeLinks.filter((x): x is string => typeof x === "string")
        : [];
      if (!current.includes(url)) {
        current.push(url);
      }
      draft.themeLinks = current;
    });
    return {
      id: url,
      mod: "vencord",
      source: "remote",
      remoteUrl: url,
      name: remoteThemeLabel(url),
      description: url,
      enabled: true,
    };
  }

  async removeThemeLink(url: string): Promise<void> {
    await this.mutateSettings((draft) => {
      if (Array.isArray(draft.themeLinks)) {
        draft.themeLinks = draft.themeLinks.filter((x) => x !== url);
      }
    });
  }

  async listPlugins(): Promise<PluginMeta[]> {
    const settings = await this.readSettings();
    const pluginsRaw = settings.plugins;
    if (!pluginsRaw || typeof pluginsRaw !== "object" || Array.isArray(pluginsRaw)) {
      return [];
    }

    const entries = Object.entries(pluginsRaw as Record<string, unknown>);
    const plugins: PluginMeta[] = [];

    for (const [key, value] of entries) {
      if (!value || typeof value !== "object" || Array.isArray(value)) continue;
      const obj = value as Record<string, unknown>;
      plugins.push({
        id: key,
        mod: "vencord",
        name: key,
        enabled: Boolean(obj.enabled),
        removable: false,
        requiresRestart: true,
      });
    }

    plugins.sort((a, b) => a.name.localeCompare(b.name));
    return plugins;
  }

  async setPluginEnabled(pluginId: string, enabled: boolean): Promise<void> {
    await this.mutateSettings((draft) => {
      const plugins =
        draft.plugins && typeof draft.plugins === "object" && !Array.isArray(draft.plugins)
          ? (draft.plugins as Record<string, unknown>)
          : {};
      const existing =
        plugins[pluginId] && typeof plugins[pluginId] === "object" && !Array.isArray(plugins[pluginId])
          ? (plugins[pluginId] as Record<string, unknown>)
          : {};
      // Preserve all other plugin-specific config keys!
      plugins[pluginId] = { ...existing, enabled };
      draft.plugins = plugins;
    });
  }

  async readCustomCss(): Promise<string> {
    const res = await this.fs.readText(this.rootDir, QUICK_CSS_REL);
    return res.exists ? res.content : "";
  }

  async writeCustomCss(css: string): Promise<void> {
    await this.fs.writeText(this.rootDir, QUICK_CSS_REL, css, false);
  }

  async hasBackup(_kind: ModConfigFileKind): Promise<boolean> {
    const res = await this.fs.readText(this.rootDir, SETTINGS_REL);
    return res.hasBackup;
  }

  async restoreBackup(_kind: ModConfigFileKind): Promise<void> {
    await this.fs.restoreBackup(this.rootDir, SETTINGS_REL);
  }
}
