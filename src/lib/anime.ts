import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/prisma";

export const ANIME_CARD_SELECT = {
  id: true,
  slug: true,
  title: true,
  titleEnglish: true,
  coverImage: true,
  type: true,
  releaseYear: true,
  studio: true,
  ratingAvg: true,
  genres: {
    select: {
      genre: {
        select: { name: true, slug: true },
      },
    },
  },
} as const;

export const FEATURED_SHOWCASE_SELECT = {
  id: true,
  slug: true,
  title: true,
  titleEnglish: true,
  titleJapanese: true,
  synopsis: true,
  editorialNote: true,
  coverImage: true,
  bannerImage: true,
  logoUrl: true,
  trailerUrl: true,
  type: true,
  mediaKind: true,
  status: true,
  episodes: true,
  chapters: true,
  studio: true,
  releaseYear: true,
  ratingAvg: true,
  bookmarkCount: true,
  reviewCount: true,
  featuredImages: true,
  genres: {
    select: {
      genre: {
        select: { id: true, name: true, slug: true },
      },
    },
  },
} as const;

export async function getCachedAnimeCore(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("anime", `anime:${slug}`);

  return prisma.anime.findUnique({
    where: { slug },
    include: {
      genres: { include: { genre: true } },
    },
  });
}

export async function getCachedHomeData(currentYear: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog", "home");

  const [
    featuredAnimes,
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
  ] = await Promise.all([
    prisma.anime.findMany({
      where: {
        featured: true,
        mediaKind: { in: ["ANIME", "DONGHUA"] },
      },
      take: 5,
      orderBy: [
        { ratingAvg: "desc" },
        { popularity: "desc" },
        { title: "asc" },
      ],
      select: FEATURED_SHOWCASE_SELECT,
    }),
    prisma.anime.findMany({
      where: { mediaKind: { in: ["ANIME", "DONGHUA"] } },
      take: 10,
      orderBy: [{ popularity: "desc" }, { rankScore: "desc" }, { title: "asc" }],
      select: ANIME_CARD_SELECT,
    }),
    prisma.anime.findMany({
      where: {
        mediaKind: { in: ["ANIME", "DONGHUA"] },
        releaseYear: { gte: currentYear - 1 },
      },
      take: 10,
      orderBy: [
        { rankScore: "desc" },
        { ratingAvg: "desc" },
        { popularity: "desc" },
        { title: "asc" },
      ],
      select: ANIME_CARD_SELECT,
    }),
    prisma.anime.findMany({
      where: {
        mediaKind: { in: ["ANIME", "DONGHUA"] },
        releaseYear: currentYear,
      },
      take: 10,
      orderBy: [
        { ratingAvg: "desc" },
        { bookmarkCount: "desc" },
        { popularity: "desc" },
        { title: "asc" },
      ],
      select: ANIME_CARD_SELECT,
    }),
    prisma.anime.findMany({
      where: {
        status: "AIRING",
        mediaKind: { in: ["ANIME", "DONGHUA"] },
      },
      take: 5,
      orderBy: [
        { ratingAvg: "desc" },
        { popularity: "desc" },
        { title: "asc" },
      ],
      select: ANIME_CARD_SELECT,
    }),
    prisma.anime.findMany({
      where: {
        status: "AIRING",
        mediaKind: { in: ["MANGA", "MANHWA", "MANHUA"] },
      },
      take: 5,
      orderBy: [
        { ratingAvg: "desc" },
        { popularity: "desc" },
        { title: "asc" },
      ],
      select: ANIME_CARD_SELECT,
    }),
    prisma.anime.findMany({
      where: {
        status: "AIRING",
        mediaKind: "MOVIE",
      },
      take: 5,
      orderBy: [
        { ratingAvg: "desc" },
        { popularity: "desc" },
        { title: "asc" },
      ],
      select: ANIME_CARD_SELECT,
    }),
    prisma.anime.findMany({
      where: {
        status: "AIRING",
      },
      take: 5,
      orderBy: [
        { ratingAvg: "desc" },
        { popularity: "desc" },
        { title: "asc" },
      ],
      select: ANIME_CARD_SELECT,
    }),
    prisma.anime.findMany({
      where: {
        mediaKind: { in: ["ANIME", "DONGHUA"] },
        ratingAvg: { gte: 7.5 },
        popularity: { lt: 5000 },
      },
      take: 10,
      orderBy: [{ rankScore: "desc" }, { popularity: "asc" }, { title: "asc" }],
      select: ANIME_CARD_SELECT,
    }),
    prisma.anime.findMany({
      where: {
        mediaKind: { in: ["ANIME", "DONGHUA"] },
        releaseYear: { not: null },
      },
      take: 10,
      orderBy: [{ releaseYear: "desc" }, { popularity: "desc" }, { title: "asc" }],
      select: ANIME_CARD_SELECT,
    }),
    prisma.anime.findMany({
      where: {
        mediaKind: { in: ["MANGA", "MANHWA", "MANHUA"] },
        releaseYear: { not: null },
      },
      take: 10,
      orderBy: [{ releaseYear: "desc" }, { popularity: "desc" }, { title: "asc" }],
      select: ANIME_CARD_SELECT,
    }),
    prisma.anime.findMany({
      where: {
        mediaKind: "MOVIE",
        releaseYear: { not: null },
      },
      take: 10,
      orderBy: [{ releaseYear: "desc" }, { popularity: "desc" }, { title: "asc" }],
      select: ANIME_CARD_SELECT,
    }),
    prisma.anime.findMany({
      where: {
        releaseYear: { not: null },
      },
      take: 10,
      orderBy: [{ releaseYear: "desc" }, { popularity: "desc" }, { title: "asc" }],
      select: ANIME_CARD_SELECT,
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
    featuredAnimes.length > 0
      ? featuredAnimes
      : await prisma.anime.findMany({
          where: { mediaKind: { in: ["ANIME", "DONGHUA"] } },
          take: 5,
          orderBy: [{ popularity: "desc" }, { rankScore: "desc" }],
          select: FEATURED_SHOWCASE_SELECT,
        });

  return {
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
  };
}

export async function getCachedTopChart(
  by: "rank" | "bookmarks" | "reviews",
  media: string,
) {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog", "top");

  const where =
    media === "ANIME"
      ? { mediaKind: { in: ["ANIME" as const, "DONGHUA" as const] } }
      : media === "MANGA"
        ? { mediaKind: { in: ["MANGA" as const, "MANHWA" as const, "MANHUA" as const] } }
        : media === "MOVIE"
          ? { mediaKind: "MOVIE" as const }
          : {};

  const orderBy =
    by === "bookmarks"
      ? [{ bookmarkCount: "desc" as const }, { popularity: "desc" as const }]
      : by === "reviews"
        ? [{ reviewCount: "desc" as const }, { rankScore: "desc" as const }]
        : [
            { rankScore: "desc" as const },
            { ratingCount: "desc" as const },
            { popularity: "desc" as const },
          ];

  return prisma.anime.findMany({
    where,
    orderBy,
    take: 50,
    select: {
      id: true,
      slug: true,
      title: true,
      titleEnglish: true,
      coverImage: true,
      mediaKind: true,
      type: true,
      releaseYear: true,
      studio: true,
      ratingAvg: true,
      ratingCount: true,
      bookmarkCount: true,
      reviewCount: true,
    },
  });
}

export async function getCachedSeasonalData(opts?: {
  media?: "anime" | "donghua" | "movies" | "manga";
  format?: string;
  sort?: "popular" | "rating" | "newest";
  page?: number;
  limit?: number;
}) {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog", "seasonal");

  const media = opts?.media ?? "anime";
  const format = (opts?.format ?? "").toUpperCase();
  const sort = opts?.sort ?? "popular";
  const page = Math.max(1, opts?.page ?? 1);
  const limit = [25, 50, 100].includes(opts?.limit ?? 25) ? (opts?.limit ?? 25) : 25;

  const mediaKindFilter =
    media === "donghua"
      ? { mediaKind: "DONGHUA" as const }
      : media === "movies"
        ? { mediaKind: "MOVIE" as const }
        : media === "manga"
          ? { mediaKind: { in: ["MANGA" as const, "MANHWA" as const, "MANHUA" as const] } }
          : { mediaKind: "ANIME" as const };

  const validFormats = ["TV", "ONA", "OVA", "MOVIE", "SPECIAL"];
  const typeFilter = validFormats.includes(format)
    ? { type: format as "TV" | "ONA" | "OVA" | "MOVIE" | "SPECIAL" }
    : {};

  const orderBy =
    sort === "rating"
      ? [{ rankScore: "desc" as const }, { ratingAvg: "desc" as const }, { popularity: "desc" as const }]
      : sort === "newest"
        ? [{ releaseYear: "desc" as const }, { popularity: "desc" as const }]
        : [{ popularity: "desc" as const }, { rankScore: "desc" as const }];

  const airingWhere = { status: "AIRING" as const, ...mediaKindFilter, ...typeFilter };
  const upcomingWhere = { status: "UPCOMING" as const, ...mediaKindFilter, ...typeFilter };

  const [airingTotal, airing, upcomingTotal, upcoming] = await Promise.all([
    prisma.anime.count({ where: airingWhere }),
    prisma.anime.findMany({
      where: airingWhere,
      skip: (page - 1) * limit,
      take: limit,
      orderBy,
      select: ANIME_CARD_SELECT,
    }),
    prisma.anime.count({ where: upcomingWhere }),
    prisma.anime.findMany({
      where: upcomingWhere,
      take: 25,
      orderBy: [{ popularity: "desc" }, { releaseYear: "asc" }],
      select: ANIME_CARD_SELECT,
    }),
  ]);

  return { airing, airingTotal, upcoming, upcomingTotal };
}

export async function getCachedGenrePage(slug: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog", `genre:${slug}`);

  return prisma.genre.findUnique({
    where: { slug },
    include: {
      animes: {
        take: 25,
        include: {
          anime: {
            select: ANIME_CARD_SELECT,
          },
        },
      },
    },
  });
}

export async function getCachedReviewsList(sort: "newest" | "helpful" | "rating") {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog", "reviews");

  const orderBy =
    sort === "helpful"
      ? [{ helpfulCount: "desc" as const }, { createdAt: "desc" as const }]
      : sort === "rating"
        ? [{ rating: "desc" as const }, { createdAt: "desc" as const }]
        : [{ createdAt: "desc" as const }];

  return prisma.review.findMany({
    orderBy,
    take: 40,
    include: {
      user: {
        select: {
          username: true,
          subscription: { select: { status: true } },
        },
      },
      anime: {
        select: { slug: true, title: true, titleEnglish: true },
      },
    },
  });
}
