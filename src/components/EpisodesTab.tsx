"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Eye,
  ImageIcon,
  MessageSquare,
  Plus,
  Search,
  X,
} from "lucide-react";

export interface EpisodeCommentItem {
  id: string;
  content: string;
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
  commentCount?: number;
  comments: EpisodeCommentItem[];
}

export function EpisodesTab({
  animeId,
  totalEpisodes,
  initialWatched = 0,
  isLoggedIn,
  isAdmin,
  initialEpisodes,
}: {
  animeId: string;
  totalEpisodes: number | null;
  initialWatched?: number;
  isLoggedIn: boolean;
  isAdmin: boolean;
  initialEpisodes: EpisodeItem[];
}) {
  const router = useRouter();
  const [episodes, setEpisodes] = useState<EpisodeItem[]>(initialEpisodes);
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
  const [openThreadNum, setOpenThreadNum] = useState<number | null>(null);
  const [loadedThreadNums, setLoadedThreadNums] = useState<Set<number>>(
    new Set(),
  );
  const [loadingThreadNum, setLoadingThreadNum] = useState<number | null>(null);
  const [revealedSpoilers, setRevealedSpoilers] = useState<
    Record<number, boolean>
  >({});
  const [commentText, setCommentText] = useState("");
  const [commentSpoiler, setCommentSpoiler] = useState(false);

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

  // Merge DB episodes with auto-generated 1..N slots (up to 100 displayed cleanly)
  const mergedEpisodes = useMemo(() => {
    const byNum = new Map<number, EpisodeItem>();
    for (const ep of episodes) {
      byNum.set(ep.number, ep);
    }
    const maxEp = Math.min(totalEpisodes ?? 0, 100);
    for (let n = 1; n <= maxEp; n++) {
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
  }, [episodes, totalEpisodes]);

  const filtered = useMemo(() => {
    const normalizedQuery = episodeQuery.trim().toLowerCase();
    return mergedEpisodes.filter((episode) => {
      const matchesStatus = filter === "ALL" || episode.status === filter;
      const matchesQuery =
        !normalizedQuery ||
        String(episode.number).includes(normalizedQuery) ||
        episode.title.toLowerCase().includes(normalizedQuery);
      return matchesStatus && matchesQuery;
    });
  }, [episodeQuery, filter, mergedEpisodes]);

  function jumpToEpisode() {
    const number = Number(jumpNumber);
    if (
      !Number.isInteger(number) ||
      number < 1 ||
      number > mergedEpisodes.length
    )
      return;
    setFilter("ALL");
    setEpisodeQuery("");
    window.setTimeout(() => {
      document.getElementById(`episode-${number}`)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 0);
    setJumpNumber("");
  }

  async function markWatchedUpTo(epNum: number) {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }
    const nextStatus =
      totalEpisodes && epNum >= totalEpisodes ? "COMPLETED" : "WATCHING";

    const res = await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        animeId,
        status: nextStatus,
        episodesWatched: epNum,
      }),
    });
    if (res.ok) {
      setWatchedCount(epNum);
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

  async function toggleDiscussion(ep: EpisodeItem) {
    if (openThreadNum === ep.number) {
      setOpenThreadNum(null);
      return;
    }

    setOpenThreadNum(ep.number);
    if (loadedThreadNums.has(ep.number)) return;
    if (ep.id.startsWith("auto-")) {
      setLoadedThreadNums((previous) => new Set(previous).add(ep.number));
      return;
    }

    setLoadingThreadNum(ep.number);
    try {
      const response = await fetch(
        `/api/episodes?episodeId=${encodeURIComponent(ep.id)}&page=1&limit=20`,
      );
      if (!response.ok) return;
      const data = await response.json();
      setEpisodes((previous) =>
        previous.map((episode) =>
          episode.number === ep.number
            ? {
                ...episode,
                comments: data.comments,
                commentCount: data.pagination.total,
              }
            : episode,
        ),
      );
      setLoadedThreadNums((previous) => new Set(previous).add(ep.number));
    } finally {
      setLoadingThreadNum(null);
    }
  }

  async function handleComment(ep: EpisodeItem, e: React.FormEvent) {
    e.preventDefault();
    if (!commentText.trim()) return;
    const isAuto = ep.id.startsWith("auto-");
    const res = await fetch("/api/episodes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "comment",
        ...(isAuto
          ? { animeId, episodeNumber: ep.number }
          : { episodeId: ep.id }),
        content: commentText,
        hasSpoilers: commentSpoiler,
      }),
    });
    if (!res.ok) return;
    const data = await res.json();

    setEpisodes((prev) => {
      const exists = prev.some((x) => x.number === ep.number);
      if (exists) {
        return prev.map((x) =>
          x.number === ep.number
            ? {
                ...x,
                commentCount: (x.commentCount ?? x.comments.length) + 1,
                comments: [data.comment, ...x.comments],
              }
            : x,
        );
      }
      return [
        ...prev,
        {
          ...ep,
          id: data.episodeId,
          commentCount: 1,
          comments: [data.comment],
        },
      ];
    });
    setCommentText("");
    setCommentSpoiler(false);
  }

  return (
    <div className="space-y-6">
      {watchedCount < (totalEpisodes ?? Number.POSITIVE_INFINITY) && (
        <section className="flex flex-wrap items-center justify-between gap-4 border border-accent bg-surface p-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-accent">
              Up next
            </p>
            <h2 className="mt-1 font-serif text-lg font-semibold text-ink">
              Episode {watchedCount + 1}
              {mergedEpisodes.find(
                (episode) => episode.number === watchedCount + 1,
              )?.title !== `Episode ${watchedCount + 1}` &&
                ` · ${mergedEpisodes.find((episode) => episode.number === watchedCount + 1)?.title}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setFilter("ALL");
              setEpisodeQuery("");
              document
                .getElementById(`episode-${watchedCount + 1}`)
                ?.scrollIntoView({ behavior: "smooth", block: "center" });
            }}
            className="border border-ink bg-elevated px-3 py-2 text-xs font-semibold text-ink hover:bg-ink hover:text-paper"
          >
            Find next episode
          </button>
        </section>
      )}

      <div className="flex flex-col gap-3 border-b border-hairline pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2 font-mono text-xs">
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
                className={`border px-3 py-1.5 ${
                  filter === t.key
                    ? "border-ink bg-ink text-paper"
                    : "border-hairline bg-elevated text-muted hover:border-ink hover:text-ink"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="inline-flex items-center gap-1 bg-accent px-3 py-1.5 font-mono text-xs font-semibold text-accent-ink hover:bg-accent-hover"
            >
              <Plus className="h-3.5 w-3.5" />
              Add / Edit Episode
            </button>
          )}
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
              className="w-full border border-hairline bg-elevated py-2 pl-9 pr-3 text-xs text-ink placeholder:text-muted focus:border-ink focus:outline-none"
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
              max={mergedEpisodes.length}
              value={jumpNumber}
              onChange={(event) => setJumpNumber(event.target.value)}
              placeholder="Episode #"
              className="w-28 border border-hairline bg-elevated px-3 py-2 font-mono text-xs text-ink placeholder:text-muted focus:border-ink focus:outline-none"
            />
            <button
              type="submit"
              className="border border-hairline bg-elevated px-3 py-2 text-xs font-semibold text-ink hover:border-ink"
            >
              Jump
            </button>
          </form>
        </div>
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
          className="border border-ink bg-elevated p-4 space-y-3"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input
              type="number"
              required
              min={1}
              value={epNumber}
              onChange={(e) => setEpNumber(e.target.value)}
              placeholder="Ep #"
              className="border border-hairline bg-paper px-3 py-1.5 text-xs text-ink"
            />
            <input
              type="text"
              required
              value={epTitle}
              onChange={(e) => setEpTitle(e.target.value)}
              placeholder="Episode Title"
              className="border border-hairline bg-paper px-3 py-1.5 text-xs text-ink sm:col-span-2"
            />
            <select
              value={epStatus}
              onChange={(e) =>
                setEpStatus(e.target.value as "AIRED" | "AIRING" | "UPCOMING")
              }
              className="border border-hairline bg-paper px-3 py-1.5 text-xs text-ink"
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
              className="border border-hairline bg-paper px-3 py-1.5 text-xs text-ink"
            />
            <input
              type="date"
              value={epAirDate}
              onChange={(e) => setEpAirDate(e.target.value)}
              className="border border-hairline bg-paper px-3 py-1.5 text-xs text-ink"
            />
          </div>
          <textarea
            rows={2}
            value={epSynopsis}
            onChange={(e) => setEpSynopsis(e.target.value)}
            placeholder="Episode synopsis / details..."
            className="w-full border border-hairline bg-paper px-3 py-1.5 text-xs text-ink"
          />
          <button
            type="submit"
            className="bg-accent px-4 py-1.5 text-xs font-semibold uppercase text-accent-ink hover:bg-accent-hover"
          >
            Save Episode
          </button>
        </form>
      )}

      {filtered.length === 0 ? (
        <p className="border border-hairline bg-surface p-6 text-sm text-muted">
          No episodes in this category yet.
        </p>
      ) : (
        <div className="space-y-3">
          {filtered.map((ep) => {
            const isWatched = ep.number <= watchedCount;
            const isOpen = openThreadNum === ep.number;
            const isAhead =
              isLoggedIn &&
              ep.number > watchedCount &&
              !revealedSpoilers[ep.number];

            return (
              <article
                key={ep.number}
                id={`episode-${ep.number}`}
                className={`border p-4 transition-colors ${
                  ep.number === watchedCount + 1
                    ? "border-accent bg-elevated shadow-sm"
                    : isWatched
                      ? "border-hairline bg-surface/60"
                      : "border-hairline bg-elevated"
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center flex-1">
                    {ep.thumbnail && (
                      <button
                        type="button"
                        onClick={() =>
                          setImagePreview({
                            src: ep.thumbnail!,
                            alt: `Episode ${ep.number}: ${ep.title}`,
                          })
                        }
                        aria-label={`Enlarge image for Episode ${ep.number}: ${ep.title}`}
                        className="relative h-24 w-full shrink-0 overflow-hidden border border-hairline bg-surface text-left sm:w-40"
                      >
                        <Image
                          src={ep.thumbnail}
                          alt={`Episode ${ep.number}: ${ep.title}`}
                          fill
                          sizes="(max-width: 640px) 100vw, 160px"
                          className="object-cover transition-transform duration-200 hover:scale-[1.03]"
                        />
                      </button>
                    )}
                    {!ep.thumbnail && (
                      <div className="flex h-24 w-full shrink-0 items-center justify-center border border-hairline bg-surface text-muted sm:w-40">
                        <div className="text-center">
                          <ImageIcon className="mx-auto h-5 w-5" />
                          <span className="mt-1 block font-mono text-[10px] uppercase">
                            Episode {ep.number}
                          </span>
                        </div>
                      </div>
                    )}
                    <div className="flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-accent">
                          EP {ep.number}
                        </span>
                        {ep.number === watchedCount + 1 && (
                          <span className="status-badge status-watching">
                            Your next episode
                          </span>
                        )}
                        <span className="border border-hairline bg-surface px-1.5 py-0.5 font-mono text-[10px] uppercase text-muted">
                          {ep.status}
                        </span>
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

                      <h3 className="font-serif text-base font-semibold text-ink">
                        {ep.title}
                      </h3>

                      {ep.synopsis && !isAhead && (
                        <p className="text-xs leading-relaxed text-muted">
                          {ep.synopsis}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => markWatchedUpTo(ep.number)}
                      className={`inline-flex items-center gap-1 border px-3 py-1.5 font-mono text-xs transition-colors ${
                        isWatched
                          ? "border-emerald-700 bg-emerald-700 text-white"
                          : "border-hairline bg-paper text-ink hover:border-ink"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{isWatched ? "Watched" : "Mark Watched"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleDiscussion(ep)}
                      className="inline-flex items-center gap-1.5 border border-hairline bg-paper px-3 py-1.5 font-mono text-xs text-ink hover:border-ink"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>{ep.commentCount ?? ep.comments.length}</span>
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="mt-4 border-t border-hairline pt-4 space-y-3">
                    {isAhead ? (
                      <div className="border border-hairline bg-surface p-3 text-xs text-muted">
                        <p>
                          Spoiler Shield: You&apos;re currently on Episode{" "}
                          {watchedCount}.
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedSpoilers((p) => ({
                              ...p,
                              [ep.number]: true,
                            }))
                          }
                          className="mt-1.5 inline-flex items-center gap-1 font-medium text-accent hover:underline"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Reveal Episode {ep.number} Discussion
                        </button>
                      </div>
                    ) : (
                      <>
                        {loadingThreadNum === ep.number && (
                          <p className="text-xs text-muted">
                            Loading discussion...
                          </p>
                        )}
                        {isLoggedIn ? (
                          <form
                            onSubmit={(e) => handleComment(ep, e)}
                            className="flex flex-col gap-2 sm:flex-row"
                          >
                            <input
                              type="text"
                              required
                              minLength={3}
                              value={commentText}
                              onChange={(e) => setCommentText(e.target.value)}
                              placeholder={`Discuss Episode ${ep.number}...`}
                              className="flex-1 border border-hairline bg-paper px-3 py-1.5 text-xs text-ink"
                            />
                            <label className="inline-flex items-center gap-1 text-xs text-muted">
                              <input
                                type="checkbox"
                                checked={commentSpoiler}
                                onChange={(e) =>
                                  setCommentSpoiler(e.target.checked)
                                }
                              />
                              Spoiler
                            </label>
                            <button
                              type="submit"
                              className="bg-accent px-4 py-1.5 text-xs font-semibold uppercase text-accent-ink hover:bg-accent-hover"
                            >
                              Post
                            </button>
                          </form>
                        ) : (
                          <p className="text-xs text-muted">
                            <Link
                              href="/login"
                              className="text-accent underline"
                            >
                              Sign in
                            </Link>{" "}
                            to join the episode discussion.
                          </p>
                        )}

                        {ep.comments.length > 0 && (
                          <div className="space-y-2">
                            {ep.comments.map((c) => (
                              <div
                                key={c.id}
                                className="border border-hairline bg-surface p-2.5 text-xs"
                              >
                                <span className="font-semibold text-ink">
                                  @{c.username}
                                </span>
                                {c.hasSpoilers && (
                                  <span className="ml-2 font-mono text-[10px] uppercase text-accent">
                                    [Spoiler]
                                  </span>
                                )}
                                <p className="mt-1 text-muted">{c.content}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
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
