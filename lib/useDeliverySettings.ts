"use client";
import { useEffect, useState } from "react";
import { DEFAULT_DELIVERY_SETTINGS, type DeliverySettings } from "@/lib/delivery";

let cache: { at: number; data: DeliverySettings } | null = null;
const TTL_MS = 60_000;

/** Current delivery fees from Admin → Settings (refreshed at most once a minute, and on store updates). */
export function useDeliverySettings(): { settings: DeliverySettings; loaded: boolean } {
  const [settings, setSettings] = useState<DeliverySettings>(cache?.data ?? DEFAULT_DELIVERY_SETTINGS);
  const [loaded, setLoaded] = useState(Boolean(cache));

  useEffect(() => {
    let alive = true;
    const load = (force = false) => {
      if (!force && cache && Date.now() - cache.at < TTL_MS) {
        setSettings(cache.data); setLoaded(true); return;
      }
      fetch("/api/delivery-settings", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          if (!alive || !d?.success) return;
          cache = { at: Date.now(), data: d.data };
          setSettings(d.data); setLoaded(true);
        })
        .catch(() => alive && setLoaded(true));
    };
    load();
    const onUpdate = () => load(true);
    window.addEventListener("store-update", onUpdate);
    return () => { alive = false; window.removeEventListener("store-update", onUpdate); };
  }, []);

  return { settings, loaded };
}

/** Force the next read to refetch (e.g. after the server reports the fee changed). */
export function invalidateDeliverySettings() { cache = null; }
