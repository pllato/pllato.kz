import { GreenSendUnknown } from '../../elc-worker/wa-green-send.js';

export const CONTRACT_NOTICE_PHONE = '77011239999';
const TEMPLATE = 'pllato_contract_signed';
const LINK = 'https://pllato.kz/contracts.html';
const BUSINESS_ACCOUNTS = {'1456458850891178':'4476428785970438','1464941916696853':'2126758854867530'};

// An outbox populated in the same transaction as a signature, for every signing method.
export async function ensureContractNoticeSchema(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS contract_sign_notices (
      signer_id TEXT PRIMARY KEY, contract_id TEXT NOT NULL, title TEXT NOT NULL,
      signer_name TEXT NOT NULL, signed_at INTEGER NOT NULL,
      state TEXT NOT NULL DEFAULT 'pending', attempts INTEGER NOT NULL DEFAULT 0,
      next_at INTEGER NOT NULL DEFAULT 0, provider_id TEXT, last_error TEXT)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS contract_notice_template_setup (id INTEGER PRIMARY KEY, state TEXT NOT NULL, next_at INTEGER NOT NULL, last_error TEXT)`),
    ...['INSERT','UPDATE OF status'].map(event=>db.prepare(`CREATE TRIGGER IF NOT EXISTS contract_notice_${event==='INSERT'?'insert':'update'}
      AFTER ${event} ON contract_signers
      WHEN NEW.status='signed' ${event==='INSERT'?'':"AND OLD.status!='signed'"}
      BEGIN
        INSERT OR IGNORE INTO contract_sign_notices (signer_id,contract_id,title,signer_name,signed_at)
        SELECT NEW.id,NEW.contract_id,c.title,COALESCE(CASE WHEN NEW.role='owner' THEN NULLIF(NEW.signer_cn,'') END,NULLIF(NEW.full_name,''),NULLIF(NEW.signer_cn,''),'Подписант'),NEW.signed_at
        FROM contracts c WHERE c.id=NEW.contract_id;
      END`)),
  ]);
}
const clean = value => String(value||'').replace(/\s+/g,' ').trim().slice(0,200)||'—';
function noticeParts(row) {
  return [clean(row.title),clean(row.signer_name),new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Almaty',dateStyle:'short',timeStyle:'short'}).format(row.signed_at)];
}
export function contractNoticeText(row) {
  const [title,name,date]=noticeParts(row);
  return `Pllato: договор подписан.\nДоговор: ${title}\nПодписант: ${name}\nВремя: ${date} (Алматы)\nРеестр договоров: ${LINK}`;
}
async function graph(path,token,body,fetcher) {
  const response=await fetcher('https://graph.facebook.com/v27.0/'+path,{
    method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    ...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(20000),
  });
  const data=await response.json().catch(()=>null);
  return {response,data};
}
async function checkTemplate(env,phoneId,token,fetcher) {
  const waba=String(env.CONTRACT_NOTICE_META_WABA_ID||BUSINESS_ACCOUNTS[phoneId]||'');
  if(!/^\d+$/.test(waba))return;
  const {response,data}=await graph(`${waba}/message_templates?name=${TEMPLATE}&fields=name,status,language`,token,null,fetcher);
  if(!response.ok) throw new Error('Нет доступа к проверке шаблонов WhatsApp');
  const existing=data?.data?.find(x=>x.name===TEMPLATE&&x.language==='ru');
  if(existing?.status==='APPROVED')return;
  if(existing)throw new Error('Шаблон WhatsApp ожидает одобрения или отклонён');
  const result=await graph(`${waba}/message_templates`,token,{
    name:TEMPLATE,language:'ru',category:'UTILITY',components:[{type:'BODY',
      text:`Pllato: договор успешно подписан.\nДоговор: {{1}}\nПодписант: {{2}}\nВремя: {{3}} (Алматы).\nРеестр: ${LINK}`,
      example:{body_text:[['Договор тестовый','Иван Иванов','21.12.2026, 10:00']]},
    }],
  },fetcher);
  if(!result.response.ok)throw new Error('Не удалось зарегистрировать шаблон WhatsApp');
  throw new Error('Шаблон WhatsApp отправлен на одобрение');
}
// Create or check the utility template before the first signature. Check at most hourly while pending.
export async function prepareContractNoticeTemplate(env,db,now=Date.now(),fetcher=fetch) {
  const phoneId=String(env.CONTRACT_OTP_META_PHONE_ID||'').trim(),token=String(env.CONTRACT_OTP_META_ACCESS_TOKEN||'').trim();
  if(!token||!/^\d+$/.test(phoneId))return;
  const waba=env.CONTRACT_NOTICE_META_WABA_ID||BUSINESS_ACCOUNTS[phoneId];
  if(!waba)return;
  const claim=await db.prepare(`INSERT INTO contract_notice_template_setup VALUES (1,'checking',?,NULL)
    ON CONFLICT(id) DO UPDATE SET state='checking',next_at=excluded.next_at
    WHERE state!='approved' AND next_at<=? RETURNING id`).bind(now+3600000,now).first();
  if(!claim)return;
  try {
    await checkTemplate(env,phoneId,token,fetcher);
    await db.prepare(`UPDATE contract_notice_template_setup SET state='approved',last_error=NULL WHERE id=1`).run();
  } catch(error) {
    await db.prepare(`UPDATE contract_notice_template_setup SET state='pending',last_error=? WHERE id=1`).bind(String(error.message||'Ошибка проверки шаблона').slice(0,200)).run();
  }
}
export async function sendMetaContractNotice(env,row,fetcher=fetch) {
  const phoneId=String(env.CONTRACT_OTP_META_PHONE_ID||'').trim(),token=String(env.CONTRACT_OTP_META_ACCESS_TOKEN||'').trim();
  if(!/^\d+$/.test(phoneId)||!token)throw new Error('Канал уведомлений WhatsApp не настроен');
  let result;
  try { result=await graph(`${phoneId}/messages`,token,{
    messaging_product:'whatsapp',recipient_type:'individual',to:CONTRACT_NOTICE_PHONE,type:'template',
    template:{name:TEMPLATE,language:{code:'ru'},components:[{type:'body',parameters:noticeParts(row).map(text=>({type:'text',text}))}]},
  },fetcher); } catch { throw new GreenSendUnknown(); }
  if(result.response.status>=500||result.response.ok&&!result.data?.messages?.[0]?.id)throw new GreenSendUnknown();
  if(!result.response.ok)throw new Error('Meta отклонила уведомление: '+String(result.data?.error?.code||result.response.status));
  return result.data.messages[0].id;
}
export async function drainContractNotices(db,send,now=Date.now()) {
  const {results=[]}=await db.prepare(`SELECT signer_id FROM contract_sign_notices WHERE state='pending' AND next_at<=? ORDER BY signed_at LIMIT 10`).bind(now).all();
  for(const item of results) {
    const row=await db.prepare(`UPDATE contract_sign_notices SET state='sending',attempts=attempts+1,next_at=? WHERE signer_id=? AND state='pending' AND next_at<=? RETURNING *`).bind(now+600000,item.signer_id,now).first();
    if(!row)continue;
    try {
      const providerId=await send(row);
      await db.prepare(`UPDATE contract_sign_notices SET state='accepted',provider_id=?,last_error=NULL WHERE signer_id=? AND state='sending'`).bind(providerId,row.signer_id).run();
    } catch(error) {
      const unknown=error instanceof GreenSendUnknown;
      const next=now+Math.min(3600000,300000*2**Math.min(row.attempts-1,4));
      await db.prepare(`UPDATE contract_sign_notices SET state=?,last_error=?,next_at=? WHERE signer_id=? AND state='sending'`).bind(unknown?'uncertain':'pending',unknown?'Неизвестен результат отправки':String(error.message||'Ошибка канала').slice(0,200),next,row.signer_id).run();
    }
  }
  // A terminated request may have reached the provider. Preserve it for review rather than duplicate it.
  await db.prepare(`UPDATE contract_sign_notices SET state='uncertain',last_error='Отправка была прервана' WHERE state='sending' AND next_at<?`).bind(now).run();
}
