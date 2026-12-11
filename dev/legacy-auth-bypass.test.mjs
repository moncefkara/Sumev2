import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

test('declining cleanup cannot restore legacy login, sessions, or role assignment', () => {
  const stored = new Map([
    ['sume_admin_session', 'true'],
    ['sume_admin_session_v2', 'true'],
    ['sume_owner_session', 'true'],
    ['sume_rider_session', '"rider@example.test"'],
    ['sume_admin_accounts', '[{"email":"admin@example.test","password":"synthetic"}]'],
  ]);
  const reads = [];
  const storage = {
    getItem(key) { reads.push(key); return stored.get(key); },
    setItem(key, value) { stored.set(key, value); },
  };
  const sandbox = { window: {}, localStorage: storage, sessionStorage: storage };
  runInNewContext(readFileSync(new URL('../backend.js', import.meta.url), 'utf8'), sandbox);
  const backend = sandbox.window.SumeBackend;
  backend.initialize();
  backend.setAdminSession(true);
  assert.equal(backend.isAdminSessionActive(), false);
  assert.equal(backend.isOwnerSessionActive(), false);
  assert.equal(backend.authenticateAdmin('admin@example.test', 'synthetic'), false);
  assert.equal(backend.addAdminCredential({ email: 'admin@example.test', password: 'synthetic' }).ok, false);
  assert.equal(backend.getRiderSession, undefined);
  assert.equal(backend.registerRider, undefined);
  assert.deepEqual(reads, ['sume_surveys']);
  assert.equal(stored.get('sume_admin_session_v2'), 'true');
  assert.equal(backend.isSurveyIntakeOpen(), false);
  const before = stored.get('sume_surveys');
  assert.equal(backend.submitSurvey({ email: 'synthetic@example.test' }).ok, false);
  assert.equal(stored.get('sume_surveys'), before);
});
