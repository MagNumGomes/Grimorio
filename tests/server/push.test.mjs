import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultSendPush } from '../../server/server.mjs';

test('Push uses the Android channel and optional Expo authorization, and rejects service errors', async t => {
  const previous = process.env.EXPO_ACCESS_TOKEN;
  t.after(() => { if (previous === undefined) delete process.env.EXPO_ACCESS_TOKEN; else process.env.EXPO_ACCESS_TOKEN = previous; });
  const requests = [];
  const mock = t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push({ url, ...options });
    return { ok: true, json: async () => ({ data: { status: 'ok', id: 'ticket' } }) };
  });
  delete process.env.EXPO_ACCESS_TOKEN;
  await defaultSendPush('ExpoPushToken[test]');
  assert.equal(requests[0].headers.Authorization, undefined);
  assert.equal(JSON.parse(requests[0].body).channelId, 'rituals');
  process.env.EXPO_ACCESS_TOKEN = 'test-only-token';
  await defaultSendPush('ExpoPushToken[test]');
  assert.equal(requests[1].headers.Authorization, 'Bearer test-only-token');
  mock.mock.mockImplementation(async () => ({ ok: true, json: async () => ({ data: { status: 'error' } }) }));
  await assert.rejects(defaultSendPush('ExpoPushToken[test]'), /rejeitou/);
});
