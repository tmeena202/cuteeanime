import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { AnimeCard } from "@/components/AnimeCard";

interface GenrePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: GenrePageProps): Promise<Metadata> {
  const { slug } = await params;
  const genre = await prisma.genre.findUnique({
    where: { slug },
    select: { name: true },
  });
  if (!genre) return { title: "Genre Not Found" };

  return {
    title: `Best ${genre.name} Anime — Reviews & Watchlist`,
    description: `Explore top-rated ${genre.name} anime series and movies, read community reviews, and bookmark your favorites on cuteeanime.`,
    alternates: { canonical: `/genre/${slug}` },
  };
}

async function GenreContent({ params }: GenrePageProps) {
  await connection();
  const { slug } = await params;

  const genre = await prisma.genre.findUnique({
    where: { slug },
    include: {
      animes: {
        take: 25,
        include: {
          anime: {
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
          },
        },
      },
    },
  });

  if (!genre) notFound();

  const sortedAnimes = genre.animes
    .map((ag) => ag.anime)
    .sort((a, b) => b.ratingAvg - a.ratingAvg);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <nav className="mb-6 flex items-center gap-2 font-mono text-xs text-muted">
        <Link href="/" className="hover:text-ink">
          Home
        </Link>
        <span>/</span>
        <Link href="/anime" className="hover:text-ink">
          Catalog
        </Link>
        <span>/</span>
        <span className="text-ink">{genre.name}</span>
      </nav>

      <div className="border-b border-hairline pb-6">
        <h1 className="font-serif text-3xl font-semibold text-ink sm:text-4xl">
          Best {genre.name} Anime
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          {sortedAnimes.length} curated {genre.name.toLowerCase()} titles ranked by rating and
          community reviews.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {sortedAnimes.map((anime) => (
          <AnimeCard key={anime.id} anime={anime} />
        ))}
      </div>
    </div>
  );
}

export default function GenrePage({ params }: GenrePageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 font-mono text-xs text-muted">
          Loading genre...
        </div>
      }
    >
      <GenreContent params={params} />
    </Suspense>
  );
}
