import type { DiscordChannel } from "../types";

export type ClientModId = "vencord" | "betterdiscord";
export type ModTargetMode = ClientModId | "sync";
export type ModInstallStatus = "installed" | "partial" | "not_found";
export type ModConfigFileKind = "settings" | "themes" | "plugins";

export interface ModFolderPaths {
  rootDir: string;
  themesDir: string;
  pluginsDir?: string;
  settingsPath?: string;
  themesStatePath?: string;
  pluginsStatePath?: string;
  customCssPath: string;
}

export interface ModDetectionResult {
  mod: ClientModId;
  status: ModInstallStatus;
  detectedPath: string | null;
  effectivePath: string | null;
  isOverridden: boolean;
  availableChannels?: DiscordChannel[];
  issues: string[];
}

export interface AllModsDetection {
  vencord: ModDetectionResult;
  betterdiscord: ModDetectionResult;
}

export interface ThemeMeta {
  /** Filename (e.g. "amoled-cord.theme.css") for local themes, or URL for Vencord remote themeLinks. */
  id: string;
  mod: ClientModId;
  source: "local" | "remote";
  fileName?: string;
  filePath?: string;
  remoteUrl?: string;
  /** Key used in BetterDiscord's themes.json (usually @name, falling back to stem). */
  stateKey?: string;
  name: string;
  author?: string;
  version?: string;
  description?: string;
  enabled: boolean;
}

export interface PluginMeta {
  /** Plugin key in Vencord settings.json, or @name/stem for BetterDiscord. */
  id: string;
  mod: ClientModId;
  name: string;
  author?: string;
  version?: string;
  description?: string;
  fileName?: string;
  filePath?: string;
  enabled: boolean;
  removable: boolean;
  requiresRestart: boolean;
}

export type ModErrorCode =
  | "MALFORMED_JSON"
  | "LOCKED_FILE"
  | "PERMISSION_DENIED"
  | "NOT_FOUND"
  | "IO_ERROR";

export class ModConfigError extends Error {
  readonly code: ModErrorCode;
  readonly filePath: string;
  readonly configKind?: ModConfigFileKind;
  readonly hasBackup: boolean;

  constructor(opts: {
    code: ModErrorCode;
    filePath: string;
    message: string;
    configKind?: ModConfigFileKind;
    hasBackup?: boolean;
  }) {
    super(opts.message);
    this.name = "ModConfigError";
    this.code = opts.code;
    this.filePath = opts.filePath;
    this.configKind = opts.configKind;
    this.hasBackup = Boolean(opts.hasBackup);
  }
}

export interface ModFileEntry {
  fileName: string;
  fullPath: string;
  content: string;
  modifiedMs: number;
  sizeBytes: number;
}

export interface ModReadResult {
  exists: boolean;
  content: string;
  hasBackup: boolean;
  fullPath: string;
}

export interface ModFsBridge {
  listDir(rootDir: string, relDir: string, suffix: string): Promise<ModFileEntry[]>;
  readText(rootDir: string, relPath: string): Promise<ModReadResult>;
  writeText(
    rootDir: string,
    relPath: string,
    content: string,
    createBackup: boolean,
  ): Promise<void>;
  deleteFile(rootDir: string, relPath: string): Promise<void>;
  restoreBackup(rootDir: string, relPath: string): Promise<void>;
}

export interface ClientModAdapter {
  readonly id: ClientModId;
  readonly displayName: string;
  readonly installerUrl: string;
  readonly rootDir: string;

  getFolderPaths(): ModFolderPaths;

  // Themes
  listThemes(): Promise<ThemeMeta[]>;
  setThemeEnabled(themeId: string, enabled: boolean): Promise<void>;
  importThemeFile(fileName: string, cssContent: string): Promise<ThemeMeta>;
  deleteTheme(themeId: string): Promise<void>;
  addThemeLink?(url: string): Promise<ThemeMeta>;
  removeThemeLink?(url: string): Promise<void>;

  // Plugins
  listPlugins(): Promise<PluginMeta[]>;
  setPluginEnabled(pluginId: string, enabled: boolean): Promise<void>;
  importPluginFile?(fileName: string, jsContent: string): Promise<PluginMeta>;
  deletePlugin?(pluginId: string): Promise<void>;

  // Custom CSS
  readCustomCss(): Promise<string>;
  writeCustomCss(css: string): Promise<void>;

  // Backup recovery
  hasBackup(kind: ModConfigFileKind): Promise<boolean>;
  restoreBackup(kind: ModConfigFileKind): Promise<void>;
}
