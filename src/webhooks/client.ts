import { invoke } from "@tauri-apps/api/core";
import type {
  SavedWebhookTarget,
  WebhookPreset,
  WebhookSendRequest,
  WebhookSendResponse,
} from "./types";
import { cleanPayloadForDiscord } from "./validation";

const PRESETS_FALLBACK_KEY = "focus.webhook.presets.v1";
const TARGETS_FALLBACK_KEY = "focus.webhook.targets.v1";

export async function sendDiscordWebhook(req: WebhookSendRequest): Promise<WebhookSendResponse> {
  const cleaned = cleanPayloadForDiscord(req.payload);
  return invoke<WebhookSendResponse>("send_discord_webhook", {
    webhookUrl: req.webhookUrl.trim(),
    threadId: req.threadId?.trim() || null,
    payload: cleaned,
  });
}

export async function loadWebhookPresets(): Promise<WebhookPreset[]> {
  try {
    return await invoke<WebhookPreset[]>("load_webhook_presets");
  } catch {
    try {
      const raw = localStorage.getItem(PRESETS_FALLBACK_KEY);
      return raw ? (JSON.parse(raw) as WebhookPreset[]) : [];
    } catch {
      return [];
    }
  }
}

export async function saveWebhookPresets(presets: WebhookPreset[]): Promise<void> {
  // Security rule: presets strictly store only id, name, updatedAt, and message payload (never webhook URLs).
  const sanitized: WebhookPreset[] = presets.map((p) => ({
    id: p.id,
    name: p.name,
    updatedAt: p.updatedAt,
    payload: p.payload,
  }));
  try {
    await invoke("save_webhook_presets", { presets: sanitized });
  } catch {
    try {
      localStorage.setItem(PRESETS_FALLBACK_KEY, JSON.stringify(sanitized));
    } catch {
      // Ignore storage fallback error
    }
  }
}

export async function loadSavedWebhookTargets(): Promise<SavedWebhookTarget[]> {
  try {
    return await invoke<SavedWebhookTarget[]>("load_saved_webhook_targets");
  } catch {
    try {
      const raw = localStorage.getItem(TARGETS_FALLBACK_KEY);
      return raw ? (JSON.parse(raw) as SavedWebhookTarget[]) : [];
    } catch {
      return [];
    }
  }
}

export async function saveSavedWebhookTargets(targets: SavedWebhookTarget[]): Promise<void> {
  try {
    await invoke("save_saved_webhook_targets", { targets });
  } catch {
    try {
      localStorage.setItem(TARGETS_FALLBACK_KEY, JSON.stringify(targets));
    } catch {
      // Ignore storage fallback error
    }
  }
}

/** Flattens Discord's nested `errors` validation tree into human-readable lines. */
export function formatDiscordValidationErrors(errors?: Record<string, unknown>, prefix = ""): string[] {
  if (!errors || typeof errors !== "object") return [];
  const lines: string[] = [];

  for (const [key, value] of Object.entries(errors)) {
    if (key === "_errors" && Array.isArray(value)) {
      for (const item of value) {
        if (item && typeof item === "object" && "message" in item) {
          const msg = String((item as { message: unknown }).message);
          lines.push(prefix ? `${prefix}: ${msg}` : msg);
        }
      }
    } else if (value && typeof value === "object" && !Array.isArray(value)) {
      const nextPrefix = prefix ? `${prefix}.${key}` : key;
      lines.push(...formatDiscordValidationErrors(value as Record<string, unknown>, nextPrefix));
    }
  }

  return lines;
}
