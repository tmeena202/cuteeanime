import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/prisma";

const SYNC_COOLDOWN_MS = 6 * 60 * 60 * 1000; // 6 hours

const globalForSync = globalThis as unknown as {
  __episodeSyncCooldown?: Map<string, number>;
};

function getCooldownMap(): Map<string, number> {
  if (!globalForSync.__episodeSyncCooldown) {
    globalForSync.__episodeSyncCooldown = new Map();
  }
  return globalForSync.__episodeSyncCooldown;
}

export function isSyncOnCooldown(key: string): boolean {
  const map = getCooldownMap();
  const ts = map.get(key);
  if (!ts) return false;
  if (Date.now() - ts < SYNC_COOLDOWN_MS) return true;
  map.delete(key);
  return false;
}

export function markSyncAttempted(key: string): void {
  const map = getCooldownMap();
  if (map.size > 5000) {
    map.clear();
  }
  map.set(key, Date.now());
}

interface SyncEpisodeData {
  number: number;
  title: string;
  thumbnail: string | null;
  airDate: Date | null;
  isFiller?: boolean;
  isRecap?: boolean;
}

const ANILIST_EPISODES_BY_MAL = `
query ($malId: Int) {
  Media(idMal: $malId, type: ANIME) {
    episodes
    nextAiringEpisode {
      episode
    }
    streamingEpisodes {
      title
      thumbnail
    }
  }
}
`;

const ANILIST_EPISODES_BY_SEARCH = `
query ($search: String) {
  Media(search: $search, type: ANIME) {
    idMal
    episodes
    nextAiringEpisode {
      episode
    }
    streamingEpisodes {
      title
      thumbnail
    }
  }
}
`;

function parseStreamingTitle(raw: string, fallbackNum: number): {
  number: number;
  title: string;
} {
  const match = raw.trim().match(/^Episode\s+(\d+(?:\.\d+)?)\s*(?:[-–:]\s*(.+))?$/i);
  if (match) {
    const num = Math.floor(Number(match[1]));
    const cleanTitle = (match[2] || "").trim();
    if (num >= 1) {
      return {
        number: num,
        title: cleanTitle || `Episode ${num}`,
      };
    }
  }
  return {
    number: fallbackNum,
    title: raw.trim() || `Episode ${fallbackNum}`,
  };
}

async function fetchAniListStreaming(malId: number | null, title: string) {
  const res = await fetch("https://graphql.anilist.co", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: malId ? ANILIST_EPISODES_BY_MAL : ANILIST_EPISODES_BY_SEARCH,
      variables: malId ? { malId } : { search: title },
    }),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) return null;
  const json = await res.json();
  return (json?.data?.Media ?? null) as {
    idMal?: number | null;
    episodes?: number | null;
    nextAiringEpisode?: { episode?: number | null } | null;
    streamingEpisodes?: Array<{ title?: string | null; thumbnail?: string | null }>;
  } | null;
}

async function fetchJikanEpisodes(malId: number, page = 1) {
  const [epRes, vidRes] = await Promise.all([
    fetch(`https://api.jikan.moe/v4/anime/${malId}/episodes?page=${page}`, {
      signal: AbortSignal.timeout(5000),
    }).catch(() => null),
    fetch(
      `https://api.jikan.moe/v4/anime/${malId}/videos/episodes?page=${page}`,
      {
        signal: AbortSignal.timeout(5000),
      },
    ).catch(() => null),
  ]);

  const epJson = epRes && epRes.ok ? await epRes.json().catch(() => null) : null;
  const vidJson = vidRes && vidRes.ok ? await vidRes.json().catch(() => null) : null;

  return {
    episodes: Array.isArray(epJson?.data)
      ? (epJson.data as Array<{
          mal_id?: number;
          title?: string | null;
          aired?: string | null;
          filler?: boolean;
          recap?: boolean;
        }>)
      : [],
    videos: Array.isArray(vidJson?.data)
      ? (vidJson.data as Array<{
          mal_id?: number;
          title?: string | null;
          images?: { jpg?: { image_url?: string | null } };
        }>)
      : [],
  };
}

async function fetchKitsuEpisodes(title: string, offset = 0) {
  const searchRes = await fetch(
    `https://kitsu.io/api/edge/anime?filter[text]=${encodeURIComponent(title)}&page[limit]=1`,
    {
      headers: { Accept: "application/vnd.api+json" },
      signal: AbortSignal.timeout(5000),
    },
  ).catch(() => null);
  if (!searchRes || !searchRes.ok) return [];
  const searchJson = await searchRes.json().catch(() => null);
  const kitsuId = searchJson?.data?.[0]?.id;
  if (!kitsuId) return [];

  const epRes = await fetch(
    `https://kitsu.io/api/edge/anime/${kitsuId}/episodes?page[limit]=20&page[offset]=${offset}&sort=number`,
    {
      headers: { Accept: "application/vnd.api+json" },
      signal: AbortSignal.timeout(5000),
    },
  ).catch(() => null);
  if (!epRes || !epRes.ok) return [];
  const epJson = await epRes.json().catch(() => null);
  return Array.isArray(epJson?.data)
    ? (epJson.data as Array<{
        attributes?: {
          number?: number | null;
          canonicalTitle?: string | null;
          titles?: { en_us?: string | null; en_jp?: string | null };
          airdate?: string | null;
          thumbnail?: { original?: string | null } | null;
        };
      }>)
    : [];
}

const ANILIST_NEXT_AIRING_BY_MAL = `
query ($malId: Int) {
  Media(idMal: $malId, type: ANIME) {
    nextAiringEpisode {
      airingAt
      episode
    }
  }
}
`;

const ANILIST_NEXT_AIRING_BY_SEARCH = `
query ($search: String) {
  Media(search: $search, type: ANIME) {
    nextAiringEpisode {
      airingAt
      episode
    }
  }
}
`;

export async function fetchNextAiringEpisode({
  malId,
  title,
}: {
  malId: number | null;
  title: string;
}): Promise<{ episode: number; airingAt: number } | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("airing", `airing:${malId ?? title}`);

  try {
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: malId ? ANILIST_NEXT_AIRING_BY_MAL : ANILIST_NEXT_AIRING_BY_SEARCH,
        variables: malId ? { malId } : { search: title },
      }),
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const next = json?.data?.Media?.nextAiringEpisode as
      | { airingAt?: number; episode?: number }
      | null
      | undefined;
    if (!next?.airingAt || !next?.episode) return null;
    return { episode: next.episode, airingAt: next.airingAt };
  } catch {
    return null;
  }
}

export async function resolveAiringEpisodeCount({
  malId,
  title,
}: {
  malId: number | null;
  title: string;
}): Promise<number | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("airing", `airing-count:${malId ?? title}`);

  const al = await fetchAniListStreaming(malId, title).catch(() => null);
  if (al?.nextAiringEpisode?.episode && al.nextAiringEpisode.episode > 1) {
    return al.nextAiringEpisode.episode - 1;
  }
  if (al?.episodes && al.episodes > 0) {
    return al.episodes;
  }
  const resolvedMalId = malId ?? al?.idMal ?? null;
  if (resolvedMalId) {
    const res = await fetch(
      `https://api.jikan.moe/v4/anime/${resolvedMalId}/episodes?page=1`,
      { signal: AbortSignal.timeout(4000) },
    ).catch(() => null);
    if (res && res.ok) {
      const json = await res.json().catch(() => null);
      const lastPage = Number(json?.pagination?.last_visible_page ?? 0);
      if (lastPage > 1) {
        return lastPage * 100;
      }
      if (Array.isArray(json?.data) && json.data.length > 0) {
        return json.data.length;
      }
    }
  }
  return null;
}

export async function syncAnimeEpisodes({
  animeId,
  malId,
  title,
  mediaKind,
  page = 1,
}: {
  animeId: string;
  malId: number | null;
  title: string;
  mediaKind: string;
  page?: number;
}): Promise<boolean> {
  if (["MANGA", "MANHWA", "MANHUA"].includes(mediaKind)) {
    return false;
  }

  const cooldownKey = `anime:${animeId}:p:${page}`;
  if (isSyncOnCooldown(cooldownKey)) {
    return false;
  }
  markSyncAttempted(cooldownKey);

  const rangeStart = (page - 1) * 100 + 1;
  const rangeEnd = page * 100;

  try {
    const byNum = new Map<number, SyncEpisodeData>();

    const anilistData =
      page === 1
        ? await fetchAniListStreaming(malId, title).catch(() => null)
        : null;
    const resolvedMalId = malId ?? anilistData?.idMal ?? null;

    if (anilistData?.streamingEpisodes?.length) {
      anilistData.streamingEpisodes.forEach((item, idx) => {
        if (!item?.title) return;
        const parsed = parseStreamingTitle(item.title, idx + 1);
        if (parsed.number < 1) return;
        byNum.set(parsed.number, {
          number: parsed.number,
          title: parsed.title,
          thumbnail: item.thumbnail || null,
          airDate: null,
        });
      });
    }

    if (resolvedMalId) {
      const jikan = await fetchJikanEpisodes(resolvedMalId, page).catch(() => ({
        episodes: [],
        videos: [],
      }));

      for (const vid of jikan.videos) {
        const num = vid.mal_id;
        if (!num || num < rangeStart || num > rangeEnd) continue;
        const existing = byNum.get(num);
        const img = vid.images?.jpg?.image_url || null;
        const parsedTitle = vid.title
          ? parseStreamingTitle(vid.title, num).title
          : `Episode ${num}`;
        byNum.set(num, {
          number: num,
          title:
            existing && existing.title !== `Episode ${num}`
              ? existing.title
              : parsedTitle,
          thumbnail: existing?.thumbnail || img,
          airDate: existing?.airDate || null,
        });
      }

      for (const ep of jikan.episodes) {
        const num = ep.mal_id;
        if (!num || num < rangeStart || num > rangeEnd) continue;
        const existing = byNum.get(num);
        const aired = ep.aired ? new Date(ep.aired) : null;
        const validAirDate =
          aired && !Number.isNaN(aired.getTime()) ? aired : null;
        const epTitle = ep.title?.trim() || `Episode ${num}`;
        byNum.set(num, {
          number: num,
          title:
            existing && existing.title !== `Episode ${num}`
              ? existing.title
              : epTitle,
          thumbnail: existing?.thumbnail || null,
          airDate: existing?.airDate || validAirDate,
          isFiller: Boolean(ep.filler),
          isRecap: Boolean(ep.recap),
        });
      }
    }

    // Fallback to Kitsu for per-episode thumbnails & titles if still missing
    const needsKitsu =
      byNum.size === 0 ||
      Array.from(byNum.values()).some(
        (x) => !x.thumbnail || x.title === `Episode ${x.number}`,
      );
    if (needsKitsu) {
      const kitsuEps = await fetchKitsuEpisodes(title, rangeStart - 1).catch(
        () => [],
      );
      for (const kEp of kitsuEps) {
        const attr = kEp.attributes;
        const num = attr?.number;
        if (!num || num < rangeStart || num > rangeEnd) continue;
        const existing = byNum.get(num);
        const kTitle =
          attr?.canonicalTitle?.trim() ||
          attr?.titles?.en_us?.trim() ||
          `Episode ${num}`;
        const kThumb = attr?.thumbnail?.original || null;
        const kAir = attr?.airdate ? new Date(attr.airdate) : null;
        const validAir = kAir && !Number.isNaN(kAir.getTime()) ? kAir : null;
        byNum.set(num, {
          number: num,
          title:
            existing && existing.title !== `Episode ${num}`
              ? existing.title
              : kTitle,
          thumbnail: existing?.thumbnail || kThumb,
          airDate: existing?.airDate || validAir,
        });
      }
    }

    if (byNum.size === 0) return false;

    const existingRows = await prisma.episode.findMany({
      where: { animeId },
      select: { number: true, title: true, thumbnail: true, airDate: true },
    });
    const existingByNum = new Map(existingRows.map((r) => [r.number, r]));

    const ops = Array.from(byNum.values())
      .sort((a, b) => a.number - b.number)
      .slice(0, 120)
      .map((item) => {
        const cur = existingByNum.get(item.number);
        if (!cur) {
          return prisma.episode.create({
            data: {
              animeId,
              number: item.number,
              title: item.title,
              thumbnail: item.thumbnail,
              airDate: item.airDate,
              status: "AIRED",
              isFiller: Boolean(item.isFiller),
              isRecap: Boolean(item.isRecap),
            },
          });
        }
        const shouldUpdateTitle =
          cur.title === `Episode ${item.number}` &&
          item.title !== `Episode ${item.number}`;
        const shouldUpdateThumb = !cur.thumbnail && Boolean(item.thumbnail);
        const shouldUpdateAirDate = !cur.airDate && Boolean(item.airDate);
        if (
          !shouldUpdateTitle &&
          !shouldUpdateThumb &&
          !shouldUpdateAirDate &&
          !item.isFiller &&
          !item.isRecap
        ) {
          return null;
        }
        return prisma.episode.update({
          where: { animeId_number: { animeId, number: item.number } },
          data: {
            ...(shouldUpdateTitle ? { title: item.title } : {}),
            ...(shouldUpdateThumb ? { thumbnail: item.thumbnail } : {}),
            ...(shouldUpdateAirDate ? { airDate: item.airDate } : {}),
            ...(item.isFiller ? { isFiller: true } : {}),
            ...(item.isRecap ? { isRecap: true } : {}),
          },
        });
      })
      .filter((op): op is NonNullable<typeof op> => op !== null);

    if (ops.length === 0) return false;

    await prisma.$transaction(ops);
    return true;
  } catch {
    return false;
  }
}

export async function syncSingleEpisodeDetail({
  animeId,
  malId,
  title,
  episodeNumber,
}: {
  animeId: string;
  malId: number | null;
  title?: string;
  episodeNumber: number;
}): Promise<{
  filler: boolean;
  recap: boolean;
  duration: number | null;
} | null> {
  if (episodeNumber < 1) return null;
  const cooldownKey = `ep:${animeId}:${episodeNumber}`;
  if (isSyncOnCooldown(cooldownKey)) {
    return null;
  }
  markSyncAttempted(cooldownKey);

  try {
    let resolvedMalId = malId;
    if (!resolvedMalId && title) {
      const al = await fetchAniListStreaming(null, title).catch(() => null);
      resolvedMalId = al?.idMal ?? null;
    }

    let epTitle: string | null = null;
    let epSynopsis: string | null = null;
    let epAirDate: Date | null = null;
    let epThumb: string | null = null;
    let filler = false;
    let recap = false;
    let duration: number | null = null;

    if (resolvedMalId) {
      const res = await fetch(
        `https://api.jikan.moe/v4/anime/${resolvedMalId}/episodes/${episodeNumber}`,
        { signal: AbortSignal.timeout(5000) },
      ).catch(() => null);
      if (res && res.ok) {
        const json = await res.json().catch(() => null);
        const data = json?.data as
          | {
              title?: string | null;
              synopsis?: string | null;
              aired?: string | null;
              duration?: number | null;
              filler?: boolean;
              recap?: boolean;
            }
          | undefined;
        if (data) {
          epTitle = data.title?.trim() || null;
          epSynopsis = data.synopsis?.trim() || null;
          filler = Boolean(data.filler);
          recap = Boolean(data.recap);
          duration = data.duration ?? null;
          if (data.aired) {
            const parsed = new Date(data.aired);
            if (!Number.isNaN(parsed.getTime())) epAirDate = parsed;
          }
        }
      }
    }

    // Fallback to Kitsu if episode synopsis or thumbnail is still missing
    if ((!epSynopsis || !epThumb) && title) {
      const searchRes = await fetch(
        `https://kitsu.io/api/edge/anime?filter[text]=${encodeURIComponent(title)}&page[limit]=1`,
        {
          headers: { Accept: "application/vnd.api+json" },
          signal: AbortSignal.timeout(5000),
        },
      ).catch(() => null);
      if (searchRes && searchRes.ok) {
        const searchJson = await searchRes.json().catch(() => null);
        const kitsuId = searchJson?.data?.[0]?.id;
        if (kitsuId) {
          const epRes = await fetch(
            `https://kitsu.io/api/edge/anime/${kitsuId}/episodes?filter[number]=${episodeNumber}`,
            {
              headers: { Accept: "application/vnd.api+json" },
              signal: AbortSignal.timeout(5000),
            },
          ).catch(() => null);
          if (epRes && epRes.ok) {
            const epJson = await epRes.json().catch(() => null);
            const attr = epJson?.data?.[0]?.attributes as
              | {
                  canonicalTitle?: string | null;
                  titles?: { en_us?: string | null };
                  synopsis?: string | null;
                  description?: string | null;
                  airdate?: string | null;
                  thumbnail?: { original?: string | null } | null;
                }
              | undefined;
            if (attr) {
              if (!epTitle) {
                epTitle =
                  attr.canonicalTitle?.trim() || attr.titles?.en_us?.trim() || null;
              }
              if (!epSynopsis) {
                epSynopsis =
                  attr.synopsis?.trim() || attr.description?.trim() || null;
              }
              if (!epThumb) {
                epThumb = attr.thumbnail?.original || null;
              }
              if (!epAirDate && attr.airdate) {
                const parsed = new Date(attr.airdate);
                if (!Number.isNaN(parsed.getTime())) epAirDate = parsed;
              }
            }
          }
        }
      }
    }

    if (!epTitle && !epSynopsis && !epAirDate && !epThumb && !filler && !recap) {
      return null;
    }

    const existing = await prisma.episode.findUnique({
      where: { animeId_number: { animeId, number: episodeNumber } },
      select: { id: true, title: true, synopsis: true, thumbnail: true, airDate: true },
    });

    if (!existing) {
      await prisma.episode.create({
        data: {
          animeId,
          number: episodeNumber,
          title: epTitle || `Episode ${episodeNumber}`,
          synopsis: epSynopsis,
          thumbnail: epThumb,
          airDate: epAirDate,
          status: "AIRED",
          isFiller: filler,
          isRecap: recap,
        },
      });
    } else {
      const nextTitle =
        existing.title === `Episode ${episodeNumber}` && epTitle
          ? epTitle
          : undefined;
      const nextSynopsis =
        !existing.synopsis && epSynopsis ? epSynopsis : undefined;
      const nextThumb = !existing.thumbnail && epThumb ? epThumb : undefined;
      const nextAirDate = !existing.airDate && epAirDate ? epAirDate : undefined;

      if (nextTitle || nextSynopsis || nextThumb || nextAirDate || filler || recap) {
        await prisma.episode.update({
          where: { id: existing.id },
          data: {
            ...(nextTitle ? { title: nextTitle } : {}),
            ...(nextSynopsis ? { synopsis: nextSynopsis } : {}),
            ...(nextThumb ? { thumbnail: nextThumb } : {}),
            ...(nextAirDate ? { airDate: nextAirDate } : {}),
            ...(filler ? { isFiller: true } : {}),
            ...(recap ? { isRecap: true } : {}),
          },
        });
      }
    }

    return { filler, recap, duration };
  } catch {
    return null;
  }
}

export async function fetchEpisodeGalleryImages({
  episodeThumb,
  episodeImages,
  bannerImage,
  coverImage,
}: {
  malId?: number | null;
  episodeThumb: string | null;
  episodeImages?: unknown;
  bannerImage: string | null;
  coverImage: string;
  featuredImages?: unknown;
}): Promise<string[]> {
  // Prefer only images belonging to this specific episode
  const seen = new Set<string>();
  if (episodeThumb && episodeThumb.startsWith("http")) {
    seen.add(episodeThumb);
  }
  if (Array.isArray(episodeImages)) {
    for (const img of episodeImages) {
      if (typeof img === "string" && img.startsWith("http")) {
        seen.add(img);
      }
    }
  }
  if (seen.size > 0) {
    return Array.from(seen).slice(0, 12);
  }
  if (bannerImage && bannerImage.startsWith("http")) {
    return [bannerImage];
  }
  return coverImage.startsWith("http") ? [coverImage] : [];
}
