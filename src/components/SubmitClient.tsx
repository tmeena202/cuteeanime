"use client";

import { useState } from "react";
import Link from "next/link";

export interface UserSubmissionRow {
  id: string;
  title: string;
  mediaKind: string;
  countryOfOrigin: string;
  status: string;
  createdAt: string;
}

export function SubmitClient({
  isLoggedIn,
  initialSubmissions,
}: {
  isLoggedIn: boolean;
  initialSubmissions: UserSubmissionRow[];
}) {
  const [submissions, setSubmissions] = useState(initialSubmissions);
  const [title, setTitle] = useState("");
  const [mediaKind, setMediaKind] = useState("ANIME");
  const [countryOfOrigin, setCountryOfOrigin] = useState("JP");
  const [sourceUrl, setSourceUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (!isLoggedIn) {
    return (
      <div className="border border-hairline bg-surface p-6 text-sm text-muted">
        <Link href="/login" className="font-semibold text-accent underline">
          Sign in
        </Link>{" "}
        to suggest an anime, manga, or movie for our database.
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          mediaKind,
          countryOfOrigin,
          sourceUrl: sourceUrl || null,
          notes: notes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Submission failed");

      setSubmissions((prev) => [data.submission, ...prev]);
      setTitle("");
      setSourceUrl("");
      setNotes("");
      setMessage("Submitted! Our admin team will review it shortly.");
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-10">
      <form
        onSubmit={handleSubmit}
        className="border border-hairline bg-elevated p-6 space-y-4"
      >
        <div>
          <label className="mb-1 block text-xs font-medium text-ink">
            Title Name *
          </label>
          <input
            type="text"
            required
            minLength={2}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Dandadan, Solo Leveling, Look Back..."
            className="w-full border border-hairline bg-paper px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink">
              Medium
            </label>
            <select
              value={mediaKind}
              onChange={(e) => setMediaKind(e.target.value)}
              className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink"
            >
              <option value="ANIME">Anime</option>
              <option value="MANGA">Manga</option>
              <option value="MANHWA">Korean Manhwa</option>
              <option value="MANHUA">Chinese Manhua</option>
              <option value="DONGHUA">Chinese Donghua</option>
              <option value="MOVIE">Movie</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-ink">
              Country of Origin
            </label>
            <select
              value={countryOfOrigin}
              onChange={(e) => setCountryOfOrigin(e.target.value)}
              className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink"
            >
              <option value="JP">Japan (JP)</option>
              <option value="KR">South Korea (KR)</option>
              <option value="CN">China (CN)</option>
              <option value="US">International / Other</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink">
            Official / Reference Link (optional)
          </label>
          <input
            type="url"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="https://..."
            className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink">
            Additional Details / Notes (optional)
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Release year, studio, or why you'd like this added..."
            className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="bg-accent px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-accent-ink hover:bg-accent-hover disabled:opacity-50"
        >
          {submitting ? "Submitting..." : "Submit Request"}
        </button>

        {message && <p className="text-xs text-accent">{message}</p>}
      </form>

      {submissions.length > 0 && (
        <section>
          <h2 className="mb-3 font-serif text-xl font-semibold text-ink">
            Your Submitted Requests
          </h2>
          <div className="divide-y divide-hairline border border-hairline bg-elevated">
            {submissions.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-serif text-sm font-semibold text-ink">
                    {s.title}
                  </p>
                  <p className="font-mono text-[11px] text-muted">
                    {s.mediaKind} · {s.countryOfOrigin}
                  </p>
                </div>
                <span className="border border-hairline bg-surface px-2 py-0.5 font-mono text-[10px] uppercase text-ink">
                  {s.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
