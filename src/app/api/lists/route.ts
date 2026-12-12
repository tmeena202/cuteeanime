import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  try {
    const body = await req.json();

    // Add or remove an anime from an existing list
    if (body.action === "addItem" || body.action === "removeItem") {
      const listId = String(body.listId || "");
      const animeId = String(body.animeId || "");
      const note = body.note ? String(body.note).trim() : null;

      const list = await prisma.customList.findUnique({
        where: { id: listId },
        select: { userId: true },
      });
      if (!list || list.userId !== user.id) {
        return NextResponse.json({ error: "List not found." }, { status: 404 });
      }

      if (body.action === "removeItem") {
        await prisma.customListItem.deleteMany({
          where: { listId, animeId },
        });
        return NextResponse.json({ ok: true });
      }

      await prisma.customListItem.upsert({
        where: { listId_animeId: { listId, animeId } },
        update: { note },
        create: { listId, animeId, note },
      });
      return NextResponse.json({ ok: true });
    }

    // Create a new list
    const title = String(body.title || "").trim();
    const description = body.description ? String(body.description).trim() : null;
    const isPublic = body.isPublic !== false;

    if (title.length < 3) {
      return NextResponse.json(
        { error: "List title must be at least 3 characters." },
        { status: 400 }
      );
    }

    const baseSlug = slugify(title) || `list-${Date.now()}`;
    const existing = await prisma.customList.findUnique({
      where: { userId_slug: { userId: user.id, slug: baseSlug } },
      select: { id: true },
    });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const list = await prisma.customList.create({
      data: {
        userId: user.id,
        title,
        slug,
        description,
        isPublic,
      },
    });

    return NextResponse.json({ ok: true, list });
  } catch (err) {
    console.error("Lists POST error:", err);
    return NextResponse.json({ error: "Could not update list." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }

  await prisma.customList.deleteMany({
    where: { id, userId: user.id },
  });

  return NextResponse.json({ ok: true });
}
