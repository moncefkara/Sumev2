import assert from 'node:assert/strict';
import { test } from 'node:test';
import api from '../api/auth.js';

test('hosted Auth stays closed without production opt-in or when pointed at sume-dev', async (t) => {
  const change = {
    VERCEL: '1', VERCEL_ENV: 'production', SUME_AUTH_ENABLED: '1',
    SUME_AUTH_PRODUCTION_PROJECT_REF: 'dpxrnonypoyzabzjiafx',
    SUME_AUTH_PROJECT_URL: 'https://dpxrnonypoyzabzjiafx.supabase.co',
    SUME_LOCAL_AUTH_TEST: '',
  };
  const previous = Object.fromEntries(Object.keys(change).map((name) => [name, process.env[name]]));
  t.after(() => {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });
  Object.assign(process.env, change);
  const check = async () => {
    const response = await api.fetch(new Request('https://sume.example.test/api/auth?action=session'));
    assert.equal(response.status, 503);
    assert.equal(response.headers.get('cache-control'), 'private, no-store');
    assert.deepEqual(await response.json(), { error: 'unavailable' });
  };
  await check();
  process.env.SUME_AUTH_PRODUCTION_PROJECT_REF = 'abcdefghijklmnopqrst';
  await check();
  process.env.SUME_AUTH_PROJECT_URL = 'https://abcdefghijklmnopqrst.supabase.co';
  process.env.SUME_AUTH_ENABLED = '';
  await check();
  process.env.SUME_AUTH_ENABLED = '1';
  process.env.VERCEL_ENV = 'preview';
  await check();
});
