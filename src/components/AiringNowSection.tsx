"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown } from "lucide-react";
import { AnimeCard, type AnimeCardItem } from "./AnimeCard";

type MediaKey = "anime" | "manga" | "movies" | "all";

const MEDIA_OPTIONS: Array<{ key: MediaKey; label: string; href: string }> = [
  { key: "anime", label: "Anime", href: "/seasonal?media=anime" },
  { key: "manga", label: "Manga", href: "/seasonal?media=manga" },
  { key: "movies", label: "Movies", href: "/seasonal?media=movies" },
  { key: "all", label: "All", href: "/seasonal" },
];

export function AiringNowSection({
  anime,
  manga,
  movies,
  all,
  isLoggedIn,
}: {
  anime: AnimeCardItem[];
  manga: AnimeCardItem[];
  movies: AnimeCardItem[];
  all: AnimeCardItem[];
  isLoggedIn: boolean;
}) {
  const [media, setMedia] = useState<MediaKey>("anime");
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const activeOption =
    MEDIA_OPTIONS.find((o) => o.key === media) ?? MEDIA_OPTIONS[0];
  const items =
    media === "manga"
      ? manga
      : media === "movies"
        ? movies
        : media === "all"
          ? all
          : anime;

  return (
    <section className="mb-12">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3 border-b border-hairline pb-3">
        <div ref={dropdownRef}>
          <h2 className="flex flex-wrap items-center gap-2 font-serif text-2xl font-bold text-ink sm:text-3xl">
            <span>Airing now</span>
            <span className="relative inline-block">
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                aria-label={`Change airing media (currently ${activeOption.label})`}
                className="group inline-flex items-center gap-1 text-accent transition-colors hover:text-accent-hover focus:outline-none"
              >
                <span className="underline decoration-accent decoration-2 underline-offset-4">
                  {activeOption.label}
                </span>
                <ChevronDown
                  className={`h-5 w-5 transition-transform duration-200 ${
                    open ? "rotate-180" : ""
                  }`}
                />
              </button>

              {open && (
                <div className="animate-scale-in absolute left-0 top-full z-30 mt-2 w-40 overflow-hidden rounded-xl border border-white/10 bg-elevated/95 p-1 font-sans shadow-2xl backdrop-blur-xl">
                  {MEDIA_OPTIONS.map((opt) => {
                    const isSelected = opt.key === media;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setMedia(opt.key);
                          setOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                          isSelected
                            ? "bg-accent/15 text-accent"
                            : "text-ink/85 hover:bg-surface hover:text-ink"
                        }`}
                      >
                        <span>{opt.label}</span>
                        {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </span>
          </h2>
        </div>

        <Link
          href={activeOption.href}
          className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-accent hover:underline"
        >
          <span>Seasonal hub</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="rounded-2xl bg-surface/40 p-6 text-sm text-muted">
          No airing {activeOption.label.toLowerCase()} titles in the database yet.
        </p>
      ) : (
        <div
          key={media}
          className="animate-fade-up grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
        >
          {items.slice(0, 5).map((item) => (
            <AnimeCard key={item.id} anime={item} isLoggedIn={isLoggedIn} />
          ))}
        </div>
      )}
    </section>
  );
}
