# SUME Website 1.0 preview

This branch is a prelaunch review snapshot, not a production release. The live `/build-info.json` identifies the exact build. Hosted authentication is disabled by default. Survey intake, contact submissions, payments and mobility operations are not open.

SUME account testing should use the local HTTPS development server until the owner configures protected preview-only variables. The preview handler can only be enabled on `codex/website-preview` in the Preview environment, with the exact designated branch origin and sume-dev project; all other hosted origins and projects fail closed. Keep Vercel access protection enabled and use branch-scoped variables, including dedicated preview keys. Do not copy local or production secrets. Keep registration, recovery and email redirects out of preview acceptance until their configuration is explicitly approved.

Run `npm test` and `node dev/build-static.mjs` to validate the snapshot. Vercel is configured to serve the static allowlist; do not add production environment variables to this preview.
