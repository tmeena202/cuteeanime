import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getPaymentConfigForCountry } from "@/lib/payments";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const countryCode = String(body.countryCode || user.countryCode || "US").toUpperCase();
    const config = getPaymentConfigForCountry(countryCode);

    // Save user's country preference
    await prisma.user.update({
      where: { id: user.id },
      data: { countryCode: config.countryCode },
    });

    // When live STRIPE_SECRET_KEY or RAZORPAY_KEY_ID are configured in .env,
    // you can redirect to the provider's hosted checkout session here.
    // For local development / testing, we activate a 30-day Supporter pass directly.
    const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await prisma.subscription.upsert({
      where: { userId: user.id },
      update: {
        status: "ACTIVE",
        provider: config.provider,
        currency: config.currency,
        planName: "supporter",
        currentPeriodEnd: nextMonth,
      },
      create: {
        userId: user.id,
        status: "ACTIVE",
        provider: config.provider,
        currency: config.currency,
        planName: "supporter",
        currentPeriodEnd: nextMonth,
      },
    });

    return NextResponse.json({
      ok: true,
      provider: config.provider,
      currency: config.currency,
      message: `Supporter membership activated via ${config.provider} (${config.displayPrice}).`,
    });
  } catch (err) {
    console.error("Subscription checkout error:", err);
    return NextResponse.json({ error: "Checkout failed." }, { status: 500 });
  }
}
