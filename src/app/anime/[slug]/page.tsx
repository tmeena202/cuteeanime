import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AnimeCard } from "@/components/AnimeCard";
import { BookmarkControl } from "@/components/BookmarkControl";
import { QuickRatingControl } from "@/components/QuickRatingControl";
import { AddToListControl } from "@/components/AddToListControl";
import { ReviewSection } from "@/components/ReviewSection";
import { AnimeDetailTabs } from "@/components/AnimeDetailTabs";
import { AnimeRatingMatrix } from "@/components/AnimeRatingMatrix";
import { EpisodesTab } from "@/components/EpisodesTab";
import { AnimeHero } from "@/components/AnimeHero";
import { getCachedAnimeCore } from "@/lib/anime";

interface AnimeDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: AnimeDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const anime = await getCachedAnimeCore(slug);

  if (!anime) {
    return { title: "Anime Not Found" };
  }

  const displayTitle = anime.titleEnglish || anime.title;
  const description = anime.synopsis.slice(0, 155);

  return {
    title: `${displayTitle}${anime.releaseYear ? ` (${anime.releaseYear})` : ""} — Reviews & Details`,
    description,
    alternates: {
      canonical: `/anime/${slug}`,
    },
    openGraph: {
      title: `${displayTitle} — cuteeanime`,
      description,
      images: [{ url: anime.coverImage, alt: displayTitle }],
    },
  };
}

async function AnimeDetailContent({ params }: AnimeDetailPageProps) {
  await connection();
  const { slug } = await params;
  const [anime, user] = await Promise.all([
    getCachedAnimeCore(slug),
    getCurrentUser(),
  ]);

  if (!anime) {
    notFound();
  }

  const genreIds = anime.genres.map((g) => g.genreId);

  const genreIdSet = new Set(genreIds);

  const [
    bookmark,
    userRating,
    ratingGroups,
    similarCandidates,
    userLists,
    initialReviewRows,
    reviewCount,
    initialMineRow,
    episodeCount,
    initialEpisodes,
  ] = await Promise.all([
    user
      ? prisma.bookmark.findUnique({
          where: {
            userId_animeId: { userId: user.id, animeId: anime.id },
          },
        })
      : Promise.resolve(null),
    user
      ? prisma.rating.findUnique({
          where: {
            userId_animeId: { userId: user.id, animeId: anime.id },
          },
          select: { score: true },
        })
      : Promise.resolve(null),
    prisma.rating.groupBy({
      by: ["score"],
      where: { animeId: anime.id },
      _count: { score: true },
    }),
    genreIds.length > 0
      ? prisma.anime.findMany({
          where: {
            id: { not: anime.id },
            mediaKind: anime.mediaKind,
            genres: { some: { genreId: { in: genreIds } } },
          },
          take: 20,
          orderBy: { ratingAvg: "desc" },
          include: { genres: { include: { genre: true } } },
        })
      : Promise.resolve([]),
    user
      ? prisma.customList.findMany({
          where: { userId: user.id },
          orderBy: { updatedAt: "desc" },
          include: {
            items: {
              where: { animeId: anime.id },
              select: { id: true },
            },
          },
        })
      : Promise.resolve([]),
    prisma.review.findMany({
      where: { animeId: anime.id },
      orderBy: [{ helpfulCount: "desc" }, { createdAt: "desc" }],
      take: 20,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            subscription: { select: { status: true } },
          },
        },
      },
    }),
    prisma.review.count({
      where: { animeId: anime.id },
    }),
    user
      ? prisma.review.findFirst({
          where: {
            animeId: anime.id,
            userId: user.id,
          },
          include: {
            votes: true,
          },
        })
      : null,
    prisma.episode.count({ where: { animeId: anime.id } }),
    prisma.episode.findMany({
      where: { animeId: anime.id },
      orderBy: { number: "asc" },
      take: 100,
      include: { _count: { select: { comments: true } } },
    }),
  ]);

  const initialVotes = user
    ? await prisma.reviewVote.findMany({
        where: {
          userId: user.id,
          reviewId: { in: initialReviewRows.map((review) => review.id) },
        },
        select: { reviewId: true },
      })
    : [];
  const votedReviewIds = new Set(initialVotes.map((vote) => vote.reviewId));

  const similarAnimes = similarCandidates
    .map((candidate) => {
      const overlap = candidate.genres.filter((g) =>
        genreIdSet.has(g.genreId),
      ).length;
      const studioBonus =
        anime.studio && candidate.studio === anime.studio ? 0.5 : 0;
      const score = overlap * 10 + studioBonus + candidate.ratingAvg * 0.1;
      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.candidate);

  const displayTitle = anime.titleEnglish || anime.title;

  const characters = Array.isArray(anime.characters)
    ? (anime.characters as Array<{
        name: string;
        role: string;
        image?: string | null;
        voiceActor?: {
          name: string;
          image?: string | null;
          language?: string;
        } | null;
      }>)
    : [];
  const staff = Array.isArray(anime.staff)
    ? (anime.staff as Array<{
        name: string;
        role: string;
        image?: string | null;
      }>)
    : [];
  const relations = Array.isArray(anime.relations)
    ? (anime.relations as Array<{
        relationType: string;
        title: string;
        format?: string;
        coverImage?: string | null;
      }>)
    : [];
  const tags = Array.isArray(anime.tags)
    ? (anime.tags as Array<{ name: string; rank?: number }>)
    : [];

  const youtubeIdMatch = anime.trailerUrl?.match(
    /(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
  );
  const youtubeEmbedUrl = youtubeIdMatch
    ? `https://www.youtube.com/embed/${youtubeIdMatch[1]}`
    : null;

  const isReadingMedia = ["MANGA", "MANHWA", "MANHUA"].includes(
    anime.mediaKind,
  );

  // JSON-LD Structured Data for Google Rich Snippets
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": isReadingMedia
      ? "Book"
      : anime.type === "MOVIE" || anime.mediaKind === "MOVIE"
        ? "Movie"
        : "TVSeries",
    name: displayTitle,
    alternateName: anime.titleJapanese || anime.title,
    description: anime.synopsis,
    image: anime.coverImage,
    ...(anime.episodes ? { numberOfEpisodes: anime.episodes } : {}),
    ...(anime.releaseYear ? { datePublished: String(anime.releaseYear) } : {}),
    genre: anime.genres.map((g) => g.genre.name),
    ...(anime.ratingAvg > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: anime.ratingAvg.toFixed(1),
            bestRating: "10",
            worstRating: "1",
            ratingCount: Math.max(anime.reviewCount, 1),
          },
        }
      : {}),
  };

  const formattedReviews = initialReviewRows.map((r) => ({
    id: r.id,
    rating: r.rating,
    title: r.title,
    content: r.content,
    hasSpoilers: r.hasSpoilers,
    helpfulCount: r.helpfulCount,
    hasVoted: votedReviewIds.has(r.id),
    createdAt: r.createdAt.toISOString(),
    user: {
      id: r.user.id,
      username: r.user.username,
      isSubscriber: r.user.subscription?.status === "ACTIVE",
    },
  }));

  const mineReview =
    initialMineRow && user
      ? {
          id: initialMineRow.id,
          rating: initialMineRow.rating,
          title: initialMineRow.title,
          content: initialMineRow.content,
          hasSpoilers: initialMineRow.hasSpoilers,
          helpfulCount: initialMineRow.helpfulCount,
          hasVoted: initialMineRow.votes.some(
            (vote) => vote.userId === user.id,
          ),
          createdAt: initialMineRow.createdAt.toISOString(),
          user: {
            id: user.id,
            username: user.username,
            isSubscriber: user.isSubscriber,
          },
        }
      : undefined;

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Compact Editorial Breadcrumb */}
      <nav className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3.5 font-mono text-xs text-muted sm:px-8">
        <div className="flex min-w-0 items-center gap-2">
          <Link href="/" className="hover:text-ink">
            Home
          </Link>
          <span>/</span>
          <Link href="/anime" className="hover:text-ink">
            Catalog
          </Link>
          <span>/</span>
          <span className="truncate text-ink">{displayTitle}</span>
        </div>
        <div className="hidden shrink-0 items-center gap-2 text-[11px] uppercase tracking-wider sm:flex">
          <span>{anime.type}</span>
          {anime.releaseYear ? (
            <>
              <span>·</span>
              <span>{anime.releaseYear}</span>
            </>
          ) : null}
          {anime.status ? (
            <>
              <span>·</span>
              <span>{anime.status.replace(/_/g, " ")}</span>
            </>
          ) : null}
        </div>
      </nav>

      <AnimeHero
        title={displayTitle}
        originalTitle={anime.title}
        japaneseTitle={anime.titleJapanese}
        synopsis={anime.synopsis}
        studio={anime.studio}
        relations={relations}
        coverImage={anime.coverImage}
        bannerImage={anime.bannerImage}
        type={anime.type}
        status={anime.status}
        season={anime.season}
        releaseYear={anime.releaseYear}
        rating={anime.ratingAvg}
        ratingCount={anime.ratingCount}
        aniListScore={anime.aniListScore}
        bookmarkCount={anime.bookmarkCount}
        trailerUrl={anime.trailerUrl}
        genres={anime.genres.map(({ genre }) => ({
          id: genre.id,
          slug: genre.slug,
          name: genre.name,
        }))}
        progress={bookmark?.episodesWatched ?? 0}
        totalUnits={isReadingMedia ? anime.chapters : anime.episodes}
        isReadingMedia={isReadingMedia}
        actionControls={
          <div className="grid gap-3 lg:grid-cols-2 [&>*:last-child]:lg:col-span-2">
            <QuickRatingControl
              animeId={anime.id}
              isLoggedIn={Boolean(user)}
              initialUserScore={userRating?.score ?? null}
              initialRatingAvg={anime.ratingAvg}
            />
            <BookmarkControl
              animeId={anime.id}
              isReadingMedia={isReadingMedia}
              totalUnits={isReadingMedia ? anime.chapters : anime.episodes}
              isLoggedIn={Boolean(user)}
              initialBookmark={
                bookmark
                  ? {
                      status: bookmark.status,
                      episodesWatched: bookmark.episodesWatched,
                      chaptersRead: bookmark.chaptersRead,
                      rewatchCount: bookmark.rewatchCount,
                      notes: bookmark.notes,
                    }
                  : null
              }
            />
            {user ? (
              <AddToListControl
                animeId={anime.id}
                initialLists={userLists.map((list) => ({
                  id: list.id,
                  title: list.title,
                  hasAnime: list.items.length > 0,
                }))}
              />
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface p-4 text-sm text-muted">
                <span>Save this title to your custom lists.</span>
                <Link
                  href="/login"
                  className="font-medium text-accent hover:underline"
                >
                  Sign in
                </Link>
              </div>
            )}
          </div>
        }
      />

      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <div className="pb-16">
            <AnimeDetailTabs
              unitLabel={isReadingMedia ? "Chapters" : "Episodes"}
              counts={{
                episodes: Math.max(episodeCount, anime.episodes ?? 0),
                cast: characters.length,
                community: reviewCount,
              }}
              episodes={
                <EpisodesTab
                  animeId={anime.id}
                  totalEpisodes={anime.episodes}
                  initialWatched={bookmark?.episodesWatched ?? 0}
                  isLoggedIn={Boolean(user)}
                  isAdmin={user?.role === "ADMIN"}
                  initialEpisodes={initialEpisodes.map((ep) => ({
                    id: ep.id,
                    number: ep.number,
                    title: ep.title,
                    synopsis: ep.synopsis,
                    thumbnail: ep.thumbnail,
                    status: ep.status,
                    airDate: ep.airDate ? ep.airDate.toISOString() : null,
                    commentCount: ep._count.comments,
                    comments: [],
                  }))}
                />
              }
              cast={
                <div className="space-y-8">
                  {characters.length === 0 ? (
                    <p className="border border-hairline bg-surface p-6 text-sm text-muted">
                      No character data yet. Re-import this title from /admin to
                      fetch characters & voice actors.
                    </p>
                  ) : (
                    <section>
                      <h2 className="mb-4 font-serif text-2xl font-semibold text-ink">
                        Characters & Voice Actors
                      </h2>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {characters.map((char, idx) => (
                          <div
                            key={`${char.name}-${idx}`}
                            className="flex items-center justify-between gap-2 border border-hairline bg-elevated p-2.5 text-xs"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              {char.image && (
                                <img
                                  src={char.image}
                                  alt={char.name}
                                  className="h-12 w-9 shrink-0 border border-hairline object-cover"
                                />
                              )}
                              <div className="min-w-0">
                                <p className="truncate font-medium text-ink">
                                  {char.name}
                                </p>
                                <p className="font-mono text-[10px] uppercase text-muted">
                                  {char.role}
                                </p>
                              </div>
                            </div>

                            {char.voiceActor && (
                              <div className="flex min-w-0 items-center gap-2 text-right">
                                <div className="min-w-0">
                                  <p className="truncate font-medium text-ink">
                                    {char.voiceActor.name}
                                  </p>
                                  <p className="font-mono text-[10px] text-muted">
                                    {char.voiceActor.language || "Japanese"}
                                  </p>
                                </div>
                                {char.voiceActor.image && (
                                  <img
                                    src={char.voiceActor.image}
                                    alt={char.voiceActor.name}
                                    className="h-12 w-9 shrink-0 border border-hairline object-cover"
                                  />
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {staff.length > 0 && (
                    <section className="border-t border-hairline pt-6">
                      <h2 className="mb-4 font-serif text-2xl font-semibold text-ink">
                        Key Staff
                      </h2>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {staff.map((person, idx) => (
                          <div
                            key={`${person.name}-${idx}`}
                            className="flex items-center gap-3 border border-hairline bg-surface p-2.5 text-xs"
                          >
                            {person.image && (
                              <img
                                src={person.image}
                                alt={person.name}
                                className="h-10 w-8 shrink-0 border border-hairline object-cover"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="truncate font-medium text-ink">
                                {person.name}
                              </p>
                              <p className="truncate font-mono text-[10px] text-muted">
                                {person.role}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              }
              community={
                <div className="space-y-8">
                  <AnimeRatingMatrix
                    ratingAvg={anime.ratingAvg}
                    aniListScore={anime.aniListScore}
                    buckets={ratingGroups.map((g) => ({
                      score: g.score,
                      count: g._count.score,
                    }))}
                  />
                  <ReviewSection
                    animeId={anime.id}
                    isLoggedIn={Boolean(user)}
                    currentUserId={user?.id}
                    initialReviews={formattedReviews}
                    initialMine={mineReview}
                    initialTotal={reviewCount}
                  />
                </div>
              }
              watchGuide={
                <div className="space-y-6">
                  {anime.watchOrderNote && (
                    <div className="border-l-2 border-accent bg-surface p-4">
                      <p className="font-mono text-[10px] uppercase tracking-widest text-accent">
                        Recommended Watch Order
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-ink">
                        {anime.watchOrderNote}
                      </p>
                    </div>
                  )}

                  {relations.length === 0 ? (
                    <p className="border border-hairline bg-surface p-6 text-sm text-muted">
                      No watch order entries recorded yet. Add them via /admin
                      or re-import from AniList.
                    </p>
                  ) : (
                    <section>
                      <h2 className="mb-4 font-serif text-2xl font-semibold text-ink">
                        Chronological Watch Order
                      </h2>
                      <div className="space-y-3">
                        {relations.map((rel, idx) => (
                          <Link
                            key={`${rel.title}-${idx}`}
                            href={`/anime?q=${encodeURIComponent(rel.title)}`}
                            className="flex items-center gap-4 border border-hairline bg-elevated p-3 transition-colors hover:border-ink"
                          >
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-ink bg-surface font-mono text-xs font-semibold text-ink">
                              {idx + 1}
                            </span>
                            {rel.coverImage && (
                              <img
                                src={rel.coverImage}
                                alt={rel.title}
                                className="h-16 w-12 shrink-0 border border-hairline object-cover"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="font-mono text-[10px] uppercase tracking-wider text-accent">
                                {rel.relationType} · {rel.format}
                              </p>
                              <p className="truncate font-serif text-base font-semibold text-ink">
                                {rel.title}
                              </p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              }
            />
          {similarAnimes.length > 0 && (
            <section className="mt-12 flex flex-col gap-4 border-t border-hairline pt-8">
              <h2 className="font-serif text-2xl font-semibold text-ink">
                More like this
              </h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {similarAnimes.map((sim) => (
                  <AnimeCard key={sim.id} anime={sim} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AnimeDetailPage({ params }: AnimeDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 font-mono text-xs text-muted">
          Loading anime details...
        </div>
      }
    >
      <AnimeDetailContent params={params} />
    </Suspense>
  );
}
