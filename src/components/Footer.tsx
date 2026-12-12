import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-hairline bg-surface">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div>
          <p className="font-serif text-lg font-semibold text-ink">
            cuteeanime
          </p>
          <p className="mt-1 text-xs text-muted">
            An editorial anime index for bookmarks, thoughtful reviews, and curated lists.
          </p>
        </div>

        <nav className="flex flex-wrap gap-5 text-xs text-muted">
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
