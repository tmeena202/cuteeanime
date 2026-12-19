"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { StarRatingBar } from "./StarRatingBar";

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
  const [savedScore, setSavedScore] = useState<number | null>(initialUserScore);
  const [ratingAvg, setRatingAvg] = useState<number>(initialRatingAvg);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function saveScore(score: number) {
    if (!isLoggedIn) return;
    const rounded = Math.round(score * 10) / 10;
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

  return (
    <section
      aria-labelledby="rating-heading"
      className="flex flex-col gap-3 rounded-xl border border-hairline bg-surface/80 p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h3
          id="rating-heading"
          className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted"
        >
          Your rating
        </h3>
        <span className="inline-flex items-center gap-1 rounded-full bg-rating/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-rating">
          <Star className="h-3 w-3 fill-current" aria-hidden />
          {ratingAvg > 0 ? ratingAvg.toFixed(1) : "—"}
        </span>
      </div>

      {isLoggedIn ? (
        <>
          <StarRatingBar
            value={savedScore}
            saving={saving}
            onRate={(score) => void saveScore(score)}
          />
          {error && (
            <p role="alert" className="text-xs text-danger">
              {error}
            </p>
          )}
        </>
      ) : (
        <Link
          href="/login"
          className="flex h-10 items-center justify-center rounded-lg bg-elevated text-sm font-medium text-ink transition-colors hover:bg-hairline"
        >
          Sign in to rate
        </Link>
      )}
    </section>
  );
}
