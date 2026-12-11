# SUME Supabase migration: Phase 2 review

This records the original review proposal. The [validation and corrections](supabase-phase-2-validation.md) supersede its survey intake and staff research permissions.

## Environment and Auth

- Serve the repository over loopback HTTP, for example `python3 -m http.server 4173 --bind 127.0.0.1`. The local client accepts only `localhost`, `127.0.0.1`, and IPv6 loopback. It uses the sume-dev publishable key from `dev/supabase-config.js`. No production URL, key, default, or environment toggle is available to this build. A later production build must use a separately supplied configuration and exclude `dev/`.
- `account.html` uses Supabase Auth for email/password sign-up, sign-in, and sign-out. No passwords or auth sessions are stored by the site; the SDK session is in memory only. Leaving the page or reloading requires signing in again. No legacy credential is read, copied, or used as a fallback. Existing browser data is not erased.
- Before exercising sign-up, enable email confirmation in sume-dev and allowlist the exact local confirmation return URL (`http://127.0.0.1:4173/dev/auth-confirmed.html` for the example server). The confirmation page discards redirect credentials and sends the user back to sign in. Use a controlled test inbox, and verify the site's default redirect and dev mail delivery settings. Do not test with real rider credentials.
- Staff dashboards fail closed. Even a successful Supabase sign-in does not unlock them or read private rows. A later cutover must implement MFA, use the effective server-side role and handle expiry/revocation. No fake roles are inferred from email or client metadata.
- Verified: the browser connection check reached the sume-dev Auth gateway and returned HTTP 200, using only the publishable key. The account page loaded, and sign-up/login navigation was tested without entering or submitting credentials. The two migrations and test file passed PostgreSQL syntax parsing, including the PL/pgSQL functions and SQL-language function bodies. No database migration, Auth account creation, or role assignment was performed.

## Form Inventory

| Current surface | Phase 2 treatment |
| --- | --- |
| Rider account and `backend.js` credential helpers | Supabase Auth replaces local sign-in and registration. Local credential APIs are removed or fail closed where old staff UI still calls them. |
| Survey and location picker | Still local. The proposed submission RPC maps existing choice values to typed columns, splitting free-text equipment from preset selections. It deliberately does not accept the existing optional name or email fields. Update the form and disclosure before cutover. |
| Beta test and product updates checkboxes | Still local. The proposed RPC records separate opt-in events only for a verified signed-in account. An unchecked box does not revoke earlier consent; withdrawal is explicit. |
| Admin insights and staff management | Still locked. Research reads and role detection are proposed; there is no browser staff provisioner. |
| Community, support, and contact | Still browser-only. No schema for these is proposed or connected to Supabase in this phase. |

## Proposed Schema

| Table | Contents and constraints |
| --- | --- |
| `public.profiles` | Auth user UUID (primary key), display name (1–80 trimmed characters), database timestamp. No email, password, role, or phone number. The user can create a profile after sign-in; no Auth trigger is required. |
| `sume_private.staff_roles` | One assignment per Auth user, exactly `admin` or `owner`, and assignment timestamp. Kept out of Data API schemas. A trusted operator assigns and revokes roles, outside the browser. |
| `public.survey_responses` | Database-generated UUID and timestamp, optional Auth user UUID, allowlisted survey choices, bounded equipment and optional text. No name, email, or self-asserted owner/role. No under-18 intake until there's an approved policy. |
| `public.survey_locations` | One to eight ranked coordinates per response, range-checked and rounded to three decimal places (about 110 m latitude), deduplicated after rounding. Child access follows visibility of its parent response. |
| `public.consent_records` | Append-only API history per Auth user and purpose, database-issued event ID and time, versioned notice/action, and optional survey reference. No email is stored here; the user must have verified their Auth email to opt in. |

The survey RPC commits answers, points, and opt-ins atomically. It rejects unknown keys, invalid choice or coordinate values, invalid types, oversized payloads, too many points, and duplicate rounded points. Ownership comes from the verified Auth identity. A visitor has no account association and receives only success/failure, not a readable response ID. The database constraint checks the self-reported age band; it is not age verification. Updates and deletes are not exposed for survey data, consent history, or role assignments.

## Access Matrix

Admin and owner permissions below require a current private role assignment **and** an `aal2` session; otherwise those users are ordinary riders. Admins and owners have the same research permissions in this phase. Auth anonymous sign-ins are treated as visitors.

| Operation | Visitor | Rider | Admin + MFA | Owner + MFA |
| --- | --- | --- | --- | --- |
| Create, read, edit profile | None | Own only; display name is the only editable field | Own only | Own only |
| Submit survey and locations via RPC | Yes, no opt-ins | Yes | Yes, as a respondent | Yes, as a respondent |
| Read survey and locations | None | Own linked only | All research rows | All research rows |
| Grant consent, withdraw, read history | None | Own; verified email required to grant | Own only | Own only |
| View effective staff role | No access to RPC | Returns no role | Own admin label | Own owner label |
| Read or edit staff assignments | None | None | None | None |
| Direct write to survey, locations, or consent tables | None | None | None | None |

All five tables enable RLS. The three public RPCs are invoker functions over narrowly granted private helpers. Keep `sume_private` out of exposed schemas. The migrations assume a trusted database owner with permission to read `auth.users` and write the new tables; never make a client role the definer. Function bodies pin their search path; privileged helpers never accept an actor ID or role from the caller. Role revocation is checked against the live assignment table on each request. A trusted database operator retains DB-level access, outside these client permissions.

## Review and Remaining Risks

1. **Do not apply yet.** Review both migrations, then use a disposable local Supabase instance to apply them and run the transactional pgTAP suite (`supabase test db --local` once the local stack is configured). Run separate HTTP tests through the Data API after review; SQL claims fixtures do not test JWT signature handling, actual API grants/schema exposure, Auth emails, or MFA enrollment. Never run the fixtures on hosted projects.
2. **Abuse and replay.** Public submission grants are proposed, not active. Add rate and request-size limits, CAPTCHA or another abuse control, and an idempotency strategy before exposing this path. If a protected intake endpoint is chosen, revoke public RPC execution as part of that design so it cannot be bypassed.
3. **Data exposure and retention.** Rounded map points and free text remain potentially identifying. Review collection of map data and the existing reverse-geocoding requests, survey notice and exact versioning, handling of minors, staff export controls, data retention, and user erasure. Deleting an Auth user removes their profile, staff assignment and consent records, and unlinks survey answers; it does not make retained text or points anonymous.
4. **Consent delivery.** No email sender is included. Use the latest event per user/purpose to suppress withdrawn permissions, and decide how claims are reconfirmed when an Auth email changes. Version and approve the displayed notice before accepting any opt-ins. Reconcile withdrawal, delivery races, and erasure with retention requirements.
5. **Auth hardening.** Verify email confirmation, project redirect allowlists, rate limits, staff provisioning and recovery, and MFA in dev. Choose a production session and callback approach before release. The legacy prototype may still retain old passwords/verifiers in existing browser profiles: rotate any real or reused passwords and plan explicit cleanup, not import.

References: [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [Auth architecture](https://supabase.com/docs/guides/auth/architecture), [MFA assurance levels](https://supabase.com/docs/reference/javascript/auth-mfa-getauthenticatorassurancelevel), [RLS testing](https://supabase.com/docs/guides/database/postgres/testing-row-level-security).
