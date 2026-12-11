import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import { passwordValid } from '../password-policy.js';
import { profileName, riderProfile } from './rider-profile.mjs';

const SESSION = '__Host-sume_session';
const CSRF = '__Host-sume_csrf';
const opaque = () => randomBytes(32).toString('base64url');
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const opaquePattern = /^[A-Za-z0-9_-]{43}$/;
const devHost = 'dpxrnonypoyzabzjiafx.supabase.co';
const destinations = Object.freeze({
  rider: '/account.html',
  admin: '/staff-access.html#admin',
  owner: '/staff-access.html#owner',
});
const postActions = new Set(['register', 'login', 'recover', 'verify_email', 'verify_recovery',
  'logout', 'reset_password', 'change_password', 'password_reauthenticate', 'staff_mfa', 'staff', 'delete_account', 'save_profile']);
const hash = (value) => createHash('sha256').update(value).digest('hex');
const claim = (token) => JSON.parse(Buffer.from(token.split('.')[1], 'base64url'));
const cookie = (name, value, age) => `${name}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${age}`;
const equal = (a, b) => typeof a === 'string' && a.length === b.length
  && Buffer.byteLength(a) === Buffer.byteLength(b) && timingSafeEqual(Buffer.from(a), Buffer.from(b));

class Fault extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
  }
}

function config(env) {
  const app = new URL(env.SUME_APP_ORIGIN);
  const project = new URL(env.SUME_AUTH_PROJECT_URL);
  const isLoopback = ['localhost', '127.0.0.1', '[::1]'].includes(project.hostname);
  const local = env.SUME_LOCAL_AUTH_TEST === '1' && !env.VERCEL && (isLoopback || project.hostname === devHost)
    && ['localhost', '127.0.0.1', '[::1]'].includes(app.hostname);
  const encryption = Buffer.from(env.SUME_SESSION_ENCRYPTION_KEY || '', 'base64url');
  const hmac = Buffer.from(env.SUME_RATE_SECRET || '', 'base64url');
  const publicKey = env.SUME_AUTH_PUBLISHABLE_KEY;
  const serverKey = env.SUME_AUTH_SERVER_KEY;
  if (app.protocol !== 'https:' || ((!local || !isLoopback) && project.protocol !== 'https:')
    || (!local && project.origin === app.origin)
    || [app, project].some((url) => url.username || url.password || url.pathname !== '/' || url.search || url.hash)
    || encryption.length !== 32 || hmac.length !== 32 || encryption.equals(hmac)
    || !publicKey?.startsWith('sb_publishable_')
    || !serverKey?.startsWith('sb_secret_')
    || serverKey === publicKey) throw new Error('Server Auth configuration is unavailable.');
  return { app, project, encryption, hmac, publicKey, serverKey, local, vercel: env.VERCEL === '1' };
}

function seal(config, id, value) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', config.encryption, iv);
  cipher.setAAD(Buffer.from(id));
  const body = Buffer.concat([cipher.update(JSON.stringify(value)), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url');
}

function unseal(config, id, value) {
  const bytes = Buffer.from(value, 'base64url');
  const cipher = createDecipheriv('aes-256-gcm', config.encryption, bytes.subarray(0, 12));
  cipher.setAAD(Buffer.from(id));
  cipher.setAuthTag(bytes.subarray(12, 28));
  return JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]));
}

async function readBody(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) {
    throw new Fault(415, 'invalid_request');
  }
  const reader = request.body?.getReader();
  if (!reader) throw new Fault(400, 'invalid_request');
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 4096) {
      await reader.cancel();
      throw new Fault(413, 'invalid_request');
    }
    chunks.push(value);
  }
  try {
    const json = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!json || typeof json !== 'object' || Array.isArray(json)) throw new Error();
    return json;
  } catch {
    throw new Fault(400, 'invalid_request');
  }
}

function client(config) {
  async function send(path, { method = 'POST', key = config.publicKey, access, body, prefer } = {}) {
    const headers = { apikey: key, Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (access) headers.Authorization = `Bearer ${access}`;
    if (prefer) headers.Prefer = prefer;
    const result = await fetch(new URL(path, config.project), {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body),
      redirect: 'error', signal: AbortSignal.timeout(5000),
    });
    const data = await result.json().catch(() => null);
    if (result.status >= 500) throw new Fault(503, 'unavailable');
    return { ok: result.ok, status: result.status, data };
  }
  return {
    auth: (path, opts) => send(`/auth/v1/${path}`, opts),
    profile: (query, opts) => send(`/rest/v1/profiles?${query}`, opts),
    async rpc(name, body) {
      const result = await send(`/rest/v1/rpc/${name}`, { key: config.serverKey, body });
      if (!result.ok) throw new Fault(503, 'unavailable');
      return result.data;
    },
  };
}

function sessionTokens(data) {
  const jwt = claim(data.access_token);
  if (!uuid.test(jwt.sub) || !uuid.test(jwt.session_id) || !Number.isFinite(jwt.exp)
    || jwt.role !== 'authenticated' || jwt.is_anonymous === true || typeof data.refresh_token !== 'string') {
    throw new Fault(401, 'invalid_credentials');
  }
  return { access: data.access_token, refresh: data.refresh_token, jwt };
}

function sourceIp(request, config, peer) {
  const address = config.local ? peer : config.vercel ? request.headers.get('x-vercel-forwarded-for') : null;
  if (!address || !isIP(address)) throw new Fault(503, 'unavailable');
  return address;
}

function normalizeEmail(email) {
  if (typeof email !== 'string') throw new Fault(400, 'invalid_request');
  const value = email.trim().toLowerCase();
  if (value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw new Fault(400, 'invalid_request');
  return value;
}

export async function handleAuth(request, env, { peer } = {}) {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'private, no-store',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
  });
  const reply = (data, status = 200) => new Response(JSON.stringify(data), { status, headers });
  try {
    const options = config(env);
    const url = new URL(request.url);
    const action = url.searchParams.get('action') || 'session';
    if (url.origin !== options.app.origin) throw new Fault(403, 'origin');
    const jar = new Map();
    for (const pair of (request.headers.get('cookie') || '').split(';')) {
      const [name, ...parts] = pair.trim().split('=');
      if (name !== SESSION && name !== CSRF) continue;
      const value = parts.join('=');
      if (jar.has(name) || !opaquePattern.test(value)) throw new Fault(403, 'invalid_cookie');
      jar.set(name, value);
    }
    let raw = jar.get(SESSION) || '';
    let csrf = jar.get(CSRF);
    const digest = (value) => createHmac('sha256', options.hmac).update(value).digest('hex');
    const csrfFor = () => digest(`csrf:${raw}:${csrf}`);
    const supabase = client(options);
    const state = (op, values = {}) => supabase.rpc('sume_auth_state', { p_action: op, p: { id: hash(raw), ...values } });
    const setSessionCookie = (value, expiresAt) => {
      raw = value;
      const seconds = expiresAt ? Math.max(0, Math.floor((Date.parse(expiresAt) - Date.now()) / 1000)) : 0;
      headers.append('Set-Cookie', cookie(SESSION, raw, seconds));
    };
    const establish = async (data, mode) => {
      const tokens = sessionTokens(data);
      if (!data.user?.email_confirmed_at || data.user.id !== tokens.jwt.sub) {
        throw new Fault(401, 'invalid_credentials');
      }
      const { role } = await state('identity', { user: tokens.jwt.sub });
      const newRaw = opaque();
      const row = await state('create', {
        id: hash(newRaw), user: tokens.jwt.sub, sid: tokens.jwt.session_id, role,
        mode: mode === 'recovery' ? 'recovery' : role === 'rider' ? 'active' : 'mfa',
        sealed: seal(options, hash(newRaw), tokens),
      });
      if (!row) throw new Fault(503, 'unavailable');
      if (raw) await state('revoke');
      setSessionCookie(newRaw, row.expires_at);
      return row;
    };
    const bucket = async (value, limit) => {
      if (!await supabase.rpc('sume_auth_rate', { p_key: digest(value), p_limit: limit })) {
        headers.set('Retry-After', String(600 - Math.floor(Date.now() / 1000) % 600));
        throw new Fault(429, 'try_later');
      }
    };
    const denySession = () => {
      if (raw) setSessionCookie('');
      throw new Fault(401, 'signed_out');
    };
    const load = async ({ refresh = true } = {}) => {
      if (!raw) return null;
      const row = await state('inspect');
      if (row === false) throw new Fault(409, 'retry');
      if (!row) {
        setSessionCookie('');
        return null;
      }
      const tokens = unseal(options, row.id_hash, row.sealed);
      if (!refresh || tokens.jwt.exp > Date.now() / 1000 + 30) return { row, tokens };
      const leased = await state('lease');
      if (leased === false) throw new Fault(409, 'retry');
      if (!leased) return null;
      try {
        // Re-read under the lease: another request may have just rotated the tokens.
        const latest = unseal(options, leased.id_hash, leased.sealed);
        if (latest.jwt.exp > Date.now() / 1000 + 30) return { row: leased, tokens: latest };
        const next = await supabase.auth('token?grant_type=refresh_token', { body: { refresh_token: latest.refresh } });
        if (!next.ok) {
          if (next.status === 429) throw new Fault(503, 'unavailable');
          await state('revoke');
          setSessionCookie('');
          return null;
        }
        const renewed = sessionTokens(next.data);
        if (renewed.jwt.sub !== leased.user_id || renewed.jwt.session_id !== leased.auth_session_id
          || (leased.mode === 'active' && leased.role !== 'rider' && renewed.jwt.aal !== 'aal2')) {
          await state('revoke');
          setSessionCookie('');
          return null;
        }
        const saved = await state('save', { lease: leased.lease, sid: renewed.jwt.session_id,
          sealed: seal(options, leased.id_hash, renewed) });
        return saved ? { row: saved, tokens: renewed } : null;
      } finally {
        await state('release', { lease: leased.lease });
      }
    };
    const status = async (current) => {
      if (!current) return { stage: 'signed_out' };
      const { row, tokens } = current;
      if (row.mode !== 'active') return { stage: row.mode };
      if (row.role !== 'rider' && tokens.jwt.aal !== 'aal2') return denySession();
      const user = await supabase.auth('user', { method: 'GET', access: tokens.access });
      if (!user.ok || user.data?.id !== row.user_id || !user.data.email_confirmed_at) {
        await state('revoke');
        return denySession();
      }
      return { stage: 'active', email: user.data.email, role: row.role, destination: destinations[row.role] };
    };

    if (request.method === 'GET' && ['session', 'profile'].includes(action)) {
      if (request.headers.get('sec-fetch-site') === 'cross-site') throw new Fault(403, 'origin');
      if (action === 'profile') {
        const current = await load();
        const identity = await status(current);
        if (identity.stage !== 'active') throw new Fault(401, 'signed_out');
        if (identity.role !== 'rider') throw new Fault(403, 'forbidden');
        const displayName = await riderProfile(supabase.profile, current.tokens, current.row.user_id);
        return reply({ displayName });
      }
      if (!csrf) {
        csrf = opaque();
        headers.append('Set-Cookie', cookie(CSRF, csrf, 30 * 86400));
      }
      return reply({ ...await status(await load()), csrf: csrfFor() });
    }
    if (request.method !== 'POST') throw new Fault(405, 'method');
    if (request.headers.get('origin') !== options.app.origin || !csrf
      || !equal(request.headers.get('x-sume-csrf'), csrfFor())) throw new Fault(403, 'csrf');
    if (!postActions.has(action)) throw new Fault(404, 'not_found');
    const body = await readBody(request);
    await bucket(`ip:${sourceIp(request, options, peer)}`, 40);

    if (['register', 'login', 'recover'].includes(action)) {
      const email = normalizeEmail(body.email);
      await bucket(`email:${email}`, 8);
      if (action === 'recover') {
        await supabase.auth('recover', { body: { email } });
        return reply({ accepted: true }, 202);
      }
      if (action === 'register') {
        if (!passwordValid(body.password)) throw new Fault(400, 'invalid_password');
        const settings = await supabase.auth('settings', { method: 'GET' });
        if (!settings.ok || settings.data?.mailer_autoconfirm !== false) throw new Fault(503, 'unavailable');
        await supabase.auth('signup', { body: { email, password: body.password } });
        return reply({ accepted: true }, 202);
      }
      if (typeof body.password !== 'string' || !body.password || Buffer.byteLength(body.password) > 72) {
        throw new Fault(401, 'invalid_credentials');
      }
      const result = await supabase.auth('token?grant_type=password', { body: { email, password: body.password } });
      if (!result.ok) throw new Fault(401, 'invalid_credentials');
      const row = await establish(result.data, 'active');
      return reply({ stage: row.mode, csrf: csrfFor() });
    }

    if (action === 'verify_email' || action === 'verify_recovery') {
      if (typeof body.token !== 'string' || !/^[A-Za-z0-9_-]{20,200}$/.test(body.token)) {
        throw new Fault(400, 'invalid_link');
      }
      const result = await supabase.auth('verify', {
        body: { token_hash: body.token, type: action === 'verify_email' ? 'email' : 'recovery' },
      });
      if (!result.ok) throw new Fault(400, 'invalid_link');
      if (action === 'verify_email') {
        const { jwt } = sessionTokens(result.data);
        await state('revoke_provider', { user: jwt.sub, sid: jwt.session_id });
        return reply({ confirmed: true });
      }
      await establish(result.data, 'recovery');
      return reply({ stage: 'recovery', csrf: csrfFor() });
    }
    if (action === 'logout') {
      if (raw) await state('revoke');
      setSessionCookie('');
      return reply({ stage: 'signed_out', csrf: csrfFor() });
    }

    const current = await load();
    if (!current) return denySession();
    const { row, tokens } = current;
    await bucket(`session:${row.id_hash}:${action}`, 8);
    if (action === 'save_profile') {
      if (row.mode !== 'active' || row.role !== 'rider') throw new Fault(403, 'forbidden');
      if (Object.keys(body).length !== 1 || !Object.hasOwn(body, 'displayName')) throw new Fault(400, 'invalid_request');
      const name = profileName(body.displayName);
      if (!name) throw new Fault(400, 'invalid_profile_name');
      await status(current);
      const displayName = await riderProfile(supabase.profile, tokens, row.user_id, name);
      return reply({ displayName });
    }
    if (action === 'reset_password' && row.mode === 'recovery') {
      if (!passwordValid(body.password)) throw new Fault(400, 'invalid_password');
      const lease = await state('lease');
      if (lease === false) throw new Fault(409, 'retry');
      if (!lease) return denySession();
      try {
        if (await state('revoke_other', { lease: lease.lease }) !== true) throw new Fault(503, 'unavailable');
        const latest = unseal(options, lease.id_hash, lease.sealed);
        const result = await supabase.auth('user', { method: 'PUT', access: latest.access, body: { password: body.password } });
        if (!result.ok) throw new Fault(400, 'invalid_password');
        if (await state('revoke_all', { lease: lease.lease }) !== true) throw new Fault(503, 'unavailable');
        setSessionCookie('');
        return reply({ changed: true, csrf: csrfFor() });
      } finally {
        if (raw) await state('release', { lease: lease.lease });
      }
    }
    if (action === 'staff_mfa' && row.mode === 'mfa') {
      if (typeof body.code !== 'string' || !/^\d{6}$/.test(body.code)) throw new Fault(400, 'invalid_code');
      const lease = await state('lease');
      if (lease === false) throw new Fault(409, 'retry');
      if (!lease) return denySession();
      try {
        const latest = unseal(options, lease.id_hash, lease.sealed);
        const assignment = await state('identity', { user: row.user_id });
        const user = await supabase.auth('user', { method: 'GET', access: latest.access });
        const factor = user.data?.factors?.find((item) => item.id === assignment?.factor
          && item.factor_type === 'totp' && item.status === 'verified');
        if (!user.ok || user.data.id !== row.user_id || !factor || !uuid.test(factor.id)) {
          throw new Fault(403, 'mfa_unavailable');
        }
        const challenge = await supabase.auth(`factors/${factor.id}/challenge`, { access: latest.access, body: {} });
        if (!challenge.ok || !uuid.test(challenge.data?.id)) throw new Fault(400, 'invalid_code');
        const verification = await supabase.auth(`factors/${factor.id}/verify`, {
          access: latest.access, body: { challenge_id: challenge.data.id, code: body.code },
        });
        if (!verification.ok) throw new Fault(400, 'invalid_code');
        const upgraded = sessionTokens(verification.data);
        if (upgraded.jwt.aal !== 'aal2' || upgraded.jwt.sub !== row.user_id) throw new Fault(403, 'mfa_unavailable');
        const replacement = opaque();
        const saved = await state('mfa_complete', { lease: lease.lease, sid: upgraded.jwt.session_id,
          factor: factor.id,
          new_id: hash(replacement), sealed: seal(options, hash(replacement), upgraded) });
        if (!saved) {
          await state('revoke_provider', { user: upgraded.jwt.sub, sid: upgraded.jwt.session_id });
          await state('revoke');
          return denySession();
        }
        setSessionCookie(replacement, saved.expires_at);
        return reply({ stage: 'active', role: saved.role, csrf: csrfFor() });
      } finally {
        if (raw && hash(raw) === lease.id_hash) await state('release', { lease: lease.lease });
      }
    }
    if (row.mode !== 'active') throw new Fault(403, 'forbidden');
    if (action === 'password_reauthenticate' || action === 'change_password') {
      const identity = await status(current);
      if (action === 'password_reauthenticate') {
        const result = await supabase.auth('reauthenticate', { method: 'GET', access: tokens.access });
        if (result.status === 429) throw new Fault(429, 'try_later');
        if (!result.ok) throw new Fault(503, 'unavailable');
        return reply({ sent: true });
      }
      if (!passwordValid(body.password)) throw new Fault(400, 'invalid_password');
      if (typeof body.current_password !== 'string' || !body.current_password
          || Buffer.byteLength(body.current_password) > 72) throw new Fault(400, 'current_password');
      if (body.nonce !== undefined && (typeof body.nonce !== 'string' || !/^\d{6,10}$/.test(body.nonce))) {
        throw new Fault(400, 'invalid_reauth_code');
      }
      const lease = await state('lease');
      if (lease === false) throw new Fault(409, 'retry');
      if (!lease) return denySession();
      try {
        const latest = unseal(options, lease.id_hash, lease.sealed);
        // Verify the old credential without replacing the original session. Its
        // age must still be available to Auth when it checks the email code.
        const proof = await supabase.auth('token?grant_type=password', {
          body: { email: identity.email, password: body.current_password },
        });
        if (proof.status === 429) throw new Fault(429, 'try_later');
        if (!proof.ok) throw new Fault(400, 'current_password');
        const { jwt } = sessionTokens(proof.data);
        if (jwt.sub !== row.user_id || jwt.session_id === row.auth_session_id) throw new Fault(403, 'forbidden');
        await state('revoke_provider', { user: jwt.sub, sid: jwt.session_id });
        const result = await supabase.auth('user', {
          method: 'PUT', access: latest.access,
          body: { password: body.password, current_password: body.current_password, nonce: body.nonce },
        });
        if (!result.ok) {
          const code = result.data?.error_code || result.data?.code;
          if (code === 'reauthentication_needed') throw new Fault(403, 'reauth_needed');
          if (code === 'reauthentication_not_valid') throw new Fault(400, 'invalid_reauth_code');
          if (['current_password_required', 'current_password_mismatch'].includes(code)) {
            throw new Fault(400, 'current_password');
          }
          if (result.status === 429) throw new Fault(429, 'try_later');
          throw new Fault(400, 'invalid_password');
        }
        // Auth revokes the other provider sessions on success; close this one too.
        await state('revoke');
        setSessionCookie('');
        return reply({ changed: true, csrf: csrfFor() });
      } finally {
        if (raw) await state('release', { lease: lease.lease });
      }
    }
    if (action === 'staff') {
      if (row.role === 'rider' || tokens.jwt.aal !== 'aal2'
        || (body.expectedRole !== undefined && body.expectedRole !== row.role)) throw new Fault(403, 'forbidden');
      const role = await supabase.auth('user', { method: 'GET', access: tokens.access });
      if (!role.ok || role.data?.id !== row.user_id) return denySession();
      const response = await fetch(new URL('/rest/v1/rpc/current_staff_role', options.project), {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(5000),
        headers: { apikey: options.publicKey, Authorization: `Bearer ${tokens.access}`, 'Content-Type': 'application/json' },
        body: '{}',
      });
      if (!response.ok || await response.json() !== row.role || !await state('touch')) {
        throw new Fault(403, 'forbidden');
      }
      return reply({ role: row.role });
    }
    if (action === 'delete_account') {
      if (body.confirm !== true || typeof body.password !== 'string' || !body.password
        || Buffer.byteLength(body.password) > 72) throw new Fault(400, 'invalid_request');
      const identity = await status(current);
      const recent = await supabase.auth('token?grant_type=password', {
        body: { email: identity.email, password: body.password },
      });
      if (!recent.ok) throw new Fault(401, 'invalid_credentials');
      const { jwt } = sessionTokens(recent.data);
      if (jwt.sub !== row.user_id) throw new Fault(401, 'invalid_credentials');
      await state('revoke_provider', { user: jwt.sub, sid: jwt.session_id });
      const deleted = await state('delete_account');
      if (deleted === false) throw new Fault(409, 'last_owner');
      if (deleted !== true) return denySession();
      setSessionCookie('');
      return reply({ deleted: true, csrf: csrfFor() });
    }
    throw new Fault(404, 'not_found');
  } catch (error) {
    const known = error instanceof Fault;
    return reply({ error: known ? error.message : 'unavailable' }, known ? error.status : 503);
  }
}
