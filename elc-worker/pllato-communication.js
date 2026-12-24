import { PLLATO_TECH_INSTANCE } from './wa-channel-policy.js';

const LINE = 'binotel-1918';
const PIPELINE = 'pipeline_r22lrm';
// Existing imported conversations start read. Preserve new activity and
// unanswered events from the day before the unread feature was introduced.
const UNREAD_FROM = Date.parse('2026-12-20T15:45:00Z');
const MISSED = "('missed','no_answer','busy','cancelled','rejected','unresolved')";
const callScope = alias => `(${alias}.sip_line_id=? OR (${alias}.sip_line_id IS NULL AND ${alias}.direction='in' AND (
  EXISTS(SELECT 1 FROM deals linked WHERE linked.id=${alias}.deal_id AND linked.pipeline_id='${PIPELINE}') OR
  (coalesce(${alias}.deal_id,'')='' AND ${alias}.contact_id IS NOT NULL
    AND EXISTS(SELECT 1 FROM deals d INDEXED BY idx_deals_contact WHERE d.contact_id=${alias}.contact_id AND d.archived=0 AND d.pipeline_id='${PIPELINE}')
    AND NOT EXISTS(SELECT 1 FROM deals d INDEXED BY idx_deals_contact WHERE d.contact_id=${alias}.contact_id AND d.archived=0 AND d.pipeline_id!='${PIPELINE}'))
)))`;
const callStatus = alias => `CASE WHEN ${alias}.direction='in' AND ${alias}.status='ringing' AND unixepoch(${alias}.started_at)<unixepoch('now')-120 THEN 'unresolved' ELSE ${alias}.status END`;
const normalize = value => String(value || '').replace(/\D/g, '').replace(/^8(\d{10})$/, '7$1');
const phoneSql = col => `replace(replace(replace(replace(replace(${col},'+',''),' ',''),'-',''),'(',''),')','')`;
const canonical = col => `CASE WHEN length(${phoneSql(col)})=11 AND substr(${phoneSql(col)},1,1)='8' THEN '7'||substr(${phoneSql(col)},2) ELSE ${phoneSql(col)} END`;

export async function ensureCommunicationSchema(db) {
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS wa_meta_inbox_authors (id TEXT PRIMARY KEY, author TEXT NOT NULL)'),
    db.prepare(`CREATE TABLE IF NOT EXISTS wa_meta_inbox_media (
      message_id TEXT PRIMARY KEY, media_id TEXT NOT NULL, kind TEXT NOT NULL, name TEXT NOT NULL,
      storage_id TEXT NOT NULL
    )`),
    db.prepare('CREATE INDEX IF NOT EXISTS wa_inbox_calls_phone_ts ON wa_inbox_calls(phone,ts DESC)'),
    db.prepare('CREATE TABLE IF NOT EXISTS wa_pllato_inbox_handled (phone TEXT PRIMARY KEY, ts INTEGER NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS wa_pllato_inbox_reads (uid TEXT NOT NULL, phone TEXT NOT NULL, ts INTEGER NOT NULL, PRIMARY KEY(uid,phone))'),
  ]);
}

export async function communicationList(db, query, filter = 'all', page = 0, uid = '') {
  const offset = Math.max(0,Math.min(1000000,parseInt(page,10)||0))*200;
  const q = String(query || '').trim().slice(0,100).toLowerCase();
  const digits = normalize(q);
  // Both queries only read persisted CRM records. Join contacts in memory to
  // avoid a quadratic D1 scan of a materialized chat/name cross product.
  const [events,contacts] = await Promise.all([
    db.prepare(`WITH events AS (
    SELECT phone,ts,substr(text,1,180) AS preview,direction,'message' AS kind,'WhatsApp · 0317' AS channel,
      coalesce(d.status,'') AS status FROM wa_meta_inbox_messages m LEFT JOIN wa_meta_inbox_delivery d ON d.id=m.id
    UNION ALL SELECT phone,ts,'Звонок WhatsApp','in','call','WhatsApp · 0317',CASE WHEN phase='ringing' AND ts<unixepoch('now')*1000-120000 THEN 'unresolved' ELSE phase END FROM wa_inbox_calls
    UNION ALL SELECT ${canonical('phone')},last_message_at,substr(last_message_text,1,180),
      CASE WHEN last_message_from='me' THEN 'out' ELSE 'in' END,'message','WhatsApp · архив',
      CASE WHEN instr(coalesce(last_message_text,''),'Сообщение не синхронизировано')>0 THEN 'unsynced' ELSE '' END
      FROM wa_chats WHERE instance_id=? AND is_group=0 AND last_message_at IS NOT NULL
    UNION ALL SELECT ${canonical('l.phone')},unixepoch(l.started_at)*1000,'Звонок',l.direction,'call','IP-телефония',${callStatus('l')}
      FROM call_log l WHERE ${callScope('l')} AND coalesce(l.status,'')!='answered_elsewhere'
  ), latest AS (
    SELECT *,row_number() OVER(PARTITION BY phone ORDER BY ts DESC,kind,channel,preview) AS rn FROM events
    WHERE phone!='' AND ts IS NOT NULL
  ), activity AS (
    SELECT e.phone,max(CASE WHEN kind='message' AND direction='in' AND status!='unsynced' THEN e.ts ELSE 0 END) AS incoming,
      max(CASE WHEN kind='message' AND direction='out' AND status NOT IN ('failed','unsynced') THEN e.ts ELSE 0 END) AS outgoing,
      max(CASE WHEN kind='call' AND direction='in' AND status IN ${MISSED} THEN e.ts ELSE 0 END) AS missed,
      max(CASE WHEN kind='call' AND status='connected' THEN e.ts ELSE 0 END) AS connected,
      max(CASE WHEN kind='call' AND direction='out' THEN e.ts ELSE 0 END) AS lastOutgoingCall,
      sum(CASE WHEN direction='in' AND status!='unsynced' AND e.ts>max(coalesce(r.ts,0),?) THEN 1 ELSE 0 END) AS unreadCount,
      max(CASE WHEN direction='in' AND status!='unsynced' AND e.ts>max(coalesce(r.ts,0),?) THEN e.ts ELSE 0 END) AS lastUnreadAt
    FROM latest e LEFT JOIN wa_pllato_inbox_reads r ON r.uid=? AND r.phone=e.phone GROUP BY e.phone
  ) SELECT l.phone,l.ts,l.preview,l.direction,l.kind,l.channel,l.status,
      a.incoming,a.outgoing,a.missed,a.connected,a.lastOutgoingCall,a.unreadCount,a.lastUnreadAt,coalesce(h.ts,0) AS handled
    FROM latest l JOIN activity a ON a.phone=l.phone LEFT JOIN wa_pllato_inbox_handled h ON h.phone=l.phone
    WHERE l.rn=1 ORDER BY l.ts DESC,l.phone`).bind(PLLATO_TECH_INSTANCE,LINE,UNREAD_FROM,UNREAD_FROM,uid).all(),
    db.prepare(`SELECT c.phones,trim(coalesce(c.name,'')||' '||coalesce(c.last_name,'')) AS name,d.id AS deal_id
      FROM deals d INDEXED BY idx_deals_pipeline_stage JOIN contacts c ON c.id=d.contact_id
      WHERE d.pipeline_id=? AND d.archived=0 ORDER BY d.closed ASC,d.bitrix_date_create DESC`).bind(PIPELINE).all(),
  ]);
  const names = new Map();
  for (const contact of contacts.results) {
    let phones;
    try { phones=JSON.parse(contact.phones||'[]'); } catch { continue; }
    if (!Array.isArray(phones)) continue;
    for(const value of phones){const phone=normalize(typeof value==='string'?value:value?.value??value?.VALUE);if(phone&&!names.has(phone))names.set(phone,{name:contact.name,deal_id:contact.deal_id});}
  }
  const rows=events.results.filter(r=>/^[1-9]\d{6,14}$/.test(r.phone)).map(r=>({...r,...names.get(r.phone),
    withoutDeal:!!r.lastOutgoingCall&&!names.get(r.phone)?.deal_id,
    unanswered:r.incoming>Math.max(r.outgoing,r.handled),
    missedPending:r.missed>Math.max(r.connected,r.outgoing,r.handled),
    failedPending:r.kind==='message'&&r.status==='failed'&&r.ts>r.handled,
  })).filter(r=>!q||r.name?.toLowerCase().includes(q)||digits&&r.phone.includes(digits))
      .filter(r=>filter==='all'||(filter==='unread'?r.unreadCount>0:filter==='failed'?r.failedPending:r[filter]===true));
  rows.sort((a,b)=>Number(b.unreadCount>0)-Number(a.unreadCount>0)||b.ts-a.ts||a.phone.localeCompare(b.phone));
  return {items:rows.slice(offset,offset+200),total:rows.length,unread:rows.filter(r=>r.unreadCount>0).length,attention:rows.filter(r=>r.unanswered||r.missedPending||r.failedPending).length};
}

export async function communicationThread(db, phone, before, beforeId) {
  const variants=[phone]; if (/^7\d{10}$/.test(phone)) variants.push('8'+phone.slice(1));
  const bound=Number(before)||Number.MAX_SAFE_INTEGER;
  const cursorId=String(beforeId||'').slice(0,400);
  const inclusive=cursorId?bound+1:bound;
  const {results}=await db.prepare(`WITH events AS (
    SELECT 'meta:'||m.id AS id,m.ts,m.direction,m.text,'message' AS kind,'WhatsApp · 0317' AS channel,
      d.status,a.author,NULL AS duration,NULL AS recording,NULL AS media,attachment.kind AS media_kind,
      attachment.name AS attachment_name
    FROM wa_meta_inbox_messages m LEFT JOIN wa_meta_inbox_delivery d ON d.id=m.id
      LEFT JOIN wa_meta_inbox_authors a ON a.id=m.id LEFT JOIN wa_meta_inbox_media attachment ON attachment.message_id=m.id
      WHERE m.phone=? AND m.ts<?
    UNION ALL SELECT 'wa-call:'||id,ts,'in','Звонок WhatsApp','call','WhatsApp · 0317',CASE WHEN phase='ringing' AND ts<unixepoch('now')*1000-120000 THEN 'unresolved' ELSE phase END,NULL,NULL,NULL,NULL,NULL,NULL
      FROM wa_inbox_calls WHERE phone=? AND ts<?
    UNION ALL SELECT 'green:'||m.id,m.ts,m.direction,coalesce(m.text,m.caption,''),'message','WhatsApp · архив',NULL,
      m.sender_name,NULL,NULL,m.media_url,m.media_kind,NULL FROM wa_chats w JOIN wa_messages m ON m.chat_id=w.id
      WHERE w.instance_id=? AND w.is_group=0 AND w.phone IN (SELECT value FROM json_each(?)) AND m.ts<?
    UNION ALL SELECT 'sip:'||l.id,unixepoch(l.started_at)*1000,l.direction,'Звонок','call','IP-телефония',${callStatus('l')},
      nullif(trim(coalesce(u.name,'')||' '||coalesce(u.last_name,'')),''),l.duration_sec,l.recording_url,NULL,NULL,NULL
      FROM call_log l LEFT JOIN users u ON u.uid=l.caller_uid WHERE ${callScope('l')}
      AND ${canonical('l.phone')}=? AND l.started_at < ?
  ) SELECT * FROM events WHERE ts IS NOT NULL AND (ts<? OR (ts=? AND id<?)) ORDER BY ts DESC,id DESC LIMIT 201`)
    .bind(phone,inclusive,phone,inclusive,PLLATO_TECH_INSTANCE,JSON.stringify(variants),inclusive,LINE,phone,new Date(Math.min(inclusive,253402300799999)).toISOString(),bound,bound,cursorId).all();
  return {items:results.slice(0,200).reverse(),hasMore:results.length>200};
}

export async function communicationRevision(db, uid) {
  const statements = [
    db.prepare('SELECT max(ts) AS latest,count(*) AS n FROM wa_meta_inbox_messages'),
    db.prepare('SELECT count(*) AS n FROM wa_meta_inbox_media'),
    db.prepare(`SELECT max(ts) AS latest,count(*) AS n,sum(CASE phase WHEN 'ringing' THEN 1 WHEN 'connected' THEN 2 WHEN 'missed' THEN 3 ELSE 4 END) AS phases FROM wa_inbox_calls`),
    db.prepare('SELECT count(*) AS n,sum(rank) AS ranks FROM wa_meta_inbox_delivery'),
    db.prepare('SELECT max(last_message_at) AS latest,count(*) AS n FROM wa_chats WHERE instance_id=? AND is_group=0').bind(PLLATO_TECH_INSTANCE),
    db.prepare(`SELECT max(l.id) AS latest,max(l.ended_at) AS ended,count(*) AS n,sum(CASE l.status WHEN 'ringing' THEN 1 WHEN 'connected' THEN 2 WHEN 'missed' THEN 3 ELSE 4 END) AS phases FROM call_log l WHERE ${callScope('l')}`).bind(LINE),
    db.prepare('SELECT max(ts) AS latest,count(*) AS n,sum(ts) AS total FROM wa_pllato_inbox_reads WHERE uid=?').bind(uid),
    db.prepare('SELECT max(ts) AS latest,count(*) AS n,sum(ts) AS total FROM wa_pllato_inbox_handled'),
  ];
  const results=await Promise.all(statements.map(statement=>statement.first()));
  return JSON.stringify(results);
}
