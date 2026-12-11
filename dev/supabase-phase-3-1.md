# Phase 3.1: sume-dev owner acceptance

Do the steps in order, on the development project only. Do not run these steps on production. Do not share a password, recovery link, private key, TOTP setup key, or live code. No survey intake, push, or deployment is part of this checklist.

## 1. Identify the project and check it is clean

Open [sume-dev](https://supabase.com/dashboard/project/dpxrnonypoyzabzjiafx). Verify the displayed project name and reference: `sume-dev` and `dpxrnonypoyzabzjiafx`. In the left sidebar, open **SQL Editor**, then **New query**. Run this read-only check:

```sql
select
  to_regnamespace('sume_private') as private_schema,
  to_regclass('public.profiles') as profiles,
  to_regclass('public.survey_responses') as survey_responses,
  to_regprocedure('public.sume_auth_state(text,jsonb)') as auth_state;
```

All four should be `NULL` on a fresh project. If any exists, stop before applying SQL: the migrations are not designed to be blindly replayed. Do not delete existing data or schemas to make them run.

## 2. Apply the four tested migrations

Still in **sume-dev → SQL Editor**, make one **New query** per file. Open each file in the workspace, paste its full contents (including `begin;` and `commit;`), and click **Run**. Wait for success before moving to the next file. Stop on the first error and record the file name and sanitized error. Do not paste tests or seeds.

1. [Application schema](../supabase/migrations/20261129000100_application_schema.sql): creates the application tables, enables RLS, and revokes default grants.
2. [Application access](../supabase/migrations/20261129000200_application_access.sql): adds narrowly scoped policies and private survey validation.
3. [Closed intake and staff limits](../supabase/migrations/20261129000300_close_intake_and_limit_staff.sql): removes public intake and individual cross-user staff reads. A notice about an already-absent function or policy is expected on a fresh install.
4. [Server-managed sessions](../supabase/migrations/20261129000400_server_auth_sessions.sql): adds session/rate state, binds RLS to live sessions and staff TOTP, and requires a respondent on every survey.

Re-run the probe from step 1 and verify all four objects now resolve. Open **Project Settings → Data API** (in some layouts **Integrations → Data API → Configure**), inspect **Exposed schemas**, and confirm `public` is present and `sume_private` is not. Do not add it. SQL Editor does not record the CLI migration ledger; note these four versions in the project record and do not later run a CLI push or repair until a separate migration-history review.

## 3. Set up Auth and abuse controls

- Open **Authentication → Sign In / Providers → Email**. Enable email/password and **Confirm email**. Allow sign-ups only for the acceptance window. Disable anonymous sign-ins. In the **Authentication** configuration, set a minimum of 12 password characters and enable TOTP enrollment and verification under **Multi-Factor**. Staff authorization is still gated by the app's operator-approved TOTP binding, not a dashboard-wide second-factor requirement for riders.
- Open **Authentication → URL Configuration**. Set **Site URL** to `https://localhost:4443`. If you add a redirect allowlist entry, make it exact: `https://localhost:4443/account-link.html`, no wildcard. The templates use the configured Site URL, so open the email links on the Mac running the preview.
- In **Authentication → Sessions** or the project's **Auth / JWT** settings, set the access JWT expiry to 600 seconds if available. Do not substitute a longer JWT for the app's 30-day rider / 8-hour staff limits.
- Open **Authentication → Rate Limits**. Keep native signup/sign-in, verification, MFA and refresh limits enabled; for this private test window keep provider defaults or lower them, never raise them to bypass a failing test. After configuring custom SMTP, a starting cap of 10 Auth emails per hour is enough for one owner testing. Record the exact limits you kept. One BFF instance can appear as one IP to the hosted Auth service; don't forward untrusted client-supplied IP headers. Direct Auth traffic is governed by Supabase's native limits, not the BFF's buckets.
- **Bot and Abuse Protection → CAPTCHA**: keep Supabase's Auth CAPTCHA off for this private acceptance flow. The BFF does not yet pass an Auth CAPTCHA token. Turning it on now breaks registration and recovery. Before broader access, wire and test provider-side abuse protection (e.g. a separate Auth Turnstile widget), and keep the approved survey Turnstile setting separate. Keep the dev project URL/key out of public testing announcements and close sign-ups when acceptance ends.

Owner-confirmed Email provider settings in sume-dev: all available email security toggles are on, including Secure email change, Secure password change, and Require current password when changing password. Minimum length is 12 characters and the required groups are uppercase, lowercase, numbers, and symbols. Leaked password protection is off because the project is not on Pro. The app shares its password policy between signup, recovery, signed-in change, and the server, with an additional 72-byte ceiling. Login still accepts previously valid passwords. The app does not expose an email-change form.

The server independently verifies the current password and sends it to Supabase for signed-in changes. It uses the original Auth session for the update, so proof of the current password does not bypass the email-code requirement on sessions older than 24 hours. Recovery uses a verified reset link instead of the old password. Disposable local Auth and Mailpit tests verified recovery, current-password rejection, and missing, incorrect, and valid reauthentication codes. The native CLI used for testing did not reproduce the separate hosted current-password toggle; verify that toggle as well on sume-dev. No hosted mail was sent by these tests.

## 4. Set up development email

For a first smoke test without a verified sending domain, Supabase's built-in sender only sends to project team members and currently allows two emails per hour. Use a team mailbox you control; avoid inviting people to the project merely to test emails. For repeatable testing, [Resend Free](https://resend.com/pricing) currently includes 3,000 monthly and 100 daily transactional emails.

1. In **Resend → Domains → Add domain**, add a dedicated development subdomain on a domain you control. Copy only the shown DNS records into your DNS provider and wait for Resend to show **Verified**. Do not alter production mail records to set up this test.
2. In **Resend → API Keys → Create API Key**, create a send-only key scoped to that development domain where available. Keep click/link tracking off so verification and recovery links are not rewritten.
3. In **sume-dev → Authentication → Emails → SMTP Settings** turn on **Custom SMTP**. Enter the development From address on your verified domain and name `SUME Dev`. Use host `smtp.resend.com`, port `465`, username `resend`, and enter the send-only Resend key in the SMTP password field. Save. That key belongs in Supabase's SMTP form, not the app environment.
4. In **Authentication → Emails → Templates**, open **Confirm signup** and paste [confirmation.html](../supabase/templates/confirmation.html), subject **Verify your SUME email**. Open **Reset password** and paste [recovery.html](../supabase/templates/recovery.html), subject **Reset your SUME password**. Save each. Keep `{{ .SiteURL }}`, `{{ .TokenHash }}` and the URL fragment as written. Do not use the default provider redirect or paste a live token.
5. For signed-in password-change verification, open **Reauthentication**. Keep the default if it already displays `{{ .Token }}`, or use [reauthentication.html](../supabase/templates/reauthentication.html), subject **Verify your SUME password change**. This message contains a code, not a redirect link. The built-in two-email hourly budget is shared: if the sign-up and recovery messages used it, test reauthentication after the next available window.

## 5. Configure and run the Mac preview

Trust only the generated public localhost certificate for this test. In **Keychain Access → login**, import [localhost.pem](../.sume-local/localhost.pem) using **File → Import Items**. Open the imported `localhost` certificate, expand **Trust**, and set **Secure Sockets Layer (SSL)** to **Always Trust** for this certificate only. Leave other trust settings unchanged. Close the details and authorize the change yourself. Never import `localhost-key.pem`, never click through a browser certificate warning, and remove the trusted certificate after testing. It expires after 14 days. If you cannot trust it via your browser's trust store, stop rather than weakening HTTPS.

Open **sume-dev → Project Settings → API Keys → Publishable and secret API keys**. Create a dedicated dev secret key, or use the existing dev key only if appropriate. In your Mac Terminal, from the repository directory, run:

```sh
node dev/configure-sume-dev.mjs
```

Paste the modern secret key into the hidden Terminal prompt. It is not printed; the script writes a git-ignored, owner-only `.env.sume-dev`. It never overwrites existing settings. Clear the clipboard afterward and don't open the file on a shared screen. The launcher reads these names:

| Name | Value |
| --- | --- |
| `SUME_APP_ORIGIN` | `https://localhost:4443` |
| `SUME_AUTH_PROJECT_URL` | The HTTPS API URL for the exact sume-dev reference above. |
| `SUME_AUTH_PUBLISHABLE_KEY` | sume-dev's publishable API key. |
| `SUME_AUTH_SERVER_KEY` | sume-dev-only modern secret API key; never expose it. |
| `SUME_SESSION_ENCRYPTION_KEY` | Independently generated 32-byte base64url secret used to encrypt tokens. |
| `SUME_RATE_SECRET` | Another independently generated 32-byte base64url secret for CSRF and rate keys. |

The local launcher sets its own preview-only switch and refuses any other Supabase project. Stop the existing preview before restarting it with the new environment:

```sh
lsof -nP -iTCP:4443 -sTCP:LISTEN
ps -p PID_FROM_LSOF -o command=
# Run the next line only if the command contains dev/serve-local-auth.mjs.
kill PID_FROM_LSOF
node --env-file=.env.sume-dev dev/serve-local-auth.mjs
```

Leave Terminal open. Use [the website](https://localhost:4443/) and [the account page](https://localhost:4443/account.html). Do not replace `localhost` with `127.0.0.1` or use HTTP; either changes the origin and certificate match. A blank or 503 auth response means configuration is incomplete, not that login should fall back.

## 6. Securely provision the first staff accounts

Create a dedicated test account on the preview using a mailbox you control, then verify it. Do not reuse a real or production staff password. Make separate accounts for rider, admin and owner. An operator should verify the identity and supervise enrollment before granting a role. For each staff test account, in your own Terminal run:

```sh
node --env-file=.env.sume-dev dev/enroll-sume-dev-totp.mjs
```

The helper signs in using the verified test account and shows a setup key privately in Terminal. In your authenticator, choose **Add account → Enter a setup key**, pick time-based codes, and enter that key. Enter a current six-digit code at the hidden prompt. The helper verifies the factor and prints only the user and verified factor IDs afterward. Keep the setup key private and clear Terminal scrollback. The helper does not assign staff roles. If a factor already exists or enrollment fails after creation, review the factor in **Authentication → Users → the test user** before retrying. After a verified code is used, wait for the next code before the first staff sign-in.

In **sume-dev → SQL Editor**, create a new query and run the block below once per staff test user. Replace the two UUID placeholders with the exact verified IDs and choose only `owner` or `admin`. The block refuses a factor that isn't verified, isn't TOTP, or belongs to someone else. It also refuses to overwrite a role.

```sql
begin;
select pg_advisory_xact_lock(78135621);
do $$
declare
  account_id uuid := 'REPLACE_WITH_VERIFIED_USER_UUID';
  factor_id uuid := 'REPLACE_WITH_VERIFIED_FACTOR_UUID';
  requested_role text := 'owner';
begin
  if requested_role not in ('admin', 'owner') or not exists (
    select 1 from auth.mfa_factors f join auth.users u on u.id = f.user_id
    where f.id = factor_id and f.user_id = account_id
      and f.factor_type = 'totp' and f.status = 'verified' and u.email_confirmed_at is not null
  ) then
    raise exception 'No matching verified user and TOTP factor; no role granted';
  end if;
  insert into sume_private.staff_roles (user_id, role, totp_factor_id)
    values (account_id, requested_role, factor_id);
end;
$$;
commit;
```

Log out of the rider session and sign in fresh after assignment. The submitted password alone cannot grant an admin or owner session. Keep the sole owner account for the test; test deletion on a disposable rider.

## 7. Owner acceptance checklist

- [ ] Sign up a rider, confirm that login fails before verification, then verify from the email and sign in. The rider stays on `/account.html`.
- [ ] Reload, visit Home, then return to Account. The rider remains signed in. Wrong credentials and a nonexistent account get the same generic error.
- [ ] Use **Forgot password?**. Follow the email on this Mac, set a new password, verify the old password and another active browser session no longer work, then sign in with the new password.
- [ ] While signed in, open **Change password**. Verify that the app rejects an incorrect current password and a new password missing any required group. With a recent session, submit the correct current password and a strong new one. Verify the session closes and only the new password works.
- [ ] In a rider session older than 24 hours, try another password change. Expect the email-code prompt. Request a code, confirm an incorrect code fails, then enter a valid code and the correct current password. Verify the password changes and existing browser sessions no longer work. Do not bypass this step by turning off Secure password change.
- [ ] Sign in as admin and owner separately. Each must show a TOTP challenge first. A wrong code must not grant access. A valid code lands at `/staff-access.html#admin` or `/staff-access.html#owner` respectively.
- [ ] Try the other staff URL or open a staff URL while signed out or as a rider: it returns to the account page. These landing pages show no research records. The old prototype dashboards stay locked.
- [ ] Close the staff tab and wait at least 31 minutes without an authenticated staff operation. Reopening the page must require sign-in and MFA again.
- [ ] Log out, then reload a protected page or attempt to return via Back. It must not grant access. Decline legacy cleanup once; login and staff access are unaffected.
- [ ] Delete the disposable rider from the account page using password re-authentication and confirmation. The account cannot sign in again. Do not delete the only owner.
- [ ] Check that the survey is closed. After testing, close development sign-ups, remove any test accounts you no longer need, and explicitly record your acceptance or blockers. Do not proceed to Phase 4 without owner approval.

## What was verified before handoff

All seven HTTPS integration scenarios passed against disposable Supabase Auth and Mailpit, including all three role destinations and rejection of both staff cross-role requests. All four legacy-browser unit tests passed. The localhost server returned 200 for Home and Account, 404 for server source, and the intended 503 for the unconfigured Auth API. The hosted sume-dev Auth health request returned 200; no hosted SQL, settings, login, mail, or privileges were exercised. The owner's actual browser, certificate trust, configured mail and sume-dev sign-in remain acceptance steps.

References: [Supabase project Auth settings](https://supabase.com/docs/guides/auth/general-configuration), [SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [Auth rate limits](https://supabase.com/docs/guides/auth/rate-limits), [email templates](https://supabase.com/docs/guides/auth/auth-email-templates), [Resend SMTP](https://resend.com/changelog/smtp-service).

## My SUME v1 acceptance

Once the existing login/logout check is complete, stop the previous local preview in its Terminal and restart it from the website checkout with `node --env-file=.env.sume-dev dev/serve-local-auth.mjs`. It rebuilds the static allowlist and loads the new server routes. Open `https://localhost:4443/account.html?mode=login` with the already verified rider account. No new migration or email setup is required for the display name.

1. Log in, refresh the account page, and open Home. Confirm the account icon replaces Sign Up and the profile link opens My SUME.
2. Change the display name to a synthetic test label, refresh, and confirm it persisted. Edit again, select Cancel, and confirm the original value is unchanged. Verify the email remains read-only.
3. Switch French or Arabic and try Device language; try Light, Dark and System theme. Refresh to verify device preferences. No preference sync across devices is promised.
4. Use the account dropdown to log out. Return to `https://localhost:4443/me.html`; it must ask for sign-in and never show the profile. Test recovery and password change separately with the previous steps.

Share only pass/fail and visible error text, never passwords, links, codes, or personal email addresses. Real Supabase profile persistence, Safari behavior, hosted email recovery, and staff MFA are separate acceptance checks from the synthetic tests.
