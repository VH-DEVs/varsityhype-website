// Shared helper (not an endpoint: Vercel doesn't route files that start with "_").
// Sends the branded "we got your request" email to the person who filled in a form.
// Uses the same Resend settings as the lead email. Replies go to LEAD_TO_EMAIL (e.g. hello@varsityhype.com).

const NAVY = '#051F3D';
const BLUE = '#23A8E0';
const SLATE = '#51606F';

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Where the logo image is served from. Vercel sets VERCEL_PROJECT_PRODUCTION_URL automatically
// (your custom domain once it's connected, otherwise the .vercel.app address). SITE_URL overrides it.
function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return 'https://www.varsityhype.com';
}

function firstNameOf(fullName) {
  return String(fullName || '').trim().split(/\s+/)[0] || 'there';
}

// noun: what they're taking live, e.g. "complex", "league", "school" or "fields"
// summary: [label, value] rows echoed back so they can check what they sent
function buildEmail({ fullName, noun, summary }) {
  const first = escapeHtml(firstNameOf(fullName));
  const contact = 'hello@varsityhype.com';
  const message = `Our team looks forward to helping you take your ${escapeHtml(noun)} live. We will be with you shortly. If you need anything in the meantime, reach out to us at`;

  const rows = summary
    .filter(([, v]) => v)
    .map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;font:600 13px Arial,sans-serif;color:${SLATE};white-space:nowrap;vertical-align:top;">${escapeHtml(k)}</td><td style="padding:6px 0;font:14px Arial,sans-serif;color:${NAVY};">${escapeHtml(v).replace(/\n/g, '<br>')}</td></tr>`)
    .join('');

  const html = `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#F4F7FA;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#F4F7FA;"><tr><td align="center" style="padding:32px 16px;">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden;">
  <tr><td style="background:${NAVY};padding:26px 32px;">
    <img src="${siteUrl()}/assets/email/logo.png" width="240" height="29" alt="VARSITY HYPE" style="display:block;border:0;outline:none;width:240px;height:auto;font:800 22px Arial Black,Arial,sans-serif;letter-spacing:1px;color:#ffffff;">
  </td></tr>
  <tr><td style="padding:32px 32px 8px;">
    <h1 style="margin:0 0 14px;font:800 24px Arial,sans-serif;color:${NAVY};text-transform:uppercase;">Thanks, ${first}!</h1>
    <p style="margin:0;font:16px/1.6 Arial,sans-serif;color:${SLATE};">${message} <a href="mailto:${contact}" style="color:#1175BC;font-weight:700;">${contact}</a>.</p>
  </td></tr>
  ${rows ? `<tr><td style="padding:24px 32px 8px;">
    <div style="font:700 11px Arial,sans-serif;letter-spacing:2px;text-transform:uppercase;color:#1175BC;margin-bottom:8px;">What you sent us</div>
    <table cellpadding="0" cellspacing="0" style="border-top:1px solid #E4EAF1;padding-top:6px;width:100%;">${rows}</table>
  </td></tr>` : ''}
  <tr><td style="padding:24px 32px 32px;">
    <a href="https://www.varsityhype.com/live-stream" style="display:inline-block;background:${BLUE};color:${NAVY};font:700 14px Arial,sans-serif;text-decoration:none;padding:12px 20px;border-radius:9px;">See how live streaming works</a>
  </td></tr>
  <tr><td style="background:#F4F7FA;padding:18px 32px;font:12px/1.5 Arial,sans-serif;color:#8A97A5;">
    You're receiving this because you submitted a request on varsityhype.com. Just reply to this email to reach our team.<br>Varsity Hype · Houston, TX
  </td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    `Thanks, ${firstNameOf(fullName)}!`,
    '',
    `Our team looks forward to helping you take your ${noun} live. We will be with you shortly. If you need anything in the meantime, reach out to us at ${contact}.`,
    '',
    'What you sent us:',
    ...summary.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`),
    '',
    '— Varsity Hype',
  ].join('\n');

  return { html, text };
}

async function sendConfirmation({ to, fullName, noun, summary }) {
  const { RESEND_API_KEY, LEAD_FROM_EMAIL, LEAD_TO_EMAIL, CONFIRMATION_EMAILS } = process.env;
  if (CONFIRMATION_EMAILS === 'off') return false;
  if (!RESEND_API_KEY || !LEAD_FROM_EMAIL) return false;

  const { html, text } = buildEmail({ fullName, noun, summary });
  const replyTo = (LEAD_TO_EMAIL || 'hello@varsityhype.com').split(',')[0].trim();
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: LEAD_FROM_EMAIL,
      to: [to],
      reply_to: replyTo,
      subject: 'We got your request — Varsity Hype',
      html,
      text,
    }),
  });
  if (!res.ok) throw new Error(`Resend confirmation ${res.status}: ${await res.text()}`);
  return true;
}

module.exports = { sendConfirmation, buildEmail, siteUrl };
