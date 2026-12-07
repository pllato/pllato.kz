const STATUS = { sent: 'Отправлено', delivered: 'Доставлено', read: 'Прочитано', failed: 'Не доставлено' };
const dateFormat = new Intl.DateTimeFormat('ru', {
  dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Almaty',
});

export function openMetaInbox({ baseUrl, getToken }) {
  const existing = document.getElementById('wa-meta-inbox');
  if (existing) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'wa-meta-inbox';
  dialog.setAttribute('aria-labelledby', 'wa-meta-inbox-title');
  dialog.style.cssText = 'width:min(850px,94vw);max-height:90dvh;padding:20px;border:1px solid var(--b1);border-radius:12px;background:var(--bg2);color:var(--t1)';
  dialog.innerHTML = `
    <header style="display:flex;justify-content:space-between;align-items:center;gap:12px">
      <h2 id="wa-meta-inbox-title" style="margin:0;font-size:18px">WhatsApp · +7 707 332‑03‑17</h2>
      <button type="button" class="btn btn-sm" data-close aria-label="Закрыть">×</button>
    </header>
    <p data-notice role="status" style="min-height:1.4em;margin:8px 0"></p>
    <label>Переписка <select data-chats aria-label="Номер собеседника"></select></label>
    <button type="button" class="btn btn-sm" data-refresh>Обновить</button>
    <div data-messages role="log" aria-label="Сообщения" style="height:min(48dvh,440px);overflow:auto;margin:12px 0;padding:8px;border:1px solid var(--b1);border-radius:8px"></div>
    <form data-send style="display:flex;gap:8px;align-items:end">
      <textarea rows="2" required maxlength="4096" name="text" aria-label="Сообщение" placeholder="Сообщение" style="flex:1;min-width:0;resize:vertical"></textarea>
      <button class="btn btn-sm btn-primary" disabled>Отправить</button>
    </form>`;
  document.body.append(dialog);
  dialog.showModal();

  const find = selector => dialog.querySelector(selector);
  const notice = find('[data-notice]');
  const chats = find('[data-chats]');
  const messages = find('[data-messages]');
  const form = find('[data-send]');
  const send = form.querySelector('button');
  let rendered = '';
  let busy = false;
  let loading = false;

  async function api(path, body) {
    const response = await fetch(`${baseUrl}/api/wa/meta-inbox/${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${await getToken()}`, 'Content-Type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Не удалось загрузить WhatsApp.');
    return result;
  }

  async function refresh() {
    if (loading || busy || !dialog.open || document.hidden) return;
    loading = true;
    try {
      const { items } = await api('chats');
      if (!dialog.open) return;
      const selected = chats.value;
      chats.replaceChildren(...items.map(chat => new Option(`+${chat.phone}`, chat.phone)));
      if (items.some(chat => chat.phone === selected)) chats.value = selected;
      send.disabled = !chats.value;
      if (!chats.value) {
        messages.textContent = 'Переписка появится после первого сообщения клиента на этот номер.';
        return;
      }
      const phone = chats.value;
      const thread = await api(`messages?phone=${encodeURIComponent(phone)}`);
      if (phone !== chats.value || !dialog.open) return;
      const signature = JSON.stringify([phone, thread.items]);
      if (rendered === signature) return;
      const nearEnd = rendered === '' || messages.scrollHeight - messages.scrollTop - messages.clientHeight < 80;
      rendered = signature;
      const rows = thread.items.map(item => {
        const article = document.createElement('article');
        article.style.cssText = 'width:fit-content;max-width:88%;margin:6px 0;padding:6px 10px;border-radius:8px;background:var(--bg3)';
        if (item.direction === 'out') {
          article.style.marginLeft = 'auto';
          article.style.background = 'var(--acbg)';
        }
        const text = document.createElement('div');
        text.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere';
        text.textContent = item.text;
        const meta = document.createElement('small');
        meta.textContent = [dateFormat.format(item.ts), STATUS[item.status]].filter(Boolean).join(' · ');
        article.append(text, meta);
        return article;
      });
      messages.replaceChildren(...rows);
      if (nearEnd) messages.scrollTop = messages.scrollHeight;
    } catch (error) {
      notice.textContent = error.message;
    } finally {
      loading = false;
    }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || !chats.value) return;
    busy = true;
    send.disabled = true;
    chats.disabled = true;
    try {
      await api('send', { phone: chats.value, text: form.elements.text.value });
      form.reset();
      notice.textContent = 'Сообщение принято Meta.';
    } catch (error) {
      notice.textContent = error.message;
    } finally {
      busy = false;
      chats.disabled = false;
      send.disabled = !chats.value;
      await refresh();
    }
  });
  chats.addEventListener('change', () => {
    form.reset();
    rendered = '';
    messages.replaceChildren();
    void refresh();
  });
  find('[data-close]').addEventListener('click', () => dialog.close());
  find('[data-refresh]').addEventListener('click', () => { notice.textContent = ''; void refresh(); });
  const timer = setInterval(refresh, 8000);
  dialog.addEventListener('close', () => { clearInterval(timer); dialog.remove(); }, { once: true });
  void refresh();
}
