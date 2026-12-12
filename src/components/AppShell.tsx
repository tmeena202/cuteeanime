"use client";

import { useEffect, useState, type ReactNode } from "react";
import { SidebarNav } from "./SidebarNav";

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("cutee_sidebar");
      if (saved === "open") setOpen(true);
    } catch {}

    function onToggle() {
      setOpen((prev) => {
        const next = !prev;
        try {
          localStorage.setItem("cutee_sidebar", next ? "open" : "closed");
        } catch {}
        return next;
      });
    }

    window.addEventListener("toggle-cutee-sidebar", onToggle);
    return () => window.removeEventListener("toggle-cutee-sidebar", onToggle);
  }, []);

  return (
    <div className="relative flex flex-1">
      {open && (
        <>
          <div
            onClick={() => setOpen(false)}
            className="fixed inset-0 top-[57px] z-30 hidden bg-black/25 md:block"
          />
          <SidebarNav />
        </>
      )}
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
