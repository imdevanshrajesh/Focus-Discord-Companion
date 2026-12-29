import { ModConfigError, type ModConfigFileKind } from "./types";

export type JsonRecord = Record<string, unknown>;

/**
 * Safely parses a JSON object without crashing or wiping on corruption.
 * Throws a structured `ModConfigError` with `MALFORMED_JSON` and `hasBackup` flag.
 */
export function parseJsonObjectSafe(
  raw: string,
  filePath: string,
  configKind: ModConfigFileKind,
  hasBackup: boolean,
): JsonRecord {
  const trimmed = raw.trim();
  if (!trimmed) return {};

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new ModConfigError({
      code: "MALFORMED_JSON",
      filePath,
      configKind,
      hasBackup,
      message: `Malformed JSON in ${filePath}: ${detail}`,
    });
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new ModConfigError({
      code: "MALFORMED_JSON",
      filePath,
      configKind,
      hasBackup,
      message: `Expected a JSON object in ${filePath}, found ${Array.isArray(parsed) ? "array" : typeof parsed}.`,
    });
  }

  return parsed as JsonRecord;
}

/**
 * Clones an existing JSON object preserving all unknown keys, applies `updater`,
 * and formats as clean pretty-printed JSON.
 */
export function updateJsonPreservingKeys(
  existing: JsonRecord,
  updater: (draft: JsonRecord) => void,
): string {
  const draft: JsonRecord = JSON.parse(JSON.stringify(existing)) as JsonRecord;
  updater(draft);
  return `${JSON.stringify(draft, null, 4)}\n`;
}

export function isModConfigError(err: unknown): err is ModConfigError {
  return err instanceof ModConfigError;
}
