/**
 * Delivery pricing — shared by the browser (to show the fee) and the server (to charge it).
 * Fees and the free-delivery threshold come from Admin → Settings (see lib/delivery.server.ts).
 */
export interface DeliverySettings {
  kigali: number;
  rwanda: number;
  drc: number;
  /** Orders with a subtotal at or above this are delivered free. 0 disables free delivery. */
  freeThreshold: number;
}

/** Used only if the settings are missing or invalid in the database. */
export const DEFAULT_DELIVERY_SETTINGS: DeliverySettings = {
  kigali: 2000,
  rwanda: 5000,
  drc: 10000,
  freeThreshold: 500000,
};

export type DeliveryZone = "kigali" | "rwanda" | "drc";

export const ZONE_LABELS: Record<DeliveryZone, string> = {
  kigali: "Kigali",
  rwanda: "Rest of Rwanda",
  drc: "DRC",
};

// Address keywords → city. Kigali districts/sectors map to "kigali".
const CITY_KEYWORDS: Record<string, string> = {
  kigali: "kigali", nyabugogo: "kigali", kimironko: "kigali", remera: "kigali", kicukiro: "kigali",
  gasabo: "kigali", nyarugenge: "kigali", gisozi: "kigali", kibagabaga: "kigali", gikondo: "kigali",
  kanombe: "kigali", kabeza: "kigali", kacyiru: "kigali", kimihurura: "kigali", nyamirambo: "kigali",
  kagugu: "kigali", kinyinya: "kigali", niboye: "kigali", masaka: "kigali",
  musanze: "musanze", ruhengeri: "musanze",
  rubavu: "rubavu", gisenyi: "rubavu", mahoko: "rubavu",
  huye: "huye", butare: "huye",
  nyagatare: "nyagatare",
  muhanga: "muhanga", gitarama: "muhanga",
  rusizi: "rusizi", cyangugu: "rusizi",
  karongi: "karongi", kibuye: "karongi",
  rwamagana: "rwamagana", kayonza: "kayonza", bugesera: "bugesera", nyamata: "bugesera",
  goma: "goma", bukavu: "bukavu", butembo: "butembo", kinshasa: "kinshasa", lubumbashi: "lubumbashi",
  uvira: "uvira", beni: "beni",
};
const DRC_CITIES = new Set(["goma", "bukavu", "butembo", "kinshasa", "lubumbashi", "uvira", "beni"]);

export function detectCityFromText(text: string | undefined | null): string | null {
  if (!text) return null;
  const lower = text.toLowerCase();
  for (const [kw, city] of Object.entries(CITY_KEYWORDS)) {
    if (new RegExp(`\\b${kw}\\b`).test(lower)) return city;
  }
  return null;
}

function isDrcCountry(country?: string | null): boolean {
  return !!country && /^(drc|cd|cod|rdc|congo|dr congo|democratic republic of (the )?congo)$/i.test(country.trim());
}

/**
 * Pick the delivery zone from what we know about the customer's location.
 * When nothing identifies the location, Kigali is assumed (the store's home city);
 * staff still see the full delivery address on every order.
 */
export function getDeliveryZone(loc: { city?: string | null; country?: string | null; address?: string | null }): DeliveryZone {
  const city = detectCityFromText(loc.city) ?? detectCityFromText(loc.address);
  if (isDrcCountry(loc.country) || (city && DRC_CITIES.has(city))) return "drc";
  if (city === "kigali") return "kigali";
  if (city) return "rwanda";
  // City given but not recognised → treat as elsewhere in Rwanda
  if (loc.city && loc.city.trim()) return "rwanda";
  return "kigali";
}

export function getDeliveryFee(subtotal: number, zone: DeliveryZone, s: DeliverySettings): number {
  if (subtotal <= 0) return 0;
  if (s.freeThreshold > 0 && subtotal >= s.freeThreshold) return 0;
  return s[zone];
}
