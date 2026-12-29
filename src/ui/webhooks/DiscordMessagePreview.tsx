import { openUrl } from "@tauri-apps/plugin-opener";
import { DiscordMarkdown } from "../../webhooks/markdown";
import type { WebhookEmbed, WebhookPayload } from "../../webhooks/types";
import { decimalToHexColor, isEmbedEmpty } from "../../webhooks/validation";

function formatDiscordTimestamp(iso?: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  const timeStr = date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (sameDay) return `Today at ${timeStr}`;
  return `${date.toLocaleDateString()} ${timeStr}`;
}

export function DiscordMessagePreview({
  payload,
  threadId,
}: {
  payload: WebhookPayload;
  threadId?: string;
}) {
  const username = payload.username?.trim() || "Webhook";
  const avatarUrl = payload.avatar_url?.trim();
  const embeds = (payload.embeds ?? []).filter((e) => !isEmbedEmpty(e));
  const nowLabel = `Today at ${new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;

  return (
    <div className="discord-selectable flex h-full flex-col overflow-hidden rounded-xl border border-[var(--line-strong)] bg-[#313338] shadow-xl">
      {/* Mock Discord Channel Bar */}
      <div className="flex items-center justify-between border-b border-[#1e1f22] bg-[#2b2d31] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold text-[#80848e]">#</span>
          <span className="text-xs font-bold text-[#f2f3f5]">webhook-preview</span>
          {threadId?.trim() ? (
            <span className="rounded bg-[#3f4147] px-1.5 py-0.5 font-mono text-[10px] text-[#b5bac1]">
              thread:{threadId.trim()}
            </span>
          ) : null}
        </div>
        <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#949ba4]">
          Discord Preview
        </span>
      </div>

      {/* Chat Viewport */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="flex items-start gap-3.5">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt=""
              className="mt-0.5 h-10 w-10 shrink-0 rounded-full bg-[#1e1f22] object-cover"
            />
          ) : (
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#5865f2] text-sm font-extrabold text-white">
              {username.slice(0, 1).toUpperCase()}
            </div>
          )}

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[15px] font-semibold text-[#f2f3f5]">{username}</span>
              <span className="inline-flex items-center rounded-[3px] bg-[#5865f2] px-1 py-[1px] text-[10px] font-bold tracking-wide text-white">
                APP
              </span>
              <span className="text-[11px] font-medium text-[#949ba4]">{nowLabel}</span>
            </div>

            {payload.content ? (
              <DiscordMarkdown text={payload.content} />
            ) : embeds.length === 0 ? (
              <p className="text-xs italic text-[#949ba4]">
                Start typing message content or add an embed to preview how it will appear in
                Discord.
              </p>
            ) : null}

            {embeds.length > 0 ? (
              <div className="space-y-2 pt-1">
                {embeds.map((embed, idx) => (
                  <EmbedCard key={idx} embed={embed} />
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function EmbedCard({ embed }: { embed: WebhookEmbed }) {
  const accent =
    typeof embed.color === "number" ? decimalToHexColor(embed.color) : "#1e1f22";
  const fields = embed.fields ?? [];

  return (
    <div
      className="max-w-[520px] overflow-hidden rounded-[4px] bg-[#2b2d31] py-3 pr-4 pl-3.5 shadow-sm"
      style={{ borderLeft: `4px solid ${accent}` }}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-1.5">
          {embed.author?.name ? (
            <div className="flex items-center gap-2">
              {embed.author.icon_url ? (
                <img
                  src={embed.author.icon_url}
                  alt=""
                  className="h-5 w-5 rounded-full object-cover"
                />
              ) : null}
              {embed.author.url ? (
                <a
                  href={embed.author.url}
                  onClick={(e) => {
                    e.preventDefault();
                    void openUrl(embed.author!.url!).catch(() => undefined);
                  }}
                  className="text-xs font-semibold text-white hover:underline"
                >
                  {embed.author.name}
                </a>
              ) : (
                <span className="text-xs font-semibold text-white">{embed.author.name}</span>
              )}
            </div>
          ) : null}

          {embed.title ? (
            embed.url ? (
              <a
                href={embed.url}
                onClick={(e) => {
                  e.preventDefault();
                  void openUrl(embed.url!).catch(() => undefined);
                }}
                className="block break-words text-[15px] font-bold text-[#00a8fc] hover:underline"
              >
                {embed.title}
              </a>
            ) : (
              <h4 className="break-words text-[15px] font-bold text-white">{embed.title}</h4>
            )
          ) : null}

          {embed.description ? (
            <div className="text-[13.5px] leading-[1.35rem]">
              <DiscordMarkdown text={embed.description} />
            </div>
          ) : null}

          {fields.length > 0 ? (
            <div className="grid grid-cols-12 gap-x-3 gap-y-2 pt-1">
              {fields.map((field, fIdx) => (
                <div
                  key={fIdx}
                  className={field.inline ? "col-span-4 min-w-0" : "col-span-12 min-w-0"}
                >
                  <p className="mb-0.5 break-words text-[13px] font-bold text-[#f2f3f5]">
                    {field.name || "\u200b"}
                  </p>
                  <div className="text-[13px]">
                    <DiscordMarkdown text={field.value || "\u200b"} />
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {embed.thumbnail?.url ? (
          <img
            src={embed.thumbnail.url}
            alt=""
            className="h-20 w-20 shrink-0 rounded-[4px] bg-[#1e1f22] object-cover"
          />
        ) : null}
      </div>

      {embed.image?.url ? (
        <div className="mt-3">
          <img
            src={embed.image.url}
            alt=""
            className="max-h-72 w-full rounded-[4px] bg-[#1e1f22] object-contain"
          />
        </div>
      ) : null}

      {embed.footer?.text || embed.timestamp ? (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11.5px] font-medium text-[#b5bac1]">
          {embed.footer?.icon_url ? (
            <img
              src={embed.footer.icon_url}
              alt=""
              className="h-4 w-4 rounded-full object-cover"
            />
          ) : null}
          {embed.footer?.text ? <span>{embed.footer.text}</span> : null}
          {embed.footer?.text && embed.timestamp ? <span>•</span> : null}
          {embed.timestamp ? <span>{formatDiscordTimestamp(embed.timestamp)}</span> : null}
        </div>
      ) : null}
    </div>
  );
}
