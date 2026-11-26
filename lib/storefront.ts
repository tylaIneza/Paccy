import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { Product } from "@/types";

/** Fetch ACTIVE products for storefront sections, serialised for client components. */
export async function getStoreProducts(opts: {
  take?: number;
  featuredOnly?: boolean;
  ids?: string[];
  orderBy?: Prisma.ProductOrderByWithRelationInput[];
} = {}): Promise<Product[]> {
  try {
    const products = await prisma.product.findMany({
      where: {
        status: "ACTIVE",
        ...(opts.featuredOnly ? { featured: true } : {}),
        ...(opts.ids ? { id: { in: opts.ids } } : {}),
      },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        pricingTiers: { orderBy: { minQty: "asc" } },
        category: true,
      },
      orderBy: opts.orderBy ?? [{ featured: "desc" }, { trendingScore: "desc" }, { createdAt: "desc" }],
      take: opts.take ?? 100,
    });
    return products.map((p) => ({
      ...p,
      basePrice: Number(p.basePrice),
      engagementScore: Number(p.engagementScore),
      trendingScore: Number(p.trendingScore),
      pricingTiers: p.pricingTiers.map((t) => ({ ...t, price: Number(t.price) })),
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
      category: p.category
        ? { ...p.category, createdAt: p.category.createdAt.toISOString(), updatedAt: p.category.updatedAt.toISOString() }
        : undefined,
    })) as Product[];
  } catch {
    return [];
  }
}

export async function getStoreCategories(take = 12) {
  try {
    return await prisma.category.findMany({
      where: { isActive: true },
      include: { _count: { select: { products: { where: { status: "ACTIVE" } } } } },
      orderBy: { sortOrder: "asc" },
      take,
    });
  } catch {
    return [];
  }
}
