"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AnimeCard, type AnimeCardItem } from "./AnimeCard";

export function HomeMediaTabs({
  animeItems,
  mangaItems,
  movieItems,
}: {
  animeItems: AnimeCardItem[];
  mangaItems: AnimeCardItem[];
  movieItems: AnimeCardItem[];
}) {
  const [tab, setTab] = useState<"anime" | "manga" | "movies">("anime");

  const activeItems =
    tab === "anime" ? animeItems : tab === "manga" ? mangaItems : movieItems;
  const viewAllHref =
    tab === "anime" ? "/anime" : tab === "manga" ? "/manga" : "/movies";

  return (
    <section className="mb-12">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3 border-b border-hairline pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab("anime")}
            className={`border px-3 py-1.5 font-serif text-base font-semibold transition-colors ${
              tab === "anime"
                ? "border-ink bg-ink text-paper"
                : "border-hairline bg-elevated text-muted hover:border-ink hover:text-ink"
            }`}
          >
            Top Anime
          </button>
          <button
            type="button"
            onClick={() => setTab("manga")}
            className={`border px-3 py-1.5 font-serif text-base font-semibold transition-colors ${
              tab === "manga"
                ? "border-ink bg-ink text-paper"
                : "border-hairline bg-elevated text-muted hover:border-ink hover:text-ink"
            }`}
          >
            Manga & Manhwa
          </button>
          <button
            type="button"
            onClick={() => setTab("movies")}
            className={`border px-3 py-1.5 font-serif text-base font-semibold transition-colors ${
              tab === "movies"
                ? "border-ink bg-ink text-paper"
                : "border-hairline bg-elevated text-muted hover:border-ink hover:text-ink"
            }`}
          >
            Movies
          </button>
        </div>

        <Link
          href={viewAllHref}
          className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-accent hover:underline"
        >
          <span>View all</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {activeItems.length === 0 ? (
        <div className="border border-hairline bg-surface p-6 text-xs text-muted">
          No titles in this category yet. Import them from{" "}
          <Link href="/admin" className="text-accent underline">
            /admin
          </Link>
          .
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {activeItems.map((item) => (
            <AnimeCard key={item.id} anime={item} />
          ))}
        </div>
      )}
    </section>
  );
}
