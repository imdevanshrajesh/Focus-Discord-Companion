import { useState } from "react";
import { CodeEditor } from "../CodeEditor";
import { CopyIcon } from "../Icons";

export function JsonEditorPane({
  rawJson,
  parseError,
  onChange,
  onFormat,
}: {
  rawJson: string;
  parseError: string | null;
  onChange: (next: string) => void;
  onFormat: () => void;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(rawJson);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] text-[#9c9890]">
          Two-way sync · Webhook URLs excluded
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onFormat}
            className="bk-btn-ghost px-2.5 py-1 font-mono text-[11px]"
          >
            Format
          </button>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="bk-btn-ghost px-2.5 py-1 font-mono text-[11px]"
          >
            <CopyIcon className="h-3 w-3" />
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
      </div>

      {parseError ? (
        <div className="rounded-lg border border-[#e9762b]/45 bg-[#e9762b]/12 px-3 py-2 font-mono text-[11px] text-[#f0ede6]">
          JSON Error: {parseError}
        </div>
      ) : null}

      <div className="h-[440px]">
        <CodeEditor
          value={rawJson}
          onChange={onChange}
          language="json"
          placeholder='{\n  "content": "Hello Discord!"\n}'
          minHeight="440px"
        />
      </div>
    </div>
  );
}
