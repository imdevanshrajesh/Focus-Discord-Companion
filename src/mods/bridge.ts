import { invoke } from "@tauri-apps/api/core";
import type { DiscordChannel } from "../types";
import {
  ModConfigError,
  type AllModsDetection,
  type ModErrorCode,
  type ModFileEntry,
  type ModFsBridge,
  type ModReadResult,
} from "./types";

const KNOWN_CODES: ModErrorCode[] = [
  "MALFORMED_JSON",
  "LOCKED_FILE",
  "PERMISSION_DENIED",
  "NOT_FOUND",
  "IO_ERROR",
];

export function parseBridgeError(err: unknown, fallbackPath = ""): ModConfigError {
  if (err instanceof ModConfigError) return err;
  const raw = err instanceof Error ? err.message : String(err);
  for (const code of KNOWN_CODES) {
    if (raw.startsWith(`${code}:`)) {
      return new ModConfigError({
        code,
        filePath: fallbackPath,
        message: raw.slice(code.length + 1).trim(),
      });
    }
  }
  return new ModConfigError({
    code: "IO_ERROR",
    filePath: fallbackPath,
    message: raw,
  });
}

export async function detectClientMods(params: {
  vencordOverride?: string;
  betterdiscordOverride?: string;
  bdChannel?: DiscordChannel;
}): Promise<AllModsDetection> {
  return invoke<AllModsDetection>("detect_client_mods", {
    vencordOverride: params.vencordOverride || null,
    betterdiscordOverride: params.betterdiscordOverride || null,
    bdChannel: params.bdChannel || "stable",
  });
}

export async function openModFolder(path: string): Promise<void> {
  try {
    await invoke("mod_open_folder", { path });
  } catch (err) {
    throw parseBridgeError(err, path);
  }
}

export async function restartDiscord(channel: DiscordChannel = "stable"): Promise<string> {
  try {
    return await invoke<string>("mod_restart_discord", { channel });
  } catch (err) {
    throw parseBridgeError(err);
  }
}

export const tauriModFsBridge: ModFsBridge = {
  async listDir(rootDir, relDir, suffix): Promise<ModFileEntry[]> {
    try {
      return await invoke<ModFileEntry[]>("mod_list_dir", {
        rootDir,
        relDir,
        suffix,
      });
    } catch (err) {
      throw parseBridgeError(err, `${rootDir}/${relDir}`);
    }
  },

  async readText(rootDir, relPath): Promise<ModReadResult> {
    try {
      return await invoke<ModReadResult>("mod_read_text", {
        rootDir,
        relPath,
      });
    } catch (err) {
      throw parseBridgeError(err, `${rootDir}/${relPath}`);
    }
  },

  async writeText(rootDir, relPath, content, createBackup): Promise<void> {
    try {
      await invoke("mod_write_text", {
        rootDir,
        relPath,
        content,
        createBackup,
      });
    } catch (err) {
      throw parseBridgeError(err, `${rootDir}/${relPath}`);
    }
  },

  async deleteFile(rootDir, relPath): Promise<void> {
    try {
      await invoke("mod_delete_file", { rootDir, relPath });
    } catch (err) {
      throw parseBridgeError(err, `${rootDir}/${relPath}`);
    }
  },

  async restoreBackup(rootDir, relPath): Promise<void> {
    try {
      await invoke("mod_restore_backup", { rootDir, relPath });
    } catch (err) {
      throw parseBridgeError(err, `${rootDir}/${relPath}`);
    }
  },
};
