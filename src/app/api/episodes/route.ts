import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { syncAnimeEpisodes } from "@/lib/episodes-sync";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const animeId = searchParams.get("animeId") || "";
  const episodeId = searchParams.get("episodeId") || "";
  const rawPage = Number(searchParams.get("page") || 1);
  const rawLimit = Number(searchParams.get("limit") || 20);

  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit = [10, 20, 50, 100].includes(rawLimit) ? rawLimit : 20;

  if (!animeId && !episodeId) {
    return NextResponse.json(
      { error: "animeId or episodeId is required" },
      { status: 400 },
    );
  }

  try {
    if (animeId) {
      const rawEpPage = Number(searchParams.get("epPage") || 0);
      if (Number.isInteger(rawEpPage) && rawEpPage > 0) {
        const rangeStart = (rawEpPage - 1) * 100 + 1;
        const rangeEnd = rawEpPage * 100;

        let rangeEpisodes = await prisma.episode.findMany({
          where: {
            animeId,
            number: { gte: rangeStart, lte: rangeEnd },
          },
          orderBy: { number: "asc" },
          include: { _count: { select: { comments: true } } },
        });

        if (rangeEpisodes.length === 0) {
          const anime = await prisma.anime.findUnique({
            where: { id: animeId },
            select: { malId: true, title: true, mediaKind: true },
          });
          if (anime) {
            const synced = await syncAnimeEpisodes({
              animeId,
              malId: anime.malId,
              title: anime.title,
              mediaKind: anime.mediaKind,
              page: rawEpPage,
            });
            if (synced) {
              rangeEpisodes = await prisma.episode.findMany({
                where: {
                  animeId,
                  number: { gte: rangeStart, lte: rangeEnd },
                },
                orderBy: { number: "asc" },
                include: { _count: { select: { comments: true } } },
              });
            }
          }
        }

        return NextResponse.json({
          episodes: rangeEpisodes.map((episode) => ({
            id: episode.id,
            number: episode.number,
            title: episode.title,
            synopsis: episode.synopsis,
            thumbnail: episode.thumbnail,
            status: episode.status,
            airDate: episode.airDate ? episode.airDate.toISOString() : null,
            isFiller: episode.isFiller,
            isRecap: episode.isRecap,
            ratingAvg: episode.ratingAvg,
            ratingCount: episode.ratingCount,
            commentCount: episode._count.comments,
            comments: [],
          })),
        });
      }

      const [episodes, total] = await Promise.all([
        prisma.episode.findMany({
          where: { animeId },
          skip: (page - 1) * limit,
          take: limit,
          orderBy: { number: "asc" },
          include: { _count: { select: { comments: true } } },
        }),
        prisma.episode.count({ where: { animeId } }),
      ]);

      return NextResponse.json({
        episodes: episodes.map((episode) => ({
          id: episode.id,
          number: episode.number,
          title: episode.title,
          synopsis: episode.synopsis,
          thumbnail: episode.thumbnail,
          status: episode.status,
          airDate: episode.airDate ? episode.airDate.toISOString() : null,
          commentCount: episode._count.comments,
          comments: [],
        })),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
          hasMore: page * limit < total,
        },
      });
    }

    const [comments, total] = await Promise.all([
      prisma.episodeComment.findMany({
        where: { episodeId },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: { user: { select: { username: true } } },
      }),
      prisma.episodeComment.count({ where: { episodeId } }),
    ]);

    return NextResponse.json({
      comments: comments.map((comment) => ({
        id: comment.id,
        content: comment.content,
        timestamp: comment.timestamp,
        hasSpoilers: comment.hasSpoilers,
        createdAt: comment.createdAt.toISOString(),
        username: comment.user.username,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        hasMore: page * limit < total,
      },
    });
  } catch (err) {
    console.error("Episode comments GET error:", err);
    return NextResponse.json(
      { error: "Could not load comments." },
      { status: 500 },
    );
  }
}

async function resolveOrCreateEpisodeId(body: {
  episodeId?: unknown;
  animeId?: unknown;
  episodeNumber?: unknown;
}): Promise<string | null> {
  const existingId = String(body.episodeId || "");
  if (existingId) return existingId;

  const animeId = String(body.animeId || "");
  const episodeNumber = Number(body.episodeNumber || 0);
  if (!animeId || !Number.isFinite(episodeNumber) || episodeNumber < 1) {
    return null;
  }

  const ep = await prisma.episode.upsert({
    where: {
      animeId_number: {
        animeId,
        number: Math.floor(episodeNumber),
      },
    },
    update: {},
    create: {
      animeId,
      number: Math.floor(episodeNumber),
      title: `Episode ${Math.floor(episodeNumber)}`,
    },
    select: { id: true },
  });
  return ep.id;
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in first." },
      { status: 401 },
    );
  }

  try {
    const body = await req.json();

    if (body.action === "rate") {
      const episodeId = await resolveOrCreateEpisodeId(body);
      const rawScore = Number(body.score);
      if (!episodeId || !Number.isFinite(rawScore) || rawScore < 1 || rawScore > 10) {
        return NextResponse.json(
          { error: "Score must be between 1.0 and 10.0." },
          { status: 400 },
        );
      }
      const score = Math.round(rawScore * 10) / 10;

      await prisma.episodeRating.upsert({
        where: { userId_episodeId: { userId: user.id, episodeId } },
        update: { score },
        create: { userId: user.id, episodeId, score },
      });

      const stats = await prisma.episodeRating.aggregate({
        where: { episodeId },
        _avg: { score: true },
        _count: { score: true },
      });

      const ratingAvg = Math.round((stats._avg.score ?? 0) * 10) / 10;
      const ratingCount = stats._count.score;

      await prisma.episode.update({
        where: { id: episodeId },
        data: { ratingAvg, ratingCount },
      });

      return NextResponse.json({
        ok: true,
        episodeId,
        score,
        ratingAvg,
        ratingCount,
      });
    }

    if (body.action === "react") {
      const episodeId = await resolveOrCreateEpisodeId(body);
      const emoji = String(body.emoji || "").trim();
      const allowed = new Set(["🔥 Peak", "😭 Emotional", "🤯 Plot Twist", "⚔️ Sakuga"]);
      if (!episodeId || !allowed.has(emoji)) {
        return NextResponse.json(
          { error: "Invalid reaction." },
          { status: 400 },
        );
      }

      const existing = await prisma.episodeReaction.findUnique({
        where: { userId_episodeId_emoji: { userId: user.id, episodeId, emoji } },
        select: { id: true },
      });

      let active = false;
      if (existing) {
        await prisma.episodeReaction.delete({ where: { id: existing.id } });
      } else {
        await prisma.episodeReaction.create({
          data: { userId: user.id, episodeId, emoji },
        });
        active = true;
      }

      const grouped = await prisma.episodeReaction.groupBy({
        by: ["emoji"],
        where: { episodeId },
        _count: { emoji: true },
      });

      return NextResponse.json({
        ok: true,
        episodeId,
        emoji,
        active,
        counts: Object.fromEntries(grouped.map((g) => [g.emoji, g._count.emoji])),
      });
    }

    if (body.action === "mvp") {
      const episodeId = await resolveOrCreateEpisodeId(body);
      const characterName = String(body.characterName || "").trim().slice(0, 120);
      const characterImage = body.characterImage
        ? String(body.characterImage).trim()
        : null;
      if (!episodeId || !characterName) {
        return NextResponse.json(
          { error: "Character name is required." },
          { status: 400 },
        );
      }

      await prisma.episodeMvpVote.upsert({
        where: { userId_episodeId: { userId: user.id, episodeId } },
        update: { characterName, characterImage },
        create: {
          userId: user.id,
          episodeId,
          characterName,
          characterImage,
        },
      });

      const grouped = await prisma.episodeMvpVote.groupBy({
        by: ["characterName"],
        where: { episodeId },
        _count: { characterName: true },
      });

      return NextResponse.json({
        ok: true,
        episodeId,
        votedCharacter: characterName,
        counts: Object.fromEntries(
          grouped.map((g) => [g.characterName, g._count.characterName]),
        ),
      });
    }

    if (body.action === "voteComment") {
      const commentId = String(body.commentId || "");
      if (!commentId) {
        return NextResponse.json(
          { error: "commentId is required." },
          { status: 400 },
        );
      }

      const existing = await prisma.episodeCommentVote.findUnique({
        where: { userId_commentId: { userId: user.id, commentId } },
        select: { id: true },
      });

      let voted = false;
      if (existing) {
        await prisma.episodeCommentVote.delete({ where: { id: existing.id } });
      } else {
        await prisma.episodeCommentVote.create({
          data: { userId: user.id, commentId },
        });
        voted = true;
      }

      const totalVotes = await prisma.episodeCommentVote.count({
        where: { commentId },
      });

      await prisma.episodeComment.update({
        where: { id: commentId },
        data: { helpfulCount: totalVotes },
      });

      return NextResponse.json({
        ok: true,
        commentId,
        voted,
        helpfulCount: totalVotes,
      });
    }

    if (body.action === "note") {
      const episodeId = await resolveOrCreateEpisodeId(body);
      const content = String(body.content || "").trim().slice(0, 2000);
      if (!episodeId) {
        return NextResponse.json(
          { error: "Episode reference is required." },
          { status: 400 },
        );
      }

      if (!content) {
        await prisma.episodeNote.deleteMany({
          where: { userId: user.id, episodeId },
        });
        return NextResponse.json({ ok: true, episodeId, content: "" });
      }

      await prisma.episodeNote.upsert({
        where: { userId_episodeId: { userId: user.id, episodeId } },
        update: { content },
        create: { userId: user.id, episodeId, content },
      });

      return NextResponse.json({ ok: true, episodeId, content });
    }

    if (body.action === "addFrame") {
      if (user.role !== "ADMIN") {
        return NextResponse.json(
          { error: "Admin access required." },
          { status: 403 },
        );
      }
      const episodeId = await resolveOrCreateEpisodeId(body);
      const imageUrl = String(body.imageUrl || "").trim();
      if (!episodeId || !imageUrl.startsWith("http")) {
        return NextResponse.json(
          { error: "Valid image URL is required." },
          { status: 400 },
        );
      }

      const ep = await prisma.episode.findUnique({
        where: { id: episodeId },
        select: { thumbnail: true, images: true },
      });
      const existingImages = Array.isArray(ep?.images)
        ? (ep.images as string[]).filter((x) => typeof x === "string")
        : [];
      const nextImages = Array.from(new Set([...existingImages, imageUrl])).slice(
        0,
        12,
      );

      await prisma.episode.update({
        where: { id: episodeId },
        data: {
          images: nextImages,
          ...(!ep?.thumbnail ? { thumbnail: imageUrl } : {}),
        },
      });

      return NextResponse.json({ ok: true, episodeId, images: nextImages });
    }

    if (body.action === "comment") {
      const episodeId = await resolveOrCreateEpisodeId(body);
      const content = String(body.content || "").trim();
      const hasSpoilers = Boolean(body.hasSpoilers);
      const parentId = body.parentId ? String(body.parentId) : null;
      const rawTs = body.timestamp ? String(body.timestamp).trim() : "";
      const timestamp = /^\d{1,3}:\d{2}$/.test(rawTs) ? rawTs : null;

      if (!episodeId || content.length < 3) {
        return NextResponse.json(
          { error: "Comment must be at least 3 characters." },
          { status: 400 },
        );
      }

      const comment = await prisma.episodeComment.create({
        data: {
          episodeId,
          userId: user.id,
          parentId,
          content,
          timestamp,
          hasSpoilers,
        },
      });

      return NextResponse.json({
        ok: true,
        episodeId,
        comment: {
          id: comment.id,
          parentId: comment.parentId,
          content: comment.content,
          timestamp: comment.timestamp,
          hasSpoilers: comment.hasSpoilers,
          helpfulCount: 0,
          hasVoted: false,
          createdAt: comment.createdAt.toISOString(),
          username: user.username,
        },
      });
    }

    // Admin: create or update an episode
    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Admin access required." },
        { status: 403 },
      );
    }

    const animeId = String(body.animeId || "");
    const number = Number(body.number || 0);
    const title = String(body.title || "").trim();
    const synopsis = body.synopsis ? String(body.synopsis).trim() : null;
    const thumbnail = body.thumbnail ? String(body.thumbnail).trim() : null;
    const status = ["AIRED", "AIRING", "UPCOMING"].includes(body.status)
      ? String(body.status)
      : "AIRED";
    const airDate = body.airDate ? new Date(body.airDate) : null;

    if (!animeId || number < 1 || !title) {
      return NextResponse.json(
        { error: "animeId, episode number, and title are required." },
        { status: 400 },
      );
    }

    const episode = await prisma.episode.upsert({
      where: { animeId_number: { animeId, number } },
      update: { title, synopsis, thumbnail, status, airDate },
      create: { animeId, number, title, synopsis, thumbnail, status, airDate },
    });

    return NextResponse.json({
      ok: true,
      episode: {
        id: episode.id,
        number: episode.number,
        title: episode.title,
        synopsis: episode.synopsis,
        thumbnail: episode.thumbnail,
        status: episode.status,
        airDate: episode.airDate ? episode.airDate.toISOString() : null,
        commentCount: 0,
        comments: [],
      },
    });
  } catch (err) {
    console.error("Episodes POST error:", err);
    return NextResponse.json({ error: "Request failed." }, { status: 500 });
  }
}
