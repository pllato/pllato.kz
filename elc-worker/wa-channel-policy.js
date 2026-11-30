// Отдельный технический номер Pllato: переписка и группы без входящих лидов.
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

// Исключение для групп технического номера, включая сотрудника из правила или ответственного.
export function groupParticipantAllowed(channel,chatId) {
  if(String(channel?.id_instance)!==PLLATO_TECH_INSTANCE)return true;
  let phone=String(chatId||'').split('@')[0].replace(/\D/g,'').replace(/^8(\d{10})$/,'7$1');
  if(phone.length===10)phone='7'+phone;
  return phone!=='77064261516';
}
