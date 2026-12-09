import { PLLATO_TECH_INSTANCE } from './wa-channel-policy.js';

const PLLATO_OPERATOR_EMAIL = 'gabelirina@gmail.com';
const PLLATO_OPERATOR_UID = 'qz6eeXlfmdMPAdlohRhRgFMetHM2';
export const PLLATO_GREEN_CHANNEL = 'wa_' + PLLATO_TECH_INSTANCE;

export function pllatoOnlyWhatsApp(identity) {
  return String(identity?.email || '').trim().toLowerCase() === PLLATO_OPERATOR_EMAIL
    || [identity?.uid, identity?.sub, identity?.user_id, identity?.canonicalUid].includes(PLLATO_OPERATOR_UID);
}

export function waInstanceAllowed(identity, instanceId) {
  return !pllatoOnlyWhatsApp(identity) || String(instanceId) === PLLATO_TECH_INSTANCE;
}

export function waChatAllowed(identity, chatId) {
  return !pllatoOnlyWhatsApp(identity) || String(chatId || '').startsWith('wa:' + PLLATO_TECH_INSTANCE + ':');
}

export function scopedGreenRecipient(identity, body) {
  if (!pllatoOnlyWhatsApp(identity)) return body;
  if ((body.channelId && body.channelId !== PLLATO_GREEN_CHANNEL)
    || (body.instanceId && !waInstanceAllowed(identity, body.instanceId))
    || (String(body.chatId || '').startsWith('wa:') && !waChatAllowed(identity, body.chatId))) return null;
  return { ...body, channelId: PLLATO_GREEN_CHANNEL };
}

export function waInstanceFilter(identity, column) {
  // Column names are supplied exclusively by the SQL callers.
  return pllatoOnlyWhatsApp(identity)
    ? { sql: ' AND ' + column + ' = ?', params: [PLLATO_TECH_INSTANCE] }
    : { sql: '', params: [] };
}
