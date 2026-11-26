"use client";
import Link from "next/link";
import { MapPin, Phone, Mail, Facebook, Instagram, Twitter, Youtube, Headset, ArrowRight, Lock } from "lucide-react";
import { useLanguageStore } from "@/store/language";
import { BrandLogo } from "@/components/brand/BrandLogo";

const PAYMENTS = [
  { label: "MTN MoMo", className: "bg-[#FFCC00] text-black" },
  { label: "Airtel Money", className: "bg-[#E30613] text-white" },
  { label: "VISA", className: "bg-[#1A1F71] text-white italic tracking-tight" },
  { label: "Mastercard", className: "bg-white text-slate-800" },
  { label: "Afripay", className: "bg-[#00A859] text-white" },
];

export default function Footer({ contactEmail }: { contactEmail: string }) {
  const { t } = useLanguageStore();
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#0B1220] text-slate-400">
      {/* Help CTA band */}
      <div className="container-base pt-14">
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-r from-[#1F5EFF] to-[#5B3BFF] px-6 py-8 sm:px-10 sm:py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="absolute inset-0 bg-grid opacity-30" aria-hidden />
          <div className="relative flex items-center gap-4">
            <span className="hidden sm:flex w-14 h-14 rounded-2xl bg-white/15 items-center justify-center flex-shrink-0">
              <Headset className="w-7 h-7 text-white" />
            </span>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">Need help choosing the right device?</h2>
              <p className="text-white/80 text-sm mt-1">Our team will guide you to the best phone, laptop or accessory for your budget.</p>
            </div>
          </div>
          <div className="relative flex flex-wrap gap-3">
            <a href="tel:+250788628417" className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white text-[#1F5EFF] text-sm font-bold hover:gap-3 transition-all">
              <Phone className="w-4 h-4" /> Call us now
            </a>
            <a href={`mailto:${contactEmail}`} className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white/10 border border-white/25 text-white text-sm font-semibold hover:bg-white/20 transition-colors">
              <Mail className="w-4 h-4" /> Email us
            </a>
          </div>
        </div>
      </div>

      <div className="container-base py-14">
        <div className="grid grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand */}
          <div className="col-span-2 lg:col-span-4">
            <BrandLogo uid="footer-logo" tone="light" markClassName="w-11 h-11" />
            <p className="text-sm leading-relaxed mt-5 max-w-xs">{t.footer.tagline}</p>
            <div className="flex gap-2.5 mt-6">
              {[
                { Icon: Facebook, label: "Facebook" },
                { Icon: Instagram, label: "Instagram" },
                { Icon: Twitter, label: "X / Twitter" },
                { Icon: Youtube, label: "YouTube" },
              ].map(({ Icon, label }) => (
                <a
                  key={label}
                  href="#"
                  aria-label={label}
                  className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 hover:bg-[#1F5EFF] hover:border-[#1F5EFF] text-slate-300 hover:text-white flex items-center justify-center transition-colors"
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Shop */}
          <div className="lg:col-span-2">
            <h3 className="text-white font-display font-bold mb-4">Shop</h3>
            <ul className="space-y-3 text-sm">
              {[
                { label: t.nav.home, href: "/" },
                { label: "All products", href: "/products" },
                { label: "Smartphones", href: "/products?category=smartphones" },
                { label: "Laptops", href: "/products?category=laptops" },
                { label: "Hot deals", href: "/products?sort=price_asc" },
              ].map((l) => (
                <li key={l.href}><Link href={l.href} className="hover:text-white transition-colors">{l.label}</Link></li>
              ))}
            </ul>
          </div>

          {/* Help */}
          <div className="lg:col-span-2">
            <h3 className="text-white font-display font-bold mb-4">Customer care</h3>
            <ul className="space-y-3 text-sm">
              {[
                { label: "Track your order", href: "/track-order" },
                { label: t.nav.cart, href: "/cart" },
                { label: t.checkout.title, href: "/checkout" },
                { label: t.footer.privacyPolicy, href: "/privacy-policy" },
                { label: t.footer.termsOfService, href: "/terms-of-service" },
              ].map((l) => (
                <li key={l.href}><Link href={l.href} className="hover:text-white transition-colors">{l.label}</Link></li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="col-span-2 lg:col-span-4">
            <h3 className="text-white font-display font-bold mb-4">{t.footer.contact}</h3>
            <ul className="space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-[#1F5EFF]/15 flex items-center justify-center flex-shrink-0"><MapPin className="w-4 h-4 text-[#6B9BFF]" /></span>
                <div>
                  <p className="text-white font-semibold">Head office: Nyabugogo, Kigali</p>
                  <p>KN 4 Ave, Kigali, Rwanda</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-[#FF6B00]/15 flex items-center justify-center flex-shrink-0"><MapPin className="w-4 h-4 text-[#FFB020]" /></span>
                <div>
                  <p className="text-white font-semibold">Rubavu branch</p>
                  <p>Mahoko, Rubavu, Western Province</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-emerald-500/15 flex items-center justify-center flex-shrink-0"><Phone className="w-4 h-4 text-emerald-400" /></span>
                <div>
                  <a href="tel:+250788628417" className="block text-white font-semibold hover:text-[#6B9BFF]">+250 788 628 417</a>
                </div>
              </li>
              <li className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-violet-500/15 flex items-center justify-center flex-shrink-0"><Mail className="w-4 h-4 text-violet-300" /></span>
                <a href={`mailto:${contactEmail}`} className="hover:text-white break-all">{contactEmail}</a>
              </li>
            </ul>
          </div>
        </div>

        {/* Payments + seal */}
        <div className="mt-12 pt-8 border-t border-white/10 flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <span className="text-xs font-semibold uppercase tracking-widest text-slate-500">We accept</span>
            <div className="flex flex-wrap justify-center gap-2">
              {PAYMENTS.map((p) => (
                <span key={p.label} className={`h-8 px-3 rounded-md flex items-center text-xs font-black ${p.className}`}>{p.label}</span>
              ))}
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/dbi-ecommerce-trust-seal.png" alt="DBI Rwanda E-Commerce Trust Seal" width={64} height={64} className="opacity-90 hover:opacity-100 transition-opacity" />
        </div>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {year} Boutique Byashara. {t.footer.rights}</p>
          <div className="flex items-center gap-5">
            <Link href="/privacy-policy" className="hover:text-white transition-colors">{t.footer.privacyPolicy}</Link>
            <Link href="/terms-of-service" className="hover:text-white transition-colors">{t.footer.termsOfService}</Link>
            <Link href="/admin" className="inline-flex items-center gap-1 hover:text-white transition-colors">
              <Lock className="w-3 h-3" /> Staff login <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
