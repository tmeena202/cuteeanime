import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import type { AnimeStatus, AnimeType, MediaKind } from "@/generated/prisma/client";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const unfeaturedOnly = searchParams.get("unfeatured") === "true";

  if (!q) {
    return NextResponse.json({ results: [] });
  }

  try {
    const results = await prisma.anime.findMany({
      where: {
        ...(unfeaturedOnly ? { featured: false } : {}),
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { titleEnglish: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 10,
      orderBy: { popularity: "desc" },
      select: {
        id: true,
        title: true,
        titleEnglish: true,
        coverImage: true,
        featured: true,
      },
    });
    return NextResponse.json({ results });
  } catch (err) {
    console.error("Admin anime GET error:", err);
    return NextResponse.json({ error: "Search failed." }, { status: 500 });
  }
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const titleEnglish = body.titleEnglish ? String(body.titleEnglish).trim() : null;
    const titleJapanese = body.titleJapanese ? String(body.titleJapanese).trim() : null;
    const synopsis = String(body.synopsis || "").trim();
    const editorialNote = body.editorialNote ? String(body.editorialNote).trim() : null;
    const watchOrderNote = body.watchOrderNote ? String(body.watchOrderNote).trim() : null;
    const pacingNote = body.pacingNote ? String(body.pacingNote).trim() : null;
    const coverImage = String(body.coverImage || "").trim();
    const bannerImage = body.bannerImage ? String(body.bannerImage).trim() : null;
    const logoUrl = body.logoUrl ? String(body.logoUrl).trim() : null;
    const trailerUrl = body.trailerUrl ? String(body.trailerUrl).trim() : null;
    const type = (body.type || "TV") as AnimeType;
    const mediaKind = (body.mediaKind || "ANIME") as MediaKind;
    const countryOfOrigin = body.countryOfOrigin
      ? String(body.countryOfOrigin).toUpperCase()
      : "JP";
    const status = (body.status || "COMPLETED") as AnimeStatus;
    const episodes = body.episodes ? Number(body.episodes) : null;
    const chapters = body.chapters ? Number(body.chapters) : null;
    const duration = body.duration ? Number(body.duration) : null;
    const source = body.source ? String(body.source).trim() : null;
    const releaseYear = body.releaseYear ? Number(body.releaseYear) : null;
    const studio = body.studio ? String(body.studio).trim() : null;
    const featured = Boolean(body.featured);
    const genreList = String(body.genres || "")
      .split(",")
      .map((g) => g.trim())
      .filter(Boolean);

    if (!title || !synopsis || !coverImage) {
      return NextResponse.json(
        { error: "Title, synopsis, and cover image URL are required." },
        { status: 400 }
      );
    }

    const baseSlug = slugify(titleEnglish || title) || `anime-${Date.now()}`;
    const existing = await prisma.anime.findUnique({ where: { slug: baseSlug } });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const anime = await prisma.anime.create({
      data: {
        slug,
        title,
        titleEnglish,
        titleJapanese,
        synopsis,
        editorialNote,
        watchOrderNote,
        pacingNote,
        coverImage,
        bannerImage,
        logoUrl,
        trailerUrl,
        type,
        mediaKind,
        countryOfOrigin,
        status,
        episodes,
        chapters,
        duration,
        source,
        releaseYear,
        studio,
        featured,
      },
    });

    for (const genreName of genreList) {
      const genreSlug = slugify(genreName);
      if (!genreSlug) continue;
      const genre = await prisma.genre.upsert({
        where: { slug: genreSlug },
        update: {},
        create: { name: genreName, slug: genreSlug },
      });
      await prisma.animeGenre.create({
        data: { animeId: anime.id, genreId: genre.id },
      });
    }

    revalidateTag("catalog", "max");
    return NextResponse.json({ ok: true, anime });
  } catch (err) {
    console.error("Admin anime POST error:", err);
    return NextResponse.json({ error: "Could not create entry." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const id = String(body.id || "");
    if (!id) {
      return NextResponse.json({ error: "Anime id is required" }, { status: 400 });
    }

    const updated = await prisma.anime.update({
      where: { id },
      data: {
        title: typeof body.title === "string" && body.title.trim() ? body.title.trim() : undefined,
        titleEnglish:
          typeof body.titleEnglish === "string" ? body.titleEnglish.trim() || null : undefined,
        titleJapanese:
          typeof body.titleJapanese === "string" ? body.titleJapanese.trim() || null : undefined,
        synopsis: typeof body.synopsis === "string" ? body.synopsis.trim() : undefined,
        coverImage:
          typeof body.coverImage === "string" && body.coverImage.trim()
            ? body.coverImage.trim()
            : undefined,
        bannerImage:
          typeof body.bannerImage === "string" ? body.bannerImage.trim() || null : undefined,
        trailerUrl:
          typeof body.trailerUrl === "string" ? body.trailerUrl.trim() || null : undefined,
        studio: typeof body.studio === "string" ? body.studio.trim() || null : undefined,
        source: typeof body.source === "string" ? body.source.trim() || null : undefined,
        mediaKind: body.mediaKind ? (body.mediaKind as MediaKind) : undefined,
        countryOfOrigin:
          typeof body.countryOfOrigin === "string"
            ? body.countryOfOrigin.toUpperCase()
            : undefined,
        type: body.type ? (body.type as AnimeType) : undefined,
        status: body.status ? (body.status as AnimeStatus) : undefined,
        episodes: body.episodes !== undefined ? (body.episodes ? Number(body.episodes) : null) : undefined,
        chapters: body.chapters !== undefined ? (body.chapters ? Number(body.chapters) : null) : undefined,
        releaseYear:
          body.releaseYear !== undefined
            ? body.releaseYear
              ? Number(body.releaseYear)
              : null
            : undefined,
        featured: typeof body.featured === "boolean" ? body.featured : undefined,
        logoUrl:
          typeof body.logoUrl === "string" ? body.logoUrl.trim() || null : undefined,
        featuredImages: Array.isArray(body.featuredImages)
          ? body.featuredImages
          : undefined,
        relations: Array.isArray(body.relations) ? body.relations : undefined,
        editorialNote:
          typeof body.editorialNote === "string" ? body.editorialNote || null : undefined,
        watchOrderNote:
          typeof body.watchOrderNote === "string" ? body.watchOrderNote || null : undefined,
        pacingNote:
          typeof body.pacingNote === "string" ? body.pacingNote || null : undefined,
      },
    });

    revalidateTag("catalog", "max");
    revalidateTag(`anime:${updated.slug}`, "max");
    return NextResponse.json({ ok: true, anime: updated });
  } catch (err) {
    console.error("Admin anime PATCH error:", err);
    return NextResponse.json({ error: "Could not update entry." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(req.url);
    if (searchParams.get("all") === "true") {
      await prisma.anime.deleteMany({});
      revalidateTag("catalog", "max");
      return NextResponse.json({ ok: true, cleared: true });
    }

    const id = searchParams.get("id") || "";
    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    await prisma.anime.delete({ where: { id } });
    revalidateTag("catalog", "max");
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Admin anime DELETE error:", err);
    return NextResponse.json({ error: "Could not delete entry." }, { status: 500 });
  }
}
