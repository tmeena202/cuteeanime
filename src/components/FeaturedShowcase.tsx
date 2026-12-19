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
  Pause,
  Play,
  Star,
  X,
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
  const [paused, setPaused] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const [trailerHovered, setTrailerHovered] = useState(false);
  const [trailerPlaying, setTrailerPlaying] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState<Record<string, boolean>>({});
  const dragStartX = useRef<number | null>(null);
  const didSwipe = useRef(false);

  const count = items.length;
  const isPaused = paused || manualPaused || trailerHovered || trailerPlaying;

  useEffect(() => {
    setTrailerHovered(false);
    setTrailerPlaying(false);
  }, [index]);

  useEffect(() => {
    if (!trailerPlaying) return;
    function onEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setTrailerPlaying(false);
    }
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [trailerPlaying]);

  useEffect(() => {
    if (count <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % count);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [count, isPaused]);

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
      } else if (/^[1-9]$/.test(e.key)) {
        const num = Number(e.key) - 1;
        if (num < count) setIndex(num);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [count]);

  if (count === 0) return null;

  const active = items[index] ?? items[0];
  const prevIndex = (index - 1 + count) % count;
  const nextIndex = (index + 1) % count;
  const prev2Index = (index - 2 + count) % count;
  const next2Index = (index + 2) % count;
  const prevItem = count > 1 ? items[prevIndex] : null;
  const nextItem = count > 2 ? items[nextIndex] : count === 2 ? items[nextIndex] : null;
  const prev2Item = count >= 5 ? items[prev2Index] : null;
  const next2Item = count >= 5 ? items[next2Index] : null;
  const displayTitle = active.titleEnglish || active.title;
  const isReading = ["MANGA", "MANHWA", "MANHUA"].includes(active.mediaKind);
  const isBookmarked = Boolean(bookmarkedIds[active.id]);
  const youtubeIdMatch = active.trailerUrl?.match(
    /(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
  );
  const youtubeId = youtubeIdMatch?.[1] ?? null;

  useEffect(() => {
    for (const candidate of [prevItem?.bannerImage, nextItem?.bannerImage]) {
      if (candidate) {
        const img = new window.Image();
        img.src = candidate;
      }
    }
  }, [prevItem?.bannerImage, nextItem?.bannerImage]);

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
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="relative w-full min-h-[480px] cursor-grab select-none overflow-hidden border-b border-hairline bg-[#09090d] text-[#f4f4f8] active:cursor-grabbing sm:min-h-[540px]"
    >
      {/* Atmospheric Banner Backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#09090d]">
        <img
          key={`bg-${active.id}`}
          src={active.bannerImage || active.coverImage}
          alt=""
          referrerPolicy="no-referrer"
          className={`animate-scale-in absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500 ${
            (trailerHovered || trailerPlaying) && youtubeId
              ? "opacity-0"
              : active.bannerImage
                ? "opacity-40"
                : "scale-110 opacity-25 blur-xl"
          }`}
        />
        {!trailerPlaying && trailerHovered && youtubeId && (
          <iframe
            key={`preview-${active.id}`}
            src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&mute=1&controls=0&loop=1&playlist=${youtubeId}&playsinline=1&rel=0`}
            title={`${displayTitle} trailer preview`}
            allow="autoplay; encrypted-media"
            className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-55"
          />
        )}
        {!trailerPlaying && (
          <>
            <div className="absolute inset-0 bg-gradient-to-r from-[#09090d] via-[#09090d]/85 to-[#09090d]/25 md:via-[#09090d]/65" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#09090d] via-transparent to-[#09090d]/45" />
          </>
        )}
      </div>

      {/* Full-Section Interactive Trailer with Audio */}
      {trailerPlaying && youtubeId && (
        <div className="absolute inset-0 z-40 bg-black">
          <iframe
            key={`full-trailer-${active.id}`}
            src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&mute=0&controls=1&playsinline=1&rel=0`}
            title={`${displayTitle} trailer`}
            allow="autoplay; encrypted-media; fullscreen"
            allowFullScreen
            className="h-full w-full"
          />
          <button
            type="button"
            onClick={() => setTrailerPlaying(false)}
            className="absolute right-4 top-4 z-50 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/80 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-md transition-colors hover:border-accent hover:bg-black hover:text-accent sm:right-8 sm:top-6"
          >
            <X className="h-3.5 w-3.5" />
            <span>Close Trailer</span>
          </button>
        </div>
      )}

      {/* Depth-Layered 3D Poster Stack (Right Side on Desktop) */}
      <div className="pointer-events-none absolute inset-0 z-10 mx-auto hidden max-w-[1440px] items-center justify-end px-8 md:flex">
        <div className="pointer-events-auto relative flex h-[360px] w-[420px] items-center justify-center lg:h-[390px] lg:w-[460px]">
          <div
            aria-hidden
            className="absolute h-64 w-64 rounded-full bg-accent/20 blur-3xl"
          />

          {prev2Item && (
            <button
              type="button"
              onClick={() => setIndex(prev2Index)}
              aria-label={`Jump to: ${prev2Item.titleEnglish || prev2Item.title}`}
              className="group absolute z-10 hidden aspect-[3/4] w-[180px] -translate-x-48 -rotate-12 scale-[0.7] overflow-hidden rounded-2xl border border-white/10 bg-black/70 opacity-35 shadow-xl transition-all duration-500 ease-out hover:opacity-65 xl:block"
            >
              <img
                src={prev2Item.coverImage}
                alt={prev2Item.titleEnglish || prev2Item.title}
                className="h-full w-full object-cover object-top"
              />
            </button>
          )}

          {prevItem && (
            <button
              type="button"
              onClick={prev}
              aria-label={`Previous: ${prevItem.titleEnglish || prevItem.title}`}
              className="group absolute z-20 aspect-[3/4] w-[195px] -translate-x-28 -rotate-6 scale-[0.84] overflow-hidden rounded-2xl border border-white/15 bg-black/60 opacity-65 shadow-2xl transition-all duration-500 ease-out hover:-translate-x-32 hover:scale-[0.88] hover:opacity-95 lg:w-[215px] lg:-translate-x-32"
            >
              <img
                src={prevItem.coverImage}
                alt={prevItem.titleEnglish || prevItem.title}
                className="h-full w-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-black/30 transition-opacity group-hover:opacity-0" />
            </button>
          )}

          {nextItem && (
            <button
              type="button"
              onClick={next}
              aria-label={`Next: ${nextItem.titleEnglish || nextItem.title}`}
              className="group absolute z-20 aspect-[3/4] w-[195px] translate-x-28 rotate-6 scale-[0.84] overflow-hidden rounded-2xl border border-white/15 bg-black/60 opacity-65 shadow-2xl transition-all duration-500 ease-out hover:translate-x-32 hover:scale-[0.88] hover:opacity-95 lg:w-[215px] lg:translate-x-32"
            >
              <img
                src={nextItem.coverImage}
                alt={nextItem.titleEnglish || nextItem.title}
                className="h-full w-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-black/30 transition-opacity group-hover:opacity-0" />
            </button>
          )}

          {next2Item && (
            <button
              type="button"
              onClick={() => setIndex(next2Index)}
              aria-label={`Jump to: ${next2Item.titleEnglish || next2Item.title}`}
              className="group absolute z-10 hidden aspect-[3/4] w-[180px] translate-x-48 rotate-12 scale-[0.7] overflow-hidden rounded-2xl border border-white/10 bg-black/70 opacity-35 shadow-xl transition-all duration-500 ease-out hover:opacity-65 xl:block"
            >
              <img
                src={next2Item.coverImage}
                alt={next2Item.titleEnglish || next2Item.title}
                className="h-full w-full object-cover object-top"
              />
            </button>
          )}

          <Link
            key={`center-${active.id}`}
            href={`/anime/${active.slug}`}
            onClick={(e) => {
              if (didSwipe.current) e.preventDefault();
            }}
            className="animate-scale-in group relative z-30 aspect-[3/4] w-[225px] overflow-hidden rounded-2xl border border-white/25 bg-black/40 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.85)] ring-1 ring-white/15 transition-transform duration-500 ease-out hover:scale-[1.03] lg:w-[245px]"
          >
            <img
              src={active.coverImage}
              alt={displayTitle}
              className="h-full w-full object-cover object-top"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-3.5 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
              <p className="truncate font-serif text-sm font-semibold text-white">
                {displayTitle}
              </p>
              <p className="font-mono text-[10px] uppercase tracking-wider text-accent">
                Open Series →
              </p>
            </div>
          </Link>
        </div>
      </div>

      {/* Top Bar: Counter + Controls */}
      <div className="relative z-10 mx-auto flex max-w-[1440px] items-center justify-between px-4 pt-6 sm:px-8 sm:pt-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/55 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-white backdrop-blur-md">
            <span className="animate-pulse-dot h-1.5 w-1.5 rounded-full bg-accent" />
            Spotlight {index + 1} / {count}
          </span>
          <span className="rounded-full border border-white/15 bg-black/55 px-3 py-1 font-mono text-[11px] uppercase text-white/90 backdrop-blur-md">
            {active.type} · {active.status}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {count > 1 && (
            <>
              <button
                type="button"
                onClick={() => setManualPaused((v) => !v)}
                aria-label={manualPaused ? "Resume auto-advance" : "Pause auto-advance"}
                className="rounded-full border border-white/20 bg-black/55 p-2 text-white backdrop-blur-md transition-all hover:border-white hover:bg-black/80"
              >
                {manualPaused ? (
                  <Play className="h-3.5 w-3.5 fill-current" />
                ) : (
                  <Pause className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={prev}
                aria-label="Previous featured"
                className="rounded-full border border-white/20 bg-black/55 p-2 text-white backdrop-blur-md transition-all hover:border-white hover:bg-black/80"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next featured"
                className="rounded-full border border-white/20 bg-black/55 p-2 text-white backdrop-blur-md transition-all hover:border-white hover:bg-black/80"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Full-Bleed Left-Aligned Content */}
      <div className="relative z-10 mx-auto max-w-[1440px] px-4 py-8 sm:px-8 sm:py-12">
        {count > 1 && (
          <div className="mb-4 flex snap-x gap-2.5 overflow-x-auto pb-1 md:hidden">
            {items.map((item, idx) => (
              <button
                key={`mob-${item.id}`}
                type="button"
                onClick={() => setIndex(idx)}
                className={`relative aspect-[3/4] w-16 shrink-0 snap-start overflow-hidden rounded-lg border transition-all ${
                  idx === index
                    ? "border-accent ring-2 ring-accent/40"
                    : "border-white/15 opacity-55"
                }`}
              >
                <img
                  src={item.coverImage}
                  alt={item.titleEnglish || item.title}
                  className="h-full w-full object-cover object-top"
                />
              </button>
            ))}
          </div>
        )}

        <div key={`content-${active.id}`} className="animate-fade-up max-w-2xl space-y-4">
          <div className="flex items-end gap-4 md:block">
            <Link
              href={`/anime/${active.slug}`}
              className="relative aspect-[3/4] w-24 shrink-0 overflow-hidden rounded-xl border border-white/20 bg-black/50 shadow-xl md:hidden"
            >
              <img
                src={active.coverImage}
                alt={displayTitle}
                className="h-full w-full object-cover object-top"
              />
            </Link>
            <div className="min-w-0 flex-1">
              {active.logoUrl ? (
                <img
                  src={active.logoUrl}
                  alt={displayTitle}
                  className="max-h-20 w-auto max-w-[200px] object-contain sm:max-h-28 sm:max-w-sm"
                />
              ) : (
                <div>
                  {active.titleJapanese && (
                    <p className="truncate font-mono text-xs tracking-[0.2em] text-white/60">
                      {active.titleJapanese}
                    </p>
                  )}
                  <h1 className="mt-1 font-serif text-2xl font-bold uppercase leading-[1.05] tracking-tight text-white sm:text-5xl">
                    {displayTitle}
                  </h1>
                </div>
              )}
            </div>
          </div>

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
              className="rounded-full border border-white/20 bg-black/50 px-3 py-1 text-xs text-white/90 backdrop-blur-sm transition-colors hover:border-white hover:text-white"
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
            className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-xs font-semibold uppercase tracking-wider text-accent-ink shadow-lg shadow-accent/30 transition-all hover:bg-accent-hover hover:shadow-xl hover:shadow-accent/40"
          >
            <span>Explore & Track</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          {!isReading && (active.episodes ?? 0) > 0 && (
            <Link
              href={`/anime/${active.slug}/episode/1`}
              onClick={(e) => {
                if (didSwipe.current) e.preventDefault();
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/55 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-md transition-colors hover:border-accent hover:text-accent"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Start Ep 1</span>
            </Link>
          )}

          <button
            type="button"
            onClick={quickBookmark}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/55 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-md transition-colors hover:border-white hover:bg-black/80"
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

          {youtubeId && (
            <button
              type="button"
              onMouseEnter={() => setTrailerHovered(true)}
              onMouseLeave={() => setTrailerHovered(false)}
              onClick={() => {
                setTrailerHovered(false);
                setTrailerPlaying((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/55 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-md transition-colors hover:border-accent hover:bg-black/80 hover:text-accent"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Watch Trailer</span>
            </button>
          )}
        </div>
        </div>
      </div>

      {/* Bottom Bar: Progress Dots */}
      <div className="relative z-10 mx-auto flex max-w-[1440px] items-center justify-end px-4 pb-5 sm:px-8">
        {count > 1 && (
          <div className="flex items-center gap-1.5">
            {items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setIndex(idx)}
                aria-label={`Show featured ${idx + 1}`}
                className={`relative h-1.5 overflow-hidden rounded-full transition-all duration-300 ${
                  idx === index ? "w-8 bg-white/25" : "w-1.5 bg-white/30 hover:bg-white/60"
                }`}
              >
                {idx === index && (
                  <span
                    key={`progress-${index}`}
                    style={{
                      animation: "featuredProgress 6s linear forwards",
                      animationPlayState: isPaused ? "paused" : "running",
                    }}
                    className="absolute inset-y-0 left-0 w-full origin-left rounded-full bg-accent"
                  />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
