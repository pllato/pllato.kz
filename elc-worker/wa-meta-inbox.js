import { metaGraph, validMetaSignature } from './wa-meta-test.js';

const PHONE_ID = '1456458850891178';
const WABA_ID = '4476428785970438';
const MAX_WEBHOOK_BYTES = 1024 * 1024;
const CUSTOMER_WINDOW_MS = 24 * 60 * 60 * 1000;
const DELIVERY_RANK = { sent: 1, failed: 2, delivered: 3, read: 4 };
const PHONE_PATTERN = /^[1-9]\d{6,14}$/;
const initializedDatabases = new WeakSet();

async function ensureSchema(db) {
  if (initializedDatabases.has(db)) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS wa_meta_inbox_messages (
      id TEXT PRIMARY KEY, phone TEXT NOT NULL, direction TEXT NOT NULL,
      text TEXT NOT NULL, ts INTEGER NOT NULL
    )`),
    db.prepare(`CREATE INDEX IF NOT EXISTS wa_meta_inbox_phone_ts
      ON wa_meta_inbox_messages (phone, ts DESC)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS wa_inbox_recent ON wa_meta_inbox_messages(ts DESC)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS wa_inbox_calls (
      id TEXT PRIMARY KEY, phone TEXT NOT NULL, ts INTEGER NOT NULL, phase TEXT NOT NULL
    )`),
    db.prepare(`CREATE INDEX IF NOT EXISTS wa_calls_recent ON wa_inbox_calls(ts DESC)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS wa_meta_inbox_delivery (
      id TEXT PRIMARY KEY, status TEXT NOT NULL, rank INTEGER NOT NULL
    )`),
  ]);
  initializedDatabases.add(db);
}

async function sameSecret(expected, actual) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw', crypto.getRandomValues(new Uint8Array(32)),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(expected));
  return crypto.subtle.verify('HMAC', key, signature, encoder.encode(actual));
}

async function readLimitedBody(request) {
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_WEBHOOK_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

function saveMessage(db, id, phone, direction, text, ts) {
  return db.prepare(`INSERT OR IGNORE INTO wa_meta_inbox_messages
    (id, phone, direction, text, ts) VALUES (?, ?, ?, ?, ?)`).bind(id, phone, direction, text, ts);
}

export function inboxEvents(body, field = 'messages') {
  if (body?.object !== 'whatsapp_business_account') return [];
  return (body.entry || [])
    .filter(entry => String(entry.id) === WABA_ID)
    .flatMap(entry => entry.changes || [])
    .filter(change => change.field === field && String(change.value?.metadata?.phone_number_id) === PHONE_ID)
    .map(change => change.value);
}

export async function ingestMetaInbox(env, body) {
  const db = env.DB;
  const changes = [];
  for (const event of inboxEvents(body)) {
    for (const m of event.messages || []) {
      const ts = Number(m.timestamp) * 1000;
      if (!PHONE_PATTERN.test(m.from) || !m.id || !Number.isSafeInteger(ts) || ts <= 0) continue;
      const text = m.type === 'text' ? m.text?.body : 'Получено сообщение с вложением';
      changes.push(saveMessage(db, m.id, m.from, 'in', String(text || '').slice(0, 4096), ts));
    }
    for (const delivery of event.statuses || []) {
      const rank = DELIVERY_RANK[delivery.status];
      if (!delivery.id || !Object.hasOwn(DELIVERY_RANK, delivery.status)) continue;
      changes.push(db.prepare(`INSERT INTO wa_meta_inbox_delivery (id, status, rank)
        VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET status=excluded.status, rank=excluded.rank
        WHERE excluded.rank > wa_meta_inbox_delivery.rank`).bind(delivery.id, delivery.status, rank));
    }
  }
  // Never persist SDP or let a delayed connect resurrect a finished call.
  for (const event of inboxEvents(body, 'calls')) {
    for (const c of event.calls || []) {
      const ts = Number(c.timestamp) * 1000;
      if (!c.id || !PHONE_PATTERN.test(c.from) || c.direction !== 'USER_INITIATED'
        || !Number.isSafeInteger(ts) || ts <= 0 || !['connect','terminate'].includes(c.event)) continue;
      const phase = c.event === 'connect' ? 'ringing' :
        Number(c.duration) > 0 ? 'connected' : c.status === 'MISSED' ? 'missed' : 'ended';
      changes.push(db.prepare(`INSERT INTO wa_inbox_calls(id,phone,ts,phase) VALUES(?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET phase=excluded.phase,ts=excluded.ts
        WHERE wa_inbox_calls.phase='ringing' AND excluded.phase!='ringing'`).bind(c.id,c.from,ts,phase));
    }
  }
  if (!changes.length) return;
  await ensureSchema(db);
  for (let offset = 0; offset < changes.length; offset += 50) {
    await db.batch(changes.slice(offset, offset + 50));
  }
}

export async function handleMetaInbox(request, env, { requireAdmin, json }) {
  const url = new URL(request.url);
  const route = url.pathname.split('/').pop();
  if (route === 'webhook') {
    const secret = env.WA_META_INBOX_APP_SECRET;
    const verifyToken = env.WA_META_INBOX_VERIFY_TOKEN;
    if (!secret || !verifyToken) return new Response('Not configured', { status: 503 });
    if (request.method === 'GET') {
      const query = url.searchParams;
      const challenge = query.get('hub.challenge');
      if (query.get('hub.mode') !== 'subscribe' || !challenge ||
          !await sameSecret(verifyToken, query.get('hub.verify_token') || '')) {
        return new Response('Forbidden', { status: 403 });
      }
      return new Response(challenge, { headers: { 'content-type': 'text/plain' } });
    }
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
    const raw = await readLimitedBody(request);
    if (!raw) return new Response('Too large', { status: 413 });
    if (!await validMetaSignature(raw, request.headers.get('x-hub-signature-256'), secret)) {
      return new Response('Invalid signature', { status: 401 });
    }
    let body;
    try { body = JSON.parse(new TextDecoder().decode(raw)); }
    catch { return new Response('Invalid JSON', { status: 400 }); }
    await ingestMetaInbox(env, body);
    return new Response('EVENT_RECEIVED');
  }

  const guard = await requireAdmin(request, env);
  if (guard.error) return json({ error: guard.error }, guard.status, request);
  const token = env.WA_META_INBOX_ACCESS_TOKEN;
  if (!token) return json({ error: 'Рабочий доступ WhatsApp ещё не настроен.' }, 503, request);
  if (route === 'chats' && request.method === 'GET') {
    await ensureSchema(env.DB);
    const { results } = await env.DB.prepare(`WITH conversations AS (
      SELECT phone, MAX(ts) AS last_at FROM wa_meta_inbox_messages GROUP BY phone
      ORDER BY last_at DESC, phone LIMIT 200
    ) SELECT phone, last_at, (
      SELECT text FROM wa_meta_inbox_messages m WHERE m.phone=conversations.phone
      ORDER BY m.ts DESC, m.id DESC LIMIT 1
    ) AS preview FROM conversations ORDER BY last_at DESC, phone`).all();
    return json({ items: results }, 200, request);
  }
  return handleMetaConversation(request, env, { route, json, token });
}

const dealTemplates = [
  { name: 'pllato_crm_lead_ru_v1', label: 'Уточнить сферу бизнеса' },
  { name: 'pllato_crm_contact_ru_v1', label: 'Попросить ответить' },
  { name: 'pllato_crm_confirm_ru_v1', label: 'Подтвердить заявку на CRM/ERP' },
];

async function loadTemplate(token, item) {
  const result = await metaGraph(
    `${WABA_ID}/message_templates?name=${item.name}&fields=name,status,language,components`, token);
  const template = result.data?.find(t => t.name === item.name && t.language === 'ru');
  const text = template?.components?.find(c => c.type === 'BODY')?.text;
  const approved = template?.status === 'APPROVED' && !!text && !text.includes('{{');
  return { ...item, text, approved, status: template?.status };
}

export async function handleMetaConversation(request, env, {
  route, json, token = env.WA_META_INBOX_ACCESS_TOKEN, dealPhone,
}) {
  if (!token) return json({ error: 'Рабочий доступ WhatsApp ещё не настроен.' }, 503, request);
  const url = new URL(request.url);
  if (route === 'templates' && dealPhone && request.method === 'GET') {
    try {
      const templates = await Promise.all(dealTemplates.map(item => loadTemplate(token, item)));
      return json({ templates }, 200, request);
    } catch {
      return json({ error: 'Не удалось получить шаблоны. Проверьте доступ к шаблонам Meta.' }, 502, request);
    }
  }
  if (route === 'messages' && request.method === 'GET') {
    const phone = dealPhone ?? (url.searchParams.get('phone') || '');
    if (!PHONE_PATTERN.test(phone)) return json({ error: 'Некорректный номер.' }, 400, request);
    await ensureSchema(env.DB);
    const { results } = await env.DB.prepare(`SELECT m.*, d.status FROM wa_meta_inbox_messages m
      LEFT JOIN wa_meta_inbox_delivery d ON d.id=m.id WHERE m.phone=?
      ORDER BY m.ts DESC, m.id DESC LIMIT 100`).bind(phone).all();
    return json({ items: results.reverse() }, 200, request);
  }
  if (route === 'send' && request.method === 'POST') {
    let body;
    try { body = await request.json(); }
    catch { return json({ error: 'Некорректный запрос.' }, 400, request); }
    const phone = dealPhone ?? String(body?.phone || '');
    if (dealPhone !== undefined && String(body?.phone || '') !== dealPhone) {
      return json({ error: 'Номер контакта изменился. Откройте карточку заново.' }, 409, request);
    }
    const selected = dealTemplates.find(item => item.name === body?.template);
    if (body?.template !== undefined && (!selected || !dealPhone)) {
      return json({ error: 'Неизвестный шаблон.' }, 400, request);
    }
    const text = String(body?.text || '').trim();
    if (!PHONE_PATTERN.test(phone) || !text || text.length > 4096) {
      return json({ error: 'Укажите номер и текст до 4096 символов.' }, 400, request);
    }
    await ensureSchema(env.DB);
    const inbound = await env.DB.prepare(`SELECT ts FROM wa_meta_inbox_messages
      WHERE phone=? AND direction='in' ORDER BY ts DESC LIMIT 1`).bind(phone).first();
    if (!selected && (!inbound || Date.now() - inbound.ts >= CUSTOMER_WINDOW_MS)) {
      return json({ error: 'Окно переписки закрыто. Выберите шаблон или дождитесь ответа клиента.' }, 409, request);
    }
    let data;
    try {
      if (selected) {
        const current = await loadTemplate(token, selected);
        if (!current.approved || current.text.trim() !== text) {
          return json({ error: 'Шаблон изменился или недоступен. Откройте список заново.' }, 409, request);
        }
      }
      data = await metaGraph(`${PHONE_ID}/messages`, token, {
        messaging_product: 'whatsapp', recipient_type: 'individual', to: phone,
        ...(selected
          ? { type: 'template', template: { name: selected.name, language: { code: 'ru' } } }
          : { type: 'text', text: { body: text } }),
      });
    } catch (error) {
      return json({ error: error.message }, 502, request);
    }
    const id = data.messages?.[0]?.id;
    if (!id) return json({ error: 'Meta не вернула ID сообщения.' }, 502, request);
    await saveMessage(env.DB, id, phone, 'out', text, Date.now()).run();
    return json({ ok: true, id }, 200, request);
  }
  return json({ error: 'Not found' }, 404, request);
}

const indexedCallLogs = new WeakSet();
export async function incomingFeed(db, me, access, normalize, now = Date.now()) {
  const pipeline = 'pipeline_r22lrm';
  const allowed = me.orgPerms?.pipelineIds;
  if (Array.isArray(allowed) && !allowed.includes(pipeline)) return [];
  await ensureSchema(db);
  if (!indexedCallLogs.has(db)) {
    await db.prepare("CREATE INDEX IF NOT EXISTS call_incoming_recent ON call_log(direction,started_at DESC)").run();
    indexedCallLogs.add(db);
  }
  const since = now - 86400000;
  const [messages, calls, sip] = await db.batch([
    db.prepare(`SELECT id,phone,ts,substr(text,1,140) AS preview FROM wa_meta_inbox_messages m
      WHERE ts>=? AND direction='in' AND NOT EXISTS (
        SELECT 1 FROM wa_meta_inbox_messages r WHERE r.phone=m.phone AND r.ts>m.ts AND r.direction='out'
        AND NOT EXISTS (SELECT 1 FROM wa_meta_inbox_delivery d WHERE d.id=r.id AND d.status='failed'))
      ORDER BY ts DESC LIMIT 200`).bind(since),
    db.prepare('SELECT id,phone,ts,phase FROM wa_inbox_calls WHERE ts>=? ORDER BY ts DESC LIMIT 100').bind(since),
    db.prepare(`SELECT id,phone,started_at,deal_id,status FROM call_log
      WHERE direction='in' AND started_at>=? ORDER BY started_at DESC LIMIT 200`).bind(new Date(since).toISOString())
  ]);
  const events = [
    ...messages.results.map(m=>({...m,kind:'message',source:'wa'})),
    ...calls.results.map(c=>({...c,kind:c.phase,source:'call'})),
    ...sip.results.map(c=>({...c,ts:Date.parse(c.started_at),phone:normalize(c.phone),source:'sip',
      kind:['no_answer','missed','busy','cancelled','rejected'].includes(c.status) ? 'missed' :
        ['ringing','connected'].includes(c.status) ? c.status : 'ended'}))
  ].filter(e=>PHONE_PATTERN.test(e.phone) && e.ts>=since && e.ts<=now+60000);
  if (!events.length) return [];
  // Start with the scoped pipeline, never scan the whole contacts table.
  const numbers = [...new Set(events.flatMap(e=>/^7\d{10}$/.test(e.phone)
    ? [e.phone,'8'+e.phone.slice(1)] : [e.phone]))];
  const {results} = await db.prepare(`WITH scoped AS (
      SELECT id,contact_id,title,closed,bitrix_date_create FROM deals
      WHERE pipeline_id=? AND archived=0${access.where}
    ), candidates AS (
      SELECT d.*, CASE WHEN json_valid(c.phones) THEN
        coalesce(json_extract(c.phones,'$[0].value'),json_extract(c.phones,'$[0]')) END AS phone
      FROM scoped d LEFT JOIN contacts c ON c.id=d.contact_id
    )
    SELECT id,title,phone FROM candidates WHERE id IN (SELECT value FROM json_each(?))
      OR replace(replace(replace(replace(replace(phone,'+',''),' ',''),'-',''),'(',''),')','')
        IN (SELECT value FROM json_each(?))
    ORDER BY closed ASC,bitrix_date_create DESC`)
    .bind(pipeline,...access.params,JSON.stringify(events.map(e=>e.deal_id).filter(Boolean)),
      JSON.stringify(numbers)).all();
  const byId = new Map(), byPhone = new Map();
  for (const row of results) {
    byId.set(row.id,row);
    const phone = normalize(row.phone);
    if (phone && !byPhone.has(phone)) byPhone.set(phone,row);
  }
  const output = [];
  for (const e of events.sort((a,b)=>b.ts-a.ts)) {
    const deal = e.deal_id ? byId.get(e.deal_id) : byPhone.get(e.phone);
    if (!deal && (me.role !== 'admin' || e.source === 'sip' || Array.isArray(allowed))) continue;
    const kind = e.kind === 'ringing' && now-e.ts>90000 ? 'ended' : e.kind;
    output.push({key:e.source+':'+e.id+':'+kind,kind,phone:e.phone,ts:e.ts,
      channel:e.source==='sip'?'Телефония':'WhatsApp',preview:e.preview||'',
      dealId:deal?.id || null,title:deal?.title || ''});
  }
  return output;
}
