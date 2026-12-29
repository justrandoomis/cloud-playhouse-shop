import assert from 'node:assert/strict';
import { test } from 'node:test';
import { markBroadcastsRead, readBroadcasts, resolveNotificationRecipient } from '../src/lib/notifications.ts';
import { showBrowserNotification } from '../src/lib/serviceWorker.ts';

test('only an explicit broadcast can have a null recipient', async () => {
  const lookup = () => assert.fail('must not search without a valid phone');
  assert.equal(await resolveNotificationRecipient('all', '', lookup), null);
  await assert.rejects(resolveNotificationRecipient('specific', '', lookup));
  await assert.rejects(resolveNotificationRecipient('specific', '123', lookup));
});

test('resolve a unique Iraqi phone to an account ID, including Arabic digits', async () => {
  const resolved = await resolveNotificationRecipient('specific', '+٩٦٤ ٧٧٠١٢٣٤٥٦٧', async phones => {
    assert.ok(phones.includes('07701234567'));
    assert.ok(phones.includes('9647701234567'));
    return [{ user_id: 'account' }];
  });
  assert.equal(resolved, 'account');
});

test('reject unknown or ambiguous recipients', async () => {
  for (const rows of [[], [{ user_id: 'a' }, { user_id: 'b' }], [{ user_id: null }]]) {
    await assert.rejects(resolveNotificationRecipient('specific', '07701234567', async () => rows));
  }
});

test('broadcast read receipts are per account, even after storage corruption', t => {
  const store = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: key => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, value),
    },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  markBroadcastsRead('alice', ['first', 'second']);
  markBroadcastsRead('alice', ['first']);
  assert.deepEqual([...readBroadcasts('alice')], ['first', 'second']);
  assert.equal(readBroadcasts('bob').size, 0);
  store.set([...store.keys()][0], 'invalid JSON');
  assert.equal(readBroadcasts('alice').size, 0);
});

test('mobile notifications use the active worker and respect permission changes', async t => {
  const calls = [];
  globalThis.Notification = class {
    static permission = 'granted';
    constructor() { calls.push('constructor'); }
  };
  globalThis.window = globalThis;
  navigator.serviceWorker = {
    getRegistration: async () => ({
      active: true,
      showNotification: async (title, options) => calls.push([title, options.body, options.tag]),
    }),
  };
  t.after(() => {
    delete globalThis.Notification;
    delete globalThis.window;
    delete navigator.serviceWorker;
  });
  await showBrowserNotification('title', 'body', 'one');
  Notification.permission = 'denied';
  await showBrowserNotification('blocked', 'blocked');
  assert.deepEqual(calls, [['title', 'body', 'one']]);
});
