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
  Film,
  Home,
  Layers,
  List,
  MessageSquarePlus,
  Trophy,
  Tv,
} from "lucide-react";

const STATIC_ITEMS = [
  { href: "/top", label: "Top Charts", icon: Trophy },
  { href: "/seasonal", label: "Seasonal", icon: Calendar },
  { href: "/lists", label: "Curated Lists", icon: List },
  { href: "/reviews", label: "Reviews", icon: BookOpen },
  { href: "/bookmarks", label: "My Bookmarks", icon: Bookmark },
  { href: "/submit", label: "Suggest Title", icon: MessageSquarePlus },
];

export function SidebarNav() {
  const pathname = usePathname();
  const [browseOpen, setBrowseOpen] = useState(true);
  const [graphicOpen, setGraphicOpen] = useState(false);
  const [moviesOpen, setMoviesOpen] = useState(false);

  return (
    <aside className="fixed bottom-0 left-0 top-[57px] z-40 hidden w-56 overflow-y-auto border-r border-hairline bg-paper shadow-md md:block">
      <nav className="space-y-1 px-3 py-6 text-xs">
        <p className="mb-2 px-3 font-mono text-[10px] uppercase tracking-widest text-muted">
          Navigation
        </p>

        <Link
          href="/"
          className={`flex items-center gap-2.5 border-l-2 px-3 py-2 font-medium transition-colors ${
            pathname === "/"
              ? "border-accent bg-surface font-semibold text-ink"
              : "border-transparent text-muted hover:border-hairline hover:bg-surface hover:text-ink"
          }`}
        >
          <Home className="h-3.5 w-3.5 shrink-0" />
          <span>Home</span>
        </Link>

        {/* Browse Dropdown (Anime / Graphic Novels / Movies) */}
        <div>
          <button
            type="button"
            onClick={() => setBrowseOpen((v) => !v)}
            className="flex w-full items-center justify-between border-l-2 border-transparent px-3 py-2 font-medium text-ink hover:bg-surface"
          >
            <span className="flex items-center gap-2.5">
              <Layers className="h-3.5 w-3.5 shrink-0 text-accent" />
              <span>Switch</span>
            </span>
            {browseOpen ? (
              <ChevronDown className="h-3.5 w-3.5 text-muted" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 text-muted" />
            )}
          </button>

          {browseOpen && (
            <div className="ml-4 mt-0.5 space-y-0.5 border-l border-hairline pl-2">
              <Link
                href="/anime"
                className={`block px-2.5 py-1.5 transition-colors ${
                  pathname.startsWith("/anime")
                    ? "font-semibold text-accent"
                    : "text-muted hover:text-ink"
                }`}
              >
                Anime
              </Link>

              {/* Graphic Novels Sub-Dropdown */}
              <div>
                <button
                  type="button"
                  onClick={() => setGraphicOpen((v) => !v)}
                  className="flex w-full items-center justify-between px-2.5 py-1.5 text-muted hover:text-ink"
                >
                  <span className="flex items-center gap-1.5">
                    <BookMarked className="h-3 w-3" />
                    <span>Graphic Novels</span>
                  </span>
                  {graphicOpen ? (
                    <ChevronDown className="h-3 w-3" />
                  ) : (
                    <ChevronRight className="h-3 w-3" />
                  )}
                </button>
                {graphicOpen && (
                  <div className="ml-3 space-y-0.5 border-l border-hairline pl-2.5">
                    <Link
                      href="/manga?country=JP"
                      className="block py-1 text-[11px] text-muted hover:text-ink"
                    >
                      Manga
                    </Link>
                    <Link
                      href="/manga?country=KR"
                      className="block py-1 text-[11px] text-muted hover:text-ink"
                    >
                      Manhwa
                    </Link>
                    <Link
                      href="/manga?country=CN"
                      className="block py-1 text-[11px] text-muted hover:text-ink"
                    >
                      Manhua
                    </Link>
                  </div>
                )}
              </div>

              {/* Movies Sub-Dropdown */}
              <div>
                <button
                  type="button"
                  onClick={() => setMoviesOpen((v) => !v)}
                  className="flex w-full items-center justify-between px-2.5 py-1.5 text-muted hover:text-ink"
                >
                  <span className="flex items-center gap-1.5">
                    <Film className="h-3 w-3" />
                    <span>Movies</span>
                  </span>
                  {moviesOpen ? (
                    <ChevronDown className="h-3 w-3" />
                  ) : (
                    <ChevronRight className="h-3 w-3" />
                  )}
                </button>
                {moviesOpen && (
                  <div className="ml-3 space-y-0.5 border-l border-hairline pl-2.5">
                    <Link
                      href="/movies?style=2d"
                      className="block py-1 text-[11px] text-muted hover:text-ink"
                    >
                      2D Movies
                    </Link>
                    <Link
                      href="/movies?style=3d"
                      className="block py-1 text-[11px] text-muted hover:text-ink"
                    >
                      3D Movies
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {STATIC_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 border-l-2 px-3 py-2 font-medium transition-colors ${
                isActive
                  ? "border-accent bg-surface font-semibold text-ink"
                  : "border-transparent text-muted hover:border-hairline hover:bg-surface hover:text-ink"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
