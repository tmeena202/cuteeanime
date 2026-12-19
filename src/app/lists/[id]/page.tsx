import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { ANIME_CARD_SELECT } from "@/lib/anime";
import { getCurrentUser } from "@/lib/auth";
import { AnimeCard } from "@/components/AnimeCard";

interface ListDetailProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: ListDetailProps): Promise<Metadata> {
  const { id } = await params;
  const list = await prisma.customList.findUnique({
    where: { id },
    select: { title: true, description: true, isPublic: true },
  });
  if (!list || !list.isPublic) {
    return { title: "Curated List" };
  }
  return {
    title: list.title,
    description: list.description || `Curated anime list: ${list.title}`,
  };
}

async function ListDetailContent({ params }: ListDetailProps) {
  await connection();
  const { id } = await params;
  const [list, user] = await Promise.all([
    prisma.customList.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, username: true } },
        items: {
          orderBy: { order: "asc" },
          include: {
            anime: {
              select: ANIME_CARD_SELECT,
            },
          },
        },
      },
    }),
    getCurrentUser(),
  ]);

  if (!list || (!list.isPublic && list.userId !== user?.id)) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8">
      <nav className="mb-6 flex items-center gap-2 font-mono text-xs text-muted">
        <Link href="/lists" className="hover:text-ink">
          Curated Lists
        </Link>
        <span>/</span>
        <span className="truncate text-ink">{list.title}</span>
      </nav>

      <div className="border-b border-hairline pb-6">
        <p className="font-mono text-xs text-muted">
          Curated by @{list.user.username} · {list.items.length} titles
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-ink sm:text-4xl">
          {list.title}
        </h1>
        {list.description && (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            {list.description}
          </p>
        )}
      </div>

      {list.items.length === 0 ? (
        <div className="mt-8 border border-hairline bg-surface p-8 text-center">
          <p className="font-serif text-lg text-ink">This collection has no titles yet.</p>
          <p className="mt-1 text-xs text-muted">
            Open any anime page and use &ldquo;Add to List&rdquo; to add titles here.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {list.items.map((item) => (
            <AnimeCard key={item.id} anime={item.anime} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ListDetailPage({ params }: ListDetailProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 font-mono text-xs text-muted">
          Loading collection...
        </div>
      }
    >
      <ListDetailContent params={params} />
    </Suspense>
  );
}
