"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, Check, Minus, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";

const STATUS_OPTIONS = [
  { value: "WATCHING", label: "Watching", readingLabel: "Reading" },
  { value: "PLAN_TO_WATCH", label: "Plan to watch", readingLabel: "Plan to read" },
  { value: "COMPLETED", label: "Completed", readingLabel: "Completed" },
  { value: "ON_HOLD", label: "On hold", readingLabel: "On hold" },
  { value: "DROPPED", label: "Dropped", readingLabel: "Dropped" },
] as const;

interface BookmarkControlProps {
  animeId: string;
  isReadingMedia?: boolean;
  totalUnits: number | null;
  isLoggedIn: boolean;
  initialBookmark: {
    status: string;
    episodesWatched: number;
    chaptersRead: number;
    rewatchCount: number;
    notes: string | null;
  } | null;
}

export function BookmarkControl({
  animeId,
  isReadingMedia = false,
  totalUnits,
  isLoggedIn,
  initialBookmark,
}: BookmarkControlProps) {
  const router = useRouter();
  const [saved, setSaved] = useState(Boolean(initialBookmark));
  const [status, setStatus] = useState(
    initialBookmark?.status ?? "PLAN_TO_WATCH",
  );
  const [progress, setProgress] = useState(
    isReadingMedia
      ? (initialBookmark?.chaptersRead ?? 0)
      : (initialBookmark?.episodesWatched ?? 0),
  );
  const [rewatchCount, setRewatchCount] = useState(
    initialBookmark?.rewatchCount ?? 0,
  );
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const unitShort = isReadingMedia ? "Ch" : "Ep";

  if (!isLoggedIn) {
    return (
      <section className="flex flex-col gap-3 rounded-lg bg-surface p-4">
        <h3 className="font-mono text-[11px] uppercase tracking-wider text-muted">
          Watchlist
        </h3>
        <p className="text-sm leading-relaxed text-ink">
          Track your progress, set a status, and pick up where you left off.
        </p>
        <Link
          href="/login"
          className="flex h-10 items-center justify-center gap-2 rounded-md bg-accent text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
        >
          <Bookmark className="h-4 w-4" aria-hidden />
          Sign in to track
        </Link>
      </section>
    );
  }

  async function saveBookmark(
    nextStatus: string,
    nextProgress: number,
    nextRewatchCount = rewatchCount,
  ) {
    const prev = { status, progress, saved };
    setStatus(nextStatus);
    setProgress(nextProgress);
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          animeId,
          status: nextStatus,
          episodesWatched: isReadingMedia ? 0 : nextProgress,
          chaptersRead: isReadingMedia ? nextProgress : 0,
          rewatchCount: nextRewatchCount,
        }),
      });
      if (!res.ok) throw new Error("Failed to save bookmark");
      setSaved(true);
      router.refresh();
    } catch {
      setStatus(prev.status);
      setProgress(prev.progress);
      setSaved(prev.saved);
      setMessage("Could not save. Try again.");
    } finally {
      setLoading(false);
    }
  }

  async function removeBookmark() {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/bookmarks?animeId=${animeId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to remove");
      setSaved(false);
      setStatus("PLAN_TO_WATCH");
      setProgress(0);
      router.refresh();
    } catch {
      setMessage("Could not remove. Try again.");
    } finally {
      setLoading(false);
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

  const isComplete = totalUnits !== null && progress >= totalUnits;

  return (
    <section
      aria-labelledby="watchlist-heading"
      className="flex flex-col gap-4 rounded-lg bg-surface p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h3
          id="watchlist-heading"
          className="font-mono text-[11px] uppercase tracking-wider text-muted"
        >
          Watchlist
        </h3>
        {saved ? (
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-success">
            <Check className="h-3 w-3" aria-hidden />
            In your list
          </span>
        ) : (
          <span className="font-mono text-[11px] text-muted">Not added</span>
        )}
      </div>

      <div
        role="radiogroup"
        aria-label="Watch status"
        className="flex flex-wrap gap-1.5"
      >
        {STATUS_OPTIONS.map((opt) => {
          const active = saved && status === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={loading}
              onClick={() => {
                const nextProgress =
                  opt.value === "COMPLETED" && totalUnits ? totalUnits : progress;
                void saveBookmark(opt.value, nextProgress);
              }}
              className={`h-9 rounded-full px-3.5 text-xs font-medium transition-colors disabled:opacity-60 ${
                active
                  ? "bg-ink text-paper"
                  : "bg-elevated text-muted hover:text-ink"
              }`}
            >
              {isReadingMedia ? opt.readingLabel : opt.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 rounded-md bg-elevated p-1.5">
        <button
          type="button"
          onClick={() => stepProgress(-1)}
          disabled={loading || progress === 0}
          aria-label={`Previous ${isReadingMedia ? "chapter" : "episode"}`}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-ink transition-colors hover:bg-hairline disabled:opacity-40"
        >
          <Minus className="h-4 w-4" aria-hidden />
        </button>
        <div className="flex min-w-0 flex-1 flex-col items-center">
          <span className="font-serif text-xl font-semibold tabular-nums leading-tight text-ink">
            {unitShort} {progress}
            {totalUnits ? (
              <span className="text-sm font-normal text-muted">
                {" "}/ {totalUnits}
              </span>
            ) : null}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
            {isReadingMedia ? "Chapters read" : "Watched"}
          </span>
        </div>
        <button
          type="button"
          onClick={() => stepProgress(1)}
          disabled={loading || isComplete}
          aria-label={`Next ${isReadingMedia ? "chapter" : "episode"}`}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-40"
        >
          <Plus className="h-4 w-4" aria-hidden />
        </button>
      </div>

      {saved && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs">
          {status === "COMPLETED" ? (
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                const nextRewatchCount = rewatchCount + 1;
                setRewatchCount(nextRewatchCount);
                void saveBookmark("WATCHING", 0, nextRewatchCount);
              }}
              className="inline-flex items-center gap-1.5 text-muted transition-colors hover:text-ink"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              Rewatch{rewatchCount > 0 ? ` (${rewatchCount})` : ""}
            </button>
          ) : totalUnits ? (
            <button
              type="button"
              disabled={loading}
              onClick={() => void saveBookmark("COMPLETED", totalUnits)}
              className="inline-flex items-center gap-1.5 text-muted transition-colors hover:text-ink"
            >
              <Check className="h-3.5 w-3.5" aria-hidden />
              Mark all watched
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            disabled={loading}
            onClick={removeBookmark}
            className="inline-flex items-center gap-1.5 text-muted transition-colors hover:text-accent"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden />
            Remove
          </button>
        </div>
      )}

      {message && (
        <p role="alert" className="text-xs text-accent">
          {message}
        </p>
      )}
    </section>
  );
}
