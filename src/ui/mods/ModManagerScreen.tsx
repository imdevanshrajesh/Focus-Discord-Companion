import { useCallback, useEffect, useMemo, useState } from "react";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import { openUrl } from "@tauri-apps/plugin-opener";
import {
  BETTERDISCORD_INSTALLER_URL,
  BetterDiscordAdapter,
} from "../../mods/adapters/betterDiscord";
import {
  deleteThemeFromBoth,
  importThemeToBoth,
  listSyncedThemes,
  syncThemeAcrossMods,
  toggleThemeInBoth,
  type SyncedThemeItem,
} from "../../mods/adapters/sync";
import { VENCORD_INSTALLER_URL, VencordAdapter } from "../../mods/adapters/vencord";
import { detectClientMods, openModFolder, restartDiscord } from "../../mods/bridge";
import { isModConfigError } from "../../mods/jsonMerge";
import type {
  AllModsDetection,
  ModConfigError,
  ModInstallStatus,
  ModTargetMode,
  PluginMeta,
  ThemeMeta,
} from "../../mods/types";
import { updateModOverrides, useAppState } from "../../store";
import type { DiscordChannel } from "../../types";
import { AppHeader } from "../AppHeader";
import { ExternalLinkIcon, FolderIcon, RefreshIcon } from "../Icons";
import { CustomCssTab } from "./CustomCssTab";
import { PluginsTab } from "./PluginsTab";
import { RecoveryBanner } from "./RecoveryBanner";
import { ThemesTab } from "./ThemesTab";

type SubTab = "themes" | "plugins" | "css";

const STATUS_STYLE: Record<ModInstallStatus, { dot: string; label: string }> = {
  installed: { dot: "bg-[#4ead6b]", label: "Installed" },
  partial: { dot: "bg-[#d99b26]", label: "Partial" },
  not_found: { dot: "bg-[#6e6b64]", label: "Not Found" },
};

export function ModManagerScreen() {
  const state = useAppState();
  const overrides = state.modOverrides;

  const [detection, setDetection] = useState<AllModsDetection | null>(null);
  const [target, setTarget] = useState<ModTargetMode>("vencord");
  const [targetInitialized, setTargetInitialized] = useState(false);
  const [subTab, setSubTab] = useState<SubTab>("themes");

  const [themes, setThemes] = useState<ThemeMeta[]>([]);
  const [syncedThemes, setSyncedThemes] = useState<SyncedThemeItem[]>([]);
  const [plugins, setPlugins] = useState<PluginMeta[]>([]);
  const [savedCss, setSavedCss] = useState("");
  const [cssDraft, setCssDraft] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ModConfigError | string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);

  const [showRestartConfirm, setShowRestartConfirm] = useState(false);
  const [restartChannel, setRestartChannel] = useState<DiscordChannel>("stable");
  const [restarting, setRestarting] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const refreshDetection = useCallback(async () => {
    try {
      const res = await detectClientMods({
        vencordOverride: overrides.vencord,
        betterdiscordOverride: overrides.betterdiscord,
        bdChannel: overrides.betterdiscordChannel,
      });
      setDetection(res);
      if (!targetInitialized) {
        if (res.vencord.status !== "not_found") {
          setTarget("vencord");
        } else if (res.betterdiscord.status !== "not_found") {
          setTarget("betterdiscord");
        } else {
          setTarget("vencord");
        }
        setTargetInitialized(true);
      }
      return res;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      return null;
    }
  }, [
    overrides.vencord,
    overrides.betterdiscord,
    overrides.betterdiscordChannel,
    targetInitialized,
  ]);

  const vencordAdapter = useMemo(() => {
    const dir = detection?.vencord.effectivePath;
    if (!dir || detection?.vencord.status === "not_found") return null;
    return new VencordAdapter(dir);
  }, [detection?.vencord.effectivePath, detection?.vencord.status]);

  const bdAdapter = useMemo(() => {
    const dir = detection?.betterdiscord.effectivePath;
    if (!dir || detection?.betterdiscord.status === "not_found") return null;
    return new BetterDiscordAdapter(dir, overrides.betterdiscordChannel);
  }, [
    detection?.betterdiscord.effectivePath,
    detection?.betterdiscord.status,
    overrides.betterdiscordChannel,
  ]);

  const activeAdapter =
    target === "vencord" ? vencordAdapter : target === "betterdiscord" ? bdAdapter : null;

  const loadModData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (target === "sync") {
        const list = await listSyncedThemes(vencordAdapter, bdAdapter);
        setSyncedThemes(list);
        setThemes([]);
        setPlugins([]);
      } else if (activeAdapter) {
        const [tList, pList, cssText] = await Promise.all([
          activeAdapter.listThemes(),
          activeAdapter.listPlugins(),
          activeAdapter.readCustomCss(),
        ]);
        setThemes(tList);
        setPlugins(pList);
        setSavedCss(cssText);
        setCssDraft(cssText);
      } else {
        setThemes([]);
        setPlugins([]);
        setSavedCss("");
        setCssDraft("");
      }
    } catch (err) {
      setError(isModConfigError(err) ? err : err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [target, activeAdapter, vencordAdapter, bdAdapter]);

  useEffect(() => {
    void refreshDetection();
  }, [refreshDetection]);

  useEffect(() => {
    if (!detection) return;
    void loadModData();
  }, [detection, loadModData]);

  useEffect(() => {
    if (target === "sync" && subTab !== "themes") {
      setSubTab("themes");
    }
  }, [target, subTab]);

  async function handlePickCustomFolder(mod: "vencord" | "betterdiscord") {
    try {
      const selected = await openDialog({
        directory: true,
        multiple: false,
        title: `Select ${mod === "vencord" ? "Vencord" : "BetterDiscord"} config folder`,
      });
      if (typeof selected === "string" && selected.trim()) {
        updateModOverrides(
          mod === "vencord" ? { vencord: selected } : { betterdiscord: selected },
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  async function handleOpenFolder() {
    const path =
      target === "betterdiscord"
        ? bdAdapter?.getFolderPaths().themesDir || detection?.betterdiscord.effectivePath
        : vencordAdapter?.getFolderPaths().themesDir || detection?.vencord.effectivePath;
    if (!path) return;
    try {
      await openModFolder(path);
    } catch (err) {
      setError(isModConfigError(err) ? err : err instanceof Error ? err.message : String(err));
    }
  }

  async function handleRestartDiscord() {
    setRestarting(true);
    try {
      const msg = await restartDiscord(restartChannel);
      setShowRestartConfirm(false);
      showToast(msg);
    } catch (err) {
      setError(isModConfigError(err) ? err : err instanceof Error ? err.message : String(err));
    } finally {
      setRestarting(false);
    }
  }

  async function handleRestoreBackup() {
    if (!activeAdapter || !error || typeof error === "string") return;
    setRestoring(true);
    try {
      await activeAdapter.restoreBackup(error.configKind ?? "settings");
      setError(null);
      showToast("Restored config from .bak backup.");
      await loadModData();
    } catch (err) {
      setError(isModConfigError(err) ? err : err instanceof Error ? err.message : String(err));
    } finally {
      setRestoring(false);
    }
  }

  const vcStatus = detection?.vencord.status ?? "not_found";
  const bdStatus = detection?.betterdiscord.status ?? "not_found";
  const bothInstalled = Boolean(vencordAdapter && bdAdapter);
  const currentDetection =
    target === "vencord"
      ? detection?.vencord
      : target === "betterdiscord"
        ? detection?.betterdiscord
        : null;

  return (
    <div className="flex min-h-full flex-col pb-6">
      <AppHeader />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-6 pt-5">
        {/* Top Target Switcher & Quick Actions Header */}
        <section className="panel panel-crosshair stagger-1 flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[var(--line)] bg-[#070706] p-1">
            {(
              [
                { id: "vencord", label: "Vencord", status: vcStatus },
                { id: "betterdiscord", label: "BetterDiscord", status: bdStatus },
                { id: "sync", label: "Sync Themes to Both", status: null },
              ] as const
            ).map((item) => {
              const active = target === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTarget(item.id)}
                  className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-[#f0ede6] text-[#0a0a09] shadow-sm"
                      : "text-[#9c9890] hover:text-[#f0ede6]"
                  }`}
                >
                  {item.status ? (
                    <span
                      className={`h-2 w-2 rounded-full ${STATUS_STYLE[item.status].dot}`}
                      title={STATUS_STYLE[item.status].label}
                    />
                  ) : null}
                  <span>{item.label}</span>
                  {item.status ? (
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] uppercase ${
                        active ? "bg-black/10 text-[#0a0a09]/75" : "bg-[#111110] text-[#6e6b64]"
                      }`}
                    >
                      {STATUS_STYLE[item.status].label}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {target === "betterdiscord" ? (
              <select
                value={overrides.betterdiscordChannel}
                onChange={(e) =>
                  updateModOverrides({
                    betterdiscordChannel: e.target.value as DiscordChannel,
                  })
                }
                className="rounded-lg border border-[var(--line)] bg-[#070706] px-2.5 py-1.5 font-mono text-xs text-[#f0ede6] outline-none"
                title="BetterDiscord channel folder"
              >
                <option value="stable">stable</option>
                <option value="ptb">ptb</option>
                <option value="canary">canary</option>
              </select>
            ) : null}

            <button
              type="button"
              disabled={!activeAdapter && !vencordAdapter && !bdAdapter}
              onClick={() => void handleOpenFolder()}
              className="bk-btn-ghost px-3 py-1.5 font-mono text-[11px]"
            >
              <FolderIcon className="h-3.5 w-3.5" />
              <span>Open Folder</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRestartChannel(
                  target === "betterdiscord" ? overrides.betterdiscordChannel : "stable",
                );
                setShowRestartConfirm(true);
              }}
              className="bk-btn-ghost px-3 py-1.5 font-mono text-[11px]"
            >
              <RefreshIcon className="h-3.5 w-3.5" />
              <span>Restart Discord</span>
            </button>

            {target !== "sync" && currentDetection && currentDetection.status !== "installed" ? (
              <button
                type="button"
                onClick={() => {
                  const url =
                    target === "vencord" ? VENCORD_INSTALLER_URL : BETTERDISCORD_INSTALLER_URL;
                  void openUrl(url);
                }}
                className="bk-btn-primary px-3 py-1.5 font-mono text-[11px]"
              >
                <ExternalLinkIcon className="h-3.5 w-3.5" />
                <span>Install / Repair</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => {
                void refreshDetection().then(() => loadModData());
              }}
              className="bk-btn-ghost p-1.5"
              title="Refresh mod folders"
            >
              <RefreshIcon className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </section>

        {toast ? (
          <div className="page-enter rounded-xl border border-[#4ead6b]/45 bg-[#4ead6b]/12 px-4 py-2.5 font-mono text-xs text-[#f0ede6]">
            ✓ {toast}
          </div>
        ) : null}

        {error ? (
          <RecoveryBanner
            error={error}
            restoring={restoring}
            onRestoreBackup={handleRestoreBackup}
            onDismiss={() => setError(null)}
          />
        ) : null}

        {/* Not Found State */}
        {target !== "sync" && !activeAdapter ? (
          <section className="panel flex flex-col items-center gap-4 px-6 py-12 text-center">
            <div className="max-w-md space-y-2">
              <h2 className="text-lg font-extrabold text-white">
                {target === "vencord" ? "Vencord" : "BetterDiscord"} was not detected
              </h2>
              <p className="text-xs leading-5 text-white/75">
                Focus only reads and writes each mod&apos;s official local configuration folder and
                never modifies Discord&apos;s <span className="font-mono">app.asar</span>. Install{" "}
                {target === "vencord" ? "Vencord" : "BetterDiscord"} using its official installer,
                or point Focus to a custom/portable directory.
              </p>
              {currentDetection?.issues.length ? (
                <p className="font-mono text-[11px] text-amber-200/85">
                  {currentDetection.issues.join(" ")}
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  void openUrl(
                    target === "vencord" ? VENCORD_INSTALLER_URL : BETTERDISCORD_INSTALLER_URL,
                  )
                }
                className="flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-black hover:bg-white/90"
              >
                <ExternalLinkIcon className="h-3.5 w-3.5" />
                <span>Open Official Installer</span>
              </button>
              <button
                type="button"
                onClick={() => void handlePickCustomFolder(target)}
                className="rounded-xl bg-white/15 px-4 py-2 text-xs font-bold text-white hover:bg-white/25"
              >
                Choose Custom Folder…
              </button>
            </div>
          </section>
        ) : (
          <section className="panel flex flex-1 flex-col gap-4 p-4">
            {/* Sub-tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: "themes", label: "Themes", count: target === "sync" ? syncedThemes.length : themes.length },
                    ...(target !== "sync"
                      ? [
                          { id: "plugins" as const, label: "Plugins", count: plugins.length },
                          { id: "css" as const, label: "Custom CSS", count: null },
                        ]
                      : []),
                  ] as const
                ).map((tab) => {
                  const active = subTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSubTab(tab.id)}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-[11px] font-medium transition ${
                        active
                          ? "border-[var(--invert)] bg-[var(--invert)] text-[var(--invert-fg)]"
                          : "border-[var(--line)] bg-[#070706] text-[#9c9890] hover:border-[var(--line-strong)] hover:text-[#f0ede6]"
                      }`}
                    >
                      <span>{tab.label}</span>
                      {tab.count !== null ? (
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] ${
                            active ? "bg-black/15 text-[#0a0a09]" : "bg-[#111110] text-[#6e6b64]"
                          }`}
                        >
                          {tab.count}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {activeAdapter ? (
                <p
                  className="max-w-md truncate font-mono text-[11px] text-white/55"
                  title={activeAdapter.rootDir}
                >
                  {activeAdapter.rootDir}
                </p>
              ) : null}
            </div>

            {subTab === "themes" ? (
              <ThemesTab
                mode={target}
                themes={themes}
                syncedThemes={syncedThemes}
                bothInstalled={bothInstalled}
                onToggleTheme={async (themeId, enabled) => {
                  try {
                    if (target === "sync") {
                      await toggleThemeInBoth(themeId, enabled, vencordAdapter, bdAdapter);
                    } else if (activeAdapter) {
                      await activeAdapter.setThemeEnabled(themeId, enabled);
                    }
                    await loadModData();
                  } catch (err) {
                    setError(
                      isModConfigError(err) ? err : err instanceof Error ? err.message : String(err),
                    );
                  }
                }}
                onImportFiles={async (files) => {
                  try {
                    for (const f of files) {
                      if (target === "sync") {
                        await importThemeToBoth(f.name, f.content, vencordAdapter, bdAdapter);
                      } else if (activeAdapter) {
                        await activeAdapter.importThemeFile(f.name, f.content);
                      }
                    }
                    showToast(
                      `Imported ${files.length} theme${files.length === 1 ? "" : "s"}.`,
                    );
                    await loadModData();
                  } catch (err) {
                    setError(
                      isModConfigError(err) ? err : err instanceof Error ? err.message : String(err),
                    );
                  }
                }}
                onDeleteTheme={async (themeId) => {
                  try {
                    if (target === "sync") {
                      await deleteThemeFromBoth(themeId, vencordAdapter, bdAdapter);
                    } else if (activeAdapter) {
                      await activeAdapter.deleteTheme(themeId);
                    }
                    showToast("Theme removed.");
                    await loadModData();
                  } catch (err) {
                    setError(
                      isModConfigError(err) ? err : err instanceof Error ? err.message : String(err),
                    );
                  }
                }}
                onAddThemeLink={
                  target === "vencord" && vencordAdapter
                    ? async (url) => {
                        try {
                          await vencordAdapter.addThemeLink(url);
                          showToast("Added remote theme link.");
                          await loadModData();
                        } catch (err) {
                          setError(
                            isModConfigError(err)
                              ? err
                              : err instanceof Error
                                ? err.message
                                : String(err),
                          );
                        }
                      }
                    : undefined
                }
                onSyncOne={
                  target === "sync" && vencordAdapter && bdAdapter
                    ? async (item) => {
                        try {
                          await syncThemeAcrossMods(item, vencordAdapter, bdAdapter);
                          showToast(`Synced ${item.name} to both mods.`);
                          await loadModData();
                        } catch (err) {
                          setError(
                            isModConfigError(err)
                              ? err
                              : err instanceof Error
                                ? err.message
                                : String(err),
                          );
                        }
                      }
                    : undefined
                }
              />
            ) : null}

            {subTab === "plugins" && activeAdapter && target !== "sync" ? (
              <PluginsTab
                mod={target}
                plugins={plugins}
                onTogglePlugin={async (pluginId, enabled) => {
                  try {
                    await activeAdapter.setPluginEnabled(pluginId, enabled);
                    await loadModData();
                  } catch (err) {
                    setError(
                      isModConfigError(err) ? err : err instanceof Error ? err.message : String(err),
                    );
                  }
                }}
                onImportPlugins={
                  target === "betterdiscord" && bdAdapter
                    ? async (files) => {
                        try {
                          for (const f of files) {
                            await bdAdapter.importPluginFile(f.name, f.content);
                          }
                          showToast(
                            `Imported ${files.length} plugin${files.length === 1 ? "" : "s"}.`,
                          );
                          await loadModData();
                        } catch (err) {
                          setError(
                            isModConfigError(err)
                              ? err
                              : err instanceof Error
                                ? err.message
                                : String(err),
                          );
                        }
                      }
                    : undefined
                }
                onDeletePlugin={
                  target === "betterdiscord" && bdAdapter
                    ? async (pluginId) => {
                        try {
                          await bdAdapter.deletePlugin(pluginId);
                          showToast("Plugin removed.");
                          await loadModData();
                        } catch (err) {
                          setError(
                            isModConfigError(err)
                              ? err
                              : err instanceof Error
                                ? err.message
                                : String(err),
                          );
                        }
                      }
                    : undefined
                }
              />
            ) : null}

            {subTab === "css" && activeAdapter && target !== "sync" ? (
              <CustomCssTab
                filePath={activeAdapter.getFolderPaths().customCssPath}
                savedContent={savedCss}
                draft={cssDraft}
                onDraftChange={setCssDraft}
                onRevert={() => setCssDraft(savedCss)}
                onSave={async () => {
                  try {
                    await activeAdapter.writeCustomCss(cssDraft);
                    setSavedCss(cssDraft);
                    showToast("Saved Custom CSS.");
                  } catch (err) {
                    setError(
                      isModConfigError(err) ? err : err instanceof Error ? err.message : String(err),
                    );
                  }
                }}
              />
            ) : null}
          </section>
        )}
      </main>

      {/* Graceful Discord Restart Confirmation Modal */}
      {showRestartConfirm ? (
        <div
          data-no-drag
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="panel panel-crosshair page-enter w-full max-w-sm space-y-4 border-[var(--line-strong)] bg-[#111110] p-5">
            <div className="space-y-1">
              <p className="bk-eyebrow">Discord Client</p>
              <h3 className="mt-1 font-display text-lg font-bold text-[#f0ede6]">Restart Discord?</h3>
              <p className="text-xs leading-5 text-[#9c9890]">
                This will gracefully quit and relaunch the selected Discord client so updated
                plugins and themes take effect.
              </p>
            </div>

            <div className="flex gap-1 rounded-lg border border-[var(--line)] bg-[#070706] p-1 font-mono">
              {(["stable", "ptb", "canary"] as DiscordChannel[]).map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setRestartChannel(ch)}
                  className={`flex-1 rounded-md py-1.5 text-[11px] font-medium uppercase transition ${
                    restartChannel === ch
                      ? "bg-[#f0ede6] text-[#0a0a09]"
                      : "text-[#9c9890] hover:text-[#f0ede6]"
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={restarting}
                onClick={() => setShowRestartConfirm(false)}
                className="bk-btn-ghost px-3.5 py-2 font-mono text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={restarting}
                onClick={() => void handleRestartDiscord()}
                className="bk-btn-primary px-4 py-2 font-mono text-xs"
              >
                {restarting ? "Restarting…" : "Restart Now"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
