export interface WebhookEmbedAuthor {
  name: string;
  url?: string;
  icon_url?: string;
}

export interface WebhookEmbedField {
  name: string;
  value: string;
  inline?: boolean;
}

export interface WebhookEmbedMedia {
  url: string;
}

export interface WebhookEmbedFooter {
  text: string;
  icon_url?: string;
}

export interface WebhookEmbed {
  author?: WebhookEmbedAuthor;
  title?: string;
  url?: string;
  description?: string;
  /** 24-bit decimal integer (0x000000..0xFFFFFF) expected by Discord's API. */
  color?: number;
  fields?: WebhookEmbedField[];
  thumbnail?: WebhookEmbedMedia;
  image?: WebhookEmbedMedia;
  footer?: WebhookEmbedFooter;
  /** ISO-8601 timestamp string. */
  timestamp?: string;
}

export interface WebhookPayload {
  username?: string;
  avatar_url?: string;
  content?: string;
  embeds?: WebhookEmbed[];
  tts?: boolean;
  flags?: number;
}

export interface WebhookSendRequest {
  /** Never persisted in exported templates or written to plaintext logs. */
  webhookUrl: string;
  threadId?: string;
  payload: WebhookPayload;
}

export interface WebhookSendResponse {
  ok: boolean;
  kind: "ok" | "rate_limited" | "discord_error" | "network_error";
  status?: number;
  retryAfterMs?: number;
  code?: number;
  message: string;
  errors?: Record<string, unknown>;
}

/** Local message template; strictly excludes webhook URLs. */
export interface WebhookPreset {
  id: string;
  name: string;
  updatedAt: string;
  payload: WebhookPayload;
}

/** Saved locally on-device in a separate vault file, never included in preset exports. */
export interface SavedWebhookTarget {
  id: string;
  label: string;
  url: string;
  threadId?: string;
}
