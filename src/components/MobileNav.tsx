"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, Search, X } from "lucide-react";

export function MobileNav() {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close menu" : "Open menu"}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-elevated/80 text-ink transition-colors hover:border-accent"
      >
        {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-[61px] z-50 border-b border-hairline bg-paper/95 px-4 py-4 shadow-xl backdrop-blur-xl">
          <form action="/anime" method="GET" className="mb-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <input
                type="search"
                name="q"
                placeholder="Search titles, studios..."
                className="w-full rounded-full border border-hairline bg-elevated py-2 pl-9 pr-4 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
              />
            </div>
          </form>

          <nav className="flex flex-col gap-1 text-xs font-medium uppercase tracking-wider text-ink">
            <Link href="/anime" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 hover:bg-surface hover:text-accent">
              Anime
            </Link>
            <Link href="/manga" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 hover:bg-surface hover:text-accent">
              Manga
            </Link>
            <Link href="/movies" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 hover:bg-surface hover:text-accent">
              Movies
            </Link>
            <Link href="/top" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 hover:bg-surface hover:text-accent">
              Top Charts
            </Link>
            <Link href="/seasonal" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 hover:bg-surface hover:text-accent">
              Seasonal
            </Link>
            <Link href="/lists" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 hover:bg-surface hover:text-accent">
              Lists
            </Link>
            <Link href="/reviews" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 hover:bg-surface hover:text-accent">
              Reviews
            </Link>
            <Link href="/bookmarks" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 hover:bg-surface hover:text-accent">
              My Bookmarks
            </Link>
            <Link href="/submit" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 hover:bg-surface hover:text-accent">
              Suggest Title
            </Link>
          </nav>
        </div>
      )}
    </div>
  );
}
