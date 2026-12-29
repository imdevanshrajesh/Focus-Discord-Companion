import type { ReactNode } from "react";
import { openUrl } from "@tauri-apps/plugin-opener";

function isSafeHttpUrl(url: string): boolean {
  return /^https?:\/\/[^\s]+$/i.test(url.trim());
}

/**
 * Renders inline Discord markdown safely as React nodes:
 * `inline code`, [masked](https://...), bare https://..., **bold**, __underline__, *italic*, ~~strike~~.
 */
export function renderInlineMarkdown(text: string, keyPrefix = "md"): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRegex =
    /(`[^`\n]+`)|(\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\))|(https?:\/\/[^\s<]+)|(\*\*([\s\S]+?)\*\*)|(__([\s\S]+?)__)|(~~([\s\S]+?)~~)|(\*([^*\n]+)\*)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const k = `${keyPrefix}-${idx++}`;
    if (match[1]) {
      // `inline code`
      nodes.push(
        <code
          key={k}
          className="rounded bg-[#1e1f22] px-1.5 py-0.5 font-mono text-[0.85em] text-[#dbdee1]"
        >
          {match[1].slice(1, -1)}
        </code>,
      );
    } else if (match[2] && match[3] && match[4] && isSafeHttpUrl(match[4])) {
      // [masked](url)
      const href = match[4];
      nodes.push(
        <a
          key={k}
          href={href}
          onClick={(e) => {
            e.preventDefault();
            void openUrl(href).catch(() => undefined);
          }}
          className="text-[#00a8fc] hover:underline"
        >
          {match[3]}
        </a>,
      );
    } else if (match[5] && isSafeHttpUrl(match[5])) {
      // bare URL
      const href = match[5];
      nodes.push(
        <a
          key={k}
          href={href}
          onClick={(e) => {
            e.preventDefault();
            void openUrl(href).catch(() => undefined);
          }}
          className="text-[#00a8fc] hover:underline"
        >
          {href}
        </a>,
      );
    } else if (match[6] && match[7]) {
      nodes.push(
        <strong key={k} className="font-bold text-white">
          {renderInlineMarkdown(match[7], k)}
        </strong>,
      );
    } else if (match[8] && match[9]) {
      nodes.push(
        <u key={k}>{renderInlineMarkdown(match[9], k)}</u>,
      );
    } else if (match[10] && match[11]) {
      nodes.push(
        <s key={k} className="text-[#949ba4]">
          {renderInlineMarkdown(match[11], k)}
        </s>,
      );
    } else if (match[12] && match[13]) {
      nodes.push(
        <em key={k} className="italic">
          {renderInlineMarkdown(match[13], k)}
        </em>,
      );
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

/**
 * Renders block-level + inline Discord markdown safely (triple-backtick code blocks,
 * `> blockquotes`, and line breaks).
 */
export function DiscordMarkdown({ text }: { text: string }) {
  if (!text) return null;

  // Split by fenced code blocks ```lang\n...\n```
  const parts = text.split(/(```[\w-]*\n?[\s\S]*?```)/g);

  return (
    <div className="space-y-1 break-words text-[14px] leading-[1.375rem] text-[#dbdee1]">
      {parts.map((part, pIdx) => {
        if (part.startsWith("```") && part.endsWith("```") && part.length >= 6) {
          const inner = part.slice(3, -3);
          const firstNewline = inner.indexOf("\n");
          const codeBody =
            firstNewline >= 0 && /^[\w-]*$/.test(inner.slice(0, firstNewline).trim())
              ? inner.slice(firstNewline + 1)
              : inner;
          return (
            <pre
              key={`cb-${pIdx}`}
              className="overflow-x-auto rounded-md border border-[#1e1f22] bg-[#2b2d31] p-2.5 font-mono text-xs leading-5 text-[#dbdee1]"
            >
              <code>{codeBody.replace(/\n$/, "")}</code>
            </pre>
          );
        }

        const lines = part.split("\n");
        const blocks: ReactNode[] = [];
        let quoteBuffer: string[] = [];

        const flushQuote = (key: string) => {
          if (quoteBuffer.length === 0) return;
          blocks.push(
            <blockquote
              key={key}
              className="border-l-[3px] border-[#4e5058] pl-3 text-[#dbdee1]/95"
            >
              {quoteBuffer.map((qLine, qi) => (
                <div key={`${key}-${qi}`}>
                  {qLine ? renderInlineMarkdown(qLine, `${key}-${qi}`) : "\u00a0"}
                </div>
              ))}
            </blockquote>,
          );
          quoteBuffer = [];
        };

        lines.forEach((line, lIdx) => {
          const quoteMatch = line.match(/^>\s?(.*)$/);
          if (quoteMatch) {
            quoteBuffer.push(quoteMatch[1]);
          } else {
            flushQuote(`q-${pIdx}-${lIdx}`);
            if (line === "" && (lIdx === 0 || lIdx === lines.length - 1) && parts.length > 1) {
              return;
            }
            blocks.push(
              <div key={`ln-${pIdx}-${lIdx}`} className="min-h-[1.25rem]">
                {line ? renderInlineMarkdown(line, `ln-${pIdx}-${lIdx}`) : "\u00a0"}
              </div>,
            );
          }
        });
        flushQuote(`q-${pIdx}-end`);

        return <div key={`p-${pIdx}`}>{blocks}</div>;
      })}
    </div>
  );
}
