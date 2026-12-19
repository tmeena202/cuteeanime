"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  Clock,
  CornerDownRight,
  Eye,
  MessageSquare,
  ShieldAlert,
  Star,
  ThumbsUp,
} from "lucide-react";
import { StarRatingBar } from "./StarRatingBar";

const REACTIONS = ["🔥 Peak", "😭 Emotional", "🤯 Plot Twist", "⚔️ Sakuga"] as const;

export interface RichEpisodeComment {
  id: string;
  parentId: string | null;
  content: string;
  timestamp?: string | null;
  hasSpoilers: boolean;
  helpfulCount: number;
  hasVoted: boolean;
  createdAt: string;
  username: string;
}

export interface CharacterMvpOption {
  name: string;
  role: string;
  image?: string | null;
}

export function EpisodePageClient({
  animeId,
  animeSlug,
  episodeId,
  episodeNumber,
  needsDetailSync = false,
  totalEpisodes,
  nextEpisodeNumber,
  prevEpisodeNumber,
  synopsis,
  initialWatched,
  initialEpisodeRatingAvg = 0,
  initialEpisodeRatingCount = 0,
  initialUserEpisodeScore = null,
  initialReactionCounts = {},
  initialUserReactions = [],
  characters = [],
  initialMvpCounts = {},
  initialUserMvp = null,
  initialNote = "",
  isLoggedIn,
  initialComments = [],
}: {
  animeId: string;
  animeSlug: string;
  episodeId: string | null;
  episodeNumber: number;
  needsDetailSync?: boolean;
  totalEpisodes: number | null;
  nextEpisodeNumber: number | null;
  prevEpisodeNumber: number | null;
  synopsis: string | null;
  initialWatched: number;
  initialEpisodeRatingAvg?: number;
  initialEpisodeRatingCount?: number;
  initialUserEpisodeScore?: number | null;
  initialReactionCounts?: Record<string, number>;
  initialUserReactions?: string[];
  characters?: CharacterMvpOption[];
  initialMvpCounts?: Record<string, number>;
  initialUserMvp?: string | null;
  initialNote?: string;
  isLoggedIn: boolean;
  initialComments?: RichEpisodeComment[];
}) {
  const router = useRouter();
  const [watchedCount, setWatchedCount] = useState(initialWatched);
  const [savingWatched, setSavingWatched] = useState(false);
  const [epId, setEpId] = useState<string | null>(episodeId);

  useEffect(() => {
    if (!needsDetailSync) return;
    let cancelled = false;
    fetch("/api/episodes/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "episode",
        animeId,
        episodeNumber,
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.synced) {
          router.refresh();
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [animeId, episodeNumber, needsDetailSync, router]);

  // Episode Rating
  const [userScore, setUserScore] = useState<number | null>(initialUserEpisodeScore);
  const [epRatingAvg, setEpRatingAvg] = useState(initialEpisodeRatingAvg);
  const [epRatingCount, setEpRatingCount] = useState(initialEpisodeRatingCount);
  const [savingRating, setSavingRating] = useState(false);

  // Reactions
  const [reactionCounts, setReactionCounts] = useState<Record<string, number>>(
    () => initialReactionCounts ?? {},
  );
  const [userReactions, setUserReactions] = useState<Set<string>>(
    () => new Set(initialUserReactions ?? []),
  );
  const [reacting, setReacting] = useState<string | null>(null);

  // MVP Vote
  const [mvpCounts, setMvpCounts] = useState<Record<string, number>>(
    () => initialMvpCounts ?? {},
  );
  const [userMvp, setUserMvp] = useState<string | null>(initialUserMvp);
  const [votingMvp, setVotingMvp] = useState<string | null>(null);

  // Personal Private Note
  const [note, setNote] = useState(initialNote);
  const [savedNote, setSavedNote] = useState(initialNote);
  const [savingNote, setSavingNote] = useState(false);

  // Comments + Nested Replies + Votes
  const [comments, setComments] = useState<RichEpisodeComment[]>(initialComments);
  const [commentText, setCommentText] = useState("");
  const [commentTimestamp, setCommentTimestamp] = useState("");
  const [commentSpoiler, setCommentSpoiler] = useState(false);
  const [posting, setPosting] = useState(false);
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [replySpoiler, setReplySpoiler] = useState(false);
  const [votingCommentId, setVotingCommentId] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);

  const isWatched = episodeNumber <= watchedCount;
  const isAhead = isLoggedIn && episodeNumber > watchedCount && !revealed;

  const { topComments, repliesByParent } = useMemo(() => {
    const parents: RichEpisodeComment[] = [];
    const byParent = new Map<string, RichEpisodeComment[]>();
    for (const c of comments) {
      if (c.parentId) {
        const list = byParent.get(c.parentId) ?? [];
        list.push(c);
        byParent.set(c.parentId, list);
      } else {
        parents.push(c);
      }
    }
    return { topComments: parents, repliesByParent: byParent };
  }, [comments]);

  const totalMvpVotes = useMemo(
    () => Object.values(mvpCounts).reduce((a, b) => a + b, 0),
    [mvpCounts],
  );

  async function markWatched(andAdvance = false) {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }
    setSavingWatched(true);
    try {
      const nextStatus =
        totalEpisodes && episodeNumber >= totalEpisodes
          ? "COMPLETED"
          : "WATCHING";
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          animeId,
          status: nextStatus,
          episodesWatched: episodeNumber,
        }),
      });
      if (res.ok) {
        setWatchedCount(episodeNumber);
        setRevealed(true);
        if (andAdvance && nextEpisodeNumber) {
          router.push(`/anime/${animeSlug}/episode/${nextEpisodeNumber}`);
        } else {
          router.refresh();
        }
      }
    } finally {
      setSavingWatched(false);
    }
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowLeft" && prevEpisodeNumber) {
        router.push(`/anime/${animeSlug}/episode/${prevEpisodeNumber}`);
      } else if (e.key === "ArrowRight" && nextEpisodeNumber) {
        router.push(`/anime/${animeSlug}/episode/${nextEpisodeNumber}`);
      } else if (e.key.toLowerCase() === "m" && isLoggedIn) {
        void markWatched(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  async function saveEpisodeRating(score: number) {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }
    setSavingRating(true);
    try {
      const res = await fetch("/api/episodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "rate",
          ...(epId ? { episodeId: epId } : { animeId, episodeNumber }),
          score,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.episodeId) setEpId(data.episodeId);
      setUserScore(data.score);
      setEpRatingAvg(data.ratingAvg);
      setEpRatingCount(data.ratingCount);
    } finally {
      setSavingRating(false);
    }
  }

  async function toggleReaction(emoji: string) {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }
    setReacting(emoji);
    try {
      const res = await fetch("/api/episodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "react",
          ...(epId ? { episodeId: epId } : { animeId, episodeNumber }),
          emoji,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.episodeId) setEpId(data.episodeId);
      if (data.counts) setReactionCounts(data.counts);
      setUserReactions((prev) => {
        const next = new Set(prev);
        if (data.active) next.add(emoji);
        else next.delete(emoji);
        return next;
      });
    } finally {
      setReacting(null);
    }
  }

  async function voteMvp(char: CharacterMvpOption) {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }
    setVotingMvp(char.name);
    try {
      const res = await fetch("/api/episodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "mvp",
          ...(epId ? { episodeId: epId } : { animeId, episodeNumber }),
          characterName: char.name,
          characterImage: char.image || null,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.episodeId) setEpId(data.episodeId);
      setUserMvp(data.votedCharacter);
      if (data.counts) setMvpCounts(data.counts);
    } finally {
      setVotingMvp(null);
    }
  }

  async function savePersonalNote(e: React.FormEvent) {
    e.preventDefault();
    if (!isLoggedIn || savingNote) return;
    setSavingNote(true);
    try {
      const res = await fetch("/api/episodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "note",
          ...(epId ? { episodeId: epId } : { animeId, episodeNumber }),
          content: note,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.episodeId) setEpId(data.episodeId);
      setSavedNote(data.content ?? "");
    } finally {
      setSavingNote(false);
    }
  }

  async function handleVoteComment(commentId: string) {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }
    setVotingCommentId(commentId);
    try {
      const res = await fetch("/api/episodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "voteComment", commentId }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId
            ? { ...c, hasVoted: data.voted, helpfulCount: data.helpfulCount }
            : c,
        ),
      );
    } finally {
      setVotingCommentId(null);
    }
  }

  async function handleComment(
    e: React.FormEvent,
    parentId: string | null = null,
  ) {
    e.preventDefault();
    const text = parentId ? replyText : commentText;
    const spoiler = parentId ? replySpoiler : commentSpoiler;
    if (!text.trim() || posting) return;
    setPosting(true);
    try {
      const res = await fetch("/api/episodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "comment",
          ...(epId ? { episodeId: epId } : { animeId, episodeNumber }),
          parentId,
          content: text,
          timestamp: !parentId && commentTimestamp.trim() ? commentTimestamp.trim() : null,
          hasSpoilers: spoiler,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.episodeId) setEpId(data.episodeId);
      if (data.comment) setComments((prev) => [data.comment, ...prev]);
      if (parentId) {
        setReplyText("");
        setReplySpoiler(false);
        setReplyingToId(null);
      } else {
        setCommentText("");
        setCommentTimestamp("");
        setCommentSpoiler(false);
      }
    } finally {
      setPosting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Watch Action Strip + Auto-Advance */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-hairline bg-elevated p-4">
        <div className="space-y-0.5 text-xs text-muted">
          {isWatched ? (
            <p className="font-semibold text-success">
              Watched (Progress: Ep {watchedCount})
            </p>
          ) : (
            <p>Mark Episode {episodeNumber} as watched to update your tracker.</p>
          )}
          <p className="hidden font-mono text-[10px] text-muted sm:block">
            Shortcuts: ← / → switch episode · M mark watched
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={savingWatched}
            onClick={() => void markWatched(false)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 font-mono text-xs font-semibold transition-colors ${
              isWatched
                ? "border-success bg-success text-success-ink"
                : "border-hairline bg-surface text-ink hover:border-ink"
            }`}
          >
            <Check className="h-3.5 w-3.5" />
            <span>
              {savingWatched
                ? "Saving..."
                : isWatched
                  ? "Watched"
                  : `Mark Ep ${episodeNumber} Watched`}
            </span>
          </button>

          {nextEpisodeNumber && (
            <button
              type="button"
              disabled={savingWatched}
              onClick={() => void markWatched(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 font-mono text-xs font-semibold text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              <span>Mark &amp; Next Ep {nextEpisodeNumber}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Per-Episode Rating & Mood Reactions */}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-hairline bg-elevated p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">
              Rate Episode {episodeNumber}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-rating/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-rating">
              <Star className="h-3 w-3 fill-current" />
              {epRatingAvg > 0
                ? `${epRatingAvg.toFixed(1)} (${epRatingCount})`
                : "Unrated"}
            </span>
          </div>

          <StarRatingBar
            value={userScore}
            saving={savingRating}
            onRate={(score) => void saveEpisodeRating(score)}
          />
        </section>

        <section className="rounded-2xl border border-hairline bg-elevated p-4">
          <p className="mb-2.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">
            Episode Vibe &amp; Reactions
          </p>
          <div className="grid grid-cols-2 gap-2">
            {REACTIONS.map((emoji) => {
              const active = userReactions.has(emoji);
              const count = reactionCounts?.[emoji] ?? 0;
              return (
                <button
                  key={emoji}
                  type="button"
                  disabled={reacting === emoji}
                  onClick={() => void toggleReaction(emoji)}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium transition-all ${
                    active
                      ? "border-accent bg-accent/15 text-accent"
                      : "border-hairline bg-surface text-ink hover:border-ink/40"
                  }`}
                >
                  <span>{emoji}</span>
                  <span className="font-mono text-[11px] tabular-nums opacity-80">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Episode MVP Vote (Character of the Episode) */}
      {characters.length > 0 && (
        <section className="rounded-2xl border border-hairline bg-elevated p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-rating" />
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-muted">
                Episode {episodeNumber} MVP Vote
              </h2>
            </div>
            <span className="font-mono text-[10px] text-muted">
              {totalMvpVotes} {totalMvpVotes === 1 ? "vote" : "votes"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {characters.slice(0, 8).map((char) => {
              const votes = mvpCounts[char.name] ?? 0;
              const pct =
                totalMvpVotes > 0 ? Math.round((votes / totalMvpVotes) * 100) : 0;
              const isSelected = userMvp === char.name;
              return (
                <button
                  key={char.name}
                  type="button"
                  disabled={votingMvp === char.name}
                  onClick={() => void voteMvp(char)}
                  className={`flex items-center gap-2.5 rounded-xl border p-2 text-left transition-all ${
                    isSelected
                      ? "border-rating bg-rating/15"
                      : "border-hairline bg-surface hover:border-ink/40"
                  }`}
                >
                  {char.image && (
                    <img
                      src={char.image}
                      alt={char.name}
                      className="h-10 w-8 shrink-0 rounded-md object-cover"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-ink">
                      {char.name}
                    </p>
                    <p className="font-mono text-[10px] text-muted">
                      {votes} ({pct}%)
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Episode Summary */}
      <section className="rounded-2xl border border-hairline bg-elevated p-5 sm:p-6">
        <h2 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-widest text-muted">
          Episode Summary
        </h2>
        {isAhead ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-surface p-4 text-xs text-muted">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-accent" />
              <span>
                Spoiler Shield active — you are currently on Episode {watchedCount}.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="inline-flex items-center gap-1.5 font-semibold text-accent hover:underline"
            >
              <Eye className="h-3.5 w-3.5" />
              Reveal Summary &amp; Discussion
            </button>
          </div>
        ) : synopsis ? (
          <p className="whitespace-pre-line text-sm leading-relaxed text-ink/90">
            {synopsis}
          </p>
        ) : (
          <p className="text-sm text-muted">
            No detailed episode summary available yet. Check back later or contribute in the discussion below.
          </p>
        )}
      </section>

      {/* Personal Episode Watch Note */}
      {isLoggedIn && (
        <section className="rounded-2xl border border-hairline bg-elevated p-5">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-accent" />
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-muted">
                My Private Watch Note
              </h2>
            </div>
            <span className="font-mono text-[10px] text-muted">
              Only visible to you
            </span>
          </div>
          <form onSubmit={savePersonalNote} className="space-y-2.5">
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={`Jot down private thoughts or theories for Episode ${episodeNumber}...`}
              className="w-full rounded-xl border border-hairline bg-paper px-3.5 py-2 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingNote || note === savedNote}
                className="rounded-lg bg-surface px-3.5 py-1.5 font-mono text-xs font-semibold text-ink transition-colors hover:bg-accent hover:text-accent-ink disabled:opacity-50"
              >
                {savingNote
                  ? "Saving..."
                  : note === savedNote
                    ? "Saved"
                    : "Save Note"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Episode Discussion with Upvotes, Replies & Timestamps */}
      <section
        id="discussion"
        className="rounded-2xl border border-hairline bg-elevated p-5 sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-2 border-b border-hairline pb-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-accent" />
            <h2 className="font-serif text-xl font-semibold text-ink">
              Episode {episodeNumber} Discussion
            </h2>
          </div>
          <span className="rounded-full bg-surface px-2.5 py-0.5 font-mono text-xs text-muted">
            {comments.length} {comments.length === 1 ? "comment" : "comments"}
          </span>
        </div>

        {isAhead ? (
          <div className="rounded-xl border border-hairline bg-surface p-4 text-xs text-muted">
            <p>
              Discussion is hidden by Spoiler Shield because you&apos;re on Episode{" "}
              {watchedCount}.
            </p>
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="mt-2 inline-flex items-center gap-1.5 font-semibold text-accent hover:underline"
            >
              <Eye className="h-3.5 w-3.5" />
              Reveal Episode {episodeNumber} Discussion
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {isLoggedIn ? (
              <form
                onSubmit={(e) => handleComment(e, null)}
                className="flex flex-col gap-2 sm:flex-row"
              >
                <input
                  type="text"
                  required
                  minLength={3}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={`Share your thoughts on Episode ${episodeNumber}...`}
                  className="flex-1 rounded-xl border border-hairline bg-paper px-3.5 py-2.5 text-xs text-ink focus:border-accent focus:outline-none"
                />
                <input
                  type="text"
                  value={commentTimestamp}
                  onChange={(e) => setCommentTimestamp(e.target.value)}
                  placeholder="14:22 (opt)"
                  aria-label="Episode timestamp (optional)"
                  className="w-28 rounded-xl border border-hairline bg-paper px-3 py-2.5 font-mono text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
                />
                <label className="inline-flex items-center gap-1.5 px-2 text-xs text-muted">
                  <input
                    type="checkbox"
                    checked={commentSpoiler}
                    onChange={(e) => setCommentSpoiler(e.target.checked)}
                    className="accent-accent"
                  />
                  Spoiler
                </label>
                <button
                  type="submit"
                  disabled={posting}
                  className="rounded-xl bg-accent px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-50"
                >
                  {posting ? "Posting..." : "Post"}
                </button>
              </form>
            ) : (
              <div className="rounded-xl border border-hairline bg-surface p-4 text-xs text-muted">
                <Link href="/login" className="font-semibold text-accent underline">
                  Sign in
                </Link>{" "}
                to join the Episode {episodeNumber} discussion.
              </div>
            )}

            {topComments.length === 0 ? (
              <p className="py-4 text-sm text-muted">
                No comments on Episode {episodeNumber} yet. Start the conversation!
              </p>
            ) : (
              <div className="space-y-3">
                {topComments.map((c) => {
                  const replies = repliesByParent.get(c.id) ?? [];
                  return (
                    <article
                      key={c.id}
                      className="rounded-xl border border-hairline bg-surface p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/u/${c.username}`}
                            className="font-semibold text-ink hover:text-accent"
                          >
                            @{c.username}
                          </Link>
                          {c.timestamp && (
                            <span className="inline-flex items-center gap-1 rounded bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-muted">
                              <Clock className="h-2.5 w-2.5" />
                              {c.timestamp}
                            </span>
                          )}
                          {c.hasSpoilers && (
                            <span className="rounded bg-accent/15 px-1.5 py-0.5 font-mono text-[10px] uppercase text-accent">
                              Spoiler
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-[10px] text-muted">
                          {new Date(c.createdAt).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                            timeZone: "UTC",
                          })}
                        </span>
                      </div>

                      <p className="mt-1.5 leading-relaxed text-ink/90">
                        {c.content}
                      </p>

                      <div className="mt-2.5 flex items-center gap-3">
                        <button
                          type="button"
                          disabled={votingCommentId === c.id}
                          onClick={() => void handleVoteComment(c.id)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-[10px] transition-colors ${
                            c.hasVoted
                              ? "border-accent bg-accent/15 text-accent"
                              : "border-hairline bg-elevated text-muted hover:text-ink"
                          }`}
                        >
                          <ThumbsUp className="h-3 w-3" />
                          <span>Helpful ({c.helpfulCount})</span>
                        </button>

                        {isLoggedIn && (
                          <button
                            type="button"
                            onClick={() =>
                              setReplyingToId((cur) =>
                                cur === c.id ? null : c.id,
                              )
                            }
                            className="inline-flex items-center gap-1 font-mono text-[10px] text-muted hover:text-accent"
                          >
                            <CornerDownRight className="h-3 w-3" />
                            <span>Reply</span>
                          </button>
                        )}
                      </div>

                      {replyingToId === c.id && (
                        <form
                          onSubmit={(e) => handleComment(e, c.id)}
                          className="mt-3 flex flex-col gap-2 border-l-2 border-accent/40 pl-3 sm:flex-row"
                        >
                          <input
                            type="text"
                            required
                            minLength={3}
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder={`Reply to @${c.username}...`}
                            className="flex-1 rounded-lg border border-hairline bg-paper px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                          />
                          <label className="inline-flex items-center gap-1 text-[11px] text-muted">
                            <input
                              type="checkbox"
                              checked={replySpoiler}
                              onChange={(e) => setReplySpoiler(e.target.checked)}
                              className="accent-accent"
                            />
                            Spoiler
                          </label>
                          <button
                            type="submit"
                            disabled={posting}
                            className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-ink hover:bg-accent-hover"
                          >
                            Reply
                          </button>
                        </form>
                      )}

                      {replies.length > 0 && (
                        <div className="mt-3 space-y-2 border-l-2 border-hairline pl-3">
                          {replies.map((r) => (
                            <div
                              key={r.id}
                              className="rounded-lg bg-elevated/80 p-2.5"
                            >
                              <div className="flex items-center gap-2">
                                <Link
                                  href={`/u/${r.username}`}
                                  className="font-semibold text-ink hover:text-accent"
                                >
                                  @{r.username}
                                </Link>
                                {r.hasSpoilers && (
                                  <span className="rounded bg-accent/15 px-1.5 py-0.5 font-mono text-[10px] uppercase text-accent">
                                    Spoiler
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-muted">{r.content}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
