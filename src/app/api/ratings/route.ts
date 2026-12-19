import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { recalculateAnimeRank } from "@/lib/ranking";

function clampCategoryScore(val: unknown): number | null {
  if (val === undefined || val === null || val === "") return null;
  const num = Number(val);
  if (!Number.isFinite(num)) return null;
  return Math.min(10, Math.max(1, Math.round(num * 10) / 10));
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to rate." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const animeId = String(body.animeId || "");
    const story = clampCategoryScore(body.story);
    const animation = clampCategoryScore(body.animation);
    const soundtrack = clampCategoryScore(body.soundtrack);
    const characters = clampCategoryScore(body.characters);

    const catVals = [story, animation, soundtrack, characters].filter(
      (v): v is number => v !== null,
    );

    const raw =
      body.score !== undefined && body.score !== null
        ? Number(body.score)
        : catVals.length > 0
          ? catVals.reduce((a, b) => a + b, 0) / catVals.length
          : 0;
    const score = Math.min(10, Math.max(1, Math.round(raw * 10) / 10));

    if (!animeId || !Number.isFinite(raw) || raw <= 0) {
      return NextResponse.json(
        { error: "animeId and score (1-10) are required." },
        { status: 400 }
      );
    }

    const categoryFields =
      catVals.length > 0
        ? {
            ...(story !== null ? { story } : {}),
            ...(animation !== null ? { animation } : {}),
            ...(soundtrack !== null ? { soundtrack } : {}),
            ...(characters !== null ? { characters } : {}),
          }
        : {};

    await prisma.rating.upsert({
      where: { userId_animeId: { userId: user.id, animeId } },
      update: { score, ...categoryFields },
      create: { userId: user.id, animeId, score, ...categoryFields },
    });

    const [{ ratingAvg, ratingCount, rankScore }, catAgg] = await Promise.all([
      recalculateAnimeRank(animeId),
      prisma.rating.aggregate({
        where: { animeId },
        _avg: {
          story: true,
          animation: true,
          soundtrack: true,
          characters: true,
        },
      }),
    ]);

    return NextResponse.json({
      ok: true,
      score,
      ratingAvg,
      totalRatings: ratingCount,
      rankScore,
      categoryAverages: {
        story: catAgg._avg.story ? Math.round(catAgg._avg.story * 10) / 10 : null,
        animation: catAgg._avg.animation
          ? Math.round(catAgg._avg.animation * 10) / 10
          : null,
        soundtrack: catAgg._avg.soundtrack
          ? Math.round(catAgg._avg.soundtrack * 10) / 10
          : null,
        characters: catAgg._avg.characters
          ? Math.round(catAgg._avg.characters * 10) / 10
          : null,
      },
    });
  } catch (err) {
    console.error("Rating POST error:", err);
    return NextResponse.json(
      { error: "Could not save rating." },
      { status: 500 }
    );
  }
}
