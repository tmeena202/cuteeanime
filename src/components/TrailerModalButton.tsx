"use client";

import { useEffect, useState } from "react";
import { Film, X } from "lucide-react";

function extractYoutubeId(url: string): string | null {
  const match = url.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
}

export function TrailerModalButton({
  trailerUrl,
  title,
  compact = false,
}: {
  trailerUrl: string;
  title: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ytId = extractYoutubeId(trailerUrl);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!ytId) {
    return (
      <a
        href={trailerUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center justify-center gap-2 rounded-xl border border-hairline bg-elevated/90 text-sm font-medium text-ink transition-colors hover:border-ink ${
          compact ? "px-4 py-3" : "px-4 py-2.5"
        }`}
      >
        <Film className="h-4 w-4 text-muted" aria-hidden />
        <span>{compact ? "Trailer" : "Watch trailer"}</span>
      </a>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center justify-center gap-2 rounded-xl border border-hairline bg-elevated/90 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent ${
          compact ? "px-4 py-3" : "px-4 py-2.5"
        }`}
      >
        <Film className="h-4 w-4 text-accent" aria-hidden />
        <span>{compact ? "Trailer" : "Watch trailer"}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`${title} Trailer`}
          onClick={() => setOpen(false)}
        >
          <div
            className="animate-scale-in relative w-full max-w-4xl overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 text-xs text-white">
              <span className="truncate font-semibold">{title} — Official Trailer</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close trailer"
                className="rounded-lg p-1 text-white/70 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="aspect-video w-full bg-black">
              <iframe
                src={`https://www.youtube.com/embed/${ytId}?autoplay=1`}
                title={`${title} Trailer`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
