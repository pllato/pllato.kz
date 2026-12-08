// Номер Pllato с приёмом лидов только по новым входящим после подключения.
export const PLLATO_TECH_INSTANCE = '770022696546';
const ADMINS = Object.freeze([
  Object.freeze({chatId:'77011239999@c.us',label:'Платон'}),
]);
export function requiredGroupAdmins(channel) {
  return String(channel?.id_instance) === PLLATO_TECH_INSTANCE ? ADMINS : [];
}
export function channelCreatesLeads(channel) {
  return !!channel?.default_pipeline_id && String(channel.id_instance) !== PLLATO_TECH_INSTANCE;
}

// The reconnection was confirmed in CRM during this minute (Almaty).
export const PLLATO_LEADS_FROM = Date.parse('2026-12-08T16:44:00+05:00');

export function waInboundCanCreateLead(channel,event,now=Date.now()) {
  if(!channel?.default_pipeline_id||event?.direction!=='in'||event.isGroup)return false;
  if(String(channel.id_instance)!==PLLATO_TECH_INSTANCE)return true;
  return typeof event.waMessageId==='string'&&event.waMessageId.length>0
    && /^\d{10,15}@c\.us$/.test(event.chatId||'')
    && Number.isSafeInteger(event.sentAt)&&event.sentAt>=PLLATO_LEADS_FROM
    && event.sentAt<=now+5*60*1000;
}

// Исключение для групп технического номера, включая сотрудника из правила или ответственного.
export function groupParticipantAllowed(channel,chatId) {
  if(String(channel?.id_instance)!==PLLATO_TECH_INSTANCE)return true;
  let phone=String(chatId||'').split('@')[0].replace(/\D/g,'').replace(/^8(\d{10})$/,'7$1');
  if(phone.length===10)phone='7'+phone;
  return phone!=='77064261516';
}
