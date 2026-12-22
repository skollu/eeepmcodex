# Owner-only lead operations: private Google Sheet

This supersedes the private-database dashboard workflow. Initial access remains owner only. Setup is in `docs/GOOGLE_SHEETS_LEADS.md`. The existing private Sheet stored both December 22 synthetic submissions. Confirm who will review real enquiries before opening intake.

1. Sign in to the approved Google account with MFA and open the private `EEE Lead Submissions` spreadsheet. Sharing must remain Restricted. Never publish the sheet to the web.
2. Find the Reference ID from the notification using Find or a full-sheet filter. Read owner contact/property details privately in that row. Do not copy them into chat, Git, public logs or analytics.
3. Update only Status and Internal Notes. Status options: New, Contacted, Qualified, Closed, Not Moving Forward. Do not change row reference, time, headers, notification fields or hidden metadata. Sort/filter complete rows, never individual columns.
4. At the start and end of each business day, review all New leads independently of email. Also review pending/failed notifications and sending statuses older than five minutes. Begin follow-up from the stored enquiry even if its email failed.
5. An accepted notification means Resend accepted it, not that it reached the inbox. Inspect delivery/bounce status privately in Resend when needed. No automatic retry worker is active. Do not resubmit the visitor's form or edit metadata to force a retry; request a controlled reference-only retry after checking provider history, especially for uncertain sends older than 24 hours.
6. If Google cannot save, quotas are exceeded, or monitoring cannot be maintained, keep/pause submissions and preserve phone/email alternatives. Do not bypass storage acknowledgement or rate protection.

Before public activation, the owner must demonstrate private synthetic reference lookup, status/notes editing and failure review, and accept the manual monitoring responsibility. Approve retention, archive/backups, incident contacts, account ownership and legal/privacy wording. Hidden columns and protected ranges are conveniences, not substitutes for private sharing. Additional staff require individual, explicitly approved Google access; do not share account credentials.

Old Supabase records and Redis backups remain untouched. Retiring those services or moving their data requires separate approval.

For a direct link in alerts, set the server-only `LEADS_SHEET_URL` to the existing restricted Google Sheets document URL and redeploy. Do not make the Sheet public or share it with new users just to make the link work. If the link is absent or invalid, alerts still include the inquiry type and reference.
