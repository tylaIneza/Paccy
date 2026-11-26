import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { emitStoreUpdate } from "@/lib/events";
import { audit } from "@/lib/audit";

export async function GET(_req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  try {
    const settings = await prisma.siteSetting.findMany({ orderBy: { group: "asc" } });
    return NextResponse.json({ success: true, data: settings });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to fetch settings" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  try {
    const { settings } = await req.json() as {
      settings: { key: string; value: string; label?: string; type?: string; group?: string }[];
    };
    if (!Array.isArray(settings) || settings.length > 100) {
      return NextResponse.json({ success: false, error: "Invalid payload" }, { status: 400 });
    }
    for (const s of settings) {
      if (typeof s?.key !== "string" || !/^[a-z0-9_]{1,64}$/.test(s.key) || String(s.value ?? "").length > 5000) {
        return NextResponse.json({ success: false, error: "Invalid setting" }, { status: 400 });
      }
    }
    const meta = (v: unknown, fallback: string) => (typeof v === "string" && v.trim() && v.length <= 100 ? v.trim() : fallback);

    const before = await prisma.siteSetting.findMany({ where: { key: { in: settings.map((s) => s.key) } } });
    const prev = new Map(before.map((s) => [s.key, s]));

    await Promise.all(
      settings.map(({ key, value }) =>
        prisma.siteSetting.upsert({
          where: { key },
          update: { value: String(value ?? "") },
          create: {
            key,
            value: String(value ?? ""),
            label: meta(settings.find((x) => x.key === key)?.label, key),
            type: meta(settings.find((x) => x.key === key)?.type, "text"),
            group: meta(settings.find((x) => x.key === key)?.group, "general"),
          },
        })
      )
    );

    const changed = settings.filter(({ key, value }) => String(prev.get(key)?.value ?? "") !== String(value ?? ""));
    if (changed.length) {
      const label = (k: string) => {
        const existing = prev.get(k)?.label;
        if (existing && existing !== k) return existing;
        const sent = settings.find((x) => x.key === k)?.label;
        return typeof sent === "string" && sent.trim() ? sent.trim().slice(0, 100) : k;
      };
      const short = (v: unknown) => { const s = String(v ?? ""); return s === "" ? "—" : s.length > 40 ? s.slice(0, 40) + "…" : s; };
      await audit({
        userId: session.user.id, action: "UPDATE", entityType: "Setting",
        summary: `Updated settings: ${changed.map(({ key, value }) => `${label(key)} ${short(prev.get(key)?.value)} → ${short(value)}`).join("; ")}`.slice(0, 500),
        changes: Object.fromEntries(changed.map(({ key, value }) => [key, { from: prev.get(key)?.value ?? null, to: value }])),
      });
    }

    emitStoreUpdate("settings");
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to update settings" }, { status: 500 });
  }
}
