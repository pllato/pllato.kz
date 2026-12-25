import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { isInactiveChatUser } from './chat-membership-lifecycle.js';

test('the indexed membership check preserves inactive aliases and ignores blank emails', async () => {
  const sqlite = new DatabaseSync(':memory:');
  try {
    sqlite.exec(`
      CREATE TABLE users (uid TEXT PRIMARY KEY, email TEXT, active INTEGER);
      CREATE INDEX idx_users_inactive_email_normalized
        ON users(LOWER(TRIM(email))) WHERE active=0;
      INSERT INTO users VALUES
        ('inactive', ' Old@Example.test ', 0),
        ('alias', 'old@example.test', 1),
        ('active', 'active@example.test', 1),
        ('blank-inactive', ' ', 0),
        ('blank-active', '', 1),
        ('null-active', NULL, 1);
    `);
    const env = { DB: {
      prepare: sql => ({ bind: uid => ({ first: () => sqlite.prepare(sql).get(uid) }) }),
    } };
    for (const uid of ['inactive', 'alias', 'blank-inactive']) {
      assert.equal(await isInactiveChatUser(env,uid),true,uid);
    }
    for (const uid of ['active', 'blank-active', 'null-active', 'missing']) {
      assert.equal(await isInactiveChatUser(env,uid),false,uid);
    }
  } finally {
    sqlite.close();
  }
});
