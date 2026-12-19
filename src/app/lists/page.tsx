import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ListsClient } from "@/components/ListsClient";

export const metadata: Metadata = {
  title: "Curated Anime Lists",
  description:
    "Explore community-curated anime collections and create your own themed lists on cuteeanime.",
};

async function ListsContent() {
  await connection();
  const user = await getCurrentUser();

  const lists = await prisma.customList.findMany({
    where: user
      ? { OR: [{ isPublic: true }, { userId: user.id }] }
      : { isPublic: true },
    orderBy: { updatedAt: "desc" },
    include: {
      user: { select: { username: true } },
      _count: { select: { items: true } },
    },
  });

  const formatted = lists.map((l) => ({
    id: l.id,
    title: l.title,
    description: l.description,
    isPublic: l.isPublic,
    itemCount: l._count.items,
    username: l.user.username,
    isOwner: user?.id === l.userId,
  }));

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8">
      <div className="mb-8 border-b border-hairline pb-5">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-accent">
          Collections
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-ink sm:text-4xl">
          Curated Lists
        </h1>
        <p className="mt-1 text-sm text-muted">
          Hand-picked collections organized by mood, genre, or watch order.
        </p>
      </div>

      <ListsClient initialLists={formatted} isLoggedIn={Boolean(user)} />
    </div>
  );
}

export default function ListsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12 font-mono text-xs text-muted">
          Loading curated lists...
        </div>
      }
    >
      <ListsContent />
    </Suspense>
  );
}
