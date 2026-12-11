import assert from 'node:assert/strict';
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createServer, request } from 'node:https';
import { Readable } from 'node:stream';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { handleAuth } from '../server/sume-auth.mjs';

const env = {
  ...process.env,
  VERCEL: '',
  SUME_APP_ORIGIN: `https://localhost:${Number(process.env.SUME_TEST_PORT || 4443)}`,
  SUME_LOCAL_AUTH_TEST: '1',
  SUME_SESSION_ENCRYPTION_KEY: randomBytes(32).toString('base64url'),
  SUME_RATE_SECRET: randomBytes(32).toString('base64url'),
};
const origin = env.SUME_APP_ORIGIN;
const project = new URL(env.SUME_AUTH_PROJECT_URL);
const mail = new URL(env.SUME_TEST_MAIL_URL);
const dbUrl = new URL(env.SUME_TEST_DB_URL);
assert.ok([project, mail, dbUrl].every((url) => url.hostname === '127.0.0.1'),
  'Fixtures may target only a disposable loopback project.');
assert.equal(env.SUME_TEST_DISPOSABLE, 'yes');
const ca = readFileSync(env.SUME_TEST_TLS_CERT);
const password = 'Synthetic!phase3-old-123';
const newPassword = 'Synthetic!phase3-new-456';
const runId = randomBytes(4).toString('hex');
const email = (name) => `sume-${name}-${runId}@example.test`;
const userId = /^[0-9a-f-]{36}$/;
const db = (sql) => execFileSync(env.SUME_TEST_PSQL, ['-XAtq', '-v', 'ON_ERROR_STOP=1', dbUrl.href, '-c', sql],
  { encoding: 'utf8' }).trim();

function http(action, browser, body, overrides = {}) {
  const content = body === undefined ? undefined : JSON.stringify(body);
  const jar = [...browser.cookies].map(([key, value]) => `${key}=${value}`).join('; ');
  return new Promise((resolve, reject) => {
    const req = request(`${origin}/api/auth?action=${action}`, {
      ca, method: content ? 'POST' : 'GET',
      headers: {
        Cookie: jar, ...(content ? {
          Origin: origin, 'X-Sume-CSRF': browser.csrf || '', 'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(content),
        } : {}), ...overrides,
      },
    }, (res) => {
      let raw = '';
      res.on('data', (chunk) => { raw += chunk; });
      res.on('end', () => {
        try {
          for (const line of res.headers['set-cookie'] || []) {
            const [key, value] = line.split(';')[0].split('=');
            if (value) browser.cookies.set(key, value);
            else browser.cookies.delete(key);
          }
          const data = JSON.parse(raw);
          if (data.csrf) browser.csrf = data.csrf;
          resolve({ code: res.statusCode, data, headers: res.headers });
        } catch (error) { reject(error); }
      });
    });
    req.on('error', reject);
    req.end(content);
  });
}

const browser = () => ({ csrf: '', cookies: new Map() });
const sessionCookie = '__Host-sume_session';

async function mailToken(address, kind) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const response = await fetch(new URL('/api/v1/messages', mail));
    const result = await response.json();
    for (const entry of result.messages || []) {
      if (!entry.To?.some((recipient) => recipient.Address === address)) continue;
      const full = await (await fetch(new URL(`/api/v1/message/${entry.ID}`, mail))).json();
      for (const match of (full.HTML || '').replaceAll('&amp;', '&').matchAll(/href="([^"]+)"/g)) {
        const url = new URL(match[1]);
        const params = url.hash ? new URLSearchParams(url.hash.slice(1)) : url.searchParams;
        const type = params.get('type');
        if (type === kind || (kind === 'email' && type === 'signup')) {
          const token = params.get('token_hash') || params.get('token');
          if (token) return token;
        }
      }
    }
    await delay(250);
  }
  throw new Error('Synthetic email was not received.');
}

async function mailedReauthCode(address) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const result = await (await fetch(new URL('/api/v1/messages', mail))).json();
    for (const entry of result.messages || []) {
      if (!entry.To?.some((recipient) => recipient.Address === address)
          || !/reauth|verification code/i.test(entry.Subject)) continue;
      const full = await (await fetch(new URL(`/api/v1/message/${entry.ID}`, mail))).json();
      const code = `${full.Text || ''} ${full.HTML || ''} ${entry.Subject}`.match(/\b\d{6}\b/)?.[0];
      if (code) return code;
    }
    await delay(250);
  }
  throw new Error('Synthetic reauthentication email was not received.');
}

async function provider(path, body, access, method = 'POST') {
  const result = await fetch(new URL(`/auth/v1/${path}`, project), {
    method, redirect: 'error',
    headers: { apikey: env.SUME_AUTH_PUBLISHABLE_KEY, 'Content-Type': 'application/json',
      ...(access ? { Authorization: `Bearer ${access}` } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  assert.ok(result.ok, `Local Auth ${path}: HTTP ${result.status}`);
  return result.json();
}

function totp(secret, step = Math.floor(Date.now() / 30000)) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bits = [...secret.replace(/=+$/, '')].map((c) => alphabet.indexOf(c).toString(2).padStart(5, '0')).join('');
  const key = Buffer.from((bits.match(/.{8}/g) || []).map((x) => parseInt(x, 2)));
  const count = Buffer.alloc(8);
  count.writeBigUInt64BE(BigInt(step));
  const digest = createHmac('sha1', key).update(count).digest();
  const offset = digest.at(-1) & 15;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1000000).padStart(6, '0');
}

function expireAccessOnly(row) {
  const key = Buffer.from(env.SUME_SESSION_ENCRYPTION_KEY, 'base64url');
  const sealed = Buffer.from(row.sealed, 'base64url');
  const iv = randomBytes(12);
  const decipher = createDecipheriv('aes-256-gcm', key, sealed.subarray(0, 12));
  decipher.setAAD(Buffer.from(row.id_hash));
  decipher.setAuthTag(sealed.subarray(12, 28));
  const tokens = JSON.parse(Buffer.concat([decipher.update(sealed.subarray(28)), decipher.final()]));
  tokens.jwt.exp = 1;
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(row.id_hash));
  const body = Buffer.concat([cipher.update(JSON.stringify(tokens)), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url');
}

test('Phase 3: disposable HTTPS, Supabase Auth, PostgREST and mail', async (t) => {
  const server = createServer({ key: readFileSync(env.SUME_TEST_TLS_KEY), cert: ca }, async (incoming, outgoing) => {
    try {
      const req = new Request(new URL(incoming.url, origin), {
        method: incoming.method, headers: incoming.headers,
        ...(incoming.method === 'POST' ? { body: Readable.toWeb(incoming), duplex: 'half' } : {}),
      });
      const result = await handleAuth(req, env, { peer: incoming.socket.remoteAddress });
      outgoing.writeHead(result.status, { ...Object.fromEntries(result.headers),
        'Set-Cookie': result.headers.getSetCookie() });
      outgoing.end(await result.text());
    } catch {
      outgoing.writeHead(500);
      outgoing.end('{"error":"harness"}');
    }
  });
  await new Promise((resolve, reject) => server.listen(Number(new URL(origin).port), 'localhost', resolve).on('error', reject));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const rider = browser();
  const address = email('rider');
  let initialProviderId;
  const actorWhere = `user_id = (select id from auth.users where email = '${address}')`;

  await t.test('CSRF, cookies and legacy flag rejection', async () => {
    const initial = await http('session', rider);
    assert.equal(initial.data.stage, 'signed_out');
    assert.match(initial.headers['set-cookie'][0], /Path=\/; Secure; HttpOnly; SameSite=Lax/);
    assert.equal((await http('login', rider, { email: address, password }, { Origin: 'https://example.invalid' })).code, 403);
    assert.equal((await http('login', rider, { email: address, password }, { 'X-Sume-CSRF': '' })).code, 403);
    assert.equal((await http('session', rider, undefined, {
      Cookie: 'sume_admin_session=true; sume_rider_session=fake; sume_owner_session=true',
    })).data.stage, 'signed_out');
    assert.equal((await http('staff', rider, { role: 'owner' })).code, 401);
  });

  await t.test('registration, email verification and invalid/valid login', async () => {
    assert.equal((await http('register', rider, { email: address, password: 'MissingSymbol2026' })).data.error, 'invalid_password');
    assert.equal((await http('register', rider, { email: address, password, role: 'owner' })).code, 202);
    const unconfirmed = await http('login', rider, { email: address, password });
    assert.equal(unconfirmed.code, 401);
    assert.deepEqual(unconfirmed.data, { error: 'invalid_credentials' });
    const token = await mailToken(address, 'email');
    assert.equal((await http('verify_email', rider, { token: 'a'.repeat(32) })).code, 400);
    assert.equal((await http('verify_email', rider, { token })).data.confirmed, true);
    assert.equal((await http('verify_email', rider, { token })).code, 400);
    const invalid = await http('login', rider, { email: address, password: 'wrong' });
    const missing = await http('login', rider, { email: email('missing'), password });
    assert.deepEqual([invalid.code, invalid.data], [missing.code, missing.data]);
    const login = await http('login', rider, { email: address, password, role: 'owner' });
    assert.equal(login.code, 200);
    assert.equal(login.data.stage, 'active');
    assert.match(login.headers['set-cookie'][0], /^__Host-sume_session=.*Secure; HttpOnly; SameSite=Lax/);
    const riderSession = await http('session', rider);
    assert.equal(riderSession.data.role, 'rider');
    assert.equal(riderSession.data.destination, '/account.html');
    assert.equal((await http('staff', rider, { role: 'owner' })).code, 403);
    assert.equal((await http('register', rider, { email: address, password })).code, 202);
    initialProviderId = db(`select auth_session_id from sume_private.web_sessions where ${actorWhere}`);
    assert.match(initialProviderId, userId);
  });

  await t.test('rider profile round trip uses own-row grants and session-bound CSRF', async () => {
    assert.equal((await http('profile', browser())).code, 401);
    assert.equal((await http('profile', rider)).data.displayName, '');
    assert.equal((await http('save_profile', rider, { displayName: 'Local Rider' }, { 'X-Sume-CSRF': '' })).code, 403);
    assert.equal((await http('save_profile', rider, { displayName: 'Local Rider', role: 'owner' })).code, 400);
    assert.equal((await http('save_profile', rider, { displayName: '  Local Rider  ' })).data.displayName, 'Local Rider');
    assert.equal((await http('save_profile', rider, { displayName: 'Local Rider Updated' })).data.displayName, 'Local Rider Updated');
    assert.equal((await http('profile', rider)).data.displayName, 'Local Rider Updated');
    assert.equal(db(`select display_name from public.profiles where ${actorWhere}`), 'Local Rider Updated');
  });

  await t.test('session persists across requests, rotates tokens and enforces expiry', async () => {
    const refresh = browser();
    refresh.cookies = new Map(rider.cookies);
    assert.equal((await http('session', refresh)).data.email, address);
    const row = JSON.parse(db(`select row_to_json(w) from sume_private.web_sessions w where ${actorWhere}`));
    assert.ok(Date.parse(row.expires_at) - Date.now() > 29.99 * 86400000);
    const expired = expireAccessOnly(row);
    db(`update sume_private.web_sessions set sealed = '${expired}' where ${actorWhere}`);
    assert.equal((await http('session', rider)).data.stage, 'active');
    const renewed = JSON.parse(db(`select row_to_json(w) from sume_private.web_sessions w where ${actorWhere}`));
    assert.notEqual(renewed.sealed, expired);
    assert.equal(renewed.expires_at, row.expires_at);
    db(`update sume_private.web_sessions set expires_at = now() - interval '1 second' where ${actorWhere}`);
    assert.equal((await http('session', rider)).data.stage, 'signed_out');
    assert.equal(db(`select count(*) from auth.sessions where id = '${initialProviderId}'`), '0');
    assert.equal((await http('login', rider, { email: address, password })).data.stage, 'active');
  });

  await t.test('password recovery is generic and revokes all existing sessions', async () => {
    db('truncate sume_private.auth_rate_windows');
    const first = await http('recover', rider, { email: address });
    const missing = await http('recover', rider, { email: email('missing') });
    assert.deepEqual([first.code, first.data], [missing.code, missing.data]);
    const linkBrowser = browser();
    await http('session', linkBrowser);
    const token = await mailToken(address, 'recovery');
    assert.equal((await http('verify_recovery', linkBrowser, { token })).data.stage, 'recovery');
    assert.equal((await http('staff', linkBrowser, {})).code, 403);
    assert.equal((await http('password_reauthenticate', linkBrowser, {})).code, 403);
    assert.equal((await http('reset_password', linkBrowser, { password: 'PasswordMissingSymbol123' })).data.error, 'invalid_password');
    assert.equal((await http('reset_password', linkBrowser, { password: newPassword })).data.changed, true);
    assert.equal((await http('session', rider)).data.stage, 'signed_out');
    assert.equal((await http('login', rider, { email: address, password })).code, 401);
    assert.equal((await http('login', rider, { email: address, password: newPassword })).data.stage, 'active');
  });

  await t.test('signed-in password change requires the current password and verifies older sessions by email', async () => {
    db('truncate sume_private.auth_rate_windows');
    const client = browser();
    const address = email('change');
    const finalPassword = 'Synthetic!phase3-final-789';
    await http('session', client);
    assert.equal((await http('register', client, { email: address, password })).code, 202);
    assert.equal((await http('verify_email', client, { token: await mailToken(address, 'email') })).code, 200);
    assert.equal((await http('login', client, { email: address, password })).data.stage, 'active');
    assert.equal((await http('change_password', client, { password: newPassword })).data.error, 'current_password');
    assert.equal((await http('change_password', client, {
      current_password: 'Incorrect@Pass123', password: newPassword,
    })).data.error, 'current_password');
    assert.equal((await http('change_password', client, {
      current_password: password, password: newPassword,
    })).data.changed, true);
    assert.equal((await http('session', client)).data.stage, 'signed_out');
    assert.equal((await http('login', client, { email: address, password: newPassword })).data.stage, 'active');
    db(`update auth.sessions set created_at = now() - interval '25 hours'
      where user_id = (select id from auth.users where email = '${address}')`);
    assert.equal((await http('change_password', client, {
      current_password: newPassword, password: finalPassword,
    })).data.error, 'reauth_needed');
    assert.equal((await http('password_reauthenticate', client, {})).data.sent, true);
    const nonce = await mailedReauthCode(address);
    assert.equal((await http('change_password', client, {
      current_password: newPassword, password: finalPassword, nonce: nonce === '000000' ? '111111' : '000000',
    })).data.error, 'invalid_reauth_code');
    assert.equal((await http('change_password', client, {
      current_password: newPassword, password: finalPassword, nonce,
    })).data.changed, true);
    assert.equal((await http('login', client, { email: address, password: newPassword })).code, 401);
    assert.equal((await http('login', client, { email: address, password: finalPassword })).data.stage, 'active');
  });

  await t.test('logout revokes captured cookie and provider session; deletion cascades personal data', async () => {
    const replay = browser();
    replay.cookies = new Map(rider.cookies);
    const id = db(`select auth_session_id from sume_private.web_sessions where ${actorWhere}`);
    assert.equal((await http('logout', rider, {})).data.stage, 'signed_out');
    assert.equal((await http('session', replay)).data.stage, 'signed_out');
    assert.equal(db(`select count(*) from auth.sessions where id = '${id}'`), '0');
    // Start a new bucket in the isolated test database.
    db('truncate sume_private.auth_rate_windows');
    assert.equal((await http('login', rider, { email: address, password: newPassword })).data.stage, 'active');
    const user = db(`select id from auth.users where email = '${address}'`);
    assert.match(user, userId);
    db(`insert into public.profiles(user_id,display_name) values ('${user}','Synthetic');
      insert into public.survey_responses(respondent_id,category,age_range,bike_usage,ride_price,bike_preference,purpose,replace_transport)
      values ('${user}','student','18to24','weekly','100to200','classic','school','partial');
      insert into public.survey_locations(response_id,position,latitude,longitude)
      select id,1,36.75,3.05 from public.survey_responses where respondent_id = '${user}';
      insert into public.consent_records(user_id,purpose,action,notice_version)
      values ('${user}','product_updates','granted','synthetic');`);
    assert.equal((await http('delete_account', rider, { confirm: false, password: newPassword })).code, 400);
    assert.equal((await http('delete_account', rider, { confirm: true, password: 'wrong' })).code, 401);
    assert.equal((await http('delete_account', rider, { confirm: true, password: newPassword })).data.deleted, true);
    assert.equal((await http('session', rider)).data.stage, 'signed_out');
    for (const [table, field] of [['auth.users', 'id'], ['auth.sessions', 'user_id'], ['public.profiles', 'user_id'],
      ['public.survey_responses', 'respondent_id'], ['public.consent_records', 'user_id']]) {
      assert.equal(db(`select count(*) from ${table} where ${field} = '${user}'`), '0');
    }
    assert.equal(db('select count(*) from public.survey_locations'), '0');
  });

  await t.test('staff TOTP is mandatory; verified staff time out or lose access when revoked', async () => {
    db('truncate sume_private.auth_rate_windows');
    const staff = browser();
    const address = email('staff');
    await http('session', staff);
    assert.equal((await http('register', staff, { email: address, password })).code, 202);
    assert.equal((await http('verify_email', staff, { token: await mailToken(address, 'email') })).code, 200);
    const setup = await provider('token?grant_type=password', { email: address, password });
    const id = setup.user.id;
    assert.match(id, userId);
    db(`insert into sume_private.staff_roles(user_id,role) values ('${id}','owner')`);
    assert.equal((await http('login', staff, { email: address, password })).data.stage, 'mfa');
    assert.equal((await http('staff', staff, {})).code, 403);
    assert.equal((await http('staff_mfa', staff, { code: '000000' })).data.error, 'mfa_unavailable');
    assert.equal((await http('logout', staff, {})).code, 200);
    const enrollment = await provider('factors', { factor_type: 'totp', friendly_name: 'Synthetic fixture' }, setup.access_token);
    const challenge = await provider(`factors/${enrollment.id}/challenge`, {}, setup.access_token);
    await provider(`factors/${enrollment.id}/verify`, { challenge_id: challenge.id,
      code: totp(enrollment.totp.secret) }, setup.access_token);
    assert.match(enrollment.id, userId);
    db(`update sume_private.staff_roles set totp_factor_id = '${enrollment.id}' where user_id = '${id}'`);
    const wait = 30000 - (Date.now() % 30000) + 500;
    await delay(wait);
    assert.equal((await http('login', staff, { email: address, password })).data.stage, 'mfa');
    const prior = staff.cookies.get(sessionCookie);
    const mfa = await http('staff_mfa', staff, { code: totp(enrollment.totp.secret) });
    assert.deepEqual([mfa.code, mfa.data.stage, mfa.data.role], [200, 'active', 'owner'], mfa.data.error);
    assert.notEqual(staff.cookies.get(sessionCookie), prior);
    assert.equal((await http('staff', staff, {})).data.role, 'owner');
    assert.equal((await http('session', staff)).data.destination, '/staff-access.html#owner');
    assert.equal((await http('staff', staff, { expectedRole: 'owner' })).code, 200);
    assert.equal((await http('staff', staff, { expectedRole: 'admin' })).code, 403);
    assert.equal((await http('delete_account', staff, { confirm: true, password })).data.error, 'last_owner');
    const lifetime = Number(db(`select extract(epoch from expires_at - last_activity) from sume_private.web_sessions where user_id = '${id}'`));
    assert.ok(lifetime <= 28800 && lifetime > 28700);
    db(`update sume_private.web_sessions set last_activity = now() - interval '31 minutes' where user_id = '${id}'`);
    assert.equal((await http('session', staff)).data.stage, 'signed_out');
    assert.equal((await http('login', staff, { email: address, password })).data.stage, 'mfa');
    db(`delete from sume_private.staff_roles where user_id = '${id}'`);
    assert.equal((await http('session', staff)).data.stage, 'signed_out');
    db(`insert into sume_private.staff_roles (user_id, role, totp_factor_id)
      values ('${id}', 'admin', '${enrollment.id}')`);
    await delay(30000 - (Date.now() % 30000) + 500);
    assert.equal((await http('login', staff, { email: address, password })).data.stage, 'mfa');
    assert.equal((await http('staff_mfa', staff, { code: totp(enrollment.totp.secret) })).data.role, 'admin');
    assert.equal((await http('session', staff)).data.destination, '/staff-access.html#admin');
    assert.equal((await http('staff', staff, { expectedRole: 'admin' })).code, 200);
    assert.equal((await http('staff', staff, { expectedRole: 'owner' })).code, 403);
  });

  await t.test('authentication attempt limits have generic responses', async () => {
    db('truncate sume_private.auth_rate_windows');
    const client = browser();
    await http('session', client);
    for (let n = 0; n < 8; n++) assert.equal((await http('login', client, { email: email('limited'), password })).code, 401);
    const exceeded = await http('login', client, { email: email('limited'), password });
    assert.equal(exceeded.code, 429);
    assert.ok(Number(exceeded.headers['retry-after']) > 0);
  });
});
