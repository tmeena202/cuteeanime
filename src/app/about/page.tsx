import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About cuteeanime",
  description: "Learn about cuteeanime, an editorial anime index for bookmarks, reviews, and watch guides.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-6">
      <h1 className="font-serif text-4xl font-semibold text-ink">About cuteeanime</h1>
      <p className="text-sm leading-relaxed text-muted">
        cuteeanime is an independent editorial anime index built for viewers who want a calm,
        clutter-free place to bookmark series, track episode progress, and read thoughtful,
        spoiler-safe reviews.
      </p>
      <p className="text-sm leading-relaxed text-muted">
        Every title page combines structured metadata with curated watch-order guides, pacing
        notes, and community critiques—helping both newcomers and longtime fans decide what to
        watch next.
      </p>
    </div>
  );
}
