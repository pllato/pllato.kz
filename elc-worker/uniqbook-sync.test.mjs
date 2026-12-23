import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import app from './uniqbook-sync.mjs'

const token = crypto.randomUUID()
const hash = prefix => createHash('sha256').update(prefix + ':' + token).digest('hex')
const payload = {
  key: 'a'.repeat(64), revision: 1, status: 'draft', at: '2026-12-23T07:00:00.000Z',
  phone: '+70000000000', city: 'Алматы', story: 'Тайна гор', language: 'ru', price: 42000,
  orderId: null, utm: { utm_source: 'instagram', utm_campaign: 'launch', ad_id: '123' }
}
const withdraw = revision => ({ key: payload.key, revision, status: 'withdrawn', at: payload.at })
const localText = name => readFileSync(new URL(name, import.meta.url), 'utf8')
const testSchema = localText('./schema.sql') + '\n' + localText('./uniqbook-sync.sql')
const workerSource = localText('./worker.js')
function fixture(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec(testSchema)
  db.exec(`
    CREATE TABLE IF NOT EXISTS deal_stage_events(id INTEGER PRIMARY KEY AUTOINCREMENT,deal_id TEXT,pipeline_id TEXT,stage_id TEXT,entered_at TEXT);
    INSERT INTO kv VALUES ('org:structure','{"director":{"uid":"boss"}}');
    INSERT INTO pipelines(id,name,is_active,stages)
      VALUES('pipeline_uniqbook','Uniqbook',1,'{"NEW":{},"IN_PROGRESS":{},"WON":{},"LOST":{}}');
  `)
  const initConfig = () => db.prepare('INSERT INTO uniqbook_bridge_config VALUES(1,?,?)').run(hash('verify'), hash('retry'))
  initConfig()
  let failure
  const env = {
    DB: {
      prepare(sql) {
        return { bind(...args) {
          const stmt = db.prepare(sql)
          return { first: () => stmt.get(...args), run: () => stmt.run(...args) }
        } }
      },
      batch(rows) {
        db.exec('BEGIN')
        try {
          const results = rows.map(s => s.run())
          db.exec('COMMIT')
          return results
        } catch (e) {
          failure = e
          db.exec('ROLLBACK')
          throw e
        }
      }
    }
  }
  async function request(data, expected = 200, opts = {}) {
    const path = opts.path || '/api/uniqbook/v1/lead'
    const method = opts.method || (data ? 'POST' : 'GET')
    const req = new Request('https://test.invalid' + path, {
      method, headers: { Authorization: 'Bearer ' + (opts.auth ?? token), 'Content-Type': opts.type || 'application/json' },
      ...(data ? { body: typeof data === 'string' ? data : JSON.stringify(data) } : {})
    })
    const response = await app.fetch(req, env)
    assert.equal(response.status, expected, failure?.stack)
    assert.deepEqual(await response.json(), { ok: expected === 200 })
  }
  const get = table => db.prepare('select * from ' + table).get()
  const stages = () => db.prepare('select stage_id from deal_stage_events order by id').all().map(s => s.stage_id)
  return { db, request, get, stages, env, initConfig }
}

test('routes, auth, invalid payload, data minimization and fail-closed readiness', async t => {
  const { request, db, get, initConfig } = fixture(t)
  await request(null, 200, { path: '/api/uniqbook/health' })
  await request(null, 405)
  await request(payload, 404, { path: '/v1/other' })
  await request(payload, 401, { auth: '' })
  await request(payload, 401, { auth: 'z'.repeat(64) })
  await request(payload, 401, { auth: hash('verify') })
  await request(payload, 401, { auth: hash('retry') })
  await request(payload, 415, { type: 'text/plain' })
  await request('a'.repeat(17000), 413)
  await request('{', 400)
  for (const change of [{phone:'bad'},{revision:-1},{language:'__proto__'},{at:'123'},
    {utm:{child:'test'}},{key:'a'},{price:0},{photo:'data'},{status:'withdrawn'},{orderId:'aaa'}])
    await request({...payload,...change},400)
  db.exec('DELETE FROM uniqbook_bridge_config')
  await request(payload,503)
  initConfig()
  db.exec('UPDATE pipelines SET is_active=0')
  await request(payload,503)
  await request(null,503,{path:'/api/uniqbook/health'})
  assert.equal(get('deals'), undefined)
})

test('one deal and one contact, monotonic updates, manager fields preserved and payment closes once', async t => {
  const { request, db, get, stages } = fixture(t)
  await request(payload)
  assert.equal(get('contacts').responsible_uid, 'boss')
  assert.equal(get('deals').pipeline_id, 'pipeline_uniqbook')
  assert.equal(get('deals').contact_id, get('contacts').id)
  assert.equal(get('deals').meta_ad_id, '123')
  assert.equal(JSON.parse(get('deals').custom_fields).answers.utm_source,'instagram')
  db.exec(`UPDATE contacts SET name='Менеджер', comments='связаться',
     phones=json_insert(phones,'$[#]',json('{"type":"WORK","value":"+70000000001"}'));
     UPDATE deals SET title='Моя пометка',responsible_uid='staff',comments='сохранить',
     custom_fields=json_set(custom_fields,'$.manager',1,'$.answers.other',2)`)
  const edit = {...payload, revision: 3, phone: '+70000000002', status: 'requested',
    orderId:'11111111-1111-1111-1111-111111111111', utm:{}}
  await request(edit)
  await request({...payload,revision:3})
  await request({...payload,revision:2})
  await request(withdraw(4))
  assert.equal(get('uniqbook_sync').revision, 3)
  assert.equal(get('contacts').name,'Менеджер')
  assert.deepEqual(JSON.parse(get('contacts').phones).map(x=>x.value).sort(), ['+70000000001','+70000000002'])
  assert.equal(get('deals').responsible_uid,'staff')
  assert.equal(get('deals').meta_ad_id,null)
  const saved = JSON.parse(get('deals').custom_fields)
  assert.equal(saved.answers.utm_source,undefined)
  assert.equal(saved.answers['Номер заказа'],edit.orderId)
  assert.equal(saved.answers.other,2)
  assert.equal(saved.manager,1)
  await request({...edit,revision:5,status:'invoiced'})
  await request({...edit,revision:6,status:'paid'})
  await request({...edit,revision:7,status:'paid'})
  await request({...edit,revision:8,status:'invoiced'})
  assert.deepEqual(stages(),['NEW','IN_PROGRESS','WON'])
  assert.equal(get('deals').closed,1)
  assert.equal(get('deals').title,'Моя пометка')
  assert.equal(get('deals').comments,'сохранить')
  assert.equal(get('deals').opportunity,42000)
  for (const table of ['deals','contacts','uniqbook_sync'])
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM ' + table).get().n,1)
})

test('withdrawal tombstone prevents replay, scrubs draft and keeps only manager notes, reactivation works', async t => {
  const { request, db, get } = fixture(t)
  await request(withdraw(2))
  await request(payload)
  assert.equal(get('deals'),undefined)
  await request({...payload,revision:3})
  db.exec("UPDATE contacts SET comments='keep'; UPDATE deals SET comments='keep'")
  await request(withdraw(4))
  assert.equal(get('contacts').phones,'[]')
  assert.equal(get('contacts').comments,'keep')
  assert.equal(get('deals').archived,1)
  assert.equal(get('deals').comments,'keep')
  assert.equal(get('deals').meta_ad_id,null)
  assert.deepEqual(JSON.parse(get('deals').custom_fields).answers,{})
  await request({...payload,revision:5,status:'requested'})
  assert.equal(get('deals').archived,0)
  assert.equal(get('deals').archived_by,null)
})

test('no regression from manager stage or manual archive and no unrelated pipeline writes', async t => {
  const { request, db, get, env, stages } = fixture(t)
  env.UNIQBOOK_OWNER_UID = 'team'
  await request(payload)
  assert.equal(get('contacts').responsible_uid, 'team')
  db.exec("UPDATE deals SET stage_id='LOST',archived=1,archived_by='team'")
  await request({...payload,revision:2,status:'invoiced'})
  assert.equal(get('deals').stage_id,'LOST')
  assert.equal(get('deals').archived,1)
  assert.deepEqual(stages(),['NEW'])
  db.exec("UPDATE deals SET pipeline_id='other'")
  await request({...payload,revision:3,status:'paid'})
  assert.equal(get('deals').stage_id,'LOST')
  assert.deepEqual(stages(),['NEW'])
})

test('database error rolls back all writes, safe retry from paid creates only WON', async t => {
  const { request, db, get, stages } = fixture(t)
  db.exec("CREATE TRIGGER fail BEFORE INSERT ON deals BEGIN SELECT RAISE(ABORT,'fail'); END;")
  await request(payload,503)
  for (const table of ['deals','contacts','uniqbook_sync','deal_stage_events'])
    assert.equal(get(table),undefined)
  db.exec('DROP TRIGGER fail')
  await request({...payload,revision:3,status:'paid'})
  await request({...payload,revision:2,status:'invoiced'})
  assert.deepEqual(stages(),['WON'])
})

for (const draft of [true,false]) {
  test('submitted order is visible once in NEW with its order number, amount and phone ' +
    (draft ? 'after draft' : 'without draft'), async t => {
    const { request, db, get, stages } = fixture(t)
    const submitted = {
      ...payload, revision: 2_000_000_000_000, status: 'requested',
      orderId: '12ab3cde-1234-4567-abcd-123456789abc',
      city: 'Астана', price: 44000, phone: '+70000000003'
    }
    if (draft) await request(payload)
    await request(submitted)
    await request(submitted)
    await request(payload)
    await request(withdraw(submitted.revision+1))
    assert.equal(get('contacts').name, 'UniqBook №12AB3CDE')
    assert.deepEqual(JSON.parse(get('contacts').phones), [{ type: 'MOBILE', value: submitted.phone, uniqbook: 1 }])
    const deal = get('deals')
    assert.equal(deal.title, 'UniqBook №12AB3CDE · Тайна гор')
    assert.equal(deal.opportunity, 44000)
    assert.equal(deal.currency, 'KZT')
    assert.equal(deal.pipeline_id, 'pipeline_uniqbook')
    assert.equal(deal.stage_id, 'NEW')
    assert.equal(deal.closed, 0)
    assert.equal(deal.archived, 0)
    assert.equal(deal.contact_id, get('contacts').id)
    assert.equal(JSON.parse(deal.custom_fields).answers['Город доставки'], 'Астана')
    assert.deepEqual(stages(), ['NEW'])
    for (const table of ['deals', 'contacts', 'uniqbook_sync'])
      assert.equal(db.prepare('SELECT COUNT(*) AS n FROM ' + table).get().n, 1)
  })
}

test('retry cron posts only a derived bearer to the fixed site, with no redirects', async t => {
  assert.ok(workerSource.includes('getUTCMinutes() % 5 === 0'))
  assert.ok(workerSource.includes('ctx.waitUntil(uniqbookSync.scheduled(event, env)'))
  const { env, db } = fixture(t)
  const derived = hash('retry')
  const mocked = t.mock.method(globalThis, 'fetch', async () => Response.json({ ok: true }))
  await app.scheduled({}, env)
  assert.equal(mocked.mock.callCount(), 1)
  const [url, init] = mocked.mock.calls[0].arguments
  assert.equal(url, 'https://uniqbook.kz/api/crm/retry')
  assert.equal(init.redirect, 'manual')
  assert.equal(init.method, 'POST')
  assert.equal(init.body, undefined)
  assert.equal(init.headers.Authorization, 'Bearer ' + derived)
  assert.ok(init.signal instanceof AbortSignal)
  db.exec('DELETE FROM uniqbook_bridge_config')
  await assert.rejects(app.scheduled({}, env), /^Error: CRM retry not configured$/)
  assert.equal(mocked.mock.callCount(), 1)
})

test('retry cron does not reveal remote errors or accept false successes', async t => {
  const { env } = fixture(t)
  const mocked = t.mock.method(globalThis, 'fetch')
  for (const mock of [
    async () => { throw new Error(token) },
    async () => new Response(token, {status:503}),
    async () => Response.redirect('https://example.invalid/', 307),
    async () => new Response(token),
    async () => Response.json({ok:false})
  ]) {
    mocked.mock.mockImplementation(mock)
    await assert.rejects(app.scheduled({}, env), /^Error: CRM retry failed$/)
  }
})
