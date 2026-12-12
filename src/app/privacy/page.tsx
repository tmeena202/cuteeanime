import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy Policy and cookie disclosures for cuteeanime.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-5">
      <h1 className="font-serif text-4xl font-semibold text-ink">Privacy Policy</h1>
      <p className="text-xs font-mono text-muted">Last updated: December 2026</p>

      <section className="space-y-2 text-sm leading-relaxed text-muted">
        <h2 className="font-serif text-xl font-semibold text-ink">1. Information We Collect</h2>
        <p>
          When you register on cuteeanime, we store your username, email address, hashed password,
          and your voluntary bookmarks, reviews, and curated lists.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-muted">
        <h2 className="font-serif text-xl font-semibold text-ink">2. Cookies & Advertising</h2>
        <p>
          We use essential HTTP-only session cookies to keep you signed in. Third-party vendors,
          including Google AdSense, may use cookies to serve ads based on your prior visits to this
          or other websites. You may opt out of personalized advertising by visiting Google Ads
          Settings.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-muted">
        <h2 className="font-serif text-xl font-semibold text-ink">3. Data Ownership</h2>
        <p>
          You can export your entire bookmark list anytime in CSV or JSON format from your
          Bookmarks page.
        </p>
      </section>
    </div>
  );
}
