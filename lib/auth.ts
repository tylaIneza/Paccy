import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "./prisma";
import { authConfig } from "./auth.config";
import { findUserByIdentifier } from "./security/identity";
import { normalizePhone, looksLikeEmail } from "./security/phone";
import { audit } from "./audit";

/** What we record for a sign-in attempt — never a raw string that might be a mistyped password. */
function loggableIdentifier(id: string): string {
  if (looksLikeEmail(id) && id.length <= 120 && /^\S+@\S+\.\S+$/.test(id)) return id.toLowerCase();
  return normalizePhone(id) ?? "an unrecognised email/phone";
}
import { verifyPassword, burnPasswordCheck, MAX_FAILED_LOGINS, LOCKOUT_MINUTES } from "./security/password";

class AccountLockedError extends CredentialsSignin {
  code = "locked";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  events: {
    async signOut(message) {
      const token = "token" in message ? message.token : null;
      if (token?.id) {
        await audit({ userId: token.id as string, action: "LOGOUT", entityType: "Auth", entityId: token.id as string, summary: `${token.name ?? "User"} signed out` });
      }
    },
  },
  callbacks: {
    ...authConfig.callbacks,
    /**
     * Server-side session check (Node runtime only; middleware uses the edge config without it).
     * Every time a session is read, re-load the account so that removing or deactivating staff,
     * changing their role, or resetting their password takes effect immediately instead of
     * after the 8-hour session expires. Returning null ends the session.
     */
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role;
        token.authAt = Date.now();
        return token;
      }
      if (!token.id) return null;

      const account = await prisma.user.findUnique({
        where: { id: token.id as string },
        select: { isActive: true, role: true, name: true, email: true, passwordChangedAt: true },
      });
      if (!account || !account.isActive) return null;

      // Sessions created before the latest password change are no longer valid
      const authAt = typeof token.authAt === "number" ? token.authAt : (token.iat ?? 0) * 1000;
      if (account.passwordChangedAt && account.passwordChangedAt.getTime() > authAt) return null;

      token.role = account.role;
      token.name = account.name;
      token.email = account.email;
      return token;
    },
  },
  providers: [
    Credentials({
      id: "credentials",
      name: "Email or phone + password",
      credentials: {
        identifier: { label: "Email or phone", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const identifier = String(credentials?.identifier ?? "").trim();
        const password = String(credentials?.password ?? "");
        if (!identifier || !password || password.length > 128) return null;

        // Email works for any account; a phone number only once it has been verified.
        const user = await findUserByIdentifier(identifier);

        if (!user || !user.isActive || !user.passwordHash) {
          await burnPasswordCheck(password);
          const reason = !user ? "no matching account" : !user.isActive ? "account deactivated" : "no password set yet";
          await audit({
            userId: user?.id ?? null, action: "LOGIN_FAILED", entityType: "Auth", entityId: user?.id,
            summary: `Failed sign-in for ${loggableIdentifier(identifier)} (${reason})`,
          });
          return null;
        }

        if (user.lockedUntil && user.lockedUntil > new Date()) {
          await audit({
            userId: user.id, action: "LOGIN_BLOCKED", entityType: "Auth", entityId: user.id,
            summary: `Sign-in blocked for ${user.name}: account is temporarily locked`,
          });
          throw new AccountLockedError();
        }

        const valid = await verifyPassword(password, user.passwordHash);
        if (!valid) {
          const attempts = user.failedLoginAttempts + 1;
          const lock = attempts >= MAX_FAILED_LOGINS;
          await prisma.user.update({
            where: { id: user.id },
            data: {
              failedLoginAttempts: lock ? 0 : attempts,
              lockedUntil: lock ? new Date(Date.now() + LOCKOUT_MINUTES * 60_000) : user.lockedUntil,
            },
          });
          await audit({
            userId: user.id, action: lock ? "ACCOUNT_LOCKED" : "LOGIN_FAILED", entityType: "Auth", entityId: user.id,
            summary: lock
              ? `${user.name}'s account locked for ${LOCKOUT_MINUTES} minutes after ${MAX_FAILED_LOGINS} wrong passwords`
              : `Wrong password for ${user.name} (attempt ${attempts} of ${MAX_FAILED_LOGINS})`,
          });
          if (lock) throw new AccountLockedError();
          return null;
        }

        await prisma.user.update({
          where: { id: user.id },
          data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
        });

        await audit({
          userId: user.id, action: "LOGIN", entityType: "Auth", entityId: user.id,
          summary: `${user.name} signed in with ${looksLikeEmail(identifier) ? "email" : "phone"}`,
        });
        return { id: user.id, email: user.email, name: user.name, role: user.role };
      },
    }),
  ],
});
