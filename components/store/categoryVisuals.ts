import {
  Smartphone, Laptop, Tablet, Headphones, Tv, BatteryCharging, Watch, Camera,
  Gamepad2, Speaker, Cable, Monitor, Printer, Package, type LucideIcon,
} from "lucide-react";

export interface CategoryVisual {
  Icon: LucideIcon;
  /** Tailwind gradient classes for tiles */
  gradient: string;
  /** Soft tinted background for light surfaces */
  tint: string;
  /** Solid accent hex */
  color: string;
}

const RULES: [RegExp, CategoryVisual][] = [
  [/phone|mobile|smart-?phone/i, { Icon: Smartphone, gradient: "from-[#2F6BFF] to-[#0B3FD1]", tint: "bg-blue-50 dark:bg-blue-500/10", color: "#1F5EFF" }],
  [/laptop|computer|notebook|pc/i, { Icon: Laptop, gradient: "from-[#8B5CF6] to-[#5B21B6]", tint: "bg-violet-50 dark:bg-violet-500/10", color: "#7C3AED" }],
  [/tablet|ipad/i, { Icon: Tablet, gradient: "from-[#14B8A6] to-[#047857]", tint: "bg-teal-50 dark:bg-teal-500/10", color: "#0D9488" }],
  [/tv|television|screen/i, { Icon: Tv, gradient: "from-[#F43F5E] to-[#BE123C]", tint: "bg-rose-50 dark:bg-rose-500/10", color: "#E11D48" }],
  [/monitor|display/i, { Icon: Monitor, gradient: "from-[#F43F5E] to-[#BE123C]", tint: "bg-rose-50 dark:bg-rose-500/10", color: "#E11D48" }],
  [/power|battery|charger|bank/i, { Icon: BatteryCharging, gradient: "from-[#06B6D4] to-[#0E7490]", tint: "bg-cyan-50 dark:bg-cyan-500/10", color: "#0891B2" }],
  [/head|audio|ear|sound/i, { Icon: Headphones, gradient: "from-[#FF8A1F] to-[#EA4A00]", tint: "bg-orange-50 dark:bg-orange-500/10", color: "#F97316" }],
  [/speaker/i, { Icon: Speaker, gradient: "from-[#FF8A1F] to-[#EA4A00]", tint: "bg-orange-50 dark:bg-orange-500/10", color: "#F97316" }],
  [/access|cable|adapter/i, { Icon: Cable, gradient: "from-[#F59E0B] to-[#B45309]", tint: "bg-amber-50 dark:bg-amber-500/10", color: "#D97706" }],
  [/watch|wear/i, { Icon: Watch, gradient: "from-[#EC4899] to-[#9D174D]", tint: "bg-pink-50 dark:bg-pink-500/10", color: "#DB2777" }],
  [/camera|photo/i, { Icon: Camera, gradient: "from-[#64748B] to-[#1E293B]", tint: "bg-slate-100 dark:bg-slate-500/10", color: "#475569" }],
  [/game|console/i, { Icon: Gamepad2, gradient: "from-[#22C55E] to-[#15803D]", tint: "bg-green-50 dark:bg-green-500/10", color: "#16A34A" }],
  [/print/i, { Icon: Printer, gradient: "from-[#64748B] to-[#1E293B]", tint: "bg-slate-100 dark:bg-slate-500/10", color: "#475569" }],
];

const FALLBACK: CategoryVisual = {
  Icon: Package, gradient: "from-[#2F6BFF] to-[#0B3FD1]", tint: "bg-blue-50 dark:bg-blue-500/10", color: "#1F5EFF",
};

export function getCategoryVisual(slugOrName?: string | null): CategoryVisual {
  if (!slugOrName) return FALLBACK;
  return RULES.find(([re]) => re.test(slugOrName))?.[1] ?? FALLBACK;
}
