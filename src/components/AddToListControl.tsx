"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ListPlus } from "lucide-react";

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

  if (lists.length === 0) {
    return (
      <div className="border border-hairline bg-surface p-3 text-xs text-muted">
        <Link href="/lists" className="inline-flex items-center gap-1.5 font-medium text-ink hover:text-accent">
          <ListPlus className="h-3.5 w-3.5" />
          Create a custom list to organize this anime →
        </Link>
      </div>
    );
  }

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
            l.id === list.id ? { ...l, hasAnime: !list.hasAnime } : l
          )
        );
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="border border-hairline bg-elevated p-4 space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
          Add to Custom List
        </span>
        <Link href="/lists" className="text-[11px] text-accent hover:underline">
          Manage
        </Link>
      </div>
      <div className="space-y-1.5">
        {lists.map((list) => (
          <button
            key={list.id}
            type="button"
            disabled={busyId === list.id}
            onClick={() => toggleList(list)}
            className={`flex w-full items-center justify-between border px-3 py-1.5 text-left text-xs transition-colors ${
              list.hasAnime
                ? "border-accent bg-surface font-medium text-ink"
                : "border-hairline bg-paper text-muted hover:border-ink hover:text-ink"
            }`}
          >
            <span className="truncate">{list.title}</span>
            {list.hasAnime && <Check className="h-3.5 w-3.5 shrink-0 text-accent" />}
          </button>
        ))}
      </div>
    </div>
  );
}
