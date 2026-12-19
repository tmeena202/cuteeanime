"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Crown } from "lucide-react";
import { SUPPORTED_COUNTRIES, getPaymentConfigForCountry } from "@/lib/payments";

interface SubscribeClientProps {
  isLoggedIn: boolean;
  isSubscriber: boolean;
  initialCountry: string;
}

export function SubscribeClient({
  isLoggedIn,
  isSubscriber,
  initialCountry,
}: SubscribeClientProps) {
  const router = useRouter();
  const [country, setCountry] = useState(initialCountry || "IN");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const config = getPaymentConfigForCountry(country);

  async function handleSubscribe() {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/subscriptions/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ countryCode: country }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not activate membership");
      setMessage(data.message);
      router.refresh();
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl bg-surface/50 p-7 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-accent">
            <Crown className="h-3.5 w-3.5" />
            cuteeanime Supporter
          </span>
          <h2 className="mt-1 font-serif text-3xl font-bold text-ink">
            {config.displayPrice}
          </h2>
          <p className="mt-1 text-xs text-muted">{config.methodsLabel}</p>
        </div>

        <div>
          <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-muted">
            Billing Country
          </label>
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="rounded-xl border border-hairline bg-paper px-3.5 py-2 text-xs text-ink focus:border-accent focus:outline-none"
          >
            {SUPPORTED_COUNTRIES.map((c) => (
              <option key={c.countryCode} value={c.countryCode}>
                {c.countryName} ({c.currency})
              </option>
            ))}
          </select>
        </div>
      </div>

      <ul className="my-6 space-y-2.5 text-sm text-ink">
        <li className="flex items-center gap-2">
          <Check className="h-4 w-4 text-accent" />
          <span>100% ad-free browsing across the entire catalog</span>
        </li>
        <li className="flex items-center gap-2">
          <Check className="h-4 w-4 text-accent" />
          <span>Unlimited bookmarks & custom curated anime lists</span>
        </li>
        <li className="flex items-center gap-2">
          <Check className="h-4 w-4 text-accent" />
          <span>Supporter badge & highlighted community reviews</span>
        </li>
        <li className="flex items-center gap-2">
          <Check className="h-4 w-4 text-accent" />
          <span>Early access to new editorial features & themes</span>
        </li>
      </ul>

      {!isLoggedIn ? (
        <Link
          href="/login"
          className="inline-flex w-full items-center justify-center rounded-xl bg-accent py-3 text-xs font-semibold uppercase tracking-wider text-accent-ink transition-colors hover:bg-accent-hover"
        >
          Sign in to Subscribe
        </Link>
      ) : isSubscriber ? (
        <div className="rounded-xl bg-accent/10 p-4 text-center text-xs font-medium text-accent">
          Your cuteeanime Supporter membership is active. Thank you!
        </div>
      ) : (
        <button
          type="button"
          disabled={loading}
          onClick={handleSubscribe}
          className="w-full rounded-xl bg-accent py-3 text-xs font-semibold uppercase tracking-wider text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-50"
        >
          {loading
            ? "Activating..."
            : `Continue with ${config.provider === "RAZORPAY" ? "Razorpay" : "Stripe"} (${config.displayPrice})`}
        </button>
      )}

      {message && (
        <p className="mt-4 border border-hairline bg-surface p-3 text-xs text-ink">
          {message}
        </p>
      )}
    </div>
  );
}
