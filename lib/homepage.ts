/**
 * Homepage banner ("hero") settings — edited in Admin → Settings → Homepage banner.
 * Empty text fields fall back to the built-in wording (which is translated for FR / RW).
 */
export type SpotlightMode = "auto" | "product" | "off";
export type SpotlightPrice = "single" | "from";

export interface HeroSettings {
  enabled: boolean;
  title: string;
  titleAccent: string;
  points: [string, string, string];
  ctaLabel: string;
  ctaLink: string;
  cta2Label: string;
  cta2Link: string;
  spotlightMode: SpotlightMode;
  spotlightProductId: string;
  spotlightPrice: SpotlightPrice;
}

export const HERO_KEYS = {
  enabled: "hero_enabled",
  title: "hero_title",
  titleAccent: "hero_title_accent",
  point1: "hero_point_1",
  point2: "hero_point_2",
  point3: "hero_point_3",
  ctaLabel: "hero_cta_label",
  ctaLink: "hero_cta_link",
  cta2Label: "hero_cta2_label",
  cta2Link: "hero_cta2_link",
  spotlightMode: "hero_spotlight_mode",
  spotlightProductId: "hero_spotlight_product",
  spotlightPrice: "hero_spotlight_price",
} as const;

/** Human labels — used when the settings are first saved (and so in the audit log). */
export const HERO_LABELS: Record<(typeof HERO_KEYS)[keyof typeof HERO_KEYS], string> = {
  hero_enabled: "Homepage banner — visible",
  hero_title: "Homepage banner — headline",
  hero_title_accent: "Homepage banner — highlighted words",
  hero_point_1: "Homepage banner — point 1",
  hero_point_2: "Homepage banner — point 2",
  hero_point_3: "Homepage banner — point 3",
  hero_cta_label: "Homepage banner — main button text",
  hero_cta_link: "Homepage banner — main button link",
  hero_cta2_label: "Homepage banner — second button text",
  hero_cta2_link: "Homepage banner — second button link",
  hero_spotlight_mode: "Homepage banner — spotlight",
  hero_spotlight_product: "Homepage banner — spotlight product",
  hero_spotlight_price: "Homepage banner — spotlight price",
};

export const DEFAULT_POINTS: [string, string, string] = ["100% genuine", "Fast delivery · Kigali & Rubavu", "MoMo · Airtel · Card"];

export const DEFAULT_HERO: HeroSettings = {
  enabled: true,
  title: "",
  titleAccent: "",
  points: DEFAULT_POINTS,
  ctaLabel: "",
  ctaLink: "/products",
  cta2Label: "",
  cta2Link: "/products?sort=price_asc",
  spotlightMode: "auto",
  spotlightProductId: "",
  spotlightPrice: "single",
};

export const LIMITS = { title: 60, titleAccent: 40, point: 45, label: 24, link: 200 } as const;

/** Only links inside the store ("/products…") or to secure websites ("https://…"). */
export function safeLink(link: string | undefined | null, fallback: string): string {
  const l = (link ?? "").trim();
  if (!l) return fallback;
  if (/^\/(?!\/)[^\s]*$/.test(l) && l.length <= LIMITS.link) return l;
  if (/^https:\/\/[^\s]+$/i.test(l) && l.length <= LIMITS.link) return l;
  return fallback;
}

export function isValidLink(link: string): boolean {
  return !link.trim() || safeLink(link, "__invalid__") !== "__invalid__";
}

/** Build typed settings from raw key/value rows (missing or invalid values → defaults). */
export function parseHeroSettings(raw: Record<string, string | undefined>): HeroSettings {
  const txt = (k: string, max: number) => (raw[k] ?? "").trim().slice(0, max);
  const point = (k: string, i: number) => (raw[k] === undefined ? DEFAULT_POINTS[i] : txt(k, LIMITS.point));
  const mode = raw[HERO_KEYS.spotlightMode];
  const price = raw[HERO_KEYS.spotlightPrice];
  return {
    enabled: raw[HERO_KEYS.enabled] !== "false",
    title: txt(HERO_KEYS.title, LIMITS.title),
    titleAccent: txt(HERO_KEYS.titleAccent, LIMITS.titleAccent),
    points: [point(HERO_KEYS.point1, 0), point(HERO_KEYS.point2, 1), point(HERO_KEYS.point3, 2)],
    ctaLabel: txt(HERO_KEYS.ctaLabel, LIMITS.label),
    ctaLink: safeLink(raw[HERO_KEYS.ctaLink], DEFAULT_HERO.ctaLink),
    cta2Label: txt(HERO_KEYS.cta2Label, LIMITS.label),
    cta2Link: safeLink(raw[HERO_KEYS.cta2Link], DEFAULT_HERO.cta2Link),
    spotlightMode: mode === "product" || mode === "off" ? mode : "auto",
    spotlightProductId: txt(HERO_KEYS.spotlightProductId, 64),
    spotlightPrice: price === "from" ? "from" : "single",
  };
}
