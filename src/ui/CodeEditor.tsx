import { useEffect, useRef } from "react";
import { EditorState } from "@codemirror/state";
import {
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
  placeholder as cmPlaceholder,
} from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { bracketMatching, indentOnInput } from "@codemirror/language";
import { css } from "@codemirror/lang-css";
import { json } from "@codemirror/lang-json";
import { oneDark } from "@codemirror/theme-one-dark";

const focusEditorTheme = EditorView.theme(
  {
    "&": {
      backgroundColor: "#070706",
      color: "#f0ede6",
      height: "100%",
    },
    ".cm-scroller": {
      overflow: "auto",
      lineHeight: "1.55",
      paddingTop: "8px",
      paddingBottom: "8px",
    },
    ".cm-gutters": {
      backgroundColor: "#0a0a09",
      color: "#6e6b64",
      borderRight: "1px solid rgba(240, 237, 230, 0.08)",
      paddingRight: "4px",
    },
    ".cm-activeLine": {
      backgroundColor: "rgba(240, 237, 230, 0.04)",
    },
    ".cm-activeLineGutter": {
      backgroundColor: "rgba(240, 237, 230, 0.06)",
      color: "#f0ede6",
    },
    ".cm-cursor": {
      borderLeftColor: "#e9762b",
    },
    "&.cm-focused .cm-selectionBackground, ::selection": {
      backgroundColor: "rgba(233, 118, 43, 0.28)",
    },
  },
  { dark: true },
);

export function CodeEditor({
  value,
  onChange,
  language,
  placeholder,
  onSaveShortcut,
  minHeight = "320px",
}: {
  value: string;
  onChange: (next: string) => void;
  language: "css" | "json";
  placeholder?: string;
  onSaveShortcut?: () => void;
  minHeight?: string;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onSaveRef = useRef(onSaveShortcut);
  const isExternalSync = useRef(false);

  onChangeRef.current = onChange;
  onSaveRef.current = onSaveShortcut;

  useEffect(() => {
    const parent = hostRef.current;
    if (!parent) return;

    const saveKeymap = keymap.of([
      {
        key: "Mod-s",
        run: () => {
          onSaveRef.current?.();
          return true;
        },
      },
    ]);

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        history(),
        indentOnInput(),
        bracketMatching(),
        language === "css" ? css() : json(),
        oneDark,
        focusEditorTheme,
        placeholder ? cmPlaceholder(placeholder) : [],
        saveKeymap,
        keymap.of([indentWithTab, ...defaultKeymap, ...historyKeymap]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged && !isExternalSync.current) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({ state, parent });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [language, placeholder]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current === value) return;
    isExternalSync.current = true;
    view.dispatch({
      changes: { from: 0, to: current.length, insert: value },
    });
    isExternalSync.current = false;
  }, [value]);

  return (
    <div
      data-no-drag
      className="overflow-hidden rounded-xl border border-white/14 bg-[#14151a] shadow-inner focus-within:border-white/35"
      style={{ minHeight, height: "100%" }}
      ref={hostRef}
    />
  );
}
