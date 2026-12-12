"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ListPlus, Plus } from "lucide-react";

interface UserListOption {
  id: string;
  title: string;
  hasAnime: boolean;
}

export function AddToListControl({
  animeId,
  initialLists,
}: {
  animeId: string;
  initialLists: UserListOption[];
}) {
  const [lists, setLists] = useState(initialLists);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function toggleList(list: UserListOption) {
    setBusyId(list.id);
    try {
      const res = await fetch("/api/lists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: list.hasAnime ? "removeItem" : "addItem",
          listId: list.id,
          animeId,
        }),
      });
      if (res.ok) {
        setLists((prev) =>
          prev.map((l) =>
            l.id === list.id ? { ...l, hasAnime: !list.hasAnime } : l,
          ),
        );
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section
      aria-labelledby="lists-heading"
      className="flex flex-col gap-3 rounded-lg bg-surface p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h3
          id="lists-heading"
          className="font-mono text-[11px] uppercase tracking-wider text-muted"
        >
          Custom lists
        </h3>
        <Link
          href="/lists"
          className="text-xs font-medium text-accent hover:underline"
        >
          Manage
        </Link>
      </div>

      {lists.length === 0 ? (
        <Link
          href="/lists"
          className="flex h-10 items-center justify-center gap-2 rounded-md bg-elevated text-sm font-medium text-ink transition-colors hover:bg-hairline"
        >
          <ListPlus className="h-4 w-4" aria-hidden />
          Create your first list
        </Link>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {lists.map((list) => (
            <button
              key={list.id}
              type="button"
              aria-pressed={list.hasAnime}
              disabled={busyId === list.id}
              onClick={() => toggleList(list)}
              className={`inline-flex h-9 max-w-full items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors disabled:opacity-60 ${
                list.hasAnime
                  ? "bg-ink text-paper"
                  : "bg-elevated text-muted hover:text-ink"
              }`}
            >
              {list.hasAnime ? (
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden />
              ) : (
                <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden />
              )}
              <span className="truncate">{list.title}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
