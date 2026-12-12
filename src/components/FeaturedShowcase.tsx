"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Star,
} from "lucide-react";

export interface FeaturedItem {
  id: string;
  slug: string;
  title: string;
  titleEnglish: string | null;
  titleJapanese: string | null;
  synopsis: string;
  editorialNote: string | null;
  coverImage: string;
  bannerImage: string | null;
  logoUrl: string | null;
  trailerUrl: string | null;
  type: string;
  mediaKind: string;
  status: string;
  episodes: number | null;
  chapters: number | null;
  studio: string | null;
  releaseYear: number | null;
  ratingAvg: number;
  bookmarkCount: number;
  reviewCount: number;
  featuredImages?: unknown;
  genres: { genre: { id: string; name: string; slug: string } }[];
}

export function FeaturedShowcase({
  items,
  isLoggedIn = false,
}: {
  items: FeaturedItem[];
  isLoggedIn?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [bookmarkedIds, setBookmarkedIds] = useState<Record<string, boolean>>({});
  const dragStartX = useRef<number | null>(null);
  const didSwipe = useRef(false);

  const count = items.length;

  useEffect(() => {
    if (count <= 1) return;
    function onKeyDown(e: KeyboardEvent) {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }
      if (e.key === "ArrowLeft") {
        setIndex((i) => (i - 1 + count) % count);
      } else if (e.key === "ArrowRight") {
        setIndex((i) => (i + 1) % count);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [count]);

  if (count === 0) return null;

  const active = items[index] ?? items[0];
  const displayTitle = active.titleEnglish || active.title;
  const isReading = ["MANGA", "MANHWA", "MANHUA"].includes(active.mediaKind);
  const isBookmarked = Boolean(bookmarkedIds[active.id]);

  // Use admin-curated featuredImages (up to 3 HD URLs) if set, otherwise 1 crisp coverImage
  const customImages = Array.isArray(active.featuredImages)
    ? (active.featuredImages as string[]).filter(Boolean).slice(0, 3)
    : [];
  const collageImages =
    customImages.length >= 2 ? customImages : [active.coverImage];

  function prev() {
    setIndex((i) => (i - 1 + count) % count);
  }

  function next() {
    setIndex((i) => (i + 1) % count);
  }

  function handlePointerDown(e: React.PointerEvent) {
    dragStartX.current = e.clientX;
    didSwipe.current = false;
  }

  function handlePointerUp(e: React.PointerEvent) {
    if (dragStartX.current === null) return;
    const delta = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(delta) > 45) {
      didSwipe.current = true;
      if (delta < 0) next();
      else prev();
    }
  }

  async function quickBookmark() {
    if (!isLoggedIn) {
      window.location.href = "/login";
      return;
    }
    const res = await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        animeId: active.id,
        status: "PLAN_TO_WATCH",
        episodesWatched: 0,
      }),
    });
    if (res.ok) {
      setBookmarkedIds((prev) => ({ ...prev, [active.id]: true }));
    }
  }

  return (
    <section
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="relative w-full min-h-[460px] cursor-grab select-none overflow-hidden bg-[#121214] text-[#F4F1EA] active:cursor-grabbing sm:min-h-[520px]"
    >
      {/* Crisp 1-Poster Default OR Admin-Curated 3-Card Collage */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#121214]">
        <div className="ml-auto hidden h-full w-[48%] items-center justify-end pr-8 md:flex">
          <div
            className={`grid w-full gap-3 ${
              collageImages.length === 1
                ? "max-w-[260px] grid-cols-1"
                : collageImages.length === 2
                ? "max-w-[380px] grid-cols-2"
                : "max-w-[540px] grid-cols-3"
            }`}
          >
            {collageImages.map((imgUrl, colIdx) => (
              <div
                key={`${active.id}-${colIdx}`}
                className="relative aspect-[3/4] w-full overflow-hidden border border-white/15 bg-black/40"
              >
                <img
                  src={imgUrl}
                  alt={displayTitle}
                  className="h-full w-full object-cover object-top"
                />
              </div>
            ))}
          </div>
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-[#121214] via-[#121214]/90 to-transparent md:via-[#121214]/60" />
      </div>

      {/* Top Bar: Counter + Controls */}
      <div className="relative z-10 mx-auto flex max-w-[1440px] items-center justify-between px-4 pt-6 sm:px-8 sm:pt-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 border border-white/20 bg-black/60 px-2.5 py-1 font-mono text-[11px] uppercase tracking-widest text-[#F4F1EA]">
            <span className="h-1.5 w-1.5 bg-accent" />
            Featured {index + 1} / {count}
          </span>
          <span className="border border-white/20 bg-black/60 px-2.5 py-1 font-mono text-[11px] uppercase text-[#F4F1EA]">
            {active.type} · {active.status}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {count > 1 && (
            <>
              <button
                type="button"
                onClick={prev}
                aria-label="Previous featured"
                className="border border-white/20 bg-black/60 p-1.5 text-[#F4F1EA] hover:border-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next featured"
                className="border border-white/20 bg-black/60 p-1.5 text-[#F4F1EA] hover:border-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Full-Bleed Left-Aligned Content */}
      <div className="relative z-10 mx-auto max-w-[1440px] px-4 py-8 sm:px-8 sm:py-12">
        <div className="max-w-2xl space-y-4">
        {active.logoUrl ? (
          <img
            src={active.logoUrl}
            alt={displayTitle}
            className="max-h-24 w-auto max-w-xs object-contain sm:max-h-28 sm:max-w-sm"
          />
        ) : (
          <div>
            {active.titleJapanese && (
              <p className="font-mono text-xs tracking-[0.2em] text-white/60">
                {active.titleJapanese}
              </p>
            )}
            <h1 className="mt-1 font-serif text-3xl font-bold uppercase leading-[1.05] tracking-tight text-white sm:text-5xl">
              {displayTitle}
            </h1>
          </div>
        )}

        {/* Key Stats Row */}
        <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-white/85">
          <span className="inline-flex items-center gap-1 font-semibold text-white">
            <Star className="h-3.5 w-3.5 fill-accent text-accent" />
            {active.ratingAvg > 0 ? `${active.ratingAvg.toFixed(1)} / 10` : "Unrated"}
          </span>
          <span>
            {isReading
              ? `${active.chapters ?? "?"} Chapters`
              : `${active.episodes ?? "?"} Episodes`}
          </span>
          {active.studio && <span>{active.studio}</span>}
          {active.releaseYear && <span>{active.releaseYear}</span>}
          <span className="inline-flex items-center gap-1">
            <Bookmark className="h-3 w-3" /> {active.bookmarkCount}
          </span>
          <span className="inline-flex items-center gap-1">
            <MessageSquare className="h-3 w-3" /> {active.reviewCount}
          </span>
        </div>

        <p className="text-sm leading-relaxed text-white/85 line-clamp-3">
          {active.editorialNote || active.synopsis}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {active.genres.slice(0, 4).map(({ genre }) => (
            <Link
              key={genre.id}
              href={`/genre/${genre.slug}`}
              className="border border-white/25 bg-black/50 px-2.5 py-0.5 text-xs text-white transition-colors hover:border-white"
            >
              {genre.name}
            </Link>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            href={`/anime/${active.slug}`}
            onClick={(e) => {
              if (didSwipe.current) e.preventDefault();
            }}
            className="inline-flex items-center gap-2 bg-accent px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-accent-ink transition-colors hover:bg-accent-hover"
          >
            <span>Read Reviews & Details</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          <button
            type="button"
            onClick={quickBookmark}
            className="inline-flex items-center gap-1.5 border border-white/30 bg-black/60 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:border-white"
          >
            {isBookmarked ? (
              <>
                <Check className="h-3.5 w-3.5 text-accent" />
                <span>Bookmarked</span>
              </>
            ) : (
              <>
                <Bookmark className="h-3.5 w-3.5" />
                <span>+ Bookmark</span>
              </>
            )}
          </button>
        </div>
        </div>
      </div>

      {/* Bottom Bar: Swipe Hint + Progress Dots */}
      <div className="relative z-10 mx-auto flex max-w-[1440px] items-center justify-between px-4 pb-5 sm:px-8">
        <span className="font-mono text-[10px] uppercase tracking-widest text-white/50">
          Swipe or use ← → keys
        </span>
        {count > 1 && (
          <div className="flex items-center gap-1.5">
            {items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setIndex(idx)}
                aria-label={`Show featured ${idx + 1}`}
                className={`h-1.5 transition-all ${
                  idx === index ? "w-5 bg-accent" : "w-1.5 bg-white/30 hover:bg-white/60"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
