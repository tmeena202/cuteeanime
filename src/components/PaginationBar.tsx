"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface PaginationBarProps {
  basePath: string;
  page: number;
  totalPages: number;
  totalCount: number;
  limit: number;
  extraParams?: Record<string, string | undefined>;
}

function buildUrl(
  basePath: string,
  targetPage: number,
  targetLimit: number,
  extraParams?: Record<string, string | undefined>
) {
  const sp = new URLSearchParams();
  if (extraParams) {
    for (const [k, v] of Object.entries(extraParams)) {
      if (v) sp.set(k, v);
    }
  }
  if (targetPage > 1) sp.set("page", String(targetPage));
  if (targetLimit !== 25) sp.set("limit", String(targetLimit));
  const qs = sp.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

function getPageNumbers(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 12) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const set = new Set<number>();
  // First 5 pages
  for (let i = 1; i <= 5; i++) set.add(i);
  // Current page + neighbors
  for (let i = Math.max(1, current - 1); i <= Math.min(total, current + 1); i++) {
    set.add(i);
  }
  // Last 5 pages
  for (let i = Math.max(1, total - 4); i <= total; i++) set.add(i);

  const sorted = Array.from(set).sort((a, b) => a - b);
  const result: Array<number | "ellipsis"> = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
      result.push("ellipsis");
    }
    result.push(sorted[i]);
  }
  return result;
}

export function PaginationBar({
  basePath,
  page,
  totalPages,
  totalCount,
  limit,
  extraParams,
}: PaginationBarProps) {
  const router = useRouter();
  const [jumpInput, setJumpInput] = useState("");

  if (totalCount === 0) return null;

  const startItem = (page - 1) * limit + 1;
  const endItem = Math.min(totalCount, page * limit);
  const pageNumbers = getPageNumbers(page, totalPages);

  function handleJump(e: React.FormEvent) {
    e.preventDefault();
    const num = Number(jumpInput);
    if (!num || num < 1 || num > totalPages) return;
    setJumpInput("");
    router.push(buildUrl(basePath, num, limit, extraParams));
  }

  return (
    <div className="mt-10 space-y-4 border-t border-hairline pt-6 font-mono text-xs">
      {/* Top Row: Range Indicator + Per-Page Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-muted">
        <span>
          Showing <strong className="text-ink">{startItem}</strong>–
          <strong className="text-ink">{endItem}</strong> of{" "}
          <strong className="text-ink">{totalCount.toLocaleString()}</strong> titles
        </span>

        <div className="flex items-center gap-1.5">
          <span>Per page:</span>
          {[25, 50, 100].map((size) => (
            <Link
              key={size}
              href={buildUrl(basePath, 1, size, extraParams)}
              className={`rounded-lg border px-2.5 py-1 transition-colors ${
                limit === size
                  ? "border-accent bg-accent text-accent-ink"
                  : "border-hairline bg-elevated text-ink hover:border-ink/40"
              }`}
            >
              {size}
            </Link>
          ))}
        </div>
      </div>

      {/* Bottom Row: Numbered Pages + Jump Input */}
      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1">
            {page > 1 ? (
              <Link
                href={buildUrl(basePath, page - 1, limit, extraParams)}
                className="rounded-lg border border-hairline bg-elevated px-3 py-1.5 text-ink transition-colors hover:border-ink/40"
              >
                ← Prev
              </Link>
            ) : (
              <span className="rounded-lg border border-hairline px-3 py-1.5 text-muted opacity-40">
                ← Prev
              </span>
            )}

            {pageNumbers.map((p, idx) =>
              p === "ellipsis" ? (
                <span key={`e-${idx}`} className="px-2 text-muted">
                  …
                </span>
              ) : (
                <Link
                  key={p}
                  href={buildUrl(basePath, p, limit, extraParams)}
                  className={`rounded-lg border px-3 py-1.5 transition-colors ${
                    p === page
                      ? "border-accent bg-accent font-semibold text-accent-ink"
                      : "border-hairline bg-elevated text-ink hover:border-ink/40"
                  }`}
                >
                  {p}
                </Link>
              )
            )}

            {page < totalPages ? (
              <Link
                href={buildUrl(basePath, page + 1, limit, extraParams)}
                className="rounded-lg border border-hairline bg-elevated px-3 py-1.5 text-ink transition-colors hover:border-ink/40"
              >
                Next →
              </Link>
            ) : (
              <span className="rounded-lg border border-hairline px-3 py-1.5 text-muted opacity-40">
                Next →
              </span>
            )}
          </div>

          <form onSubmit={handleJump} className="flex items-center gap-1.5">
            <label className="text-muted">Go to:</label>
            <input
              type="number"
              min={1}
              max={totalPages}
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value)}
              placeholder={`1-${totalPages}`}
              className="w-16 rounded-lg border border-hairline bg-elevated px-2.5 py-1 text-xs text-ink focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg border border-hairline bg-elevated px-3 py-1 text-ink transition-colors hover:border-accent hover:bg-accent hover:text-accent-ink"
            >
              Go
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
