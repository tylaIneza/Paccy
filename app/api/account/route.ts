import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });

  return NextResponse.json({
    success: true,
    data: {
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      phoneVerified: Boolean(user.phone && user.phoneVerifiedAt),
      hasPassword: Boolean(user.passwordHash),
      passwordChangedAt: user.passwordChangedAt,
      lastLoginAt: user.lastLoginAt,
    },
  });
}
