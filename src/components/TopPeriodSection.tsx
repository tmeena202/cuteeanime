"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, Check, ChevronDown, Flame, Trophy } from "lucide-react";
import { AnimeCard, type AnimeCardItem } from "./AnimeCard";

type PeriodKey = "weekly" | "monthly" | "yearly";

const PERIOD_OPTIONS: Array<{
  key: PeriodKey;
  word: string;
  subtitle: string;
  icon: typeof Flame;
}> = [
  {
    key: "weekly",
    word: "Weekly",
    subtitle: "Trending & most popular right now",
    icon: Flame,
  },
  {
    key: "monthly",
    word: "Monthly",
    subtitle: "Highest rated recent releases",
    icon: Calendar,
  },
  {
    key: "yearly",
    word: "Yearly",
    subtitle: "Best-reviewed anime of the year",
    icon: Trophy,
  },
];

export function TopPeriodSection({
  weekly,
  monthly,
  yearly,
  isLoggedIn,
}: {
  weekly: AnimeCardItem[];
  monthly: AnimeCardItem[];
  yearly: AnimeCardItem[];
  isLoggedIn: boolean;
}) {
  const [period, setPeriod] = useState<PeriodKey>("weekly");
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
    PERIOD_OPTIONS.find((o) => o.key === period) ?? PERIOD_OPTIONS[0];
  const items =
    period === "weekly" ? weekly : period === "monthly" ? monthly : yearly;

  return (
    <section className="mb-12">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3">
        <div ref={dropdownRef}>
          <h2 className="flex flex-wrap items-center gap-2 font-serif text-2xl font-bold text-ink sm:text-3xl">
            <span>Top</span>
            <span className="relative inline-block">
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                aria-label={`Change period (currently ${activeOption.word})`}
                className="group inline-flex items-center gap-1 text-accent transition-colors hover:text-accent-hover focus:outline-none"
              >
                <span className="underline decoration-accent decoration-2 underline-offset-4">
                  {activeOption.word}
                </span>
                <ChevronDown
                  className={`h-5 w-5 transition-transform duration-200 ${
                    open ? "rotate-180" : ""
                  }`}
                />
              </button>

              {open && (
                <div className="animate-scale-in absolute left-0 top-full z-30 mt-2 w-40 overflow-hidden rounded-xl border border-white/10 bg-elevated/95 p-1 font-sans shadow-2xl backdrop-blur-xl">
                  {PERIOD_OPTIONS.map((opt) => {
                    const isSelected = opt.key === period;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setPeriod(opt.key);
                          setOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                          isSelected
                            ? "bg-accent/15 text-accent"
                            : "text-ink/85 hover:bg-surface hover:text-ink"
                        }`}
                      >
                        <span>{opt.word}</span>
                        {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </span>
            <span>Anime</span>
          </h2>
        </div>

        <Link
          href="/top"
          className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-accent hover:underline"
        >
          <span>View charts</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div
        key={period}
        className="animate-fade-up grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
      >
        {items.slice(0, 5).map((anime) => (
          <AnimeCard key={anime.id} anime={anime} isLoggedIn={isLoggedIn} />
        ))}
      </div>
    </section>
  );
}
