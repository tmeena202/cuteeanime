import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowRight, BookOpen, Crown, Star, ThumbsUp } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCachedHomeData } from "@/lib/anime";
import { getCurrentUser } from "@/lib/auth";
import { AnimeCard } from "@/components/AnimeCard";
import { AdSlot } from "@/components/AdSlot";
import { ContinueWatchingStrip } from "@/components/ContinueWatchingStrip";
import { FeaturedShowcase } from "@/components/FeaturedShowcase";
import { TopPeriodSection } from "@/components/TopPeriodSection";
import { AiringNowSection } from "@/components/AiringNowSection";
import { RecentlyAddedSection } from "@/components/RecentlyAddedSection";

async function HomeAdBanner({ isSubscriber }: { isSubscriber?: boolean }) {
  return (
    <AdSlot slotId="home-top" format="horizontal" isSubscriber={isSubscriber} />
  );
}

async function HomeContent() {
  await connection();
  const user = await getCurrentUser();
  const currentYear = new Date().getFullYear();

  const [
    watchingItems,
    {
      featuredList,
      topAnime,
      monthlyAnime,
      yearlyAnime,
      airingAnime,
      airingManga,
      airingMovies,
      airingAll,
      hiddenGems,
      newlyAdded,
      newlyAddedManga,
      newlyAddedMovies,
      newlyAddedAll,
      curatedLists,
      genres,
      helpfulReviews,
    },
  ] = await Promise.all([
    user
      ? prisma.bookmark.findMany({
          where: {
            userId: user.id,
            status: "WATCHING",
          },
          take: 4,
          orderBy: { updatedAt: "desc" },
          include: {
            anime: {
              select: {
                slug: true,
                title: true,
                titleEnglish: true,
                coverImage: true,
                episodes: true,
                chapters: true,
                mediaKind: true,
              },
            },
          },
        })
      : Promise.resolve([]),
    getCachedHomeData(currentYear),
  ]);

  return (
    <div>
      {/* Full-Bleed Interactive Featured Showcase */}
      <FeaturedShowcase items={featuredList} isLoggedIn={Boolean(user)} />

      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8">
        {/* Logged-in Continue Watching / Reading Strip */}
        <ContinueWatchingStrip initialItems={watchingItems} />

        {/* Top Weekly / Monthly / Yearly Dropdown Showcase */}
        <TopPeriodSection
          weekly={topAnime}
          monthly={monthlyAnime.length >= 5 ? monthlyAnime : topAnime}
          yearly={yearlyAnime.length >= 5 ? yearlyAnime : topAnime}
          isLoggedIn={Boolean(user)}
        />

        {/* AdSense Slot (Hidden for Subscribers) */}
        <div className="my-8">
          <HomeAdBanner isSubscriber={user?.isSubscriber} />
        </div>

        {/* Currently Airing / Ongoing Dropdown Showcase */}
        <AiringNowSection
          anime={airingAnime}
          manga={airingManga}
          movies={airingMovies}
          all={airingAll}
          isLoggedIn={Boolean(user)}
        />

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

        <RecentlyAddedSection
          anime={newlyAdded}
          manga={newlyAddedManga}
          movies={newlyAddedMovies}
          all={newlyAddedAll}
          isLoggedIn={Boolean(user)}
        />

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
                  className="rounded-full border border-hairline bg-elevated px-3.5 py-1.5 text-xs font-medium text-ink transition-all hover:border-accent hover:bg-accent/10 hover:text-accent"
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
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {curatedLists.map((list) => (
                <Link
                  key={list.id}
                  href={`/lists/${list.id}`}
                  className="group border-t border-hairline pt-4 transition-colors hover:border-accent"
                >
                  <p className="font-mono text-[11px] text-muted">
                    @{list.user.username} · {list._count.items} titles
                  </p>
                  <h3 className="mt-1.5 font-serif text-lg font-semibold text-ink transition-colors group-hover:text-accent">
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
            <p className="border-t border-hairline py-6 text-sm text-muted">
              No reviews yet. Pick any anime above and write the first editorial
              review!
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-x-10 divide-y divide-hairline md:grid-cols-2 md:divide-y-0">
              {helpfulReviews.map((review) => {
                const isSupporter =
                  review.user.subscription?.status === "ACTIVE";
                return (
                  <article
                    key={review.id}
                    className="flex flex-col justify-between border-hairline py-5 md:border-b"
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
                            <span className="inline-flex items-center gap-0.5 rounded-full border border-accent px-2 py-0.5 font-mono text-[10px] uppercase text-accent">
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
