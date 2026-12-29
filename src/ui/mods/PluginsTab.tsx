import { useMemo, useRef, useState } from "react";
import type { DragEvent } from "react";
import type { ClientModId, PluginMeta } from "../../mods/types";
import { SearchIcon, TrashIcon, UploadIcon } from "../Icons";

export function PluginsTab({
  mod,
  plugins,
  onTogglePlugin,
  onImportPlugins,
  onDeletePlugin,
}: {
  mod: ClientModId;
  plugins: PluginMeta[];
  onTogglePlugin: (pluginId: string, enabled: boolean) => Promise<void>;
  onImportPlugins?: (files: Array<{ name: string; content: string }>) => Promise<void>;
  onDeletePlugin?: (pluginId: string) => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "enabled" | "disabled">("all");
  const [dragging, setDragging] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const enabledCount = useMemo(() => plugins.filter((p) => p.enabled).length, [plugins]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return plugins.filter((p) => {
      if (filter === "enabled" && !p.enabled) return false;
      if (filter === "disabled" && p.enabled) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.description?.toLowerCase().includes(q) ?? false) ||
        (p.author?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [plugins, query, filter]);

  async function processFiles(list: FileList | null) {
    if (!onImportPlugins || !list || list.length === 0) return;
    const loaded: Array<{ name: string; content: string }> = [];
    for (const file of Array.from(list)) {
      if (!file.name.toLowerCase().endsWith(".js")) continue;
      loaded.push({ name: file.name, content: await file.text() });
    }
    if (loaded.length > 0) {
      await onImportPlugins(loaded);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    void processFiles(event.dataTransfer.files);
  }

  return (
    <div className="space-y-3.5">
      {mod === "vencord" ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[#070706] px-4 py-2.5 text-xs text-[#9c9890]">
          <span>
            Plugin states are read from <span className="font-mono text-[#f0ede6]">settings.json</span>{" "}
            (all plugin sub-options are preserved). Restart Discord to apply plugin changes.
          </span>
          <span className="rounded border border-[var(--line)] bg-[#111110] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#f0ede6]">
            {enabledCount} / {plugins.length} enabled
          </span>
        </div>
      ) : (
        <div
          data-no-drag
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`flex items-center justify-between gap-3 rounded-xl border border-dashed px-4 py-3 transition ${
            dragging
              ? "border-[#e9762b] bg-[#e9762b]/10"
              : "border-[var(--line-strong)] bg-[#070706] hover:border-[#f0ede6]"
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] bg-[#111110]">
              <UploadIcon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#f0ede6]">Drop .plugin.js files here</p>
              <p className="truncate text-[11px] text-[#9c9890]">
                Parses @name, @author, @version, and @description from JSDoc headers
              </p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".js"
            multiple
            className="hidden"
            onChange={(e) => {
              void processFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="bk-btn-primary shrink-0 px-3 py-1.5 font-mono text-[11px]"
          >
            Browse
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[200px] flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-white/50" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${plugins.length} ${mod === "vencord" ? "Vencord" : "BetterDiscord"} plugins…`}
            className="ghost-field py-2 pl-9 text-xs"
          />
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-[var(--line)] bg-[#070706] p-1 font-mono text-[11px]">
          {(["all", "enabled", "disabled"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`rounded-md px-2.5 py-1 capitalize transition ${
                filter === item
                  ? "bg-[#f0ede6] font-semibold text-[#0a0a09]"
                  : "text-[#9c9890] hover:text-[#f0ede6]"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-black/15 px-6 py-10 text-center">
          <p className="text-sm font-bold text-white/80">
            {plugins.length === 0
              ? mod === "vencord"
                ? "No plugins found in Vencord's settings.json yet."
                : "No .plugin.js files installed in BetterDiscord yet."
              : "No plugins match your current filter."}
          </p>
        </div>
      ) : mod === "vencord" ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((plugin) => (
            <div
              key={plugin.id}
              className={`flex items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 transition ${
                plugin.enabled
                  ? "border-[var(--line-strong)] bg-[#141412]"
                  : "border-[var(--line-faint)] bg-[#0a0a09] hover:border-[var(--line)]"
              }`}
            >
              <span className="truncate text-xs font-semibold text-[#f0ede6]" title={plugin.name}>
                {plugin.name}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={plugin.enabled}
                disabled={busyId === plugin.id}
                data-checked={plugin.enabled}
                className="toggle-switch"
                onClick={async () => {
                  setBusyId(plugin.id);
                  try {
                    await onTogglePlugin(plugin.id, !plugin.enabled);
                  } finally {
                    setBusyId(null);
                  }
                }}
              >
                <span className="toggle-switch-thumb" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((plugin) => {
            const confirming = confirmDeleteId === plugin.id;
            return (
              <article
                key={plugin.id}
                className={`flex flex-col justify-between gap-2.5 rounded-xl border p-4 transition ${
                  plugin.enabled
                    ? "border-[var(--line-strong)] bg-[#141412]"
                    : "border-[var(--line-faint)] bg-[#0a0a09] hover:border-[var(--line)]"
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="truncate text-sm font-extrabold text-white">{plugin.name}</h3>
                        {plugin.version ? (
                          <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white/75">
                            v{plugin.version}
                          </span>
                        ) : null}
                      </div>
                      <p className="truncate text-[11px] text-white/60">
                        {plugin.author ? `by ${plugin.author}` : plugin.fileName}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={plugin.enabled}
                      disabled={busyId === plugin.id}
                      data-checked={plugin.enabled}
                      className="toggle-switch"
                      onClick={async () => {
                        setBusyId(plugin.id);
                        try {
                          await onTogglePlugin(plugin.id, !plugin.enabled);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                    >
                      <span className="toggle-switch-thumb" />
                    </button>
                  </div>
                  {plugin.description ? (
                    <p className="line-clamp-2 text-xs leading-5 text-white/72">
                      {plugin.description}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center justify-between border-t border-white/8 pt-2">
                  <span className="truncate font-mono text-[10px] text-white/45">
                    {plugin.fileName}
                  </span>
                  {onDeletePlugin ? (
                    confirming ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            setConfirmDeleteId(null);
                            await onDeletePlugin(plugin.id);
                          }}
                          className="rounded-lg bg-red-500/85 px-2.5 py-1 text-[11px] font-extrabold text-white"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg bg-white/12 px-2 py-1 text-[11px] font-bold text-white/80"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(plugin.id)}
                        className="rounded-lg p-1.5 text-white/55 hover:bg-red-500/20 hover:text-red-200"
                        title="Delete plugin"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                      </button>
                    )
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
