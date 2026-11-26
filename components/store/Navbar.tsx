"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShoppingCart, Menu, X, Moon, Sun, Search, Phone, Truck, PackageSearch,
  LayoutGrid, Flame, ChevronRight,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useCartStore } from "@/store/cart";
import { useLanguageStore } from "@/store/language";
import { cn, formatCurrency } from "@/lib/utils";
import { Language } from "@/lib/translations";
import { BrandLogo } from "@/components/brand/BrandLogo";
import CartDrawer from "./CartDrawer";

const LANG_OPTIONS: { code: Language; label: string; flag: string }[] = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "fr", label: "Français", flag: "🇫🇷" },
  { code: "rw", label: "Kinyarwanda", flag: "🇷🇼" },
];

interface NavCategory { id: string; name: string; slug: string; emoji?: string | null }

export default function Navbar({
  categories = [],
  freeDeliveryThreshold = 0,
}: { categories?: NavCategory[]; freeDeliveryThreshold?: number }) {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const { t, language, setLanguage } = useLanguageStore();
  const { openCart } = useCartStore();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [mobileSearch, setMobileSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const itemCount = useCartStore((s) => s.items.reduce((a, i) => a + i.quantity, 0));

  useEffect(() => {
    setMounted(true);
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => { setMenuOpen(false); setMobileSearch(false); }, [pathname]);

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/products?search=${encodeURIComponent(q)}` : "/products");
    setMobileSearch(false);
  }

  const navLinks = [
    { href: "/", label: t.nav.home },
    { href: "/products", label: t.nav.products },
    { href: "/track-order", label: "Track Order" },
  ];

  const searchForm = (autoFocus = false) => (
    <form onSubmit={submitSearch} className="relative flex w-full">
      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-slate-400 pointer-events-none" />
      <input
        autoFocus={autoFocus}
        type="search"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="Search phones, laptops, TVs, accessories…"
        aria-label={t.nav.search}
        className="w-full h-11 pl-11 pr-28 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-[#1F5EFF] focus:ring-4 focus:ring-[#1F5EFF]/15 transition"
      />
      <button
        type="submit"
        className="btn-brand absolute right-1 top-1 bottom-1 px-5 rounded-full text-white text-sm font-semibold transition-shadow"
      >
        Search
      </button>
    </form>
  );

  return (
    <>
      {/* ── Utility bar ─────────────────────────────────────────────── */}
      <div className="bg-[#0B1220] text-slate-300 text-xs">
        <div className="container-base flex items-center justify-between h-9 gap-4">
          <p className="flex items-center gap-2 truncate">
            <Truck className="w-3.5 h-3.5 text-[#FFB020] flex-shrink-0" />
            <span className="truncate">
              {freeDeliveryThreshold > 0 ? (
                <><span className="text-white font-semibold">Free delivery</span> on orders above {formatCurrency(freeDeliveryThreshold)} · Kigali &amp; Rubavu</>
              ) : (
                <><span className="text-white font-semibold">Fast delivery</span> across Rwanda &amp; DRC · Kigali &amp; Rubavu</>
              )}
            </span>
          </p>
          <div className="hidden md:flex items-center gap-5 flex-shrink-0">
            <a href="tel:+250788628417" className="flex items-center gap-1.5 hover:text-white transition-colors">
              <Phone className="w-3.5 h-3.5" /> +250 788 628 417
            </a>
            <Link href="/track-order" className="flex items-center gap-1.5 hover:text-white transition-colors">
              <PackageSearch className="w-3.5 h-3.5" /> Track order
            </Link>
            <label className="flex items-center gap-1.5">
              <span className="sr-only">Language</span>
              <span>{LANG_OPTIONS.find((l) => l.code === language)?.flag}</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="bg-transparent text-slate-300 hover:text-white focus:outline-none cursor-pointer"
              >
                {LANG_OPTIONS.map((o) => (
                  <option key={o.code} value={o.code} className="text-slate-900">{o.label}</option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      {/* ── Main header (sticky) ────────────────────────────────────── */}
      <header
        className={cn(
          "sticky top-0 z-50 bg-white/95 dark:bg-[#0A1020]/95 backdrop-blur-xl transition-shadow duration-300",
          scrolled ? "shadow-[0_6px_24px_-12px_rgba(11,18,32,0.25)]" : "border-b border-slate-100 dark:border-slate-800/80"
        )}
      >
        <div className="container-base">
          <div className="flex items-center gap-4 lg:gap-8 h-[68px]">
            {/* Mobile menu toggle */}
            <button
              className="md:hidden -ml-2 p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Open menu"
            >
              {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>

            <Link href="/" aria-label="Boutique Byashara — home" className="flex-shrink-0">
              <BrandLogo uid="nav-logo" markClassName="w-10 h-10" />
            </Link>

            {/* Desktop search */}
            <div className="hidden md:flex flex-1 max-w-2xl">{searchForm()}</div>

            {/* Actions */}
            <div className="flex items-center gap-1 ml-auto">
              <button
                onClick={() => setMobileSearch((v) => !v)}
                className="md:hidden p-2.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Search"
              >
                <Search className="w-5 h-5" />
              </button>

              {mounted && (
                <button
                  onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
                  className="p-2.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  aria-label="Toggle dark mode"
                >
                  {resolvedTheme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                </button>
              )}

              <button
                onClick={openCart}
                className="relative flex items-center gap-2.5 pl-2.5 pr-2.5 sm:pr-4 py-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Open cart"
              >
                <span className="relative">
                  <ShoppingCart className="w-[22px] h-[22px]" />
                  <AnimatePresence>
                    {itemCount > 0 && (
                      <motion.span
                        key="badge"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                        className="absolute -top-2 -right-2.5 bg-[#FF6B00] text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 ring-2 ring-white dark:ring-[#0A1020]"
                      >
                        {itemCount > 99 ? "99+" : itemCount}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
                <span className="hidden sm:flex flex-col items-start leading-tight">
                  <span className="text-[11px] text-slate-400">My cart</span>
                  <span className="text-sm font-bold">{mounted ? itemCount : 0} {itemCount === 1 ? "item" : "items"}</span>
                </span>
              </button>
            </div>
          </div>

          {/* Mobile search row */}
          <AnimatePresence>
            {mobileSearch && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="md:hidden overflow-hidden"
              >
                <div className="pb-3">{searchForm(true)}</div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Category strip (desktop) */}
        <nav className="hidden md:block border-t border-slate-100 dark:border-slate-800/80">
          <div className="container-base flex items-center gap-1 h-11 overflow-x-auto no-scrollbar">
            <Link
              href="/products"
              className="flex items-center gap-2 pl-3 pr-4 h-8 rounded-lg bg-[#1F5EFF] text-white text-[13px] font-semibold mr-2 flex-shrink-0 hover:bg-[#0F46D9] transition-colors"
            >
              <LayoutGrid className="w-4 h-4" /> All categories
            </Link>
            {navLinks.slice(0, 1).map((l) => (
              <NavItem key={l.href} href={l.href} active={pathname === l.href}>{l.label}</NavItem>
            ))}
            {categories.map((c) => (
              <NavItem key={c.id} href={`/products?category=${c.slug}`}>{c.name}</NavItem>
            ))}
            <Link
              href="/products?sort=price_asc"
              className="ml-auto flex items-center gap-1.5 px-3 h-8 rounded-lg text-[13px] font-bold text-[#FF6B00] hover:bg-orange-50 dark:hover:bg-orange-500/10 flex-shrink-0 transition-colors"
            >
              <Flame className="w-4 h-4" /> Hot deals
            </Link>
          </div>
        </nav>
      </header>

      {/* ── Mobile drawer ───────────────────────────────────────────── */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              key="overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
              className="md:hidden fixed inset-0 z-[60] bg-slate-950/50 backdrop-blur-sm"
            />
            <motion.aside
              key="drawer"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="md:hidden fixed inset-y-0 left-0 z-[61] w-[85%] max-w-sm bg-white dark:bg-[#0A1020] shadow-2xl flex flex-col"
            >
              <div className="flex items-center justify-between px-5 h-[68px] border-b border-slate-100 dark:border-slate-800">
                <BrandLogo uid="drawer-logo" markClassName="w-9 h-9" />
                <button onClick={() => setMenuOpen(false)} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Close menu">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-6">
                <div className="space-y-1">
                  {navLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={cn(
                        "flex items-center justify-between px-4 py-3 rounded-xl text-[15px] font-semibold transition-colors",
                        pathname === link.href
                          ? "bg-[#1F5EFF]/10 text-[#1F5EFF]"
                          : "text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      )}
                    >
                      {link.label}
                      <ChevronRight className="w-4 h-4 opacity-40" />
                    </Link>
                  ))}
                </div>
                {categories.length > 0 && (
                  <div>
                    <p className="px-4 mb-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">Categories</p>
                    <div className="grid grid-cols-2 gap-2">
                      {categories.map((c) => (
                        <Link
                          key={c.id}
                          href={`/products?category=${c.slug}`}
                          className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-sm font-medium text-slate-700 dark:text-slate-200"
                        >
                          <span>{c.emoji ?? "📦"}</span> <span className="truncate">{c.name}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
                <div>
                  <p className="px-4 mb-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">Language</p>
                  <div className="flex gap-2">
                    {LANG_OPTIONS.map((opt) => (
                      <button
                        key={opt.code}
                        onClick={() => setLanguage(opt.code)}
                        className={cn(
                          "flex-1 flex items-center justify-center gap-1 py-2 rounded-xl text-sm border transition-colors",
                          language === opt.code
                            ? "border-[#1F5EFF] text-[#1F5EFF] bg-[#1F5EFF]/5 font-semibold"
                            : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                        )}
                      >
                        {opt.flag} {opt.code.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <a
                href="tel:+250788628417"
                className="m-4 flex items-center justify-center gap-2 py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-semibold"
              >
                <Phone className="w-4 h-4" /> Call +250 788 628 417
              </a>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <CartDrawer />
    </>
  );
}

function NavItem({ href, active, children }: { href: string; active?: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        "px-3 h-8 flex items-center rounded-lg text-[13px] font-medium whitespace-nowrap flex-shrink-0 transition-colors",
        active
          ? "text-[#1F5EFF] bg-[#1F5EFF]/10"
          : "text-slate-600 dark:text-slate-300 hover:text-[#1F5EFF] hover:bg-[#1F5EFF]/5"
      )}
    >
      {children}
    </Link>
  );
}
