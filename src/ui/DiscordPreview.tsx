import { openUrl } from "@tauri-apps/plugin-opener";
import type { PresencePreview } from "../types";

export function DiscordPreview({
  preview,
  connected,
  rpcEnabled,
  hasClientId,
}: {
  preview: PresencePreview;
  connected?: boolean;
  rpcEnabled?: boolean;
  hasClientId?: boolean;
}) {
  const badgeLabel = !rpcEnabled
    ? "RPC Off"
    : !hasClientId
      ? "Offline Preview"
      : connected
        ? "Live on Discord"
        : "Waiting for Discord";

  return (
    <section className="panel no-drag p-4 text-left">
      <div className="mb-2.5 flex items-center justify-between">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-white/65">
          Discord Rich Presence
        </p>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
            connected && rpcEnabled && hasClientId
              ? "bg-emerald-500/20 text-emerald-200"
              : "bg-white/10 text-white/65"
          }`}
        >
          {badgeLabel}
        </span>
      </div>

      <div className="rounded-xl border border-white/5 bg-[#111214] p-3.5 shadow-inner">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-white/50">
          {preview.headerKind}
        </p>
        <div className="flex items-center gap-3.5">
          <div className="relative shrink-0">
            {preview.largeImage ? (
              <img
                src={preview.largeImage}
                alt={preview.largeText || ""}
                title={preview.largeText || ""}
                className="gif-thumb h-16 w-16 rounded-xl"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-[#5865f2] text-xl font-extrabold">
                {preview.appName.slice(0, 1)}
              </div>
            )}
            {preview.smallImage ? (
              <img
                src={preview.smallImage}
                alt={preview.smallText || ""}
                title={preview.smallText || ""}
                className="gif-thumb absolute -right-1.5 -bottom-1.5 h-6 w-6 rounded-full ring-2 ring-[#111214]"
              />
            ) : null}
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="truncate text-sm font-extrabold text-white">{preview.appName}</p>
            <p className="truncate text-[13px] font-medium text-white/85">{preview.details}</p>
            <p className="truncate text-xs text-white/60">{preview.state}</p>
            {preview.timeLabel ? (
              <p className="pt-0.5 text-xs font-bold text-[#23a559]">{preview.timeLabel}</p>
            ) : null}
          </div>
        </div>

        {preview.buttons.length > 0 ? (
          <div
            className={`mt-3 grid gap-2 ${
              preview.buttons.length === 1 ? "grid-cols-1" : "grid-cols-2"
            }`}
          >
            {preview.buttons.map((button) => (
              <button
                key={`${button.label}-${button.url}`}
                type="button"
                title={button.url}
                onClick={() => {
                  void openUrl(button.url).catch(() => undefined);
                }}
                className="truncate rounded-md bg-[#2b2d31] px-2.5 py-2 text-center text-xs font-bold text-white/90 transition hover:bg-[#383a40]"
              >
                {button.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
