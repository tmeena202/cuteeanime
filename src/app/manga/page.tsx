import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { AnimeCard } from "@/components/AnimeCard";
import { PaginationBar } from "@/components/PaginationBar";

export const metadata: Metadata = {
  title: "Manga, Manhwa & Manhua Index",
  description:
    "Discover Japanese Manga, Korean Manhwa, and Chinese Manhua, track chapters, and read reviews on cuteeanime.",
};

interface MangaPageProps {
  searchParams: Promise<{ country?: string; q?: string; page?: string; limit?: string }>;
}

async function MangaContent({ searchParams }: MangaPageProps) {
  await connection();
  const params = await searchParams;
  const country = params.country?.toUpperCase() || "";
  const q = params.q?.trim() || "";
  const page = Math.max(1, Number(params.page || 1) || 1);
  const rawLimit = Number(params.limit || 25);
  const limit = [25, 50, 100].includes(rawLimit) ? rawLimit : 25;

  const where = {
    mediaKind: { in: ["MANGA" as const, "MANHWA" as const, "MANHUA" as const] },
    ...(country ? { countryOfOrigin: country } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { titleEnglish: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [totalCount, items] = await Promise.all([
    prisma.anime.count({ where }),
    prisma.anime.findMany({
      where,
      orderBy: [{ rankScore: "desc" }, { popularity: "desc" }, { title: "asc" }],
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        slug: true,
        title: true,
        titleEnglish: true,
        coverImage: true,
        type: true,
        releaseYear: true,
        studio: true,
        ratingAvg: true,
        genres: { select: { genre: { select: { name: true, slug: true } } } },
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / limit));

  function buildPageUrl(targetPage: number) {
    const sp = new URLSearchParams();
    if (country) sp.set("country", country);
    if (q) sp.set("q", q);
    if (targetPage > 1) sp.set("page", String(targetPage));
    const qs = sp.toString();
    return qs ? `/manga?${qs}` : "/manga";
  }

  const tabs = [
    { key: "", label: "All" },
    { key: "JP", label: "Japan (Manga)" },
    { key: "KR", label: "South Korea (Manhwa)" },
    { key: "CN", label: "China (Manhua)" },
  ];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8">
      <div className="border-b border-hairline pb-6">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-accent">
          Reading Index
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-ink sm:text-4xl">
          Manga, Manhwa & Manhua
        </h1>
        <p className="mt-1 text-sm text-muted">
          {totalCount.toLocaleString()} reading titles in your database.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {tabs.map((t) => (
              <Link
                key={t.key || "all"}
                href={t.key ? `/manga?country=${t.key}` : "/manga"}
                className={`rounded-full px-3.5 py-1.5 font-mono text-xs transition-colors ${
                  country === t.key
                    ? "bg-accent font-semibold text-accent-ink"
                    : "bg-surface/60 text-muted hover:bg-surface hover:text-ink"
                }`}
              >
                {t.label}
              </Link>
            ))}
          </div>

          <form action="/manga" method="GET" className="flex gap-2">
            {country && <input type="hidden" name="country" value={country} />}
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search manga or manhwa..."
              className="rounded-xl border border-hairline bg-elevated px-3.5 py-2 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold uppercase tracking-wider text-accent-ink transition-colors hover:bg-accent-hover"
            >
              Search
            </button>
          </form>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mt-10 rounded-2xl bg-surface/40 p-10 text-center">
          <p className="font-serif text-lg text-ink">No manga or manhwa imported yet.</p>
          <p className="mt-1 text-xs text-muted">
            Go to /admin, switch the AniList Importer to &ldquo;Manga / Manhwa / Manhua&rdquo;, and click Import Top 50!
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {items.map((item) => (
            <AnimeCard key={item.id} anime={item} />
          ))}
        </div>
      )}

      <PaginationBar
        basePath="/manga"
        page={page}
        totalPages={totalPages}
        totalCount={totalCount}
        limit={limit}
        extraParams={{
          country: country || undefined,
          q: q || undefined,
        }}
      />
    </div>
  );
}

export default function MangaPage(props: MangaPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 font-mono text-xs text-muted">
          Loading manga index...
        </div>
      }
    >
      <MangaContent searchParams={props.searchParams} />
    </Suspense>
  );
}
