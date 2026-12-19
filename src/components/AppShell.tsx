"use client";

import { Suspense, useEffect, useState, type ReactNode } from "react";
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

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        try {
          localStorage.setItem("cutee_sidebar", "closed");
        } catch {}
      }
    }

    window.addEventListener("toggle-cutee-sidebar", onToggle);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("toggle-cutee-sidebar", onToggle);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  function closeSidebar() {
    setOpen(false);
    try {
      localStorage.setItem("cutee_sidebar", "closed");
    } catch {}
  }

  return (
    <div className="relative flex flex-1">
      <div
        onClick={closeSidebar}
        aria-hidden={!open}
        className={`fixed inset-0 top-[61px] z-30 hidden bg-black/40 backdrop-blur-[1px] transition-opacity duration-300 md:block ${
          open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <Suspense fallback={null}>
        <SidebarNav open={open} onClose={closeSidebar} />
      </Suspense>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
