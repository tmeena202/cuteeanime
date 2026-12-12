import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Crown, Star } from "lucide-react";
import { prisma } from "@/lib/prisma";

interface ProfilePageProps {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({
  params,
}: ProfilePageProps): Promise<Metadata> {
  const { username } = await params;
  return {
    title: `@${username} — Profile & Reviews`,
    description: `View @${username}'s anime watchlist stats, curated lists, and reviews on cuteeanime.`,
  };
}

async function ProfileContent({ params }: ProfilePageProps) {
  await connection();
  const { username } = await params;

  const profileUser = await prisma.user.findUnique({
    where: { username: username.toLowerCase() },
    include: {
      subscription: { select: { status: true } },
      bookmarks: {
        select: { status: true, episodesWatched: true },
      },
      customLists: {
        where: { isPublic: true },
        orderBy: { updatedAt: "desc" },
        include: { _count: { select: { items: true } } },
      },
      reviews: {
        orderBy: { createdAt: "desc" },
        take: 10,
        include: {
          anime: { select: { slug: true, title: true, titleEnglish: true } },
        },
      },
    },
  });

  if (!profileUser) {
    notFound();
  }

  const isSupporter = profileUser.subscription?.status === "ACTIVE";
  const totalBookmarked = profileUser.bookmarks.length;
  const completedCount = profileUser.bookmarks.filter(
    (b) => b.status === "COMPLETED"
  ).length;
  const totalEpisodes = profileUser.bookmarks.reduce(
    (sum, b) => sum + b.episodesWatched,
    0
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-10">
      {/* Header */}
      <div className="border-b border-hairline pb-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-serif text-3xl font-semibold text-ink sm:text-4xl">
            @{profileUser.username}
          </h1>
          {isSupporter && (
            <span className="inline-flex items-center gap-1 border border-accent px-2 py-0.5 font-mono text-[11px] uppercase text-accent">
              <Crown className="h-3 w-3" />
              Supporter
            </span>
          )}
        </div>
        {profileUser.bio && (
          <p className="mt-2 max-w-2xl text-sm text-muted">{profileUser.bio}</p>
        )}
        <p className="mt-2 font-mono text-xs text-muted">
          Joined{" "}
          {new Date(profileUser.createdAt).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
            timeZone: "UTC",
          })}
        </p>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="border border-hairline bg-elevated p-4">
          <p className="font-mono text-[11px] uppercase text-muted">Bookmarked</p>
          <p className="mt-1 font-serif text-2xl font-semibold text-ink">
            {totalBookmarked}
          </p>
        </div>
        <div className="border border-hairline bg-elevated p-4">
          <p className="font-mono text-[11px] uppercase text-muted">Completed</p>
          <p className="mt-1 font-serif text-2xl font-semibold text-ink">
            {completedCount}
          </p>
        </div>
        <div className="border border-hairline bg-elevated p-4">
          <p className="font-mono text-[11px] uppercase text-muted">Episodes</p>
          <p className="mt-1 font-serif text-2xl font-semibold text-ink">
            {totalEpisodes}
          </p>
        </div>
        <div className="border border-hairline bg-elevated p-4">
          <p className="font-mono text-[11px] uppercase text-muted">Reviews</p>
          <p className="mt-1 font-serif text-2xl font-semibold text-ink">
            {profileUser.reviews.length}
          </p>
        </div>
      </div>

      {/* Public Lists */}
      {profileUser.customLists.length > 0 && (
        <section>
          <h2 className="mb-4 font-serif text-2xl font-semibold text-ink">
            Curated Lists
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {profileUser.customLists.map((list) => (
              <Link
                key={list.id}
                href={`/lists/${list.id}`}
                className="border border-hairline bg-elevated p-4 transition-colors hover:border-ink"
              >
                <p className="font-mono text-[11px] text-muted">
                  {list._count.items} titles
                </p>
                <h3 className="mt-1 font-serif text-lg font-semibold text-ink">
                  {list.title}
                </h3>
                {list.description && (
                  <p className="mt-1 line-clamp-2 text-xs text-muted">
                    {list.description}
                  </p>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Published Reviews */}
      <section>
        <h2 className="mb-4 font-serif text-2xl font-semibold text-ink">
          Published Reviews ({profileUser.reviews.length})
        </h2>
        {profileUser.reviews.length === 0 ? (
          <p className="border border-hairline bg-surface p-6 text-sm text-muted">
            No reviews published yet.
          </p>
        ) : (
          <div className="space-y-4">
            {profileUser.reviews.map((review) => (
              <article
                key={review.id}
                className="border border-hairline bg-elevated p-5"
              >
                <div className="flex items-center justify-between font-mono text-xs text-muted">
                  <Link
                    href={`/anime/${review.anime.slug}`}
                    className="font-semibold text-accent hover:underline"
                  >
                    {review.anime.titleEnglish || review.anime.title}
                  </Link>
                  <span className="inline-flex items-center gap-1 font-semibold text-ink">
                    <Star className="h-3.5 w-3.5 fill-accent text-accent" />
                    {review.rating}/10
                  </span>
                </div>
                <h3 className="mt-2 font-serif text-lg font-semibold text-ink">
                  {review.title}
                </h3>
                <p className="mt-1.5 line-clamp-3 text-sm text-muted">
                  {review.hasSpoilers
                    ? "Contains spoilers — view on the anime detail page."
                    : review.content}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function ProfilePage({ params }: ProfilePageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12 font-mono text-xs text-muted">
          Loading profile...
        </div>
      }
    >
      <ProfileContent params={params} />
    </Suspense>
  );
}
