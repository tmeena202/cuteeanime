import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Bookmark, MessageSquare, Star } from "lucide-react";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Community Rankings — Top Anime, Manga & Movies",
  description:
    "Explore the official cuteeanime community rankings powered by user ratings, bookmarks, and reviews.",
};

interface TopPageProps {
  searchParams: Promise<{ by?: string; media?: string }>;
}

async function TopContent({ searchParams }: TopPageProps) {
  await connection();
  const params = await searchParams;
  const by =
    params.by === "bookmarks" || params.by === "reviews" ? params.by : "rank";
  const media = params.media?.toUpperCase() || "ALL";

  const where =
    media === "ANIME"
      ? { mediaKind: { in: ["ANIME" as const, "DONGHUA" as const] } }
      : media === "MANGA"
      ? { mediaKind: { in: ["MANGA" as const, "MANHWA" as const, "MANHUA" as const] } }
      : media === "MOVIE"
      ? { mediaKind: "MOVIE" as const }
      : {};

  const orderBy =
    by === "bookmarks"
      ? [{ bookmarkCount: "desc" as const }, { popularity: "desc" as const }]
      : by === "reviews"
      ? [{ reviewCount: "desc" as const }, { rankScore: "desc" as const }]
      : [{ rankScore: "desc" as const }, { ratingCount: "desc" as const }, { popularity: "desc" as const }];

  const items = await prisma.anime.findMany({
    where,
    orderBy,
    take: 50,
    select: {
      id: true,
      slug: true,
      title: true,
      titleEnglish: true,
      coverImage: true,
      mediaKind: true,
      type: true,
      releaseYear: true,
      studio: true,
      ratingAvg: true,
      ratingCount: true,
      bookmarkCount: true,
      reviewCount: true,
    },
  });

  const sortTabs = [
    { key: "rank", label: "Community Rank" },
    { key: "bookmarks", label: "Most Bookmarked" },
    { key: "reviews", label: "Most Reviewed" },
  ];

  const mediaTabs = [
    { key: "ALL", label: "All Media" },
    { key: "ANIME", label: "Anime" },
    { key: "MANGA", label: "Manga & Manhwa" },
    { key: "MOVIE", label: "Movies" },
  ];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8">
      <div className="border-b border-hairline pb-6">
        <p className="font-mono text-[11px] uppercase tracking-widest text-accent">
          cuteeanime Charts
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-ink sm:text-4xl">
          Community Top 50
        </h1>
        <p className="mt-1 text-sm text-muted">
          Ranked strictly by cuteeanime users using a Bayesian weighted score—no external ratings.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {sortTabs.map((t) => (
              <Link
                key={t.key}
                href={`/top?by=${t.key}&media=${media}`}
                className={`border px-3 py-1.5 font-mono text-xs ${
                  by === t.key
                    ? "border-accent bg-accent text-accent-ink"
                    : "border-hairline bg-elevated text-ink hover:border-ink"
                }`}
              >
                {t.label}
              </Link>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {mediaTabs.map((m) => (
              <Link
                key={m.key}
                href={`/top?by=${by}&media=${m.key}`}
                className={`border px-3 py-1.5 font-mono text-xs ${
                  media === m.key
                    ? "border-ink bg-ink text-paper"
                    : "border-hairline bg-elevated text-muted hover:border-ink hover:text-ink"
                }`}
              >
                {m.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 divide-y divide-hairline border border-hairline bg-elevated">
        {items.map((item, idx) => {
          const displayTitle = item.titleEnglish || item.title;
          return (
            <div
              key={item.id}
              className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-surface"
            >
              <span className="w-10 shrink-0 text-center font-serif text-2xl font-semibold text-muted">
                #{idx + 1}
              </span>

              <Link
                href={`/anime/${item.slug}`}
                className="relative h-16 w-12 shrink-0 overflow-hidden border border-hairline bg-surface"
              >
                <Image
                  src={item.coverImage}
                  alt={displayTitle}
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              </Link>

              <div className="min-w-0 flex-1">
                <Link
                  href={`/anime/${item.slug}`}
                  className="line-clamp-1 font-serif text-lg font-semibold text-ink hover:text-accent"
                >
                  {displayTitle}
                </Link>
                <p className="font-mono text-[11px] text-muted">
                  {item.mediaKind} · {item.type} · {item.releaseYear ?? "—"} ·{" "}
                  {item.studio ?? "Unknown"}
                </p>
              </div>

              <div className="hidden items-center gap-6 font-mono text-xs sm:flex">
                <span className="inline-flex items-center gap-1 font-semibold text-ink">
                  <Star className="h-3.5 w-3.5 fill-accent text-accent" />
                  {item.ratingAvg > 0
                    ? `${item.ratingAvg.toFixed(1)} (${item.ratingCount})`
                    : "Unrated"}
                </span>
                <span className="inline-flex items-center gap-1 text-muted">
                  <Bookmark className="h-3.5 w-3.5" />
                  {item.bookmarkCount}
                </span>
                <span className="inline-flex items-center gap-1 text-muted">
                  <MessageSquare className="h-3.5 w-3.5" />
                  {item.reviewCount}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function TopPage(props: TopPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1440px] px-4 py-12 font-mono text-xs text-muted">
          Loading community rankings...
        </div>
      }
    >
      <TopContent searchParams={props.searchParams} />
    </Suspense>
  );
}
