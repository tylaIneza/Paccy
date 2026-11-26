import { cn } from "@/lib/utils";

/** Boutique Byashara mark — shopping bag with "B" monogram and an electric spark. */
export function BrandMark({ className, uid = "bbm" }: { className?: string; uid?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("w-10 h-10 flex-shrink-0", className)} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-bg`} x1="6" y1="4" x2="58" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#3D7BFF" />
          <stop offset="1" stopColor="#0B3FD1" />
        </linearGradient>
        <linearGradient id={`${uid}-spark`} x1="44" y1="6" x2="54" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFC233" />
          <stop offset="1" stopColor="#FF6B00" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${uid}-bg)`} />
      <path d="M25 27V19a7 7 0 0 1 14 0v8" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <path fill="#fff" d="M17.6 22h28.8a2.2 2.2 0 0 1 2.2 2l2.6 26a4.4 4.4 0 0 1-4.4 4.8H17.2a4.4 4.4 0 0 1-4.4-4.8l2.6-26a2.2 2.2 0 0 1 2.2-2z" />
      <circle cx="25" cy="27" r="1.9" fill="#1F5EFF" />
      <circle cx="39" cy="27" r="1.9" fill="#1F5EFF" />
      <path fill="#1F5EFF" fillRule="evenodd" d="M25.5 32h7.8a4.4 4.4 0 0 1 0 8.8h-7.8zM25.5 40.8h9.2a4.4 4.4 0 0 1 0 8.8h-9.2zM28.8 34.9h4.2a1.5 1.5 0 0 1 0 3h-4.2zM28.8 43.7h5.4a1.5 1.5 0 0 1 0 3h-5.4z" />
      <path d="M50 6.5 45.5 14h4L48 20.5 53.5 12.5h-4z" fill={`url(#${uid}-spark)`} stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

/** Full logo: mark + two-line wordmark. `tone="light"` for dark backgrounds. */
export function BrandLogo({
  className,
  markClassName,
  uid,
  tone = "auto",
  hideTextOnMobile = false,
}: {
  className?: string;
  markClassName?: string;
  uid?: string;
  tone?: "auto" | "light";
  hideTextOnMobile?: boolean;
}) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <BrandMark className={markClassName} uid={uid} />
      <span className={cn("flex flex-col leading-none", hideTextOnMobile && "hidden sm:flex")}>
        <span
          className={cn(
            "text-[9.5px] font-bold tracking-[0.32em] uppercase",
            tone === "light" ? "text-[#FFB020]" : "text-[#FF6B00]"
          )}
        >
          Boutique
        </span>
        <span
          className={cn(
            "font-display text-[19px] font-extrabold tracking-tight mt-0.5",
            tone === "light" ? "text-white" : "text-slate-900 dark:text-white"
          )}
        >
          BYASHARA
        </span>
      </span>
    </span>
  );
}
