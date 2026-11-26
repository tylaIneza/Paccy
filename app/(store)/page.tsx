import { Suspense } from "react";
import { Metadata } from "next";
import Hero from "@/components/store/Hero";
import CategoryGrid from "@/components/store/CategoryGrid";
import FeaturedProducts, { FeaturedPicks } from "@/components/store/FeaturedProducts";
import PromoBanner from "@/components/store/PromoBanner";
import TrustBadges from "@/components/store/TrustBadges";
import { ProductCardSkeleton } from "@/components/ui/Skeleton";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Boutique Byashara | Genuine Electronics in Rwanda",
  description:
    "Shop genuine smartphones, laptops, tablets, TVs, audio and accessories at Boutique Byashara. Best prices, fast delivery across Rwanda, secure MoMo & card payment.",
};

export default function HomePage() {
  return (
    <>
      {/* 1. Slim banner */}
      <Suspense fallback={<div className="container-base pt-5"><div className="h-[150px] rounded-3xl skeleton bg-slate-100 dark:bg-slate-800" /></div>}>
        <Hero />
      </Suspense>

      {/* 2. Products first — visible without scrolling */}
      <Suspense fallback={<GridSkeleton count={10} />}>
        <FeaturedProducts />
      </Suspense>

      <Suspense fallback={<GridSkeleton count={5} />}>
        <FeaturedPicks />
      </Suspense>

      <PromoBanner />

      <Suspense fallback={<GridSkeleton count={6} />}>
        <CategoryGrid />
      </Suspense>

      <TrustBadges />
    </>
  );
}

function GridSkeleton({ count }: { count: number }) {
  return (
    <section className="py-14 container-base">
      <div className="h-8 w-56 rounded-lg bg-slate-100 dark:bg-slate-800 skeleton mb-7" />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {Array.from({ length: count }).map((_, i) => <ProductCardSkeleton key={i} />)}
      </div>
    </section>
  );
}
