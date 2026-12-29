import { useState } from "react";
import type { WebhookPayload, WebhookPreset } from "../../webhooks/types";
import { cleanPayloadForDiscord } from "../../webhooks/validation";
import { PlusIcon, TrashIcon } from "../Icons";

export function PresetsModal({
  presets,
  currentPayload,
  onSaveNew,
  onLoad,
  onRename,
  onDelete,
  onClose,
}: {
  presets: WebhookPreset[];
  currentPayload: WebhookPayload;
  onSaveNew: (name: string) => Promise<void>;
  onLoad: (preset: WebhookPreset) => void;
  onRename: (id: string, name: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClose: () => void;
}) {
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  function exportCleanJson(preset: WebhookPreset) {
    const clean = cleanPayloadForDiscord(preset.payload);
    const blob = new Blob([`${JSON.stringify(clean, null, 2)}\n`], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${preset.name.replace(/[^\w\-]+/g, "_").toLowerCase() || "webhook-preset"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div
      data-no-drag
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="panel panel-crosshair page-enter flex max-h-[82vh] w-full max-w-lg flex-col gap-4 border-[var(--line-strong)] bg-[#111110] p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="bk-eyebrow">Local Templates</p>
            <h3 className="mt-1 font-display text-lg font-bold text-[#f0ede6]">Message Presets</h3>
            <p className="mt-0.5 text-xs text-[#9c9890]">
              Saved locally in Focus data folder. Webhook URLs are never saved inside presets or
              exports.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="bk-btn-ghost px-2.5 py-1 font-mono text-[11px]"
          >
            Close
          </button>
        </div>

        <div className="flex items-center gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && newName.trim()) {
                void onSaveNew(newName.trim()).then(() => setNewName(""));
              }
            }}
            placeholder="Save current message as preset…"
            className="ghost-field flex-1 py-2 text-xs"
          />
          <button
            type="button"
            disabled={!newName.trim() || Object.keys(cleanPayloadForDiscord(currentPayload)).length === 0}
            onClick={() => {
              if (!newName.trim()) return;
              void onSaveNew(newName.trim()).then(() => setNewName(""));
            }}
            className="bk-btn-primary px-3.5 py-2 font-mono text-xs"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            <span>Save</span>
          </button>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto pr-1">
          {presets.length === 0 ? (
            <p className="rounded-xl border border-[var(--line)] bg-[#070706] px-4 py-8 text-center text-xs text-[#6e6b64]">
              No saved presets yet.
            </p>
          ) : (
            presets.map((preset) => {
              const isEditing = editingId === preset.id;
              return (
                <div
                  key={preset.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[#0a0a09] px-3.5 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && editName.trim()) {
                              void onRename(preset.id, editName.trim()).then(() =>
                                setEditingId(null),
                              );
                            }
                          }}
                          className="ghost-field py-1 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (editName.trim()) {
                              void onRename(preset.id, editName.trim()).then(() =>
                                setEditingId(null),
                              );
                            }
                          }}
                          className="bk-btn-primary px-2.5 py-1 text-[11px]"
                        >
                          OK
                        </button>
                      </div>
                    ) : (
                      <>
                        <p className="truncate text-xs font-semibold text-[#f0ede6]">{preset.name}</p>
                        <p className="font-mono text-[10px] text-[#6e6b64]">
                          {(preset.payload.embeds?.length ?? 0)} embeds · updated{" "}
                          {new Date(preset.updatedAt).toLocaleDateString()}
                        </p>
                      </>
                    )}
                  </div>

                  {!isEditing ? (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onLoad(preset);
                          onClose();
                        }}
                        className="bk-btn-primary px-2.5 py-1 font-mono text-[11px]"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(preset.id);
                          setEditName(preset.name);
                        }}
                        className="bk-btn-ghost px-2 py-1 font-mono text-[11px]"
                      >
                        Rename
                      </button>
                      <button
                        type="button"
                        onClick={() => exportCleanJson(preset)}
                        className="bk-btn-ghost px-2 py-1 font-mono text-[11px]"
                        title="Export message JSON (without webhook URL)"
                      >
                        Export
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDelete(preset.id)}
                        className="rounded-md p-1 text-[#6e6b64] hover:bg-[#e9762b]/15 hover:text-[#e9762b]"
                        title="Delete preset"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
