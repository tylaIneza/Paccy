import { BadgeCheck, Truck, ShieldCheck, Headset } from "lucide-react";
import { getDeliverySettings } from "@/lib/delivery.server";
import { formatCurrency } from "@/lib/utils";

const ITEMS = [
  { Icon: BadgeCheck, title: "100% genuine products", desc: "Original devices from trusted brands and verified suppliers.", color: "from-[#2F6BFF] to-[#0B3FD1]" },
  { Icon: Truck, title: "Fast, reliable delivery", desc: "Kigali, Rubavu and across Rwanda.", color: "from-[#FF8A1F] to-[#EA4A00]" },
  { Icon: ShieldCheck, title: "Secure payments", desc: "Pay with MTN MoMo, Airtel Money or card. Safe and encrypted.", color: "from-[#10B981] to-[#047857]" },
  { Icon: Headset, title: "Friendly support", desc: "Real people ready to help before and after your purchase.", color: "from-[#8B5CF6] to-[#5B21B6]" },
];

export default async function TrustBadges() {
  const { freeThreshold } = await getDeliverySettings();
  const items = ITEMS.map((i) =>
    i.Icon === Truck && freeThreshold > 0 ? { ...i, desc: `${i.desc} Free above ${formatCurrency(freeThreshold)}.` } : i
  );
  return (
    <section className="py-14 md:py-16 bg-slate-50 dark:bg-[#0A1020] border-y border-slate-100 dark:border-slate-800/80">
      <div className="container-base">
        <div className="text-center max-w-xl mx-auto mb-10">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF6B00] mb-2">Why Boutique Byashara</p>
          <h2 className="text-2xl sm:text-[1.9rem] font-extrabold tracking-tight text-slate-900 dark:text-white">
            Shop electronics with confidence
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {items.map(({ Icon, title, desc, color }) => (
            <div key={title} className="card-lift rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-6">
              <span className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${color} flex items-center justify-center shadow-lg`}>
                <Icon className="w-6 h-6 text-white" />
              </span>
              <h3 className="mt-5 font-display font-bold text-slate-900 dark:text-white">{title}</h3>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
