import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { AnimeCard } from "@/components/AnimeCard";

export const metadata: Metadata = {
  title: "Currently Airing & Seasonal Anime",
  description:
    "Track currently airing and upcoming seasonal anime on cuteeanime.",
};

async function SeasonalContent() {
  await connection();
  const [airing, upcoming] = await Promise.all([
    prisma.anime.findMany({
      where: { status: "AIRING" },
      take: 25,
      orderBy: [{ rankScore: "desc" }, { popularity: "desc" }],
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
    prisma.anime.findMany({
      where: { status: "UPCOMING" },
      take: 25,
      orderBy: [{ popularity: "desc" }, { releaseYear: "asc" }],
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

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-12">
      <div className="border-b border-hairline pb-5">
        <h1 className="font-serif text-3xl font-semibold text-ink sm:text-4xl">
          Seasonal & Airing Anime
        </h1>
        <p className="mt-1 text-sm text-muted">
          Currently airing series and upcoming releases in your database.
        </p>
      </div>

      <section>
        <h2 className="mb-4 font-serif text-2xl font-semibold text-ink">
          Currently Airing ({airing.length})
        </h2>
        {airing.length === 0 ? (
          <p className="border border-hairline bg-surface p-6 text-sm text-muted">
            No currently airing anime in the database yet. Import seasonal titles from /admin.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {airing.map((anime) => (
              <AnimeCard key={anime.id} anime={anime} />
            ))}
          </div>
        )}
      </section>

      {upcoming.length > 0 && (
        <section className="border-t border-hairline pt-8">
          <h2 className="mb-4 font-serif text-2xl font-semibold text-ink">
            Upcoming ({upcoming.length})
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

export default function SeasonalPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 font-mono text-xs text-muted">
          Loading seasonal anime...
        </div>
      }
    >
      <SeasonalContent />
    </Suspense>
  );
}
