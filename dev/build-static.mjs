import { cp, mkdir, readdir } from 'node:fs/promises';

export const publicFiles = [
  'about.html', 'account.html', 'account-link.html', 'admin.html', 'community.html',
  'contact.html', 'index.html', 'me.html', 'membership.html', 'models.html', 'owner.html', 'partnerships.html', 'support.html', 'survey.html',
  'account.js', 'account-api.js', 'account-link.js', 'account-nav.js', 'me.js', 'password-policy.js', 'backend.js', 'models-showcase.js',
  'script.js', 'styles.css', 'assets', 'dev/legacy-storage-cleanup.mjs', 'staff-access.html', 'staff-access.js',
];

await mkdir('dist/dev', { recursive: true });
for (const entry of await readdir('dist')) {
  if (!publicFiles.includes(entry) && entry !== 'dev') throw new Error('Unexpected file in static output.');
}
for (const entry of await readdir('dist/dev')) {
  if (entry !== 'legacy-storage-cleanup.mjs') throw new Error('Unexpected file in static dev output.');
}
for (const entry of publicFiles) {
  await cp(entry, `dist/${entry}`, { recursive: true, filter: (source) => !source.endsWith('/.DS_Store') });
}
