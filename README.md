# Varsity Hype website

Marketing site for [varsityhype.com](https://www.varsityhype.com). It's static pages plus two Vercel serverless functions for the lead forms. There's no build step.

## How it works

- Each page is a `*.dc.html` file. `support.js` loads React (self-hosted in `vendor/` and checked against SRI hashes) and renders the page in the browser. Shared pieces (`Nav`, `Footer`, `Connectivity`, `PageStub`) are fetched from the site root at runtime.
- `vercel.json` maps clean URLs to the page files. Where the old Wix site had a URL, it's reused so existing links and search rankings carry over (for example `/sports-complexes-live-streaming`).
- `api/contact.js` handles the Contact / Book a Demo form. `api/plan-your-complex.js` handles the "Plan your complex" form on the Sport Complexes page.

### What happens when a form is submitted
1. The page checks the fields, then posts to the function. A hidden honeypot field drops spam bots.
2. The function validates everything again and emails the lead to `LEAD_TO_EMAIL` (hello@varsityhype.com) through Resend. Hitting Reply answers the person directly. If `LEAD_WEBHOOK_URL` is set, the lead is also posted there.
3. The person gets a branded "We got your request" confirmation email (`api/_confirmation.js`). Replies go to hello@. If this email fails, the request still succeeds.
4. The lead is added as a row in the private **Varsity Hype — Website Leads** Google Sheet (Stage dropdown: Contacted / Active / Closed / Lost, plus a Notes column). Setup steps are at the top of `integrations/google-sheet-leads.gs`.
5. The page shows the on-screen "Thanks, [first name]!" message. If delivery fails, it asks them to try again or email hello@.

| URL | Page |
|---|---|
| `/` | Home |
| `/live-stream`, `/on-demand`, `/team-management`, `/white-label`, `/solutions` | Solutions |
| `/sports-complexes-live-streaming`, `/parks-and-rec-live-streaming`, `/school-sports-live-streaming`, `/league-live-streaming`, `/live-streaming-for-coaches`, `/varsityhype-athletes`, `/parents-and-fans-live-streaming` | Who it's for |
| `/football`, `/lacrosse`, `/youth-baseball-live-streaming`, `/softball`, `/tennis-live-streaming` | Sports |
| `/about-varsityhype`, `/contact`, `/blog`, `/learning-center`, `/download-varsityhypeapp` | Resources |

Redirects: `/youth-sports-live-streaming-faq` → `/learning-center#faq`.

## Deploy on Vercel

1. In Vercel, choose **Add New → Project** and import this repo.
2. Set Framework Preset to **Other**. Leave the build command empty and the output directory as the default (root).
3. Add environment variables (Settings → Environment Variables). Set at least one delivery method:
   - `RESEND_API_KEY`: [Resend](https://resend.com) key for emailing leads
   - `LEAD_TO_EMAIL`: where leads go, e.g. `hello@varsityhype.com`
   - `LEAD_FROM_EMAIL`: a verified sender, e.g. `Varsity Hype <leads@varsityhype.com>`
   - `LEAD_WEBHOOK_URL`: the Google Sheet script's Web app URL (see `integrations/google-sheet-leads.gs`)
   - `LEAD_WEBHOOK_SECRET`: the password that script checks (same value as its `WEBHOOK_SECRET`)
   - `ALLOWED_ORIGIN`: optional; e.g. `https://www.varsityhype.com`
   - `CONFIRMATION_EMAILS`: optional; set to `off` to stop the automatic confirmation email to submitters

   In Resend, verify the varsityhype.com domain (it gives you DNS records to add) so emails come from your own address and don't land in spam.
4. Deploy, then add `varsityhype.com` and `www.varsityhype.com` under Settings → Domains.

The forms only send real requests on `varsityhype.com`, `*.vercel.app` and `localhost`. Anywhere else they show a simulated success.

## Local preview

```
npx vercel dev
```

Or, for the pages only: `python3 -m http.server` and open `/Home.dc.html`.

## To do before launch

- [ ] **Replace placeholder images:** `assets/hero-field.png` (temporarily a softball frame) and `assets/web-platform.png` (a blank placeholder). The originals are in the design project but were too large to export.
- [x] Blog covers are hosted in `assets/blog/`. Three posts (Hype Minute ×2, Behind the Hype) are archived in `Blog.dc.html` (`archived: true`); move their covers into `assets/blog/` before un-archiving, and set `showSeries: true` to bring back the series band.
- [ ] **White Label example:** fill in the real Fort Worth Country Day details (colors, URL) in the `EXAMPLE` and `BRANDS` blocks of `White-Label.dc.html`.
- [ ] **Confirm stats:** the site uses 1M+ / 3,000+ / 550+. The old app page said 4M+ / 5,000+ / 800+.
- [ ] **SEO (optional):** pages render client-side. Consider prerendering later if search ranking matters.
