import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const KIGALI_OFFSET_MS = 2 * 60 * 60 * 1000;
/** "2026-11-26" → that day's Kigali midnight as a UTC instant */
function kigaliDay(d: string | null, endOfDay = false): Date | undefined {
  if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return undefined;
  const t = Date.parse(`${d}T00:00:00Z`) - KIGALI_OFFSET_MS + (endOfDay ? 86_400_000 : 0);
  return Number.isFinite(t) ? new Date(t) : undefined;
}

/**
 * GET /api/audit-logs — super admins only.
 * Query: page, pageSize (≤100), action, entityType, userId ("system" = no user), q, from, to (YYYY-MM-DD, Kigali), format=csv
 */
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  if ((session.user as { role?: string }).role !== "SUPER_ADMIN") {
    return NextResponse.json({ success: false, error: "Only super admins can view audit logs." }, { status: 403 });
  }

  const sp = req.nextUrl.searchParams;
  const csv = sp.get("format") === "csv";
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const pageSize = csv ? 5000 : Math.min(100, Math.max(1, Number(sp.get("pageSize")) || 25));

  const where: Prisma.AuditLogWhereInput = {};
  const action = sp.get("action");
  const entityType = sp.get("entityType");
  const userId = sp.get("userId");
  const q = sp.get("q")?.trim();
  const from = kigaliDay(sp.get("from"));
  const to = kigaliDay(sp.get("to"), true);

  if (action) where.action = action;
  if (entityType) where.entityType = entityType;
  if (userId === "system") where.userId = null;
  else if (userId) where.userId = userId;
  if (from || to) where.createdAt = { ...(from && { gte: from }), ...(to && { lt: to }) };
  if (q) {
    where.OR = [
      { summary: { contains: q } },
      { entityId: { contains: q } },
      { ipAddress: { contains: q } },
      { user: { name: { contains: q } } },
      { user: { email: { contains: q } } },
    ];
  }

  const [total, rows] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { user: { select: { id: true, name: true, email: true, role: true } } },
    }),
  ]);

  if (csv) {
    await audit({
      userId: session.user.id, action: "EXPORT", entityType: "AuditLog",
      summary: `Exported ${rows.length} audit log entr${rows.length === 1 ? "y" : "ies"} to CSV`,
      changes: Object.fromEntries(sp.entries()),
    });
    const esc = (v: unknown) => {
      const s = v === null || v === undefined ? "" : String(v);
      // Neutralise spreadsheet formulas and quote everything
      const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const header = ["Time (Kigali)", "User", "Email", "Action", "Area", "Summary", "Record ID", "IP address", "Device"];
    const lines = rows.map((r) =>
      [
        new Date(r.createdAt.getTime() + KIGALI_OFFSET_MS).toISOString().replace("T", " ").slice(0, 19),
        r.user?.name ?? "System / customer", r.user?.email ?? "", r.action, r.entityType,
        r.summary ?? "", r.entityId ?? "", r.ipAddress ?? "", r.userAgent ?? "",
      ].map(esc).join(",")
    );
    return new NextResponse("﻿" + [header.map(esc).join(","), ...lines].join("\r\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="audit-log-${new Date().toISOString().slice(0, 10)}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  // Filter options for the UI
  const [actions, entities, users] = page === 1
    ? await Promise.all([
        prisma.auditLog.groupBy({ by: ["action"], _count: { _all: true }, orderBy: { action: "asc" } }),
        prisma.auditLog.groupBy({ by: ["entityType"], _count: { _all: true }, orderBy: { entityType: "asc" } }),
        prisma.user.findMany({ select: { id: true, name: true, email: true }, orderBy: { name: "asc" } }),
      ])
    : [null, null, null];

  return NextResponse.json({
    success: true,
    data: rows.map((r) => ({
      id: r.id,
      action: r.action,
      entityType: r.entityType,
      entityId: r.entityId,
      summary: r.summary,
      changes: r.changes ? safeParse(r.changes) : null,
      ipAddress: r.ipAddress,
      userAgent: r.userAgent,
      createdAt: r.createdAt.toISOString(),
      user: r.user,
    })),
    total,
    page,
    pageSize,
    ...(actions && {
      filters: {
        actions: actions.map((a) => ({ value: a.action, count: a._count._all })),
        entityTypes: entities!.map((e) => ({ value: e.entityType, count: e._count._all })),
        users: users,
      },
    }),
  });
}

function safeParse(s: string): unknown {
  try { return JSON.parse(s); } catch { return s; }
}
