"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SUPPORTED_COUNTRIES } from "@/lib/payments";

export function AccountEditor({
  initialBio,
  initialCountry,
}: {
  initialBio: string;
  initialCountry: string;
}) {
  const router = useRouter();
  const [bio, setBio] = useState(initialBio);
  const [countryCode, setCountryCode] = useState(initialCountry || "US");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bio,
          countryCode,
          newPassword: newPassword || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update");
      setNewPassword("");
      setMessage("Profile updated.");
      router.refresh();
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-4 border-t border-hairline pt-5">
      <h2 className="font-serif text-xl font-semibold text-ink">Edit Profile</h2>

      <div>
        <label className="mb-1 block text-xs text-muted">Bio (shown on your public profile)</label>
        <textarea
          rows={2}
          maxLength={300}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Tell readers what genres or studios you love..."
          className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink focus:border-ink focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs text-muted">Country / Region</label>
          <select
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
            className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink focus:border-ink focus:outline-none"
          >
            {SUPPORTED_COUNTRIES.map((c) => (
              <option key={c.countryCode} value={c.countryCode}>
                {c.countryName} ({c.currency})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-muted">New Password (optional)</label>
          <input
            type="password"
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Leave blank to keep current"
            className="w-full border border-hairline bg-paper px-3 py-2 text-xs text-ink focus:border-ink focus:outline-none"
          />
        </div>
      </div>

      <div className="flex items-center justify-between">
        {message ? <p className="text-xs text-accent">{message}</p> : <span />}
        <button
          type="submit"
          disabled={saving}
          className="bg-accent px-4 py-2 text-xs font-semibold uppercase tracking-wider text-accent-ink hover:bg-accent-hover disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </form>
  );
}
