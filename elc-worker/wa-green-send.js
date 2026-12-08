import { greenApiHost } from './green-api-host.js';
import { assertWaChannelReady } from './wa-delivery-status.js';

const UNCERTAIN_MS = 24 * 60 * 60 * 1000;
const ACCEPTED_MS = 30 * 1000;
const initialized = new WeakSet();

export class GreenSendUnknown extends Error {
  constructor() {
    super('Green API не подтвердил результат. Проверьте чат и очередь отправки перед повтором.');
  }
}

export async function sendGreenOnce(env, channel, method, body) {
  await assertWaChannelReady(channel);
  const db = env.DB;
  if (!initialized.has(db)) {
    await db.prepare(`CREATE TABLE IF NOT EXISTS wa_green_send_guard (
      fingerprint TEXT PRIMARY KEY, owner TEXT NOT NULL, until_at INTEGER NOT NULL, message_id TEXT
    )`).run();
    await db.prepare('CREATE INDEX IF NOT EXISTS wa_green_send_guard_expiry ON wa_green_send_guard(until_at)').run();
    initialized.add(db);
  }
  const bytes = new TextEncoder().encode(JSON.stringify([String(channel.id_instance), method, body]));
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const fingerprint = Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('');
  const owner = crypto.randomUUID();
  const now = Date.now();
  const claim = await db.prepare(`INSERT INTO wa_green_send_guard VALUES (?, ?, ?, NULL)
    ON CONFLICT(fingerprint) DO UPDATE SET owner=excluded.owner,until_at=excluded.until_at,message_id=NULL
    WHERE wa_green_send_guard.until_at<=?`).bind(fingerprint, owner, now + UNCERTAIN_MS, now).run();
  if (!claim.meta.changes) {
    const existing = await db.prepare('SELECT message_id FROM wa_green_send_guard WHERE fingerprint=?').bind(fingerprint).first();
    if (existing?.message_id) return { idMessage: existing.message_id, duplicate: true };
    throw new GreenSendUnknown();
  }

  let response;
  let result;
  try {
    response = await fetch(`${greenApiHost(channel.api_url)}/waInstance${channel.id_instance}/${method}/${channel.api_token_instance}`, {
      method: 'POST', headers: {'Content-Type':'application/json'},
      body: JSON.stringify(body), signal: AbortSignal.timeout(20000),
    });
    result = await response.json().catch(() => null);
  } catch {
    throw new GreenSendUnknown();
  }
  if ([400,401,403,404,422].includes(response.status)) {
    await db.prepare('DELETE FROM wa_green_send_guard WHERE fingerprint=? AND owner=?').bind(fingerprint, owner).run();
    throw new Error('Green API отклонил отправку (HTTP ' + response.status + ').');
  }
  if (!response.ok || typeof result?.idMessage !== 'string' || !result.idMessage) {
    throw new GreenSendUnknown();
  }

  // The provider has accepted it even if a later local write fails.
  await db.prepare('UPDATE wa_green_send_guard SET until_at=?,message_id=? WHERE fingerprint=? AND owner=?')
    .bind(Date.now() + ACCEPTED_MS, result.idMessage, fingerprint, owner).run().catch(() => {});
  return { idMessage: result.idMessage, duplicate: false };
}

export async function pruneGreenSendGuard(env) {
  if (!await env.DB.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='wa_green_send_guard'").first()) return;
  await env.DB.prepare(`DELETE FROM wa_green_send_guard WHERE fingerprint IN (
    SELECT fingerprint FROM wa_green_send_guard WHERE until_at<? LIMIT 1000
  )`).bind(Date.now()).run();
}
