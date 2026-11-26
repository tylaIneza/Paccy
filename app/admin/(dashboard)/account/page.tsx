"use client";
import { useCallback, useEffect, useState } from "react";
import {
  Mail, Phone, Lock, Eye, EyeOff, ShieldCheck, CheckCircle2, AlertCircle,
  Loader2, Smartphone, Trash2, KeyRound, Clock,
} from "lucide-react";
import { signOut } from "next-auth/react";
import { cn } from "@/lib/utils";

interface Account {
  name: string;
  email: string;
  role: string;
  phone: string | null;
  phoneVerified: boolean;
  hasPassword: boolean;
  passwordChangedAt: string | null;
  lastLoginAt: string | null;
}

function formatPhone(e164: string) {
  const m = e164.match(/^\+250(\d{3})(\d{3})(\d{3})$/);
  return m ? `+250 ${m[1]} ${m[2]} ${m[3]}` : e164;
}

function fmtDate(iso: string | null) {
  return iso ? new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "Never";
}

export default function AccountPage() {
  const [account, setAccount] = useState<Account | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/account").then((r) => r.json()).catch(() => null);
    if (res?.success) setAccount(res.data);
  }, []);
  useEffect(() => { load(); }, [load]);

  if (!account) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  const initials = account.name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">My account</h1>
        <p className="text-sm text-slate-500">Manage how you sign in to the Boutique Byashara admin.</p>
      </div>

      {/* Profile */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#1F5EFF] to-[#6D28D9] p-6 text-white">
        <div className="absolute inset-0 bg-grid opacity-30" aria-hidden />
        <div className="relative flex flex-wrap items-center gap-5">
          <span className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center text-xl font-black">{initials}</span>
          <div className="flex-1 min-w-0">
            <p className="text-xl font-extrabold">{account.name}</p>
            <p className="text-white/80 text-sm">{account.email}</p>
            <span className="mt-2 inline-block px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-bold uppercase tracking-wider">
              {account.role.replace("_", " ")}
            </span>
          </div>
          <div className="text-sm text-white/80 flex items-center gap-2">
            <Clock className="w-4 h-4" /> Last sign-in: {fmtDate(account.lastLoginAt)}
          </div>
        </div>
      </section>

      {/* Sign-in methods overview */}
      <section className="grid sm:grid-cols-2 gap-4">
        <MethodCard icon={Mail} title="Email" value={account.email} ok label="Verified" />
        <MethodCard
          icon={Phone}
          title="Phone"
          value={account.phone ? formatPhone(account.phone) : "Not added"}
          ok={account.phoneVerified}
          label={account.phoneVerified ? "Verified" : "Not verified"}
        />
      </section>

      <PasswordCard hasPassword={account.hasPassword} changedAt={account.passwordChangedAt} />
      <PhoneCard phone={account.phone} verified={account.phoneVerified} onChanged={load} />
    </div>
  );
}

function MethodCard({ icon: Icon, title, value, ok, label }: { icon: React.ElementType; title: string; value: string; ok: boolean; label: string }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5 flex items-center gap-4">
      <span className="w-11 h-11 rounded-xl bg-[#1F5EFF]/10 flex items-center justify-center flex-shrink-0">
        <Icon className="w-5 h-5 text-[#1F5EFF]" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-500">{title} sign-in</p>
        <p className="font-semibold text-slate-900 dark:text-white truncate">{value}</p>
      </div>
      <span
        className={cn(
          "inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold",
          ok ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400" : "bg-slate-100 text-slate-500 dark:bg-slate-800"
        )}
      >
        {ok ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />} {label}
      </span>
    </div>
  );
}

function Card({ icon: Icon, title, subtitle, children }: { icon: React.ElementType; title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6">
      <div className="flex items-start gap-3 mb-6">
        <span className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center flex-shrink-0">
          <Icon className="w-5 h-5 text-slate-600 dark:text-slate-300" />
        </span>
        <div>
          <h2 className="font-bold text-slate-900 dark:text-white">{title}</h2>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function Msg({ tone, children }: { tone: "error" | "success"; children: React.ReactNode }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 p-3 rounded-xl border text-sm",
        tone === "error"
          ? "bg-red-50 border-red-200 text-red-700 dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-300"
          : "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-300"
      )}
    >
      {tone === "error" ? <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /> : <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />}
      <span>{children}</span>
    </div>
  );
}

const inputCls =
  "w-full h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1F5EFF] focus:ring-4 focus:ring-[#1F5EFF]/15 transition";
const btnCls =
  "btn-brand inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl text-white text-sm font-semibold disabled:opacity-60";

function PasswordCard({ hasPassword, changedAt }: { hasPassword: boolean; changedAt: string | null }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (next.length < 8 || !/[A-Za-z]/.test(next) || !/\d/.test(next)) {
      return setMsg({ tone: "error", text: "Use at least 8 characters with a letter and a number." });
    }
    if (next !== confirm) return setMsg({ tone: "error", text: "The new passwords don't match." });
    setLoading(true);
    const res = await fetch("/api/account/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: current || undefined, newPassword: next }),
    }).then((r) => r.json()).catch(() => null);
    setLoading(false);
    if (res?.success) {
      // A password change ends every session, including this one, so sign out cleanly.
      setMsg({ tone: "success", text: "Password updated. Signing you out so you can sign in with your new password…" });
      setCurrent(""); setNext(""); setConfirm("");
      setTimeout(() => signOut({ callbackUrl: "/admin/login?reason=password-changed" }), 1800);
    } else {
      setMsg({ tone: "error", text: res?.error ?? "Could not update the password." });
    }
  }

  return (
    <Card
      icon={KeyRound}
      title={hasPassword ? "Change password" : "Set a password"}
      subtitle={hasPassword ? `Last changed: ${fmtDate(changedAt)}` : "You don't have a password yet. Create one to sign in."}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {msg && <Msg tone={msg.tone}>{msg.text}</Msg>}
        {hasPassword && (
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">Current password</label>
            <input type={show ? "text" : "password"} autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} className={inputCls} />
          </div>
        )}
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">New password</label>
            <input type={show ? "text" : "password"} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} placeholder="8+ characters, with a number" className={inputCls} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">Confirm new password</label>
            <input type={show ? "text" : "password"} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputCls} />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={() => setShow((s) => !s)} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-white">
            {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />} {show ? "Hide" : "Show"} passwords
          </button>
          <button type="submit" disabled={loading} className={btnCls}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
            {hasPassword ? "Update password" : "Save password"}
          </button>
        </div>
      </form>
    </Card>
  );
}

function PhoneCard({ phone, verified, onChanged }: { phone: string | null; verified: boolean; onChanged: () => void }) {
  const [step, setStep] = useState<"idle" | "enter" | "code">("idle");
  const [input, setInput] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    setMsg(null);
    setLoading(true);
    const res = await fetch("/api/account/phone", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: input }),
    }).then((r) => r.json()).catch(() => null);
    setLoading(false);
    if (res?.success) {
      setStep("code");
      setCode("");
      setMsg({ tone: "success", text: `${res.message}. Enter it below.` });
    } else {
      setMsg({ tone: "error", text: res?.error ?? "Could not send the code." });
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (!/^\d{6}$/.test(code)) return setMsg({ tone: "error", text: "Enter the 6-digit code from the SMS." });
    setLoading(true);
    const res = await fetch("/api/account/phone", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    }).then((r) => r.json()).catch(() => null);
    setLoading(false);
    if (res?.success) {
      setStep("idle");
      setMsg({ tone: "success", text: res.message });
      onChanged();
    } else {
      setMsg({ tone: "error", text: res?.error ?? "Could not verify the code." });
    }
  }

  async function remove() {
    if (!window.confirm("Remove this phone number? You won't be able to sign in with it anymore.")) return;
    setLoading(true);
    await fetch("/api/account/phone", { method: "DELETE" });
    setLoading(false);
    setMsg({ tone: "success", text: "Phone number removed." });
    onChanged();
  }

  return (
    <Card
      icon={Smartphone}
      title="Phone number"
      subtitle="Verify your phone by SMS to sign in with your phone number and password."
    >
      <div className="space-y-4">
        {msg && <Msg tone={msg.tone}>{msg.text}</Msg>}

        {step === "idle" && (
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-slate-400" />
              {phone ? (
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{formatPhone(phone)}</p>
                  <p className={cn("text-xs font-medium flex items-center gap-1", verified ? "text-emerald-600" : "text-amber-600")}>
                    {verified ? <><ShieldCheck className="w-3.5 h-3.5" /> Verified · can be used to sign in</> : "Not verified"}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-slate-500">No phone number on your account yet.</p>
              )}
            </div>
            <div className="flex gap-2">
              {phone && (
                <button onClick={remove} disabled={loading} className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-red-600 hover:border-red-300 transition-colors">
                  <Trash2 className="w-4 h-4" /> Remove
                </button>
              )}
              <button onClick={() => { setStep("enter"); setInput(phone ?? ""); setMsg(null); }} className={btnCls}>
                {phone ? "Change number" : "Add phone number"}
              </button>
            </div>
          </div>
        )}

        {step === "enter" && (
          <form onSubmit={sendCode} className="space-y-3" noValidate>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">Phone number</label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                autoFocus
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="0788 123 456"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className={inputCls}
              />
              <button type="submit" disabled={loading} className={cn(btnCls, "flex-shrink-0")}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null} Send SMS code
              </button>
            </div>
            <p className="text-xs text-slate-500">Rwandan numbers (MTN or Airtel) or any international number starting with +.</p>
            <button type="button" onClick={() => setStep("idle")} className="text-sm text-slate-500 hover:text-slate-800 dark:hover:text-white">Cancel</button>
          </form>
        )}

        {step === "code" && (
          <form onSubmit={verify} className="space-y-3" noValidate>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">6-digit code</label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                autoFocus
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="••••••"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className={cn(inputCls, "text-center text-lg font-bold tracking-[0.5em]")}
              />
              <button type="submit" disabled={loading} className={cn(btnCls, "flex-shrink-0")}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />} Verify
              </button>
            </div>
            <div className="flex gap-4 text-sm">
              <button type="button" onClick={() => sendCode()} disabled={loading} className="font-semibold text-[#1F5EFF] hover:underline">Resend code</button>
              <button type="button" onClick={() => setStep("enter")} className="text-slate-500 hover:text-slate-800 dark:hover:text-white">Change number</button>
            </div>
          </form>
        )}
      </div>
    </Card>
  );
}
