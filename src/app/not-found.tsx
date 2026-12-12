import Link from "next/link";
import { Search } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <p className="font-mono text-xs uppercase tracking-widest text-accent">
        404 · Page Not Found
      </p>
      <h1 className="mt-2 font-serif text-4xl font-semibold text-ink">
        This entry isn&apos;t in our index.
      </h1>
      <p className="mt-3 text-sm text-muted">
        The anime, manga, or list you&apos;re looking for may have moved or hasn&apos;t been
        added yet.
      </p>

      <form action="/anime" method="GET" className="mx-auto mt-6 flex max-w-sm gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            type="search"
            name="q"
            placeholder="Search cuteeanime..."
            className="w-full border border-hairline bg-elevated py-2 pl-8 pr-3 text-xs text-ink focus:border-ink focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="bg-accent px-4 py-2 text-xs font-semibold uppercase text-accent-ink hover:bg-accent-hover"
        >
          Search
        </button>
      </form>

      <div className="mt-6 flex flex-wrap justify-center gap-4 text-xs font-medium text-ink">
        <Link href="/anime" className="hover:text-accent">
          Anime Index
        </Link>
        <Link href="/manga" className="hover:text-accent">
          Manga & Manhwa
        </Link>
        <Link href="/movies" className="hover:text-accent">
          Movies
        </Link>
      </div>
    </div>
  );
}
