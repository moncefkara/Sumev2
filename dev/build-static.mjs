import { cp, mkdir, readdir, writeFile } from 'node:fs/promises';

export const publicFiles = [
  'about.html', 'account.html', 'account-link.html', 'admin.html', 'community.html',
  'contact.html', 'index.html', 'me.html', 'membership.html', 'models.html', 'owner.html', 'partnerships.html', 'support.html', 'survey.html',
  'account.js', 'account-api.js', 'account-link.js', 'account-nav.js', 'me.js', 'password-policy.js', 'backend.js', 'models-showcase.js',
  'script.js', 'styles.css', 'assets', 'dev/legacy-storage-cleanup.mjs', 'staff-access.html', 'staff-access.js',
];

await mkdir('dist/dev', { recursive: true });
for (const entry of await readdir('dist')) {
  if (!publicFiles.includes(entry) && entry !== 'dev' && entry !== 'build-info.json') throw new Error('Unexpected file in static output.');
}
for (const entry of await readdir('dist/dev')) {
  if (entry !== 'legacy-storage-cleanup.mjs') throw new Error('Unexpected file in static dev output.');
}
for (const entry of publicFiles) {
  await cp(entry, `dist/${entry}`, { recursive: true, filter: (source) => !source.endsWith('/.DS_Store') });
}
const candidate = process.env.VERCEL_GIT_COMMIT_SHA || '';
const commit = /^[a-f0-9]{40}$/i.test(candidate) ? candidate : 'local';
await writeFile('dist/build-info.json', JSON.stringify({ release: 'website-1.0-preview', commit }) + '\n');
