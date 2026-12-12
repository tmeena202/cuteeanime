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
    <div className="poster-card group relative flex flex-col border border-hairline bg-elevated transition-colors hover:border-ink">
      <div className="relative aspect-[3/4] w-full overflow-hidden border-b border-hairline bg-surface">
        <Link href={`/anime/${anime.slug}`} className="absolute inset-0">
          <Image
            src={anime.coverImage}
            alt={displayTitle}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 220px"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
          {anime.ratingAvg > 0 && (
            <div className="absolute right-2 top-2 inline-flex items-center gap-1 border border-hairline bg-paper px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink">
              <Star className="h-3 w-3 fill-accent text-accent" />
              <span>{anime.ratingAvg.toFixed(1)}</span>
            </div>
          )}
        </Link>
        <button
          type="button"
          disabled={saving || planned}
          onClick={addToPlan}
          className="absolute bottom-2 left-2 z-10 inline-flex items-center gap-1 border border-hairline bg-paper px-2 py-1 font-mono text-[10px] font-semibold text-ink shadow-sm opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100 disabled:opacity-80"
          aria-label={
            planned ? "Added to plan to watch" : "Add to plan to watch"
          }
        >
          {planned ? (
            <Check className="h-3 w-3 text-accent" />
          ) : (
            <Plus className="h-3 w-3" />
          )}
          {saving ? "Adding" : planned ? "Planned" : "Plan to watch"}
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3">
        <div>
          <Link href={`/anime/${anime.slug}`}>
            <h3 className="line-clamp-2 font-serif text-base font-semibold leading-snug text-ink group-hover:text-accent">
              {displayTitle}
            </h3>
          </Link>
          {anime.titleEnglish && anime.titleEnglish !== anime.title && (
            <p className="mt-0.5 line-clamp-1 text-[11px] text-muted">
              {anime.title}
            </p>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-hairline pt-2 font-mono text-[11px] text-muted">
          <span>
            {anime.type}
            {anime.releaseYear ? ` · ${anime.releaseYear}` : ""}
          </span>
          {anime.studio && (
            <span className="max-w-[110px] truncate">{anime.studio}</span>
          )}
        </div>
      </div>
    </div>
  );
}
