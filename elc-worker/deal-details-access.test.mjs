import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { DatabaseSync } from 'node:sqlite';

const source = fs.readFileSync(new URL('./worker.js', import.meta.url), 'utf8');
function section(first, next) {
  const start = source.indexOf(first);
  const end = source.indexOf(next, start);
  assert.ok(start >= 0 && end > start, first);
  return source.slice(start, end);
}

function fixture(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(`
    CREATE TABLE deals(id TEXT PRIMARY KEY, pipeline_id, contact_id, title,
      responsible_uid, created_by_uid, modify_by_uid, bitrix_id, opportunity, currency, stage_id, closed, bitrix_date_modify);
    INSERT INTO deals(id,pipeline_id,contact_id,title,responsible_uid) VALUES
      ('deal_1','permitted','contact','Visible','staff'),
      ('deal_2','private','contact','Hidden','staff');
    CREATE TABLE timeline_activities(owner_id, owner_type, activity_type, author_uid, payload, bitrix_created, created_at);
    INSERT INTO timeline_activities VALUES
      ('deal_1','deal','comment','owner','{"text":"Visible"}',1,1),
      ('deal_2','deal','comment','owner','{"text":"Hidden"}',2,2);
    CREATE TABLE tasks(id,title,deadline,crm_links,status);
    INSERT INTO tasks VALUES ('t1','Visible',2,'{"0":"deal_1","1":"deal_2"}',1),
      ('t2','Hidden',1,'{"0":"deal_2"}',1);
    CREATE TABLE contacts(id,name,last_name,second_name,phones,emails,company_id,position);
    INSERT INTO contacts (id,phones) VALUES ('contact','["1234567890"]');
    CREATE TABLE call_log(direction,phone,started_at,duration_sec,status,contact_id,deal_id);
    INSERT INTO call_log VALUES ('in','1234567890','2026-01-01',12,'connected','contact','deal_1'),
      ('in','1234567890','2026-02-01',15,'missed','contact','deal_2');
    CREATE TABLE wa_chats(id,instance_id,phone,deal_id);
    INSERT INTO wa_chats VALUES ('1','allowed','1234567890','deal_1'),('2','allowed','1234567890','deal_2');
    CREATE TABLE wa_messages(chat_id,direction,text,ts);
    INSERT INTO wa_messages VALUES ('1','in','Visible','2026-01-01'),('2','in','Hidden','2026-02-01');
  `);
  const env = { DB: { prepare(sql) {
    const stmt = db.prepare(sql);
    return { run: async () => stmt.run(), bind: (...args) => ({
      all: async () => ({ results: stmt.all(...args) }),
      first: async () => stmt.get(...args),
      run: async () => stmt.run(...args),
    }) };
  } } };
  const me = { canonicalUid:'staff', role:'agent', orgPerms:{pipelineIds:['permitted'],dealScope:'own'} };
  const handlers = vm.createContext({
    URL, Response, json: (data, status) => Response.json(data, {status}),
    requireAuthFlexible: async () => ({claims:{}}), resolveCanonicalUser: async () => me,
    waInstanceFilter: () => ({sql:' AND c.instance_id=?', params:['allowed']}),
    tryParseJson: JSON.parse,
  });
  vm.runInContext([
    section('function dealAccessSql(', 'async function* streamDealsForUser'),
    section('async function handleContactCardByPhone(', 'async function handleSipToken('),
    section('let _qualTableEnsured', 'let _eventPublicColEnsured'),
    section('async function handleDealTimeline(', 'async function handleContactComment('),
    section('async function readableBatchDealIds(', 'async function handleTaskFull('),
  ].join('\n'), handlers);
  return {handlers, env, me};
}

test('hidden deal URL denies history, briefing and recording actions before data or file access', async t => {
  const {handlers, env, me} = fixture(t);
  const request = new Request('https://test/');
  for (const name of ['handleDealTimeline', 'handleDealQualificationGet','handleDealQualificationPut',
    'handleQualRecordingUpload','handleQualRecordingsList','handleQualRecordingServe','handleQualRecordingDelete']) {
    assert.equal((await handlers[name](request, env, 'deal_2', 'recording')).status, 404, name);
  }
  assert.equal((await handlers.handleDealQualificationGet(request, env, 'deal_1')).status, 200);
  me.orgPerms.pipelineIds = [];
  assert.equal((await handlers.handleDealQualificationGet(request, env, 'deal_1')).status, 404);
});

test('batch comments and tasks only include visible deal keys even for a shared task', async t => {
  const { handlers, env } = fixture(t);
  const req = { json: async () => ({ids:['1','deal_2', ...Array(498).fill('bad')]}) };
  for (const fn of [handlers.handleDealsCommentsPreview, handlers.handleTasksByDeals]) {
    const data = await (await fn(req, env)).json();
    assert.deepEqual(Object.keys(data.items), ['deal_1']);
    assert.doesNotMatch(JSON.stringify(data), /Hidden/);
  }
});

test('phone popup limits deals and linked activity to permitted pipelines for shared contacts', async t => {
  const { handlers, env } = fixture(t);
  const req = new Request('https://test/?phone=1234567890');
  const data = await (await handlers.handleContactCardByPhone(req, env)).json();
  assert.deepEqual(data.deals.map(deal => deal.id), ['deal_1']);
  assert.deepEqual(data.activities.map(item => item.type).sort(), ['call','wa']);
  assert.doesNotMatch(JSON.stringify(data), /Hidden|2026-02-01|private/);
});

test('SDR trainees retain access to their own recordings without a CRM pipeline', async t => {
  const { handlers, env, me } = fixture(t);
  me.orgPerms.pipelineIds = [];
  const request = new Request('https://test/');
  assert.equal((await handlers.handleQualRecordingsList(request,env,'sdr-training-staff')).status,200);
  assert.equal((await handlers.handleQualRecordingsList(request,env,'sdr-training-other')).status,403);
  assert.equal((await handlers.handleQualRecordingDelete(request,env,'sdr-training-other','file')).status,403);
});
