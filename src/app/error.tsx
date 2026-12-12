"use client";

import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <p className="font-mono text-xs uppercase tracking-widest text-accent">
        Something went wrong
      </p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-ink">
        We hit an unexpected error.
      </h1>
      <p className="mt-2 text-sm text-muted">
        Please try again or return to the homepage.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="bg-accent px-4 py-2 text-xs font-semibold uppercase text-accent-ink hover:bg-accent-hover"
        >
          Try Again
        </button>
        <Link
          href="/"
          className="border border-hairline bg-elevated px-4 py-2 text-xs font-semibold uppercase text-ink hover:border-ink"
        >
          Home
        </Link>
      </div>
    </div>
  );
}
