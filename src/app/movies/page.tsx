import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { AnimeCard } from "@/components/AnimeCard";
import { PaginationBar } from "@/components/PaginationBar";

export const metadata: Metadata = {
  title: "Animated & International Movies",
  description:
    "Explore top animated and Asian cinema films from Japan, South Korea, China, and worldwide on cuteeanime.",
};

interface MoviesPageProps {
  searchParams: Promise<{ country?: string; style?: string; page?: string; limit?: string }>;
}

async function MoviesContent({ searchParams }: MoviesPageProps) {
  await connection();
  const params = await searchParams;
  const country = params.country?.toUpperCase() || "";
  const style = params.style?.toLowerCase() || "";
  const page = Math.max(1, Number(params.page || 1) || 1);
  const rawLimit = Number(params.limit || 25);
  const limit = [25, 50, 100].includes(rawLimit) ? rawLimit : 25;

  const where = {
    OR: [{ mediaKind: "MOVIE" as const }, { type: "MOVIE" as const }],
    ...(country ? { countryOfOrigin: country } : {}),
    ...(style === "3d"
      ? {
          OR: [
            { synopsis: { contains: "3D", mode: "insensitive" as const } },
            { synopsis: { contains: "CGI", mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [totalCount, movies] = await Promise.all([
    prisma.anime.count({ where }),
    prisma.anime.findMany({
      where,
      orderBy: [{ rankScore: "desc" }, { popularity: "desc" }, { releaseYear: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        slug: true,
        title: true,
        titleEnglish: true,
        coverImage: true,
        type: true,
        releaseYear: true,
        studio: true,
        ratingAvg: true,
        genres: { select: { genre: { select: { name: true, slug: true } } } },
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / limit));

  const styleTabs = [
    { key: "", label: "All Movies" },
    { key: "2d", label: "2D Movies" },
    { key: "3d", label: "3D Movies" },
  ];

  const tabs = [
    { key: "", label: "All Countries" },
    { key: "JP", label: "Japan" },
    { key: "KR", label: "South Korea" },
    { key: "CN", label: "China" },
    { key: "US", label: "International" },
  ];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8">
      <div className="border-b border-hairline pb-6">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-accent">
          Feature Films
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-ink sm:text-4xl">
          {style === "2d" ? "2D Movies" : style === "3d" ? "3D Movies" : "Movies & Cinema"}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {totalCount.toLocaleString()} feature films in your database.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          {styleTabs.map((s) => (
            <Link
              key={s.key || "all-style"}
              href={`/movies${s.key ? `?style=${s.key}` : ""}${
                country ? `${s.key ? "&" : "?"}country=${country}` : ""
              }`}
              className={`rounded-full px-3.5 py-1.5 font-mono text-xs transition-colors ${
                style === s.key
                  ? "bg-accent font-semibold text-accent-ink"
                  : "bg-surface/60 text-muted hover:bg-surface hover:text-ink"
              }`}
            >
              {s.label}
            </Link>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {tabs.map((t) => (
            <Link
              key={t.key || "all"}
              href={`/movies${t.key ? `?country=${t.key}` : ""}${
                style ? `${t.key ? "&" : "?"}style=${style}` : ""
              }`}
              className={`rounded-full px-3.5 py-1.5 font-mono text-xs transition-colors ${
                country === t.key
                  ? "bg-ink font-semibold text-paper"
                  : "bg-surface/40 text-muted hover:bg-surface hover:text-ink"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </div>
      </div>

      {movies.length === 0 ? (
        <div className="mt-10 rounded-2xl bg-surface/40 p-10 text-center">
          <p className="font-serif text-lg text-ink">No movies matching this filter yet.</p>
          <p className="mt-1 text-xs text-muted">
            Import or add films from /admin to grow this collection.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {movies.map((movie) => (
            <AnimeCard key={movie.id} anime={movie} />
          ))}
        </div>
      )}

      <PaginationBar
        basePath="/movies"
        page={page}
        totalPages={totalPages}
        totalCount={totalCount}
        limit={limit}
        extraParams={{
          country: country || undefined,
          style: style || undefined,
        }}
      />
    </div>
  );
}

export default function MoviesPage(props: MoviesPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 font-mono text-xs text-muted">
          Loading movies...
        </div>
      }
    >
      <MoviesContent searchParams={props.searchParams} />
    </Suspense>
  );
}
