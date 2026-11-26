/**
 * SMS sending via Africa's Talking (works with MTN & Airtel Rwanda).
 * Configure AT_USERNAME, AT_API_KEY and optionally AT_SENDER_ID in .env.
 * When not configured (local development), the message is printed to the server terminal instead.
 */
export function smsConfigured(): boolean {
  return Boolean(process.env.AT_USERNAME && process.env.AT_API_KEY);
}

export async function sendSMS(to: string, message: string): Promise<void> {
  if (!smsConfigured()) {
    console.log("\n" + "=".repeat(56));
    console.log(`  📱  SMS to ${to} (dev mode — SMS provider not configured)`);
    console.log(`  ${message}`);
    console.log("=".repeat(56) + "\n");
    return;
  }

  const username = process.env.AT_USERNAME!;
  const endpoint = username === "sandbox"
    ? "https://api.sandbox.africastalking.com/version1/messaging"
    : "https://api.africastalking.com/version1/messaging";

  const body = new URLSearchParams({ username, to, message });
  if (process.env.AT_SENDER_ID) body.set("from", process.env.AT_SENDER_ID);

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      apiKey: process.env.AT_API_KEY!,
      Accept: "application/json",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });
  if (!res.ok) throw new Error(`SMS provider responded ${res.status}`);
}
