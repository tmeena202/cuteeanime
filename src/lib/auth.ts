import { cache } from "react";
import { cookies } from "next/headers";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE_NAME = "cutee_session";
const SESSION_TTL_DAYS = 30;

export interface SessionUser {
  id: string;
  username: string;
  email: string;
  role: "USER" | "ADMIN";
  avatarUrl: string | null;
  countryCode: string | null;
  preferredTheme: string;
  isSubscriber: boolean;
  subscriptionPlan: string | null;
}

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { token },
    include: {
      user: {
        include: {
          subscription: true,
        },
      },
    },
  });

  if (!session || session.expiresAt < new Date()) {
    if (session) {
      await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    }
    return null;
  }

  const sub = session.user.subscription;
  const isSubscriber =
    sub?.status === "ACTIVE" &&
    (!sub.currentPeriodEnd || sub.currentPeriodEnd > new Date());

  return {
    id: session.user.id,
    username: session.user.username,
    email: session.user.email,
    role: session.user.role,
    avatarUrl: session.user.avatarUrl,
    countryCode: session.user.countryCode,
    preferredTheme: session.user.preferredTheme,
    isSubscriber,
    subscriptionPlan: isSubscriber ? sub?.planName ?? "supporter" : null,
  };
});

export async function createSession(userId: string) {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await prisma.session.create({
    data: {
      token,
      userId,
      expiresAt,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    ...sessionCookieAttributes(),
    expires: expiresAt,
  });
}

// The v0 preview embeds the dev server in a cross-site iframe, where browsers
// only accept cookies marked SameSite=None; Secure.
function sessionCookieAttributes() {
  const isProduction = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    sameSite: isProduction ? ("lax" as const) : ("none" as const),
    secure: true,
    path: "/",
  };
}

export async function deleteSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { token } });
  }
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    ...sessionCookieAttributes(),
    expires: new Date(0),
  });
}
