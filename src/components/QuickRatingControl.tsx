"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";

function getScoreBadgeClass(score: number): string {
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
  const [draftScore, setDraftScore] = useState<number>(initialUserScore ?? 8.0);
  const [savedScore, setSavedScore] = useState<number | null>(initialUserScore);
  const [ratingAvg, setRatingAvg] = useState<number>(initialRatingAvg);
  const [saving, setSaving] = useState(false);

  async function handleRate(e: React.FormEvent) {
    e.preventDefault();
    if (!isLoggedIn) return;
    setSaving(true);
    try {
      const res = await fetch("/api/ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ animeId, score: draftScore }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setSavedScore(data.score);
      setRatingAvg(data.ratingAvg);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="border border-hairline bg-elevated p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
          Community Score
        </span>
        <span
          className={`inline-flex items-center gap-1 border px-2 py-0.5 font-mono text-xs font-semibold ${getScoreBadgeClass(
            ratingAvg
          )}`}
        >
          <Star className="h-3 w-3 fill-current" />
          {ratingAvg > 0 ? `${ratingAvg.toFixed(1)} / 10` : "Unrated"}
        </span>
      </div>

      {isLoggedIn ? (
        <form onSubmit={handleRate} className="space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted">
              Your Rating {savedScore !== null ? `(Saved: ${savedScore.toFixed(1)})` : ""}
            </span>
            <span
              className={`border px-1.5 py-0.5 font-mono text-xs font-semibold ${getScoreBadgeClass(
                draftScore
              )}`}
            >
              {draftScore.toFixed(1)}
            </span>
          </div>

          <input
            type="range"
            min={1}
            max={10}
            step={0.1}
            value={draftScore}
            onChange={(e) => setDraftScore(Number(e.target.value))}
            className="w-full accent-accent"
          />

          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={10}
              step={0.1}
              value={draftScore}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (!Number.isNaN(v)) {
                  setDraftScore(Math.min(10, Math.max(1, v)));
                }
              }}
              className="w-20 border border-hairline bg-paper px-2.5 py-1.5 font-mono text-xs text-ink focus:border-ink focus:outline-none"
            />
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-accent px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-accent-ink hover:bg-accent-hover disabled:opacity-50"
            >
              {saving ? "Saving..." : savedScore !== null ? "Update Rating" : "Save Rating"}
            </button>
          </div>
        </form>
      ) : (
        <p className="text-xs text-muted">
          <Link href="/login" className="font-medium text-accent underline">
            Sign in
          </Link>{" "}
          to rate this title.
        </p>
      )}
    </div>
  );
}
