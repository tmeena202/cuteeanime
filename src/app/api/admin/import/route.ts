import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import type {
  AnimeStatus,
  AnimeType,
  MediaKind,
} from "@/generated/prisma/client";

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

function mapStatus(status?: string | null): AnimeStatus {
  const s = status?.toUpperCase() ?? "";
  if (s === "RELEASING") return "AIRING";
  if (s === "NOT_YET_RELEASED") return "UPCOMING";
  return "COMPLETED";
}

interface AniListMedia {
  id: number;
  idMal?: number | null;
  title: { romaji?: string; english?: string | null; native?: string | null };
  description?: string | null;
  coverImage?: { extraLarge?: string; large?: string };
  bannerImage?: string | null;
  format?: string | null;
  countryOfOrigin?: string | null;
  status?: string | null;
  episodes?: number | null;
  chapters?: number | null;
  volumes?: number | null;
  duration?: number | null;
  source?: string | null;
  popularity?: number | null;
  trailer?: { id?: string | null; site?: string | null } | null;
  seasonYear?: number | null;
  season?: string | null;
  averageScore?: number | null;
  genres?: string[];
  studios?: { nodes?: { name: string }[] };
  tags?: Array<{
    name: string;
    rank?: number | null;
    isMediaSpoiler?: boolean;
  }>;
  characters?: {
    edges?: Array<{
      role?: string | null;
      node?: {
        name?: { full?: string | null };
        image?: { medium?: string | null };
      };
      voiceActors?: Array<{
        name?: { full?: string | null };
        image?: { medium?: string | null };
        languageV2?: string | null;
      }>;
    }>;
  };
  staff?: {
    edges?: Array<{
      role?: string | null;
      node?: {
        name?: { full?: string | null };
        image?: { medium?: string | null };
      };
    }>;
  };
  relations?: {
    edges?: Array<{
      relationType?: string | null;
      node?: {
        id: number;
        idMal?: number | null;
        type?: string | null;
        format?: string | null;
        title?: { romaji?: string | null; english?: string | null };
        coverImage?: { medium?: string | null };
      };
    }>;
  };
}

async function upsertAniListMedia(
  m: AniListMedia,
  mediaType: "ANIME" | "MANGA" = "ANIME",
) {
  const title = m.title.romaji || m.title.english || `Anime ${m.id}`;
  const synopsis = (m.description || "No synopsis available.").replace(
    /<[^>]+>/g,
    "",
  );
  const coverImage = m.coverImage?.extraLarge || m.coverImage?.large || "";
  if (!coverImage) return null;

  const baseSlug = slugify(m.title.english || title) || `anime-${m.id}`;
  const existingSlug = await prisma.anime.findUnique({
    where: { slug: baseSlug },
    select: { id: true, malId: true },
  });
  const slug =
    existingSlug && existingSlug.malId !== m.idMal
      ? `${baseSlug}-${m.id}`
      : baseSlug;

  const trailerUrl =
    m.trailer?.site === "youtube" && m.trailer?.id
      ? `https://www.youtube.com/watch?v=${m.trailer.id}`
      : null;

  const characters = (m.characters?.edges ?? []).slice(0, 12).map((edge) => ({
    name: edge.node?.name?.full || "Unknown",
    role: edge.role || "SUPPORTING",
    image: edge.node?.image?.medium || null,
    voiceActor: edge.voiceActors?.[0]
      ? {
          name: edge.voiceActors[0].name?.full || "Unknown",
          image: edge.voiceActors[0].image?.medium || null,
          language: edge.voiceActors[0].languageV2 || "Japanese",
        }
      : null,
  }));

  const staff = (m.staff?.edges ?? []).slice(0, 8).map((edge) => ({
    name: edge.node?.name?.full || "Unknown",
    role: edge.role || "Staff",
    image: edge.node?.image?.medium || null,
  }));

  const relations = (m.relations?.edges ?? [])
    .filter((e) => e.node?.type === "ANIME")
    .slice(0, 8)
    .map((edge) => ({
      relationType: (edge.relationType || "RELATED").replace(/_/g, " "),
      title:
        edge.node?.title?.english || edge.node?.title?.romaji || "Untitled",
      format: edge.node?.format || "TV",
      anilistId: edge.node?.id,
      malId: edge.node?.idMal ?? null,
      coverImage: edge.node?.coverImage?.medium || null,
    }));

  const tags = (m.tags ?? [])
    .filter((t) => !t.isMediaSpoiler)
    .slice(0, 10)
    .map((t) => ({ name: t.name, rank: t.rank ?? 0 }));

  const data = {
    title,
    titleEnglish: m.title.english ?? null,
    titleJapanese: m.title.native ?? null,
    synopsis,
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
    source: m.source ? m.source.replace(/_/g, " ") : null,
    popularity: m.popularity ?? 0,
    aniListScore:
      typeof m.averageScore === "number" && Number.isFinite(m.averageScore)
        ? Math.min(100, Math.max(0, Math.round(m.averageScore)))
        : null,
    trailerUrl,
    releaseYear: m.seasonYear ?? null,
    season: m.season?.toLowerCase() ?? null,
    studio: m.studios?.nodes?.[0]?.name ?? null,
    characters,
    staff,
    relations,
    tags,
  };

  const anime = m.idMal
    ? await prisma.anime.upsert({
        where: { malId: m.idMal },
        update: data,
        create: { ...data, malId: m.idMal, slug },
      })
    : await prisma.anime.upsert({
        where: { slug },
        update: data,
        create: { ...data, slug },
      });

  for (const genreName of m.genres ?? []) {
    const genreSlug = slugify(genreName);
    if (!genreSlug) continue;
    const genre = await prisma.genre.upsert({
      where: { slug: genreSlug },
      update: {},
      create: { name: genreName, slug: genreSlug },
    });
    await prisma.animeGenre.upsert({
      where: { animeId_genreId: { animeId: anime.id, genreId: genre.id } },
      update: {},
      create: { animeId: anime.id, genreId: genre.id },
    });
  }

  return anime;
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 },
    );
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() || "";
  const mediaType =
    searchParams.get("mediaType") === "MANGA" ? "MANGA" : "ANIME";
  if (!q) {
    return NextResponse.json({ results: [] });
  }

  const query = `
    query ($search: String, $type: MediaType) {
      Page(page: 1, perPage: 10) {
        media(search: $search, type: $type, isAdult: false) {
          id
          idMal
          title { romaji english }
          coverImage { large }
          format
          countryOfOrigin
          episodes
          chapters
          seasonYear
          averageScore
        }
      }
    }
  `;

  const res = await fetch("https://graphql.anilist.co", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { search: q, type: mediaType } }),
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: "AniList search failed" },
      { status: 502 },
    );
  }

  const json = await res.json();
  return NextResponse.json({ results: json.data?.Page?.media ?? [] });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 },
    );
  }

  try {
    const body = await req.json();
    const mediaType: "ANIME" | "MANGA" =
      body.mediaType === "MANGA" ? "MANGA" : "ANIME";

    if (body.mode === "single" && body.anilistId) {
      const query = `
        query ($id: Int, $type: MediaType) {
          Media(id: $id, type: $type) {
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
      `;
      const res = await fetch("https://graphql.anilist.co", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          variables: { id: Number(body.anilistId), type: mediaType },
        }),
      });
      const json = await res.json();
      const media = json.data?.Media as AniListMedia | undefined;
      if (!media) {
        return NextResponse.json(
          { error: "Title not found on AniList" },
          { status: 404 },
        );
      }
      const anime = await upsertAniListMedia(media, mediaType);
      revalidateTag("catalog", "max");
      return NextResponse.json({ ok: true, importedCount: 1, anime });
    }

    // Sync Currently Airing & Upcoming Season
    if (body.mode === "sync_seasonal") {
      const query = `
        query {
          Page(page: 1, perPage: 50) {
            media(type: ANIME, status_in: [RELEASING, NOT_YET_RELEASED], sort: POPULARITY_DESC, isAdult: false) {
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
              duration
              source
              trailer { id site }
              seasonYear
              season
              genres
              studios(isMain: true) { nodes { name } }
            }
          }
        }
      `;
      const res = await fetch("https://graphql.anilist.co", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      if (!res.ok) {
        return NextResponse.json(
          { error: "AniList seasonal sync failed" },
          { status: 502 },
        );
      }
      const json = await res.json();
      const list = (json.data?.Page?.media ?? []) as AniListMedia[];
      let importedCount = 0;
      for (const media of list) {
        try {
          const saved = await upsertAniListMedia(media, "ANIME");
          if (saved) importedCount++;
        } catch {}
      }
      revalidateTag("catalog", "max");
      return NextResponse.json({ ok: true, importedCount });
    }

    // Bulk import page of 50 top titles
    const page = Math.max(1, Number(body.page || 1));
    const query = `
      query ($page: Int, $type: MediaType) {
        Page(page: $page, perPage: 50) {
          media(type: $type, sort: SCORE_DESC, isAdult: false) {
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
            trailer { id site }
            seasonYear
            season
            averageScore
            genres
            studios(isMain: true) { nodes { name } }
          }
        }
      }
    `;
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables: { page, type: mediaType } }),
    });
    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json(
        {
          error: `AniList API error (${res.status}): ${errText.slice(0, 120)}`,
        },
        { status: 502 },
      );
    }
    const json = await res.json();
    const list = (json.data?.Page?.media ?? []) as AniListMedia[];

    let importedCount = 0;
    for (const media of list) {
      try {
        const saved = await upsertAniListMedia(media, mediaType);
        if (saved) importedCount++;
      } catch (itemErr) {
        console.warn(
          `Skipped AniList item ${media.id}:`,
          (itemErr as Error).message,
        );
      }
    }

    revalidateTag("catalog", "max");
    return NextResponse.json({ ok: true, importedCount });
  } catch (err) {
    console.error("Import error:", err);
    return NextResponse.json(
      { error: `Import failed: ${(err as Error).message}` },
      { status: 500 },
    );
  }
}
