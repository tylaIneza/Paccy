"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ShoppingCart, Check, Star, Zap } from "lucide-react";
import { Product } from "@/types";
import { useCartStore } from "@/store/cart";
import { useLanguageStore } from "@/store/language";
import { formatNumber, getStockStatus, cn } from "@/lib/utils";
import { getCategoryVisual } from "./categoryVisuals";

interface Props { product: Product; index?: number }

export default function ProductCard({ product, index = 0 }: Props) {
  const { t } = useLanguageStore();
  const { addItem } = useCartStore();
  const [added, setAdded] = useState(false);
  const primaryImage = product.images?.find((i) => i.isPrimary)?.url ?? product.images?.[0]?.url;
  const stockStatus = getStockStatus(product.stock, product.minOrderQty);
  const outOfStock = stockStatus === "out_of_stock";
  const hasTiers = (product.pricingTiers?.length ?? 0) > 0;
  const lowestPrice = hasTiers
    ? Math.min(product.basePrice, ...product.pricingTiers.map((p) => p.price))
    : product.basePrice;
  const visual = getCategoryVisual(product.category ? `${product.category.slug} ${product.category.name}` : product.name);

  function handleAddToCart() {
    if (outOfStock) return;
    addItem({
      productId: product.id,
      name: product.name,
      sku: product.sku,
      slug: product.slug,
      image: primaryImage ?? "",
      basePrice: product.basePrice,
      pricingTiers: product.pricingTiers ?? [],
      minOrderQty: product.minOrderQty,
      stock: product.stock,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  }

  return (
    <article
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
      className="animate-fade-up group card-lift relative flex flex-col bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl border border-slate-200/70 dark:border-slate-800 overflow-hidden hover:border-[#1F5EFF]/30"
    >
      {/* Image */}
      <Link href={`/products/${product.slug}`} className="block" aria-label={product.name}>
        <div className={cn("relative aspect-square overflow-hidden", primaryImage ? "bg-white" : visual.tint)}>
          {primaryImage ? (
            <Image
              src={primaryImage}
              alt={product.name}
              fill
              priority={index < 4}
              className="object-contain group-hover:scale-[1.04] transition-transform duration-500"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className={cn("absolute w-2/3 aspect-square rounded-full bg-gradient-to-br opacity-15 blur-2xl", visual.gradient)} />
              <span className={cn("relative w-16 h-16 sm:w-20 sm:h-20 rounded-[22px] bg-gradient-to-br flex items-center justify-center shadow-xl group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-500", visual.gradient)}>
                <visual.Icon className="w-8 h-8 sm:w-10 sm:h-10 text-white" strokeWidth={1.6} />
              </span>
            </div>
          )}

          {/* Badges */}
          <div className="absolute top-2 left-2 flex flex-col items-start gap-1">
            {product.featured && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-gradient-to-r from-[#FF8A1F] to-[#FF5A00] text-white shadow-sm">
                <Star className="w-2.5 h-2.5 fill-white" /> Top pick
              </span>
            )}
            {stockStatus === "low_stock" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-amber-400 text-amber-950">
                <Zap className="w-2.5 h-2.5" /> Few left
              </span>
            )}
            {outOfStock && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-slate-900/80 text-white">
                {t.products.outOfStock}
              </span>
            )}
          </div>
        </div>
      </Link>

      {/* Content — compact so the image leads */}
      <div className="flex flex-col flex-1 px-2.5 pt-2 pb-2.5">
        <div className="flex items-center justify-between gap-2 mb-0.5">
          {product.category ? (
            <p className="text-[9.5px] font-bold uppercase tracking-wider truncate" style={{ color: visual.color }}>
              {product.category.name}
            </p>
          ) : <span />}
          <span
            title={outOfStock ? t.products.outOfStock : stockStatus === "low_stock" ? t.products.lowStock : t.products.inStock}
            className={cn(
              "flex items-center gap-1 text-[9.5px] font-semibold whitespace-nowrap",
              outOfStock ? "text-slate-400" : stockStatus === "low_stock" ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"
            )}
          >
            <span className={cn("w-1.5 h-1.5 rounded-full", outOfStock ? "bg-slate-400" : stockStatus === "low_stock" ? "bg-amber-500" : "bg-emerald-500")} />
            {outOfStock ? t.products.outOfStock : stockStatus === "low_stock" ? t.products.lowStock : t.products.inStock}
          </span>
        </div>

        <Link href={`/products/${product.slug}`}>
          <h3 className="font-sans font-semibold text-slate-900 dark:text-white text-[12.5px] leading-snug line-clamp-2 min-h-[2.5em] group-hover:text-[#1F5EFF] transition-colors">
            {product.name}
          </h3>
        </Link>

        <div className="mt-auto pt-1.5 flex items-end justify-between gap-1.5">
          <div className="min-w-0">
            {(hasTiers || product.minOrderQty > 1) && (
              <span className="block text-[10px] text-slate-400 leading-none mb-1 truncate">
                {hasTiers ? t.products.from : ""}
                {hasTiers && product.minOrderQty > 1 ? " · " : ""}
                {product.minOrderQty > 1 ? `${t.products.moq} ${product.minOrderQty}` : ""}
              </span>
            )}
            <p className="font-display font-extrabold text-slate-900 dark:text-white text-[13.5px] sm:text-[14.5px] leading-none whitespace-nowrap">
              {formatNumber(lowestPrice)}
              <span className="ml-0.5 text-[9.5px] sm:text-[10px] font-bold text-slate-400 tracking-wide">RWF</span>
            </p>
          </div>
          <button
            onClick={handleAddToCart}
            disabled={outOfStock}
            aria-label={outOfStock ? t.products.outOfStock : `${t.products.addToCart}: ${product.name}`}
            title={outOfStock ? t.products.outOfStock : t.products.addToCart}
            className={cn(
              "flex-shrink-0 w-8 h-8 sm:w-9 sm:h-9 rounded-full inline-flex items-center justify-center transition-all",
              outOfStock
                ? "bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed"
                : added
                  ? "bg-emerald-500 text-white scale-110"
                  : "btn-brand text-white hover:scale-105"
            )}
          >
            {added ? <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
          </button>
        </div>
      </div>
    </article>
  );
}
