"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";

export interface ContinueItem {
  id: string;
  animeId: string;
  status: string;
  episodesWatched: number;
  rewatchCount: number;
  anime: {
    slug: string;
    title: string;
    titleEnglish: string | null;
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

  async function increment(item: ContinueItem) {
    const isReading = ["MANGA", "MANHWA", "MANHUA"].includes(
      item.anime.mediaKind,
    );
    const max = isReading ? item.anime.chapters : item.anime.episodes;
    const nextCount = max
      ? Math.min(max, item.episodesWatched + 1)
      : item.episodesWatched + 1;
    const nextStatus = max && nextCount >= max ? "COMPLETED" : "WATCHING";

    setBusyId(item.id);
    try {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          animeId: item.animeId,
          status: nextStatus,
          episodesWatched: nextCount,
          rewatchCount: item.rewatchCount,
        }),
      });
      if (!res.ok) return;
      if (nextStatus === "COMPLETED") {
        setItems((prev) => prev.filter((i) => i.id !== item.id));
      } else {
        setItems((prev) =>
          prev.map((i) =>
            i.id === item.id ? { ...i, episodesWatched: nextCount } : i,
          ),
        );
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="mb-8 border border-hairline bg-surface p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="font-mono text-[11px] uppercase tracking-widest text-accent">
          Continue Watching / Reading
        </span>
        <Link
          href="/bookmarks"
          className="text-xs font-medium text-ink hover:text-accent"
        >
          Full Watchlist →
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => {
          const displayTitle = item.anime.titleEnglish || item.anime.title;
          const isReading = ["MANGA", "MANHWA", "MANHUA"].includes(
            item.anime.mediaKind,
          );
          const total = isReading ? item.anime.chapters : item.anime.episodes;

          return (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 border border-hairline bg-elevated px-3 py-2"
            >
              <div className="min-w-0">
                <Link
                  href={`/anime/${item.anime.slug}`}
                  className="block truncate font-serif text-sm font-semibold text-ink hover:text-accent"
                >
                  {displayTitle}
                </Link>
                <p className="font-mono text-[11px] text-muted">
                  {isReading ? "Ch" : "Ep"} {item.episodesWatched}
                  {total ? ` / ${total}` : ""}
                </p>
                {total && (
                  <div className="progress-track mt-1.5 w-full">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${Math.min(100, (item.episodesWatched / total) * 100)}%`,
                      }}
                    />
                  </div>
                )}
              </div>
              <button
                type="button"
                disabled={busyId === item.id}
                onClick={() => increment(item)}
                className="inline-flex shrink-0 items-center gap-0.5 border border-ink px-2 py-1 font-mono text-[11px] font-semibold text-ink hover:bg-ink hover:text-paper disabled:opacity-50"
              >
                <Plus className="h-3 w-3" />1
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
