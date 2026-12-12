import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Play, RotateCcw, Star } from "lucide-react";
import type { ReactNode } from "react";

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
}

function formatLabel(value: string) {
  return value.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
}

export function AnimeHero({
  title,
  originalTitle,
  japaneseTitle,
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
        ? `Rewatch from ${unitShort} 1`
        : `Continue ${unitShort} ${nextUnit}`;

  const meta = [
    type,
    [season, releaseYear].filter(Boolean).join(" ") || null,
    formatLabel(status),
    studio,
  ].filter(Boolean) as string[];

  return (
    <section className="relative isolate overflow-hidden border-b border-hairline">
      <div aria-hidden className="absolute inset-0 -z-10">
        <Image
          src={bannerImage || coverImage}
          alt=""
          fill
          priority
          sizes="100vw"
          className="scale-110 object-cover opacity-25 blur-2xl"
        />
        <div className="absolute inset-0 bg-linear-to-b from-paper/40 via-paper/80 to-paper" />
      </div>

      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 py-6 sm:px-8 md:flex-row md:gap-8 md:py-10">
        <div className="flex shrink-0 flex-row gap-4 md:w-[220px] md:flex-col lg:w-[250px]">
          <div className="relative aspect-[2/3] w-[130px] shrink-0 overflow-hidden rounded-md border border-hairline bg-surface shadow-2xl md:w-full">
            <Image
              src={coverImage}
              alt={`${title} poster`}
              fill
              priority
              sizes="(min-width: 1024px) 250px, (min-width: 768px) 220px, 130px"
              className="object-cover"
            />
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-end gap-2 md:hidden">
            <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
              {meta.join(" · ")}
            </p>
            <h1 className="text-balance font-serif text-2xl font-semibold leading-tight text-ink">
              {title}
            </h1>
            {rating > 0 && (
              <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-rating">
                <Star className="h-3.5 w-3.5 fill-current" aria-hidden />
                {rating.toFixed(1)}
              </span>
            )}
          </div>

          <div className="hidden flex-col gap-2 md:flex">
            <a
              href={`#episode-${nextUnit}`}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-accent px-4 py-3 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
            >
              {isFinished ? (
                <RotateCcw className="h-4 w-4" aria-hidden />
              ) : (
                <Play className="h-4 w-4 fill-current" aria-hidden />
              )}
              {primaryLabel}
            </a>
            {trailerUrl && (
              <a
                href={trailerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-md border border-hairline bg-elevated px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink"
              >
                Watch trailer
              </a>
            )}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <div className="hidden flex-col gap-2 md:flex">
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
              {meta.join(" · ")}
            </p>
            <h1 className="text-balance font-serif text-4xl font-semibold leading-tight text-ink lg:text-5xl">
              {title}
            </h1>
            {(japaneseTitle || originalTitle !== title) && (
              <p className="truncate text-sm text-muted">
                {japaneseTitle || originalTitle}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {rating > 0 && (
              <span className="hidden items-center gap-1.5 rounded-md bg-rating px-2.5 py-1 font-mono text-xs font-semibold text-rating-ink md:inline-flex">
                <Star className="h-3.5 w-3.5 fill-current" aria-hidden />
                {rating.toFixed(1)}
                <span className="font-normal opacity-80">
                  ({ratingCount.toLocaleString()})
                </span>
              </span>
            )}
            {aniListScore !== null && (
              <span className="rounded-md border border-hairline bg-elevated px-2.5 py-1 font-mono text-xs text-ink">
                AniList {aniListScore}%
              </span>
            )}
            {totalUnits ? (
              <span className="rounded-md border border-hairline bg-elevated px-2.5 py-1 font-mono text-xs text-ink">
                {totalUnits} {isReadingMedia ? "ch" : "eps"}
              </span>
            ) : null}
            <span className="rounded-md border border-hairline bg-elevated px-2.5 py-1 font-mono text-xs text-muted">
              {bookmarkCount.toLocaleString()} tracking
            </span>
            {genres.slice(0, 5).map((genre) => (
              <Link
                key={genre.id}
                href={`/anime?genre=${genre.slug}`}
                className="rounded-md border border-hairline px-2.5 py-1 text-xs text-muted transition-colors hover:border-ink hover:text-ink"
              >
                {genre.name}
              </Link>
            ))}
          </div>

          {synopsis && (
            <p className="line-clamp-3 max-w-3xl text-pretty text-sm leading-relaxed text-muted">
              {synopsis}
            </p>
          )}

          <div className="rounded-lg border border-hairline bg-elevated/90 p-4 backdrop-blur sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-col gap-1">
                <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
                  Your progress
                </p>
                <p className="font-serif text-2xl font-semibold tabular-nums text-ink">
                  {unitShort} {progress}
                  <span className="text-base font-normal text-muted">
                    {totalUnits ? ` / ${totalUnits}` : ""}
                  </span>
                </p>
              </div>
              <div className="flex flex-col gap-1 sm:items-end">
                <p className="font-mono text-xs tabular-nums text-ink">
                  {totalUnits ? `${progressPercent}% complete` : "Ongoing"}
                </p>
                {remaining !== null && (
                  <p className="font-mono text-[11px] text-muted">
                    {remaining === 0
                      ? "All caught up"
                      : `${remaining} ${isReadingMedia ? "chapters" : "episodes"} left`}
                  </p>
                )}
              </div>
            </div>

            {totalUnits ? (
              <div
                className="mt-3 h-2 overflow-hidden rounded-full bg-hairline"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={totalUnits}
                aria-valuenow={progress}
                aria-label={`${unit} progress`}
              >
                <div
                  className="h-full rounded-full bg-accent transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            ) : null}

            <a
              href={`#episode-${nextUnit}`}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md bg-accent px-4 py-3 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover md:hidden"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden />
              {primaryLabel}
            </a>

            <div className="mt-4 border-t border-hairline pt-4">
              {actionControls}
            </div>
          </div>

          {relations.length > 0 && (
            <nav aria-label="Seasons and related titles" className="flex flex-col gap-2">
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
                Seasons & related
              </p>
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
                {relations.slice(0, 10).map((rel, idx) => (
                  <Link
                    key={`${rel.title}-${idx}`}
                    href={`/anime?q=${encodeURIComponent(rel.title)}`}
                    className="group flex w-[220px] shrink-0 items-center gap-3 rounded-md border border-hairline bg-elevated p-2 transition-colors hover:border-accent"
                  >
                    {rel.coverImage ? (
                      <img
                        src={rel.coverImage}
                        alt=""
                        className="h-14 w-10 shrink-0 rounded-sm object-cover"
                      />
                    ) : (
                      <span className="h-14 w-10 shrink-0 rounded-sm bg-surface" />
                    )}
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-mono text-[10px] uppercase tracking-wider text-accent">
                        {formatLabel(rel.relationType)}
                        {rel.format ? ` · ${rel.format}` : ""}
                      </span>
                      <span className="line-clamp-2 text-xs font-medium leading-snug text-ink">
                        {rel.title}
                      </span>
                    </span>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-muted transition-colors group-hover:text-accent"
                      aria-hidden
                    />
                  </Link>
                ))}
              </div>
            </nav>
          )}
        </div>
      </div>
    </section>
  );
}
