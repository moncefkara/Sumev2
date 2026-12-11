import assert from 'node:assert/strict';
import { test } from 'node:test';

test('login discards an older signed-out response and logout signals other tabs without credentials', async (t) => {
  const document = new EventTarget();
  const events = [];
  const signals = [];
  let channel;
  globalThis.document = document;
  globalThis.window = {};
  t.after(() => {
    delete globalThis.document;
    delete globalThis.window;
  });
  t.mock.property(globalThis, 'BroadcastChannel', class extends EventTarget {
    constructor(name) {
      super();
      assert.equal(name, 'sume-session');
      channel = this;
    }
    postMessage(message) { signals.push(message); }
  });
  document.addEventListener('sume:session', ({ detail }) => events.push(detail.stage));
  document.addEventListener('sume:session-changed', () => events.push('recheck'));

  const response = (stage) => Response.json({ stage, csrf: 'fixture' });
  let finishOld;
  let reads = 0;
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (url.endsWith('login')) return response('active');
    if (url.endsWith('logout')) return response('signed_out');
    assert.ok(url.endsWith('session'));
    if (++reads === 1) return new Promise((resolve) => { finishOld = resolve; });
    return response('active');
  });

  const { accountRequest, getAccountSession } = await import('../account-api.js');
  const old = getAccountSession();
  assert.equal(getAccountSession(), old);
  await accountRequest('login', { email: 'rider@example.test', password: 'fixture' });
  assert.equal((await getAccountSession()).stage, 'active');
  finishOld(response('signed_out'));
  assert.equal((await old).stage, 'active');
  assert.ok(!events.includes('signed_out'));
  await accountRequest('logout', {});
  assert.equal(events.at(-1), 'signed_out');
  assert.deepEqual(signals, ['session-changed', 'session-changed']);
  channel.dispatchEvent(new MessageEvent('message', { data: { stage: 'active' } }));
  assert.equal(events.at(-1), 'signed_out');
  channel.dispatchEvent(new MessageEvent('message', { data: 'session-changed' }));
  assert.equal(events.at(-1), 'recheck');
});
