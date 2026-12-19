import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id") || "";
    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    const deleted = await prisma.review.delete({
      where: { id },
      select: { animeId: true },
    });

    const count = await prisma.review.count({ where: { animeId: deleted.animeId } });
    await prisma.anime.update({
      where: { id: deleted.animeId },
      data: { reviewCount: count },
    });

    revalidateTag("catalog", "max");
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Admin review DELETE error:", err);
    return NextResponse.json({ error: "Could not delete review." }, { status: 500 });
  }
}
