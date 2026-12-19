import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AnimeCard } from "@/components/AnimeCard";
import { CompactTrackingBar } from "@/components/CompactTrackingBar";
import { ReviewSection } from "@/components/ReviewSection";
import { CategoryRatingBreakdown } from "@/components/CategoryRatingBreakdown";
import { AnimeDetailTabs } from "@/components/AnimeDetailTabs";
import { AnimeRatingMatrix } from "@/components/AnimeRatingMatrix";
import { EpisodesTab } from "@/components/EpisodesTab";
import { AnimeHero } from "@/components/AnimeHero";
import { ANIME_CARD_SELECT, getCachedAnimeCore } from "@/lib/anime";
import {
  fetchNextAiringEpisode,
  isSyncOnCooldown,
  resolveAiringEpisodeCount,
} from "@/lib/episodes-sync";
import { AiringCountdownBanner } from "@/components/AiringCountdownBanner";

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

function SectionSkeleton({ label }: { label: string }) {
  return (
    <div className="space-y-3 rounded-xl border border-hairline bg-surface/50 p-5">
      <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
        Loading {label}...
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="h-24 animate-pulse rounded-xl bg-elevated/80" />
        <div className="h-24 animate-pulse rounded-xl bg-elevated/80" />
      </div>
    </div>
  );
}

async function EpisodesSection({
  animeId,
  animeSlug,
  mediaKind,
  effectiveTotalEpisodes,
  initialWatched,
  isLoggedIn,
  isAdmin,
}: {
  animeId: string;
  animeSlug: string;
  mediaKind: string;
  effectiveTotalEpisodes: number | null;
  initialWatched: number;
  isLoggedIn: boolean;
  isAdmin: boolean;
}) {
  const initialEpisodes = await prisma.episode.findMany({
    where: {
      animeId,
      number: { gte: 1, lte: 100 },
    },
    orderBy: { number: "asc" },
    include: { _count: { select: { comments: true } } },
  });

  const isAnimeEpisodeMedia = !["MANGA", "MANHWA", "MANHUA"].includes(mediaKind);
  const needsEpisodeSync =
    isAnimeEpisodeMedia &&
    !isSyncOnCooldown(`anime:${animeId}:p:1`) &&
    (initialEpisodes.length === 0 ||
      initialEpisodes.some(
        (ep) => !ep.thumbnail && ep.title === `Episode ${ep.number}`,
      ));

  return (
    <EpisodesTab
      animeId={animeId}
      animeSlug={animeSlug}
      totalEpisodes={effectiveTotalEpisodes}
      needsInitialSync={needsEpisodeSync}
      initialWatched={initialWatched}
      isLoggedIn={isLoggedIn}
      isAdmin={isAdmin}
      initialEpisodes={initialEpisodes.map((ep) => ({
        id: ep.id,
        number: ep.number,
        title: ep.title,
        synopsis: ep.synopsis,
        thumbnail: ep.thumbnail,
        status: ep.status,
        airDate: ep.airDate ? ep.airDate.toISOString() : null,
        isFiller: ep.isFiller,
        isRecap: ep.isRecap,
        ratingAvg: ep.ratingAvg,
        ratingCount: ep.ratingCount,
        commentCount: ep._count.comments,
        comments: [],
      }))}
    />
  );
}

async function CommunitySection({
  animeId,
  ratingAvg,
  aniListScore,
  user,
  userRating,
}: {
  animeId: string;
  ratingAvg: number;
  aniListScore: number | null;
  user: Awaited<ReturnType<typeof getCurrentUser>>;
  userRating: {
    score: number;
    story: number | null;
    animation: number | null;
    soundtrack: number | null;
    characters: number | null;
  } | null;
}) {
  const [categoryAgg, ratingGroups, initialReviewRows, reviewCount, initialMineRow] =
    await Promise.all([
      prisma.rating.aggregate({
        where: { animeId },
        _avg: {
          story: true,
          animation: true,
          soundtrack: true,
          characters: true,
        },
      }),
      prisma.rating.groupBy({
        by: ["score"],
        where: { animeId },
        _count: { score: true },
      }),
      prisma.review.findMany({
        where: { animeId },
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
      prisma.review.count({ where: { animeId } }),
      user
        ? prisma.review.findFirst({
            where: { animeId, userId: user.id },
            include: { votes: true },
          })
        : Promise.resolve(null),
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
          hasVoted: initialMineRow.votes.some((vote) => vote.userId === user.id),
          createdAt: initialMineRow.createdAt.toISOString(),
          user: {
            id: user.id,
            username: user.username,
            isSubscriber: user.isSubscriber,
          },
        }
      : undefined;

  return (
    <div className="space-y-8">
      <AnimeRatingMatrix
        ratingAvg={ratingAvg}
        aniListScore={aniListScore}
        buckets={ratingGroups.map((g) => ({
          score: g.score,
          count: g._count.score,
        }))}
      />
      <CategoryRatingBreakdown
        animeId={animeId}
        isLoggedIn={Boolean(user)}
        initialAverages={{
          story: categoryAgg._avg.story
            ? Math.round(categoryAgg._avg.story * 10) / 10
            : null,
          animation: categoryAgg._avg.animation
            ? Math.round(categoryAgg._avg.animation * 10) / 10
            : null,
          soundtrack: categoryAgg._avg.soundtrack
            ? Math.round(categoryAgg._avg.soundtrack * 10) / 10
            : null,
          characters: categoryAgg._avg.characters
            ? Math.round(categoryAgg._avg.characters * 10) / 10
            : null,
        }}
        initialUserCategories={{
          story: userRating?.story ?? null,
          animation: userRating?.animation ?? null,
          soundtrack: userRating?.soundtrack ?? null,
          characters: userRating?.characters ?? null,
        }}
      />
      <ReviewSection
        animeId={animeId}
        isLoggedIn={Boolean(user)}
        currentUserId={user?.id}
        initialReviews={formattedReviews}
        initialMine={mineReview}
        initialTotal={reviewCount}
      />
    </div>
  );
}

async function WatchOrderSection({
  watchOrderNote,
  pacingNote,
  relations,
}: {
  watchOrderNote: string | null;
  pacingNote: string | null;
  relations: Array<{
    relationType: string;
    title: string;
    format?: string;
    coverImage?: string | null;
  }>;
}) {
  const relationTitles = relations.map((r) => r.title).filter(Boolean);
  const matchedRelationAnimes =
    relationTitles.length > 0
      ? await prisma.anime.findMany({
          where: { title: { in: relationTitles } },
          select: { slug: true, title: true },
        })
      : [];
  const relationSlugByTitle = new Map(
    matchedRelationAnimes.map((a) => [a.title, a.slug]),
  );

  return (
    <div className="space-y-6">
      {watchOrderNote && (
        <div className="rounded-xl border border-l-4 border-hairline border-l-accent bg-surface p-4">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-accent">
            Recommended Watch Order
          </p>
          <p className="mt-1 text-sm leading-relaxed text-ink">{watchOrderNote}</p>
        </div>
      )}

      {pacingNote && (
        <div className="rounded-xl border border-hairline bg-elevated p-4">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">
            Pacing &amp; Filler Guide
          </p>
          <p className="mt-1 text-sm leading-relaxed text-ink/90">{pacingNote}</p>
        </div>
      )}

      {relations.length === 0 ? (
        <p className="rounded-xl border border-hairline bg-surface p-6 text-sm text-muted">
          No watch order entries recorded yet. Add them via /admin or re-import from AniList.
        </p>
      ) : (
        <section>
          <h2 className="mb-4 font-serif text-2xl font-semibold text-ink">
            Chronological Watch Order
          </h2>
          <div className="space-y-3">
            {relations.map((rel, idx) => {
              const matchedSlug = relationSlugByTitle.get(rel.title);
              return (
                <Link
                  key={`${rel.title}-${idx}`}
                  href={
                    matchedSlug
                      ? `/anime/${matchedSlug}`
                      : `/anime?q=${encodeURIComponent(rel.title)}`
                  }
                  className="flex items-center gap-4 rounded-xl border border-hairline bg-elevated p-3 transition-all hover:border-accent hover:shadow-md"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface font-mono text-xs font-semibold text-ink">
                    {idx + 1}
                  </span>
                  {rel.coverImage && (
                    <img
                      src={rel.coverImage}
                      alt={rel.title}
                      loading="lazy"
                      decoding="async"
                      className="h-16 w-12 shrink-0 rounded-lg border border-hairline object-cover"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                      {rel.relationType} · {rel.format}
                    </p>
                    <p className="truncate font-serif text-base font-semibold text-ink">
                      {rel.title}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

async function SimilarAnimesSection({
  animeId,
  mediaKind,
  studio,
  genreIds,
  isLoggedIn,
}: {
  animeId: string;
  mediaKind: string;
  studio: string | null;
  genreIds: string[];
  isLoggedIn: boolean;
}) {
  if (genreIds.length === 0) return null;
  const genreIdSet = new Set(genreIds);
  const similarCandidates = await prisma.anime.findMany({
    where: {
      id: { not: animeId },
      mediaKind: mediaKind as never,
      genres: { some: { genreId: { in: genreIds } } },
    },
    take: 20,
    orderBy: { ratingAvg: "desc" },
    select: {
      ...ANIME_CARD_SELECT,
      genres: {
        select: {
          genreId: true,
          genre: { select: { name: true, slug: true } },
        },
      },
    },
  });

  const similarAnimes = similarCandidates
    .map((candidate) => {
      const overlap = candidate.genres.filter((g) =>
        genreIdSet.has(g.genreId),
      ).length;
      const studioBonus = studio && candidate.studio === studio ? 0.5 : 0;
      const score = overlap * 10 + studioBonus + candidate.ratingAvg * 0.1;
      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.candidate);

  if (similarAnimes.length === 0) return null;

  return (
    <section className="mt-12 flex flex-col gap-4 border-t border-hairline pt-8">
      <h2 className="font-serif text-2xl font-semibold text-ink">
        Recommended for you
      </h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {similarAnimes.map((sim) => (
          <AnimeCard key={sim.id} anime={sim} isLoggedIn={isLoggedIn} />
        ))}
      </div>
    </section>
  );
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

  const [bookmark, userRating, userLists, episodeCount] = await Promise.all([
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
          select: {
            score: true,
            story: true,
            animation: true,
            soundtrack: true,
            characters: true,
          },
        })
      : Promise.resolve(null),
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
    prisma.episode.count({ where: { animeId: anime.id } }),
  ]);

  const isAnimeEpisodeMedia = !["MANGA", "MANHWA", "MANHUA"].includes(
    anime.mediaKind,
  );

  let effectiveTotalEpisodes = anime.episodes;
  let nextAiring: { episode: number; airingAt: number } | null = null;
  if (isAnimeEpisodeMedia && anime.status === "AIRING") {
    const [airedCount, airingInfo] = await Promise.all([
      !effectiveTotalEpisodes
        ? resolveAiringEpisodeCount({
            malId: anime.malId,
            title: anime.title,
          })
        : Promise.resolve(null),
      fetchNextAiringEpisode({
        malId: anime.malId,
        title: anime.title,
      }),
    ]);
    if (airedCount) {
      effectiveTotalEpisodes = airedCount;
    }
    nextAiring = airingInfo;
  }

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
        logoUrl={anime.logoUrl}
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
        progress={
          isReadingMedia
            ? (bookmark?.chaptersRead ?? 0)
            : (bookmark?.episodesWatched ?? 0)
        }
        totalUnits={isReadingMedia ? anime.chapters : effectiveTotalEpisodes}
        isReadingMedia={isReadingMedia}
        actionControls={
          <CompactTrackingBar
            animeId={anime.id}
            isLoggedIn={Boolean(user)}
            isReadingMedia={isReadingMedia}
            totalUnits={isReadingMedia ? anime.chapters : effectiveTotalEpisodes}
            initialUserScore={userRating?.score ?? null}
            initialRatingAvg={anime.ratingAvg}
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
            initialLists={userLists.map((list) => ({
              id: list.id,
              title: list.title,
              hasAnime: list.items.length > 0,
            }))}
          />
        }
        sidebarDetails={
          <>
            <div className="rounded-2xl bg-surface/40 p-4">
              <h2 className="mb-3 border-b border-hairline pb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                Series Details
              </h2>
              <dl className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted">Format</dt>
                  <dd className="font-mono font-semibold text-ink">{anime.type}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted">{isReadingMedia ? "Chapters" : "Episodes"}</dt>
                  <dd className="font-mono font-semibold text-ink">
                    {isReadingMedia ? (anime.chapters ?? "—") : (anime.episodes ?? "—")}
                  </dd>
                </div>
                {isReadingMedia && anime.volumes ? (
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted">Volumes</dt>
                    <dd className="font-mono font-semibold text-ink">{anime.volumes}</dd>
                  </div>
                ) : null}
                {anime.duration ? (
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted">Duration</dt>
                    <dd className="font-mono font-semibold text-ink">
                      {anime.duration} min per ep
                    </dd>
                  </div>
                ) : null}
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted">Status</dt>
                  <dd className="font-mono font-semibold text-ink">
                    {anime.status ? anime.status.replace(/_/g, " ") : "—"}
                  </dd>
                </div>
                {(anime.season || anime.releaseYear) && (
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted">Season</dt>
                    <dd className="font-mono font-semibold text-ink">
                      {[anime.season, anime.releaseYear].filter(Boolean).join(" ")}
                    </dd>
                  </div>
                )}
                {anime.studio && (
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted">Studio</dt>
                    <dd className="truncate font-mono font-semibold text-ink">{anime.studio}</dd>
                  </div>
                )}
                {anime.source && (
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted">Source</dt>
                    <dd className="font-mono font-semibold text-ink">
                      {anime.source.replace(/_/g, " ")}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted">Community Score</dt>
                  <dd className="font-mono font-semibold text-ink">
                    {anime.ratingAvg > 0 ? `${anime.ratingAvg.toFixed(1)} / 10` : "Unrated"}
                  </dd>
                </div>
                {anime.aniListScore !== null && (
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted">AniList Score</dt>
                    <dd className="font-mono font-semibold text-ink">
                      {anime.aniListScore}%
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted">Tracking</dt>
                  <dd className="font-mono font-semibold text-ink">
                    {anime.bookmarkCount.toLocaleString()}
                  </dd>
                </div>
              </dl>
            </div>

            {(anime.title !== displayTitle || anime.titleJapanese) && (
              <div className="rounded-2xl bg-surface/40 p-4">
                <h2 className="mb-2.5 border-b border-hairline pb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                  Alternative Titles
                </h2>
                <div className="space-y-1.5 text-xs">
                  {anime.title !== displayTitle && (
                    <p className="text-ink">{anime.title}</p>
                  )}
                  {anime.titleJapanese && (
                    <p className="font-mono text-[11px] text-muted">
                      {anime.titleJapanese}
                    </p>
                  )}
                </div>
              </div>
            )}

            {anime.editorialNote && (
              <div className="rounded-2xl border-l-4 border-l-accent bg-surface/40 p-4">
                <h2 className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                  Editorial Note
                </h2>
                <p className="text-xs leading-relaxed text-ink/90">
                  {anime.editorialNote}
                </p>
              </div>
            )}

            {tags.length > 0 && (
              <div className="rounded-2xl bg-surface/40 p-4">
                <h2 className="mb-3 border-b border-hairline pb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                  Tags
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {tags.slice(0, 12).map((tag) => (
                    <span
                      key={tag.name}
                      className="rounded-full border border-hairline bg-surface px-2.5 py-0.5 font-mono text-[11px] text-ink"
                    >
                      {tag.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        }
        mainContent={
          <div>
            {nextAiring && (
              <AiringCountdownBanner
                episode={nextAiring.episode}
                airingAt={nextAiring.airingAt}
              />
            )}
            <AnimeDetailTabs
              unitLabel={isReadingMedia ? "Chapters" : "Episodes"}
              counts={{
                episodes: Math.max(
                  episodeCount,
                  effectiveTotalEpisodes ?? 0,
                ),
                cast: characters.length,
                community: anime.reviewCount,
              }}
              episodes={
                <Suspense fallback={<SectionSkeleton label="episodes" />}>
                  <EpisodesSection
                    animeId={anime.id}
                    animeSlug={anime.slug}
                    mediaKind={anime.mediaKind}
                    effectiveTotalEpisodes={effectiveTotalEpisodes}
                    initialWatched={
                      isReadingMedia
                        ? (bookmark?.chaptersRead ?? 0)
                        : (bookmark?.episodesWatched ?? 0)
                    }
                    isLoggedIn={Boolean(user)}
                    isAdmin={user?.role === "ADMIN"}
                  />
                </Suspense>
              }
              cast={
                <div className="space-y-8">
                  {characters.length === 0 ? (
                    <p className="rounded-xl border border-hairline bg-surface p-6 text-sm text-muted">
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
                            className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-elevated p-3 text-xs transition-colors hover:border-ink/40"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              {char.image && (
                                <img
                                  src={char.image}
                                  alt={char.name}
                                  loading="lazy"
                                  decoding="async"
                                  className="h-14 w-10 shrink-0 rounded-lg border border-hairline object-cover"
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
                              <div className="flex min-w-0 items-center gap-3 text-right">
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
                                    loading="lazy"
                                    decoding="async"
                                    className="h-14 w-10 shrink-0 rounded-lg border border-hairline object-cover"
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
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {staff.map((person, idx) => (
                          <div
                            key={`${person.name}-${idx}`}
                            className="flex items-center gap-3 rounded-xl border border-hairline bg-surface p-3 text-xs"
                          >
                            {person.image && (
                              <img
                                src={person.image}
                                alt={person.name}
                                loading="lazy"
                                decoding="async"
                                className="h-12 w-9 shrink-0 rounded-lg border border-hairline object-cover"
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
                <Suspense fallback={<SectionSkeleton label="community reviews" />}>
                  <CommunitySection
                    animeId={anime.id}
                    ratingAvg={anime.ratingAvg}
                    aniListScore={anime.aniListScore}
                    user={user}
                    userRating={userRating}
                  />
                </Suspense>
              }
              watchGuide={
                <Suspense fallback={<SectionSkeleton label="watch order" />}>
                  <WatchOrderSection
                    watchOrderNote={anime.watchOrderNote}
                    pacingNote={anime.pacingNote}
                    relations={relations}
                  />
                </Suspense>
              }
            />

            <Suspense fallback={<SectionSkeleton label="recommendations" />}>
              <SimilarAnimesSection
                animeId={anime.id}
                mediaKind={anime.mediaKind}
                studio={anime.studio}
                genreIds={genreIds}
                isLoggedIn={Boolean(user)}
              />
            </Suspense>
          </div>
        }
      />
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
