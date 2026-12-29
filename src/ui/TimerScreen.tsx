import { AppHeader } from "./AppHeader";
import { DiscordPreview } from "./DiscordPreview";
import { PauseIcon, PlayIcon, ResetIcon, SkipIcon } from "./Icons";
import { ModeAnimeBar } from "./ModeAnimeBar";
import {
  activeClientId,
  currentMode,
  resetTimer,
  setScreen,
  setTask,
  skipPhase,
  switchPhase,
  toggleTimer,
  useAppState,
} from "../store";
import { durationForPhase, formatTime, phaseLabel } from "../timer/engine";
import type { PresencePreview, TimerPhase } from "../types";

const PHASES: { id: TimerPhase; label: string; short: string; accent: string }[] = [
  { id: "focus", label: "Pomodoro", short: "Focus", accent: "#e9762b" },
  { id: "shortBreak", label: "Short Break", short: "Short", accent: "#4ead6b" },
  { id: "longBreak", label: "Long Break", short: "Long", accent: "#6a9fd8" },
];

export function TimerScreen({ preview }: { preview: PresencePreview }) {
  const state = useAppState();
  const mode = currentMode();
  const clientId = activeClientId();
  const activePhase = PHASES.find((p) => p.id === state.timerRuntime.phase) ?? PHASES[0];
  const ringAccent = activePhase.accent;
  const dots = Array.from({ length: state.timer.sessionsUntilLongBreak }, (_, i) => i);
  const filled =
    state.timerRuntime.phase === "longBreak"
      ? state.timer.sessionsUntilLongBreak
      : state.timerRuntime.completedInCycle;
  const total = durationForPhase(state.timerRuntime.phase, state.timer);
  const progress = Math.min(1, Math.max(0, 1 - state.timerRuntime.remainingMs / total));

  const timerCard = (
    <section className="panel panel-crosshair stagger-1 relative flex flex-col items-center justify-between overflow-hidden px-6 pt-6 pb-7 text-center">
      {preview.largeImage ? (
        <img
          src={preview.largeImage}
          alt=""
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.09] saturate-75"
        />
      ) : null}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#111110]/40 via-[#111110]/70 to-[#0a0a09]/95" />

      <div className="relative flex w-full flex-col items-center">
        <div className="mb-6 flex justify-center gap-1 rounded-lg border border-[var(--line)] bg-[#070706] p-1">
          {PHASES.map((phase) => {
            const active = state.timerRuntime.phase === phase.id;
            return (
              <button
                key={phase.id}
                type="button"
                className={`rounded-md px-3.5 py-1.5 font-mono text-[11px] font-medium transition-all ${
                  active
                    ? "bg-[#f0ede6] text-[#0a0a09] shadow-sm"
                    : "text-[#9c9890] hover:text-[#f0ede6]"
                }`}
                onClick={() => switchPhase(phase.id)}
              >
                {state.compactMode ? phase.short : phase.label}
              </button>
            );
          })}
        </div>

        <div
          className={`relative mx-auto grid place-items-center ${
            state.compactMode ? "h-[195px] w-[195px]" : "h-[232px] w-[232px]"
          }`}
        >
          <svg viewBox="0 0 240 240" className="pointer-events-none absolute inset-0 -rotate-90">
            <circle
              cx="120"
              cy="120"
              r="104"
              fill="none"
              stroke="rgba(240, 237, 230, 0.1)"
              strokeWidth="8"
            />
            <circle
              cx="120"
              cy="120"
              r="104"
              fill="none"
              stroke={ringAccent}
              strokeWidth="8"
              strokeLinecap="round"
              className="transition-[stroke-dashoffset,stroke] duration-300 ease-out"
              strokeDasharray={2 * Math.PI * 104}
              strokeDashoffset={2 * Math.PI * 104 * (1 - progress)}
            />
          </svg>
          <div className="pointer-events-none flex flex-col items-center">
            <span className="timer-digits">{formatTime(state.timerRuntime.remainingMs)}</span>
            <span className="mt-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-[#9c9890]">
              {phaseLabel(state.timerRuntime.phase)}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center gap-3">
          <button
            type="button"
            className="primary-btn flex items-center justify-center gap-2"
            onClick={toggleTimer}
          >
            {state.timerRuntime.running ? (
              <>
                <PauseIcon className="h-4 w-4" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <PlayIcon className="h-4 w-4" />
                <span>Start</span>
              </>
            )}
          </button>

          <div className="flex items-center justify-center gap-2.5 text-xs">
            <button
              type="button"
              className="bk-btn-ghost px-3.5 py-1.5 font-mono text-[11px]"
              onClick={resetTimer}
            >
              <ResetIcon className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              className="bk-btn-ghost px-3.5 py-1.5 font-mono text-[11px]"
              onClick={skipPhase}
            >
              <SkipIcon className="h-3.5 w-3.5" />
              <span>Skip</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );

  const taskCard = (
    <section className="panel stagger-2 space-y-3.5 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="bk-eyebrow">Current Session</p>
        <span className="font-mono text-[11px] text-[#9c9890]">
          {state.completedFocusToday} {state.completedFocusToday === 1 ? "session" : "sessions"} ·{" "}
          {state.focusMinutesToday}m today
        </span>
      </div>

      <div className="relative">
        <input
          className="ghost-field pr-9"
          value={state.task}
          onChange={(event) => setTask(event.target.value)}
          placeholder="What are you focusing on?"
        />
        {state.task ? (
          <button
            type="button"
            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md px-1.5 py-0.5 text-xs text-[#9c9890] hover:bg-[var(--surface-hover)] hover:text-[#f0ede6]"
            onClick={() => setTask("")}
            title="Clear task"
          >
            ✕
          </button>
        ) : null}
      </div>

      <div className="flex items-center justify-between pt-0.5">
        <div className="flex items-center gap-2.5">
          <div className="flex gap-1.5">
            {dots.map((dot) => (
              <span
                key={dot}
                className={`h-2 w-2 rounded-full transition-colors ${
                  dot < filled ? "bg-[#e9762b]" : "bg-[#2a2926]"
                }`}
              />
            ))}
          </div>
          <span className="font-mono text-[11px] text-[#9c9890]">
            Cycle {Math.min(filled, state.timer.sessionsUntilLongBreak)}/
            {state.timer.sessionsUntilLongBreak}
          </span>
        </div>

        <span className="rounded border border-[var(--line)] bg-[#070706] px-2 py-0.5 font-mono text-[10.5px] text-[#6e6b64]">
          Space · {state.timerRuntime.running ? "pause" : "start"}
        </span>
      </div>
    </section>
  );

  return (
    <div
      className={`flex min-h-full flex-col ${state.compactMode ? "compact" : ""}`}
      style={{ ["--focus-accent" as string]: mode.color || ringAccent }}
    >
      <AppHeader />
      <ModeAnimeBar />

      {state.compactMode ? (
        <div className="flex flex-1 flex-col gap-3 px-4 pt-3 pb-4">
          {timerCard}
          <input
            className="ghost-field text-center"
            value={state.task}
            onChange={(event) => setTask(event.target.value)}
            placeholder="What are you working on?"
          />
          <div className="mt-auto flex items-center justify-between px-2 pt-1 font-mono text-[11px] text-[#9c9890]">
            <button type="button" className="hover:text-[#f0ede6]" onClick={() => setScreen("library")}>
              Anime
            </button>
            <button type="button" className="hover:text-[#f0ede6]" onClick={() => setScreen("mods")}>
              Mods
            </button>
            <button type="button" className="hover:text-[#f0ede6]" onClick={() => setScreen("webhooks")}>
              Webhooks
            </button>
            <button type="button" className="hover:text-[#f0ede6]" onClick={() => setScreen("settings")}>
              Settings
            </button>
          </div>
        </div>
      ) : (
        <main className="mx-auto grid w-full max-w-5xl flex-1 grid-cols-1 gap-4 px-6 pt-3 pb-6 md:grid-cols-[1.06fr_0.94fr]">
          {timerCard}
          <div className="flex flex-col gap-4">
            {taskCard}
            <div className="stagger-3">
              <DiscordPreview
                preview={preview}
                connected={state.rpcStatus.connected}
                rpcEnabled={state.rpcEnabled}
                hasClientId={Boolean(clientId)}
              />
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
