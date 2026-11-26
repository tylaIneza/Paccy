import { NextResponse } from "next/server";
import { getDeliverySettings } from "@/lib/delivery.server";

export const dynamic = "force-dynamic";

/** Public: the storefront needs the current delivery fees to show them before checkout. */
export async function GET() {
  const settings = await getDeliverySettings();
  return NextResponse.json({ success: true, data: settings }, { headers: { "Cache-Control": "no-store" } });
}
