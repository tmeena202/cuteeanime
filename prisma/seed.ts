import "dotenv/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  PrismaClient,
  AnimeType,
  AnimeStatus,
  Role,
  SubscriptionStatus,
  PaymentProvider,
} from "../src/generated/prisma/client";
import bcrypt from "bcryptjs";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function mapType(type?: string | null): AnimeType {
  switch (type?.toUpperCase()) {
    case "MOVIE":
      return AnimeType.MOVIE;
    case "OVA":
      return AnimeType.OVA;
    case "ONA":
      return AnimeType.ONA;
    case "SPECIAL":
      return AnimeType.SPECIAL;
    default:
      return AnimeType.TV;
  }
}

function mapStatus(status?: string | null): AnimeStatus {
  const s = status?.toLowerCase() ?? "";
  if (s.includes("currently airing") || s === "releasing") return AnimeStatus.AIRING;
  if (s.includes("not yet aired") || s === "not_yet_released") return AnimeStatus.UPCOMING;
  return AnimeStatus.COMPLETED;
}

interface SeedAnimeInput {
  malId?: number | null;
  title: string;
  titleEnglish?: string | null;
  titleJapanese?: string | null;
  synopsis: string;
  editorialNote?: string | null;
  coverImage: string;
  bannerImage?: string | null;
  type: AnimeType;
  status: AnimeStatus;
  episodes?: number | null;
  releaseYear?: number | null;
  season?: string | null;
  studio?: string | null;
  ratingAvg?: number;
  genres: string[];
  featured?: boolean;
}

async function fetchFromJikan(): Promise<SeedAnimeInput[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch("https://api.jikan.moe/v4/top/anime?limit=25", {
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Jikan status ${res.status}`);
    const json = (await res.json()) as {
      data?: Array<{
        mal_id: number;
        title: string;
        title_english?: string | null;
        title_japanese?: string | null;
        synopsis?: string | null;
        images?: {
          webp?: { large_image_url?: string };
          jpg?: { large_image_url?: string };
        };
        type?: string | null;
        status?: string | null;
        episodes?: number | null;
        year?: number | null;
        aired?: { prop?: { from?: { year?: number | null } } };
        season?: string | null;
        studios?: { name: string }[];
        genres?: { name: string }[];
        score?: number | null;
      }>;
    };

    return (json.data ?? [])
      .filter((a) => Boolean(a.synopsis))
      .map((a, idx) => ({
        malId: a.mal_id,
        title: a.title,
        titleEnglish: a.title_english ?? null,
        titleJapanese: a.title_japanese ?? null,
        synopsis: a.synopsis ?? "",
        coverImage:
          a.images?.webp?.large_image_url ??
          a.images?.jpg?.large_image_url ??
          "",
        type: mapType(a.type),
        status: mapStatus(a.status),
        episodes: a.episodes ?? null,
        releaseYear: a.year ?? a.aired?.prop?.from?.year ?? null,
        season: a.season ?? null,
        studio: a.studios?.[0]?.name ?? null,
        ratingAvg: a.score ?? 0,
        genres: (a.genres ?? []).map((g) => g.name),
        featured: idx < 4,
      }))
      .filter((a) => Boolean(a.coverImage));
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchFromAniList(): Promise<SeedAnimeInput[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  const query = `
    query {
      Page(page: 1, perPage: 25) {
        media(type: ANIME, sort: SCORE_DESC, isAdult: false) {
          idMal
          title { romaji english native }
          description(asHtml: false)
          coverImage { extraLarge large }
          bannerImage
          format
          status
          episodes
          seasonYear
          season
          averageScore
          genres
          studios(isMain: true) { nodes { name } }
        }
      }
    }
  `;
  try {
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`AniList status ${res.status}`);
    const json = (await res.json()) as {
      data?: {
        Page?: {
          media?: Array<{
            idMal?: number | null;
            title: { romaji?: string; english?: string | null; native?: string | null };
            description?: string | null;
            coverImage?: { extraLarge?: string; large?: string };
            bannerImage?: string | null;
            format?: string | null;
            status?: string | null;
            episodes?: number | null;
            seasonYear?: number | null;
            season?: string | null;
            averageScore?: number | null;
            genres?: string[];
            studios?: { nodes?: { name: string }[] };
          }>;
        };
      };
    };

    return (json.data?.Page?.media ?? [])
      .filter((m) => Boolean(m.title?.romaji && m.description))
      .map((m, idx) => ({
        malId: m.idMal ?? null,
        title: m.title.romaji ?? "Untitled",
        titleEnglish: m.title.english ?? null,
        titleJapanese: m.title.native ?? null,
        synopsis: (m.description ?? "").replace(/<[^>]+>/g, ""),
        coverImage: m.coverImage?.extraLarge ?? m.coverImage?.large ?? "",
        bannerImage: m.bannerImage ?? null,
        type: mapType(m.format),
        status: mapStatus(m.status),
        episodes: m.episodes ?? null,
        releaseYear: m.seasonYear ?? null,
        season: m.season?.toLowerCase() ?? null,
        studio: m.studios?.nodes?.[0]?.name ?? null,
        ratingAvg: m.averageScore ? Number((m.averageScore / 10).toFixed(1)) : 0,
        genres: m.genres ?? [],
        featured: idx < 4,
      }))
      .filter((a) => Boolean(a.coverImage));
  } finally {
    clearTimeout(timeout);
  }
}

const FALLBACK_CATALOG: SeedAnimeInput[] = [
  {
    malId: 52991,
    title: "Sousou no Frieren",
    titleEnglish: "Frieren: Beyond Journey's End",
    titleJapanese: "葬送のフリーレン",
    synopsis:
      "After a decade-long quest to defeat the Demon King, the elf mage Frieren faces the quiet reality of outliving her mortal companions and embarks on a new journey to understand humanity.",
    editorialNote:
      "Editor's Pick: A masterclass in quiet pacing, grief, and memory. Essential viewing for fans of contemplative fantasy.",
    coverImage: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx154587-gN7gP5Q7eH2Y.jpg",
    type: AnimeType.TV,
    status: AnimeStatus.COMPLETED,
    episodes: 28,
    releaseYear: 2023,
    season: "fall",
    studio: "Madhouse",
    ratingAvg: 9.3,
    genres: ["Adventure", "Drama", "Fantasy"],
    featured: true,
  },
  {
    malId: 1,
    title: "Cowboy Bebop",
    titleEnglish: "Cowboy Bebop",
    titleJapanese: "カウボーイビバップ",
    synopsis:
      "In the year 2071, Spike Spiegel and his ragtag crew of bounty hunters aboard the spaceship Bebop chase criminals across the solar system while running from their own pasts.",
    editorialNote:
      "Stylish, melancholic, and effortlessly cool—Yoko Kanno's jazz score and Shinichiro Watanabe's direction remain unmatched.",
    coverImage: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx1-CXtrrkMpJ8Zq.png",
    type: AnimeType.TV,
    status: AnimeStatus.COMPLETED,
    episodes: 26,
    releaseYear: 1998,
    season: "spring",
    studio: "Sunrise",
    ratingAvg: 8.8,
    genres: ["Action", "Adventure", "Drama", "Sci-Fi"],
    featured: true,
  },
  {
    malId: 199,
    title: "Sen to Chihiro no Kamikakushi",
    titleEnglish: "Spirited Away",
    titleJapanese: "千と千尋の神隠し",
    synopsis:
      "During her family's move to the suburbs, a sullen 10-year-old girl wanders into a world ruled by gods, witches, and spirits, where humans are changed into beasts.",
    coverImage: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx199-W2280279994.jpg",
    type: AnimeType.MOVIE,
    status: AnimeStatus.COMPLETED,
    episodes: 1,
    releaseYear: 2001,
    season: "summer",
    studio: "Studio Ghibli",
    ratingAvg: 8.9,
    genres: ["Adventure", "Drama", "Fantasy", "Supernatural"],
    featured: true,
  },
  {
    malId: 457,
    title: "Mushishi",
    titleEnglish: "Mushishi",
    titleJapanese: "蟲師",
    synopsis:
      "Ginko travels across rural Japan studying Mushi—ethereal lifeforms neither plant nor animal—and helping villagers who unknowingly cross paths with them.",
    coverImage: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx457-0aQ9h1Z1Q5J6.jpg",
    type: AnimeType.TV,
    status: AnimeStatus.COMPLETED,
    episodes: 26,
    releaseYear: 2005,
    season: "fall",
    studio: "Artland",
    ratingAvg: 8.7,
    genres: ["Adventure", "Fantasy", "Mystery", "Slice of Life", "Supernatural"],
    featured: true,
  },
  {
    malId: 9253,
    title: "Steins;Gate",
    titleEnglish: "Steins;Gate",
    titleJapanese: "シュタインズ・ゲート",
    synopsis:
      "Self-proclaimed mad scientist Rintaro Okabe accidentally invents a device that sends text messages to the past, triggering dire consequences.",
    coverImage: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx9253-7pdcYYCQ43e1.jpg",
    type: AnimeType.TV,
    status: AnimeStatus.COMPLETED,
    episodes: 24,
    releaseYear: 2011,
    season: "spring",
    studio: "White Fox",
    ratingAvg: 9.1,
    genres: ["Drama", "Sci-Fi", "Suspense"],
    featured: false,
  },
  {
    malId: 32281,
    title: "Kimi no Na wa.",
    titleEnglish: "Your Name.",
    titleJapanese: "君の名は。",
    synopsis:
      "Two teenagers share a profound, magical connection upon discovering they are swapping bodies across distance and time.",
    coverImage: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx21519-fPhvy69vnbsS.png",
    type: AnimeType.MOVIE,
    status: AnimeStatus.COMPLETED,
    episodes: 1,
    releaseYear: 2016,
    season: "summer",
    studio: "CoMix Wave Films",
    ratingAvg: 8.8,
    genres: ["Drama", "Romance", "Supernatural"],
    featured: false,
  },
];

async function main() {
  console.log("Seeding cuteeanime database...");

  const adminPasswordHash = await bcrypt.hash("admin123", 10);
  const demoPasswordHash = await bcrypt.hash("sakura123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@cuteeanime.com" },
    update: {},
    create: {
      username: "admin",
      email: "admin@cuteeanime.com",
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      bio: "Site curator & editor at cuteeanime.",
      countryCode: "IN",
    },
  });

  const supporter = await prisma.user.upsert({
    where: { email: "sakura@cuteeanime.com" },
    update: {},
    create: {
      username: "sakura_reads",
      email: "sakura@cuteeanime.com",
      passwordHash: demoPasswordHash,
      role: Role.USER,
      bio: "Long-form anime reviewer. Slice-of-life & atmospheric fantasy enthusiast.",
      countryCode: "JP",
      subscription: {
        create: {
          status: SubscriptionStatus.ACTIVE,
          provider: PaymentProvider.MANUAL,
          planName: "supporter",
          currency: "USD",
          currentPeriodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        },
      },
    },
  });

  let catalog: SeedAnimeInput[] = [];
  try {
    console.log("Fetching top anime from Jikan API...");
    catalog = await fetchFromJikan();
    console.log(`Fetched ${catalog.length} titles from Jikan.`);
  } catch (err) {
    console.warn("Jikan unreachable, trying AniList API...", (err as Error).message);
    try {
      catalog = await fetchFromAniList();
      console.log(`Fetched ${catalog.length} titles from AniList.`);
    } catch (err2) {
      console.warn("AniList unreachable, using built-in curated catalog.", (err2 as Error).message);
      catalog = FALLBACK_CATALOG;
    }
  }

  let seededCount = 0;
  const seededSlugs: string[] = [];

  for (const item of catalog) {
    const baseSlug = slugify(item.titleEnglish || item.title) || `anime-${item.malId ?? seededCount}`;
    const existingWithSlug = await prisma.anime.findUnique({
      where: { slug: baseSlug },
      select: { malId: true },
    });
    const slug =
      existingWithSlug && item.malId && existingWithSlug.malId !== item.malId
        ? `${baseSlug}-${item.malId}`
        : baseSlug;

    const anime = item.malId
      ? await prisma.anime.upsert({
          where: { malId: item.malId },
          update: {
            title: item.title,
            titleEnglish: item.titleEnglish ?? null,
            titleJapanese: item.titleJapanese ?? null,
            synopsis: item.synopsis,
            coverImage: item.coverImage,
            bannerImage: item.bannerImage ?? null,
            type: item.type,
            status: item.status,
            episodes: item.episodes ?? null,
            releaseYear: item.releaseYear ?? null,
            season: item.season ?? null,
            studio: item.studio ?? null,
          },
          create: {
            malId: item.malId,
            slug,
            title: item.title,
            titleEnglish: item.titleEnglish ?? null,
            titleJapanese: item.titleJapanese ?? null,
            synopsis: item.synopsis,
            editorialNote: item.editorialNote ?? null,
            coverImage: item.coverImage,
            bannerImage: item.bannerImage ?? null,
            type: item.type,
            status: item.status,
            episodes: item.episodes ?? null,
            releaseYear: item.releaseYear ?? null,
            season: item.season ?? null,
            studio: item.studio ?? null,
            ratingAvg: item.ratingAvg ?? 0,
            featured: Boolean(item.featured),
          },
        })
      : await prisma.anime.upsert({
          where: { slug },
          update: {},
          create: {
            slug,
            title: item.title,
            titleEnglish: item.titleEnglish ?? null,
            titleJapanese: item.titleJapanese ?? null,
            synopsis: item.synopsis,
            editorialNote: item.editorialNote ?? null,
            coverImage: item.coverImage,
            bannerImage: item.bannerImage ?? null,
            type: item.type,
            status: item.status,
            episodes: item.episodes ?? null,
            releaseYear: item.releaseYear ?? null,
            season: item.season ?? null,
            studio: item.studio ?? null,
            ratingAvg: item.ratingAvg ?? 0,
            featured: Boolean(item.featured),
          },
        });

    seededSlugs.push(anime.slug);

    for (const genreName of item.genres) {
      const genreSlug = slugify(genreName);
      if (!genreSlug) continue;
      const genre = await prisma.genre.upsert({
        where: { slug: genreSlug },
        update: {},
        create: { name: genreName, slug: genreSlug },
      });

      await prisma.animeGenre.upsert({
        where: {
          animeId_genreId: {
            animeId: anime.id,
            genreId: genre.id,
          },
        },
        update: {},
        create: {
          animeId: anime.id,
          genreId: genre.id,
        },
      });
    }

    seededCount++;
  }

  if (seededSlugs.length > 0) {
    const firstAnime = await prisma.anime.findUnique({
      where: { slug: seededSlugs[0] },
    });
    if (firstAnime) {
      await prisma.review.upsert({
        where: {
          userId_animeId: {
            userId: supporter.id,
            animeId: firstAnime.id,
          },
        },
        update: {},
        create: {
          userId: supporter.id,
          animeId: firstAnime.id,
          rating: 9,
          title: "Quiet pacing, unforgettable payoff",
          content:
            "Instead of rushing from plot beat to plot beat, this series trusts its characters and lets quiet moments breathe. The direction, sound design, and emotional restraint make every episode worth savoring.",
          hasSpoilers: false,
        },
      });

      await prisma.anime.update({
        where: { id: firstAnime.id },
        data: {
          editorialNote:
            firstAnime.editorialNote ??
            "Editor's Pick: Recommended for viewers who appreciate deliberate pacing, strong character writing, and atmospheric worldbuilding.",
          reviewCount: 1,
        },
      });
    }
  }

  console.log(
    `Seeded ${seededCount} anime entries, admin (${admin.email}), and demo supporter (${supporter.email}).`
  );
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
