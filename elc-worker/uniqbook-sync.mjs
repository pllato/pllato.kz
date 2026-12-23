// Серверный приём заказов UniqBook. Данные CRM в ответ не передаются.
const PIPE = 'pipeline_uniqbook'
const SOURCE = 'UNIQBOOK_SITE'
const LIMIT = 16 * 1024
const RETRY_URL = 'https://uniqbook.kz/api/crm/retry'
const language = { ru: 'Русский', kk: 'Қазақша', en: 'English' }
const statuses = {
  draft: 'Анкета заполнена', withdrawn: 'Заявка отозвана',
  requested: 'Заказ оформлен', invoiced: 'Счёт выставлен', paid: 'Оплачено'
}
const utmKeys = [
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
  'ad_id', 'adset_id', 'campaign_id'
]
const base = ['key', 'revision', 'status', 'at']
const active = [...base, 'phone', 'city', 'story', 'language', 'price', 'orderId', 'utm']
const only = (v, keys) => !!v && typeof v === 'object' && !Array.isArray(v)
  && Object.keys(v).every(k => keys.includes(k))
const clean = (v, len) => typeof v === 'string' && v.length <= len && !/[\x00-\x1f\x7f<>]/.test(v)
const matches = (v, re) => typeof v === 'string' && re.test(v)
function valid(v) {
  if (!only(v, v?.status === 'withdrawn' ? base : active)
    || !matches(v.key, /^[a-f0-9]{64}$/)
    || !Number.isSafeInteger(v.revision) || v.revision < 1
    || typeof v.status !== 'string' || !Object.hasOwn(statuses, v.status)
    || !matches(v.at, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/)
    || !Number.isFinite(Date.parse(v.at))) return false
  if (v.status === 'withdrawn') return true
  return matches(v.phone, /^\+7\d{10}$/)
    && clean(v.city, 150) && clean(v.story, 256) && !!v.story.trim()
    && typeof v.language === 'string' && Object.hasOwn(language, v.language)
    && Number.isSafeInteger(v.price) && v.price > 0
    && (v.orderId == null || matches(v.orderId, /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i))
    && (v.utm == null || (only(v.utm, utmKeys)
      && Object.values(v.utm).every(x => x == null || clean(x, 512))))
}

async function read(req) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type') || '')) return 415
  if (Number(req.headers.get('content-length')) > LIMIT) return 413
  if (!req.body) return 400
  const reader = req.body.getReader()
  const bytes = new Uint8Array(LIMIT)
  let size = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (size + value.length > LIMIT) {
        await reader.cancel()
        return 413
      }
      bytes.set(value, size)
      size += value.length
    }
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, size)))
    return valid(data) ? data : 400
  } catch { return 400 }
}

const hashValid = hash => matches(hash, /^[a-f0-9]{64}$/)
const digest = s => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))

async function authorized(req, verifyHash) {
  const supplied = req.headers.get('Authorization') || ''
  if (!/^Bearer [!-~]{32,512}$/.test(supplied)) return false
  const a = await digest('verify:' + supplied.slice(7))
  const b = Uint8Array.from(verifyHash.match(/../g), byte => parseInt(byte, 16)).buffer
  if (crypto.subtle.timingSafeEqual) return crypto.subtle.timingSafeEqual(a,b)
  // Локальные тесты запускаются в Node без расширения Workers.
  const x = new Uint8Array(a), y = new Uint8Array(b)
  let diff = 0
  for (let i = 0; i < 32; i++) diff |= x[i] ^ y[i]
  return diff === 0
}

// В одной транзакции D1 записываем номер версии последним. Все операции,
// включая отзыв черновика, сравнивают версию с одним исходным значением.
const gate = `NOT EXISTS (
  SELECT 1 FROM uniqbook_sync WHERE k=? AND (
    revision >= ? OR
    CASE status WHEN 'paid' THEN 4 WHEN 'invoiced' THEN 3 WHEN 'requested' THEN 2 ELSE 1 END > ?
  )
)`
const owner = `coalesce(nullif(?,''), (SELECT json_extract(v,'$.director.uid')
               FROM kv WHERE k='org:structure'))`
const cleanPhones = `coalesce((SELECT json_group_array(json(value)) FROM json_each(coalesce(contacts.phones,'[]'))
                       WHERE json_extract(value,'$.uniqbook') IS NOT 1), '[]')`
const sourceFields = (v, at) => {
  const remove = v.status === 'withdrawn'
  return JSON.stringify({
    formName: 'Uniqbook', submittedAt: remove ? null : at,
    answers: {
      'Номер заказа': v.orderId || null, 'Статус сайта': remove ? null : statuses[v.status],
      'Сюжет': v.story?.trim() || null, 'Язык книги': language[v.language] || null,
      'Город доставки': v.city?.trim() || null,
      ...Object.fromEntries(utmKeys.map(k => [k, v.utm?.[k]?.trim() || null]))
    }
  })
}

async function sync(env, v) {
  const { DB } = env
  const { key, revision, status } = v
  const at = new Date(v.at).toISOString()
  const uid = env.UNIQBOOK_OWNER_UID || ''
  const deal = 'deal_uniqbook_' + key
  const contact = 'contact_uniqbook_' + key
  const rank = { draft: 1, withdrawn: 1, requested: 2, invoiced: 3, paid: 4 }[status]
  const cas = [key, revision, rank]
  const fields = sourceFields(v, at)
  const batch = []
  const add = (sql, ...params) => batch.push(DB.prepare(sql).bind(...params, ...cas))
  if (status === 'withdrawn') {
    add(`UPDATE contacts SET phones=${cleanPhones}, bitrix_date_modify=?
         WHERE id=? AND source_id='UNIQBOOK_SITE' AND ${gate}`, at, contact)
    add(`UPDATE deals SET opportunity=0, meta_ad_id=NULL,
           custom_fields=json_patch(coalesce(custom_fields,'{}'),?),
           archived_at=CASE WHEN archived=1 THEN archived_at ELSE ? END,
           archived_by=CASE WHEN archived=1 THEN archived_by ELSE 'uniqbook' END,
           archived=1, bitrix_date_modify=?
         WHERE id=? AND pipeline_id=? AND source_id='UNIQBOOK_SITE' AND ${gate}`,
      fields, at, at, deal, PIPE)
  } else {
    const stage = status === 'paid' ? 'WON' : status === 'invoiced' ? 'IN_PROGRESS' : 'NEW'
    const paid = Number(status === 'paid')
    const phone = JSON.stringify([{ type: 'MOBILE', value: v.phone, uniqbook: 1 }])
    const draftName = 'Uniqbook · ' + key.slice(0, 8).toUpperCase()
    const name = v.orderId ? 'UniqBook №' + v.orderId.slice(0, 8).toUpperCase() : draftName
    const title = v.orderId ? name + ' · ' + v.story.trim() : draftName
    const upsertContact = DB.prepare(`INSERT INTO contacts (id,name,last_name,type,source_id,source_description,responsible_uid,
           opened,phones,bitrix_date_create,bitrix_date_modify)
         SELECT ?,?,'','CLIENT',?,'uniqbook.kz',${owner},0,?,?,? WHERE ${gate}
         ON CONFLICT(id) DO UPDATE SET
           name=CASE WHEN contacts.name=? THEN excluded.name ELSE contacts.name END,
           phones=json_insert(${cleanPhones},'$[#]',json_extract(excluded.phones,'$[0]')),
           bitrix_date_modify=excluded.bitrix_date_modify
         WHERE contacts.source_id='UNIQBOOK_SITE'`)
    batch.push(upsertContact.bind(contact, name, SOURCE, uid, phone, at, at, ...cas, draftName))
    // В журнал этапов попадают только фактические переходы. Менеджер мог
    // самостоятельно перевести карточку до доставки запроса.
    add(`INSERT INTO deal_stage_events (deal_id,pipeline_id,stage_id,entered_at)
         SELECT ?,?,?,? WHERE NOT EXISTS (
           SELECT 1 FROM deals WHERE id=? AND (
             pipeline_id<>? OR source_id IS NOT 'UNIQBOOK_SITE' OR
             NOT ((?='WON' AND stage_id<>'WON') OR (?='IN_PROGRESS' AND stage_id='NEW'))
           )
         ) AND ${gate}`, deal, PIPE, stage, at, deal, PIPE, stage, stage)
    const change = `((excluded.stage_id='WON' AND deals.stage_id<>'WON') OR
                    (excluded.stage_id='IN_PROGRESS' AND deals.stage_id='NEW'))`
    const upsertDeal = DB.prepare(`INSERT INTO deals (id,title,opportunity,currency,pipeline_id,stage_id,closed,begin_date,close_date,
           contact_id,responsible_uid,source_id,source_description,meta_ad_id,
           bitrix_date_create,bitrix_date_modify,custom_fields,stage_changed_at)
         SELECT ?,?,?,'KZT',?,?,?,?,?,?,${owner},?,'uniqbook.kz',?,?,?,json_patch('{}',?),?
         WHERE ${gate}
         ON CONFLICT(id) DO UPDATE SET
           title=CASE WHEN deals.title=? THEN excluded.title ELSE deals.title END,
           opportunity=excluded.opportunity, meta_ad_id=excluded.meta_ad_id,
           custom_fields=json_patch(coalesce(deals.custom_fields,'{}'),?),
           stage_changed_at=CASE WHEN ${change} THEN excluded.stage_changed_at ELSE deals.stage_changed_at END,
           stage_id=CASE WHEN ${change} THEN excluded.stage_id ELSE deals.stage_id END,
           closed=CASE WHEN excluded.closed=1 THEN 1 ELSE deals.closed END,
           close_date=CASE WHEN excluded.closed=1 AND deals.stage_id<>'WON' THEN excluded.close_date ELSE deals.close_date END,
           archived=CASE WHEN archived_by='uniqbook' THEN 0 ELSE archived END,
           archived_at=CASE WHEN archived_by='uniqbook' THEN NULL ELSE archived_at END,
           archived_by=CASE WHEN archived_by='uniqbook' THEN NULL ELSE archived_by END,
           bitrix_date_modify=excluded.bitrix_date_modify
         WHERE deals.pipeline_id='pipeline_uniqbook' AND deals.source_id='UNIQBOOK_SITE'`)
    batch.push(upsertDeal.bind(
      deal, title, v.price, PIPE, stage, paid, at, paid ? at : null, contact, uid, SOURCE,
      v.utm?.ad_id || null, at, at, fields, at, ...cas, draftName, fields))
  }
  add(`INSERT INTO uniqbook_sync(k,revision,status) SELECT ?,?,? WHERE ${gate}
       ON CONFLICT(k) DO UPDATE SET revision=excluded.revision,status=excluded.status`,
    key, revision, status)
  await DB.batch(batch)
}

const reply = status => Response.json({ ok: status === 200 }, {
  status, headers: { 'Cache-Control': 'no-store' }
})

export default {
  async scheduled(_event, env) {
    const config = await env.DB.prepare('SELECT retry_hash FROM uniqbook_bridge_config WHERE id=?').bind(1).first()
    const bearer = config?.retry_hash
    if (!hashValid(bearer)) throw new Error('CRM retry not configured')
    try {
      const response = await fetch(RETRY_URL, {
        method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(30000),
        headers: { Authorization: 'Bearer ' + bearer, Accept: 'application/json' }
      })
      if (response.ok && (await response.json()).ok === true) return
    } catch { /* Ответы сайта и содержимое запросов не должны попасть в журнал. */ }
    throw new Error('CRM retry failed')
  },
  async fetch(req, env) {
    const path = new URL(req.url).pathname
    const probe = path === '/api/uniqbook/health'
    if (!probe && path !== '/api/uniqbook/v1/lead') return reply(404)
    if (req.method !== (probe ? 'GET' : 'POST')) return reply(405)
    try {
      const config = await env.DB.prepare('SELECT verify_hash FROM uniqbook_bridge_config WHERE id=?').bind(1).first()
      if (!hashValid(config?.verify_hash)) return reply(503)
      if (!probe && !await authorized(req, config.verify_hash)) return reply(401)
      const data = probe ? null : await read(req)
      if (typeof data === 'number') return reply(data)
      const ready = await env.DB.prepare(`SELECT 1 FROM pipelines
        WHERE id=? AND is_active=1 AND json_type(stages,'$.NEW') IS NOT NULL
        AND json_type(stages,'$.IN_PROGRESS') IS NOT NULL AND json_type(stages,'$.WON') IS NOT NULL
        AND json_type(stages,'$.LOST') IS NOT NULL
        AND (SELECT count(*) FROM sqlite_master WHERE type='table'
          AND name IN ('uniqbook_sync','deal_stage_events','deals','contacts','kv'))=5`).bind(PIPE).first()
      if (!ready) return reply(503)
      if (!probe) await sync(env, data)
      return reply(200)
    } catch { return reply(503) }
  }
}
