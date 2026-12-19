"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  BookMarked,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronRight,
  Crown,
  Film,
  Home,
  List,
  MessageSquarePlus,
  Search,
  Sparkles,
  Trophy,
  Tv,
  UserRound,
  X,
} from "lucide-react";

const DISCOVER_ITEMS = [
  { href: "/", label: "Home", icon: Home, exact: true },
  { href: "/anime", label: "Anime", icon: Tv, exact: false },
  { href: "/manga", label: "Manga & Manhwa", icon: BookMarked, exact: false },
  { href: "/movies", label: "Movies", icon: Film, exact: false },
  { href: "/seasonal", label: "Seasonal", icon: Calendar, exact: false },
  { href: "/top", label: "Top Charts", icon: Trophy, exact: false },
];

const COMMUNITY_ITEMS = [
  { href: "/lists", label: "Curated Lists", icon: List },
  { href: "/reviews", label: "Reviews", icon: BookOpen },
  { href: "/submit", label: "Suggest Title", icon: MessageSquarePlus },
];

const LIBRARY_ITEMS = [
  { href: "/bookmarks", label: "My Bookmarks", icon: Bookmark },
];

const QUICK_GENRES = [
  { slug: "action", label: "Action" },
  { slug: "romance", label: "Romance" },
  { slug: "fantasy", label: "Fantasy" },
  { slug: "sci-fi", label: "Sci-Fi" },
  { slug: "thriller", label: "Thriller" },
  { slug: "comedy", label: "Comedy" },
  { slug: "drama", label: "Drama" },
  { slug: "slice-of-life", label: "Slice of Life" },
];

export function SidebarNav({
  open = false,
  onClose,
}: {
  open?: boolean;
  onClose?: () => void;
}) {
  const pathname = usePathname();
  const [genresOpen, setGenresOpen] = useState(true);

  function isActiveLink(href: string, exact = false) {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <aside
      aria-label="Sidebar navigation"
      className={`fixed bottom-0 left-0 top-[61px] z-40 hidden w-64 flex-col border-r border-hairline bg-paper/95 backdrop-blur-xl transition-transform duration-300 ease-out md:flex ${
        open ? "translate-x-0 shadow-2xl" : "-translate-x-full"
      }`}
    >
      {/* Top Quick Search + Close */}
      <div className="flex items-center gap-2 border-b border-hairline px-3 py-3">
        <form action="/anime" method="GET" className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            type="search"
            name="q"
            placeholder="Quick search..."
            className="w-full rounded-xl border border-hairline bg-elevated py-1.5 pl-8 pr-2.5 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />
        </form>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-surface hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Scrollable Navigation Groups */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4 text-xs">
        <div>
          <p className="mb-1.5 px-3 font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">
            Discover
          </p>
          <div className="space-y-0.5">
            {DISCOVER_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActiveLink(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium transition-colors ${
                    active
                      ? "bg-accent/15 font-semibold text-accent"
                      : "text-muted hover:bg-surface hover:text-ink"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-1.5 px-3 font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">
            Community
          </p>
          <div className="space-y-0.5">
            {COMMUNITY_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActiveLink(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium transition-colors ${
                    active
                      ? "bg-accent/15 font-semibold text-accent"
                      : "text-muted hover:bg-surface hover:text-ink"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-1.5 px-3 font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">
            Library
          </p>
          <div className="space-y-0.5">
            {LIBRARY_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActiveLink(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium transition-colors ${
                    active
                      ? "bg-accent/15 font-semibold text-accent"
                      : "text-muted hover:bg-surface hover:text-ink"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Collapsible Quick Genres */}
        <div>
          <button
            type="button"
            onClick={() => setGenresOpen((v) => !v)}
            className="mb-1.5 flex w-full items-center justify-between px-3 font-mono text-[10px] font-semibold uppercase tracking-widest text-muted transition-colors hover:text-ink"
          >
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-accent" />
              Genres
            </span>
            {genresOpen ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>
          {genresOpen && (
            <div className="flex flex-wrap gap-1.5 px-2.5 pt-1">
              {QUICK_GENRES.map((g) => (
                <Link
                  key={g.slug}
                  href={`/genre/${g.slug}`}
                  onClick={onClose}
                  className={`rounded-full px-2.5 py-1 text-[11px] transition-colors ${
                    pathname === `/genre/${g.slug}`
                      ? "bg-accent font-semibold text-accent-ink"
                      : "bg-surface/60 text-muted hover:bg-surface hover:text-ink"
                  }`}
                >
                  {g.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      </nav>

      {/* Bottom Account & Supporter Strip */}
      <div className="flex items-center justify-between gap-2 border-t border-hairline px-3 py-3 text-xs">
        <Link
          href="/account"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium text-muted transition-colors hover:bg-surface hover:text-ink"
        >
          <UserRound className="h-3.5 w-3.5" />
          <span>Account</span>
        </Link>
        <Link
          href="/subscribe"
          onClick={onClose}
          className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase text-accent transition-colors hover:bg-accent hover:text-accent-ink"
        >
          <Crown className="h-3 w-3" />
          <span>Supporter</span>
        </Link>
      </div>
    </aside>
  );
}
