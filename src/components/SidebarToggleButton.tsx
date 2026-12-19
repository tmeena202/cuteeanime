"use client";

import { Menu } from "lucide-react";

export function SidebarToggleButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("toggle-cutee-sidebar"))}
      aria-label="Toggle navigation sidebar"
      title="Toggle sidebar"
      className="hidden h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-ink md:inline-flex"
    >
      <Menu className="h-[18px] w-[18px]" />
    </button>
  );
}
