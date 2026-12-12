import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import type { WatchStatus } from "@/generated/prisma/client";

const VALID_STATUSES = [
  "WATCHING",
  "PLAN_TO_WATCH",
  "COMPLETED",
  "ON_HOLD",
  "DROPPED",
];

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const animeId = String(body.animeId || "");
    const status = VALID_STATUSES.includes(body.status)
      ? (body.status as WatchStatus)
      : "PLAN_TO_WATCH";
    const episodesWatched = Math.max(0, Number(body.episodesWatched ?? 0));
    const chaptersRead = Math.max(0, Number(body.chaptersRead ?? 0));
    const rewatchCount =
      typeof body.rewatchCount === "number"
        ? Math.max(0, body.rewatchCount)
        : undefined;
    const notes =
      typeof body.notes === "string" ? body.notes.trim() || null : undefined;

    if (!animeId) {
      return NextResponse.json(
        { error: "animeId is required" },
        { status: 400 },
      );
    }

    const existing = await prisma.bookmark.findUnique({
      where: { userId_animeId: { userId: user.id, animeId } },
      select: { finishedAt: true },
    });

    const finishedAt =
      status === "COMPLETED"
        ? (existing?.finishedAt ?? new Date())
        : (existing?.finishedAt ?? null);

    const bookmark = await prisma.bookmark.upsert({
      where: { userId_animeId: { userId: user.id, animeId } },
      update: {
        status,
        episodesWatched,
        chaptersRead,
        finishedAt,
        ...(rewatchCount !== undefined ? { rewatchCount } : {}),
        ...(notes !== undefined ? { notes } : {}),
      },
      create: {
        userId: user.id,
        animeId,
        status,
        episodesWatched,
        chaptersRead,
        rewatchCount: rewatchCount ?? 0,
        finishedAt,
        notes: notes ?? null,
      },
    });

    const count = await prisma.bookmark.count({ where: { animeId } });
    await prisma.anime.update({
      where: { id: animeId },
      data: { bookmarkCount: count },
    });

    return NextResponse.json({ ok: true, bookmark });
  } catch (err) {
    console.error("Bookmark POST error:", err);
    return NextResponse.json(
      { error: "Failed to save bookmark" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const animeId = searchParams.get("animeId") || "";
  if (!animeId) {
    return NextResponse.json({ error: "animeId is required" }, { status: 400 });
  }

  await prisma.bookmark.deleteMany({
    where: { userId: user.id, animeId },
  });

  const count = await prisma.bookmark.count({ where: { animeId } });
  await prisma.anime.update({
    where: { id: animeId },
    data: { bookmarkCount: count },
  });

  return NextResponse.json({ ok: true });
}
