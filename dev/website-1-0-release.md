# Website 1.0 release gates and rollback

**Status: not cleared for public deployment.** The release-prep branch is for review only. It disables Git-triggered Vercel deployments and makes the hosted Auth wrapper return a generic 503 unless its production configuration is explicitly enabled and identifies a distinct production Supabase project. The local HTTPS launcher remains isolated to sume-dev; it uses the shared Auth handler directly.

## Verified in preparation

- Both original store badges and generic links are present. The app is clearly described as not yet available; no published listing, real fleet availability, payment or booking is implied.
- The shared script no longer runs or includes the browser-only authentication, demo-data seeding, legacy submissions, survey data reads, or mock staff reporting. The browser only stores theme and language preferences at runtime. Account cleanup is explicit, targets a fixed set of older keys, never reads their values, and preserves preferences. No existing storage was modified by this preparation.
- The survey questionnaire and map markup remain in an inert HTML template with the original styling. The [historical map implementation](https://github.com/moncefkara/Sumev2/blob/1a86546c0631452b04f3969a30c49eac6dec36ba/script.js) is retained in Git, not shipped as a runnable feature. Future implementation should reuse the presentation, not the old local submission or reporting paths. Consent, Turnstile, five attempts per IP per ten minutes, idempotency, a five-respondent reporting threshold, and 12-month raw retention are separate gates. No hosted migration was applied.
- 12 unit/handler tests passed, including a stubbed Supabase profile check, CSRF, legacy session rejection, session refresh across tabs, and hosted configuration denial. The static build passed; 14 JavaScript syntax checks and 82 local HTML references passed. The build did not contain legacy backend, server, SQL, test or environment files.
- Isolated Chromium smoke: 13 routes at frame widths 1440/768/390 px, with no measured document overflow or completed visible broken images. Original badges loaded. The mobile menu opened/closed with Enter/Escape and exposed Sign Up. The synthetic rider flow verified profile menu and Escape, verified-email display, display-name save/refresh/cancel, French/Arabic/English, Arabic RTL, light/dark/system preferences and profile hidden after logout. The closed survey had no active form.
- Read-only local HTTPS session/profile calls returned 200 signed out and 401 signed out, respectively. No sume-dev account login, email, or profile write was attempted. Disposable pgTAP and full HTTPS integration suites were not rerun in this environment. Actual Supabase settings, cookie behavior on Vercel, production credentials/authentication and personal Safari acceptance are **not verified**.

## Owner acceptance on sume-dev

1. In the Terminal running the old local preview, stop it. From this checkout, run `node --env-file=.env.sume-dev dev/serve-local-auth.mjs`.
2. In Safari open [local login](https://localhost:4443/account.html?mode=login), and use the already verified test rider. Do not resend confirmation by default. Confirm the header icon replaces Sign Up, persists on a reload, and opens My SUME.
3. In [My SUME](https://localhost:4443/me.html), save a non-identifying label, reload, cancel a second edit, then log out. Refresh and confirm private content stays hidden. Share only pass/fail and visible error text, never passwords, email links or codes.
4. Then run the real recovery/reauthentication and staff TOTP role checks in the development runbook. Run the disposable Supabase/pgTAP suite before the release decision.

## Production requirements (not configured or approved here)

| Area | Required before publication |
| --- | --- |
| Vercel | Node 24; intended production project, domain and Git source verified; explicit rollout of the reviewed commit after all gates. Confirm static output and API routing, the trusted ingress IP header, the default-deny Auth wrapper, TLS, and effective security headers on the intended runtime. No automatic Git deployments from this candidate. |
| Server environment | Use production-scoped `SUME_APP_ORIGIN`, `SUME_AUTH_PRODUCTION_PROJECT_REF`, `SUME_AUTH_PROJECT_URL`, `SUME_AUTH_PUBLISHABLE_KEY`, and server-only `SUME_AUTH_SERVER_KEY`, `SUME_SESSION_ENCRYPTION_KEY`, and `SUME_RATE_SECRET`. The last two are distinct 32-byte base64url values. Only set `SUME_AUTH_ENABLED=1` after the release gates. Never set the local Auth test flag or copy sume-dev keys into production. |
| Supabase | Confirm the distinct production project and review the exact four migrations, RLS, exposed schemas, revocation, and mandatory MFA before any production change. Require confirmed email, matching password policy and templates, approved sender/SMTP, exact origin/redirect URLs and provider-side abuse protection. Verify rider/staff access, expiry, recover/change/deletion, cookie flags and CSRF on approved staging. BFF rate limiting does not cover direct provider requests. |
| Privacy and operations | Approve actual privacy and terms, contact/support routing, retention/deletion/backup practices, and incident ownership. Preserve the release rollback target. Remaining defects include mixed-language legacy account/security text, incomplete Safari/Firefox/accessibility coverage, and unverified fleet/third-party asset and store usage details. |

## Existing public prototype and containment

The publicly accessible Account and Survey pages still return 200 and display the legacy account description and survey form. The secure session endpoint returns 404. No live form was submitted or bypass attempted. Do not enter credentials or personal data in the old prototype. Seek separate authorization for immediate containment: remove public traffic to the old prototype or use a narrowly reviewed routing/maintenance change that blocks old account, survey and staff functionality and its dependencies. Verify from an unauthenticated browser without weakening access controls. Do not treat the older prototype as an acceptable public rollback.

## Controlled deployment and rollback, after approval

1. Record the tested commit, correct Vercel project, deployment ID, approved production Supabase reference, and a known-safe maintenance/rollback target. Back up under the agreed privacy procedure. Do not introduce a schema or role change without separate approval.
2. Have the owner provision private environment values and approved Supabase configuration. Test the candidate in an approved non-production environment first. Review all gates and obtain explicit confirmation before the production-domain change.
3. Deploy the approved commit deliberately, verify `/build-info.json`, canonical TLS, actual Auth behavior, RLS/staff boundaries, and closed survey at the intended domain. Do not promote the previous auth-disabled preview. Keep a rollback operator available.
4. If a security or functional check fails, remove public access to the suspect release and route back to the verified safe deployment or maintenance page. Do not restore browser-stored Auth or survey intake. Avoid destructive database rollback; investigate, rotate credentials or revoke sessions if exposure is confirmed, and record the incident.
