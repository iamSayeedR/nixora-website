# Nixora Early-Access First-Touch Traffic Tracking

## Overview
This system provides lightweight, privacy-conscious **first-touch traffic attribution** exclusively for Nixora's Early Access page (`/early-access`) using **zero paid services** and **Google Sheets** (`Nixora Marketing Analytics`) via a free Google Apps Script Web App.

## 1. First-Touch Attribution & 90-Day Retention
- **Storage:** First-party `localStorage` (`nixora_ft_attribution`) paired with a first-party `SameSite=Lax` cookie fallback (`nixora_ft_attr`).
- **Retention Period:** **90 days** (`90 * 24 * 60 * 60 * 1000` ms).
- **Rules:**
  - The first identifiable source (`utm_source`, or external `document.referrer` if no UTM is present) is recorded with `utm_medium`, `utm_campaign`, `utm_content`, and optional `utm_term`.
  - If no UTM or external referrer is present, the visit is classified as `Direct`.
  - Once an unexpired first-touch record exists, **subsequent Direct visits or visits from other platforms never overwrite it**.
  - After 90 days, the record expires and a subsequent visit can establish a new first-touch source.
- **Supported Platforms:** `LinkedIn`, `X (Twitter)`, `Reddit`, `Hacker News`, `Indie Hackers`, `Direct`, `Other / Unknown`.

## 2. Unique Visitor & Duplicate Prevention
- **Unique Visitor Definition:** One browser/device per calendar day (`YYYY-MM-DD` UTC) on `/early-access`, tracked via a daily non-identifying dedup flag (`nixora_ea_visit_dedup`) in `localStorage`.
  - Page refreshes, component re-renders, or repeat visits on the same day do **not** increment visitor counts.
  - No persistent cross-day personal visitor ID or profile is created.
- **Unique Registration Definition:** When the existing Early Access form (`#waitlist-form` in `src/components/EarlyAccess.astro`) succeeds, it dispatches `nixora:ea_form_success`. Failed submissions never fire this event.
  - Client-side `nixora_ea_reg_dedup` + in-memory guard prevent double-counting.
- **Server-Side Idempotency:** Every event includes a unique `eventId`. Google Apps Script uses `LockService.getScriptLock()` and `CacheService.getScriptCache()` to ignore duplicate `eventId` deliveries.

## 3. Privacy & Security
- **Zero PII in Analytics:** Names, email addresses, form inputs, raw IP addresses, and precise locations are never stored in attribution state or sent to `Nixora Marketing Analytics`. The Apps Script endpoint explicitly rejects any payload containing PII keys (`name`, `email`, `phone`, `ip`, `address`).
- **No Third-Party Trackers:** No advertising cookies or cross-site tracking.
- **No Exposed Credentials:** No Google API keys or service-account secrets exist in frontend code.

## 4. Google Sheets Setup (`Nixora Marketing Analytics`)
1. Create a Google Sheet named **Nixora Marketing Analytics**.
2. Open **Extensions -> Apps Script** and paste the contents of `google-apps-script/NixoraMarketingAnalytics.gs`.
3. Run `setupSheets()` once to automatically create all 5 tabs with frozen bold headers:
   - **Daily Traffic:** `Date | Platform | Medium | Campaign | Content ID | Visitors`
   - **Early-Access Registrations:** `Date | First-Touch Platform | Medium | Campaign | Content ID | Successful Registrations`
   - **Campaign Performance:** `Campaign | Platform | Total Visitors | Total Registrations | Conversion Rate`
   - **Daily Summary:** `Date | Total Visitors | Total Registrations | Overall Conversion Rate | Top Traffic Source`
   - **A/B Testing:** `Experiment ID | Variant | Visitors | Registrations | Conversion Rate`
4. Click **Deploy -> New deployment -> Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
   - Copy the deployed Web App URL (`https://script.google.com/macros/s/.../exec`).
5. Set the environment variable in Vercel (and `.env` locally if testing live):
   - `PUBLIC_NIXORA_ANALYTICS_URL=<your-web-app-url>`
6. Redeploy the site.

## 5. UTM & A/B Testing URL Examples
- **LinkedIn:** `https://nixora.co.in/early-access?utm_source=linkedin&utm_medium=social&utm_campaign=launch&utm_content=post_1`
- **X (Twitter):** `https://nixora.co.in/early-access?utm_source=x&utm_medium=social&utm_campaign=launch&utm_content=thread_1`
- **Reddit:** `https://nixora.co.in/early-access?utm_source=reddit&utm_medium=community&utm_campaign=launch&utm_content=r_sideproject`
- **Hacker News:** `https://nixora.co.in/early-access?utm_source=hackernews&utm_medium=community&utm_campaign=launch&utm_content=show_hn`
- **Indie Hackers:** `https://nixora.co.in/early-access?utm_source=indiehackers&utm_medium=community&utm_campaign=launch&utm_content=milestone_1`
- **A/B Variant Override:** Append `&ab_exp=hero_copy&ab_var=variant_b` (defaults to `early_access_default` / `control`).
