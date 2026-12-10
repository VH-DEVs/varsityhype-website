// Vercel Serverless Function — POST /api/contact
// Receives the "Book a demo" form from the Contact Us page,
// validates it server-side, and forwards the lead.
//
// Configure in Vercel → Project → Settings → Environment Variables
// (set at least one delivery method):
//
//   RESEND_API_KEY     Resend API key, to email the lead (https://resend.com)
//   LEAD_TO_EMAIL      Where lead emails go, e.g. hello@varsityhype.com
//   LEAD_FROM_EMAIL    Verified sender, e.g. "Varsity Hype <leads@varsityhype.com>"
//
//   LEAD_WEBHOOK_URL   Optional: POSTs the lead as JSON. Used for the "Website Leads" Google Sheet
//                      (integrations/google-sheet-leads.gs); also works with Zapier / Make / HubSpot.
//   LEAD_WEBHOOK_SECRET Password sent with each webhook post; must match WEBHOOK_SECRET in the sheet's script.
//
//   CONFIRMATION_EMAILS Optional: set to "off" to stop the automatic "we got your request" email to the submitter
//
//   ALLOWED_ORIGIN     Optional: e.g. https://www.varsityhype.com — rejects posts from other sites

const { sendConfirmation } = require('./_confirmation');

const MAX_LEN = { fullName: 120, phone: 40, email: 200, organization: 160, location: 160, notes: 4000 };
const ORG_TYPES = { league: 'League', school: 'School', complex: 'Complex', other: 'Other' };

function clean(value, max) {
  return String(value ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max);
}

function validate(body) {
  const lead = {
    fullName: clean(body.fullName, MAX_LEN.fullName),
    phone: clean(body.phone, MAX_LEN.phone),
    email: clean(body.email, MAX_LEN.email),
    orgType: ORG_TYPES[body.orgType] ? body.orgType : '',
    organization: clean(body.organization, MAX_LEN.organization),
    location: clean(body.location, MAX_LEN.location),
    fieldCount: Number(body.fieldCount),
    notes: String(body.notes ?? '').trim().slice(0, MAX_LEN.notes),
  };
  const errors = {};
  if (!lead.fullName) errors.fullName = 'required';
  const digits = lead.phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) errors.phone = 'invalid';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) errors.email = 'invalid';
  if (!lead.orgType) errors.orgType = 'required';
  if (!lead.organization) errors.organization = 'required';
  if (!lead.location) errors.location = 'required';
  if (!Number.isInteger(lead.fieldCount) || lead.fieldCount < 1 || lead.fieldCount > 200) errors.fieldCount = 'invalid';
  return { lead, errors };
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

async function sendEmail(lead, meta) {
  const { RESEND_API_KEY, LEAD_TO_EMAIL, LEAD_FROM_EMAIL } = process.env;
  if (!RESEND_API_KEY || !LEAD_TO_EMAIL || !LEAD_FROM_EMAIL) return false;

  const rows = [
    ['Name', lead.fullName],
    ['Phone', lead.phone],
    ['Email', lead.email],
    ['Type', ORG_TYPES[lead.orgType]],
    ['Organization', lead.organization],
    ['Location', lead.location],
    ['Fields', String(lead.fieldCount)],
    ['Notes', lead.notes || '—'],
    ['Page', meta.page || '—'],
  ];
  const html =
    '<h2>New demo request</h2><table cellpadding="6">' +
    rows.map(([k, v]) => `<tr><td><strong>${k}</strong></td><td>${escapeHtml(v).replace(/\n/g, '<br>')}</td></tr>`).join('') +
    '</table>';

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: LEAD_FROM_EMAIL,
      to: LEAD_TO_EMAIL.split(',').map((s) => s.trim()),
      reply_to: lead.email,
      subject: `New demo request: ${lead.organization} (${ORG_TYPES[lead.orgType]}, ${lead.fieldCount} fields) — ${lead.location}`,
      html,
      text: rows.map(([k, v]) => `${k}: ${v}`).join('\n'),
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
  return true;
}

async function sendWebhook(lead, meta) {
  const url = process.env.LEAD_WEBHOOK_URL;
  if (!url) return false;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'contact',
      secret: process.env.LEAD_WEBHOOK_SECRET || undefined,
      ...lead,
      source: meta.source,
      page: meta.page,
      submittedAt: new Date().toISOString(),
      // Slack-compatible summary line (ignored by other services)
      text: `New demo request: ${lead.fullName} — ${lead.organization} (${ORG_TYPES[lead.orgType]}), ${lead.location}, ${lead.fieldCount} fields · ${lead.email} · ${lead.phone}`,
    }),
  });
  if (!res.ok) throw new Error(`Webhook ${res.status}`);
  // Count it as saved only when the receiver confirms. The Google Sheet script answers {"ok": true};
  // a Google sign-in page or {"ok": false} (both sent with a 200) means the lead was NOT saved.
  const reply = await res.text();
  const confirmed = /"ok"\s*:\s*true/.test(reply) || (!/^\s*[<{]/.test(reply) && !url.includes('script.google.com'));
  if (!confirmed) {
    // Google answers with an HTML page (sign-in screen or script error); pull out the readable part.
    const title = (reply.match(/<title>([^<]*)<\/title>/i) || [])[1] || '';
    const text = reply.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    throw new Error(`Webhook did not confirm. Status ${res.status}. Page title: "${title}". Text: ${text.slice(0, 300)}`);
  }
  return true;
}

module.exports = async function handler(req, res) {
  const allowed = process.env.ALLOWED_ORIGIN;
  if (allowed) {
    res.setHeader('Access-Control-Allow-Origin', allowed);
    res.setHeader('Vary', 'Origin');
  }
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  if (allowed && req.headers.origin && req.headers.origin !== allowed) {
    return res.status(403).json({ ok: false, error: 'Forbidden' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { return res.status(400).json({ ok: false, error: 'Invalid JSON' }); }
  }
  body = body || {};

  // Honeypot: real people never fill the hidden "vh_trap" field. Pretend success for bots, but log it
  // so a false positive (e.g. a browser autofilling the field) shows up in Vercel's logs.
  if (body.vh_trap) {
    console.warn('[contact] honeypot field was filled; treated as spam. email domain:', String(body.email || '').split('@')[1] || '?');
    return res.status(200).json({ ok: true });
  }

  const { lead, errors } = validate(body);
  if (Object.keys(errors).length) return res.status(422).json({ ok: false, errors });

  const meta = { source: clean(body.source, 120), page: clean(body.page, 500) };

  try {
    const results = await Promise.allSettled([sendEmail(lead, meta), sendWebhook(lead, meta)]);
    const delivered = results.some((r) => r.status === 'fulfilled' && r.value === true);
    results.filter((r) => r.status === 'rejected').forEach((r) => console.error('[contact]', r.reason));
    if (!delivered) {
      console.error('[contact] No delivery method succeeded — check environment variables.');
      return res.status(502).json({ ok: false, error: 'Delivery failed' });
    }
    // Confirmation email to the person who submitted. A failure here never fails the request:
    // their lead is already with the team.
    try {
      const NOUNS = { league: 'league', school: 'school', complex: 'complex', other: 'fields' };
      await sendConfirmation({
        to: lead.email, fullName: lead.fullName, noun: NOUNS[lead.orgType] || 'fields',
        summary: [['Organization', `${lead.organization} (${ORG_TYPES[lead.orgType]})`], ['Location', lead.location], ['Fields', String(lead.fieldCount)], ['Phone', lead.phone], ['Notes', lead.notes]],
      });
    } catch (e) {
      console.error('[contact] confirmation email failed', e);
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('[contact]', err);
    return res.status(500).json({ ok: false, error: 'Server error' });
  }
};
