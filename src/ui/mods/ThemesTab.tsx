import { useRef, useState } from "react";
import type { DragEvent } from "react";
import type { SyncedThemeItem } from "../../mods/adapters/sync";
import type { ClientModId, ThemeMeta } from "../../mods/types";
import { PlusIcon, RefreshIcon, TrashIcon, UploadIcon } from "../Icons";

interface ThemesTabProps {
  mode: ClientModId | "sync";
  themes: ThemeMeta[];
  syncedThemes: SyncedThemeItem[];
  bothInstalled: boolean;
  onToggleTheme: (themeId: string, enabled: boolean) => Promise<void>;
  onImportFiles: (files: Array<{ name: string; content: string }>) => Promise<void>;
  onDeleteTheme: (themeId: string) => Promise<void>;
  onAddThemeLink?: (url: string) => Promise<void>;
  onSyncOne?: (item: SyncedThemeItem) => Promise<void>;
}

export function ThemesTab({
  mode,
  themes,
  syncedThemes,
  bothInstalled,
  onToggleTheme,
  onImportFiles,
  onDeleteTheme,
  onAddThemeLink,
  onSyncOne,
}: ThemesTabProps) {
  const [dragging, setDragging] = useState(false);
  const [linkInput, setLinkInput] = useState("");
  const [addingLink, setAddingLink] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function processFileList(list: FileList | null) {
    if (!list || list.length === 0) return;
    const loaded: Array<{ name: string; content: string }> = [];
    for (const file of Array.from(list)) {
      if (!file.name.toLowerCase().endsWith(".css")) continue;
      const content = await file.text();
      loaded.push({ name: file.name, content });
    }
    if (loaded.length > 0) {
      await onImportFiles(loaded);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    void processFileList(event.dataTransfer.files);
  }

  async function handleAddLink() {
    if (!onAddThemeLink || !linkInput.trim()) return;
    setAddingLink(true);
    try {
      await onAddThemeLink(linkInput.trim());
      setLinkInput("");
    } finally {
      setAddingLink(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div
          data-no-drag
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`flex items-center justify-between gap-3 rounded-xl border border-dashed px-4 py-3.5 transition ${
            dragging
              ? "border-[#e9762b] bg-[#e9762b]/10"
              : "border-[var(--line-strong)] bg-[#070706] hover:border-[#f0ede6]"
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] bg-[#111110] text-[#f0ede6]">
              <UploadIcon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#f0ede6]">
                {mode === "sync"
                  ? "Import .theme.css into both mods"
                  : "Drop .theme.css files here"}
              </p>
              <p className="truncate text-[11px] text-[#9c9890]">
                Reads @name, @author, @version, and @description automatically
              </p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".css"
            multiple
            className="hidden"
            onChange={(e) => {
              void processFileList(e.target.files);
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

        {mode === "vencord" && onAddThemeLink ? (
          <div
            data-no-drag
            className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[#070706] px-3.5 py-3"
          >
            <input
              type="url"
              value={linkInput}
              onChange={(e) => setLinkInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void handleAddLink();
              }}
              placeholder="Add Vencord remote theme URL (https://…/theme.css)"
              className="ghost-field flex-1 py-2 text-xs"
            />
            <button
              type="button"
              disabled={addingLink || !linkInput.trim()}
              onClick={() => void handleAddLink()}
              className="bk-btn-ghost shrink-0 px-3 py-2 font-mono text-[11px]"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              <span>Add Link</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between rounded-xl border border-[var(--line)] bg-[#070706] px-4 py-3 text-xs text-[#9c9890]">
            <span>
              {mode === "sync"
                ? bothInstalled
                  ? "Changes apply to both Vencord and BetterDiscord themes folders."
                  : "Install both mods (or set paths in Settings) to sync themes side-by-side."
                : "Themes live in your BetterDiscord themes/ folder and sync via themes.json."}
            </span>
          </div>
        )}
      </div>

      {mode === "sync" ? (
        syncedThemes.length === 0 ? (
          <EmptyThemesCard label="No local .theme.css files found in Vencord or BetterDiscord yet." />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {syncedThemes.map((item) => {
              const allEnabled =
                (!item.inVencord || item.enabledVencord) &&
                (!item.inBetterDiscord || item.enabledBetterDiscord) &&
                (item.enabledVencord || item.enabledBetterDiscord);
              const needsCopy = bothInstalled && (!item.inVencord || !item.inBetterDiscord);
              const confirming = confirmDeleteId === item.fileName;

              return (
                <article
                  key={item.fileName}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--line)] bg-[#0a0a09] p-4 transition hover:border-[var(--line-strong)]"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="truncate text-sm font-extrabold text-white">
                            {item.name}
                          </h3>
                          {item.version ? (
                            <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white/75">
                              v{item.version}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-white/60">
                          {item.author ? `by ${item.author}` : item.fileName}
                        </p>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={allEnabled}
                        disabled={busyId === item.fileName}
                        data-checked={allEnabled}
                        className="toggle-switch"
                        title="Toggle in installed mods"
                        onClick={async () => {
                          setBusyId(item.fileName);
                          try {
                            await onToggleTheme(item.fileName, !allEnabled);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                      >
                        <span className="toggle-switch-thumb" />
                      </button>
                    </div>

                    {item.description ? (
                      <p className="line-clamp-2 text-xs leading-5 text-white/72">
                        {item.description}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-2.5">
                    <div className="flex items-center gap-1.5 text-[10px] font-extrabold">
                      <span
                        className={`rounded-full px-2 py-0.5 ${
                          item.inVencord
                            ? item.enabledVencord
                              ? "bg-emerald-500/20 text-emerald-200"
                              : "bg-white/12 text-white/80"
                            : "bg-white/5 text-white/40"
                        }`}
                      >
                        Vencord {item.inVencord ? (item.enabledVencord ? "On" : "Off") : "Missing"}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 ${
                          item.inBetterDiscord
                            ? item.enabledBetterDiscord
                              ? "bg-emerald-500/20 text-emerald-200"
                              : "bg-white/12 text-white/80"
                            : "bg-white/5 text-white/40"
                        }`}
                      >
                        BD {item.inBetterDiscord ? (item.enabledBetterDiscord ? "On" : "Off") : "Missing"}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {needsCopy && onSyncOne ? (
                        <button
                          type="button"
                          disabled={busyId === item.fileName}
                          onClick={async () => {
                            setBusyId(item.fileName);
                            try {
                              await onSyncOne(item);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/25"
                        >
                          <RefreshIcon className="h-3 w-3" />
                          <span>Copy to both</span>
                        </button>
                      ) : null}

                      {confirming ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={async () => {
                              setConfirmDeleteId(null);
                              await onDeleteTheme(item.fileName);
                            }}
                            className="rounded-lg bg-red-500/80 px-2 py-1 text-[11px] font-extrabold text-white hover:bg-red-500"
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
                          onClick={() => setConfirmDeleteId(item.fileName)}
                          className="rounded-lg p-1.5 text-white/55 transition hover:bg-red-500/20 hover:text-red-200"
                          title="Delete theme from both"
                        >
                          <TrashIcon className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : themes.length === 0 ? (
        <EmptyThemesCard label="No themes installed yet. Drop a .theme.css file above to get started." />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {themes.map((theme) => {
            const confirming = confirmDeleteId === theme.id;
            const isRemote = theme.source === "remote";
            return (
              <article
                key={theme.id}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition ${
                  theme.enabled
                    ? "border-[var(--line-strong)] bg-[#141412]"
                    : "border-[var(--line-faint)] bg-[#0a0a09] hover:border-[var(--line)]"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="truncate text-sm font-extrabold text-white">{theme.name}</h3>
                        {theme.version ? (
                          <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white/75">
                            v{theme.version}
                          </span>
                        ) : null}
                        {isRemote ? (
                          <span className="rounded-md bg-indigo-400/25 px-1.5 py-0.5 text-[10px] font-extrabold text-indigo-100">
                            Remote URL
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-white/60">
                        {theme.author
                          ? `by ${theme.author}`
                          : theme.fileName || "Vencord themeLink"}
                      </p>
                    </div>

                    {!isRemote ? (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={theme.enabled}
                        disabled={busyId === theme.id}
                        data-checked={theme.enabled}
                        className="toggle-switch"
                        onClick={async () => {
                          setBusyId(theme.id);
                          try {
                            await onToggleTheme(theme.id, !theme.enabled);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                      >
                        <span className="toggle-switch-thumb" />
                      </button>
                    ) : (
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold text-emerald-200">
                        Active
                      </span>
                    )}
                  </div>

                  {theme.description ? (
                    <p className="line-clamp-2 break-all text-xs leading-5 text-white/72">
                      {theme.description}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-white/8 pt-2.5">
                  <span className="truncate font-mono text-[10px] text-white/45">
                    {theme.fileName || theme.remoteUrl}
                  </span>

                  {confirming ? (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          setConfirmDeleteId(null);
                          await onDeleteTheme(theme.id);
                        }}
                        className="rounded-lg bg-red-500/85 px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-red-500"
                      >
                        {isRemote ? "Remove" : "Delete"}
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
                      onClick={() => setConfirmDeleteId(theme.id)}
                      className="rounded-lg p-1.5 text-white/55 transition hover:bg-red-500/20 hover:text-red-200"
                      title={isRemote ? "Remove theme link" : "Delete theme file"}
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function EmptyThemesCard({ label }: { label: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/15 px-6 py-10 text-center">
      <p className="text-sm font-bold text-white/80">{label}</p>
      <p className="mt-1 text-xs text-white/55">
        Only official local theme folders and config files are touched.
      </p>
    </div>
  );
}
