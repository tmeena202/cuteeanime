import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { SubscribeClient } from "@/components/SubscribeClient";

export const metadata: Metadata = {
  title: "Supporter Membership",
  description:
    "Support cuteeanime for ad-free browsing, unlimited custom lists, and highlighted reviews.",
};

async function SubscribeContent() {
  await connection();
  const user = await getCurrentUser();

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="mb-8">
        <h1 className="font-serif text-4xl font-semibold text-ink">
          Support cuteeanime
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Membership adapts to your country&apos;s preferred payment method and currency—supporting
          UPI/Razorpay in India and Stripe globally.
        </p>
      </div>

      <SubscribeClient
        isLoggedIn={Boolean(user)}
        isSubscriber={Boolean(user?.isSubscriber)}
        initialCountry={user?.countryCode || "IN"}
      />
    </div>
  );
}

export default function SubscribePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl px-4 py-12 font-mono text-xs text-muted">
          Loading membership details...
        </div>
      }
    >
      <SubscribeContent />
    </Suspense>
  );
}
