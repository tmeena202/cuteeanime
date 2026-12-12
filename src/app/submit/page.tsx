import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { SubmitClient } from "@/components/SubmitClient";

export const metadata: Metadata = {
  title: "Suggest a Title",
  description:
    "Request a new anime, manga, manhwa, or movie to be added to cuteeanime.",
};

async function SubmitContent() {
  await connection();
  const user = await getCurrentUser();

  const mySubmissions = user
    ? await prisma.submission.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 20,
      })
    : [];

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="mb-8 border-b border-hairline pb-5">
        <h1 className="font-serif text-3xl font-semibold text-ink sm:text-4xl">
          Suggest a Title
        </h1>
        <p className="mt-1 text-sm text-muted">
          Missing an anime, manga, manhwa, or movie? Submit it here for our editors to add.
        </p>
      </div>

      <SubmitClient
        isLoggedIn={Boolean(user)}
        initialSubmissions={mySubmissions.map((s) => ({
          id: s.id,
          title: s.title,
          mediaKind: s.mediaKind,
          countryOfOrigin: s.countryOfOrigin,
          status: s.status,
          createdAt: s.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}

export default function SubmitPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl px-4 py-12 font-mono text-xs text-muted">
          Loading submission form...
        </div>
      }
    >
      <SubmitContent />
    </Suspense>
  );
}
