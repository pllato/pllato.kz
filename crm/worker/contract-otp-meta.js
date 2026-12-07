const TEMPLATE_NAME = 'pllato_contract_code';
const TEMPLATE_LANGUAGE = 'ru';

export async function sendMetaContractOtp(env, phone, code, fetcher = fetch) {
  const phoneId = String(env.CONTRACT_OTP_META_PHONE_ID || '').trim();
  const accessToken = String(env.CONTRACT_OTP_META_ACCESS_TOKEN || '').trim();
  if (!/^\d+$/.test(phoneId) || !accessToken) {
    throw new Error('Канал кодов Meta не настроен');
  }

  const parameters = [{type: 'text', text: code}];
  const response = await fetcher(`https://graph.facebook.com/v27.0/${phoneId}/messages`, {
    method: 'POST',
    headers: {Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json'},
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: phone,
      type: 'template',
      template: {
        name: TEMPLATE_NAME,
        language: {code: TEMPLATE_LANGUAGE},
        components: [
          {type: 'body', parameters},
          {type: 'button', sub_type: 'url', index: '0', parameters},
        ],
      },
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error('Meta не приняла код подтверждения');
  const data = await response.json();
  const messageId = data?.messages?.[0]?.id;
  if (typeof messageId !== 'string' || !messageId) throw new Error('Meta не вернула ID сообщения');
  return messageId;
}
