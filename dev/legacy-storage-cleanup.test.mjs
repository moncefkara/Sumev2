import assert from 'node:assert/strict';
import { test } from 'node:test';
import { purgeLegacySumeStorage } from './legacy-storage-cleanup.mjs';

function fixture(entries) {
  const items = new Map(entries);
  return { removeItem: (key) => items.delete(key), items };
}

test('default removes only app-owned legacy credentials and sessions', () => {
  const localStorage = fixture([
    ['sume_admin_accounts', 'synthetic-admin-record'],
    ['sume_rider_accounts', 'synthetic-rider-record'],
    ['sume_admin_session', 'true'],
    ['sume_admin_session_v2', 'true'],
    ['sume_surveys', 'synthetic-survey'],
    ['sume_theme', 'dark'],
    ['unrelated', 'keep'],
  ]);
  const sessionStorage = fixture([['sume_rider_session', 'synthetic'], ['sume_owner_session', 'true']]);
  assert.deepEqual(purgeLegacySumeStorage({ browser: { localStorage, sessionStorage } }), { ok: true, failures: [] });
  assert.deepEqual([...localStorage.items.keys()], ['sume_surveys', 'sume_theme', 'unrelated']);
  assert.equal(sessionStorage.items.size, 0);
});

test('explicit personal-data cleanup is idempotent and preserves preferences and seed marker', () => {
  const entries = [
    ['sume_surveys', 'synthetic'],
    ['sume_suggestions', 'synthetic'],
    ['sume_supporters', 'synthetic'],
    ['sume_contacts', 'synthetic'],
    ['sume_seeded', 'true'],
    ['sume_lang', 'fr'],
    ['other-app-data', 'keep'],
  ];
  const localStorage = fixture(entries);
  const sessionStorage = fixture(entries);
  const options = { includePrototypeData: true, browser: { localStorage, sessionStorage } };
  for (let run = 0; run < 2; run++) {
    assert.equal(purgeLegacySumeStorage(options).ok, true);
    for (const storage of [localStorage, sessionStorage]) {
      assert.deepEqual([...storage.items.keys()], ['sume_seeded', 'sume_lang', 'other-app-data']);
    }
  }
});

test('blocked storage or failed removals are reported without reading values', () => {
  const calls = [];
  const result = purgeLegacySumeStorage({
    browser: {
      get localStorage() { throw new Error('blocked'); },
      sessionStorage: {
        removeItem(key) {
          calls.push(key);
          if (key === 'sume_rider_session') throw new Error('blocked');
        },
      },
    },
  });
  assert.deepEqual(result, { ok: false, failures: [{ storage: 'localStorage' },
    { storage: 'sessionStorage', key: 'sume_rider_session' }] });
  assert.equal(calls.length, 6);
});
