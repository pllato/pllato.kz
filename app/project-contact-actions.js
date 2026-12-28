export function normalizeProjectPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '').replace(/^8(\d{10})$/, '7$1');
  return /^[1-9]\d{6,14}$/.test(digits) ? digits : '';
}

export function projectContactActions({ getToken, crmBase }) {
  const popup = document.createElement('div');
  popup.id = 'project-contact-actions';
  popup.className = 'pc-phone-menu';
  popup.setAttribute('popover', 'auto');
  popup.setAttribute('role', 'group');
  popup.setAttribute('aria-label', 'Действия с номером');
  popup.innerHTML = `<a class="pc-phone-action" target="_blank" rel="noopener">WhatsApp <span aria-hidden="true">↗</span></a>
    <button class="pc-phone-action" type="button">Позвонить через IP-телефонию</button>
    <button class="pc-phone-action" type="button">Скопировать номер</button>
    <div class="pc-phone-status" role="status" hidden></div>`;
  document.body.append(popup);
  const [whatsapp, call, copy, status] = popup.children;
  let anchor = null;
  let sipClient;
  let calling = false;

  function report(message) {
    status.hidden = !message;
    status.textContent = message;
    if (popup.matches(':popover-open')) position();
  }

  function position() {
    if (!anchor?.getClientRects().length) return popup.hidePopover();
    const rect = anchor.getBoundingClientRect();
    const width = popup.offsetWidth, height = popup.offsetHeight;
    const left = Math.max(8, Math.min(rect.left, document.documentElement.clientWidth - width - 8));
    const top = rect.bottom + height + 14 <= window.innerHeight
      ? rect.bottom + 6 : Math.max(8, rect.top - height - 6);
    popup.style.left = left + 'px';
    popup.style.top = top + 'px';
  }

  popup.addEventListener('beforetoggle', event => {
    if (event.newState === 'closed') anchor?.setAttribute('aria-expanded', 'false');
  });
  popup.addEventListener('keydown', event => {
    if (event.key === 'Escape') anchor?.focus({preventScroll:true});
  });
  window.addEventListener('resize', () => { if (popup.matches(':popover-open')) position(); });
  document.addEventListener('scroll', () => { if (popup.matches(':popover-open')) position(); }, {passive:true,capture:true});
  function client() {
    sipClient ||= import(crmBase + '/sip-client.js?v=20261221-3').then(({ createSipClient }) => createSipClient({
      tokenEndpoint: crmBase + '/api/sip/token',
      callEventEndpoint: crmBase + '/api/call/event',
      callLogEndpoint: crmBase + '/api/call/log',
      getAuthToken: async () => 'Bearer ' + await getToken(),
      autoConnect: false,
      showBottomBar: false,
    })).catch(error => { sipClient = null; throw error; });
    return sipClient;
  }

  return function phoneButton(contact) {
    const phone = normalizeProjectPhone(contact.phone);
    if (!phone) return document.createTextNode(contact.phone);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pc-phone-button';
    button.textContent = '+' + phone;
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', popup.id);
    button.onclick = () => {
      if (popup.matches(':popover-open')) {
        const same = anchor === button;
        popup.hidePopover();
        if (same) return;
      }
      anchor = button;
      whatsapp.href = '/team.html?page=chats#wa/' + phone;
      call.disabled = calling;
      call.onclick = async () => {
        if (calling) return;
        calling = call.disabled = true;
        report('Подключаю телефонию…');
        try {
          await (await client()).call(phone, {contactId:contact.contactId,dealId:contact.dealId,contactName:contact.name});
          if (popup.matches(':popover-open')) popup.hidePopover();
        } catch (error) {
          if (anchor === button && popup.matches(':popover-open')) report(error?.message || 'Не удалось начать звонок');
          else alert('Не удалось начать звонок. ' + (error?.message || ''));
        } finally {
          calling = call.disabled = false;
        }
      };
      copy.onclick = async () => {
        try { await navigator.clipboard.writeText('+' + phone); }
        catch { if (anchor === button) report('Не удалось скопировать номер'); return; }
        if (anchor === button) report('Номер скопирован');
      };
      report('');
      popup.showPopover();
      button.setAttribute('aria-expanded', 'true');
      position();
      whatsapp.focus({preventScroll:true});
    };
    return button;
  };
}
