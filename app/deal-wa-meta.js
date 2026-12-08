export const PLLATO_START_PIPELINE = 'pipeline_r22lrm';
export const PLLATO_WABA_LABEL = 'WhatsApp · 0317';
export const PLLATO_WABA_EMPTY = 'Истории пока нет. Для начала переписки попросите клиента написать на +7 707 332-03-17.';
export const PLLATO_WA_LEGACY_INSTANCE = '770022696546';

export async function requestDealWaba(base, token, dealId, payload) {
  const route = payload ? 'send' : 'messages';
  const headers = { Authorization: `Bearer ${token}` };
  const init = payload
    ? { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }
    : { headers };
  const response = await fetch(`${base}/api/wa/meta-deal/${encodeURIComponent(dealId)}/${route}`, init);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
  return data;
}

export function wabaDeliveryLabel(status) {
  return ({
    sent: 'Отправлено',
    delivered: 'Доставлено',
    read: 'Прочитано',
    failed: 'Ошибка доставки',
  })[status] || 'Ожидает подтверждения';
}
