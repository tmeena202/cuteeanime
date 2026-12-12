import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms of Service for using cuteeanime.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-5">
      <h1 className="font-serif text-4xl font-semibold text-ink">Terms of Service</h1>
      <p className="text-xs font-mono text-muted">Last updated: December 2026</p>

      <section className="space-y-2 text-sm leading-relaxed text-muted">
        <h2 className="font-serif text-xl font-semibold text-ink">1. Community Guidelines</h2>
        <p>
          Reviews and curated lists must remain respectful and free of harassment, spam, or
          unmarked major plot spoilers. We reserve the right to remove abusive content.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-muted">
        <h2 className="font-serif text-xl font-semibold text-ink">2. Content & Metadata</h2>
        <p>
          Anime metadata is provided for informational and editorial tracking purposes. cuteeanime
          does not host or stream copyrighted video files.
        </p>
      </section>
    </div>
  );
}
