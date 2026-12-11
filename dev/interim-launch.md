# SUME interim public launch

This release is an information-only website. Download App badges open generic store destinations because the SUME app is not yet available. Membership is informational. Survey, contact, support, community and partnership submissions are closed. The survey draft is inert and its secure implementation remains future work.

The public build ships no account screens or client account code, and no hosted API entry point exists. Sources for the secure implementation are preserved on `codex/supabase-foundation` independently of this release. No Supabase environment setting, migration, payment integration or research permission is required for this public build.

## Promotion and checks

1. Build from a clean checkout with `npm test` and `node dev/build-static.mjs`. Review the public allowlist and ensure the closed pages contain no active forms.
2. Prepare and build the `codex/interim-rollback` maintenance commit before updating production. Never choose the prior prototype deployment as a rollback target.
3. After approval, fast-forward `main` to the reviewed `codex/interim-public` commit. Confirm Vercel finishes and `/build-info.json` on the official domain identifies that commit.
4. Check TLS, both store badges and availability note, navigation, browser headers, public pages, missing account and Auth paths, and closed submission surfaces. Do not submit personal data.

## Safe rollback

The latest fallback is `codex/interim-maintenance` (the original was `codex/interim-rollback`). It contains a tested, static maintenance page and no account, form or API output. It does not auto-deploy by itself. If the interim build fails live verification, fast-forward `main` to the reviewed maintenance commit if it is still a descendant of the live head. If `main` moved, review and apply the maintenance snapshot without overwriting newer work. Verify the maintenance build stamp and 404 responses for protected and retired routes. Do not move production back to an older Vercel deployment with browser-only authentication or survey collection.
