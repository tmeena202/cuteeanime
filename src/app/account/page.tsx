import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Crown } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { LogoutButton } from "@/components/LogoutButton";
import { AccountEditor } from "@/components/AccountEditor";

export const metadata: Metadata = {
  title: "Account",
  robots: { index: false, follow: false },
};

async function AccountContent() {
  await connection();
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { bio: true },
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="space-y-6 rounded-2xl bg-surface/50 p-7">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-5">
          <div>
            <h1 className="font-serif text-3xl font-bold text-ink">
              @{user.username}
            </h1>
            <p className="mt-1 text-xs text-muted">{user.email}</p>
          </div>
          <LogoutButton />
        </div>

        <dl className="space-y-3 text-sm">
          <div className="flex justify-between border-b border-hairline pb-2">
            <dt className="text-muted">Role</dt>
            <dd className="font-mono text-xs uppercase text-ink">{user.role}</dd>
          </div>
          <div className="flex justify-between border-b border-hairline pb-2">
            <dt className="text-muted">Country</dt>
            <dd className="font-mono text-xs text-ink">{user.countryCode || "US"}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Membership</dt>
            <dd>
              {user.isSubscriber ? (
                <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-accent">
                  <Crown className="h-3.5 w-3.5" /> Active Supporter (Ad-Free)
                </span>
              ) : (
                <Link href="/subscribe" className="text-xs font-medium text-accent underline">
                  Free Plan · Upgrade to Supporter
                </Link>
              )}
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap gap-3 border-t border-hairline pt-5">
          <Link
            href={`/u/${user.username}`}
            className="rounded-xl border border-hairline px-4 py-2 text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:border-ink/40"
          >
            Public Profile
          </Link>
          <Link
            href="/bookmarks"
            className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold uppercase tracking-wider text-accent-ink transition-colors hover:bg-accent-hover"
          >
            View My Bookmarks
          </Link>
          {user.role === "ADMIN" && (
            <Link
              href="/admin"
              className="rounded-xl bg-ink px-4 py-2 text-xs font-semibold uppercase tracking-wider text-paper transition-opacity hover:opacity-90"
            >
              Open Admin Panel
            </Link>
          )}
        </div>

        <AccountEditor
          initialBio={dbUser?.bio || ""}
          initialCountry={user.countryCode || "US"}
        />
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl px-4 py-12 font-mono text-xs text-muted">
          Loading account...
        </div>
      }
    >
      <AccountContent />
    </Suspense>
  );
}
