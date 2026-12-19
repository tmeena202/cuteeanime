"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Check,
  ChevronDown,
  ListPlus,
  Minus,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { StarRatingBar, getRatingColorTheme } from "./StarRatingBar";

const STATUS_OPTIONS = [
  { value: "WATCHING", label: "Watching", readingLabel: "Reading" },
  { value: "PLAN_TO_WATCH", label: "Plan to watch", readingLabel: "Plan to read" },
  { value: "COMPLETED", label: "Completed", readingLabel: "Completed" },
  { value: "ON_HOLD", label: "On hold", readingLabel: "On hold" },
  { value: "DROPPED", label: "Dropped", readingLabel: "Dropped" },
] as const;

interface UserListOption {
  id: string;
  title: string;
  hasAnime: boolean;
}

export function CompactTrackingBar({
  animeId,
  isLoggedIn,
  isReadingMedia,
  totalUnits,
  initialUserScore,
  initialRatingAvg,
  initialBookmark,
  initialLists,
}: {
  animeId: string;
  isLoggedIn: boolean;
  isReadingMedia: boolean;
  totalUnits: number | null;
  initialUserScore: number | null;
  initialRatingAvg: number;
  initialBookmark: {
    status: string;
    episodesWatched: number;
    chaptersRead: number;
    rewatchCount: number;
    notes?: string | null;
  } | null;
  initialLists: UserListOption[];
}) {
  const router = useRouter();
  const barRef = useRef<HTMLDivElement>(null);
  const [openPopover, setOpenPopover] = useState<"rate" | "status" | "lists" | null>(null);

  // Rating state
  const [savedScore, setSavedScore] = useState<number | null>(initialUserScore);
  const [ratingAvg, setRatingAvg] = useState<number>(initialRatingAvg);
  const [savingRate, setSavingRate] = useState(false);

  // Bookmark state
  const [savedBm, setSavedBm] = useState(Boolean(initialBookmark));
  const [status, setStatus] = useState(initialBookmark?.status ?? "PLAN_TO_WATCH");
  const [progress, setProgress] = useState(
    isReadingMedia
      ? (initialBookmark?.chaptersRead ?? 0)
      : (initialBookmark?.episodesWatched ?? 0),
  );
  const [rewatchCount, setRewatchCount] = useState(
    initialBookmark?.rewatchCount ?? 0,
  );
  const [seriesNote, setSeriesNote] = useState(initialBookmark?.notes ?? "");
  const [savingBm, setSavingBm] = useState(false);

  // Lists state
  const [lists, setLists] = useState<UserListOption[]>(initialLists);
  const [busyListId, setBusyListId] = useState<string | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenPopover(null);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenPopover(null);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  if (!isLoggedIn) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <p className="text-xs text-muted">
          Sign in to rate, track episodes, and save to custom lists.
        </p>
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
        >
          <Bookmark className="h-3.5 w-3.5" />
          Sign in to track
        </Link>
      </div>
    );
  }

  async function saveScore(score: number) {
    const rounded = Math.round(score * 10) / 10;
    setSavingRate(true);
    try {
      const res = await fetch("/api/ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ animeId, score: rounded }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setSavedScore(data.score);
      setRatingAvg(data.ratingAvg);
      router.refresh();
    } finally {
      setSavingRate(false);
    }
  }

  async function saveBookmark(
    nextStatus: string,
    nextProgress: number,
    nextRewatch = rewatchCount,
    nextNotes = seriesNote,
  ) {
    setStatus(nextStatus);
    setProgress(nextProgress);
    setRewatchCount(nextRewatch);
    setSavingBm(true);
    try {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          animeId,
          status: nextStatus,
          episodesWatched: isReadingMedia ? 0 : nextProgress,
          chaptersRead: isReadingMedia ? nextProgress : 0,
          rewatchCount: nextRewatch,
          notes: nextNotes.trim() || null,
        }),
      });
      if (res.ok) {
        setSavedBm(true);
        router.refresh();
      }
    } finally {
      setSavingBm(false);
    }
  }

  async function removeBookmark() {
    setSavingBm(true);
    try {
      const res = await fetch(`/api/bookmarks?animeId=${animeId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setSavedBm(false);
        setStatus("PLAN_TO_WATCH");
        setProgress(0);
        setOpenPopover(null);
        router.refresh();
      }
    } finally {
      setSavingBm(false);
    }
  }

  function stepProgress(delta: number) {
    const max = totalUnits ?? Number.MAX_SAFE_INTEGER;
    const next = Math.min(max, Math.max(0, progress + delta));
    if (next === progress) return;
    const nextStatus =
      totalUnits && next === totalUnits
        ? "COMPLETED"
        : next > 0 && (status === "PLAN_TO_WATCH" || status === "COMPLETED")
          ? "WATCHING"
          : status;
    void saveBookmark(nextStatus, next);
  }

  async function toggleList(list: UserListOption) {
    setBusyListId(list.id);
    try {
      const res = await fetch("/api/lists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: list.hasAnime ? "removeItem" : "addItem",
          listId: list.id,
          animeId,
        }),
      });
      if (res.ok) {
        setLists((prev) =>
          prev.map((l) =>
            l.id === list.id ? { ...l, hasAnime: !list.hasAnime } : l,
          ),
        );
      }
    } finally {
      setBusyListId(null);
    }
  }

  const theme = getRatingColorTheme(savedScore);
  const activeStatusLabel =
    STATUS_OPTIONS.find((o) => o.value === status)?.[
      isReadingMedia ? "readingLabel" : "label"
    ] ?? "Add to watchlist";
  const inListsCount = lists.filter((l) => l.hasAnime).length;
  const unitShort = isReadingMedia ? "Ch" : "Ep";

  return (
    <div ref={barRef} className="relative flex flex-wrap items-center gap-2.5 pt-1">
      {/* 1. Watchlist Status Dropdown Pill */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpenPopover((p) => (p === "status" ? null : "status"))}
          className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
            savedBm
              ? "border-accent/50 bg-accent/15 text-accent"
              : "border-hairline bg-surface text-ink hover:border-ink/40"
          }`}
        >
          <Bookmark className="h-3.5 w-3.5" />
          <span>{savedBm ? activeStatusLabel : "Add to Watchlist"}</span>
          <ChevronDown className="h-3.5 w-3.5 opacity-70" />
        </button>

        {openPopover === "status" && (
          <div className="animate-scale-in absolute left-0 top-full z-40 mt-2 w-56 rounded-xl border border-hairline bg-elevated p-1.5 shadow-2xl">
            {STATUS_OPTIONS.map((opt) => {
              const active = savedBm && status === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={savingBm}
                  onClick={() => {
                    const nextProgress =
                      opt.value === "COMPLETED" && totalUnits ? totalUnits : progress;
                    void saveBookmark(opt.value, nextProgress);
                    setOpenPopover(null);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                    active ? "bg-accent text-accent-ink" : "text-ink hover:bg-surface"
                  }`}
                >
                  <span>{isReadingMedia ? opt.readingLabel : opt.label}</span>
                  {active && <Check className="h-3.5 w-3.5" />}
                </button>
              );
            })}
            <div className="mt-1.5 space-y-2 border-t border-hairline px-2 pt-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-muted">Rewatches</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={savingBm || rewatchCount <= 0}
                    onClick={() =>
                      void saveBookmark(status, progress, Math.max(0, rewatchCount - 1))
                    }
                    className="flex h-6 w-6 items-center justify-center rounded border border-hairline bg-surface text-ink disabled:opacity-40"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-6 text-center font-mono font-semibold text-ink">
                    {rewatchCount}
                  </span>
                  <button
                    type="button"
                    disabled={savingBm}
                    onClick={() =>
                      void saveBookmark(status, progress, rewatchCount + 1)
                    }
                    className="flex h-6 w-6 items-center justify-center rounded border border-hairline bg-surface text-ink disabled:opacity-40"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>
              <div className="flex gap-1">
                <input
                  type="text"
                  value={seriesNote}
                  onChange={(e) => setSeriesNote(e.target.value)}
                  placeholder="Personal note..."
                  className="min-w-0 flex-1 rounded-lg border border-hairline bg-paper px-2 py-1 text-[11px] text-ink focus:border-accent focus:outline-none"
                />
                <button
                  type="button"
                  disabled={savingBm}
                  onClick={() => void saveBookmark(status, progress)}
                  className="rounded-lg bg-accent px-2 py-1 text-[10px] font-semibold text-accent-ink hover:bg-accent-hover"
                >
                  Save
                </button>
              </div>
            </div>
            {savedBm && (
              <button
                type="button"
                disabled={savingBm}
                onClick={removeBookmark}
                className="mt-1 flex w-full items-center gap-2 border-t border-hairline px-3 py-2 text-xs text-danger hover:bg-surface"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remove from list</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* 2. Inline Progress Stepper (- Ep 4/12 +) */}
      <div className="inline-flex h-10 items-center rounded-xl border border-hairline bg-surface px-1.5">
        <button
          type="button"
          onClick={() => stepProgress(-1)}
          disabled={savingBm || progress <= 0}
          aria-label="Decrease progress"
          className="flex h-7 w-7 items-center justify-center rounded-lg text-ink transition-colors hover:bg-elevated disabled:opacity-40"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="px-2.5 font-mono text-xs font-semibold tabular-nums text-ink">
          {unitShort} {progress}
          {totalUnits ? `/${totalUnits}` : ""}
        </span>
        <button
          type="button"
          onClick={() => stepProgress(1)}
          disabled={savingBm || (totalUnits !== null && progress >= totalUnits)}
          aria-label="Increase progress"
          className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 3. Rating Popover Pill */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpenPopover((p) => (p === "rate" ? null : "rate"))}
          className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 font-mono text-xs font-semibold transition-colors ${theme.pill}`}
        >
          <Star className="h-3.5 w-3.5 fill-current" />
          <span>{savedScore !== null ? `Rated ${savedScore.toFixed(1)}` : "Rate"}</span>
          <ChevronDown className="h-3.5 w-3.5 opacity-70" />
        </button>

        {openPopover === "rate" && (
          <div className="animate-scale-in absolute left-0 top-full z-40 mt-2 w-80 space-y-3 rounded-xl border border-hairline bg-elevated p-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
                Instant Star Rating
              </span>
              <span className="font-mono text-[10px] text-muted">
                Community: {ratingAvg > 0 ? ratingAvg.toFixed(1) : "—"}
              </span>
            </div>

            <StarRatingBar
              value={savedScore}
              saving={savingRate}
              compact
              onRate={(score) => void saveScore(score)}
            />
          </div>
        )}
      </div>

      {/* 4. Custom Lists Popover Pill */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpenPopover((p) => (p === "lists" ? null : "lists"))}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3.5 text-xs font-semibold text-ink transition-colors hover:border-ink/40"
        >
          <ListPlus className="h-3.5 w-3.5 text-accent" />
          <span>Lists{inListsCount > 0 ? ` (${inListsCount})` : ""}</span>
          <ChevronDown className="h-3.5 w-3.5 opacity-70" />
        </button>

        {openPopover === "lists" && (
          <div className="animate-scale-in absolute right-0 top-full z-40 mt-2 w-60 space-y-2 rounded-xl border border-hairline bg-elevated p-3 shadow-2xl sm:left-0 sm:right-auto">
            <div className="flex items-center justify-between border-b border-hairline pb-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
                Custom Lists
              </span>
              <Link href="/lists" className="text-xs font-semibold text-accent hover:underline">
                Manage
              </Link>
            </div>
            {lists.length === 0 ? (
              <Link
                href="/lists"
                className="block rounded-lg bg-surface px-3 py-2 text-center text-xs font-medium text-ink hover:bg-hairline"
              >
                + Create your first list
              </Link>
            ) : (
              <div className="max-h-48 space-y-1 overflow-y-auto">
                {lists.map((list) => (
                  <button
                    key={list.id}
                    type="button"
                    disabled={busyListId === list.id}
                    onClick={() => void toggleList(list)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                      list.hasAnime
                        ? "bg-accent/15 font-semibold text-accent"
                        : "text-ink hover:bg-surface"
                    }`}
                  >
                    <span className="truncate">{list.title}</span>
                    {list.hasAnime && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
