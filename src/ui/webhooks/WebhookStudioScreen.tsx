import { useEffect, useMemo, useState } from "react";
import {
  formatDiscordValidationErrors,
  loadSavedWebhookTargets,
  loadWebhookPresets,
  saveSavedWebhookTargets,
  saveWebhookPresets,
  sendDiscordWebhook,
} from "../../webhooks/client";
import type {
  SavedWebhookTarget,
  WebhookPayload,
  WebhookPreset,
  WebhookSendResponse,
} from "../../webhooks/types";
import {
  createDefaultPayload,
  isValidWebhookUrl,
  LIMITS,
  validateWebhookPayload,
} from "../../webhooks/validation";
import { AppHeader } from "../AppHeader";
import { BookmarkIcon, EyeIcon, EyeOffIcon, SendIcon, SparklesIcon, TrashIcon } from "../Icons";
import { DiscordMessagePreview } from "./DiscordMessagePreview";
import { JsonEditorPane } from "./JsonEditorPane";
import { PresetsModal } from "./PresetsModal";
import { VisualBuilder } from "./VisualBuilder";

const QUICK_STARTERS: Array<{ id: string; label: string; build: () => WebhookPayload }> = [
  {
    id: "release",
    label: "Release Notes",
    build: () => createDefaultPayload(),
  },
  {
    id: "status",
    label: "Service Status",
    build: () => ({
      username: "Focus Monitor",
      content: "",
      embeds: [
        {
          title: "All Systems Operational",
          description: "API gateway, Discord RPC bridge, and webhook dispatcher are healthy.",
          color: 0x4ead6b,
          fields: [
            { name: "Latency", value: "`18 ms`", inline: true },
            { name: "Uptime", value: "`99.98%`", inline: true },
            { name: "Region", value: "`Global`", inline: true },
          ],
          footer: { text: "Focus by BuildKRE" },
          timestamp: new Date().toISOString(),
        },
      ],
    }),
  },
  {
    id: "alert",
    label: "Announcement",
    build: () => ({
      username: "BuildKRE Dispatch",
      content: "**Heads up!** New update rolling out shortly.",
      embeds: [
        {
          author: { name: "BuildKRE Studio", url: "https://buildkre.com" },
          title: "Focus v0.2 — Companion Suite",
          description:
            "Manage Vencord & BetterDiscord themes, toggle plugins safely with `.bak` backups, and send formatted webhooks.",
          color: 0xe9762b,
          footer: { text: "Sent from Focus Webhook Studio" },
        },
      ],
    }),
  },
];

export function WebhookStudioScreen() {
  const [webhookUrl, setWebhookUrl] = useState("");
  const [threadId, setThreadId] = useState("");
  const [revealUrl, setRevealUrl] = useState(false);

  const [payload, setPayload] = useState<WebhookPayload>(() => createDefaultPayload());
  const [editorMode, setEditorMode] = useState<"visual" | "json">("visual");
  const [rawJson, setRawJson] = useState<string>(() =>
    JSON.stringify(createDefaultPayload(), null, 2),
  );
  const [jsonError, setJsonError] = useState<string | null>(null);

  const [sending, setSending] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState<number>(0);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [lastResponse, setLastResponse] = useState<WebhookSendResponse | null>(null);

  const [presets, setPresets] = useState<WebhookPreset[]>([]);
  const [showPresets, setShowPresets] = useState(false);

  const [savedTargets, setSavedTargets] = useState<SavedWebhookTarget[]>([]);
  const [savingTargetLabel, setSavingTargetLabel] = useState(false);
  const [targetLabelInput, setTargetLabelInput] = useState("");

  useEffect(() => {
    void loadWebhookPresets().then(setPresets);
    void loadSavedWebhookTargets().then(setSavedTargets);
  }, []);

  useEffect(() => {
    if (cooldownUntil <= Date.now()) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowTick(now);
      if (now >= cooldownUntil) {
        window.clearInterval(id);
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [cooldownUntil]);

  const cooldownSecs = Math.max(0, Math.ceil((cooldownUntil - nowTick) / 1000));
  const urlTrimmed = webhookUrl.trim();
  const urlValid = urlTrimmed.length > 0 && isValidWebhookUrl(urlTrimmed);
  const validation = useMemo(() => validateWebhookPayload(payload), [payload]);

  function handleVisualChange(next: WebhookPayload) {
    setPayload(next);
    setRawJson(JSON.stringify(next, null, 2));
    setJsonError(null);
  }

  function handleRawJsonChange(nextText: string) {
    setRawJson(nextText);
    try {
      const parsed = JSON.parse(nextText) as unknown;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        setJsonError("Root JSON value must be an object.");
        return;
      }
      setPayload(parsed as WebhookPayload);
      setJsonError(null);
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : "Invalid JSON");
    }
  }

  async function handleSend() {
    if (!urlValid || sending || cooldownSecs > 0 || validation.errors.length > 0 || jsonError) {
      return;
    }
    setSending(true);
    setLastResponse(null);
    try {
      const res = await sendDiscordWebhook({
        webhookUrl: urlTrimmed,
        threadId: threadId.trim() || undefined,
        payload,
      });
      setLastResponse(res);
      if (!res.ok && res.kind === "rate_limited" && res.retryAfterMs) {
        const until = Date.now() + res.retryAfterMs;
        setNowTick(Date.now());
        setCooldownUntil(until);
      }
    } catch (err) {
      setLastResponse({
        ok: false,
        kind: "network_error",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setSending(false);
    }
  }

  async function handleSaveTarget() {
    const label = targetLabelInput.trim();
    if (!label || !urlValid) return;
    const next: SavedWebhookTarget[] = [
      ...savedTargets,
      {
        id: crypto.randomUUID?.() ?? `wh-${Date.now()}`,
        label,
        url: urlTrimmed,
        threadId: threadId.trim() || undefined,
      },
    ];
    setSavedTargets(next);
    await saveSavedWebhookTargets(next);
    setTargetLabelInput("");
    setSavingTargetLabel(false);
  }

  async function handleDeleteTarget(id: string) {
    const next = savedTargets.filter((t) => t.id !== id);
    setSavedTargets(next);
    await saveSavedWebhookTargets(next);
  }

  const flattenedDiscordErrors = lastResponse?.errors
    ? formatDiscordValidationErrors(lastResponse.errors)
    : [];

  const embedBudgetPct = Math.min(100, Math.round((validation.totalEmbedChars / LIMITS.totalEmbedChars) * 100));

  return (
    <div className="flex min-h-full flex-col pb-6">
      <AppHeader />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-6 pt-5">
        {/* Webhook Target Dispatch Bar */}
        <section className="panel panel-crosshair stagger-1 space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="bk-eyebrow">Target Endpoint</span>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#6e6b64]">
                <SparklesIcon className="h-3 w-3 text-[#e9762b]" />
                <span>Starters:</span>
              </span>
              {QUICK_STARTERS.map((starter) => (
                <button
                  key={starter.id}
                  type="button"
                  onClick={() => handleVisualChange(starter.build())}
                  className="rounded-md border border-[var(--line)] bg-[#070706] px-2.5 py-1 font-mono text-[10.5px] text-[#9c9890] transition hover:border-[var(--line-strong)] hover:text-[#f0ede6]"
                >
                  {starter.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleVisualChange({ content: "", embeds: [] })}
                className="rounded-md border border-[var(--line)] bg-[#070706] px-2.5 py-1 font-mono text-[10.5px] text-[#6e6b64] transition hover:border-[var(--line-strong)] hover:text-[#f0ede6]"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[260px] flex-1">
              <input
                type={revealUrl ? "text" : "password"}
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://discord.com/api/webhooks/123456789/token…"
                autoComplete="off"
                spellCheck={false}
                className="ghost-field py-2.5 pr-28 font-mono text-xs"
              />
              <div className="absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center gap-1.5">
                {urlTrimmed ? (
                  <span
                    className={`rounded border px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase ${
                      urlValid
                        ? "border-[#4ead6b]/40 bg-[#4ead6b]/15 text-[#4ead6b]"
                        : "border-[#e9762b]/40 bg-[#e9762b]/15 text-[#e9762b]"
                    }`}
                  >
                    {urlValid ? "Valid URL" : "Invalid"}
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={() => setRevealUrl(!revealUrl)}
                  className="rounded-md p-1 text-[#9c9890] transition hover:bg-[var(--surface-hover)] hover:text-[#f0ede6]"
                  title={revealUrl ? "Mask webhook URL" : "Reveal webhook URL"}
                >
                  {revealUrl ? <EyeOffIcon className="h-3.5 w-3.5" /> : <EyeIcon className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <input
              value={threadId}
              onChange={(e) => setThreadId(e.target.value.replace(/[^\d]/g, ""))}
              placeholder="Thread ID (optional)"
              className="ghost-field w-40 py-2.5 font-mono text-xs"
            />

            <button
              type="button"
              onClick={() => setShowPresets(true)}
              className="bk-btn-ghost px-3.5 py-2.5 font-mono text-xs"
            >
              <BookmarkIcon className="h-3.5 w-3.5" />
              <span>Presets ({presets.length})</span>
            </button>

            <button
              type="button"
              disabled={
                !urlValid ||
                sending ||
                cooldownSecs > 0 ||
                validation.errors.length > 0 ||
                Boolean(jsonError)
              }
              onClick={() => void handleSend()}
              className="bk-btn-primary px-4 py-2.5 font-mono text-xs uppercase tracking-wider"
            >
              <SendIcon className="h-3.5 w-3.5" />
              <span>
                {cooldownSecs > 0
                  ? `Wait ${cooldownSecs}s`
                  : sending
                    ? "Dispatching…"
                    : "Send"}
              </span>
            </button>
          </div>

          {/* Saved Targets Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line-faint)] pt-2.5 text-[11px] text-[#6e6b64]">
            <div className="flex flex-wrap items-center gap-1.5">
              {savedTargets.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center gap-1 rounded-md border border-[var(--line)] bg-[#070706] py-0.5 pr-1.5 pl-2.5 font-mono text-[11px] text-[#f0ede6]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setWebhookUrl(t.url);
                      setThreadId(t.threadId ?? "");
                    }}
                    className="hover:text-[#e9762b]"
                  >
                    {t.label}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteTarget(t.id)}
                    className="rounded p-0.5 text-[#6e6b64] hover:text-[#e9762b]"
                    title="Remove saved webhook"
                  >
                    <TrashIcon className="h-3 w-3" />
                  </button>
                </div>
              ))}

              {urlValid && !savingTargetLabel ? (
                <button
                  type="button"
                  onClick={() => setSavingTargetLabel(true)}
                  className="rounded-md border border-dashed border-[var(--line-strong)] px-2.5 py-0.5 font-mono text-[10.5px] text-[#9c9890] transition hover:border-[#f0ede6] hover:text-[#f0ede6]"
                >
                  + Save Target Locally
                </button>
              ) : null}

              {savingTargetLabel ? (
                <div className="flex items-center gap-1.5">
                  <input
                    value={targetLabelInput}
                    onChange={(e) => setTargetLabelInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void handleSaveTarget();
                    }}
                    placeholder="#releases"
                    className="ghost-field w-36 py-1 font-mono text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => void handleSaveTarget()}
                    className="bk-btn-primary px-2.5 py-1 text-[11px]"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setSavingTargetLabel(false)}
                    className="bk-btn-ghost px-2 py-1 text-[11px]"
                  >
                    Cancel
                  </button>
                </div>
              ) : null}
            </div>

            <span className="font-mono text-[10.5px]">
              URLs stay strictly on-device and are excluded from templates.
            </span>
          </div>
        </section>

        {/* Response Status */}
        {lastResponse ? (
          <div
            className={`page-enter rounded-xl border px-4 py-3 text-xs ${
              lastResponse.ok
                ? "border-[#4ead6b]/45 bg-[#4ead6b]/10 text-[#f0ede6]"
                : lastResponse.kind === "rate_limited"
                  ? "border-[#d99b26]/50 bg-[#d99b26]/10 text-[#f0ede6]"
                  : "border-[#e9762b]/50 bg-[#e9762b]/12 text-[#f0ede6]"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <p className="font-mono text-xs font-semibold">
                  {lastResponse.ok
                    ? `✓ Delivered (HTTP ${lastResponse.status ?? 200})`
                    : `✕ Error${lastResponse.status ? ` (HTTP ${lastResponse.status})` : ""}${
                        lastResponse.code ? ` · Code ${lastResponse.code}` : ""
                      }: ${lastResponse.message}`}
                </p>
                {flattenedDiscordErrors.length > 0 ? (
                  <ul className="list-disc space-y-0.5 pl-4 font-mono text-[11px] text-[#e9762b]">
                    {flattenedDiscordErrors.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => setLastResponse(null)}
                className="bk-btn-ghost px-2 py-1 text-[11px]"
              >
                Dismiss
              </button>
            </div>
          </div>
        ) : null}

        {/* Validation Warning */}
        {validation.errors.length > 0 || validation.warnings.length > 0 ? (
          <div
            className={`rounded-xl border px-4 py-2.5 text-xs ${
              validation.errors.length > 0
                ? "border-[#e9762b]/45 bg-[#e9762b]/10 text-[#f0ede6]"
                : "border-[#d99b26]/40 bg-[#d99b26]/10 text-[#f0ede6]"
            }`}
          >
            {[...validation.errors, ...validation.warnings].map((msg, idx) => (
              <p key={idx} className="font-medium">
                • {msg}
              </p>
            ))}
          </div>
        ) : null}

        {/* Split-Screen Studio */}
        <div className="stagger-2 grid flex-1 grid-cols-1 gap-4 lg:grid-cols-[1.12fr_0.88fr]">
          {/* Left Pane: Builder / Raw JSON */}
          <section className="panel flex flex-col gap-3.5 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-3">
              <div className="flex items-center gap-1 rounded-lg border border-[var(--line)] bg-[#070706] p-1">
                <button
                  type="button"
                  onClick={() => setEditorMode("visual")}
                  className={`rounded-md px-3 py-1 font-mono text-[11px] font-medium transition ${
                    editorMode === "visual"
                      ? "bg-[#f0ede6] text-[#0a0a09]"
                      : "text-[#9c9890] hover:text-[#f0ede6]"
                  }`}
                >
                  Visual Builder
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!jsonError) setRawJson(JSON.stringify(payload, null, 2));
                    setEditorMode("json");
                  }}
                  className={`rounded-md px-3 py-1 font-mono text-[11px] font-medium transition ${
                    editorMode === "json"
                      ? "bg-[#f0ede6] text-[#0a0a09]"
                      : "text-[#9c9890] hover:text-[#f0ede6]"
                  }`}
                >
                  Raw JSON
                </button>
              </div>

              {/* Character Budget Telemetry Bar */}
              <div className="flex items-center gap-2.5">
                <div className="w-24 overflow-hidden rounded-full bg-[#070706] p-[1px] ring-1 ring-[var(--line)]">
                  <div
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      validation.totalEmbedChars > LIMITS.totalEmbedChars
                        ? "bg-[#e9762b]"
                        : validation.totalEmbedChars > 5200
                          ? "bg-[#d99b26]"
                          : "bg-[#4ead6b]"
                    }`}
                    style={{ width: `${embedBudgetPct}%` }}
                  />
                </div>
                <span className="font-mono text-[11px] text-[#9c9890]">
                  {validation.totalEmbedChars}/{LIMITS.totalEmbedChars} chars
                </span>
              </div>
            </div>

            {editorMode === "visual" ? (
              <VisualBuilder payload={payload} onChange={handleVisualChange} />
            ) : (
              <JsonEditorPane
                rawJson={rawJson}
                parseError={jsonError}
                onChange={handleRawJsonChange}
                onFormat={() => {
                  try {
                    const parsed = JSON.parse(rawJson);
                    setRawJson(JSON.stringify(parsed, null, 2));
                    setJsonError(null);
                  } catch (err) {
                    setJsonError(err instanceof Error ? err.message : "Invalid JSON");
                  }
                }}
              />
            )}
          </section>

          {/* Right Pane: Sticky Live Discord Preview */}
          <section className="space-y-3 lg:sticky lg:top-4 lg:self-start">
            <DiscordMessagePreview payload={payload} threadId={threadId} />

            <div className="panel flex items-center justify-between px-3.5 py-2.5 font-mono text-[11px] text-[#9c9890]">
              <span>
                Embeds:{" "}
                <strong className="text-[#f0ede6]">
                  {payload.embeds?.length ?? 0}/{LIMITS.embeds}
                </strong>
              </span>
              <span>
                Content:{" "}
                <strong className="text-[#f0ede6]">
                  {validation.contentChars}/{LIMITS.content}
                </strong>
              </span>
              <span className={urlValid ? "text-[#4ead6b]" : "text-[#6e6b64]"}>
                {urlValid ? "Ready to dispatch" : "Paste webhook URL"}
              </span>
            </div>
          </section>
        </div>
      </main>

      {showPresets ? (
        <PresetsModal
          presets={presets}
          currentPayload={payload}
          onSaveNew={async (name) => {
            const preset: WebhookPreset = {
              id: crypto.randomUUID?.() ?? `preset-${Date.now()}`,
              name,
              updatedAt: new Date().toISOString(),
              payload: JSON.parse(JSON.stringify(payload)) as WebhookPayload,
            };
            const next = [preset, ...presets];
            setPresets(next);
            await saveWebhookPresets(next);
          }}
          onLoad={(preset) => {
            handleVisualChange(JSON.parse(JSON.stringify(preset.payload)) as WebhookPayload);
          }}
          onRename={async (id, name) => {
            const next = presets.map((p) =>
              p.id === id ? { ...p, name, updatedAt: new Date().toISOString() } : p,
            );
            setPresets(next);
            await saveWebhookPresets(next);
          }}
          onDelete={async (id) => {
            const next = presets.filter((p) => p.id !== id);
            setPresets(next);
            await saveWebhookPresets(next);
          }}
          onClose={() => setShowPresets(false)}
        />
      ) : null}
    </div>
  );
}
