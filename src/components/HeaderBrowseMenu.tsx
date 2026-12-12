"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, Layers } from "lucide-react";

export function HeaderBrowseMenu() {
  const [open, setOpen] = useState(false);
  const [subMenu, setSubMenu] = useState<"graphic" | "movies" | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSubMenu(null);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        setSubMenu(null);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  function closeAll() {
    setOpen(false);
    setSubMenu(null);
  }

  return (
    <div ref={menuRef} className="relative hidden md:block">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setSubMenu(null);
        }}
        aria-expanded={open}
        className="group inline-flex items-center gap-1.5 border border-ink/30 bg-elevated px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-ink transition-all duration-200 hover:-translate-y-0.5 hover:border-accent hover:shadow-sm active:translate-y-0"
      >
        <Layers className="h-3.5 w-3.5 text-accent transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110" />
        <span>Switch</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-muted transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 w-56 border border-hairline bg-paper py-1.5 text-xs shadow-lg">
          <Link
            href="/anime"
            onClick={closeAll}
            className="block px-4 py-2 font-medium text-ink hover:bg-surface hover:text-accent"
          >
            Anime
          </Link>

          {/* Graphic Novels */}
          <div>
            <button
              type="button"
              onClick={() =>
                setSubMenu((s) => (s === "graphic" ? null : "graphic"))
              }
              className="flex w-full items-center justify-between px-4 py-2 font-medium text-ink hover:bg-surface"
            >
              <span>Graphic Novels</span>
              {subMenu === "graphic" ? (
                <ChevronDown className="h-3.5 w-3.5 text-muted" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 text-muted" />
              )}
            </button>
            {subMenu === "graphic" && (
              <div className="border-y border-hairline bg-surface py-1">
                <Link
                  href="/manga?country=JP"
                  onClick={closeAll}
                  className="block py-1.5 pl-7 pr-4 text-muted hover:text-accent"
                >
                  Manga
                </Link>
                <Link
                  href="/manga?country=KR"
                  onClick={closeAll}
                  className="block py-1.5 pl-7 pr-4 text-muted hover:text-accent"
                >
                  Manhwa
                </Link>
                <Link
                  href="/manga?country=CN"
                  onClick={closeAll}
                  className="block py-1.5 pl-7 pr-4 text-muted hover:text-accent"
                >
                  Manhua
                </Link>
              </div>
            )}
          </div>

          {/* Movies */}
          <div>
            <button
              type="button"
              onClick={() =>
                setSubMenu((s) => (s === "movies" ? null : "movies"))
              }
              className="flex w-full items-center justify-between px-4 py-2 font-medium text-ink hover:bg-surface"
            >
              <span>Movies</span>
              {subMenu === "movies" ? (
                <ChevronDown className="h-3.5 w-3.5 text-muted" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 text-muted" />
              )}
            </button>
            {subMenu === "movies" && (
              <div className="border-y border-hairline bg-surface py-1">
                <Link
                  href="/movies?style=2d"
                  onClick={closeAll}
                  className="block py-1.5 pl-7 pr-4 text-muted hover:text-accent"
                >
                  2D Movies
                </Link>
                <Link
                  href="/movies?style=3d"
                  onClick={closeAll}
                  className="block py-1.5 pl-7 pr-4 text-muted hover:text-accent"
                >
                  3D Movies
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
