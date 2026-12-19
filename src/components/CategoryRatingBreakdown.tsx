"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface CategoryScores {
  story: number | null;
  animation: number | null;
  soundtrack: number | null;
  characters: number | null;
}

const PILLARS: Array<{ key: keyof CategoryScores; label: string }> = [
  { key: "story", label: "Story" },
  { key: "animation", label: "Animation" },
  { key: "soundtrack", label: "Soundtrack" },
  { key: "characters", label: "Characters" },
];

export function CategoryRatingBreakdown({
  animeId,
  isLoggedIn,
  initialAverages,
  initialUserCategories,
}: {
  animeId: string;
  isLoggedIn: boolean;
  initialAverages: CategoryScores;
  initialUserCategories: CategoryScores;
}) {
  const router = useRouter();
  const [averages, setAverages] = useState<CategoryScores>(initialAverages);
  const [draft, setDraft] = useState<Record<keyof CategoryScores, number>>({
    story: initialUserCategories.story ?? 8,
    animation: initialUserCategories.animation ?? 8,
    soundtrack: initialUserCategories.soundtrack ?? 8,
    characters: initialUserCategories.characters ?? 8,
  });
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  const computedOverall =
    Math.round(
      ((draft.story + draft.animation + draft.soundtrack + draft.characters) /
        4) *
        10,
    ) / 10;

  async function saveCategories() {
    if (!isLoggedIn || saving) return;
    setSaving(true);
    setSavedFlag(false);
    try {
      const res = await fetch("/api/ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          animeId,
          story: draft.story,
          animation: draft.animation,
          soundtrack: draft.soundtrack,
          characters: draft.characters,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.categoryAverages) setAverages(data.categoryAverages);
      setSavedFlag(true);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-2xl border border-hairline bg-elevated p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
        <div>
          <h3 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-muted">
            4-Pillar Score Breakdown
          </h3>
          <p className="mt-0.5 text-xs text-muted">
            Community averages &amp; your optional category breakdown
          </p>
        </div>
        {isLoggedIn && (
          <button
            type="button"
            disabled={saving}
            onClick={() => void saveCategories()}
            className="rounded-xl bg-accent px-4 py-2 font-mono text-xs font-semibold text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            {saving
              ? "Saving..."
              : savedFlag
                ? `Saved (${computedOverall.toFixed(1)}) ✓`
                : `Save Breakdown (${computedOverall.toFixed(1)})`}
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {PILLARS.map(({ key, label }) => {
          const avg = averages[key];
          const avgPct = avg ? Math.min(100, (avg / 10) * 100) : 0;
          return (
            <div
              key={key}
              className="space-y-2 rounded-xl border border-hairline bg-surface p-3.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-ink">{label}</span>
                <span className="font-mono text-[11px] text-muted">
                  Community:{" "}
                  <strong className="text-ink">
                    {avg !== null ? avg.toFixed(1) : "—"}
                  </strong>
                </span>
              </div>

              <div className="h-1.5 overflow-hidden rounded-full bg-hairline">
                <div
                  className="h-full rounded-full bg-rating transition-all duration-300"
                  style={{ width: `${avgPct}%` }}
                />
              </div>

              {isLoggedIn && (
                <div className="flex items-center gap-2.5 pt-1">
                  <input
                    type="range"
                    min={1}
                    max={10}
                    step={0.5}
                    value={draft[key]}
                    aria-label={`Rate ${label}`}
                    onChange={(e) => {
                      setSavedFlag(false);
                      setDraft((prev) => ({
                        ...prev,
                        [key]: Number(e.target.value),
                      }));
                    }}
                    className="h-1.5 flex-1 cursor-pointer accent-accent"
                  />
                  <span className="w-8 text-right font-mono text-xs font-bold tabular-nums text-accent">
                    {draft[key].toFixed(1)}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!isLoggedIn && (
        <p className="mt-3 text-xs text-muted">
          <Link href="/login" className="font-semibold text-accent underline">
            Sign in
          </Link>{" "}
          to submit your own Story, Animation, Soundtrack, and Character scores.
        </p>
      )}
    </section>
  );
}
