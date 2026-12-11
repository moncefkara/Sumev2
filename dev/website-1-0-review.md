# SUME Website 1.0 development review

## Implemented in this worktree

- My SUME has a server-session-driven header and a rider dashboard with verified read-only email, a persisted display name, links to existing password and account-deletion controls, device language and appearance, and an inactive membership state. The existing `public.profiles` grants and RLS remain unchanged. The server uses the rider's session token and filters the row to the verified rider; the public key is not used as a privileged credential. No hosted migration is required.
- The local Home and About pages explain the proposed service. Partnerships, Membership, and Community FAQ are informational. Unsupported store, contact and social links were removed. Contact, Support, Community and Survey do not accept submissions. Retained survey markup is inside an inert template; the prior server/database blocks remain in place.
- Existing Auth limits, CSRF rules, staff MFA and scoped legacy-data cleanup are unchanged. The public deployment is untouched and still differs from this development worktree.

## Queued decisions and release checks

| Area | Confirm before opening it |
| --- | --- |
| Rider data | Verify real display-name persistence in sume-dev. Decide whether separate legal names, phone or photos serve a real purpose. Verified email change needs a tested two-address flow and reauthentication; don't add a client-side replacement. Consider synchronized language/theme only if needed. |
| Partner and support intake | Confirm a company-controlled contact address, response owner, verified social destinations and retention procedure. Implement explicit server submissions, validation, abuse limits and delivery confirmation before reopening forms. |
| Research and community | Survey stays closed until separately authorized, even after the site is approved. Verify account-only intake, server-side Turnstile, five attempts per IP per ten minutes, idempotency, minimum five distinct respondents, consent/access controls and a 12-month raw-data purge. For public contributions, define moderator permissions, review states, notices and an appeal/removal path. |
| Membership | Approve plan terms and benefits before stating them publicly. When needed, use server-owned subscription status and entitlements, append-only event IDs, and a durable record of renewals/cancellations; sharing with the app remains a future integration. No payments or assumed memberships in development. |
| Staff operations | Finalize the owner/admin access matrix before exposing operational records. Use existing MFA, audited writes and household-safe aggregate reports, not broad access to individual research records. Validate actual role provisioning in sume-dev. |
| Legal and release | Confirm the company identity, approved Privacy/Terms/Safety pages, incident contacts, managed SMTP, staged runtime headers, rate limits, protected data retention and backup/deletion handling. Review verified test results and rollback steps. Decide separately whether to take the legacy public account and survey entry points offline. No production actions under the current instruction. |

Run `npm test` plus the disposable Auth integration/pgTAP suites before release. Synthetic browser tests do not prove real Supabase profile policy behavior. Follow [owner acceptance](supabase-phase-3-1.md#my-sume-v1-acceptance) on the locally restarted HTTPS preview. No live operation, payment, secret or personal test data belongs in these reports.
