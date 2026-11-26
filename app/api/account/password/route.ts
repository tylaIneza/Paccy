import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rateLimit";
import { changePasswordSchema } from "@/lib/validators/auth";
import { hashPassword, verifyPassword } from "@/lib/security/password";
import { audit } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  if (!rateLimit(`pw-change:${session.user.id}`, 5, 15 * 60_000)) {
    return NextResponse.json({ success: false, error: "Too many attempts. Please wait a few minutes." }, { status: 429 });
  }

  const parsed = changePasswordSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.errors[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });

  if (user.passwordHash) {
    const ok = parsed.data.currentPassword && (await verifyPassword(parsed.data.currentPassword, user.passwordHash));
    if (!ok) {
      await audit({ userId: user.id, action: "PASSWORD_CHANGE_FAILED", entityType: "Account", entityId: user.id, summary: `${user.name} entered a wrong current password while changing password` });
      return NextResponse.json({ success: false, error: "Your current password is incorrect." }, { status: 400 });
    }
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(parsed.data.newPassword), passwordChangedAt: new Date() },
  });
  await audit({
    userId: user.id, action: user.passwordHash ? "PASSWORD_CHANGED" : "PASSWORD_SET", entityType: "Account", entityId: user.id,
    summary: `${user.name} ${user.passwordHash ? "changed" : "set"} their password`,
  });
  return NextResponse.json({ success: true, message: "Password updated." });
}
