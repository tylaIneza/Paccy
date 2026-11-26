import { z } from "zod";
import { passwordSchema } from "@/lib/security/password";

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, "Enter your email or phone number"),
  password: z.string().min(1, "Enter your password"),
});

export const resetRequestSchema = z.object({
  identifier: z.string().trim().min(3, "Enter your email or phone number").max(120),
});

export const resetConfirmSchema = z.object({
  identifier: z.string().trim().min(3).max(120),
  code: z.string().regex(/^\d{6}$/, "The code is 6 digits"),
  password: passwordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().max(128).optional(),
  newPassword: passwordSchema,
});

export const phoneSendSchema = z.object({ phone: z.string().trim().min(9).max(20) });
export const phoneVerifySchema = z.object({ code: z.string().regex(/^\d{6}$/, "The code is 6 digits") });

export const teamMemberSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  role: z.enum(["SUPER_ADMIN", "ADMIN"]),
});
