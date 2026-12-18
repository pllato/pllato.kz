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
  dialog.style.cssText = 'width:min(440px,90vw);box-sizing:border-box;padding:20px;border:0;border-radius:16px;box-shadow:0 12px 64px #0004;color:var(--t1,#17202a);background:var(--card,#fff)';
  dialog.innerHTML = `
    <strong>Шаблоны WhatsApp · 0317</strong>
    <p style="font-size:13px;margin:6px 0 16px">Получатель +<span></span></p>
    <div data-list></div>
    <p role="status" style="font-size:13px">Проверяем доступность в Meta…</p>
    <div style="display:flex;justify-content:flex-end;gap:8px">
      <button type="button" class="tbtn">Отмена</button>
      <button type="button" class="tbtn" disabled>Отправить шаблон</button>
    </div>`;
  const [cancel, send] = dialog.querySelectorAll('button');
  const status = dialog.querySelector('[role=status]');
  const list = dialog.querySelector('[data-list]');
  dialog.querySelector('span').textContent = state.phone;
  let choice, busy = false;
  cancel.onclick = () => dialog.close();
  dialog.oncancel = event => { if (busy) event.preventDefault(); };
  dialog.onclose = () => dialog.remove();
  pane.append(dialog);
  dialog.showModal();
  try {
    const { templates } = await requestDealWaba(base, await getToken(), state.dealId, null, 'templates');
    status.textContent = 'Маркетинг · Отправляйте только с согласия клиента.';
    for (const item of templates) {
      const label = document.createElement('label');
      label.style.cssText = 'display:block;border:1px solid #9996;border-radius:10px;padding:12px;margin-bottom:10px;font-size:14px;line-height:1.5';
      label.innerHTML = '<input type="radio" name="wa-template"> <b></b><div></div>';
      const radio = label.querySelector('input');
      radio.disabled = !item.approved;
      const note = item.status === 'PENDING' ? 'На проверке' : 'Недоступен';
      label.querySelector('b').textContent = item.label + (item.approved ? '' : ' · ' + note);
      label.querySelector('div').textContent = item.text || '';
      label.style.cursor = item.approved ? 'pointer' : 'default';
      radio.onchange = () => { choice = item; send.disabled = false; };
      list.append(label);
    }
  } catch (error) {
    status.textContent = error.message;
  }
  send.onclick = async () => {
    if (!choice || busy || state !== pane._waState || !pane.isConnected) return;
    busy = true;
    send.disabled = cancel.disabled = true;
    list.inert = true;
    status.textContent = 'Отправляем…';
    try {
      await requestDealWaba(base, await getToken(), state.dealId,
        { phone: state.phone, template: choice.name, text: choice.text });
    } catch (error) {
      status.textContent = error.message;
      busy = cancel.disabled = false;
      cancel.textContent = 'Закрыть';
      return;
    }
    dialog.close();
    if (pane.isConnected && pane._waState === state) await refresh();
  };
}
