# SUME Supabase migration: phase 1

This page records the original prototype and Phase 1 verification. See [Phase 2](supabase-phase-2.md) for the current development setup and proposed SQL.

The website is static HTML with shared CSS and deferred browser scripts. `script.js` builds the shared navigation/footer, owns most forms and dashboards, and seeds demo data. `backend.js` exposes `window.SumeBackend`, a mostly synchronous adapter over browser storage. `account.js` uses that adapter for rider registration and login and routes successful admin logins to the admin page. The models showcase is separate from these flows.

## Foundation and verification

- `supabase-client.js` lazily creates one official Supabase JS v2 client. Only the project URL and browser publishable key are configured. Session persistence, refresh, and URL-based session detection are disabled for this phase.
- `dev/supabase-check.html` loads the exact SDK version with Subresource Integrity. The regular site does not load the SDK or send new requests. Keep the dev directory out of production publishing.
- Serve the root over HTTP (for example, `python3 -m http.server 4173 --bind 127.0.0.1`) and open `/dev/supabase-check.html`. Click **Run connection check**. It sends one read-only GET to `/auth/v1/health` using the publishable key. The request includes no account or survey data, cookies, or page referrer. Standard connection metadata such as IP address still reaches the provider.
- Verified in the browser and in Node using the same pinned SDK and connection helper. The live Auth gateway returned HTTP 200 in both, and the Node check confirmed there was no user session. This establishes reachability with the publishable key, not database access, RLS coverage, or a working sign-in flow.

References: [Browser SDK setup](https://supabase.com/docs/reference/javascript/installing), [client initialization](https://supabase.com/docs/reference/javascript/initializing), [publishable keys and health checks](https://supabase.com/docs/guides/getting-started/api-keys).

## Migration inventory

| Current code | Later replacement |
| --- | --- |
| `initialize`, `removeLegacyAdmin`, `ensureBoolean`, `migrateSurveyResponses`, `getStoredResponses`, `readJson`, `writeJson` in `backend.js` | Retire browser bootstrap for backend records. Keep only non-sensitive preferences on device. Review any legacy survey import separately; never silently upload browser records. |
| `submitSurvey`, `normalizeSurveyResponse`, `validateSurveyResponse`, `normalizeEquipment`, `normalizeLocations` | Keep client validation for form feedback; enforce allowed values, field sizes, location constraints, and server-generated IDs and timestamps at the data boundary. Decide whether submission needs a server endpoint for abuse controls. |
| `getAllResponses`, `getStats`, `getTopLocations`, `getLocationClusters` | Give staff authorized reads and return only the fields each view needs. Move cross-user aggregates and map clustering behind a restricted query or endpoint; do not return raw coordinates for public statistics. |
| `registerRider`, `authenticateRider`, `riderVerifier`, `getRiderSession`, `setRiderSession` | Use Supabase Auth registration, verification, sign-in, password reset, and sign-out. Do not upload existing hashes; plan an explicit re-registration or reset path. |
| `authenticateAdmin`, `getAdminCredentials`, `addAdminCredential`, `isAdminSessionActive`, `setAdminSession`, `isOwnerSessionActive`, `clearSession` | Retire the credential list and local flags. Provision staff through a trusted workflow; verify roles from server-managed data and enforce authorization on every protected read and write. Keep Owner disabled until this is in place. |
| `bindCommunityForm`, `renderSuggestionBoard`, `bindSupportForm`, `bindContactForm`, `renderAdminDashboard` in `script.js` | These bypass `backend.js`. Migrate community posting/moderation, private support leads and contact submissions, and dashboard reads. Do not import seeded demo records. |
| Callers in `script.js` and `account.js` | Move synchronous reads and writes to awaited results. Preserve form interactions with explicit loading, error, empty, and duplicate-submit handling. |

## Security findings

1. **Plaintext staff credentials.** `backend.js` stores admin passwords in localStorage, returns them via `getAdminCredentials`, and compares them in the browser. The currently disabled owner UI also has a plaintext display path (`renderOwnerAccessManager`). Do not reuse or migrate these passwords. Rotate any real or reused credential ever entered here, and remove the obsolete storage and display paths during cutover.
2. **Client-controlled identity and roles.** The admin session is a browser-stored boolean and the rider session is an email in sessionStorage. UI guards are not access controls. Anyone who controls their browser state can alter the local identity or role; there is no server deciding who may read records. Owner access is currently hard-disabled, which should remain true until proper authorization exists.
3. **Sensitive data remains readable on-device.** Survey responses can include names, emails, demographic answers, free text, and selected locations. Contact/support records and rider emails/verifiers also live in browser storage. Same-origin scripts can read these values, and a shared browser profile can retain them. Rider verifiers are salted PBKDF2, not plaintext, but can still be copied for offline guessing. Survey reverse geocoding already sends selected coordinates to Nominatim; review that disclosure separately before launch.
4. **No trusted validation or abuse boundary.** The current forms and dashboard are a local demo. Browser-side validation, counters, and role checks cannot protect a shared service. Treat local records as untrusted and do not point existing forms at production data until server-side checks, limits, and permissions are in place.

## Next phase

1. Use a separate Supabase environment for development and synthetic test accounts. Decide which fields are necessary, who can access them, and how long to retain them before designing tables.
2. Design least-privilege grants and RLS together with the schema. Verify that anonymous users and riders cannot read private submissions or obtain staff privileges. Use server-managed role assignments, not client-editable profile metadata.
3. Replace authentication first. Define staff provisioning and MFA, revocation, password reset, and the browser session strategy. Then migrate one form at a time with synthetic data, testing allowed and denied operations before enabling it.

No production tables, RLS changes, authentication requests, data migrations, commits to production branches, pushes, or deployments are part of this phase.
