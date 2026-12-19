import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { AnimeCard } from "@/components/AnimeCard";
import { PaginationBar } from "@/components/PaginationBar";
import type { AnimeStatus, AnimeType, Prisma } from "@/generated/prisma/client";

export const metadata: Metadata = {
  title: "Anime Catalog & Search",
  description:
    "Search and filter anime by genre, format, airing status, and rating on cuteeanime.",
};

interface CatalogPageProps {
  searchParams: Promise<{
    q?: string;
    genre?: string;
    type?: string;
    status?: string;
    sort?: string;
    page?: string;
    limit?: string;
  }>;
}

async function CatalogResults({ searchParams }: CatalogPageProps) {
  await connection();
  const params = await searchParams;
  const q = params.q?.trim() || "";
  const genreSlug = params.genre?.trim() || "";
  const type = params.type?.trim().toUpperCase() || "";
  const status = params.status?.trim().toUpperCase() || "";
  const sort = params.sort?.trim() || "rating";
  const page = Math.max(1, Number(params.page || 1) || 1);
  const rawLimit = Number(params.limit || 25);
  const limit = [25, 50, 100].includes(rawLimit) ? rawLimit : 25;

  const validTypes = ["TV", "MOVIE", "OVA", "ONA", "SPECIAL"];
  const validStatuses = ["AIRING", "COMPLETED", "UPCOMING"];

  const where: Prisma.AnimeWhereInput = {
    mediaKind: { in: ["ANIME", "DONGHUA"] },
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { titleEnglish: { contains: q, mode: "insensitive" } },
            { studio: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(genreSlug
      ? {
          genres: {
            some: { genre: { slug: genreSlug } },
          },
        }
      : {}),
    ...(validTypes.includes(type) ? { type: type as AnimeType } : {}),
    ...(validStatuses.includes(status) ? { status: status as AnimeStatus } : {}),
  };

  const orderBy: Prisma.AnimeOrderByWithRelationInput[] =
    sort === "newest"
      ? [{ releaseYear: "desc" }, { popularity: "desc" }]
      : sort === "bookmarks"
      ? [{ bookmarkCount: "desc" }, { popularity: "desc" }]
      : [{ rankScore: "desc" }, { popularity: "desc" }, { ratingAvg: "desc" }, { title: "asc" }];

  const [totalCount, animes, genres] = await Promise.all([
    prisma.anime.count({ where }),
    prisma.anime.findMany({
      where,
      orderBy,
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
    prisma.genre.findMany({ orderBy: { name: "asc" } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / limit));

  function buildPageUrl(targetPage: number) {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (genreSlug) sp.set("genre", genreSlug);
    if (type) sp.set("type", type);
    if (status) sp.set("status", status);
    if (sort && sort !== "rating") sp.set("sort", sort);
    if (targetPage > 1) sp.set("page", String(targetPage));
    const qs = sp.toString();
    return qs ? `/anime?${qs}` : "/anime";
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8">
      <div className="animate-fade-up rounded-2xl border border-hairline bg-surface/70 p-6 backdrop-blur-sm">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-accent">
              Browse Catalog
            </p>
            <h1 className="mt-1 font-serif text-3xl font-bold text-ink sm:text-4xl">
              Anime Index
            </h1>
          </div>
          <p className="font-mono text-xs text-muted">
            {totalCount.toLocaleString()} {totalCount === 1 ? "title" : "titles"}
            {genreSlug ? ` · Genre: ${genreSlug}` : ""}
            {q ? ` · Matching "${q}"` : ""}
          </p>
        </div>

        {/* Search, Filter & Sort Bar */}
        <form
          action="/anime"
          method="GET"
          className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6"
        >
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Title or studio..."
            className="rounded-xl border border-hairline bg-elevated px-3.5 py-2.5 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none lg:col-span-2"
          />

          <select
            name="genre"
            defaultValue={genreSlug}
            className="rounded-xl border border-hairline bg-elevated px-3.5 py-2.5 text-xs text-ink focus:border-accent focus:outline-none"
          >
            <option value="">All Genres</option>
            {genres.map((g) => (
              <option key={g.id} value={g.slug}>
                {g.name}
              </option>
            ))}
          </select>

          <select
            name="type"
            defaultValue={type}
            className="rounded-xl border border-hairline bg-elevated px-3.5 py-2.5 text-xs text-ink focus:border-accent focus:outline-none"
          >
            <option value="">All Formats</option>
            <option value="TV">TV Series</option>
            <option value="MOVIE">Movie</option>
            <option value="OVA">OVA</option>
            <option value="ONA">ONA</option>
            <option value="SPECIAL">Special</option>
          </select>

          <select
            name="sort"
            defaultValue={sort}
            className="rounded-xl border border-hairline bg-elevated px-3.5 py-2.5 text-xs text-ink focus:border-accent focus:outline-none"
          >
            <option value="rating">Sort: Top Rated</option>
            <option value="newest">Sort: Newest</option>
            <option value="bookmarks">Sort: Most Bookmarked</option>
          </select>

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-accent-ink shadow-md shadow-accent/25 transition-all hover:bg-accent-hover"
            >
              Filter
            </button>
            {(q || genreSlug || type || status || sort !== "rating") && (
              <Link
                href="/anime"
                className="rounded-xl border border-hairline bg-elevated px-3.5 py-2.5 text-xs font-medium text-ink transition-colors hover:border-ink"
              >
                Reset
              </Link>
            )}
          </div>
        </form>
      </div>

      {animes.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-hairline bg-surface p-10 text-center">
          <p className="font-serif text-lg text-ink">No matching anime found.</p>
          <p className="mt-1 text-xs text-muted">
            Try clearing your filters or import this title in the Admin panel.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {animes.map((anime) => (
              <AnimeCard key={anime.id} anime={anime} />
            ))}
          </div>

          <PaginationBar
            basePath="/anime"
            page={page}
            totalPages={totalPages}
            totalCount={totalCount}
            limit={limit}
            extraParams={{
              q: q || undefined,
              genre: genreSlug || undefined,
              type: type || undefined,
              status: status || undefined,
              sort: sort !== "rating" ? sort : undefined,
            }}
          />
        </>
      )}
    </div>
  );
}

export default function CatalogPage(props: CatalogPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 font-mono text-xs text-muted">
          Loading catalog...
        </div>
      }
    >
      <CatalogResults searchParams={props.searchParams} />
    </Suspense>
  );
}
