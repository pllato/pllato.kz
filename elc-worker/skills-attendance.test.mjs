import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { appendSkillsAttendance, recoverSkillsAttendance } from './skills-attendance.js';

const scheduled = Date.parse('2026-12-11T13:32:00Z');

function database() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(`
    CREATE TABLE tasks (id TEXT PRIMARY KEY, bitrix_parent_id TEXT, comments_data TEXT,
      comments_count INTEGER DEFAULT 0, comments_actual_count INTEGER DEFAULT 0);
    CREATE TABLE audit_log (id INTEGER PRIMARY KEY, actor_uid TEXT, action TEXT,
      target_type TEXT, target_id TEXT, meta TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    INSERT INTO tasks VALUES ('attendance', '5494', NULL, 0, 0), ('other', '5490', '{}', 0, 0);
  `);
  const db = {
    prepare(sql) {
      const statement = sqlite.prepare(sql);
      return {
        bind(...args) {
          return {
            async first() { return statement.get(...args) || null; },
            async run() { return statement.run(...args); },
          };
        },
      };
    },
  };
  return { sqlite, db, env: { DB: db, SKILLS_INGEST_SECRET: 'test' } };
}

test('only calls the fixed SKILLS URL in the current recovery window', async () => {
  const { env, sqlite } = database();
  const calls = [];
  const fetchAttendance = async (url, options) => {
    calls.push(url);
    assert.equal(options.redirect, 'manual');
    sqlite.exec(`
      INSERT INTO audit_log (actor_uid,action,target_type,target_id,created_at)
      VALUES ('skills_portal','skills_report','task','attendance','2026-12-11 13:32:10')
    `);
    return new Response(null, { status: 200 });
  };
  await recoverSkillsAttendance(env, scheduled - 60_000, { now: () => scheduled, fetchAttendance });
  await recoverSkillsAttendance(env, scheduled, { now: () => scheduled + 180_000, fetchAttendance });
  assert.deepEqual(calls, []);
  const delayedTick = scheduled + 102_000;
  await recoverSkillsAttendance(env, delayedTick, { now: () => delayedTick + 100, fetchAttendance });
  assert.deepEqual(calls, ['https://skills.myelc.net/bitrix/fill-lateormissing']);
  const log = sqlite.prepare("SELECT meta FROM audit_log WHERE action='skills_attendance_backup'").get();
  assert.deepEqual(JSON.parse(log.meta), { status: 'completed', httpStatus: 200, reports: 1 });
});

test('skips successful portal delivery but other SKILLS reports do not block recovery', async () => {
  const { env, sqlite } = database();
  const seed = id => sqlite.prepare(`
    INSERT INTO audit_log (actor_uid,action,target_type,target_id,created_at)
    VALUES ('skills_portal','skills_report','task',?,'2026-12-11 13:30:09')`).run(id);
  seed('other');
  let calls = 0;
  const options = { now: () => scheduled, fetchAttendance: async () => {
    calls++;
    return new Response(null, { status: 200 });
  }};
  await recoverSkillsAttendance(env, scheduled, options);
  assert.equal(calls, 1);
  sqlite.exec("DELETE FROM audit_log WHERE action='skills_attendance_backup'");
  seed('attendance');
  await recoverSkillsAttendance(env, scheduled, options);
  assert.equal(calls, 1);
});

test('overlapping cron calls claim the slot once and retain the upstream error', async () => {
  const { env, sqlite } = database();
  let calls = 0;
  const options = { now: () => scheduled, fetchAttendance: async () => {
    calls++;
    return new Response(null, { status: 503 });
  }};
  await Promise.all([recoverSkillsAttendance(env, scheduled, options), recoverSkillsAttendance(env, scheduled, options)]);
  const followingMinute = scheduled + 60_000;
  await recoverSkillsAttendance(env, followingMinute, { ...options, now: () => followingMinute });
  assert.equal(calls, 1);
  const log = sqlite.prepare("SELECT meta FROM audit_log WHERE action='skills_attendance_backup'").get();
  assert.deepEqual(JSON.parse(log.meta), { status: 'http_error', httpStatus: 503, reports: 0 });
});

test('atomically appends distinct attendance reports and rejects identical nearby retries', async () => {
  const { db, sqlite } = database();
  const report = (key, text, bitrixPostDate) => ({ bitrixId: key, text, bitrixPostDate, source: 'skills_portal' });
  assert.equal((await appendSkillsAttendance(db, 'attendance', report('skills_1', 'first', '2026-12-11T13:30:04Z'))).comments_count, 1);
  assert.equal(await appendSkillsAttendance(db, 'attendance', report('skills_2', 'first', '2026-12-11T13:32:04Z')), null);
  assert.equal((await appendSkillsAttendance(db, 'attendance', report('skills_3', 'second', '2026-12-11T13:32:04Z'))).comments_count, 2);
  assert.equal((await appendSkillsAttendance(db, 'attendance', report('skills_4', 'first', '2026-12-11T14:00:04Z'))).comments_count, 3);
  const saved = sqlite.prepare("SELECT comments_data, comments_count, comments_actual_count FROM tasks WHERE id='attendance'").get();
  assert.deepEqual(Object.keys(JSON.parse(saved.comments_data)), ['skills_1', 'skills_3', 'skills_4']);
  assert.equal(saved.comments_count, 3);
  assert.equal(saved.comments_actual_count, 3);
});
