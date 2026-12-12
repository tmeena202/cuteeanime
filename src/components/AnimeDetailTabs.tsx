"use client";

import { useState, type ReactNode } from "react";
import { Clapperboard, Compass, MessageCircle, Users } from "lucide-react";

type TabId = "episodes" | "cast" | "community" | "watchGuide";

interface AnimeDetailTabsProps {
  episodes: ReactNode;
  cast: ReactNode;
  community: ReactNode;
  watchGuide: ReactNode;
  unitLabel?: string;
  counts: {
    episodes: number;
    cast: number;
    community: number;
  };
}

export function AnimeDetailTabs({
  episodes,
  cast,
  community,
  watchGuide,
  unitLabel = "Episodes",
  counts,
}: AnimeDetailTabsProps) {
  const [activeTab, setActiveTab] = useState<TabId>("episodes");

  const tabs = [
    {
      id: "episodes" as const,
      label: unitLabel,
      count: counts.episodes,
      icon: Clapperboard,
    },
    { id: "watchGuide" as const, label: "Watch Order", icon: Compass },
    { id: "cast" as const, label: "Characters", count: counts.cast, icon: Users },
    {
      id: "community" as const,
      label: "Community",
      count: counts.community,
      icon: MessageCircle,
    },
  ];

  return (
    <div>
      <div
        role="tablist"
        aria-label="Anime sections"
        className="sticky top-[57px] z-20 -mx-4 overflow-x-auto border-b border-hairline bg-paper/95 px-4 backdrop-blur sm:-mx-8 sm:px-8"
      >
        <div className="flex min-w-max gap-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                onClick={() => setActiveTab(tab.id)}
                aria-selected={isActive}
                className={`inline-flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors sm:px-4 ${
                  isActive
                    ? "border-accent text-ink"
                    : "border-transparent text-muted hover:text-ink"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {tab.label}
                {typeof tab.count === "number" && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                      isActive ? "bg-accent text-accent-ink" : "bg-surface text-muted"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div role="tabpanel" className="pt-6">
        {activeTab === "episodes" && episodes}
        {activeTab === "cast" && cast}
        {activeTab === "community" && community}
        {activeTab === "watchGuide" && watchGuide}
      </div>
    </div>
  );
}
