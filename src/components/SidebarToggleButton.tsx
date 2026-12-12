"use client";

import { PanelLeft } from "lucide-react";

export function SidebarToggleButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("toggle-cutee-sidebar"))}
      aria-label="Toggle navigation sidebar"
      title="Toggle sidebar"
      className="hidden h-8 w-8 items-center justify-center border border-hairline bg-elevated text-ink transition-colors hover:border-ink md:inline-flex"
    >
      <PanelLeft className="h-4 w-4" />
    </button>
  );
}
