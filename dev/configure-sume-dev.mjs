import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';

const file = '.env.sume-dev';
if (existsSync(file)) throw new Error('Configuration already exists; it was not overwritten.');
if (!process.stdin.isTTY) throw new Error('Run this in your own interactive Mac Terminal.');
function readKey(type) {
  const prompt = spawnSync('/bin/zsh', ['-c',
    'read -rs "?Paste the sume-dev $1 key (input hidden): " value || exit 1; printf "\\n" >&2; printf %s "$value"',
    'sume-dev-key', type], { stdio: ['inherit', 'pipe', 'inherit'], encoding: 'utf8' });
  const key = prompt.status === 0 ? prompt.stdout.trim() : '';
  if (!new RegExp(`^sb_${type}_[A-Za-z0-9_-]+$`).test(key)) throw new Error(`Expected a modern Supabase ${type} key.`);
  return key;
}
const publishable = readKey('publishable');
const serverKey = readKey('secret');
const randomKey = () => randomBytes(32).toString('base64url');
writeFileSync(file, [
  'SUME_APP_ORIGIN=https://localhost:4443',
  'SUME_AUTH_PROJECT_URL=https://dpxrnonypoyzabzjiafx.supabase.co',
  `SUME_AUTH_PUBLISHABLE_KEY=${publishable}`,
  `SUME_AUTH_SERVER_KEY=${serverKey}`,
  `SUME_SESSION_ENCRYPTION_KEY=${randomKey()}`,
  `SUME_RATE_SECRET=${randomKey()}`,
  '',
].join('\n'), { mode: 0o600, flag: 'wx' });
console.log('Created private .env.sume-dev. No keys were printed.');
