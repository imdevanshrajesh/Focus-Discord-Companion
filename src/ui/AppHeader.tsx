import { isMacOS } from "../lib/platform";
import {
  activeClientId,
  currentMode,
  setAlwaysOnTop,
  setCompactMode,
  setScreen,
  useAppState,
} from "../store";
import type { Screen } from "../types";
import { BuildkreLogo } from "./BuildkreLogo";
import { MiniIcon, PinIcon } from "./Icons";

const SCREEN_META: Record<Screen, { title: string; eyebrow: string }> = {
  timer: { title: "Focus Timer", eyebrow: "Pomodoro · Discord Rich Presence" },
  library: { title: "Anime Library", eyebrow: "AniList · Watching Presets" },
  mods: { title: "Client Mods", eyebrow: "Vencord · BetterDiscord · Safe Configs" },
  webhooks: { title: "Webhook Studio", eyebrow: "Embed Builder · Live Preview" },
  settings: { title: "Settings", eyebrow: "Profiles · Mod Paths · Preferences" },
};

export function AppHeader() {
  const state = useAppState();
  const mode = currentMode();
  const clientId = activeClientId();
  const isMac = isMacOS();
  const meta = SCREEN_META[state.screen];

  if (state.compactMode) {
    const statusDot =
      state.rpcStatus.connected && state.rpcEnabled && clientId
        ? "bg-[#4ead6b] animate-live-dot"
        : !clientId && state.rpcEnabled
          ? "bg-[#d99b26]"
          : "bg-[#6e6b64]";

    return (
      <header
        data-tauri-drag-region
        className={`flex items-center justify-between gap-2 border-b border-[var(--line)] bg-[#0a0a09]/90 py-2.5 pr-3.5 backdrop-blur-md ${
          isMac ? "pl-20" : "pl-4"
        }`}
      >
        <div data-tauri-drag-region className="flex min-w-0 items-center gap-2">
          <BuildkreLogo className="h-4 w-4 shrink-0 text-[#f0ede6]" />
          <span className="truncate font-display text-sm font-bold text-[#f0ede6]">
            {mode.label || "Focus"}
          </span>
          <span className={`h-2 w-2 shrink-0 rounded-full ${statusDot}`} />
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setAlwaysOnTop(!state.alwaysOnTop)}
            className={`rounded-md border px-2 py-1 text-[10px] font-mono uppercase transition ${
              state.alwaysOnTop
                ? "border-[var(--invert)] bg-[var(--invert)] text-[var(--invert-fg)]"
                : "border-[var(--line)] bg-[var(--surface)] text-[#9c9890]"
            }`}
          >
            <PinIcon className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => setCompactMode(false)}
            className="flex items-center gap-1 rounded-md border border-[var(--invert)] bg-[var(--invert)] px-2 py-1 font-mono text-[10px] font-semibold uppercase text-[var(--invert-fg)]"
          >
            <MiniIcon className="h-3 w-3" />
            <span>Full</span>
          </button>
        </div>
      </header>
    );
  }

  return (
    <header
      data-tauri-drag-region
      className="flex items-center justify-between gap-4 border-b border-[var(--line)] bg-[#0a0a09]/75 px-6 py-3.5 backdrop-blur-md"
    >
      <div data-tauri-drag-region className="min-w-0">
        <p data-tauri-drag-region className="bk-eyebrow">
          {meta.eyebrow}
        </p>
        <h1
          data-tauri-drag-region
          className="mt-0.5 truncate font-display text-xl font-bold text-[#f0ede6]"
        >
          {meta.title}
        </h1>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (!clientId) setScreen("settings");
          }}
          className="flex items-center gap-2 rounded-full border border-[var(--line)] bg-[#111110] px-3 py-1 font-mono text-[11px] text-[#9c9890] transition hover:border-[var(--line-strong)] hover:text-[#f0ede6]"
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: mode.color || "#e9762b" }}
          />
          <span className="max-w-[120px] truncate">{mode.label || "Focus"}</span>
          <span className="text-[#6e6b64]">|</span>
          <span
            className={
              state.rpcStatus.connected && state.rpcEnabled && clientId
                ? "text-[#4ead6b]"
                : "text-[#9c9890]"
            }
          >
            {!state.rpcEnabled ? "RPC Off" : !clientId ? "No ID" : state.rpcStatus.connected ? "Live" : "Idle"}
          </span>
        </button>
      </div>
    </header>
  );
}
