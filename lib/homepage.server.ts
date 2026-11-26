import { prisma } from "@/lib/prisma";
import { HERO_KEYS, DEFAULT_HERO, parseHeroSettings, type HeroSettings } from "@/lib/homepage";

export async function getHeroSettings(): Promise<HeroSettings> {
  try {
    const rows = await prisma.siteSetting.findMany({ where: { key: { in: Object.values(HERO_KEYS) } } });
    return parseHeroSettings(Object.fromEntries(rows.map((r) => [r.key, r.value])));
  } catch {
    return DEFAULT_HERO;
  }
}
