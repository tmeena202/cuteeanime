import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  isSyncOnCooldown,
  syncAnimeEpisodes,
  syncSingleEpisodeDetail,
} from "@/lib/episodes-sync";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const mode = body.mode === "episode" ? "episode" : "anime";
    const animeId = String(body.animeId || "").trim();

    if (!animeId) {
      return NextResponse.json({ error: "animeId is required" }, { status: 400 });
    }

    const anime = await prisma.anime.findUnique({
      where: { id: animeId },
      select: { id: true, malId: true, title: true, mediaKind: true },
    });
    if (!anime) {
      return NextResponse.json({ error: "Anime not found" }, { status: 404 });
    }

    if (mode === "episode") {
      const episodeNumber = Math.floor(Number(body.episodeNumber || 0));
      if (!Number.isInteger(episodeNumber) || episodeNumber < 1) {
        return NextResponse.json({ error: "Valid episodeNumber required" }, { status: 400 });
      }

      const cooldownKey = `ep:${anime.id}:${episodeNumber}`;
      if (isSyncOnCooldown(cooldownKey)) {
        return NextResponse.json({ synced: false, cooldown: true });
      }

      const existing = await prisma.episode.findUnique({
        where: { animeId_number: { animeId: anime.id, number: episodeNumber } },
        select: { thumbnail: true, synopsis: true },
      });

      let listSynced = false;
      if (!existing || !existing.thumbnail) {
        listSynced = await syncAnimeEpisodes({
          animeId: anime.id,
          malId: anime.malId,
          title: anime.title,
          mediaKind: anime.mediaKind,
          page: Math.ceil(episodeNumber / 100),
        });
      }

      const detailMeta = await syncSingleEpisodeDetail({
        animeId: anime.id,
        malId: anime.malId,
        title: anime.title,
        episodeNumber,
      });

      return NextResponse.json({
        synced: Boolean(listSynced || detailMeta),
        extraMeta: detailMeta,
      });
    }

    const page = Math.max(1, Math.floor(Number(body.page || 1) || 1));
    const cooldownKey = `anime:${anime.id}:p:${page}`;
    if (isSyncOnCooldown(cooldownKey)) {
      return NextResponse.json({ synced: false, cooldown: true, episodes: [] });
    }

    const synced = await syncAnimeEpisodes({
      animeId: anime.id,
      malId: anime.malId,
      title: anime.title,
      mediaKind: anime.mediaKind,
      page,
    });

    if (!synced) {
      return NextResponse.json({ synced: false, episodes: [] });
    }

    const rangeStart = (page - 1) * 100 + 1;
    const rangeEnd = page * 100;
    const episodes = await prisma.episode.findMany({
      where: {
        animeId: anime.id,
        number: { gte: rangeStart, lte: rangeEnd },
      },
      orderBy: { number: "asc" },
      include: { _count: { select: { comments: true } } },
    });

    return NextResponse.json({
      synced: true,
      episodes: episodes.map((ep) => ({
        id: ep.id,
        number: ep.number,
        title: ep.title,
        synopsis: ep.synopsis,
        thumbnail: ep.thumbnail,
        status: ep.status,
        airDate: ep.airDate ? ep.airDate.toISOString() : null,
        isFiller: ep.isFiller,
        isRecap: ep.isRecap,
        ratingAvg: ep.ratingAvg,
        ratingCount: ep.ratingCount,
        commentCount: ep._count.comments,
        comments: [],
      })),
    });
  } catch (err) {
    console.error("Background episode sync error:", err);
    return NextResponse.json({ synced: false }, { status: 500 });
  }
}
