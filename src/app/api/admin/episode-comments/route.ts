import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const id = String(body.id || "").trim();
    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    const updated = await prisma.episodeComment.update({
      where: { id },
      data: {
        hasSpoilers: typeof body.hasSpoilers === "boolean" ? body.hasSpoilers : undefined,
      },
      select: { id: true, hasSpoilers: true },
    });

    return NextResponse.json({ ok: true, comment: updated });
  } catch (err) {
    console.error("Admin episode-comments PATCH error:", err);
    return NextResponse.json({ error: "Could not update comment." }, { status: 500 });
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

    await prisma.episodeComment.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Admin episode-comments DELETE error:", err);
    return NextResponse.json({ error: "Could not delete comment." }, { status: 500 });
  }
}
