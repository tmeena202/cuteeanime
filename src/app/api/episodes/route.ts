import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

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

    if (body.action === "comment") {
      let episodeId = String(body.episodeId || "");
      const animeId = String(body.animeId || "");
      const episodeNumber = Number(body.episodeNumber || 0);
      const content = String(body.content || "").trim();
      const hasSpoilers = Boolean(body.hasSpoilers);

      if (content.length < 3) {
        return NextResponse.json(
          { error: "Comment must be at least 3 characters." },
          { status: 400 },
        );
      }

      if (!episodeId) {
        if (!animeId || !Number.isFinite(episodeNumber) || episodeNumber < 1) {
          return NextResponse.json(
            { error: "Episode reference is required." },
            { status: 400 },
          );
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
        episodeId = ep.id;
      }

      const comment = await prisma.episodeComment.create({
        data: {
          episodeId,
          userId: user.id,
          content,
          hasSpoilers,
        },
      });

      return NextResponse.json({
        ok: true,
        episodeId,
        comment: {
          id: comment.id,
          content: comment.content,
          hasSpoilers: comment.hasSpoilers,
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
