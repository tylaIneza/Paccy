/**
 * Phone helpers. Numbers are stored in E.164 format (e.g. +250788123456).
 * Rwanda is the default country: 0788 123 456, 788123456 and 250788123456 all normalise to +250788123456.
 */
const RW_MOBILE = /^\+2507[2389]\d{7}$/;
const E164 = /^\+[1-9]\d{7,14}$/;

export function normalizePhone(input: string): string | null {
  if (!input) return null;
  let s = input.trim().replace(/[\s\-().]/g, "");
  if (s.startsWith("00")) s = "+" + s.slice(2);
  if (!s.startsWith("+")) {
    if (!/^\d+$/.test(s)) return null;
    if (s.startsWith("250") && s.length === 12) s = "+" + s;
    else if (s.startsWith("07") && s.length === 10) s = "+250" + s.slice(1);
    else if (s.startsWith("7") && s.length === 9) s = "+250" + s;
    else return null;
  }
  if (!E164.test(s)) return null;
  if (s.startsWith("+250") && !RW_MOBILE.test(s)) return null;
  return s;
}

/** +250788123456 → +250 788 123 456 */
export function formatPhone(e164: string): string {
  const m = e164.match(/^\+250(\d{3})(\d{3})(\d{3})$/);
  return m ? `+250 ${m[1]} ${m[2]} ${m[3]}` : e164;
}

/** +250788123456 → +250 78• ••• 456 (for messages that shouldn't reveal the full number) */
export function maskPhone(e164: string): string {
  return e164.length > 7 ? `${e164.slice(0, 6)}••••${e164.slice(-3)}` : e164;
}

export function looksLikeEmail(identifier: string): boolean {
  return identifier.includes("@");
}
