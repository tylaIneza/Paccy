import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendResetApprovalEmail } from "@/lib/mailer";
import { rateLimit } from "@/lib/rateLimit";
import { resetRequestSchema } from "@/lib/validators/auth";
import { generateCode, hashCode, RESET_CODE_TTL_MINUTES } from "@/lib/security/codes";
import { findUserByIdentifier, getResetApproverEmails } from "@/lib/security/identity";
import { audit } from "@/lib/audit";

/**
 * A staff member forgot their password. The code is NOT sent to them —
 * it goes to the super admin(s), who confirm the person's identity and pass the code on.
 */
const GENERIC = {
  success: true,
  message: "Your request was sent to the store administrator. Contact them to receive your 6-digit code.",
};

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? req.headers.get("x-real-ip") ?? "unknown";
    if (!rateLimit(`reset-req:${ip}`, 5, 10 * 60_000)) {
      return NextResponse.json({ success: false, error: "Too many requests. Please wait a few minutes." }, { status: 429 });
    }

    const parsed = resetRequestSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: "Enter your email or phone number" }, { status: 400 });
    }
    const identifier = parsed.data.identifier;

    if (!rateLimit(`reset-req:${identifier.toLowerCase()}`, 3, 10 * 60_000)) {
      return NextResponse.json({ success: false, error: "Too many requests. Please wait a few minutes." }, { status: 429 });
    }

    const user = await findUserByIdentifier(identifier);
    if (!user || !user.isActive) return NextResponse.json(GENERIC); // never reveal which accounts exist

    const approvers = await getResetApproverEmails();
    if (approvers.length === 0) {
      console.error("password-reset: no active SUPER_ADMIN to receive the code");
      return NextResponse.json({ success: false, error: "Password reset is unavailable. Please contact the store owner." }, { status: 503 });
    }

    await prisma.oTPCode.updateMany({ where: { email: user.email, used: false }, data: { used: true } });
    const code = generateCode();
    await prisma.oTPCode.create({
      data: { email: user.email, code: hashCode(code), expires: new Date(Date.now() + RESET_CODE_TTL_MINUTES * 60_000) },
    });

    const smtpConfigured = process.env.SMTP_USER && !process.env.SMTP_USER.includes("your-email");
    if (smtpConfigured) {
      await sendResetApprovalEmail(approvers, {
        requesterName: user.name,
        requesterEmail: user.email,
        requesterPhone: user.phoneVerifiedAt ? user.phone : null,
        code,
        minutes: RESET_CODE_TTL_MINUTES,
        ip,
      });
    } else {
      console.log("\n" + "=".repeat(64));
      console.log(`  🔑  Password reset requested by ${user.name} <${user.email}>`);
      console.log(`      Code for the super admin (${approvers.join(", ")}): ${code}`);
      console.log(`      (dev mode — SMTP not configured, so no email was sent)`);
      console.log("=".repeat(64) + "\n");
    }

    await audit({
      userId: user.id, action: "PASSWORD_RESET_REQUESTED", entityType: "Account", entityId: user.id,
      summary: `${user.name} requested a password reset (code sent to ${approvers.length} super admin${approvers.length === 1 ? "" : "s"})`,
    });
    return NextResponse.json(GENERIC);
  } catch (err) {
    console.error("password-reset/request error:", err);
    return NextResponse.json({ success: false, error: "Could not send the request. Please try again." }, { status: 500 });
  }
}
