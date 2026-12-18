export const PLLATO_START_PIPELINE = 'pipeline_r22lrm';
export const PLLATO_WABA_LABEL = 'WhatsApp · 0317';
export const PLLATO_WABA_EMPTY = 'Истории пока нет. Чтобы начать переписку, выберите шаблон.';
export const PLLATO_WA_LEGACY_INSTANCE = '770022696546';

export async function requestDealWaba(base, token, dealId, payload, readRoute = 'messages') {
  const route = payload ? 'send' : readRoute;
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

export async function openDealTemplates(pane, base, getToken, refresh) {
  const state = pane._waState;
  if (!state?.waba || state.sending || pane.querySelector('dialog[data-templates]')) return;
  const dialog = document.createElement('dialog');
  dialog.dataset.templates = '';
  const emoji = pane.querySelector('.dw-emojis');
  if (emoji) {
    emoji.hidden = true;
    pane.querySelector('[title="Выбрать смайлик"]')?.setAttribute('aria-expanded', 'false');
  }
  dialog.setAttribute('aria-labelledby', 'wt-heading');
  dialog.innerHTML = `
    <div class="wt-head">
      <div><strong id="wt-heading">Шаблоны WhatsApp</strong>
        <div class="wt-phone">От 0317 → +<span></span></div></div>
      <button type="button" class="wt-close" aria-label="Закрыть">×</button>
    </div>
    <div data-list role="radiogroup" aria-label="Выберите сообщение"></div>
    <div class="wt-foot">
      <p role="status">Проверяем доступность в Meta…</p>
      <div class="wt-actions">
        <button type="button">Отмена</button>
        <button type="button" class="wt-send" disabled>Отправить</button>
      </div>
    </div>`;
  const [close, cancel, send] = dialog.querySelectorAll('button');
  const status = dialog.querySelector('[role=status]');
  const list = dialog.querySelector('[data-list]');
  dialog.querySelector('span').textContent = String(state.phone).replace(/^(7)(\d{3})(\d{3})(\d{2})(\d{2})$/, '$1 $2 $3 $4 $5');
  let choice, busy = false;
  close.onclick = cancel.onclick = () => dialog.close();
  dialog.oncancel = event => { if (busy) event.preventDefault(); };
  dialog.onclose = () => dialog.remove();
  pane.append(dialog);
  dialog.showModal();
  try {
    const { templates } = await requestDealWaba(base, await getToken(), state.dealId, null, 'templates');
    status.textContent = templates.length ? 'Маркетинг · Отправляйте только с согласия клиента.' : 'Нет доступных шаблонов.';
    for (const item of templates) {
      const label = document.createElement('label');
      label.innerHTML = '<input type="radio" name="wa-template"> <b></b><div></div>';
      const radio = label.querySelector('input');
      radio.disabled = !item.approved;
      const note = item.status === 'PENDING' ? 'На проверке' : 'Недоступен';
      label.querySelector('b').textContent = item.label + (item.approved ? '' : ' · ' + note);
      label.querySelector('div').textContent = item.text || '';
      radio.onchange = () => { choice = item; send.disabled = false; };
      list.append(label);
    }
  } catch (error) {
    status.textContent = error.message;
  }
  send.onclick = async () => {
    if (!choice || busy || state !== pane._waState || !pane.isConnected) return;
    busy = true;
    send.disabled = close.disabled = cancel.disabled = true;
    list.inert = true;
    status.textContent = 'Отправляем…';
    try {
      await requestDealWaba(base, await getToken(), state.dealId,
        { phone: state.phone, template: choice.name, text: choice.text });
    } catch (error) {
      status.textContent = error.message;
      busy = close.disabled = cancel.disabled = false;
      cancel.textContent = 'Закрыть';
      send.hidden = true;
      return;
    }
    dialog.close();
    if (pane.isConnected && pane._waState === state) await refresh();
  };
}
