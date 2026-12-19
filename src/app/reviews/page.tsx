import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Crown, Star, ThumbsUp } from "lucide-react";
import { getCachedReviewsList } from "@/lib/anime";

export const metadata: Metadata = {
  title: "Community Anime Reviews",
  description:
    "Read honest, spoiler-safe community anime reviews and ratings on cuteeanime.",
};

interface ReviewsPageProps {
  searchParams: Promise<{ sort?: string }>;
}

async function ReviewsList({ searchParams }: ReviewsPageProps) {
  const params = await searchParams;
  const sort = params.sort === "helpful" || params.sort === "rating" ? params.sort : "newest";

  const reviews = await getCachedReviewsList(sort);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-5">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-accent">
            Critiques &amp; Impressions
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-ink sm:text-4xl">
            Community Reviews
          </h1>
          <p className="mt-1 text-sm text-muted">
            Thoughtful critiques and impressions from cuteeanime readers.
          </p>
        </div>

        <div className="flex gap-2 font-mono text-xs">
          {[
            { key: "newest", label: "Newest" },
            { key: "helpful", label: "Most Helpful" },
            { key: "rating", label: "Highest Rated" },
          ].map((opt) => (
            <Link
              key={opt.key}
              href={`/reviews?sort=${opt.key}`}
              className={`rounded-full px-3.5 py-1.5 transition-colors ${
                sort === opt.key
                  ? "bg-accent font-semibold text-accent-ink"
                  : "bg-surface/60 text-muted hover:bg-surface hover:text-ink"
              }`}
            >
              {opt.label}
            </Link>
          ))}
        </div>
      </div>

      {reviews.length === 0 ? (
        <p className="mt-8 rounded-2xl bg-surface/40 p-8 text-sm text-muted">
          No reviews published yet. Visit any anime page to share your thoughts.
        </p>
      ) : (
        <div className="mt-4 divide-y divide-hairline">
          {reviews.map((review) => {
            const isSupporter = review.user.subscription?.status === "ACTIVE";
            return (
              <article
                key={review.id}
                className="py-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-muted">
                  <Link
                    href={`/anime/${review.anime.slug}`}
                    className="font-semibold text-accent hover:underline"
                  >
                    {review.anime.titleEnglish || review.anime.title}
                  </Link>
                  <span className="inline-flex items-center gap-1 font-semibold text-ink">
                    <Star className="h-3.5 w-3.5 fill-accent text-accent" />
                    {review.rating}/10
                  </span>
                </div>

                <h2 className="mt-2 font-serif text-xl font-semibold text-ink">
                  {review.title}
                </h2>

                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">
                  {review.hasSpoilers
                    ? "Marked as containing spoilers — view on the anime detail page to reveal."
                    : review.content}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-hairline pt-3 text-xs text-muted">
                  <div className="flex items-center gap-3">
                    <Link
                      href={`/u/${review.user.username}`}
                      className="inline-flex items-center gap-2 font-medium text-ink hover:text-accent"
                    >
                      @{review.user.username}
                      {isSupporter && (
                        <span className="inline-flex items-center gap-1 border border-accent px-1.5 py-0.5 font-mono text-[10px] uppercase text-accent">
                          <Crown className="h-2.5 w-2.5" />
                          Supporter
                        </span>
                      )}
                    </Link>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                      <ThumbsUp className="h-3 w-3" />
                      {review.helpfulCount}
                    </span>
                  </div>
                  <Link
                    href={`/anime/${review.anime.slug}`}
                    className="font-medium text-ink hover:text-accent"
                  >
                    Open anime page →
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ReviewsPage(props: ReviewsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-12 font-mono text-xs text-muted">
          Loading reviews...
        </div>
      }
    >
      <ReviewsList searchParams={props.searchParams} />
    </Suspense>
  );
}
