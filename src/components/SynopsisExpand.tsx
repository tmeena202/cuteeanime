"use client";

import { useState } from "react";

export function SynopsisExpand({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = text.length > 260;

  return (
    <div className="space-y-1.5">
      <p
        className={`max-w-4xl text-pretty text-sm leading-relaxed text-ink/90 ${
          !expanded && isLong ? "line-clamp-3" : ""
        }`}
      >
        {text}
      </p>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="font-mono text-xs font-semibold text-ink underline-offset-4 hover:text-accent hover:underline"
        >
          {expanded ? "Show less" : "More"}
        </button>
      )}
    </div>
  );
}
