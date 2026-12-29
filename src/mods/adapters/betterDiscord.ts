import type { DiscordChannel } from "../../types";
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

const THEMES_DIR_REL = "themes";
const PLUGINS_DIR_REL = "plugins";

export const BETTERDISCORD_INSTALLER_URL = "https://betterdiscord.app/";

function joinPath(root: string, rel: string): string {
  const sep = root.includes("\\") ? "\\" : "/";
  const cleanRoot = root.replace(/[/\\]+$/, "");
  return `${cleanRoot}${sep}${rel.replace(/\//g, sep)}`;
}

export class BetterDiscordAdapter implements ClientModAdapter {
  readonly id = "betterdiscord" as const;
  readonly displayName = "BetterDiscord";
  readonly installerUrl = BETTERDISCORD_INSTALLER_URL;
  readonly rootDir: string;
  readonly channel: DiscordChannel;
  private readonly fs: ModFsBridge;

  constructor(
    rootDir: string,
    channel: DiscordChannel = "stable",
    fs: ModFsBridge = tauriModFsBridge,
  ) {
    this.rootDir = rootDir;
    this.channel = channel;
    this.fs = fs;
  }

  private get themesJsonRel(): string {
    return `data/${this.channel}/themes.json`;
  }

  private get pluginsJsonRel(): string {
    return `data/${this.channel}/plugins.json`;
  }

  private get customCssRel(): string {
    return `data/${this.channel}/custom.css`;
  }

  getFolderPaths(): ModFolderPaths {
    return {
      rootDir: this.rootDir,
      themesDir: joinPath(this.rootDir, THEMES_DIR_REL),
      pluginsDir: joinPath(this.rootDir, PLUGINS_DIR_REL),
      themesStatePath: joinPath(this.rootDir, this.themesJsonRel),
      pluginsStatePath: joinPath(this.rootDir, this.pluginsJsonRel),
      customCssPath: joinPath(this.rootDir, this.customCssRel),
    };
  }

  private async readStateMap(
    relPath: string,
    kind: "themes" | "plugins",
  ): Promise<JsonRecord> {
    const res = await this.fs.readText(this.rootDir, relPath);
    if (!res.exists) return {};
    return parseJsonObjectSafe(res.content, res.fullPath, kind, res.hasBackup);
  }

  private async mutateStateMap(
    relPath: string,
    kind: "themes" | "plugins",
    mutator: (draft: JsonRecord) => void,
  ): Promise<void> {
    const existing = await this.readStateMap(relPath, kind);
    const nextJson = updateJsonPreservingKeys(existing, mutator);
    await this.fs.writeText(this.rootDir, relPath, nextJson, true);
  }

  async listThemes(): Promise<ThemeMeta[]> {
    const [files, stateMap] = await Promise.all([
      this.fs.listDir(this.rootDir, THEMES_DIR_REL, ".theme.css"),
      this.readStateMap(this.themesJsonRel, "themes"),
    ]);

    return files.map((file) => {
      const header = parseModHeader(file.content);
      const stem = fallbackNameFromFile(file.fileName);
      const name = header.name || stem;
      // BetterDiscord keys themes.json by @name (or fallback stem)
      const stateKey =
        name in stateMap ? name : stem in stateMap ? stem : name;
      const enabled = Boolean(stateMap[stateKey]);

      return {
        id: file.fileName,
        mod: "betterdiscord",
        source: "local",
        fileName: file.fileName,
        filePath: file.fullPath,
        stateKey,
        name,
        author: header.author,
        version: header.version,
        description: header.description,
        enabled,
      };
    });
  }

  async setThemeEnabled(themeId: string, enabled: boolean): Promise<void> {
    const themes = await this.listThemes();
    const match = themes.find((t) => t.id === themeId || t.stateKey === themeId);
    const stateKey = match?.stateKey || fallbackNameFromFile(themeId);

    await this.mutateStateMap(this.themesJsonRel, "themes", (draft) => {
      draft[stateKey] = enabled;
    });
  }

  async importThemeFile(fileName: string, cssContent: string): Promise<ThemeMeta> {
    const safeName = sanitizeModFileName(fileName, ".theme.css");
    await this.fs.writeText(this.rootDir, `${THEMES_DIR_REL}/${safeName}`, cssContent, false);
    const header = parseModHeader(cssContent);
    const name = header.name || fallbackNameFromFile(safeName);
    return {
      id: safeName,
      mod: "betterdiscord",
      source: "local",
      fileName: safeName,
      filePath: joinPath(this.rootDir, `${THEMES_DIR_REL}/${safeName}`),
      stateKey: name,
      name,
      author: header.author,
      version: header.version,
      description: header.description,
      enabled: false,
    };
  }

  async deleteTheme(themeId: string): Promise<void> {
    const themes = await this.listThemes();
    const match = themes.find((t) => t.id === themeId);
    await this.fs.deleteFile(this.rootDir, `${THEMES_DIR_REL}/${themeId}`);
    if (match?.stateKey) {
      const key = match.stateKey;
      await this.mutateStateMap(this.themesJsonRel, "themes", (draft) => {
        delete draft[key];
      });
    }
  }

  async listPlugins(): Promise<PluginMeta[]> {
    const [files, stateMap] = await Promise.all([
      this.fs.listDir(this.rootDir, PLUGINS_DIR_REL, ".plugin.js"),
      this.readStateMap(this.pluginsJsonRel, "plugins"),
    ]);

    return files.map((file) => {
      const header = parseModHeader(file.content);
      const stem = fallbackNameFromFile(file.fileName);
      const name = header.name || stem;
      const stateKey = name in stateMap ? name : stem in stateMap ? stem : name;

      return {
        id: file.fileName,
        mod: "betterdiscord",
        name,
        author: header.author,
        version: header.version,
        description: header.description,
        fileName: file.fileName,
        filePath: file.fullPath,
        enabled: Boolean(stateMap[stateKey]),
        removable: true,
        requiresRestart: false,
      };
    });
  }

  async setPluginEnabled(pluginId: string, enabled: boolean): Promise<void> {
    const plugins = await this.listPlugins();
    const match = plugins.find((p) => p.id === pluginId || p.name === pluginId);
    const stateKey = match?.name || fallbackNameFromFile(pluginId);

    await this.mutateStateMap(this.pluginsJsonRel, "plugins", (draft) => {
      draft[stateKey] = enabled;
    });
  }

  async importPluginFile(fileName: string, jsContent: string): Promise<PluginMeta> {
    const safeName = sanitizeModFileName(fileName, ".plugin.js");
    await this.fs.writeText(this.rootDir, `${PLUGINS_DIR_REL}/${safeName}`, jsContent, false);
    const header = parseModHeader(jsContent);
    const name = header.name || fallbackNameFromFile(safeName);
    return {
      id: safeName,
      mod: "betterdiscord",
      name,
      author: header.author,
      version: header.version,
      description: header.description,
      fileName: safeName,
      filePath: joinPath(this.rootDir, `${PLUGINS_DIR_REL}/${safeName}`),
      enabled: false,
      removable: true,
      requiresRestart: false,
    };
  }

  async deletePlugin(pluginId: string): Promise<void> {
    const plugins = await this.listPlugins();
    const match = plugins.find((p) => p.id === pluginId);
    await this.fs.deleteFile(this.rootDir, `${PLUGINS_DIR_REL}/${pluginId}`);
    if (match?.name) {
      const key = match.name;
      await this.mutateStateMap(this.pluginsJsonRel, "plugins", (draft) => {
        delete draft[key];
      });
    }
  }

  async readCustomCss(): Promise<string> {
    const res = await this.fs.readText(this.rootDir, this.customCssRel);
    return res.exists ? res.content : "";
  }

  async writeCustomCss(css: string): Promise<void> {
    await this.fs.writeText(this.rootDir, this.customCssRel, css, false);
  }

  private relForKind(kind: ModConfigFileKind): string {
    return kind === "plugins" ? this.pluginsJsonRel : this.themesJsonRel;
  }

  async hasBackup(kind: ModConfigFileKind): Promise<boolean> {
    const res = await this.fs.readText(this.rootDir, this.relForKind(kind));
    return res.hasBackup;
  }

  async restoreBackup(kind: ModConfigFileKind): Promise<void> {
    await this.fs.restoreBackup(this.rootDir, this.relForKind(kind));
  }
}
