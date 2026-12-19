"use client";

import { useState } from "react";
import Link from "next/link";
import { Minus, Play, Plus } from "lucide-react";

export interface ContinueItem {
  id: string;
  animeId: string;
  status: string;
  episodesWatched: number;
  chaptersRead?: number;
  rewatchCount: number;
  anime: {
    slug: string;
    title: string;
    titleEnglish: string | null;
    coverImage: string;
    episodes: number | null;
    chapters: number | null;
    mediaKind: string;
  };
}

export function ContinueWatchingStrip({
  initialItems,
}: {
  initialItems: ContinueItem[];
}) {
  const [items, setItems] = useState(initialItems);
  const [busyId, setBusyId] = useState<string | null>(null);

  if (items.length === 0) return null;

  async function adjustProgress(item: ContinueItem, delta: 1 | -1) {
    const isReading = ["MANGA", "MANHWA", "MANHUA"].includes(
      item.anime.mediaKind,
    );
    const current = isReading ? (item.chaptersRead ?? 0) : item.episodesWatched;
    const max = isReading ? item.anime.chapters : item.anime.episodes;
    const rawNext = Math.max(0, current + delta);
    const nextCount = max ? Math.min(max, rawNext) : rawNext;
    if (nextCount === current) return;

    const nextStatus = max && nextCount >= max ? "COMPLETED" : "WATCHING";

    setBusyId(item.id);
    try {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          animeId: item.animeId,
          status: nextStatus,
          ...(isReading
            ? { chaptersRead: nextCount, episodesWatched: item.episodesWatched }
            : { episodesWatched: nextCount }),
          rewatchCount: item.rewatchCount,
        }),
      });
      if (!res.ok) return;
      if (nextStatus === "COMPLETED") {
        setItems((prev) => prev.filter((i) => i.id !== item.id));
      } else {
        setItems((prev) =>
          prev.map((i) =>
            i.id === item.id
              ? isReading
                ? { ...i, chaptersRead: nextCount }
                : { ...i, episodesWatched: nextCount }
              : i,
          ),
        );
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="animate-fade-up mb-12">
      <div className="mb-4 flex items-center justify-between border-b border-hairline pb-2.5">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-accent">
          Continue Watching / Reading
        </span>
        <Link
          href="/bookmarks"
          className="text-xs font-medium text-muted transition-colors hover:text-ink"
        >
          Full Watchlist →
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => {
          const displayTitle = item.anime.titleEnglish || item.anime.title;
          const isReading = ["MANGA", "MANHWA", "MANHUA"].includes(
            item.anime.mediaKind,
          );
          const current = isReading ? (item.chaptersRead ?? 0) : item.episodesWatched;
          const total = isReading ? item.anime.chapters : item.anime.episodes;
          const pct = total ? Math.min(100, Math.round((current / total) * 100)) : null;
          const remaining = total ? Math.max(0, total - current) : null;
          const nextUnit = total ? Math.min(total, current + 1) : current + 1;

          return (
            <div
              key={item.id}
              className="group relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-surface shadow-lg transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-2xl"
            >
              {item.anime.coverImage && (
                <img
                  src={item.anime.coverImage}
                  alt={displayTitle}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                />
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/20" />

              {/* Top Overlay: Progress Pill + Quick -1/+1 */}
              <div className="absolute inset-x-3 top-3 z-10 flex items-center justify-between gap-2">
                <span className="rounded-full bg-black/65 px-2.5 py-1 font-mono text-[10px] font-semibold text-white backdrop-blur-md">
                  {isReading ? "Ch" : "Ep"} {current}
                  {total ? ` / ${total}` : ""}
                  {pct !== null ? ` · ${pct}%` : ""}
                </span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={busyId === item.id || current <= 0}
                    onClick={() => adjustProgress(item, -1)}
                    aria-label="Decrease progress by 1"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white/90 backdrop-blur-md transition-colors hover:bg-black hover:text-white disabled:opacity-40"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => adjustProgress(item, 1)}
                    aria-label="Increase progress by 1"
                    className="inline-flex h-7 items-center gap-0.5 rounded-full bg-black/65 px-2.5 font-mono text-[10px] font-semibold text-white backdrop-blur-md transition-colors hover:bg-accent hover:text-accent-ink disabled:opacity-50"
                  >
                    <Plus className="h-2.5 w-2.5" />1
                  </button>
                </div>
              </div>

              {/* Bottom Overlay: Title + Remaining + Direct Resume */}
              <div className="absolute inset-x-3.5 bottom-3.5 z-10 flex items-end justify-between gap-3">
                <Link
                  href={`/anime/${item.anime.slug}`}
                  className="min-w-0 flex-1"
                >
                  <h3 className="truncate font-serif text-base font-bold leading-tight text-white transition-colors group-hover:text-accent">
                    {displayTitle}
                  </h3>
                  <p className="mt-0.5 font-mono text-[10px] text-white/75">
                    {remaining !== null
                      ? `${remaining} ${isReading ? "ch" : "ep"} left`
                      : isReading
                        ? "Reading"
                        : "Watching"}
                  </p>
                </Link>

                {!isReading && (
                  <Link
                    href={`/anime/${item.anime.slug}/episode/${nextUnit}`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-accent-ink shadow-md shadow-accent/30 transition-colors hover:bg-accent-hover"
                  >
                    <Play className="h-2.5 w-2.5 fill-current" />
                    Ep {nextUnit}
                  </Link>
                )}
              </div>

              {/* Bottom Edge Progress Bar */}
              {total && (
                <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
                  <div
                    className="h-full bg-accent transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (current / total) * 100)}%`,
                    }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
