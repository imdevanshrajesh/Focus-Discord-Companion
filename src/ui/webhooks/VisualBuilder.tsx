import { useState } from "react";
import type { WebhookEmbed, WebhookEmbedField, WebhookPayload } from "../../webhooks/types";
import {
  countEmbedChars,
  decimalToHexColor,
  hexToDecimalColor,
  LIMITS,
} from "../../webhooks/validation";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  CopyIcon,
  PlusIcon,
  TrashIcon,
} from "../Icons";

const COLOR_SWATCHES = [
  "#e9762b",
  "#4ead6b",
  "#6a9fd8",
  "#a78bfa",
  "#d99b26",
  "#5865f2",
] as const;

export function VisualBuilder({
  payload,
  onChange,
}: {
  payload: WebhookPayload;
  onChange: (next: WebhookPayload) => void;
}) {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);
  const embeds = payload.embeds ?? [];
  const contentLen = (payload.content ?? "").length;

  function patchPayload(partial: Partial<WebhookPayload>) {
    onChange({ ...payload, ...partial });
  }

  function updateEmbed(index: number, nextEmbed: WebhookEmbed) {
    patchPayload({ embeds: embeds.map((e, i) => (i === index ? nextEmbed : e)) });
  }

  function addEmbed() {
    if (embeds.length >= LIMITS.embeds) return;
    const next: WebhookEmbed[] = [
      ...embeds,
      {
        title: `Embed ${embeds.length + 1}`,
        description: "",
        color: 0xe9762b,
      },
    ];
    patchPayload({ embeds: next });
    setExpandedIndex(next.length - 1);
  }

  function moveEmbed(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= embeds.length) return;
    const next = [...embeds];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    patchPayload({ embeds: next });
    if (expandedIndex === index) setExpandedIndex(target);
  }

  function duplicateEmbed(index: number) {
    if (embeds.length >= LIMITS.embeds) return;
    const clone = JSON.parse(JSON.stringify(embeds[index])) as WebhookEmbed;
    const next = [...embeds];
    next.splice(index + 1, 0, clone);
    patchPayload({ embeds: next });
    setExpandedIndex(index + 1);
  }

  function removeEmbed(index: number) {
    const next = embeds.filter((_, i) => i !== index);
    patchPayload({ embeds: next });
    if (expandedIndex === index) setExpandedIndex(next.length > 0 ? Math.max(0, index - 1) : null);
  }

  return (
    <div className="space-y-4">
      {/* Message Profile & Content */}
      <div className="space-y-3 rounded-xl border border-[var(--line)] bg-[#0d0d0c] p-3.5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <label className="block space-y-1 text-[11px] font-semibold text-[#9c9890]">
            <span>Username override</span>
            <input
              value={payload.username ?? ""}
              onChange={(e) => patchPayload({ username: e.target.value })}
              placeholder="Focus Companion"
              className="ghost-field py-2 text-xs"
            />
          </label>
          <label className="block space-y-1 text-[11px] font-semibold text-[#9c9890]">
            <span>Avatar URL override</span>
            <input
              value={payload.avatar_url ?? ""}
              onChange={(e) => patchPayload({ avatar_url: e.target.value })}
              placeholder="https://…/avatar.png"
              className="ghost-field py-2 text-xs"
            />
          </label>
        </div>

        <label className="block space-y-1 text-[11px] font-semibold text-[#9c9890]">
          <div className="flex items-center justify-between">
            <span>Message content</span>
            <span
              className={`font-mono text-[10px] ${
                contentLen > LIMITS.content ? "text-[#e9762b]" : "text-[#6e6b64]"
              }`}
            >
              {contentLen} / {LIMITS.content}
            </span>
          </div>
          <textarea
            rows={3}
            value={payload.content ?? ""}
            onChange={(e) => patchPayload({ content: e.target.value })}
            placeholder="Supports **bold**, *italic*, `code`, > quotes, and [links](https://…)"
            className="ghost-field resize-y py-2 text-xs leading-5"
          />
        </label>
      </div>

      {/* Embeds Header */}
      <div className="flex items-center justify-between">
        <span className="bk-eyebrow">
          Embeds ({embeds.length} / {LIMITS.embeds})
        </span>
        <button
          type="button"
          disabled={embeds.length >= LIMITS.embeds}
          onClick={addEmbed}
          className="bk-btn-primary px-3 py-1.5 font-mono text-[11px]"
        >
          <PlusIcon className="h-3.5 w-3.5" />
          <span>Add Embed</span>
        </button>
      </div>

      {/* Embed Cards */}
      <div className="space-y-2.5">
        {embeds.map((embed, idx) => {
          const open = expandedIndex === idx;
          const hex = decimalToHexColor(embed.color);
          const chars = countEmbedChars(embed);
          const fields = embed.fields ?? [];

          return (
            <div
              key={idx}
              className="overflow-hidden rounded-xl border border-[var(--line)] bg-[#0d0d0c] transition-colors hover:border-[var(--line-strong)]"
            >
              <div
                className="flex cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 transition-colors hover:bg-[var(--surface)]"
                onClick={() => setExpandedIndex(open ? null : idx)}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="h-4 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: hex }}
                  />
                  <span className="truncate text-xs font-semibold text-[#f0ede6]">
                    #{idx + 1} · {embed.title?.trim() || "Untitled embed"}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-[#6e6b64]">
                    {chars} chars
                  </span>
                </div>

                <div
                  className="flex shrink-0 items-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveEmbed(idx, -1)}
                    className="rounded-md p-1 text-[#9c9890] hover:bg-[var(--surface-hover)] hover:text-[#f0ede6] disabled:opacity-25"
                    title="Move up"
                  >
                    <ChevronUpIcon className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === embeds.length - 1}
                    onClick={() => moveEmbed(idx, 1)}
                    className="rounded-md p-1 text-[#9c9890] hover:bg-[var(--surface-hover)] hover:text-[#f0ede6] disabled:opacity-25"
                    title="Move down"
                  >
                    <ChevronDownIcon className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={embeds.length >= LIMITS.embeds}
                    onClick={() => duplicateEmbed(idx)}
                    className="rounded-md p-1 text-[#9c9890] hover:bg-[var(--surface-hover)] hover:text-[#f0ede6] disabled:opacity-25"
                    title="Duplicate embed"
                  >
                    <CopyIcon className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeEmbed(idx)}
                    className="rounded-md p-1 text-[#9c9890] hover:bg-[#e9762b]/15 hover:text-[#e9762b]"
                    title="Delete embed"
                  >
                    <TrashIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {open ? (
                <div className="page-enter space-y-3.5 border-t border-[var(--line)] bg-[#0a0a09] p-3.5">
                  {/* Author */}
                  <div className="space-y-2 rounded-lg border border-[var(--line-faint)] bg-[#111110] p-3">
                    <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#6e6b64]">
                      Author
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <input
                        value={embed.author?.name ?? ""}
                        onChange={(e) =>
                          updateEmbed(idx, {
                            ...embed,
                            author: { ...embed.author, name: e.target.value },
                          })
                        }
                        placeholder="Author name"
                        className="ghost-field py-1.5 text-xs"
                      />
                      <input
                        value={embed.author?.url ?? ""}
                        onChange={(e) =>
                          updateEmbed(idx, {
                            ...embed,
                            author: {
                              name: embed.author?.name ?? "",
                              ...embed.author,
                              url: e.target.value,
                            },
                          })
                        }
                        placeholder="Author URL"
                        className="ghost-field py-1.5 text-xs"
                      />
                      <input
                        value={embed.author?.icon_url ?? ""}
                        onChange={(e) =>
                          updateEmbed(idx, {
                            ...embed,
                            author: {
                              name: embed.author?.name ?? "",
                              ...embed.author,
                              icon_url: e.target.value,
                            },
                          })
                        }
                        placeholder="Author icon URL"
                        className="ghost-field py-1.5 text-xs"
                      />
                    </div>
                  </div>

                  {/* Title & URL */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <label className="block space-y-1 text-[11px] font-semibold text-[#9c9890]">
                      <div className="flex justify-between">
                        <span>Title</span>
                        <span className="font-mono text-[10px] text-[#6e6b64]">
                          {(embed.title ?? "").length}/{LIMITS.embedTitle}
                        </span>
                      </div>
                      <input
                        value={embed.title ?? ""}
                        onChange={(e) => updateEmbed(idx, { ...embed, title: e.target.value })}
                        placeholder="Embed title"
                        className="ghost-field py-1.5 text-xs"
                      />
                    </label>
                    <label className="block space-y-1 text-[11px] font-semibold text-[#9c9890]">
                      <span>Title URL</span>
                      <input
                        value={embed.url ?? ""}
                        onChange={(e) => updateEmbed(idx, { ...embed, url: e.target.value })}
                        placeholder="https://…"
                        className="ghost-field py-1.5 text-xs"
                      />
                    </label>
                  </div>

                  {/* Description */}
                  <label className="block space-y-1 text-[11px] font-semibold text-[#9c9890]">
                    <div className="flex justify-between">
                      <span>Description</span>
                      <span className="font-mono text-[10px] text-[#6e6b64]">
                        {(embed.description ?? "").length}/{LIMITS.embedDescription}
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={embed.description ?? ""}
                      onChange={(e) => updateEmbed(idx, { ...embed, description: e.target.value })}
                      placeholder="Embed body (Markdown supported)"
                      className="ghost-field resize-y py-1.5 text-xs leading-5"
                    />
                  </label>

                  {/* Accent Color */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-[11px] font-semibold text-[#9c9890]">Strip Color</span>
                    <input
                      type="color"
                      value={hex}
                      onChange={(e) => {
                        const dec = hexToDecimalColor(e.target.value);
                        if (dec !== undefined) updateEmbed(idx, { ...embed, color: dec });
                      }}
                      className="h-7 w-9 cursor-pointer rounded border border-[var(--line)] bg-transparent"
                    />
                    <input
                      value={hex}
                      onChange={(e) => {
                        const dec = hexToDecimalColor(e.target.value);
                        if (dec !== undefined) updateEmbed(idx, { ...embed, color: dec });
                      }}
                      className="ghost-field w-24 py-1 font-mono text-xs"
                    />
                    <div className="flex items-center gap-1.5">
                      {COLOR_SWATCHES.map((sw) => (
                        <button
                          key={sw}
                          type="button"
                          onClick={() => {
                            const dec = hexToDecimalColor(sw);
                            if (dec !== undefined) updateEmbed(idx, { ...embed, color: dec });
                          }}
                          className="h-5 w-5 rounded-full border border-white/25 transition-transform hover:scale-110"
                          style={{ backgroundColor: sw }}
                          title={sw}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Fields */}
                  <div className="space-y-2 rounded-lg border border-[var(--line-faint)] bg-[#111110] p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#6e6b64]">
                        Fields ({fields.length} / {LIMITS.embedFields})
                      </span>
                      <button
                        type="button"
                        disabled={fields.length >= LIMITS.embedFields}
                        onClick={() => {
                          const nextFields: WebhookEmbedField[] = [
                            ...fields,
                            { name: "Field", value: "Value", inline: false },
                          ];
                          updateEmbed(idx, { ...embed, fields: nextFields });
                        }}
                        className="bk-btn-ghost px-2.5 py-1 font-mono text-[11px]"
                      >
                        <PlusIcon className="h-3 w-3" />
                        <span>Add Field</span>
                      </button>
                    </div>

                    {fields.map((field, fIdx) => (
                      <div
                        key={fIdx}
                        className="space-y-2 rounded-lg border border-[var(--line)] bg-[#070706] p-2.5"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            value={field.name}
                            onChange={(e) => {
                              const nextFields = fields.map((f, i) =>
                                i === fIdx ? { ...f, name: e.target.value } : f,
                              );
                              updateEmbed(idx, { ...embed, fields: nextFields });
                            }}
                            placeholder="Field name"
                            className="ghost-field flex-1 py-1.5 text-xs"
                          />
                          <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-[#9c9890]">
                            <input
                              type="checkbox"
                              checked={Boolean(field.inline)}
                              onChange={(e) => {
                                const nextFields = fields.map((f, i) =>
                                  i === fIdx ? { ...f, inline: e.target.checked } : f,
                                );
                                updateEmbed(idx, { ...embed, fields: nextFields });
                              }}
                            />
                            <span>Inline</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              const nextFields = fields.filter((_, i) => i !== fIdx);
                              updateEmbed(idx, { ...embed, fields: nextFields });
                            }}
                            className="rounded-md p-1 text-[#9c9890] hover:bg-[#e9762b]/15 hover:text-[#e9762b]"
                            title="Remove field"
                          >
                            <TrashIcon className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={field.value}
                          onChange={(e) => {
                            const nextFields = fields.map((f, i) =>
                              i === fIdx ? { ...f, value: e.target.value } : f,
                            );
                            updateEmbed(idx, { ...embed, fields: nextFields });
                          }}
                          placeholder="Field value"
                          className="ghost-field resize-y py-1.5 text-xs"
                        />
                      </div>
                    ))}
                  </div>

                  {/* Images */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <label className="block space-y-1 text-[11px] font-semibold text-[#9c9890]">
                      <span>Thumbnail URL</span>
                      <input
                        value={embed.thumbnail?.url ?? ""}
                        onChange={(e) =>
                          updateEmbed(idx, {
                            ...embed,
                            thumbnail: e.target.value ? { url: e.target.value } : undefined,
                          })
                        }
                        placeholder="https://…/thumb.png"
                        className="ghost-field py-1.5 text-xs"
                      />
                    </label>
                    <label className="block space-y-1 text-[11px] font-semibold text-[#9c9890]">
                      <span>Image URL</span>
                      <input
                        value={embed.image?.url ?? ""}
                        onChange={(e) =>
                          updateEmbed(idx, {
                            ...embed,
                            image: e.target.value ? { url: e.target.value } : undefined,
                          })
                        }
                        placeholder="https://…/banner.png"
                        className="ghost-field py-1.5 text-xs"
                      />
                    </label>
                  </div>

                  {/* Footer & Timestamp */}
                  <div className="space-y-2 rounded-lg border border-[var(--line-faint)] bg-[#111110] p-3">
                    <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#6e6b64]">
                      Footer &amp; Timestamp
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        value={embed.footer?.text ?? ""}
                        onChange={(e) =>
                          updateEmbed(idx, {
                            ...embed,
                            footer: { ...embed.footer, text: e.target.value },
                          })
                        }
                        placeholder="Footer text"
                        className="ghost-field py-1.5 text-xs"
                      />
                      <input
                        value={embed.footer?.icon_url ?? ""}
                        onChange={(e) =>
                          updateEmbed(idx, {
                            ...embed,
                            footer: {
                              text: embed.footer?.text ?? "",
                              ...embed.footer,
                              icon_url: e.target.value,
                            },
                          })
                        }
                        placeholder="Footer icon URL"
                        className="ghost-field py-1.5 text-xs"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        value={embed.timestamp ?? ""}
                        onChange={(e) => updateEmbed(idx, { ...embed, timestamp: e.target.value })}
                        placeholder="ISO-8601 timestamp"
                        className="ghost-field flex-1 py-1.5 font-mono text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateEmbed(idx, { ...embed, timestamp: new Date().toISOString() })
                        }
                        className="bk-btn-ghost px-2.5 py-1.5 font-mono text-[11px]"
                      >
                        Now
                      </button>
                      {embed.timestamp ? (
                        <button
                          type="button"
                          onClick={() => updateEmbed(idx, { ...embed, timestamp: undefined })}
                          className="bk-btn-ghost px-2 py-1.5 font-mono text-[11px] text-[#9c9890]"
                        >
                          Clear
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
