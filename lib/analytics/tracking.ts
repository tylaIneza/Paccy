/** Shared rules for what counts as a real storefront page view. */

export const VISITOR_COOKIE = "bb_vid";
export const VISITOR_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 12 months
/** The same visitor reloading the same page within this window counts once. */
export const DEDUPE_WINDOW_MS = 30_000;

const BOT_UA =
  /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|gtmetrix|preview|facebookexternalhit|embedly|quora link|whatsapp|telegram|skype|curl|wget|python|httpclient|axios|node-fetch|go-http|java\/|postman|insomnia/i;

export function isBotUserAgent(ua: string | null | undefined): boolean {
  if (!ua || ua.length < 20) return true; // real browsers always send a long UA
  return BOT_UA.test(ua);
}

const VISITOR_ID_RE = /^[a-f0-9-]{36}$/i;
export function isValidVisitorId(id: string | undefined): id is string {
  return Boolean(id && VISITOR_ID_RE.test(id));
}

/** Only real storefront paths: no admin/API, bounded length. */
export function isTrackablePath(path: unknown): path is string {
  return (
    typeof path === "string" &&
    path.startsWith("/") &&
    path.length <= 300 &&
    !path.startsWith("/admin") &&
    !path.startsWith("/api") &&
    !path.startsWith("/_next")
  );
}
