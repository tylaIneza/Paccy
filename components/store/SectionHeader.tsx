import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function SectionHeader({
  eyebrow, title, subtitle, href, linkLabel = "View all", compact = false,
}: { eyebrow?: string; title: string; subtitle?: string; href?: string; linkLabel?: string; compact?: boolean }) {
  return (
    <div className={`flex items-end justify-between gap-4 ${compact ? "mb-4" : "mb-7"}`}>
      <div>
        {eyebrow && (
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF6B00] mb-2">{eyebrow}</p>
        )}
        <h2 className="text-2xl sm:text-[1.9rem] font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
          {title}
        </h2>
        {subtitle && <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="group hidden sm:inline-flex items-center gap-1.5 h-10 px-4 rounded-full border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-[#1F5EFF] hover:text-[#1F5EFF] transition-colors flex-shrink-0"
        >
          {linkLabel}
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      )}
    </div>
  );
}
