import { prisma } from "@/lib/prisma";
import { DEFAULT_DELIVERY_SETTINGS, type DeliverySettings } from "@/lib/delivery";

const KEYS = {
  kigali: "delivery_kigali",
  rwanda: "delivery_rwanda",
  drc: "delivery_drc",
  freeThreshold: "free_delivery_threshold",
} as const;

/** Read delivery fees from Admin → Settings, falling back to defaults for missing/invalid values. */
export async function getDeliverySettings(): Promise<DeliverySettings> {
  try {
    const rows = await prisma.siteSetting.findMany({ where: { key: { in: Object.values(KEYS) } } });
    const byKey = new Map(rows.map((r) => [r.key, r.value]));
    const read = (field: keyof DeliverySettings) => {
      const raw = byKey.get(KEYS[field]);
      const n = raw === undefined ? NaN : Number(String(raw).replace(/[\s,]/g, ""));
      return Number.isFinite(n) && n >= 0 ? Math.round(n) : DEFAULT_DELIVERY_SETTINGS[field];
    };
    return { kigali: read("kigali"), rwanda: read("rwanda"), drc: read("drc"), freeThreshold: read("freeThreshold") };
  } catch {
    return DEFAULT_DELIVERY_SETTINGS;
  }
}
