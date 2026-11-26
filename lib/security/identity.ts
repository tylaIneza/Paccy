import { prisma } from "@/lib/prisma";
import { normalizePhone, looksLikeEmail } from "./phone";

/**
 * Find a staff account from what they typed: an email address, or a phone number
 * that has been verified. Unverified phones never match.
 */
export async function findUserByIdentifier(identifier: string) {
  const id = identifier.trim();
  if (!id) return null;
  if (looksLikeEmail(id)) {
    return prisma.user.findUnique({ where: { email: id.toLowerCase() } });
  }
  const phone = normalizePhone(id);
  if (!phone) return null;
  return prisma.user.findFirst({ where: { phone, phoneVerifiedAt: { not: null } } });
}

/** Active super admins — they receive password-reset codes for every staff account. */
export async function getResetApproverEmails(): Promise<string[]> {
  const admins = await prisma.user.findMany({
    where: { role: "SUPER_ADMIN", isActive: true },
    select: { email: true },
  });
  return admins.map((a) => a.email);
}
