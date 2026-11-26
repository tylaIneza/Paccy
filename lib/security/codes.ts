import { createHash, randomInt, timingSafeEqual } from "node:crypto";

/** 6-digit numeric one-time code from a CSPRNG. */
export function generateCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

/** Codes are stored hashed so a database leak doesn't expose live codes. */
export function hashCode(code: string): string {
  return createHash("sha256").update(`${code}:${process.env.NEXTAUTH_SECRET ?? ""}`).digest("hex");
}

export function codeMatches(code: string, hash: string): boolean {
  const a = Buffer.from(hashCode(code), "hex");
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export const CODE_TTL_MINUTES = 10;
/** Reset codes go to the super admin, who passes them on — allow time for that hand-off. */
export const RESET_CODE_TTL_MINUTES = 30;
export const MAX_CODE_ATTEMPTS = 5;
