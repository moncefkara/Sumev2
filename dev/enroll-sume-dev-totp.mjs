import { spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';

const project = 'https://dpxrnonypoyzabzjiafx.supabase.co';
if (process.env.SUME_AUTH_PROJECT_URL !== project || !process.stdin.isTTY || process.env.VERCEL) {
  throw new Error('Use your own Mac Terminal with the sume-dev environment only.');
}
const key = process.env.SUME_AUTH_PUBLISHABLE_KEY;
if (!key?.startsWith('sb_publishable_')) throw new Error('Missing sume-dev publishable key.');
function hidden(prompt) {
  const result = spawnSync('/bin/zsh', ['-c',
    'read -rs "?$1" value || exit 1; printf "\\n" >&2; printf %s "$value"', 'prompt', prompt],
  { stdio: ['inherit', 'pipe', 'inherit'], encoding: 'utf8' });
  if (result.status !== 0) throw new Error('Input cancelled.');
  return result.stdout;
}
async function auth(path, body, access) {
  const response = await fetch(`${project}/auth/v1/${path}`, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
    headers: { apikey: key, 'Content-Type': 'application/json',
      ...(access ? { Authorization: `Bearer ${access}` } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok) throw new Error(`Supabase Auth returned HTTP ${response.status}; no role was assigned.`);
  return response.status === 204 ? null : response.json();
}
let access;
try {
  const input = createInterface({ input: process.stdin, output: process.stdout });
  const email = (await input.question('Verified sume-dev test account email: ')).trim();
  input.close();
  const session = await auth('token?grant_type=password', { email, password: hidden('Account password (hidden): ') });
  access = session.access_token;
  if (!session.user?.email_confirmed_at) throw new Error('Verify the account email first.');
  const existing = session.user.factors || [];
  if (existing.length) throw new Error('This account already has a factor. Review it in the dashboard; do not enroll another blindly.');
  const factor = await auth('factors', { factor_type: 'totp', friendly_name: 'SUME dev' }, access);
  appendFileSync('/dev/tty', `Add a time-based account to your authenticator using this setup key. Keep it private:\n${factor.totp.secret}\n`);
  const code = hidden('Current six-digit authenticator code (hidden): ');
  if (!/^\d{6}$/.test(code)) throw new Error('Expected six digits. Review the unverified factor in the dashboard before retrying.');
  const challenge = await auth(`factors/${factor.id}/challenge`, {}, access);
  const verified = await auth(`factors/${factor.id}/verify`, { challenge_id: challenge.id, code }, access);
  access = verified.access_token;
  console.log(`Verified user ID: ${session.user.id}`);
  console.log(`Verified factor ID: ${factor.id}`);
  console.log('No staff role was created. Clear the setup key from Terminal scrollback before sharing your screen.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  if (access) {
    try {
      await auth('logout?scope=local', undefined, access);
    } catch {
      console.error('Could not close the setup session. Revoke it in the development Auth dashboard.');
      process.exitCode = 1;
    }
  }
}
