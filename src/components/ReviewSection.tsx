"use client";

import { useState } from "react";
import Link from "next/link";
import { Crown, Eye, EyeOff, Star, ThumbsUp } from "lucide-react";

export interface ReviewItem {
  id: string;
  rating: number;
  title: string;
  content: string;
  hasSpoilers: boolean;
  helpfulCount: number;
  hasVoted: boolean;
  createdAt: string;
  user: {
    id: string;
    username: string;
    isSubscriber: boolean;
  };
}

interface ReviewSectionProps {
  animeId: string;
  isLoggedIn: boolean;
  currentUserId?: string;
  initialReviews: ReviewItem[];
  initialMine?: ReviewItem;
  initialTotal: number;
}

export function ReviewSection({
  animeId,
  isLoggedIn,
  currentUserId,
  initialReviews,
  initialMine,
  initialTotal,
}: ReviewSectionProps) {
  const [reviews, setReviews] = useState<ReviewItem[]>(initialReviews);
  const [totalCount, setTotalCount] = useState(initialTotal);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialReviews.length < initialTotal);
  const [loadingMore, setLoadingMore] = useState(false);
  const [sortBy, setSortBy] = useState<"helpful" | "newest" | "rating">(
    "helpful",
  );
  const [revealedSpoilers, setRevealedSpoilers] = useState<
    Record<string, boolean>
  >({});
  const [votingId, setVotingId] = useState<string | null>(null);

  const [mine, setMine] = useState<ReviewItem | undefined>(initialMine);
  const existingMine = mine ?? reviews.find((r) => r.user.id === currentUserId);
  const [rating, setRating] = useState(existingMine?.rating ?? 8);
  const [title, setTitle] = useState(existingMine?.title ?? "");
  const [content, setContent] = useState(existingMine?.content ?? "");
  const [hasSpoilers, setHasSpoilers] = useState(
    existingMine?.hasSpoilers ?? false,
  );
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handleVote(reviewId: string) {
    if (!isLoggedIn) {
      setFeedback("Please sign in to upvote helpful reviews.");
      return;
    }
    setVotingId(reviewId);
    try {
      const res = await fetch("/api/reviews/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewId }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId
            ? { ...r, helpfulCount: data.helpfulCount, hasVoted: data.voted }
            : r,
        ),
      );
    } finally {
      setVotingId(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          animeId,
          rating,
          title,
          content,
          hasSpoilers,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not submit review");
      }

      const savedReview: ReviewItem = {
        ...data.review,
        helpfulCount: existingMine?.helpfulCount ?? 0,
        hasVoted: existingMine?.hasVoted ?? false,
      };
      setReviews((prev) => {
        const filtered = prev.filter((r) => r.id !== savedReview.id);
        return [savedReview, ...filtered];
      });
      setMine(savedReview);
      setTotalCount((previous) => (existingMine ? previous : previous + 1));
      setFeedback("Your review has been published.");
    } catch (err) {
      setFeedback((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function loadReviews(nextPage: number, nextSort: typeof sortBy) {
    const params = new URLSearchParams({
      animeId,
      page: String(nextPage),
      limit: "20",
      sort: nextSort,
    });
    const res = await fetch(`/api/reviews?${params.toString()}`);
    if (!res.ok) return;

    const data = await res.json();
    setReviews((previous) =>
      nextPage === 1
        ? data.reviews
        : [
            ...previous,
            ...data.reviews.filter(
              (review: ReviewItem) =>
                !previous.some((existing) => existing.id === review.id),
            ),
          ],
    );
    setPage(data.pagination.page);
    setHasMore(data.pagination.hasMore);
    setTotalCount(data.pagination.total);
  }

  async function handleSortChange(nextSort: "helpful" | "newest" | "rating") {
    setSortBy(nextSort);
    setLoadingMore(true);
    try {
      await loadReviews(1, nextSort);
    } finally {
      setLoadingMore(false);
    }
  }

  async function handleLoadMore() {
    setLoadingMore(true);
    try {
      await loadReviews(page + 1, sortBy);
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <section className="mt-10 border-t border-hairline pt-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-2xl font-semibold text-ink">
          Reader Reviews ({totalCount})
        </h2>

        {reviews.length > 1 && (
          <select
            value={sortBy}
            onChange={(e) =>
              handleSortChange(
                e.target.value as "helpful" | "newest" | "rating",
              )
            }
            className="rounded-lg border border-hairline bg-elevated px-3 py-1.5 font-mono text-xs text-ink focus:border-accent focus:outline-none"
          >
            <option value="helpful">Sort: Most Helpful</option>
            <option value="newest">Sort: Newest</option>
            <option value="rating">Sort: Highest Rated</option>
          </select>
        )}
      </div>

      {/* Write / Edit Review Form */}
      {isLoggedIn ? (
        <form
          onSubmit={handleSubmit}
          className="mb-8 space-y-4 rounded-xl border border-hairline bg-surface p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-serif text-lg font-semibold text-ink">
              {existingMine ? "Update Your Review" : "Write a Review"}
            </h3>
            <div className="flex items-center gap-2">
              <label className="text-xs text-muted">Rating:</label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="rounded-lg border border-hairline bg-elevated px-2.5 py-1 font-mono text-xs text-ink"
              >
                {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} / 10
                  </option>
                ))}
              </select>
            </div>
          </div>

          <input
            type="text"
            required
            minLength={3}
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Headline for your review..."
            className="w-full rounded-lg border border-hairline bg-elevated px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />

          <textarea
            required
            minLength={15}
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Share your honest thoughts on pacing, animation, themes..."
            className="w-full rounded-lg border border-hairline bg-elevated px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-muted">
              <input
                type="checkbox"
                checked={hasSpoilers}
                onChange={(e) => setHasSpoilers(e.target.checked)}
                className="accent-accent"
              />
              Contains plot spoilers
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-accent px-5 py-2 text-xs font-semibold uppercase tracking-wider text-accent-ink hover:bg-accent-hover disabled:opacity-50"
            >
              {submitting
                ? "Publishing..."
                : existingMine
                  ? "Update Review"
                  : "Publish Review"}
            </button>
          </div>

          {feedback && <p className="text-xs text-muted">{feedback}</p>}
        </form>
      ) : (
        <div className="mb-8 rounded-xl border border-hairline bg-surface p-5 text-sm text-muted">
          <Link href="/login" className="font-semibold text-accent underline">
            Sign in
          </Link>{" "}
          to publish your own review and rating.
        </div>
      )}

      {/* Reviews List */}
      {reviews.length === 0 ? (
        <p className="text-sm text-muted">
          No community reviews yet. Be the first to write one!
        </p>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => {
            const isRevealed = Boolean(revealedSpoilers[review.id]);
            const hidden = review.hasSpoilers && !isRevealed;

            return (
              <article
                key={review.id}
                className={`rounded-xl border p-5 ${
                  review.user.isSubscriber
                    ? "border-accent/60 bg-elevated"
                    : "border-hairline bg-elevated"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <Link
                      href={`/u/${review.user.username}`}
                      className="font-semibold text-ink hover:text-accent"
                    >
                      @{review.user.username}
                    </Link>
                    {review.user.isSubscriber && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-accent px-2 py-0.5 font-mono text-[10px] uppercase text-accent">
                        <Crown className="h-2.5 w-2.5" />
                        Supporter
                      </span>
                    )}
                    <span className="font-mono text-[11px] text-muted">
                      ·{" "}
                      {new Date(review.createdAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        timeZone: "UTC",
                      })}
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-0.5 font-mono text-xs font-semibold text-ink">
                    <Star className="h-3.5 w-3.5 fill-accent text-accent" />
                    {review.rating}/10
                  </span>
                </div>

                <h4 className="mt-2 font-serif text-lg font-semibold text-ink">
                  {review.title}
                </h4>

                {hidden ? (
                  <div className="mt-3 rounded-lg border border-hairline bg-surface p-3.5">
                    <p className="text-xs text-muted">
                      This review is marked as containing spoilers.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedSpoilers((p) => ({
                          ...p,
                          [review.id]: true,
                        }))
                      }
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Reveal spoiler review
                    </button>
                  </div>
                ) : (
                  <div className="mt-2">
                    <p className="whitespace-pre-line text-sm leading-relaxed text-muted">
                      {review.content}
                    </p>
                    {review.hasSpoilers && (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedSpoilers((p) => ({
                            ...p,
                            [review.id]: false,
                          }))
                        }
                        className="mt-2 inline-flex items-center gap-1 text-xs text-muted hover:text-ink"
                      >
                        <EyeOff className="h-3 w-3" />
                        Hide spoilers
                      </button>
                    )}
                  </div>
                )}

                <div className="mt-4 flex items-center justify-between border-t border-hairline pt-3">
                  <button
                    type="button"
                    disabled={votingId === review.id}
                    onClick={() => handleVote(review.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-[11px] transition-colors ${
                      review.hasVoted
                        ? "border-accent bg-accent/10 text-accent"
                        : "border-hairline bg-paper text-muted hover:border-ink hover:text-ink"
                    }`}
                  >
                    <ThumbsUp className="h-3 w-3" />
                    <span>Helpful ({review.helpfulCount})</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {hasMore && (
        <button
          type="button"
          disabled={loadingMore}
          onClick={handleLoadMore}
          className="mt-5 w-full rounded-lg border border-hairline bg-elevated px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink hover:border-ink disabled:opacity-50"
        >
          {loadingMore ? "Loading reviews..." : "Load more reviews"}
        </button>
      )}
    </section>
  );
}
