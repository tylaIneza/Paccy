import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rateLimit";
import { sendSMS } from "@/lib/sms";
import { phoneSendSchema, phoneVerifySchema } from "@/lib/validators/auth";
import { normalizePhone, maskPhone } from "@/lib/security/phone";
import { generateCode, hashCode, codeMatches, CODE_TTL_MINUTES, MAX_CODE_ATTEMPTS } from "@/lib/security/codes";
import { audit } from "@/lib/audit";

async function currentUserId() {
  const session = await auth();
  return session?.user?.id ?? null;
}

/** POST { phone } — send a verification code by SMS */
export async function POST(req: NextRequest) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  const parsed = phoneSendSchema.safeParse(await req.json());
  const phone = parsed.success ? normalizePhone(parsed.data.phone) : null;
  if (!phone) {
    return NextResponse.json({ success: false, error: "Enter a valid phone number, e.g. 0788 123 456" }, { status: 400 });
  }

  if (!rateLimit(`phone-send:${userId}`, 3, 10 * 60_000)) {
    return NextResponse.json({ success: false, error: "Too many codes requested. Please wait a few minutes." }, { status: 429 });
  }

  const taken = await prisma.user.findFirst({ where: { phone, NOT: { id: userId } } });
  if (taken) {
    return NextResponse.json({ success: false, error: "This phone number is already linked to another account." }, { status: 409 });
  }

  await prisma.phoneVerification.updateMany({ where: { userId, used: false }, data: { used: true } });
  const code = generateCode();
  await prisma.phoneVerification.create({
    data: { userId, phone, codeHash: hashCode(code), expires: new Date(Date.now() + CODE_TTL_MINUTES * 60_000) },
  });

  try {
    await sendSMS(phone, `Boutique Byashara: your verification code is ${code}. It expires in ${CODE_TTL_MINUTES} minutes. Never share this code.`);
  } catch (err) {
    console.error("SMS send failed:", err);
    return NextResponse.json({ success: false, error: "We couldn't send the SMS. Please try again." }, { status: 502 });
  }

  return NextResponse.json({ success: true, message: `Code sent to ${maskPhone(phone)}`, phone });
}

/** PUT { code } — confirm the code and mark the phone as verified */
export async function PUT(req: NextRequest) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  const parsed = phoneVerifySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.errors[0]?.message ?? "Invalid code" }, { status: 400 });
  }

  const record = await prisma.phoneVerification.findFirst({
    where: { userId, used: false, expires: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!record || record.attempts >= MAX_CODE_ATTEMPTS) {
    if (record) await prisma.phoneVerification.update({ where: { id: record.id }, data: { used: true } });
    return NextResponse.json({ success: false, error: "That code has expired. Please request a new one." }, { status: 400 });
  }

  if (!codeMatches(parsed.data.code, record.codeHash)) {
    await prisma.phoneVerification.update({ where: { id: record.id }, data: { attempts: { increment: 1 } } });
    return NextResponse.json({ success: false, error: "Incorrect code. Please check and try again." }, { status: 400 });
  }

  try {
    await prisma.$transaction([
      prisma.phoneVerification.update({ where: { id: record.id }, data: { used: true } }),
      prisma.user.update({ where: { id: userId }, data: { phone: record.phone, phoneVerifiedAt: new Date() } }),
    ]);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json({ success: false, error: "This phone number is already linked to another account." }, { status: 409 });
    }
    throw err;
  }

  await audit({ userId, action: "PHONE_VERIFIED", entityType: "Account", entityId: userId, summary: `Verified phone ${maskPhone(record.phone)} for sign-in` });
  return NextResponse.json({ success: true, message: "Phone number verified. You can now sign in with it." });
}

/** DELETE — remove the phone number from the account */
export async function DELETE() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  const before = await prisma.user.findUnique({ where: { id: userId }, select: { phone: true } });
  await prisma.user.update({ where: { id: userId }, data: { phone: null, phoneVerifiedAt: null } });
  await audit({ userId, action: "PHONE_REMOVED", entityType: "Account", entityId: userId, summary: `Removed phone ${before?.phone ? maskPhone(before.phone) : ""} from account` });
  return NextResponse.json({ success: true });
}
