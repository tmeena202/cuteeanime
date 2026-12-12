import Link from "next/link";

interface AdSlotProps {
  slotId?: string;
  format?: "horizontal" | "sidebar";
  isSubscriber?: boolean;
}

/**
 * Fixed-height AdSense container to prevent layout shift (CLS) for Core Web Vitals.
 * Automatically hidden for active cuteeanime Supporters.
 */
export function AdSlot({
  slotId = "default",
  format = "horizontal",
  isSubscriber = false,
}: AdSlotProps) {
  if (isSubscriber) return null;

  const adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;
  const heightClass = format === "horizontal" ? "min-h-[90px]" : "min-h-[250px]";

  return (
    <aside
      aria-label="Advertisement"
      data-ad-slot={slotId}
      className={`flex flex-col items-center justify-center border border-hairline bg-surface px-4 py-3 text-center ${heightClass}`}
    >
      {adsenseClient ? (
        <ins
          className="adsbygoogle block w-full"
          data-ad-client={adsenseClient}
          data-ad-slot={slotId}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      ) : (
        <div className="space-y-1">
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
            Sponsored Space · AdSense Ready ({format})
          </p>
          <p className="text-xs text-muted">
            Want an ad-free reading experience?{" "}
            <Link href="/subscribe" className="text-accent underline underline-offset-2">
              Become a Supporter
            </Link>
          </p>
        </div>
      )}
    </aside>
  );
}
