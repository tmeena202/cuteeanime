import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { recalculateAnimeRank } from "@/lib/ranking";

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
    const raw = Number(body.score || 0);
    const score = Math.min(10, Math.max(1, Math.round(raw * 10) / 10));

    if (!animeId || !score) {
      return NextResponse.json(
        { error: "animeId and score (1-10) are required." },
        { status: 400 }
      );
    }

    await prisma.rating.upsert({
      where: { userId_animeId: { userId: user.id, animeId } },
      update: { score },
      create: { userId: user.id, animeId, score },
    });

    const { ratingAvg, ratingCount, rankScore } = await recalculateAnimeRank(animeId);

    return NextResponse.json({
      ok: true,
      score,
      ratingAvg,
      totalRatings: ratingCount,
      rankScore,
    });
  } catch (err) {
    console.error("Rating POST error:", err);
    return NextResponse.json(
      { error: "Could not save rating." },
      { status: 500 }
    );
  }
}
