import type { ModFsBridge, ThemeMeta } from "../types";
import { tauriModFsBridge } from "../bridge";
import { BetterDiscordAdapter } from "./betterDiscord";
import { VencordAdapter } from "./vencord";

export interface SyncedThemeItem {
  fileName: string;
  name: string;
  author?: string;
  version?: string;
  description?: string;
  inVencord: boolean;
  inBetterDiscord: boolean;
  enabledVencord: boolean;
  enabledBetterDiscord: boolean;
}

export async function listSyncedThemes(
  vencord: VencordAdapter | null,
  bd: BetterDiscordAdapter | null,
): Promise<SyncedThemeItem[]> {
  const [vcThemes, bdThemes] = await Promise.all([
    vencord ? vencord.listThemes().then((t) => t.filter((x) => x.source === "local")) : Promise.resolve<ThemeMeta[]>([]),
    bd ? bd.listThemes() : Promise.resolve<ThemeMeta[]>([]),
  ]);

  const map = new Map<string, SyncedThemeItem>();

  for (const t of vcThemes) {
    const fn = t.fileName || t.id;
    map.set(fn, {
      fileName: fn,
      name: t.name,
      author: t.author,
      version: t.version,
      description: t.description,
      inVencord: true,
      inBetterDiscord: false,
      enabledVencord: t.enabled,
      enabledBetterDiscord: false,
    });
  }

  for (const t of bdThemes) {
    const fn = t.fileName || t.id;
    const existing = map.get(fn);
    if (existing) {
      existing.inBetterDiscord = true;
      existing.enabledBetterDiscord = t.enabled;
      existing.name = existing.name || t.name;
      existing.author = existing.author || t.author;
      existing.version = existing.version || t.version;
      existing.description = existing.description || t.description;
    } else {
      map.set(fn, {
        fileName: fn,
        name: t.name,
        author: t.author,
        version: t.version,
        description: t.description,
        inVencord: false,
        inBetterDiscord: true,
        enabledVencord: false,
        enabledBetterDiscord: t.enabled,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export async function importThemeToBoth(
  fileName: string,
  cssContent: string,
  vencord: VencordAdapter | null,
  bd: BetterDiscordAdapter | null,
): Promise<void> {
  const ops: Promise<unknown>[] = [];
  if (vencord) ops.push(vencord.importThemeFile(fileName, cssContent));
  if (bd) ops.push(bd.importThemeFile(fileName, cssContent));
  await Promise.all(ops);
}

export async function syncThemeAcrossMods(
  item: SyncedThemeItem,
  vencord: VencordAdapter,
  bd: BetterDiscordAdapter,
  fs: ModFsBridge = tauriModFsBridge,
): Promise<void> {
  if (item.inVencord && !item.inBetterDiscord) {
    const res = await fs.readText(vencord.rootDir, `themes/${item.fileName}`);
    if (res.exists) {
      await bd.importThemeFile(item.fileName, res.content);
    }
  } else if (item.inBetterDiscord && !item.inVencord) {
    const res = await fs.readText(bd.rootDir, `themes/${item.fileName}`);
    if (res.exists) {
      await vencord.importThemeFile(item.fileName, res.content);
    }
  }
}

export async function toggleThemeInBoth(
  fileName: string,
  enabled: boolean,
  vencord: VencordAdapter | null,
  bd: BetterDiscordAdapter | null,
): Promise<void> {
  const ops: Promise<unknown>[] = [];
  if (vencord) ops.push(vencord.setThemeEnabled(fileName, enabled));
  if (bd) ops.push(bd.setThemeEnabled(fileName, enabled));
  await Promise.all(ops);
}

export async function deleteThemeFromBoth(
  fileName: string,
  vencord: VencordAdapter | null,
  bd: BetterDiscordAdapter | null,
): Promise<void> {
  const ops: Promise<unknown>[] = [];
  if (vencord) ops.push(vencord.deleteTheme(fileName).catch(() => undefined));
  if (bd) ops.push(bd.deleteTheme(fileName).catch(() => undefined));
  await Promise.all(ops);
}
