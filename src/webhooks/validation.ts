import type { WebhookEmbed, WebhookPayload } from "./types";

export const WEBHOOK_URL_REGEX =
  /^https:\/\/(?:ptb\.|canary\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[A-Za-z0-9_-]{10,}(?:\?.*)?$/;

export const LIMITS = {
  content: 2000,
  embeds: 10,
  totalEmbedChars: 6000,
  embedTitle: 256,
  embedDescription: 4096,
  embedFields: 25,
  fieldName: 256,
  fieldValue: 1024,
  authorName: 256,
  footerText: 2048,
} as const;

export function isValidWebhookUrl(url: string): boolean {
  return WEBHOOK_URL_REGEX.test(url.trim());
}

export function hexToDecimalColor(hex: string): number | undefined {
  const cleaned = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return undefined;
  return Number.parseInt(cleaned, 16);
}

export function decimalToHexColor(color?: number): string {
  if (typeof color !== "number" || !Number.isFinite(color) || color < 0) {
    return "#5865f2";
  }
  const clamped = Math.min(0xffffff, Math.max(0, Math.floor(color)));
  return `#${clamped.toString(16).padStart(6, "0")}`;
}

export function countEmbedChars(embed: WebhookEmbed): number {
  let total = 0;
  total += (embed.title ?? "").length;
  total += (embed.description ?? "").length;
  total += (embed.author?.name ?? "").length;
  total += (embed.footer?.text ?? "").length;
  if (Array.isArray(embed.fields)) {
    for (const f of embed.fields) {
      total += (f.name ?? "").length + (f.value ?? "").length;
    }
  }
  return total;
}

export function countTotalEmbedChars(embeds?: WebhookEmbed[]): number {
  if (!Array.isArray(embeds)) return 0;
  return embeds.reduce((sum, embed) => sum + countEmbedChars(embed), 0);
}

export interface PayloadValidationSummary {
  contentChars: number;
  totalEmbedChars: number;
  errors: string[];
  warnings: string[];
}

export function validateWebhookPayload(payload: WebhookPayload): PayloadValidationSummary {
  const errors: string[] = [];
  const warnings: string[] = [];

  const contentChars = (payload.content ?? "").length;
  const embeds = Array.isArray(payload.embeds) ? payload.embeds : [];
  const totalEmbedChars = countTotalEmbedChars(embeds);

  if (contentChars > LIMITS.content) {
    errors.push(`Content exceeds ${LIMITS.content} characters (${contentChars}).`);
  }

  if (embeds.length > LIMITS.embeds) {
    errors.push(`Discord allows at most ${LIMITS.embeds} embeds per message (${embeds.length}).`);
  }

  if (totalEmbedChars > LIMITS.totalEmbedChars) {
    errors.push(
      `Combined embed characters exceed Discord's ${LIMITS.totalEmbedChars} limit (${totalEmbedChars}).`,
    );
  } else if (totalEmbedChars > 5200) {
    warnings.push(
      `Approaching Discord's ${LIMITS.totalEmbedChars} total embed character limit (${totalEmbedChars}).`,
    );
  }

  embeds.forEach((embed, idx) => {
    const label = `Embed #${idx + 1}`;
    if ((embed.title ?? "").length > LIMITS.embedTitle) {
      errors.push(`${label}: title exceeds ${LIMITS.embedTitle} chars.`);
    }
    if ((embed.description ?? "").length > LIMITS.embedDescription) {
      errors.push(`${label}: description exceeds ${LIMITS.embedDescription} chars.`);
    }
    if ((embed.author?.name ?? "").length > LIMITS.authorName) {
      errors.push(`${label}: author name exceeds ${LIMITS.authorName} chars.`);
    }
    if ((embed.footer?.text ?? "").length > LIMITS.footerText) {
      errors.push(`${label}: footer text exceeds ${LIMITS.footerText} chars.`);
    }
    if (Array.isArray(embed.fields)) {
      if (embed.fields.length > LIMITS.embedFields) {
        errors.push(`${label}: max ${LIMITS.embedFields} fields allowed.`);
      }
      embed.fields.forEach((f, fIdx) => {
        if (!f.name.trim()) {
          errors.push(`${label} Field #${fIdx + 1}: name cannot be empty.`);
        } else if (f.name.length > LIMITS.fieldName) {
          errors.push(`${label} Field #${fIdx + 1}: name exceeds ${LIMITS.fieldName} chars.`);
        }
        if (!f.value.trim()) {
          errors.push(`${label} Field #${fIdx + 1}: value cannot be empty.`);
        } else if (f.value.length > LIMITS.fieldValue) {
          errors.push(`${label} Field #${fIdx + 1}: value exceeds ${LIMITS.fieldValue} chars.`);
        }
      });
    }
  });

  const hasContent = Boolean(payload.content && payload.content.trim().length > 0);
  const hasAnyEmbed = embeds.some((e) => !isEmbedEmpty(e));
  if (!hasContent && !hasAnyEmbed) {
    warnings.push("Add message content or at least one embed before sending.");
  }

  return { contentChars, totalEmbedChars, errors, warnings };
}

export function isEmbedEmpty(embed: WebhookEmbed): boolean {
  return (
    !(embed.title?.trim()) &&
    !(embed.description?.trim()) &&
    !(embed.author?.name?.trim()) &&
    !(embed.footer?.text?.trim()) &&
    !(embed.image?.url?.trim()) &&
    !(embed.thumbnail?.url?.trim()) &&
    !(embed.fields && embed.fields.length > 0)
  );
}

/** Strips blank optional fields so Discord API never rejects empty URLs or empty sub-objects. */
export function cleanPayloadForDiscord(payload: WebhookPayload): WebhookPayload {
  const out: WebhookPayload = {};
  if (payload.username?.trim()) out.username = payload.username.trim();
  if (payload.avatar_url?.trim()) out.avatar_url = payload.avatar_url.trim();
  if (payload.content && payload.content.length > 0) out.content = payload.content;
  if (payload.tts) out.tts = true;
  if (typeof payload.flags === "number") out.flags = payload.flags;

  if (Array.isArray(payload.embeds) && payload.embeds.length > 0) {
    const cleanedEmbeds: WebhookEmbed[] = [];
    for (const e of payload.embeds) {
      const ce: WebhookEmbed = {};
      if (e.author?.name?.trim()) {
        ce.author = {
          name: e.author.name,
          ...(e.author.url?.trim() ? { url: e.author.url.trim() } : {}),
          ...(e.author.icon_url?.trim() ? { icon_url: e.author.icon_url.trim() } : {}),
        };
      }
      if (e.title?.trim()) ce.title = e.title;
      if (e.url?.trim() && ce.title) ce.url = e.url.trim();
      if (e.description?.trim()) ce.description = e.description;
      if (typeof e.color === "number" && Number.isFinite(e.color)) {
        ce.color = Math.min(0xffffff, Math.max(0, Math.floor(e.color)));
      }
      if (Array.isArray(e.fields) && e.fields.length > 0) {
        const validFields = e.fields
          .filter((f) => f.name.trim() || f.value.trim())
          .map((f) => ({
            name: f.name || "\u200b",
            value: f.value || "\u200b",
            ...(f.inline ? { inline: true } : {}),
          }));
        if (validFields.length > 0) ce.fields = validFields;
      }
      if (e.thumbnail?.url?.trim()) ce.thumbnail = { url: e.thumbnail.url.trim() };
      if (e.image?.url?.trim()) ce.image = { url: e.image.url.trim() };
      if (e.footer?.text?.trim()) {
        ce.footer = {
          text: e.footer.text,
          ...(e.footer.icon_url?.trim() ? { icon_url: e.footer.icon_url.trim() } : {}),
        };
      }
      if (e.timestamp?.trim()) ce.timestamp = e.timestamp.trim();

      if (Object.keys(ce).length > 0) {
        cleanedEmbeds.push(ce);
      }
    }
    if (cleanedEmbeds.length > 0) out.embeds = cleanedEmbeds;
  }

  return out;
}

export function createDefaultPayload(): WebhookPayload {
  return {
    username: "Focus Companion",
    content: "Welcome to **Webhook Studio** — edit visually or in raw JSON.",
    embeds: [
      {
        title: "Release v0.2 Announcement",
        description:
          "Manage **Vencord** and **BetterDiscord** themes, toggle plugins, and craft rich embeds right from Focus.\n\n> Tip: Everything stays 100% local on your machine.",
        color: 0x5865f2,
        fields: [
          { name: "Status", value: "`Online`", inline: true },
          { name: "License", value: "GPL-3.0", inline: true },
        ],
        footer: { text: "Sent via Focus Webhook Studio" },
        timestamp: new Date().toISOString(),
      },
    ],
  };
}
