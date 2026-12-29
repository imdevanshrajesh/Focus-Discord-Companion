import { useState } from "react";
import { formatCss } from "../../mods/cssFormat";
import { CodeEditor } from "../CodeEditor";

export function CustomCssTab({
  filePath,
  savedContent,
  draft,
  onDraftChange,
  onSave,
  onRevert,
}: {
  filePath: string;
  savedContent: string;
  draft: string;
  onDraftChange: (next: string) => void;
  onSave: () => Promise<void>;
  onRevert: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [savedPulse, setSavedPulse] = useState(false);
  const isDirty = draft !== savedContent;

  async function handleSave() {
    setSaving(true);
    try {
      await onSave();
      setSavedPulse(true);
      window.setTimeout(() => setSavedPulse(false), 1800);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[#070706] px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              isDirty
                ? "bg-[#d99b26]"
                : savedPulse
                  ? "bg-[#4ead6b]"
                  : "bg-[#6e6b64]"
            }`}
          />
          <span className="truncate font-mono text-[11px] text-[#9c9890]" title={filePath}>
            {filePath}
          </span>
          {isDirty ? (
            <span className="shrink-0 rounded border border-[#d99b26]/40 bg-[#d99b26]/12 px-2 py-0.5 font-mono text-[10px] font-medium text-[#d99b26]">
              Unsaved
            </span>
          ) : savedPulse ? (
            <span className="shrink-0 rounded border border-[#4ead6b]/40 bg-[#4ead6b]/12 px-2 py-0.5 font-mono text-[10px] font-medium text-[#4ead6b]">
              Saved
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onDraftChange(formatCss(draft))}
            className="bk-btn-ghost px-3 py-1.5 font-mono text-[11px]"
          >
            Format
          </button>
          <button
            type="button"
            disabled={!isDirty}
            onClick={onRevert}
            className="bk-btn-ghost px-3 py-1.5 font-mono text-[11px]"
          >
            Revert
          </button>
          <button
            type="button"
            disabled={saving || !isDirty}
            onClick={() => void handleSave()}
            className="bk-btn-primary px-3.5 py-1.5 font-mono text-[11px]"
          >
            {saving ? "Saving…" : "Save CSS"}
          </button>
        </div>
      </div>

      <div className="h-[400px]">
        <CodeEditor
          value={draft}
          onChange={onDraftChange}
          language="css"
          placeholder="/* Add your custom Discord CSS overrides here (Cmd/Ctrl + S to save) */"
          onSaveShortcut={() => {
            if (isDirty) void handleSave();
          }}
          minHeight="400px"
        />
      </div>
    </div>
  );
}
