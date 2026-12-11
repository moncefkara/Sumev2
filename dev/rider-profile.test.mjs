import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { handleAuth } from '../server/sume-auth.mjs';
import { profileName, riderProfile } from '../server/rider-profile.mjs';

test('display name validation supports international names and rejects control characters', () => {
  assert.equal(profileName('  سمير Duval  '), 'سمير Duval');
  assert.equal(profileName('é'.repeat(80)), 'é'.repeat(80));
  for (const value of [undefined, {}, '', '  ', 'a'.repeat(81), 'a\nb', 'a\u202eb', '\0']) {
    assert.equal(profileName(value), null);
  }
});

test('concurrent profile creation retries the own-row update on duplicate', async () => {
  const id = randomUUID();
  const operations = [];
  const name = await riderProfile(async (query, options) => {
    operations.push(options.method);
    assert.deepEqual(options.body, { display_name: 'Rider' });
    assert.equal(options.access, 'fixture');
    if (options.method === 'POST') {
      assert.equal(query.has('user_id'), false);
      return { ok: false, status: 409, data: { code: '23505' } };
    }
    assert.equal(query.get('user_id'), `eq.${id}`);
    return { ok: true, data: operations.length === 1 ? [] : [{ display_name: 'Rider' }] };
  }, { access: 'fixture' }, id, 'Rider');
  assert.equal(name, 'Rider');
  assert.deepEqual(operations, ['PATCH', 'POST', 'PATCH']);
});

test('profile route uses the confirmed rider identity and preserves session and CSRF boundaries', async (t) => {
  const origin = 'https://localhost:4443';
  const upstream = 'http://127.0.0.1:54321';
  const env = {
    SUME_APP_ORIGIN: origin,
    SUME_AUTH_PROJECT_URL: upstream,
    SUME_AUTH_PUBLISHABLE_KEY: 'sb_publishable_fixture',
    SUME_AUTH_SERVER_KEY: 'sb_secret_fixture',
    SUME_LOCAL_AUTH_TEST: '1',
    SUME_SESSION_ENCRYPTION_KEY: randomBytes(32).toString('base64url'),
    SUME_RATE_SECRET: randomBytes(32).toString('base64url'),
  };
  const users = {
    'rider@example.test': { role: 'rider', id: randomUUID() },
    'other@example.test': { role: 'rider', id: randomUUID() },
    'staff@example.test': { role: 'admin', id: randomUUID() },
  };
  const sessions = new Map();
  const profiles = new Map();
  let profileCalls = 0;
  const json = (value, status = 200) => new Response(JSON.stringify(value), { status });
  const userFor = (id) => Object.entries(users).find(([, user]) => user.id === id);
  const identity = (email, id) => ({ id, email, email_confirmed_at: '2026-01-01' });

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.origin, upstream);
    const data = options.body ? JSON.parse(options.body) : {};
    const jwt = () => JSON.parse(Buffer.from(options.headers.Authorization.split('.')[1], 'base64url'));
    if (url.pathname === '/rest/v1/rpc/sume_auth_rate') return json(true);
    if (url.pathname === '/rest/v1/rpc/sume_auth_state') {
      const { id, user, role, mode, sealed, sid } = data.p;
      if (data.p_action === 'identity') return json({ role: userFor(user)[1].role });
      if (data.p_action === 'create') {
        const row = { id_hash: id, user_id: user, role, mode, sealed, auth_session_id: sid,
          expires_at: new Date(Date.now() + 3600000).toISOString() };
        sessions.set(id, row);
        return json(row);
      }
      if (data.p_action === 'inspect') return json(sessions.get(id) || null);
      if (data.p_action === 'revoke') return json(sessions.delete(id));
    }
    if (url.pathname === '/auth/v1/token') {
      const user = users[data.email];
      if (!user || data.password !== 'fixture') return json({}, 400);
      const claims = Buffer.from(JSON.stringify({ sub: user.id, session_id: randomUUID(),
        exp: Date.now() / 1000 + 3600, role: 'authenticated', aal: 'aal1' })).toString('base64url');
      return json({ user: identity(data.email, user.id), access_token: `fixture.${claims}.fixture`, refresh_token: 'fixture' });
    }
    if (url.pathname === '/auth/v1/user') {
      const { sub } = jwt();
      return json(identity(userFor(sub)[0], sub));
    }
    if (url.pathname === '/rest/v1/profiles') {
      profileCalls++;
      assert.equal(options.headers.apikey, env.SUME_AUTH_PUBLISHABLE_KEY);
      const { sub } = jwt();
      const value = profiles.get(sub);
      assert.equal(url.searchParams.get('select'), 'display_name');
      if (options.method !== 'POST') assert.equal(url.searchParams.get('user_id'), `eq.${sub}`);
      if (options.method === 'GET') return json(value ? [{ display_name: value }] : []);
      assert.deepEqual(Object.keys(data), ['display_name']);
      if (options.method === 'PATCH' && !value) return json([]);
      profiles.set(sub, data.display_name);
      return json([{ display_name: data.display_name }]);
    }
    throw new Error('Unexpected fixture call');
  });

  function browser() {
    const cookies = new Map();
    let csrf;
    return async (action, body, headers = {}) => {
      const response = await handleAuth(new Request(`${origin}/api/auth?action=${action}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: { Cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join('; '),
          ...(body === undefined ? {} : { Origin: origin, 'Content-Type': 'application/json', 'X-Sume-CSRF': csrf || '' }), ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
      }), env, { peer: '127.0.0.1' });
      for (const cookie of response.headers.getSetCookie()) {
        const [k, v] = cookie.split(';')[0].split('=');
        if (v) cookies.set(k, v);
        else cookies.delete(k);
      }
      const result = await response.json();
      if (result.csrf) csrf = result.csrf;
      return { status: response.status, result };
    };
  }

  const rider = browser();
  assert.equal((await rider('session')).result.stage, 'signed_out');
  assert.equal((await rider('profile')).status, 401);
  assert.equal((await rider('save_profile', { displayName: 'Signed out' })).status, 401);
  assert.equal((await rider('login', { email: 'rider@example.test', password: 'fixture' })).status, 200);
  assert.equal((await rider('session')).result.stage, 'active');
  assert.equal((await rider('profile')).result.displayName, '');
  assert.equal((await rider('save_profile', { displayName: 'Rider' }, { 'X-Sume-CSRF': '' })).status, 403);
  assert.equal((await rider('save_profile', { displayName: 'Rider', userId: users['other@example.test'].id })).status, 400);
  assert.equal((await rider('save_profile', { displayName: ' ' })).status, 400);
  assert.equal((await rider('save_profile', { displayName: '  Rider One  ' })).result.displayName, 'Rider One');
  assert.equal((await rider('save_profile', { displayName: 'Rider One Updated' })).status, 200);
  assert.equal((await rider('profile')).result.displayName, 'Rider One Updated');
  assert.equal((await rider('profile', undefined, { 'Sec-Fetch-Site': 'cross-site' })).status, 403);
  assert.equal((await rider('logout', {})).result.stage, 'signed_out');
  assert.equal((await rider('profile')).status, 401);

  const other = browser();
  await other('session');
  await other('login', { email: 'other@example.test', password: 'fixture' });
  assert.equal((await other('profile')).result.displayName, '');
  const staff = browser();
  await staff('session');
  assert.equal((await staff('login', { email: 'staff@example.test', password: 'fixture' })).result.stage, 'mfa');
  const before = profileCalls;
  assert.equal((await staff('profile')).status, 401);
  assert.equal((await staff('save_profile', { displayName: 'Staff' })).status, 403);
  assert.equal(profileCalls, before);
});
