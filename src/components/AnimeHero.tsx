import Image from "next/image";
import Link from "next/link";
import { Bookmark, ListPlus, Play, Star } from "lucide-react";
import type { ReactNode } from "react";

interface AnimeHeroProps {
  title: string;
  originalTitle: string;
  japaneseTitle: string | null;
  coverImage: string;
  bannerImage: string | null;
  type: string;
  status: string;
  season: string | null;
  releaseYear: number | null;
  rating: number;
  ratingCount: number;
  aniListScore: number | null;
  bookmarkCount: number;
  trailerUrl: string | null;
  genres: { id: string; slug: string; name: string }[];
  progress: number;
  totalUnits: number | null;
  isReadingMedia: boolean;
  actionControls: ReactNode;
}

export function AnimeHero({
  title,
  originalTitle,
  japaneseTitle,
  coverImage,
  bannerImage,
  type,
  status,
  season,
  releaseYear,
  rating,
  ratingCount,
  aniListScore,
  bookmarkCount,
  trailerUrl,
  genres,
  progress,
  totalUnits,
  isReadingMedia,
  actionControls,
}: AnimeHeroProps) {
  const progressPercent = totalUnits
    ? Math.min(100, (progress / totalUnits) * 100)
    : 0;
  const unitLabel = isReadingMedia ? "Chapter" : "Episode";

  return (
    <section className="relative mb-8 overflow-hidden border-b border-hairline bg-ink">
      <div className="relative h-[300px] sm:h-[390px] lg:h-[460px]">
        <Image
          src={bannerImage || coverImage}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-linear-to-r from-black/85 via-black/55 to-black/15" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-linear-to-t from-black/80 to-transparent" />

        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-[1440px] px-4 pb-6 sm:px-8 sm:pb-8">
          <div className="flex items-end gap-4 sm:gap-6">
            <div className="relative hidden aspect-[3/4] w-[170px] shrink-0 overflow-hidden border border-white/20 bg-black/20 shadow-2xl sm:block lg:w-[210px]">
              <Image
                src={coverImage}
                alt={title}
                fill
                sizes="210px"
                className="object-cover"
              />
            </div>

            <div className="min-w-0 pb-1 text-white">
              <div className="mb-2 flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-white/75">
                <span>{type}</span>
                <span>·</span>
                <span>
                  {season ? `${season} ` : ""}
                  {releaseYear || "Unknown"}
                </span>
                <span>·</span>
                <span>{status}</span>
              </div>

              <h1 className="max-w-4xl font-serif text-3xl font-semibold leading-tight sm:text-5xl lg:text-6xl">
                {title}
              </h1>

              {(japaneseTitle || originalTitle !== title) && (
                <p className="mt-2 max-w-3xl truncate text-sm text-white/70">
                  {japaneseTitle || originalTitle}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-3">
                {rating > 0 && (
                  <span className="inline-flex items-center gap-1.5 border border-white/25 bg-black/25 px-2.5 py-1.5 font-mono text-xs font-semibold backdrop-blur">
                    <Star className="h-3.5 w-3.5 fill-white" />
                    Community {rating.toFixed(1)} / 10
                  </span>
                )}
                {aniListScore !== null && (
                  <span className="border border-white/25 bg-black/25 px-2.5 py-1.5 font-mono text-xs backdrop-blur">
                    AniList {aniListScore} / 100
                  </span>
                )}
                <span className="font-mono text-xs text-white/75">
                  {bookmarkCount.toLocaleString()} bookmarks ·{" "}
                  {ratingCount.toLocaleString()} community ratings
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {genres.slice(0, 5).map((genre) => (
                  <Link
                    key={genre.id}
                    href={`/anime?genre=${genre.slug}`}
                    className="border border-white/25 bg-black/20 px-2.5 py-1 text-xs backdrop-blur hover:border-white"
                  >
                    {genre.name}
                  </Link>
                ))}
                {trailerUrl && (
                  <a
                    href="#trailer"
                    className="inline-flex items-center gap-1.5 border border-white/25 bg-black/20 px-2.5 py-1 text-xs backdrop-blur hover:border-white"
                  >
                    <Play className="h-3 w-3" /> Trailer
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 bg-elevated text-ink">
        <div className="mx-auto grid max-w-[1440px] gap-4 px-4 py-4 sm:px-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            {totalUnits ? (
              <>
                <div className="flex items-center justify-between gap-4 font-mono text-[11px] text-muted">
                  <span>
                    {unitLabel} {progress} of {totalUnits}
                  </span>
                  <span>{Math.round(progressPercent)}%</span>
                </div>
                <div className="progress-track mt-2 h-1.5">
                  <div
                    className="progress-fill"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </>
            ) : (
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
                Tracking available
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 border border-hairline px-3 py-2 text-xs text-muted">
              <Bookmark className="h-3.5 w-3.5" /> Watchlist
            </span>
            <span className="inline-flex items-center gap-1.5 border border-hairline px-3 py-2 text-xs text-muted">
              <ListPlus className="h-3.5 w-3.5" /> Custom lists
            </span>
          </div>
        </div>
      </div>

      {actionControls && (
        <div className="border-t border-hairline bg-surface">
          <div className="mx-auto max-w-[1440px] px-4 py-4 sm:px-8">
            {actionControls}
          </div>
        </div>
      )}
    </section>
  );
}
