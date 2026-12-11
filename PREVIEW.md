# SUME Website 1.0 preview

This branch is a prelaunch review snapshot, not a production release. Hosted authentication fails closed before loading credentials. Use the local HTTPS development server for the real sume-dev session and profile checks. Survey intake, contact submissions, payments and mobility operations are not open.

Run `npm test` and `node dev/build-static.mjs` to validate the snapshot. Vercel is configured to serve the static allowlist; do not add production environment variables to this preview.
