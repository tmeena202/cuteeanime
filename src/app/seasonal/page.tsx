import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCachedSeasonalData } from "@/lib/anime";
import { AnimeCard } from "@/components/AnimeCard";
import { PaginationBar } from "@/components/PaginationBar";

export const metadata: Metadata = {
  title: "Currently Airing & Seasonal Anime",
  description:
    "Track currently airing and upcoming seasonal anime on cuteeanime.",
};

interface SeasonalPageProps {
  searchParams: Promise<{
    media?: string;
    format?: string;
    sort?: string;
    page?: string;
    limit?: string;
  }>;
}

const MEDIA_TABS = [
  { key: "anime", label: "Anime" },
  { key: "donghua", label: "Donghua" },
  { key: "movies", label: "Movies" },
  { key: "manga", label: "Ongoing Manga" },
] as const;

const FORMAT_TABS = [
  { key: "", label: "All Formats" },
  { key: "TV", label: "TV" },
  { key: "ONA", label: "ONA" },
  { key: "OVA", label: "OVA" },
] as const;

const SORT_TABS = [
  { key: "popular", label: "Popular" },
  { key: "rating", label: "Top Rated" },
  { key: "newest", label: "Newest" },
] as const;

function buildSeasonalUrl(params: {
  media?: string;
  format?: string;
  sort?: string;
}) {
  const sp = new URLSearchParams();
  if (params.media && params.media !== "anime") sp.set("media", params.media);
  if (params.format) sp.set("format", params.format);
  if (params.sort && params.sort !== "popular") sp.set("sort", params.sort);
  const qs = sp.toString();
  return qs ? `/seasonal?${qs}` : "/seasonal";
}

async function SeasonalContent({ searchParams }: SeasonalPageProps) {
  const params = await searchParams;
  const mediaRaw = (params.media || "anime").toLowerCase();
  const media: "anime" | "donghua" | "movies" | "manga" =
    mediaRaw === "donghua" || mediaRaw === "movies" || mediaRaw === "manga"
      ? mediaRaw
      : "anime";
  const format = (params.format || "").toUpperCase();
  const sortRaw = (params.sort || "popular").toLowerCase();
  const sort: "popular" | "rating" | "newest" =
    sortRaw === "rating" || sortRaw === "newest" ? sortRaw : "popular";
  const page = Math.max(1, Number(params.page || 1) || 1);
  const rawLimit = Number(params.limit || 25);
  const limit = [25, 50, 100].includes(rawLimit) ? rawLimit : 25;

  const { airing, airingTotal, upcoming, upcomingTotal } =
    await getCachedSeasonalData({ media, format, sort, page, limit });

  const totalPages = Math.max(1, Math.ceil(airingTotal / limit));
  const isManga = media === "manga";

  return (
    <div className="mx-auto max-w-[1440px] space-y-12 px-4 py-10 sm:px-8">
      <div className="border-b border-hairline pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-accent">
            <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse-dot" />
            {isManga ? "Releasing & Upcoming" : "On Air & Upcoming"}
          </span>
        </div>
        <h1 className="mt-1 font-serif text-3xl font-bold text-ink sm:text-4xl">
          {isManga ? "Ongoing Manga & Manhwa" : "Seasonal & Airing Anime"}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {airingTotal.toLocaleString()} {isManga ? "ongoing" : "currently airing"} ·{" "}
          {upcomingTotal.toLocaleString()} upcoming
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {MEDIA_TABS.map((t) => (
              <Link
                key={t.key}
                href={buildSeasonalUrl({
                  media: t.key,
                  format: t.key === "manga" ? "" : format,
                  sort,
                })}
                className={`rounded-full px-3.5 py-1.5 font-mono text-xs transition-colors ${
                  media === t.key
                    ? "bg-accent font-semibold text-accent-ink"
                    : "bg-surface/60 text-muted hover:bg-surface hover:text-ink"
                }`}
              >
                {t.label}
              </Link>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isManga &&
              FORMAT_TABS.map((f) => (
                <Link
                  key={f.key || "all-fmt"}
                  href={buildSeasonalUrl({ media, format: f.key, sort })}
                  className={`rounded-full px-3 py-1 font-mono text-[11px] transition-colors ${
                    format === f.key
                      ? "bg-ink font-semibold text-paper"
                      : "bg-surface/40 text-muted hover:bg-surface hover:text-ink"
                  }`}
                >
                  {f.label}
                </Link>
              ))}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
            Sort:
          </span>
          {SORT_TABS.map((s) => (
            <Link
              key={s.key}
              href={buildSeasonalUrl({ media, format, sort: s.key })}
              className={`rounded-full px-3 py-1 font-mono text-[11px] transition-colors ${
                sort === s.key
                  ? "bg-surface font-semibold text-accent"
                  : "text-muted hover:text-ink"
              }`}
            >
              {s.label}
            </Link>
          ))}
        </div>
      </div>

      <section>
        <h2 className="mb-5 font-serif text-2xl font-semibold text-ink">
          {isManga ? "Ongoing Releases" : "Currently Airing"}{" "}
          <span className="font-mono text-sm font-normal text-muted">
            ({airingTotal.toLocaleString()})
          </span>
        </h2>
        {airing.length === 0 ? (
          <p className="rounded-2xl bg-surface/40 p-8 text-sm text-muted">
            No {isManga ? "ongoing manga" : "currently airing titles"} match these filters.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {airing.map((anime) => (
              <AnimeCard key={anime.id} anime={anime} />
            ))}
          </div>
        )}

        <PaginationBar
          basePath="/seasonal"
          page={page}
          totalPages={totalPages}
          totalCount={airingTotal}
          limit={limit}
          extraParams={{
            media: media !== "anime" ? media : undefined,
            format: format || undefined,
            sort: sort !== "popular" ? sort : undefined,
          }}
        />
      </section>

      {upcoming.length > 0 && page === 1 && (
        <section className="border-t border-hairline pt-8">
          <h2 className="mb-5 font-serif text-2xl font-semibold text-ink">
            Upcoming{" "}
            <span className="font-mono text-sm font-normal text-muted">
              ({upcomingTotal.toLocaleString()})
            </span>
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {upcoming.map((anime) => (
              <AnimeCard key={anime.id} anime={anime} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function SeasonalPage(props: SeasonalPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1440px] px-4 py-12 font-mono text-xs text-muted sm:px-8">
          Loading seasonal anime...
        </div>
      }
    >
      <SeasonalContent searchParams={props.searchParams} />
    </Suspense>
  );
}
