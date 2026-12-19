import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const animeId = (searchParams.get("animeId") || "").trim();
  if (!animeId) {
    return NextResponse.json({ error: "animeId is required" }, { status: 400 });
  }

  try {
    const episodes = await prisma.episode.findMany({
      where: { animeId },
      orderBy: { number: "asc" },
      select: {
        id: true,
        animeId: true,
        number: true,
        title: true,
        synopsis: true,
        thumbnail: true,
        status: true,
        isFiller: true,
        isRecap: true,
        ratingAvg: true,
        ratingCount: true,
        _count: { select: { comments: true } },
      },
    });
    return NextResponse.json({ episodes });
  } catch (err) {
    console.error("Admin episodes GET error:", err);
    return NextResponse.json({ error: "Could not load episodes." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const animeId = String(body.animeId || "").trim();
    if (!animeId) {
      return NextResponse.json({ error: "animeId is required" }, { status: 400 });
    }

    if (body.mode === "bulk_generate") {
      const count = Math.min(2000, Math.max(1, Number(body.count) || 0));
      if (!count) {
        return NextResponse.json({ error: "Valid episode count is required" }, { status: 400 });
      }

      const existing = await prisma.episode.findMany({
        where: { animeId },
        select: { number: true },
      });
      const existingNums = new Set(existing.map((e) => e.number));
      const toCreate = [];
      for (let i = 1; i <= count; i++) {
        if (!existingNums.has(i)) {
          toCreate.push({
            animeId,
            number: i,
            title: `Episode ${i}`,
            status: "AIRED",
          });
        }
      }

      if (toCreate.length > 0) {
        await prisma.episode.createMany({ data: toCreate, skipDuplicates: true });
      }

      const episodes = await prisma.episode.findMany({
        where: { animeId },
        orderBy: { number: "asc" },
        select: {
          id: true,
          animeId: true,
          number: true,
          title: true,
          synopsis: true,
          thumbnail: true,
          status: true,
          isFiller: true,
          isRecap: true,
          ratingAvg: true,
          ratingCount: true,
          _count: { select: { comments: true } },
        },
      });
      return NextResponse.json({ ok: true, createdCount: toCreate.length, episodes });
    }

    const number = Number(body.number);
    const title = String(body.title || "").trim() || `Episode ${number}`;
    if (!Number.isInteger(number) || number < 1) {
      return NextResponse.json({ error: "Episode number must be >= 1" }, { status: 400 });
    }

    const episode = await prisma.episode.upsert({
      where: { animeId_number: { animeId, number } },
      update: {
        title,
        synopsis: body.synopsis ? String(body.synopsis).trim() : null,
        thumbnail: body.thumbnail ? String(body.thumbnail).trim() : null,
        status: body.status ? String(body.status).trim() : "AIRED",
        isFiller: Boolean(body.isFiller),
        isRecap: Boolean(body.isRecap),
      },
      create: {
        animeId,
        number,
        title,
        synopsis: body.synopsis ? String(body.synopsis).trim() : null,
        thumbnail: body.thumbnail ? String(body.thumbnail).trim() : null,
        status: body.status ? String(body.status).trim() : "AIRED",
        isFiller: Boolean(body.isFiller),
        isRecap: Boolean(body.isRecap),
      },
      select: {
        id: true,
        animeId: true,
        number: true,
        title: true,
        synopsis: true,
        thumbnail: true,
        status: true,
        isFiller: true,
        isRecap: true,
        ratingAvg: true,
        ratingCount: true,
        _count: { select: { comments: true } },
      },
    });

    return NextResponse.json({ ok: true, episode });
  } catch (err) {
    console.error("Admin episodes POST error:", err);
    return NextResponse.json({ error: "Could not save episode." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const id = String(body.id || "").trim();
    if (!id) {
      return NextResponse.json({ error: "Episode id is required" }, { status: 400 });
    }

    const updated = await prisma.episode.update({
      where: { id },
      data: {
        title: typeof body.title === "string" && body.title.trim() ? body.title.trim() : undefined,
        synopsis: typeof body.synopsis === "string" ? body.synopsis.trim() || null : undefined,
        thumbnail: typeof body.thumbnail === "string" ? body.thumbnail.trim() || null : undefined,
        status: typeof body.status === "string" && body.status.trim() ? body.status.trim() : undefined,
        isFiller: typeof body.isFiller === "boolean" ? body.isFiller : undefined,
        isRecap: typeof body.isRecap === "boolean" ? body.isRecap : undefined,
      },
      select: {
        id: true,
        animeId: true,
        number: true,
        title: true,
        synopsis: true,
        thumbnail: true,
        status: true,
        isFiller: true,
        isRecap: true,
        ratingAvg: true,
        ratingCount: true,
        _count: { select: { comments: true } },
      },
    });

    return NextResponse.json({ ok: true, episode: updated });
  } catch (err) {
    console.error("Admin episodes PATCH error:", err);
    return NextResponse.json({ error: "Could not update episode." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = (searchParams.get("id") || "").trim();
    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    await prisma.episode.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Admin episodes DELETE error:", err);
    return NextResponse.json({ error: "Could not delete episode." }, { status: 500 });
  }
}
