import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

/**
 * Audit trail for everything staff (and the sign-in system) do in the admin.
 * Writing a log entry must never break the action itself, so failures are only logged to the console.
 */
export type AuditEntity = "Auth" | "Account" | "Product" | "Order" | "Category" | "Setting" | "User" | "Stock" | "AuditLog";

export interface AuditEntry {
  userId?: string | null;
  action: string;
  entityType: AuditEntity;
  entityId?: string | null;
  summary: string;
  changes?: unknown;
}

const SECRET_KEYS = /password|hash|secret|token|apikey|api_key|code/i;

function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, SECRET_KEYS.test(k) ? "[redacted]" : redact(v)])
    );
  }
  return value;
}

export async function audit(entry: AuditEntry): Promise<void> {
  try {
    let ip: string | null = null;
    let ua: string | null = null;
    try {
      const h = await headers();
      ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
      ua = h.get("user-agent");
    } catch { /* not in a request context */ }

    await prisma.auditLog.create({
      data: {
        userId: entry.userId ?? null,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId ?? null,
        summary: entry.summary.slice(0, 500),
        changes: entry.changes === undefined ? null : JSON.stringify(redact(entry.changes)).slice(0, 60_000),
        ipAddress: ip?.slice(0, 64) ?? null,
        userAgent: ua?.slice(0, 500) ?? null,
      },
    });
  } catch (err) {
    console.error("audit log write failed:", err);
  }
}

type Plain = Record<string, unknown>;
const norm = (v: unknown) => {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "object" && v !== null && "toString" in v && !(v instanceof Date) && !Array.isArray(v)) {
    const s = String(v); // Prisma Decimal → "95000"
    if (s !== "[object Object]") return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : s;
  }
  if (v instanceof Date) return v.toISOString();
  return v;
};

/** Field-by-field differences between two records, limited to `fields`. */
export function diffFields(before: Plain, after: Plain, fields: string[]): Record<string, { from: unknown; to: unknown }> {
  const out: Record<string, { from: unknown; to: unknown }> = {};
  for (const f of fields) {
    if (!(f in after)) continue;
    const a = norm(before[f]);
    const b = norm(after[f]);
    if (JSON.stringify(a) !== JSON.stringify(b)) out[f] = { from: a, to: b };
  }
  return out;
}

/** "price 95,000 → 90,000, stock 150 → 140" */
export function describeDiff(d: Record<string, { from: unknown; to: unknown }>, labels: Record<string, string> = {}): string {
  const fmt = (v: unknown) =>
    v === null ? "—" : typeof v === "number" ? new Intl.NumberFormat("en").format(v) : typeof v === "boolean" ? (v ? "yes" : "no") : String(v).slice(0, 40);
  return Object.entries(d)
    .map(([k, { from, to }]) => `${labels[k] ?? k} ${fmt(from)} → ${fmt(to)}`)
    .join(", ");
}
