import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowLeft, Calendar, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getCachedAnimeCore } from "@/lib/anime";
import {
  fetchEpisodeGalleryImages,
  isSyncOnCooldown,
  resolveAiringEpisodeCount,
} from "@/lib/episodes-sync";
import { EpisodePageClient } from "@/components/EpisodePageClient";
import { EpisodeGallery } from "@/components/EpisodeGallery";
import { EpisodeHeroMedia } from "@/components/EpisodeHeroMedia";

interface EpisodePageProps {
  params: Promise<{ slug: string; number: string }>;
}

export async function generateMetadata({
  params,
}: EpisodePageProps): Promise<Metadata> {
  const { slug, number } = await params;
  const anime = await getCachedAnimeCore(slug);
  if (!anime) return { title: "Episode Not Found" };
  const displayTitle = anime.titleEnglish || anime.title;
  return {
    title: `Episode ${number} — ${displayTitle}`,
    description: `Summary, details, and spoiler-safe discussion for ${displayTitle} Episode ${number}.`,
  };
}

async function EpisodeContent({ params }: EpisodePageProps) {
  await connection();
  const { slug, number } = await params;
  const epNum = Math.floor(Number(number));
  if (!Number.isInteger(epNum) || epNum < 1) {
    notFound();
  }

  const [anime, user] = await Promise.all([
    getCachedAnimeCore(slug),
    getCurrentUser(),
  ]);

  if (!anime) notFound();

  if (anime.episodes && epNum > anime.episodes && anime.status !== "AIRING") {
    notFound();
  }

  const episodeInclude = {
    comments: {
      orderBy: { createdAt: "desc" as const },
      take: 100,
      include: {
        user: { select: { username: true } },
        votes: user ? { where: { userId: user.id }, select: { id: true } } : false,
      },
    },
    reactions: {
      select: { emoji: true, userId: true },
    },
    ratings: user
      ? {
          where: { userId: user.id },
          select: { score: true },
        }
      : false,
    mvpVotes: {
      select: { characterName: true, userId: true },
    },
    notes: user
      ? {
          where: { userId: user.id },
          select: { content: true },
        }
      : false,
  };

  const [episode, bookmark, allEpisodes] = await Promise.all([
    prisma.episode.findUnique({
      where: { animeId_number: { animeId: anime.id, number: epNum } },
      include: episodeInclude,
    }),
    user
      ? prisma.bookmark.findUnique({
          where: { userId_animeId: { userId: user.id, animeId: anime.id } },
          select: { episodesWatched: true },
        })
      : Promise.resolve(null),
    prisma.episode.findMany({
      where: { animeId: anime.id },
      orderBy: { number: "asc" },
      take: 100,
      select: { number: true, title: true },
    }),
  ]);

  const isAnimeEpisodeMedia = !["MANGA", "MANHWA", "MANHUA"].includes(
    anime.mediaKind,
  );
  const needsDetailSync =
    isAnimeEpisodeMedia &&
    (!episode || !episode.thumbnail || !episode.synopsis) &&
    !isSyncOnCooldown(`ep:${anime.id}:${epNum}`);

  const reactionCounts: Record<string, number> = {};
  const userReactionSet = new Set<string>();
  for (const r of episode?.reactions ?? []) {
    reactionCounts[r.emoji] = (reactionCounts[r.emoji] ?? 0) + 1;
    if (user && r.userId === user.id) {
      userReactionSet.add(r.emoji);
    }
  }
  const mvpCounts: Record<string, number> = {};
  let userMvp: string | null = null;
  for (const v of episode?.mvpVotes ?? []) {
    mvpCounts[v.characterName] = (mvpCounts[v.characterName] ?? 0) + 1;
    if (user && v.userId === user.id) {
      userMvp = v.characterName;
    }
  }
  const userEpisodeScore =
    Array.isArray(episode?.ratings) && episode.ratings[0]
      ? episode.ratings[0].score
      : null;
  const userEpisodeNote =
    Array.isArray(episode?.notes) && episode.notes[0]
      ? episode.notes[0].content
      : "";
  const characters = Array.isArray(anime.characters)
    ? (anime.characters as Array<{
        name: string;
        role: string;
        image?: string | null;
      }>)
    : [];

  const displayTitle = anime.titleEnglish || anime.title;
  const epTitle = episode?.title || `Episode ${epNum}`;
  const epThumb = episode?.thumbnail || anime.bannerImage || anime.coverImage;
  const galleryImages = await fetchEpisodeGalleryImages({
    malId: anime.malId,
    episodeThumb: episode?.thumbnail ?? null,
    episodeImages: episode?.images,
    bannerImage: anime.bannerImage,
    coverImage: anime.coverImage,
    featuredImages: anime.featuredImages,
  });
  let effectiveTotal = anime.episodes;
  if (!effectiveTotal && anime.status === "AIRING") {
    effectiveTotal = await resolveAiringEpisodeCount({
      malId: anime.malId,
      title: anime.title,
    });
  }
  const maxEp = Math.max(
    effectiveTotal ?? 0,
    allEpisodes[allEpisodes.length - 1]?.number ?? 0,
    epNum,
  );
  const windowStart = Math.floor((epNum - 1) / 100) * 100 + 1;
  const windowEnd = Math.min(maxEp, windowStart + 99);
  const prevEp = epNum > 1 ? epNum - 1 : null;
  const nextEp = epNum < maxEp ? epNum + 1 : null;
  const watchedCount = bookmark?.episodesWatched ?? 0;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-8">
      {/* Breadcrumb */}
      <nav className="mb-6 flex flex-wrap items-center gap-2 font-mono text-xs text-muted">
        <Link href="/" className="hover:text-ink">
          Home
        </Link>
        <span>/</span>
        <Link href={`/anime/${anime.slug}`} className="hover:text-ink">
          {displayTitle}
        </Link>
        <span>/</span>
        <span className="text-ink">Episode {epNum}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        {/* Main Column */}
        <div className="space-y-6">
          {/* Episode Hero Still + Multi-Image Switcher */}
          <header className="overflow-hidden rounded-2xl border border-hairline bg-elevated shadow-lg">
            <EpisodeHeroMedia
              images={galleryImages.length > 0 ? galleryImages : [epThumb]}
              alt={`${displayTitle} Episode ${epNum}: ${epTitle}`}
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-accent px-3 py-0.5 font-mono text-xs font-bold text-accent-ink">
                    EPISODE {epNum}
                  </span>
                  {episode?.status && (
                    <span className="rounded-full border border-white/20 bg-black/60 px-2.5 py-0.5 font-mono text-[10px] uppercase text-white backdrop-blur-sm">
                      {episode.status}
                    </span>
                  )}
                  {episode?.isFiller && (
                    <span className="rounded-full bg-warning/90 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-black">
                      Filler
                    </span>
                  )}
                  {episode?.isRecap && (
                    <span className="rounded-full bg-info/90 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-black">
                      Recap
                    </span>
                  )}
                </div>
                <h1 className="font-serif text-2xl font-bold text-ink sm:text-3xl">
                  {epTitle}
                </h1>
              </div>
            </EpisodeHeroMedia>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-4 py-3 text-xs text-muted sm:px-6">
              <div className="flex flex-wrap items-center gap-4 font-mono text-[11px]">
                {episode?.airDate && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-accent" />
                    {new Date(episode.airDate).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                      timeZone: "UTC",
                    })}
                  </span>
                )}
                {anime.duration && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-accent" />
                    {anime.duration} min
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {prevEp ? (
                  <Link
                    href={`/anime/${anime.slug}/episode/${prevEp}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface px-3 py-1.5 font-mono text-xs font-medium text-ink transition-colors hover:border-ink"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Ep {prevEp}
                  </Link>
                ) : null}
                {nextEp ? (
                  <Link
                    href={`/anime/${anime.slug}/episode/${nextEp}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 font-mono text-xs font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
                  >
                    Ep {nextEp}
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                ) : null}
              </div>
            </div>
          </header>

          <EpisodePageClient
            animeId={anime.id}
            animeSlug={anime.slug}
            episodeId={episode?.id ?? null}
            episodeNumber={epNum}
            needsDetailSync={needsDetailSync}
            totalEpisodes={anime.episodes}
            nextEpisodeNumber={nextEp}
            prevEpisodeNumber={prevEp}
            synopsis={episode?.synopsis ?? null}
            initialWatched={bookmark?.episodesWatched ?? 0}
            initialEpisodeRatingAvg={episode?.ratingAvg ?? 0}
            initialEpisodeRatingCount={episode?.ratingCount ?? 0}
            initialUserEpisodeScore={userEpisodeScore}
            initialReactionCounts={reactionCounts}
            initialUserReactions={Array.from(userReactionSet)}
            characters={characters}
            initialMvpCounts={mvpCounts}
            initialUserMvp={userMvp}
            initialNote={userEpisodeNote}
            isLoggedIn={Boolean(user)}
            initialComments={(episode?.comments ?? []).map((c) => ({
              id: c.id,
              parentId: c.parentId,
              content: c.content,
              timestamp: c.timestamp,
              hasSpoilers: c.hasSpoilers,
              helpfulCount: c.helpfulCount,
              hasVoted: Array.isArray(c.votes) && c.votes.length > 0,
              createdAt: c.createdAt.toISOString(),
              username: c.user.username,
            }))}
          />

          <EpisodeGallery
            images={galleryImages}
            title={`${displayTitle} Episode ${epNum}`}
            animeId={anime.id}
            episodeId={episode?.id ?? null}
            episodeNumber={epNum}
            isAdmin={user?.role === "ADMIN"}
          />
        </div>

        {/* Right Sidebar: Back to Series + Quick Episode Switcher */}
        <aside className="space-y-5 lg:sticky lg:top-20">
          <Link
            href={`/anime/${anime.slug}`}
            className="flex items-center gap-3 rounded-2xl border border-hairline bg-elevated p-3.5 transition-all hover:border-accent"
          >
            <div className="relative h-20 w-14 shrink-0 overflow-hidden rounded-lg border border-hairline bg-surface">
              <Image
                src={anime.coverImage}
                alt={displayTitle}
                fill
                sizes="56px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-accent">
                <ArrowLeft className="h-3 w-3" />
                Back to series
              </p>
              <p className="mt-0.5 line-clamp-2 font-serif text-sm font-semibold text-ink">
                {displayTitle}
              </p>
            </div>
          </Link>

          <div className="rounded-2xl border border-hairline bg-elevated p-4">
            <h2 className="mb-3 border-b border-hairline pb-2 font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">
              Jump to Episode
            </h2>
            <div className="grid max-h-80 grid-cols-5 gap-1.5 overflow-y-auto pr-1">
              {Array.from(
                { length: Math.max(1, windowEnd - windowStart + 1) },
                (_, i) => windowStart + i,
              ).map((n) => {
                const isCurrent = n === epNum;
                const isTileWatched = n <= watchedCount;
                return (
                  <Link
                    key={n}
                    href={`/anime/${anime.slug}/episode/${n}`}
                    className={`flex h-9 items-center justify-center rounded-lg border font-mono text-xs font-semibold tabular-nums transition-colors ${
                      isCurrent
                        ? "border-accent bg-accent text-accent-ink shadow-sm"
                        : isTileWatched
                          ? "border-success/50 bg-success/20 text-success hover:bg-success/30"
                          : "border-hairline bg-surface text-muted hover:border-ink/40 hover:text-ink"
                    }`}
                  >
                    {n}
                  </Link>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function EpisodePage(props: EpisodePageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1440px] px-4 py-12 font-mono text-xs text-muted sm:px-8">
          Loading episode details...
        </div>
      }
    >
      <EpisodeContent params={props.params} />
    </Suspense>
  );
}
