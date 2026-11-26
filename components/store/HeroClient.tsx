"use client";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Flame, ShieldCheck, Truck, BadgeCheck, Zap } from "lucide-react";
import { useLanguageStore } from "@/store/language";
import { formatCurrency, unitPriceFor } from "@/lib/utils";
import { DEFAULT_HERO, type HeroSettings } from "@/lib/homepage";
import { Product } from "@/types";
import { getCategoryVisual } from "./categoryVisuals";

/** Slim hero banner — keeps products visible on first sight. */
const POINT_ICONS = [BadgeCheck, Truck, ShieldCheck];

export default function HeroClient({ spotlight, settings = DEFAULT_HERO }: { spotlight: Product | null; settings?: HeroSettings }) {
  const { t } = useLanguageStore();
  const spotImage = spotlight?.images?.find((i) => i.isPrimary)?.url ?? spotlight?.images?.[0]?.url;
  const spotVisual = getCategoryVisual(spotlight?.category ? `${spotlight.category.slug} ${spotlight.category.name}` : spotlight?.name);
  const tiers = spotlight?.pricingTiers ?? [];
  const showFrom = settings.spotlightPrice === "from" && tiers.length > 0;
  // "single": what one unit costs; "from": the lowest bulk price, clearly labelled "From"
  const spotPrice = !spotlight
    ? 0
    : showFrom
      ? Math.min(spotlight.basePrice, ...tiers.map((p) => p.price))
      : unitPriceFor(tiers, spotlight.basePrice, Math.max(1, spotlight.minOrderQty || 1));

  // Empty text → built-in wording, which is translated for French and Kinyarwanda
  const title = settings.title || t.hero.title;
  const accent = settings.titleAccent || t.hero.titleAccent;
  const ctaLabel = settings.ctaLabel || t.hero.cta;
  const cta2Label = settings.cta2Label || t.hero.bestDeals;
  const points = settings.points.map((text, i) => ({ text, Icon: POINT_ICONS[i] })).filter((p) => p.text);

  return (
    <section className="container-base pt-4 sm:pt-5">
      <div className="animate-fade-up relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#1F5EFF] via-[#3B4CFF] to-[#6D28D9] text-white">
        <div className="absolute inset-0 bg-grid opacity-40 pointer-events-none" aria-hidden />
        <div className="absolute -right-20 -top-24 w-72 h-72 rounded-full bg-white/10 pointer-events-none" aria-hidden />

        <div className="relative flex items-center gap-6 px-5 py-4 sm:px-8 sm:py-5">
          {/* Copy */}
          <div className="flex-1 min-w-0">
            <h1 className="text-xl sm:text-2xl lg:text-[1.75rem] font-extrabold tracking-tight leading-tight">
              {title}{accent && <> <span className="text-[#FFC233]">{accent}</span></>}
            </h1>
            {points.length > 0 && (
              <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-[12.5px] text-white/85">
                {points.map(({ text, Icon }, i) => (
                  <li key={i} className={`items-center gap-1.5 ${i === 2 ? "hidden sm:flex" : "flex"}`}>
                    <Icon className="w-4 h-4 text-[#FFC233]" /> {text}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 flex flex-wrap gap-2.5">
              <Link
                href={settings.ctaLink}
                className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-white text-[#1F5EFF] text-sm font-bold hover:gap-3 transition-all"
              >
                {ctaLabel} <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href={settings.cta2Link}
                className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-white/10 border border-white/25 text-sm font-semibold hover:bg-white/20 transition-colors"
              >
                <Flame className="w-4 h-4 text-[#FFC233]" /> {cta2Label}
              </Link>
            </div>
          </div>

          {/* Spotlight product (tablet & up) */}
          {spotlight && (
            <Link
              href={`/products/${spotlight.slug}`}
              className="group hidden md:flex items-center gap-4 flex-shrink-0 w-[340px] rounded-2xl bg-white/10 backdrop-blur border border-white/20 p-3 pr-4 hover:bg-white/20 transition-colors"
            >
              <span className={`relative w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 flex items-center justify-center ${spotImage ? "bg-white" : `bg-gradient-to-br ${spotVisual.gradient}`}`}>
                {spotImage ? (
                  <Image src={spotImage} alt={spotlight.name} fill className="object-contain p-1.5" sizes="80px" />
                ) : (
                  <spotVisual.Icon className="w-9 h-9 text-white" strokeWidth={1.6} />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#FFC233]">
                  <Zap className="w-3 h-3" /> Spotlight
                </span>
                <span className="block font-display font-bold leading-snug line-clamp-1">{spotlight.name}</span>
                <span className="block font-display font-extrabold text-lg mt-0.5">
                  {showFrom && <span className="text-xs font-semibold text-white/70 mr-1">From</span>}
                  {formatCurrency(spotPrice)}
                </span>
              </span>
              <ArrowRight className="w-5 h-5 opacity-70 group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
