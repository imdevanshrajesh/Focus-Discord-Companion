import { describe, expect, it } from "vitest";
import { BetterDiscordAdapter } from "./adapters/betterDiscord";
import { VencordAdapter } from "./adapters/vencord";
import { formatCss } from "./cssFormat";
import { fallbackNameFromFile, parseModHeader, sanitizeModFileName } from "./headerParser";
import { isModConfigError } from "./jsonMerge";
import type { ModFileEntry, ModFsBridge, ModReadResult } from "./types";

class MemoryFsBridge implements ModFsBridge {
  files = new Map<string, string>();
  backups = new Map<string, string>();
  backupWrites: string[] = [];

  private key(rootDir: string, relPath: string): string {
    return `${rootDir}/${relPath}`;
  }

  async listDir(rootDir: string, relDir: string, suffix: string): Promise<ModFileEntry[]> {
    const prefix = `${rootDir}/${relDir}/`;
    const entries: ModFileEntry[] = [];
    for (const [k, content] of this.files.entries()) {
      if (!k.startsWith(prefix)) continue;
      const fileName = k.slice(prefix.length);
      if (fileName.includes("/")) continue;
      if (suffix && !fileName.toLowerCase().endsWith(suffix.toLowerCase())) continue;
      entries.push({
        fileName,
        fullPath: k,
        content,
        modifiedMs: 1000,
        sizeBytes: content.length,
      });
    }
    return entries.sort((a, b) => a.fileName.localeCompare(b.fileName));
  }

  async readText(rootDir: string, relPath: string): Promise<ModReadResult> {
    const k = this.key(rootDir, relPath);
    const content = this.files.get(k);
    return {
      exists: content !== undefined,
      content: content ?? "",
      hasBackup: this.backups.has(k),
      fullPath: k,
    };
  }

  async writeText(
    rootDir: string,
    relPath: string,
    content: string,
    createBackup: boolean,
  ): Promise<void> {
    const k = this.key(rootDir, relPath);
    if (createBackup && this.files.has(k)) {
      this.backups.set(k, this.files.get(k)!);
      this.backupWrites.push(k);
    }
    this.files.set(k, content);
  }

  async deleteFile(rootDir: string, relPath: string): Promise<void> {
    this.files.delete(this.key(rootDir, relPath));
  }

  async restoreBackup(rootDir: string, relPath: string): Promise<void> {
    const k = this.key(rootDir, relPath);
    const bak = this.backups.get(k);
    if (bak === undefined) throw new Error("NOT_FOUND: no backup");
    this.files.set(k, bak);
  }
}

describe("headerParser", () => {
  it("parses JSDoc metadata block from theme/plugin headers", () => {
    const css = `/**
 * @name Midnight AMOLED
 * @author Refact0r
 * @version 2.1.0
 * @description Pure black Discord theme for OLED displays.
 */
:root { --bg: #000; }`;
    const meta = parseModHeader(css);
    expect(meta).toEqual({
      name: "Midnight AMOLED",
      author: "Refact0r",
      version: "2.1.0",
      description: "Pure black Discord theme for OLED displays.",
    });
  });

  it("handles missing headers and sanitizes filenames", () => {
    expect(parseModHeader(":root { color: red; }")).toEqual({});
    expect(fallbackNameFromFile("amoled-cord.theme.css")).toBe("amoled-cord");
    expect(sanitizeModFileName("../../evil/my theme.css", ".theme.css")).toBe(
      "my theme.theme.css",
    );
  });
});

describe("VencordAdapter", () => {
  it("preserves unknown settings keys and plugin sub-settings while creating .bak", async () => {
    const fs = new MemoryFsBridge();
    const root = "/home/user/.config/Vencord";
    fs.files.set(
      `${root}/settings/settings.json`,
      JSON.stringify({
        useQuickCss: true,
        autoUpdate: true,
        cloud: { authenticated: true, url: "https://api.vencord.dev/" },
        enabledThemes: ["amoled-cord.theme.css"],
        themeLinks: ["https://example.com/remote.css"],
        plugins: {
          FakeNitro: { enabled: true, emojiSize: 48, transformEmojis: true },
          ClearURLs: { enabled: false },
        },
      }),
    );
    fs.files.set(
      `${root}/themes/amoled-cord.theme.css`,
      `/**\n * @name AMOLED Cord\n * @author LuckFire\n * @version 1.0\n */\nbody {}`,
    );

    const vc = new VencordAdapter(root, fs);
    const themes = await vc.listThemes();
    expect(themes).toHaveLength(2);
    expect(themes[0]).toMatchObject({
      id: "amoled-cord.theme.css",
      name: "AMOLED Cord",
      enabled: true,
      source: "local",
    });
    expect(themes[1]).toMatchObject({
      id: "https://example.com/remote.css",
      source: "remote",
      enabled: true,
    });

    await vc.setPluginEnabled("FakeNitro", false);
    const updated = JSON.parse(fs.files.get(`${root}/settings/settings.json`)!);
    expect(updated.useQuickCss).toBe(true);
    expect(updated.cloud).toEqual({ authenticated: true, url: "https://api.vencord.dev/" });
    expect(updated.plugins.FakeNitro).toEqual({
      enabled: false,
      emojiSize: 48,
      transformEmojis: true,
    });
    expect(fs.backupWrites).toContain(`${root}/settings/settings.json`);
  });

  it("throws MALFORMED_JSON without wiping corrupted settings and allows .bak restore", async () => {
    const fs = new MemoryFsBridge();
    const root = "/vc";
    fs.files.set(`${root}/settings/settings.json`, "{ broken json");
    fs.backups.set(`${root}/settings/settings.json`, JSON.stringify({ enabledThemes: [] }));

    const vc = new VencordAdapter(root, fs);
    try {
      await vc.listThemes();
      expect.unreachable("Should have thrown ModConfigError");
    } catch (err) {
      expect(isModConfigError(err)).toBe(true);
      if (isModConfigError(err)) {
        expect(err.code).toBe("MALFORMED_JSON");
        expect(err.hasBackup).toBe(true);
      }
    }

    await vc.restoreBackup("settings");
    expect(await vc.listThemes()).toEqual([]);
  });
});

describe("BetterDiscordAdapter", () => {
  it("manages themes, plugins, and custom.css per channel while preserving unknown keys", async () => {
    const fs = new MemoryFsBridge();
    const root = "/home/user/.config/BetterDiscord";
    fs.files.set(
      `${root}/themes/Glass.theme.css`,
      `/**\n * @name Glass Theme\n * @author Deva\n */\n.app {}`,
    );
    fs.files.set(
      `${root}/plugins/SpotifyControls.plugin.js`,
      `/**\n * @name SpotifyControls\n * @version 1.4.2\n * @description Control Spotify\n */`,
    );
    fs.files.set(
      `${root}/data/canary/themes.json`,
      JSON.stringify({ "Glass Theme": false, UnknownTheme: true }),
    );
    fs.files.set(
      `${root}/data/canary/plugins.json`,
      JSON.stringify({ SpotifyControls: true }),
    );

    const bd = new BetterDiscordAdapter(root, "canary", fs);
    const themes = await bd.listThemes();
    expect(themes[0]).toMatchObject({ name: "Glass Theme", enabled: false });

    await bd.setThemeEnabled("Glass.theme.css", true);
    const themesJson = JSON.parse(fs.files.get(`${root}/data/canary/themes.json`)!);
    expect(themesJson).toEqual({ "Glass Theme": true, UnknownTheme: true });

    const plugins = await bd.listPlugins();
    expect(plugins[0]).toMatchObject({ name: "SpotifyControls", enabled: true, removable: true });

    await bd.writeCustomCss(".chat { opacity: 0.9; }");
    expect(await bd.readCustomCss()).toBe(".chat { opacity: 0.9; }");
  });
});

describe("formatCss", () => {
  it("formats minified CSS cleanly while keeping comments", () => {
    const out = formatCss("/* Custom */ .a{color:red;background:blue;}");
    expect(out).toContain("/* Custom */");
    expect(out).toContain(".a {");
    expect(out).toContain("  color:red;");
    expect(out).toContain("}");
  });
});
