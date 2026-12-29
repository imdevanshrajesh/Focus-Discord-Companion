export interface ParsedModHeader {
  name?: string;
  author?: string;
  version?: string;
  description?: string;
  source?: string;
  website?: string;
}

/**
 * Extracts BetterDiscord / Vencord style metadata tags (`@name`, `@author`, `@version`,
 * `@description`, `@source`, `@website`) from the leading `/** ... * /` comment block.
 */
export function parseModHeader(content: string): ParsedModHeader {
  const result: ParsedModHeader = {};
  const match = content.match(/^\s*(?:\uFEFF)?\/\*\*?([\s\S]*?)\*\//);
  if (!match) return result;

  const block = match[1];
  const lines = block.split(/\r?\n/);

  for (const rawLine of lines) {
    const cleaned = rawLine.replace(/^\s*\*?\s*/, "").trim();
    const tagMatch = cleaned.match(/^@(name|author|version|description|source|website)\s+(.+)$/i);
    if (!tagMatch) continue;
    const key = tagMatch[1].toLowerCase() as keyof ParsedModHeader;
    const value = tagMatch[2].trim();
    if (value && !result[key]) {
      result[key] = value;
    }
  }

  return result;
}

/** Strip `.theme.css` or `.plugin.js` and format a fallback display name. */
export function fallbackNameFromFile(fileName: string): string {
  const stripped = fileName
    .replace(/\.theme\.css$/i, "")
    .replace(/\.plugin\.js$/i, "")
    .replace(/\.css$/i, "")
    .replace(/\.js$/i, "");
  return stripped.trim() || fileName;
}

/** Ensure imported filenames stay safe (no path separators) and carry the expected extension. */
export function sanitizeModFileName(rawName: string, requiredSuffix: ".theme.css" | ".plugin.js"): string {
  const base = rawName.split(/[/\\]/).pop() ?? "custom";
  const cleaned = base.replace(/[^\w.\-\s()]/g, "_").trim() || "custom";
  if (cleaned.toLowerCase().endsWith(requiredSuffix)) {
    return cleaned;
  }
  const stem = cleaned.replace(/\.(css|js)$/i, "");
  return `${stem}${requiredSuffix}`;
}
