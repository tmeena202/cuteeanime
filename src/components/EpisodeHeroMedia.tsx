"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function EpisodeHeroMedia({
  images,
  alt,
  children,
}: {
  images: string[];
  alt: string;
  children: React.ReactNode;
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const safeImages = images.length > 0 ? images : [];
  const activeSrc = safeImages[activeIdx] ?? safeImages[0];

  return (
    <div className="relative h-[220px] w-full overflow-hidden bg-black/60 sm:h-[270px] md:h-[300px]">
      {activeSrc && (
        <>
          <Image
            src={activeSrc}
            alt=""
            fill
            sizes="(max-width: 1024px) 100vw, 1024px"
            className="scale-110 object-cover opacity-30 blur-xl"
            aria-hidden
          />
          <Image
            key={activeSrc}
            src={activeSrc}
            alt={alt}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 1024px"
            className="animate-scale-in object-contain object-center"
          />
        </>
      )}

      {/* Multi-frame thumbnail strip (top-right inside hero) */}
      {safeImages.length > 1 && (
        <div className="absolute right-3 top-3 z-20 flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/60 p-1.5 backdrop-blur-md sm:right-4 sm:top-4">
          <button
            type="button"
            onClick={() =>
              setActiveIdx(
                (i) => (i - 1 + safeImages.length) % safeImages.length,
              )
            }
            aria-label="Previous hero image"
            className="rounded-lg p-1 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          {safeImages.slice(0, 5).map((src, idx) => (
            <button
              key={`${src}-${idx}`}
              type="button"
              onClick={() => setActiveIdx(idx)}
              aria-label={`View frame ${idx + 1}`}
              className={`relative h-9 w-14 overflow-hidden rounded-md border transition-all ${
                idx === activeIdx
                  ? "border-accent ring-2 ring-accent/40"
                  : "border-white/25 opacity-65 hover:opacity-100"
              }`}
            >
              <Image
                src={src}
                alt={`${alt} preview ${idx + 1}`}
                fill
                sizes="56px"
                className="object-cover"
              />
            </button>
          ))}

          <button
            type="button"
            onClick={() => setActiveIdx((i) => (i + 1) % safeImages.length)}
            aria-label="Next hero image"
            className="rounded-lg p-1 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-elevated via-elevated/35 to-transparent" />
      <div className="absolute bottom-4 left-4 right-4 z-10 flex flex-wrap items-end justify-between gap-3 sm:bottom-6 sm:left-6 sm:right-6">
        {children}
      </div>
    </div>
  );
}
