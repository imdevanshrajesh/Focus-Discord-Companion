import { useEffect, useState } from "react";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import { openUrl } from "@tauri-apps/plugin-opener";
import { disable, enable, isEnabled } from "@tauri-apps/plugin-autostart";
import { getStorePath } from "../lib/rpc";
import {
  addProfile,
  currentMode,
  deleteProfile,
  importDcrpPack,
  setAlwaysOnTop,
  setCompactMode,
  setMode,
  setPhaseGif,
  setRpcEnabled,
  setSetupComplete,
  setStartAtLogin,
  updateModOverrides,
  updateMode,
  updateTimerSettings,
  useAppState,
} from "../store";
import { droppedHttpUrl } from "../media";
import type { DiscordChannel, Mode, TimerPhase } from "../types";
import { AppHeader } from "./AppHeader";
import { PlusIcon, SparklesIcon } from "./Icons";
import { ProfileModal, type ProfileDraft } from "./ProfileModal";
import { UninstallModal } from "./UninstallModal";

export function SettingsScreen() {
  const state = useAppState();
  const mode = currentMode();
  const [storePath, setStorePath] = useState("");
  const [editingProfile, setEditingProfile] = useState<"create" | Mode | null>(null);
  const [showUninstall, setShowUninstall] = useState(false);

  useEffect(() => {
    void getStorePath()
      .then((path) => setStorePath(path))
      .catch(() => setStorePath(""));
  }, []);

  async function toggleAutostart(next: boolean) {
    try {
      if (next) await enable();
      else await disable();
      setStartAtLogin(await isEnabled());
    } catch {
      setStartAtLogin(next);
    }
  }

  function handleSaveProfile(draft: ProfileDraft) {
    const payload = {
      label: draft.label,
      clientId: draft.clientId,
      activityType: draft.activityType,
      color: draft.color,
      gifUrl: draft.gifUrl,
      defaultTask: draft.defaultTask || undefined,
      defaultDetails: draft.defaultDetails || undefined,
      defaultState: draft.defaultState || undefined,
      largeText: draft.largeText || undefined,
      smallImage: draft.smallImage || undefined,
      smallText: draft.smallText || undefined,
      buttons: draft.buttons,
    };
    if (draft.id) {
      updateMode(draft.id, payload);
    } else {
      addProfile(payload, true);
    }
    setEditingProfile(null);
  }

  return (
    <div className="flex min-h-full flex-col pb-6">
      <AppHeader />

      <main className="mx-auto grid w-full max-w-5xl flex-1 grid-cols-1 gap-4 px-6 pt-5 md:grid-cols-2">
        <div className="space-y-4">
          <section className="panel space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-white/75">
                Local Profiles
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-bold hover:bg-white/25"
                  onClick={() => importDcrpPack()}
                >
                  <SparklesIcon className="h-3 w-3" />
                  <span>DCRP Pack</span>
                </button>
                <button
                  type="button"
                  className="flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-extrabold text-black"
                  onClick={() => setEditingProfile("create")}
                >
                  <PlusIcon className="h-3 w-3" />
                  <span>Add Profile</span>
                </button>
              </div>
            </div>

            <p className="text-xs leading-5 text-white/75">
              Profiles are saved locally on your device. Each profile can define its own Discord
              Application ID, GIF, verified badge, and buttons.
            </p>

            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {state.modes.map((item) => {
                const active = item.id === mode.id;
                return (
                  <div
                    key={item.id}
                    className={`flex items-center gap-3 rounded-xl p-2.5 ${
                      active ? "bg-white/16 ring-1 ring-white/45" : "bg-white/6"
                    }`}
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-white/30"
                      style={{ backgroundColor: item.color }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">
                        {item.label}
                        {active ? " · active" : ""}
                      </p>
                      <p className="truncate font-mono text-[11px] text-white/65">
                        {item.activityType} · {item.clientId ? `ID ${item.clientId}` : "No Discord ID"}
                      </p>
                    </div>
                    {!active ? (
                      <button
                        type="button"
                        className="rounded-lg bg-white/12 px-2.5 py-1 text-xs font-bold hover:bg-white/22"
                        onClick={() => setMode(item.id)}
                      >
                        Use
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="rounded-lg bg-white/12 px-2.5 py-1 text-xs font-bold hover:bg-white/22"
                      onClick={() => setEditingProfile(item)}
                    >
                      Edit
                    </button>
                  </div>
                );
              })}
            </div>

            {storePath ? (
              <p className="break-all rounded-lg bg-black/25 p-2.5 font-mono text-[11px] text-white/65">
                Saved at: {storePath}
              </p>
            ) : null}
          </section>

          <section className="panel space-y-3 p-4">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-white/75">
              Discord &amp; Window
            </h2>
            <Toggle label="Rich Presence enabled" checked={state.rpcEnabled} onChange={setRpcEnabled} />
            <Toggle label="Always on top" checked={state.alwaysOnTop} onChange={setAlwaysOnTop} />
            <Toggle label="Compact mini timer" checked={state.compactMode} onChange={setCompactMode} />
            <Toggle label="Start at login" checked={state.startAtLogin} onChange={toggleAutostart} />
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                className="text-xs font-bold text-white/80 underline hover:text-white"
                onClick={() => {
                  void openUrl("https://discord.com/developers/applications");
                }}
              >
                Open Discord Developer Portal
              </button>
              <button
                type="button"
                className="text-xs font-bold text-white/75 underline hover:text-white"
                onClick={() => setSetupComplete(false)}
              >
                Setup wizard
              </button>
            </div>
          </section>
        </div>

        <div className="space-y-4">
          <section className="panel space-y-3 p-4">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-white/75">
              Timer Durations
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <NumberField
                label="Focus (min)"
                value={state.timer.focusMinutes}
                onChange={(focusMinutes) => updateTimerSettings({ focusMinutes })}
              />
              <NumberField
                label="Short break (min)"
                value={state.timer.shortBreakMinutes}
                onChange={(shortBreakMinutes) => updateTimerSettings({ shortBreakMinutes })}
              />
              <NumberField
                label="Long break (min)"
                value={state.timer.longBreakMinutes}
                onChange={(longBreakMinutes) => updateTimerSettings({ longBreakMinutes })}
              />
              <NumberField
                label="Long break cycle"
                value={state.timer.sessionsUntilLongBreak}
                onChange={(sessionsUntilLongBreak) =>
                  updateTimerSettings({
                    sessionsUntilLongBreak: Math.max(1, sessionsUntilLongBreak),
                  })
                }
              />
            </div>
            <Toggle
              label="Auto-start next session"
              checked={state.timer.autoStartNext}
              onChange={(autoStartNext) => updateTimerSettings({ autoStartNext })}
            />
            <Toggle
              label="Completion chime"
              checked={state.timer.soundEnabled}
              onChange={(soundEnabled) => updateTimerSettings({ soundEnabled })}
            />
          </section>

          <section className="panel space-y-3 p-4">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-white/75">
              Break GIFs
            </h2>
            <p className="text-xs text-white/70">
              Paste or drag an HTTPS GIF URL to display on Discord during breaks.
            </p>
            {(["shortBreak", "longBreak"] as TimerPhase[]).map((phase) => (
              <GifField
                key={phase}
                label={phase === "shortBreak" ? "Short break GIF" : "Long break GIF"}
                url={state.phaseGifs[phase]}
                onUrl={(gifUrl) => setPhaseGif(phase, gifUrl)}
              />
            ))}
          </section>

          <section className="panel space-y-3 p-4">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-white/75">
              Client Mod Folders
            </h2>
            <p className="text-xs leading-5 text-white/70">
              Leave blank to auto-detect official OS folders. Set a custom path for portable or
              non-standard installs.
            </p>
            <div className="space-y-2.5">
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-white/75">
                  Vencord folder override
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    className="ghost-field flex-1 py-1.5 font-mono text-xs"
                    value={state.modOverrides.vencord}
                    onChange={(e) => updateModOverrides({ vencord: e.target.value })}
                    placeholder="Auto-detected OS Vencord path"
                  />
                  <button
                    type="button"
                    className="shrink-0 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-bold hover:bg-white/25"
                    onClick={async () => {
                      const picked = await openDialog({
                        directory: true,
                        multiple: false,
                        title: "Select Vencord folder",
                      }).catch(() => null);
                      if (typeof picked === "string") updateModOverrides({ vencord: picked });
                    }}
                  >
                    Browse
                  </button>
                  {state.modOverrides.vencord ? (
                    <button
                      type="button"
                      className="shrink-0 rounded-xl bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white/75 hover:bg-white/20"
                      onClick={() => updateModOverrides({ vencord: "" })}
                    >
                      Reset
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-white/75">
                  BetterDiscord folder override
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    className="ghost-field flex-1 py-1.5 font-mono text-xs"
                    value={state.modOverrides.betterdiscord}
                    onChange={(e) => updateModOverrides({ betterdiscord: e.target.value })}
                    placeholder="Auto-detected OS BetterDiscord path"
                  />
                  <button
                    type="button"
                    className="shrink-0 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-bold hover:bg-white/25"
                    onClick={async () => {
                      const picked = await openDialog({
                        directory: true,
                        multiple: false,
                        title: "Select BetterDiscord folder",
                      }).catch(() => null);
                      if (typeof picked === "string")
                        updateModOverrides({ betterdiscord: picked });
                    }}
                  >
                    Browse
                  </button>
                  {state.modOverrides.betterdiscord ? (
                    <button
                      type="button"
                      className="shrink-0 rounded-xl bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white/75 hover:bg-white/20"
                      onClick={() => updateModOverrides({ betterdiscord: "" })}
                    >
                      Reset
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-xs font-bold text-white/75">
                  BetterDiscord channel data folder
                </span>
                <select
                  value={state.modOverrides.betterdiscordChannel}
                  onChange={(e) =>
                    updateModOverrides({
                      betterdiscordChannel: e.target.value as DiscordChannel,
                    })
                  }
                  className="rounded-xl border border-white/14 bg-black/30 px-2.5 py-1 text-xs font-bold text-white outline-none"
                >
                  <option value="stable">stable</option>
                  <option value="ptb">ptb</option>
                  <option value="canary">canary</option>
                </select>
              </div>
            </div>
          </section>

          <section className="panel flex items-center justify-between gap-3 border border-red-400/25 p-4">
            <div>
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-red-200/90">
                Uninstall Focus
              </h2>
              <p className="mt-0.5 text-xs text-white/70">
                Remove app, autostart, and local data.
              </p>
            </div>
            <button
              type="button"
              className="shrink-0 rounded-lg bg-red-500/25 px-3 py-2 text-xs font-extrabold text-red-100 hover:bg-red-500/40"
              onClick={() => setShowUninstall(true)}
            >
              Uninstall…
            </button>
          </section>
        </div>
      </main>

      {showUninstall ? <UninstallModal onClose={() => setShowUninstall(false)} /> : null}

      {editingProfile ? (
        <ProfileModal
          initial={editingProfile === "create" ? null : editingProfile}
          title={
            editingProfile === "create" ? "Create Local Profile" : `Edit ${editingProfile.label}`
          }
          onSave={handleSaveProfile}
          onDelete={
            editingProfile !== "create"
              ? () => {
                  deleteProfile(editingProfile.id);
                  setEditingProfile(null);
                }
              : undefined
          }
          onClose={() => setEditingProfile(null)}
        />
      ) : null}
    </div>
  );
}

function GifField({
  label,
  url,
  onUrl,
}: {
  label: string;
  url: string;
  onUrl: (value: string) => void;
}) {
  return (
    <div
      className="rounded-xl bg-white/6 p-2.5"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const dropped = droppedHttpUrl(event);
        if (dropped) onUrl(dropped);
      }}
    >
      <p className="mb-1.5 text-xs font-bold text-white/70">{label}</p>
      <div className="flex items-center gap-2.5">
        {url ? (
          <img src={url} alt="" className="gif-thumb h-11 w-11 shrink-0 rounded-lg" />
        ) : (
          <div className="h-11 w-11 shrink-0 rounded-lg bg-black/25" />
        )}
        <input
          className="ghost-field text-xs"
          value={url}
          onChange={(event) => onUrl(event.target.value.trim())}
          placeholder="https://…gif"
        />
      </div>
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block text-xs font-bold text-white/75">
      {label}
      <input
        type="number"
        min={1}
        className="ghost-field mt-1 text-center"
        value={value}
        onChange={(event) => onChange(Number(event.target.value) || 1)}
      />
    </label>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-bold">
      {label}
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}
