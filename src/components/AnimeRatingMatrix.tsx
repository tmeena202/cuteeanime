"use client";

import { Star } from "lucide-react";

interface RatingBucket {
  score: number;
  count: number;
}

const BINS = [
  { label: "9–10", min: 9, max: 10 },
  { label: "8", min: 8, max: 9 },
  { label: "7", min: 7, max: 8 },
  { label: "6", min: 6, max: 7 },
  { label: "5", min: 5, max: 6 },
  { label: "1–4", min: 1, max: 5 },
];

function getTierLabel(score: number): string {
  if (score >= 9) return "Masterpiece";
  if (score >= 8) return "Great";
  if (score >= 7) return "Good";
  if (score >= 6) return "Fine";
  if (score >= 5) return "Average";
  if (score > 0) return "Weak";
  return "Unrated";
}

export function AnimeRatingMatrix({
  ratingAvg,
  aniListScore = null,
  buckets,
  compact = false,
}: {
  ratingAvg: number;
  aniListScore?: number | null;
  buckets: RatingBucket[];
  compact?: boolean;
}) {
  const totalVotes = buckets.reduce((sum, b) => sum + b.count, 0);

  if (compact) {
    return (
      <section className="flex items-baseline justify-between gap-2 border-t border-hairline pt-6">
        <h2 className="font-mono text-xs uppercase tracking-widest text-muted">
          Community rating
        </h2>
        <span className="font-mono text-[11px] text-ink">
          {ratingAvg > 0
            ? `${ratingAvg.toFixed(1)} · ${getTierLabel(ratingAvg)}`
            : "No ratings yet"}
        </span>
      </section>
    );
  }

  const binCounts = BINS.map((bin) => ({
    ...bin,
    count: buckets.reduce(
      (sum, bucket) =>
        sum +
        (bucket.score >= bin.min &&
        (bin.max === 10 ? bucket.score <= bin.max : bucket.score < bin.max)
          ? bucket.count
          : 0),
      0,
    ),
  }));
  const maxCount = Math.max(1, ...binCounts.map((b) => b.count));

  return (
    <section
      aria-labelledby="community-rating-heading"
      className="flex flex-col gap-6 rounded-2xl border border-hairline bg-elevated p-5 sm:flex-row sm:items-center sm:gap-10 sm:p-6"
    >
      <div className="flex shrink-0 items-center gap-4 sm:flex-col sm:items-start sm:gap-2">
        <h2 id="community-rating-heading" className="sr-only">
          Community rating
        </h2>
        <div className="flex items-baseline gap-1">
          <span className="font-serif text-5xl font-semibold tabular-nums leading-none text-ink">
            {ratingAvg > 0 ? ratingAvg.toFixed(1) : "—"}
          </span>
          <span className="font-mono text-sm text-muted">/10</span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="inline-flex items-center gap-1 text-sm font-medium text-rating">
            <Star className="h-3.5 w-3.5 fill-current" aria-hidden />
            {getTierLabel(ratingAvg)}
          </span>
          <span className="font-mono text-[11px] text-muted">
            {totalVotes.toLocaleString()} {totalVotes === 1 ? "vote" : "votes"}
            {aniListScore !== null ? ` · AniList ${aniListScore}%` : ""}
          </span>
        </div>
      </div>

      <ul className="flex min-w-0 flex-1 flex-col gap-2" aria-label="Score distribution">
        {binCounts.map((bin) => {
          const pct = Math.round((bin.count / maxCount) * 100);
          return (
            <li
              key={bin.label}
              className="flex items-center gap-3 font-mono text-xs"
            >
              <span className="w-9 shrink-0 text-right text-muted">
                {bin.label}
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-elevated">
                <div
                  className="h-full rounded-full bg-rating transition-all duration-500"
                  style={{ width: `${bin.count > 0 ? Math.max(pct, 4) : 0}%` }}
                />
              </div>
              <span className="w-8 shrink-0 text-right tabular-nums text-ink">
                {bin.count}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
