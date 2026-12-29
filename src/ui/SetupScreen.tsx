import { useState } from "react";
import { openUrl } from "@tauri-apps/plugin-opener";
import { PROFILE_COLORS, SUGGESTED_PROFILE_TEMPLATES } from "../defaults";
import { createDcrpProfiles } from "../dcrp";
import { isMacOS } from "../lib/platform";
import { completeSetup, importDcrpPack, useAppState } from "../store";
import type { ActivityKind } from "../types";
import { BuildkreLogo } from "./BuildkreLogo";
import { SparklesIcon } from "./Icons";

const ACTIVITY_KINDS: { id: ActivityKind; label: string }[] = [
  { id: "playing", label: "Playing" },
  { id: "watching", label: "Watching" },
  { id: "listening", label: "Listening" },
  { id: "competing", label: "Competing" },
];

export function SetupScreen({ onDone }: { onDone: () => void }) {
  const state = useAppState();
  const isMac = isMacOS();
  const dcrpProfiles = createDcrpProfiles();
  const [name, setName] = useState("");
  const [clientId, setClientId] = useState(state.clientId || "");
  const [activityType, setActivityType] = useState<ActivityKind>("playing");
  const [color, setColor] = useState<string>(PROFILE_COLORS[0]);
  const [gifUrl, setGifUrl] = useState("");
  const [defaultTask, setDefaultTask] = useState("");
  const [focusMinutes, setFocusMinutes] = useState(state.timer.focusMinutes);
  const [shortBreakMinutes, setShortBreakMinutes] = useState(state.timer.shortBreakMinutes);
  const [longBreakMinutes, setLongBreakMinutes] = useState(state.timer.longBreakMinutes);

  const trimmedName = name.trim();
  const trimmedId = clientId.trim();
  const canSaveWithId = trimmedName.length > 0 && trimmedId.length >= 8;
  const canSaveOffline = trimmedName.length > 0;

  function submit(requireId: boolean) {
    if (!canSaveOffline) return;
    if (requireId && !canSaveWithId) return;
    completeSetup(
      {
        label: trimmedName,
        clientId: requireId ? trimmedId : "",
        activityType,
        color,
        gifUrl: gifUrl.trim(),
        defaultTask: defaultTask.trim() || undefined,
      },
      {
        focusMinutes: Math.max(1, focusMinutes),
        shortBreakMinutes: Math.max(1, shortBreakMinutes),
        longBreakMinutes: Math.max(1, longBreakMinutes),
      },
    );
    onDone();
  }

  function handleImportDcrp() {
    importDcrpPack();
    onDone();
  }

  return (
    <div className="flex min-h-full flex-col pb-10">
      <header
        data-tauri-drag-region
        className={`flex items-center justify-between border-b border-[var(--line)] bg-[#0a0a09]/85 py-3.5 pr-6 backdrop-blur-md ${
          isMac ? "pl-20" : "pl-6"
        }`}
      >
        <div data-tauri-drag-region className="flex items-center gap-2.5">
          <BuildkreLogo className="h-5 w-5 text-[#f0ede6]" />
          <span
            data-tauri-drag-region
            className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[#9c9890]"
          >
            Focus · First-Time Setup
          </span>
        </div>
        <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#6e6b64]">
          Made by BuildKRE
        </span>
      </header>

      <main className="mx-auto grid w-full max-w-4xl flex-1 grid-cols-1 gap-6 px-6 pt-7 md:grid-cols-[0.9fr_1.1fr]">
        <div className="stagger-1 flex flex-col gap-4">
          <div>
            <p className="bk-eyebrow">Welcome</p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#f0ede6]">
              Welcome to Focus
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#9c9890]">
              Set up your local profile and Discord Application ID. Everything stays strictly on
              your device.
            </p>
          </div>

          <section className="panel panel-crosshair space-y-3 p-4">
            <div className="flex items-center justify-between">
              <h2 className="bk-eyebrow">DCRP Preset Pack</h2>
              <span className="rounded-md border border-[var(--line)] bg-[#070706] px-2 py-0.5 font-mono text-[10px] font-medium text-[#e9762b]">
                7 Profiles + Anime
              </span>
            </div>
            <p className="text-xs leading-5 text-[#9c9890]">
              Import the ready-to-use DCRP pack (Watching anime, Miku, Studying, Gaming, Just
              online, Coding, Recording) with custom GIFs, Verified badge, and Discord buttons.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {dcrpProfiles.map((p) => (
                <span
                  key={p.id}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line)] bg-[#070706] px-2 py-1 text-[11px] font-medium text-[#f0ede6]"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: p.color }}
                  />
                  {p.label}
                </span>
              ))}
            </div>
            <button
              type="button"
              className="bk-btn-primary w-full py-2.5 font-mono text-xs uppercase tracking-wider"
              onClick={handleImportDcrp}
            >
              <SparklesIcon className="h-3.5 w-3.5" />
              <span>IMPORT DCRP PRESET PACK</span>
            </button>
          </section>

          <section className="panel space-y-2 p-4">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-white/70">
              Quick Fill Custom Style
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_PROFILE_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold transition hover:bg-white/25"
                  onClick={() => {
                    setName(tpl.label);
                    setColor(tpl.color);
                    setActivityType(tpl.activityType);
                    setGifUrl(tpl.gifUrl);
                  }}
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </section>
        </div>

        <form
          className="panel space-y-3.5 p-5"
          onSubmit={(event) => {
            event.preventDefault();
            submit(true);
          }}
        >
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-white/75">
            Or Create Custom Profile
          </h2>

          <label className="block text-xs font-bold text-white/80">
            Profile name *
            <input
              className="ghost-field mt-1"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Studying, Coding, Deep Work"
              autoFocus
            />
          </label>

          <div>
            <div className="flex items-center justify-between text-xs font-bold text-white/80">
              <span>Discord Application ID *</span>
              <button
                type="button"
                className="underline hover:text-white"
                onClick={() => {
                  void openUrl("https://discord.com/developers/applications");
                }}
              >
                Open Developer Portal
              </button>
            </div>
            <input
              className="ghost-field mt-1 font-mono text-[13px]"
              value={clientId}
              onChange={(event) => setClientId(event.target.value)}
              placeholder="Paste Application ID from Discord"
            />
            <p className="mt-1 text-[11px] text-white/65">
              In Discord Developer Portal, create an app — its name shows as your activity title.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <p className="mb-1 text-xs font-bold text-white/80">Activity type</p>
              <div className="grid grid-cols-2 gap-1.5">
                {ACTIVITY_KINDS.map((kind) => (
                  <button
                    key={kind.id}
                    type="button"
                    className={`rounded-lg px-2 py-1.5 text-xs font-bold ${
                      activityType === kind.id
                        ? "bg-white text-black"
                        : "bg-white/10 text-white/80 hover:bg-white/20"
                    }`}
                    onClick={() => setActivityType(kind.id)}
                  >
                    {kind.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-bold text-white/80">Theme color</p>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {PROFILE_COLORS.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={`Color ${swatch}`}
                    className={`h-6 w-6 rounded-full border-2 transition ${
                      color.toLowerCase() === swatch.toLowerCase()
                        ? "scale-110 border-white"
                        : "border-transparent"
                    }`}
                    style={{ backgroundColor: swatch }}
                    onClick={() => setColor(swatch)}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-bold text-white/80">
              Activity GIF / Image URL
              <input
                className="ghost-field mt-1 text-xs"
                value={gifUrl}
                onChange={(event) => setGifUrl(event.target.value)}
                placeholder="https://…gif (optional)"
              />
            </label>

            <label className="block text-xs font-bold text-white/80">
              Default task
              <input
                className="ghost-field mt-1"
                value={defaultTask}
                onChange={(event) => setDefaultTask(event.target.value)}
                placeholder="Optional default task"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="block text-[11px] font-bold text-white/75">
              Focus (min)
              <input
                type="number"
                min={1}
                className="ghost-field mt-1 text-center"
                value={focusMinutes}
                onChange={(event) => setFocusMinutes(Number(event.target.value) || 1)}
              />
            </label>
            <label className="block text-[11px] font-bold text-white/75">
              Short (min)
              <input
                type="number"
                min={1}
                className="ghost-field mt-1 text-center"
                value={shortBreakMinutes}
                onChange={(event) => setShortBreakMinutes(Number(event.target.value) || 1)}
              />
            </label>
            <label className="block text-[11px] font-bold text-white/75">
              Long (min)
              <input
                type="number"
                min={1}
                className="ghost-field mt-1 text-center"
                value={longBreakMinutes}
                onChange={(event) => setLongBreakMinutes(Number(event.target.value) || 1)}
              />
            </label>
          </div>

          <button type="submit" className="primary-btn mt-1 w-full" disabled={!canSaveWithId}>
            SAVE & START
          </button>

          <button
            type="button"
            disabled={!canSaveOffline}
            className="w-full pt-0.5 text-center text-xs font-bold text-white/75 underline hover:text-white disabled:opacity-40"
            onClick={() => submit(false)}
          >
            Continue without Discord ID for now
          </button>
        </form>
      </main>
    </div>
  );
}
