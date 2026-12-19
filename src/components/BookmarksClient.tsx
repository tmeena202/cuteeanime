"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Download, LayoutGrid, List, Plus, RotateCcw, Upload } from "lucide-react";

const MEDIUM_TABS = [
  { key: "ALL", label: "All Media" },
  { key: "ANIME", label: "Anime List" },
  { key: "MANGA", label: "Manga List" },
  { key: "MOVIE", label: "Movie List" },
] as const;

const STATUS_TABS = [
  { key: "ALL", label: "All" },
  { key: "WATCHING", label: "Watching" },
  { key: "PLAN_TO_WATCH", label: "Plan to Watch" },
  { key: "COMPLETED", label: "Completed" },
  { key: "ON_HOLD", label: "On Hold" },
  { key: "DROPPED", label: "Dropped" },
  { key: "DIARY", label: "Watch Diary" },
] as const;

export interface BookmarkRow {
  id: string;
  animeId: string;
  status: string;
  episodesWatched: number;
  chaptersRead: number;
  rewatchCount: number;
  finishedAt: string | null;
  anime: {
    id: string;
    slug: string;
    title: string;
    titleEnglish: string | null;
    coverImage: string;
    episodes: number | null;
    chapters: number | null;
    type: string;
    mediaKind: string;
    countryOfOrigin: string;
    releaseYear: number | null;
  };
}

export function BookmarksClient({
  initialBookmarks,
  username,
}: {
  initialBookmarks: BookmarkRow[];
  username: string;
}) {
  const [bookmarks, setBookmarks] = useState<BookmarkRow[]>(initialBookmarks);
  const [activeMedium, setActiveMedium] = useState<string>("ALL");
  const [activeTab, setActiveTab] = useState<string>("ALL");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState("");
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const mediumFiltered =
    activeMedium === "ALL"
      ? bookmarks
      : activeMedium === "MANGA"
      ? bookmarks.filter((b) =>
          ["MANGA", "MANHWA", "MANHUA"].includes(b.anime.mediaKind)
        )
      : activeMedium === "MOVIE"
      ? bookmarks.filter(
          (b) => b.anime.mediaKind === "MOVIE" || b.anime.type === "MOVIE"
        )
      : bookmarks.filter((b) =>
          ["ANIME", "DONGHUA"].includes(b.anime.mediaKind)
        );

  const filtered =
    activeTab === "ALL"
      ? mediumFiltered
      : activeTab === "DIARY"
      ? mediumFiltered
          .filter((b) => b.status === "COMPLETED")
          .sort(
            (a, b) =>
              new Date(b.finishedAt || 0).getTime() -
              new Date(a.finishedAt || 0).getTime()
          )
      : mediumFiltered.filter((b) => b.status === activeTab);

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    setImportStatus("Importing...");
    try {
      const res = await fetch("/api/bookmarks/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: importText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Import failed");
      setImportStatus(
        `Imported ${data.imported} titles (${data.skipped} not in catalog yet). Refreshing...`
      );
      window.location.reload();
    } catch (err) {
      setImportStatus((err as Error).message);
    }
  }

  async function incrementEpisode(item: BookmarkRow) {
    const maxEp = item.anime.episodes;
    const nextEp = maxEp ? Math.min(maxEp, item.episodesWatched + 1) : item.episodesWatched + 1;
    const nextStatus =
      maxEp && nextEp >= maxEp ? "COMPLETED" : item.status === "PLAN_TO_WATCH" ? "WATCHING" : item.status;

    setBusyId(item.id);
    try {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          animeId: item.animeId,
          status: nextStatus,
          episodesWatched: nextEp,
          rewatchCount: item.rewatchCount,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setBookmarks((prev) =>
        prev.map((b) =>
          b.id === item.id
            ? {
                ...b,
                episodesWatched: nextEp,
                status: nextStatus,
                finishedAt: data.bookmark?.finishedAt ?? b.finishedAt,
              }
            : b
        )
      );
    } finally {
      setBusyId(null);
    }
  }

  async function incrementRewatch(item: BookmarkRow) {
    const nextRewatch = item.rewatchCount + 1;
    setBusyId(item.id);
    try {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          animeId: item.animeId,
          status: item.status,
          episodesWatched: item.episodesWatched,
          rewatchCount: nextRewatch,
        }),
      });
      if (!res.ok) return;
      setBookmarks((prev) =>
        prev.map((b) =>
          b.id === item.id ? { ...b, rewatchCount: nextRewatch } : b
        )
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      {/* Header Actions + Export */}
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-hairline pb-5">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-ink sm:text-4xl">
            My Bookmarks
          </h1>
          <p className="mt-1 text-sm text-muted">
            {bookmarks.length} saved {bookmarks.length === 1 ? "title" : "titles"} · @{username}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowImport((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-surface/60 px-3.5 py-2 font-mono text-xs text-ink transition-colors hover:bg-surface"
          >
            <Upload className="h-3.5 w-3.5" />
            Import MAL / JSON
          </button>
          <a
            href="/api/bookmarks/export?format=csv"
            className="inline-flex items-center gap-1.5 rounded-xl bg-surface/60 px-3.5 py-2 font-mono text-xs text-ink transition-colors hover:bg-surface"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </a>
          <a
            href="/api/bookmarks/export?format=json"
            className="inline-flex items-center gap-1.5 rounded-xl bg-surface/60 px-3.5 py-2 font-mono text-xs text-ink transition-colors hover:bg-surface"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </a>
          <Link
            href="/lists"
            className="rounded-xl border border-hairline px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:border-ink/40"
          >
            My Lists
          </Link>
          <Link
            href="/anime"
            className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold uppercase tracking-wider text-accent-ink transition-colors hover:bg-accent-hover"
          >
            Browse Catalog
          </Link>
        </div>
      </div>

      {/* Import Modal / Panel */}
      {showImport && (
        <form
          onSubmit={handleImport}
          className="mt-6 space-y-3 rounded-2xl bg-surface/50 p-5"
        >
          <p className="font-serif text-lg font-semibold text-ink">
            Import from MyAnimeList XML or cuteeanime JSON
          </p>
          <textarea
            rows={4}
            required
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Paste your exported MAL XML or cuteeanime JSON here..."
            className="w-full rounded-xl border border-hairline bg-paper p-3 font-mono text-xs text-ink focus:border-accent focus:outline-none"
          />
          <div className="flex items-center justify-between">
            {importStatus ? (
              <p className="text-xs text-accent">{importStatus}</p>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold uppercase tracking-wider text-accent-ink transition-colors hover:bg-accent-hover"
            >
              Run Import
            </button>
          </div>
        </form>
      )}

      {/* Medium Tabs + View Toggle */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {MEDIUM_TABS.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setActiveMedium(m.key)}
              className={`rounded-full px-3.5 py-1.5 font-mono text-xs uppercase tracking-wider transition-colors ${
                activeMedium === m.key
                  ? "bg-accent font-semibold text-accent-ink"
                  : "bg-surface/60 text-muted hover:bg-surface hover:text-ink"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex overflow-hidden rounded-xl bg-surface/60 p-0.5">
          <button
            type="button"
            onClick={() => setViewMode("cards")}
            aria-label="Card view"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs ${
              viewMode === "cards" ? "bg-ink text-paper" : "text-muted hover:text-ink"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Cards</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("table")}
            aria-label="Table view"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs ${
              viewMode === "table" ? "bg-ink text-paper" : "text-muted hover:text-ink"
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>Table</span>
          </button>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-hairline pb-4">
        {STATUS_TABS.map((tab) => {
          const count =
            tab.key === "ALL"
              ? bookmarks.length
              : tab.key === "DIARY"
              ? bookmarks.filter((b) => b.status === "COMPLETED").length
              : bookmarks.filter((b) => b.status === tab.key).length;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`border px-3 py-1.5 font-mono text-xs transition-colors ${
                active
                  ? "border-ink bg-ink text-paper"
                  : "border-hairline bg-elevated text-muted hover:border-ink hover:text-ink"
              }`}
            >
              {tab.label} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-8 border border-hairline bg-surface p-8 text-center">
          <p className="font-serif text-xl text-ink">
            No anime in this list yet.
          </p>
          <p className="mt-1 text-xs text-muted">
            Open any anime page to bookmark it and track episodes.
          </p>
          <Link
            href="/anime"
            className="mt-4 inline-block border border-ink px-4 py-2 text-xs font-semibold uppercase tracking-wider text-ink hover:bg-ink hover:text-paper"
          >
            Explore Anime
          </Link>
        </div>
      ) : viewMode === "table" ? (
        <div className="mt-6 overflow-x-auto border border-hairline bg-elevated">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-hairline bg-surface font-mono text-[11px] uppercase text-muted">
              <tr>
                <th className="px-4 py-2.5">Title</th>
                <th className="px-3 py-2.5">Type</th>
                <th className="px-3 py-2.5">Origin</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Progress</th>
                <th className="px-3 py-2.5 text-right">Quick</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filtered.map((item) => {
                const displayTitle = item.anime.titleEnglish || item.anime.title;
                const isMaxed =
                  item.anime.episodes !== null &&
                  item.episodesWatched >= item.anime.episodes;
                return (
                  <tr key={item.id} className="hover:bg-surface">
                    <td className="px-4 py-2.5 font-serif text-sm font-semibold text-ink">
                      <Link href={`/anime/${item.anime.slug}`} className="hover:text-accent">
                        {displayTitle}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-muted">
                      {item.anime.mediaKind}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-muted">
                      {item.anime.countryOfOrigin}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-ink">
                      {item.status.replace(/_/g, " ")}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs text-accent">
                      {item.episodesWatched}
                      {item.anime.episodes ? ` / ${item.anime.episodes}` : ""}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {!isMaxed && (
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => incrementEpisode(item)}
                          className="border border-ink px-2 py-0.5 font-mono text-[11px] font-semibold text-ink hover:bg-ink hover:text-paper"
                        >
                          +1
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const displayTitle = item.anime.titleEnglish || item.anime.title;
            const isMaxed =
              item.anime.episodes !== null &&
              item.episodesWatched >= item.anime.episodes;

            return (
              <div
                key={item.id}
                className="flex gap-3 border border-hairline bg-elevated p-3"
              >
                <Link
                  href={`/anime/${item.anime.slug}`}
                  className="relative h-28 w-20 shrink-0 overflow-hidden border border-hairline bg-surface"
                >
                  <Image
                    src={item.anime.coverImage}
                    alt={displayTitle}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </Link>

                <div className="flex flex-1 flex-col justify-between min-w-0">
                  <div>
                    <Link
                      href={`/anime/${item.anime.slug}`}
                      className="line-clamp-2 font-serif text-base font-semibold leading-snug text-ink hover:text-accent"
                    >
                      {displayTitle}
                    </Link>
                    <p className="mt-0.5 font-mono text-[11px] text-muted">
                      {item.status.replace(/_/g, " ")} · {item.anime.type}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-2">
                    <span className="font-mono text-xs text-accent">
                      Ep {item.episodesWatched}
                      {item.anime.episodes ? ` / ${item.anime.episodes}` : ""}
                      {item.rewatchCount > 0 ? ` · ${item.rewatchCount}×` : ""}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {!isMaxed && (
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => incrementEpisode(item)}
                          className="inline-flex items-center gap-0.5 border border-ink bg-paper px-2 py-0.5 font-mono text-[11px] font-semibold text-ink hover:bg-ink hover:text-paper disabled:opacity-50"
                        >
                          <Plus className="h-3 w-3" />1 Ep
                        </button>
                      )}
                      {item.status === "COMPLETED" && (
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => incrementRewatch(item)}
                          title="Log rewatch"
                          className="inline-flex items-center gap-0.5 border border-hairline bg-surface px-2 py-0.5 font-mono text-[11px] text-muted hover:border-ink hover:text-ink disabled:opacity-50"
                        >
                          <RotateCcw className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
