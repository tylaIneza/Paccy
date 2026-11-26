import bcrypt from "bcryptjs";
import { z } from "zod";

const BCRYPT_COST = 12;

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password is too long")
  .regex(/[A-Za-z]/, "Password must contain a letter")
  .regex(/\d/, "Password must contain a number");

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_COST);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

// Compare against a throwaway hash when an account doesn't exist (or has no password yet),
// so response timing doesn't reveal which identifiers are registered.
let dummyHash: Promise<string> | null = null;
export async function burnPasswordCheck(plain: string): Promise<void> {
  dummyHash ??= bcrypt.hash(`dummy-${Math.random()}-${Date.now()}`, BCRYPT_COST);
  await bcrypt.compare(plain, await dummyHash);
}

/** Account lockout policy */
export const MAX_FAILED_LOGINS = 5;
export const LOCKOUT_MINUTES = 15;
