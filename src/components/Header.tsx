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
          className="border border-hairline px-3 py-1.5 text-xs font-medium tracking-wide uppercase text-ink transition-colors hover:border-ink"
        >
          Sign in
        </Link>
        <Link
          href="/register"
          className="bg-accent px-3 py-1.5 text-xs font-medium tracking-wide uppercase text-accent-ink transition-colors hover:bg-accent-hover"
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
          className="inline-flex items-center gap-1 border border-hairline px-2 py-1 text-xs font-medium text-ink hover:border-ink"
        >
          <Shield className="h-3 w-3 text-accent" />
          <span>Admin</span>
        </Link>
      )}

      <Link
        href="/account"
        aria-label={`Account: @${user.username}`}
        className="inline-flex items-center gap-1.5 border border-hairline bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:border-ink"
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
    <header className="relative border-b border-hairline bg-paper">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-4 py-3.5 sm:gap-4 sm:px-8">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <SidebarToggleButton />
          <Link href="/" className="group flex min-w-0 items-baseline gap-1.5">
            <span className="truncate font-serif text-xl font-semibold tracking-tight text-ink sm:text-2xl">
              cuteeanime
            </span>
            <span className="h-1.5 w-1.5 shrink-0 bg-accent" aria-hidden="true" />
          </Link>
          <div className="ml-3 hidden md:block">
            <HeaderBrowseMenu />
          </div>
        </div>

        <form action="/anime" method="GET" className="hidden flex-1 max-w-xs sm:block">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              type="search"
              name="q"
              placeholder="Search titles, studios..."
              className="w-full border border-hairline bg-elevated py-1.5 pl-8 pr-3 text-xs text-ink placeholder:text-muted focus:border-ink focus:outline-none"
            />
          </div>
        </form>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <MobileNav />
          <ThemeToggle />
          <Suspense
            fallback={
              <div className="h-8 w-24 border border-hairline bg-surface" />
            }
          >
            <HeaderUserNav />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
