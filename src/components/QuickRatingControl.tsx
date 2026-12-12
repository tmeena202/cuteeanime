"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Minus, Plus, Star } from "lucide-react";

const SCORES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function getTierLabel(score: number): string {
  if (score >= 9) return "Masterpiece";
  if (score >= 8) return "Great";
  if (score >= 7) return "Good";
  if (score >= 6) return "Fine";
  if (score >= 5) return "Average";
  if (score > 0) return "Weak";
  return "Not rated";
}

export function QuickRatingControl({
  animeId,
  isLoggedIn,
  initialUserScore,
  initialRatingAvg,
}: {
  animeId: string;
  isLoggedIn: boolean;
  initialUserScore: number | null;
  initialRatingAvg: number;
}) {
  const router = useRouter();
  const [draftScore, setDraftScore] = useState<number | null>(initialUserScore);
  const [savedScore, setSavedScore] = useState<number | null>(initialUserScore);
  const [ratingAvg, setRatingAvg] = useState<number>(initialRatingAvg);
  const [hoverScore, setHoverScore] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function saveScore(score: number) {
    if (!isLoggedIn) return;
    const rounded = Math.round(score * 10) / 10;
    setDraftScore(rounded);
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ animeId, score: rounded }),
      });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setSavedScore(data.score);
      setRatingAvg(data.ratingAvg);
      router.refresh();
    } catch {
      setError("Could not save rating");
    } finally {
      setSaving(false);
    }
  }

  function nudge(delta: number) {
    const base = draftScore ?? 8;
    const next = Math.min(10, Math.max(1, Math.round((base + delta) * 10) / 10));
    setDraftScore(next);
  }

  const displayScore = hoverScore ?? draftScore;
  const hasUnsavedChange = draftScore !== null && draftScore !== savedScore;

  return (
    <section
      aria-labelledby="rating-heading"
      className="flex flex-col gap-4 rounded-lg bg-surface p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h3
            id="rating-heading"
            className="font-mono text-[11px] uppercase tracking-wider text-muted"
          >
            Your rating
          </h3>
          <p className="flex items-baseline gap-2">
            <span className="font-serif text-3xl font-semibold tabular-nums leading-none text-ink">
              {displayScore !== null ? displayScore.toFixed(1) : "—"}
            </span>
            <span className="text-xs text-muted">
              {getTierLabel(displayScore ?? 0)}
            </span>
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
            Community
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-rating px-2 py-1 font-mono text-xs font-semibold text-rating-ink">
            <Star className="h-3 w-3 fill-current" aria-hidden />
            {ratingAvg > 0 ? ratingAvg.toFixed(1) : "—"}
          </span>
        </div>
      </div>

      {isLoggedIn ? (
        <>
          <div
            role="radiogroup"
            aria-label="Rate from 1 to 10"
            className="grid grid-cols-5 gap-1.5 sm:grid-cols-10"
            onMouseLeave={() => setHoverScore(null)}
          >
            {SCORES.map((score) => {
              const active = (displayScore ?? 0) >= score;
              const isCurrent = Math.floor(savedScore ?? 0) === score;
              return (
                <button
                  key={score}
                  type="button"
                  role="radio"
                  aria-checked={isCurrent}
                  aria-label={`${score} — ${getTierLabel(score)}`}
                  disabled={saving}
                  onMouseEnter={() => setHoverScore(score)}
                  onFocus={() => setHoverScore(score)}
                  onBlur={() => setHoverScore(null)}
                  onClick={() => saveScore(score)}
                  className={`flex h-10 items-center justify-center rounded-md font-mono text-sm font-semibold tabular-nums transition-colors disabled:opacity-60 ${
                    active
                      ? "bg-rating text-rating-ink"
                      : "bg-elevated text-muted hover:text-ink"
                  }`}
                >
                  {score}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted">Fine tune</span>
            <div className="ml-auto flex items-center gap-1">
              <button
                type="button"
                onClick={() => nudge(-0.1)}
                disabled={saving}
                aria-label="Decrease by 0.1"
                className="flex h-9 w-9 items-center justify-center rounded-md bg-elevated text-ink transition-colors hover:bg-hairline disabled:opacity-50"
              >
                <Minus className="h-4 w-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => nudge(0.1)}
                disabled={saving}
                aria-label="Increase by 0.1"
                className="flex h-9 w-9 items-center justify-center rounded-md bg-elevated text-ink transition-colors hover:bg-hairline disabled:opacity-50"
              >
                <Plus className="h-4 w-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => draftScore !== null && saveScore(draftScore)}
                disabled={saving || !hasUnsavedChange}
                className="h-9 rounded-md bg-accent px-3 text-xs font-semibold text-accent-ink transition-colors hover:bg-accent-hover disabled:bg-elevated disabled:text-muted"
              >
                {saving ? "Saving" : hasUnsavedChange ? "Save" : "Saved"}
              </button>
            </div>
          </div>
          {error && (
            <p role="alert" className="text-xs text-accent">
              {error}
            </p>
          )}
        </>
      ) : (
        <Link
          href="/login"
          className="flex h-10 items-center justify-center rounded-md bg-elevated text-sm font-medium text-ink transition-colors hover:bg-hairline"
        >
          Sign in to rate
        </Link>
      )}
    </section>
  );
}
