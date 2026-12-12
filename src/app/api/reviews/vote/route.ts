import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to vote on reviews." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const reviewId = String(body.reviewId || "");
    if (!reviewId) {
      return NextResponse.json({ error: "reviewId is required" }, { status: 400 });
    }

    const existing = await prisma.reviewVote.findUnique({
      where: { userId_reviewId: { userId: user.id, reviewId } },
    });

    let voted = false;
    if (existing) {
      await prisma.reviewVote.delete({ where: { id: existing.id } });
    } else {
      await prisma.reviewVote.create({
        data: { userId: user.id, reviewId },
      });
      voted = true;
    }

    const helpfulCount = await prisma.reviewVote.count({ where: { reviewId } });
    await prisma.review.update({
      where: { id: reviewId },
      data: { helpfulCount },
    });

    return NextResponse.json({ ok: true, voted, helpfulCount });
  } catch (err) {
    console.error("Review vote error:", err);
    return NextResponse.json({ error: "Could not record vote." }, { status: 500 });
  }
}
