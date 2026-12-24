import { metaGraph, validMetaSignature } from './wa-meta-test.js';
import { communicationList, communicationThread, communicationRevision, ensureCommunicationSchema } from './pllato-communication.js';
import { archiveInboxMedia, inboxMedia, inboxMediaDownload } from './wa-meta-inbox-media.js';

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
  await ensureCommunicationSchema(db);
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

export async function ingestMetaInbox(env, body, onInbound, waitUntil) {
  const db = env.DB;
  const changes = [];
  const inbound = new Map();
  const attachments = new Set();
  for (const event of inboxEvents(body)) {
    for (const m of event.messages || []) {
      const ts = Number(m.timestamp) * 1000;
      if (!PHONE_PATTERN.test(m.from) || !m.id || !Number.isSafeInteger(ts) || ts <= 0) continue;
      const media = inboxMedia(m);
      const text = m.type === 'text' ? m.text?.body : media ? media.caption || media.name : 'Получено сообщение с вложением';
      changes.push(saveMessage(db, m.id, m.from, 'in', String(text || '').slice(0, 4096), ts));
      if (media) {
        changes.push(db.prepare(`INSERT OR IGNORE INTO wa_meta_inbox_media
          (message_id, media_id, kind, name, storage_id) VALUES (?, ?, ?, ?, ?)`)
          .bind(m.id, media.id, media.kind, media.name, crypto.randomUUID()));
        attachments.add(m.id);
      }
      const prior = inbound.get(m.from);
      const name = event.contacts?.find(c=>c.wa_id===m.from)?.profile?.name;
      if (!prior || ts < prior.ts) inbound.set(m.from, {id:m.id,phone:m.from,ts,latestTs:Math.max(ts,prior?.latestTs || 0),name:name || prior?.name});
      else { prior.latestTs = Math.max(prior.latestTs,ts); prior.name ||= name; }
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
  if (attachments.size && waitUntil && env.FILES && env.WA_META_INBOX_ACCESS_TOKEN) {
    waitUntil((async () => {
      const ids = [...attachments];
      for (let offset = 0; offset < ids.length; offset += 3) {
        await Promise.all(ids.slice(offset, offset + 3).map(async id => {
          try {
            const media = await db.prepare('SELECT media_id, storage_id FROM wa_meta_inbox_media WHERE message_id=?').bind(id).first();
            if (media) await archiveInboxMedia(env, PHONE_ID, media);
          } catch {
            console.warn('WhatsApp 0317: media archive failed');
          }
        }));
      }
    })());
  }
  if (onInbound) {
    for (const message of inbound.values()) await onInbound(env, message);
  }
}

export async function handleMetaInbox(request, env, { requireAdmin, json, onInbound, onCreateDeal, waitUntil, corsHeaders }) {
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
    await ingestMetaInbox(env, body, onInbound, waitUntil);
    return new Response('EVENT_RECEIVED');
  }

  const guard = await requireAdmin(request, env);
  if (guard.error) return json({ error: guard.error }, guard.status, request);
  if (route === 'attachment' && request.method === 'GET') {
    const phone = url.searchParams.get('phone') || '';
    const messageId = url.searchParams.get('message') || '';
    if (!PHONE_PATTERN.test(phone) || !messageId || messageId.length > 400) {
      return json({ error: 'Некорректный запрос вложения.' }, 400, request);
    }
    await ensureSchema(env.DB);
    const media = await env.DB.prepare(`SELECT a.media_id, a.name, a.storage_id FROM wa_meta_inbox_media a
      JOIN wa_meta_inbox_messages m ON m.id=a.message_id WHERE m.phone=? AND m.id=?`)
      .bind(phone, messageId).first();
    if (!media) return json({ error: 'Вложение не найдено в этом чате.' }, 404, request);
    try {
      const key = await archiveInboxMedia(env, PHONE_ID, media);
      const object = await env.FILES.get(key);
      if (!object) throw Error('Missing archived attachment');
      return inboxMediaDownload(object, media.name, corsHeaders?.(request));
    } catch {
      return json({ error: 'Не удалось скачать файл. Попробуйте ещё раз или попросите клиента переслать вложение.' }, 502, request);
    }
  }
  const token = env.WA_META_INBOX_ACCESS_TOKEN;
  if (!token) return json({ error: 'Рабочий доступ WhatsApp ещё не настроен.' }, 503, request);
  if (['communication','timeline','handled','seen','revision','create-deal'].includes(route)) {
    await ensureSchema(env.DB);
    const uid=guard.me.canonicalUid||guard.me.firebaseUid||guard.me.email||'';
    if (route==='revision' && request.method==='GET') return json({revision:await communicationRevision(env.DB,uid)},200,request);
    if (route === 'communication' && request.method === 'GET') return json(await communicationList(env.DB,url.searchParams.get('q'),url.searchParams.get('filter')||'all',url.searchParams.get('page'),uid),200,request);
    const phone=url.searchParams.get('phone') || '';
    if (!PHONE_PATTERN.test(phone)) return json({error:'Некорректный номер.'},400,request);
    if (route==='timeline' && request.method==='GET') return json(await communicationThread(env.DB,phone,url.searchParams.get('before'),url.searchParams.get('beforeId')),200,request);
    if (route==='create-deal' && request.method==='POST') {
      if (!onCreateDeal) return json({error:'Создание сделки недоступно.'},503,request);
      const variants = /^7\d{10}$/.test(phone) ? [phone,'8'+phone.slice(1)] : [phone];
      const call=await env.DB.prepare(`SELECT id FROM call_log WHERE sip_line_id='binotel-1918' AND direction='out'
        AND phone IN (SELECT value FROM json_each(?)) ORDER BY started_at DESC LIMIT 1`).bind(JSON.stringify(variants)).first();
      if (!call) return json({error:'Исходящий звонок Pllato не найден.'},404,request);
      const body=await request.json();
      const dealId=await onCreateDeal(env,{id:'manual-call:'+call.id,phone,ts:Date.now(),name:String(body?.name||'').slice(0,120),source:'IP-телефония'});
      if (!dealId) return json({error:'Не удалось создать сделку.'},409,request);
      await env.DB.prepare(`UPDATE call_log SET deal_id=?,contact_id=(SELECT contact_id FROM deals WHERE id=?)
        WHERE sip_line_id='binotel-1918' AND phone IN (SELECT value FROM json_each(?)) AND (deal_id IS NULL OR deal_id='')`)
        .bind(dealId,dealId,JSON.stringify(variants)).run();
      return json({ok:true,dealId},200,request);
    }
    if (route==='seen' && request.method==='POST') {
      if(!uid)return json({error:'Пользователь не определён.'},403,request);
      const body=await request.json();
      const ts=Number(body.ts);
      if (!Number.isSafeInteger(ts) || ts<0 || ts>Date.now()+60000) return json({error:'Некорректное время.'},400,request);
      await env.DB.prepare('INSERT INTO wa_pllato_inbox_reads(uid,phone,ts) VALUES (?,?,?) ON CONFLICT(uid,phone) DO UPDATE SET ts=max(ts,excluded.ts)').bind(uid,phone,ts).run();
      return json({ok:true},200,request);
    }
    if (route==='handled' && request.method==='POST') {
      const body=await request.json();
      const ts=Number(body.ts);
      if (!Number.isSafeInteger(ts) || ts<0 || ts>Date.now()+60000) return json({error:'Некорректное время.'},400,request);
      await env.DB.prepare('INSERT INTO wa_pllato_inbox_handled(phone,ts) VALUES (?,?) ON CONFLICT(phone) DO UPDATE SET ts=max(ts,excluded.ts)').bind(phone,ts).run();
      return json({ok:true},200,request);
    }
  }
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
  return handleMetaConversation(request, env, { route, json, token, inbox: true, actor: guard.me });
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
  route, json, token = env.WA_META_INBOX_ACCESS_TOKEN, dealPhone, inbox = false, actor,
}) {
  if (!token) return json({ error: 'Рабочий доступ WhatsApp ещё не настроен.' }, 503, request);
  const url = new URL(request.url);
  if (route === 'templates' && (dealPhone || inbox) && request.method === 'GET') {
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
    if (body?.template !== undefined && (!selected || !(dealPhone || inbox))) {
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
    const author = [actor?.userRecord?.name, actor?.userRecord?.last_name].filter(Boolean).join(' ') || actor?.email || '';
    const statements = [saveMessage(env.DB, id, phone, 'out', text, Date.now())];
    if (author) statements.push(env.DB.prepare('INSERT OR IGNORE INTO wa_meta_inbox_authors(id,author) VALUES (?,?)').bind(id,author));
    await env.DB.batch(statements);
    return json({ ok: true, id }, 200, request);
  }
  return json({ error: 'Not found' }, 404, request);
}

const indexedCallLogs = new WeakSet();
export async function incomingFeed(db, teams, access, normalize, now = Date.now(), greenScope={sql:'',params:[]}) {
  if (!teams.length) return [];
  const {results} = await db.prepare('SELECT id,name FROM pipelines WHERE is_active=1 AND id IN (SELECT value FROM json_each(?))')
    .bind(JSON.stringify(teams)).all();
  const names = new Map(results.map(p=>[p.id,p.name]));
  if (!names.size) return [];
  const meta = 'pipeline_r22lrm';
  const scope = JSON.stringify([...names.keys()]);
  if (!indexedCallLogs.has(db)) {
    await db.prepare("CREATE INDEX IF NOT EXISTS call_incoming_recent ON call_log(direction,started_at DESC)").run();
    indexedCallLogs.add(db);
  }
  const since = now - 86400000;
  const events = [];
  if (names.has(meta)) {
    await ensureSchema(db);
    const [messages,calls] = await db.batch([
      db.prepare(`SELECT id,phone,ts,substr(text,1,140) AS preview FROM wa_meta_inbox_messages m
        WHERE ts>=? AND direction='in' AND NOT EXISTS (
          SELECT 1 FROM wa_meta_inbox_messages r WHERE r.phone=m.phone AND r.ts>m.ts AND r.direction='out'
          AND NOT EXISTS (SELECT 1 FROM wa_meta_inbox_delivery d WHERE d.id=r.id AND d.status='failed'))
        ORDER BY ts DESC LIMIT 200`).bind(since),
      db.prepare('SELECT id,phone,ts,phase FROM wa_inbox_calls WHERE ts>=? ORDER BY ts DESC LIMIT 100').bind(since)
    ]);
    events.push(...messages.results.map(m=>({...m,pipeline:meta,kind:'message',source:'wa'})),
      ...calls.results.map(c=>({...c,pipeline:meta,kind:c.phase,source:'call'})));
  }
  // Unlinked calls can only be routed by a contact if all its current deals
  // agree on one pipeline. Never infer the tenant from the viewer's permissions.
  const [sip,green] = await db.batch([
    db.prepare(`SELECT l.id,l.phone,l.started_at,l.status,l.deal_id,l.contact_id,
        CASE WHEN l.deal_id IS NOT NULL AND l.deal_id!='' THEN d.pipeline_id ELSE
          (SELECT MIN(pipeline_id) FROM deals WHERE contact_id=l.contact_id AND archived=0
           HAVING COUNT(DISTINCT pipeline_id)=1) END AS pipeline
      FROM call_log l LEFT JOIN deals d ON d.id=l.deal_id AND d.archived=0
      WHERE l.direction='in' AND l.started_at>=? AND pipeline IN (SELECT value FROM json_each(?))
      ORDER BY l.started_at DESC LIMIT 200`).bind(new Date(since).toISOString(),scope),
    db.prepare(`SELECT w.rowid AS id,w.phone,w.last_message_at AS ts,substr(w.last_message_text,1,140) AS preview,
        w.deal_id,w.contact_id,ch.default_pipeline_id AS pipeline
      FROM wa_chats w JOIN wa_channels ch ON ch.id_instance=w.instance_id AND ch.active=1
      LEFT JOIN deals d ON d.id=w.deal_id
      WHERE w.last_message_at>=? AND w.last_message_from='them' AND w.is_group=0
        AND ch.default_pipeline_id IN (SELECT value FROM json_each(?))
        AND (d.id IS NULL OR d.pipeline_id=ch.default_pipeline_id)
        ${greenScope.sql} ORDER BY w.last_message_at DESC LIMIT 200`).bind(since,scope,...greenScope.params)
  ]);
  for (const c of sip.results) {
    const kind = ['no_answer','missed','busy','cancelled','rejected'].includes(c.status) ? 'missed' :
      ['ringing','connected'].includes(c.status) ? c.status : 'ended';
    events.push({...c,ts:Date.parse(c.started_at),phone:normalize(c.phone),source:'sip',kind});
  }
  for (const c of green.results) events.push({...c,id:c.id+':'+c.ts,phone:normalize(c.phone),source:'green',kind:'message'});
  if (!events.length) return [];

  // A team alert does not grant access to another manager's restricted deal.
  const numbers = [...new Set(events.filter(e=>e.pipeline===meta && !e.deal_id && !e.contact_id)
    .flatMap(e=>/^7\d{10}$/.test(e.phone) ? [e.phone,'8'+e.phone.slice(1)] : [e.phone]))];
  // Use indexed lookups for linked events. Phone matching belongs only
  // to the Meta pipeline, never scan every deal in other teams.
  const linkedIds = [...new Set(events.map(e=>e.deal_id).filter(Boolean))];
  const contactIds = [...new Set(events.filter(e=>!e.deal_id).map(e=>e.contact_id).filter(Boolean))];
  const rows = [];
  if (linkedIds.length || contactIds.length) {
    const linked = await db.prepare(`SELECT id,pipeline_id,title,contact_id,
        CASE WHEN 1=1${access.where} THEN 1 ELSE 0 END AS readable
      FROM deals WHERE archived=0 AND pipeline_id IN (SELECT value FROM json_each(?))
        AND rowid IN (
          SELECT d.rowid FROM json_each(?) ids CROSS JOIN deals d ON d.id=ids.value
          UNION ALL
          SELECT d.rowid FROM json_each(?) ids CROSS JOIN deals d ON d.contact_id=ids.value
        )
      ORDER BY closed ASC,bitrix_date_create DESC`)
      .bind(...access.params,scope,JSON.stringify(linkedIds),JSON.stringify(contactIds)).all();
    rows.push(...linked.results);
  }
  if (numbers.length) {
    const matched = await db.prepare(`WITH candidates AS (
        SELECT d.id,d.pipeline_id,d.title,d.contact_id,d.closed,d.bitrix_date_create,
          CASE WHEN json_valid(c.phones) THEN coalesce(json_extract(c.phones,'$[0].value'),
            json_extract(c.phones,'$[0].VALUE'),json_extract(c.phones,'$[0]')) END AS phone,
          CASE WHEN 1=1${access.where} THEN 1 ELSE 0 END AS readable
        FROM (SELECT * FROM deals INDEXED BY idx_deals_pipeline_stage WHERE archived=0 AND pipeline_id=?) d
        LEFT JOIN (SELECT id AS cid,phones FROM contacts) c ON c.cid=d.contact_id
      )
      SELECT * FROM candidates WHERE replace(replace(replace(replace(replace(phone,'+',''),' ',''),'-',''),'(',''),')','')
        IN (SELECT value FROM json_each(?))
      ORDER BY closed ASC,bitrix_date_create DESC`)
      .bind(...access.params,meta,JSON.stringify(numbers)).all();
    rows.push(...matched.results);
  }
  const output = [];
  for (const e of events.sort((a,b)=>b.ts-a.ts)) {
    if (!names.has(e.pipeline) || !PHONE_PATTERN.test(e.phone) || !(e.ts>=since && e.ts<=now+60000)) continue;
    const deal = rows.find(d=>d.pipeline_id===e.pipeline && (e.deal_id ? d.id===e.deal_id :
      e.contact_id ? d.contact_id===e.contact_id : d.phone && normalize(d.phone)===e.phone));
    const hidden = deal ? !deal.readable : !!(e.deal_id || e.contact_id);
    const kind = e.kind==='ringing' && now-e.ts>90000 ? 'ended' : e.kind;
    output.push({key:e.source+':'+e.id+':'+kind,kind,phone:hidden?'':e.phone,ts:e.ts,
      pipelineId:e.pipeline,pipelineName:names.get(e.pipeline),
      channel:e.source==='sip'?'Телефония':'WhatsApp',preview:hidden?'':e.preview||'',
      dealId:hidden?null:deal?.id || null,title:hidden?'У ответственного менеджера':deal?.title || ''});
  }
  return output;
}
