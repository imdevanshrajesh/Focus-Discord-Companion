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
    <div className="mx-auto w-full max-w-5xl space-y-2 px-6 pt-4">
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
                className={`flex shrink-0 items-center gap-2 rounded-lg border py-1.5 pr-3 pl-1.5 text-xs font-semibold transition-all ${
                  active
                    ? "border-[var(--invert)] bg-[var(--invert)] text-[var(--invert-fg)] shadow-sm"
                    : "border-[var(--line)] bg-[#111110] text-[#9c9890] hover:border-[var(--line-strong)] hover:text-[#f0ede6]"
                }`}
                onClick={() => setMode(item.id)}
              >
                {gif ? (
                  <img src={gif} alt="" className="gif-thumb h-5 w-5 rounded-md" />
                ) : (
                  <span
                    className="h-5 w-5 rounded-md border border-white/20"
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
          className="flex shrink-0 items-center gap-1 rounded-lg border border-dashed border-[var(--line-strong)] bg-transparent px-3 py-1.5 font-mono text-[11px] font-medium text-[#9c9890] transition hover:border-[#f0ede6] hover:text-[#f0ede6]"
          onClick={() => setModalMode("create")}
        >
          <PlusIcon className="h-3.5 w-3.5" />
          <span>Profile</span>
        </button>

        {mode.id ? (
          <button
            type="button"
            className="bk-btn-ghost ml-auto shrink-0 px-2.5 py-1.5 font-mono text-[11px]"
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
          <span className="flex shrink-0 items-center gap-1 font-mono text-[10px] font-medium uppercase tracking-wider text-[#6e6b64]">
            <TvIcon className="h-3 w-3" />
            <span>Anime</span>
          </span>
          {state.anime.length > 0 ? (
            <>
              <button
                type="button"
                className={`shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                  !anime
                    ? "border-[var(--line-strong)] bg-[#1c1c1a] text-[#f0ede6]"
                    : "border-[var(--line)] bg-[#111110] text-[#9c9890] hover:text-[#f0ede6]"
                }`}
                onClick={() => equipAnime(null)}
              >
                None
              </button>
              {state.anime.map((item) => {
                const active = anime?.id === item.id;
                const art = item.gifUrl || item.coverUrl;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`flex shrink-0 items-center gap-1.5 rounded-md border py-1 pr-2.5 pl-1 text-xs font-medium transition ${
                      active
                        ? "border-[var(--invert)] bg-[var(--invert)] text-[var(--invert-fg)]"
                        : "border-[var(--line)] bg-[#111110] text-[#9c9890] hover:border-[var(--line-strong)] hover:text-[#f0ede6]"
                    }`}
                    onClick={() => equipAnime(item.id)}
                  >
                    {art ? <img src={art} alt="" className="gif-thumb h-5 w-5 rounded" /> : null}
                    <span className="max-w-32 truncate">{item.name}</span>
                  </button>
                );
              })}
              <button
                type="button"
                className="bk-btn-ghost shrink-0 px-2.5 py-1 font-mono text-[11px]"
                onClick={() => setScreen("library")}
              >
                + Manage
              </button>
            </>
          ) : (
            <button
              type="button"
              className="bk-btn-ghost px-3 py-1 text-xs"
              onClick={() => setScreen("library")}
            >
              + Pick or search anime in Library
            </button>
          )}
        </div>
      ) : null}

      {subPresets.length > 0 ? (
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <span className="flex shrink-0 items-center gap-1 font-mono text-[10px] font-medium uppercase tracking-wider text-[#6e6b64]">
            <SparklesIcon className="h-3 w-3 text-[#e9762b]" />
            <span>{mode.presetGroup === "miku" ? "Miku" : "Game"}</span>
          </span>
          {subPresets.map((preset) => {
            const active =
              mode.defaultDetails === preset.details && mode.defaultState === preset.state;
            return (
              <button
                key={preset.id}
                type="button"
                className={`shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? "border-[var(--invert)] bg-[var(--invert)] text-[var(--invert-fg)]"
                    : "border-[var(--line)] bg-[#111110] text-[#9c9890] hover:border-[var(--line-strong)] hover:text-[#f0ede6]"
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
