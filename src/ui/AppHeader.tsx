import type { ComponentType, SVGProps } from "react";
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
import { ClockIcon, MiniIcon, PinIcon, SlidersIcon, TvIcon } from "./Icons";

const NAV_ITEMS: { id: Screen; label: string; Icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { id: "timer", label: "Timer", Icon: ClockIcon },
  { id: "library", label: "Anime", Icon: TvIcon },
  { id: "settings", label: "Settings", Icon: SlidersIcon },
];

export function AppHeader() {
  const state = useAppState();
  const mode = currentMode();
  const clientId = activeClientId();
  const isMac = isMacOS();

  const statusText = !state.rpcEnabled
    ? "RPC Off"
    : !clientId
      ? "No ID"
      : state.rpcStatus.connected
        ? "Live"
        : "Waiting";

  const statusDot =
    state.rpcStatus.connected && state.rpcEnabled && clientId
      ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]"
      : !clientId && state.rpcEnabled
        ? "bg-amber-300"
        : "bg-white/40";

  return (
    <header
      data-tauri-drag-region
      className={`flex items-center justify-between gap-3 border-b border-white/10 bg-black/10 py-2.5 pr-4 ${
        isMac ? "pl-20" : "pl-5"
      }`}
    >
      <div data-tauri-drag-region className="flex min-w-0 items-center gap-2.5">
        <span
          className="h-3 w-3 shrink-0 rounded-full border border-white/40 shadow-sm"
          style={{ backgroundColor: mode.color }}
        />
        <h1
          data-tauri-drag-region
          className="truncate text-base font-extrabold tracking-tight"
        >
          {mode.label || "Focus"}
        </h1>
        {!state.compactMode ? (
          <span className="hidden rounded-full bg-white/12 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white/80 sm:inline-block">
            {mode.activityType}
          </span>
        ) : null}
      </div>

      {!state.compactMode ? (
        <nav className="flex items-center gap-1 rounded-full bg-black/20 p-1">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = state.screen === id;
            return (
              <button
                key={id}
                type="button"
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold transition ${
                  active
                    ? "bg-white text-black shadow-sm"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
                onClick={() => setScreen(id)}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      ) : null}

      <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white/85">
        <button
          type="button"
          className="flex items-center gap-1.5 rounded-full bg-black/20 px-2.5 py-1 transition hover:bg-black/30"
          title={!clientId ? "Add a Discord Application ID in Settings" : "Discord RPC status"}
          onClick={() => {
            if (!clientId) setScreen("settings");
          }}
        >
          <span className={`h-2 w-2 rounded-full ${statusDot}`} />
          <span>{statusText}</span>
        </button>

        <button
          type="button"
          className={`flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
            state.alwaysOnTop ? "bg-white text-black" : "bg-white/12 hover:bg-white/20"
          }`}
          onClick={() => setAlwaysOnTop(!state.alwaysOnTop)}
          title="Keep window on top"
        >
          <PinIcon className="h-3 w-3" />
          <span>{state.alwaysOnTop ? "Pinned" : "Pin"}</span>
        </button>

        <button
          type="button"
          className={`flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
            state.compactMode ? "bg-white text-black" : "bg-white/12 hover:bg-white/20"
          }`}
          onClick={() => {
            if (!state.compactMode && state.screen !== "timer") {
              setScreen("timer");
            }
            setCompactMode(!state.compactMode);
          }}
          title={state.compactMode ? "Expand to full dashboard" : "Switch to compact mini timer"}
        >
          <MiniIcon className="h-3 w-3" />
          <span>{state.compactMode ? "Full" : "Mini"}</span>
        </button>
      </div>
    </header>
  );
}
