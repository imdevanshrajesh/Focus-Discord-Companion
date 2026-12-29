import { useEffect, useState } from "react";
import type { AnilistHit } from "../anime/anilist";
import { searchAnime } from "../anime/anilist";
import {
  currentMode,
  equipAnime,
  equippedAnime,
  importDcrpAnime,
  removeAnime,
  setMode,
  setScreen,
  upsertAnime,
  useAppState,
} from "../store";
import type { AnimePreset } from "../types";
import { AppHeader } from "./AppHeader";
import { PlusIcon, SearchIcon, SparklesIcon } from "./Icons";

const emptyForm = (): AnimePreset => ({
  id: crypto.randomUUID(),
  name: "",
  coverUrl: "",
  gifUrl: "",
  wikiUrl: "",
  trailerUrl: "",
  note: "",
});

export function LibraryScreen() {
  const state = useAppState();
  const mode = currentMode();
  const equipped = equippedAnime();
  const watchingProfile = state.modes.find((m) => m.activityType === "watching");
  const isWatching = mode.activityType === "watching";

  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<AnilistHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState<AnimePreset | null>(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setHits([]);
      setSearching(false);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const handle = window.setTimeout(() => {
      searchAnime(q)
        .then((results) => {
          if (!cancelled) {
            setHits(results);
            setError("");
          }
        })
        .catch(() => {
          if (!cancelled) setError("Could not search AniList.");
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [query]);

  function saveForm(equip: boolean) {
    if (!form?.name.trim()) return;
    upsertAnime({ ...form, name: form.name.trim() }, equip);
    setForm(null);
  }

  function fromHit(hit: AnilistHit) {
    setForm({
      id: `anilist-${hit.id}`,
      name: hit.name,
      coverUrl: hit.coverUrl,
      gifUrl: "",
      wikiUrl: hit.wikiUrl,
      trailerUrl: hit.trailerUrl,
      note: "",
      anilistId: hit.id,
    });
  }

  return (
    <div className="flex min-h-full flex-col pb-6">
      <AppHeader />

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-4 px-6 pt-5">
        {!isWatching ? (
          <div className="panel flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
            <p className="text-white/85">
              Anime selection only appears on the timer and on Discord when a{" "}
              <span className="font-extrabold">Watching</span> profile is active.
            </p>
            {watchingProfile ? (
              <button
                type="button"
                className="rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-black"
                onClick={() => {
                  setMode(watchingProfile.id);
                  setScreen("timer");
                }}
              >
                Switch to {watchingProfile.label}
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/55" />
            <input
              className="ghost-field pl-10"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search AniList to add an anime…"
            />
          </div>
          <button
            type="button"
            className="flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2.5 text-xs font-extrabold transition hover:bg-white/25"
            onClick={() => importDcrpAnime()}
          >
            <SparklesIcon className="h-3.5 w-3.5" />
            <span>DCRP Anime Presets</span>
          </button>
          <button
            type="button"
            className="flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-black shadow-sm transition hover:bg-white/90"
            onClick={() => setForm(emptyForm())}
          >
            <PlusIcon className="h-3.5 w-3.5" />
            <span>Custom Anime</span>
          </button>
        </div>

        {searching ? <p className="text-xs text-white/75">Searching AniList…</p> : null}
        {error ? <p className="text-xs text-red-200">{error}</p> : null}

        {hits.length > 0 ? (
          <section className="space-y-2">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-white/70">
              AniList Results
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {hits.map((hit) => (
                <button
                  key={hit.id}
                  type="button"
                  className="panel flex items-center gap-3 p-2.5 text-left transition hover:bg-black/30"
                  onClick={() => fromHit(hit)}
                >
                  {hit.coverUrl ? (
                    <img
                      src={hit.coverUrl}
                      alt=""
                      className="h-12 w-12 shrink-0 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="h-12 w-12 shrink-0 rounded-lg bg-black/25" />
                  )}
                  <span className="min-w-0 flex-1 truncate text-sm font-bold">{hit.name}</span>
                  <span className="text-xs font-extrabold text-white/60">Add</span>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-white/70">
              Saved Anime ({state.anime.length})
            </h2>
            {equipped ? (
              <button
                type="button"
                className="text-xs font-bold text-white/75 underline hover:text-white"
                onClick={() => equipAnime(null)}
              >
                Unequip current ({equipped.name})
              </button>
            ) : null}
          </div>

          {state.anime.length === 0 ? (
            <div className="panel p-6 text-center text-sm text-white/75">
              Search AniList, import DCRP Anime Presets (One Piece, Naruto), or create a custom
              entry. Equipped anime appears when your active profile uses{" "}
              <span className="font-bold">Watching</span>.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {state.anime.map((item) => {
                const active = equipped?.id === item.id;
                return (
                  <div
                    key={item.id}
                    className={`panel flex items-center gap-3 p-3 ${
                      active ? "ring-2 ring-white/70" : ""
                    }`}
                  >
                    {item.gifUrl || item.coverUrl ? (
                      <img
                        src={item.gifUrl || item.coverUrl}
                        alt=""
                        className="gif-thumb h-14 w-14 shrink-0 rounded-xl"
                      />
                    ) : (
                      <div className="h-14 w-14 shrink-0 rounded-xl bg-black/25" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-extrabold">{item.name}</p>
                      <p className="truncate text-xs text-white/70">{item.note || "No note"}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition ${
                          active
                            ? "bg-white text-black"
                            : "bg-white/15 text-white hover:bg-white/25"
                        }`}
                        onClick={() => equipAnime(active ? null : item.id)}
                      >
                        {active ? "Equipped" : "Equip"}
                      </button>
                      <button
                        type="button"
                        className="rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-bold hover:bg-white/20"
                        onClick={() => setForm(item)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="rounded-lg bg-red-500/20 px-2.5 py-1.5 text-xs font-bold text-red-100 hover:bg-red-500/35"
                        onClick={() => removeAnime(item.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {form ? (
        <div
          data-no-drag
          className="fixed inset-0 z-30 flex items-end justify-center bg-black/55 p-4 sm:items-center"
        >
          <form
            className="panel panel-crosshair page-enter w-full max-w-lg space-y-2.5 border-[var(--line-strong)] bg-[#111110] p-5"
            onSubmit={(event) => {
              event.preventDefault();
              saveForm(true);
            }}
          >
            <h3 className="text-base font-extrabold">Anime Preset</h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Field
                label="Name"
                value={form.name}
                onChange={(name) => setForm({ ...form, name })}
              />
              <Field
                label="Episode / note"
                value={form.note}
                onChange={(note) => setForm({ ...form, note })}
              />
              <Field
                label="Cover URL"
                value={form.coverUrl}
                onChange={(coverUrl) => setForm({ ...form, coverUrl })}
              />
              <Field
                label="GIF URL (optional, used on Discord)"
                value={form.gifUrl}
                onChange={(gifUrl) => setForm({ ...form, gifUrl })}
              />
              <Field
                label="Wiki URL"
                value={form.wikiUrl}
                onChange={(wikiUrl) => setForm({ ...form, wikiUrl })}
              />
              <Field
                label="Trailer URL"
                value={form.trailerUrl}
                onChange={(trailerUrl) => setForm({ ...form, trailerUrl })}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="rounded-lg bg-white/10 px-3 py-2 text-xs font-bold hover:bg-white/20"
                onClick={() => setForm(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-white px-4 py-2 text-xs font-extrabold text-black"
              >
                Save & equip
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block text-xs font-bold text-white/75">
      {label}
      <input
        className="ghost-field mt-1"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
