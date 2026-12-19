import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Bookmark, Crown, Search, Shield, UserRound } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { ThemeToggle } from "./ThemeToggle";
import { MobileNav } from "./MobileNav";
import { SidebarToggleButton } from "./SidebarToggleButton";
import { HeaderBrowseMenu } from "./HeaderBrowseMenu";

async function HeaderUserNav() {
  await connection();
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link
          href="/login"
          className="rounded-full border border-hairline bg-elevated/80 px-4 py-1.5 text-xs font-semibold tracking-wide text-ink transition-all hover:border-ink"
        >
          Sign in
        </Link>
        <Link
          href="/register"
          className="rounded-full bg-accent px-4 py-1.5 text-xs font-semibold tracking-wide text-accent-ink shadow-md shadow-accent/25 transition-all hover:bg-accent-hover hover:shadow-lg hover:shadow-accent/30"
        >
          Join
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <Link
        href="/bookmarks"
        className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-ink hover:text-accent"
      >
        <Bookmark className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Bookmarks</span>
      </Link>

      {user.role === "ADMIN" && (
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-elevated/80 px-3 py-1 text-xs font-medium text-ink transition-colors hover:border-accent"
        >
          <Shield className="h-3 w-3 text-accent" />
          <span>Admin</span>
        </Link>
      )}

      <Link
        href="/account"
        aria-label={`Account: @${user.username}`}
        className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-elevated/80 px-3 py-1 text-xs font-medium text-ink transition-colors hover:border-accent"
      >
        <UserRound className="h-3.5 w-3.5 sm:hidden" aria-hidden />
        <span className="hidden max-w-[10rem] truncate sm:inline">
          @{user.username}
        </span>
        {user.isSubscriber && (
          <Crown className="h-3 w-3 text-accent" aria-label="Supporter" />
        )}
      </Link>
    </div>
  );
}

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-hairline bg-paper/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-4 py-3 sm:gap-4 sm:px-8">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
          <SidebarToggleButton />
          <Link href="/" className="group flex min-w-0 items-center gap-2">
            <span className="truncate font-serif text-xl font-bold tracking-tight text-ink sm:text-2xl">
              cuteeanime
            </span>
            <span
              className="animate-pulse-dot h-2 w-2 shrink-0 rounded-full bg-accent"
              aria-hidden="true"
            />
          </Link>
          <span
            aria-hidden="true"
            className="hidden h-5 w-px bg-hairline md:block"
          />
          <div className="hidden md:block">
            <HeaderBrowseMenu />
          </div>
        </div>

        <form action="/anime" method="GET" className="hidden max-w-sm flex-1 sm:block">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              type="search"
              name="q"
              placeholder="Search anime, manga, studios..."
              className="w-full rounded-full border border-hairline bg-elevated/80 py-2 pl-9 pr-4 text-xs text-ink placeholder:text-muted transition-all focus:border-accent focus:bg-elevated focus:outline-none"
            />
          </div>
        </form>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <MobileNav />
          <ThemeToggle />
          <Suspense
            fallback={
              <div className="h-8 w-24 rounded-full border border-hairline bg-surface" />
            }
          >
            <HeaderUserNav />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
