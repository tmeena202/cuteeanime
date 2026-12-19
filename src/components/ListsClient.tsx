"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ListPlus, Lock, Trash2 } from "lucide-react";

export interface CustomListSummary {
  id: string;
  title: string;
  description: string | null;
  isPublic: boolean;
  itemCount: number;
  username: string;
  isOwner: boolean;
}

export function ListsClient({
  initialLists,
  isLoggedIn,
}: {
  initialLists: CustomListSummary[];
  isLoggedIn: boolean;
}) {
  const router = useRouter();
  const [lists, setLists] = useState(initialLists);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/lists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, isPublic }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create list");

      setTitle("");
      setDescription("");
      router.refresh();
      setLists((prev) => [
        {
          id: data.list.id,
          title: data.list.title,
          description: data.list.description,
          isPublic: data.list.isPublic,
          itemCount: 0,
          username: "you",
          isOwner: true,
        },
        ...prev,
      ]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setCreating(false);
    }
  }

  async function deleteList(id: string, listTitle: string) {
    if (!confirm(`Delete list "${listTitle}"?`)) return;
    const res = await fetch(`/api/lists?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setLists((prev) => prev.filter((l) => l.id !== id));
    }
  }

  return (
    <div className="space-y-10">
      {isLoggedIn ? (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-2xl bg-surface/40 p-6"
        >
          <div className="flex items-center gap-2">
            <ListPlus className="h-4 w-4 text-accent" />
            <h2 className="font-serif text-xl font-semibold text-ink">
              Create a Curated List
            </h2>
          </div>

          <input
            type="text"
            required
            minLength={3}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Cozy Rainy-Day Watchlist, Top 12-Episode Anime..."
            className="w-full rounded-xl border border-hairline bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />

          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short note describing the theme of this collection..."
            className="w-full rounded-xl border border-hairline bg-paper px-3.5 py-2.5 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-muted">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="accent-accent"
              />
              Make this list public (shareable & searchable)
            </label>

            <button
              type="submit"
              disabled={creating}
              className="rounded-xl bg-accent px-5 py-2 text-xs font-semibold uppercase tracking-wider text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              {creating ? "Creating..." : "Create List"}
            </button>
          </div>

          {error && <p className="text-xs text-accent">{error}</p>}
        </form>
      ) : (
        <div className="rounded-2xl bg-surface/40 p-5 text-xs text-muted">
          <Link href="/login" className="font-semibold text-accent underline">
            Sign in
          </Link>{" "}
          to create and share your own curated anime lists.
        </div>
      )}

      {lists.length === 0 ? (
        <p className="rounded-2xl bg-surface/40 p-6 text-sm text-muted">
          No curated lists yet. Create the first one above!
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {lists.map((list) => (
            <div
              key={list.id}
              className="flex flex-col justify-between border-t border-hairline pt-4 transition-colors hover:border-accent"
            >
              <div>
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-muted">
                  <span>@{list.username}</span>
                  <span className="inline-flex items-center gap-1">
                    {!list.isPublic && <Lock className="h-3 w-3" />}
                    {list.itemCount} {list.itemCount === 1 ? "title" : "titles"}
                  </span>
                </div>
                <Link
                  href={`/lists/${list.id}`}
                  className="mt-2 block font-serif text-xl font-semibold text-ink hover:text-accent"
                >
                  {list.title}
                </Link>
                {list.description && (
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted">
                    {list.description}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-hairline pt-3">
                <Link
                  href={`/lists/${list.id}`}
                  className="text-xs font-medium text-accent hover:underline"
                >
                  Open collection →
                </Link>
                {list.isOwner && (
                  <button
                    type="button"
                    onClick={() => deleteList(list.id, list.title)}
                    aria-label="Delete list"
                    className="text-muted hover:text-accent"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
