"use client";

import { useEffect, useState } from "react";
import { Radio } from "lucide-react";

function formatCountdown(secondsLeft: number): string {
  if (secondsLeft <= 0) return "Airing now";
  const d = Math.floor(secondsLeft / 86400);
  const h = Math.floor((secondsLeft % 86400) / 3600);
  const m = Math.floor((secondsLeft % 3600) / 60);
  const parts: string[] = [];
  if (d > 0) parts.push(`${d}d`);
  if (h > 0 || d > 0) parts.push(`${h}h`);
  parts.push(`${m}m`);
  return parts.join(" ");
}

export function AiringCountdownBanner({
  episode,
  airingAt,
}: {
  episode: number;
  airingAt: number;
}) {
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowSec(Math.floor(Date.now() / 1000));
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  const diff = airingAt - nowSec;

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/40 bg-accent/10 px-4 py-2.5 text-xs">
      <div className="flex items-center gap-2 font-medium text-ink">
        <span className="animate-pulse-dot h-2 w-2 rounded-full bg-accent" />
        <Radio className="h-3.5 w-3.5 text-accent" aria-hidden />
        <span>
          Episode <strong>{episode}</strong>{" "}
          {diff > 0 ? "airs in" : "is airing now"}
        </span>
      </div>
      <span className="font-mono font-bold tabular-nums text-accent">
        {formatCountdown(diff)}
      </span>
    </div>
  );
}
