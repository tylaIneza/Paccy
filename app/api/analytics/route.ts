import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { getStoreStats } from "@/lib/analytics/stats";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  try {
      const thirtyDaysAgo   = new Date(Date.now() - 30 * 86400000);

    const [
      stats,
      topProducts,
      revenueByDay,
      ordersByStatus,
      revenueByMonth,
    ] = await Promise.all([
      getStoreStats(),
      prisma.product.findMany({
        where: { status: "ACTIVE" },
        orderBy: { trendingScore: "desc" },
        take: 5,
        select: { id: true, name: true, trendingScore: true, viewCount: true, images: { where: { isPrimary: true }, take: 1 } },
      }),
      // Daily revenue — grouped by date using raw SQL
      prisma.$queryRaw<{ date: Date; revenue: number; orders: bigint }[]>`
        SELECT DATE(createdAt) as date,
               SUM(total)      as revenue,
               COUNT(*)        as orders
        FROM orders
        WHERE createdAt >= ${thirtyDaysAgo} AND status != 'CANCELLED'
        GROUP BY DATE(createdAt)
        ORDER BY date ASC
      `,
      prisma.order.groupBy({ by: ["status"], _count: { id: true } }),
      // Revenue by month — last 6 months
      prisma.$queryRaw<{ month: string; revenue: number; orders: bigint }[]>`
        SELECT DATE_FORMAT(createdAt, '%Y-%m') as month,
               SUM(total)                      as revenue,
               COUNT(*)                        as orders
        FROM orders
        WHERE createdAt >= DATE_SUB(NOW(), INTERVAL 6 MONTH) AND status != 'CANCELLED'
        GROUP BY DATE_FORMAT(createdAt, '%Y-%m')
        ORDER BY month ASC
      `,
    ]);

    return NextResponse.json({
      success: true,
      data: {
        stats,
        topProducts: topProducts.map((p) => ({
          ...p,
          trendingScore: Number(p.trendingScore),
          image: p.images[0]?.url ?? null,
        })),
        revenueByDay: (revenueByDay as { date: Date; revenue: number; orders: bigint }[]).map((r) => ({
          date: r.date.toISOString().split("T")[0],
          revenue: Number(r.revenue),
          orders: Number(r.orders),
        })),
        revenueByMonth: (revenueByMonth as { month: string; revenue: number; orders: bigint }[]).map((r) => ({
          month: r.month,
          revenue: Number(r.revenue),
          orders: Number(r.orders),
        })),
        ordersByStatus: ordersByStatus.map((s) => ({ status: s.status, count: s._count.id })),
      },
    });
  } catch (err) {
    console.error("analytics error:", err);
    return NextResponse.json({ success: false, error: "Failed to load analytics" }, { status: 500 });
  }
}
