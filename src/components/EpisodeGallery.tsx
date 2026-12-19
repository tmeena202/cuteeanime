"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Expand, Plus, X } from "lucide-react";

export function EpisodeGallery({
  images: initialImages,
  title,
  animeId,
  episodeId,
  episodeNumber,
  isAdmin = false,
}: {
  images: string[];
  title: string;
  animeId: string;
  episodeId: string | null;
  episodeNumber: number;
  isAdmin?: boolean;
}) {
  const router = useRouter();
  const [images, setImages] = useState<string[]>(initialImages);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [frameUrl, setFrameUrl] = useState("");
  const [savingFrame, setSavingFrame] = useState(false);

  useEffect(() => {
    if (activeIndex === null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setActiveIndex(null);
      if (e.key === "ArrowLeft") {
        setActiveIndex((i) =>
          i === null ? null : (i - 1 + images.length) % images.length,
        );
      }
      if (e.key === "ArrowRight") {
        setActiveIndex((i) => (i === null ? null : (i + 1) % images.length));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIndex, images.length]);

  async function handleAddFrame(e: React.FormEvent) {
    e.preventDefault();
    if (!frameUrl.trim() || savingFrame) return;
    setSavingFrame(true);
    try {
      const res = await fetch("/api/episodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "addFrame",
          ...(episodeId ? { episodeId } : { animeId, episodeNumber }),
          imageUrl: frameUrl.trim(),
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.images)) {
        setImages(data.images);
      }
      setFrameUrl("");
      setShowAdd(false);
      router.refresh();
    } finally {
      setSavingFrame(false);
    }
  }

  if (images.length <= 1 && !isAdmin) return null;

  return (
    <section className="rounded-2xl border border-hairline bg-elevated p-5 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-muted">
          Episode Visuals &amp; Stills ({images.length})
        </h2>
        <div className="flex items-center gap-3">
          {images.length > 1 && (
            <span className="font-mono text-[10px] text-muted">
              Click any frame to enlarge
            </span>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface px-2.5 py-1 font-mono text-[10px] font-semibold text-ink hover:border-accent hover:text-accent"
            >
              <Plus className="h-3 w-3" />
              Add Frame
            </button>
          )}
        </div>
      </div>

      {isAdmin && showAdd && (
        <form onSubmit={handleAddFrame} className="mb-4 flex gap-2">
          <input
            type="url"
            required
            value={frameUrl}
            onChange={(e) => setFrameUrl(e.target.value)}
            placeholder="Paste HD episode frame URL (https://...)"
            className="flex-1 rounded-xl border border-hairline bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            disabled={savingFrame}
            className="rounded-xl bg-accent px-4 py-2 font-mono text-xs font-semibold text-accent-ink hover:bg-accent-hover disabled:opacity-50"
          >
            {savingFrame ? "Adding..." : "Save"}
          </button>
        </form>
      )}

      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {images.map((src, idx) => (
            <button
              key={`${src}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className="group relative aspect-video overflow-hidden rounded-xl border border-hairline bg-surface text-left"
            >
              <Image
                src={src}
                alt={`${title} visual ${idx + 1}`}
                fill
                sizes="(max-width: 640px) 50vw, 320px"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span className="absolute right-2 top-2 rounded-lg bg-black/60 p-1.5 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                <Expand className="h-3.5 w-3.5" />
              </span>
            </button>
          ))}
        </div>
      )}

      {activeIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`${title} gallery viewer`}
          onClick={() => setActiveIndex(null)}
        >
          <button
            type="button"
            onClick={() => setActiveIndex(null)}
            aria-label="Close gallery"
            className="absolute right-4 top-4 z-10 rounded-full border border-white/25 bg-black/60 p-2 text-white hover:bg-black"
          >
            <X className="h-5 w-5" />
          </button>

          {images.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex(
                  (activeIndex - 1 + images.length) % images.length,
                );
              }}
              aria-label="Previous image"
              className="absolute left-4 z-10 rounded-full border border-white/25 bg-black/60 p-2.5 text-white hover:bg-black"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}

          <div
            className="relative h-[78vh] w-full max-w-5xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={images[activeIndex]}
              alt={`${title} visual ${activeIndex + 1}`}
              fill
              sizes="100vw"
              className="object-contain"
            />
          </div>

          {images.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex((activeIndex + 1) % images.length);
              }}
              aria-label="Next image"
              className="absolute right-4 z-10 rounded-full border border-white/25 bg-black/60 p-2.5 text-white hover:bg-black"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
