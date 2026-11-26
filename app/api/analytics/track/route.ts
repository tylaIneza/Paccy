import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import {
  VISITOR_COOKIE, VISITOR_COOKIE_MAX_AGE, DEDUPE_WINDOW_MS,
  isBotUserAgent, isValidVisitorId, isTrackablePath,
} from "@/lib/analytics/tracking";

/**
 * Records one storefront page view.
 * Skipped: bots/headless browsers, logged-in staff, admin/API paths,
 * and the same visitor reloading the same page within 30 seconds.
 */
export async function POST(req: NextRequest) {
  const res = NextResponse.json({ ok: true });
  try {
    const body = await req.json().catch(() => ({}));
    const path = (body as { path?: unknown }).path;
    if (!isTrackablePath(path)) return res;
    if (isBotUserAgent(req.headers.get("user-agent"))) return res;

    // Staff browsing their own store shouldn't inflate visitor numbers
    const session = await auth();
    if (session?.user) return res;

    let visitorId = req.cookies.get(VISITOR_COOKIE)?.value;
    if (!isValidVisitorId(visitorId)) {
      visitorId = randomUUID();
      res.cookies.set(VISITOR_COOKIE, visitorId, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: VISITOR_COOKIE_MAX_AGE,
        path: "/",
      });
    }

    const recent = await prisma.pageView.findFirst({
      where: { visitorId, path, createdAt: { gte: new Date(Date.now() - DEDUPE_WINDOW_MS) } },
      select: { id: true },
    });
    if (!recent) await prisma.pageView.create({ data: { path, visitorId } });
  } catch {
    // analytics must never break the storefront
  }
  return res;
}
