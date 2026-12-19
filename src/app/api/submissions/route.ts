import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to submit a title." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const mediaKind = String(body.mediaKind || "ANIME").toUpperCase();
    const countryOfOrigin = String(body.countryOfOrigin || "JP").toUpperCase();
    const sourceUrl = body.sourceUrl ? String(body.sourceUrl).trim() : null;
    const notes = body.notes ? String(body.notes).trim() : null;

    if (title.length < 2) {
      return NextResponse.json(
        { error: "Title must be at least 2 characters." },
        { status: 400 }
      );
    }

    const submission = await prisma.submission.create({
      data: {
        userId: user.id,
        title,
        mediaKind,
        countryOfOrigin,
        sourceUrl,
        notes,
      },
    });

    return NextResponse.json({
      ok: true,
      submission: {
        id: submission.id,
        title: submission.title,
        mediaKind: submission.mediaKind,
        countryOfOrigin: submission.countryOfOrigin,
        status: submission.status,
        createdAt: submission.createdAt.toISOString(),
      },
    });
  } catch (err) {
    console.error("Submission POST error:", err);
    return NextResponse.json(
      { error: "Could not submit request." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const id = String(body.id || "");
    const status = body.status === "APPROVED" ? "APPROVED" : "REJECTED";

    if (!id) {
      return NextResponse.json({ error: "id is required." }, { status: 400 });
    }

    await prisma.submission.update({
      where: { id },
      data: { status },
    });

    return NextResponse.json({ ok: true, status });
  } catch (err) {
    console.error("Submission PATCH error:", err);
    return NextResponse.json({ error: "Could not update submission." }, { status: 500 });
  }
}
