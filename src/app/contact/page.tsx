import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact the cuteeanime team.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-5">
      <h1 className="font-serif text-4xl font-semibold text-ink">Contact</h1>
      <p className="text-sm leading-relaxed text-muted">
        Have feedback, a database correction, or a partnership inquiry? Reach out to us at:
      </p>
      <div className="border border-hairline bg-elevated p-5 font-mono text-xs text-ink">
        support@cuteeanime.com
      </div>
    </div>
  );
}
