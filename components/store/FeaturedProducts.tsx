import ProductCard from "./ProductCard";
import SectionHeader from "./SectionHeader";
import { getStoreProducts } from "@/lib/storefront";

/** Featured / trending picks — highlighted band. */
export async function FeaturedPicks() {
  const products = await getStoreProducts({ take: 10, featuredOnly: true });
  if (!products.length) return null;

  return (
    <section className="py-14 md:py-16 bg-gradient-to-b from-[#F3F6FF] to-white dark:from-[#0A1226] dark:to-[#060B18]">
      <div className="container-base">
        <SectionHeader
          eyebrow="Top picks"
          title="Featured this week"
          subtitle="Hand-picked best sellers our customers love."
          href="/products?sort=trending"
        />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-5">
          {products.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
        </div>
      </div>
    </section>
  );
}

/** Full catalogue grid. */
export default async function FeaturedProducts() {
  const products = await getStoreProducts({ take: 20, orderBy: [{ createdAt: "desc" }] });
  if (!products.length) {
    return (
      <section className="py-20 container-base text-center">
        <p className="font-display text-2xl font-bold text-slate-900 dark:text-white">New products are on the way</p>
        <p className="text-slate-500 mt-2">Check back soon. Our shelves are being stocked.</p>
      </section>
    );
  }

  return (
    <section className="pt-5 pb-12 md:pt-6 md:pb-14">
      <div className="container-base">
        <SectionHeader
          title="New arrivals"
          compact
          href="/products"
          linkLabel="Browse all products"
        />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-5">
          {products.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
        </div>
      </div>
    </section>
  );
}
