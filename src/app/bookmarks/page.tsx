import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { BookmarksClient } from "@/components/BookmarksClient";

export const metadata: Metadata = {
  title: "My Bookmarks",
  robots: { index: false, follow: false },
};

async function BookmarksContent() {
  await connection();
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const bookmarks = await prisma.bookmark.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      anime: {
        select: {
          id: true,
          slug: true,
          title: true,
          titleEnglish: true,
          coverImage: true,
          episodes: true,
          chapters: true,
          type: true,
          mediaKind: true,
          countryOfOrigin: true,
          releaseYear: true,
        },
      },
    },
  });

  const formatted = bookmarks.map((b) => ({
    id: b.id,
    animeId: b.animeId,
    status: b.status,
    episodesWatched: b.episodesWatched,
    chaptersRead: b.chaptersRead,
    rewatchCount: b.rewatchCount,
    finishedAt: b.finishedAt ? b.finishedAt.toISOString() : null,
    anime: b.anime,
  }));

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8">
      <BookmarksClient initialBookmarks={formatted} username={user.username} />
    </div>
  );
}

export default function BookmarksPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 font-mono text-xs text-muted">
          Loading bookmarks...
        </div>
      }
    >
      <BookmarksContent />
    </Suspense>
  );
}
