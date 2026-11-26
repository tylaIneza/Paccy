import { getStoreProducts } from "@/lib/storefront";
import { getHeroSettings } from "@/lib/homepage.server";
import HeroClient from "./HeroClient";

export default async function Hero() {
  const hero = await getHeroSettings();
  if (!hero.enabled) return null;

  let spotlight = null;
  if (hero.spotlightMode === "product" && hero.spotlightProductId) {
    // The chosen product if it's still on sale; otherwise fall back to automatic
    spotlight = (await getStoreProducts({ take: 1, ids: [hero.spotlightProductId] }))[0] ?? null;
  }
  if (!spotlight && hero.spotlightMode !== "off") {
    const featured = await getStoreProducts({
      take: 1, featuredOnly: true, orderBy: [{ trendingScore: "desc" }, { basePrice: "desc" }],
    });
    spotlight = featured[0] ?? (await getStoreProducts({ take: 1 }))[0] ?? null;
  }

  return <HeroClient spotlight={spotlight} settings={hero} />;
}
