import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { audit, diffFields, describeDiff } from "@/lib/audit";
import { auth } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import { emitStoreUpdate } from "@/lib/events";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  try {
    const product = await prisma.product.findUnique({
      where: { id },
      include: { images: true, pricingTiers: { orderBy: { minQty: "asc" } }, category: true },
    });
    if (!product) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    return NextResponse.json({
      success: true,
      data: {
        ...product,
        basePrice: Number(product.basePrice),
        pricingTiers: product.pricingTiers.map((t) => ({ ...t, price: Number(t.price) })),
      },
    });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to fetch product" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  try {
    const body = await req.json();
    const { pricingTiers, images, ...data } = body;

    let slug: string | undefined;
    if (data.name) {
      const baseSlug = slugify(data.name);
      slug = baseSlug;
      let suffix = 2;
      while (await prisma.product.findFirst({ where: { slug, NOT: { id } } })) {
        slug = `${baseSlug}-${suffix++}`;
      }
    }

    const before = await prisma.product.findUnique({
      where: { id },
      include: { pricingTiers: true, images: true, category: { select: { name: true } } },
    });

    const product = await prisma.product.update({
      where: { id },
      data: {
        ...data,
        slug,
        pricingTiers: pricingTiers ? { deleteMany: {}, create: pricingTiers } : undefined,
        images: images ? { deleteMany: {}, create: images } : undefined,
      },
      include: { images: { orderBy: { sortOrder: "asc" } }, pricingTiers: true },
    });

    const FIELDS = ["name", "sku", "basePrice", "stock", "minOrderQty", "status", "featured", "categoryId", "description"];
    const changes: Record<string, unknown> = before ? diffFields(before, product, FIELDS) : {};
    const extras: string[] = [];
    if (pricingTiers && before) {
      const fmt = (ts: { minQty: number; price: unknown }[]) => ts.map((t) => `${t.minQty}+: ${Number(t.price)}`).sort().join(" | ");
      if (fmt(before.pricingTiers) !== fmt(product.pricingTiers)) { changes.pricingTiers = { from: fmt(before.pricingTiers), to: fmt(product.pricingTiers) }; extras.push("bulk prices"); }
    }
    if (images && before && before.images.map((i) => i.url).join() !== product.images.map((i) => i.url).join()) {
      changes.images = { from: before.images.length, to: product.images.length }; extras.push(`images (${before.images.length} → ${product.images.length})`);
    }
    const { description: _d, ...shown } = changes as Record<string, { from: unknown; to: unknown }>;
    if (_d) extras.push("description");
    const text = [describeDiff(shown, { basePrice: "price", minOrderQty: "min. order", categoryId: "category" }), ...extras].filter(Boolean).join(", ");
    await audit({
      userId: session.user.id, action: "UPDATE", entityType: "Product", entityId: id,
      summary: `Updated product ${product.name}${text ? ": " + text : " (no changes)"}`,
      changes,
    });

    emitStoreUpdate("product");
    return NextResponse.json({ success: true, data: product });
  } catch (err) {
    console.error("PUT /api/products/[id] error:", err);
    return NextResponse.json({ success: false, error: "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  try {
    const archived = await prisma.product.update({ where: { id }, data: { status: "ARCHIVED" } });
    await audit({
      userId: session.user.id, action: "ARCHIVE", entityType: "Product", entityId: id,
      summary: `Archived product ${archived.name} (removed from the store)`,
    });
    emitStoreUpdate("product");
    return NextResponse.json({ success: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("DELETE /api/products/[id] error:", msg);
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
