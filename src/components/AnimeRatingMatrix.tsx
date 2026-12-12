"use client";

interface RatingBucket {
  score: number;
  count: number;
}

function getScoreColor(score: number): string {
  if (score >= 9.5) return "bg-emerald-900 text-white border-emerald-950";
  if (score >= 9.0) return "bg-emerald-800 text-white border-emerald-900";
  if (score >= 8.5) return "bg-emerald-700 text-white border-emerald-800";
  if (score >= 8.0) return "bg-emerald-600 text-white border-emerald-700";
  if (score >= 7.5) return "bg-emerald-500 text-white border-emerald-600";
  if (score >= 7.0) return "bg-lime-600 text-white border-lime-700";
  if (score >= 6.0) return "bg-amber-600 text-white border-amber-700";
  if (score >= 5.0) return "bg-orange-600 text-white border-orange-700";
  if (score > 0) return "bg-red-700 text-white border-red-800";
  return "bg-surface text-muted border-hairline";
}

function getTierLabel(score: number): string {
  if (score >= 9) return "Essential";
  if (score >= 7.5) return "Great";
  if (score >= 6) return "Average";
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
  const maxCount = Math.max(1, ...buckets.map((b) => b.count));

  if (compact) {
    return (
      <section className="border-t border-hairline pt-6">
        <div className="flex items-baseline justify-between">
          <h2 className="font-mono text-xs uppercase tracking-widest text-muted">
            Community Rating
          </h2>
          <span className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-ink">
            <span>
              {ratingAvg > 0
                ? `${ratingAvg.toFixed(1)} / 10 · ${getTierLabel(ratingAvg)}`
                : "No community ratings yet"}
            </span>
            {aniListScore !== null && <span>AniList {aniListScore} / 100</span>}
          </span>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-8">
      {/* Color Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-hairline bg-surface p-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-muted">
            Community Score
          </p>
          <p className="mt-0.5 font-serif text-2xl font-semibold text-ink">
            {ratingAvg > 0
              ? `${ratingAvg.toFixed(1)} / 10`
              : "No community ratings yet"}{" "}
            <span className="font-mono text-xs font-normal text-muted">
              ({totalVotes} {totalVotes === 1 ? "vote" : "votes"})
            </span>
          </p>
          {aniListScore !== null && (
            <p className="mt-1 font-mono text-xs text-muted">
              AniList reference: {aniListScore} / 100
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase">
          <span className="border border-emerald-800 bg-emerald-700 px-2 py-0.5 text-white">
            9–10 Essential
          </span>
          <span className="border border-emerald-700 bg-emerald-600/85 px-2 py-0.5 text-white">
            7.5–8.9 Great
          </span>
          <span className="border border-amber-700 bg-amber-600/85 px-2 py-0.5 text-white">
            6–7.4 Average
          </span>
          <span className="border border-red-800 bg-red-700/85 px-2 py-0.5 text-white">
            &lt;6 Weak
          </span>
        </div>
      </div>

      {/* Decimal scores are grouped into ranges so 8.7 is not treated as an exact 8 or 9. */}
      <section>
        <h2 className="mb-3 font-serif text-xl font-semibold text-ink">
          Community Score Distribution
        </h2>
        <div className="space-y-2 border border-hairline bg-elevated p-4">
          {[
            { label: "9.0–10", min: 9, max: 10 },
            { label: "8.0–8.9", min: 8, max: 9 },
            { label: "7.0–7.9", min: 7, max: 8 },
            { label: "6.0–6.9", min: 6, max: 7 },
            { label: "5.0–5.9", min: 5, max: 6 },
            { label: "1.0–4.9", min: 1, max: 5 },
          ].map((bin) => {
            const count = buckets.reduce(
              (sum, bucket) =>
                sum +
                (bucket.score >= bin.min &&
                (bin.max === 10
                  ? bucket.score <= bin.max
                  : bucket.score < bin.max)
                  ? bucket.count
                  : 0),
              0,
            );
            const pct =
              totalVotes > 0 ? Math.round((count / maxCount) * 100) : 0;

            return (
              <div
                key={bin.label}
                className="flex items-center gap-3 font-mono text-xs"
              >
                <span className="w-20 text-right font-semibold text-ink">
                  {bin.label}
                </span>
                <div className="h-5 flex-1 border border-hairline bg-surface">
                  <div
                    className={`h-full transition-all ${getScoreColor(bin.min)}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-10 text-right text-muted">{count}</span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
