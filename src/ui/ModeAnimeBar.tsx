import { useState } from "react";
import { DCRP_GAME_PRESETS, DCRP_MIKU_PRESETS, type DcrpActivityPreset } from "../dcrp";
import { modeArtUrl } from "../media";
import {
  addProfile,
  currentMode,
  deleteProfile,
  equipAnime,
  equippedAnime,
  setMode,
  setScreen,
  updateMode,
  useAppState,
} from "../store";
import type { Mode } from "../types";
import { EditIcon, PlusIcon, SparklesIcon, TvIcon } from "./Icons";
import { ProfileModal, type ProfileDraft } from "./ProfileModal";

export function ModeAnimeBar() {
  const state = useAppState();
  const mode = currentMode();
  const anime = equippedAnime();
  const [modalMode, setModalMode] = useState<"create" | Mode | null>(null);

  const isWatching = mode.activityType === "watching";
  const subPresets: DcrpActivityPreset[] =
    mode.presetGroup === "miku"
      ? DCRP_MIKU_PRESETS
      : mode.presetGroup === "gaming"
        ? DCRP_GAME_PRESETS
        : [];

  function handleSave(draft: ProfileDraft) {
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
    setModalMode(null);
  }

  function applySubPreset(preset: DcrpActivityPreset) {
    updateMode(mode.id, {
      defaultDetails: preset.details,
      defaultState: preset.state,
      ...(preset.largeImage ? { gifUrl: preset.largeImage } : {}),
      ...(preset.largeText ? { largeText: preset.largeText } : {}),
    });
  }

  return (
    <div className="space-y-2 px-5 pt-3">
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
        {state.modes.map((item) => {
          const active = item.id === mode.id;
          const gif = modeArtUrl(item);
          return (
            <div key={item.id} className="group relative flex shrink-0 items-center">
              <button
                type="button"
                onContextMenu={(event) => {
                  event.preventDefault();
                  setModalMode(item);
                }}
                title="Click to switch · Right-click to edit"
                className={`flex shrink-0 items-center gap-2 rounded-full py-1.5 pr-3.5 pl-1.5 text-xs font-extrabold transition ${
                  active
                    ? "bg-white text-black shadow-md"
                    : "bg-white/14 text-white hover:bg-white/24"
                }`}
                onClick={() => setMode(item.id)}
              >
                {gif ? (
                  <img src={gif} alt="" className="gif-thumb h-6 w-6 rounded-full" />
                ) : (
                  <span
                    className="h-6 w-6 rounded-full border border-white/25"
                    style={{ backgroundColor: item.color }}
                  />
                )}
                <span>{item.label}</span>
              </button>
            </div>
          );
        })}

        <button
          type="button"
          className="flex shrink-0 items-center gap-1 rounded-full border border-dashed border-white/30 bg-white/8 px-3 py-1.5 text-xs font-extrabold text-white/90 transition hover:bg-white/18"
          onClick={() => setModalMode("create")}
        >
          <PlusIcon className="h-3.5 w-3.5" />
          <span>Profile</span>
        </button>

        {mode.id ? (
          <button
            type="button"
            className="ml-auto flex shrink-0 items-center gap-1 rounded-full bg-black/20 px-2.5 py-1.5 text-[11px] font-bold text-white/75 transition hover:bg-black/30 hover:text-white"
            onClick={() => setModalMode(mode)}
            title="Edit active profile"
          >
            <EditIcon className="h-3 w-3" />
            <span>Edit</span>
          </button>
        ) : null}
      </div>

      {isWatching ? (
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
          <span className="flex shrink-0 items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-white/65">
            <TvIcon className="h-3 w-3" />
            <span>Anime</span>
          </span>
          {state.anime.length > 0 ? (
            <>
              <button
                type="button"
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold transition ${
                  !anime
                    ? "bg-white/28 text-white"
                    : "bg-white/10 text-white/75 hover:bg-white/20"
                }`}
                onClick={() => equipAnime(null)}
              >
                No anime
              </button>
              {state.anime.map((item) => {
                const active = anime?.id === item.id;
                const art = item.gifUrl || item.coverUrl;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`flex shrink-0 items-center gap-1.5 rounded-full py-1 pr-3 pl-1 text-xs font-bold transition ${
                      active
                        ? "bg-white text-black shadow-sm"
                        : "bg-white/12 text-white hover:bg-white/22"
                    }`}
                    onClick={() => equipAnime(item.id)}
                  >
                    {art ? <img src={art} alt="" className="gif-thumb h-5 w-5 rounded-full" /> : null}
                    <span className="max-w-32 truncate">{item.name}</span>
                  </button>
                );
              })}
              <button
                type="button"
                className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white/80 hover:bg-white/20"
                onClick={() => setScreen("library")}
              >
                + Manage
              </button>
            </>
          ) : (
            <button
              type="button"
              className="rounded-full bg-white/14 px-3 py-1 text-xs font-bold text-white/85 hover:bg-white/24"
              onClick={() => setScreen("library")}
            >
              + Pick or search anime in Library
            </button>
          )}
        </div>
      ) : null}

      {subPresets.length > 0 ? (
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <span className="flex shrink-0 items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-white/65">
            <SparklesIcon className="h-3 w-3" />
            <span>{mode.presetGroup === "miku" ? "Miku" : "Game"}</span>
          </span>
          {subPresets.map((preset) => {
            const active =
              mode.defaultDetails === preset.details && mode.defaultState === preset.state;
            return (
              <button
                key={preset.id}
                type="button"
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold transition ${
                  active
                    ? "bg-white text-black shadow-sm"
                    : "bg-white/12 text-white/85 hover:bg-white/22"
                }`}
                onClick={() => applySubPreset(preset)}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      ) : null}

      {modalMode ? (
        <ProfileModal
          initial={modalMode === "create" ? null : modalMode}
          title={modalMode === "create" ? "Create Local Profile" : `Edit ${modalMode.label}`}
          onSave={handleSave}
          onDelete={
            modalMode !== "create"
              ? () => {
                  deleteProfile(modalMode.id);
                  setModalMode(null);
                }
              : undefined
          }
          onClose={() => setModalMode(null)}
        />
      ) : null}
    </div>
  );
}
