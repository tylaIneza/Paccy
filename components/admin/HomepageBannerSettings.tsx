"use client";
import { useEffect, useMemo, useState } from "react";
import { LayoutTemplate, Save, RotateCcw, Eye, EyeOff, AlertCircle, CheckCircle2, Loader2, Sparkles, Star, Ban } from "lucide-react";
import HeroClient from "@/components/store/HeroClient";
import {
  HERO_KEYS, HERO_LABELS, DEFAULT_HERO, DEFAULT_POINTS, LIMITS, isValidLink, parseHeroSettings,
  type SpotlightMode, type SpotlightPrice,
} from "@/lib/homepage";
import { formatCurrency, cn } from "@/lib/utils";
import type { Product } from "@/types";

type Form = {
  enabled: boolean;
  title: string; titleAccent: string;
  point1: string; point2: string; point3: string;
  ctaLabel: string; ctaLink: string; cta2Label: string; cta2Link: string;
  spotlightMode: SpotlightMode; spotlightProductId: string; spotlightPrice: SpotlightPrice;
};

const DEFAULT_FORM: Form = {
  enabled: true, title: "", titleAccent: "",
  point1: DEFAULT_POINTS[0], point2: DEFAULT_POINTS[1], point3: DEFAULT_POINTS[2],
  ctaLabel: "", ctaLink: DEFAULT_HERO.ctaLink, cta2Label: "", cta2Link: DEFAULT_HERO.cta2Link,
  spotlightMode: "auto", spotlightProductId: "", spotlightPrice: "single",
};

const FORM_TO_KEY: Record<keyof Form, string> = {
  enabled: HERO_KEYS.enabled, title: HERO_KEYS.title, titleAccent: HERO_KEYS.titleAccent,
  point1: HERO_KEYS.point1, point2: HERO_KEYS.point2, point3: HERO_KEYS.point3,
  ctaLabel: HERO_KEYS.ctaLabel, ctaLink: HERO_KEYS.ctaLink, cta2Label: HERO_KEYS.cta2Label, cta2Link: HERO_KEYS.cta2Link,
  spotlightMode: HERO_KEYS.spotlightMode, spotlightProductId: HERO_KEYS.spotlightProductId, spotlightPrice: HERO_KEYS.spotlightPrice,
};

const inputCls =
  "w-full h-10 rounded-xl border bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1F5EFF]/40 transition";

function Field({
  label, hint, value, onChange, max, placeholder, error,
}: { label: string; hint?: string; value: string; onChange: (v: string) => void; max: number; placeholder?: string; error?: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</label>
        <span className={cn("text-[11px]", value.length > max ? "text-red-500" : "text-slate-400")}>{value.length}/{max}</span>
      </div>
      <input
        value={value}
        maxLength={max}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={cn(inputCls, error ? "border-red-400" : "border-slate-200 dark:border-slate-700")}
      />
      {error ? <p className="text-xs text-red-500 mt-1">{error}</p> : hint ? <p className="text-[11px] text-slate-400 mt-1">{hint}</p> : null}
    </div>
  );
}

export default function HomepageBannerSettings() {
  const [form, setForm] = useState<Form>(DEFAULT_FORM);
  const [saved, setSaved] = useState<Form>(DEFAULT_FORM);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/settings").then((r) => r.json()).catch(() => null),
      fetch("/api/products?status=ACTIVE&pageSize=50").then((r) => r.json()).catch(() => null),
    ]).then(([settings, prods]) => {
      const raw: Record<string, string> = {};
      if (settings?.success) for (const s of settings.data as { key: string; value: string }[]) raw[s.key] = s.value;
      const h = parseHeroSettings(raw);
      const f: Form = {
        enabled: h.enabled, title: h.title, titleAccent: h.titleAccent,
        point1: h.points[0], point2: h.points[1], point3: h.points[2],
        ctaLabel: h.ctaLabel, ctaLink: raw[HERO_KEYS.ctaLink] ?? h.ctaLink,
        cta2Label: h.cta2Label, cta2Link: raw[HERO_KEYS.cta2Link] ?? h.cta2Link,
        spotlightMode: h.spotlightMode, spotlightProductId: h.spotlightProductId, spotlightPrice: h.spotlightPrice,
      };
      setForm(f);
      setSaved(f);
      if (prods?.success) setProducts(prods.data);
    }).finally(() => setLoading(false));
  }, []);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setForm((p) => ({ ...p, [k]: v })); setMsg(null); };
  const dirty = JSON.stringify(form) !== JSON.stringify(saved);

  const linkErrors = {
    ctaLink: isValidLink(form.ctaLink) ? undefined : "Use a store link starting with / (e.g. /products) or a full https:// address",
    cta2Link: isValidLink(form.cta2Link) ? undefined : "Use a store link starting with / (e.g. /products) or a full https:// address",
  };
  const chosenMissing = form.spotlightMode === "product" && !products.some((p) => p.id === form.spotlightProductId);
  const canSave = dirty && !linkErrors.ctaLink && !linkErrors.cta2Link && !(form.spotlightMode === "product" && !form.spotlightProductId);

  // Live preview — same component the store uses
  const previewSettings = useMemo(
    () =>
      parseHeroSettings({
        [HERO_KEYS.enabled]: String(form.enabled),
        [HERO_KEYS.title]: form.title, [HERO_KEYS.titleAccent]: form.titleAccent,
        [HERO_KEYS.point1]: form.point1, [HERO_KEYS.point2]: form.point2, [HERO_KEYS.point3]: form.point3,
        [HERO_KEYS.ctaLabel]: form.ctaLabel, [HERO_KEYS.ctaLink]: form.ctaLink,
        [HERO_KEYS.cta2Label]: form.cta2Label, [HERO_KEYS.cta2Link]: form.cta2Link,
        [HERO_KEYS.spotlightMode]: form.spotlightMode, [HERO_KEYS.spotlightProductId]: form.spotlightProductId,
        [HERO_KEYS.spotlightPrice]: form.spotlightPrice,
      }),
    [form]
  );
  const autoPick = useMemo(() => {
    const featured = products.filter((p) => p.featured);
    const pool = featured.length ? featured : products;
    return [...pool].sort((a, b) => b.trendingScore - a.trendingScore || b.basePrice - a.basePrice)[0] ?? null;
  }, [products]);
  const previewProduct =
    form.spotlightMode === "off" ? null
      : form.spotlightMode === "product" ? products.find((p) => p.id === form.spotlightProductId) ?? autoPick
        : autoPick;

  async function save() {
    setSaving(true);
    setMsg(null);
    const payload = (Object.keys(FORM_TO_KEY) as (keyof Form)[]).map((k) => {
      const key = FORM_TO_KEY[k];
      return { key, value: String(form[k]).trim(), label: HERO_LABELS[key as keyof typeof HERO_LABELS], group: "homepage", type: "text" };
    });
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings: payload }),
    }).then((r) => r.json()).catch(() => null);
    setSaving(false);
    if (res?.success) {
      setSaved(form);
      setMsg({ tone: "ok", text: "Saved. The homepage banner is updated for all visitors." });
    } else {
      setMsg({ tone: "error", text: res?.error ?? "Could not save. Please try again." });
    }
  }

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 flex items-center gap-2 text-slate-400 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading homepage banner…
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <LayoutTemplate className="w-5 h-5 text-[#1F5EFF]" />
          <div>
            <h2 className="font-bold text-slate-900 dark:text-white">Homepage banner</h2>
            <p className="text-xs text-slate-500">The blue banner at the top of the homepage.</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => { setForm({ ...DEFAULT_FORM, spotlightProductId: form.spotlightProductId }); setMsg(null); }}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset to default
          </button>
          <button
            type="button"
            onClick={save}
            disabled={!canSave || saving}
            className="btn-brand inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-white text-xs font-semibold disabled:opacity-50 disabled:shadow-none"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            {dirty ? "Save banner" : "Saved"}
          </button>
        </div>
      </div>

      {msg && (
        <div className={cn("flex items-center gap-2 p-3 rounded-xl text-sm border",
          msg.tone === "ok" ? "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-300"
            : "bg-red-50 border-red-200 text-red-700 dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-300")}>
          {msg.tone === "ok" ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />} {msg.text}
        </div>
      )}

      {/* Visibility */}
      <label className="flex items-center gap-3 cursor-pointer select-none">
        <button
          type="button"
          role="switch"
          aria-checked={form.enabled}
          onClick={() => set("enabled", !form.enabled)}
          className={cn("w-11 h-6 rounded-full transition-colors relative flex-shrink-0", form.enabled ? "bg-[#1F5EFF]" : "bg-slate-200 dark:bg-slate-700")}
        >
          <span className={cn("absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform", form.enabled && "translate-x-5")} />
        </button>
        <span className="text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
          {form.enabled ? <><Eye className="w-4 h-4" /> Banner is shown on the homepage</> : <><EyeOff className="w-4 h-4" /> Banner is hidden. Products start at the top</>}
        </span>
      </label>

      <div className={cn("grid lg:grid-cols-2 gap-6", !form.enabled && "opacity-50")}>
        {/* Text */}
        <div className="space-y-4">
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Text</p>
          <Field label="Headline" value={form.title} onChange={(v) => set("title", v)} max={LIMITS.title}
            placeholder="Genuine electronics," hint="Leave empty to use the default (translated into French & Kinyarwanda)." />
          <Field label="Highlighted words (shown in orange)" value={form.titleAccent} onChange={(v) => set("titleAccent", v)} max={LIMITS.titleAccent}
            placeholder="unbeatable prices." />
          <div className="grid gap-3">
            <Field label="Point 1" value={form.point1} onChange={(v) => set("point1", v)} max={LIMITS.point} placeholder="(hidden)" />
            <Field label="Point 2" value={form.point2} onChange={(v) => set("point2", v)} max={LIMITS.point} placeholder="(hidden)" />
            <Field label="Point 3" value={form.point3} onChange={(v) => set("point3", v)} max={LIMITS.point} placeholder="(hidden)" />
          </div>
          <p className="text-[11px] text-slate-400 -mt-2">Empty a point to hide it. Point 3 is hidden on small phones.</p>
        </div>

        {/* Buttons */}
        <div className="space-y-4">
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Buttons</p>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Main button text" value={form.ctaLabel} onChange={(v) => set("ctaLabel", v)} max={LIMITS.label} placeholder="Shop Now" />
            <Field label="Main button link" value={form.ctaLink} onChange={(v) => set("ctaLink", v)} max={LIMITS.link} placeholder="/products" error={linkErrors.ctaLink} />
            <Field label="Second button text" value={form.cta2Label} onChange={(v) => set("cta2Label", v)} max={LIMITS.label} placeholder="Best Deals" />
            <Field label="Second button link" value={form.cta2Link} onChange={(v) => set("cta2Link", v)} max={LIMITS.link} placeholder="/products?sort=price_asc" error={linkErrors.cta2Link} />
          </div>
          <p className="text-[11px] text-slate-400 -mt-2">
            Examples: <code>/products</code> · <code>/products?category=smartphones</code> · <code>/products?sort=price_asc</code>
          </p>
        </div>
      </div>

      {/* Spotlight */}
      <div className={cn("space-y-3", !form.enabled && "opacity-50")}>
        <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Spotlight product (right side of the banner)</p>
        <div className="grid sm:grid-cols-3 gap-2">
          {([
            { v: "auto", Icon: Sparkles, title: "Automatic", desc: "Best-selling Featured product" },
            { v: "product", Icon: Star, title: "Choose a product", desc: "Always show the one you pick" },
            { v: "off", Icon: Ban, title: "Hide spotlight", desc: "Banner text only" },
          ] as const).map(({ v, Icon, title, desc }) => (
            <button
              key={v}
              type="button"
              onClick={() => set("spotlightMode", v)}
              className={cn("text-left p-3 rounded-xl border transition-colors",
                form.spotlightMode === v ? "border-[#1F5EFF] bg-[#1F5EFF]/5" : "border-slate-200 dark:border-slate-700 hover:border-slate-300")}
            >
              <span className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200"><Icon className="w-4 h-4 text-[#1F5EFF]" /> {title}</span>
              <span className="block text-xs text-slate-500 mt-0.5">{desc}</span>
            </button>
          ))}
        </div>

        {form.spotlightMode === "auto" && autoPick && (
          <p className="text-xs text-slate-500">Right now this shows <b>{autoPick.name}</b>. Tick &ldquo;Featured&rdquo; on products to control which ones can appear.</p>
        )}
        {form.spotlightMode === "product" && (
          <div>
            <select
              value={form.spotlightProductId}
              onChange={(e) => set("spotlightProductId", e.target.value)}
              className={cn(inputCls, "border-slate-200 dark:border-slate-700 max-w-md")}
            >
              <option value="">Select a product…</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name}: {formatCurrency(p.basePrice)}</option>)}
            </select>
            {chosenMissing && form.spotlightProductId && (
              <p className="text-xs text-amber-600 mt-1">That product is no longer on sale, so the banner falls back to automatic.</p>
            )}
          </div>
        )}
        {form.spotlightMode !== "off" && (
          <div className="flex flex-wrap gap-4 text-sm text-slate-700 dark:text-slate-300">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="radio" checked={form.spotlightPrice === "single"} onChange={() => set("spotlightPrice", "single")} className="accent-[#1F5EFF]" />
              Show the normal price for one item
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="radio" checked={form.spotlightPrice === "from"} onChange={() => set("spotlightPrice", "from")} className="accent-[#1F5EFF]" />
              Show the lowest bulk price as &ldquo;From …&rdquo;
            </label>
          </div>
        )}
      </div>

      {/* Preview */}
      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Live preview</p>
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 pb-4 bg-slate-50 dark:bg-slate-950 pointer-events-none select-none" aria-hidden>
          {form.enabled ? (
            <HeroClient spotlight={previewProduct} settings={previewSettings} />
          ) : (
            <p className="py-10 text-center text-sm text-slate-400">Banner hidden</p>
          )}
        </div>
      </div>
    </div>
  );
}
