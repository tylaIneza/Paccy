import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { audit, diffFields, describeDiff } from "@/lib/audit";
import { auth } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  try {
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        customer: true,
        items: { include: { product: { include: { images: { where: { isPrimary: true }, take: 1 } } } } },
      },
    });
    if (!order) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    return NextResponse.json({
      success: true,
      data: {
        ...order,
        subtotal: Number(order.subtotal),
        deliveryFee: Number(order.deliveryFee),
        total: Number(order.total),
        items: order.items.map((i) => ({
          ...i,
          unitPrice: Number(i.unitPrice),
          totalPrice: Number(i.totalPrice),
        })),
        customer: { ...order.customer, totalSpent: Number(order.customer.totalSpent) },
      },
    });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to fetch order" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  try {
    const body = await req.json();
    const { status, notes } = body;

    const before = await prisma.order.findUnique({ where: { id }, select: { status: true, notes: true, orderNumber: true } });
    if (!before) return NextResponse.json({ success: false, error: "Order not found" }, { status: 404 });

    const order = await prisma.order.update({
      where: { id },
      data: {
        ...(status && { status }),
        ...(notes !== undefined && { notes }),
      },
    });

    const changes = diffFields(before, order, ["status", "notes"]);
    if (Object.keys(changes).length) {
      const parts: string[] = [];
      if (changes.status) parts.push(`status ${before.status} → ${order.status}`);
      if (changes.notes) parts.push("notes updated");
      await audit({
        userId: session.user.id, action: changes.status ? "STATUS_CHANGE" : "UPDATE", entityType: "Order", entityId: id,
        summary: `Order ${before.orderNumber}: ${parts.join(", ")}`, changes,
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        ...order,
        subtotal: Number(order.subtotal),
        deliveryFee: Number(order.deliveryFee),
        total: Number(order.total),
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("PUT /api/orders/[id] error:", msg);
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
