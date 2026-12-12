import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const format = searchParams.get("format") === "csv" ? "csv" : "json";

  const bookmarks = await prisma.bookmark.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      anime: {
        select: {
          title: true,
          titleEnglish: true,
          slug: true,
          malId: true,
          type: true,
          episodes: true,
          releaseYear: true,
        },
      },
    },
  });

  if (format === "csv") {
    const header = [
      "Title",
      "EnglishTitle",
      "MAL_ID",
      "Type",
      "Status",
      "EpisodesWatched",
      "TotalEpisodes",
      "Rewatches",
      "FinishedAt",
      "Notes",
    ].join(",");

    const escape = (val: string | number | null | undefined) => {
      const s = String(val ?? "");
      return `"${s.replace(/"/g, '""')}"`;
    };

    const rows = bookmarks.map((b) =>
      [
        escape(b.anime.title),
        escape(b.anime.titleEnglish),
        escape(b.anime.malId),
        escape(b.anime.type),
        escape(b.status),
        escape(b.episodesWatched),
        escape(b.anime.episodes),
        escape(b.rewatchCount),
        escape(b.finishedAt ? b.finishedAt.toISOString().slice(0, 10) : ""),
        escape(b.notes),
      ].join(",")
    );

    const csv = [header, ...rows].join("\n");
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="cuteeanime-bookmarks-${user.username}.csv"`,
      },
    });
  }

  const payload = {
    exportedAt: new Date().toISOString(),
    username: user.username,
    total: bookmarks.length,
    bookmarks: bookmarks.map((b) => ({
      title: b.anime.title,
      titleEnglish: b.anime.titleEnglish,
      slug: b.anime.slug,
      malId: b.anime.malId,
      type: b.anime.type,
      status: b.status,
      episodesWatched: b.episodesWatched,
      totalEpisodes: b.anime.episodes,
      rewatchCount: b.rewatchCount,
      finishedAt: b.finishedAt,
      notes: b.notes,
      updatedAt: b.updatedAt,
    })),
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="cuteeanime-bookmarks-${user.username}.json"`,
    },
  });
}
