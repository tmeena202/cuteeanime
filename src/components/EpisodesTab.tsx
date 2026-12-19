"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpDown,
  Check,
  LayoutGrid,
  LayoutList,
  MessageSquare,
  Plus,
  Search,
  Star,
  X,
} from "lucide-react";

export interface EpisodeCommentItem {
  id: string;
  content: string;
  timestamp?: string | null;
  hasSpoilers: boolean;
  createdAt: string;
  username: string;
}

export interface EpisodeItem {
  id: string;
  number: number;
  title: string;
  synopsis: string | null;
  thumbnail: string | null;
  status: string;
  airDate: string | null;
  isFiller?: boolean;
  isRecap?: boolean;
  ratingAvg?: number;
  ratingCount?: number;
  commentCount?: number;
  comments: EpisodeCommentItem[];
}

export function EpisodesTab({
  animeId,
  animeSlug,
  totalEpisodes,
  needsInitialSync = false,
  initialWatched = 0,
  isLoggedIn,
  isAdmin,
  initialEpisodes,
}: {
  animeId: string;
  animeSlug: string;
  totalEpisodes: number | null;
  needsInitialSync?: boolean;
  initialWatched?: number;
  isLoggedIn: boolean;
  isAdmin: boolean;
  initialEpisodes: EpisodeItem[];
}) {
  const router = useRouter();
  const [episodes, setEpisodes] = useState<EpisodeItem[]>(initialEpisodes);
  const [syncingBg, setSyncingBg] = useState(false);

  useEffect(() => {
    if (!needsInitialSync) return;
    let cancelled = false;
    setSyncingBg(true);
    fetch("/api/episodes/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "anime", animeId, page: 1 }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.synced || !Array.isArray(data.episodes)) return;
        setEpisodes((prev) => {
          const map = new Map<number, EpisodeItem>();
          for (const item of prev) map.set(item.number, item);
          for (const item of data.episodes as EpisodeItem[]) {
            map.set(item.number, item);
          }
          return Array.from(map.values()).sort((a, b) => a.number - b.number);
        });
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setSyncingBg(false);
      });
    return () => {
      cancelled = true;
    };
  }, [animeId, needsInitialSync]);
  const [watchedCount, setWatchedCount] = useState<number>(initialWatched);
  const [episodeQuery, setEpisodeQuery] = useState("");
  const [jumpNumber, setJumpNumber] = useState("");
  const [imagePreview, setImagePreview] = useState<{
    src: string;
    alt: string;
  } | null>(null);
  const [filter, setFilter] = useState<"ALL" | "AIRED" | "AIRING" | "UPCOMING">(
    "ALL",
  );
  const [viewMode, setViewMode] = useState<"cards" | "grid">("cards");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [hideFiller, setHideFiller] = useState(false);
  const [activeRangePage, setActiveRangePage] = useState(1);
  const [loadedRangePages, setLoadedRangePages] = useState<Set<number>>(
    () => new Set([1]),
  );
  const [loadingRange, setLoadingRange] = useState(false);
  const [gridRangeIndex, setGridRangeIndex] = useState(0);

  // Admin add episode form
  const [showAdd, setShowAdd] = useState(false);
  const [epNumber, setEpNumber] = useState("");
  const [epTitle, setEpTitle] = useState("");
  const [epThumb, setEpThumb] = useState("");
  const [epStatus, setEpStatus] = useState<"AIRED" | "AIRING" | "UPCOMING">(
    "AIRED",
  );
  const [epAirDate, setEpAirDate] = useState("");
  const [epSynopsis, setEpSynopsis] = useState("");

  const effectiveTotal = useMemo(() => {
    const maxInDb = episodes.reduce((max, ep) => Math.max(max, ep.number), 0);
    return Math.max(totalEpisodes ?? 0, maxInDb);
  }, [episodes, totalEpisodes]);

  const totalRangePages = Math.max(1, Math.ceil(effectiveTotal / 100));

  async function selectRangePage(targetPage: number) {
    setActiveRangePage(targetPage);
    setGridRangeIndex(0);
    if (loadedRangePages.has(targetPage)) return;
    setLoadingRange(true);
    try {
      const res = await fetch(
        `/api/episodes?animeId=${encodeURIComponent(animeId)}&epPage=${targetPage}`,
      );
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.episodes)) {
        setEpisodes((prev) => {
          const map = new Map<number, EpisodeItem>();
          for (const item of prev) map.set(item.number, item);
          for (const item of data.episodes as EpisodeItem[]) {
            map.set(item.number, item);
          }
          return Array.from(map.values()).sort((a, b) => a.number - b.number);
        });
      }
      setLoadedRangePages((prev) => new Set(prev).add(targetPage));
    } finally {
      setLoadingRange(false);
    }
  }

  // Merge DB episodes with auto-generated slots for the active 100-episode range
  const mergedEpisodes = useMemo(() => {
    const rangeStart = (activeRangePage - 1) * 100 + 1;
    const rangeEnd = Math.min(effectiveTotal, activeRangePage * 100);
    const byNum = new Map<number, EpisodeItem>();
    for (const ep of episodes) {
      if (ep.number >= rangeStart && ep.number <= rangeEnd) {
        byNum.set(ep.number, ep);
      }
    }
    for (let n = rangeStart; n <= rangeEnd; n++) {
      if (!byNum.has(n)) {
        byNum.set(n, {
          id: `auto-${n}`,
          number: n,
          title: `Episode ${n}`,
          synopsis: null,
          thumbnail: null,
          status: "AIRED",
          airDate: null,
          comments: [],
        });
      }
    }
    return Array.from(byNum.values()).sort((a, b) => a.number - b.number);
  }, [episodes, effectiveTotal, activeRangePage]);

  const fillerCount = useMemo(
    () => mergedEpisodes.filter((ep) => ep.isFiller).length,
    [mergedEpisodes],
  );

  const ratedEpisodes = useMemo(
    () => mergedEpisodes.filter((ep) => (ep.ratingAvg ?? 0) > 0),
    [mergedEpisodes],
  );

  const peakEpisode = useMemo(() => {
    let best: EpisodeItem | null = null;
    for (const ep of ratedEpisodes) {
      if (!best || (ep.ratingAvg ?? 0) > (best.ratingAvg ?? 0)) {
        best = ep;
      }
    }
    return best;
  }, [ratedEpisodes]);

  const filtered = useMemo(() => {
    const normalizedQuery = episodeQuery.trim().toLowerCase();
    const list = mergedEpisodes.filter((episode) => {
      const matchesStatus = filter === "ALL" || episode.status === filter;
      const matchesFiller = !hideFiller || !episode.isFiller;
      const matchesQuery =
        !normalizedQuery ||
        String(episode.number).includes(normalizedQuery) ||
        episode.title.toLowerCase().includes(normalizedQuery);
      return matchesStatus && matchesFiller && matchesQuery;
    });
    return sortOrder === "desc" ? [...list].reverse() : list;
  }, [episodeQuery, filter, hideFiller, mergedEpisodes, sortOrder]);

  async function jumpToEpisode() {
    const number = Number(jumpNumber);
    if (!Number.isInteger(number) || number < 1 || number > effectiveTotal) {
      return;
    }
    const targetRange = Math.ceil(number / 100);
    await selectRangePage(targetRange);
    setFilter("ALL");
    setEpisodeQuery("");
    window.setTimeout(() => {
      document.getElementById(`episode-${number}`)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 60);
    setJumpNumber("");
  }

  async function markWatchedUpTo(epNum: number) {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }
    const nextWatched =
      epNum === watchedCount ? Math.max(0, epNum - 1) : epNum;
    const nextStatus =
      nextWatched === 0
        ? "PLAN_TO_WATCH"
        : totalEpisodes && nextWatched >= totalEpisodes
          ? "COMPLETED"
          : "WATCHING";

    const res = await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        animeId,
        status: nextStatus,
        episodesWatched: nextWatched,
      }),
    });
    if (res.ok) {
      setWatchedCount(nextWatched);
      router.refresh();
    }
  }

  async function handleAddEpisode(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/episodes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        animeId,
        number: Number(epNumber),
        title: epTitle,
        thumbnail: epThumb || null,
        status: epStatus,
        airDate: epAirDate || null,
        synopsis: epSynopsis || null,
      }),
    });
    if (!res.ok) return;
    const data = await res.json();
    setEpisodes((prev) =>
      [
        ...prev.filter((x) => x.number !== data.episode.number),
        data.episode,
      ].sort((a, b) => a.number - b.number),
    );
    setEpNumber("");
    setEpTitle("");
    setEpThumb("");
    setEpSynopsis("");
    setShowAdd(false);
  }

  const gridChunkSize = 50;
  const gridChunks = useMemo(() => {
    const chunks: EpisodeItem[][] = [];
    for (let i = 0; i < mergedEpisodes.length; i += gridChunkSize) {
      chunks.push(mergedEpisodes.slice(i, i + gridChunkSize));
    }
    return chunks;
  }, [mergedEpisodes]);

  const activeGridEpisodes = gridChunks[gridRangeIndex] ?? mergedEpisodes;

  async function scrollToEpisode(epNum: number) {
    const targetRange = Math.ceil(epNum / 100);
    await selectRangePage(targetRange);
    setViewMode("cards");
    setFilter("ALL");
    setEpisodeQuery("");
    window.setTimeout(() => {
      document.getElementById(`episode-${epNum}`)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 60);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-hairline bg-surface/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5 font-mono text-xs">
            {[
              { key: "ALL" as const, label: `All (${mergedEpisodes.length})` },
              { key: "AIRED" as const, label: "Past / Aired" },
              { key: "AIRING" as const, label: "Present / Airing" },
              { key: "UPCOMING" as const, label: "Upcoming" },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setFilter(t.key)}
                className={`rounded-full border px-3 py-1.5 transition-colors ${
                  filter === t.key
                    ? "border-ink bg-ink text-paper"
                    : "border-hairline bg-elevated text-muted hover:border-ink/40 hover:text-ink"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {fillerCount > 0 && (
              <button
                type="button"
                onClick={() => setHideFiller((v) => !v)}
                className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                  hideFiller
                    ? "border-accent bg-accent text-accent-ink"
                    : "border-hairline bg-elevated text-muted hover:text-ink"
                }`}
              >
                {hideFiller ? `Filler hidden (${fillerCount})` : `Hide filler (${fillerCount})`}
              </button>
            )}
            {watchedCount < (totalEpisodes ?? mergedEpisodes.length) && (
              <button
                type="button"
                onClick={() => scrollToEpisode(watchedCount + 1)}
                className="rounded-lg border border-accent/50 bg-accent/15 px-3 py-1.5 font-mono text-xs font-semibold text-accent transition-colors hover:bg-accent hover:text-accent-ink"
              >
                Next: Ep {watchedCount + 1}
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
              }
              aria-label="Toggle episode sort order"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                sortOrder === "desc"
                  ? "border-accent bg-accent/15 text-accent"
                  : "border-hairline bg-elevated text-muted hover:text-ink"
              }`}
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              <span>{sortOrder === "asc" ? "1 → N" : "Latest first"}</span>
            </button>

            <div className="inline-flex rounded-lg border border-hairline bg-elevated p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                aria-label="Detailed episode cards"
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors ${
                  viewMode === "cards"
                    ? "bg-ink text-paper"
                    : "text-muted hover:text-ink"
                }`}
              >
                <LayoutList className="h-3.5 w-3.5" />
                <span>Cards</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-label="Compact episode number grid"
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors ${
                  viewMode === "grid"
                    ? "bg-ink text-paper"
                    : "text-muted hover:text-ink"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Grid</span>
              </button>
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowAdd((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 font-mono text-xs font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={episodeQuery}
              onChange={(event) => setEpisodeQuery(event.target.value)}
              placeholder="Search episode number or title"
              aria-label="Search episodes by number or title"
              className="w-full rounded-lg border border-hairline bg-elevated py-2 pl-9 pr-3 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
          </label>
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              jumpToEpisode();
            }}
          >
            <label className="sr-only" htmlFor="jump-episode">
              Jump to episode
            </label>
            <input
              id="jump-episode"
              type="number"
              min={1}
              max={effectiveTotal || 1}
              value={jumpNumber}
              onChange={(event) => setJumpNumber(event.target.value)}
              placeholder="Ep #"
              className="w-24 rounded-lg border border-hairline bg-elevated px-3 py-2 font-mono text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg border border-hairline bg-elevated px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-ink"
            >
              Jump
            </button>
          </form>
        </div>
        {syncingBg && (
          <p className="font-mono text-[10px] text-muted" aria-live="polite">
            Syncing episode titles &amp; thumbnails in the background...
          </p>
        )}
        {episodeQuery && (
          <p className="font-mono text-[10px] text-muted" aria-live="polite">
            {filtered.length} matching{" "}
            {filtered.length === 1 ? "episode" : "episodes"}
          </p>
        )}
      </div>

      {isAdmin && showAdd && (
        <form
          onSubmit={handleAddEpisode}
          className="space-y-3 rounded-xl border border-hairline bg-elevated p-4 shadow-sm"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input
              type="number"
              required
              min={1}
              value={epNumber}
              onChange={(e) => setEpNumber(e.target.value)}
              placeholder="Ep #"
              className="rounded-lg border border-hairline bg-paper px-3 py-2 text-xs text-ink"
            />
            <input
              type="text"
              required
              value={epTitle}
              onChange={(e) => setEpTitle(e.target.value)}
              placeholder="Episode Title"
              className="rounded-lg border border-hairline bg-paper px-3 py-2 text-xs text-ink sm:col-span-2"
            />
            <select
              value={epStatus}
              onChange={(e) =>
                setEpStatus(e.target.value as "AIRED" | "AIRING" | "UPCOMING")
              }
              className="rounded-lg border border-hairline bg-paper px-3 py-2 text-xs text-ink"
            >
              <option value="AIRED">Past / Aired</option>
              <option value="AIRING">Present / Airing</option>
              <option value="UPCOMING">Upcoming</option>
            </select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="url"
              value={epThumb}
              onChange={(e) => setEpThumb(e.target.value)}
              placeholder="Episode Thumbnail Image URL (optional)"
              className="rounded-lg border border-hairline bg-paper px-3 py-2 text-xs text-ink"
            />
            <input
              type="date"
              value={epAirDate}
              onChange={(e) => setEpAirDate(e.target.value)}
              className="rounded-lg border border-hairline bg-paper px-3 py-2 text-xs text-ink"
            />
          </div>
          <textarea
            rows={2}
            value={epSynopsis}
            onChange={(e) => setEpSynopsis(e.target.value)}
            placeholder="Episode synopsis / details..."
            className="w-full rounded-lg border border-hairline bg-paper px-3 py-2 text-xs text-ink"
          />
          <button
            type="submit"
            className="rounded-lg bg-accent px-4 py-2 text-xs font-semibold uppercase text-accent-ink hover:bg-accent-hover"
          >
            Save Episode
          </button>
        </form>
      )}

      {/* 100-Episode Range Tabs for Long Series (> 100 episodes) */}
      {totalRangePages > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-hairline bg-surface/60 p-3 font-mono text-xs">
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
            Ranges:
          </span>
          {Array.from({ length: totalRangePages }, (_, idx) => {
            const p = idx + 1;
            const start = idx * 100 + 1;
            const end = Math.min(effectiveTotal, p * 100);
            const isActive = activeRangePage === p;
            return (
              <button
                key={p}
                type="button"
                disabled={loadingRange && isActive}
                onClick={() => void selectRangePage(p)}
                className={`rounded-lg border px-2.5 py-1 transition-colors ${
                  isActive
                    ? "border-accent bg-accent font-semibold text-accent-ink"
                    : "border-hairline bg-elevated text-ink hover:border-accent"
                }`}
              >
                {start}–{end}
              </button>
            );
          })}
          {loadingRange && (
            <span className="ml-auto text-[10px] text-muted">
              Loading episodes...
            </span>
          )}
        </div>
      )}

      {/* Episode Rating Curve Sparkline (shown when episodes have ratings) */}
      {ratedEpisodes.length > 0 && (
        <section className="rounded-xl border border-hairline bg-surface/60 p-4">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">
              Season Episode Rating Curve
            </span>
            <div className="flex items-center gap-3 font-mono text-[10px] text-muted">
              {peakEpisode && (
                <Link
                  href={`/anime/${animeSlug}/episode/${peakEpisode.number}`}
                  className="font-semibold text-rating hover:underline"
                >
                  Peak: Ep {peakEpisode.number} (★{" "}
                  {peakEpisode.ratingAvg!.toFixed(1)})
                </Link>
              )}
              <span>{ratedEpisodes.length} rated eps</span>
            </div>
          </div>
          <div className="flex h-12 items-end gap-1">
            {mergedEpisodes.slice(0, 48).map((ep) => {
              const score = ep.ratingAvg ?? 0;
              const pct = score > 0 ? Math.max(18, (score / 10) * 100) : 12;
              const isPeak = peakEpisode?.number === ep.number;
              return (
                <Link
                  key={ep.number}
                  href={`/anime/${animeSlug}/episode/${ep.number}`}
                  title={`Ep ${ep.number}: ${ep.title}${score > 0 ? ` — ★ ${score.toFixed(1)}` : ""}`}
                  style={{ height: `${pct}%` }}
                  className={`flex-1 rounded-t transition-all hover:opacity-80 ${
                    isPeak
                      ? "bg-rating ring-2 ring-rating/50"
                      : score >= 8.5
                        ? "bg-rating/80"
                        : score > 0
                          ? "bg-accent"
                          : "bg-hairline"
                  }`}
                />
              );
            })}
          </div>
        </section>
      )}

      {loadingRange ? (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {Array.from({ length: 4 }, (_, idx) => (
            <div
              key={idx}
              className="h-32 animate-pulse rounded-xl border border-hairline bg-surface/60"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="rounded-xl border border-hairline bg-surface p-6 text-sm text-muted">
          No episodes in this category yet.
        </p>
      ) : viewMode === "grid" ? (
        <section
          aria-label="Episode grid"
          className="rounded-xl border border-hairline bg-surface/60 p-4"
        >
          {gridChunks.length > 1 && (
            <div className="mb-3 flex flex-wrap gap-1.5 font-mono text-[11px]">
              {gridChunks.map((chunk, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setGridRangeIndex(idx)}
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    gridRangeIndex === idx
                      ? "bg-ink text-paper"
                      : "bg-elevated text-muted hover:text-ink"
                  }`}
                >
                  {chunk[0]?.number}–{chunk[chunk.length - 1]?.number}
                </button>
              ))}
            </div>
          )}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {activeGridEpisodes.map((ep) => {
              const isWatched = ep.number <= watchedCount;
              const isNext = ep.number === watchedCount + 1;
              return (
                <Link
                  key={ep.number}
                  href={`/anime/${animeSlug}/episode/${ep.number}`}
                  title={`Episode ${ep.number}: ${ep.title}`}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all ${
                    isNext
                      ? "border-accent bg-accent text-accent-ink shadow-sm"
                      : isWatched
                        ? "border-success/50 bg-success/15 text-ink hover:bg-success/25"
                        : "border-hairline bg-surface/60 text-muted hover:border-ink/40 hover:text-ink"
                  }`}
                >
                  <span
                    className={`flex h-7 w-8 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold tabular-nums ${
                      isNext
                        ? "bg-black/20 text-accent-ink"
                        : isWatched
                          ? "bg-success/20 text-success"
                          : "bg-surface text-muted"
                    }`}
                  >
                    {ep.number}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-xs font-medium">
                    {ep.title}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {filtered.map((ep) => {
            const isWatched = ep.number <= watchedCount;
            const isAhead = isLoggedIn && ep.number > watchedCount;
            const epHref = `/anime/${animeSlug}/episode/${ep.number}`;

            return (
              <article
                key={ep.number}
                id={`episode-${ep.number}`}
                className={`flex flex-col justify-between rounded-xl border p-3.5 transition-all ${
                  ep.number === watchedCount + 1
                    ? "border-accent bg-accent/10 shadow-md"
                    : isWatched
                      ? "border-success/50 bg-success/10"
                      : "border-hairline bg-elevated hover:border-ink/40"
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                  {ep.thumbnail ? (
                    <Link
                      href={epHref}
                      className="relative h-24 w-full shrink-0 overflow-hidden rounded-lg border border-hairline bg-surface sm:w-40"
                    >
                      <Image
                        src={ep.thumbnail}
                        alt={`Episode ${ep.number}: ${ep.title}`}
                        fill
                        sizes="(max-width: 640px) 100vw, 160px"
                        className="object-cover transition-transform duration-300 hover:scale-105"
                      />
                      <span className="absolute bottom-1.5 left-1.5 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white backdrop-blur-sm">
                        EP {ep.number}
                      </span>
                      {isWatched && (
                        <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-success text-success-ink shadow-sm">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </Link>
                  ) : (
                    <Link
                      href={epHref}
                      className="flex h-24 w-full shrink-0 flex-col items-center justify-center rounded-lg border border-hairline bg-linear-to-br from-surface to-elevated text-muted transition-colors hover:border-accent sm:w-40"
                    >
                      <span className="font-mono text-lg font-bold tabular-nums text-ink/80">
                        {String(ep.number).padStart(2, "0")}
                      </span>
                      <span className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                        Episode {ep.number}
                      </span>
                    </Link>
                  )}

                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[11px] font-semibold text-accent">
                          EP {ep.number}
                        </span>
                        {ep.number === watchedCount + 1 && (
                          <span className="rounded-full bg-accent px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-accent-ink">
                            Next
                          </span>
                        )}
                        {ep.isFiller && (
                          <span className="rounded-full bg-warning/20 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-warning">
                            Filler
                          </span>
                        )}
                        {ep.isRecap && (
                          <span className="rounded-full bg-info/20 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-info">
                            Recap
                          </span>
                        )}
                        {(ep.ratingAvg ?? 0) > 0 && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-rating/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-rating">
                            <Star className="h-2.5 w-2.5 fill-current" />
                            {ep.ratingAvg!.toFixed(1)}
                          </span>
                        )}
                        {ep.airDate && (
                          <span className="font-mono text-[10px] text-muted">
                            {new Date(ep.airDate).toLocaleDateString("en-US", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                              timeZone: "UTC",
                            })}
                          </span>
                        )}
                      </div>

                      <Link href={epHref} className="block">
                        <h3 className="line-clamp-1 font-serif text-sm font-semibold text-ink transition-colors hover:text-accent sm:text-base">
                          {ep.title}
                        </h3>
                      </Link>

                      {ep.synopsis && !isAhead && (
                        <p className="line-clamp-2 text-xs leading-relaxed text-muted">
                          {ep.synopsis}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => markWatchedUpTo(ep.number)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
                          isWatched
                            ? "border-success bg-success text-success-ink"
                            : "border-hairline bg-paper text-ink hover:border-ink"
                        }`}
                      >
                        <Check className="h-3 w-3" />
                        <span>{isWatched ? "Watched" : "Mark watched"}</span>
                      </button>

                      <Link
                        href={`${epHref}#discussion`}
                        aria-label={`Open Episode ${ep.number} discussion (${ep.commentCount ?? ep.comments.length} comments)`}
                        className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-paper px-2.5 py-1 font-mono text-[11px] text-ink transition-colors hover:border-accent hover:text-accent"
                      >
                        <MessageSquare className="h-3 w-3" />
                        <span>{ep.commentCount ?? ep.comments.length}</span>
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {imagePreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={imagePreview.alt}
          onClick={() => setImagePreview(null)}
        >
          <button
            type="button"
            onClick={() => setImagePreview(null)}
            aria-label="Close episode image"
            className="absolute right-4 top-4 z-10 border border-white/30 bg-black/50 p-2 text-white hover:bg-black"
          >
            <X className="h-5 w-5" />
          </button>
          <div
            className="relative h-[75vh] w-full max-w-5xl"
            onClick={(event) => event.stopPropagation()}
          >
            <Image
              src={imagePreview.src}
              alt={imagePreview.alt}
              fill
              sizes="100vw"
              className="object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
