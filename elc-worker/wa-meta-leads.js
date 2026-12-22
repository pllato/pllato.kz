import { normalPhone } from './call-recordings.js';

// Match all contact phone fields, including formatted and legacy 8... numbers.
async function matchingContacts(db, phone) {
  const { results } = await db.prepare('SELECT id, name, last_name, phones FROM contacts WHERE phones LIKE ?')
    .bind('%' + [...phone.slice(-4)].join('%') + '%').all();
  return results.filter(contact => {
    let values;
    try { values = JSON.parse(contact.phones || '[]'); } catch { return false; }
    return Array.isArray(values) && values.some(value =>
      normalPhone(typeof value === 'string' ? value : value?.value ?? value?.VALUE) === phone);
  });
}

async function phoneKey(phone) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(phone));
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

export async function ensureMetaInboundDeal(env, message, deps) {
  const db = env.DB;
  const phone = normalPhone(message.phone);
  if (!/^[1-9]\d{6,14}$/.test(phone) || !message.id || !Number.isSafeInteger(message.ts)
      || message.ts <= 0 || message.ts > Date.now() + 300000) return null;
  const pipeline = await db.prepare("SELECT id FROM pipelines WHERE name='Pllato Старт' AND is_active=1 LIMIT 1").first();
  if (!pipeline) throw new Error('Pllato Start pipeline unavailable');
  const key = await phoneKey(phone);
  const now = new Date().toISOString();
  const receivedAt = new Date(message.ts).toISOString();
  const activityAt = new Date(Math.max(message.ts, message.latestTs || message.ts)).toISOString();
  const source = message.source === 'IP-телефония' ? 'IP-телефония' : 'WhatsApp';
  const contacts = await matchingContacts(db, phone);
  const contactName = [contacts[0]?.name,contacts[0]?.last_name].filter(Boolean).join(' ');
  const name = String(message.name || contactName || '').trim().slice(0, 120) || '+' + phone;
  const contactIds = contacts.map(contact => contact.id);
  const findDeal = () => db.prepare(`SELECT id FROM deals WHERE pipeline_id=?
    AND contact_id IN (SELECT value FROM json_each(?))
    ORDER BY archived ASC, closed ASC, bitrix_date_modify DESC LIMIT 1`)
    .bind(pipeline.id, JSON.stringify(contactIds)).first();
  const existing = contactIds.length ? await findDeal() : null;
  if (existing) {
    await db.prepare('UPDATE deals SET bitrix_date_modify=max(coalesce(bitrix_date_modify,?),?) WHERE id=?')
      .bind(activityAt, activityAt, existing.id).run();
    return existing.id;
  }

  const stageId = await deps.getFirstStageId(env, pipeline.id);
  if (!stageId) throw new Error('Pllato Start initial stage unavailable');
  let contactId = contactIds[0];
  if (!contactId) {
    contactId = 'contact_wa_meta_' + key;
    const [firstName, ...lastName] = name.split(/\s+/);
    await db.prepare(`INSERT OR IGNORE INTO contacts
      (id,name,last_name,phones,source_description,bitrix_date_create,bitrix_date_modify)
      VALUES (?,?,?,?,?,?,?)`)
      .bind(contactId, firstName, lastName.join(' '), JSON.stringify([{value:'+'+phone,valueType:'WORK'}]), source, receivedAt, now).run();
    contactIds.push(contactId);
  }
  const bitrixId = 'wa_meta_' + key;
  const dealId = 'deal_' + bitrixId;
  const managers = await deps.assignLeadManagers(env, pipeline.id, stageId, dealId);
  const responsible = managers?.leadUid || await deps.resolveInboundResponsibleUid(env, pipeline.id, null);
  await deps.ensureStageChangedAtColumn(env);
  const title = `${source === 'IP-телефония' ? 'Звонок' : source}: ${name}`;
  const inserted = await db.prepare(`INSERT INTO deals
    (id,title,pipeline_id,stage_id,responsible_uid,contact_id,source_description,closed,bitrix_id,
     bitrix_date_create,bitrix_date_modify,stage_changed_at,custom_fields)
    SELECT ?,?,?,?,?,?,?,0,?,?,?,?,? WHERE NOT EXISTS (
      SELECT 1 FROM deals WHERE pipeline_id=? AND contact_id IN (SELECT value FROM json_each(?))
    ) ON CONFLICT(id) DO NOTHING`).bind(dealId,title,pipeline.id,stageId,responsible,contactId,source,bitrixId,receivedAt,activityAt,receivedAt,
      JSON.stringify(managers ? {kepManagerUid:managers.kepUid} : {}),pipeline.id,JSON.stringify(contactIds)).run();
  if (!inserted.meta.changes) {
    const concurrent = await findDeal();
    if (!concurrent) throw new Error('Pllato Start inbound deal was not created');
    return concurrent.id;
  }
  await deps.logStageEvent(env, dealId, pipeline.id, stageId, receivedAt);
  await deps.notifyPllatoStartNewLead(env, {id:dealId,bitrixId,title,pipelineId:pipeline.id,stageId,source});
  return dealId;
}
