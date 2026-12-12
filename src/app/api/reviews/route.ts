import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { recalculateAnimeRank } from "@/lib/ranking";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to post a review." },
      { status: 401 },
    );
  }

  try {
    const body = await req.json();
    const animeId = String(body.animeId || "");
    const rating = Math.min(
      10,
      Math.max(1, Math.round(Number(body.rating || 8))),
    );
    const title = String(body.title || "").trim();
    const content = String(body.content || "").trim();
    const hasSpoilers = Boolean(body.hasSpoilers);

    if (!animeId || title.length < 3 || content.length < 15) {
      return NextResponse.json(
        { error: "Please provide a title (3+ chars) and review (15+ chars)." },
        { status: 400 },
      );
    }

    const review = await prisma.review.upsert({
      where: { userId_animeId: { userId: user.id, animeId } },
      update: { rating, title, content, hasSpoilers },
      create: { userId: user.id, animeId, rating, title, content, hasSpoilers },
    });

    await prisma.rating.upsert({
      where: { userId_animeId: { userId: user.id, animeId } },
      update: { score: rating },
      create: { userId: user.id, animeId, score: rating },
    });

    const [reviewCount] = await Promise.all([
      prisma.review.count({ where: { animeId } }),
      recalculateAnimeRank(animeId),
    ]);

    await prisma.anime.update({
      where: { id: animeId },
      data: { reviewCount },
    });

    return NextResponse.json({
      ok: true,
      review: {
        id: review.id,
        rating: review.rating,
        title: review.title,
        content: review.content,
        hasSpoilers: review.hasSpoilers,
        createdAt: review.createdAt.toISOString(),
        user: {
          id: user.id,
          username: user.username,
          isSubscriber: user.isSubscriber,
        },
      },
    });
  } catch (err) {
    console.error("Review POST error:", err);
    return NextResponse.json(
      { error: "Could not save review." },
      { status: 500 },
    );
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const animeId = searchParams.get("animeId") || "";
  const rawPage = Number(searchParams.get("page") || 1);
  const rawLimit = Number(searchParams.get("limit") || 20);
  const sort = ["helpful", "newest", "rating"].includes(
    searchParams.get("sort") || "",
  )
    ? (searchParams.get("sort") as "helpful" | "newest" | "rating")
    : "helpful";

  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit = [10, 20, 50].includes(rawLimit) ? rawLimit : 20;

  if (!animeId) {
    return NextResponse.json({ error: "animeId is required" }, { status: 400 });
  }

  try {
    const user = await getCurrentUser();
    const orderBy =
      sort === "newest"
        ? [{ createdAt: "desc" as const }]
        : sort === "rating"
          ? [{ rating: "desc" as const }, { createdAt: "desc" as const }]
          : [{ helpfulCount: "desc" as const }, { createdAt: "desc" as const }];

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where: { animeId },
        skip: (page - 1) * limit,
        take: limit,
        orderBy,
        include: {
          user: {
            select: {
              id: true,
              username: true,
              subscription: { select: { status: true } },
            },
          },
        },
      }),
      prisma.review.count({ where: { animeId } }),
    ]);

    const votes = user
      ? await prisma.reviewVote.findMany({
          where: {
            userId: user.id,
            reviewId: { in: reviews.map((review) => review.id) },
          },
          select: { reviewId: true },
        })
      : [];
    const votedReviewIds = new Set(votes.map((vote) => vote.reviewId));

    return NextResponse.json({
      reviews: reviews.map((review) => ({
        id: review.id,
        rating: review.rating,
        title: review.title,
        content: review.content,
        hasSpoilers: review.hasSpoilers,
        helpfulCount: review.helpfulCount,
        hasVoted: votedReviewIds.has(review.id),
        createdAt: review.createdAt.toISOString(),
        user: {
          id: review.user.id,
          username: review.user.username,
          isSubscriber: review.user.subscription?.status === "ACTIVE",
        },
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
    console.error("Review GET error:", err);
    return NextResponse.json(
      { error: "Could not load reviews." },
      { status: 500 },
    );
  }
}
