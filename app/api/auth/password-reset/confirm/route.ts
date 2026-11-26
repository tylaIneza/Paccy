import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rateLimit";
import { resetConfirmSchema } from "@/lib/validators/auth";
import { codeMatches, MAX_CODE_ATTEMPTS } from "@/lib/security/codes";
import { hashPassword } from "@/lib/security/password";
import { findUserByIdentifier } from "@/lib/security/identity";
import { audit } from "@/lib/audit";

const INVALID = { success: false, error: "That code is invalid or has expired. Ask the administrator for a new one." };

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? req.headers.get("x-real-ip") ?? "unknown";
    if (!rateLimit(`reset-confirm:${ip}`, 10, 10 * 60_000)) {
      return NextResponse.json({ success: false, error: "Too many attempts. Please wait a few minutes." }, { status: 429 });
    }

    const parsed = resetConfirmSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.errors[0]?.message ?? "Invalid input" }, { status: 400 });
    }
    const user = await findUserByIdentifier(parsed.data.identifier);
    if (!user || !user.isActive) return NextResponse.json(INVALID, { status: 400 });
    const email = user.email;

    const record = await prisma.oTPCode.findFirst({
      where: { email, used: false, expires: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
    });
    if (!record) return NextResponse.json(INVALID, { status: 400 });

    if (record.attempts >= MAX_CODE_ATTEMPTS) {
      await prisma.oTPCode.update({ where: { id: record.id }, data: { used: true } });
      return NextResponse.json(INVALID, { status: 400 });
    }

    if (!codeMatches(parsed.data.code, record.code)) {
      await prisma.oTPCode.update({ where: { id: record.id }, data: { attempts: { increment: 1 } } });
      return NextResponse.json({ success: false, error: "Incorrect code. Please check and try again." }, { status: 400 });
    }

    const passwordHash = await hashPassword(parsed.data.password);
    await prisma.$transaction([
      prisma.oTPCode.update({ where: { id: record.id }, data: { used: true } }),
      prisma.user.update({
        where: { email },
        data: { passwordHash, passwordChangedAt: new Date(), failedLoginAttempts: 0, lockedUntil: null },
      }),
    ]);

    await audit({
      userId: user.id, action: "PASSWORD_RESET", entityType: "Account", entityId: user.id,
      summary: `${user.name} set a new password with a reset code (all their sessions were signed out)`,
    });
    return NextResponse.json({ success: true, message: "Password saved. You can now sign in." });
  } catch (err) {
    console.error("password-reset/confirm error:", err);
    return NextResponse.json({ success: false, error: "Could not save the password. Please try again." }, { status: 500 });
  }
}
