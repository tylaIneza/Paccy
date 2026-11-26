import Link from "next/link";
import { ArrowUpRight, LayoutGrid } from "lucide-react";
import { getStoreCategories } from "@/lib/storefront";
import { getCategoryVisual } from "./categoryVisuals";
import SectionHeader from "./SectionHeader";

export default async function CategoryGrid() {
  const categories = await getStoreCategories(11);
  if (!categories.length) return null;

  return (
    <section className="py-14 md:py-16">
      <div className="container-base">
        <SectionHeader
          eyebrow="Browse"
          title="Shop by category"
          subtitle="Find exactly what you need, from flagship phones to everyday accessories."
          href="/products"
          linkLabel="All products"
        />

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {categories.map((cat) => {
            const v = getCategoryVisual(`${cat.slug} ${cat.name}`);
            return (
              <Link
                key={cat.id}
                href={`/products?category=${cat.slug}`}
                className="group card-lift relative overflow-hidden rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-5 flex flex-col items-start"
              >
                <div className={`absolute -right-8 -top-8 w-28 h-28 rounded-full bg-gradient-to-br ${v.gradient} opacity-10 group-hover:opacity-20 group-hover:scale-125 transition-all duration-500`} aria-hidden />
                <span className={`relative w-14 h-14 rounded-2xl bg-gradient-to-br ${v.gradient} flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-300`}>
                  <v.Icon className="w-7 h-7 text-white" strokeWidth={1.8} />
                </span>
                <p className="relative mt-5 font-display font-bold text-[15px] text-slate-900 dark:text-white leading-tight">{cat.name}</p>
                <p className="relative mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {cat._count.products} {cat._count.products === 1 ? "product" : "products"}
                </p>
                <ArrowUpRight className="absolute right-4 bottom-4 w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-[#1F5EFF] transition-colors" />
              </Link>
            );
          })}
          {categories.length % 6 !== 0 && (
            <Link
              href="/products"
              className="group rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-[#1F5EFF] p-5 flex flex-col items-center justify-center text-center gap-3 transition-colors"
            >
              <span className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 group-hover:bg-[#1F5EFF] flex items-center justify-center transition-colors">
                <LayoutGrid className="w-6 h-6 text-slate-500 group-hover:text-white transition-colors" />
              </span>
              <span className="font-semibold text-sm text-slate-600 dark:text-slate-300 group-hover:text-[#1F5EFF]">See everything</span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
