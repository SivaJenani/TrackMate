// Outgoing mail for TrackMate notifications.
//
// Sends through Resend's HTTPS API. Brevo is gone: it blocked the server's
// changing IPs, so every reminder since Dec 5 failed silently. Resend
// authenticates with an API key over HTTPS and has no IP allowlist, which is
// what makes it work from Vercel's rotating addresses.
//
// Env: RESEND_API_KEY, RESEND_FROM ("TrackMate <notifications@trackmate.nextstepai.me>").

export interface EmailMessage {
  to: string;
  name?: string;
  subject: string;
  html: string;
  text: string;
}

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM);
}

export async function sendEmail(message: EmailMessage): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  if (!apiKey || !from) throw new Error("RESEND_API_KEY / RESEND_FROM not set");

  const res = await fetch(process.env.RESEND_API_URL || "https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({
      from,
      to: [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
      ...(process.env.RESEND_REPLY_TO ? { reply_to: process.env.RESEND_REPLY_TO } : {}),
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

export function appUrl(path = "/tasks") {
  const base = process.env.NEXT_PUBLIC_APP_URL || "https://trackmate-app-two.vercel.app";
  return `${base.replace(/\/$/, "")}${path}`;
}

function esc(value: string) {
  return value.replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c] as string);
}

export interface DigestSection {
  title: string;
  names: string[];
  message: string;
  hint?: string;
  style: "list" | "detail";
  color: string;
}

export interface Digest {
  subject: string;
  heading: string;
  subline: string;
  sections: DigestSection[];
  cta: { label: string; href: string };
}

// Table-based, inline styles only, no images: it has to hold together in Gmail,
// Outlook and Apple Mail, at 320px wide and on a desktop, with images blocked.
export function renderDigest(digest: Digest, recipientName: string) {
  const sections = digest.sections
    .map((section) => {
      const body =
        section.style === "list"
          ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:10px 0 0">${section.names
              .map(
                (name, index) =>
                  `<tr><td style="padding:8px 0;${
                    index === 0 ? "" : "border-top:1px solid #1E2740;"
                  }font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;line-height:20px;color:#E7EAF3">${esc(
                    name
                  )}</td></tr>`
              )
              .join("")}</table>${section.hint ? `<p style="margin:10px 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:18px;color:#7C869E">${esc(section.hint)}</p>` : ""}`
          : `<p style="margin:9px 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;line-height:21px;color:#E7EAF3">${esc(section.message)}</p>`;

      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 12px;background:#131A2C;border:1px solid #232C45;border-radius:12px">
<tr><td style="padding:14px 16px 15px">
<p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;letter-spacing:1.1px;text-transform:uppercase;font-weight:700;color:${section.color}">${esc(section.title)}</p>
${body}
</td></tr></table>`;
    })
    .join("");

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark light"><title>${esc(
    digest.subject
  )}</title></head>
<body style="margin:0;padding:0;background:#0B0F1A">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0B0F1A">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#0F1424;border:1px solid #1E2740;border-radius:16px">
<tr><td style="padding:24px 22px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;letter-spacing:2px;text-transform:uppercase;font-weight:700;color:#36D2FF">TrackMate</td>
</tr></table>
<div style="height:18px;line-height:18px">&nbsp;</div>
<h1 style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:22px;line-height:28px;font-weight:700;color:#FFFFFF">${esc(
    digest.heading
  )}</h1>
<p style="margin:6px 0 20px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;line-height:21px;color:#98A2B8">${esc(
    digest.subline
  )}</p>
</td></tr>
<tr><td style="padding:0 22px">${sections}</td></tr>
<tr><td style="padding:6px 22px 0">
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="border-radius:9px;background:#36D2FF">
<a href="${digest.cta.href}" style="display:inline-block;padding:11px 18px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;font-weight:700;color:#04121A;text-decoration:none">${esc(
    digest.cta.label
  )}</a>
</td></tr></table>
</td></tr>
<tr><td style="padding:18px 22px 24px">
<div style="height:1px;background:#1E2740;line-height:1px">&nbsp;</div>
<p style="margin:14px 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:18px;color:#6E7891">You're getting this because email notifications are on in TrackMate Settings, ${esc(
    recipientName
  )}.</p>
</td></tr>
</table>
</td></tr></table>
</body></html>`;

  const text = [
    digest.heading,
    digest.subline,
    "",
    ...digest.sections.map((section) => `${section.title}\n${section.message}`),
    "",
    `${digest.cta.label}: ${digest.cta.href}`,
  ].join("\n");

  return { html, text };
}
