import type { AnimePreset, Mode, PresencePreview, TimerPhase, TimerRuntime } from "../types";
import { animeArtUrl, isHttpUrl, modeArtUrl, phaseArtUrl } from "../media";
import { formatTime, phaseLabel } from "../timer/engine";

export interface MapPresenceInput {
  mode: Mode;
  anime: AnimePreset | null;
  task: string;
  timer: TimerRuntime;
  phaseGifs: Record<TimerPhase, string>;
}

function clamp(text: string, min = 2, max = 128): string {
  const trimmed = text.replace(/\s+/g, " ").trim();
  const value = trimmed.length > 0 ? trimmed : "Focus";
  if (value.length < min) return value.padEnd(min, ".");
  return value.slice(0, max);
}

export function mapPresence(input: MapPresenceInput): PresencePreview {
  const { mode, anime, timer, phaseGifs } = input;
  const task = input.task.trim();
  const watchingAnime = mode.activityType === "watching" ? anime : null;
  const details = watchingAnime
    ? clamp(watchingAnime.name)
    : task
      ? clamp(`${mode.label} • ${task}`)
      : clamp(mode.defaultDetails || mode.label);

  const extra = watchingAnime ? watchingAnime.note || task : mode.defaultState || "";
  let state: string;
  if (timer.running) {
    state = extra ? `${extra} • ${phaseLabel(timer.phase)}` : phaseLabel(timer.phase);
  } else if (timer.endsAt) {
    state = extra ? `${extra} • Paused` : "Paused";
  } else {
    state = extra || "Ready";
  }

  const animeButtons: PresencePreview["buttons"] = [];
  if (watchingAnime?.wikiUrl && isHttpUrl(watchingAnime.wikiUrl)) {
    animeButtons.push({ label: "Wiki", url: watchingAnime.wikiUrl });
  }
  if (watchingAnime?.trailerUrl && isHttpUrl(watchingAnime.trailerUrl) && animeButtons.length < 2) {
    animeButtons.push({ label: "Trailer", url: watchingAnime.trailerUrl });
  }
  const modeButtons = (mode.buttons ?? [])
    .filter((b) => b.label.trim().length > 0 && isHttpUrl(b.url))
    .slice(0, 2)
    .map((b) => ({ label: b.label.trim(), url: b.url.trim() }));
  const buttons = animeButtons.length > 0 ? animeButtons : modeButtons;

  const remaining = timer.running && timer.endsAt ? Math.max(0, timer.endsAt - Date.now()) : 0;
  const timeLabel = timer.running
    ? `${formatTime(timer.remainingMs || remaining)} left`
    : timer.endsAt
      ? "Paused"
      : "";

  const art = pickArt(mode, watchingAnime, timer.phase, phaseGifs);

  const resolvedActivity = watchingAnime ? "watching" : mode.activityType;
  const headerKind =
    resolvedActivity === "watching"
      ? "Watching"
      : resolvedActivity === "listening"
        ? "Listening"
        : resolvedActivity === "competing"
          ? "Competing"
          : "Playing";
  const appName = mode.label.trim() || "Focus";

  return {
    details: clamp(details),
    state: clamp(state),
    activityType: resolvedActivity,
    largeImage: art.largeImage,
    largeText: art.largeText,
    smallImage: art.smallImage,
    smallText: art.smallText,
    end: timer.running && timer.endsAt ? Math.floor(timer.endsAt / 1000) : undefined,
    buttons,
    header: `${headerKind} ${appName}`,
    headerKind,
    appName,
    timeLabel,
  };
}

function pickArt(
  mode: Mode,
  watchingAnime: AnimePreset | null,
  phase: TimerPhase,
  phaseGifs: Record<TimerPhase, string>,
): Pick<PresencePreview, "largeImage" | "largeText" | "smallImage" | "smallText"> {
  const animeArt = animeArtUrl(watchingAnime);
  const modeArt = modeArtUrl(mode);
  const breakArt = phase !== "focus" ? phaseArtUrl(phase, phaseGifs) : undefined;
  const modeSmall = isHttpUrl(mode.smallImage) ? mode.smallImage : undefined;

  if (animeArt) {
    const small =
      breakArt && breakArt !== animeArt
        ? breakArt
        : modeSmall
          ? modeSmall
          : modeArt && modeArt !== animeArt
            ? modeArt
            : undefined;
    return {
      largeImage: animeArt,
      largeText: clamp(watchingAnime?.name || mode.largeText || mode.label),
      smallImage: small,
      smallText:
        small === breakArt
          ? phaseLabel(phase)
          : small === modeSmall
            ? mode.smallText || "Verified Status"
            : mode.label,
    };
  }

  if (breakArt) {
    const small = modeArt && modeArt !== breakArt ? modeArt : modeSmall;
    return {
      largeImage: breakArt,
      largeText: phaseLabel(phase),
      smallImage: small,
      smallText: small === modeSmall ? mode.smallText || "Verified Status" : mode.label,
    };
  }

  return {
    largeImage: modeArt,
    largeText: mode.largeText?.trim() || mode.label,
    smallImage: modeSmall,
    smallText: modeSmall ? mode.smallText || "Verified Status" : undefined,
  };
}
