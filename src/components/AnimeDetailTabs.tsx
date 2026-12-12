"use client";

import { useState, type ReactNode } from "react";
import {
  BookOpen,
  Clapperboard,
  Compass,
  MessageCircle,
  Users,
} from "lucide-react";

interface AnimeDetailTabsProps {
  story: ReactNode;
  episodes: ReactNode;
  cast: ReactNode;
  community: ReactNode;
  watchGuide: ReactNode;
  counts: {
    episodes: number;
    cast: number;
    community: number;
  };
}

export function AnimeDetailTabs({
  story,
  episodes,
  cast,
  community,
  watchGuide,
  counts,
}: AnimeDetailTabsProps) {
  const [activeTab, setActiveTab] = useState<
    "story" | "episodes" | "cast" | "community" | "watchGuide"
  >("story");

  const tabs = [
    { id: "story" as const, label: "Story & Details", icon: BookOpen },
    {
      id: "episodes" as const,
      label: `Episodes (${counts.episodes})`,
      icon: Clapperboard,
    },
    { id: "cast" as const, label: `Characters (${counts.cast})`, icon: Users },
    {
      id: "community" as const,
      label: `Community (${counts.community})`,
      icon: MessageCircle,
    },
    { id: "watchGuide" as const, label: "Watch Guide", icon: Compass },
  ];

  return (
    <div>
      <nav
        aria-label="Anime detail sections"
        className="sticky top-[57px] z-20 -mx-4 mt-6 overflow-x-auto border-b border-hairline bg-paper/95 px-4 backdrop-blur sm:-mx-8 sm:px-8"
      >
        <div className="flex min-w-max gap-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-selected={isActive}
                className={`inline-flex items-center gap-2 border-b-2 px-3 py-3 text-xs font-medium transition-colors sm:px-4 ${
                  isActive
                    ? "border-accent text-ink"
                    : "border-transparent text-muted hover:border-hairline hover:text-ink"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      <div className="pt-6">
        {activeTab === "story" && story}
        {activeTab === "episodes" && episodes}
        {activeTab === "cast" && cast}
        {activeTab === "community" && community}
        {activeTab === "watchGuide" && watchGuide}
      </div>
    </div>
  );
}
