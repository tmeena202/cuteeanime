"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Check, Plus, Star } from "lucide-react";

export interface AnimeCardItem {
  id: string;
  slug: string;
  title: string;
  titleEnglish: string | null;
  coverImage: string;
  type: string;
  releaseYear: number | null;
  studio: string | null;
  ratingAvg: number;
  genres: { genre: { name: string; slug: string } }[];
}

export function AnimeCard({
  anime,
  isLoggedIn = false,
}: {
  anime: AnimeCardItem;
  isLoggedIn?: boolean;
}) {
  const displayTitle = anime.titleEnglish || anime.title;
  const router = useRouter();
  const [planned, setPlanned] = useState(false);
  const [saving, setSaving] = useState(false);

  async function addToPlan() {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          animeId: anime.id,
          status: "PLAN_TO_WATCH",
          episodesWatched: 0,
        }),
      });
      if (res.ok) setPlanned(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="group relative flex flex-col transition-transform duration-300 hover:-translate-y-1">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-surface shadow-md transition-shadow duration-300 group-hover:shadow-xl">
        <Link href={`/anime/${anime.slug}`} className="absolute inset-0">
          <Image
            src={anime.coverImage}
            alt={displayTitle}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 220px"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />

          {/* Top Left: Format Badge */}
          <span className="absolute left-2.5 top-2.5 rounded-md bg-black/65 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-white/90 backdrop-blur-sm">
            {anime.type}
          </span>

          {/* Top Right: Rating Badge */}
          {anime.ratingAvg > 0 && (
            <div className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[11px] font-semibold text-white backdrop-blur-sm">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              <span>{anime.ratingAvg.toFixed(1)}</span>
            </div>
          )}

          {/* Bottom Overlay: Title + Year/Studio */}
          <div className="absolute inset-x-0 bottom-0 p-3 pt-8">
            <h3 className="line-clamp-2 font-serif text-sm font-bold leading-snug text-white transition-colors group-hover:text-accent sm:text-base">
              {displayTitle}
            </h3>
            <div className="mt-1 flex items-center justify-between gap-2 font-mono text-[10px] text-white/75">
              <span className="truncate">
                {anime.releaseYear ? anime.releaseYear : "TBA"}
                {anime.studio ? ` · ${anime.studio}` : ""}
              </span>
            </div>
          </div>
        </Link>

        {/* Quick Plan to Watch Pill (hover on desktop) */}
        <button
          type="button"
          disabled={saving || planned}
          onClick={addToPlan}
          className="absolute bottom-2.5 right-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 font-mono text-[10px] font-semibold text-black shadow-md backdrop-blur-sm opacity-100 transition-all hover:bg-accent hover:text-accent-ink sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100 disabled:opacity-80"
          aria-label={
            planned ? "Added to plan to watch" : "Add to plan to watch"
          }
        >
          {planned ? (
            <Check className="h-3 w-3 text-accent" />
          ) : (
            <Plus className="h-3 w-3" />
          )}
          {saving ? "Adding" : planned ? "Planned" : "Plan"}
        </button>
      </div>
    </div>
  );
}
