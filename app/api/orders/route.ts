import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { generateOrderNumber, unitPriceFor } from "@/lib/utils";
import { sendOrderConfirmationEmail, sendAdminOrderNotification, smtpConfigured } from "@/lib/mailer";
import { sendWhatsAppOrderNotification } from "@/lib/whatsapp";
import { getDeliverySettings } from "@/lib/delivery.server";
import { getDeliveryZone, getDeliveryFee } from "@/lib/delivery";
import { rateLimit } from "@/lib/rateLimit";
import { audit } from "@/lib/audit";
import { z } from "zod";

/**
 * The browser sends WHAT it wants (products + quantities + where to deliver) and the total it
 * showed the customer. Every amount that is saved or charged is recalculated here from the database:
 * product prices (incl. bulk tiers), stock, minimum quantities and the delivery fee from Admin → Settings.
 */
const orderItemSchema = z.object({
  productId: z.string().min(1).max(64),
  quantity: z.number().int().min(1).max(100_000),
  // Accepted for backwards compatibility but never trusted:
  productName: z.string().optional(),
  productSku: z.string().optional(),
  unitPrice: z.number().optional(),
  totalPrice: z.number().optional(),
});

const placeOrderSchema = z.object({
  customer: z.object({
    name: z.string().max(120).optional(),
    phone: z.string().min(9).max(20),
    email: z.string().email().optional(),
    country: z.string().max(60).optional().default("Rwanda"),
    city: z.string().max(80).optional().default(""),
    address: z.string().min(3).max(500),
  }),
  items: z.array(orderItemSchema).min(1).max(100),
  /** The total the customer saw — used only to detect that prices changed since then. */
  total: z.number().min(0),
  subtotal: z.number().optional(),
  deliveryFee: z.number().optional(),
  deliveryAddress: z.string().min(3).max(500),
  city: z.string().max(80).optional().default(""),
  country: z.string().max(60).optional().default("Rwanda"),
  notes: z.string().max(1000).optional(),
  paymentMethod: z.string().min(1).max(40),
});

class OrderError extends Error {
  constructor(public status: number, message: string, public extra: Record<string, unknown> = {}) {
    super(message);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? req.headers.get("x-real-ip") ?? "unknown";
    if (!rateLimit(`order:${ip}`, 10, 10 * 60_000)) {
      return NextResponse.json({ success: false, error: "Too many orders from this network. Please wait a few minutes." }, { status: 429 });
    }

    const parsed = placeOrderSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.errors[0]?.message ?? "Invalid order" }, { status: 400 });
    }
    const { customer, deliveryAddress, city, country, notes, paymentMethod } = parsed.data;

    // Merge duplicate lines for the same product
    const qtyById = new Map<string, number>();
    for (const i of parsed.data.items) qtyById.set(i.productId, (qtyById.get(i.productId) ?? 0) + i.quantity);

    // ── Recalculate prices from the database ──────────────────────────────
    const [products, deliverySettings] = await Promise.all([
      prisma.product.findMany({
        where: { id: { in: [...qtyById.keys()] } },
        include: { pricingTiers: true },
      }),
      getDeliverySettings(),
    ]);
    const productById = new Map(products.map((p) => [p.id, p]));

    // Fresh data the browser can use to correct a stale cart
    const cartUpdates = [...qtyById.keys()].map((id) => {
      const p = productById.get(id);
      return p
        ? {
            productId: p.id, name: p.name, basePrice: Number(p.basePrice),
            pricingTiers: p.pricingTiers.map((t) => ({ id: t.id, label: t.label, minQty: t.minQty, maxQty: t.maxQty, price: Number(t.price) })),
            minOrderQty: p.minOrderQty, stock: p.stock, available: p.status === "ACTIVE",
          }
        : { productId: id, name: "", basePrice: 0, pricingTiers: [], minOrderQty: 1, stock: 0, available: false };
    });

    const lines: { productId: string; productName: string; productSku: string; quantity: number; unitPrice: number; totalPrice: number }[] = [];
    for (const [productId, quantity] of qtyById) {
      const p = productById.get(productId);
      if (!p || p.status !== "ACTIVE") {
        throw new OrderError(409, "One of the products in your cart is no longer available. Your cart has been updated.", { code: "CART_CHANGED", cartUpdates });
      }
      if (quantity < p.minOrderQty) {
        throw new OrderError(409, `The minimum order for ${p.name} is ${p.minOrderQty}. Your cart has been updated.`, { code: "CART_CHANGED", cartUpdates });
      }
      if (quantity > p.stock) {
        throw new OrderError(409, p.stock > 0 ? `Only ${p.stock} of ${p.name} left in stock. Your cart has been updated.` : `${p.name} is out of stock. Your cart has been updated.`, { code: "CART_CHANGED", cartUpdates });
      }
      const tiers = p.pricingTiers.map((t) => ({ minQty: t.minQty, maxQty: t.maxQty, price: Number(t.price) }));
      const unitPrice = unitPriceFor(tiers, Number(p.basePrice), quantity);
      lines.push({ productId, productName: p.name, productSku: p.sku, quantity, unitPrice, totalPrice: unitPrice * quantity });
    }

    const subtotal = lines.reduce((s, l) => s + l.totalPrice, 0);
    const zone = getDeliveryZone({ city: city || customer.city, country: country || customer.country, address: deliveryAddress });
    const deliveryFee = getDeliveryFee(subtotal, zone, deliverySettings);
    const total = subtotal + deliveryFee;

    // The customer must have seen this exact total before paying
    if (Math.round(parsed.data.total) !== Math.round(total)) {
      throw new OrderError(409, "Prices or the delivery fee changed since you opened checkout. Please review the updated total.", {
        code: "PRICE_CHANGED", cartUpdates, subtotal, deliveryFee, total, zone,
      });
    }

    const customerName = customer.name?.trim() || customer.phone;
    const orderNumber = generateOrderNumber();

    // ── Save atomically: stock can't be oversold by two simultaneous orders ──
    const order = await prisma.$transaction(async (tx) => {
      for (const l of lines) {
        const res = await tx.product.updateMany({
          where: { id: l.productId, stock: { gte: l.quantity } },
          data: { stock: { decrement: l.quantity }, engagementScore: { increment: 5 }, trendingScore: { increment: 5 } },
        });
        if (res.count === 0) {
          throw new OrderError(409, `${l.productName} just sold out. Your cart has been updated.`, { code: "CART_CHANGED", cartUpdates });
        }
      }

      const existing = await tx.customer.findFirst({ where: { phone: customer.phone } });
      const dbCustomer = existing
        ? await tx.customer.update({
            where: { id: existing.id },
            data: {
              name: customerName,
              email: customer.email || existing.email,
              totalOrders: { increment: 1 },
              totalSpent: { increment: total },
            },
          })
        : await tx.customer.create({
            data: {
              name: customerName,
              phone: customer.phone,
              email: customer.email,
              country: customer.country ?? "Rwanda",
              city: customer.city ?? "",
              address: customer.address,
              totalOrders: 1,
              totalSpent: total,
            },
          });

      return tx.order.create({
        data: {
          orderNumber,
          customerId: dbCustomer.id,
          subtotal,
          deliveryFee,
          total,
          deliveryAddress,
          city,
          country,
          notes,
          paymentMethod,
          items: { create: lines },
        },
      });
    });

    await audit({
      userId: null, action: "CREATE", entityType: "Order", entityId: order.id,
      summary: `New order ${orderNumber} from ${customerName}: ${new Intl.NumberFormat("en").format(Number(total))} RWF (${lines.reduce((n, l) => n + l.quantity, 0)} item${lines.reduce((n, l) => n + l.quantity, 0) === 1 ? "" : "s"}, delivery ${zone})`,
      changes: { items: lines.map((l) => ({ product: l.productName, qty: l.quantity, unitPrice: l.unitPrice })), subtotal, deliveryFee, total, zone },
    });

    await prisma.productEngagement.createMany({
      data: lines.map((l) => ({ productId: l.productId, type: "PURCHASE" as const })),
    }).catch(() => {});

    await prisma.notification.create({
      data: {
        title: "New Order Received",
        message: `Order ${orderNumber} from ${customerName} — ${new Intl.NumberFormat("en").format(total)} RWF`,
        type: "ORDER",
        link: `/admin/orders`,
        metadata: JSON.stringify({ orderNumber, total, customerName: customer.name }),
      },
    }).catch(() => {});

    // Notify the team after the customer gets their response, so checkout isn't slowed by email
    after(async () => {
      const team = await prisma.user.findMany({ where: { isActive: true }, select: { email: true, name: true } });
      if (team.length && smtpConfigured()) {
        const { sent, failed } = await sendAdminOrderNotification(team, {
          orderNumber, orderId: order.id, customerName, customerPhone: customer.phone,
          items: lines.map((l) => ({ productName: l.productName, quantity: l.quantity, totalPrice: l.totalPrice })),
          subtotal, deliveryFee, total, deliveryAddress, deliveryZone: zone, paymentMethod, notes,
        }).catch((e) => { console.error("order email error:", e); return { sent: 0, failed: team.length }; });
        console.log(`📧 Order ${orderNumber}: emailed ${sent} team member(s)${failed ? `, ${failed} failed` : ""}`);
      } else if (team.length) {
        console.log(`📧 Order ${orderNumber}: would email ${team.length} team member(s) [${team.map((t) => t.email).join(", ")}] (dev mode: SMTP not configured)`);
      }

      try {
        await sendWhatsAppOrderNotification({ orderNumber, customerName, customerPhone: customer.phone, total, deliveryAddress, itemCount: lines.length });
      } catch { /* non-fatal */ }

      if (customer.email && smtpConfigured()) {
        try { await sendOrderConfirmationEmail(customer.email, customer.name ?? customer.phone, orderNumber, total); } catch { /* non-fatal */ }
      }
    });

    return NextResponse.json(
      { success: true, data: { orderNumber, orderId: order.id, subtotal, deliveryFee, total, zone } },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof OrderError) {
      return NextResponse.json({ success: false, error: err.message, ...err.extra }, { status: err.status });
    }
    console.error("POST /api/orders error:", err instanceof Error ? err.message : err);
    return NextResponse.json({ success: false, error: "We couldn't place your order. Please try again." }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  try {
    const { searchParams } = req.nextUrl;
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const pageSize = Math.min(100, Math.max(1, Number(searchParams.get("pageSize") ?? 20)));
    const status = searchParams.get("status") ?? "";
    const search = searchParams.get("search") ?? "";
    const paymentMethodFilter = searchParams.get("paymentMethod") ?? "";

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (paymentMethodFilter) where.paymentMethod = paymentMethodFilter;
    if (search) {
      where.OR = [
        { orderNumber: { contains: search } },
        { customer: { name: { contains: search } } },
        { customer: { phone: { contains: search } } },
      ];
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          customer: true,
          items: { include: { product: { select: { name: true, images: { where: { isPrimary: true }, take: 1 } } } } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.order.count({ where }),
    ]);

    const data = orders.map((o) => ({
      ...o,
      subtotal: Number(o.subtotal),
      deliveryFee: Number(o.deliveryFee),
      total: Number(o.total),
      paymentMethod: o.paymentMethod ?? null,
      items: o.items.map((i) => ({
        ...i,
        unitPrice: Number(i.unitPrice),
        totalPrice: Number(i.totalPrice),
      })),
      customer: {
        ...o.customer,
        totalSpent: Number(o.customer.totalSpent),
      },
    }));

    return NextResponse.json({ success: true, data, total, page, pageSize });
  } catch (err) {
    return NextResponse.json({ success: false, error: "Failed to fetch orders" }, { status: 500 });
  }
}
