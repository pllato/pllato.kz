import { PLLATO_TECH_INSTANCE } from './wa-channel-policy.js';

const LINE = 'binotel-1918';
const PIPELINE = 'pipeline_r22lrm';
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
    db.prepare('CREATE INDEX IF NOT EXISTS wa_inbox_calls_phone_ts ON wa_inbox_calls(phone,ts DESC)'),
    db.prepare('CREATE TABLE IF NOT EXISTS wa_pllato_inbox_handled (phone TEXT PRIMARY KEY, ts INTEGER NOT NULL)'),
  ]);
}

export async function communicationList(db, query, filter = 'all', page = 0) {
  const offset = Math.max(0,Math.min(1000000,parseInt(page,10)||0))*200;
  const q = String(query || '').trim().slice(0,100).toLowerCase();
  const titleCase=q.replace(/(^|\s)\S/g,c=>c.toUpperCase());
  // These are local persisted events. No polling of either WhatsApp provider.
  const {results} = await db.prepare(`WITH events AS (
    SELECT phone,ts,substr(text,1,180) AS preview,direction,'message' AS kind,'WhatsApp · 0317' AS channel,
      coalesce(d.status,'') AS status FROM wa_meta_inbox_messages m LEFT JOIN wa_meta_inbox_delivery d ON d.id=m.id
    UNION ALL SELECT phone,ts,'Звонок WhatsApp','in','call','WhatsApp · 0317',CASE WHEN phase='ringing' AND ts<unixepoch('now')*1000-120000 THEN 'unresolved' ELSE phase END FROM wa_inbox_calls
    UNION ALL SELECT ${canonical('phone')},last_message_at,substr(last_message_text,1,180),
      CASE WHEN last_message_from='me' THEN 'out' ELSE 'in' END,'message','WhatsApp · архив',
      CASE WHEN last_message_text LIKE '%Сообщение не синхронизировано%' THEN 'unsynced' ELSE '' END
      FROM wa_chats WHERE instance_id=? AND is_group=0 AND last_message_at IS NOT NULL
    UNION ALL SELECT ${canonical('l.phone')},unixepoch(l.started_at)*1000,'Звонок',l.direction,'call','IP-телефония',${callStatus('l')}
      FROM call_log l WHERE ${callScope('l')}
  ), latest AS (
    SELECT *,row_number() OVER(PARTITION BY phone ORDER BY ts DESC,kind,channel,preview) AS rn FROM events
    WHERE phone!='' AND ts IS NOT NULL
  ), activity AS (
    SELECT phone,max(CASE WHEN kind='message' AND direction='in' AND status!='unsynced' THEN ts ELSE 0 END) AS incoming,
      max(CASE WHEN kind='message' AND direction='out' AND status NOT IN ('failed','unsynced') THEN ts ELSE 0 END) AS outgoing,
      max(CASE WHEN kind='call' AND direction='in' AND status IN ${MISSED} THEN ts ELSE 0 END) AS missed,
      max(CASE WHEN kind='call' AND status='connected' THEN ts ELSE 0 END) AS connected
    FROM latest GROUP BY phone
  ), names AS (
    SELECT ${canonical("CASE WHEN json_valid(c.phones) THEN coalesce(json_extract(c.phones,'$[0].value'),json_extract(c.phones,'$[0].VALUE'),json_extract(c.phones,'$[0]')) END")} AS phone,
      trim(coalesce(c.name,'')||' '||coalesce(c.last_name,'')) AS name,d.id AS deal_id,
      row_number() OVER(PARTITION BY ${canonical("CASE WHEN json_valid(c.phones) THEN coalesce(json_extract(c.phones,'$[0].value'),json_extract(c.phones,'$[0].VALUE'),json_extract(c.phones,'$[0]')) END")} ORDER BY d.closed ASC,d.bitrix_date_create DESC) AS rn
    FROM deals d JOIN contacts c ON c.id=d.contact_id WHERE d.pipeline_id=? AND d.archived=0
  ), conversations AS (SELECT l.phone,l.ts,l.preview,l.direction,l.kind,l.channel,l.status,n.name,n.deal_id,
      a.incoming,a.outgoing,a.missed,a.connected,coalesce(h.ts,0) AS handled,
      a.incoming>max(a.outgoing,coalesce(h.ts,0)) AS unanswered,
      a.missed>max(a.connected,a.outgoing,coalesce(h.ts,0)) AS missedPending,
      l.status='failed' AND l.ts>coalesce(h.ts,0) AS failedPending
    FROM latest l JOIN activity a ON a.phone=l.phone LEFT JOIN names n ON n.phone=l.phone AND n.rn=1
    LEFT JOIN wa_pllato_inbox_handled h ON h.phone=l.phone WHERE l.rn=1
    AND (?='' OR instr(lower(coalesce(n.name,'')),?)>0 OR instr(coalesce(n.name,''),?)>0 OR instr(coalesce(n.name,''),?)>0 OR instr(l.phone,?)>0)
  ) SELECT *,count(*) OVER() AS total, sum(CASE WHEN unanswered OR missedPending OR failedPending THEN 1 ELSE 0 END) OVER() AS attention
    FROM conversations WHERE length(phone) BETWEEN 7 AND 15 AND substr(phone,1,1) BETWEEN '1' AND '9'
      AND phone NOT GLOB '*[^0-9]*' AND (?='all' OR (?='unanswered' AND unanswered) OR (?='missedPending' AND missedPending) OR (?='failed' AND failedPending))
    ORDER BY ts DESC,phone LIMIT 200 OFFSET ?`).bind(PLLATO_TECH_INSTANCE,LINE,PIPELINE,q,q,titleCase,q.toUpperCase(),normalize(q)||q,filter,filter,filter,filter,offset).all();
  return {items:results.map(({total,attention,...r})=>({...r,unanswered:!!r.unanswered,missedPending:!!r.missedPending,failedPending:!!r.failedPending})),
    total:results[0]?.total||0,attention:results[0]?.attention||0};
}

export async function communicationThread(db, phone, before, beforeId) {
  const variants=[phone]; if (/^7\d{10}$/.test(phone)) variants.push('8'+phone.slice(1));
  const bound=Number(before)||Number.MAX_SAFE_INTEGER;
  const cursorId=String(beforeId||'').slice(0,400);
  const inclusive=cursorId?bound+1:bound;
  const {results}=await db.prepare(`WITH events AS (
    SELECT 'meta:'||m.id AS id,m.ts,m.direction,m.text,'message' AS kind,'WhatsApp · 0317' AS channel,
      d.status,a.author,NULL AS duration,NULL AS recording,NULL AS media,NULL AS media_kind
    FROM wa_meta_inbox_messages m LEFT JOIN wa_meta_inbox_delivery d ON d.id=m.id
      LEFT JOIN wa_meta_inbox_authors a ON a.id=m.id WHERE m.phone=? AND m.ts<?
    UNION ALL SELECT 'wa-call:'||id,ts,'in','Звонок WhatsApp','call','WhatsApp · 0317',CASE WHEN phase='ringing' AND ts<unixepoch('now')*1000-120000 THEN 'unresolved' ELSE phase END,NULL,NULL,NULL,NULL,NULL
      FROM wa_inbox_calls WHERE phone=? AND ts<?
    UNION ALL SELECT 'green:'||m.id,m.ts,m.direction,coalesce(m.text,m.caption,''),'message','WhatsApp · архив',NULL,
      m.sender_name,NULL,NULL,m.media_url,m.media_kind FROM wa_chats w JOIN wa_messages m ON m.chat_id=w.id
      WHERE w.instance_id=? AND w.is_group=0 AND w.phone IN (SELECT value FROM json_each(?)) AND m.ts<?
    UNION ALL SELECT 'sip:'||l.id,unixepoch(l.started_at)*1000,l.direction,'Звонок','call','IP-телефония',${callStatus('l')},
      nullif(trim(coalesce(u.name,'')||' '||coalesce(u.last_name,'')),''),l.duration_sec,l.recording_url,NULL,NULL
      FROM call_log l LEFT JOIN users u ON u.uid=l.caller_uid WHERE ${callScope('l')}
      AND ${canonical('l.phone')}=? AND l.started_at < ?
  ) SELECT * FROM events WHERE ts IS NOT NULL AND (ts<? OR (ts=? AND id<?)) ORDER BY ts DESC,id DESC LIMIT 201`)
    .bind(phone,inclusive,phone,inclusive,PLLATO_TECH_INSTANCE,JSON.stringify(variants),inclusive,LINE,phone,new Date(Math.min(inclusive,253402300799999)).toISOString(),bound,bound,cursorId).all();
  return {items:results.slice(0,200).reverse(),hasMore:results.length>200};
}
