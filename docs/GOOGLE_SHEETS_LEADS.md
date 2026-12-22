# Private Google Sheets lead intake

This replaces the unpublished Supabase/Upstash integration. Website design, approved copy, Sanity content and AppFolio links are unchanged. The launch preview uses the same website flag for the form UI and API. Apps Script has its own intake flag. See the launch handoff for current settings. No existing lead records or provider accounts are deleted or migrated.

## What the owner uses

One private Google spreadsheet, with a `Leads` tab. The first columns are Reference ID, Submitted At, Lead Type, Owner Name, Email, Phone, Property Address, Status and Internal Notes. Additional form answers and notification status follow. Status has a dropdown: New, Contacted, Qualified, Closed, Not Moving Forward. Internal metadata columns are hidden for convenience, not as a security control.

The site server sends signed requests to a small Google Apps Script connector. The script writes the sheet, serializes duplicate checks using a script-wide lock, and keeps short-lived hashed rate counters in persistent Script Properties. Resend remains the notification service; messages contain the submission type/reference only, not visitor details. There is no public sheet-reading endpoint, browser Google credential, Supabase connection, Redis connection or in-memory rate-limit fallback in the active website code.

## Owner-assisted Google setup for a new connector

The existing EEE connector and private Sheet already passed a synthetic storage test. Do not recreate or change either to follow these instructions. They apply to a deliberate setup or replacement.

1. Use an EEE-controlled Google account with MFA. Create a **new blank private spreadsheet** named `EEE Lead Submissions`. Sharing must be **Restricted**, owner only initially. Do not publish to the web or turn on Anyone with the link. Do not share the Apps Script project with general content editors.
2. Open Extensions > Apps Script from that spreadsheet. Use the reviewed `google-apps-script/Code.gs` source and `google-apps-script/appsscript.json` manifest. No npm package or service account is required.
3. In Apps Script Project Settings > Script Properties, enter `SPREADSHEET_ID` (from the private sheet URL), `SHARED_SECRET` (a securely generated random secret, at least 32 characters), and `INTAKE_ENABLED=false`. Never put the secret into code, a spreadsheet cell, chat, or Git.
4. Review the Google authorization screen, then run `setupLeadSheet` once. It creates the empty `Leads` tab/header/dropdown and refuses to overwrite an existing nonempty tab. The explicit OAuth scope is Google spreadsheets; this scope can access the owner's spreadsheets, not just one file. Review that account-level scope before consent, or use an EEE-controlled account dedicated to intake. The code pins writes to the configured spreadsheet. It does not request Gmail/Drive-wide scopes.
5. Review and authorize deployment as a versioned **Web app**, executing as the owner. To accept server requests without an interactive Google session, the script URL must be callable by **Anyone**. This setting applies to the connector, **not spreadsheet sharing**. The code rejects unsigned/stale requests and all GET/read operations. This is a security-sensitive deployment approval step; do not enable it without owner confirmation and code review. If Workspace policy disallows it, stop; do not weaken the spreadsheet's sharing to bypass policy.
6. Save the `/exec` deployment URL and the same signing secret in the ignored local `.env.local` and authorized Vercel environments as `GOOGLE_LEADS_SCRIPT_URL` and `GOOGLE_LEADS_SHARED_SECRET`. Keep `LEAD_SUBMISSIONS_ENABLED=false`. Retain `LEAD_FINGERPRINT_SECRET`, `RESEND_API_KEY`, and `RESEND_FROM_EMAIL` server-side. Nothing uses NEXT_PUBLIC_. Do not upload the entire existing .env.local; it contains retired credentials.
7. For an isolated synthetic local test only, temporarily set Apps Script `INTAKE_ENABLED=true` and enable the Next API gate **only in the local test process**. Shared/deployed forms stay paused. Turn the script gate back off afterward until activation approval.
8. Perform the hosted acceptance checklist below. Then separately review the diff, deployment configuration and staging/browser results before enabling public forms. Redeploying a script version or website is not automatic approval to launch.

## Saving, retries and email

Google Sheet success requires a flushed write and a read-back reference/fingerprint/status match. A timeout, quota error, invalid acknowledgement, lock failure or Google error returns a generic failure, never a success page. An uncertain write may already exist; retry uses a source/payload HMAC and ten-minute window to return the existing reference under the same lock. Identical submissions outside that window are new enquiries. A single script deployment is essential: do not attach separate script projects to the same sheet, because their locks would not coordinate.

This is an acknowledged Google Sheet write, not a relational database transaction. Editing/deleting/sorting individual cells while intake runs can corrupt row associations. Use full-row filters/sorts, never sort a partial column range. Do not change headers, reference, submitted time, fingerprints, notification fields or hidden metadata. For live enquiries, change only Status and Internal Notes. Visitor-controlled formula prefixes are escaped and text fields formatted as text.

Storage happens before Resend. Failed email retains the row and records a fixed failure code. Tokenized five-minute notification leases prevent competing sends; max five attempts; accepted notifications cannot be claimed again. Sends use the existing per-reference Resend idempotency key. Automatic retries after 24 hours are blocked; inspect provider history first. A provider-accepted notification is not proof of inbox delivery. There is no scheduled retry worker or bounce/delivery webhook in this pass. Owner must review New and pending/failed/stale-sending rows daily, independently of email, or approve/test automated monitoring before activation.

## Rate limiting and realistic limits

Five requests per source/IP hash per minute, stored persistently in Google Script Properties and serialized by the same lock. Raw IP addresses are not sent to Google. Expired counters are pruned on use; at 1,000 concurrent active counters, the connector fails closed. Google quota/service/lock errors block intake; they never silently remove protection. Do not remove the throttle to make a quota error pass.

This design is for low-volume enquiries, not high-throughput or denial-of-service protection. Each form attempt uses Google executions even when invalid; attackers can also consume execution quota by hitting the public connector. HMAC prevents unauthorized data access/writes but cannot prevent quota exhaustion. Use appropriate host/WAF protections and verify trustworthy IP headers on the actual deployment. The sheet caps at 4,999 lead rows; archiving and retention need an owner-approved process before reaching that cap. No automatic lead deletion is implemented. Google account storage/quota changes, suspension, owner departure or manual file deletion can interrupt intake. Backups, retention and ownership remain owner responsibilities.

## Tests

`pnpm test:leads` runs actual Apps Script source in local service fixtures plus both Next form routes and their Google/Resend adapters. It tests signed/stale/invalid request denial, no read operation, locking, formula injection, duplicate protection, ambiguous writes, email failure/recovery, rate limits, safe redirects and generic error output. These are **not live Google authorization, sharing, concurrency, durability, quota, delivery or browser tests**.

Before activation, run or confirm these checks with synthetic data:

- Anonymous spreadsheet/export URLs and GET/unsigned/tampered/stale connector requests cannot retrieve or insert data. Check actual sharing and no public publishing.
- Both real local form requests create exactly one readable private row before success, including retry/lost-ack and concurrent duplicate scenarios.
- Missing/unavailable Google storage never displays success; row persists despite email failure; actual notification arrives in team@eeepm.com.
- Sixth request is denied across server instances; counter resets; unavailable service/quota fails closed. Confirm limits/latency are reasonable for the account.
- Owner can locate a synthetic reference, change status and notes, and monitor notification failures. Consent/MFA and ownership confirmed.
- Actual deployed browser/HTTP behavior and analytics/bundle privacy checked. Forms remain paused until all critical tests pass.

Do not delete Supabase rows/projects, Redis backups, or old credentials as part of this replacement. Account retirement and any data migration require a separate reviewed decision. Historical provider guides and SQL are retained as retired evidence, not current setup instructions.

## Primary references

- Google web app execution/access: https://developers.google.com/apps-script/guides/web
- Lock/flush semantics: https://developers.google.com/apps-script/reference/lock/lock
- Script Properties: https://developers.google.com/apps-script/guides/properties
- ContentService redirects: https://developers.google.com/apps-script/guides/content
- Account quotas (verify at setup): https://developers.google.com/apps-script/guides/services/quotas
