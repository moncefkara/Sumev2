import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { handleAuth } from '../server/sume-auth.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('retired staff and closed intake pages contain no active collection forms', () => {
  assert.equal(existsSync(new URL('../backend.js', import.meta.url)), false);
  for (const page of ['admin', 'owner', 'me', 'account', 'account-link', 'staff-access']) {
    assert.equal(existsSync(new URL(`../${page}.html`, import.meta.url)), false, page);
  }
  for (const page of ['community', 'contact', 'support', 'partnerships', 'survey', 'membership']) {
    const html = read(`${page}.html`);
    const activeMarkup = html.replace(/<template\b[^>]*>[\s\S]*?<\/template>/gi, '');
    assert.doesNotMatch(activeMarkup, /<form\b|backend\.js|leaflet/i, page);
  }
  assert.match(read('survey.html'), /<template id="survey-draft">[\s\S]+id="survey-map"/);
  assert.doesNotMatch(read('script.js'), /SumeBackend|authenticateAdmin|sume_(?:admin|owner|rider|surveys|suggestions|supporters|contacts)/);
});

test('server sessions ignore retired browser flags without sending upstream traffic', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('unexpected upstream request'); });
  const origin = 'https://localhost:4443';
  const env = {
    SUME_APP_ORIGIN: origin, SUME_AUTH_PROJECT_URL: 'http://127.0.0.1:54321',
    SUME_AUTH_PUBLISHABLE_KEY: 'sb_publishable_fixture', SUME_AUTH_SERVER_KEY: 'sb_secret_fixture',
    SUME_LOCAL_AUTH_TEST: '1',
    SUME_SESSION_ENCRYPTION_KEY: randomBytes(32).toString('base64url'),
    SUME_RATE_SECRET: randomBytes(32).toString('base64url'),
  };
  const headers = { Cookie: 'sume_admin_session=true; sume_owner_session=true; sume_rider_session=fixture' };
  const session = await handleAuth(new Request(`${origin}/api/auth?action=session`, { headers }), env);
  assert.equal((await session.json()).stage, 'signed_out');
  const profile = await handleAuth(new Request(`${origin}/api/auth?action=profile`, { headers }), env);
  assert.equal(profile.status, 401);
  assert.equal(globalThis.fetch.mock.callCount(), 0);
});
