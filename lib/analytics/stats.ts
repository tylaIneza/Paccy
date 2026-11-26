import { prisma } from "@/lib/prisma";

/**
 * Dashboard KPIs shared by the admin dashboard and /api/analytics.
 * Day/month boundaries use Kigali time (UTC+2, no DST) so numbers are right
 * no matter what timezone the server runs in. Month-over-month changes compare
 * the same number of elapsed days (e.g. 1–26 Nov vs 1–26 Oct), so they're fair early in a month.
 */
const KIGALI_OFFSET_MS = 2 * 60 * 60 * 1000;

function kigaliParts(d: Date) {
  const k = new Date(d.getTime() + KIGALI_OFFSET_MS);
  return { y: k.getUTCFullYear(), m: k.getUTCMonth(), day: k.getUTCDate() };
}
/** UTC instant of local Kigali midnight for the given Y/M/D (handles month/day overflow). */
function kigaliMidnight(y: number, m: number, day: number) {
  return new Date(Date.UTC(y, m, day) - KIGALI_OFFSET_MS);
}

export function getPeriods(now = new Date()) {
  const { y, m, day } = kigaliParts(now);
  const startOfToday = kigaliMidnight(y, m, day);
  const startOfMonth = kigaliMidnight(y, m, 1);
  const startOfLastMonth = kigaliMidnight(y, m - 1, 1);
  // Same elapsed time into last month, capped at the end of last month
  const elapsed = now.getTime() - startOfMonth.getTime();
  const samePointLastMonth = new Date(Math.min(startOfLastMonth.getTime() + elapsed, startOfMonth.getTime()));
  return { now, startOfToday, startOfMonth, startOfLastMonth, samePointLastMonth };
}

export function pctChange(current: number, previous: number): number {
  // Nothing to compare against → no badge (0 hides it), rather than a misleading "+100%"
  if (previous === 0) return 0;
  return +(((current - previous) / previous) * 100).toFixed(1);
}

async function countViews(from: Date, to: Date) {
  const [row] = await prisma.$queryRaw<[{ views: bigint; visitors: bigint }]>`
    SELECT COUNT(*) AS views, COUNT(DISTINCT visitorId) AS visitors
    FROM page_views WHERE createdAt >= ${from} AND createdAt < ${to}`;
  return { views: Number(row?.views ?? 0), visitors: Number(row?.visitors ?? 0) };
}

export async function getStoreStats() {
  const p = getPeriods();
  const notCancelled = { status: { not: "CANCELLED" as const } };

  const [
    revenueMonth, revenuePrev,
    ordersMonth, ordersPrev, ordersToday,
    totalCustomers, customersAtMonthStart,
    totalProducts, allTimeRevenue,
    today, month, prevMonth,
  ] = await Promise.all([
    prisma.order.aggregate({ where: { createdAt: { gte: p.startOfMonth }, ...notCancelled }, _sum: { total: true } }),
    prisma.order.aggregate({ where: { createdAt: { gte: p.startOfLastMonth, lt: p.samePointLastMonth }, ...notCancelled }, _sum: { total: true } }),
    prisma.order.count({ where: { createdAt: { gte: p.startOfMonth } } }),
    prisma.order.count({ where: { createdAt: { gte: p.startOfLastMonth, lt: p.samePointLastMonth } } }),
    prisma.order.count({ where: { createdAt: { gte: p.startOfToday } } }),
    prisma.customer.count(),
    prisma.customer.count({ where: { createdAt: { lt: p.startOfMonth } } }),
    prisma.product.count({ where: { status: "ACTIVE" } }),
    prisma.order.aggregate({ where: notCancelled, _sum: { total: true } }),
    countViews(p.startOfToday, p.now),
    countViews(p.startOfMonth, p.now),
    countViews(p.startOfLastMonth, p.samePointLastMonth),
  ]);

  const revenue = Number(revenueMonth._sum.total ?? 0);
  return {
    totalRevenue: revenue,
    revenueChange: pctChange(revenue, Number(revenuePrev._sum.total ?? 0)),
    allTimeRevenue: Number(allTimeRevenue._sum.total ?? 0),
    totalOrders: ordersMonth,
    ordersChange: pctChange(ordersMonth, ordersPrev),
    todayOrders: ordersToday,
    totalCustomers,
    customersChange: pctChange(totalCustomers, customersAtMonthStart),
    totalProducts,
    productsChange: 0,
    visitorsMonth: month.visitors,
    visitorsToday: today.visitors,
    pageViewsMonth: month.views,
    pageViewsToday: today.views,
    visitorsChange: pctChange(month.visitors, prevMonth.visitors),
  };
}

export type StoreStats = Awaited<ReturnType<typeof getStoreStats>>;
