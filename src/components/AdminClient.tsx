"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Star, Trash2 } from "lucide-react";

interface AdminAnimeRow {
  id: string;
  slug: string;
  title: string;
  titleEnglish: string | null;
  titleJapanese: string | null;
  synopsis: string;
  coverImage: string;
  bannerImage: string | null;
  trailerUrl: string | null;
  studio: string | null;
  source: string | null;
  type: string;
  mediaKind: string;
  countryOfOrigin: string;
  status: string;
  episodes: number | null;
  chapters: number | null;
  releaseYear: number | null;
  featured: boolean;
  logoUrl: string | null;
  featuredImages: unknown;
  relations: unknown;
  editorialNote: string | null;
  watchOrderNote: string | null;
  pacingNote: string | null;
  reviewCount: number;
  bookmarkCount: number;
}

interface AdminReviewRow {
  id: string;
  title: string;
  rating: number;
  username: string;
  animeTitle: string;
}

interface AdminStats {
  totalEntries: number;
  totalUsers: number;
  totalBookmarks: number;
  totalReviews: number;
  totalEpisodes: number;
}

interface AdminSubmissionRow {
  id: string;
  title: string;
  mediaKind: string;
  countryOfOrigin: string;
  sourceUrl: string | null;
  notes: string | null;
  status: string;
  username: string;
}

export function AdminClient({
  stats,
  pagination,
  initialFeatured = [],
  initialAnimes,
  initialReviews = [],
  initialSubmissions = [],
}: {
  stats: AdminStats;
  pagination: { page: number; totalPages: number; query: string; initialTab: string };
  initialFeatured?: Array<{
    id: string;
    title: string;
    titleEnglish: string | null;
    featured: boolean;
  }>;
  initialAnimes: AdminAnimeRow[];
  initialReviews?: AdminReviewRow[];
  initialSubmissions?: AdminSubmissionRow[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<
    "overview" | "catalog" | "add" | "featured" | "import" | "submissions" | "moderation"
  >(
    pagination.initialTab === "catalog"
      ? "catalog"
      : "overview"
  );

  const [animes, setAnimes] = useState(initialAnimes);
  const [featuredItems, setFeaturedItems] = useState(initialFeatured);
  const [reviews, setReviews] = useState(initialReviews);
  const [submissions, setSubmissions] = useState(initialSubmissions);
  const [catalogSearch, setCatalogSearch] = useState(pagination.query);

  // Create form state
  const [title, setTitle] = useState("");
  const [titleEnglish, setTitleEnglish] = useState("");
  const [titleJapanese, setTitleJapanese] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [bannerImage, setBannerImage] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [trailerUrl, setTrailerUrl] = useState("");
  const [synopsis, setSynopsis] = useState("");
  const [editorialNote, setEditorialNote] = useState("");
  const [watchOrderNote, setWatchOrderNote] = useState("");
  const [pacingNote, setPacingNote] = useState("");
  const [mediaKind, setMediaKind] = useState("ANIME");
  const [countryOfOrigin, setCountryOfOrigin] = useState("JP");
  const [type, setType] = useState("TV");
  const [status, setStatus] = useState("COMPLETED");
  const [episodes, setEpisodes] = useState("");
  const [chapters, setChapters] = useState("");
  const [releaseYear, setReleaseYear] = useState("");
  const [studio, setStudio] = useState("");
  const [source, setSource] = useState("");
  const [genres, setGenres] = useState("");
  const [featured, setFeatured] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Full Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    title: "",
    titleEnglish: "",
    titleJapanese: "",
    coverImage: "",
    bannerImage: "",
    logoUrl: "",
    trailerUrl: "",
    featuredImages: "",
    relations: [] as Array<{
      relationType: string;
      title: string;
      format?: string;
      coverImage?: string | null;
    }>,
    studio: "",
    source: "",
    mediaKind: "ANIME",
    countryOfOrigin: "JP",
    type: "TV",
    status: "COMPLETED",
    episodes: "",
    chapters: "",
    releaseYear: "",
    synopsis: "",
    editorialNote: "",
    watchOrderNote: "",
    pacingNote: "",
  });

  // Featured manager state
  const [featuredQuery, setFeaturedQuery] = useState("");

  // AniList Importer state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<
    Array<{
      id: number;
      title: { romaji?: string; english?: string | null };
      format?: string | null;
      episodes?: number | null;
      seasonYear?: number | null;
    }>
  >([]);
  const [importing, setImporting] = useState(false);
  const [importMediaType, setImportMediaType] = useState<"ANIME" | "MANGA">("ANIME");
  const [bulkPage, setBulkPage] = useState(1);
  const [importMessage, setImportMessage] = useState<string | null>(null);

  function startFullEdit(a: AdminAnimeRow) {
    setEditingId(a.id);
    setEditForm({
      title: a.title,
      titleEnglish: a.titleEnglish || "",
      titleJapanese: a.titleJapanese || "",
      coverImage: a.coverImage,
      bannerImage: a.bannerImage || "",
      logoUrl: a.logoUrl || "",
      trailerUrl: a.trailerUrl || "",
      featuredImages: Array.isArray(a.featuredImages)
        ? (a.featuredImages as string[]).join(", ")
        : "",
      relations: Array.isArray(a.relations)
        ? (a.relations as Array<{
            relationType: string;
            title: string;
            format?: string;
            coverImage?: string | null;
          }>)
        : [],
      studio: a.studio || "",
      source: a.source || "",
      mediaKind: a.mediaKind,
      countryOfOrigin: a.countryOfOrigin,
      type: a.type,
      status: a.status,
      episodes: a.episodes ? String(a.episodes) : "",
      chapters: a.chapters ? String(a.chapters) : "",
      releaseYear: a.releaseYear ? String(a.releaseYear) : "",
      synopsis: a.synopsis,
      editorialNote: a.editorialNote || "",
      watchOrderNote: a.watchOrderNote || "",
      pacingNote: a.pacingNote || "",
    });
  }

  async function saveFullEdit(id: string) {
    const parsedImages = editForm.featuredImages
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3);

    const res = await fetch("/api/admin/anime", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        ...editForm,
        episodes: editForm.episodes ? Number(editForm.episodes) : null,
        chapters: editForm.chapters ? Number(editForm.chapters) : null,
        releaseYear: editForm.releaseYear ? Number(editForm.releaseYear) : null,
        featuredImages: parsedImages,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setAnimes((prev) =>
        prev.map((a) => (a.id === id ? { ...a, ...data.anime } : a))
      );
      setEditingId(null);
      router.refresh();
    }
  }

  async function toggleFeatured(id: string, current: boolean) {
    const res = await fetch("/api/admin/anime", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, featured: !current }),
    });
    if (res.ok) {
      setAnimes((prev) =>
        prev.map((a) => (a.id === id ? { ...a, featured: !current } : a))
      );
      if (current) {
        setFeaturedItems((prev) => prev.filter((f) => f.id !== id));
      }
      router.refresh();
    }
  }

  async function deleteAnime(id: string, name: string) {
    if (!confirm(`Delete "${name}" from database?`)) return;
    const res = await fetch(`/api/admin/anime?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setAnimes((prev) => prev.filter((a) => a.id !== id));
    }
  }

  async function clearAllCatalog() {
    if (
      !confirm(
        "WARNING: This will delete EVERY anime, manga, and movie in your database so you can start 100% fresh. Continue?"
      )
    )
      return;
    const res = await fetch("/api/admin/anime?all=true", { method: "DELETE" });
    if (res.ok) {
      setAnimes([]);
      router.refresh();
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/anime", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          titleEnglish: titleEnglish || null,
          titleJapanese: titleJapanese || null,
          coverImage,
          bannerImage: bannerImage || null,
          logoUrl: logoUrl || null,
          trailerUrl: trailerUrl || null,
          synopsis,
          editorialNote: editorialNote || null,
          watchOrderNote: watchOrderNote || null,
          pacingNote: pacingNote || null,
          mediaKind,
          countryOfOrigin,
          type,
          status,
          episodes: episodes ? Number(episodes) : null,
          chapters: chapters ? Number(chapters) : null,
          releaseYear: releaseYear ? Number(releaseYear) : null,
          studio: studio || null,
          source: source || null,
          genres,
          featured,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add entry");

      setAnimes((prev) => [data.anime, ...prev]);
      setTitle("");
      setTitleEnglish("");
      setTitleJapanese("");
      setCoverImage("");
      setBannerImage("");
      setLogoUrl("");
      setTrailerUrl("");
      setSynopsis("");
      setEditorialNote("");
      setWatchOrderNote("");
      setPacingNote("");
      setEpisodes("");
      setChapters("");
      setReleaseYear("");
      setStudio("");
      setSource("");
      setGenres("");
      setFeatured(false);
      setMessage(`Added "${data.anime.title}" to PostgreSQL.`);
      router.refresh();
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function handleAniListSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setImporting(true);
    setImportMessage(null);
    try {
      const res = await fetch(
        `/api/admin/import?q=${encodeURIComponent(searchQuery.trim())}&mediaType=${importMediaType}`
      );
      const data = await res.json();
      setSearchResults(data.results ?? []);
    } catch {
      setImportMessage("Search failed.");
    } finally {
      setImporting(false);
    }
  }

  async function importSingle(anilistId: number) {
    setImporting(true);
    setImportMessage(null);
    try {
      const res = await fetch("/api/admin/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "single", anilistId, mediaType: importMediaType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Import failed");
      if (data.anime) {
        setAnimes((prev) => [
          data.anime,
          ...prev.filter((a) => a.id !== data.anime.id),
        ]);
      }
      setImportMessage(
        `Imported "${data.anime?.titleEnglish || data.anime?.title}".`
      );
      router.refresh();
    } catch (err) {
      setImportMessage((err as Error).message);
    } finally {
      setImporting(false);
    }
  }

  async function syncSeasonal() {
    setImporting(true);
    setImportMessage(null);
    try {
      const res = await fetch("/api/admin/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "sync_seasonal" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Seasonal sync failed");
      setImportMessage(`Synced ${data.importedCount} airing & upcoming anime!`);
      router.refresh();
    } catch (err) {
      setImportMessage((err as Error).message);
    } finally {
      setImporting(false);
    }
  }

  async function importBulkPage() {
    setImporting(true);
    setImportMessage(null);
    try {
      const res = await fetch("/api/admin/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "bulk", page: bulkPage, mediaType: importMediaType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Bulk import failed");
      setImportMessage(
        `Imported ${data.importedCount} titles from Page ${bulkPage}!`
      );
      setBulkPage((p) => p + 1);
      router.refresh();
    } catch (err) {
      setImportMessage((err as Error).message);
    } finally {
      setImporting(false);
    }
  }

  const featuredList = featuredItems.length > 0 ? featuredItems : animes.filter((a) => a.featured);
  const featuredMatches = featuredQuery.trim()
    ? animes
        .filter(
          (a) =>
            !a.featured &&
            (a.title.toLowerCase().includes(featuredQuery.toLowerCase()) ||
              (a.titleEnglish || "")
                .toLowerCase()
                .includes(featuredQuery.toLowerCase()))
        )
        .slice(0, 6)
    : [];

  const filteredCatalog = catalogSearch.trim()
    ? animes.filter(
        (a) =>
          a.title.toLowerCase().includes(catalogSearch.toLowerCase()) ||
          (a.titleEnglish || "").toLowerCase().includes(catalogSearch.toLowerCase())
      )
    : animes;

  const pendingCount = submissions.filter((s) => s.status === "PENDING").length;

  const tabs = [
    { id: "overview" as const, label: "Overview" },
    { id: "catalog" as const, label: `Catalog (${stats.totalEntries})` },
    { id: "add" as const, label: "+ Add Manual" },
    { id: "featured" as const, label: `Featured (${featuredList.length})` },
    { id: "submissions" as const, label: `Submissions (${pendingCount})` },
    { id: "import" as const, label: "API Importer" },
    { id: "moderation" as const, label: `Moderation (${reviews.length})` },
  ];

  return (
    <div className="space-y-8">
      {/* Command Center Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-hairline">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`border-b-2 px-4 py-2.5 font-mono text-xs uppercase tracking-wider transition-colors ${
              activeTab === tab.id
                ? "border-accent font-semibold text-ink"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            <div className="border border-hairline bg-elevated p-4">
              <p className="font-mono text-[11px] uppercase text-muted">Total Titles</p>
              <p className="mt-1 font-serif text-3xl font-semibold text-ink">
                {stats.totalEntries}
              </p>
            </div>
            <div className="border border-hairline bg-elevated p-4">
              <p className="font-mono text-[11px] uppercase text-muted">Users</p>
              <p className="mt-1 font-serif text-3xl font-semibold text-ink">
                {stats.totalUsers}
              </p>
            </div>
            <div className="border border-hairline bg-elevated p-4">
              <p className="font-mono text-[11px] uppercase text-muted">Bookmarks</p>
              <p className="mt-1 font-serif text-3xl font-semibold text-ink">
                {stats.totalBookmarks}
              </p>
            </div>
            <div className="border border-hairline bg-elevated p-4">
              <p className="font-mono text-[11px] uppercase text-muted">Reviews</p>
              <p className="mt-1 font-serif text-3xl font-semibold text-ink">
                {reviews.length}
              </p>
            </div>
            <div className="border border-hairline bg-elevated p-4">
              <p className="font-mono text-[11px] uppercase text-muted">Episodes</p>
              <p className="mt-1 font-serif text-3xl font-semibold text-ink">
                {stats.totalEpisodes}
              </p>
            </div>
          </div>

          <div className="border border-accent bg-surface p-6 space-y-3">
            <h2 className="font-serif text-xl font-semibold text-ink">
              Danger Zone — Start 100% Manual Slate
            </h2>
            <p className="text-xs text-muted">
              Want to wipe all seeded API entries and enter every anime, manga, and movie
              yourself? This deletes all catalog entries (and their bookmarks/reviews) cleanly.
            </p>
            <button
              type="button"
              onClick={clearAllCatalog}
              className="border border-accent bg-accent px-4 py-2 font-mono text-xs font-semibold uppercase text-accent-ink hover:bg-accent-hover"
            >
              Delete All Catalog Entries
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: CATALOG & FULL EDITOR */}
      {activeTab === "catalog" && (
        <div className="space-y-4">
          <form action="/admin" method="GET" className="flex gap-2">
            <input type="hidden" name="tab" value="catalog" />
            <input
              type="search"
              name="q"
              value={catalogSearch}
              onChange={(e) => setCatalogSearch(e.target.value)}
              placeholder="Search database by title..."
              className="flex-1 border border-hairline bg-elevated px-3 py-2 text-xs text-ink focus:border-ink focus:outline-none"
            />
            <button
              type="submit"
              className="bg-accent px-4 py-2 text-xs font-semibold uppercase text-accent-ink hover:bg-accent-hover"
            >
              Search
            </button>
          </form>

          <div className="border border-hairline bg-elevated divide-y divide-hairline">
            {filteredCatalog.length === 0 ? (
              <p className="p-6 text-xs text-muted">No matching entries found.</p>
            ) : (
              filteredCatalog.map((a) => (
                <div key={a.id} className="p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <Link
                        href={`/anime/${a.slug}`}
                        className="font-serif text-base font-semibold text-ink hover:text-accent"
                      >
                        {a.titleEnglish || a.title}
                      </Link>
                      <p className="font-mono text-[11px] text-muted">
                        {a.mediaKind} · {a.countryOfOrigin} · {a.type} ·{" "}
                        {a.releaseYear ?? "—"} · {a.bookmarkCount} bookmarks
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          editingId === a.id ? setEditingId(null) : startFullEdit(a)
                        }
                        className="border border-hairline px-3 py-1 font-mono text-[11px] text-ink hover:border-ink"
                      >
                        {editingId === a.id ? "Close Editor" : "Full Edit"}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFeatured(a.id, a.featured)}
                        className={`inline-flex items-center gap-1 border px-2.5 py-1 font-mono text-[11px] ${
                          a.featured
                            ? "border-accent bg-accent text-accent-ink"
                            : "border-hairline text-muted hover:border-ink"
                        }`}
                      >
                        <Star className="h-3 w-3" />
                        {a.featured ? "Featured" : "Feature"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteAnime(a.id, a.titleEnglish || a.title)}
                        aria-label="Delete entry"
                        className="border border-hairline p-1.5 text-muted hover:border-accent hover:text-accent"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {editingId === a.id && (
                    <div className="mt-4 space-y-3 border-t border-hairline pt-4">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <input
                          type="text"
                          value={editForm.title}
                          onChange={(e) =>
                            setEditForm({ ...editForm, title: e.target.value })
                          }
                          placeholder="Main Title"
                          className="border border-hairline bg-paper px-3 py-1.5 text-xs text-ink"
                        />
                        <input
                          type="text"
                          value={editForm.titleEnglish}
                          onChange={(e) =>
                            setEditForm({ ...editForm, titleEnglish: e.target.value })
                          }
                          placeholder="English Title"
                          className="border border-hairline bg-paper px-3 py-1.5 text-xs text-ink"
                        />
                        <input
                          type="text"
                          value={editForm.titleJapanese}
                          onChange={(e) =>
                            setEditForm({ ...editForm, titleJapanese: e.target.value })
                          }
                          placeholder="Japanese / Native Title"
                          className="border border-hairline bg-paper px-3 py-1.5 text-xs text-ink"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                        <select
                          value={editForm.mediaKind}
                          onChange={(e) =>
                            setEditForm({ ...editForm, mediaKind: e.target.value })
                          }
                          className="border border-hairline bg-paper px-2 py-1.5 text-xs text-ink"
                        >
                          <option value="ANIME">ANIME</option>
                          <option value="MANGA">MANGA</option>
                          <option value="MANHWA">MANHWA</option>
                          <option value="MANHUA">MANHUA</option>
                          <option value="DONGHUA">DONGHUA</option>
                          <option value="MOVIE">MOVIE</option>
                        </select>
                        <input
                          type="text"
                          value={editForm.countryOfOrigin}
                          onChange={(e) =>
                            setEditForm({ ...editForm, countryOfOrigin: e.target.value })
                          }
                          placeholder="Country (JP/KR/CN)"
                          className="border border-hairline bg-paper px-2 py-1.5 text-xs text-ink"
                        />
                        <select
                          value={editForm.status}
                          onChange={(e) =>
                            setEditForm({ ...editForm, status: e.target.value })
                          }
                          className="border border-hairline bg-paper px-2 py-1.5 text-xs text-ink"
                        >
                          <option value="COMPLETED">COMPLETED</option>
                          <option value="AIRING">AIRING</option>
                          <option value="UPCOMING">UPCOMING</option>
                        </select>
                        <input
                          type="number"
                          value={editForm.episodes}
                          onChange={(e) =>
                            setEditForm({ ...editForm, episodes: e.target.value })
                          }
                          placeholder="Episodes"
                          className="border border-hairline bg-paper px-2 py-1.5 text-xs text-ink"
                        />
                        <input
                          type="number"
                          value={editForm.chapters}
                          onChange={(e) =>
                            setEditForm({ ...editForm, chapters: e.target.value })
                          }
                          placeholder="Chapters"
                          className="border border-hairline bg-paper px-2 py-1.5 text-xs text-ink"
                        />
                        <input
                          type="number"
                          value={editForm.releaseYear}
                          onChange={(e) =>
                            setEditForm({ ...editForm, releaseYear: e.target.value })
                          }
                          placeholder="Year"
                          className="border border-hairline bg-paper px-2 py-1.5 text-xs text-ink"
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <input
                          type="url"
                          value={editForm.coverImage}
                          onChange={(e) =>
                            setEditForm({ ...editForm, coverImage: e.target.value })
                          }
                          placeholder="Cover Image URL"
                          className="border border-hairline bg-paper px-3 py-1.5 text-xs text-ink"
                        />
                        <input
                          type="url"
                          value={editForm.trailerUrl}
                          onChange={(e) =>
                            setEditForm({ ...editForm, trailerUrl: e.target.value })
                          }
                          placeholder="YouTube Trailer URL"
                          className="border border-hairline bg-paper px-3 py-1.5 text-xs text-ink"
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <input
                          type="url"
                          value={editForm.logoUrl}
                          onChange={(e) =>
                            setEditForm({ ...editForm, logoUrl: e.target.value })
                          }
                          placeholder="Title Logo PNG URL (optional)"
                          className="border border-hairline bg-paper px-3 py-1.5 text-xs text-ink"
                        />
                        <input
                          type="text"
                          value={editForm.featuredImages}
                          onChange={(e) =>
                            setEditForm({ ...editForm, featuredImages: e.target.value })
                          }
                          placeholder="Featured Collage URLs (up to 3 comma-separated)"
                          className="border border-hairline bg-paper px-3 py-1.5 text-xs text-ink"
                        />
                      </div>

                      <textarea
                        rows={3}
                        value={editForm.synopsis}
                        onChange={(e) =>
                          setEditForm({ ...editForm, synopsis: e.target.value })
                        }
                        placeholder="Synopsis..."
                        className="w-full border border-hairline bg-paper px-3 py-1.5 text-xs text-ink"
                      />

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <textarea
                          rows={2}
                          value={editForm.editorialNote}
                          onChange={(e) =>
                            setEditForm({ ...editForm, editorialNote: e.target.value })
                          }
                          placeholder="Editorial Note..."
                          className="border border-hairline bg-paper px-3 py-1.5 text-xs text-ink"
                        />
                        <textarea
                          rows={2}
                          value={editForm.watchOrderNote}
                          onChange={(e) =>
                            setEditForm({ ...editForm, watchOrderNote: e.target.value })
                          }
                          placeholder="Watch Order..."
                          className="border border-hairline bg-paper px-3 py-1.5 text-xs text-ink"
                        />
                        <textarea
                          rows={2}
                          value={editForm.pacingNote}
                          onChange={(e) =>
                            setEditForm({ ...editForm, pacingNote: e.target.value })
                          }
                          placeholder="Pacing / Filler Guide..."
                          className="border border-hairline bg-paper px-3 py-1.5 text-xs text-ink"
                        />
                      </div>

                      {editForm.relations.length > 0 && (
                        <div className="border border-hairline bg-paper p-3 space-y-2">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
                            Reorder Watch Order ({editForm.relations.length})
                          </p>
                          <div className="space-y-1.5">
                            {editForm.relations.map((rel, idx) => (
                              <div
                                key={`${rel.title}-${idx}`}
                                className="flex items-center justify-between gap-2 border border-hairline bg-elevated px-3 py-1.5"
                              >
                                <span className="truncate text-xs text-ink">
                                  <strong className="font-mono text-accent">
                                    {idx + 1}.
                                  </strong>{" "}
                                  {rel.title}{" "}
                                  <span className="font-mono text-[10px] text-muted">
                                    ({rel.relationType})
                                  </span>
                                </span>
                                <div className="flex shrink-0 items-center gap-1 font-mono text-[11px]">
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => {
                                      const next = [...editForm.relations];
                                      [next[idx - 1], next[idx]] = [
                                        next[idx],
                                        next[idx - 1],
                                      ];
                                      setEditForm({ ...editForm, relations: next });
                                    }}
                                    className="border border-hairline px-2 py-0.5 hover:border-ink disabled:opacity-30"
                                  >
                                    ↑
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === editForm.relations.length - 1}
                                    onClick={() => {
                                      const next = [...editForm.relations];
                                      [next[idx + 1], next[idx]] = [
                                        next[idx],
                                        next[idx + 1],
                                      ];
                                      setEditForm({ ...editForm, relations: next });
                                    }}
                                    className="border border-hairline px-2 py-0.5 hover:border-ink disabled:opacity-30"
                                  >
                                    ↓
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditForm({
                                        ...editForm,
                                        relations: editForm.relations.filter(
                                          (_, i) => i !== idx
                                        ),
                                      });
                                    }}
                                    className="border border-hairline px-2 py-0.5 text-accent hover:border-accent"
                                  >
                                    ×
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => saveFullEdit(a.id)}
                        className="bg-accent px-5 py-2 text-xs font-semibold uppercase text-accent-ink hover:bg-accent-hover"
                      >
                        Save All Changes
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 font-mono text-xs">
              {pagination.page > 1 ? (
                <Link
                  href={`/admin?tab=catalog&page=${pagination.page - 1}${
                    pagination.query ? `&q=${encodeURIComponent(pagination.query)}` : ""
                  }`}
                  className="border border-hairline bg-elevated px-3 py-1.5 text-ink hover:border-ink"
                >
                  ← Previous
                </Link>
              ) : (
                <span className="border border-hairline px-3 py-1.5 text-muted opacity-50">
                  ← Previous
                </span>
              )}
              <span className="text-muted">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              {pagination.page < pagination.totalPages ? (
                <Link
                  href={`/admin?tab=catalog&page=${pagination.page + 1}${
                    pagination.query ? `&q=${encodeURIComponent(pagination.query)}` : ""
                  }`}
                  className="border border-hairline bg-elevated px-3 py-1.5 text-ink hover:border-ink"
                >
                  Next →
                </Link>
              ) : (
                <span className="border border-hairline px-3 py-1.5 text-muted opacity-50">
                  Next →
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ADD ENTRY MANUALLY */}
      {activeTab === "add" && (
        <form
          onSubmit={handleCreate}
          className="border border-hairline bg-elevated p-6 space-y-4"
        >
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Add Entry Manually (100% Custom)
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-muted">Main Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Bocchi the Rock!"
                className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">English Title</label>
              <input
                type="text"
                value={titleEnglish}
                onChange={(e) => setTitleEnglish(e.target.value)}
                className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Native / Japanese Title</label>
              <input
                type="text"
                value={titleJapanese}
                onChange={(e) => setTitleJapanese(e.target.value)}
                className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-6">
            <div>
              <label className="mb-1 block text-xs text-muted">Media Kind</label>
              <select
                value={mediaKind}
                onChange={(e) => setMediaKind(e.target.value)}
                className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink"
              >
                <option value="ANIME">ANIME</option>
                <option value="MANGA">MANGA</option>
                <option value="MANHWA">MANHWA</option>
                <option value="MANHUA">MANHUA</option>
                <option value="DONGHUA">DONGHUA</option>
                <option value="MOVIE">MOVIE</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Country</label>
              <select
                value={countryOfOrigin}
                onChange={(e) => setCountryOfOrigin(e.target.value)}
                className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink"
              >
                <option value="JP">Japan (JP)</option>
                <option value="KR">Korea (KR)</option>
                <option value="CN">China (CN)</option>
                <option value="US">USA / Global</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Format</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink"
              >
                <option value="TV">TV</option>
                <option value="MOVIE">MOVIE</option>
                <option value="MANGA">MANGA</option>
                <option value="OVA">OVA</option>
                <option value="ONA">ONA</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink"
              >
                <option value="COMPLETED">COMPLETED</option>
                <option value="AIRING">AIRING</option>
                <option value="UPCOMING">UPCOMING</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Episodes / Ch</label>
              <input
                type="number"
                value={mediaKind === "MANGA" || mediaKind === "MANHWA" ? chapters : episodes}
                onChange={(e) =>
                  mediaKind === "MANGA" || mediaKind === "MANHWA"
                    ? setChapters(e.target.value)
                    : setEpisodes(e.target.value)
                }
                placeholder="12"
                className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Year</label>
              <input
                type="number"
                value={releaseYear}
                onChange={(e) => setReleaseYear(e.target.value)}
                placeholder="2025"
                className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-muted">Cover Image URL *</label>
              <input
                type="url"
                required
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                placeholder="https://..."
                className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">YouTube Trailer URL</label>
              <input
                type="url"
                value={trailerUrl}
                onChange={(e) => setTrailerUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Genres (comma-separated)</label>
              <input
                type="text"
                value={genres}
                onChange={(e) => setGenres(e.target.value)}
                placeholder="Drama, Fantasy, Action"
                className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-muted">Studio / Publisher</label>
              <input
                type="text"
                value={studio}
                onChange={(e) => setStudio(e.target.value)}
                className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Source Material</label>
              <input
                type="text"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="Manga / Original / Light Novel"
                className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-muted">Synopsis *</label>
            <textarea
              required
              rows={3}
              value={synopsis}
              onChange={(e) => setSynopsis(e.target.value)}
              className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <textarea
              rows={2}
              value={editorialNote}
              onChange={(e) => setEditorialNote(e.target.value)}
              placeholder="Your Editorial Opinion..."
              className="border border-hairline bg-paper px-3 py-2 text-xs text-ink"
            />
            <textarea
              rows={2}
              value={watchOrderNote}
              onChange={(e) => setWatchOrderNote(e.target.value)}
              placeholder="Watch Order Guide..."
              className="border border-hairline bg-paper px-3 py-2 text-xs text-ink"
            />
            <textarea
              rows={2}
              value={pacingNote}
              onChange={(e) => setPacingNote(e.target.value)}
              placeholder="Pacing / Filler Guide..."
              className="border border-hairline bg-paper px-3 py-2 text-xs text-ink"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2 text-xs text-ink">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="accent-accent"
              />
              Feature on Home Page
            </label>

            <button
              type="submit"
              disabled={saving}
              className="bg-accent px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-accent-ink hover:bg-accent-hover disabled:opacity-50"
            >
              {saving ? "Saving..." : "Publish to Database"}
            </button>
          </div>

          {message && <p className="text-xs text-accent">{message}</p>}
        </form>
      )}

      {/* TAB 4: FEATURED MANAGER */}
      {activeTab === "featured" && (
        <section className="border border-hairline bg-elevated p-6 space-y-4">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Featured Manager ({featuredList.length} active)
            </h2>
            <p className="mt-1 text-xs text-muted">
              Type any title from your database to feature it on the Home Page.
            </p>
          </div>

          <input
            type="search"
            value={featuredQuery}
            onChange={(e) => setFeaturedQuery(e.target.value)}
            placeholder="Type anime name to add to Featured..."
            className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink focus:border-ink focus:outline-none"
          />

          {featuredMatches.length > 0 && (
            <div className="divide-y divide-hairline border border-hairline bg-paper">
              {featuredMatches.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between px-4 py-2 text-xs"
                >
                  <span className="font-serif text-sm font-semibold text-ink">
                    {m.titleEnglish || m.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      toggleFeatured(m.id, false);
                      setFeaturedQuery("");
                    }}
                    className="bg-accent px-3 py-1 font-mono text-[11px] font-semibold text-accent-ink hover:bg-accent-hover"
                  >
                    + Feature
                  </button>
                </div>
              ))}
            </div>
          )}

          {featuredList.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {featuredList.map((f) => (
                <span
                  key={f.id}
                  className="inline-flex items-center gap-2 border border-accent bg-surface px-2.5 py-1 text-xs text-ink"
                >
                  <span>{f.titleEnglish || f.title}</span>
                  <button
                    type="button"
                    onClick={() => toggleFeatured(f.id, true)}
                    aria-label="Remove from featured"
                    className="font-mono text-accent hover:text-ink"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 5: OPTIONAL API IMPORTER */}
      {activeTab === "import" && (
        <section className="border border-ink bg-elevated p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Optional AniList Importer
              </h2>
              <p className="mt-1 text-xs text-muted">
                Pull baseline metadata from AniList or keep everything 100% manual.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={importMediaType}
                onChange={(e) =>
                  setImportMediaType(e.target.value as "ANIME" | "MANGA")
                }
                className="border border-hairline bg-paper px-3 py-2 font-mono text-xs text-ink"
              >
                <option value="ANIME">Anime / Donghua / Movies</option>
                <option value="MANGA">Manga / Manhwa / Manhua</option>
              </select>
              <button
                type="button"
                disabled={importing}
                onClick={syncSeasonal}
                className="border border-ink px-3 py-2 text-xs font-semibold uppercase tracking-wider text-ink hover:bg-ink hover:text-paper disabled:opacity-50"
              >
                Sync Airing & Upcoming
              </button>
              <button
                type="button"
                disabled={importing}
                onClick={importBulkPage}
                className="bg-accent px-4 py-2 text-xs font-semibold uppercase tracking-wider text-accent-ink hover:bg-accent-hover disabled:opacity-50"
              >
                {importing
                  ? "Importing..."
                  : `Import Top 50 ${importMediaType} (Page ${bulkPage})`}
              </button>
            </div>
          </div>

          <form onSubmit={handleAniListSearch} className="flex gap-2">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search AniList..."
              className="flex-1 border border-hairline bg-paper px-3 py-2 text-xs text-ink focus:border-ink focus:outline-none"
            />
            <button
              type="submit"
              disabled={importing}
              className="border border-ink px-4 py-2 text-xs font-semibold uppercase tracking-wider text-ink hover:bg-ink hover:text-paper disabled:opacity-50"
            >
              Search
            </button>
          </form>

          {searchResults.length > 0 && (
            <div className="divide-y divide-hairline border border-hairline bg-paper">
              {searchResults.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-serif text-sm font-semibold text-ink">
                      {item.title.english || item.title.romaji}
                    </span>
                    <span className="ml-2 font-mono text-[11px] text-muted">
                      {item.format || "TV"} · {item.seasonYear || "—"} ·{" "}
                      {item.episodes ? `${item.episodes} eps` : "TBA"}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={importing}
                    onClick={() => importSingle(item.id)}
                    className="bg-accent px-3 py-1 font-mono text-[11px] font-semibold text-accent-ink hover:bg-accent-hover"
                  >
                    + Import
                  </button>
                </div>
              ))}
            </div>
          )}

          {importMessage && <p className="text-xs text-accent">{importMessage}</p>}
        </section>
      )}

      {/* TAB: USER SUBMISSIONS QUEUE */}
      {activeTab === "submissions" && (
        <div className="border border-hairline bg-elevated divide-y divide-hairline">
          {submissions.length === 0 ? (
            <p className="px-5 py-4 text-xs text-muted">No user submissions yet.</p>
          ) : (
            submissions.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs"
              >
                <div className="min-w-0 space-y-1">
                  <p className="font-serif text-base font-semibold text-ink">
                    {s.title}
                  </p>
                  <p className="font-mono text-[11px] text-muted">
                    @{s.username} · {s.mediaKind} · {s.countryOfOrigin} ·{" "}
                    <span className="text-ink">{s.status}</span>
                  </p>
                  {s.notes && <p className="text-xs text-muted">{s.notes}</p>}
                  {s.sourceUrl && (
                    <a
                      href={s.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-[11px] text-accent underline"
                    >
                      Reference Link →
                    </a>
                  )}
                </div>

                {s.status === "PENDING" && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch("/api/submissions", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ id: s.id, status: "APPROVED" }),
                        });
                        if (res.ok) {
                          setSubmissions((prev) =>
                            prev.map((item) =>
                              item.id === s.id ? { ...item, status: "APPROVED" } : item
                            )
                          );
                        }
                      }}
                      className="bg-accent px-3 py-1.5 font-mono text-[11px] font-semibold text-accent-ink hover:bg-accent-hover"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch("/api/submissions", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ id: s.id, status: "REJECTED" }),
                        });
                        if (res.ok) {
                          setSubmissions((prev) =>
                            prev.map((item) =>
                              item.id === s.id ? { ...item, status: "REJECTED" } : item
                            )
                          );
                        }
                      }}
                      className="border border-hairline px-3 py-1.5 font-mono text-[11px] text-muted hover:border-ink hover:text-ink"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 6: MODERATION */}
      {activeTab === "moderation" && (
        <div className="border border-hairline bg-elevated divide-y divide-hairline">
          {reviews.length === 0 ? (
            <p className="px-5 py-4 text-xs text-muted">No reviews to moderate.</p>
          ) : (
            reviews.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-3 px-5 py-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-serif text-sm font-semibold text-ink">
                    {r.title}
                  </p>
                  <p className="font-mono text-[11px] text-muted">
                    @{r.username} on {r.animeTitle} · {r.rating}/10
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!confirm("Delete this review?")) return;
                    const res = await fetch(`/api/admin/reviews?id=${r.id}`, {
                      method: "DELETE",
                    });
                    if (res.ok) {
                      setReviews((prev) => prev.filter((item) => item.id !== r.id));
                    }
                  }}
                  aria-label="Delete review"
                  className="border border-hairline p-1.5 text-muted hover:border-accent hover:text-accent"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
