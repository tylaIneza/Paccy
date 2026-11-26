import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT ?? 587),
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendOTPEmail(
  email: string,
  otp: string,
  name?: string,
  purpose: "login" | "reset" = "login",
  minutes = 5
): Promise<void> {
  const from = process.env.SMTP_FROM ?? "BOUTIQUE BYASHARA <noreply@byashara.com>";
  const isReset = purpose === "reset";
  await transporter.sendMail({
    from,
    to: email,
    subject: isReset ? "Your Boutique Byashara password code" : "Your Byashara Admin Login Code",
    html: `
      <div style="font-family:Inter,sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#fff;border-radius:12px;border:1px solid #e2e8f0;">
        <div style="text-align:center;margin-bottom:32px;">
          <h1 style="font-size:24px;font-weight:800;color:#0B1220;margin:0;">
            <span style="color:#FF6B00;font-size:11px;letter-spacing:4px;display:block;">BOUTIQUE</span>BYASHARA
          </h1>
          <p style="color:#64748b;font-size:13px;margin:4px 0 0;">Admin Portal</p>
        </div>
        <h2 style="font-size:18px;font-weight:600;color:#0B1220;margin:0 0 8px;">${isReset ? "Set your password" : "Your login code"}</h2>
        <p style="color:#475569;font-size:14px;margin:0 0 24px;">
          Hi ${name ?? "Admin"}, use the code below to ${isReset ? "set a new password" : "log in"}. It expires in <strong>${minutes} minutes</strong>.
        </p>
        <div style="background:#F8FAFC;border:2px dashed #CBD5E1;border-radius:8px;padding:24px;text-align:center;margin:0 0 24px;">
          <span style="font-size:36px;font-weight:800;letter-spacing:12px;color:#1F5EFF;">${otp}</span>
        </div>
        <p style="color:#94a3b8;font-size:12px;margin:0;">
          If you didn't request this code, you can safely ignore this email.
        </p>
      </div>
    `,
  });
}

const escapeHtml = (v: unknown) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

export function smtpConfigured(): boolean {
  return Boolean(process.env.SMTP_USER && !process.env.SMTP_USER.includes("your-email") && process.env.SMTP_PASS);
}

/**
 * New-order alert for staff. Sent separately to each recipient (so team members' addresses
 * aren't exposed to each other). Returns how many were sent / failed.
 */
export async function sendAdminOrderNotification(
  recipients: { email: string; name?: string | null }[],
  opts: {
    orderNumber: string;
    orderId?: string;
    customerName: string;
    customerPhone: string;
    items: { productName: string; quantity: number; totalPrice: number }[];
    subtotal?: number;
    deliveryFee?: number;
    total: number;
    deliveryAddress: string;
    deliveryZone?: string;
    paymentMethod: string;
    notes?: string | null;
  }
): Promise<{ sent: number; failed: number }> {
  const from = process.env.SMTP_FROM ?? "BOUTIQUE BYASHARA <noreply@byashara.com>";
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://byashara.com").replace(/\/$/, "");
  const link = opts.orderId ? `${site}/admin/orders/${opts.orderId}` : `${site}/admin/orders`;
  const rwf = (n: number) => `${new Intl.NumberFormat("en").format(n)} RWF`;
  const itemCount = opts.items.reduce((n, i) => n + i.quantity, 0);

  const itemRows = opts.items
    .map(
      (i) => `<tr>
          <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;">${escapeHtml(i.productName)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;text-align:center;">${i.quantity}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;text-align:right;font-weight:600;">${rwf(i.totalPrice)}</td>
        </tr>`
    )
    .join("");

  const row = (label: string, value: string) =>
    `<tr><td style="padding:6px 0;color:#64748b;width:140px;vertical-align:top;">${label}</td><td style="padding:6px 0;font-weight:600;color:#0B1220;">${value}</td></tr>`;

  const html = (name?: string | null) => `
      <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:32px;background:#fff;border-radius:12px;border:1px solid #e2e8f0;">
        <h1 style="font-size:22px;font-weight:800;color:#0B1220;margin:0 0 20px;">
          <span style="color:#FF6B00;font-size:11px;letter-spacing:4px;display:block;">BOUTIQUE</span>BYASHARA
        </h1>
        <p style="margin:0 0 16px;font-size:14px;color:#334155;">Hi ${escapeHtml(name?.split(" ")[0] ?? "team")}, a customer just placed an order.</p>
        <div style="background:#EFF6FF;border-left:4px solid #1F5EFF;border-radius:8px;padding:14px 18px;margin-bottom:20px;">
          <p style="margin:0;font-size:16px;font-weight:700;color:#0B2A8A;">🛒 New order ${escapeHtml(opts.orderNumber)}</p>
          <p style="margin:4px 0 0;font-size:13px;color:#1F5EFF;">${itemCount} item${itemCount === 1 ? "" : "s"} · <strong>${rwf(opts.total)}</strong></p>
        </div>
        <table style="width:100%;border-collapse:collapse;margin-bottom:18px;font-size:14px;">
          ${row("Customer", escapeHtml(opts.customerName))}
          ${row("Phone", `<a href="tel:${escapeHtml(opts.customerPhone)}" style="color:#1F5EFF;text-decoration:none;">${escapeHtml(opts.customerPhone)}</a>`)}
          ${row("Deliver to", escapeHtml(opts.deliveryAddress) + (opts.deliveryZone ? ` <span style="color:#64748b;font-weight:400;">(${escapeHtml(opts.deliveryZone)})</span>` : ""))}
          ${row("Payment", escapeHtml(opts.paymentMethod))}
          ${opts.notes ? row("Notes", escapeHtml(opts.notes)) : ""}
        </table>
        <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px;">
          <thead><tr style="background:#f8fafc;">
            <th style="padding:8px 12px;text-align:left;color:#64748b;font-weight:600;border-bottom:2px solid #e2e8f0;">Product</th>
            <th style="padding:8px 12px;text-align:center;color:#64748b;font-weight:600;border-bottom:2px solid #e2e8f0;">Qty</th>
            <th style="padding:8px 12px;text-align:right;color:#64748b;font-weight:600;border-bottom:2px solid #e2e8f0;">Total</th>
          </tr></thead>
          <tbody>${itemRows}</tbody>
        </table>
        <table style="width:100%;font-size:13px;color:#475569;margin-bottom:20px;">
          ${opts.subtotal !== undefined ? `<tr><td>Subtotal</td><td style="text-align:right;">${rwf(opts.subtotal)}</td></tr>` : ""}
          ${opts.deliveryFee !== undefined ? `<tr><td>Delivery</td><td style="text-align:right;">${opts.deliveryFee === 0 ? "Free" : rwf(opts.deliveryFee)}</td></tr>` : ""}
          <tr><td style="padding-top:8px;font-size:15px;font-weight:800;color:#0B1220;">Total</td><td style="padding-top:8px;text-align:right;font-size:18px;font-weight:800;color:#16a34a;">${rwf(opts.total)}</td></tr>
        </table>
        <div style="text-align:center;margin:0 0 8px;">
          <a href="${link}" style="display:inline-block;background:#1F5EFF;color:#fff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:10px;">Open order in admin →</a>
        </div>
        <p style="font-size:11px;color:#94a3b8;margin:20px 0 0;text-align:center;">
          You receive this because you're on the Boutique Byashara team. · Rwanda &amp; Eastern DRC
        </p>
      </div>`;

  const subject = `🛒 New order ${opts.orderNumber}: ${rwf(opts.total)} from ${opts.customerName}`.replace(/[\r\n]/g, " ");
  const results = await Promise.allSettled(
    recipients.map((r) => transporter.sendMail({ from, to: r.email, subject, html: html(r.name) }))
  );
  const failed = results.filter((r) => r.status === "rejected");
  failed.forEach((r) => console.error("order email failed:", (r as PromiseRejectedResult).reason?.message ?? r));
  return { sent: results.length - failed.length, failed: failed.length };
}

export async function sendOrderConfirmationEmail(
  email: string,
  customerName: string,
  orderNumber: string,
  total: number
): Promise<void> {
  const from = process.env.SMTP_FROM ?? "BOUTIQUE BYASHARA <noreply@byashara.com>";
  await transporter.sendMail({
    from,
    to: email,
    subject: `Order Confirmation — ${orderNumber}`,
    html: `
      <div style="font-family:Inter,sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#fff;border-radius:12px;border:1px solid #e2e8f0;">
        <h1 style="font-size:24px;font-weight:800;color:#0B1220;"><span style="color:#FF6B00;font-size:11px;letter-spacing:4px;display:block;">BOUTIQUE</span>BYASHARA</h1>
        <h2 style="color:#10B981;">✓ Order Confirmed</h2>
        <p>Dear ${customerName},</p>
        <p>Your order <strong>${orderNumber}</strong> has been received and is being processed.</p>
        <p><strong>Total: ${total.toLocaleString()} RWF</strong></p>
        <p>We will contact you shortly to arrange delivery.</p>
        <p style="color:#64748b;font-size:12px;">BOUTIQUE BYASHARA — Rwanda & Eastern DRC</p>
      </div>
    `,
  });
}

/** Sent to super admins: a staff member asked to reset their password. The admin verifies them and passes on the code. */
export async function sendResetApprovalEmail(
  to: string[],
  opts: { requesterName: string; requesterEmail: string; requesterPhone?: string | null; code: string; minutes: number; ip?: string }
): Promise<void> {
  const from = process.env.SMTP_FROM ?? "BOUTIQUE BYASHARA <noreply@byashara.com>";
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
  await transporter.sendMail({
    from,
    to: to.join(", "),
    subject: `Password reset code for ${opts.requesterName}`,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px;background:#fff;border-radius:12px;border:1px solid #e2e8f0;">
        <h1 style="font-size:22px;font-weight:800;color:#0B1220;margin:0 0 4px;">
          <span style="color:#FF6B00;font-size:11px;letter-spacing:4px;display:block;">BOUTIQUE</span>BYASHARA
        </h1>
        <p style="color:#64748b;font-size:13px;margin:0 0 24px;">Admin Portal · Password reset request</p>
        <p style="color:#334155;font-size:14px;margin:0 0 16px;">A staff member asked to reset their password:</p>
        <table style="width:100%;font-size:14px;color:#0B1220;border-collapse:collapse;margin:0 0 20px;">
          <tr><td style="padding:6px 0;color:#64748b;width:110px;">Name</td><td style="padding:6px 0;font-weight:600;">${esc(opts.requesterName)}</td></tr>
          <tr><td style="padding:6px 0;color:#64748b;">Email</td><td style="padding:6px 0;">${esc(opts.requesterEmail)}</td></tr>
          ${opts.requesterPhone ? `<tr><td style="padding:6px 0;color:#64748b;">Phone</td><td style="padding:6px 0;">${esc(opts.requesterPhone)}</td></tr>` : ""}
          <tr><td style="padding:6px 0;color:#64748b;">Requested</td><td style="padding:6px 0;">${new Date().toLocaleString("en-GB", { timeZone: "Africa/Kigali" })}${opts.ip ? ` · IP ${esc(opts.ip)}` : ""}</td></tr>
        </table>
        <div style="background:#F8FAFC;border:2px dashed #CBD5E1;border-radius:8px;padding:20px;text-align:center;margin:0 0 20px;">
          <span style="font-size:34px;font-weight:800;letter-spacing:10px;color:#1F5EFF;">${opts.code}</span>
          <p style="color:#64748b;font-size:12px;margin:8px 0 0;">Valid for ${opts.minutes} minutes · single use</p>
        </div>
        <p style="color:#B45309;background:#FFFBEB;border:1px solid #FDE68A;border-radius:8px;padding:12px;font-size:13px;margin:0 0 12px;">
          <strong>Only share this code after confirming it's really them</strong> (for example, call them on a number you already know). Anyone with this code can set a new password for this account.
        </p>
        <p style="color:#94a3b8;font-size:12px;margin:0;">If you don't recognise this request, ignore this email. The account stays unchanged.</p>
      </div>
    `,
  });
}
