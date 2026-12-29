import type { ComponentType, SVGProps } from "react";
import { openUrl } from "@tauri-apps/plugin-opener";
import { isMacOS } from "../lib/platform";
import {
  activeClientId,
  currentMode,
  setAlwaysOnTop,
  setCompactMode,
  setScreen,
  useAppState,
} from "../store";
import { formatTime } from "../timer/engine";
import type { Screen } from "../types";
import { BuildkreLogo } from "./BuildkreLogo";
import {
  ClockIcon,
  MiniIcon,
  PaletteIcon,
  PinIcon,
  SlidersIcon,
  TvIcon,
  WebhookIcon,
} from "./Icons";

const NAV_ITEMS: Array<{
  id: Screen;
  label: string;
  sublabel: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
}> = [
  { id: "timer", label: "Timer & RPC", sublabel: "Pomodoro + Presence", Icon: ClockIcon },
  { id: "library", label: "Anime", sublabel: "AniList + Watching", Icon: TvIcon },
  { id: "mods", label: "Mod Manager", sublabel: "Vencord & BD", Icon: PaletteIcon },
  { id: "webhooks", label: "Webhooks", sublabel: "Embed Studio", Icon: WebhookIcon },
  { id: "settings", label: "Settings", sublabel: "Profiles & Paths", Icon: SlidersIcon },
];

export function Sidebar() {
  const state = useAppState();
  const mode = currentMode();
  const clientId = activeClientId();
  const isMac = isMacOS();

  const statusText = !state.rpcEnabled
    ? "RPC Off"
    : !clientId
      ? "No App ID"
      : state.rpcStatus.connected
        ? "Discord Live"
        : "Waiting";

  const statusDot =
    state.rpcStatus.connected && state.rpcEnabled && clientId
      ? "bg-[#4ead6b] animate-live-dot"
      : !clientId && state.rpcEnabled
        ? "bg-[#d99b26]"
        : "bg-[#6e6b64]";

  return (
    <aside className="bk-sidebar select-none">
      {/* Top Brand Header (safe space for macOS traffic lights) */}
      <div
        data-tauri-drag-region
        className={`flex items-center justify-between border-b border-[var(--line)] px-4 pb-3.5 ${
          isMac ? "pt-9" : "pt-4"
        }`}
      >
        <div data-tauri-drag-region className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--line-strong)] bg-[#070706] text-[#f0ede6] shadow-sm transition-transform duration-200 hover:scale-105">
            <BuildkreLogo className="h-5 w-5" />
          </div>
          <div data-tauri-drag-region className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-base font-bold tracking-tight text-[#f0ede6]">
                Focus
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-[#e9762b]" />
            </div>
            <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#6e6b64]">
              Discord Companion
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-2.5 py-3.5" aria-label="Main navigation">
        <p className="px-2.5 pb-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#6e6b64]">
          Workspace
        </p>
        {NAV_ITEMS.map(({ id, label, sublabel, Icon }) => {
          const active = state.screen === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setScreen(id)}
              className={`group relative flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-all duration-200 ${
                active
                  ? "border border-[var(--line-strong)] bg-[#191917] text-[#f0ede6] shadow-sm"
                  : "border border-transparent text-[#9c9890] hover:bg-[var(--surface-hover)] hover:text-[#f0ede6]"
              }`}
            >
              {active ? (
                <span className="absolute top-2 bottom-2 left-0 w-[2.5px] rounded-r bg-[#e9762b]" />
              ) : null}
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition-colors ${
                  active
                    ? "border-[var(--line-strong)] bg-[#0a0a09] text-[#f0ede6]"
                    : "border-[var(--line-faint)] bg-[#0e0e0d] text-[#9c9890] group-hover:text-[#f0ede6]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold leading-tight">{label}</p>
                <p className="truncate text-[10.5px] text-[#6e6b64]">{sublabel}</p>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Active Session Mini Pill + Quick Controls + BuildKRE Footer */}
      <div className="space-y-2.5 border-t border-[var(--line)] p-3">
        {/* Active Profile & Timer Readout */}
        <div className="rounded-xl border border-[var(--line)] bg-[#0d0d0c] p-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/25"
                style={{ backgroundColor: mode.color || "#e9762b" }}
              />
              <span className="truncate text-xs font-semibold text-[#f0ede6]">
                {mode.label || "Focus"}
              </span>
            </div>
            {state.timerRuntime.running ? (
              <span className="font-mono text-[11px] font-medium text-[#e9762b]">
                {formatTime(state.timerRuntime.remainingMs)}
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => {
              if (!clientId) setScreen("settings");
            }}
            className="mt-2 flex w-full items-center justify-between rounded-md border border-[var(--line-faint)] bg-[#070706] px-2 py-1 text-[10.5px] font-mono text-[#9c9890] transition hover:border-[var(--line)] hover:text-[#f0ede6]"
            title={!clientId ? "Click to add a Discord Application ID in Settings" : "RPC status"}
          >
            <span className="flex items-center gap-1.5">
              <span className={`h-1.5 w-1.5 rounded-full ${statusDot}`} />
              <span>{statusText}</span>
            </span>
            <span className="text-[#6e6b64] uppercase">{mode.activityType}</span>
          </button>
        </div>

        {/* Pin & Mini Window Controls */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setAlwaysOnTop(!state.alwaysOnTop)}
            className={`flex items-center justify-center gap-1.5 rounded-lg border py-1.5 font-mono text-[11px] font-medium transition ${
              state.alwaysOnTop
                ? "border-[var(--invert)] bg-[var(--invert)] text-[var(--invert-fg)]"
                : "border-[var(--line)] bg-[var(--surface)] text-[#9c9890] hover:border-[var(--line-strong)] hover:text-[#f0ede6]"
            }`}
            title="Keep window on top"
          >
            <PinIcon className="h-3 w-3" />
            <span>{state.alwaysOnTop ? "Pinned" : "Pin"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (!state.compactMode && state.screen !== "timer") {
                setScreen("timer");
              }
              setCompactMode(!state.compactMode);
            }}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] py-1.5 font-mono text-[11px] font-medium text-[#9c9890] transition hover:border-[var(--line-strong)] hover:text-[#f0ede6]"
            title="Switch to compact mini timer"
          >
            <MiniIcon className="h-3 w-3" />
            <span>Mini</span>
          </button>
        </div>

        {/* Made by BuildKRE Signature */}
        <button
          type="button"
          onClick={() => void openUrl("https://buildkre.com/")}
          className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-[10.5px] text-[#6e6b64] transition hover:bg-[var(--surface)] hover:text-[#f0ede6]"
          title="Built by BuildKRE"
        >
          <span className="flex items-center gap-1.5">
            <BuildkreLogo className="h-3.5 w-3.5 text-[#f0ede6]" />
            <span className="font-mono tracking-wider uppercase">Made by BuildKRE</span>
          </span>
          <span className="font-mono text-[9.5px]">v0.2</span>
        </button>
      </div>
    </aside>
  );
}
