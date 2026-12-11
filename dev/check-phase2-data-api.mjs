import assert from 'node:assert/strict';

const origin = new URL(process.env.SUME_LOCAL_API_ORIGIN || 'http://127.0.0.1:54321');
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname)
  && ['http:', 'https:'].includes(origin.protocol)
  && !origin.username && !origin.password && origin.pathname === '/'
  && !origin.search && !origin.hash, 'Use a disposable loopback API origin.');
const key = process.env.SUME_LOCAL_API_KEY;
function isPublicKey(value) {
  if (value?.startsWith('sb_publishable_')) return true;
  try {
    return JSON.parse(Buffer.from(value.split('.')[1], 'base64url')).role === 'anon';
  } catch {
    return false;
  }
}
assert.ok(isPublicKey(key), 'Supply an anonymous/publishable local API key.');

async function check(label, path, status, code, { headers, body } = {}) {
  const response = await fetch(new URL(`/rest/v1/${path}`, origin), {
    method: body ? 'POST' : 'GET',
    headers: { apikey: key, ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body,
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
  });
  assert.equal(response.status, status, label);
  const result = await response.json();
  if (code) assert.equal(result.code, code, label);
  else assert.ok(Array.isArray(result), label);
  console.log(`PASS ${label}: HTTP ${status}${code ? ` ${code}` : ''}`);
}

await check('private read schema is not exposed', 'staff_roles?select=user_id', 406, 'PGRST106', {
  headers: { 'Accept-Profile': 'sume_private' },
});
await check('private write schema is not exposed', 'rpc/submit_survey', 406, 'PGRST106', {
  headers: { 'Content-Profile': 'sume_private' }, body: '{"payload":{}}',
});
await check('public survey RPC does not exist', 'rpc/submit_survey', 404, 'PGRST202', {
  body: '{"payload":{}}',
});
await check('anonymous direct survey insert is forbidden', 'survey_responses', 401, '42501', {
  body: '{}',
});

const validToken = process.env.SUME_LOCAL_VALID_JWT;
if (validToken) {
  const headers = { Authorization: `Bearer ${validToken}` };
  await check('valid synthetic JWT is accepted', 'profiles?select=user_id', 200, null, { headers });
  await check('authenticated private schema is not exposed', 'staff_roles?select=user_id', 406, 'PGRST106', {
    headers: { ...headers, 'Accept-Profile': 'sume_private' },
  });
  await check('authenticated direct survey insert is forbidden', 'survey_responses', 403, '42501', {
    headers, body: '{}',
  });
} else {
  console.log('SKIP authenticated HTTP checks: no signed disposable test token supplied.');
}

const expiredToken = process.env.SUME_LOCAL_EXPIRED_JWT;
if (expiredToken) {
  await check('expired JWT is rejected by the gateway', 'profiles?select=user_id', 401, 'PGRST303', {
    headers: { Authorization: `Bearer ${expiredToken}` },
  });
} else {
  console.log('SKIP expired JWT at HTTP boundary: no signed disposable test token supplied.');
}
