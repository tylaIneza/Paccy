"use client";
import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mail, Phone, Lock, Eye, EyeOff, ArrowRight, ArrowLeft, AlertCircle, CheckCircle2,
  KeyRound, ShieldCheck, BarChart3, PackageCheck, Loader2, Store, UserCheck,
} from "lucide-react";
import { BrandLogo, BrandMark } from "@/components/brand/BrandLogo";
import { cn } from "@/lib/utils";

type View = "login" | "reset-request" | "reset-confirm" | "reset-done";

export default function AdminLoginPage() {
  return (
    <Suspense>
      <LoginScreen />
    </Suspense>
  );
}

function LoginScreen() {
  const [view, setView] = useState<View>("login");
  const [identifier, setIdentifier] = useState("");
  const [resetId, setResetId] = useState("");

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.05fr_1fr] bg-white dark:bg-[#060B18]">
      <BrandPanel />

      <main className="flex flex-col min-h-screen">
        <div className="flex items-center justify-between px-6 sm:px-10 h-20">
          <span className="lg:hidden"><BrandLogo uid="login-mobile-logo" markClassName="w-10 h-10" /></span>
          <Link
            href="/"
            className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-[#1F5EFF] transition-colors"
          >
            <Store className="w-4 h-4" /> Back to store
          </Link>
        </div>

        <div className="flex-1 flex items-center justify-center px-6 sm:px-10 pb-16">
          <div className="w-full max-w-[400px] animate-fade-up">
            {view === "login" && (
              <LoginForm
                identifier={identifier}
                setIdentifier={setIdentifier}
                onForgot={() => { setResetId(identifier); setView("reset-request"); }}
              />
            )}
            {view === "reset-request" && (
              <ResetRequest
                identifier={resetId}
                setIdentifier={setResetId}
                onBack={() => setView("login")}
                onSent={() => setView("reset-confirm")}
              />
            )}
            {view === "reset-confirm" && (
              <ResetConfirm
                identifier={resetId}
                onBack={() => setView("reset-request")}
                onDone={() => { setIdentifier(resetId); setView("reset-done"); }}
              />
            )}
            {view === "reset-done" && <ResetDone onContinue={() => setView("login")} />}
          </div>
        </div>

        <p className="px-6 pb-6 text-center text-xs text-slate-400">
          Protected staff area · Boutique Byashara © {new Date().getFullYear()}
        </p>
      </main>
    </div>
  );
}

/* ─────────────────────────────── Brand panel ─────────────────────────────── */

function BrandPanel() {
  return (
    <aside className="hidden lg:flex relative overflow-hidden flex-col justify-between p-12 xl:p-16 bg-gradient-to-br from-[#1F5EFF] via-[#3B4CFF] to-[#6D28D9] text-white">
      <div className="absolute inset-0 bg-grid opacity-40" aria-hidden />
      <div className="absolute -right-32 -top-32 w-[28rem] h-[28rem] rounded-full bg-white/10" aria-hidden />
      <div className="absolute -left-24 -bottom-40 w-[26rem] h-[26rem] rounded-full bg-[#FF6B00]/25 blur-3xl" aria-hidden />

      <BrandLogo uid="login-panel-logo" tone="light" markClassName="w-12 h-12" className="relative" />

      <div className="relative max-w-md">
        <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#FFC233]">Staff portal</p>
        <h2 className="mt-3 text-4xl xl:text-[2.75rem] font-extrabold leading-[1.1] tracking-tight">
          Run your store with confidence.
        </h2>
        <p className="mt-4 text-white/80 leading-relaxed">
          Orders, inventory, payments and customers, all in one secure place.
        </p>

        <ul className="mt-10 space-y-4">
          {[
            { Icon: PackageCheck, title: "Orders & delivery", desc: "Confirm, pack and dispatch in a few clicks." },
            { Icon: BarChart3, title: "Live analytics", desc: "See what sells and what's running low." },
            { Icon: ShieldCheck, title: "Secure access", desc: "Password login with verified email or phone." },
          ].map(({ Icon, title, desc }) => (
            <li key={title} className="flex items-start gap-4">
              <span className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center flex-shrink-0">
                <Icon className="w-5 h-5" />
              </span>
              <span>
                <span className="block font-semibold">{title}</span>
                <span className="block text-sm text-white/70">{desc}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative flex items-center gap-3 text-sm text-white/70">
        <BrandMark uid="login-panel-mark" className="w-7 h-7 opacity-90" />
        Genuine electronics · Kigali &amp; Rubavu
      </div>
    </aside>
  );
}

/* ─────────────────────────────── Shared UI ─────────────────────────────── */

function Heading({ icon: Icon, title, subtitle }: { icon?: React.ElementType; title: string; subtitle: string }) {
  return (
    <div className="mb-8">
      {Icon && (
        <span className="w-12 h-12 rounded-2xl bg-[#1F5EFF]/10 dark:bg-[#1F5EFF]/20 flex items-center justify-center mb-5">
          <Icon className="w-6 h-6 text-[#1F5EFF]" />
        </span>
      )}
      <h1 className="text-[1.75rem] font-extrabold tracking-tight text-slate-900 dark:text-white">{title}</h1>
      <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{subtitle}</p>
    </div>
  );
}

function Alert({ tone, children }: { tone: "error" | "success" | "info"; children: React.ReactNode }) {
  const styles = {
    error: "bg-red-50 border-red-200 text-red-700 dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-300",
    success: "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-300",
    info: "bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-500/10 dark:border-blue-500/30 dark:text-blue-300",
  }[tone];
  const Icon = tone === "success" ? CheckCircle2 : AlertCircle;
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("mb-5 flex items-start gap-2.5 p-3.5 rounded-xl border text-sm", styles)}>
      <Icon className="w-4 h-4 mt-0.5 flex-shrink-0" />
      <span>{children}</span>
    </div>
  );
}

function Field({
  label, icon: Icon, right, hint, error, ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: React.ReactNode; icon: React.ElementType; right?: React.ReactNode; hint?: React.ReactNode; error?: string;
}) {
  return (
    <div>
      <label htmlFor={props.id} className="block mb-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">{label}</label>
      <div className="relative">
        <Icon className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-slate-400 pointer-events-none" />
        <input
          {...props}
          aria-invalid={Boolean(error)}
          className={cn(
            "w-full h-12 pl-11 rounded-xl border bg-white dark:bg-slate-900 text-[15px] text-slate-900 dark:text-white placeholder:text-slate-400",
            "focus:outline-none focus:ring-4 transition",
            right ? "pr-12" : "pr-4",
            error
              ? "border-red-400 focus:border-red-500 focus:ring-red-500/15"
              : "border-slate-200 dark:border-slate-700 focus:border-[#1F5EFF] focus:ring-[#1F5EFF]/15"
          )}
        />
        {right && <div className="absolute right-2 top-1/2 -translate-y-1/2">{right}</div>}
      </div>
      {error ? (
        <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
}

function PasswordToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={shown ? "Hide password" : "Show password"}
      className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
    >
      {shown ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
    </button>
  );
}

function SubmitButton({ loading, children }: { loading: boolean; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="btn-brand group w-full h-12 rounded-xl text-white font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed transition-shadow"
    >
      {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : children}
    </button>
  );
}

function passwordIssues(pw: string): string[] {
  const issues: string[] = [];
  if (pw.length < 8) issues.push("at least 8 characters");
  if (!/[A-Za-z]/.test(pw)) issues.push("a letter");
  if (!/\d/.test(pw)) issues.push("a number");
  return issues;
}

function StrengthMeter({ password }: { password: string }) {
  if (!password) return null;
  const score = [
    password.length >= 8,
    /[A-Za-z]/.test(password) && /\d/.test(password),
    password.length >= 12,
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
  const labels = ["Too weak", "Weak", "Good", "Strong", "Very strong"];
  const colors = ["bg-slate-200", "bg-red-500", "bg-amber-500", "bg-emerald-500", "bg-emerald-600"];
  const issues = passwordIssues(password);
  return (
    <div className="mt-2">
      <div className="flex gap-1.5">
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors", i <= score ? colors[score] : "bg-slate-200 dark:bg-slate-700")} />
        ))}
      </div>
      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
        {labels[score]}{issues.length > 0 && ` · needs ${issues.join(", ")}`}
      </p>
    </div>
  );
}

function BackButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
    >
      <ArrowLeft className="w-4 h-4" /> {children}
    </button>
  );
}

/* ─────────────────────────────── Login ─────────────────────────────── */

function LoginForm({
  identifier, setIdentifier, onForgot,
}: { identifier: string; setIdentifier: (v: string) => void; onForgot: () => void }) {
  const router = useRouter();
  const params = useSearchParams();
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isPhone = useMemo(() => /^[+\d\s()-]+$/.test(identifier.trim()) && /\d/.test(identifier), [identifier]);
  const reason = params.get("reason");
  const notice =
    reason === "password-changed"
      ? "Your password was changed. Please sign in with your new password."
      : reason === "session-ended"
        ? "You've been signed out. Your account was changed or your session expired. Please sign in again."
        : "";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (identifier.trim().length < 3) return setError("Enter your email address or phone number.");
    if (!password) return setError("Enter your password.");

    setLoading(true);
    try {
      const res = await signIn("credentials", { identifier: identifier.trim(), password, redirect: false });
      if (res?.ok && !res.error) {
        sessionStorage.setItem("admin_tab_active", "1");
        const cb = params.get("callbackUrl");
        router.push(cb && cb.startsWith("/admin") && !cb.startsWith("/admin/login") ? cb : "/admin");
        router.refresh();
        return;
      }
      setError(
        res?.code === "locked"
          ? "Too many failed attempts. For your security this account is locked for 15 minutes."
          : "Incorrect email/phone or password. Please try again."
      );
      setPassword("");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Heading title="Welcome back 👋" subtitle="Sign in with your email or verified phone number and your password." />

      {error ? <Alert tone="error">{error}</Alert> : notice ? <Alert tone="info">{notice}</Alert> : null}

      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <Field
          id="identifier"
          label="Email or phone number"
          icon={isPhone ? Phone : Mail}
          type="text"
          inputMode={isPhone ? "tel" : "email"}
          autoComplete="username"
          autoFocus
          placeholder="you@example.com or 0788 123 456"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          hint={isPhone ? "Use the phone number you verified in My account." : undefined}
        />

        <div>
          <Field
            id="password"
            label="Password"
            icon={Lock}
            type={showPw ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            right={<PasswordToggle shown={showPw} onToggle={() => setShowPw((s) => !s)} />}
          />
          <div className="mt-2 text-right">
            <button type="button" onClick={onForgot} className="text-sm font-semibold text-[#1F5EFF] hover:underline">
              Forgot password?
            </button>
          </div>
        </div>

        <SubmitButton loading={loading}>
          Sign in <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </SubmitButton>
      </form>

      <div className="mt-8 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 flex items-start gap-3">
        <KeyRound className="w-5 h-5 text-[#FF6B00] flex-shrink-0 mt-0.5" />
        <p className="text-sm text-slate-600 dark:text-slate-300">
          <span className="font-semibold text-slate-900 dark:text-white">First time signing in?</span>{" "}
          <button type="button" onClick={onForgot} className="font-semibold text-[#1F5EFF] hover:underline">
            Set up your password
          </button>{" "}
          with a code from the store administrator.
        </p>
      </div>
    </>
  );
}

/* ─────────────────────────────── Reset: request ─────────────────────────────── */

function ResetRequest({
  identifier, setIdentifier, onBack, onSent,
}: { identifier: string; setIdentifier: (v: string) => void; onBack: () => void; onSent: () => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const isPhone = /^[+\d\s()-]+$/.test(identifier.trim()) && /\d/.test(identifier);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (identifier.trim().length < 3) return setError("Enter your email address or phone number.");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/password-reset/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim() }),
      });
      const data = await res.json();
      if (data.success) onSent();
      else setError(data.error ?? "Could not send the request.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <BackButton onClick={onBack}>Back to sign in</BackButton>
      <Heading
        icon={KeyRound}
        title="Forgot your password?"
        subtitle="Enter your email or verified phone number. We'll send a reset code to the store administrator, who will give it to you."
      />
      {error && <Alert tone="error">{error}</Alert>}
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <Field
          id="reset-identifier"
          label="Email or phone number"
          icon={isPhone ? Phone : Mail}
          type="text"
          inputMode={isPhone ? "tel" : "email"}
          autoComplete="username"
          autoFocus
          placeholder="you@example.com or 0788 123 456"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
        />
        <SubmitButton loading={loading}>
          Request reset code <ArrowRight className="w-4 h-4" />
        </SubmitButton>
      </form>
      <div className="mt-6 flex items-start gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
        <UserCheck className="w-5 h-5 text-[#1F5EFF] flex-shrink-0 mt-0.5" />
        <p className="text-sm text-slate-600 dark:text-slate-300">
          For your security, the administrator will confirm it&apos;s really you before sharing the code.
        </p>
      </div>
    </>
  );
}

/* ─────────────────────────────── Reset: confirm ─────────────────────────────── */

function ResetConfirm({ identifier, onBack, onDone }: { identifier: string; onBack: () => void; onDone: () => void }) {
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("Request sent. Contact the store administrator to get your 6-digit code. It's valid for 30 minutes.");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!/^\d{6}$/.test(code)) return setError("Enter the 6-digit code from the administrator.");
    const issues = passwordIssues(password);
    if (issues.length) return setError(`Your password needs ${issues.join(", ")}.`);
    if (password !== confirm) return setError("The two passwords don't match.");

    setLoading(true);
    try {
      const res = await fetch("/api/auth/password-reset/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim(), code, password }),
      });
      const data = await res.json();
      if (data.success) onDone();
      else setError(data.error ?? "Could not save the password.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    setError("");
    const res = await fetch("/api/auth/password-reset/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: identifier.trim() }),
    }).then((r) => r.json()).catch(() => null);
    if (res?.success) setInfo("A new code was sent to the administrator. Any earlier code no longer works.");
    else setError(res?.error ?? "Could not send a new request.");
  }

  return (
    <>
      <BackButton onClick={onBack}>Change email or phone</BackButton>
      <Heading icon={ShieldCheck} title="Create a new password" subtitle="Enter the code the administrator gave you, then choose a strong password." />
      {error ? <Alert tone="error">{error}</Alert> : <Alert tone="info">{info}</Alert>}
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <div>
          <label htmlFor="code" className="text-sm font-semibold text-slate-700 dark:text-slate-200 block mb-1.5">Verification code</label>
          <input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={6}
            placeholder="••••••"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            className="w-full h-14 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-center text-2xl font-bold tracking-[0.6em] text-slate-900 dark:text-white focus:outline-none focus:border-[#1F5EFF] focus:ring-4 focus:ring-[#1F5EFF]/15 transition"
          />
          <button type="button" onClick={resend} className="mt-2 text-sm font-semibold text-[#1F5EFF] hover:underline">
            Code expired? Request a new one
          </button>
        </div>
        <div>
          <Field
            id="new-password"
            label="New password"
            icon={Lock}
            type={showPw ? "text" : "password"}
            autoComplete="new-password"
            placeholder="At least 8 characters, with a number"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            right={<PasswordToggle shown={showPw} onToggle={() => setShowPw((s) => !s)} />}
          />
          <StrengthMeter password={password} />
        </div>
        <Field
          id="confirm-password"
          label="Confirm password"
          icon={Lock}
          type={showPw ? "text" : "password"}
          autoComplete="new-password"
          placeholder="Type it again"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={confirm && confirm !== password ? "Passwords don't match" : undefined}
        />
        <SubmitButton loading={loading}>
          Save password <ArrowRight className="w-4 h-4" />
        </SubmitButton>
      </form>
    </>
  );
}

function ResetDone({ onContinue }: { onContinue: () => void }) {
  return (
    <div className="text-center">
      <span className="mx-auto w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-500/15 flex items-center justify-center mb-6">
        <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
      </span>
      <h1 className="text-[1.75rem] font-extrabold tracking-tight text-slate-900 dark:text-white">Password saved</h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        You can now sign in with your new password using your email or verified phone number.
      </p>
      <button
        onClick={onContinue}
        className="btn-brand mt-8 w-full h-12 rounded-xl text-white font-semibold inline-flex items-center justify-center gap-2"
      >
        Continue to sign in <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}
