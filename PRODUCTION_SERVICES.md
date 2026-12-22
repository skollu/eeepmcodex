# Production services: private Google Sheet integration

Current lead intake design: private Google Sheet + signed Apps Script connector + Resend. Sanity remains the public-content CMS. Supabase and Upstash are no longer used by the active app. Existing provider data/accounts and ignored credentials have not been removed or migrated.

## Configuration

Keep `LEAD_SUBMISSIONS_ENABLED=false` until private sharing, hosted storage, notification, rate-limit and deployed browser checks pass and activation is approved. On the launch preview, the public forms and API handlers both follow this server flag. The Apps Script intake flag is a separate safety gate. Phone/email alternatives stay available. Do not deploy or change DNS merely because the build succeeds.

Required server-only environment variables:

- `GOOGLE_LEADS_SCRIPT_URL`: reviewed versioned Apps Script `/exec` endpoint.
- `GOOGLE_LEADS_SHARED_SECRET`: random signing secret, matching the private script property.
- `LEAD_FINGERPRINT_SECRET`: random HMAC secret, at least 32 characters.
- `RESEND_API_KEY`: sending-only credential.
- `RESEND_FROM_EMAIL`: verified sender.
- `LEAD_SUBMISSIONS_ENABLED`: false until activation approval.

None may use NEXT_PUBLIC_. Script Properties also hold `SPREADSHEET_ID`, `SHARED_SECRET` and `INTAKE_ENABLED=false`. Script execution must be owner-authorized; the spreadsheet itself remains Restricted, never publicly shared/published. Full setup, limits and acceptance checklist: `docs/GOOGLE_SHEETS_LEADS.md`.

The app requires an acknowledged Sheet append/read-back before success. Failed or ambiguous storage returns 503. A ten-minute locked fingerprint check reuses a saved reference after retries. Resend failure retains the row and records failure; notifications to team@eeepm.com include the inquiry type, reference and an optional link to the restricted Sheet, never customer details. Provider acceptance is not inbox delivery. No automatic email reconciliation worker is active; owner monitoring must be approved and verified.

Rate limits use persistent Google Script Properties, hashed keys and the same script-wide lock: five requests per source/IP hash per minute. No Redis or memory fallback. Missing/unavailable Google settings or quotas fail closed. This is low-volume abuse throttling, not a DDoS defense. See the guide for execution-quota and row-cap limitations.

## Sanity and public content

Keep the existing `/admin` Studio architecture. Public identifiers: `NEXT_PUBLIC_SANITY_PROJECT_ID` and `NEXT_PUBLIC_SANITY_DATASET`. Optional server-only editorial read token: `SANITY_API_READ_TOKEN`. Lead records must never be stored in public Sanity; Sanity editors do not automatically gain access to the private spreadsheet.

Retain authorized editor accounts and correct CORS origins: local preview origins, active Vercel previews, and approved production origins. Do not change CORS, DNS or domain settings as part of the local storage replacement. Historical Sanity cleanup is independently verified, not performed by this code.

## Indexing and analytics

`NEXT_PUBLIC_SITE_URL` controls canonical host; `SITE_INDEXING` defaults disabled, and Preview always stays noindex. Production indexing needs a separately reviewed activation. `NEXT_PUBLIC_GA_MEASUREMENT_ID` enables GA4. Existing approved hooks are retained: rental_estimate_started, rental_estimate_submitted, contact_form_submitted, phone_clicked, email_clicked, whatsapp_clicked, available_rentals_clicked, owner_portal_clicked; lead_magnet_downloaded remains reserved until its UI exists. Never send form values, names, contact details, messages or property addresses to analytics.

## External links and verification

Preserve existing AppFolio Rentals, Owner Portal and Tenant Portal destinations. No AppFolio lead API, new tenant destinations or website redesign is introduced.

Run `pnpm diagnostics` for names/presence only and `pnpm test:leads` for local fixture tests. Build/typecheck are required but do not prove live Google storage, restricted sharing, actual inbox delivery, or deployed privacy. Owner-only operations: `docs/LEAD_OWNER_OPERATIONS.md`.

Keep `.env.local` ignored and server secrets out of browser bundles, logs and Git. Retired provider credentials can remain unused until a separate retirement/rotation decision; never upload the whole local env file. No lead retention purge is scheduled. Before real enquiries, confirm Google account ownership and MFA, named staff access, retention and backups, and the daily monitoring owner.
