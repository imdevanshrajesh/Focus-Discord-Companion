import type { ModConfigError } from "../../mods/types";

export function RecoveryBanner({
  error,
  onRestoreBackup,
  onDismiss,
  restoring,
}: {
  error: ModConfigError | string;
  onRestoreBackup?: () => void;
  onDismiss?: () => void;
  restoring?: boolean;
}) {
  const isStructured = typeof error !== "string";
  const code = isStructured ? error.code : "IO_ERROR";
  const message = isStructured ? error.message : error;
  const canRestore = isStructured && error.hasBackup && Boolean(onRestoreBackup);

  const heading =
    code === "MALFORMED_JSON"
      ? "Config JSON is malformed — file was not overwritten"
      : code === "LOCKED_FILE"
        ? "File is locked by another process (close Discord and retry)"
        : code === "PERMISSION_DENIED"
          ? "Permission denied accessing mod folder"
          : "Could not complete operation";

  return (
    <div
      data-no-drag
      className="page-enter flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#d99b26]/45 bg-[#d99b26]/10 px-4 py-3 text-left"
    >
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-mono text-xs font-semibold tracking-wide text-[#d99b26]">{heading}</p>
        <p className="break-words text-xs leading-5 text-[#f0ede6]/85">{message}</p>
        {isStructured && error.filePath ? (
          <p className="truncate font-mono text-[11px] text-[#9c9890]">{error.filePath}</p>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {canRestore ? (
          <button
            type="button"
            disabled={restoring}
            onClick={onRestoreBackup}
            className="rounded-lg bg-[#d99b26] px-3 py-1.5 font-mono text-xs font-semibold text-[#0a0a09] transition hover:opacity-90 disabled:opacity-50"
          >
            {restoring ? "Restoring…" : "Restore from .bak"}
          </button>
        ) : null}
        {onDismiss ? (
          <button
            type="button"
            onClick={onDismiss}
            className="bk-btn-ghost px-2.5 py-1.5 font-mono text-xs"
          >
            Dismiss
          </button>
        ) : null}
      </div>
    </div>
  );
}
