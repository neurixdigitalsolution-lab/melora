const ADMIN_EMAIL = "neurixdigitalsolution@gmail.com";
const GATEWAY_URL =
  "https://connector-gateway.lovable.dev/google_mail/gmail/v1/users/me/messages/send";

function base64UrlEncode(input: string): string {
  return btoa(unescape(encodeURIComponent(input)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function buildRawEmail(opts: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): string {
  const boundary = "----=_MeloraBoundary_" + Math.random().toString(36).slice(2);

  return [
    `To: ${opts.to}`,
    `Subject: ${opts.subject}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: 7bit",
    "",
    opts.text,
    "",
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: 7bit",
    "",
    opts.html,
    "",
    `--${boundary}--`,
    "",
  ].join("\r\n");
}

async function sendGmailMessage(opts: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const lovableKey = process.env.LOVABLE_API_KEY;
  const connKey = process.env.GOOGLE_MAIL_API_KEY;

  if (!lovableKey || !connKey) {
    return { sent: false, reason: "gmail_connector_not_linked" };
  }

  const raw = base64UrlEncode(buildRawEmail(opts));

  try {
    const res = await fetch(GATEWAY_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableKey}`,
        "X-Connection-Api-Key": connKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error(`[gmail] gateway ${res.status}: ${body}`);
      return { sent: false, reason: `gateway_${res.status}` };
    }

    return { sent: true };
  } catch (err) {
    console.error("[gmail] send failed", err);
    return { sent: false, reason: "network_error" };
  }
}

function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export type AdminBookingEmailPayload = {
  publicRef: string;
  bookingId: string;
  name: string;
  phone: string;
  email?: string | null;
  services: string[];
  eventType: string;
  eventDate: string;
  eventStartTime?: string | null;
  city: string;
  venueName?: string | null;
  venueAddress?: string | null;
  partySize: number;
  notes?: string | null;
  siteUrl?: string;
};

export type CustomerBookingEmailPayload = {
  publicRef: string;
  name: string;
  email: string;
  eventType: string;
  eventDate: string;
  eventStartTime?: string | null;
  city: string;
  siteUrl?: string;
};

export async function sendCustomerBookingReceivedEmail(
  p: CustomerBookingEmailPayload,
): Promise<{ sent: boolean; reason?: string }> {
  const siteBase = (p.siteUrl || "https://melora-luxe.lovable.app").replace(/\/$/, "");
  const trackUrl = `${siteBase}/track`;
  const eventTime = p.eventStartTime ? ` · ${p.eventStartTime}` : "";

  const subject = `Melora Luxe booking received — ${p.publicRef}`;

  const text = [
    `Hello ${p.name},`,
    "",
    "Thank you for choosing Melora Luxe.",
    "Your booking request has been received and is now with our studio team.",
    "",
    `Booking Reference: ${p.publicRef}`,
    `Event: ${p.eventType}`,
    `Date: ${p.eventDate}${eventTime}`,
    `City: ${p.city}`,
    "",
    `Track your booking: ${trackUrl}`,
    "",
    "— Melora Luxe",
  ].join("\n");

  const html = `<!doctype html><html><body style="margin:0;background:#f6f3ee;font-family:Arial,Helvetica,sans-serif;color:#171310;">
  <div style="max-width:620px;margin:0 auto;padding:28px 16px;">
    <div style="background:#fff;border:1px solid #eadfce;padding:34px 30px;">
      <p style="margin:0;color:#b58d52;font-size:11px;letter-spacing:.3em;text-transform:uppercase;">Melora Luxe</p>
      <h1 style="margin:10px 0;font-family:Georgia,serif;font-weight:400;font-size:28px;">Your booking request is received.</h1>
      <p style="color:#746b61;font-size:14px;line-height:1.7;">Hello ${esc(p.name)}, our studio team will review your request shortly.</p>
      <table style="width:100%;border-collapse:collapse;border-top:1px solid #eee4d8;border-bottom:1px solid #eee4d8;">
        <tr><td style="padding:10px 0;color:#9a8d80;font-size:12px;">Reference</td><td style="padding:10px 0;text-align:right;font-weight:600;">${esc(p.publicRef)}</td></tr>
        <tr><td style="padding:10px 0;color:#9a8d80;font-size:12px;">Event</td><td style="padding:10px 0;text-align:right;">${esc(p.eventType)}</td></tr>
        <tr><td style="padding:10px 0;color:#9a8d80;font-size:12px;">Date</td><td style="padding:10px 0;text-align:right;">${esc(p.eventDate + eventTime)}</td></tr>
        <tr><td style="padding:10px 0;color:#9a8d80;font-size:12px;">City</td><td style="padding:10px 0;text-align:right;">${esc(p.city)}</td></tr>
      </table>
      <div style="margin-top:26px;text-align:center;">
        <a href="${esc(trackUrl)}" style="display:inline-block;background:#171310;color:#f7f1e8;padding:13px 24px;text-decoration:none;font-size:11px;letter-spacing:.22em;text-transform:uppercase;">Track Booking</a>
      </div>
    </div>
  </div></body></html>`;

  return sendGmailMessage({
    to: p.email,
    subject,
    html,
    text,
  });
}

export async function sendAdminNewBookingEmail(
  p: AdminBookingEmailPayload,
): Promise<{ sent: boolean; reason?: string }> {
  const siteBase = (p.siteUrl || "https://melora-luxe.lovable.app").replace(/\/$/, "");
  const bookingUrl = `${siteBase}/admin/bookings/${p.bookingId}`;
  const subject = `New Melora Luxe Booking — ${p.publicRef}`;

  const row = (k: string, v: string) =>
    `<tr><td style="padding:6px 12px;color:#8a8577;font-size:12px;text-transform:uppercase;letter-spacing:.12em;">${esc(k)}</td><td style="padding:6px 12px;color:#141010;font-size:14px;">${esc(v || "—")}</td></tr>`;

  const html = `<!doctype html><html><body style="margin:0;background:#f6f3ee;font-family:Georgia,serif;color:#141010;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;padding:32px 28px;border:1px solid #eae3d6;">
    <p style="letter-spacing:.4em;text-transform:uppercase;color:#c9a86b;font-size:11px;margin:0;">Melora Luxe · Studio</p>
    <h1 style="font-size:24px;margin:8px 0 4px;">New booking received</h1>
    <p style="color:#8a8577;margin:0 0 20px;">Reference <strong style="color:#141010;">${esc(p.publicRef)}</strong></p>
    <table style="width:100%;border-collapse:collapse;border-top:1px solid #eae3d6;">
      ${row("Customer", p.name)}
      ${row("Phone / WhatsApp", p.phone)}
      ${row("Email", p.email || "—")}
      ${row("Service", p.services.join(", ") || "—")}
      ${row("Event type", p.eventType)}
      ${row("Date", p.eventDate + (p.eventStartTime ? ` · ${p.eventStartTime}` : ""))}
      ${row("Party size", String(p.partySize))}
      ${row("City", p.city)}
      ${row("Venue", [p.venueName, p.venueAddress].filter(Boolean).join(" — ") || "—")}
      ${row("Notes", p.notes || "—")}
      ${row("Status", "PENDING (new lead)")}
    </table>
    <div style="margin-top:24px;text-align:center;">
      <a href="${esc(bookingUrl)}" style="display:inline-block;background:#141010;color:#f6f3ee;padding:14px 28px;text-decoration:none;letter-spacing:.3em;text-transform:uppercase;font-size:12px;">View in Admin Dashboard</a>
    </div>
    <p style="color:#8a8577;font-size:11px;margin-top:24px;text-align:center;">Received ${new Date().toUTCString()}</p>
  </div></body></html>`;

  const text = [
    `New Melora Luxe Booking — ${p.publicRef}`,
    "",
    `Customer: ${p.name}`,
    `Phone: ${p.phone}`,
    `Email: ${p.email || "—"}`,
    `Service: ${p.services.join(", ") || "—"}`,
    `Event: ${p.eventType} · ${p.eventDate}${p.eventStartTime ? ` ${p.eventStartTime}` : ""}`,
    `Party size: ${p.partySize}`,
    `City: ${p.city}`,
    `Venue: ${[p.venueName, p.venueAddress].filter(Boolean).join(" — ") || "—"}`,
    `Notes: ${p.notes || "—"}`,
    "",
    `Open in dashboard: ${bookingUrl}`,
  ].join("\n");

  return sendGmailMessage({
    to: ADMIN_EMAIL,
    subject,
    html,
    text,
  });
}
