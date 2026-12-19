"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Clapperboard,
  Download,
  Film,
  Inbox,
  LayoutDashboard,
  Library,
  MessageSquare,
  PlusCircle,
  ShieldAlert,
  Star,
  Trash2,
  Users,
} from "lucide-react";

const INPUT_CLS =
  "w-full rounded-xl border border-hairline bg-paper px-3.5 py-2 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none";
const CARD_CLS =
  "rounded-2xl border border-hairline bg-elevated shadow-xs";
const BTN_OUTLINE_CLS =
  "rounded-xl border border-hairline bg-surface px-3.5 py-1.5 font-mono text-[11px] font-medium text-ink transition-colors hover:border-ink/40";
const BTN_ACCENT_CLS =
  "rounded-xl bg-accent px-4 py-2 text-xs font-semibold uppercase tracking-wider text-accent-ink shadow-sm transition-colors hover:bg-accent-hover disabled:opacity-50";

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

interface AdminEpisodeCommentRow {
  id: string;
  content: string;
  hasSpoilers: boolean;
  username: string;
  episodeNumber: number;
  animeTitle: string;
  animeSlug: string;
}

interface AdminUserRow {
  id: string;
  username: string;
  email: string;
  role: "USER" | "ADMIN";
  createdAt: string;
  subscriptionStatus: string | null;
  bookmarksCount: number;
  reviewsCount: number;
  commentsCount: number;
}

interface AdminEpisodeItem {
  id: string;
  animeId: string;
  number: number;
  title: string;
  synopsis: string | null;
  thumbnail: string | null;
  status: string;
  isFiller: boolean;
  isRecap: boolean;
  ratingAvg: number;
  ratingCount: number;
  _count: { comments: number };
}

export function AdminClient({
  currentUserId,
  stats,
  pagination,
  initialFeatured = [],
  initialAnimes,
  initialReviews = [],
  initialEpisodeComments = [],
  initialUsers = [],
  initialSubmissions = [],
}: {
  currentUserId: string;
  stats: AdminStats;
  pagination: { page: number; totalPages: number; query: string; initialTab: string };
  initialFeatured?: Array<{
    id: string;
    title: string;
    titleEnglish: string | null;
    coverImage?: string;
    featured: boolean;
  }>;
  initialAnimes: AdminAnimeRow[];
  initialReviews?: AdminReviewRow[];
  initialEpisodeComments?: AdminEpisodeCommentRow[];
  initialUsers?: AdminUserRow[];
  initialSubmissions?: AdminSubmissionRow[];
}) {
  const router = useRouter();
  const VALID_TABS = [
    "overview",
    "catalog",
    "episodes",
    "add",
    "featured",
    "import",
    "submissions",
    "moderation",
    "users",
  ] as const;
  type AdminTab = (typeof VALID_TABS)[number];

  function resolveTab(tab: string): AdminTab {
    return (VALID_TABS as readonly string[]).includes(tab)
      ? (tab as AdminTab)
      : "overview";
  }

  const [activeTab, setActiveTab] = useState<AdminTab>(() =>
    resolveTab(pagination.initialTab)
  );

  const [animes, setAnimes] = useState(initialAnimes);
  const [featuredItems, setFeaturedItems] = useState(initialFeatured);
  const [reviews, setReviews] = useState(initialReviews);
  const [episodeComments, setEpisodeComments] = useState(initialEpisodeComments);
  const [usersList, setUsersList] = useState(initialUsers);
  const [submissions, setSubmissions] = useState(initialSubmissions);
  const [catalogSearch, setCatalogSearch] = useState(pagination.query);
  const [modFilter, setModFilter] = useState<"reviews" | "comments">("reviews");

  useEffect(() => {
    setAnimes(initialAnimes);
  }, [initialAnimes]);

  useEffect(() => {
    setFeaturedItems(initialFeatured);
  }, [initialFeatured]);

  useEffect(() => {
    setReviews(initialReviews);
  }, [initialReviews]);

  useEffect(() => {
    setEpisodeComments(initialEpisodeComments);
  }, [initialEpisodeComments]);

  useEffect(() => {
    setUsersList(initialUsers);
  }, [initialUsers]);

  // Episodes Manager state
  const [epAnimeSearch, setEpAnimeSearch] = useState("");
  const [epAnimeMatches, setEpAnimeMatches] = useState<
    Array<{ id: string; title: string; titleEnglish: string | null; coverImage?: string }>
  >([]);
  const [selectedEpAnime, setSelectedEpAnime] = useState<{
    id: string;
    title: string;
    titleEnglish: string | null;
    episodes?: number | null;
  } | null>(null);
  const [episodesList, setEpisodesList] = useState<AdminEpisodeItem[]>([]);
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);
  const [epMessage, setEpMessage] = useState<string | null>(null);
  const [bulkEpCount, setBulkEpCount] = useState("");
  const [epForm, setEpForm] = useState({
    number: "",
    title: "",
    thumbnail: "",
    synopsis: "",
    isFiller: false,
    isRecap: false,
  });
  const [editingEpisodeId, setEditingEpisodeId] = useState<string | null>(null);
  const [epEditForm, setEpEditForm] = useState({
    title: "",
    thumbnail: "",
    synopsis: "",
    status: "AIRED",
    isFiller: false,
    isRecap: false,
  });

  useEffect(() => {
    const q = epAnimeSearch.trim();
    if (!q) {
      setEpAnimeMatches([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/admin/anime?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = await res.json();
          setEpAnimeMatches(data.results ?? []);
        }
      } catch {
        // ignore abort
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [epAnimeSearch]);

  async function selectAnimeForEpisodes(anime: {
    id: string;
    title: string;
    titleEnglish: string | null;
    episodes?: number | null;
  }) {
    setSelectedEpAnime(anime);
    setEpAnimeSearch("");
    setEpAnimeMatches([]);
    setEpMessage(null);
    setEditingEpisodeId(null);
    setBulkEpCount(anime.episodes ? String(anime.episodes) : "");
    setLoadingEpisodes(true);
    try {
      const res = await fetch(`/api/admin/episodes?animeId=${anime.id}`);
      if (res.ok) {
        const data = await res.json();
        setEpisodesList(data.episodes ?? []);
      }
    } finally {
      setLoadingEpisodes(false);
    }
  }

  // Users search state
  const [userQuery, setUserQuery] = useState("");
  const [searchingUsers, setSearchingUsers] = useState(false);

  async function searchUsers(e: React.FormEvent) {
    e.preventDefault();
    setSearchingUsers(true);
    try {
      const res = await fetch(`/api/admin/users?q=${encodeURIComponent(userQuery.trim())}`);
      if (res.ok) {
        const data = await res.json();
        setUsersList(
          (data.users ?? []).map(
            (u: {
              id: string;
              username: string;
              email: string;
              role: "USER" | "ADMIN";
              createdAt: string;
              subscription?: { status: string } | null;
              _count?: { bookmarks: number; reviews: number; episodeComments: number };
            }) => ({
              id: u.id,
              username: u.username,
              email: u.email,
              role: u.role,
              createdAt: u.createdAt,
              subscriptionStatus: u.subscription?.status ?? null,
              bookmarksCount: u._count?.bookmarks ?? 0,
              reviewsCount: u._count?.reviews ?? 0,
              commentsCount: u._count?.episodeComments ?? 0,
            })
          )
        );
      }
    } finally {
      setSearchingUsers(false);
    }
  }

  useEffect(() => {
    setSubmissions(initialSubmissions);
  }, [initialSubmissions]);

  useEffect(() => {
    setCatalogSearch(pagination.query);
  }, [pagination.query]);

  useEffect(() => {
    setActiveTab(resolveTab(pagination.initialTab));
  }, [pagination.initialTab]);

  function selectTab(tab: AdminTab) {
    setActiveTab(tab);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", tab);
    if (tab !== "catalog") {
      url.searchParams.delete("page");
      url.searchParams.delete("q");
    }
    window.history.replaceState(null, "", url.toString());
  }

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
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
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
  const [featuredMatches, setFeaturedMatches] = useState<
    Array<{
      id: string;
      title: string;
      titleEnglish: string | null;
      coverImage?: string;
      featured: boolean;
    }>
  >([]);
  const [searchingFeatured, setSearchingFeatured] = useState(false);

  useEffect(() => {
    const q = featuredQuery.trim();
    if (!q) {
      setFeaturedMatches([]);
      setSearchingFeatured(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearchingFeatured(true);
      try {
        const res = await fetch(
          `/api/admin/anime?unfeatured=true&q=${encodeURIComponent(q)}`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data = await res.json();
          setFeaturedMatches(data.results ?? []);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setFeaturedMatches([]);
        }
      } finally {
        setSearchingFeatured(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [featuredQuery]);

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
    setEditError(null);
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
    setSavingEdit(true);
    setEditError(null);
    try {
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
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not save changes.");
      }
      setAnimes((prev) =>
        prev.map((a) => (a.id === id ? { ...a, ...data.anime } : a))
      );
      setEditingId(null);
      router.refresh();
    } catch (err) {
      setEditError((err as Error).message);
    } finally {
      setSavingEdit(false);
    }
  }

  async function toggleFeatured(
    id: string,
    current: boolean,
    item?: { id: string; title: string; titleEnglish: string | null; coverImage?: string }
  ) {
    const res = await fetch("/api/admin/anime", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, featured: !current }),
    });
    if (!res.ok) {
      alert("Could not update featured status.");
      return;
    }
    const data = await res.json();
    const updated = data.anime;
    setAnimes((prev) =>
      prev.map((a) => (a.id === id ? { ...a, featured: !current } : a))
    );
    if (current) {
      setFeaturedItems((prev) => prev.filter((f) => f.id !== id));
    } else {
      const target =
        item ||
        animes.find((a) => a.id === id) ||
        (updated
          ? {
              id: updated.id,
              title: updated.title,
              titleEnglish: updated.titleEnglish,
              coverImage: updated.coverImage,
            }
          : null);
      if (target) {
        setFeaturedItems((prev) =>
          prev.some((f) => f.id === id)
            ? prev
            : [...prev, { ...target, featured: true }]
        );
      }
    }
    router.refresh();
  }

  async function deleteAnime(id: string, name: string) {
    if (!confirm(`Delete "${name}" from database?`)) return;
    const res = await fetch(`/api/admin/anime?id=${id}`, { method: "DELETE" });
    if (!res.ok) {
      alert("Could not delete entry.");
      return;
    }
    setAnimes((prev) => prev.filter((a) => a.id !== id));
    setFeaturedItems((prev) => prev.filter((f) => f.id !== id));
    router.refresh();
  }

  async function clearAllCatalog() {
    if (
      !confirm(
        "WARNING: This will delete EVERY anime, manga, and movie in your database so you can start 100% fresh. Continue?"
      )
    )
      return;
    const res = await fetch("/api/admin/anime?all=true", { method: "DELETE" });
    if (!res.ok) {
      alert("Could not clear catalog.");
      return;
    }
    setAnimes([]);
    setFeaturedItems([]);
    setReviews([]);
    router.refresh();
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

  const featuredList = featuredItems;

  const filteredCatalog = catalogSearch.trim()
    ? animes.filter(
        (a) =>
          a.title.toLowerCase().includes(catalogSearch.toLowerCase()) ||
          (a.titleEnglish || "").toLowerCase().includes(catalogSearch.toLowerCase())
      )
    : animes;

  const pendingCount = submissions.filter((s) => s.status === "PENDING").length;

  const tabs = [
    { id: "overview" as const, label: "Overview", icon: LayoutDashboard },
    { id: "catalog" as const, label: `Catalog (${stats.totalEntries})`, icon: Library },
    { id: "episodes" as const, label: `Episodes (${stats.totalEpisodes})`, icon: Clapperboard },
    { id: "add" as const, label: "Add Manual", icon: PlusCircle },
    { id: "featured" as const, label: `Featured (${featuredList.length})`, icon: Star },
    { id: "submissions" as const, label: `Submissions (${pendingCount})`, icon: Inbox },
    { id: "import" as const, label: "API Importer", icon: Download },
    {
      id: "moderation" as const,
      label: `Moderation (${reviews.length + episodeComments.length})`,
      icon: ShieldAlert,
    },
    { id: "users" as const, label: `Users (${stats.totalUsers})`, icon: Users },
  ];

  return (
    <div className="space-y-8">
      {/* Command Center Pill Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-hairline bg-surface/70 p-1.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => selectTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-mono text-xs uppercase tracking-wider transition-all ${
                isActive
                  ? "bg-accent font-semibold text-accent-ink shadow-sm"
                  : "text-muted hover:bg-elevated hover:text-ink"
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            {[
              { label: "Total Titles", value: stats.totalEntries, icon: Film },
              { label: "Users", value: stats.totalUsers, icon: Users },
              { label: "Bookmarks", value: stats.totalBookmarks, icon: Bookmark },
              { label: "Reviews", value: reviews.length, icon: MessageSquare },
              { label: "Episodes", value: stats.totalEpisodes, icon: Clapperboard },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className={`${CARD_CLS} p-5`}>
                  <div className="flex items-center justify-between">
                    <p className="font-mono text-[11px] uppercase text-muted">
                      {stat.label}
                    </p>
                    <Icon className="h-4 w-4 text-accent" aria-hidden />
                  </div>
                  <p className="mt-2 font-serif text-3xl font-bold tabular-nums text-ink">
                    {stat.value.toLocaleString()}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="space-y-3 rounded-2xl border border-danger/40 bg-danger/10 p-6">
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
              className="rounded-xl bg-danger px-4 py-2 font-mono text-xs font-semibold uppercase text-white transition-opacity hover:opacity-90"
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
              className="flex-1 rounded-xl border border-hairline bg-elevated px-4 py-2.5 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
            {pagination.query && (
              <Link
                href="/admin?tab=catalog"
                className="inline-flex items-center rounded-xl border border-hairline bg-surface px-3.5 py-2 font-mono text-xs text-muted transition-colors hover:border-ink/40 hover:text-ink"
              >
                Clear
              </Link>
            )}
            <button type="submit" className={BTN_ACCENT_CLS}>
              Search
            </button>
          </form>

          <div className={`${CARD_CLS} divide-y divide-hairline overflow-hidden`}>
            {filteredCatalog.length === 0 ? (
              <p className="p-6 text-xs text-muted">No matching entries found.</p>
            ) : (
              filteredCatalog.map((a) => (
                <div key={a.id} className="p-4 text-xs transition-colors hover:bg-surface/40">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3.5">
                      <img
                        src={a.coverImage}
                        alt={a.titleEnglish || a.title}
                        className="h-16 w-11 shrink-0 rounded-lg border border-hairline object-cover"
                      />
                      <div className="min-w-0 space-y-1">
                        <Link
                          href={`/anime/${a.slug}`}
                          className="block truncate font-serif text-base font-semibold text-ink hover:text-accent"
                        >
                          {a.titleEnglish || a.title}
                        </Link>
                        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-muted">
                          <span className="rounded-full border border-hairline bg-surface px-2 py-0.5 text-ink">
                            {a.mediaKind}
                          </span>
                          <span>{a.countryOfOrigin}</span>
                          <span>·</span>
                          <span>{a.type}</span>
                          <span>·</span>
                          <span>{a.releaseYear ?? "—"}</span>
                          <span>·</span>
                          <span>{a.bookmarkCount} bookmarks</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          editingId === a.id ? setEditingId(null) : startFullEdit(a)
                        }
                        className={BTN_OUTLINE_CLS}
                      >
                        {editingId === a.id ? "Close Editor" : "Full Edit"}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFeatured(a.id, a.featured)}
                        className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 font-mono text-[11px] font-medium transition-colors ${
                          a.featured
                            ? "border-accent bg-accent text-accent-ink"
                            : "border-hairline bg-surface text-muted hover:border-ink/40 hover:text-ink"
                        }`}
                      >
                        <Star className="h-3 w-3" />
                        {a.featured ? "Featured" : "Feature"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteAnime(a.id, a.titleEnglish || a.title)}
                        aria-label="Delete entry"
                        className="rounded-xl border border-hairline bg-surface p-2 text-muted transition-colors hover:border-danger hover:text-danger"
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
                          className={INPUT_CLS}
                        />
                        <input
                          type="text"
                          value={editForm.titleEnglish}
                          onChange={(e) =>
                            setEditForm({ ...editForm, titleEnglish: e.target.value })
                          }
                          placeholder="English Title"
                          className={INPUT_CLS}
                        />
                        <input
                          type="text"
                          value={editForm.titleJapanese}
                          onChange={(e) =>
                            setEditForm({ ...editForm, titleJapanese: e.target.value })
                          }
                          placeholder="Japanese / Native Title"
                          className={INPUT_CLS}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                        <select
                          value={editForm.mediaKind}
                          onChange={(e) =>
                            setEditForm({ ...editForm, mediaKind: e.target.value })
                          }
                          className={INPUT_CLS}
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
                          className={INPUT_CLS}
                        />
                        <select
                          value={editForm.status}
                          onChange={(e) =>
                            setEditForm({ ...editForm, status: e.target.value })
                          }
                          className={INPUT_CLS}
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
                          className={INPUT_CLS}
                        />
                        <input
                          type="number"
                          value={editForm.chapters}
                          onChange={(e) =>
                            setEditForm({ ...editForm, chapters: e.target.value })
                          }
                          placeholder="Chapters"
                          className={INPUT_CLS}
                        />
                        <input
                          type="number"
                          value={editForm.releaseYear}
                          onChange={(e) =>
                            setEditForm({ ...editForm, releaseYear: e.target.value })
                          }
                          placeholder="Year"
                          className={INPUT_CLS}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <select
                          value={editForm.type}
                          onChange={(e) =>
                            setEditForm({ ...editForm, type: e.target.value })
                          }
                          className={INPUT_CLS}
                        >
                          <option value="TV">Format: TV</option>
                          <option value="MOVIE">Format: MOVIE</option>
                          <option value="MANGA">Format: MANGA</option>
                          <option value="OVA">Format: OVA</option>
                          <option value="ONA">Format: ONA</option>
                          <option value="SPECIAL">Format: SPECIAL</option>
                          <option value="ONE_SHOT">Format: ONE_SHOT</option>
                          <option value="NOVEL">Format: NOVEL</option>
                        </select>
                        <input
                          type="url"
                          value={editForm.bannerImage}
                          onChange={(e) =>
                            setEditForm({ ...editForm, bannerImage: e.target.value })
                          }
                          placeholder="Banner Image URL (optional)"
                          className={INPUT_CLS}
                        />
                        <input
                          type="text"
                          value={editForm.studio}
                          onChange={(e) =>
                            setEditForm({ ...editForm, studio: e.target.value })
                          }
                          placeholder="Studio / Publisher"
                          className={INPUT_CLS}
                        />
                        <input
                          type="text"
                          value={editForm.source}
                          onChange={(e) =>
                            setEditForm({ ...editForm, source: e.target.value })
                          }
                          placeholder="Source (Manga / Original / LN)"
                          className={INPUT_CLS}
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
                          className={INPUT_CLS}
                        />
                        <input
                          type="url"
                          value={editForm.trailerUrl}
                          onChange={(e) =>
                            setEditForm({ ...editForm, trailerUrl: e.target.value })
                          }
                          placeholder="YouTube Trailer URL"
                          className={INPUT_CLS}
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
                          className={INPUT_CLS}
                        />
                        <input
                          type="text"
                          value={editForm.featuredImages}
                          onChange={(e) =>
                            setEditForm({ ...editForm, featuredImages: e.target.value })
                          }
                          placeholder="Featured Collage URLs (up to 3 comma-separated)"
                          className={INPUT_CLS}
                        />
                      </div>

                      <textarea
                        rows={3}
                        value={editForm.synopsis}
                        onChange={(e) =>
                          setEditForm({ ...editForm, synopsis: e.target.value })
                        }
                        placeholder="Synopsis..."
                        className={INPUT_CLS}
                      />

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <textarea
                          rows={2}
                          value={editForm.editorialNote}
                          onChange={(e) =>
                            setEditForm({ ...editForm, editorialNote: e.target.value })
                          }
                          placeholder="Editorial Note..."
                          className={INPUT_CLS}
                        />
                        <textarea
                          rows={2}
                          value={editForm.watchOrderNote}
                          onChange={(e) =>
                            setEditForm({ ...editForm, watchOrderNote: e.target.value })
                          }
                          placeholder="Watch Order..."
                          className={INPUT_CLS}
                        />
                        <textarea
                          rows={2}
                          value={editForm.pacingNote}
                          onChange={(e) =>
                            setEditForm({ ...editForm, pacingNote: e.target.value })
                          }
                          placeholder="Pacing / Filler Guide..."
                          className={INPUT_CLS}
                        />
                      </div>

                      {editForm.relations.length > 0 && (
                        <div className="space-y-2 rounded-xl border border-hairline bg-paper p-3.5">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
                            Reorder Watch Order ({editForm.relations.length})
                          </p>
                          <div className="space-y-1.5">
                            {editForm.relations.map((rel, idx) => (
                              <div
                                key={`${rel.relationType}-${rel.title}`}
                                className="flex items-center justify-between gap-2 rounded-lg border border-hairline bg-elevated px-3 py-1.5"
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
                                    className="rounded-md border border-hairline px-2 py-0.5 transition-colors hover:border-ink/40 disabled:opacity-30"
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
                                    className="rounded-md border border-hairline px-2 py-0.5 transition-colors hover:border-ink/40 disabled:opacity-30"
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
                                    className="rounded-md border border-hairline px-2 py-0.5 text-accent transition-colors hover:border-accent"
                                  >
                                    ×
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          disabled={savingEdit}
                          onClick={() => saveFullEdit(a.id)}
                          className={BTN_ACCENT_CLS}
                        >
                          {savingEdit ? "Saving..." : "Save All Changes"}
                        </button>
                        {editError && (
                          <span className="text-xs text-danger">{editError}</span>
                        )}
                      </div>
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
                  className={BTN_OUTLINE_CLS}
                >
                  ← Previous
                </Link>
              ) : (
                <span className="rounded-xl border border-hairline bg-surface/50 px-3.5 py-1.5 font-mono text-[11px] text-muted opacity-50">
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
                  className={BTN_OUTLINE_CLS}
                >
                  Next →
                </Link>
              ) : (
                <span className="rounded-xl border border-hairline bg-surface/50 px-3.5 py-1.5 font-mono text-[11px] text-muted opacity-50">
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
          className={`${CARD_CLS} space-y-4 p-6`}
        >
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Add Entry Manually (100% Custom)
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs text-muted">Main Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Bocchi the Rock!"
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-muted">English Title</label>
              <input
                type="text"
                value={titleEnglish}
                onChange={(e) => setTitleEnglish(e.target.value)}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-muted">Native / Japanese Title</label>
              <input
                type="text"
                value={titleJapanese}
                onChange={(e) => setTitleJapanese(e.target.value)}
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-6">
            <div>
              <label className="mb-1.5 block text-xs text-muted">Media Kind</label>
              <select
                value={mediaKind}
                onChange={(e) => setMediaKind(e.target.value)}
                className={INPUT_CLS}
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
              <label className="mb-1.5 block text-xs text-muted">Country</label>
              <select
                value={countryOfOrigin}
                onChange={(e) => setCountryOfOrigin(e.target.value)}
                className={INPUT_CLS}
              >
                <option value="JP">Japan (JP)</option>
                <option value="KR">Korea (KR)</option>
                <option value="CN">China (CN)</option>
                <option value="US">USA / Global</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-muted">Format</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className={INPUT_CLS}
              >
                <option value="TV">TV</option>
                <option value="MOVIE">MOVIE</option>
                <option value="MANGA">MANGA</option>
                <option value="OVA">OVA</option>
                <option value="ONA">ONA</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-muted">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className={INPUT_CLS}
              >
                <option value="COMPLETED">COMPLETED</option>
                <option value="AIRING">AIRING</option>
                <option value="UPCOMING">UPCOMING</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-muted">Episodes / Ch</label>
              <input
                type="number"
                value={
                  mediaKind === "MANGA" || mediaKind === "MANHWA" || mediaKind === "MANHUA"
                    ? chapters
                    : episodes
                }
                onChange={(e) =>
                  mediaKind === "MANGA" || mediaKind === "MANHWA" || mediaKind === "MANHUA"
                    ? setChapters(e.target.value)
                    : setEpisodes(e.target.value)
                }
                placeholder="12"
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-muted">Year</label>
              <input
                type="number"
                value={releaseYear}
                onChange={(e) => setReleaseYear(e.target.value)}
                placeholder="2025"
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs text-muted">Cover Image URL *</label>
              <input
                type="url"
                required
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                placeholder="https://..."
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-muted">YouTube Trailer URL</label>
              <input
                type="url"
                value={trailerUrl}
                onChange={(e) => setTrailerUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-muted">Genres (comma-separated)</label>
              <input
                type="text"
                value={genres}
                onChange={(e) => setGenres(e.target.value)}
                placeholder="Drama, Fantasy, Action"
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs text-muted">Banner Image URL (optional)</label>
              <input
                type="url"
                value={bannerImage}
                onChange={(e) => setBannerImage(e.target.value)}
                placeholder="https://..."
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-muted">Title Logo PNG URL (optional)</label>
              <input
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://..."
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs text-muted">Studio / Publisher</label>
              <input
                type="text"
                value={studio}
                onChange={(e) => setStudio(e.target.value)}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-muted">Source Material</label>
              <input
                type="text"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="Manga / Original / Light Novel"
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-muted">Synopsis *</label>
            <textarea
              required
              rows={3}
              value={synopsis}
              onChange={(e) => setSynopsis(e.target.value)}
              className={INPUT_CLS}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <textarea
              rows={2}
              value={editorialNote}
              onChange={(e) => setEditorialNote(e.target.value)}
              placeholder="Your Editorial Opinion..."
              className={INPUT_CLS}
            />
            <textarea
              rows={2}
              value={watchOrderNote}
              onChange={(e) => setWatchOrderNote(e.target.value)}
              placeholder="Watch Order Guide..."
              className={INPUT_CLS}
            />
            <textarea
              rows={2}
              value={pacingNote}
              onChange={(e) => setPacingNote(e.target.value)}
              placeholder="Pacing / Filler Guide..."
              className={INPUT_CLS}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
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
              className={BTN_ACCENT_CLS}
            >
              {saving ? "Saving..." : "Publish to Database"}
            </button>
          </div>

          {message && <p className="text-xs text-accent">{message}</p>}
        </form>
      )}

      {/* TAB 4: FEATURED MANAGER */}
      {activeTab === "featured" && (
        <section className={`${CARD_CLS} space-y-4 p-6`}>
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
            className={INPUT_CLS}
          />

          {searchingFeatured && (
            <p className="font-mono text-[11px] text-muted">Searching catalog...</p>
          )}

          {!searchingFeatured && featuredQuery.trim() && featuredMatches.length === 0 && (
            <p className="font-mono text-[11px] text-muted">
              No matching unfeatured titles found.
            </p>
          )}

          {featuredMatches.length > 0 && (
            <div className="divide-y divide-hairline overflow-hidden rounded-xl border border-hairline bg-paper">
              {featuredMatches.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {m.coverImage && (
                      <img
                        src={m.coverImage}
                        alt={m.titleEnglish || m.title}
                        className="h-11 w-8 shrink-0 rounded-md bg-surface object-cover"
                      />
                    )}
                    <span className="truncate font-serif text-sm font-semibold text-ink">
                      {m.titleEnglish || m.title}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      toggleFeatured(m.id, false, m);
                      setFeaturedQuery("");
                    }}
                    className="shrink-0 rounded-xl bg-accent px-3 py-1.5 font-mono text-[11px] font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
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
                  className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs text-ink"
                >
                  {f.coverImage && (
                    <img
                      src={f.coverImage}
                      alt={f.titleEnglish || f.title}
                      className="h-5 w-4 rounded object-cover"
                    />
                  )}
                  <span>{f.titleEnglish || f.title}</span>
                  <button
                    type="button"
                    onClick={() => toggleFeatured(f.id, true)}
                    aria-label="Remove from featured"
                    className="font-mono text-accent transition-colors hover:text-ink"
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
        <section className={`${CARD_CLS} space-y-5 p-6`}>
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
                className="rounded-xl border border-hairline bg-paper px-3 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
              >
                <option value="ANIME">Anime / Donghua / Movies</option>
                <option value="MANGA">Manga / Manhwa / Manhua</option>
              </select>
              <button
                type="button"
                disabled={importing}
                onClick={syncSeasonal}
                className="rounded-xl border border-hairline bg-surface px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:border-ink/40 disabled:opacity-50"
              >
                Sync Airing & Upcoming
              </button>
              <button
                type="button"
                disabled={importing}
                onClick={importBulkPage}
                className={BTN_ACCENT_CLS}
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
              className={`flex-1 ${INPUT_CLS}`}
            />
            <button
              type="submit"
              disabled={importing}
              className="rounded-xl border border-hairline bg-surface px-4 py-2 text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:border-ink/40 disabled:opacity-50"
            >
              Search
            </button>
          </form>

          {searchResults.length > 0 && (
            <div className="divide-y divide-hairline overflow-hidden rounded-xl border border-hairline bg-paper">
              {searchResults.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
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
                    className="shrink-0 rounded-xl bg-accent px-3 py-1.5 font-mono text-[11px] font-semibold text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-50"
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
        <div className={`${CARD_CLS} divide-y divide-hairline overflow-hidden`}>
          {submissions.length === 0 ? (
            <p className="px-5 py-6 text-xs text-muted">No user submissions yet.</p>
          ) : (
            submissions.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-serif text-base font-semibold text-ink">
                      {s.title}
                    </p>
                    <span
                      className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                        s.status === "APPROVED"
                          ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-400"
                          : s.status === "REJECTED"
                            ? "border-danger/30 bg-danger/15 text-danger"
                            : "border-accent/30 bg-accent/15 text-accent"
                      }`}
                    >
                      {s.status}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-muted">
                    @{s.username} · {s.mediaKind} · {s.countryOfOrigin}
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
                          router.refresh();
                        } else {
                          alert("Could not approve submission.");
                        }
                      }}
                      className="rounded-xl bg-accent px-3.5 py-1.5 font-mono text-[11px] font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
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
                          router.refresh();
                        } else {
                          alert("Could not reject submission.");
                        }
                      }}
                      className="rounded-xl border border-hairline bg-surface px-3.5 py-1.5 font-mono text-[11px] text-muted transition-colors hover:border-danger hover:text-danger"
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

      {/* TAB: EPISODES MANAGER */}
      {activeTab === "episodes" && (
        <div className="space-y-6">
          <section className={`${CARD_CLS} space-y-4 p-6`}>
            <div>
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Episode Manager
              </h2>
              <p className="mt-1 text-xs text-muted">
                Search any series to edit episode titles, synopses, thumbnails, or mark Filler / Recap flags.
              </p>
            </div>

            <input
              type="search"
              value={epAnimeSearch}
              onChange={(e) => setEpAnimeSearch(e.target.value)}
              placeholder="Search anime in database to manage its episodes..."
              className={INPUT_CLS}
            />

            {epAnimeMatches.length > 0 && (
              <div className="divide-y divide-hairline overflow-hidden rounded-xl border border-hairline bg-paper">
                {epAnimeMatches.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => selectAnimeForEpisodes(m)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-xs transition-colors hover:bg-surface/60"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {m.coverImage && (
                        <img
                          src={m.coverImage}
                          alt={m.titleEnglish || m.title}
                          className="h-10 w-7 shrink-0 rounded object-cover"
                        />
                      )}
                      <span className="truncate font-serif text-sm font-semibold text-ink">
                        {m.titleEnglish || m.title}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-accent">Manage →</span>
                  </button>
                ))}
              </div>
            )}

            {!selectedEpAnime && animes.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  Quick Pick:
                </span>
                {animes.slice(0, 5).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => selectAnimeForEpisodes(a)}
                    className="rounded-full border border-hairline bg-surface px-3 py-1 text-xs text-ink transition-colors hover:border-accent hover:text-accent"
                  >
                    {a.titleEnglish || a.title}
                  </button>
                ))}
              </div>
            )}
          </section>

          {selectedEpAnime && (
            <section className={`${CARD_CLS} space-y-5 p-6`}>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
                <div>
                  <h3 className="font-serif text-xl font-semibold text-ink">
                    {selectedEpAnime.titleEnglish || selectedEpAnime.title}
                  </h3>
                  <p className="font-mono text-[11px] text-muted">
                    {episodesList.length} episodes in database
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={2000}
                    value={bulkEpCount}
                    onChange={(e) => setBulkEpCount(e.target.value)}
                    placeholder="Count (e.g. 24)"
                    className="w-32 rounded-xl border border-hairline bg-paper px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const count = Number(bulkEpCount);
                      if (!count || count < 1) return;
                      const res = await fetch("/api/admin/episodes", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          mode: "bulk_generate",
                          animeId: selectedEpAnime.id,
                          count,
                        }),
                      });
                      const data = await res.json();
                      if (res.ok) {
                        setEpisodesList(data.episodes ?? []);
                        setEpMessage(`Generated ${data.createdCount} missing episodes.`);
                        router.refresh();
                      } else {
                        setEpMessage(data.error || "Bulk generate failed.");
                      }
                    }}
                    className={BTN_OUTLINE_CLS}
                  >
                    Bulk Generate 1..N
                  </button>
                </div>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setEpMessage(null);
                  const res = await fetch("/api/admin/episodes", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      animeId: selectedEpAnime.id,
                      number: Number(epForm.number),
                      title: epForm.title,
                      thumbnail: epForm.thumbnail || null,
                      synopsis: epForm.synopsis || null,
                      isFiller: epForm.isFiller,
                      isRecap: epForm.isRecap,
                    }),
                  });
                  const data = await res.json();
                  if (res.ok && data.episode) {
                    setEpisodesList((prev) =>
                      [...prev.filter((item) => item.id !== data.episode.id), data.episode].sort(
                        (a, b) => a.number - b.number
                      )
                    );
                    setEpForm({
                      number: "",
                      title: "",
                      thumbnail: "",
                      synopsis: "",
                      isFiller: false,
                      isRecap: false,
                    });
                    setEpMessage(`Saved Episode ${data.episode.number}.`);
                    router.refresh();
                  } else {
                    setEpMessage(data.error || "Could not save episode.");
                  }
                }}
                className="space-y-3 rounded-xl border border-hairline bg-paper p-4"
              >
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
                  Add or Upsert Episode
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <input
                    type="number"
                    required
                    min={1}
                    value={epForm.number}
                    onChange={(e) => setEpForm({ ...epForm, number: e.target.value })}
                    placeholder="Ep #"
                    className={INPUT_CLS}
                  />
                  <input
                    type="text"
                    value={epForm.title}
                    onChange={(e) => setEpForm({ ...epForm, title: e.target.value })}
                    placeholder="Episode Title"
                    className={`sm:col-span-2 ${INPUT_CLS}`}
                  />
                  <input
                    type="url"
                    value={epForm.thumbnail}
                    onChange={(e) => setEpForm({ ...epForm, thumbnail: e.target.value })}
                    placeholder="Thumbnail URL (optional)"
                    className={INPUT_CLS}
                  />
                </div>
                <textarea
                  rows={2}
                  value={epForm.synopsis}
                  onChange={(e) => setEpForm({ ...epForm, synopsis: e.target.value })}
                  placeholder="Episode synopsis..."
                  className={INPUT_CLS}
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-4 text-xs text-ink">
                    <label className="inline-flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={epForm.isFiller}
                        onChange={(e) => setEpForm({ ...epForm, isFiller: e.target.checked })}
                        className="accent-accent"
                      />
                      Filler
                    </label>
                    <label className="inline-flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={epForm.isRecap}
                        onChange={(e) => setEpForm({ ...epForm, isRecap: e.target.checked })}
                        className="accent-accent"
                      />
                      Recap
                    </label>
                  </div>
                  <button type="submit" className={BTN_ACCENT_CLS}>
                    Save Episode
                  </button>
                </div>
              </form>

              {epMessage && <p className="text-xs text-accent">{epMessage}</p>}

              {loadingEpisodes ? (
                <p className="font-mono text-xs text-muted">Loading episodes...</p>
              ) : episodesList.length === 0 ? (
                <p className="text-xs text-muted">
                  No episodes yet. Use &ldquo;Bulk Generate 1..N&rdquo; or add one above.
                </p>
              ) : (
                <div className="divide-y divide-hairline overflow-hidden rounded-xl border border-hairline bg-paper">
                  {episodesList.map((ep) => (
                    <div key={ep.id} className="p-3.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-semibold text-accent">
                              Ep {ep.number}
                            </span>
                            <span className="font-serif text-sm font-semibold text-ink">
                              {ep.title}
                            </span>
                            {ep.isFiller && (
                              <span className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] text-amber-400">
                                FILLER
                              </span>
                            )}
                            {ep.isRecap && (
                              <span className="rounded-full border border-sky-500/30 bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] text-sky-400">
                                RECAP
                              </span>
                            )}
                          </div>
                          <p className="font-mono text-[10px] text-muted">
                            {ep.status} · {ep.ratingCount > 0 ? `${ep.ratingAvg.toFixed(1)}★ (${ep.ratingCount})` : "Unrated"} · {ep._count.comments} comments
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (editingEpisodeId === ep.id) {
                                setEditingEpisodeId(null);
                              } else {
                                setEditingEpisodeId(ep.id);
                                setEpEditForm({
                                  title: ep.title,
                                  thumbnail: ep.thumbnail || "",
                                  synopsis: ep.synopsis || "",
                                  status: ep.status,
                                  isFiller: ep.isFiller,
                                  isRecap: ep.isRecap,
                                });
                              }
                            }}
                            className={BTN_OUTLINE_CLS}
                          >
                            {editingEpisodeId === ep.id ? "Close" : "Edit"}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!confirm(`Delete Episode ${ep.number}?`)) return;
                              const res = await fetch(`/api/admin/episodes?id=${ep.id}`, {
                                method: "DELETE",
                              });
                              if (res.ok) {
                                setEpisodesList((prev) => prev.filter((item) => item.id !== ep.id));
                                router.refresh();
                              }
                            }}
                            aria-label="Delete episode"
                            className="rounded-xl border border-hairline bg-surface p-2 text-muted transition-colors hover:border-danger hover:text-danger"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {editingEpisodeId === ep.id && (
                        <div className="mt-3 space-y-2.5 border-t border-hairline pt-3">
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            <input
                              type="text"
                              value={epEditForm.title}
                              onChange={(e) =>
                                setEpEditForm({ ...epEditForm, title: e.target.value })
                              }
                              placeholder="Episode Title"
                              className={INPUT_CLS}
                            />
                            <input
                              type="url"
                              value={epEditForm.thumbnail}
                              onChange={(e) =>
                                setEpEditForm({ ...epEditForm, thumbnail: e.target.value })
                              }
                              placeholder="Thumbnail URL"
                              className={INPUT_CLS}
                            />
                            <select
                              value={epEditForm.status}
                              onChange={(e) =>
                                setEpEditForm({ ...epEditForm, status: e.target.value })
                              }
                              className={INPUT_CLS}
                            >
                              <option value="AIRED">AIRED</option>
                              <option value="UPCOMING">UPCOMING</option>
                            </select>
                          </div>
                          <textarea
                            rows={2}
                            value={epEditForm.synopsis}
                            onChange={(e) =>
                              setEpEditForm({ ...epEditForm, synopsis: e.target.value })
                            }
                            placeholder="Episode synopsis..."
                            className={INPUT_CLS}
                          />
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-4 text-xs text-ink">
                              <label className="inline-flex items-center gap-1.5">
                                <input
                                  type="checkbox"
                                  checked={epEditForm.isFiller}
                                  onChange={(e) =>
                                    setEpEditForm({ ...epEditForm, isFiller: e.target.checked })
                                  }
                                  className="accent-accent"
                                />
                                Filler
                              </label>
                              <label className="inline-flex items-center gap-1.5">
                                <input
                                  type="checkbox"
                                  checked={epEditForm.isRecap}
                                  onChange={(e) =>
                                    setEpEditForm({ ...epEditForm, isRecap: e.target.checked })
                                  }
                                  className="accent-accent"
                                />
                                Recap
                              </label>
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await fetch("/api/admin/episodes", {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ id: ep.id, ...epEditForm }),
                                });
                                const data = await res.json();
                                if (res.ok && data.episode) {
                                  setEpisodesList((prev) =>
                                    prev.map((item) => (item.id === ep.id ? data.episode : item))
                                  );
                                  setEditingEpisodeId(null);
                                }
                              }}
                              className={BTN_ACCENT_CLS}
                            >
                              Save Episode
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* TAB 6: MODERATION */}
      {activeTab === "moderation" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setModFilter("reviews")}
              className={`rounded-xl px-3.5 py-1.5 font-mono text-xs transition-colors ${
                modFilter === "reviews"
                  ? "bg-accent font-semibold text-accent-ink"
                  : "border border-hairline bg-surface text-muted hover:text-ink"
              }`}
            >
              Reviews ({reviews.length})
            </button>
            <button
              type="button"
              onClick={() => setModFilter("comments")}
              className={`rounded-xl px-3.5 py-1.5 font-mono text-xs transition-colors ${
                modFilter === "comments"
                  ? "bg-accent font-semibold text-accent-ink"
                  : "border border-hairline bg-surface text-muted hover:text-ink"
              }`}
            >
              Episode Comments ({episodeComments.length})
            </button>
          </div>

          {modFilter === "reviews" ? (
            <div className={`${CARD_CLS} divide-y divide-hairline overflow-hidden`}>
              {reviews.length === 0 ? (
                <p className="px-5 py-6 text-xs text-muted">No reviews to moderate.</p>
              ) : (
                reviews.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between gap-3 px-5 py-4 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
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
                          router.refresh();
                        } else {
                          alert("Could not delete review.");
                        }
                      }}
                      aria-label="Delete review"
                      className="rounded-xl border border-hairline bg-surface p-2 text-muted transition-colors hover:border-danger hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className={`${CARD_CLS} divide-y divide-hairline overflow-hidden`}>
              {episodeComments.length === 0 ? (
                <p className="px-5 py-6 text-xs text-muted">No episode comments yet.</p>
              ) : (
                episodeComments.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted">
                        <span className="font-semibold text-ink">@{c.username}</span>
                        <span>·</span>
                        <Link
                          href={`/anime/${c.animeSlug}/episode/${c.episodeNumber}`}
                          className="text-accent hover:underline"
                        >
                          {c.animeTitle} · Ep {c.episodeNumber}
                        </Link>
                        {c.hasSpoilers && (
                          <span className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-400">
                            SPOILER
                          </span>
                        )}
                      </div>
                      <p className="line-clamp-2 text-xs text-ink/90">{c.content}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch("/api/admin/episode-comments", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ id: c.id, hasSpoilers: !c.hasSpoilers }),
                          });
                          if (res.ok) {
                            setEpisodeComments((prev) =>
                              prev.map((item) =>
                                item.id === c.id
                                  ? { ...item, hasSpoilers: !c.hasSpoilers }
                                  : item
                              )
                            );
                          }
                        }}
                        className={BTN_OUTLINE_CLS}
                      >
                        {c.hasSpoilers ? "Unmark Spoiler" : "Mark Spoiler"}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!confirm("Delete this episode comment?")) return;
                          const res = await fetch(`/api/admin/episode-comments?id=${c.id}`, {
                            method: "DELETE",
                          });
                          if (res.ok) {
                            setEpisodeComments((prev) =>
                              prev.filter((item) => item.id !== c.id)
                            );
                          } else {
                            alert("Could not delete comment.");
                          }
                        }}
                        aria-label="Delete episode comment"
                        className="rounded-xl border border-hairline bg-surface p-2 text-muted transition-colors hover:border-danger hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB: USERS & ROLES */}
      {activeTab === "users" && (
        <div className="space-y-4">
          <form onSubmit={searchUsers} className="flex gap-2">
            <input
              type="search"
              value={userQuery}
              onChange={(e) => setUserQuery(e.target.value)}
              placeholder="Search users by username or email..."
              className="flex-1 rounded-xl border border-hairline bg-elevated px-4 py-2.5 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
            <button type="submit" disabled={searchingUsers} className={BTN_ACCENT_CLS}>
              {searchingUsers ? "Searching..." : "Search"}
            </button>
          </form>

          <div className={`${CARD_CLS} divide-y divide-hairline overflow-hidden`}>
            {usersList.length === 0 ? (
              <p className="px-5 py-6 text-xs text-muted">No users found.</p>
            ) : (
              usersList.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/u/${u.username}`}
                        className="font-serif text-sm font-semibold text-ink hover:text-accent"
                      >
                        @{u.username}
                      </Link>
                      <span
                        className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                          u.role === "ADMIN"
                            ? "border-accent/40 bg-accent/15 text-accent"
                            : "border-hairline bg-surface text-muted"
                        }`}
                      >
                        {u.role}
                      </span>
                      {u.subscriptionStatus && (
                        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] text-emerald-400">
                          {u.subscriptionStatus}
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-[11px] text-muted">
                      {u.email} · {u.bookmarksCount} bookmarks · {u.reviewsCount} reviews · {u.commentsCount} comments
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={u.id === currentUserId}
                    onClick={async () => {
                      const nextRole = u.role === "ADMIN" ? "USER" : "ADMIN";
                      if (
                        !confirm(
                          `${nextRole === "ADMIN" ? "Promote" : "Demote"} @${u.username} to ${nextRole}?`
                        )
                      ) {
                        return;
                      }
                      const res = await fetch("/api/admin/users", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ id: u.id, role: nextRole }),
                      });
                      const data = await res.json();
                      if (res.ok) {
                        setUsersList((prev) =>
                          prev.map((item) =>
                            item.id === u.id ? { ...item, role: nextRole } : item
                          )
                        );
                      } else {
                        alert(data.error || "Could not update role.");
                      }
                    }}
                    className={`${BTN_OUTLINE_CLS} disabled:cursor-not-allowed disabled:opacity-40`}
                  >
                    {u.id === currentUserId
                      ? "You (Admin)"
                      : u.role === "ADMIN"
                        ? "Demote to User"
                        : "Make Admin"}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
