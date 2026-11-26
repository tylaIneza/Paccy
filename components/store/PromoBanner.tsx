import Link from "next/link";
import { ArrowRight, Smartphone, Truck, Laptop, Headphones } from "lucide-react";
import { getDeliverySettings } from "@/lib/delivery.server";
import { formatCurrency } from "@/lib/utils";

function shortRwf(n: number) {
  return n >= 1000 && n % 1000 === 0 ? `${n / 1000}K RWF` : formatCurrency(n);
}

export default async function PromoBanner() {
  const { freeThreshold, kigali } = await getDeliverySettings();
  return (
    <section className="py-6">
      <div className="container-base grid md:grid-cols-2 gap-4 sm:gap-5">
        {/* Upgrade banner */}
        <Link
          href="/products?category=smartphones"
          className="group relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#1F5EFF] via-[#3B4CFF] to-[#6D28D9] p-7 sm:p-9 text-white min-h-[220px] flex flex-col justify-between"
        >
          <div className="absolute inset-0 bg-grid opacity-40" aria-hidden />
          <div className="absolute -right-4 -bottom-6 flex items-end gap-2 opacity-90" aria-hidden>
            <Laptop className="w-28 h-28 sm:w-36 sm:h-36 text-white/20 animate-float-slow" strokeWidth={1} />
            <Smartphone className="w-20 h-20 sm:w-24 sm:h-24 text-white/40 animate-float -mb-1" strokeWidth={1.2} />
          </div>
          <div className="relative max-w-[70%]">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/70">Upgrade season</p>
            <h3 className="mt-2 text-2xl sm:text-3xl font-extrabold leading-tight">The latest smartphones &amp; laptops</h3>
            <p className="mt-2 text-sm text-white/80">Samsung, iPhone, Xiaomi, Tecno, HP and more. All original.</p>
          </div>
          <span className="relative mt-6 self-start inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white text-[#1F5EFF] text-sm font-bold group-hover:gap-3 transition-all">
            Shop phones <ArrowRight className="w-4 h-4" />
          </span>
        </Link>

        {/* Delivery banner */}
        <Link
          href="/products"
          className="group relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#FF8A1F] via-[#FF6B00] to-[#E83E0C] p-7 sm:p-9 text-white min-h-[220px] flex flex-col justify-between"
        >
          <div className="absolute inset-0 bg-grid opacity-40" aria-hidden />
          <div className="absolute -right-2 -bottom-4 flex items-end gap-2" aria-hidden>
            <Headphones className="w-20 h-20 sm:w-24 sm:h-24 text-white/30 animate-float" strokeWidth={1.2} />
            <Truck className="w-28 h-28 sm:w-36 sm:h-36 text-white/25 animate-float-slow" strokeWidth={1} />
          </div>
          <div className="relative max-w-[70%]">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/80">{freeThreshold > 0 ? "Free delivery" : "Fast delivery"}</p>
            <h3 className="mt-2 text-2xl sm:text-3xl font-extrabold leading-tight">
              {freeThreshold > 0 ? <>Free delivery on orders above {shortRwf(freeThreshold)}</> : <>Delivery in Kigali from {formatCurrency(kigali)}</>}
            </h3>
            <p className="mt-2 text-sm text-white/85">Orders confirmed within 24 hours. Fast, reliable delivery to your door.</p>
          </div>
          <span className="relative mt-6 self-start inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white text-[#E85A00] text-sm font-bold group-hover:gap-3 transition-all">
            Start shopping <ArrowRight className="w-4 h-4" />
          </span>
        </Link>
      </div>
    </section>
  );
}
