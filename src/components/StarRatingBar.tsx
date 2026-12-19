"use client";

import { useState } from "react";
import { Minus, Plus, Star } from "lucide-react";

export function getRatingTierLabel(score: number): string {
  if (score >= 9.5) return "Masterpiece";
  if (score >= 8.5) return "Great";
  if (score >= 7.5) return "Very Good";
  if (score >= 6.5) return "Good";
  if (score >= 5.0) return "Average";
  if (score > 0) return "Weak";
  return "Unrated";
}

export function getRatingColorTheme(score: number | null) {
  if (!score || score <= 0) {
    return {
      text: "text-muted",
      pill: "border-hairline bg-surface text-muted",
      star: "text-muted",
    };
  }
  if (score >= 9) {
    return {
      text: "text-rating",
      pill: "border-rating/40 bg-rating/15 text-rating",
      star: "text-rating",
    };
  }
  if (score >= 7.5) {
    return {
      text: "text-success",
      pill: "border-success/40 bg-success/15 text-success",
      star: "text-success",
    };
  }
  if (score >= 6) {
    return {
      text: "text-info",
      pill: "border-info/40 bg-info/15 text-info",
      star: "text-info",
    };
  }
  if (score >= 4.5) {
    return {
      text: "text-warning",
      pill: "border-warning/40 bg-warning/15 text-warning",
      star: "text-warning",
    };
  }
  return {
    text: "text-danger",
    pill: "border-danger/40 bg-danger/15 text-danger",
    star: "text-danger",
  };
}

export function StarRatingBar({
  value,
  saving = false,
  onRate,
  compact = false,
}: {
  value: number | null;
  saving?: boolean;
  onRate: (score: number) => void;
  compact?: boolean;
}) {
  const [hoverScore, setHoverScore] = useState<number | null>(null);
  const displayScore = hoverScore ?? value;
  const theme = getRatingColorTheme(displayScore);

  function nudge(delta: number) {
    const base = value ?? 8.0;
    const next = Math.min(10, Math.max(1, Math.round((base + delta) * 10) / 10));
    onRate(next);
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div
          role="radiogroup"
          aria-label="Rate from 1 to 10 in 0.5 steps"
          className="flex items-center gap-0.5"
          onMouseLeave={() => setHoverScore(null)}
        >
          {Array.from({ length: 10 }, (_, idx) => {
            const starNum = idx + 1;
            const halfVal = Math.max(1, starNum - 0.5);
            const fullVal = starNum;
            const current = displayScore ?? 0;
            const isFull = current >= fullVal;
            const isHalf = !isFull && current >= halfVal;

            return (
              <div
                key={starNum}
                className={`relative flex items-center justify-center ${
                  compact ? "h-6 w-5" : "h-7 w-6"
                }`}
              >
                {/* Base empty star */}
                <Star
                  className={`${
                    compact ? "h-4 w-4" : "h-5 w-5"
                  } text-hairline transition-colors`}
                />

                {/* Filled / half-filled overlay */}
                {(isFull || isHalf) && (
                  <span
                    className={`pointer-events-none absolute inset-y-0 left-0 flex items-center justify-start overflow-hidden pl-[2px] ${
                      isHalf ? "w-1/2" : "w-full"
                    }`}
                  >
                    <Star
                      className={`${
                        compact ? "h-4 w-4" : "h-5 w-5"
                      } shrink-0 fill-current ${theme.star} transition-colors`}
                    />
                  </span>
                )}

                {/* Left-half & Right-half hitboxes */}
                <button
                  type="button"
                  disabled={saving}
                  onMouseEnter={() => setHoverScore(halfVal)}
                  onFocus={() => setHoverScore(halfVal)}
                  onBlur={() => setHoverScore(null)}
                  onClick={() => onRate(halfVal)}
                  aria-label={`Rate ${halfVal.toFixed(1)} out of 10`}
                  className="absolute inset-y-0 left-0 w-1/2 cursor-pointer"
                />
                <button
                  type="button"
                  disabled={saving}
                  onMouseEnter={() => setHoverScore(fullVal)}
                  onFocus={() => setHoverScore(fullVal)}
                  onBlur={() => setHoverScore(null)}
                  onClick={() => onRate(fullVal)}
                  aria-label={`Rate ${fullVal.toFixed(1)} out of 10`}
                  className="absolute inset-y-0 right-0 w-1/2 cursor-pointer"
                />
              </div>
            );
          })}
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums transition-colors ${theme.pill}`}
        >
          {displayScore !== null ? displayScore.toFixed(1) : "—"}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className={`text-xs font-semibold transition-colors ${theme.text}`}>
          {saving ? "Saving..." : getRatingTierLabel(displayScore ?? 0)}
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={saving}
            onClick={() => nudge(-0.1)}
            aria-label="Decrease rating by 0.1"
            className="flex h-6 w-6 items-center justify-center rounded-md border border-hairline bg-surface text-ink transition-colors hover:border-ink/40 disabled:opacity-40"
          >
            <Minus className="h-3 w-3" />
          </button>
          <span className="font-mono text-[10px] text-muted">0.1</span>
          <button
            type="button"
            disabled={saving}
            onClick={() => nudge(0.1)}
            aria-label="Increase rating by 0.1"
            className="flex h-6 w-6 items-center justify-center rounded-md border border-hairline bg-surface text-ink transition-colors hover:border-ink/40 disabled:opacity-40"
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
