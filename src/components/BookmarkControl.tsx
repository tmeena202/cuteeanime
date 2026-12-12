"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, Check, Minus, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";

const STATUS_OPTIONS = [
  { value: "WATCHING", label: "Watching" },
  { value: "PLAN_TO_WATCH", label: "Plan to Watch" },
  { value: "COMPLETED", label: "Completed" },
  { value: "ON_HOLD", label: "On Hold" },
  { value: "DROPPED", label: "Dropped" },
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
  const [episodesWatched, setEpisodesWatched] = useState(
    isReadingMedia
      ? (initialBookmark?.chaptersRead ?? 0)
      : (initialBookmark?.episodesWatched ?? 0),
  );
  const [rewatchCount, setRewatchCount] = useState(
    initialBookmark?.rewatchCount ?? 0,
  );
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (!isLoggedIn) {
    return (
      <div className="border border-hairline bg-surface p-4">
        <p className="text-xs font-medium text-ink">
          Track this anime in your personal watchlist
        </p>
        <p className="mt-1 text-xs text-muted">
          Sign in to bookmark, update episode progress, and write reviews.
        </p>
        <Link
          href="/login"
          className="mt-3 inline-flex w-full items-center justify-center gap-2 bg-accent px-4 py-2 text-xs font-semibold uppercase tracking-wider text-accent-ink hover:bg-accent-hover"
        >
          <Bookmark className="h-3.5 w-3.5" />
          Sign in to Bookmark
        </Link>
      </div>
    );
  }

  async function saveBookmark(
    nextStatus?: string,
    nextEpisodes?: number,
    nextRewatchCount?: number,
  ) {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          animeId,
          status: nextStatus ?? status,
          episodesWatched: isReadingMedia
            ? 0
            : (nextEpisodes ?? episodesWatched),
          chaptersRead: isReadingMedia ? (nextEpisodes ?? episodesWatched) : 0,
          rewatchCount: nextRewatchCount ?? rewatchCount,
        }),
      });
      if (!res.ok) throw new Error("Failed to save bookmark");
      setSaved(true);
      setStatus(nextStatus ?? status);
      setMessage("Saved to bookmarks");
      router.refresh();
    } catch {
      setMessage("Could not save bookmark");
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
      setEpisodesWatched(0);
      setMessage("Removed from bookmarks");
    } catch {
      setMessage("Could not remove bookmark");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="border border-hairline bg-elevated p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
          Your Watchlist
        </span>
        {saved && (
          <span
            className={`status-badge status-${status.toLowerCase().replaceAll("_", "-")}`}
          >
            {STATUS_OPTIONS.find((option) => option.value === status)?.label ??
              status}
          </span>
        )}
      </div>

      <div>
        <label className="mb-1 block text-xs text-muted">Status</label>
        <select
          value={status}
          disabled={loading}
          onChange={(e) => {
            setStatus(e.target.value);
            if (saved) saveBookmark(e.target.value, episodesWatched);
          }}
          className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink focus:border-ink focus:outline-none"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1 block text-xs text-muted">
          {isReadingMedia ? "Chapters Read" : "Episodes Watched"}{" "}
          {totalUnits ? `(of ${totalUnits})` : ""}
        </label>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            max={totalUnits ?? 9999}
            value={episodesWatched}
            disabled={loading}
            onChange={(e) =>
              setEpisodesWatched(Math.max(0, Number(e.target.value)))
            }
            className="w-full border border-hairline bg-paper px-3 py-1.5 font-mono text-xs text-ink focus:border-ink focus:outline-none"
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => saveBookmark()}
            className="bg-accent px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-accent-ink hover:bg-accent-hover disabled:opacity-50"
          >
            {saved ? "Update" : "Save"}
          </button>
        </div>
      </div>

      {saved && status === "COMPLETED" && (
        <button
          type="button"
          disabled={loading}
          onClick={() => {
            const nextRewatchCount = rewatchCount + 1;
            setRewatchCount(nextRewatchCount);
            setEpisodesWatched(0);
            void saveBookmark("WATCHING", 0, nextRewatchCount);
          }}
          className="inline-flex items-center gap-1 text-xs text-muted hover:text-accent"
        >
          <RotateCcw className="h-3 w-3" /> Rewatch · {rewatchCount}
        </button>
      )}

      {saved && totalUnits !== null && (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              const next = Math.min(totalUnits, episodesWatched + 1);
              setEpisodesWatched(next);
              void saveBookmark(
                next === totalUnits
                  ? "COMPLETED"
                  : status === "PLAN_TO_WATCH"
                    ? "WATCHING"
                    : status,
                next,
              );
            }}
            className="inline-flex items-center justify-center gap-1.5 bg-accent px-3 py-2 text-xs font-semibold text-accent-ink disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Next {isReadingMedia ? "Chapter" : "Episode"}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              const next = totalUnits;
              setEpisodesWatched(next);
              void saveBookmark("COMPLETED", next);
            }}
            className="inline-flex items-center justify-center gap-1.5 border border-hairline bg-paper px-3 py-2 text-xs font-semibold text-ink disabled:opacity-50"
          >
            <Check className="h-3.5 w-3.5" /> Mark Complete
          </button>
        </div>
      )}

      {saved && (
        <button
          type="button"
          disabled={loading}
          onClick={removeBookmark}
          className="inline-flex items-center gap-1 text-xs text-muted hover:text-accent"
        >
          <Trash2 className="h-3 w-3" />
          Remove bookmark
        </button>
      )}

      {message && <p className="text-xs text-muted">{message}</p>}
    </div>
  );
}
