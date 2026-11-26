import { prisma } from "@/lib/prisma";

const FALLBACK_EMAIL = "inezapaccy45@gmail.com";

/** Public contact email shown on the storefront — edited in Admin → Settings → Contact Email. */
export async function getContactEmail(): Promise<string> {
  try {
    const row = await prisma.siteSetting.findUnique({ where: { key: "contact_email" } });
    const v = row?.value?.trim();
    return v && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(v) ? v : FALLBACK_EMAIL;
  } catch {
    return FALLBACK_EMAIL;
  }
}
