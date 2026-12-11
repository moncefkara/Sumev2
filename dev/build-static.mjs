import { lstat, copyFile, mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export const publicFiles = [
  'about.html', 'account.html', 'account-link.html', 'admin.html', 'community.html',
  'contact.html', 'index.html', 'me.html', 'membership.html', 'models.html', 'owner.html', 'partnerships.html', 'support.html', 'survey.html',
  'account.js', 'account-api.js', 'account-link.js', 'account-nav.js', 'me.js', 'password-policy.js', 'models-showcase.js',
  'script.js', 'styles.css', 'dev/legacy-storage-cleanup.mjs', 'staff-access.html', 'staff-access.js',
  ...[
    'algiers-stations-map.png', 'classico-bike.png', 'download-on-the-app-store.svg',
    'electro-bike.png', 'get-it-on-google-play.png', 'glide-scooter.png', 'landing-hero-bike.png',
    'landing-hero-day.png', 'landing-hero-night.png', 'landing-hero-sume-script.png',
    'sume-app-icon-dark.png', 'sume-app-icon-light.png', 'sume-logo-official.png',
    'sume-logo-source.png', 'sume-logo-transparent.png', 'sume-station-fusilles.jpg',
    'sume-station-mai.jpg', 'sume-station-riad.jpg', 'sume-station-tafourah.jpg', 'sume-symbol-official.png',
  ].map((asset) => `assets/${asset}`),
];

const allowed = new Set([...publicFiles, 'build-info.json']);
const directories = new Set([...allowed].map(dirname).filter((path) => path !== '.'));
await mkdir('dist', { recursive: true });
if (!(await lstat('dist')).isDirectory()) throw new Error('Static output must be a directory.');
for (const entry of await readdir('dist', { withFileTypes: true })) {
  if (entry.isFile() && entry.name === 'backend.js') {
    await rm('dist/backend.js');
    continue;
  }
  if (entry.isDirectory() && directories.has(entry.name)) {
    for (const file of await readdir(`dist/${entry.name}`, { withFileTypes: true })) {
      const path = `${entry.name}/${file.name}`;
      if (file.isFile() && path === 'assets/IMAGE-MAPPING.md') await rm(`dist/${path}`);
      else if (!file.isFile() || !allowed.has(path)) throw new Error('Unexpected file in static output.');
    }
  } else if (!entry.isFile() || !allowed.has(entry.name)) {
    throw new Error('Unexpected file in static output.');
  }
}
for (const entry of publicFiles) {
  if (!(await lstat(entry)).isFile()) throw new Error('Static sources must be ordinary files.');
  const destination = `dist/${entry}`;
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(entry, destination);
}
const candidate = process.env.VERCEL_GIT_COMMIT_SHA || '';
const commit = /^[a-f0-9]{40}$/i.test(candidate) ? candidate : 'local';
await writeFile('dist/build-info.json', JSON.stringify({ release: 'website-1.0', commit }) + '\n');
