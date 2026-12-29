/**
 * Lightweight zero-dependency CSS formatter for QuickCSS / custom.css.
 * Preserves comments, strings, and @-rules while normalizing indentation.
 */
export function formatCss(input: string): string {
  const normalized = input.replace(/\r\n/g, "\n").trim();
  if (!normalized) return "";

  const out: string[] = [];
  let indent = 0;
  let i = 0;
  let line = "";
  const len = normalized.length;

  const pushLine = (text: string, level: number) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    out.push(`${"  ".repeat(Math.max(0, level))}${trimmed}`);
  };

  while (i < len) {
    const ch = normalized[i];
    const next = normalized[i + 1];

    // Preserve /* ... */ comments verbatim
    if (ch === "/" && next === "*") {
      if (line.trim()) {
        pushLine(line, indent);
        line = "";
      }
      const end = normalized.indexOf("*/", i + 2);
      const comment = end === -1 ? normalized.slice(i) : normalized.slice(i, end + 2);
      for (const cLine of comment.split("\n")) {
        pushLine(cLine, indent);
      }
      i = end === -1 ? len : end + 2;
      continue;
    }

    // Preserve quoted strings
    if (ch === '"' || ch === "'") {
      const quote = ch;
      line += ch;
      i++;
      while (i < len) {
        const sc = normalized[i];
        line += sc;
        i++;
        if (sc === "\\" && i < len) {
          line += normalized[i];
          i++;
          continue;
        }
        if (sc === quote) break;
      }
      continue;
    }

    if (ch === "{") {
      pushLine(`${line.trim()} {`, indent);
      line = "";
      indent++;
      i++;
      continue;
    }

    if (ch === "}") {
      if (line.trim()) {
        pushLine(line, indent);
        line = "";
      }
      indent = Math.max(0, indent - 1);
      pushLine("}", indent);
      if (indent === 0) out.push("");
      i++;
      continue;
    }

    if (ch === ";") {
      pushLine(`${line.trim()};`, indent);
      line = "";
      i++;
      continue;
    }

    if (ch === "\n") {
      if (line.trim() && !line.trim().endsWith(",")) {
        line += " ";
      }
      i++;
      continue;
    }

    line += ch;
    i++;
  }

  if (line.trim()) {
    pushLine(line, indent);
  }

  return `${out.join("\n").replace(/\n{3,}/g, "\n\n").trim()}\n`;
}
