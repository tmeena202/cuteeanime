import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-hairline bg-surface/70 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div>
          <div className="flex items-center gap-2">
            <p className="font-serif text-lg font-bold tracking-tight text-ink">
              cuteeanime
            </p>
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
          </div>
          <p className="mt-1 text-xs text-muted">
            Track episodes, join spoiler-safe episode threads, and curate your anime library.
          </p>
        </div>

        <nav className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted">
          <Link href="/anime" className="hover:text-ink">
            Catalog
          </Link>
          <Link href="/lists" className="hover:text-ink">
            Lists
          </Link>
          <Link href="/reviews" className="hover:text-ink">
            Reviews
          </Link>
          <Link href="/bookmarks" className="hover:text-ink">
            My Bookmarks
          </Link>
          <Link href="/submit" className="hover:text-ink">
            Suggest Title
          </Link>
          <Link href="/about" className="hover:text-ink">
            About
          </Link>
          <Link href="/privacy" className="hover:text-ink">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-ink">
            Terms
          </Link>
          <Link href="/contact" className="hover:text-ink">
            Contact
          </Link>
        </nav>
      </div>
    </footer>
  );
}
