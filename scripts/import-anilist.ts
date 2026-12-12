import "dotenv/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  PrismaClient,
  AnimeStatus,
  AnimeType,
  MediaKind,
} from "../src/generated/prisma/client";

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

function mapType(format?: string | null): AnimeType {
  switch (format?.toUpperCase()) {
    case "MOVIE":
      return "MOVIE";
    case "OVA":
      return "OVA";
    case "ONA":
      return "ONA";
    case "SPECIAL":
      return "SPECIAL";
    case "MANGA":
      return "MANGA";
    case "ONE_SHOT":
      return "ONE_SHOT";
    case "NOVEL":
      return "NOVEL";
    default:
      return "TV";
  }
}

function mapStatus(status?: string | null): AnimeStatus {
  const s = status?.toUpperCase() ?? "";
  if (s === "RELEASING") return "AIRING";
  if (s === "NOT_YET_RELEASED") return "UPCOMING";
  return "COMPLETED";
}

function resolveMediaKind(
  mediaType: "ANIME" | "MANGA",
  format?: string | null,
  country?: string | null,
): MediaKind {
  const c = (country || "JP").toUpperCase();
  if (mediaType === "MANGA") {
    if (c === "KR") return "MANHWA";
    if (c === "CN" || c === "TW") return "MANHUA";
    return "MANGA";
  }
  if (format?.toUpperCase() === "MOVIE") return "MOVIE";
  if (c === "CN" || c === "TW") return "DONGHUA";
  return "ANIME";
}

function parseArg(name: string, fallback: string): string {
  const matches = process.argv.filter((a) => a.startsWith(`--${name}=`));
  return matches.length > 0
    ? matches[matches.length - 1].split("=")[1]
    : fallback;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const mediaType =
    parseArg("type", "ANIME").toUpperCase() === "MANGA" ? "MANGA" : "ANIME";
  const startPage = Math.max(1, Number(parseArg("start", "1")));
  const totalPages = Math.max(1, Number(parseArg("pages", "10")));
  const resetUnvoted = process.argv.includes("--reset-unvoted");

  if (resetUnvoted) {
    console.log(
      "Resetting unvoted ratingAvg to 0 so all ratings come from your users...",
    );
    await prisma.anime.updateMany({
      where: { ratingCount: 0 },
      data: { ratingAvg: 0, rankScore: 0 },
    });
  }

  console.log(
    `Starting safe AniList CLI import: type=${mediaType}, startPage=${startPage}, pages=${totalPages} (up to ${
      totalPages * 50
    } titles)...`,
  );

  const query = `
    query ($page: Int, $type: MediaType) {
      Page(page: $page, perPage: 50) {
        pageInfo { hasNextPage }
        media(type: $type, sort: POPULARITY_DESC, isAdult: false) {
          id
          idMal
          title { romaji english native }
          description(asHtml: false)
          coverImage { extraLarge large }
          bannerImage
          format
          countryOfOrigin
          status
          episodes
          chapters
          volumes
          duration
          source
          popularity
          trailer { id site }
          seasonYear
          season
          averageScore
          genres
          studios(isMain: true) { nodes { name } }
          tags { name rank isMediaSpoiler }
          characters(perPage: 12, sort: [ROLE, RELEVANCE]) {
            edges {
              role
              node { name { full } image { medium } }
              voiceActors(language: JAPANESE, sort: RELEVANCE) {
                name { full }
                image { medium }
                languageV2
              }
            }
          }
          staff(perPage: 8, sort: RELEVANCE) {
            edges {
              role
              node { name { full } image { medium } }
            }
          }
          relations {
            edges {
              relationType
              node {
                id
                idMal
                type
                format
                title { romaji english }
                coverImage { medium }
              }
            }
          }
        }
      }
    }
  `;

  let importedTotal = 0;

  for (let p = startPage; p < startPage + totalPages; p++) {
    let res: Response | null = null;
    for (let attempt = 1; attempt <= 5; attempt++) {
      try {
        res = await fetch("https://graphql.anilist.co", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query,
            variables: { page: p, type: mediaType },
          }),
        });

        if (res.status === 429) {
          console.log(
            `Rate-limited at page ${p}. Waiting 60s before retrying...`,
          );
          await sleep(60000);
          continue;
        }
        break;
      } catch (netErr) {
        console.warn(
          `Network error on page ${p} (attempt ${attempt}/5): ${(netErr as Error).message}. Retrying in 5s...`,
        );
        await sleep(5000);
      }
    }

    if (!res || !res.ok) {
      console.error(`Failed at page ${p}: HTTP ${res?.status ?? "network"}`);
      break;
    }

    const json = await res.json();
    const list = json.data?.Page?.media ?? [];
    const hasNextPage = Boolean(json.data?.Page?.pageInfo?.hasNextPage);

    for (const m of list) {
      try {
        const title = m.title?.romaji || m.title?.english || `Title ${m.id}`;
        const coverImage =
          m.coverImage?.extraLarge || m.coverImage?.large || "";
        if (!coverImage) continue;

        const baseSlug = slugify(m.title?.english || title) || `title-${m.id}`;
        const existingSlug = await prisma.anime.findUnique({
          where: { slug: baseSlug },
          select: { malId: true },
        });
        const slug =
          existingSlug && existingSlug.malId !== m.idMal
            ? `${baseSlug}-${m.id}`
            : baseSlug;

        const trailerUrl =
          m.trailer?.site === "youtube" && m.trailer?.id
            ? `https://www.youtube.com/watch?v=${m.trailer.id}`
            : null;

        const data = {
          title,
          titleEnglish: m.title?.english ?? null,
          titleJapanese: m.title?.native ?? null,
          synopsis: (m.description || "No synopsis available.").replace(
            /<[^>]+>/g,
            "",
          ),
          coverImage,
          bannerImage: m.bannerImage ?? null,
          type: mapType(m.format),
          mediaKind: resolveMediaKind(mediaType, m.format, m.countryOfOrigin),
          countryOfOrigin: (m.countryOfOrigin || "JP").toUpperCase(),
          status: mapStatus(m.status),
          episodes: m.episodes ?? null,
          chapters: m.chapters ?? null,
          volumes: m.volumes ?? null,
          duration: m.duration ?? null,
          source: m.source ? String(m.source).replace(/_/g, " ") : null,
          popularity: m.popularity ?? 0,
          aniListScore:
            typeof m.averageScore === "number" &&
            Number.isFinite(m.averageScore)
              ? Math.min(100, Math.max(0, Math.round(m.averageScore)))
              : null,
          trailerUrl,
          releaseYear: m.seasonYear ?? null,
          season: m.season ? String(m.season).toLowerCase() : null,
          studio: m.studios?.nodes?.[0]?.name ?? null,
          characters: (m.characters?.edges ?? [])
            .slice(0, 12)
            .map((e: any) => ({
              name: e.node?.name?.full || "Unknown",
              role: e.role || "SUPPORTING",
              image: e.node?.image?.medium || null,
              voiceActor: e.voiceActors?.[0]
                ? {
                    name: e.voiceActors[0].name?.full || "Unknown",
                    image: e.voiceActors[0].image?.medium || null,
                    language: e.voiceActors[0].languageV2 || "Japanese",
                  }
                : null,
            })),
          staff: (m.staff?.edges ?? []).slice(0, 8).map((e: any) => ({
            name: e.node?.name?.full || "Unknown",
            role: e.role || "Staff",
            image: e.node?.image?.medium || null,
          })),
          relations: (m.relations?.edges ?? [])
            .filter((e: any) => e.node?.type === "ANIME")
            .slice(0, 8)
            .map((e: any) => ({
              relationType: (e.relationType || "RELATED").replace(/_/g, " "),
              title:
                e.node?.title?.english || e.node?.title?.romaji || "Untitled",
              format: e.node?.format || "TV",
              coverImage: e.node?.coverImage?.medium || null,
            })),
          tags: (m.tags ?? [])
            .filter((t: any) => !t.isMediaSpoiler)
            .slice(0, 10)
            .map((t: any) => ({ name: t.name, rank: t.rank ?? 0 })),
        };

        const anime = m.idMal
          ? await prisma.anime.upsert({
              where: { malId: m.idMal },
              update: data,
              create: {
                ...data,
                malId: m.idMal,
                slug,
                ratingAvg: 0,
                ratingCount: 0,
                rankScore: 0,
              },
            })
          : await prisma.anime.upsert({
              where: { slug },
              update: data,
              create: {
                ...data,
                slug,
                ratingAvg: 0,
                ratingCount: 0,
                rankScore: 0,
              },
            });

        for (const genreName of m.genres ?? []) {
          const gSlug = slugify(genreName);
          if (!gSlug) continue;
          const genre = await prisma.genre.upsert({
            where: { slug: gSlug },
            update: {},
            create: { name: genreName, slug: gSlug },
          });
          await prisma.animeGenre.upsert({
            where: {
              animeId_genreId: { animeId: anime.id, genreId: genre.id },
            },
            update: {},
            create: { animeId: anime.id, genreId: genre.id },
          });
        }
        importedTotal++;
      } catch {}
    }

    console.log(`Page ${p} complete. Total imported/updated: ${importedTotal}`);
    if (!hasNextPage) break;
    await sleep(950);
  }

  console.log(`Done! Imported/updated ${importedTotal} ${mediaType} titles.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
