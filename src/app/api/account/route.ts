import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const bio = typeof body.bio === "string" ? body.bio.trim().slice(0, 300) : undefined;
    const countryCode = body.countryCode
      ? String(body.countryCode).toUpperCase()
      : undefined;
    const newPassword =
      typeof body.newPassword === "string" && body.newPassword.length > 0
        ? body.newPassword
        : undefined;

    if (newPassword && newPassword.length < 6) {
      return NextResponse.json(
        { error: "New password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const passwordHash = newPassword
      ? await bcrypt.hash(newPassword, 10)
      : undefined;

    await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(bio !== undefined ? { bio: bio || null } : {}),
        ...(countryCode ? { countryCode } : {}),
        ...(passwordHash ? { passwordHash } : {}),
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Account PATCH error:", err);
    return NextResponse.json({ error: "Failed to update account." }, { status: 500 });
  }
}
