import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AdminClient } from "@/components/AdminClient";

export const metadata: Metadata = {
  title: "Admin Command Center",
  robots: { index: false, follow: false },
};

const ADMIN_PAGE_SIZE = 25;

async function AdminContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; tab?: string }>;
}) {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/");

  const params = await searchParams;
  const q = params.q?.trim() || "";
  const page = Math.max(1, Number(params.page || 1) || 1);
  const initialTab = params.tab || "overview";

  const where = q
    ? {
        OR: [
          { title: { contains: q, mode: "insensitive" as const } },
          { titleEnglish: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [
    totalCatalogCount,
    filteredEntries,
    animes,
    featuredAnimes,
    recentReviews,
    totalReviewsCount,
    recentEpisodeComments,
    pendingSubmissions,
    initialUsers,
    totalUsers,
    totalBookmarks,
    totalEpisodes,
  ] = await Promise.all([
    prisma.anime.count(),
    q ? prisma.anime.count({ where }) : prisma.anime.count(),
    prisma.anime.findMany({
      where,
      skip: (page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      orderBy: [{ featured: "desc" }, { popularity: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        slug: true,
        title: true,
        titleEnglish: true,
        titleJapanese: true,
        synopsis: true,
        coverImage: true,
        bannerImage: true,
        trailerUrl: true,
        studio: true,
        source: true,
        type: true,
        mediaKind: true,
        countryOfOrigin: true,
        status: true,
        episodes: true,
        chapters: true,
        releaseYear: true,
        featured: true,
        logoUrl: true,
        featuredImages: true,
        relations: true,
        editorialNote: true,
        watchOrderNote: true,
        pacingNote: true,
        reviewCount: true,
        bookmarkCount: true,
      },
    }),
    prisma.anime.findMany({
      where: { featured: true },
      select: {
        id: true,
        title: true,
        titleEnglish: true,
        coverImage: true,
        featured: true,
      },
    }),
    prisma.review.findMany({
      take: 30,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { username: true } },
        anime: { select: { title: true, titleEnglish: true } },
      },
    }),
    prisma.review.count(),
    prisma.episodeComment.findMany({
      take: 30,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { username: true } },
        episode: {
          select: {
            number: true,
            anime: { select: { slug: true, title: true, titleEnglish: true } },
          },
        },
      },
    }),
    prisma.submission.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      include: { user: { select: { username: true } } },
    }),
    prisma.user.findMany({
      take: 40,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        createdAt: true,
        subscription: { select: { status: true, planName: true } },
        _count: {
          select: { bookmarks: true, reviews: true, episodeComments: true },
        },
      },
    }),
    prisma.user.count(),
    prisma.bookmark.count(),
    prisma.episode.count(),
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredEntries / ADMIN_PAGE_SIZE));

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8">
      <div className="mb-6 rounded-2xl border border-hairline bg-surface/70 p-6 backdrop-blur-sm">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-accent">
          cuteeanime Command Center
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-ink sm:text-4xl">
          Catalog, Content &amp; Moderation
        </h1>
      </div>

      <AdminClient
        currentUserId={user.id}
        stats={{
          totalEntries: totalCatalogCount,
          totalUsers,
          totalBookmarks,
          totalReviews: totalReviewsCount,
          totalEpisodes,
        }}
        pagination={{ page, totalPages, query: q, initialTab }}
        initialFeatured={featuredAnimes}
        initialAnimes={animes}
        initialReviews={recentReviews.map((r) => ({
          id: r.id,
          title: r.title,
          rating: r.rating,
          username: r.user.username,
          animeTitle: r.anime.titleEnglish || r.anime.title,
        }))}
        initialEpisodeComments={recentEpisodeComments.map((c) => ({
          id: c.id,
          content: c.content,
          hasSpoilers: c.hasSpoilers,
          username: c.user.username,
          episodeNumber: c.episode.number,
          animeTitle: c.episode.anime.titleEnglish || c.episode.anime.title,
          animeSlug: c.episode.anime.slug,
        }))}
        initialUsers={initialUsers.map((u) => ({
          id: u.id,
          username: u.username,
          email: u.email,
          role: u.role,
          createdAt: u.createdAt.toISOString(),
          subscriptionStatus: u.subscription?.status ?? null,
          bookmarksCount: u._count.bookmarks,
          reviewsCount: u._count.reviews,
          commentsCount: u._count.episodeComments,
        }))}
        initialSubmissions={pendingSubmissions.map((s) => ({
          id: s.id,
          title: s.title,
          mediaKind: s.mediaKind,
          countryOfOrigin: s.countryOfOrigin,
          sourceUrl: s.sourceUrl,
          notes: s.notes,
          status: s.status,
          username: s.user.username,
        }))}
      />
    </div>
  );
}

export default function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; tab?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1440px] px-4 py-12 font-mono text-xs text-muted">
          Loading admin console...
        </div>
      }
    >
      <AdminContent searchParams={searchParams} />
    </Suspense>
  );
}
