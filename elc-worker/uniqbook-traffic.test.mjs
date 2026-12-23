import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import vm from 'node:vm';

const src = readFileSync(new URL('./worker.js', import.meta.url), 'utf8');
function part(start, end) {
  const from = src.indexOf(start), to = src.indexOf(end, from);
  assert.ok(from >= 0 && to > from, start);
  return src.slice(from, to);
}

const now = Date.parse('2026-12-24T10:25:00Z');
class FixedDate extends Date {
  constructor(...args) { super(...(args.length ? args : [now])); }
  static now() { return now; }
}
const retry = 'a'.repeat(64);
const hash = createHash('sha256').update('traffic:' + retry).digest('hex');

function fixture(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(`
    CREATE TABLE kv(k TEXT PRIMARY KEY, v TEXT);
    INSERT INTO kv VALUES ('org:structure','{"director":{"uid":"director"},"branches":[]}'),
      ('org:fieldConfig','{"pipeline_uniqbook":{"accessMode":"restricted","accessMemberUids":["member"]}}');
    CREATE TABLE pipelines(id TEXT PRIMARY KEY, is_active INTEGER);
    INSERT INTO pipelines VALUES ('pipeline_uniqbook',1), ('other',1);
    CREATE TABLE uniqbook_bridge_config(id INTEGER PRIMARY KEY, retry_hash TEXT);
  `);
  db.prepare('INSERT INTO uniqbook_bridge_config VALUES (1,?)').run(retry);
  const env = { DB: {
    prepare(sql) {
      const stmt = db.prepare(sql);
      return { first: () => stmt.get(), bind: (...args) => ({ first: () => stmt.get(...args) }) };
    }
  } };
  const calls = [];
  const ctx = vm.createContext({
    URL, Response, AbortSignal, TextEncoder, crypto, Date: FixedDate,
    corsHeaders: () => ({}), requestClaims: (_, sub) => ({ sub }),
    fetch: async (url, init) => {
      calls.push({ url, ...init });
      return ctx.upstream();
    },
  });
  vm.runInContext([
    part('function json(', 'async function verifyFirebaseIdToken('),
    part('async function requireAuth(', '// ── Audit log helper'),
    part('function visiblePipelineIds(', 'async function canReadDeal('),
    part('function _ymd(', 'function countIntoBuckets('),
    part('function uniqbookTrafficSeries(', 'async function handleChartsSeries('),
    part('async function sha256Hex(', 'async function handlePublicBrief('),
  ].join('\n'), ctx);
  const get = (query, uid = 'member') => ctx.handleUniqbookTraffic(
    new Request('https://worker.test/api/charts/uniqbook-traffic?' + query, {
      headers: uid ? { Authorization: 'Bearer ' + uid } : {},
    }), env);
  return { db, calls, ctx, get };
}

test('GET requires authentication, Uniqbook permission and an active pipeline even for the access check', async t => {
  assert.match(src, /path === "\/api\/charts\/uniqbook-traffic" && request.method === "GET"\) \{\s*return handleUniqbookTraffic\(request, env\)/);
  const { db, calls, get } = fixture(t);
  db.exec('DROP TABLE uniqbook_bridge_config');
  for (const query of ['access=1', 'period=day&points=8']) {
    assert.equal((await get(query, null)).status, 401);
    assert.equal((await get(query, 'unknown')).status, 403);
  }
  for (const uid of ['member', 'director']) {
    const response = await get('access=1', uid);
    assert.deepEqual(await response.json(), { ok: true });
    assert.match(response.headers.get('cache-control'), /no-store/);
  }
  db.exec("UPDATE pipelines SET is_active=0 WHERE id='pipeline_uniqbook'");
  assert.equal((await get('access=1')).status, 403);
  assert.equal((await get('period=day', 'director')).status, 403);
  assert.equal(calls.length, 0);
});

test('malformed parameters and missing bridge credentials never reach the website', async t => {
  const { db, calls, get } = fixture(t);
  for (const query of ['period=year', 'points=800', 'period=month&period=day', 'access=0', 'since=0', 'pipeline=other']) {
    assert.equal((await get(query)).status, 400, query);
  }
  db.exec("UPDATE uniqbook_bridge_config SET retry_hash='bad'");
  assert.equal((await get('period=month')).status, 502);
  db.exec('DELETE FROM uniqbook_bridge_config');
  assert.equal((await get('period=week')).status, 502);
  assert.equal(calls.length, 0);
});

for (const [period, edge] of Object.entries({
  day: '2026-12-23T19:00:00Z',
  week: '2026-12-24T09:00:00Z',
  month: '2026-11-30T19:00:00Z',
})) test(period + ' uses Pllato boundaries, gaps, real zeroes and a server-only token', async t => {
  const { get, ctx, calls } = fixture(t);
  const buckets = ctx.buildChartBuckets(period, 8);
  const start = Date.parse(edge);
  const trackingSince = buckets[5].startMs;
  ctx.upstream = () => Response.json({ ok: true, trackingSince, private: 'secret', hours: [
    { hour: start, visits: 0, views: 3, private: 'secret' },
    { hour: start - 3600000, visits: 2, views: 4 },
    { hour: start + 3600000, visits: 1, views: 1 },
  ] });
  const response = await get('period=' + period + '&points=8');
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(calls.length, 1);
  const [call] = calls;
  assert.equal(call.url, 'https://uniqbook.kz/api/crm/traffic?since=' + buckets[0].startMs);
  assert.equal(call.headers.Authorization, 'Bearer ' + hash);
  assert.equal(call.method, 'GET');
  assert.equal(call.redirect, 'error');
  assert.ok(call.signal instanceof AbortSignal);
  assert.equal(data.series[7].startMs, start);
  assert.deepEqual(data, { ok: true, period, trackingSince, series: Array.from(buckets, (b, i) => ({
    label: b.label, partial: i === 7, startMs: b.startMs, endMs: b.endMs,
    value: [null, null, null, null, null, 0, 2, 1][i],
    views: [null, null, null, null, null, 0, 4, 4][i],
  })) });
});

test('a new counter shows no historical data and includes its first incomplete hour', async t => {
  const { get, ctx } = fixture(t);
  ctx.upstream = () => Response.json({ ok: true, trackingSince: null, hours: [] });
  const data = await (await get('period=day')).json();
  assert.equal(data.trackingSince, null);
  assert.ok(data.series.every(p => p.value === null && p.views === null));
  ctx.upstream = () => Response.json({ ok: true, trackingSince: now - 1, hours: [
    { hour: Date.parse('2026-12-24T10:00:00Z'), visits: 1, views: 3 },
  ] });
  const month = await (await get('period=month')).json();
  assert.equal(month.series.at(-1).value, 1);
  assert.equal(month.series.at(-1).views, 3);
});

test('upstream errors and invalid aggregates fail closed without leaking data or inventing zeroes', async t => {
  const { get, ctx } = fixture(t);
  const row = { hour: Date.parse('2026-12-24T10:00:00Z'), visits: 1, views: 3 };
  const valid = { ok: true, trackingSince: row.hour, hours: [row] };
  for (const upstream of [
    () => { throw new Error(hash); },
    () => new Response(hash, { status: 503 }),
    () => new Response('bad JSON'),
    ...[{ ...valid, ok: false }, { ...valid, trackingSince: null }, { ...valid, trackingSince: now + 1 },
      { ...valid, hours: [row, row] }, { ...valid, hours: {} },
      ...[{ visits: -1 }, { views: 0.5 }, { hour: row.hour + 1 }, { hour: 0 }, { hour: row.hour + 3600000 }]
        .map(change => ({ ...valid, hours: [{ ...row, ...change }] })),
    ].map(data => () => Response.json(data)),
  ]) {
    ctx.upstream = upstream;
    const response = await get('period=day');
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { error: 'Статистика Uniqbook временно недоступна' });
  }
});
