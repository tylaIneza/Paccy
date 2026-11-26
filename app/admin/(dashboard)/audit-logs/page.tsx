"use client";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import {
  ShieldCheck, Search, Download, ChevronDown, ChevronLeft, ChevronRight, RefreshCw, X, Loader2,
  LogIn, LogOut, AlertTriangle, Lock, KeyRound, Smartphone, Plus, Pencil, Archive, Trash2, Package,
  ArrowRightLeft, FileDown, ShoppingCart, Activity,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface LogUser { id: string; name: string; email: string; role?: string }
interface Log {
  id: string; action: string; entityType: string; entityId: string | null; summary: string | null;
  changes: unknown; ipAddress: string | null; userAgent: string | null; createdAt: string; user: LogUser | null;
}
interface Filters { actions: { value: string; count: number }[]; entityTypes: { value: string; count: number }[]; users: LogUser[] }

const ACTIONS: Record<string, { label: string; tone: string; Icon: React.ElementType }> = {
  LOGIN: { label: "Signed in", tone: "emerald", Icon: LogIn },
  LOGOUT: { label: "Signed out", tone: "slate", Icon: LogOut },
  LOGIN_FAILED: { label: "Failed sign-in", tone: "amber", Icon: AlertTriangle },
  LOGIN_BLOCKED: { label: "Blocked sign-in", tone: "red", Icon: Lock },
  ACCOUNT_LOCKED: { label: "Account locked", tone: "red", Icon: Lock },
  PASSWORD_RESET_REQUESTED: { label: "Reset requested", tone: "violet", Icon: KeyRound },
  PASSWORD_RESET: { label: "Password reset", tone: "violet", Icon: KeyRound },
  PASSWORD_CHANGED: { label: "Password changed", tone: "violet", Icon: KeyRound },
  PASSWORD_SET: { label: "Password set", tone: "violet", Icon: KeyRound },
  PASSWORD_CHANGE_FAILED: { label: "Password change failed", tone: "amber", Icon: KeyRound },
  PHONE_VERIFIED: { label: "Phone verified", tone: "violet", Icon: Smartphone },
  PHONE_REMOVED: { label: "Phone removed", tone: "violet", Icon: Smartphone },
  CREATE: { label: "Created", tone: "blue", Icon: Plus },
  UPDATE: { label: "Updated", tone: "sky", Icon: Pencil },
  STATUS_CHANGE: { label: "Status changed", tone: "indigo", Icon: ArrowRightLeft },
  UPDATE_STATUS: { label: "Status changed", tone: "indigo", Icon: ArrowRightLeft },
  ARCHIVE: { label: "Archived", tone: "red", Icon: Archive },
  DELETE: { label: "Deleted", tone: "red", Icon: Trash2 },
  STOCK_ADJUST: { label: "Stock adjusted", tone: "orange", Icon: Package },
  EXPORT: { label: "Exported", tone: "slate", Icon: FileDown },
};
const TONES: Record<string, string> = {
  emerald: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  slate: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  amber: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  red: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
  violet: "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400",
  blue: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400",
  sky: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400",
  indigo: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400",
  orange: "bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-400",
};
const ENTITY_LABEL: Record<string, string> = {
  Auth: "Sign-in", Account: "Account", Product: "Products", Order: "Orders", Category: "Categories",
  Setting: "Settings", User: "Team", Stock: "Stock", AuditLog: "Audit log",
};
const actionMeta = (a: string) => ACTIONS[a] ?? { label: a.replace(/_/g, " ").toLowerCase(), tone: "slate", Icon: Activity };

function timeAgo(iso: string) {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} d ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
const fullTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { timeZone: "Africa/Kigali", dateStyle: "medium", timeStyle: "medium" }) + " (Kigali)";

function device(ua: string | null) {
  if (!ua) return "Unknown device";
  const os = /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Mac OS X/.test(ua) ? "macOS" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "";
  const br = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : /curl/i.test(ua) ? "curl" : "Browser";
  return [br, os && `on ${os}`].filter(Boolean).join(" ");
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<Filters | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [action, setAction] = useState("");
  const [entityType, setEntityType] = useState("");
  const [userId, setUserId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const pageSize = 25;

  useEffect(() => { const t = setTimeout(() => setDebouncedQ(q), 350); return () => clearTimeout(t); }, [q]);
  useEffect(() => { setPage(1); }, [debouncedQ, action, entityType, userId, from, to]);

  const params = useMemo(() => {
    const p = new URLSearchParams();
    if (debouncedQ) p.set("q", debouncedQ);
    if (action) p.set("action", action);
    if (entityType) p.set("entityType", entityType);
    if (userId) p.set("userId", userId);
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    return p;
  }, [debouncedQ, action, entityType, userId, from, to]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const p = new URLSearchParams(params);
    p.set("page", String(page));
    p.set("pageSize", String(pageSize));
    try {
      const res = await fetch(`/api/audit-logs?${p}`, { cache: "no-store" });
      const data = await res.json();
      if (!data.success) { setError(data.error ?? "Could not load audit logs."); setLogs([]); return; }
      setLogs(data.data);
      setTotal(data.total);
      if (data.filters) setFilters(data.filters);
    } catch {
      setError("Could not load audit logs.");
    } finally {
      setLoading(false);
    }
  }, [params, page]);
  useEffect(() => { load(); }, [load]);

  const pages = Math.max(1, Math.ceil(total / pageSize));
  const hasFilters = Boolean(q || action || entityType || userId || from || to);
  const selectCls = "h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#1F5EFF]/30";

  if (error.startsWith("Only super admins")) {
    return (
      <div className="max-w-lg mx-auto text-center py-24">
        <span className="mx-auto w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4"><Lock className="w-6 h-6 text-slate-500" /></span>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Super admins only</h1>
        <p className="text-sm text-slate-500 mt-1">Audit logs record sign-ins and every change made in the admin, so only super admins can view them.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#1F5EFF]" /> Audit logs
          </h1>
          <p className="text-sm text-slate-500">Every sign-in and change made in the admin: who, what, when and from where.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800">
            <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} /> Refresh
          </button>
          <a href={`/api/audit-logs?${new URLSearchParams([...params.entries(), ["format", "csv"]])}`} className="btn-brand inline-flex items-center gap-2 h-10 px-4 rounded-xl text-white text-sm font-semibold">
            <Download className="w-4 h-4" /> Export CSV
          </a>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search summary, person, IP or record ID…" className={cn(selectCls, "w-full pl-9")} />
        </div>
        <select value={action} onChange={(e) => setAction(e.target.value)} className={selectCls} aria-label="Action">
          <option value="">All actions</option>
          {filters?.actions.map((a) => <option key={a.value} value={a.value}>{actionMeta(a.value).label} ({a.count})</option>)}
        </select>
        <select value={entityType} onChange={(e) => setEntityType(e.target.value)} className={selectCls} aria-label="Area">
          <option value="">All areas</option>
          {filters?.entityTypes.map((e) => <option key={e.value} value={e.value}>{ENTITY_LABEL[e.value] ?? e.value} ({e.count})</option>)}
        </select>
        <select value={userId} onChange={(e) => setUserId(e.target.value)} className={selectCls} aria-label="Person">
          <option value="">Everyone</option>
          <option value="system">Customers / system</option>
          {filters?.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={selectCls} aria-label="From date" />
          <span>to</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={selectCls} aria-label="To date" />
        </div>
        {hasFilters && (
          <button onClick={() => { setQ(""); setAction(""); setEntityType(""); setUserId(""); setFrom(""); setTo(""); }} className="inline-flex items-center gap-1 text-sm font-medium text-[#1F5EFF] hover:underline">
            <X className="w-4 h-4" /> Clear
          </button>
        )}
      </div>

      {/* List */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 text-sm text-slate-500 flex justify-between">
          <span>{loading ? "Loading…" : `${new Intl.NumberFormat("en").format(total)} entr${total === 1 ? "y" : "ies"}`}</span>
          {error && <span className="text-red-600">{error}</span>}
        </div>

        {loading && logs.length === 0 ? (
          <div className="py-20 flex justify-center text-slate-400"><Loader2 className="w-6 h-6 animate-spin" /></div>
        ) : logs.length === 0 ? (
          <div className="py-20 text-center text-sm text-slate-500">No audit entries match these filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="text-left font-semibold px-5 py-3 w-36">When</th>
                  <th className="text-left font-semibold px-3 py-3 w-48">Who</th>
                  <th className="text-left font-semibold px-3 py-3 w-44">Action</th>
                  <th className="text-left font-semibold px-3 py-3">What happened</th>
                  <th className="text-left font-semibold px-3 py-3 w-32 hidden lg:table-cell">IP address</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody className={cn("divide-y divide-slate-100 dark:divide-slate-800", loading && "opacity-60")}>
                {logs.map((log) => {
                  const m = actionMeta(log.action);
                  const isOpen = open === log.id;
                  return (
                    <Fragment key={log.id}>
                      <tr onClick={() => setOpen(isOpen ? null : log.id)} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 cursor-pointer align-top">
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <span className="font-medium text-slate-800 dark:text-slate-200" title={fullTime(log.createdAt)}>{timeAgo(log.createdAt)}</span>
                          <span className="block text-[11px] text-slate-400">
                            {new Date(log.createdAt).toLocaleTimeString("en-GB", { timeZone: "Africa/Kigali", hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </td>
                        <td className="px-3 py-3.5">
                          {log.user ? (
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-7 h-7 rounded-full bg-[#1F5EFF]/10 text-[#1F5EFF] text-[11px] font-bold flex items-center justify-center flex-shrink-0">
                                {log.user.name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()}
                              </span>
                              <span className="min-w-0">
                                <span className="block font-medium text-slate-800 dark:text-slate-200 truncate">{log.user.name}</span>
                                <span className="block text-[11px] text-slate-400 truncate">{log.user.email}</span>
                              </span>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-slate-500">
                              {log.entityType === "Order" ? <ShoppingCart className="w-4 h-4" /> : <Activity className="w-4 h-4" />}
                              {log.entityType === "Order" ? "Customer" : "Unknown / system"}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3.5">
                          <span className={cn("inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-semibold whitespace-nowrap", TONES[m.tone])}>
                            <m.Icon className="w-3.5 h-3.5" /> {m.label}
                          </span>
                          <span className="block text-[11px] text-slate-400 mt-1">{ENTITY_LABEL[log.entityType] ?? log.entityType}</span>
                        </td>
                        <td className="px-3 py-3.5 text-slate-700 dark:text-slate-300">{log.summary ?? <span className="text-slate-400">—</span>}</td>
                        <td className="px-3 py-3.5 text-slate-500 font-mono text-xs hidden lg:table-cell">{log.ipAddress ?? "—"}</td>
                        <td className="pr-4 py-3.5"><ChevronDown className={cn("w-4 h-4 text-slate-400 transition-transform", isOpen && "rotate-180")} /></td>
                      </tr>
                      {isOpen && (
                        <tr className="bg-slate-50/60 dark:bg-slate-950/40">
                          <td colSpan={6} className="px-5 py-4">
                            <Details log={log} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pages > 1 && (
          <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-sm">
            <span className="text-slate-500">Page {page} of {pages}</span>
            <div className="flex gap-2">
              <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="inline-flex items-center gap-1 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"><ChevronLeft className="w-4 h-4" /> Previous</button>
              <button disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="inline-flex items-center gap-1 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40">Next <ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Details({ log }: { log: Log }) {
  const changes = log.changes && typeof log.changes === "object" ? (log.changes as Record<string, unknown>) : null;
  const diffRows = changes
    ? Object.entries(changes).filter(([, v]) => v && typeof v === "object" && "from" in (v as object) && "to" in (v as object)) as [string, { from: unknown; to: unknown }][]
    : [];
  const show = (v: unknown) => (v === null || v === undefined || v === "" ? "—" : typeof v === "object" ? JSON.stringify(v) : String(v));

  return (
    <div className="grid lg:grid-cols-[1fr_280px] gap-5">
      <div>
        {diffRows.length > 0 ? (
          <table className="w-full text-xs rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
            <thead className="bg-white dark:bg-slate-900 text-slate-500">
              <tr><th className="text-left px-3 py-2 font-semibold w-40">Field</th><th className="text-left px-3 py-2 font-semibold">Before</th><th className="text-left px-3 py-2 font-semibold">After</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {diffRows.map(([field, d]) => (
                <tr key={field} className="bg-white/60 dark:bg-slate-900/60 align-top">
                  <td className="px-3 py-2 font-medium text-slate-700 dark:text-slate-300">{field}</td>
                  <td className="px-3 py-2 text-red-600 dark:text-red-400 line-through decoration-red-300 break-all">{show(d.from)}</td>
                  <td className="px-3 py-2 text-emerald-700 dark:text-emerald-400 break-all">{show(d.to)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : changes ? (
          <pre className="text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3 overflow-x-auto text-slate-700 dark:text-slate-300">{JSON.stringify(changes, null, 2)}</pre>
        ) : (
          <p className="text-xs text-slate-500">No field-level details recorded for this entry.</p>
        )}
      </div>
      <dl className="text-xs space-y-2">
        <div><dt className="text-slate-400">Exact time</dt><dd className="text-slate-700 dark:text-slate-300">{fullTime(log.createdAt)}</dd></div>
        {log.entityId && <div><dt className="text-slate-400">Record ID</dt><dd className="font-mono text-slate-700 dark:text-slate-300 break-all">{log.entityId}</dd></div>}
        <div><dt className="text-slate-400">IP address</dt><dd className="font-mono text-slate-700 dark:text-slate-300">{log.ipAddress ?? "—"}</dd></div>
        <div><dt className="text-slate-400">Device</dt><dd className="text-slate-700 dark:text-slate-300" title={log.userAgent ?? ""}>{device(log.userAgent)}</dd></div>
      </dl>
    </div>
  );
}
