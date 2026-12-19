import Image from "next/image";
import Link from "next/link";
import { Calendar, ChevronRight, Layers, Play, RotateCcw, Star } from "lucide-react";
import type { ReactNode } from "react";
import { SynopsisExpand } from "./SynopsisExpand";
import { TrailerModalButton } from "./TrailerModalButton";

interface RelatedEntry {
  relationType: string;
  title: string;
  format?: string;
  coverImage?: string | null;
}

interface AnimeHeroProps {
  title: string;
  originalTitle: string;
  japaneseTitle: string | null;
  logoUrl?: string | null;
  synopsis: string;
  coverImage: string;
  bannerImage: string | null;
  type: string;
  status: string;
  season: string | null;
  releaseYear: number | null;
  studio: string | null;
  rating: number;
  ratingCount: number;
  aniListScore: number | null;
  bookmarkCount: number;
  trailerUrl: string | null;
  genres: { id: string; slug: string; name: string }[];
  relations: RelatedEntry[];
  progress: number;
  totalUnits: number | null;
  isReadingMedia: boolean;
  actionControls: ReactNode;
  sidebarDetails?: ReactNode;
  mainContent?: ReactNode;
}

function formatLabel(value: string) {
  return value.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
}

export function AnimeHero({
  title,
  originalTitle,
  japaneseTitle,
  logoUrl = null,
  synopsis,
  coverImage,
  bannerImage,
  type,
  status,
  season,
  releaseYear,
  studio,
  rating,
  ratingCount,
  aniListScore,
  bookmarkCount,
  trailerUrl,
  genres,
  relations,
  progress,
  totalUnits,
  isReadingMedia,
  actionControls,
  sidebarDetails,
  mainContent,
}: AnimeHeroProps) {
  const unit = isReadingMedia ? "Chapter" : "Episode";
  const unitShort = isReadingMedia ? "Ch" : "Ep";
  const isFinished = totalUnits ? progress >= totalUnits : false;
  const nextUnit = isFinished ? 1 : progress + 1;
  const progressPercent = totalUnits
    ? Math.min(100, Math.round((progress / totalUnits) * 100))
    : 0;
  const remaining = totalUnits ? Math.max(0, totalUnits - progress) : null;
  const primaryLabel =
    progress === 0
      ? `Start ${unit} 1`
      : isFinished
        ? `Rewatch ${unitShort} 1`
        : `Continue ${unitShort} ${nextUnit}`;

  const meta = [
    type,
    [season, releaseYear].filter(Boolean).join(" ") || null,
    formatLabel(status),
    studio,
  ].filter(Boolean) as string[];

  return (
    <div className="relative isolate">
      {/* Top Full-Bleed Atmospheric Banner (ANI.PM / Re:ANIME style) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] overflow-hidden sm:h-[480px]"
      >
        <Image
          src={bannerImage || coverImage}
          alt=""
          fill
          priority
          sizes="100vw"
          className={`object-cover ${
            bannerImage
              ? "scale-105 opacity-40"
              : "scale-110 opacity-30 blur-xl"
          }`}
        />
        <div className="absolute inset-0 bg-linear-to-b from-paper/35 via-paper/80 to-paper" />
        <div className="absolute inset-0 bg-linear-to-r from-paper/85 via-paper/30 to-paper/85" />
      </div>

      <div className="mx-auto grid max-w-[1440px] gap-8 px-4 pb-16 pt-6 sm:px-8 md:grid-cols-[240px_minmax(0,1fr)] md:items-start lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* LEFT RAIL: Poster + Primary Actions + Series Details & Tags below Watch Trailer */}
        <aside className="flex flex-col gap-5">
          <div className="flex flex-row gap-4 md:flex-col">
            <div className="relative aspect-[2/3] w-[126px] shrink-0 overflow-hidden rounded-xl border border-hairline bg-surface shadow-2xl md:w-full">
              <Image
                src={coverImage}
                alt={`${title} poster`}
                fill
                priority
                sizes="(min-width: 1024px) 260px, (min-width: 768px) 240px, 126px"
                className="object-cover"
              />
            </div>

            {/* Mobile Summary Next to Poster */}
            <div className="flex min-w-0 flex-1 flex-col justify-end gap-2 md:hidden">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
                {meta.join(" · ")}
              </p>
              <h1 className="text-balance font-serif text-2xl font-bold leading-tight text-ink">
                {title}
              </h1>
              {rating > 0 && (
                <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-rating">
                  <Star className="h-3.5 w-3.5 fill-current" aria-hidden />
                  {rating.toFixed(1)}
                </span>
              )}
            </div>

            <div className="hidden flex-col gap-2.5 md:flex">
              <a
                href={`#episode-${nextUnit}`}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-accent-ink shadow-lg shadow-accent/25 transition-all hover:bg-accent-hover hover:shadow-xl"
              >
                {isFinished ? (
                  <RotateCcw className="h-4 w-4" aria-hidden />
                ) : (
                  <Play className="h-4 w-4 fill-current" aria-hidden />
                )}
                {primaryLabel}
              </a>
              {trailerUrl && (
                <TrailerModalButton trailerUrl={trailerUrl} title={title} />
              )}
            </div>
          </div>

          {/* Mobile Primary CTAs */}
          <div className="flex flex-col gap-2 md:hidden">
            <a
              href={`#episode-${nextUnit}`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink shadow-md shadow-accent/25 transition-colors hover:bg-accent-hover"
            >
              {isFinished ? (
                <RotateCcw className="h-4 w-4" aria-hidden />
              ) : (
                <Play className="h-4 w-4 fill-current" aria-hidden />
              )}
              {primaryLabel}
            </a>
            {trailerUrl && (
              <TrailerModalButton trailerUrl={trailerUrl} title={title} />
            )}
          </div>

          {/* Series Details, Alternative Titles & Tags directly below Watch trailer */}
          {sidebarDetails && (
            <>
              <div className="hidden flex-col gap-4 md:flex">{sidebarDetails}</div>
              <details className="group rounded-2xl bg-surface/40 md:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-widest text-muted">
                  <span>Series Details &amp; Tags</span>
                  <ChevronRight className="h-4 w-4 transition-transform group-open:rotate-90" />
                </summary>
                <div className="flex flex-col gap-4 px-2 pb-3">{sidebarDetails}</div>
              </details>
            </>
          )}
        </aside>

        {/* RIGHT MAIN COLUMN: Title/Logo + Metadata + Synopsis + Compact Tracking Bar + Tabs */}
        <div className="flex min-w-0 flex-col gap-6">
          {/* Header Block */}
          <div className="space-y-4">
            <div className="hidden flex-col gap-2 md:flex">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={title}
                  className="max-h-20 w-auto max-w-sm object-contain object-left"
                />
              ) : (
                <h1 className="text-balance font-serif text-3xl font-bold leading-tight text-ink lg:text-4xl xl:text-5xl">
                  {title}
                </h1>
              )}
              {(japaneseTitle || originalTitle !== title) && (
                <p className="truncate text-sm text-muted">
                  {japaneseTitle || originalTitle}
                </p>
              )}
            </div>

            {/* Metadata + Genre Pills (ANI.PM badge row) */}
            <div className="flex flex-wrap items-center gap-2">
              {rating > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-rating/15 px-2.5 py-1 font-mono text-xs font-semibold text-rating border border-rating/30">
                  <Star className="h-3.5 w-3.5 fill-current" aria-hidden />
                  {rating.toFixed(1)}
                  <span className="font-normal opacity-80">
                    ({ratingCount.toLocaleString()})
                  </span>
                </span>
              )}
              {releaseYear && (
                <span className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-elevated/90 px-2.5 py-1 font-mono text-xs text-ink">
                  <Calendar className="h-3 w-3 text-muted" aria-hidden />
                  {releaseYear}
                </span>
              )}
              {totalUnits ? (
                <span className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-elevated/90 px-2.5 py-1 font-mono text-xs text-ink">
                  <Layers className="h-3 w-3 text-muted" aria-hidden />
                  {totalUnits} {isReadingMedia ? "Chapters" : "Episodes"}
                </span>
              ) : null}
              <span className="rounded-lg border border-hairline bg-elevated/90 px-2.5 py-1 font-mono text-xs text-ink">
                {type}
              </span>
              {aniListScore !== null && (
                <span className="rounded-lg border border-hairline bg-elevated/90 px-2.5 py-1 font-mono text-xs text-ink">
                  AL {aniListScore}%
                </span>
              )}
              {genres.slice(0, 6).map((genre) => (
                <Link
                  key={genre.id}
                  href={`/anime?genre=${genre.slug}`}
                  className="rounded-lg border border-hairline bg-surface/80 px-2.5 py-1 text-xs text-muted transition-colors hover:border-accent hover:text-ink"
                >
                  {genre.name}
                </Link>
              ))}
            </div>

            {/* Synopsis with More/Less toggle */}
            {synopsis && <SynopsisExpand text={synopsis} />}

            {/* Mobile CTAs */}
            <div className="flex flex-wrap gap-2 md:hidden">
              <a
                href={`#episode-${nextUnit}`}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-accent-ink shadow-md"
              >
                {isFinished ? (
                  <RotateCcw className="h-4 w-4" aria-hidden />
                ) : (
                  <Play className="h-4 w-4 fill-current" aria-hidden />
                )}
                {primaryLabel}
              </a>
              {trailerUrl && (
                <TrailerModalButton trailerUrl={trailerUrl} title={title} compact />
              )}
            </div>

            {/* Mobile Series Details Accordion */}
            {sidebarDetails && (
              <details className="group rounded-xl border border-hairline bg-elevated/90 p-3.5 md:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between font-mono text-[11px] font-semibold uppercase tracking-widest text-ink">
                  <span>Series Details &amp; Tags</span>
                  <ChevronRight className="h-4 w-4 text-muted transition-transform group-open:rotate-90" />
                </summary>
                <div className="mt-3 flex flex-col gap-3 border-t border-hairline pt-3">
                  {sidebarDetails}
                </div>
              </details>
            )}
          </div>

          {/* Compact Progress Graph & Inline Tracking Controls */}
          <div className="rounded-2xl border border-hairline bg-elevated/90 p-4 shadow-lg backdrop-blur-md">
            <div className="mb-3 flex flex-wrap items-center gap-4">
              {/* Radial Progress Ring */}
              <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
                <svg className="h-12 w-12 -rotate-90" viewBox="0 0 44 44" aria-hidden>
                  <circle
                    cx="22"
                    cy="22"
                    r="18"
                    fill="none"
                    stroke="var(--border-hairline)"
                    strokeWidth="4"
                  />
                  <circle
                    cx="22"
                    cy="22"
                    r="18"
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={113.1}
                    strokeDashoffset={113.1 - (113.1 * progressPercent) / 100}
                    className="transition-all duration-500"
                  />
                </svg>
                <span className="absolute font-mono text-[10px] font-bold tabular-nums text-ink">
                  {totalUnits ? `${progressPercent}%` : progress}
                </span>
              </div>

              {/* Segmented Episode Graph + Stats */}
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">
                      Progress
                    </span>
                    <span className="font-serif text-base font-bold tabular-nums text-ink">
                      {unitShort} {progress}
                      {totalUnits ? ` / ${totalUnits}` : ""}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-muted">
                    {remaining !== null
                      ? remaining === 0
                        ? "Completed ✓"
                        : `${remaining} ${isReadingMedia ? "ch" : "ep"} left`
                      : `${bookmarkCount.toLocaleString()} tracking`}
                  </span>
                </div>

                {totalUnits ? (
                  <div
                    className="flex items-center gap-1"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={totalUnits}
                    aria-valuenow={progress}
                    aria-label={`${unit} progress`}
                  >
                    {Array.from(
                      { length: Math.min(totalUnits, 24) },
                      (_, idx) => {
                        const segmentCount = Math.min(totalUnits, 24);
                        const ratio = (idx + 1) / segmentCount;
                        const filledRatio = progress / totalUnits;
                        const isFilled = filledRatio >= ratio - 0.001;
                        const isCurrent =
                          !isFilled &&
                          filledRatio >= idx / segmentCount &&
                          progress < totalUnits;
                        return (
                          <span
                            key={idx}
                            className={`h-2 flex-1 rounded-full transition-all duration-300 ${
                              isFilled
                                ? "bg-accent"
                                : isCurrent
                                  ? "bg-accent/45"
                                  : "bg-hairline"
                            }`}
                          />
                        );
                      },
                    )}
                  </div>
                ) : null}
              </div>
            </div>

            {actionControls}
          </div>

          {/* Main Tabs + Recommendations */}
          {mainContent}
        </div>
      </div>
    </div>
  );
}
