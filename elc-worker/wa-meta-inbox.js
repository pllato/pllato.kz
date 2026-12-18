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

export function inboxEvents(body) {
  if (body?.object !== 'whatsapp_business_account') return [];
  return (body.entry || [])
    .filter(entry => String(entry.id) === WABA_ID)
    .flatMap(entry => entry.changes || [])
    .filter(change => change.field === 'messages' && String(change.value?.metadata?.phone_number_id) === PHONE_ID)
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
