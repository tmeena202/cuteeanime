import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowRight, BookOpen, Crown, Star, ThumbsUp } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AnimeCard } from "@/components/AnimeCard";
import { AdSlot } from "@/components/AdSlot";
import { ContinueWatchingStrip } from "@/components/ContinueWatchingStrip";
import { FeaturedShowcase } from "@/components/FeaturedShowcase";

async function HomeAdBanner({ isSubscriber }: { isSubscriber?: boolean }) {
  return (
    <AdSlot slotId="home-top" format="horizontal" isSubscriber={isSubscriber} />
  );
}

async function HomeContent() {
  await connection();
  const user = await getCurrentUser();

  const [
    watchingItems,
    featuredAnimes,
    topAnime,
    airingAnime,
    hiddenGems,
    newlyAdded,
    curatedLists,
    genres,
    helpfulReviews,
  ] = await Promise.all([
    user
      ? prisma.bookmark.findMany({
          where: {
            userId: user.id,
            status: "WATCHING",
            anime: { mediaKind: { in: ["ANIME", "DONGHUA"] } },
          },
          take: 4,
          orderBy: { updatedAt: "desc" },
          include: {
            anime: {
              select: {
                slug: true,
                title: true,
                titleEnglish: true,
                episodes: true,
                chapters: true,
                mediaKind: true,
              },
            },
          },
        })
      : Promise.resolve([]),
    prisma.anime.findMany({
      where: {
        featured: true,
        mediaKind: { in: ["ANIME", "DONGHUA"] },
      },
      take: 5,
      orderBy: { ratingAvg: "desc" },
      include: { genres: { include: { genre: true } } },
    }),
    prisma.anime.findMany({
      where: { mediaKind: { in: ["ANIME", "DONGHUA"] } },
      take: 10,
      orderBy: [{ popularity: "desc" }, { rankScore: "desc" }],
      include: { genres: { include: { genre: true } } },
    }),
    prisma.anime.findMany({
      where: {
        status: "AIRING",
        mediaKind: { in: ["ANIME", "DONGHUA"] },
      },
      take: 5,
      orderBy: { ratingAvg: "desc" },
      include: { genres: { include: { genre: true } } },
    }),
    prisma.anime.findMany({
      where: {
        mediaKind: { in: ["ANIME", "DONGHUA"] },
        ratingAvg: { gte: 7.5 },
        popularity: { lt: 5000 },
      },
      take: 10,
      orderBy: [{ rankScore: "desc" }, { popularity: "asc" }],
      include: { genres: { include: { genre: true } } },
    }),
    prisma.anime.findMany({
      where: { mediaKind: { in: ["ANIME", "DONGHUA"] } },
      take: 10,
      orderBy: { createdAt: "desc" },
      include: { genres: { include: { genre: true } } },
    }),
    prisma.customList.findMany({
      where: { isPublic: true },
      take: 3,
      orderBy: { updatedAt: "desc" },
      include: {
        user: { select: { username: true } },
        _count: { select: { items: true } },
      },
    }),
    prisma.genre.findMany({
      take: 14,
      orderBy: { name: "asc" },
    }),
    prisma.review.findMany({
      where: { anime: { mediaKind: { in: ["ANIME", "DONGHUA"] } } },
      take: 4,
      orderBy: [{ helpfulCount: "desc" }, { createdAt: "desc" }],
      include: {
        user: {
          select: {
            username: true,
            subscription: { select: { status: true } },
          },
        },
        anime: { select: { slug: true, title: true, titleEnglish: true } },
      },
    }),
  ]);

  const featuredList =
    featuredAnimes.length > 0 ? featuredAnimes : topAnime.slice(0, 5);

  return (
    <div>
      {/* Full-Bleed Interactive Featured Showcase */}
      <FeaturedShowcase items={featuredList} isLoggedIn={Boolean(user)} />

      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8">
        {/* Logged-in Continue Watching / Reading Strip */}
        <ContinueWatchingStrip initialItems={watchingItems} />

        {/* Purpose-led discovery */}
        <section className="mb-12">
          <div className="mb-5 flex items-baseline justify-between border-b border-hairline pb-3">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Trending this week
            </h2>
            <Link
              href="/anime"
              className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-accent hover:underline"
            >
              <span>View all anime</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {topAnime.map((anime) => (
              <AnimeCard
                key={anime.id}
                anime={anime}
                isLoggedIn={Boolean(user)}
              />
            ))}
          </div>
        </section>

        {/* AdSense Slot (Hidden for Subscribers) */}
        <div className="my-8">
          <HomeAdBanner isSubscriber={user?.isSubscriber} />
        </div>

        {/* Currently Airing */}
        {airingAnime.length > 0 && (
          <section className="mb-12">
            <div className="mb-5 flex items-baseline justify-between border-b border-hairline pb-3">
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Airing now
              </h2>
              <Link
                href="/seasonal"
                className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-accent hover:underline"
              >
                <span>Seasonal hub</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {airingAnime.map((anime) => (
                <AnimeCard
                  key={anime.id}
                  anime={anime}
                  isLoggedIn={Boolean(user)}
                />
              ))}
            </div>
          </section>
        )}

        {hiddenGems.length > 0 && (
          <section className="mb-12">
            <div className="mb-5 flex items-baseline justify-between border-b border-hairline pb-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-accent">
                  Worth discovering
                </p>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-ink">
                  Hidden gems
                </h2>
              </div>
              <Link
                href="/top"
                className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-accent hover:underline"
              >
                <span>Browse rankings</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {hiddenGems.map((anime) => (
                <AnimeCard
                  key={anime.id}
                  anime={anime}
                  isLoggedIn={Boolean(user)}
                />
              ))}
            </div>
          </section>
        )}

        {newlyAdded.length > 0 && (
          <section className="mb-12">
            <div className="mb-5 flex items-baseline justify-between border-b border-hairline pb-3">
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Recently added
              </h2>
              <Link
                href="/anime?sort=newest"
                className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-accent hover:underline"
              >
                <span>View newest</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {newlyAdded.map((anime) => (
                <AnimeCard
                  key={anime.id}
                  anime={anime}
                  isLoggedIn={Boolean(user)}
                />
              ))}
            </div>
          </section>
        )}

        {/* Genre Strip */}
        {genres.length > 0 && (
          <section className="mb-10 border-b border-hairline pb-8">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-mono text-xs uppercase tracking-widest text-muted">
                Browse by Genre
              </h2>
              <Link
                href="/anime"
                className="text-xs font-medium text-accent hover:underline"
              >
                All filters
              </Link>
            </div>
            <div className="flex flex-wrap gap-2">
              {genres.map((g) => (
                <Link
                  key={g.id}
                  href={`/genre/${g.slug}`}
                  className="border border-hairline bg-elevated px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink hover:bg-surface"
                >
                  {g.name}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Curated Lists */}
        {curatedLists.length > 0 && (
          <section className="mb-12">
            <div className="mb-5 flex items-baseline justify-between border-b border-hairline pb-3">
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Curated Collections
              </h2>
              <Link
                href="/lists"
                className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-accent hover:underline"
              >
                <span>All lists</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {curatedLists.map((list) => (
                <Link
                  key={list.id}
                  href={`/lists/${list.id}`}
                  className="border border-hairline bg-elevated p-5 transition-colors hover:border-ink"
                >
                  <p className="font-mono text-[11px] text-muted">
                    @{list.user.username} · {list._count.items} titles
                  </p>
                  <h3 className="mt-1.5 font-serif text-lg font-semibold text-ink">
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

        {/* Most Helpful Community Reviews */}
        <section className="border-t border-hairline pt-10">
          <div className="mb-5 flex items-baseline justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-accent" />
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Most Helpful Reviews
              </h2>
            </div>
            <Link
              href="/reviews?sort=helpful"
              className="text-xs font-medium uppercase tracking-wider text-accent hover:underline"
            >
              All reviews
            </Link>
          </div>

          {helpfulReviews.length === 0 ? (
            <p className="border border-hairline bg-surface p-6 text-sm text-muted">
              No reviews yet. Pick any anime above and write the first editorial
              review!
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {helpfulReviews.map((review) => {
                const isSupporter =
                  review.user.subscription?.status === "ACTIVE";
                return (
                  <article
                    key={review.id}
                    className="flex flex-col justify-between border border-hairline bg-elevated p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 font-mono text-xs text-muted">
                        <Link
                          href={`/anime/${review.anime.slug}`}
                          className="font-semibold text-accent hover:underline"
                        >
                          {review.anime.titleEnglish || review.anime.title}
                        </Link>
                        <span className="inline-flex items-center gap-1 font-semibold text-ink">
                          <Star className="h-3 w-3 fill-accent text-accent" />
                          {review.rating}/10
                        </span>
                      </div>
                      <h3 className="mt-2 font-serif text-lg font-semibold text-ink">
                        {review.title}
                      </h3>
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">
                        {review.hasSpoilers
                          ? "Contains spoilers — open the anime page to reveal."
                          : review.content}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-hairline pt-3 text-xs text-muted">
                      <div className="flex items-center gap-3">
                        <Link
                          href={`/u/${review.user.username}`}
                          className="inline-flex items-center gap-1.5 font-medium text-ink hover:text-accent"
                        >
                          @{review.user.username}
                          {isSupporter && (
                            <span className="inline-flex items-center gap-0.5 border border-accent px-1.5 py-0.5 font-mono text-[10px] uppercase text-accent">
                              <Crown className="h-2.5 w-2.5" />
                              Supporter
                            </span>
                          )}
                        </Link>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                          <ThumbsUp className="h-3 w-3" />
                          {review.helpfulCount}
                        </span>
                      </div>
                      <Link
                        href={`/anime/${review.anime.slug}`}
                        className="text-xs font-medium text-ink hover:text-accent"
                      >
                        Read full review →
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 font-mono text-xs text-muted">
          Loading cuteeanime catalog...
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
