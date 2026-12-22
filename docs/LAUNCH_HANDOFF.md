# EEE Property Management launch handoff

Status on December 22, 2026: keep the current hosting plan and public site unchanged. The public forms and the Apps Script intake gate remain paused. Search indexing remains off. This handoff does not change access, hosting, billing, DNS, deployments or lead records.

## What has been verified

- The protected Vercel preview for the launch changes built successfully. In that preview, Contact and Rental Estimate both show the paused state, use the eeepm.com canonical URLs and tell search engines not to index them.
- In local rendering tests of the exact preview commit, turning the flag on showed both forms and removed the pause copy. Turning it off hid both forms; search indexing stayed off in both cases.
- With the live Google connector open only for an isolated local test, one synthetic Contact inquiry and one synthetic Rental Estimate both returned a successful storage acknowledgement. Both rows were verified in the private Sheet. Resend accepted both reference-only notifications to the team address.
- Both forms also succeeded from the browser on a sign-in-protected staged Production deployment. The two synthetic rows were verified in the private Sheet, and the owner confirmed both email notifications arrived.
- The Google connector was paused again. Both public API routes were then checked and explicitly rejected submissions as paused. No live customer intake was enabled.
- The Google Apps Script source and fixture tests in this change are carried forward from the local integration. They are a reviewable baseline, not a byte-for-byte export or a new deployment of the hosted script.

## Before opening public intake

1. Keep the current Vercel Hobby plan and public intake paused. Open business intake only on a hosting plan that permits commercial use. Treat search indexing as a separate launch decision.
2. The owner has confirmed delivery for both staged tests. For future tests, confirm inbox delivery or check the receipt in Resend; provider acceptance alone is not proof of inbox delivery. Confirm who checks the private Sheet and whether named additional reviewers need access. Keep sharing Restricted and do not grant access without approval.
3. Review the launch change and deploy the selected release with both intake gates off first. Confirm the working domain, fallback phone and email links, paused form pages, explicit API pause and no-index state. Do not assume that a saved Vercel environment variable applies until the correct deployment is ready and verified.
4. In an authorized isolated or protected environment, verify both forms from the deployed browser through private row storage and email delivery. Verify a safe repeat request, consent, and the missing-storage failure message. If preview secrets are absent, use a dedicated approved test configuration. Do not add production secrets to an unapproved environment or remove access protection.
5. Obtain separate approval for permanent public intake and search indexing. For intake, verify that the first authorized synthetic submission through each production form is stored and that the team can locate it. Retain phone and email alternatives throughout.

## If intake needs to stop

Set Apps Script `INTAKE_ENABLED=false` to stop hosted writes. Set `LEAD_SUBMISSIONS_ENABLED=false` in the affected Vercel environment and redeploy the intended release so the website hides both forms and its APIs explicitly reject submissions as paused. Verify both routes and fallback contact links. Do not delete lead records during rollback.

See [Production services](../PRODUCTION_SERVICES.md), [private Sheet setup](GOOGLE_SHEETS_LEADS.md) and [owner lead operations](LEAD_OWNER_OPERATIONS.md).
