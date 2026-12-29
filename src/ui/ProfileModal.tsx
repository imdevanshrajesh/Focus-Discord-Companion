import { useState } from "react";
import { openUrl } from "@tauri-apps/plugin-opener";
import { PROFILE_COLORS, SUGGESTED_PROFILE_TEMPLATES } from "../defaults";
import { DCRP_VERIFIED_BADGE } from "../dcrp";
import { droppedHttpUrl } from "../media";
import type { ActivityKind, Mode, PresenceButton } from "../types";

const ACTIVITY_KINDS: { id: ActivityKind; label: string }[] = [
  { id: "playing", label: "Playing" },
  { id: "watching", label: "Watching" },
  { id: "listening", label: "Listening" },
  { id: "competing", label: "Competing" },
];

export interface ProfileDraft {
  id?: string;
  label: string;
  clientId: string;
  activityType: ActivityKind;
  color: string;
  gifUrl: string;
  defaultTask: string;
  defaultDetails: string;
  defaultState: string;
  largeText: string;
  smallImage: string;
  smallText: string;
  buttons: PresenceButton[];
}

export function ProfileModal({
  initial,
  title,
  onSave,
  onDelete,
  onClose,
}: {
  initial?: Mode | null;
  title: string;
  onSave: (draft: ProfileDraft) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [label, setLabel] = useState(initial?.label ?? "");
  const [clientId, setClientId] = useState(initial?.clientId ?? "");
  const [activityType, setActivityType] = useState<ActivityKind>(
    initial?.activityType ?? "playing",
  );
  const [color, setColor] = useState(initial?.color ?? PROFILE_COLORS[0]);
  const [gifUrl, setGifUrl] = useState(initial?.gifUrl ?? "");
  const [defaultTask, setDefaultTask] = useState(initial?.defaultTask ?? "");
  const [defaultDetails, setDefaultDetails] = useState(initial?.defaultDetails ?? "");
  const [defaultState, setDefaultState] = useState(initial?.defaultState ?? "");
  const [largeText, setLargeText] = useState(initial?.largeText ?? "");
  const [smallImage, setSmallImage] = useState(initial?.smallImage ?? "");
  const [smallText, setSmallText] = useState(initial?.smallText ?? "");
  const [btn1Label, setBtn1Label] = useState(initial?.buttons?.[0]?.label ?? "");
  const [btn1Url, setBtn1Url] = useState(initial?.buttons?.[0]?.url ?? "");
  const [btn2Label, setBtn2Label] = useState(initial?.buttons?.[1]?.label ?? "");
  const [btn2Url, setBtn2Url] = useState(initial?.buttons?.[1]?.url ?? "");

  const canSave = label.trim().length > 0;

  return (
    <div
      data-no-drag
      className="fixed inset-0 z-40 flex items-end justify-center overflow-y-auto bg-black/60 p-4 sm:items-center"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        className="panel panel-crosshair page-enter w-full max-w-2xl space-y-4 border-[var(--line-strong)] bg-[#111110] p-5 text-left shadow-2xl"
        onSubmit={(event) => {
          event.preventDefault();
          if (!canSave) return;
          const buttons: PresenceButton[] = [
            { label: btn1Label.trim(), url: btn1Url.trim() },
            { label: btn2Label.trim(), url: btn2Url.trim() },
          ].filter((b) => b.label && b.url);

          onSave({
            id: initial?.id,
            label: label.trim(),
            clientId: clientId.trim(),
            activityType,
            color,
            gifUrl: gifUrl.trim(),
            defaultTask: defaultTask.trim(),
            defaultDetails: defaultDetails.trim(),
            defaultState: defaultState.trim(),
            largeText: largeText.trim(),
            smallImage: smallImage.trim(),
            smallText: smallText.trim(),
            buttons,
          });
        }}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold">{title}</h2>
          <button
            type="button"
            className="rounded-lg px-2.5 py-1 text-xs font-bold text-white/70 hover:bg-white/10"
            onClick={onClose}
          >
            Close
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-3">
            <label className="block text-xs font-bold text-white/75">
              Profile name
              <input
                className="ghost-field mt-1"
                value={label}
                onChange={(event) => setLabel(event.target.value)}
                placeholder="e.g. Studying, Coding, Watching anime"
                autoFocus
              />
            </label>

            <div>
              <div className="flex items-center justify-between text-xs font-bold text-white/75">
                <span>Discord Application ID</span>
                <button
                  type="button"
                  className="underline hover:text-white"
                  onClick={() => {
                    void openUrl("https://discord.com/developers/applications");
                  }}
                >
                  Developer Portal
                </button>
              </div>
              <input
                className="ghost-field mt-1 font-mono text-[13px]"
                value={clientId}
                onChange={(event) => setClientId(event.target.value)}
                placeholder="Paste your Discord Application ID"
              />
            </div>

            <div>
              <p className="mb-1.5 text-xs font-bold text-white/75">Activity type</p>
              <div className="grid grid-cols-4 gap-1.5">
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
              <p className="mb-1.5 text-xs font-bold text-white/75">Theme color</p>
              <div className="flex flex-wrap items-center gap-2">
                {PROFILE_COLORS.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={`Color ${swatch}`}
                    className={`h-6 w-6 rounded-full border-2 ${
                      color.toLowerCase() === swatch.toLowerCase()
                        ? "scale-110 border-white"
                        : "border-transparent"
                    }`}
                    style={{ backgroundColor: swatch }}
                    onClick={() => setColor(swatch)}
                  />
                ))}
                <input
                  type="color"
                  value={color}
                  onChange={(event) => setColor(event.target.value)}
                  className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                  title="Custom color"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs font-bold text-white/75">
                Default details
                <input
                  className="ghost-field mt-1 text-xs"
                  value={defaultDetails}
                  onChange={(event) => setDefaultDetails(event.target.value)}
                  placeholder="Optional line 1"
                />
              </label>
              <label className="block text-xs font-bold text-white/75">
                Default state
                <input
                  className="ghost-field mt-1 text-xs"
                  value={defaultState}
                  onChange={(event) => setDefaultState(event.target.value)}
                  placeholder="Optional line 2"
                />
              </label>
            </div>
          </div>

          <div className="space-y-3">
            <div
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                const dropped = droppedHttpUrl(event);
                if (dropped) setGifUrl(dropped);
              }}
            >
              <p className="mb-1 text-xs font-bold text-white/75">Large GIF / Image URL</p>
              <div className="flex items-center gap-2">
                {gifUrl ? (
                  <img src={gifUrl} alt="" className="gif-thumb h-10 w-10 shrink-0 rounded-lg" />
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 text-[10px] text-white/50">
                    GIF
                  </div>
                )}
                <input
                  className="ghost-field text-xs"
                  value={gifUrl}
                  onChange={(event) => setGifUrl(event.target.value)}
                  placeholder="https://…gif or image URL"
                />
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {SUGGESTED_PROFILE_TEMPLATES.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white/80 hover:bg-white/20"
                    onClick={() => setGifUrl(preset.gifUrl)}
                  >
                    {preset.label}
                  </button>
                ))}
                {gifUrl ? (
                  <button
                    type="button"
                    className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white/60 hover:bg-white/20"
                    onClick={() => setGifUrl("")}
                  >
                    Clear
                  </button>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs font-bold text-white/75">
                Large hover text
                <input
                  className="ghost-field mt-1 text-xs"
                  value={largeText}
                  onChange={(event) => setLargeText(event.target.value)}
                  placeholder="Hover text"
                />
              </label>
              <label className="block text-xs font-bold text-white/75">
                Default task
                <input
                  className="ghost-field mt-1 text-xs"
                  value={defaultTask}
                  onChange={(event) => setDefaultTask(event.target.value)}
                  placeholder="Optional task"
                />
              </label>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-bold text-white/75">
                <span>Small badge URL</span>
                <button
                  type="button"
                  className="underline hover:text-white"
                  onClick={() => {
                    setSmallImage(DCRP_VERIFIED_BADGE);
                    if (!smallText) setSmallText("Verified Status");
                  }}
                >
                  Use Verified Badge
                </button>
              </div>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <input
                  className="ghost-field text-xs"
                  value={smallImage}
                  onChange={(event) => setSmallImage(event.target.value)}
                  placeholder="https://…badge"
                />
                <input
                  className="ghost-field text-xs"
                  value={smallText}
                  onChange={(event) => setSmallText(event.target.value)}
                  placeholder="Badge hover text"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold text-white/75">Discord Buttons (up to 2)</p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  className="ghost-field text-xs"
                  value={btn1Label}
                  onChange={(event) => setBtn1Label(event.target.value)}
                  placeholder="Button 1 label"
                />
                <input
                  className="ghost-field text-xs"
                  value={btn1Url}
                  onChange={(event) => setBtn1Url(event.target.value)}
                  placeholder="https://…"
                />
                <input
                  className="ghost-field text-xs"
                  value={btn2Label}
                  onChange={(event) => setBtn2Label(event.target.value)}
                  placeholder="Button 2 label"
                />
                <input
                  className="ghost-field text-xs"
                  value={btn2Url}
                  onChange={(event) => setBtn2Url(event.target.value)}
                  placeholder="https://…"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          {onDelete ? (
            <button
              type="button"
              className="rounded-lg bg-red-500/20 px-3 py-2 text-xs font-bold text-red-200 hover:bg-red-500/35"
              onClick={onDelete}
            >
              Delete Profile
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button
              type="button"
              className="rounded-lg bg-white/10 px-3.5 py-2 text-xs font-bold hover:bg-white/20"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSave}
              className="rounded-lg bg-white px-4 py-2 text-xs font-extrabold text-black disabled:opacity-40"
            >
              Save Profile
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
