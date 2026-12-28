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
import { durationForPhase, formatTime, PHASE_COLORS, phaseLabel } from "../timer/engine";
import type { PresencePreview, TimerPhase } from "../types";

const PHASES: { id: TimerPhase; label: string; short: string }[] = [
  { id: "focus", label: "Pomodoro", short: "Pomodoro" },
  { id: "shortBreak", label: "Short Break", short: "Short" },
  { id: "longBreak", label: "Long Break", short: "Long" },
];

export function TimerScreen({ preview }: { preview: PresencePreview }) {
  const state = useAppState();
  const mode = currentMode();
  const clientId = activeClientId();
  const bg = PHASE_COLORS[state.timerRuntime.phase] ?? mode.color;
  const dots = Array.from({ length: state.timer.sessionsUntilLongBreak }, (_, i) => i);
  const filled =
    state.timerRuntime.phase === "longBreak"
      ? state.timer.sessionsUntilLongBreak
      : state.timerRuntime.completedInCycle;
  const total = durationForPhase(state.timerRuntime.phase, state.timer);
  const progress = Math.min(1, Math.max(0, 1 - state.timerRuntime.remainingMs / total));

  const timerCard = (
    <section className="panel relative flex flex-col items-center justify-between overflow-hidden px-5 pt-5 pb-6 text-center">
      {preview.largeImage ? (
        <img
          src={preview.largeImage}
          alt=""
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
        />
      ) : null}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/15 via-black/25 to-black/45" />

      <div className="relative flex w-full flex-col items-center">
        <div className="mb-5 flex justify-center gap-1 rounded-full bg-black/25 p-1">
          {PHASES.map((phase) => {
            const active = state.timerRuntime.phase === phase.id;
            return (
              <button
                key={phase.id}
                type="button"
                className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                  active
                    ? "bg-white text-black shadow-sm"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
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
            state.compactMode ? "h-[195px] w-[195px]" : "h-[224px] w-[224px]"
          }`}
        >
          <svg viewBox="0 0 240 240" className="pointer-events-none absolute inset-0 -rotate-90">
            <circle
              cx="120"
              cy="120"
              r="104"
              fill="none"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="10"
            />
            <circle
              cx="120"
              cy="120"
              r="104"
              fill="none"
              stroke="white"
              strokeWidth="10"
              strokeLinecap="round"
              className="transition-[stroke-dashoffset] duration-300 ease-out"
              strokeDasharray={2 * Math.PI * 104}
              strokeDashoffset={2 * Math.PI * 104 * (1 - progress)}
            />
          </svg>
          <div className="pointer-events-none flex flex-col items-center">
            <span className="timer-digits">{formatTime(state.timerRuntime.remainingMs)}</span>
            <span className="mt-1.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-white/70">
              {phaseLabel(state.timerRuntime.phase)}
            </span>
          </div>
        </div>

        <div className="mt-5 flex flex-col items-center gap-3">
          <button
            type="button"
            className="primary-btn flex items-center justify-center gap-2"
            onClick={toggleTimer}
          >
            {state.timerRuntime.running ? (
              <>
                <PauseIcon className="h-4 w-4" />
                <span>PAUSE</span>
              </>
            ) : (
              <>
                <PlayIcon className="h-4 w-4" />
                <span>START</span>
              </>
            )}
          </button>

          <div className="flex items-center justify-center gap-3 text-xs font-extrabold text-white/85">
            <button
              type="button"
              className="flex items-center gap-1.5 rounded-full bg-white/12 px-3.5 py-1.5 transition hover:bg-white/22"
              onClick={resetTimer}
            >
              <ResetIcon className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              className="flex items-center gap-1.5 rounded-full bg-white/12 px-3.5 py-1.5 transition hover:bg-white/22"
              onClick={skipPhase}
            >
              <SkipIcon className="h-3.5 w-3.5" />
              <span>Skip Phase</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );

  const taskCard = (
    <section className="panel space-y-3.5 p-4">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-white/65">
          Current Session
        </p>
        <span className="text-xs font-bold text-white/80">
          {state.completedFocusToday} {state.completedFocusToday === 1 ? "session" : "sessions"} ·{" "}
          {state.focusMinutesToday} min today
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
            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md px-1.5 py-0.5 text-xs font-bold text-white/60 hover:bg-white/15 hover:text-white"
            onClick={() => setTask("")}
            title="Clear task"
          >
            ✕
          </button>
        ) : null}
      </div>

      <div className="flex items-center justify-between pt-0.5">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            {dots.map((dot) => (
              <span
                key={dot}
                className={`h-2.5 w-2.5 rounded-full transition ${
                  dot < filled ? "bg-white shadow-sm" : "bg-white/25"
                }`}
              />
            ))}
          </div>
          <span className="text-xs font-bold text-white/70">
            Cycle {Math.min(filled, state.timer.sessionsUntilLongBreak)}/
            {state.timer.sessionsUntilLongBreak}
          </span>
        </div>

        <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-white/80">
          Space to {state.timerRuntime.running ? "pause" : "start"}
        </span>
      </div>
    </section>
  );

  return (
    <div
      className={`flex min-h-full flex-col ${state.compactMode ? "compact" : ""}`}
      style={{ ["--focus-bg" as string]: bg }}
    >
      <AppHeader />
      <ModeAnimeBar />

      {state.compactMode ? (
        <div className="flex flex-1 flex-col gap-3 px-5 pt-3 pb-4">
          {timerCard}
          <input
            className="ghost-field text-center"
            value={state.task}
            onChange={(event) => setTask(event.target.value)}
            placeholder="What are you working on?"
          />
          <div className="mt-auto flex items-center justify-between px-2 pt-1 text-xs font-extrabold text-white/85">
            <button type="button" className="hover:underline" onClick={() => setScreen("library")}>
              Anime Library
            </button>
            <button type="button" className="hover:underline" onClick={() => setScreen("settings")}>
              Settings
            </button>
          </div>
        </div>
      ) : (
        <main className="mx-auto grid w-full max-w-5xl flex-1 grid-cols-1 gap-4 px-5 pt-3 pb-5 md:grid-cols-[1.08fr_0.92fr]">
          {timerCard}
          <div className="flex flex-col gap-4">
            {taskCard}
            <DiscordPreview
              preview={preview}
              connected={state.rpcStatus.connected}
              rpcEnabled={state.rpcEnabled}
              hasClientId={Boolean(clientId)}
            />
          </div>
        </main>
      )}
    </div>
  );
}
