import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { handleMetaInbox, inboxEvents } from './wa-meta-inbox.js';

const phone = '77012345678';
const envSecrets = {
  WA_META_INBOX_APP_SECRET: 'test-app-secret',
  WA_META_INBOX_VERIFY_TOKEN: 'test-verify-token',
  WA_META_INBOX_ACCESS_TOKEN: 'test-access-token',
};
const allow = {
  requireAdmin: async () => ({ me: { role: 'admin' } }),
  json: (body, status) => Response.json(body, { status }),
};

function payload(messages, statuses = [], phoneId = '1456458850891178', wabaId = '4476428785970438') {
  return {
    object: 'whatsapp_business_account',
    entry: [{ id: wabaId, changes: [{ field: 'messages', value: {
      metadata: { phone_number_id: phoneId }, messages, statuses,
    } }] }],
  };
}

function fakeD1() {
  const sqlite = new DatabaseSync(':memory:');
  return {
    prepare(sql) {
      function bind(...args) {
        return {
          run: async () => sqlite.prepare(sql).run(...args),
          first: async () => sqlite.prepare(sql).get(...args),
          all: async () => ({ results: sqlite.prepare(sql).all(...args) }),
        };
      }
      return { ...bind(), bind };
    },
    async batch(statements) {
      sqlite.exec('BEGIN');
      try {
        const results = await Promise.all(statements.map(statement => statement.run()));
        sqlite.exec('COMMIT');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

function request(route, init) {
  return new Request('https://example.com/api/wa/meta-inbox/' + route, init);
}

function eventRequest(body, secret = envSecrets.WA_META_INBOX_APP_SECRET) {
  const raw = JSON.stringify(body);
  const signature = createHmac('sha256', secret).update(raw).digest('hex');
  return request('webhook', { method: 'POST', body: raw, headers: { 'x-hub-signature-256': 'sha256=' + signature } });
}

test('only production phone and account events are ingested', () => {
  assert.equal(inboxEvents(payload([], [])).length, 1);
  assert.equal(inboxEvents(payload([], [], '1464941916696853')).length, 0);
  assert.equal(inboxEvents(payload([], [], '1456458850891178', '2126758854867530')).length, 0);
});

test('webhook authenticates before writing, deduplicates messages and keeps latest delivery status', async () => {
  const env = { ...envSecrets, DB: fakeD1() };
  const message = { id: 'wamid.in', from: phone, timestamp: '1796630000', type: 'text', text: { body: 'Здравствуйте' } };
  assert.equal((await handleMetaInbox(eventRequest(payload([message]), 'wrong'), env, allow)).status, 401);
  assert.equal((await handleMetaInbox(request('webhook?hub.mode=subscribe&hub.challenge=123&hub.verify_token=wrong'), env, allow)).status, 403);
  const verified = await handleMetaInbox(request('webhook?hub.mode=subscribe&hub.challenge=123&hub.verify_token=test-verify-token'), env, allow);
  assert.equal(await verified.text(), '123');
  for (const status of ['read', 'sent']) {
    assert.equal((await handleMetaInbox(eventRequest(payload([message], [{ id: message.id, status }])), env, allow)).status, 200);
  }
  const result = await handleMetaInbox(request('messages?phone=' + phone), env, allow);
  const { items } = await result.json();
  assert.deepEqual(items.map(m => [m.text, m.status]), [['Здравствуйте', 'read']]);
  const chats = await handleMetaInbox(request('chats'), env, allow);
  assert.equal((await chats.json()).items[0].phone, phone);
});

test('non-admin access is rejected before DB reads', async () => {
  const response = await handleMetaInbox(request('chats'), envSecrets, {
    ...allow, requireAdmin: async () => ({ error: 'forbidden', status: 403 }),
  });
  assert.equal(response.status, 403);
});

test('sending is disabled when there is no customer message in the last 24 hours', async () => {
  const env = { ...envSecrets, DB: fakeD1() };
  const response = await handleMetaInbox(request('send', {
    method: 'POST', body: JSON.stringify({ phone, text: 'Здравствуйте' }),
  }), env, allow);
  assert.equal(response.status, 409);
});
