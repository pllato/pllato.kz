const dayMs = 86400000;
const almaty = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Almaty', year:'numeric', month:'2-digit', day:'2-digit'});
const shortDate = new Intl.DateTimeFormat('ru-RU', {timeZone:'UTC', day:'numeric', month:'short'});
const fullDate = new Intl.DateTimeFormat('ru-RU', {timeZone:'UTC', day:'numeric', month:'short', year:'numeric'});
const dealDate = new Intl.DateTimeFormat('ru-RU', {timeZone:'Asia/Almaty', dateStyle:'medium', timeStyle:'short'});
const displayDate = date => shortDate.format(new Date(date + 'T00:00:00Z'));
const escape = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const daysPerPage = 14;

export function createArrivalsReport({load, openItem, stageName}) {
  const dialog = document.createElement('dialog');
  dialog.className = 'arrivals-report';
  dialog.setAttribute('aria-label','Поступления заявок ELC Astana');
  dialog.innerHTML = `
    <header class="arrivals-head"><h2>Поступления заявок</h2><button type="button" data-close aria-label="Закрыть отчёт">Закрыть</button></header>
    <form class="arrivals-filter">
      <label>С <input type="date" name="from" required></label>
      <label>По <input type="date" name="to" required></label>
      <button type="submit">Показать</button>
      <button type="button" data-week>Последние 7 дней</button>
      <small>ELC Astana · время Алматы</small>
    </form>
    <p class="arrivals-state" role="status"></p>
    <section class="arrivals-summary" hidden></section>
    <section class="arrivals-items" hidden></section>`;
  document.body.append(dialog);
  const form = dialog.querySelector('form'), state = dialog.querySelector('.arrivals-state');
  const summary = dialog.querySelector('.arrivals-summary'), itemsPanel = dialog.querySelector('.arrivals-items');
  const from = form.elements.namedItem('from'), to = form.elements.namedItem('to');
  let activePeriod, activeDay = '', dayOffset = 0, offset = 0, days = {}, total = 0, controller;

  function lastWeek() {
    const today = almaty.format(new Date());
    to.value = today;
    from.value = new Date(Date.parse(today) - 6 * dayMs).toISOString().slice(0,10);
  }

  function drawSummary() {
    if (!activePeriod) return;
    const last = Date.parse(activePeriod.to), first = Date.parse(activePeriod.from);
    const numDays = Math.round((last - first) / dayMs) + 1;
    const periodText = fullDate.format(new Date(first)) + ' — ' + fullDate.format(new Date(last));
    const visible = Array.from({length:Math.min(daysPerPage, numDays - dayOffset)}, (_,i) =>
      new Date(last - (dayOffset + i) * dayMs).toISOString().slice(0,10));
    summary.innerHTML = `<div class="arrivals-title"><h3>Заявок за период <strong>${total}</strong></h3>
      ${activeDay ? '<button type="button" data-all>Все заявки периода</button>' : ''}</div>
      <p class="arrivals-period">${periodText} · все заявки воронки</p><div class="arrivals-days">${visible.map(day => `<button type="button" data-day="${day}" aria-pressed="${day === activeDay}"><span>${displayDate(day)}</span><b>${days[day] || 0}</b></button>`).join('')}</div>
      ${numDays > daysPerPage ? `<div class="arrivals-pages"><button type="button" data-days-back ${!dayOffset?'disabled':''}>Позже</button>
      <button type="button" data-days-forward ${dayOffset + daysPerPage >= numDays?'disabled':''}>Раньше</button></div>` : ''}`;
    summary.hidden = false;
  }

  function drawItems(data) {
    const count = activeDay ? days[activeDay] || 0 : total;
    const title = activeDay ? 'Заявки за ' + displayDate(activeDay) : 'Заявки за период';
    itemsPanel.innerHTML = `<div class="arrivals-title"><h3>${title}</h3>${data.items.length ? `<span>${offset + 1}–${offset + data.items.length} из ${count}</span>` : ''}</div>
      ${data.items.length ? `<ul>${data.items.map((item,i) => {
        const time = new Date(item.createdAt);
        const stamp = Number.isFinite(time.getTime()) ? dealDate.format(time) : item.createdAt;
        return `<li><button type="button" data-item="${i}"><span><b>${escape(item.name || 'Заявка')}</b>
          <small>${[stageName(item.stageId), item.responsible, item.source].filter(Boolean).map(escape).join(' · ')}</small></span>
          <time>${escape(stamp)}</time></button></li>`;
      }).join('')}</ul>` : '<p>За выбранное время заявок нет.</p>'}
      ${offset || data.nextOffset !== null ? `<div class="arrivals-pages"><button type="button" data-prev ${!offset?'disabled':''}>Предыдущая</button>
      <button type="button" data-next ${data.nextOffset === null?'disabled':''}>Следующая</button></div>` : ''}`;
    itemsPanel.hidden = false;
    itemsPanel.onclick = event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-next') && data.nextOffset !== null) { offset = data.nextOffset; void refresh(false); }
      else if (button.hasAttribute('data-prev')) { offset = Math.max(0,offset - 50); void refresh(false); }
      else if (button.hasAttribute('data-item')) {
        const item = data.items[Number(button.dataset.item)];
        if (item) { dialog.close(); openItem(item); }
      }
    };
  }

  async function refresh(includeSummary) {
    controller?.abort();
    const current = new AbortController();
    controller = current;
    state.textContent = 'Загружаем заявки…';
    itemsPanel.hidden = true;
    if (includeSummary) summary.hidden = true;
    try {
      const query = new URLSearchParams({...activePeriod, offset:String(offset), summary:includeSummary ? '1' : '0'});
      if (activeDay) query.set('day',activeDay);
      const data = await load(query,current.signal);
      if (current.signal.aborted) return;
      if (includeSummary) { days = data.days; total = data.total; drawSummary(); }
      drawItems(data);
      state.textContent = '';
    } catch (error) {
      if (current.signal.aborted) return;
      state.textContent = error.message || 'Не удалось загрузить заявки.';
    }
  }

  function applyPeriod() {
    if (from.value > to.value) { controller?.abort(); state.textContent = 'Дата начала должна быть раньше даты окончания или совпадать с ней.'; return; }
    activePeriod = {from:from.value,to:to.value};
    activeDay = '';
    dayOffset = offset = 0;
    void refresh(true);
  }

  form.onsubmit = event => { event.preventDefault(); applyPeriod(); };
  dialog.querySelector('[data-week]').onclick = () => { lastWeek(); applyPeriod(); };
  dialog.querySelector('[data-close]').onclick = () => dialog.close();
  dialog.onclose = () => controller?.abort();
  summary.onclick = event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-days-back')) { dayOffset -= daysPerPage; drawSummary(); }
    else if (button.hasAttribute('data-days-forward')) { dayOffset += daysPerPage; drawSummary(); }
    else {
      activeDay = button.dataset.day || '';
      offset = 0;
      drawSummary();
      summary.querySelector(activeDay ? `[data-day="${activeDay}"]` : '[data-day]')?.focus();
      void refresh(false);
    }
  };
  lastWeek();
  return {
    open() {
      if (!dialog.open) dialog.showModal();
      if (!activePeriod) applyPeriod();
      else void refresh(true);
    },
    destroy() { controller?.abort(); dialog.remove(); },
  };
}
