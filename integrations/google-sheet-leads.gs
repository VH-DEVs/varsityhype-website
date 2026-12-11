/**
 * Varsity Hype — Sales
 *
 * Receives form submissions from the website (api/contact.js and api/plan-your-complex.js)
 * and adds each one as a new row on the "Leads" tab of this Google Sheet.
 *
 * Setup (once):
 *   1. In the sheet, open Extensions → Apps Script, delete what's there, paste this file, save.
 *   2. Project Settings (gear icon) → Script Properties → Add property:
 *        WEBHOOK_SECRET = a long random password (the same value goes in Vercel as LEAD_WEBHOOK_SECRET)
 *   3. Deploy → New deployment → type "Web app"
 *        Execute as: Me    Who has access: Anyone
 *      Approve the permissions, then copy the Web app URL.
 *   4. In Vercel, add LEAD_WEBHOOK_URL = that URL and LEAD_WEBHOOK_SECRET = the same password. Redeploy.
 *
 * "Anyone" only means the website can reach this script. Without the secret, posts are ignored,
 * and the sheet itself stays private to the people you share it with.
 */

const SHEET_ID = '1W557EMKQng2Nz52uaI8u--rBd4HpnZI_QSu9TgiKJE4'; // the "Varsity Hype — Sales" sheet
const SHEET_NAME = 'Leads';
const FORM_NAMES = { 'contact': 'Book a Demo', 'plan-your-complex': 'Plan your complex' };
const TYPE_NAMES = { league: 'League', school: 'School', complex: 'Complex', other: 'Other' };

function doPost(e) {
  let data;
  try {
    data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return reply({ ok: false, error: 'bad json' });
  }

  const secret = PropertiesService.getScriptProperties().getProperty('WEBHOOK_SECRET');
  if (!secret || data.secret !== secret) return reply({ ok: false, error: 'unauthorized' });

  // Open the sheet by its ID so this works whether the script lives inside the sheet or on its own.
  const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
  if (!sheet) return reply({ ok: false, error: 'missing Leads tab' });

  const isComplex = data.type === 'plan-your-complex';
  // Columns: Received | Form | Stage | Name | Organization | Type | Location | Fields | Email | Phone | Message | Notes | Page
  const row = [
    new Date(),
    FORM_NAMES[data.type] || data.type || 'Website',
    '',                                                   // Stage: you set this from the dropdown
    data.fullName || '',
    (isComplex ? data.complexName : data.organization) || '',
    isComplex ? 'Complex' : (TYPE_NAMES[data.orgType] || ''),
    data.location || '',
    data.fieldCount || '',
    data.email || '',
    data.phone ? "'" + data.phone : '',                   // keep phone numbers as text
    data.notes || '',
    '',                                                   // Notes: for your team
    data.page || '',
  ];

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    sheet.appendRow(row);
  } finally {
    lock.releaseLock();
  }
  return reply({ ok: true });
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
