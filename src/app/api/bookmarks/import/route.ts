import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import type { WatchStatus } from "@/generated/prisma/client";

function mapMalStatus(raw: string): WatchStatus {
  const s = raw.trim().toLowerCase();
  if (s === "watching" || s === "1" || s === "current") return "WATCHING";
  if (s === "completed" || s === "2") return "COMPLETED";
  if (s === "on-hold" || s === "on_hold" || s === "3" || s === "paused") return "ON_HOLD";
  if (s === "dropped" || s === "4") return "DROPPED";
  return "PLAN_TO_WATCH";
}

interface ImportEntry {
  malId?: number;
  title?: string;
  status: WatchStatus;
  episodesWatched: number;
}

function parseMalXml(xml: string): ImportEntry[] {
  const entries: ImportEntry[] = [];
  const blocks = xml.match(/<anime>[\s\S]*?<\/anime>/gi) ?? [];
  for (const block of blocks) {
    const malIdMatch = block.match(/<series_animedb_id>(\d+)<\/series_animedb_id>/i);
    const titleMatch = block.match(/<series_title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/series_title>/i);
    const statusMatch = block.match(/<my_status>([^<]+)<\/my_status>/i);
    const epMatch = block.match(/<my_watched_episodes>(\d+)<\/my_watched_episodes>/i);

    entries.push({
      malId: malIdMatch ? Number(malIdMatch[1]) : undefined,
      title: titleMatch ? titleMatch[1].trim() : undefined,
      status: mapMalStatus(statusMatch?.[1] || "PLAN_TO_WATCH"),
      episodesWatched: epMatch ? Number(epMatch[1]) : 0,
    });
  }
  return entries;
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const rawText = String(body.content || "").trim();
    if (!rawText) {
      return NextResponse.json({ error: "Please paste or upload a file." }, { status: 400 });
    }

    let entries: ImportEntry[] = [];
    if (rawText.startsWith("<")) {
      entries = parseMalXml(rawText);
    } else {
      const parsed = JSON.parse(rawText);
      const list = Array.isArray(parsed) ? parsed : parsed.bookmarks ?? [];
      entries = list.map((item: Record<string, unknown>) => ({
        malId: typeof item.malId === "number" ? item.malId : undefined,
        title: typeof item.title === "string" ? item.title : undefined,
        status: mapMalStatus(String(item.status || "PLAN_TO_WATCH")),
        episodesWatched: Number(item.episodesWatched || 0),
      }));
    }

    let imported = 0;
    let skipped = 0;

    for (const entry of entries) {
      const anime = entry.malId
        ? await prisma.anime.findUnique({ where: { malId: entry.malId }, select: { id: true } })
        : entry.title
        ? await prisma.anime.findFirst({
            where: {
              OR: [
                { title: { equals: entry.title, mode: "insensitive" } },
                { titleEnglish: { equals: entry.title, mode: "insensitive" } },
              ],
            },
            select: { id: true },
          })
        : null;

      if (!anime) {
        skipped++;
        continue;
      }

      await prisma.bookmark.upsert({
        where: { userId_animeId: { userId: user.id, animeId: anime.id } },
        update: {
          status: entry.status,
          episodesWatched: entry.episodesWatched,
          finishedAt: entry.status === "COMPLETED" ? new Date() : null,
        },
        create: {
          userId: user.id,
          animeId: anime.id,
          status: entry.status,
          episodesWatched: entry.episodesWatched,
          finishedAt: entry.status === "COMPLETED" ? new Date() : null,
        },
      });
      imported++;
    }

    return NextResponse.json({ ok: true, imported, skipped });
  } catch (err) {
    console.error("Bookmark import error:", err);
    return NextResponse.json(
      { error: "Invalid XML or JSON format." },
      { status: 400 }
    );
  }
}
