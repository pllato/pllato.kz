/* ===== Pllato CRM demo — app.js ===== */
const state = { page:'dash', role:'owner', cur:'KGS', funnel:'b2c', thread:'t1', clientTab:0, theme:'dark' };
let STAGES = { b2c:(DB.stagesB2C||[]).slice(), b2b:(DB.stagesB2B||[]).slice() };  // этапы воронок (из D1, дефолт — из data.js)
let FUNNELS = [{id:'b2c',name:'B2C'},{id:'b2b',name:'B2B'}];  // реестр воронок (из D1)
let DEAL_SOURCES = ['WhatsApp','Instagram','Instagram комментарий','Сайт','Звонок','Сарафан','Блогер','Промокод','Другое','Сайт revyline.kg','Сайт dentalpharmacy.kg'];  // источники сделок (редактируемо, из settings)

// ---------- AUTH / API config ----------
const API_BASE = (window.PHARMA_CONFIG&&window.PHARMA_CONFIG.API_BASE) || 'https://pharmacy-crm-worker.uurraa.workers.dev';
const GOOGLE_CLIENT_ID = (window.PHARMA_CONFIG&&window.PHARMA_CONFIG.GOOGLE_CLIENT_ID) || '773798066647-jg137in0mum92famuml70kauonp7amgg.apps.googleusercontent.com';
window.API_BASE = API_BASE;  // для sip-client.js и прочих модулей
const TELEPHONY_ON = !(window.PHARMA_CONFIG && window.PHARMA_CONFIG.TELEPHONY === false); // телефония скрыта, если в config.js TELEPHONY:false
let AUTH = { token:null, user:null };

// ---------- helpers ----------
const $ = (s,r=document)=>r.querySelector(s);
const el = (h)=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstElementChild;};
const ic = (id,cls='')=>`<svg class="svg-i ${cls}"><use href="#${id}"/></svg>`;
// экранирование пользовательских/1С-данных при вставке в HTML (текст и атрибуты в "")
const esc = (s)=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// Адрес из данных для href/src: только http(s). esc() экранирует кавычки, но javascript:/data: пропускает —
// а ссылки в рекламной плашке и в посте Instagram приходят от отправителя сообщения.
const httpUrl = (u)=>{ const s=String(u==null?'':u).trim(); return /^https?:\/\//i.test(s)?s:''; };
function money(kgs){const v=Math.round(kgs*DB.fx[state.cur]);return v.toLocaleString('ru-RU')+' '+DB.curSym[state.cur];}
function initials(n){return n.split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase();}
function avBg(seed){const c=['#10b981','#2563eb','#7c3aed','#db2777','#0891b2','#d97706','#16a34a','#e1306c'];let h=0;for(const ch of seed)h=ch.charCodeAt(0)+((h<<5)-h);return c[Math.abs(h)%c.length];}
const chColor = t=> t==='wa'?'var(--wa)': t==='ig'?'var(--ig)': t==='wp'?'var(--amber)':'var(--muted)';
const chIcon  = t=> t==='wa'?'i-phone': t==='ig'?'i-chat': 'i-doc';
const chLabel = t=> t==='wa'?'WhatsApp': t==='ig'?'Instagram': 'Сайт';

// Время показа зависит от длины: ошибки интеграций — это 2-3 строки «что случилось + что делать»,
// за прежние фиксированные 2,6 с их физически нельзя было дочитать («опять что-то мелькнуло»).
// opts.html — осознанная разметка в тексте; по умолчанию экранируем, т.к. в текст ошибки попадает
// описание от стороннего сервиса (Wazzup), а оно идёт в innerHTML.
function toast(msg,icon='i-check2',color='var(--accent)',opts={}){
  const body=opts.html?String(msg):esc(String(msg));
  const ms=opts.ms||Math.min(14000,Math.max(2600,String(msg).length*75));
  const t=el(`<div class="t" style="cursor:pointer" title="Нажмите, чтобы скрыть"><div class="ti" style="background:${color}22;color:${color}">${ic(icon,'sm')}</div><div>${body}</div></div>`);
  const hide=()=>{t.style.opacity='0';t.style.transition='.3s';setTimeout(()=>t.remove(),300);};
  t.onclick=hide;                       // длинную ошибку прочитали — убрали, не ждём таймера
  $('#toast-root').appendChild(t);setTimeout(hide,ms);
}
function openModal(html,cls=''){
  const bg=el(`<div class="modal-bg"><div class="modal ${cls}">${html}</div></div>`);
  bg.addEventListener('click',e=>{if(e.target===bg)closeModal();});
  $('#modal-root').appendChild(bg);return bg;
}
const closeModal = ()=>{ document.querySelectorAll('.modal-bg').forEach(m=>m.remove()); try{ history.replaceState(null,'','#/'+state.page); }catch(e){} };

// ---------- URL-роутинг: вкладка в #hash (перезагрузка не сбрасывает) + прямые ссылки на сущности ----------
function parseHash(){ const h=(location.hash||'').replace(/^#\/?/,''); const parts=h.split('/'); return { page: parts[0]||'', sub: parts.slice(1).join('/')||'' }; }
const DEEPLINK = {
  tasks:   async(id)=>{ const r=await api('/api/tasks?status=all'); const t=r&&r.ok&&(r.data.items||[]).find(x=>x.id===id); if(t) taskModalLive(t,()=>go('tasks')); },
  orders:  async(id)=>{ const r=await api('/api/orders'); const o=r&&r.ok&&(r.data.items||[]).find(x=>x.id===id); if(o) orderModalLive(o,()=>go('orders')); },
  clients: async(ref)=>{ const r=await api('/api/1c/contractors?limit=1&ref='+encodeURIComponent(ref)); const x=r&&r.ok&&(r.data.items||[])[0]; if(x) contractorModal(x); },
  funnels: async(id)=>{ for(const f of FUNNELS.map(x=>x.id)){ const r=await api('/api/deals?funnel='+f); const d=r&&r.ok&&(r.data.items||[]).find(x=>x.id===id); if(d){ state.funnel=f; renderPage(); dealModalLive(d); return; } } toast('Сделка не найдена — возможно, удалена или в архиве','i-info'); },
};
function applyHash(){
  document.querySelectorAll('.modal-bg').forEach(m=>m.remove());  // не оставляем осиротевшие модалки при навигации
  const {page,sub}=parseHash();
  const allowed=allowedSections(state.role);
  const target=(page&&allowed.includes(page))?page:(allowed.includes(state.page)?state.page:(allowed[0]||'dash'));
  state.page=target; renderNav(); renderPage();
  if(sub&&DEEPLINK[target]) DEEPLINK[target](sub);
}
function setEntityHash(page,id){ try{ history.replaceState(null,'','#/'+page+(id?('/'+id):'')); }catch(e){} }
window.addEventListener('hashchange', applyHash);

// ---------- nav config ----------
const NAV = [
  {g:'Продажи', items:[
    {id:'dash', t:'Дашборд', i:'i-grid', badge:''},
    {id:'funnels', t:'Воронки', i:'i-funnel'},
    {id:'clients', t:'Клиенты', i:'i-users'},
    {id:'inbox', t:'Чаты', i:'i-chat', badge:'', alt:false},
    {id:'orders', t:'Заказы', i:'i-cart'},
    {id:'sales', t:'Продажи · 1С', i:'i-money'},
    {id:'catalog', t:'Каталог · 1С', i:'i-box'},
  ]},
  {g:'Маркетинг', items:[
    {id:'marketing', t:'Промокоды и акции', i:'i-tag'},
    {id:'bloggers', t:'Блогеры', i:'i-star'},
    {id:'doctors', t:'Врачи-партнёры', i:'i-tooth'},
    {id:'loyalty', t:'Накопительная', i:'i-gift'},
    {id:'analytics', t:'Аналитика', i:'i-chart'},
  ]},
  {g:'Автоматизация', items:[
    {id:'tasks', t:'Задачи', i:'i-check2', badge:'5', alt:true},
    {id:'triggers', t:'Триггеры', i:'i-flame'},
    {id:'kpi', t:'KPI продавцов', i:'i-target'},
  ]},
  {g:'Система', items:[
    {id:'team', t:'Команда и роли', i:'i-shield'},
    {id:'integrations', t:'Интеграции', i:'i-plug'},
    {id:'settings', t:'Настройки', i:'i-cog'},
  ]},
];
const PAGE_META = {
  dash:['Дашборд владельца','10 ключевых метрик · обновлено только что'],
  funnels:['Воронки продаж','B2C и B2B · drag-and-drop сделок между этапами'],
  clients:['Клиенты','Единая база · история покупок из 1С'],
  inbox:['Чаты','WhatsApp · GreenAPI — переписка с клиентами'],
  orders:['Заказы','Сформированы в CRM → переданы в 1С'],
  sales:['Продажи · 1С','Выручка, прибыль, топ товаров и KPI продавцов из регистра «Продажи» 1С'],
  catalog:['Каталог · остатки 1С','Зеркало 4 000 SKU в реальном времени'],
  marketing:['Промокоды и акции','Живут в CRM · в 1С уходит итоговая цена'],
  bloggers:['Блогеры и креаторы','Персональные коды · KPI · ROI'],
  // Было «пациенты», хотя пациентов раздел не считает: продажа привязывается к врачу по контрагенту
  // документа, то есть это покупки САМОГО врача. Клиент читал подпись буквально и ждал учёта
  // пациентов по рекомендации — такого механизма нет.
  doctors:['Врачи-партнёры','Промокоды врачей · продажи врачу · кэшбек · сводная по врачу'],
  loyalty:['Накопительная система','Карта постоянного клиента · уровни и % кэшбека по сумме покупок из 1С'],
  analytics:['Аналитика','Классическая вороночная аналитика'],
  tasks:['Задачи и дела','Привязанные к сделкам и функциональные'],
  subs:['Подписочная модель','Авто-заказ наборов каждые N месяцев'],
  triggers:['Триггерные рассылки','ДР · рекуррент · статусы заказов'],
  ai:['AI-агент на WhatsApp','Ночные консультации · обкатка на тестовой группе'],
  kpi:['KPI продавцов','План / факт / бонус в реальном времени'],
  team:['Команда и роли','Разграничение доступа по ролям'],
  integrations:['Интеграции','1С · GreenAPI · Meta'],
  settings:['Настройки','Воронки, валюты, безопасность'],
};

// ---------- render shell ----------
let ACCESS_MAP={}; // role -> sections (эффективные права из БД, загружаются для админов)
function allowedSections(role){
  if(ACCESS_MAP && ACCESS_MAP[role]) return ACCESS_MAP[role];
  if(typeof AUTH!=='undefined' && AUTH.user && AUTH.user.role===role && Array.isArray(AUTH.user.sections)) return AUTH.user.sections;
  return (DB.access && DB.access[role]) || [];
}
function renderNav(){
  const allowed=allowedSections(state.role);
  const nav=$('#nav');nav.innerHTML='';
  NAV.forEach(group=>{
    const items=group.items.filter(it=>allowed.includes(it.id));
    if(!items.length)return;
    nav.appendChild(el(`<div class="nav-group">${group.g}</div>`));
    items.forEach(it=>{
      let badge=it.badge;
      if(it.id==='inbox') badge=String((window.__inboxUnread!=null?window.__inboxUnread:0)||'');
      if(it.id==='tasks') badge=String((window.__taskBadge!=null?window.__taskBadge:0)||'');
      const b=el(`<button class="nav-item ${state.page===it.id?'active':''}" data-page="${it.id}">
        ${ic(it.i)}<span>${it.t}</span>${badge?`<span class="badge ${it.alt?'alt':''}">${badge}</span>`:''}</button>`);
      b.onclick=()=>go(it.id);
      nav.appendChild(b);
    });
  });
}
function renderRoleSel(){
  const sel=$('#roleSel'); if(!sel) return;
  // Переключатель ролей — только для админов (владелец/суперадмин). Остальным скрываем (роль фиксирована).
  if(!isAdminRole()){ sel.style.display='none'; sel.onchange=null; return; }
  sel.style.display=''; sel.innerHTML='';
  DB.roles.forEach(r=>sel.appendChild(el(`<option value="${r.id}" ${state.role===r.id?'selected':''}>${esc(r.name)}</option>`)));
  sel.onchange=()=>{ state.role=sel.value; const r=DB.roles.find(x=>x.id===state.role)||{name:state.role};
    const allowed=allowedSections(state.role); if(!allowed.includes(state.page)) state.page=allowed[0];
    renderNav(); renderPage(); toast(`Просмотр как роль: <b>${esc(r.name)}</b>`,'i-shield',undefined,{html:true}); };
}
function go(p, sub){
  document.getElementById('sidebar').classList.remove('open');
  const h='#/'+p+(sub?('/'+sub):'');
  if(location.hash===h){ state.page=p; renderNav(); renderPage(); if(sub&&DEEPLINK[p])DEEPLINK[p](sub); }
  else location.hash=h;
}
function renderPage(){
  const [t,s]=PAGE_META[state.page]||['',''];
  $('#pageTitle').textContent=t;$('#pageSub').textContent=s;
  const host=$('#content');
  host.innerHTML='';
  window.__reloadFunnels=null;          // сброс устаревшего reloader при смене страницы
  const box=el('<div class="page-box"></div>');  // свежий контейнер: поздние async-дорисовки старой страницы уходят в отсоединённый box и не видны
  host.appendChild(box);
  (PAGES[state.page]||(()=>{}))(box);
  host.scrollTop=0;
}

// ============================================================
//  PAGES
// ============================================================
const PAGES={};

// ---------- DASHBOARD ----------
// «Нет доступа» к выручке (scope_store='__noaccess__'): пользователь не видит разделы с выручкой.
function noRevAccess(){ return (AUTH.user||{}).scope_store==='__noaccess__'; }
function noRevBlock(c){ c.appendChild(el(`<div class="note amber section-gap" style="display:block">${ic('i-shield','sm')} <b>Нет доступа к этому разделу.</b> Данные по выручке и продажам для вашей учётной записи скрыты.</div>`)); }
PAGES.dash=(c)=>{ if(noRevAccess()){ noRevBlock(c); return; }
  if(hasSection('team')){
    const bar=el(`<div class="row" style="justify-content:flex-end;margin-bottom:14px">
      <button class="btn" id="dashInvite">${ic('i-plus','sm')} Пригласить сотрудника</button></div>`);
    bar.querySelector('#dashInvite').onclick=()=>openInviteModal();
    c.appendChild(bar);
  }
  const tbar=el(`<div class="toolbar">
    <div class="seg" data-dh="range">
      <button data-d="7">7 дней</button>
      <button class="on" data-d="30">30 дней</button>
      <button data-d="90">90 дней</button>
    </div>
    <div class="fld-in">${ic('i-clock','sm')}<input type="date" data-dh="from" title="С даты"></div>
    <div class="fld-in">${ic('i-clock','sm')}<input type="date" data-dh="to" title="По дату"></div>
    <button class="btn sm" data-dh="apply">Показать</button>
  </div>`);
  c.appendChild(tbar);
  const wrap=el(`<div><div class="muted2" style="padding:10px">Загрузка дашборда…</div></div>`);
  c.appendChild(wrap);
  const seg=tbar.querySelector('[data-dh=range]'), fromI=tbar.querySelector('[data-dh=from]'), toI=tbar.querySelector('[data-dh=to]'), applyB=tbar.querySelector('[data-dh=apply]');
  seg.querySelectorAll('button').forEach(b=>b.onclick=()=>{ seg.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); fromI.value=''; toI.value=''; loadDash(wrap,'days='+b.dataset.d); });
  applyB.onclick=()=>{ if(fromI.value&&toI.value){ seg.querySelectorAll('button').forEach(x=>x.classList.remove('on')); loadDash(wrap,'from='+fromI.value+'&to='+toI.value); } else toast('Укажите обе даты','i-info'); };
  loadDash(wrap,'days=30');
};
const DASH_COLORS=['#10b981','#2563eb','#7c3aed','#0891b2','#db2777','#16a34a','#d97706'];
function dashKpi(icn,col,lbl,val,sub,dir){
  return `<div class="kpi"><div class="k-ic" style="background:${col}22;color:${col}">${ic(icn)}</div>
    <div class="k-lbl">${lbl}</div><div class="k-val">${val}</div>${sub?`<div class="k-sub ${dir>0?'up':dir<0?'down':''}">${sub}</div>`:''}</div>`;
}
function dashDelta(p){ return p==null?'нет базы для сравнения':(p>0?'▲ ':p<0?'▼ ':'')+Math.abs(p)+'% к пред. периоду'; }
function dashBars(rows){ const max=Math.max(...rows.map(x=>x.revenue||0),1); return barList(rows.map((x,i)=>[esc(x.name||'—'),x.revenue||0,DASH_COLORS[i%DASH_COLORS.length]]),max,true); }
// ── Склад — не магазин. Его оборот это отгрузки опта, а не розничная торговля, и в одном списке
// с торговыми точками он выглядел самым крупным «магазином». Из-за этого клиент сверял оборот
// склада (5,8 млн за сентябрь) с отгрузками одного оптового менеджера (3,5 млн) и не сходился:
// со склада отгружают четверо. Бэкенд помечает точки kind='warehouse'/'retail' (настройка
// store_labels, у клиента заполнена верно), но фронт это поле не читал. Теперь читает.
const isWarehouse=(x)=>String(x&&x.kind||'')==='warehouse';
// Окно «N дней» считается от СЕГОДНЯ (так ожидает человек). Побочный эффект: если 1С отстала,
// в хвост окна попадают дни без выгрузки и выручка выглядит заниженной — на графике это читается
// как падение продаж. Предупреждаем явно и только когда отставание есть.
function lagNote(d){
  const last=d&&(d.dmax||d.asOf), to=d&&d.to;
  if(!last||!to||last>=to) return '';
  const days=Math.round((Date.parse(to)-Date.parse(last))/86400000);
  if(days<1) return '';
  return `<div class="note amber section-gap" style="display:block;line-height:1.5">${ic('i-info','sm')} <b>1С выгружена по ${esc(last)}</b> — это ${days} ${plural(days,'день','дня','дней')} назад. `
    +`Последние дни периода пока без данных, поэтому выручка и прибыль за окно ниже фактических. `
    +`Как только синхронизация догонит, цифры выровняются.</div>`;
}

function splitStores(rows){ const r=rows||[]; return { retail:r.filter(x=>!isWarehouse(x)), wh:r.filter(isWarehouse) }; }
// Панель дашборда: торговые точки графиком, склад — отдельным блоком под ними.
function storeBarsPanel(rows,title){
  const {retail,wh}=splitStores(rows);
  const body=retail.length?dashBars(retail):'<div class="muted2">Нет данных</div>';
  const whSum=wh.reduce((s,x)=>s+(x.revenue||0),0);
  const whBlock=wh.length?`<div style="margin-top:12px;padding-top:10px;border-top:1px dashed var(--line)">
      <div style="display:flex;align-items:center;gap:8px;font-size:12.5px">
        <span class="tag">склад</span>
        <span style="flex:1;min-width:0">${wh.map(x=>esc(x.name||'Склад')).join(', ')}</span>
        <b>${money(whSum)}</b></div>
      <div class="muted2" style="font-size:11px;margin-top:4px">Отгрузки опта, не розничные продажи — в сумму по точкам не входит</div>
    </div>`:'';
  return `<div class="panel"><div class="panel-h"><h3>${esc(title)}</h3></div><div class="panel-b">${body}${whBlock}</div></div>`;
}
function topProductsModal(periodQs){
  let limit=20, sort='revenue', lastRows=[], lastFrom='', lastTo='', brands=new Set();
  const bg=openModal(`<div class="modal-h"><div><h3>${ic('i-box','sm')} Топ товаров — подробно</h3><div class="mh-sub" id="tpmSub">загрузка…</div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="toolbar" style="margin-bottom:12px;flex-wrap:wrap">
      <span class="muted2" style="font-size:12px">Топ:</span>
      <div class="seg" id="tpmN">${[10,20,30,50,100].map(x=>`<button data-n="${x}"${x===20?' class="on"':''}>${x}</button>`).join('')}</div>
      <div style="position:relative">
        <button class="btn sm" id="tpmBrandsBtn" title="Фильтр по брендам (мультивыбор)">Бренды: все ▾</button>
        <div id="tpmBrandsPop" hidden style="position:absolute;z-index:70;top:calc(100% + 5px);left:0;min-width:260px;max-height:320px;overflow:auto;background:var(--panel);border:1px solid var(--line2);border-radius:10px;padding:6px;box-shadow:var(--shadow-lg)"></div>
      </div>
      <div class="spacer"></div>
      <span class="muted2" style="font-size:12px">Сортировка:</span>
      <select class="sel" id="tpmSort"><option value="revenue">по выручке</option><option value="profit">по прибыли</option><option value="qty">по количеству</option></select>
      <button class="btn sm" id="tpmExport" title="Выгрузить в CSV (открывается в Excel)">${ic('i-doc','sm')} Экспорт</button>
    </div>
    <div id="tpmBody"><div class="muted2" style="padding:16px">Загрузка…</div></div>
  </div>`,'wide');
  async function load(){
    const box=bg.querySelector('#tpmBody'); if(!box)return;
    if(!box.querySelector('table')) box.innerHTML='<div class="muted2" style="padding:16px">Загрузка…</div>';
    box.style.transition='opacity .12s'; box.style.opacity='.45';
    const bq=brands.size?('&brands='+encodeURIComponent([...brands].join(','))):'';
    const r=await api('/api/1c/top-products?'+(periodQs?periodQs+'&':'')+'limit='+limit+'&sort='+sort+bq);
    if(!box.isConnected) return;
    box.style.opacity='';
    if(!r.ok){ box.innerHTML='<div class="muted2" style="padding:16px">Нет данных</div>'; return; }
    const rows=r.data.items||[]; lastRows=rows; lastFrom=r.data.from||''; lastTo=r.data.to||''; const sub=bg.querySelector('#tpmSub'); if(sub) sub.textContent=(r.data.from||'')+' — '+(r.data.to||'')+' · из продаж 1С';
    const tot=rows.reduce((a,p)=>({qty:a.qty+(p.qty||0),revenue:a.revenue+(p.revenue||0),profit:a.profit+(p.profit||0)}),{qty:0,revenue:0,profit:0});
    const tm=tot.revenue>0?Math.round(tot.profit/tot.revenue*100):0;
    const body=rows.map((p,i)=>{const m=p.revenue>0?Math.round(p.profit/p.revenue*100):0; return `<tr><td class="muted2">${i+1}</td><td>${esc(p.name||'—')}</td><td class="num">${(p.qty||0).toLocaleString('ru-RU')}</td><td class="num">${money(p.revenue||0)}</td><td class="num">${money(p.profit||0)}</td><td class="num">${m}%</td></tr>`;}).join('');
    box.innerHTML=`<table class="tbl"><thead><tr><th>#</th><th>Товар</th><th class="num">Кол-во</th><th class="num">Выручка</th><th class="num">Прибыль</th><th class="num">Маржа</th></tr></thead><tbody>${body||'<tr><td colspan="6" class="muted2" style="padding:16px">Нет данных</td></tr>'}</tbody>${rows.length?`<tfoot><tr style="font-weight:700"><td></td><td>Итого</td><td class="num">${tot.qty.toLocaleString('ru-RU')}</td><td class="num">${money(tot.revenue)}</td><td class="num">${money(tot.profit)}</td><td class="num">${tm}%</td></tr></tfoot>`:''}</table>`;
  }
  bg.querySelectorAll('#tpmN button').forEach(b=>b.onclick=()=>{ bg.querySelectorAll('#tpmN button').forEach(x=>x.classList.toggle('on',x===b)); limit=+b.dataset.n; load(); });
  bg.querySelector('#tpmSort').onchange=(e)=>{ sort=e.target.value; load(); };
  bg.querySelector('#tpmExport').onclick=(e)=>withExport(e.currentTarget,async()=>{
    if(!lastRows.length){ toast('Нет данных для экспорта','i-info'); return; }
    const headers=['#','Товар','Кол-во','Выручка','Прибыль','Маржа %'];
    const data=lastRows.map((p,i)=>[i+1, p.name||'', p.qty||0, p.revenue||0, p.profit||0, p.revenue>0?Math.round(p.profit/p.revenue*100):0]);
    downloadCSV('Топ_товаров_'+(lastFrom||'')+'_'+(lastTo||'')+'.csv', headers, data);
    toast('Выгружено товаров: '+lastRows.length,'i-check2');
  });
  const brandsBtn=bg.querySelector('#tpmBrandsBtn'), brandsPop=bg.querySelector('#tpmBrandsPop');
  function updBrandsBtn(){ brandsBtn.textContent=(brands.size?('Бренды: '+brands.size):'Бренды: все')+' ▾'; brandsBtn.classList.toggle('primary',brands.size>0); }
  brandsBtn.onclick=(ev)=>{ ev.stopPropagation(); brandsPop.hidden=!brandsPop.hidden; };
  bg.addEventListener('click',(ev)=>{ if(!brandsPop.hidden && !brandsPop.contains(ev.target) && ev.target!==brandsBtn) brandsPop.hidden=true; });
  (async()=>{
    const r=await api('/api/1c/brands'); const list=(r&&r.ok&&r.data&&r.data.items)||[];
    if(!list.length){ brandsPop.innerHTML='<div class="muted2" style="padding:8px;font-size:12px">Бренды не найдены</div>'; return; }
    brandsPop.innerHTML='<div style="display:flex;gap:4px;margin-bottom:5px"><button class="btn sm" id="tpmBrandsAll" style="flex:1">Выбрать все</button><button class="btn sm" id="tpmBrandsClear" style="flex:1">Сбросить</button></div>'+list.map(b=>`<label style="display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:7px;cursor:pointer;font-size:13px"><input type="checkbox" data-bk="${esc(b.key)}"><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(b.name)}</span><span class="muted2" style="font-size:11px">${b.count}</span></label>`).join('');
    brandsPop.querySelector('#tpmBrandsAll').onclick=()=>{ brands=new Set(list.map(b=>b.key)); brandsPop.querySelectorAll('input[data-bk]').forEach(c=>c.checked=true); updBrandsBtn(); load(); };
    brandsPop.querySelector('#tpmBrandsClear').onclick=()=>{ brands.clear(); brandsPop.querySelectorAll('input[data-bk]').forEach(c=>c.checked=false); updBrandsBtn(); load(); };
    brandsPop.querySelectorAll('input[data-bk]').forEach(c=>c.onchange=()=>{ if(c.checked)brands.add(c.dataset.bk); else brands.delete(c.dataset.bk); updBrandsBtn(); load(); });
  })();
  load();
}
function dcFmtDate(d){ const M=['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек']; const p=String(d||'').split('-'); if(p.length<3) return esc(d||''); return (+p[2])+' '+(M[(+p[1])-1]||''); }
function dcTip(ev,el){ let t=document.getElementById('dcTip'); if(!t){ t=document.createElement('div'); t.id='dcTip'; t.style.cssText='position:fixed;z-index:9999;pointer-events:none;background:var(--panel,#16241c);border:1px solid var(--line,#2e4a3a);border-radius:8px;padding:6px 10px;font-size:12px;color:var(--txt,#e9f3ee);box-shadow:0 6px 20px rgba(0,0,0,.4);white-space:nowrap'; document.body.appendChild(t); }
  t.innerHTML='<b>'+dcFmtDate(el.dataset.d)+'</b> · '+money(+el.dataset.rev||0); t.style.display='block';
  let x=ev.clientX+12; const w=t.offsetWidth; if(x+w>window.innerWidth-8) x=ev.clientX-w-12;
  t.style.left=x+'px'; t.style.top=(ev.clientY-14)+'px'; el.style.filter='brightness(1.3)'; }
function dcTipHide(){ const t=document.getElementById('dcTip'); if(t) t.style.display='none'; document.querySelectorAll('.day-bar').forEach(b=>b.style.filter=''); }
function dashDayChart(rows){
  if(!rows||!rows.length) return '<div class="muted2" style="padding:16px">Нет данных</div>';
  const max=Math.max(...rows.map(r=>r.revenue||0),1);
  return `<div class="day-chart" style="display:flex;align-items:flex-end;gap:3px;height:120px;padding:10px 2px 4px">${rows.map(p=>`<div class="day-bar" data-d="${esc(p.d)}" data-rev="${p.revenue||0}" onmouseenter="dcTip(event,this)" onmousemove="dcTip(event,this)" onmouseleave="dcTipHide()" style="flex:1;min-width:3px;background:linear-gradient(180deg,var(--accent2),var(--accent));border-radius:3px 3px 0 0;height:${Math.max(2,Math.round((p.revenue||0)/max*100))}%;cursor:pointer;transition:filter .1s"></div>`).join('')}</div>`;
}
function fmtBytes(b){ b=Number(b)||0; if(b<1024)return b+' Б'; const u=['КБ','МБ','ГБ','ТБ']; let i=-1; do{ b/=1024; i++; }while(b>=1024&&i<u.length-1); return (b<10?b.toFixed(1):Math.round(b))+' '+u[i]; }
// Предупреждение, если номер-отправитель не работает (истекла подписка GreenAPI / слетела авторизация).
// Состояние приходит с бэка в channels[].state (обновляет cron). Показываем ДО попытки отправки.
function chWarnHtml(c){
  if(!c || !c.state || c.state==='authorized') return '';
  const msg = /expired/i.test(c.state)
    ? '<b>Подписка GreenAPI для этого номера истекла.</b> Оплатите (продлите) её в личном кабинете GreenAPI — пока она не оплачена, сообщения не отправляются и входящие не приходят.'
    : 'Номер не подключён (<b>'+esc(c.state)+'</b>) — переподключите его в разделе «Интеграции».';
  return `<div style="margin:6px 10px;padding:9px 11px;border-radius:9px;background:rgba(220,38,38,.13);border:1px solid #dc2626;color:#fca5a5;font-size:12px;line-height:1.45">⚠️ ${msg}</div>`;
}
async function loadDash(wrap,qs){
  const fmt=(n)=>(n||0).toLocaleString('ru-RU');
  wrap.innerHTML=`<div class="muted2" style="padding:10px">Загрузка…</div>`;
  const r=await api('/api/1c/dashboard'+(qs?('?'+qs):''));
  if(!r.ok){
    const why=r.status===403?'нужен доступ к 1С':r.status===401?'войдите заново':'нет связи с сервером';
    wrap.innerHTML=`<div class="note section-gap" style="margin-top:0">${ic('i-info','sm')} Метрики недоступны (${why}). Появятся после подключения и синхронизации 1С.</div>`;
    return;
  }
  const d=r.data;
  if(d.empty){ wrap.innerHTML=`<div class="note blue">${ic('i-info','sm')} Нет данных продаж в 1С — запустите синхронизацию.</div>`; return; }
  const cur=d.cur, dl=d.delta, t=d.totals, n=d.days||30;
  // Период показываем ЯВНЫМИ датами: «30 дн» вводило в заблуждение — клиент сверял скользящее окно
  // с отчётом 1С за календарный месяц и получал расхождение на ровном месте.
  const perD=(x)=>{ const p=String(x||'').split('-'); return p.length===3?(p[2]+'.'+p[1]):x; };
  const perLabel=(d.from&&d.to)?(perD(d.from)+'–'+perD(d.to)):(n+' дн');
  // отразить фактическое окно в полях дат (когда выбран быстрый диапазон)
  const fi=document.querySelector('[data-dh=from]'), ti=document.querySelector('[data-dh=to]');
  if(fi&&ti&&!fi.value&&d.from&&d.to){ fi.value=d.from; ti.value=d.to; }
  wrap.innerHTML=
   `<div class="cards-row">
      ${dashKpi('i-money','#10b981','Выручка · '+perLabel,money(cur.revenue),dashDelta(dl.revenue),dl.revenue)}
      ${dashKpi('i-chart','#2563eb','Прибыль · '+cur.margin+'%',money(cur.profit),dashDelta(dl.profit),dl.profit)}
      ${dashKpi('i-doc','#7c3aed','Документов',fmt(cur.docs),dashDelta(dl.docs),dl.docs)}
      ${dashKpi('i-cart','#0891b2','Средний чек',money(cur.avg),'розница',0)}
      ${dashKpi('i-box','#db2777','Продано позиций',fmt(cur.qty),'за '+n+' дн',0)}
      ${(cur.returns&&cur.returns<0)?dashKpi('i-x','#dc2626','Возвраты (уже вычтены)',money(Math.abs(cur.returns)),'валовая '+money(cur.gross||0),0):''}
    </div>
    <div class="cards-row section-gap">
      ${dashKpi('i-users','#16a34a','Покупателей',fmt(t.buyers),'в базе 1С',0)}
      ${dashKpi('i-tooth','#10b981','Врачей-партнёров',fmt(t.doctors),'группы «Врач партнер»',0)}
      ${dashKpi('i-box','#0e7490','SKU в каталоге',fmt(t.products),'остатки синхронны',0)}
      ${dashKpi('i-truck','#d97706','Магазинов с продажами',fmt(d.byStore.length),'за '+n+' дн',0)}
    </div>
    <div class="grid-2 section-gap">
      <div class="panel"><div class="panel-h"><h3 id="dashTopMore" style="cursor:pointer" title="Открыть подробно">Топ товаров · ${n} дн <span style="opacity:.55;font-weight:400;font-size:12px">подробнее →</span></h3></div><div class="panel-b">${d.topProducts.length?dashBars(d.topProducts):'<div class="muted2">Нет данных</div>'}</div></div>
      ${storeBarsPanel(d.byStore,'Выручка по торговым точкам · '+n+' дн')}
    </div>
    <div class="grid-2 section-gap">
      <div class="panel"><div class="panel-h"><h3>${ic('i-target','sm')} Топ продавцов · ${n} дн</h3></div><div class="panel-b">${(d.topSellers&&d.topSellers.length)?dashBars(d.topSellers):'<div class="muted2">Нет данных</div>'}</div></div>
      <div class="panel"><div class="panel-h"><h3>Топ врачи · ${n} дн</h3></div><div class="panel-b">${d.topDoctors.length?dashBars(d.topDoctors):'<div class="muted2">Нет данных</div>'}</div></div>
    </div>
    <div class="panel section-gap"><div class="panel-h"><h3>Выручка по дням</h3><span class="ph-sub">${esc(d.from||'')} — ${esc(d.to||d.asOf||'')}</span></div><div class="panel-b">${dashDayChart(d.byDay)}</div></div>
    <div class="panel section-gap"><div class="panel-h"><h3>${ic('i-funnel','sm')} Источники сделок (лиды) · ${n} дн</h3><span class="ph-sub" style="margin-left:auto">откуда приходят сделки</span></div><div class="panel-b" id="dashSources"><div class="muted2" style="padding:14px">Загрузка…</div></div></div>
    <div class="panel section-gap"><div class="panel-h"><h3>Воронка продаж · конверсия по этапам</h3><select class="sel" id="dashFunnelSel" style="margin-left:auto">${FUNNELS.map(f=>`<option value="${esc(f.id)}">${esc(f.name)}</option>`).join('')}</select><select class="sel" id="dashSrcSel" style="margin-left:8px"><option value="">все источники</option></select></div><div class="panel-b" id="dashFunnelBody"><div class="muted2" style="padding:14px">Загрузка…</div></div></div>
    ${hasSection('integrations')?`<div class="panel section-gap"><div class="panel-h"><h3>💾 Хранилище</h3><span class="ph-sub" style="margin-left:auto" id="dashStorageAt"></span></div><div class="panel-b" id="dashStorageBody"><div class="muted2" style="padding:14px">Загрузка…</div></div></div>`:''}
    ${lagNote(d)}
    <div class="note section-gap">${ic('i-info','sm')} Период ${esc(d.from||'')} — ${esc(d.to||d.asOf||'')} (${n} дн), сравнение — с предыдущим периодом такой же длины. Данные 1С на ${esc(d.dmax||d.asOf||'')}. Синхронизация раз в 30 мин. Воронка — из сделок CRM (накопительный охват этапов).</div>`;
  // Топ товаров: клик по заголовку «подробнее →» → модал с полной таблицей (N + сортировка с сервера)
  const tpMore=wrap.querySelector('#dashTopMore'); if(tpMore) tpMore.onclick=()=>topProductsModal(qs||'');
  // Источники сделок (лиды) — из сделок CRM за тот же период
  (async()=>{ const sb=wrap.querySelector('#dashSources'); if(!sb)return;
    const sr=await api('/api/deals/by-source'+(qs?('?'+qs):''));
    if(!sr.ok){ sb.innerHTML='<div class="muted2" style="padding:14px">'+(sr.status===403?'нужен доступ':'нет данных')+'</div>'; return; }
    const it=sr.data.items||[], tt=sr.data.totals||{};
    if(!it.length){ sb.innerHTML='<div class="muted2" style="padding:14px">Пока нет сделок за период</div>'; return; }
    sb.innerHTML='<table class="tbl"><thead><tr><th>Источник</th><th class="num">Лидов</th><th class="num">Сумма</th><th class="num">Выиграно</th><th class="num">Конверсия</th></tr></thead><tbody>'+
      it.map(x=>{ const conv=x.leads?Math.round((x.won||0)/x.leads*100):0; return `<tr><td>${esc(x.source)}</td><td class="num">${(x.leads||0).toLocaleString('ru-RU')}</td><td class="num">${money(x.amount||0)}</td><td class="num">${x.won||0}</td><td class="num">${conv}%</td></tr>`; }).join('')+
      `<tr style="font-weight:700;border-top:2px solid var(--line2)"><td>Итого</td><td class="num">${(tt.leads||0).toLocaleString('ru-RU')}</td><td class="num">${money(tt.amount||0)}</td><td class="num">${tt.won||0}</td><td class="num">${tt.leads?Math.round((tt.won||0)/tt.leads*100):0}%</td></tr>`+
      '</tbody></table>';
  })();
  // Хранилище (R2 + D1) — мониторинг наполняемости, только админ
  if(hasSection('integrations')){ (async()=>{ const sb=wrap.querySelector('#dashStorageBody'); if(!sb)return;
    const r=await api('/api/admin/storage'); if(!r.ok){ sb.innerHTML='<div class="muted2" style="padding:14px">'+(r.status===403?'нужен доступ':'нет данных')+'</div>'; return; }
    const d2=r.data, r2=d2.r2||{}, d1=d2.d1||{}; const at=wrap.querySelector('#dashStorageAt');
    if(at&&d2.at) at.textContent='обновлено '+new Date(d2.at).toLocaleString('ru-RU',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    const usageRow=(label,used,limit)=>{ const pct=limit?Math.min(100,Math.round(used/limit*1000)/10):0; const col=pct>85?'#dc2626':pct>60?'#d97706':'var(--accent)'; return `<div style="padding:11px 0;border-top:1px solid var(--line)"><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><b>${label}</b><span class="muted2">${fmtBytes(used)} / ${fmtBytes(limit)} (${pct}%)</span></div><div style="height:7px;background:var(--bg2);border-radius:4px;overflow:hidden"><div style="width:${Math.max(0.4,pct)}%;height:100%;background:${col}"></div></div></div>`; };
    const d1Paid=d1.plan==='paid';
    let h=(d1.bytes>0?usageRow('D1 база', d1.bytes, d1.limit||0):'<div style="padding:11px 0;border-top:1px solid var(--line)"><div style="display:flex;justify-content:space-between;font-size:13px"><b>D1 база</b><span class="muted2">активна · размер уточняется (лимит '+fmtBytes(d1.limit||0)+')</span></div></div>')
      +`<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:2px 2px 6px;font-size:12.5px">
        <span class="muted2">План D1: <b style="color:${d1Paid?'var(--accent)':'var(--amber)'}">${d1Paid?'Paid · 5 ГБ':'Free · 500 МБ'}</b></span>
        <button class="btn sm" id="d1Buy">${ic('i-plus','sm')} Купить доп. место</button>
        <button class="btn sm" id="d1Plan">${d1Paid?'Вернуть Free (500 МБ)':'Оплатил Paid → 5 ГБ'}</button>
      </div>`
      +usageRow('R2 файлы', r2.bytes||0, r2.limit||0);
    if((r2.byType||[]).length){ h+='<div class="muted2" style="font-size:10px;text-transform:uppercase;letter-spacing:.5px;padding:14px 0 4px">Разбивка R2 по типам</div><table class="tbl"><tbody>'+r2.byType.map(t=>`<tr><td>${esc(t.name)}</td><td class="num muted2" style="font-size:12px">${t.files} ${plural(t.files,'файл','файла','файлов')}</td><td class="num"><b>${fmtBytes(t.bytes)}</b></td></tr>`).join('')+'</tbody></table>'; }
    h+=`<div class="muted2" style="font-size:10px;text-transform:uppercase;letter-spacing:.5px;padding:16px 0 6px">🧹 Очистка старых файлов R2</div>
      <div style="font-size:13px;line-height:1.8">
        <div>Удалить файлы старше <input id="r2cDays" type="number" min="7" value="90" style="width:64px;padding:3px 6px;background:var(--bg2);border:1px solid var(--line);border-radius:8px;color:var(--txt)"> дней <span class="muted2">(минимум 7 — свежее не трогаем)</span></div>
        <div style="margin:4px 0">Типы:
          <label style="margin-right:12px"><input type="checkbox" class="r2cP" value="attachments/" checked> WhatsApp вложения</label>
          <label style="margin-right:12px"><input type="checkbox" class="r2cP" value="wa/" checked> WhatsApp медиа</label>
          <label style="margin-right:12px"><input type="checkbox" class="r2cP" value="voice/" checked> Голосовые</label>
          <label style="margin-right:12px"><input type="checkbox" class="r2cP" value="tasks/" checked> Вложения задач</label>
          <label style="margin-right:12px"><input type="checkbox" class="r2cP" value="documents/"> Документы сделок</label>
        </div>
        <div style="margin-top:6px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <button class="btn" id="r2cPreview">Предпросмотр</button>
          <button class="btn" id="r2cDelete" style="display:none;background:#dc2626;color:#fff;border-color:#dc2626">Удалить найденное</button>
          <span id="r2cResult" class="muted2" style="font-size:12px"></span>
        </div>
      </div>`;
    sb.innerHTML=h;
    const d1BuyB=wrap.querySelector('#d1Buy'); if(d1BuyB) d1BuyB.onclick=()=>window.open(d1.upgrade_url||'https://dash.cloudflare.com/','_blank');
    const d1PlanB=wrap.querySelector('#d1Plan'); if(d1PlanB) d1PlanB.onclick=async()=>{ const np=(d1.plan==='paid')?'free':'paid'; if(np==='paid'&&!confirm('Подтвердите: план Workers Paid уже оплачен в Cloudflare?\n\nЛимит D1 в CRM станет 5 ГБ (включено в Paid). Включайте только после реальной оплаты — иначе база снова упрётся в 500 МБ и запись остановится.'))return; if(np==='free'&&!confirm('Вернуть план Free (лимит 500 МБ)? Нужно только если отменили оплату в Cloudflare.'))return; const rr=await api('/api/admin/storage/plan',{method:'POST',body:JSON.stringify({plan:np})}); if(rr.ok){ toast(np==='paid'?'Лимит D1 = 5 ГБ':'Лимит D1 = 500 МБ','i-check2'); renderPage(); } else toast(rr.status===403?'Нужен админ':'Ошибка','i-x','#dc2626'); };
    const r2cDel=wrap.querySelector('#r2cDelete'), r2cRes=wrap.querySelector('#r2cResult');
    const r2cParams=()=>({ days:Math.max(7,parseInt((wrap.querySelector('#r2cDays')||{}).value,10)||7), prefixes:[...wrap.querySelectorAll('.r2cP:checked')].map(x=>x.value) });
    const r2cBtn=wrap.querySelector('#r2cPreview');
    if(r2cBtn) r2cBtn.onclick=async()=>{ const p=r2cParams(); if(!p.prefixes.length){ r2cRes.textContent='Выберите хотя бы один тип.'; return; } r2cRes.textContent='Считаю…'; r2cDel.style.display='none';
      const rr=await api('/api/admin/r2/cleanup',{method:'POST',body:JSON.stringify({...p,dryRun:true})});
      if(!rr.ok){ r2cRes.textContent=rr.status===403?'Нужны права админа':'Ошибка'; return; }
      const d3=rr.data||{}; if(!d3.eligible){ r2cRes.textContent='Нет файлов старше '+(d3.days||p.days)+' дней.'; return; }
      r2cRes.innerHTML='Найдено <b>'+d3.eligible+'</b> '+plural(d3.eligible,'файл','файла','файлов')+' старше '+d3.days+' дн — <b>'+fmtBytes(d3.eligibleBytes)+'</b>'+((d3.byType||[]).length?' ('+d3.byType.map(t=>esc(t.name)+': '+t.files).join(', ')+')':'');
      r2cDel.style.display=''; r2cDel.dataset.p=JSON.stringify(p); };
    if(r2cDel) r2cDel.onclick=async()=>{ let p={}; try{p=JSON.parse(r2cDel.dataset.p||'{}');}catch(e){} if(!confirm('Удалить файлы старше '+p.days+' дней? Действие необратимо.')) return; r2cRes.textContent='Удаляю…'; r2cDel.style.display='none';
      const rr=await api('/api/admin/r2/cleanup',{method:'POST',body:JSON.stringify({...p,dryRun:false})});
      if(!rr.ok){ r2cRes.textContent='Ошибка удаления'; return; }
      r2cRes.innerHTML='✅ Удалено <b>'+(rr.data.deleted||0)+'</b>, освобождено <b>'+fmtBytes(rr.data.deletedBytes||0)+'</b>'; if(typeof toast==='function') toast('Очистка R2: удалено '+(rr.data.deleted||0)+' файлов'); };
  })(); }
  // Воронка продаж — конверсия по этапам выбранной воронки (B2C/B2B)
  let dfFunnel=(FUNNELS[0]||{id:'b2c'}).id, dfSource=''; const dfBody=wrap.querySelector('#dashFunnelBody'), dfSrcSel=wrap.querySelector('#dashSrcSel');
  async function renderFunnel(){ if(!dfBody)return; dfBody.innerHTML='<div class="muted2" style="padding:14px">Загрузка…</div>';
    const fr=await api('/api/deals/funnel?funnel='+dfFunnel+(dfSource?('&source='+encodeURIComponent(dfSource)):''));
    if(!fr.ok||!fr.data||!fr.data.stages||!fr.data.stages.length){ dfBody.innerHTML='<div class="muted2" style="padding:14px">Нет данных по воронке</div>'; return; }
    if(dfSrcSel){ dfSrcSel.innerHTML='<option value="">все источники</option>'+(fr.data.sources||[]).map(s=>`<option value="${esc(s.source)}" ${s.source===dfSource?'selected':''}>${esc(s.source)} (${s.n})</option>`).join(''); }
    if(!(fr.data.total>0)){ dfBody.innerHTML='<div class="muted2" style="padding:14px">'+(dfSource?'Нет сделок по этому источнику':'Пока нет сделок в этой воронке')+'</div>'; return; }
    dfBody.innerHTML=funnelVis(fr.data.stages.map((s,i)=>[s.stage,s.reached,DASH_COLORS[i%DASH_COLORS.length]]));
  }
  const dfSel=wrap.querySelector('#dashFunnelSel');
  if(dfSel) dfSel.onchange=e=>{ dfFunnel=e.target.value; dfSource=''; renderFunnel(); };
  if(dfSrcSel) dfSrcSel.onchange=e=>{ dfSource=e.target.value; renderFunnel(); };
  renderFunnel();
}

function funnelVis(rows){
  const max=rows[0][1]||1;
  const head=`<div class="fv-row" style="margin-bottom:3px"><div class="fv-lbl" style="font-size:10px;color:var(--muted2)">этап</div><div style="flex:1;font-size:10.5px;color:var(--muted2)">в полоске — сколько сделок дошло до этапа</div><div class="fv-conv" style="color:var(--muted2);line-height:1.15">конв. с пред.</div></div>`;
  return `<div class="funnel-vis">${head}${rows.map((r,i)=>{const w=Math.max(18,(r[1]/max)*100);const conv=i?(rows[i-1][1]>0?Math.round(r[1]/rows[i-1][1]*100)+'%':'—'):'';
    return `<div class="fv-row"><div class="fv-lbl">${r[0]}</div>
      <div class="fv-track"><div class="fv-bar" style="width:${w}%;background:linear-gradient(90deg,${r[2]},${r[2]}cc)"><span>${r[1]}</span></div></div>
      <div class="fv-conv">${conv}</div></div>`;}).join('')}</div>`;
}
function barList(rows,max,isMoney){
  return `<div class="bars">${rows.map(r=>`<div class="bar-row"><div class="bl">${r[0]}</div>
    <div class="bar-track"><div class="bar-fill" style="width:${Math.max(8,r[1]/max*100)}%;background:${r[2]}"></div></div>
    <div class="bv">${isMoney?money(r[1]):r[1]}</div></div>`).join('')}</div>`;
}

// ---------- FUNNELS ----------
PAGES.funnels=async(c)=>{
  const fUsers=await fetchUsers();
  const fStores=await fetchStores();
  const fStages=STAGES[state.funnel]||[];
  const tbar=el(`<div class="toolbar">
    <select class="sel" id="funnelSel" title="Воронка">${FUNNELS.map(f=>`<option value="${esc(f.id)}" ${f.id===state.funnel?'selected':''}>${esc(f.name)}</option>`).join('')}</select>
    <button class="btn sm" id="funnelManage" title="Управление воронками">${ic('i-cog','sm')}</button>
    <select class="sel" id="flMgr" title="Фильтр по ответственному"><option value="">Все ответственные</option>${fUsers.map(u=>`<option>${esc(u.name)}</option>`).join('')}</select>
    <select class="sel" id="flStage" title="Фильтр по этапу"><option value="">Все этапы</option>${fStages.map(s=>`<option>${esc(s)}</option>`).join('')}</select>
    ${storeSelectHtml(fStores,'','class="sel" id="flStore" title="Фильтр по точке"','Все точки')}
    <div class="spacer"></div>
    <span class="ph-sub" id="funnelCnt"></span>
    <button class="btn primary" id="newDealBtn">${ic('i-plus','sm')} Сделка</button>
  </div>`);
  c.appendChild(tbar);
  const board=el(`<div class="kanban" id="kanban"><div class="muted2" style="padding:14px">Загрузка…</div></div>`);
  c.appendChild(board);
  // авто-прокрутка доски при перетаскивании карточки к левому/правому краю (HTML5 drag сам не скроллит)
  let _dragX=0,_kScroll=null;
  board.addEventListener('dragover',e=>{ e.preventDefault(); _dragX=e.clientX;
    if(!_kScroll) _kScroll=setInterval(()=>{ const r=board.getBoundingClientRect(),edge=80,step=26;
      if(_dragX>r.right-edge) board.scrollLeft+=step; else if(_dragX<r.left+edge) board.scrollLeft-=step; },16); });
  const _kStop=()=>{ if(_kScroll){clearInterval(_kScroll);_kScroll=null;} };
  board.addEventListener('drop',_kStop); board.addEventListener('dragend',_kStop);
  c.appendChild(el(`<div class="note section-gap">${ic('i-info','sm')} Сделки хранятся в CRM. Клиента можно выбрать из базы 1С. Перетаскивайте карточки между этапами — статус сохраняется автоматически.</div>`));
  const cnt=tbar.querySelector('#funnelCnt');
  tbar.querySelector('#funnelSel').onchange=e=>{state.funnel=e.target.value;renderPage();};
  tbar.querySelector('#funnelManage').onclick=()=>funnelsManageModal();
  tbar.querySelector('#newDealBtn').onclick=()=>newDealLive(load);
  let demoMode=false, current=[], flMgr='', flStage='', flStore='';
  tbar.querySelector('#flMgr').onchange=e=>{flMgr=e.target.value;renderBoard();};
  tbar.querySelector('#flStage').onchange=e=>{flStage=e.target.value;renderBoard();};
  tbar.querySelector('#flStore').onchange=e=>{flStore=e.target.value;renderBoard();};
  function renderBoard(){
    const stages=STAGES[state.funnel]||[];
    board.innerHTML=''; let total=0;
    (flStage?stages.filter(s=>s===flStage):stages).forEach(stg=>{
      let list=current.filter(d=>d.stage===stg); if(flMgr) list=list.filter(d=>(d.mgr||'')===flMgr); if(flStore) list=list.filter(d=>(d.store_key||'')===flStore); const sum=list.reduce((a,d)=>a+(d.amount||d.sum||0),0); total+=list.length;
      const col=el(`<div class="kcol" data-stage="${esc(stg)}"><div class="kcol-h"><span class="kc-name">${esc(stg)}</span><span class="kc-count">${list.length}</span><span class="kc-sum">${money(sum)}</span></div><div class="kcol-b"></div></div>`);
      const cbody=col.querySelector('.kcol-b');
      list.forEach(d=>cbody.appendChild(demoMode?dealCard(d):dealCardLive(d)));
      if(!demoMode){
        col.addEventListener('dragover',e=>{e.preventDefault();col.classList.add('drop-hot');});
        col.addEventListener('dragleave',()=>col.classList.remove('drop-hot'));
        col.addEventListener('drop',async e=>{e.preventDefault();col.classList.remove('drop-hot');
          const id=e.dataTransfer.getData('id'); const d=current.find(x=>x.id===id);
          if(d&&d.stage!==stg){ const old=d.stage; d.stage=stg; renderBoard();
            const r=await api('/api/deals/'+id,{method:'POST',body:JSON.stringify({stage:stg})});
            if(r.ok){ toast('Сделка перенесена в «'+stg+'»','i-funnel'); if(r.data&&r.data.order_created)toast('Сделка закрыта → создан черновик заказа (раздел «Заказы»)','i-cart','#16a34a'); } else { d.stage=old; renderBoard(); toast('Не удалось сохранить','i-x','#dc2626'); } } });
      }
      board.appendChild(col);
    });
    cnt.textContent=(demoMode?'демо · ':'')+total+' '+plural(total,'сделка','сделки','сделок');
  }
  async function load(){
    const r=await api('/api/deals?funnel='+state.funnel);
    if(!r.ok){ demoMode=true; current=DB.deals.filter(d=>d.type===state.funnel); renderBoard(); return; }
    demoMode=false; current=r.data.items||[]; renderBoard();
  }
  window.__reloadFunnels=load;
  load();
};
function dealCardLive(d){
  const days=d.created_at?Math.max(0,Math.round((Date.now()-d.created_at)/864e5)):0;
  const card=el(`<div class="kcard ${d.funnel==='b2b'?'b2b':''}" draggable="true" data-id="${d.id}">
    <div class="kc-top"><div class="kc-client">${esc(d.client_name||'—')}</div>${d.client_ref?'<span class="tag green" title="из 1С">1С</span>':''}</div>
    ${d.phone?`<div class="kc-prod" style="font-size:11px;color:var(--muted);display:flex;align-items:center;gap:5px">${ic('i-phone','sm')} ${esc(d.phone)}</div>`:''}
    ${(function(){let a=[];try{a=JSON.parse(d.items||'[]')}catch(e){} if(!a.length)return ''; const names=a.map(x=>String(x.name||'').split(',')[0].trim()).filter(Boolean).join(', '); return `<div class="kc-prod" style="display:flex;align-items:center;gap:6px;white-space:nowrap;overflow:hidden"><span class="tag green" style="padding:1px 7px;flex:none">${ic('i-box','sm')} ${a.length}</span><span style="overflow:hidden;text-overflow:ellipsis">${esc(names)}</span></div>`;})()}
    ${d.note?`<div class="kc-prod" style="font-size:11px;color:var(--muted2)">${esc(d.note)}</div>`:''}
    <div class="kc-sum">${money(d.amount||0)}</div>
    <div class="kc-meta">${d.source?`<span class="tag">${esc(d.source)}</span>`:''}${d.mgr?`<span class="tag amber">${esc(d.mgr)}</span>`:''}<span class="kc-days">${ic('i-clock','sm')} ${days}д</span></div></div>`);
  card.addEventListener('dragstart',e=>{e.dataTransfer.setData('id',d.id);card.classList.add('dragging');});
  card.addEventListener('dragend',()=>card.classList.remove('dragging'));
  card.onclick=()=>dealModalLive(d);
  return card;
}
async function newDealLive(onSaved){
  const ndStores=await fetchStores();
  const ndUsers=await fetchUsers();
  const ed=makeItemsEditor([],null,{priceType:state.funnel==='b2b'?'wholesale':'retail'});
  const stages=STAGES[state.funnel]||[];
  const bg=openModal(`<div class="modal-h"><div><h3>Новая сделка</h3><div class="mh-sub">Воронка: ${esc((FUNNELS.find(f=>f.id===state.funnel)||{}).name||state.funnel)}</div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="fld"><label>Клиент — поиск в 1С или ввод вручную</label><div style="position:relative"><div class="fld-in" style="width:100%">${ic('i-search','sm')}<input data-nd="client" placeholder="ФИО или название" autocomplete="off" style="width:100%"></div><div id="ndSug" class="panel" style="position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:40;display:none;max-height:200px;overflow:auto;box-shadow:var(--shadow-lg)"></div></div></div>
    <div class="fld-row"><div class="fld"><label>Телефон</label><input data-nd="phone"></div><div class="fld"><label>Сумма, с</label><input data-nd="amount" type="number" placeholder="0"></div></div>
    <div class="fld-row"><div class="fld"><label>Этап</label><select data-nd="stage">${stages.map(s=>`<option>${esc(s)}</option>`).join('')}</select></div><div class="fld"><label>Источник</label><select data-nd="source"><option value="">—</option>${DEAL_SOURCES.map(s=>`<option>${esc(s)}</option>`).join('')}</select></div></div>
    <div class="fld-row"><div class="fld"><label>Ответственный</label>${userSelectHtml(ndUsers,(AUTH.user||{}).name||'','data-nd="mgr"')}</div><div class="fld"><label>Точка</label>${storeSelectHtml(ndStores,'','data-nd="store_key"','— точка —')}</div></div>
    <div class="fld"><label>Промокод / код блогера <span class="muted2" id="ndPromoHint">— если клиент назвал</span></label><input data-nd="promo" id="ndPromoInp" placeholder="код, если есть"></div>
    <div class="fld"><label>Состав (товары из 1С — можно добавить позже)</label><div id="ndItems"></div></div>
    <div class="fld"><label>Комментарий</label><input data-nd="note" placeholder="Что нужно клиенту"></div>
  </div>
  <div class="modal-f"><button class="btn" onclick="closeModal()">Отмена</button><button class="btn primary" id="ndSave">Создать сделку</button></div>`);
  bg.querySelector('#ndItems').appendChild(ed.node);
  const q=bg.querySelector('[data-nd=client]'), sug=bg.querySelector('#ndSug'); let ref=null, qt=null;
  q.addEventListener('input',()=>{ ref=null; clearTimeout(qt); const v=q.value.trim(); if(v.length<2){sug.style.display='none';return;}
    qt=setTimeout(async()=>{ const r=await api('/api/1c/contractors?limit=6&q='+encodeURIComponent(v)); if(!r.ok||!(r.data.items||[]).length){sug.style.display='none';return;}
      sug.innerHTML=r.data.items.map(x=>`<div class="doc-row" data-ref="${esc(x.ref_key)}" data-name="${esc(x.name||'')}" data-phone="${esc(x.phone||'')}"><div><div class="dt">${esc(x.name||'—')}</div><div class="ds">${esc(x.code||'')} · ${esc(x.phone||'')}</div></div></div>`).join('');
      sug.style.display='block';
      sug.querySelectorAll('[data-ref]').forEach(it=>it.onclick=()=>{ ref=it.dataset.ref; q.value=it.dataset.name; bg.querySelector('[data-nd=phone]').value=it.dataset.phone; sug.style.display='none'; }); },300); });
  { const ndPromo=bg.querySelector('#ndPromoInp'), ndHint=bg.querySelector('#ndPromoHint'), ndSrc=bg.querySelector('[data-nd=source]');
    if(ndPromo){ let pt=null; const chk=async()=>{ const c=ndPromo.value.trim(); if(!c){ if(ndHint){ndHint.textContent='— если клиент назвал';ndHint.style.color='';} return; }
      const r=await api('/api/promos/resolve?code='+encodeURIComponent(c)); if(!r.ok)return;
      if(r.data.kind==='blogger'){ if(ndHint){ndHint.textContent='✓ блогер: '+r.data.name;ndHint.style.color='#16a34a';} if(ndSrc)ndSrc.value='Блогер'; }
      else if(r.data.kind==='promo'){ if(ndHint){ndHint.textContent='✓ '+r.data.name;ndHint.style.color='#16a34a';} if(ndSrc)ndSrc.value='Промокод'; }
      else if(ndHint){ ndHint.textContent='код не найден в базе';ndHint.style.color='#d97706'; } };
      ndPromo.addEventListener('input',()=>{ clearTimeout(pt); pt=setTimeout(chk,400); }); } }
  bg.querySelector('#ndSave').onclick=async()=>{
    const name=q.value.trim(); if(!name){toast('Укажите клиента','i-info');return;}
    const body={funnel:state.funnel,stage:bg.querySelector('[data-nd=stage]').value,client_ref:ref,client_name:name,phone:bg.querySelector('[data-nd=phone]').value.trim(),amount:Number(bg.querySelector('[data-nd=amount]').value)||0,source:bg.querySelector('[data-nd=source]').value,promo:bg.querySelector('[data-nd=promo]').value.trim(),mgr:bg.querySelector('[data-nd=mgr]').value.trim(),store_key:bg.querySelector('[data-nd=store_key]').value||null,items:ed.getItems(),note:bg.querySelector('[data-nd=note]').value.trim()};
    const r=await api('/api/deals',{method:'POST',body:JSON.stringify(body)});
    if(!r.ok){toast('Не удалось создать сделку','i-x','#dc2626');return;}
    closeModal(); toast('Сделка создана','i-funnel'); onSaved&&onSaved();
  };
}
// Звонок из CRM через софтфон (мягкие тосты вместо alert; тихо если телефония не настроена)
function crmCall(phone, opts){
  const p=String(phone||'').replace(/[^\d+]/g,''); if(!p){ toast('У контакта нет номера','i-info','#d97706'); return; }
  if(!window.SipClient){ toast('Софтфон ещё не загрузился','i-info','#d97706'); return; }
  window.SipClient.call(p, opts||{}).catch(e=>{ const m=String((e&&e.message)||'');
    if(m.includes('sip_not_configured')||m.includes('not_registered')) toast('Телефония не подключена — настройте сервер звонков','i-phone','#d97706');
    else toast('Не удалось позвонить: '+m,'i-x','#dc2626'); });
}
async function dealModalLive(d){
  setEntityHash('funnels', d.id);
  const dmStores=await fetchStores();
  let dInit=[]; try{ dInit=JSON.parse(d.items||'[]'); }catch(e){}
  let dmRecalc=()=>{};
  const ed=makeItemsEditor(dInit,()=>dmRecalc(),{priceType:(d.funnel||state.funnel)==='b2b'?'wholesale':'retail'});
  const dmUsers=await fetchUsers();
  let dmPromos=[]; try{ const _pr=await api('/api/promos'); if(_pr.ok) dmPromos=(_pr.data.items||[]).filter(p=>p.active&&!p.archived); }catch(e){}
  const dmFunnel=d.funnel||state.funnel;
  const stages=STAGES[dmFunnel]||[];
  const DM_SRC=DEAL_SOURCES;
  const dmCurSrc=(d.source||'').trim();
  const dmSourceSel=`<select data-dm="source"><option value="">— источник —</option>`+DM_SRC.map(s=>`<option ${s===dmCurSrc?'selected':''}>${esc(s)}</option>`).join('')+(dmCurSrc&&!DM_SRC.includes(dmCurSrc)?`<option selected>${esc(dmCurSrc)}</option>`:'')+`</select>`;
  const bg=openModal(`<div class="modal-h"><div class="cell-name"><span class="avatar-xs" style="width:40px;height:40px;font-size:14px;background:${avBg(d.client_name||'?')}">${initials(d.client_name||'?')}</span><div><h3>${esc(d.client_name||'—')}</h3><div class="mh-sub">${esc(d.phone||'')} ${d.client_ref?'· привязан к 1С':''}</div></div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="dm-tabs" style="display:flex;gap:2px;padding:0 16px;border-bottom:1px solid var(--line)">
    <button class="dm-tab" data-tab="details" style="background:none;border:none;border-bottom:2px solid var(--accent);color:var(--txt);font-weight:700;font-size:13px;padding:11px 12px;cursor:pointer">Детали</button>
    <button class="dm-tab" data-tab="chat" style="background:none;border:none;border-bottom:2px solid transparent;color:var(--muted);font-weight:700;font-size:13px;padding:11px 12px;cursor:pointer;display:flex;align-items:center;gap:6px">${ic('i-phone','sm')} ${d.source==='Instagram'?'Чат Instagram':'Чат'}</button>
  </div>
  <div class="modal-b" id="dmTabDetails">
    <div class="fld"><label>Клиент</label><div id="dmClientZone"></div></div>
    <div class="fld-row"><div class="fld"><label>Воронка <span class="muted2">(сменить — перемещает сделку)</span></label><select data-dm="funnel" id="dmFunnelSel">${FUNNELS.map(f=>`<option value="${esc(f.id)}" ${f.id===dmFunnel?'selected':''}>${esc(f.name)}</option>`).join('')}</select></div><div class="fld"><label>Этап</label><div class="row" style="gap:6px"><select data-dm="stage" id="dmStageSel" style="flex:1">${stages.map(s=>`<option ${s===d.stage?'selected':''}>${esc(s)}</option>`).join('')}</select><button type="button" class="btn" id="dmNextStage" style="white-space:nowrap;display:none" title="Перевести на следующий этап и сохранить"></button></div></div></div>
    <div class="fld"><label>Телефон</label><div class="row" style="gap:6px"><input data-dm="phone" value="${esc(d.phone||'')}" placeholder="+996…" style="flex:1">${TELEPHONY_ON?`<button type="button" class="btn" id="dmCallBtn" title="Позвонить" style="flex:none">${ic('i-phone','sm')} Позвонить</button>`:''}</div></div>
    <div class="fld-row"><div class="fld"><label>Сумма, с</label><input data-dm="amount" type="number" value="${d.amount||0}"></div><div class="fld"><label>Ответственный</label>${userSelectHtml(dmUsers,d.mgr,'data-dm="mgr"')}</div></div>
    <div class="fld-row"><div class="fld"><label>Источник</label>${dmSourceSel}</div><div class="fld"><label>Точка</label>${storeSelectHtml(dmStores,d.store_key,'data-dm="store_key"','— точка —')}</div></div>
    <div class="fld"><label>Промокод / код блогера <span class="muted2" id="dmPromoHint">${d.promo?'':'— если клиент назвал'}</span></label><input data-dm="promo" id="dmPromoInp" value="${esc(d.promo||'')}" placeholder="код, если есть"></div>
    <div class="fld"><label>Состав (товары из 1С)</label><div id="dmItems"></div><div data-dm="discline" style="margin-top:6px"></div></div>
    <div class="fld"><label>Доставка (расход), с <span class="muted2">— наш расход</span></label><input data-dm="delivery" type="number" min="0" value="${Number(d.delivery)||0}"></div>
    <div class="fld"><label>Комментарий</label><input data-dm="note" value="${esc(d.note||'')}"></div>
  </div>
  <div class="modal-b" id="dmTabChat" style="padding:0;display:none">
    <div class="cw-msgs" id="dmChatMsgs" style="height:330px;flex:none"><div class="cw-empty">Загрузка…</div></div>
    <div class="cw-comp" id="dmChatComp"><textarea id="dmChatInput" rows="1" placeholder="Сообщение в WhatsApp…"></textarea><button class="cw-send" id="dmChatSend" title="Отправить">${ic('i-send')}</button></div>
  </div>
  <div class="modal-f"><button class="btn" id="dmDel" style="color:var(--red)">${ic('i-x','sm')} Удалить</button><button class="btn" onclick="closeModal()">Отмена</button><button class="btn primary" id="dmSave">Сохранить</button></div>`,'wide');
  bg.querySelector('#dmItems').appendChild(ed.node);
  dmRecalc=function(){
    const c=((bg.querySelector('#dmPromoInp')||{}).value||'').trim();
    const promo=dmPromos.find(p=>String(p.code||'').toUpperCase()===c.toUpperCase());
    const items=ed.getItems(); const sub=items.reduce((a,x)=>a+(x.price||0)*(x.qty||1),0);
    const disc=computePromoDiscount(items,promo); const line=bg.querySelector('[data-dm=discline]'); if(!line)return;
    if(promo&&disc>0) line.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;background:rgba(16,185,129,.10);border:1px solid var(--accent2,#2e4a3a);border-radius:10px;padding:9px 13px"><span class="muted2" style="font-size:12px">Сумма ${money(sub)} · скидка «${esc(promo.code)}» <b style="color:var(--accent)">−${money(disc)}</b></span><span style="font-weight:800;font-size:16px;white-space:nowrap">К оплате: ${money(Math.max(0,sub-disc))}</span></div>`;
    else line.innerHTML='';
  };
  dmRecalc();
  { const cb=bg.querySelector('#dmCallBtn'); if(cb) cb.onclick=()=>crmCall((bg.querySelector('[data-dm=phone]')||{}).value,{dealId:d.id,contactName:d.client_name||''}); }
  // Клиент: пикер контрагента 1С; когда привязан — read-only + «Сменить»
  let dRef=d.client_ref||null, dName=d.client_name||'';
  const zone=bg.querySelector('#dmClientZone');
  function renderClientZone(){
    if(dRef){
      zone.innerHTML=`<div class="fld-in" style="width:100%;justify-content:space-between;gap:8px;cursor:default">
        <span style="display:flex;align-items:center;gap:7px;min-width:0;overflow:hidden"><b style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(dName||'Контрагент 1С')}</b><span class="tag green" style="flex:none">1С</span></span>
        <button type="button" class="btn sm" data-act="unlink" style="flex:none">Сменить</button></div>`;
      zone.querySelector('[data-act=unlink]').onclick=()=>{ dRef=null; renderClientZone(); const i=zone.querySelector('[data-dm=client]'); if(i)i.focus(); };
    } else {
      zone.innerHTML=`<div style="position:relative"><div class="fld-in" style="width:100%">${ic('i-search','sm')}<input data-dm="client" placeholder="ФИО или название" value="${esc(dName)}" autocomplete="off" style="width:100%"></div><div id="dmSug" class="panel" style="position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:40;display:none;max-height:200px;overflow:auto;box-shadow:var(--shadow-lg)"></div></div>
        <div class="muted" style="font-size:11px;margin-top:5px">Найдите контрагента в 1С или впишите имя лида.</div>`;
      const q=zone.querySelector('[data-dm=client]'), sug=zone.querySelector('#dmSug'); let qt=null;
      q.addEventListener('input',()=>{ dName=q.value.trim(); clearTimeout(qt); const v=q.value.trim(); if(v.length<2){sug.style.display='none';return;}
        qt=setTimeout(async()=>{ const r=await api('/api/1c/contractors?limit=6&q='+encodeURIComponent(v)); if(!r.ok||!(r.data.items||[]).length){sug.style.display='none';return;}
          sug.innerHTML=r.data.items.map(x=>`<div class="doc-row" data-ref="${esc(x.ref_key)}" data-name="${esc(x.name||'')}" data-phone="${esc(x.phone||'')}"><div><div class="dt">${esc(x.name||'—')}</div><div class="ds">${esc(x.code||'')} · ${esc(x.phone||'')}</div></div></div>`).join('');
          sug.style.display='block';
          sug.querySelectorAll('[data-ref]').forEach(it=>it.onclick=()=>{ dRef=it.dataset.ref; dName=it.dataset.name; const ph=bg.querySelector('[data-dm=phone]'); if(it.dataset.phone&&ph)ph.value=it.dataset.phone; sug.style.display='none'; renderClientZone(); }); },300); });
    }
  }
  renderClientZone();
  let chatLoaded=false;
  bg.querySelectorAll('.dm-tab').forEach(tb=>tb.onclick=()=>{
    const tab=tb.dataset.tab;
    bg.querySelectorAll('.dm-tab').forEach(x=>{const on=x===tb;x.style.borderBottomColor=on?'var(--accent)':'transparent';x.style.color=on?'var(--txt)':'var(--muted)';});
    bg.querySelector('#dmTabDetails').style.display = tab==='details'?'':'none';
    bg.querySelector('#dmTabChat').style.display = tab==='chat'?'':'none';
    if(tab==='chat' && !chatLoaded){ chatLoaded=true; dealChatLoad(bg,d); }
  });
  const dmFunSel=bg.querySelector('#dmFunnelSel'), dmStgSel=bg.querySelector('#dmStageSel');
  // Кнопка-передвигатель: сама показывает СЛЕДУЮЩИЙ этап воронки и переводит одним кликом
  // (раньше менеджеру приходилось открывать список и выбирать этап руками на каждом шаге).
  // Сохраняем через существующую кнопку #dmSave — чтобы логика сохранения была одна на всех.
  const dmNextBtn=bg.querySelector('#dmNextStage');
  const dmSyncNext=()=>{
    if(!dmNextBtn||!dmStgSel) return;
    const list=STAGES[(dmFunSel&&dmFunSel.value)||d.funnel||state.funnel]||[];
    const i=list.indexOf(dmStgSel.value);
    const nxt=(i>=0&&i<list.length-1)?list[i+1]:null;   // на последнем этапе кнопки нет
    if(nxt){ dmNextBtn.textContent='→ '+nxt; dmNextBtn.dataset.next=nxt; dmNextBtn.style.display=''; }
    else { dmNextBtn.dataset.next=''; dmNextBtn.style.display='none'; }
  };
  if(dmStgSel) dmStgSel.addEventListener('change',dmSyncNext);
  if(dmNextBtn) dmNextBtn.onclick=()=>{ const n=dmNextBtn.dataset.next; if(!n||!dmStgSel)return; dmStgSel.value=n; bg.querySelector('#dmSave').click(); };
  dmSyncNext();
  if(dmFunSel&&dmStgSel) dmFunSel.onchange=()=>{ const st=STAGES[dmFunSel.value]||[]; dmStgSel.innerHTML=st.map(s=>`<option>${esc(s)}</option>`).join(''); toast('Этап сброшен на первый для новой воронки','i-info','#d97706'); };
  if(dmFunSel) dmFunSel.addEventListener('change',dmSyncNext);   // после смены воронки этап сбрасывается — пересчитать кнопку
  const dmPromo=bg.querySelector('#dmPromoInp'), dmHint=bg.querySelector('#dmPromoHint'), dmSrc=bg.querySelector('[data-dm=source]');
  if(dmPromo){ let pt=null; const chk=async()=>{ const c=dmPromo.value.trim(); if(!c){ if(dmHint){dmHint.textContent='— если клиент назвал';dmHint.style.color='';} return; }
    const r=await api('/api/promos/resolve?code='+encodeURIComponent(c)); if(!r.ok)return;
    if(r.data.kind==='blogger'){ if(dmHint){dmHint.textContent='✓ блогер: '+r.data.name;dmHint.style.color='#16a34a';} if(dmSrc)dmSrc.value='Блогер'; }
    else if(r.data.kind==='promo'){ if(dmHint){dmHint.textContent='✓ '+r.data.name;dmHint.style.color='#16a34a';} if(dmSrc)dmSrc.value='Промокод'; }
    else if(dmHint){ dmHint.textContent='код не найден в базе';dmHint.style.color='#d97706'; } };
    dmPromo.addEventListener('input',()=>{ dmRecalc(); clearTimeout(pt); pt=setTimeout(chk,400); }); }
  bg.querySelector('#dmSave').onclick=async()=>{
    const body={funnel:bg.querySelector('[data-dm=funnel]').value,client_ref:dRef,client_name:(dName||'').trim(),phone:bg.querySelector('[data-dm=phone]').value.trim(),stage:bg.querySelector('[data-dm=stage]').value,amount:Number(bg.querySelector('[data-dm=amount]').value)||0,mgr:bg.querySelector('[data-dm=mgr]').value.trim(),source:bg.querySelector('[data-dm=source]').value.trim(),promo:bg.querySelector('[data-dm=promo]').value.trim(),store_key:bg.querySelector('[data-dm=store_key]').value||null,items:ed.getItems(),delivery:Number((bg.querySelector('[data-dm=delivery]')||{}).value)||0,note:bg.querySelector('[data-dm=note]').value.trim()};
    const r=await api('/api/deals/'+d.id,{method:'POST',body:JSON.stringify(body)});
    if(!r.ok){toast('Ошибка сохранения','i-x','#dc2626');return;} closeModal(); toast('Сохранено','i-check2'); if(r.data&&r.data.order_created)toast('Сделка закрыта → создан черновик заказа (раздел «Заказы»)','i-cart','#16a34a'); if(window.__reloadFunnels)window.__reloadFunnels();
  };
  bg.querySelector('#dmDel').onclick=async()=>{ if(!confirm('Удалить сделку?'))return; const r=await api('/api/deals/'+d.id,{method:'DELETE'}); if(r.ok){closeModal();toast('Сделка удалена','i-check2'); if(window.__reloadFunnels)window.__reloadFunnels();} else toast('Ошибка','i-x','#dc2626'); };
}
// Переписка WhatsApp в карточке сделки (общий омни-чат по телефону контакта).
async function dealChatLoad(bg,d){
  const box=bg.querySelector('#dmChatMsgs');
  const r=await api('/api/deals/'+d.id+'/chat');
  if(!r.ok){ box.innerHTML='<div class="cw-empty">Не удалось загрузить переписку</div>'; return; }
  const data=r.data||{};
  window.__waMsgReload=()=>dealChatLoad(bg,d);
  const chans=data.channels||[]; const multi=chans.length>1; const hasCh=chans.length>=1;
  const isIg = data.ch_type==='ig';                                   // Instagram-диалог (шлём через Wazzup, GreenAPI не нужен)
  const noContact = data.reason==='no_contact' || data.reason==='no_phone';
  const chById=Object.fromEntries(chans.map(c=>[c.id,c]));
  const dealStore=(d&&d.store_key)||data.store_key||null;
  const stores=hasCh?await fetchStores():[]; const storeName=(k)=>{ if(!k)return'без точки'; const s=stores.find(x=>x.ref_key===k); return s?s.name:'точка'; };
  let curChannel=data.send_channel_id||(chans[0]&&chans[0].id)||null;
  const chTag=(id)=>{ const c=chById[id]; if(!c)return ''; return ` <span class="cw-via">через ${esc(c.name||'WhatsApp')}</span>`; };
  const dmBubble=(x,byE)=>{ const via=(multi&&x.dir==='out'&&x.channel_id)?chTag(x.channel_id):''; const cls=x.dir==='out'?'out':(x.dir==='ai'?'ai':'in'); return `<div class="cw-msg ${cls}" data-mid="${cwEsc(String(x.id||''))}" data-ext="${cwEsc(String(x.ext_id||''))}" data-sig="${cwEsc(ibMsgSig(x))}">${replyBlockHtml(x,byE,cwEsc)}${msgActBtn(x,data.thread_id)}${msgReplyBtn(x,data.thread_id)}${waMediaHtml(x)}${msgTxt(x,cwEsc)}<div class="cw-mt">${cwEsc(cwFmtTimeFull(x.ts))}${msgWho(x,cwEsc)}${via}</div>${reactionBadgeHtml(x,cwEsc)}</div>`; };
  // Инкрементальное применение свежих сообщений: дорисовать новые/изменённые без полного ре-рендера (не мигает, ввод цел).
  const dmApply=(ms)=>{ data.messages=ms; const bx=bg.querySelector('#dmChatMsgs'); if(!bx || !ms.length){ render(); return; } const near=chatNearBottom(bx); const ch=chatReconcile(bx, ms, {bubbleClass:'cw-msg', renderBubble:dmBubble, sigOf:ibMsgSig}); if(ch && near) bx.scrollTop=bx.scrollHeight; };
  const dmSync=()=>{ api('/api/deals/'+d.id+'/chat').then(rr=>{ if(rr&&rr.ok&&rr.data){ if(rr.data.thread_id)data.thread_id=rr.data.thread_id; if(document.body.contains(box)) dmApply((rr.data.messages)||[]); } }).catch(()=>{}); };
  const render=()=>{
    const msgs=data.messages||[]; const byE=replyMap(msgs);
    if(!msgs.length){
      const m = noContact
        ? (isIg ? 'Диалог Instagram не найден.' : 'У сделки нет телефона — укажите номер во вкладке «Детали», и переписка привяжется автоматически.')
        : ((isIg || data.connected) ? 'Переписки пока нет. Напишите первым ↓'
            : 'Здесь появится переписка WhatsApp с клиентом — после подключения GreenAPI в разделе «Интеграции».');
      box.innerHTML='<div class="cw-empty">'+m+'</div>';
    } else {
      box.innerHTML=msgs.map(x=>dmBubble(x,byE)).join('');
      box.scrollTop=box.scrollHeight;
    }
    mountReplyBar(data.thread_id, bg);
  };
  render();
  const ta=bg.querySelector('#dmChatInput'), sb=bg.querySelector('#dmChatSend');
  // Instagram: слать можно, если есть привязанный тред (GreenAPI не требуется). WhatsApp: нужен подключённый GreenAPI и контакт.
  const canSend = isIg ? !!data.thread_id : (data.connected && !noContact);
  // селектор номера-отправителя (только для WhatsApp — у Instagram один канал)
  if(hasCh && canSend && !isIg){
    const comp=bg.querySelector('#dmChatComp');
    if(comp && !bg.querySelector('#dmChatFrom')){
      const opts=chans.map(c=>`<option value="${esc(c.id)}" ${c.id===curChannel?'selected':''}>${esc(c.name||'WhatsApp')}${c.phone?(' · +'+esc(c.phone)):''}${c.funnel&&FUNNELS.find(f=>f.id===c.funnel)?(' · '+esc((FUNNELS.find(f=>f.id===c.funnel)||{}).name)):''}</option>`).join('')
        +`<option disabled>──────────</option><option value="__add">＋ нужен доп. номер? добавьте в «Интеграции»</option>`;
      const fromBar=el(`<div class="cw-from" id="dmChatFrom">${ic('i-phone','sm')} <span class="muted2">Отправитель:</span> <select class="sel sm">${opts}</select></div>`);
      comp.parentNode.insertBefore(fromBar, comp);
      // предупреждение о нерабочем номере (истекла подписка / нет авторизации) — до попытки отправки
      { const w=chWarnHtml(chById[curChannel]); if(w) comp.parentNode.insertBefore(el(`<div id="dmChWarn">${w}</div>`), comp); }
      const sel=fromBar.querySelector('select'); let prevVal=curChannel;
      sel.onchange=async()=>{
        if(sel.value==='__add'){ sel.value=prevVal||''; closeModal(); go('integrations'); toast('Добавьте номер: «Добавить номер»','i-phone'); return; }
        const c=chById[sel.value];
        if(c && dealStore && c.store_key && c.store_key!==dealStore){
          const ok=confirm('⚠ Внимание!\n\nНомер «'+(c.name||'WhatsApp')+'» привязан к точке «'+storeName(c.store_key)+'», а клиент относится к точке «'+storeName(dealStore)+'».\n\nКлиент получит сообщение с ДРУГОГО номера — у него это будет новый чат WhatsApp.\n\nВсё равно отвечать с этого номера?');
          if(!ok){ sel.value=prevVal||''; return; }
        }
        curChannel=sel.value; prevVal=curChannel;
        if(data.thread_id){ await api('/api/inbox/threads/'+data.thread_id+'/send-channel',{method:'POST',body:JSON.stringify({channel_id:curChannel})}); }
        toast('Отвечаем с номера: '+((chById[curChannel]||{}).name||'WhatsApp'),'i-phone','var(--wa)');
      };
    }
  }
  if(!canSend){
    if(ta){ ta.disabled=true; ta.style.opacity=.55; ta.placeholder = noContact ? (isIg?'Диалог Instagram не найден':'Нет телефона у сделки') : 'WhatsApp не подключён (GreenAPI)'; }
    if(sb){ sb.disabled=true; sb.style.opacity=.45; sb.style.cursor='default'; }
    return;
  }
  // Микрофон — только WhatsApp (голосовые через GreenAPI) и если включена отправка аудио
  if(data.allow_audio && !isIg){
    const comp=bg.querySelector('#dmChatComp');
    if(comp && !comp.querySelector('#dmChatMic')){
      const mic=el(`<button class="cw-send" id="dmChatMic" title="Голосовое: тап — начать запись, тап ещё раз — отправить" style="margin-right:6px">${ic('i-mic')}</button>`);
      comp.insertBefore(mic, sb);
      mic.onclick=()=>micToggle('/api/deals/'+d.id+'/chat/audio', mic, ()=>{ dmSync(); }, ()=>({channel_id:curChannel}));
    }
  }
  // кнопка «шаблон» в композере
  { const comp=bg.querySelector('#dmChatComp'); if(comp && !comp.querySelector('#dmChatTpl')){
    const eb=el(`<button class="cw-send" id="dmChatEmoji" title="Смайлики" style="margin-right:6px;background:var(--panel2);color:var(--txt);font-size:19px">😊</button>`);
    comp.insertBefore(eb, comp.firstChild);
    eb.onclick=(e)=>{ e.stopPropagation(); emojiPicker(eb, ta); };
    const tb=el(`<button class="cw-send" id="dmChatTpl" title="Вставить шаблон" style="margin-right:6px">${ic('i-doc')}</button>`);
    comp.insertBefore(tb, comp.firstChild);
    tb.onclick=()=>pickTemplate(tb,{'имя':d.client_name||'','точка':storeName(dealStore)},text=>{ ta.value=text; ta.style.height='auto'; ta.style.height=Math.min(ta.scrollHeight,100)+'px'; ta.focus(); });
  } }
  const send=async()=>{
    const v=ta.value.trim(); if(!v) return;
    ta.value=''; ta.style.height='auto';
    const rc=(__replyCtx&&data.thread_id&&String(__replyCtx.tid)===String(data.thread_id))?__replyCtx:null;
    const r2=await api('/api/deals/'+d.id+'/chat/send',{method:'POST',body:JSON.stringify({text:v,channel_id:curChannel,quoted_message_id:rc?rc.ext:null,quoted_preview:rc?rc.preview:null})});
    if(!r2.ok){ toast(r2.data&&r2.data.error?r2.data.error:'Не доставлено','i-info','#dc2626'); ta.value=v; return; }
    if(rc) clearReply();
    if(r2.data&&r2.data.thread_id) data.thread_id=r2.data.thread_id;
    data.messages=data.messages||[]; data.messages.push({id:(r2.data&&r2.data.id)||null,dir:'out',body:v,ts:(r2.data&&r2.data.ts)||Date.now(),channel_id:curChannel,ext_id:(r2.data&&r2.data.whatsapp&&r2.data.whatsapp.id)||null,reply_to:rc?rc.ext:null,reply_preview:rc?rc.preview:null}); dmApply(data.messages);
    const w=r2.data&&r2.data.whatsapp; toast(w&&w.sent?'Доставлено в WhatsApp':'Отправлено','i-send','var(--wa)');
  };
  ta.addEventListener('input',()=>{ ta.style.height='auto'; ta.style.height=Math.min(ta.scrollHeight,100)+'px'; });
  ta.addEventListener('keydown',e=>{ if(e.key==='Enter'&&!e.shiftKey&&!isTouch()){ e.preventDefault(); send(); } });
  sb.onclick=send;
  // авто-обновление входящих без перезагрузки страницы (пока карточка открыта и активна вкладка чата)
  const dmSig=(ms)=>{ const l=(ms||[]).length, last=(ms||[])[l-1]||{}; return l+':'+(last.ts||0)+':'+(last.edited_at||0)+':'+(last.deleted||0)+':'+(ms||[]).reduce((a,x)=>a+(x.reactions||''),''); };
  let __dmSig=dmSig(data.messages);
  const __dmPoll=setInterval(async()=>{
    if(!document.body.contains(box)){ clearInterval(__dmPoll); return; }
    const tab=bg.querySelector('#dmTabChat'); if(tab && tab.style.display==='none') return;
    const rr=await api('/api/deals/'+d.id+'/chat'); if(!rr.ok) return;
    const ms=(rr.data&&rr.data.messages)||[]; const sg=dmSig(ms);
    // Живое обновление — инкрементально, даже пока менеджер печатает ответ; без мигания и без сброса текста.
    if(sg!==__dmSig){ __dmSig=sg; if(rr.data&&rr.data.thread_id) data.thread_id=rr.data.thread_id; dmApply(ms); }
  }, 4000);
}
function dealCard(d){
  const card=el(`<div class="kcard ${d.type==='b2b'?'b2b':''}" draggable="true" data-id="${d.id}">
    <div class="kc-top"><div class="kc-client">${d.client}</div>${d.hot?`<span class="tag red">${ic('i-flame','sm')}</span>`:''}</div>
    <div class="kc-prod">${d.product}</div>
    <div class="kc-sum">${money(d.sum)}</div>
    <div class="kc-meta">
      <span class="tag ${d.src==='wa'?'wa':d.src==='ig'?'ig':'amber'}">${chLabel(d.src)}</span>
      ${d.promo?`<span class="tag green">${d.promo}</span>`:''}
      <span class="kc-days">${ic('i-clock','sm')} ${d.days}д</span>
    </div></div>`);
  card.addEventListener('dragstart',e=>{e.dataTransfer.setData('id',d.id);card.classList.add('dragging');});
  card.addEventListener('dragend',()=>card.classList.remove('dragging'));
  card.onclick=()=>dealModal(d);
  return card;
}
function dealModal(d){
  const prods=DB.products.slice(0,3);
  openModal(`<div class="modal-h"><div><h3>Сделка · ${d.client}</h3><div class="mh-sub">${d.type==='b2c'?'B2C розница':'B2B опт'} · этап «${d.stage}»</div></div>
    <button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="grid-2b">
      <div>
        <div class="fld"><label>Клиент</label><input value="${d.client}"></div>
        <div class="fld"><label>Ответственный</label><input value="${d.mgr}"></div>
        <div class="fld"><label>Канал входа лида</label><input value="${chLabel(d.src)}"></div>
        <div class="fld"><label>Промокод / акция</label><select><option>${d.promo||'— без промокода —'}</option>${DB.promos.filter(p=>p.status==='активна').map(p=>`<option>${p.code} (−${p.disc}%)</option>`).join('')}</select></div>
      </div>
      <div>
        <h4 class="muted" style="font-size:11px;text-transform:uppercase;letter-spacing:.5px;margin-bottom:9px">Товары (каталог 1С)</h4>
        ${prods.map(p=>`<div class="ob-item"><div class="ob-n">${p.name}<div class="muted2" style="font-size:11px">остаток 1С: ${p.stock} шт</div></div><input class="ob-q" value="1"><span class="ob-rm">${money(p.price)}</span></div>`).join('')}
        <div class="ob-tot"><span>Скидка ${d.promo?'(промокод)':''}</span><b>${d.promo?'−'+money(d.sum*0.1):'0'}</b></div>
        <div class="ob-tot"><span>Доставка</span><b>${money(150)}</b></div>
        <div class="ob-tot grand"><span>Итого</span><b>${money(d.sum)}</b></div>
      </div>
    </div>
    <div class="note section-gap">${ic('i-info','sm')} Рентабельность по чеку считается в CRM: расход на доставку ${money(150)}, маржа ~${money(d.sum*0.28)}. В 1С уходит итоговая цена со скидкой.</div>
    <h4 class="muted section-gap" style="font-size:11px;text-transform:uppercase;letter-spacing:.5px;margin-bottom:11px">Журнал изменений</h4>
    <div class="timeline">
      ${tl('#10b981','i-plus','Сделка создана из лида '+chLabel(d.src),'2 дня назад')}
      ${tl('#2563eb','i-edit','Добавлены товары из каталога 1С','вчера 14:20')}
      ${tl('#7c3aed','i-funnel','Перемещена в «'+d.stage+'»','сегодня 10:42')}
    </div>
  </div>
  <div class="modal-f">
    <button class="btn" onclick="toast('WhatsApp-диалог встроен в карточку','i-chat','var(--wa)')">${ic('i-chat','sm')} Открыть переписку</button>
    <button class="btn primary" onclick="closeModal();toast('Заказ сформирован и передан в 1С','i-cart')">${ic('i-cart','sm')} Сформировать заказ → 1С</button>
  </div>`,'wide');
}
const tl=(col,i,t,d)=>`<div class="tl-item"><div class="tl-dot" style="background:${col}22;color:${col}">${ic(i,'sm')}</div><div class="tl-c"><div class="tl-t">${t}</div><div class="tl-d">${d}</div></div></div>`;
function newDeal(){openModal(`<div class="modal-h"><div><h3>Новая сделка</h3><div class="mh-sub">${state.funnel==='b2c'?'B2C розница':'B2B опт'}</div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b"><div class="fld"><label>Клиент</label><input placeholder="ФИО или название"></div>
  <div class="fld-row"><div class="fld"><label>Телефон</label><input placeholder="+996"></div><div class="fld"><label>Канал</label><select><option>WhatsApp · Центр</option><option>Instagram</option><option>Сайт Reliney</option></select></div></div>
  <div class="fld"><label>Ответственный</label><select><option>Айгуль</option><option>Нурлан</option><option>Бекзат</option></select></div></div>
  <div class="modal-f"><button class="btn" onclick="closeModal()">Отмена</button><button class="btn primary" onclick="closeModal();toast('Сделка создана в этапе «Заявка»')">Создать</button></div>`);}

// ---------- CLIENTS ----------
PAGES.clients=async(c)=>{
  const clStores=await fetchStores();
  const tbar=el(`<div class="toolbar">
    <div class="fld-in">${ic('i-search','sm')}<input placeholder="Поиск по ФИО, телефону, коду, ИНН…" data-cl="q"></div>
    <select class="sel" data-cl="seg"><option value="">Все сегменты</option><option value="b2c">B2C · розница</option><option value="b2b">B2B · опт</option><option value="online">Онлайн</option><option value="doctor">Врачи-партнёры</option><option value="supplier">Поставщики</option></select>
    <select class="sel" data-cl="onec" title="Статус в 1С"><option value="">Статус 1С: все</option><option value="in1c">✅ В 1С</option><option value="draft">📝 Черновик</option><option value="queued">🕒 В очереди</option></select>
    ${storeSelectHtml(clStores,'','class="sel" data-cl="store" title="Покупали в точке"','Покупали: все точки')}
    <select class="sel" data-cl="sort" title="Сортировка"><option value="">А-Я</option><option value="name_desc">Я-А</option><option value="dob">По дате рождения</option></select>
    <select class="sel" data-cl="bmonth" title="Дни рождения в выбранном месяце"><option value="">Дни рождения: —</option>${['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'].map((m,i)=>`<option value="${i+1}">🎂 ${m}</option>`).join('')}</select>
    <div class="spacer"></div>
    <span class="ph-sub" data-cl="cnt"></span>
    <button class="btn" id="clExport" title="Выгрузить в CSV (открывается в Excel)">${ic('i-doc','sm')} Экспорт</button>
    <button class="btn primary" id="newClientBtn">${ic('i-plus','sm')} Клиент</button>
  </div>`);
  c.appendChild(tbar);
  const segCards=el(`<div class="cards-row section-gap"></div>`);
  c.appendChild(segCards);
  const panel=el(`<div class="panel section-gap"><table class="tbl"><thead><tr>
    <th>Клиент</th><th>Телефон</th><th>Код 1С</th><th>Дата рождения</th><th>Сегмент</th><th>Роль</th></tr></thead><tbody><tr><td colspan="6" class="muted2" style="font-size:13px">Загрузка…</td></tr></tbody></table></div>`);
  const fmtDob=(d)=>{ if(!d)return''; const s=String(d).slice(0,10); const m=s.match(/^(\d{4})-(\d{2})-(\d{2})/); return m?`${m[3]}.${m[2]}.${m[1]}`:s; };
  const tb=panel.querySelector('tbody'), cnt=tbar.querySelector('[data-cl=cnt]'), qInput=tbar.querySelector('[data-cl=q]'), segSel=tbar.querySelector('[data-cl=seg]');
  const segTag=(s)=>{ const m={b2c:'green',b2b:'blue',doctor:'pink',supplier:'amber'},t={b2c:'B2C',b2b:'B2B',doctor:'врач',supplier:'поставщик'}; return s?`<span class="tag ${m[s]||''}">${t[s]||s}</span>`:'—'; };
  const roleTags=(r)=> ((r.is_buyer?'<span class="tag green">покупатель</span>':'')+(r.is_supplier?'<span class="tag amber">поставщик</span>':''))||'—';
  function rowLive(r){ return `<td><div class="cell-name"><span class="avatar-xs" style="background:${avBg(r.name||'?')}">${initials(r.name||'?')}</span><div>${esc(r.name||'—')}${r.pending?(' <span class="tag '+(r.sync_status==='queued_1c'?'blue':'amber')+'" style="font-size:9px;padding:0 6px">'+(r.sync_status==='queued_1c'?'в очереди 1С':'черновик')+'</span>'):''}</div></div></td>
    <td>${esc(r.phone||'—')}</td><td class="muted2">${r.pending?'<span class="muted2">не в 1С</span>':esc(r.code||'—')}</td><td class="muted">${r.dob?esc(fmtDob(r.dob)):'—'}</td>
    <td>${segTag(r.segment)}${r.online?' <span class="tag cyan" title="Покупает онлайн (WhatsApp / сайт)">онлайн</span>':''}</td><td>${roleTags(r)}</td>`; }
  async function loadSegments(){
    const r=await api('/api/1c/segments');
    if(!r.ok){ segCards.innerHTML=''; return; }
    const rev=r.data.revenue||{}, n=r.data.counts||{};
    segCards.innerHTML =
      dashKpi('i-users','#10b981','Розница · B2C',money(rev.b2c||0),(n.b2c||0)+' '+plural(n.b2c||0,'клиент','клиента','клиентов'),0)
      + dashKpi('i-truck','#2563eb','Опт · B2B',money(rev.b2b||0),(n.b2b||0)+' '+plural(n.b2b||0,'клиент','клиента','клиентов'),0)
      + dashKpi('i-phone','#0891b2','Онлайн',money(rev.online||0),(n.online||0)+' '+plural(n.online||0,'клиент','клиента','клиентов'),0)
      + dashKpi('i-tooth','#db2777','Врачи-партнёры',money(rev.doctor||0),(n.doctor||0)+' '+plural(n.doctor||0,'врач','врача','врачей'),0);
    const set=(v,base,c2)=>{ const o=[...segSel.options].find(o=>o.value===v); if(o&&c2!=null)o.textContent=base+' ('+c2+')'; };
    set('b2c','B2C · розница',n.b2c); set('b2b','B2B · опт',n.b2b); set('online','Онлайн',n.online); set('doctor','Врачи-партнёры',n.doctor); set('supplier','Поставщики',n.supplier);
  }
  function rowDemo(cl){ const type=Array.isArray(cl.type)?cl.type:[]; return `<td><div class="cell-name"><span class="avatar-xs" style="background:${avBg(cl.name)}">${initials(cl.name)}</span><div>${esc(cl.name)}</div></div></td>
    <td>${esc(cl.phone||'—')}</td><td class="muted2">${esc(cl.card||'—')}</td><td class="muted">—</td>
    <td>${type.map(t=>`<span class="tag" style="margin:1px">${esc(t)}</span>`).join('')}</td><td>${esc(cl.mgr||'—')}</td>`; }
  const pager=el(`<div class="row section-gap" style="justify-content:center;gap:12px" hidden>
    <button class="btn sm" data-pg="prev">‹ Назад</button>
    <span class="muted" style="font-size:13px" data-pg="info"></span>
    <button class="btn sm" data-pg="next">Вперёд ›</button></div>`);
  const pgInfo=pager.querySelector('[data-pg=info]'), pgPrev=pager.querySelector('[data-pg=prev]'), pgNext=pager.querySelector('[data-pg=next]');
  const PAGE=100; let offset=0, total=0;
  function renderPager(shown,isDemo){
    if(isDemo||total<=PAGE){ pager.hidden=true; return; }
    pager.hidden=false; pgInfo.textContent=(offset+1)+'–'+(offset+shown)+' из '+total;
    pgPrev.disabled=offset<=0; pgNext.disabled=offset+PAGE>=total;
  }
  async function load(){
    const q=qInput.value.trim(), seg=segSel.value, sv=tbar.querySelector('[data-cl=store]').value, sort=(tbar.querySelector('[data-cl=sort]')||{}).value||'', bm=(tbar.querySelector('[data-cl=bmonth]')||{}).value||'', oc=(tbar.querySelector('[data-cl=onec]')||{}).value||'';
    const r=await api('/api/1c/contractors?limit='+PAGE+'&offset='+offset+(seg?('&segment='+seg):'')+(q?('&q='+encodeURIComponent(q)):'')+(sv?('&store='+encodeURIComponent(sv)):'')+(sort?('&sort='+sort):'')+(bm?('&birth_month='+bm):'')+(oc?('&onec='+oc):''));
    if(!r.ok){
      cnt.textContent = r.status===401?'демо · войдите' : r.status===403?'демо · нужен доступ' : 'демо · нет связи';
      tb.innerHTML=''; DB.clients.forEach(cl=>{ const tr=el(`<tr class="clickable">${rowDemo(cl)}</tr>`); tr.onclick=()=>clientModal(cl); tb.appendChild(tr); });
      renderPager(0,true); return;
    }
    const items=r.data.items||[]; total=r.data.total!=null?r.data.total:items.length;
    cnt.textContent = total+' '+plural(total,'клиент','клиента','клиентов')+' · 1С';
    tb.innerHTML='';
    if(!items.length){ tb.innerHTML='<tr><td colspan="6" class="muted2" style="font-size:13px;padding:18px">Ничего не найдено</td></tr>'; renderPager(0,false); return; }
    items.forEach(x=>{ const tr=el(`<tr class="clickable">${rowLive(x)}</tr>`); tr.onclick=async()=>{ if(x.pending){ if(!x.crm_id){ toast('Черновик без id','i-info','#d97706'); return; } const rr=await api('/api/clients/'+x.crm_id); if(rr.ok&&rr.data&&rr.data.item){ newClientModal(load, rr.data.item); } else toast('Не удалось открыть черновик','i-x','#dc2626'); } else contractorModal(x); }; tb.appendChild(tr); });
    renderPager(items.length,false);
  }
  let qt=null;
  qInput.addEventListener('input',()=>{clearTimeout(qt);qt=setTimeout(()=>{offset=0;load();},300);});
  segSel.onchange=()=>{offset=0;load();};
  tbar.querySelector('[data-cl=store]').onchange=()=>{offset=0;load();};
  tbar.querySelector('[data-cl=sort]').onchange=()=>{offset=0;load();};
  tbar.querySelector('[data-cl=bmonth]').onchange=()=>{offset=0;load();};
  tbar.querySelector('[data-cl=onec]').onchange=()=>{offset=0;load();};
  tbar.querySelector('#newClientBtn').onclick=()=>newClientModal(load);
  tbar.querySelector('#clExport').onclick=(e)=>withExport(e.currentTarget,async()=>{
    const q=qInput.value.trim(), seg=segSel.value, sv=tbar.querySelector('[data-cl=store]').value, sort=(tbar.querySelector('[data-cl=sort]')||{}).value||'', bm=(tbar.querySelector('[data-cl=bmonth]')||{}).value||'', oc=(tbar.querySelector('[data-cl=onec]')||{}).value||'';
    const params={}; if(seg)params.segment=seg; if(q)params.q=q; if(sv)params.store=sv; if(sort)params.sort=sort; if(bm)params.birth_month=bm; if(oc)params.onec=oc;
    const raw=await fetchAllPaged('/api/1c/contractors',params);
    const seen=new Set(), rows=[]; for(const r of raw){ const k=r.ref_key||('crm:'+(r.crm_id||'')); if(seen.has(k))continue; seen.add(k); rows.push(r); }
    if(!rows.length){ toast('Нет данных для экспорта','i-info'); return; }
    const segName={b2c:'B2C',b2b:'B2B',doctor:'Врач',supplier:'Поставщик'};
    const headers=['Клиент','Телефон','Код 1С','ИНН','Дата рождения','Сегмент','Онлайн','Покупатель','Поставщик','Статус 1С'];
    const data=rows.map(r=>[r.name||'', r.phone||'', r.pending?'':(r.code||''), r.inn||'', fmtDob(r.dob), segName[r.segment]||r.segment||'', r.online?'да':'', r.is_buyer?'да':'', r.is_supplier?'да':'', r.pending?(r.sync_status==='queued_1c'?'в очереди 1С':'черновик'):'в 1С']);
    downloadCSV('Клиенты_'+csvStamp()+'.csv', headers, data);
    toast('Выгружено клиентов: '+rows.length,'i-check2');
  });
  pgPrev.onclick=()=>{ if(offset>0){offset=Math.max(0,offset-PAGE);load();$('#content').scrollTop=0;} };
  pgNext.onclick=()=>{ if(offset+PAGE<total){offset+=PAGE;load();$('#content').scrollTop=0;} };
  window.__reloadClients=load; load(); loadSegments();
  c.appendChild(panel); c.appendChild(pager);
  c.appendChild(el(`<div class="note section-gap">${ic('i-info','sm')} База клиентов — контрагенты из 1С. Сегмент: B2C (физлица, розница) · B2B (юр.лица и ИП, опт) · Врачи-партнёры · Поставщики. <b>Онлайн</b> — доп. метка: клиент покупал через онлайн-канал (WhatsApp / сайт), ставится автоматически по источнику сделки и не зависит от B2C/B2B. Выручка по сегментам — из регистра «Продажи» 1С. Синхронизация раз в 30 мин.</div>`));
};
// Редактор списка телефонов (несколько номеров; первый — основной). п.5
function makePhoneList(box, phones){
  let arr=(phones&&phones.length)?phones.slice():[''], cb=null;
  function render(){
    box.innerHTML=arr.map((p,i)=>`<div class="row" style="gap:6px;margin-bottom:6px"><input data-pi="${i}" value="${esc(p)}" placeholder="${i===0?'+996 XXX XXX XXX (основной)':'доп. номер'}" autocomplete="off" style="flex:1">${arr.length>1?`<button type="button" class="btn sm" data-pd="${i}" title="Удалить номер" style="flex:none;color:var(--red)">${ic('i-x','sm')}</button>`:''}</div>`).join('')
      +`<button type="button" class="btn sm" data-pa style="margin-top:2px">${ic('i-plus','sm')} ещё номер</button>`;
    box.querySelectorAll('[data-pi]').forEach(inp=>{ inp.oninput=e=>{ arr[+e.target.dataset.pi]=e.target.value; if(cb)cb(); }; });
    box.querySelectorAll('[data-pd]').forEach(b=>b.onclick=()=>{ arr.splice(+b.dataset.pd,1); if(!arr.length)arr=['']; render(); if(cb)cb(); });
    box.querySelector('[data-pa]').onclick=()=>{ arr.push(''); render(); };
  }
  render();
  return { get:()=>arr.map(p=>String(p||'').trim()).filter(Boolean), onChange:f=>{cb=f;}, set:a=>{arr=(a&&a.length)?a.slice():['']; render();} };
}
function contractorModal(r){
  setEntityHash('clients', r.ref_key);
  const bg=openModal(`<div class="modal-h"><div class="cell-name"><span class="avatar-xs" style="width:40px;height:40px;font-size:14px;background:${avBg(r.name||'?')}">${initials(r.name||'?')}</span>
    <div><h3>${esc(r.name||'—')}</h3><div class="mh-sub">${esc(r.code||'')} · ${r.kind==='ЮридическоеЛицо'?'юр.лицо':r.kind==='ФизическоеЛицо'?'физ.лицо':'—'}</div></div></div>
    <button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="fld"><label>Телефоны ${r.ref_key?'<span class="muted2">(доп. номера — в CRM; в 1С уйдут на этапе записи)</span>':''}</label><div data-ce="phones"></div></div>
    <div class="fld"><label>Имя / Наименование</label><input data-ce="name" value="${esc(r.name||'')}"></div>
    <div class="grid-2b">
      <div class="fld"><label>Код 1С <span class="muted2">(только чтение)</span></label><input value="${esc(r.code||'')}" disabled></div>
      <div class="fld"><label>Дата рождения</label><input data-ce="dob" type="date" value="${esc((r.dob||'').slice(0,10))}"></div>
    </div>
    <div class="fld" style="margin-top:10px"><label>Роль и сегмент ${r.ref_key?'<span class="muted2">(сохранится в 1С)</span>':''}</label>
      <div class="row" style="gap:18px;flex-wrap:wrap;padding:2px 0">
        <label class="ck" style="display:inline-flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" data-ce="is_buyer" ${r.is_buyer?'checked':''} ${r.ref_key?'':'disabled'}> Покупатель</label>
        <label class="ck" style="display:inline-flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" data-ce="is_supplier" ${r.is_supplier?'checked':''} ${r.ref_key?'':'disabled'}> Поставщик</label>
        <label class="ck" style="display:inline-flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" data-ce="is_doctor" ${(r.is_doctor||r.segment==='doctor')?'checked':''} ${r.ref_key?'':'disabled'}> Врач-партнёр</label>
      </div>
      <div class="muted2" style="font-size:11px;margin-top:3px">B2B/B2C определяется типом (юр./физ. лицо) автоматически. «Врач» — перенос в группу врачей 1С.</div></div>
    <div class="panel section-gap" style="margin-top:14px"><div class="panel-h" style="flex-wrap:wrap;gap:8px"><h3>${ic('i-money','sm')} История покупок · 1С</h3><div style="margin-left:auto;display:flex;align-items:center;gap:6px"><input type="date" id="cmFrom" class="sel" style="padding:4px 7px;font-size:12px" title="С даты"><span class="muted2">—</span><input type="date" id="cmTo" class="sel" style="padding:4px 7px;font-size:12px" title="По дату"><button class="btn sm" id="cmHistReset" title="Сбросить период">${ic('i-x','sm')}</button><span class="ph-sub" id="cmHistSub">загрузка…</span></div></div>
      <div id="cmLoyalty"></div>
      <div id="cmHist"><div class="muted2" style="padding:14px;font-size:13px">Загрузка…</div></div></div>
  </div>
  <div class="modal-f">${TELEPHONY_ON?`<button class="btn" id="ceCallBtn" title="Позвонить">${ic('i-phone','sm')} Позвонить</button>`:''}${r.ref_key?`<button class="btn primary" id="ceSave">${ic('i-check2','sm')} Сохранить (→ 1С)</button>`:''}<button class="btn" onclick="closeModal()">Закрыть</button></div>`,'wide');
  const cePhones=makePhoneList(bg.querySelector('[data-ce=phones]'), r.phone?[r.phone]:[]);
  { const cb=bg.querySelector('#ceCallBtn'); if(cb) cb.onclick=()=>{ const ph=(cePhones&&cePhones.get&&cePhones.get()[0])||r.phone; crmCall(ph,{customerId:r.ref_key,contactName:r.name||''}); }; }
  if(r.ref_key) api('/api/1c/contractors/'+encodeURIComponent(r.ref_key)+'/phones').then(pr=>{ if(pr.ok&&pr.data.phones&&pr.data.phones.length) cePhones.set(pr.data.phones); });
  if(r.ref_key){ const sb=bg.querySelector('#ceSave'); if(sb) sb.onclick=async()=>{
    const name=bg.querySelector('[data-ce=name]').value.trim(), phones=cePhones.get(), inn=(r.inn||''), dob=bg.querySelector('[data-ce=dob]').value;
    const is_buyer=bg.querySelector('[data-ce=is_buyer]').checked, is_supplier=bg.querySelector('[data-ce=is_supplier]').checked, is_doctor=bg.querySelector('[data-ce=is_doctor]').checked;
    if(!name){ toast('Имя не может быть пустым','i-info','#d97706'); return; }
    sb.disabled=true; const old=sb.innerHTML; sb.textContent='Сохранение…';
    const rr=await api('/api/1c/contractors/'+encodeURIComponent(r.ref_key)+'/edit',{method:'POST',body:JSON.stringify({name,phones,inn,dob,is_buyer,is_supplier,is_doctor})});
    sb.disabled=false; sb.innerHTML=old;
    if(!rr.ok){ toast(rr.data&&rr.data.error?rr.data.error:'Ошибка сохранения','i-x','#dc2626'); return; }
    closeModal(); toast('Сохранено — уйдёт в 1С при следующем обмене','i-check2'); if(window.__reloadClients)window.__reloadClients();
  }; }
  loadContractorHistory(r);
}
function loyaltyBannerHtml(L){
  if(!L) return '';
  const tiers=L.tiers||[], total=L.total||0, lvl=L.level||0, pct=L.pct||0;
  // прогресс = насколько накоплено приблизилось к следующему порогу (от нуля): 51 345 из 60 000 ≈ 86%
  const prog=L.next? Math.min(100,Math.max(3,Math.round(total/Math.max(1,L.next.min)*100))) : 100;
  const cardBadge=L.has_card?'<span class="lb-badge ok">✓ карта есть</span>':(lvl>0?'<span class="lb-badge warn">выдать карту</span>':'');
  const head=lvl>0?`Уровень ${lvl} · кэшбэк <b>${pct}%</b>`:'Пока без накопительной карты';
  const nextLine=L.next?`до ${L.next.pct}% не хватает <b>${money(L.next.remaining)}</b>`:(lvl>0?'максимальный уровень 🎉':'');
  return `<div class="loy-banner lv${lvl}">
    <div class="lb-top"><span class="lb-title">🏅 Накопительная карта</span>${cardBadge}</div>
    <div class="lb-head">${head}</div>
    <div class="lb-sum">Накоплено <b>${money(total)}</b></div>
    ${(L.points!=null&&(L.has_card||L.points>0))?`<div class="lb-pts">${ic('i-gift','sm')} Баллов на карте: <b>${(L.points||0).toLocaleString('ru-RU')}</b></div>`:''}
    <div class="lb-bar"><div class="lb-fill" style="width:${prog}%"></div></div>
    ${nextLine?`<div class="lb-next muted2">${nextLine}</div>`:''}
  </div>`;
}
async function loadContractorHistory(r){
  const box=document.getElementById('cmHist'), sub=document.getElementById('cmHistSub'), lb=document.getElementById('cmLoyalty');
  if(!box) return;
  if(lb) lb.innerHTML='';
  if(!r.ref_key){ if(sub)sub.textContent=''; box.innerHTML='<div class="muted2" style="padding:14px;font-size:13px">Нет привязки к 1С</div>'; return; }
  const fromI=document.getElementById('cmFrom'), toI=document.getElementById('cmTo'), rstB=document.getElementById('cmHistReset');
  if(fromI) fromI.onchange=()=>loadContractorHistory(r);
  if(toI) toI.onchange=()=>loadContractorHistory(r);
  if(rstB) rstB.onclick=()=>{ if(fromI)fromI.value=''; if(toI)toI.value=''; loadContractorHistory(r); };
  const from=fromI&&fromI.value?fromI.value:'', to=toI&&toI.value?toI.value:'';
  const res=await api('/api/1c/sales?contractor='+encodeURIComponent(r.ref_key)+'&limit=200'+(from?'&from='+from:'')+(to?'&to='+to:''));
  if(!res.ok){ if(sub)sub.textContent=res.status===403?'нужен доступ':res.status===401?'войдите':'нет связи'; box.innerHTML='<div class="muted2" style="padding:14px;font-size:13px">История недоступна</div>'; return; }
  const it=res.data.items||[], docs=res.data.docs||0;
  const L=res.data.loyalty; if(lb) lb.innerHTML=(L&&(L.total>0||L.has_card))?loyaltyBannerHtml(L):'';
  if(sub) sub.textContent = it.length ? (money(res.data.total||0)+' · '+docs+' '+plural(docs,'документ','документа','документов')) : 'нет покупок';
  if(!it.length){ box.innerHTML='<div class="note section-gap" style="margin:14px">'+ic('i-info','sm')+(from||to?' За выбранный период покупок нет — измените даты или сбросьте период.':' Покупок, привязанных к этому клиенту, в 1С пока нет. Розничные продажи без дисконтной карты учитываются обезличенно.')+'</div>'; return; }
  box.innerHTML='<table class="tbl"><thead><tr><th>Дата</th><th>Товар</th><th class="num">Кол-во</th><th class="num">Сумма</th></tr></thead><tbody>'+it.map(x=>`<tr><td class="muted2">${esc((x.date||'').slice(0,10))}</td><td>${esc(x.name||'—')}</td><td class="num">${(x.qty||0).toLocaleString('ru-RU')}</td><td class="num">${money(x.amount||0)}</td></tr>`).join('')+'</tbody></table>';
}
async function newClientModal(onSaved, existing){
  const TYPES=['розница','опт','врач','дисконт','подписчик','партнёр'];
  const ex=existing||{}; const isEdit=!!ex.id; const exType=Array.isArray(ex.type)?ex.type:[];
  const users=await fetchUsers();
  const bg=openModal(`<div class="modal-h"><div><h3>${isEdit?'Клиент · черновик':'Новый клиент'}</h3><div class="mh-sub">Черновик — в 1С уходит только по кнопке «Отправить в 1С»</div></div>
    <button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="grid-2b">
      <div><div class="fld"><label>ФИО *</label><input data-nc="name" value="${esc(ex.name||'')}" placeholder="Иванова Анна"></div>
        <div class="fld"><label>Телефоны</label><div data-nc="phones"></div><div data-nc="dupwarn"></div></div>
        <div class="fld-row"><div class="fld"><label>Дата рождения</label><input data-nc="dob" type="date" value="${ex.dob?esc(String(ex.dob).slice(0,10)):''}"></div>
          <div class="fld"><label>ИНН <span class="muted2">(юр.лицо/ИП)</span></label><input data-nc="inn" value="${esc(ex.inn||'')}" placeholder="—"></div></div>
        <div class="fld-row"><div class="fld"><label>Дисконтная карта</label><input data-nc="card" value="${esc(ex.card||'')}" placeholder="—"></div>
          <div class="fld"><label>Источник лида</label><input data-nc="source" value="${esc(ex.source||'')}" placeholder="WhatsApp / сайт / рекомендация"></div></div></div>
      <div><div class="fld"><label>Тип клиента</label><div class="chips" data-nc="types">${TYPES.map(t=>`<span class="chip ${exType.includes(t)?'on':''}" data-t="${t}">${t}</span>`).join('')}</div></div>
        <div class="fld"><label>Ответственный менеджер</label>${userSelectHtml(users, ex.mgr||(isEdit?'':((AUTH.user||{}).name||'')), 'data-nc="mgr" class="sel" style="width:100%"')}</div></div>
    </div>
    <div class="modal-foot section-gap" style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap">
      <button class="btn" onclick="closeModal()">Отмена</button>
      <button class="btn" data-nc="draft">${ic('i-check2','sm')} Сохранить черновик</button>
      <button class="btn primary" data-nc="send">${ic('i-sync','sm')} Отправить в 1С</button>
    </div>
  </div>`,'wide');
  const sel=new Set(exType);
  bg.querySelectorAll('[data-nc=types] .chip').forEach(ch=>ch.addEventListener('click',()=>{
    const t=ch.dataset.t; if(sel.has(t)){sel.delete(t);ch.classList.remove('on');}else{sel.add(t);ch.classList.add('on');}
  }));
  const gv=k=>(bg.querySelector(`[data-nc=${k}]`)?.value||'').trim();
  const warnBox=bg.querySelector('[data-nc=dupwarn]');
  const phoneList=makePhoneList(bg.querySelector('[data-nc=phones]'), ex.phones||[]);
  const renderDupes=(dupes,withForce)=>{ if(!warnBox)return; if(!dupes||!dupes.length){ warnBox.innerHTML=''; return; }
    warnBox.innerHTML='<div class="dup-warn">'+ic('i-info','sm')+' Такой номер уже есть: '+dupes.map(d=>`<b>${esc(d.name||'—')}</b> <span class="muted2">(${d.source==='1c'?'1С':'CRM'})</span>`).join(', ')+(withForce?' <button class="btn sm" data-nc="force" style="margin-left:8px;color:var(--amber)">Всё равно создать</button>':'')+'</div>';
    if(withForce){ const fb=warnBox.querySelector('[data-nc=force]'); if(fb) fb.onclick=()=>doSave(true,false); } };
  let pt; phoneList.onChange(()=>{ clearTimeout(pt); const ph=phoneList.get();
    if(!ph.length || ph.join('').replace(/\D/g,'').length<6){ renderDupes([]); return; }
    pt=setTimeout(async()=>{ let all=[]; for(const p of ph){ if(p.replace(/\D/g,'').length<6) continue; const r=await api('/api/clients/check-phone?phone='+encodeURIComponent(p)); if(r.ok) all=all.concat(r.data.dupes||[]); }
      const seen=new Set(); all=all.filter(x=>{ const k=x.ref_key||x.id||x.name; if(seen.has(k))return false; seen.add(k); return true; }); renderDupes(all,false); },400); });
  async function doSave(force,to1c){
    const name=gv('name');
    if(!name){ toast('Укажите ФИО','i-info','#dc2626'); return; }
    const btns=[...bg.querySelectorAll('[data-nc=draft],[data-nc=send]')]; btns.forEach(b=>b.disabled=true);
    const body={ name, phones:phoneList.get(), card:gv('card'), source:gv('source'), mgr:gv('mgr'), dob:gv('dob')||null, inn:gv('inn'), type:[...sel], to_1c:!!to1c };
    if(force) body.force=true;
    const r=await api(isEdit?('/api/clients/'+ex.id):'/api/clients',{method:'POST',body:JSON.stringify(body)});
    btns.forEach(b=>b.disabled=false);
    if(r.status===409 && r.data&&r.data.dupes){ renderDupes(r.data.dupes,true); toast('Клиент с таким телефоном уже есть','i-info','#d97706'); return; }
    if(!r.ok){ toast(r.data?.error||'Не удалось сохранить','i-info','#dc2626'); return; }
    closeModal();
    toast(to1c?('«'+name+'» отправлен в 1С — появится после синхронизации'):('Черновик «'+name+'» сохранён'),'i-users');
    if(onSaved)onSaved();
  }
  bg.querySelector('[data-nc=draft]').onclick=()=>doSave(false,false);
  bg.querySelector('[data-nc=send]').onclick=()=>doSave(false,true);
}
function clientModal(cl){
  state.clientTab=0;
  const bg=openModal(clientModalHTML(cl),'wide');
  bg.addEventListener('click',e=>{const t=e.target.closest('.tab');if(t){state.clientTab=+t.dataset.t;$('.modal',bg).innerHTML=clientModalHTML(cl);}});
}
function clientModalHTML(cl){
  const tabs=['Профиль','История покупок · 1С','Переписка','Сделки','Подписка'];
  const clType=Array.isArray(cl.type)?cl.type:[];
  const clLoyalty=Array.isArray(cl.loyalty)?cl.loyalty:[];
  const clHistory=Array.isArray(cl.history)?cl.history:[];
  let body='';
  if(state.clientTab===0){
    body=`<div class="grid-2b">
      <div><div class="fld"><label>ФИО</label><input value="${esc(cl.name||'')}"></div>
      <div class="fld"><label>Телефон</label><input value="${esc(cl.phone||'')}"></div>
      <div class="fld-row"><div class="fld"><label>Дата рождения</label><input value="${esc(cl.dob||'')}"></div><div class="fld"><label>Дисконтная карта</label><input value="${esc(cl.card||'')}"></div></div>
      <div class="fld"><label>Ответственный менеджер</label><input value="${esc(cl.mgr||'')}"></div></div>
      <div><div class="fld"><label>Тип клиента</label><div class="chips">${['розница','опт','врач','дисконт','подписчик','партнёр'].map(t=>`<span class="chip ${clType.includes(t)?'on':''}">${t}</span>`).join('')}</div></div>
      <div class="fld"><label>Метки лояльности</label><div class="chips">${['постоянный','новый','не хочет рассылок','заинтересован в подписке'].map(t=>`<span class="chip ${clLoyalty.includes(t)?'on':''}">${t}</span>`).join('')}</div></div>
      <div class="fld"><label>Источник лида</label><input value="${esc(cl.source||'')}"></div></div>
    </div>`;
  } else if(state.clientTab===1){
    body=`<div class="note blue">${ic('i-sync','sm')} История покупок подтягивается из 1С автоматически. LTV: <b>${money(cl.ltv||0)}</b> · сделок: ${cl.deals!=null?cl.deals:'—'}</div>
    ${clHistory.length?`<div class="timeline section-gap">${clHistory.map(h=>tl('#16a34a','i-cart',h.t,h.d)).join('')}</div>`:`<div class="empty section-gap">${ic('i-cart')}<div>Истории покупок пока нет</div></div>`}`;
  } else if(state.clientTab===2){
    body=`<div class="note">${ic('i-chat','sm')} Единая лента: WhatsApp + Instagram Direct + комментарии менеджеров — в одной карточке.</div>
    <div class="timeline section-gap">
      ${tl('var(--wa)','i-phone','«Беру обе щётки, когда заберу?»','WhatsApp · Центр · 10:42')}
      ${tl('#2563eb','i-edit','Менеджер Айгуль: «Уточнила доставку»','внутр. комментарий · 10:45')}
      ${tl('var(--ig)','i-chat','«А подгузники 3 размер есть?»','Instagram · вчера')}
    </div>`;
  } else if(state.clientTab===3){
    const ds=DB.deals.filter(d=>d.client.includes(cl.name.split(' ')[0])||d.client===cl.name);
    body=ds.length?`<table class="tbl"><thead><tr><th>Сделка</th><th>Этап</th><th>Канал</th><th class="num">Сумма</th></tr></thead><tbody>
      ${ds.map(d=>`<tr><td>${d.product}</td><td><span class="tag blue">${d.stage}</span></td><td>${chLabel(d.src)}</td><td class="num">${money(d.sum)}</td></tr>`).join('')}</tbody></table>`
      :`<div class="empty">${ic('i-funnel')}<div>Активных сделок нет</div></div>`;
  } else {
    body=cl.sub?`<div class="list-card"><div class="row"><div class="k-ic" style="width:40px;height:40px;border-radius:11px;background:#7c3aed22;color:#c4b5fd;display:grid;place-items:center">${ic('i-repeat')}</div>
      <div><div style="font-weight:700">Активная подписка</div><div class="muted" style="font-size:12.5px">Авто-заказ набора каждые N месяцев · списание из 1С</div></div><span class="tag green" style="margin-left:auto">активна</span></div>
      <div class="grid-3 section-gap">
        <div><div class="muted" style="font-size:11px">Набор</div><div style="font-weight:600">Полость рта · базовый</div></div>
        <div><div class="muted" style="font-size:11px">Периодичность</div><div style="font-weight:600">3 месяца</div></div>
        <div><div class="muted" style="font-size:11px">Следующая отгрузка</div><div style="font-weight:600">12.08.2026</div></div>
      </div></div>
      <div class="note section-gap">${ic('i-info','sm')} За 7 дней до отгрузки клиент получит напоминание с возможностью приостановить или отменить.</div>`
      :`<div class="empty">${ic('i-repeat')}<div>Подписки нет</div><button class="btn primary" style="margin-top:14px" onclick="toast('Карточка подписки создана','i-repeat','#7c3aed')">${ic('i-plus','sm')} Оформить подписку</button></div>`;
  }
  return `<div class="modal-h"><div class="cell-name"><span class="avatar-xs" style="width:40px;height:40px;font-size:14px;background:${avBg(cl.name)}">${initials(cl.name)}</span>
    <div><h3>${esc(cl.name)}</h3><div class="mh-sub">${esc(cl.phone||'—')} · ${(cl.card&&cl.card!=='—')?'карта '+esc(cl.card):'без карты'}</div></div></div>
    <button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b"><div class="tabs" style="margin-bottom:18px">${tabs.map((t,i)=>`<button class="tab ${state.clientTab===i?'on':''}" data-t="${i}">${t}</button>`).join('')}</div>${body}</div>`;
}

// ---------- INBOX ----------
PAGES.inbox=async(c)=>{ await liveInbox(c); };
const _legacyInboxDemo=(c)=>{   // старый демо-инбокс (не используется)
  const wrap=el(`<div class="inbox"></div>`);
  // channels
  const chBox=el(`<div class="ib-channels"></div>`);
  chBox.appendChild(el(`<div class="ib-ch-group">WhatsApp · GreenAPI</div>`));
  DB.channels.filter(c=>c.type==='wa').forEach(ch=>chBox.appendChild(chBtn(ch)));
  chBox.appendChild(el(`<div class="ib-ch-group">Instagram Direct</div>`));
  DB.channels.filter(c=>c.type==='ig').forEach(ch=>chBox.appendChild(chBtn(ch)));
  chBox.appendChild(el(`<div class="ib-ch-group">Формы сайтов</div>`));
  DB.channels.filter(c=>c.type==='wp').forEach(ch=>chBox.appendChild(chBtn(ch)));
  wrap.appendChild(chBox);
  // threads
  const thBox=el(`<div class="ib-threads"><div class="ib-search"><div class="fld-in">${ic('i-search','sm')}<input placeholder="Поиск диалога…"></div></div></div>`);
  DB.threads.forEach(t=>{
    const ch=DB.channels.find(x=>x.id===t.ch);
    const row=el(`<button class="thread ${state.thread===t.id?'on':''}" data-t="${t.id}">
      <div class="av" style="background:${t.av}">${initials(t.name)}<span class="src" style="background:${chColor(ch.type)}">${ic(chIcon(ch.type),'sm')}</span></div>
      <div class="ti"><div class="tn">${t.name} ${t.ai?'<span class="tag blue" style="padding:0 6px">AI</span>':''}</div><div class="tm">${t.last}</div></div>
      <div class="tt">${t.time}</div>${t.unread?`<span class="un">${t.unread}</span>`:''}</button>`);
    row.onclick=()=>{state.thread=t.id;renderPage();};thBox.appendChild(row);
  });
  wrap.appendChild(thBox);
  // chat
  const t=DB.threads.find(x=>x.id===state.thread)||DB.threads[0];
  const ch=DB.channels.find(x=>x.id===t.ch);
  const chat=el(`<div class="ib-chat">
    <div class="chat-h"><div class="av" style="background:${t.av}">${initials(t.name)}</div>
      <div><div style="font-weight:700;font-size:14px">${t.name}</div><div class="muted" style="font-size:11.5px">${ch.name} · ${chLabel(ch.type)} ${t.online?'· <span style="color:var(--accent)">онлайн</span>':''}</div></div>
      <div class="spacer"></div>
      <button class="btn sm" onclick="toast('Канал привязан к: '+'${ch.owner}','i-shield','var(--wa)')">${ic('i-shield','sm')} ${ch.owner}</button>
      <button class="btn sm primary" onclick="orderFromChat('${t.name.replace(/'/g,'')}')">${ic('i-cart','sm')} Заказ</button></div>
    <div class="chat-body" id="chatBody">
      <div class="day-sep">Сегодня</div>
      ${t.msgs.map(m=>`<div class="msg ${m.dir==='out'?'out':m.dir==='ai'?'ai':'in'}">${m.t}<div class="mt">${m.tm}</div></div>`).join('')}
    </div>
    <div class="chat-input">
      <button class="icon-btn" title="Файл">${ic('i-paperclip')}</button>
      <div class="ci-box"><input id="msgInput" placeholder="Сообщение в ${chLabel(ch.type)}…"></div>
      <button class="btn primary" onclick="sendMsg('${t.id}')">${ic('i-send','sm')}</button>
    </div></div>`);
  wrap.appendChild(chat);
  // context
  const cl=DB.clients.find(x=>t.name.includes(x.name.split(' ')[0]));
  wrap.appendChild(el(`<div class="ib-context">
    <div class="ctx-card"><h4>Клиент</h4>
      <div class="ctx-row"><span>Имя</span><b>${t.name}</b></div>
      <div class="ctx-row"><span>Канал</span><b>${ch.name}</b></div>
      <div class="ctx-row"><span>Менеджер</span><b>${ch.owner}</b></div>
      ${cl?`<div class="ctx-row"><span>Тип</span><b>${cl.type[0]}</b></div><div class="ctx-row"><span>LTV (из 1С)</span><b>${money(cl.ltv)}</b></div>`:'<div class="ctx-row"><span>Статус</span><b>Новый лид</b></div>'}
    </div>
    <div class="ctx-card"><h4>Быстрый заказ · остатки 1С</h4>
      ${DB.products.slice(0,3).map(p=>`<div class="ctx-row"><span>${p.name.slice(0,22)}…</span><b>${p.stock} шт</b></div>`).join('')}
      <button class="btn sm primary" style="width:100%;justify-content:center;margin-top:11px" onclick="orderFromChat('${t.name.replace(/'/g,'')}')">${ic('i-cart','sm')} Собрать заказ</button>
    </div>
    ${t.ai?`<div class="ctx-card"><h4>AI-агент</h4><div class="note blue" style="margin:0">${ic('i-bot','sm')} Ночью отвечал AI. Эскалировано консультанту утром — ждёт ответа.</div></div>`:''}
    <div class="ctx-card"><h4>Метки</h4><div class="chips">${['постоянный','подписка','no-рассылки','опт'].map(m=>`<span class="chip">${m}</span>`).join('')}</div></div>
  </div>`));
  c.appendChild(wrap);
  const cb=$('#chatBody');if(cb)cb.scrollTop=cb.scrollHeight;
};
// ---------- ЧАТЫ (live · омни-чат WhatsApp/GreenAPI) ----------
let __ibCur=null, __ibThreads=[], __ibMsgsCache={}, __ibDeal={}, __ibWrap=null, __ibChannelFilter=null, __ibAllowAudio=false, __ibChannels=[], __ibStores=[], __ibPollTimer=null;
let __ibTotal=0, __ibHasMore=false, __ibQuery='', __ibSearchT=null, __ibLoadingMore=false;
let __ibKind='';   // '' | 'direct' | 'comment' — фильтр Instagram: заявки vs комментарии под постами
let __ibUnreadOnly=false;   // «Только непрочитанные» — фильтр на сервере (unread=1)
const ibFilterQs=()=>(__ibQuery?('&q='+encodeURIComponent(__ibQuery)):'')+(__ibKind?('&kind='+__ibKind):'')+(__ibUnreadOnly?'&unread=1':'');
const IB_PAGE=60; // диалогов на страницу (пагинация «Показать ещё»)
// Непрочитанные — итоги с сервера по всем диалогам, без учёта страницы и фильтров. Раньше суммировали
// загруженную страницу (60 диалогов), и цифры «прыгали» при включении «Только непрочитанные».
let __ibUnreadBy=null, __ibUnreadTotal=null, __ibCommentsUnread=0;
function ibCounts(d){ if(d&&d.comments_unread!=null) __ibCommentsUnread=d.comments_unread; if(d&&d.unread_by_channel){ __ibUnreadBy=d.unread_by_channel; __ibUnreadTotal=d.unread_total||0; } }
function ibUnreadTotal(){ return __ibUnreadTotal!=null?__ibUnreadTotal:__ibThreads.reduce((a,t)=>a+(t.unread||0),0); }
function ibChUnread(id){ return __ibUnreadBy?(__ibUnreadBy[id||'']||0):__ibThreads.filter(t=>t.channel_id===id).reduce((a,t)=>a+(t.unread||0),0); }
function ibThreadsUrl(off){ return '/api/inbox/threads?limit='+IB_PAGE+'&offset='+(off||0)+ibFilterQs(); }
async function ibLoadMore(btn){ if(__ibLoadingMore)return; __ibLoadingMore=true; if(btn){btn.disabled=true;btn.textContent='Загрузка…';} const r=await api(ibThreadsUrl(__ibThreads.length)); __ibLoadingMore=false; if(r&&r.ok&&r.data&&Array.isArray(r.data.items)){ const have=new Set(__ibThreads.map(x=>x.id)); __ibThreads=__ibThreads.concat(r.data.items.filter(x=>!have.has(x.id))); ibCounts(r.data); __ibTotal=r.data.total||__ibThreads.length; __ibHasMore=!!r.data.has_more; ibRenderRows(); } else if(btn){ btn.disabled=false; btn.textContent='Показать ещё'; } }
async function ibSearchApply(q){ __ibQuery=(q||'').trim(); const r=await api(ibThreadsUrl(0)); if(!(r&&r.ok&&r.data&&Array.isArray(r.data.items)))return; __ibThreads=r.data.items; ibCounts(r.data); __ibTotal=r.data.total||__ibThreads.length; __ibHasMore=!!r.data.has_more; window.__inboxUnread=ibUnreadTotal(); renderNav(); ibRenderRows(); }
// --- Живое обновление чата без мигания и без сброса ввода ---
// Дорисовываем ТОЛЬКО новые сообщения и обновляем изменённые (реакции/правки/удаления) точечно,
// не перерисовывая весь чат и не трогая поле ввода. Работает даже пока пользователь печатает.
function chatNearBottom(box){ return !box || (box.scrollHeight - box.scrollTop - box.clientHeight) < 140; }
function ibMsgSig(m){ return String(m.body==null?'':m.body)+'|'+(m.edited_at||0)+'|'+(m.deleted?1:0)+'|'+(m.reactions||'')+'|'+(m.media_key||'')+'|'+(m.ad_ref?1:0); }
function chatReconcile(box, fresh, opts){
  if(!box) return false;
  const byE=replyMap(fresh);
  const idx=new Map();
  box.querySelectorAll('.'+opts.bubbleClass).forEach(n=>{ const k=n.getAttribute('data-mid')||''; const e=n.getAttribute('data-ext')||''; if(k)idx.set('id:'+k,n); if(e)idx.set('ex:'+e,n); });
  let empty=box.querySelector('.cw-empty'), touched=false;
  (fresh||[]).forEach(m=>{
    const idKey=(m.id!=null&&m.id!=='')?('id:'+m.id):null, exKey=m.ext_id?('ex:'+m.ext_id):null;
    const node=(idKey&&idx.get(idKey))||(exKey&&idx.get(exKey))||null;
    if(node){ if(node.getAttribute('data-sig')!==opts.sigOf(m)){ node.outerHTML=opts.renderBubble(m,byE); touched=true; } }
    else { if(empty){ empty.remove(); empty=null; } box.insertAdjacentHTML('beforeend', opts.renderBubble(m,byE)); touched=true; }
  });
  return touched;
}
// Бейдж «комментарий» + ссылка на пост Instagram (если сообщение — коммент под постом; ig_post = ссылка).
function igCommentHtml(m, esc){
  const post=httpUrl(m&&m.ig_post); if(!post) return '';
  return `<a href="${esc(post)}" target="_blank" rel="noopener" title="Открыть пост в Instagram" style="display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:700;padding:2px 8px;border-radius:7px;background:rgba(225,48,108,.14);color:var(--ig,#e1306c);margin-bottom:5px;text-decoration:none;white-space:nowrap">💬 комментарий · открыть пост ↗</a><br>`;
}
function ibMsgBubble(m, t, byE){
  try{
    const c=(__ibChannels.length>1 && m.dir==='out' && m.channel_id)?(__ibChannels.find(x=>x.id===m.channel_id)):null;
    let via=c?` <span class="cw-via">через ${esc(c.name||'WhatsApp')}</span>`:'';
    // ВХОДЯЩИЕ: показываем, НА КАКОЙ филиал клиент написал. Только если он писал в несколько номеров —
    // иначе плашка на каждом сообщении была бы лишним шумом.
    if(!via && m.dir==='in' && m.channel_id && t && Array.isArray(t.branches) && t.branches.length>1){
      const b=t.branches.find(x=>x.id===m.channel_id);
      if(b&&b.name) via=` <span class="cw-via">на ${esc(b.name)}</span>`;
    }
    const cls=m.dir==='out'?'out':m.dir==='ai'?'ai':'in';
    return `<div class="msg ${cls}" data-mid="${esc(String(m.id||''))}" data-ext="${esc(String(m.ext_id||''))}" data-sig="${esc(ibMsgSig(m))}">${adRefHtml(m)}${igCommentHtml(m,esc)}${replyBlockHtml(m,byE,esc)}${msgActBtn(m,t.id)}${msgReplyBtn(m,t.id)}${waMediaHtml(m)}${msgTxt(m,esc)}<div class="mt">${esc(cwFmtTimeFull(m.ts))}${msgWho(m,esc)}${via}</div>${reactionBadgeHtml(m,esc)}</div>`;
  }catch(e){ // одно «битое» сообщение не должно ронять весь чат
    const cls=(m&&m.dir==='out')?'out':(m&&m.dir==='ai')?'ai':'in';
    return `<div class="msg ${cls}" data-mid="${esc(String((m&&m.id)||''))}" data-ext="${esc(String((m&&m.ext_id)||''))}">${esc((m&&m.body)||'[сообщение]')}</div>`;
  }
}
function ibSyncOpen(){
  if(!ibAlive()) return;
  const t=__ibThreads.find(x=>x.id===__ibCur); if(!t) return;
  if(!(__ibWrap&&__ibWrap.querySelector('#ibChatBody'))) return;
  api('/api/inbox/threads/'+encodeURIComponent(t.id)+'/messages').then(r=>{
    if(!(r&&r.ok&&r.data&&Array.isArray(r.data.items))) return;
    if(!ibAlive() || __ibCur!==t.id) return;
    const box=__ibWrap.querySelector('#ibChatBody'); if(!box) return;
    __ibMsgsCache[t.id]=r.data.items;
    const near=chatNearBottom(box);
    const ch=chatReconcile(box, r.data.items, {bubbleClass:'msg', renderBubble:(m,byE)=>ibMsgBubble(m,t,byE), sigOf:ibMsgSig});
    if(ch && near) box.scrollTop=box.scrollHeight;
  }).catch(()=>{});
}
function ibAppendLocal(t){
  const box=__ibWrap&&__ibWrap.querySelector('#ibChatBody'); if(!box){ ibChat(); return; }
  chatReconcile(box, __ibMsgsCache[t.id]||[], {bubbleClass:'msg', renderBubble:(m,byE)=>ibMsgBubble(m,t,byE), sigOf:ibMsgSig});
  box.scrollTop=box.scrollHeight;
}
async function liveInbox(c){
  __ibWrap=el(`<div class="inbox"></div>`);
  __ibWrap.innerHTML='<div class="ib-threads"></div><div class="ib-chat"></div><div class="ib-context"></div>';
  c.appendChild(__ibWrap);
  __ibMsgsCache={}; __ibDeal={}; __ibQuery=''; __ibChannelFilter=null; __ibKind=''; __ibUnreadOnly=false;
  let r=await api(ibThreadsUrl(0)), tries=0;
  // при ошибке загрузки — НЕ показываем «нет диалогов», а авто-повторяем (транзиентный сбой)
  while(!(r&&r.ok&&r.data&&Array.isArray(r.data.items)) && tries<3 && ibAlive()){
    tries++;
    const tb=__ibWrap.querySelector('.ib-threads'); if(tb) tb.innerHTML=`<div class="empty" style="padding:34px 14px;text-align:center"><div>Загрузка диалогов…</div><div class="muted2" style="font-size:12px;margin-top:6px">попытка ${tries+1}</div></div>`;
    await new Promise(res=>setTimeout(res,1500));
    r=await api(ibThreadsUrl(0));
  }
  __ibThreads=(r&&r.ok&&r.data&&Array.isArray(r.data.items))?r.data.items:[]; if(r&&r.ok) ibCounts(r.data);
  __ibTotal=(r&&r.ok&&r.data&&r.data.total)||__ibThreads.length;
  __ibHasMore=!!(r&&r.ok&&r.data&&r.data.has_more);
  __ibAllowAudio=!!(r&&r.ok&&r.data&&r.data.allow_audio);
  __ibChannels=(r&&r.ok&&r.data&&Array.isArray(r.data.channels))?r.data.channels:[];
  if(__ibChannels.length>1) __ibStores=await fetchStores();
  window.__inboxUnread=ibUnreadTotal(); renderNav();
  __ibCur=null;  // не открываем диалог автоматически при входе в «Чаты» — иначе случайно обнуляется счётчик непрочитанных
  ibThreadList(); ibChat(); ibContext();
  if(__ibPollTimer) clearInterval(__ibPollTimer);
  __ibPollTimer=setInterval(ibPoll, 5000);
}
function ibAlive(){ return __ibWrap && document.body.contains(__ibWrap); }
function ibSig(){ return (__ibThreads||[]).map(t=>t.id+':'+(t.last_ts||0)+':'+(t.unread||0)+':'+(t.deal?t.deal.id+(t.deal.closed?'x':''):'')).join('|')+'#'+__ibCommentsUnread; }
async function ibPoll(){
  if(!ibAlive()){ if(__ibPollTimer){clearInterval(__ibPollTimer);__ibPollTimer=null;} return; }
  // обновляем ВЕСЬ загруженный диапазон (не только первую страницу), сохраняя текущий поиск
  const lim=Math.min(Math.max(__ibThreads.length,IB_PAGE),200);
  const r=await api('/api/inbox/threads?limit='+lim+'&offset=0'+ibFilterQs()); if(!(r&&r.ok&&r.data&&Array.isArray(r.data.items))) return;
  const before=ibSig(); const prevOpenTs=(__ibThreads.find(x=>x.id===__ibCur)||{}).last_ts||0;
  __ibThreads=r.data.items; ibCounts(r.data); __ibTotal=r.data.total||__ibThreads.length; __ibHasMore=!!r.data.has_more;
  if(ibSig()===before) return;
  window.__inboxUnread=ibUnreadTotal(); renderNav();
  ibRenderRows();  // только строки — поле поиска не пересоздаём, фокус/ввод сохраняются
  const hb=__ibWrap.querySelector('.ib-thead .b'); if(hb) hb.textContent=window.__inboxUnread||'';
  ibCommentsChip(); ibDealBtn();
  const openT=__ibThreads.find(x=>x.id===__ibCur);
  // Живое обновление открытого чата — инкрементально: не мигает и НЕ сбрасывает набранный текст.
  if(openT && (openT.last_ts||0)>prevOpenTs){ ibSyncOpen(); }
}
function ibChannels(){
  const box=__ibWrap&&__ibWrap.querySelector('.ib-channels'); if(!box)return;
  const totalUnread=ibUnreadTotal();
  // каналы (номера) из диалогов — разбивка показывается только если их больше одного
  const chMap=new Map();
  __ibThreads.forEach(t=>{ const k=t.channel_id||'_'; if(!chMap.has(k)) chMap.set(k,{id:t.channel_id||null,name:t.chName||'WhatsApp',unread:0}); chMap.get(k).unread+=(t.unread||0); });
  if(__ibUnreadBy) chMap.forEach(v=>{ v.unread=__ibUnreadBy[v.id||'']||0; });
  const chans=[...chMap.values()];
  const cur=__ibChannelFilter;
  let html=`<div class="ib-ch-group">WhatsApp · GreenAPI</div>
    <button class="ib-ch ${cur==null?'on':''}" data-ch=""><span class="ci" style="background:var(--wa)22;color:var(--wa)">${ic('i-phone','sm')}</span><span class="cn">Все диалоги</span>${totalUnread?`<span class="cb">${totalUnread}</span>`:''}</button>`;
  if(chans.length>1) html+=chans.map(ch=>`<button class="ib-ch ${cur===ch.id?'on':''}" data-ch="${esc(ch.id||'')}"><span class="ci" style="background:var(--wa)22;color:var(--wa)">${ic('i-phone','sm')}</span><span class="cn">${esc(ch.name)}</span>${ch.unread?`<span class="cb">${ch.unread}</span>`:''}</button>`).join('');
  box.innerHTML=html;
  box.querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>{ __ibChannelFilter=b.dataset.ch||null; ibChannels(); ibThreadList(); });
}
// Канал (номер) диалога: имя канала + хвост телефона + стабильный цвет — чтобы видеть, на какой номер переписка.
// Филиал диалога = канал ПОСЛЕДНЕГО сообщения. Раньше брали канал треда — он проставлялся при первом
// сообщении и «залипал»: клиент давно пишет в Медерову, а в списке значилась Ала-Арча.
function ibChanOf(t){ const id=t.last_ch_id||t.channel_id; return (__ibChannels||[]).find(c=>c.id===id) || null; }
// Остальные филиалы, куда клиент тоже писал (кроме текущего) — чтобы было видно, что диалог «общий».
function ibBranchesTag(t){
  const list=Array.isArray(t.branches)?t.branches:[]; if(list.length<2) return '';
  const cur=t.last_ch_id||t.channel_id;
  const others=list.filter(b=>b.id!==cur&&b.name);
  return others.length?`<span class="muted2" style="font-size:11px"> · также писал: ${others.map(b=>esc(b.name)).join(', ')}</span>`:'';
}
function ibChanColor(id){ const P=['#25d366','#2563eb','#7c3aed','#d97706','#db2777','#0891b2','#16a34a']; let h=0; const s=String(id||''); for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0; return P[h%P.length]; }
function ibChanTag(t){ if(!t.channel_id && !t.last_ch_id && !t.chName) return ''; const ch=ibChanOf(t); const nm=(ch&&ch.name)||t.chName||'WhatsApp'; const col=ibChanColor(t.last_ch_id||t.channel_id); return `<span class="ib-chtag" title="${esc((ch&&ch.phone)?('номер +'+ch.phone):nm)}" style="display:inline-block;font-size:10px;font-weight:700;padding:0 6px;border-radius:6px;background:${col}22;color:${col};white-space:nowrap;vertical-align:middle;margin-right:5px">${esc(nm)}</span>`; }
function ibChanNum(t){ const ch=ibChanOf(t); return ch&&ch.phone?('+'+ch.phone):''; }
function ibThreadList(){
  const box=__ibWrap&&__ibWrap.querySelector('.ib-threads'); if(!box)return;
  const unread=ibUnreadTotal();
  // Фильтр «по номеру»: чипы каналов (номеров). Показываем, когда номеров больше одного.
  const chans=(__ibChannels||[]).filter(ch=>ch&&ch.id);
  const chUnread=(id)=>ibChUnread(id);
  const chipRow=chans.length>1?`<div class="ib-chfilter" style="display:flex;gap:6px;flex-wrap:wrap;padding:8px 10px 2px">
      <button class="btn sm ${__ibChannelFilter==null?'primary':''}" data-chf="">Все номера${unread?(' · '+unread):''}</button>
      ${chans.map(ch=>{const u=chUnread(ch.id);return `<button class="btn sm ${__ibChannelFilter===ch.id?'primary':''}" data-chf="${esc(ch.id)}" title="${esc(ch.phone?('номер +'+ch.phone):'')}">${esc(ch.name||'WhatsApp')}${u?(' · '+u):''}</button>`;}).join('')}
    </div>`:'';
  const kindRow=`<div class="ib-kindfilter" style="display:flex;gap:6px;flex-wrap:wrap;padding:8px 10px 2px">
      <button class="btn sm ${!__ibKind?'primary':''}" data-ibk="">Все</button>
      <button class="btn sm ${__ibKind==='direct'?'primary':''}" data-ibk="direct" title="Переписки с живыми вопросами">Директ</button>
      <button class="btn sm ${__ibKind==='comment'?'primary':''}" data-ibk="comment" title="Только комментарии под постами. Число — диалоги, которые ещё не открывали">${ibCommentsLabel()}</button>
      <button class="btn sm ${__ibUnreadOnly?'primary':''}" data-ibunread="1" title="Показать только диалоги с непрочитанными сообщениями">Только непрочитанные</button>
    </div>`;
  box.innerHTML=`<div class="ib-thead"><span>Мессенджеры</span>${unread?`<span class="b">${unread}</span>`:''}</div>${chipRow}${kindRow}<div class="ib-search"><div class="fld-in">${ic('i-search','sm')}<input id="ibSearch" placeholder="Поиск: имя, телефон или слово из переписки…" value="${esc(__ibQuery||'')}"></div></div><div class="ib-rows"></div>`;
  box.querySelectorAll('[data-chf]').forEach(b=>b.onclick=()=>{ __ibChannelFilter=b.dataset.chf||null; ibThreadList(); });
  // Переключение «Все / Директ / Комментарии»: фильтрует НА СЕРВЕРЕ, иначе ломалась бы постраничная подгрузка
  { const ub=box.querySelector('[data-ibunread]'); if(ub) ub.onclick=async()=>{
    __ibUnreadOnly=!__ibUnreadOnly;
    const r=await api(ibThreadsUrl(0));
    if(r&&r.ok&&r.data&&Array.isArray(r.data.items)){ __ibThreads=r.data.items; ibCounts(r.data); __ibTotal=r.data.total||__ibThreads.length; __ibHasMore=!!r.data.has_more; }
    ibThreadList();
  }; }
  box.querySelectorAll('[data-ibk]').forEach(b=>b.onclick=async()=>{
    __ibKind=b.dataset.ibk||'';
    const r=await api(ibThreadsUrl(0));
    if(r&&r.ok&&r.data&&Array.isArray(r.data.items)){ __ibThreads=r.data.items; ibCounts(r.data); __ibTotal=r.data.total||__ibThreads.length; __ibHasMore=!!r.data.has_more; }
    ibThreadList();
  });
  const s=box.querySelector('#ibSearch'); if(s){ s.oninput=()=>{ clearTimeout(__ibSearchT); __ibSearchT=setTimeout(()=>ibSearchApply(s.value), 350); }; }
  ibRenderRows();
}
// Только строки диалогов (+ «Показать ещё») — вызывается при поиске/пагинации/поллинге, НЕ пересоздавая поле поиска (фокус сохраняется).
// Пометка диалога: клиент писал под постом (акции дают сотни таких) или всё же в директ.
function ibKindTag(t){
  if(!t.ig_comment) return '';
  const txt = t.ig_direct ? 'комм.+директ' : 'комментарий';
  return `<span style="background:rgba(124,58,237,.16);color:#a78bfa;border:1px solid rgba(124,58,237,.45);font-size:10px;padding:0 5px;border-radius:5px;margin-right:5px;white-space:nowrap">${txt}</span>`;
}
// «Сделка создана» — только у Instagram-диалогов (t.deal отдаёт сервер).
function ibDealTag(t){
  if(!t.deal) return '';
  return `<span style="background:rgba(22,163,74,.14);color:#22a55b;border:1px solid rgba(22,163,74,.4);font-size:10px;padding:0 5px;border-radius:5px;margin-right:5px;white-space:nowrap">${t.deal.closed?'сделка закрыта':'✓ сделка'}</span>`;
}
function ibCommentsLabel(){ return 'Комментарии'+(__ibCommentsUnread?(' · '+__ibCommentsUnread):''); }
function ibCommentsChip(){ const b=__ibWrap&&__ibWrap.querySelector('[data-ibk="comment"]'); if(b) b.textContent=ibCommentsLabel(); }
// Кнопка сделки в шапке Instagram-чата. Обновляем только её контейнер: полная перерисовка чата стёрла бы набранный текст.
function ibDealBtn(){
  const box=__ibWrap&&__ibWrap.querySelector('#ibDealBtn'); if(!box) return;
  const t=__ibThreads.find(x=>x.id===__ibCur);
  if(!t||t.ch!=='ig'||!allowedSections(state.role).includes('funnels')){ box.innerHTML=''; return; }
  const d=t.deal, open=d&&!d.closed;
  box.innerHTML=(d?(d.can_open?`<button class="btn sm" data-dopen>${ic('i-funnel','sm')} ${open?'Открыть сделку':'Прошлая сделка'}</button>`:'<span class="muted2" style="font-size:12px">сделка в другой воронке</span>'):'')
    +(open?'':`<button class="btn sm primary" data-dnew>${ic('i-funnel','sm')} Создать сделку</button>`);
  const o=box.querySelector('[data-dopen]'); if(o) o.onclick=()=>go('funnels',d.id);
  const n=box.querySelector('[data-dnew]'); if(n) n.onclick=()=>ibDealModal(t);
}
async function ibDealModal(t){
  const users=await fetchUsers();
  const last=(__ibMsgsCache[t.id]||[]).filter(m=>m.dir==='in'&&m.ig_post).pop();
  const post=last&&httpUrl(last.ig_post);
  const me=(AUTH.user||{}).name||'';
  const bg=openModal(`<div class="modal-h"><div><h3>Новая сделка из Instagram</h3><div class="mh-sub">Источник: ${t.ig_comment?'Instagram комментарий':'Instagram'}</div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    ${last?`<div class="note blue" style="display:block;margin-bottom:12px"><div style="white-space:pre-wrap;overflow-wrap:anywhere">«${esc(last.body||'')}»</div>${post?`<a href="${esc(post)}" target="_blank" rel="noopener noreferrer" style="font-size:12px">Открыть пост ↗</a>`:''}</div>`:''}
    <div class="fld"><label>Клиент</label><input data-id="name" value="${esc(t.title||'')}"></div>
    <div class="fld-row"><div class="fld"><label>Воронка</label><select data-id="funnel">${FUNNELS.map(f=>`<option value="${esc(f.id)}">${esc(f.name)}</option>`).join('')}</select></div>
    <div class="fld"><label>Ответственный</label>${userSelectHtml(users,users.some(u=>u.name===me)?me:'','data-id="mgr"')}</div></div>
    <div class="fld"><label>Примечание</label><input data-id="note" placeholder="Что нужно клиенту"></div>
  </div>
  <div class="modal-f"><button class="btn" onclick="closeModal()">Отмена</button><button class="btn primary" id="idSave">Создать сделку</button></div>`);
  const v=k=>bg.querySelector('[data-id='+k+']').value.trim(), save=bg.querySelector('#idSave');
  save.onclick=async()=>{
    if(!v('name')){ toast('Укажите клиента','i-info'); return; }
    save.disabled=true;
    const r=await api('/api/inbox/threads/'+encodeURIComponent(t.id)+'/deal',{method:'POST',body:JSON.stringify({client_name:v('name'),funnel:v('funnel'),mgr:v('mgr'),note:v('note')})});
    if(!r||!r.ok){ save.disabled=false; toast((r&&r.data&&r.data.error)||'Не удалось создать сделку','i-x','#dc2626'); return; }
    const cur=__ibThreads.find(x=>x.id===t.id)||t;   // список мог обновиться, пока окно было открыто
    cur.deal={id:r.data.id,closed:false,can_open:true};
    closeModal(); toast(r.data.existed?'Сделка по этому диалогу уже есть':'Сделка создана','i-funnel');
    if(ibAlive()){ ibRenderRows(); ibDealBtn(); }
  };
}
function ibRenderRows(){
  const box=__ibWrap&&__ibWrap.querySelector('.ib-rows'); if(!box)return;
  const flt=__ibChannelFilter?__ibThreads.filter(t=>t.channel_id===__ibChannelFilter):__ibThreads;
  const rows=flt.map(t=>{ const nm=t.title||t.phone||'Диалог'; const on=t.id===__ibCur?'on':'';
    return `<button class="thread ${on}" data-t="${esc(t.id)}">
      <div class="av" style="background:${avBg(nm)}">${esc(initials(nm))}<span class="src" style="background:${ibChanColor(t.channel_id)}">${ic('i-phone','sm')}</span></div>
      <div class="ti"><div class="tn">${esc(nm)}</div><div class="tm">${ibChanTag(t)}${ibDealTag(t)}${ibKindTag(t)}${t.match_snippet?('<span style="opacity:.85">🔍 '+esc(t.match_snippet)+'</span>'):esc((t.preview_dir==='out'?'✓ ':'')+(t.preview||''))}</div></div>
      <div class="tt">${esc(cwFmtTime(t.last_ts))}</div>${t.unread?`<span class="un">${t.unread}</span>`:''}</button>`;
  }).join('');
  const moreBtn=__ibHasMore?`<button class="btn sm" id="ibMore" style="margin:10px auto 8px;display:block">Показать ещё${(__ibTotal>__ibThreads.length)?(' ('+(__ibTotal-__ibThreads.length)+')'):''}</button>`:'';
  const emptyMsg=__ibQuery?'Ничего не найдено по запросу':(__ibChannelFilter?'На этом номере диалогов нет':'Пока нет диалогов');
  box.innerHTML=(rows||('<div class="empty" style="padding:34px 14px"><div>'+emptyMsg+'</div></div>'))+moreBtn;
  box.querySelectorAll('.thread').forEach(b=>b.onclick=()=>{ ibOpen(b.dataset.t); if(__ibWrap && window.matchMedia('(max-width:760px)').matches) __ibWrap.classList.add('mob-chat'); });
  const mb=box.querySelector('#ibMore'); if(mb)mb.onclick=()=>ibLoadMore(mb);
}
function ibChat(){
  const box=__ibWrap&&__ibWrap.querySelector('.ib-chat'); if(!box)return;
  if(!__ibThreads.length){ box.innerHTML=`<div class="empty" style="margin:auto;text-align:center">${ic('i-chat')}<div>Диалогов пока нет</div><div class="muted2" style="font-size:12px;margin-top:6px">Появятся при входящих на подключённый номер WhatsApp</div></div>`; return; }
  const t=__ibThreads.find(x=>x.id===__ibCur); if(!t){ box.innerHTML=`<div class="empty" style="margin:auto;text-align:center">${ic('i-chat')}<div>Выберите диалог слева</div><div class="muted2" style="font-size:12px;margin-top:6px">Непрочитанные останутся непрочитанными, пока вы не откроете чат</div></div>`; return; }
  window.__waMsgReload=()=>{ api('/api/inbox/threads/'+encodeURIComponent(t.id)+'/messages').then(r=>{ if(r&&r.ok){ __ibMsgsCache[t.id]=r.data.items||[]; ibChat(); } }); };
  const nm=t.title||t.phone||'Диалог';
  const isWa=(t.ch||'wa')==='wa'; const sendChans=__ibChannels.filter(c=>(c.type||'wa')===(t.ch||'wa'));
  const multi=sendChans.length>1; const hasCh=sendChans.length>=1;
  const chById=Object.fromEntries(__ibChannels.map(c=>[c.id,c]));
  // Отвечаем с того номера, куда клиент написал последним: иначе ответ уходит с «залипшего» первого
  // филиала и клиент получает сообщение с чужого номера (так ушло 648 ответов).
  if(!t._sendCh) t._sendCh=t.last_in_ch_id||t.send_channel_id||t.last_ch_id||t.channel_id||(sendChans[0]&&sendChans[0].id)||null;
  const chTag=(id)=>{ const c=chById[id]; return c?` <span class="cw-via">через ${esc(c.name||'WhatsApp')}</span>`:''; };
  const msgs=__ibMsgsCache[t.id];
  const __ibByE=replyMap(msgs);
  const bodyHtml = (msgs===undefined) ? '<div class="cw-empty" style="margin:auto">Загрузка…</div>'
    : (msgs.length ? msgs.map(m=>ibMsgBubble(m,t,__ibByE)).join('')
      : '<div class="cw-empty" style="margin:auto">Сообщений пока нет — напишите первым ↓</div>');
  // Подсказка для диалога с комментариями Instagram: куда уйдёт ответ (под пост / в Директ).
  const igCommentHint = (t.ch==='ig' && Array.isArray(msgs) && msgs.some(m=>m&&m.ig_post)) ? `<div style="font-size:11px;color:var(--muted);padding:5px 12px;line-height:1.45;border-top:1px solid var(--line);background:rgba(225,48,108,.06)">💬 В диалоге есть <b>комментарии</b>. Ответ <b>с цитатой</b> на комментарий уйдёт <b>публично под пост</b> (только текст), <b>без цитаты</b> — лично в <b>Директ</b>.</div>` : '';
  const fromBar = (hasCh && (multi || isWa))?`<div class="cw-from">${ic('i-phone','sm')} <span class="muted2">Отправитель:</span> <select class="sel sm" id="ibFrom">${sendChans.map(c=>`<option value="${esc(c.id)}" ${c.id===t._sendCh?'selected':''}>${esc(c.name||(isWa?'WhatsApp':'Instagram'))}${c.phone?(' · +'+esc(c.phone)):''}${c.funnel&&FUNNELS.find(f=>f.id===c.funnel)?(' · '+esc((FUNNELS.find(f=>f.id===c.funnel)||{}).name)):''}</option>`).join('')}${isWa?'<option disabled>──────────</option><option value="__add">＋ нужен доп. номер? добавьте в «Интеграции»</option>':''}</select></div>`:'';
  box.innerHTML=`<div class="chat-h"><button class="ib-back" title="К списку диалогов"><svg class="svg-i sm" viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button><div class="av" style="background:${avBg(nm)}">${esc(initials(nm))}</div>
      <div><div style="font-weight:700;font-size:14px">${esc(nm)}</div><div class="muted" style="font-size:11.5px">${ibChanTag(t)}<span class="muted2">${ibChanNum(t)?('на '+esc(ibChanNum(t))):(t.ch==='ig'?'Instagram · Wazzup':'WhatsApp · GreenAPI')}${t.phone?(' · клиент +'+esc(t.phone)):''}</span>${ibBranchesTag(t)}</div></div>
      <div class="spacer"></div><div id="ibDealBtn" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end"></div></div>
    ${chWarnHtml(sendChans.find(c=>c.id===t._sendCh))}
    <div class="chat-body" id="ibChatBody">${bodyHtml}</div>
    ${fromBar}${igCommentHint}
    <div class="chat-input"><input type="file" id="ibFile" accept="image/*,video/*,audio/*,application/pdf" style="display:none"><button class="btn" id="ibAttach" title="Прикрепить фото/видео/файл">${ic('i-paperclip','sm')}</button><div class="ci-box"><textarea id="ibMsgInput" rows="1" placeholder="Сообщение в ${t.ch==='ig'?'Instagram':'WhatsApp'}…"></textarea></div><button class="btn" id="ibEmoji" title="Смайлики">😊</button><button class="btn" id="ibTpl" title="Вставить шаблон">${ic('i-doc','sm')}</button>${__ibAllowAudio?`<button class="btn primary" id="ibMic" title="Голосовое: тап — запись, тап ещё раз — отправить">${ic('i-mic','sm')}</button>`:''}<button class="btn primary" id="ibSendBtn">${ic('i-send','sm')}</button></div>`;
  ibDealBtn();
  const cb=box.querySelector('#ibChatBody'); if(cb)cb.scrollTop=cb.scrollHeight;
  const inp=box.querySelector('#ibMsgInput'), sb=box.querySelector('#ibSendBtn');
  const refStore=(chById[t.channel_id]||{}).store_key||null; // точка исходного номера диалога
  const stName=(k)=>{ if(!k)return'без точки'; const s=__ibStores.find(x=>x.ref_key===k); return s?s.name:'точка'; };
  const fromSel=box.querySelector('#ibFrom'); if(fromSel){ let prevVal=t._sendCh; fromSel.onchange=async()=>{
    if(fromSel.value==='__add'){ fromSel.value=prevVal||''; go('integrations'); toast('Добавьте номер: «Добавить номер»','i-phone'); return; }
    const c=chById[fromSel.value];
    if(c && refStore && c.store_key && c.store_key!==refStore){
      const ok=confirm('⚠ Внимание!\n\nНомер «'+(c.name||'WhatsApp')+'» привязан к точке «'+stName(c.store_key)+'», а диалог пришёл на точку «'+stName(refStore)+'».\n\nКлиент получит сообщение с ДРУГОГО номера — у него это будет новый чат WhatsApp.\n\nВсё равно отвечать с этого номера?');
      if(!ok){ fromSel.value=prevVal||''; return; }
    }
    t._sendCh=fromSel.value; t.send_channel_id=fromSel.value; prevVal=t._sendCh;
    await api('/api/inbox/threads/'+encodeURIComponent(t.id)+'/send-channel',{method:'POST',body:JSON.stringify({channel_id:t._sendCh})}); toast('Отвечаем с номера: '+((chById[t._sendCh]||{}).name||'WhatsApp'),'i-phone','var(--wa)'); }; }
  const send=async()=>{ const v=(inp.value||'').trim(); if(!v)return; inp.value=''; inp.style.height='auto';
    const rc=(__replyCtx&&String(__replyCtx.tid)===String(t.id))?__replyCtx:null;
    const r=await api('/api/inbox/threads/'+encodeURIComponent(t.id)+'/send',{method:'POST',body:JSON.stringify({text:v,channel_id:t._sendCh,quoted_message_id:rc?rc.ext:null,quoted_preview:rc?rc.preview:null})});
    if(!r.ok){ toast(r.data&&r.data.error?r.data.error:'Не доставлено','i-info','#dc2626'); inp.value=v; return; }
    if(rc) clearReply();
    (__ibMsgsCache[t.id]=__ibMsgsCache[t.id]||[]).push({id:(r.data&&r.data.id)||null,dir:'out',body:v,ts:(r.data&&r.data.ts)||Date.now(),channel_id:t._sendCh,ext_id:(r.data&&r.data.whatsapp&&r.data.whatsapp.id)||null,reply_to:rc?rc.ext:null,reply_preview:rc?rc.preview:null});
    ibAppendLocal(t); const w=r.data&&r.data.whatsapp; toast(w&&w.sent?'Доставлено в WhatsApp':'Отправлено','i-send','var(--wa)');
  };
  if(inp){ inp.addEventListener('input',()=>{ inp.style.height='auto'; inp.style.height=Math.min(inp.scrollHeight,120)+'px'; }); inp.addEventListener('keydown',e=>{ if(e.key==='Enter'&&!e.shiftKey&&!isTouch()){ e.preventDefault(); send(); } }); }
  if(sb)sb.onclick=send;
  const tplBtn=box.querySelector('#ibTpl'); if(tplBtn) tplBtn.onclick=()=>pickTemplate(tplBtn,{'имя':t.title||t.phone||''},text=>{ if(inp){ inp.value=text; inp.focus(); } });
  const ibEmB=box.querySelector('#ibEmoji'); if(ibEmB) ibEmB.onclick=(e)=>{ e.stopPropagation(); emojiPicker(ibEmB, inp); };
  const mic=box.querySelector('#ibMic'); if(mic) mic.onclick=()=>micToggle('/api/inbox/threads/'+encodeURIComponent(t.id)+'/audio', mic, ()=>{ ibSyncOpen(); }, ()=>({channel_id:t._sendCh}));
  const backBtn=box.querySelector('.ib-back'); if(backBtn) backBtn.onclick=()=>{ if(__ibWrap) __ibWrap.classList.remove('mob-chat'); };
  const attach=box.querySelector('#ibAttach'), fileInp=box.querySelector('#ibFile');
  if(attach&&fileInp){ attach.onclick=()=>fileInp.click(); fileInp.onchange=()=>{ const f=fileInp.files&&fileInp.files[0]; if(f) mediaCaptionModal(f,(cap)=>ibSendMedia(t,f,cap)); fileInp.value=''; }; }
  mountReplyBar(t.id, box);
}
// Отправка медиа/файла в чат (фото/видео/pdf) — как голосовое, но любой файл
// Instagram принимает только jpg/gif/png/ico/bmp — WebP (скачанный из интернета) он отвергает
// с ошибкой MESSAGES_UNSUPPORTED_CONTENT_TYPE_INSTAPI. Переводим такие картинки в JPEG прямо в
// браузере, чтобы менеджеру не приходилось ничего пересохранять вручную.
// HEIC с iPhone браузер декодировать не умеет — там честно говорим, что делать.
const IG_OK_IMG=['image/jpeg','image/jpg','image/png','image/gif','image/bmp','image/x-icon'];
async function igNormalizeImage(file){
  const type=(file.type||'').toLowerCase();
  if(!type.startsWith('image/') || IG_OK_IMG.includes(type)) return file;
  const url=URL.createObjectURL(file);
  try{
    const img=await new Promise((res,rej)=>{ const i=new Image(); i.onload=()=>res(i); i.onerror=()=>rej(new Error('decode')); i.src=url; });
    const cv=document.createElement('canvas'); cv.width=img.naturalWidth||img.width; cv.height=img.naturalHeight||img.height;
    if(!cv.width||!cv.height) throw new Error('empty');
    cv.getContext('2d').drawImage(img,0,0);
    const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',0.9));
    if(!blob) throw new Error('encode');
    return new File([blob], (file.name||'image').replace(/\.[^.]+$/,'')+'.jpg', {type:'image/jpeg'});
  } finally { URL.revokeObjectURL(url); }
}
async function ibSendMedia(t, file, caption){
  if(t && t.ch==='ig'){
    try{ const conv=await igNormalizeImage(file); if(conv!==file) toast('Формат не подходит для Instagram — перевёл в JPG','i-info'); file=conv; }
    catch(e){ toast('Instagram не принимает формат этого файла (похоже, HEIC с iPhone). Пересохраните картинку в JPG или PNG.','i-info','#dc2626'); return; }
  }
  if(file.size>16*1024*1024){ toast('Файл слишком большой (макс 16 МБ)','i-info','#dc2626'); return; }
  toast('Отправляю файл…','i-paperclip');
  let b64; try{ b64=await new Promise((res,rej)=>{ const rd=new FileReader(); rd.onload=()=>res(String(rd.result)); rd.onerror=rej; rd.readAsDataURL(file); }); }catch(e){ toast('Не удалось прочитать файл','i-x','#dc2626'); return; }
  const r=await api('/api/inbox/threads/'+encodeURIComponent(t.id)+'/media',{method:'POST',body:JSON.stringify({file_b64:b64, mime:file.type||'application/octet-stream', name:file.name||'file', channel_id:t._sendCh, caption:(caption||'')})});
  if(!r.ok){ toast(r.data&&r.data.error?r.data.error:'Файл не отправлен','i-info','#dc2626'); return; }
  const w=r.data&&r.data.whatsapp; toast(w&&w.sent?'Файл доставлен в WhatsApp':'Файл отправлен','i-send','var(--wa)');
  ibSyncOpen(); // подтянуть реальное сообщение (с id) — без дублей и без ре-рендера
}
// Тач-устройства: Enter вставляет ПЕРЕНОС СТРОКИ (не отправляет) — отправка кнопкой. На десктопе Enter отправляет, Shift+Enter — перенос.
function isTouch(){
  try{ if(window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return true; }catch(e){}
  if(/Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile|BlackBerry|Silk|Windows Phone/i.test(navigator.userAgent||'')) return true;
  return ('ontouchstart' in window) && (navigator.maxTouchPoints||0) > 1;
}
// Превью файла + подпись перед отправкой (как в настоящем WhatsApp: картинка и текст — ОДНИМ сообщением).
function mediaCaptionModal(file, onSend){
  const isImg=/^image\//.test(file.type||''), isVid=/^video\//.test(file.type||'');
  let url=''; try{ url=URL.createObjectURL(file); }catch(e){}
  const prev = isImg ? `<img src="${url}" style="max-width:100%;max-height:46vh;border-radius:12px;display:block;margin:0 auto">`
    : isVid ? `<video src="${url}" controls style="max-width:100%;max-height:46vh;border-radius:12px;display:block;margin:0 auto"></video>`
    : `<div class="note blue" style="justify-content:center">${ic('i-paperclip','sm')} ${esc(file.name||'файл')}</div>`;
  const bg=openModal(`<div class="modal-h"><div><h3>Отправить ${isImg?'фото':isVid?'видео':'файл'}</h3><div class="mh-sub">${esc(file.name||'')}</div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">${prev}
    <div class="fld section-gap"><label>Подпись (необязательно)</label><textarea id="mcCap" rows="2" placeholder="Добавьте подпись — уйдёт вместе с ${isImg?'фото':'файлом'}…"></textarea></div>
  </div>
  <div class="modal-f"><button class="btn" onclick="closeModal()">Отмена</button><button class="btn primary" id="mcSend">${ic('i-send','sm')} Отправить</button></div>`);
  const doSend=()=>{ const cap=(bg.querySelector('#mcCap').value||'').trim(); if(url) try{URL.revokeObjectURL(url);}catch(e){} closeModal(); onSend(cap); };
  bg.querySelector('#mcSend').onclick=doSend;
  const cap=bg.querySelector('#mcCap'); if(cap){ cap.focus(); cap.addEventListener('keydown',e=>{ if(e.key==='Enter'&&!e.shiftKey&&!isTouch()){ e.preventDefault(); doSend(); } }); }
}
function ibContext(){
  const box=__ibWrap&&__ibWrap.querySelector('.ib-context'); if(!box)return;
  const t=__ibThreads.find(x=>x.id===__ibCur);
  if(!t){ box.innerHTML=''; return; }
  const nm=t.title||t.phone||'Диалог';
  let dealHtml='';
  const deal=__ibDeal[t.id];
  if(deal){
    let arr=[]; try{arr=JSON.parse(deal.items||'[]')}catch(e){}
    if(arr.length){
      dealHtml=`<div class="ctx-card"><h4>Товары в сделке</h4>
        ${arr.map(x=>`<div class="ctx-row"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0">${esc(String(x.name||'').split(',')[0].trim())}</span><b style="flex:none">×${x.qty||1}</b></div>`).join('')}
        <div class="ctx-row" style="margin-top:5px;padding-top:9px;border-top:1px solid var(--line)"><span>Сумма</span><b>${money(deal.amount||0)}</b></div>
        <button class="btn sm" style="width:100%;justify-content:center;margin-top:11px" onclick="go('funnels','${esc(deal.id)}')">${ic('i-funnel','sm')} Открыть сделку</button>
      </div>`;
    }
  }
  box.innerHTML=`<div class="ctx-card"><h4>Контакт</h4>
    <div class="ctx-row"><span>Имя</span><b>${esc(nm)}</b></div>
    <div class="ctx-row"><span>Телефон</span><b>${esc(t.phone||'—')}</b></div>
    <div class="ctx-row"><span>Канал</span><b>WhatsApp · GreenAPI</b></div>
    <div class="ctx-row"><span>Статус</span><b>${t.client_id?'Клиент':'Новый лид'}</b></div></div>`+dealHtml;
}
async function ibOpen(id){
  __ibCur=id; const t=__ibThreads.find(x=>x.id===id);
  if(t&&t.unread&&t.ig_comment&&!t.ig_direct) __ibCommentsUnread=Math.max(0,__ibCommentsUnread-1);
  if(t&&t.unread){ const n=t.unread; if(__ibUnreadTotal!=null) __ibUnreadTotal=Math.max(0,__ibUnreadTotal-n); if(__ibUnreadBy){ const k=t.channel_id||""; __ibUnreadBy[k]=Math.max(0,(__ibUnreadBy[k]||0)-n); } }
  if(t)t.unread=0;
  window.__inboxUnread=ibUnreadTotal(); renderNav();
  ibThreadList(); ibChat(); ibContext();
  api('/api/inbox/threads/'+encodeURIComponent(id)+'/read',{method:'POST'}).catch(()=>{});
  if(t && t.phone && __ibDeal[id]===undefined){
    __ibDeal[id]=null;
    api('/api/deals/by-phone?phone='+encodeURIComponent(t.phone)).then(r=>{ __ibDeal[id]=(r&&r.ok&&r.data&&r.data.deal)?r.data.deal:null; if(ibAlive()&&__ibCur===id) ibContext(); }).catch(()=>{});
  }
  if(__ibMsgsCache[id]===undefined){
    const r=await api('/api/inbox/threads/'+encodeURIComponent(id)+'/messages');
    __ibMsgsCache[id]=(r&&r.ok&&r.data&&Array.isArray(r.data.items))?r.data.items:[];
    if(ibAlive() && __ibCur===id) ibChat();
  }
}
function chBtn(ch){
  const b=el(`<button class="ib-ch ${DB.threads.find(t=>t.id===state.thread)?.ch===ch.id?'on':''}">
    <span class="ci" style="background:${chColor(ch.type)}22;color:${chColor(ch.type)}">${ic(chIcon(ch.type),'sm')}</span>
    <span class="cn">${ch.name}</span>${ch.unread?`<span class="cb">${ch.unread}</span>`:''}</button>`);
  b.onclick=()=>{const t=DB.threads.find(t=>t.ch===ch.id);if(t){state.thread=t.id;renderPage();}else toast('Нет активных диалогов в этом канале','i-info');};
  return b;
}
function sendMsg(tid){
  const inp=$('#msgInput');if(!inp||!inp.value.trim())return;
  const t=DB.threads.find(x=>x.id===tid);t.msgs.push({dir:'out',t:inp.value,tm:'сейчас'});t.last=inp.value;
  inp.value='';renderPage();toast('Отправлено в WhatsApp (GreenAPI)','i-send','var(--wa)');
}
// Запись и отправка голосового в WhatsApp (тап — старт, тап ещё раз — стоп+отправка)
let _waRec=null,_waChunks=[];
function blobToB64(blob){ return new Promise(res=>{ const fr=new FileReader(); fr.onloadend=()=>res(String(fr.result).split(',')[1]||''); fr.readAsDataURL(blob); }); }
// Предпросмотр записанного голосового: прослушать → отправить / перезаписать / удалить.
// Blob-ссылку обязательно отзываем на выходе, иначе запись висит в памяти вкладки до перезагрузки.
function voicePreview(blob, onSend, onRetake){
  const url=URL.createObjectURL(blob);
  const bg=openModal(`<div class="modal-h"><div><h3>Голосовое сообщение</h3><div class="mh-sub">прослушайте перед отправкой</div></div><button class="x" data-vp="close">${ic('i-x')}</button></div>
    <div class="modal-b"><audio src="${url}" controls autoplay style="width:100%;display:block"></audio>
      <div class="muted2" style="font-size:12px;margin-top:8px">Размер ${(blob.size/1024).toFixed(0)} КБ. Клиенту пока ничего не ушло.</div></div>
    <div class="modal-f"><button class="btn" data-vp="close">Удалить</button>
      <button class="btn" data-vp="retake">${ic('i-mic','sm')} Записать заново</button>
      <button class="btn primary" data-vp="send">${ic('i-send','sm')} Отправить</button></div>`);
  const done=()=>{ try{ URL.revokeObjectURL(url); }catch(e){} closeModal(); };
  bg.addEventListener('click',e=>{ if(e.target===bg) try{ URL.revokeObjectURL(url); }catch(_){} });  // клик по фону закрывает мимо done()
  bg.querySelectorAll('[data-vp=close]').forEach(b=>b.onclick=done);
  bg.querySelector('[data-vp=retake]').onclick=()=>{ done(); onRetake&&onRetake(); };
  bg.querySelector('[data-vp=send]').onclick=()=>{ done(); onSend&&onSend(); };
}
async function micToggle(audioUrl, btn, onSent, extraBody){
  if(_waRec && _waRec.state==='recording'){ _waRec.stop(); return; }
  if(!navigator.mediaDevices || !window.MediaRecorder){ toast('Запись не поддерживается браузером','i-x','#dc2626'); return; }
  let stream; try{ stream=await navigator.mediaDevices.getUserMedia({audio:true}); }catch(e){ toast('Нет доступа к микрофону','i-x','#dc2626'); return; }
  _waChunks=[]; let mime=''; try{ if(MediaRecorder.isTypeSupported('audio/ogg;codecs=opus'))mime='audio/ogg;codecs=opus'; else if(MediaRecorder.isTypeSupported('audio/webm;codecs=opus'))mime='audio/webm;codecs=opus'; }catch(e){}
  try{ _waRec=new MediaRecorder(stream, mime?{mimeType:mime}:undefined); }catch(e){ try{_waRec=new MediaRecorder(stream);}catch(e2){ toast('Запись недоступна','i-x','#dc2626'); stream.getTracks().forEach(t=>t.stop()); return; } }
  _waRec.ondataavailable=e=>{ if(e.data&&e.data.size)_waChunks.push(e.data); };
  _waRec.onstop=async()=>{
    stream.getTracks().forEach(t=>t.stop()); btn.style.color='';
    const blob=new Blob(_waChunks,{type:(_waRec.mimeType||'audio/webm')});
    if(!blob.size){ toast('Пустая запись','i-info','#d97706'); return; }
    // Раньше запись уходила клиенту сразу по второму тапу — услышать её можно было только
    // у клиента в WhatsApp. Теперь сначала даём прослушать и решить: отправить, перезаписать
    // или удалить. Отменённая запись не уходит никуда.
    voicePreview(blob, async()=>{
      const b64=await blobToB64(blob); const old=btn.innerHTML; btn.innerHTML=ic('i-sync','sm'); btn.disabled=true;
      const extra = typeof extraBody==='function'?(extraBody()||{}):(extraBody||{});
      const r=await api(audioUrl,{method:'POST',body:JSON.stringify({audio_b64:b64,mime:blob.type,...extra})});
      btn.disabled=false; btn.innerHTML=old;
      if(!r.ok){ toast((r.data&&r.data.error)||'Не удалось отправить','i-x','#dc2626'); return; }
      toast((r.data&&r.data.whatsapp&&r.data.whatsapp.sent)?'Голосовое отправлено в WhatsApp':'Записано (доставка при подключённом WhatsApp)','i-check2'); onSent&&onSent();
    }, ()=>micToggle(audioUrl, btn, onSent, extraBody));   // «Записать заново» — сразу новая запись
  };
  try{ _waRec.start(); }catch(e){ stream.getTracks().forEach(t=>t.stop()); toast('Не удалось начать запись','i-x','#dc2626'); return; }
  btn.style.color='#ef4444'; toast('Запись… тап по микрофону ещё раз — отправить','i-mic');
}
function orderFromChat(name){
  openModal(`<div class="modal-h"><div><h3>Заказ · ${name}</h3><div class="mh-sub">товары из каталога 1С · остатки в реальном времени</div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    ${DB.products.slice(0,4).map(p=>`<div class="ob-item"><div class="ob-n">${p.name}<div class="muted2" style="font-size:11px">${p.sku} · ${p.entity} · остаток ${p.stock>0?p.stock+' шт':'<span style="color:var(--red)">нет</span>'}</div></div><input class="ob-q" value="${p.id==='p1'?2:0}" ${p.stock===0?'disabled':''}><span class="ob-rm">${money(p.price)}</span></div>`).join('')}
    <div class="fld section-gap"><label>Промокод</label><select><option>— нет —</option>${DB.promos.filter(p=>p.status==='активна').map(p=>`<option>${p.code} (−${p.disc}%)</option>`).join('')}</select></div>
    <div class="ob-tot grand"><span>Итого</span><b>${money(960)}</b></div>
  </div>
  <div class="modal-f"><button class="btn" onclick="closeModal()">Отмена</button>
    <button class="btn primary" onclick="closeModal();toast('Заказ создан в CRM → отправлен в 1С как «заказ покупателя»','i-cart')">${ic('i-cart','sm')} Передать в 1С</button></div>`,'wide');
}

// ---------- ORDERS ----------
const ORDER_ST={new:['Новый','blue'],queued_1c:['Очередь 1С','amber'],synced_1c:['В 1С','green'],done:['Готово','green'],cancelled:['Отменён','red']};
const PAY_ST={paid:['Оплачено','green'],debt:['Долг','red'],consign:['Консигнация','amber']};
const PAY_CYCLE=['','paid','debt','consign'];
function ordStTag(s){const m=ORDER_ST[s]||['—',''];return `<span class="tag ${m[1]}">${esc(m[0])}</span>`;}
function ordItemsText(j){ let a=[]; try{a=JSON.parse(j||'[]');}catch(e){} return a.map(x=>(x.name||'')+(x.qty>1?(' ×'+x.qty):'')).join(', '); }
// Сумма заказа со скидкой промокода. total — за товары, discount — скидка → к оплате = total−discount.
const ordNet=(o)=>Math.max(0,(o.total||0)-(o.discount||0));
const ordHasDisc=(o)=>(o.discount||0)>0;
// Цена для карточки/строки: если есть скидка — зачёркнутая сумма + «к оплате».
function ordPriceHtml(o,small){ if(!ordHasDisc(o)) return money(o.total||0); const fs=small?'10px':'12px'; return `<span style="text-decoration:line-through;opacity:.45;font-weight:500;font-size:${fs}">${money(o.total||0)}</span> ${money(ordNet(o))}`; }
let ORDER_STAGES=['Новый','Сборка','Собран','Отгружен'];
PAGES.orders=async(c)=>{
  const oStores=await fetchStores();
  try{ const sr=await api('/api/orders/stages'); if(sr&&sr.ok&&Array.isArray(sr.data.stages)&&sr.data.stages.length) ORDER_STAGES=sr.data.stages; }catch(e){}
  let view='board';
  const tbar=el(`<div class="toolbar">
    <div class="seg" id="ordView"><button class="on" data-v="board">Доска</button><button data-v="list">Список</button></div>
    ${storeSelectHtml(oStores,'','class="sel" data-or="store" title="Точка"','Все точки')}
    <button class="btn sm" id="ordStagesBtn" title="Настроить стадии сборки">${ic('i-cog','sm')} Этапы</button>
    <div class="spacer"></div><span class="ph-sub" data-or="cnt"></span><button class="btn primary" id="newOrderBtn">${ic('i-plus','sm')} Заказ</button></div>`);
  const cards=el(`<div class="cards-row section-gap"></div>`);
  const boardWrap=el(`<div class="kanban section-gap" id="ordBoard"><div class="muted2" style="padding:14px">Загрузка…</div></div>`);
  const panel=el(`<div class="panel section-gap" style="display:none"><table class="tbl"><thead><tr><th>Клиент</th><th>Состав</th><th class="num">Сумма</th><th>Стадия</th><th>№ 1С</th></tr></thead><tbody></tbody></table></div>`);
  c.appendChild(tbar); c.appendChild(cards); c.appendChild(boardWrap); c.appendChild(panel);
  c.appendChild(el(`<div class="note blue section-gap">${ic('i-info','sm')} Перетаскивайте заказ по стадиям сборки. «Этапы» — настроить стадии (прямо здесь). «Отправить в 1С» — в карточке заказа (Фаза 2).</div>`));
  const cnt=tbar.querySelector('[data-or=cnt]');
  let allOrders=[];
  const visible=()=>{ const sv=tbar.querySelector('[data-or=store]').value; return allOrders.filter(o=>!sv||(o.store_key||'')===sv); };
  const onBoard=()=>visible().filter(o=>o.status!=='cancelled'&&o.status!=='cancel_queued');
  const c1=(o)=> o.origin==='1c'?'<span class="tag cyan" title="Заказ создан в 1С, подтянут в CRM">из 1С</span>':(o.ext_id?'<span class="tag green" title="в 1С, № '+esc(o.ext_id)+'">1С</span>':(o.status==='queued_1c'?'<span class="tag amber">очередь 1С</span>':''));
  function renderBoard(){
    const items=onBoard(); boardWrap.innerHTML='';
    ORDER_STAGES.forEach(stg=>{
      const list=items.filter(o=>(o.stage||'Новый')===stg); const sum=list.reduce((a,o)=>a+ordNet(o),0);
      const col=el(`<div class="kcol" data-stage="${esc(stg)}"><div class="kcol-h"><span class="kc-name">${esc(stg)}</span><span class="kc-count">${list.length}</span><span class="kc-sum">${money(sum)}</span></div><div class="kcol-b"></div></div>`);
      const cb=col.querySelector('.kcol-b');
      list.forEach(o=>{
        const pst=o.pay_status&&PAY_ST[o.pay_status]?PAY_ST[o.pay_status]:null;
        const card=el(`<div class="kcard" draggable="true" data-id="${esc(o.id)}"><div class="kc-top"><div class="kc-client">${esc(o.client_name||'—')}</div>${c1(o)}</div>${o.phone?`<div class="kc-prod" style="font-size:11px;color:var(--muted)">${esc(o.phone)}</div>`:''}<div class="kc-prod" style="font-size:11px;color:var(--muted2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(ordItemsText(o.items))||'—'}</div><div class="kc-sum">${ordPriceHtml(o)}</div>${ordHasDisc(o)&&o.promo_code?`<div class="muted2" style="font-size:10.5px;margin-top:-2px">промокод ${esc(o.promo_code)} · −${money(o.discount||0)}</div>`:''}<div class="kc-meta"><span class="tag ${pst?pst[1]:''} ord-pay" title="Клик — сменить статус оплаты" style="cursor:pointer">${pst?pst[0]:'Не оплачено'}</span></div></div>`);
        card.addEventListener('dragstart',e=>{e.dataTransfer.setData('id',o.id);card.classList.add('dragging');});
        card.addEventListener('dragend',()=>card.classList.remove('dragging'));
        card.onclick=()=>orderModalLive(o,load);
        const pb=card.querySelector('.ord-pay'); if(pb) pb.onclick=async(e)=>{ e.stopPropagation(); const cur=o.pay_status||''; const next=PAY_CYCLE[(PAY_CYCLE.indexOf(cur)+1)%PAY_CYCLE.length]; o.pay_status=next; renderBoard(); const rr=await api('/api/orders/'+o.id,{method:'POST',body:JSON.stringify({pay_status:next})}); if(rr.ok)toast('Оплата: '+(PAY_ST[next]?PAY_ST[next][0]:'не указана'),'i-money'); else { o.pay_status=cur; renderBoard(); toast('Ошибка','i-x','#dc2626'); } };
        cb.appendChild(card);
      });
      col.addEventListener('dragover',e=>{e.preventDefault();col.classList.add('drop-hot');});
      col.addEventListener('dragleave',()=>col.classList.remove('drop-hot'));
      col.addEventListener('drop',async e=>{e.preventDefault();col.classList.remove('drop-hot'); const id=e.dataTransfer.getData('id'); const o=allOrders.find(x=>x.id===id); if(o&&(o.stage||'Новый')!==stg){ const old=o.stage; o.stage=stg; renderBoard(); const r=await api('/api/orders/'+id,{method:'POST',body:JSON.stringify({stage:stg})}); if(r.ok)toast('Заказ → «'+stg+'»','i-cart'); else { o.stage=old; renderBoard(); toast('Не удалось сохранить','i-x','#dc2626'); } } });
      boardWrap.appendChild(col);
    });
    cnt.textContent=items.length+' заказов';
  }
  function renderList(){
    const items=visible(); const tb=panel.querySelector('tbody'); cnt.textContent=items.length+' заказов';
    tb.innerHTML=items.length?items.map(o=>`<tr class="clickable" data-id="${esc(o.id)}"><td><div style="font-weight:600">${esc(o.client_name||'—')}</div><div class="muted2" style="font-size:11px">${esc(o.phone||'')}</div></td><td class="muted" style="font-size:12px;max-width:240px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(ordItemsText(o.items))||'—'}</td><td class="num">${ordPriceHtml(o,true)}</td><td>${(o.status==='cancelled'||o.status==='cancel_queued')?'<span class="tag red">отменён</span>':`<span class="tag">${esc(o.stage||'Новый')}</span> <span class="tag ${o.pay_status&&PAY_ST[o.pay_status]?PAY_ST[o.pay_status][1]:''}">${o.pay_status&&PAY_ST[o.pay_status]?PAY_ST[o.pay_status][0]:'Не оплачено'}</span>`}</td><td class="muted2" style="font-size:12px">${o.origin==='1c'?'<span class="tag cyan" style="font-size:9px">из 1С</span> ':''}${o.ext_id?esc(o.ext_id):(o.status==='queued_1c'?'очередь':'—')}</td></tr>`).join(''):'<tr><td colspan="5" class="muted2" style="padding:16px">Заказов нет</td></tr>';
    tb.querySelectorAll('[data-id]').forEach(tr=>tr.onclick=()=>{ const o=allOrders.find(x=>x.id===tr.dataset.id); if(o)orderModalLive(o,load); });
  }
  function render(){ if(view==='board'){ boardWrap.style.display=''; panel.style.display='none'; renderBoard(); } else { boardWrap.style.display='none'; panel.style.display=''; renderList(); } }
  async function load(){
    const r=await api('/api/orders');
    if(!r.ok){ cards.innerHTML=miniStat('i-cart','#0891b2','Заказы','демо'); boardWrap.innerHTML='<div class="muted2" style="padding:14px">Демо-режим (нет связи)</div>'; return; }
    const t=r.data.totals||{}; allOrders=r.data.items||[];
    const netAll=allOrders.reduce((a,o)=>a+((o.status==='cancelled'||o.status==='cancel_queued')?0:ordNet(o)),0);
    cards.innerHTML=miniStat('i-cart','#0891b2','Всего заказов',t.total||0)+miniStat('i-check2','#10b981','В работе',t.active||0)+miniStat('i-money','#16a34a','Сумма к оплате',money(netAll))+miniStat('i-sync','#d97706','В очереди 1С',t.queued||0);
    render();
  }
  tbar.querySelector('#ordView').querySelectorAll('button').forEach(b=>b.onclick=()=>{ tbar.querySelector('#ordView').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); view=b.dataset.v; render(); });
  tbar.querySelector('[data-or=store]').onchange=()=>render();
  tbar.querySelector('#newOrderBtn').onclick=()=>newOrderLive(load);
  tbar.querySelector('#ordStagesBtn').onclick=()=>orderStagesModal(load);
  load();
};
// Редактор стадий сборки заказа (внутри Заказов)
function orderStagesModal(onSaved){
  const work=ORDER_STAGES.slice();
  const bg=openModal(`<div class="modal-h"><div><h3>Стадии сборки заказа</h3><div class="mh-sub">колонки доски заказов · ‹ › — порядок, ✕ — удалить</div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div><div class="modal-b" id="osBody"></div><div class="modal-f"><button class="btn" onclick="closeModal()">Отмена</button><button class="btn primary" id="osSave">${ic('i-check2','sm')} Сохранить</button></div>`);
  function render(){
    bg.querySelector('#osBody').innerHTML=`<div class="chips" style="gap:9px;margin-bottom:12px">${work.map((s,i)=>`<span class="chip on" style="display:inline-flex;align-items:center;gap:6px;color:var(--txt)"><span data-mv="${i}|-1" style="cursor:pointer;opacity:${i===0?'.2':'.6'}">‹</span><span data-ren="${i}" style="cursor:pointer">${esc(s)}</span><span data-mv="${i}|1" style="cursor:pointer;opacity:${i===work.length-1?'.2':'.6'}">›</span><span data-del="${i}" style="cursor:pointer;opacity:.6;color:#dc2626">✕</span></span>`).join('')}</div><div class="row" style="gap:8px"><input id="osAdd" placeholder="Новый этап" style="max-width:240px;background:var(--bg2);border:1px solid var(--line);border-radius:8px;color:var(--txt);padding:8px 10px"><button class="btn sm" id="osAddBtn">${ic('i-plus','sm')} Добавить</button></div>`;
    bg.querySelectorAll('[data-del]').forEach(d=>d.onclick=()=>{ work.splice(+d.dataset.del,1); render(); });
    bg.querySelectorAll('[data-ren]').forEach(rn=>rn.onclick=()=>{ const i=+rn.dataset.ren; const nv=prompt('Переименовать этап:',work[i]); if(nv&&nv.trim()){ work[i]=nv.trim(); render(); } });
    bg.querySelectorAll('[data-mv]').forEach(m=>m.onclick=()=>{ const p=m.dataset.mv.split('|'); const i=+p[0],j=i+(+p[1]); if(j<0||j>=work.length)return; const t=work[i];work[i]=work[j];work[j]=t; render(); });
    const ai=bg.querySelector('#osAdd'); const add=()=>{ const v=(ai.value||'').trim(); if(!v)return; if(work.includes(v)){toast('Уже есть','i-info','#d97706');return;} work.push(v); render(); };
    bg.querySelector('#osAddBtn').onclick=add; ai.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();add();}});
  }
  render();
  bg.querySelector('#osSave').onclick=async()=>{ if(!work.length){toast('Нужен хотя бы один этап','i-info','#d97706');return;} const r=await api('/api/orders/stages',{method:'POST',body:JSON.stringify({stages:work})}); if(!r.ok){toast((r.data&&r.data.error)||'Ошибка','i-x','#dc2626');return;} ORDER_STAGES=work.slice(); closeModal(); toast('Стадии сохранены','i-check2'); onSaved&&onSaved(); };
}
async function newOrderLive(onSaved){
  const ed=makeItemsEditor([]);
  const users=await fetchUsers();
  const noStores=await fetchStores();
  const bg=openModal(`<div class="modal-h"><div><h3>Новый заказ</h3></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="fld"><label>Клиент *</label><div style="position:relative"><div class="fld-in" style="width:100%">${ic('i-search','sm')}<input data-no="client" placeholder="поиск в 1С или ввод вручную" autocomplete="off" style="width:100%"></div><div id="noSug" class="panel" style="position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:40;display:none;max-height:200px;overflow:auto;box-shadow:var(--shadow-lg)"></div></div></div>
    <div class="fld-row"><div class="fld"><label>Телефон</label><input data-no="phone"></div><div class="fld"><label>Ответственный</label>${userSelectHtml(users,(AUTH.user||{}).name||'','data-no="mgr"')}</div></div>
    <div class="fld"><label>Точка (магазин)</label>${storeSelectHtml(noStores,'','data-no="store_key"','— точка —')}</div>
    <div class="fld"><label>Состав заказа (товары из 1С)</label><div id="noItems"></div></div>
    <div class="fld"><label>Комментарий</label><input data-no="note"></div>
  </div>
  <div class="modal-f"><button class="btn" onclick="closeModal()">Отмена</button><button class="btn primary" id="noSave">Создать</button></div>`);
  bg.querySelector('#noItems').appendChild(ed.node);
  const q=bg.querySelector('[data-no=client]'), sug=bg.querySelector('#noSug'); let ref=null,qt=null;
  q.addEventListener('input',()=>{ ref=null; clearTimeout(qt); const v=q.value.trim(); if(v.length<2){sug.style.display='none';return;}
    qt=setTimeout(async()=>{ const r=await api('/api/1c/contractors?limit=6&q='+encodeURIComponent(v)); if(!r.ok||!(r.data.items||[]).length){sug.style.display='none';return;}
      sug.innerHTML=r.data.items.map(x=>`<div class="doc-row" data-ref="${esc(x.ref_key)}" data-name="${esc(x.name||'')}" data-phone="${esc(x.phone||'')}"><div><div class="dt">${esc(x.name||'—')}</div><div class="ds">${esc(x.code||'')} · ${esc(x.phone||'')}</div></div></div>`).join(''); sug.style.display='block';
      sug.querySelectorAll('[data-ref]').forEach(it=>it.onclick=()=>{ref=it.dataset.ref;q.value=it.dataset.name;bg.querySelector('[data-no=phone]').value=it.dataset.phone;sug.style.display='none';}); },300); });
  bg.querySelector('#noSave').onclick=async()=>{ const name=q.value.trim(); if(!name){toast('Укажите клиента','i-info');return;} if(!ed.getItems().length){toast('Добавьте товары','i-info');return;}
    const body={client_ref:ref,client_name:name,phone:bg.querySelector('[data-no=phone]').value.trim(),items:ed.getItems(),mgr:bg.querySelector('[data-no=mgr]').value.trim(),store_key:bg.querySelector('[data-no=store_key]').value||null,note:bg.querySelector('[data-no=note]').value.trim()};
    const r=await api('/api/orders',{method:'POST',body:JSON.stringify(body)}); if(!r.ok){toast('Не удалось создать','i-x','#dc2626');return;} closeModal(); toast('Заказ создан','i-cart'); onSaved&&onSaved(); };
}
async function orderModalLive(o,onSaved){
  setEntityHash('orders', o.id);
  let init=[]; try{ init=JSON.parse(o.items||'[]'); }catch(e){}
  let recalc=()=>{}; let curDisc=Number(o.discount)||0;
  const ed=makeItemsEditor(init,()=>recalc());
  const users=await fetchUsers();
  const omStores=await fetchStores();
  const activePromos=(((await api('/api/promos')).data||{}).items||[]).filter(p=>p.active);
  const bg=openModal(`<div class="modal-h"><div><h3>Заказ</h3><div class="mh-sub">${esc(o.client_name||'')}${o.ext_id?(' · 1С №'+esc(o.ext_id)):''}</div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="fld-row"><div class="fld"><label>Клиент</label><input data-om="client_name" value="${esc(o.client_name||'')}"></div><div class="fld"><label>Телефон</label><input data-om="phone" value="${esc(o.phone||'')}"></div></div>
    <div class="fld-row"><div class="fld"><label>Стадия сборки</label><select data-om="stage">${ORDER_STAGES.map(s=>`<option ${s===(o.stage||'Новый')?'selected':''}>${esc(s)}</option>`).join('')}</select></div><div class="fld"><label>Оплата</label><select data-om="pay"><option value="" ${!(o.pay_status||'')?'selected':''}>Не оплачено</option>${Object.keys(PAY_ST).map(k=>`<option value="${k}" ${k===(o.pay_status||'')?'selected':''}>${PAY_ST[k][0]}</option>`).join('')}</select></div></div>
    <div class="fld-row"><div class="fld"><label>Ответственный</label>${userSelectHtml(users,o.mgr,'data-om="mgr"')}</div><div class="fld"><label>Точка (магазин)</label>${storeSelectHtml(omStores,o.store_key,'data-om="store_key"','— точка —')}</div></div>
    <div class="note ${o.ext_id?'':'blue'}" style="margin-top:2px">${ic('i-info','sm')} 1С: ${o.ext_id?('записан, № '+esc(o.ext_id)):(o.status==='queued_1c'?'в очереди на запись':'не отправлен — кнопка «В 1С» ниже')}</div>
    <div class="fld"><label>Состав заказа</label><div id="omItems"></div></div>
    ${init.length?'':`<div class="fld"><label>Сумма заказа, с <span class="muted2" style="font-weight:400">— состав не заполнен, сумма перенесена из сделки; добавьте товары, и она посчитается сама</span></label><input data-om="total" type="number" min="0" value="${Number(o.total)||0}"></div>`}
    <div class="fld"><label>Промокод (скидка для онлайн-заказа)</label><select data-om="promo"><option value="">— без промокода —</option>${activePromos.map(p=>`<option value="${esc(p.code)}" ${p.code===(o.promo_code||'')?'selected':''}>${esc(p.code)} · −${p.value||0}${p.kind==='fixed'?' с':'%'}</option>`).join('')}</select><div data-om="discline" style="margin-top:6px"></div></div>
    <div class="fld"><label>Доставка (расход), с <span class="muted2">— наш расход, на сумму клиента не влияет</span></label><input data-om="delivery" type="number" min="0" value="${Number(o.delivery)||0}"></div>
    <div data-om="econ" class="note blue" style="margin-top:2px;font-size:12px"></div>
    <div class="fld"><label>Комментарий</label><input data-om="note" value="${esc(o.note||'')}"></div>
    ${o.error?`<div class="note amber">${ic('i-info','sm')} Ошибка 1С: ${esc(o.error)}</div>`:''}
    <div class="fld"><label>Вложения <span class="muted2" style="font-weight:400">— счёт, фото, PDF · до 15 МБ</span></label><div id="omAtt" style="display:flex;flex-direction:column;gap:6px"></div><input type="file" id="omAttFile" style="display:none"><button type="button" class="btn sm" id="omAttBtn" style="margin-top:7px">📎 Прикрепить файл</button></div>
    <details class="om-log section-gap" style="margin-top:12px"><summary>Протокол<span class="muted2">кто и когда менял</span></summary><div id="omLog"><div class="muted2" style="padding:10px 14px;font-size:12px">Загрузка…</div></div></details>
  </div>
  <div class="modal-f"><button class="btn" id="omDel" style="color:var(--red)">${ic('i-x','sm')} Удалить</button>${o.status!=='cancelled'?`<button class="btn" id="omCancel" style="color:var(--amber)">${ic('i-x','sm')} Отменить</button>`:''}${o.phone?`<button class="btn" id="omNotify" title="Сообщить клиенту статус заказа в WhatsApp">${ic('i-chat','sm')} Уведомить</button>`:''}<button class="btn" id="omSend">${ic('i-sync','sm')} В 1С</button><button class="btn primary" id="omSave">Сохранить</button></div>`);
  bg.querySelector('#omItems').appendChild(ed.node);
  const dlog=bg.querySelector('details.om-log'); let logLoaded=false;
  if(dlog) dlog.addEventListener('toggle',async()=>{ if(!dlog.open||logLoaded)return; logLoaded=true;
    const lr=await api('/api/orders/'+o.id+'/log'); const box=bg.querySelector('#omLog'); if(!box)return; const items=(lr.ok&&lr.data&&lr.data.items)||[];
    box.innerHTML=items.length?'<div style="padding:2px 14px 12px">'+items.map(x=>`<div style="display:flex;gap:10px;padding:6px 0;font-size:12px;border-top:1px solid var(--line)"><span style="flex:1;min-width:0">${esc(x.text||'')}</span><span class="muted2" style="white-space:nowrap">${esc(x.who||'')} · ${new Date(x.ts).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</span></div>`).join('')+'</div>':'<div class="muted2" style="padding:12px;font-size:12px">Пока нет записей</div>'; });
  // Вложения к заказу
  let atts=jparse(o.attachments,[]); const oaBox=bg.querySelector('#omAtt'), oaFile=bg.querySelector('#omAttFile');
  function renderOAtt(){ if(!oaBox)return; oaBox.innerHTML=atts.length?atts.map((a,i)=>`<div class="row" style="gap:8px;align-items:center;background:var(--bg2);border:1px solid var(--line);border-radius:8px;padding:6px 9px"><span style="flex:1;min-width:0;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(a.name)}</span><span class="muted2" style="font-size:11px;flex:none">${fmtSize(a.size)}</span><button type="button" class="btn sm" data-dl="${i}" title="Скачать">↓</button><button type="button" class="btn sm" data-rm="${esc(a.key)}" title="Удалить">${ic('i-x','sm')}</button></div>`).join(''):'<div class="muted2" style="font-size:12px">Файлов нет</div>';
    oaBox.querySelectorAll('[data-dl]').forEach(b=>b.onclick=()=>downloadOrderFile(o.id,+b.dataset.dl,atts[+b.dataset.dl].name));
    oaBox.querySelectorAll('[data-rm]').forEach(b=>b.onclick=async()=>{ if(!confirm('Удалить файл?'))return; const r=await api('/api/orders/'+o.id,{method:'POST',body:JSON.stringify({remove_attach:b.dataset.rm})}); if(r.ok){ atts=atts.filter(a=>a.key!==b.dataset.rm); renderOAtt(); logLoaded=false; onSaved&&onSaved(); } else toast('Ошибка','i-x','#dc2626'); }); }
  renderOAtt();
  const oaBtn=bg.querySelector('#omAttBtn'); if(oaBtn) oaBtn.onclick=()=>oaFile.click();
  if(oaFile) oaFile.onchange=async()=>{ const f=oaFile.files[0]; if(!f)return; if(f.size>15*1024*1024){ toast('Файл больше 15 МБ','i-info'); oaFile.value=''; return; } toast('Загрузка…','i-sync'); const r=await uploadOrderFile(o.id,f); oaFile.value=''; if(r.ok&&r.data.attachment){ atts=[...atts,r.data.attachment]; renderOAtt(); logLoaded=false; toast('Файл загружен','i-check2'); onSaved&&onSaved(); } else toast((r.data&&r.data.error)||'Не удалось загрузить','i-x','#dc2626'); };
  const g=s=>bg.querySelector('[data-om='+s+']');
  const promoSel=g('promo');
  recalc=function(){ const code=promoSel?promoSel.value:''; const promo=activePromos.find(p=>p.code===code); const items=ed.getItems(); const manual=g('total');
    // без состава сумма берётся из поля «Сумма заказа» (заказ пришёл из сделки одной цифрой)
    const sub=items.length?items.reduce((a,x)=>a+(x.price||0)*(x.qty||1),0):(manual?Number(manual.value)||0:0); curDisc=computePromoDiscount(items,promo);
    { const deliv=Number((g('delivery')||{}).value)||0, payable=Math.max(0,sub-curDisc), econ=bg.querySelector('[data-om=econ]'); if(econ) econ.innerHTML='Товары: <b>'+money(sub)+'</b>'+(curDisc>0?(' · скидка −'+money(curDisc)):'')+' · к оплате: <b>'+money(payable)+'</b>'+(deliv>0?(' · доставка (расход): <b style="color:#dc2626">−'+money(deliv)+'</b> · после доставки: <b>'+money(payable-deliv)+'</b>'):''); }
    const line=bg.querySelector('[data-om=discline]'); if(!line)return;
    if(!code){ line.innerHTML=''; return; }
    if(curDisc>0){ line.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;background:rgba(16,185,129,.10);border:1px solid var(--accent2,#2e4a3a);border-radius:10px;padding:9px 13px"><span class="muted2" style="font-size:12px">Сумма ${money(sub)} · скидка «${esc(code)}» <b style="color:var(--accent)">−${money(curDisc)}</b></span><span style="font-weight:800;font-size:17px;white-space:nowrap">К оплате: ${money(Math.max(0,sub-curDisc))}</span></div>`; }
    else { line.innerHTML='<div class="note amber" style="margin:0;font-size:12px">'+ic('i-info','sm')+' Промокод не действует на эти товары (вне области действия)</div>'; } };
  if(promoSel) promoSel.onchange=recalc;
  { const dv=g('delivery'); if(dv) dv.oninput=recalc; }
  { const tv=g('total'); if(tv) tv.oninput=recalc; }
  recalc();
  const collect=()=>{ const items=ed.getItems(), manual=g('total');
    const body={client_name:g('client_name').value.trim(),phone:g('phone').value.trim(),mgr:g('mgr').value.trim(),store_key:g('store_key').value||null,note:g('note').value.trim(),items,promo_code:(promoSel&&promoSel.value)||null,discount:curDisc,delivery:Number((g('delivery')||{}).value)||0};
    if(!items.length&&manual) body.total=Number(manual.value)||0; // состав пуст — сумму ведём вручную
    return body; };
  bg.querySelector('#omSave').onclick=async()=>{ const r=await api('/api/orders/'+o.id,{method:'POST',body:JSON.stringify(Object.assign(collect(),{stage:g('stage').value,pay_status:g('pay').value}))}); if(!r.ok){toast('Ошибка','i-x','#dc2626');return;} closeModal(); toast('Сохранено','i-check2'); onSaved&&onSaved(); };
  bg.querySelector('#omSend').onclick=async()=>{ const r=await api('/api/orders/'+o.id,{method:'POST',body:JSON.stringify(Object.assign(collect(),{status:'queued_1c'}))}); if(!r.ok){toast('Ошибка','i-x','#dc2626');return;} closeModal(); toast('Заказ в очереди на запись в 1С','i-sync','#d97706'); onSaved&&onSaved(); };
  bg.querySelector('#omDel').onclick=async()=>{ if(!confirm('Удалить заказ?'))return; const r=await api('/api/orders/'+o.id,{method:'DELETE'}); if(r.ok){closeModal();toast('Удалено','i-check2');onSaved&&onSaved();} else toast('Ошибка','i-x','#dc2626'); };
  { const cb=bg.querySelector('#omCancel'); if(cb) cb.onclick=async()=>{ if(!confirm('Отменить заказ?'+(o.ext_id?' Документ будет помечен на удаление в 1С при следующем обмене.':'')))return; const r=await api('/api/orders/'+o.id,{method:'POST',body:JSON.stringify({status:'cancelled'})}); if(!r.ok){toast('Ошибка','i-x','#dc2626');return;} closeModal(); toast(o.ext_id?'Отмена в очереди в 1С':'Заказ отменён','i-check2'); onSaved&&onSaved(); }; }
  { const nb=bg.querySelector('#omNotify'); if(nb) nb.onclick=async()=>{
    const tr=await api('/api/wa/templates'); const TPL=(tr.ok&&tr.data.templates)||{}, CH=(tr.ok&&tr.data.channels)||[], conn=!!(tr.ok&&tr.data.connected);
    const stg=(o.stage||'').toLowerCase(); const kind=/отгру|отправ|достав|выдан/.test(stg)?'order_shipped':'order_ready';
    const stores=await fetchStores(); const stName=(k)=>{ const s=stores.find(x=>x.ref_key===k); return s?s.name:''; };
    const vars={'имя':o.client_name||'','точка':stName(o.store_key),'сумма':money(ordNet(o)),'дней':''};
    waSendModal({phone:o.phone,name:o.client_name,text:fillTpl((TPL[kind]||{}).text||'',vars),channels:CH,connected:conn,store_key:o.store_key,trigger:kind,templates:TPL,vars}); }; }
}

// ---------- CATALOG ----------
PAGES.catalog=async(c)=>{
  const catStores=await fetchStores();
  const seeCost=['owner','superadmin','rop','buh'].includes((AUTH.user||{}).role); // закупочную/маржу видят только управляющие роли
  const NC=seeCost?10:8; // колонок в таблице (для colspan заглушек)
  const pcell=(v)=> v!=null?money(v):'<span class="muted2">—</span>';
  const tbar=el(`<div class="toolbar">
    <div class="fld-in">${ic('i-search','sm')}<input placeholder="Поиск по названию, коду, артикулу, штрихкоду…" data-cat="q"></div>
    ${storeSelectHtml(catStores,'','class="sel" data-cat="store" title="Остаток на точке"','Остаток: все точки')}
    <div class="spacer"></div>
    <button class="btn" id="catExport" title="Выгрузить в CSV (открывается в Excel)">${ic('i-doc','sm')} Экспорт</button>
    <span class="tag green" data-cat="cnt">${ic('i-sync','sm')} зеркало 1С</span>
  </div>`);
  c.appendChild(tbar);
  const panel=el(`<div class="panel" style="overflow-x:auto"><table class="tbl"><thead><tr><th>Код</th><th>Товар</th><th class="num">Остаток</th><th>Артикул</th><th>Категория</th><th>Штрихкод</th><th class="num">Розн</th><th class="num">Опт</th>${seeCost?'<th class="num">Закуп</th><th class="num" title="Маржа = (розн − закуп) / розн">Маржа</th>':''}</tr></thead><tbody><tr><td colspan="${NC}" class="muted2" style="font-size:13px">Загрузка…</td></tr></tbody></table></div>`);
  const tb=panel.querySelector('tbody'), cnt=tbar.querySelector('[data-cat=cnt]'), qInput=tbar.querySelector('[data-cat=q]');
  const stCell=(s)=> s>0 ? (s<15?'<span class="tag amber">'+s+'</span>':s) : '<span class="muted2">0</span>';
  function rowsLive(items){ return items.map(p=>{ const pr=p.prices||{}; const ret=pr.retail!=null?pr.retail:p.price;
    const mp=(seeCost&&pr.purchase>0&&ret>0)?Math.round((ret-pr.purchase)/ret*100):null;
    return `<tr><td class="muted2">${esc(p.code||'')}</td><td>${esc(p.name||'')}</td><td class="num">${stCell(p.stock||0)}</td>
    <td class="muted">${esc(p.article||'—')}</td><td class="muted">${esc(p.category||'—')}</td>
    <td class="muted2">${esc(p.barcode||'—')}</td>
    <td class="num">${pcell(ret)}</td><td class="num">${pcell(pr.wholesale)}</td>
    ${seeCost?`<td class="num muted2">${pcell(pr.purchase)}</td><td class="num">${mp!=null?`<span${mp<0?' style="color:#dc2626;font-weight:600"':''}>${mp}%</span>`:'<span class="muted2">—</span>'}</td>`:''}
    </tr>`; }).join(''); }
  function rowsDemo(){ return DB.products.map(p=>`<tr><td class="muted2">${esc(p.sku)}</td><td>${esc(p.name)}</td><td class="num">${p.stock===0?'<span class="tag red">нет</span>':p.stock<15?'<span class="tag amber">'+p.stock+'</span>':p.stock}</td>
    <td class="muted">—</td><td class="muted">${esc(p.cat)}</td><td class="muted2">—</td><td class="num">${money(p.price)}</td><td class="num muted2">—</td>${seeCost?'<td class="num muted2">—</td><td class="num muted2">—</td>':''}
    </tr>`).join(''); }
  const pager=el(`<div class="row section-gap" style="justify-content:center;gap:12px" hidden>
    <button class="btn sm" data-pg="prev">‹ Назад</button>
    <span class="muted" style="font-size:13px" data-pg="info"></span>
    <button class="btn sm" data-pg="next">Вперёд ›</button></div>`);
  const pgInfo=pager.querySelector('[data-pg=info]'), pgPrev=pager.querySelector('[data-pg=prev]'), pgNext=pager.querySelector('[data-pg=next]');
  const PAGE=100; let offset=0, total=0;
  function renderPager(isDemo,shown){
    if(isDemo||total<=PAGE){ pager.hidden=true; return; }
    pager.hidden=false; pgInfo.textContent=(offset+1)+'–'+(offset+shown)+' из '+total;
    pgPrev.disabled=offset<=0; pgNext.disabled=offset+PAGE>=total;
  }
  async function load(){
    const q=qInput.value.trim();
    const sv=tbar.querySelector('[data-cat=store]').value;
    const r=await api('/api/1c/products?limit='+PAGE+'&offset='+offset+(q?('&q='+encodeURIComponent(q)):'')+(sv?('&store='+encodeURIComponent(sv)):''));
    if(!r.ok){
      cnt.innerHTML=ic('i-sync','sm')+' '+(r.status===403?'демо · нужен доступ':r.status===401?'демо · войдите':'демо · нет связи');
      tb.innerHTML=rowsDemo(); renderPager(true,0); return;
    }
    const items=r.data.items||[]; total=r.data.total!=null?r.data.total:items.length;
    cnt.innerHTML=ic('i-sync','sm')+' '+total+' SKU · зеркало 1С';
    tb.innerHTML=items.length?rowsLive(items):'<tr><td colspan="'+NC+'" class="muted2" style="font-size:13px;padding:18px">Ничего не найдено</td></tr>';
    renderPager(false,items.length);
  }
  let qt=null;
  qInput.addEventListener('input',()=>{clearTimeout(qt);qt=setTimeout(()=>{offset=0;load();},300);});
  tbar.querySelector('[data-cat=store]').onchange=()=>{offset=0;load();};
  tbar.querySelector('#catExport').onclick=(e)=>withExport(e.currentTarget,async()=>{
    const q=qInput.value.trim(), sv=tbar.querySelector('[data-cat=store]').value;
    const params={}; if(q)params.q=q; if(sv)params.store=sv;
    const rows=await fetchAllPaged('/api/1c/products',params);
    if(!rows.length){ toast('Нет данных для экспорта','i-info'); return; }
    const headers=['Код','Товар','Остаток','Артикул','Категория','Штрихкод','Розн. цена','Опт. цена'].concat(seeCost?['Закуп. цена','Закуп. для ИП','Маржа %']:[]);
    const data=rows.map(p=>{ const pr=p.prices||{}; const ret=pr.retail!=null?pr.retail:p.price; const base=[p.code||'',p.name||'',p.stock||0,p.article||'',p.category||'',p.barcode||'',ret!=null?ret:'',pr.wholesale!=null?pr.wholesale:'']; if(seeCost){ const mp=(pr.purchase>0&&ret>0)?Math.round((ret-pr.purchase)/ret*100):''; base.push(pr.purchase!=null?pr.purchase:'', pr.purchase_ip!=null?pr.purchase_ip:'', mp); } return base; });
    downloadCSV('Каталог_остатки_'+csvStamp()+'.csv', headers, data);
    toast('Выгружено товаров: '+rows.length,'i-check2');
  });
  pgPrev.onclick=()=>{ if(offset>0){offset=Math.max(0,offset-PAGE);load();$('#content').scrollTop=0;} };
  pgNext.onclick=()=>{ if(offset+PAGE<total){offset+=PAGE;load();$('#content').scrollTop=0;} };
  load();
  c.appendChild(panel); c.appendChild(pager);
  c.appendChild(el(`<div class="note blue section-gap">${ic('i-info','sm')} Товары, остатки и цены зеркалятся из 1С (синхронизация раз в 30 мин). Цены: розничная, оптовая${seeCost?', закупочная (себестоимость) и маржа':''} — из регистра «Цены номенклатуры» 1С. «—» = у товара нет такой цены в 1С.</div>`));
};

// ---------- ПРОДАЖИ (зеркало регистра «Продажи» 1С) ----------
PAGES.sales=async(c)=>{ if(noRevAccess()){ noRevBlock(c); return; }
  const slStores=await fetchStores();
  const tbar=el(`<div class="toolbar">
    <div class="seg" data-sl="range">
      <button data-d="30">30 дней</button>
      <button class="on" data-d="90">90 дней</button>
      <button data-d="365">Год</button>
      <button data-d="0">Всё</button>
    </div>
    <div class="fld-in">${ic('i-clock','sm')}<input type="date" data-sl="from" title="С даты"></div>
    <div class="fld-in">${ic('i-clock','sm')}<input type="date" data-sl="to" title="По дату"></div>
    <button class="btn sm" data-sl="apply">Показать</button>
    ${storeSelectHtml(slStores,'','class="sel" data-sl="store" title="Точка"','Все точки')}
    <div class="spacer"></div>
    <button class="btn" id="slExport" title="Выгрузить KPI продавцов в CSV (Excel)">${ic('i-doc','sm')} Экспорт</button>
    <span class="tag green" data-sl="cnt">${ic('i-sync','sm')} зеркало 1С</span>
  </div>`);
  c.appendChild(tbar);
  const cards=el(`<div class="cards-row"></div>`);
  const panels=el(`<div class="grid-2b section-gap"></div>`);
  const panels2=el(`<div class="grid-2b section-gap"></div>`);
  const panels3=el(`<div class="section-gap"></div>`);
  c.appendChild(cards); c.appendChild(panels); c.appendChild(panels2); c.appendChild(panels3);
  c.appendChild(el(`<div class="note blue section-gap">${ic('i-info','sm')} Продажи зеркалятся из регистра «Продажи» 1С (отчёты о розничных продажах). Прибыль = выручка − себестоимость. Продавцы в 1С не закреплены за точкой — связь «точка → продавцы» считается из самих продаж. Синхронизация раз в 30 мин.</div>`));
  const fromI=tbar.querySelector('[data-sl=from]'), toI=tbar.querySelector('[data-sl=to]'), cnt=tbar.querySelector('[data-sl=cnt]'), applyB=tbar.querySelector('[data-sl=apply]');
  const fmtN=(n)=>(n||0).toLocaleString('ru-RU');
  function cardsHTML(t){
    return miniStat('i-money','#10b981','Выручка',money(t.revenue||0))
      + miniStat('i-chart','#2563eb','Прибыль · '+(t.margin||0)+'%',money(t.profit||0))
      + miniStat('i-cart','#7c3aed','Продано позиций',fmtN(t.qty||0))
      + miniStat('i-doc','#db2777','Средний чек',money(t.avg||0))
      // Возвраты видны отдельно: раньше они молча вычитались из выручки, и при сверке с 1С
      // расхождение выглядело необъяснимым (у клиента так и вышло — вся разница была в них).
      + ((t.returns&&t.returns<0)?miniStat('i-x','#dc2626','Возвраты (уже вычтены)',money(Math.abs(t.returns))):'')
      + ((t.gross&&t.returns&&t.returns<0)?miniStat('i-money','#65806f','Выручка валовая',money(t.gross)):'');
  }
  function topHTML(rows){
    const body=rows.length?rows.map((p,i)=>`<tr><td class="muted2">${i+1}</td><td>${esc(p.name||'—')}</td><td class="num">${fmtN(p.qty)}</td><td class="num">${money(p.revenue||0)}</td><td class="num">${money(p.profit||0)}</td></tr>`).join(''):'<tr><td colspan="5" class="muted2" style="padding:16px">Нет данных</td></tr>';
    return `<div class="panel"><div class="panel-h"><h3>${ic('i-box','sm')} Топ товаров</h3><button class="btn sm" id="slTopMore" style="margin-left:auto" title="Подробно + фильтр по брендам">Бренды / подробно →</button><button class="btn sm" id="slTopExport" title="Выгрузить топ товаров в CSV (Excel)">${ic('i-doc','sm')} Экспорт</button></div><table class="tbl"><thead><tr><th>#</th><th>Товар</th><th class="num">Кол-во</th><th class="num">Выручка</th><th class="num">Прибыль</th></tr></thead><tbody>${body}</tbody></table></div>`;
  }
  function sellersHTML(rows){
    const total=rows.reduce((a,s)=>a+(s.revenue||0),0)||1;
    const body=rows.length?rows.map(s=>{ const pct=Math.round((s.revenue||0)/total*100);
      return `<tr><td><div class="cell-name"><span class="avatar-xs" style="background:${avBg(s.name||s.key||'?')}">${initials(s.name||'П')}</span><div>${esc(s.name||('продавец '+String(s.key||'').slice(0,8)))}</div></div></td><td class="num">${money(s.revenue||0)}</td><td class="num">${money(s.profit||0)}</td><td class="num">${fmtN(s.qty)}</td><td class="num"><div style="display:flex;align-items:center;gap:6px;justify-content:flex-end"><span style="min-width:30px">${pct}%</span><div style="width:44px;height:6px;background:var(--line);border-radius:3px;overflow:hidden;flex:none"><div style="width:${pct}%;height:100%;background:var(--accent)"></div></div></div></td></tr>`; }).join(''):'<tr><td colspan="5" class="muted2" style="padding:16px">Нет данных</td></tr>';
    return `<div class="panel"><div class="panel-h"><h3>${ic('i-target','sm')} KPI продавцов</h3><span class="ph-sub" style="margin-left:auto">доля — % от факта продаж</span></div><table class="tbl"><thead><tr><th>Продавец</th><th class="num">Выручка</th><th class="num">Прибыль</th><th class="num">Позиций</th><th class="num">Доля</th></tr></thead><tbody>${body}</tbody></table></div>`;
  }
  function orgHTML(rows){
    const body=rows.length?rows.map(o=>`<tr><td>${esc(o.name||'—')}</td><td class="num">${money(o.revenue||0)}</td><td class="num">${money(o.profit||0)}</td></tr>`).join(''):'<tr><td colspan="3" class="muted2" style="padding:16px">Нет данных</td></tr>';
    return `<div class="panel"><div class="panel-h"><h3>${ic('i-shield','sm')} Выручка по организациям</h3></div><table class="tbl"><thead><tr><th>Организация</th><th class="num">Выручка</th><th class="num">Прибыль</th></tr></thead><tbody>${body}</tbody></table></div>`;
  }
  function storeHTML(rows){
    const named=rows.some(s=>s.name);
    // Склад — после торговых точек и с пометкой (см. splitStores): это отгрузки опта, не розница.
    const _sp=splitStores(rows), _all=_sp.retail.concat(_sp.wh);
    const body=_all.length?_all.map((s,i)=>`<tr${isWarehouse(s)?' style="background:var(--bg2)"':''}><td>${esc(s.name||('Магазин '+(i+1)))}${isWarehouse(s)?' <span class="tag">склад</span>':''}</td><td class="num">${money(s.revenue||0)}</td><td class="num">${fmtN(s.docs)}</td></tr>`).join(''):'<tr><td colspan="3" class="muted2" style="padding:16px">Нет данных</td></tr>';
    const hint=(!named&&rows.length)?`<div class="muted2" style="padding:8px 14px;font-size:11px">${ic('i-info','sm')} Названия магазинов появятся после добавления справочника «Склады» в выгрузку 1С OData</div>`:'';
    return `<div class="panel"><div class="panel-h"><h3>${ic('i-truck','sm')} Выручка по торговым точкам</h3></div><table class="tbl"><thead><tr><th>Точка</th><th class="num">Выручка</th><th class="num">Док-тов</th></tr></thead><tbody>${body}</tbody></table>${hint}</div>`;
  }
  function storeSellersHTML(rows){
    if(!rows||!rows.length) return `<div class="panel"><div class="panel-h"><h3>${ic('i-users','sm')} Точки → продавцы внутри</h3></div><div class="panel-b muted2" style="padding:16px">Нет данных за период</div></div>`;
    const stores=rows.map((s,si)=>{
      const sl=(s.sellers||[]);
      const body=sl.length?sl.map(v=>`<tr><td><div class="cell-name"><span class="avatar-xs" style="background:${avBg(v.name||v.key||'?')}">${initials(v.name||'П')}</span><div>${esc(v.name||'—')}</div></div></td><td class="num">${money(v.revenue||0)}</td><td class="num">${money(v.profit||0)}</td><td class="num">${fmtN(v.qty)}</td></tr>`).join(''):'<tr><td colspan="4" class="muted2" style="padding:12px">Нет продавцов с продажами</td></tr>';
      return `<details class="ss-store"${si===0?' open':''}>
        <summary class="ss-sum"><span class="ss-name">${esc(s.name||'—')}</span><span class="ss-meta"><b>${money(s.revenue||0)}</b> · приб. ${money(s.profit||0)} · ${sl.length} прод.</span></summary>
        <table class="tbl ss-tbl"><thead><tr><th>Продавец</th><th class="num">Выручка</th><th class="num">Прибыль</th><th class="num">Позиций</th></tr></thead><tbody>${body}</tbody></table>
      </details>`;
    }).join('');
    return `<div class="panel"><div class="panel-h"><h3>${ic('i-users','sm')} Точки → продавцы внутри</h3></div><div class="panel-b ss-wrap">${stores}</div></div>`;
  }
  function demo(){
    cards.innerHTML=cardsHTML({revenue:2480000,profit:744000,margin:30,qty:3184,avg:82000});
    panels.innerHTML=topHTML([
      {name:'Ирригатор Revyline RL-700',qty:42,revenue:378000,profit:132000},
      {name:'Зубная паста R.O.C.S. Bionica',qty:210,revenue:168000,profit:58000},
      {name:'Ополаскиватель Listerine 500мл',qty:156,revenue:124800,profit:41000},
      {name:'Зубные нити Revyline Expert',qty:198,revenue:99000,profit:38000},
      {name:'Щётка электрическая RL-010',qty:21,revenue:94500,profit:31000},
    ])+sellersHTML([
      {name:'Айгерим Сапарова',revenue:920000,profit:280000,qty:1180},
      {name:'Динара Жумабаева',revenue:800000,profit:236000,qty:1024},
      {name:'Бекзат Орынбеков',revenue:760000,profit:228000,qty:980},
    ]);
    panels2.innerHTML=orgHTML([
      {name:'ИП Каменев В.И.',revenue:1860000,profit:540000},
      {name:'ИП Сергеева Л.С.',revenue:740000,profit:210000},
    ])+storeHTML([
      {name:'Магазин «Центр»',revenue:980000,docs:1240},
      {name:'Магазин «Восток»',revenue:760000,docs:980},
    ]);
    panels3.innerHTML=storeSellersHTML([
      {name:'Магазин «Центр»',revenue:980000,profit:294000,sellers:[
        {name:'Айгерим Сапарова',revenue:560000,profit:170000,qty:720},
        {name:'Динара Жумабаева',revenue:420000,profit:124000,qty:560}]},
      {name:'Магазин «Восток»',revenue:760000,profit:228000,sellers:[
        {name:'Бекзат Орынбеков',revenue:760000,profit:228000,qty:980}]},
    ]);
  }
  async function load(){
    cards.innerHTML='<div class="muted2" style="padding:10px">Загрузка…</div>'; panels.innerHTML=''; panels2.innerHTML=''; panels3.innerHTML='';
    const qs=[]; if(fromI.value)qs.push('from='+fromI.value); if(toI.value)qs.push('to='+toI.value);
    const storeV=tbar.querySelector('[data-sl=store]').value; if(storeV)qs.push('store='+encodeURIComponent(storeV));
    const r=await api('/api/1c/sales/summary'+(qs.length?('?'+qs.join('&')):''));
    if(!r.ok){ cnt.innerHTML=ic('i-sync','sm')+' '+(r.status===403?'демо · нужен доступ':r.status===401?'демо · войдите':'демо · нет связи'); demo(); return; }
    const d=r.data, t=d.totals||{};
    cards.innerHTML=cardsHTML(t);
    panels.innerHTML=topHTML(d.topProducts||[])+sellersHTML(d.bySeller||[]);
    const tpm=panels.querySelector('#slTopMore');
    if(tpm) tpm.onclick=()=>topProductsModal('from='+(fromI.value||t.dmin||'')+'&to='+(toI.value||t.dmax||''));
    const tpx=panels.querySelector('#slTopExport');
    if(tpx) tpx.onclick=(e)=>withExport(e.currentTarget,async()=>{
      const rows=d.topProducts||[];
      if(!rows.length){ toast('Нет данных','i-info'); return; }
      const headers=['Товар','Кол-во','Выручка','Прибыль','Маржа %'];
      const data=rows.map(p=>[p.name||'', p.qty||0, p.revenue||0, p.profit||0, p.revenue>0?Math.round(p.profit/p.revenue*100):0]);
      const per=(fromI.value||(t.dmin||''))+'_'+(toI.value||(t.dmax||''));
      downloadCSV('Продажи_топ_товаров_'+per+'_'+csvStamp()+'.csv', headers, data);
      toast('Выгружено товаров: '+rows.length,'i-check2');
    });
    panels2.innerHTML=orgHTML(d.byOrg||[])+storeHTML(d.byStore||[]);
    panels3.innerHTML=storeSellersHTML(d.byStoreSellers||[]);
    if(t.docs){ cnt.innerHTML=ic('i-sync','sm')+' '+(t.dmin||'')+' — '+(t.dmax||'')+' · 1С'; if(!fromI.value&&t.dmin)fromI.value=t.dmin; if(!toI.value&&t.dmax)toI.value=t.dmax; }
    else { cnt.innerHTML=ic('i-sync','sm')+' ожидание данных · запустите синхронизацию'; }
  }
  const seg=tbar.querySelector('[data-sl=range]');
  const ymd=(d)=>d.toISOString().slice(0,10);
  function setRange(days){
    seg.querySelectorAll('button').forEach(b=>b.classList.toggle('on',+b.dataset.d===days));
    if(days){ toI.value=ymd(new Date()); fromI.value=ymd(new Date(Date.now()-days*864e5)); }
    else { fromI.value=''; toI.value=''; }
    load();
  }
  seg.querySelectorAll('button').forEach(b=>b.onclick=()=>setRange(+b.dataset.d));
  applyB.onclick=()=>{ seg.querySelectorAll('button').forEach(b=>b.classList.remove('on')); load(); };
  tbar.querySelector('[data-sl=store]').onchange=()=>load();
  tbar.querySelector('#slExport').onclick=(e)=>withExport(e.currentTarget,async()=>{
    const qs=[]; if(fromI.value)qs.push('from='+fromI.value); if(toI.value)qs.push('to='+toI.value);
    const storeV=tbar.querySelector('[data-sl=store]').value; if(storeV)qs.push('store='+encodeURIComponent(storeV));
    const r=await api('/api/1c/sales/summary'+(qs.length?('?'+qs.join('&')):''));
    if(!r.ok){ toast('Нет данных','i-info'); return; }
    const rows=(r.data&&r.data.bySeller)||[];
    if(!rows.length){ toast('Нет данных за период','i-info'); return; }
    const headers=['Продавец','Выручка','Прибыль','Позиций','Чеки'];
    const data=rows.map(s=>[s.name||('продавец '+String(s.key||'').slice(0,8)), s.revenue||0, s.profit||0, s.qty||0, s.docs||0]);
    downloadCSV('Продажи_KPI_продавцов_'+csvStamp()+'.csv', headers, data);
    toast('Выгружено строк: '+rows.length,'i-check2');
  });
  setRange(90);
};

// ---------- MARKETING ----------
// Покупки по промокодам/картам из 1С за месяц+филиал (кол-во покупок + сумма) + автоскидки за период.
function promoStatsPanel(){
  const mLabel=(m)=>{ if(!m)return m; const p=m.split('-'); const n=['','Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь']; return (n[+p[1]]||m)+' '+p[0]; };
  const panel=el(`<div class="panel section-gap">
    <div class="panel-h"><h3>${ic('i-tag','sm')} Покупки по промокодам и акциям</h3><span class="ph-sub" style="margin-left:auto">из чеков 1С · период + филиал</span></div>
    <div class="toolbar" style="padding:10px 12px;gap:12px;flex-wrap:wrap;align-items:center">
      <label class="muted" style="font-size:12px;display:flex;align-items:center;gap:6px">Месяц <select id="psMonth" class="sel"></select></label>
      <label class="muted" style="font-size:12px;display:flex;align-items:center;gap:6px">Филиал <select id="psStore" class="sel"><option value="">Все филиалы</option></select></label>
      <div class="spacer"></div><span id="psTot" class="muted" style="font-size:12.5px"></span>
    </div>
    <div id="psBody"><div class="muted2" style="padding:14px;font-size:13px">Загрузка…</div></div></div>`);
  const mSel=panel.querySelector('#psMonth'), sSel=panel.querySelector('#psStore'), body=panel.querySelector('#psBody'), tot=panel.querySelector('#psTot');
  function render(d){
    const promos=d.promos||[], t=d.promoTotals||{};
    tot.innerHTML=`Итого: <b>${(t.purchases||0).toLocaleString('ru-RU')}</b> покупок · <b>${money(t.sum||0)}</b>`;
    let h='<table class="tbl"><thead><tr><th>Промокод / карта</th><th class="num">Кол-во покупок</th><th class="num">Сумма</th><th class="num">Средний чек</th></tr></thead><tbody>';
    h+=promos.length?promos.map(p=>`<tr data-ptype="${esc(p.key)}" style="cursor:pointer" title="Клик — конкретные коды из 1С"><td><span class="ps-caret" style="color:var(--muted);font-size:10px;margin-right:5px">▸</span><b>${esc(p.name||'—')}</b></td><td class="num">${(p.purchases||0).toLocaleString('ru-RU')}</td><td class="num">${money(p.sum||0)}</td><td class="num muted">${money(p.purchases?Math.round(p.sum/p.purchases):0)}</td></tr>`).join(''):'<tr><td colspan="4" class="muted2" style="padding:16px;font-size:13px">За этот период покупок по промокодам/картам не было</td></tr>';
    h+='</tbody></table>';
    h+=`<div class="muted2" style="padding:10px 14px;font-size:12px;border-top:1px solid var(--line)">Клик по строке — детализация по конкретным кодам из 1С. Автоскидки на кассе за период: общая скидка <b>${money(d.periodDiscount||0)}</b> · выручка ${money(d.periodRevenue||0)} · чеков ${(d.periodDocs||0).toLocaleString('ru-RU')}.</div>`;
    body.innerHTML=h;
    body.querySelectorAll('tr[data-ptype]').forEach(tr=>{
      tr.onclick=async()=>{
        const caret=tr.querySelector('.ps-caret');
        let nx=tr.nextElementSibling;
        if(nx&&nx.classList.contains('ps-detail')){ while(nx&&nx.classList.contains('ps-detail')){ const rm=nx; nx=nx.nextElementSibling; rm.remove(); } if(caret)caret.textContent='▸'; return; }
        if(caret)caret.textContent='▾';
        const r=await api('/api/1c/promo-stats?month='+encodeURIComponent(mSel.value)+'&store='+encodeURIComponent(sSel.value)+'&type='+encodeURIComponent(tr.dataset.ptype));
        const cards=(r.ok&&r.data.cards)||[];
        const frag=cards.length?cards.map(cd=>`<tr class="ps-detail" style="background:rgba(127,127,127,.045)"><td style="padding-left:30px" class="muted">↳ ${esc(cd.name||cd.barcode||'—')}</td><td class="num muted">${(cd.purchases||0).toLocaleString('ru-RU')}</td><td class="num muted">${money(cd.sum||0)}</td><td class="num muted">${money(cd.purchases?Math.round(cd.sum/cd.purchases):0)}</td></tr>`).join(''):'<tr class="ps-detail"><td colspan="4" class="muted2" style="padding-left:30px;font-size:12px">нет детализации по картам</td></tr>';
        tr.insertAdjacentHTML('afterend',frag);
      };
    });
  }
  async function load(){
    body.innerHTML='<div class="muted2" style="padding:14px;font-size:13px">Загрузка…</div>';
    const r=await api('/api/1c/promo-stats?month='+encodeURIComponent(mSel.value)+'&store='+encodeURIComponent(sSel.value));
    if(!r.ok){ body.innerHTML='<div class="muted2" style="padding:14px;font-size:13px">'+(r.status===403?'нужен доступ':'нет связи с 1С')+'</div>'; return; }
    render(r.data);
  }
  (async()=>{
    const [pr,sr]=await Promise.all([api('/api/1c/promo-stats'),api('/api/1c/stores')]);
    if(!pr.ok){ body.innerHTML='<div class="muted2" style="padding:14px;font-size:13px">'+(pr.status===403?'нужен доступ':'нет связи с 1С')+'</div>'; return; }
    let months=pr.data.months||[]; if(!months.length&&pr.data.month) months=[pr.data.month];
    mSel.innerHTML=months.length?months.map(m=>`<option value="${m}"${m===pr.data.month?' selected':''}>${mLabel(m)}</option>`).join(''):'<option value="">—</option>';
    const stores=(sr.ok&&sr.data.items)||[];
    sSel.innerHTML='<option value="">Все филиалы</option>'+stores.map(s=>`<option value="${esc(s.ref_key)}">${esc(s.name)}</option>`).join('');
    mSel.onchange=load; sSel.onchange=load;
    render(pr.data);
  })();
  return panel;
}
PAGES.marketing=(c)=>{
  const cards=el(`<div class="cards-row"></div>`);
  const tbar=el(`<div class="toolbar section-gap">
    <div class="fld-in">${ic('i-search','sm')}<input placeholder="Поиск по коду, блогеру, типу…" data-mk="q"></div>
    <div class="spacer"></div>
    <button class="btn" id="mkExport" title="Выгрузить промокоды в CSV (открывается в Excel)">${ic('i-doc','sm')} Экспорт</button>
    <button class="btn" id="mkArch" title="Показать архивные промокоды">Архив</button>
    <button class="btn primary" id="newPromoBtn">${ic('i-plus','sm')} Промокод</button></div>`);
  let showArch=false;
  const panel=el(`<div class="panel"><table class="tbl"><thead><tr><th>Код</th><th>Тип</th><th>Скидка</th><th>Срок</th><th>Блогер</th><th class="num">Исп.</th><th>Статус</th></tr></thead><tbody><tr><td colspan="7" class="muted2" style="font-size:13px;padding:14px">Загрузка…</td></tr></tbody></table></div>`);
  const actPanel=el(`<div class="panel section-gap"><div class="panel-h"><h3>${ic('i-star','sm')} Акции</h3><span class="ph-sub" style="margin-left:auto">скидки, 1+1, наборы · живут в CRM</span></div>
    <div class="toolbar" style="padding:8px 12px 0"><div class="spacer"></div><button class="btn sm" id="mkActArch" title="Показать архивные акции">Архив</button><button class="btn sm primary" id="newActBtn">${ic('i-plus','sm')} Акция</button></div>
    <table class="tbl"><thead><tr><th>Акция</th><th>Тип</th><th>Скидка</th><th>Срок</th><th>Статус</th></tr></thead><tbody id="actBody"><tr><td colspan="5" class="muted2" style="padding:14px;font-size:13px">Загрузка…</td></tr></tbody></table></div>`);
  const cardsPanel=el(`<div class="panel section-gap"><div class="panel-h"><h3>${ic('i-tag','sm')} Карты и промокоды из 1С</h3><span class="ph-sub" style="margin-left:auto">виды дисконтных карт · только просмотр</span></div><div id="mkCardTypes"><div class="muted2" style="padding:14px;font-size:13px">Загрузка…</div></div></div>`);
  const s1cActPanel=el(`<div class="panel section-gap"><div class="panel-h"><h3>${ic('i-star','sm')} Акции из 1С (на кассе)</h3><button class="btn sm" id="s1cActExport" style="margin-left:auto" title="Выгрузить акции в CSV (Excel)">${ic('i-doc','sm')} Экспорт</button><span class="ph-sub" id="s1cActSub" style="margin-left:10px">из 1С</span></div>
    <table class="tbl"><thead><tr><th>Акция</th><th>Тип</th><th>Значение</th><th>Срок</th><th>Статус</th></tr></thead><tbody id="s1cActBody"><tr><td colspan="5" class="muted2" style="padding:14px;font-size:13px">Загрузка…</td></tr></tbody></table></div>`);
  c.appendChild(promoStatsPanel()); c.appendChild(cards); c.appendChild(tbar); c.appendChild(panel); c.appendChild(actPanel); c.appendChild(s1cActPanel); c.appendChild(cardsPanel);
  c.appendChild(el(`<div class="note section-gap">${ic('i-info','sm')} <b>Промокоды</b> — клиент вводит код (уходят в 1С как дисконтные карты). <b>Акции</b> — конструктор в CRM (1+1, наборы). <b>«Акции из 1С»</b> — зеркало того, что реально применяется на кассе (синхронизируется из 1С раз в 30 мин). Снизу — виды карт из 1С. Промокоды врачей — в разделе «Врачи-партнёры».</div>`));
  let actArch=false;
  async function loadActions(){ const r=await api('/api/actions'+(actArch?'?archived=1':'')); const tb=actPanel.querySelector('#actBody'); if(!tb)return;
    if(!r.ok){ tb.innerHTML='<tr><td colspan="5" class="muted2" style="padding:14px;font-size:13px">'+(r.status===403?'нужен доступ':'нет связи')+'</td></tr>'; return; }
    const it=r.data.items||[]; const today=new Date().toISOString().slice(0,10);
    if(!it.length){ tb.innerHTML='<tr><td colspan="5" class="muted2" style="padding:16px;font-size:13px">Акций нет. Нажмите «Акция» — создайте 1+1, набор или скидку на бренд.</td></tr>'; return; }
    tb.innerHTML='';
    it.forEach(a=>{ const exp=a.date_to&&a.date_to<today; const tr=el(`<tr class="clickable"><td><b>${esc(a.name)}</b><div class="muted2" style="font-size:11px">${scopeSummary(a.scope)}</div></td><td><span class="tag">${esc(actionTypeLabel(a.type))}</span></td><td>${actionDiscTxt(a)}</td><td class="muted2">${(a.date_from||a.date_to)?((esc(a.date_from||'…'))+' – '+(esc(a.date_to||'…'))+(exp?' ⚠':'')):'бессрочно'}</td><td>${a.active?'<span class="tag green">активна</span>':'<span class="tag">архив</span>'}</td></tr>`); tr.onclick=()=>actionModalLive(a,loadActions); tb.appendChild(tr); });
  }
  loadActions();
  async function loadS1cActs(){ const r=await api('/api/1c/autodiscounts'); const tb=s1cActPanel.querySelector('#s1cActBody'); if(!tb)return;
    if(!r.ok){ tb.innerHTML='<tr><td colspan="5" class="muted2" style="padding:14px;font-size:13px">'+(r.status===403?'нужен доступ':'нет связи')+'</td></tr>'; return; }
    const it=r.data.items||[]; const sub=s1cActPanel.querySelector('#s1cActSub'); if(sub&&r.data.synced_at)sub.textContent='из 1С · обновлено '+fmtWhen(r.data.synced_at);
    if(!it.length){ tb.innerHTML='<tr><td colspan="5" class="muted2" style="padding:16px;font-size:13px">Пусто — подтянется при следующей синхронизации 1С (раз в 30 мин).</td></tr>'; return; }
    tb.innerHTML=it.map(a=>{ const typ=a.is_bonus?'<span class="tag violet">баллы</span>':'<span class="tag blue">скидка</span>'; const val=a.value==null?'—':(a.value+(a.value<=100?'%':' с')); const dd=(s)=>s?esc(String(s).slice(0,10)):'…'; const srok=(a.date_from||a.date_to)?(dd(a.date_from)+' – '+dd(a.date_to)):'бессрочно'; return `<tr><td><b>${esc(a.name||'—')}</b></td><td>${typ}</td><td>${val}</td><td class="muted2">${srok}</td><td>${a.active?'<span class="tag green">действует</span>':'<span class="tag">выкл</span>'}</td></tr>`; }).join(''); }
  loadS1cActs();
  s1cActPanel.querySelector('#s1cActExport').onclick=(e)=>withExport(e.currentTarget,async()=>{
    const r=await api('/api/1c/autodiscounts');
    const items=(r&&r.ok&&r.data&&r.data.items)||[];
    if(!items.length){ toast('Нет акций для экспорта','i-info'); return; }
    const headers=['Акция','Тип','Значение','С','По','Статус'];
    const data=items.map(a=>[a.name||'', a.is_bonus?'баллы':'скидка', a.value==null?'':(a.value+(a.value<=100?'%':' с')), a.date_from?String(a.date_from).slice(0,10):'', a.date_to?String(a.date_to).slice(0,10):'', a.active?'действует':'выкл']);
    downloadCSV('Акции_1С_'+csvStamp()+'.csv', headers, data);
    toast('Выгружено акций: '+items.length,'i-check2');
  });
  actPanel.querySelector('#newActBtn').onclick=()=>newActionLive(loadActions);
  const aArch=actPanel.querySelector('#mkActArch'); aArch.onclick=()=>{ actArch=!actArch; aArch.classList.toggle('primary',actArch); aArch.textContent=actArch?'Скрыть архив':'Архив'; loadActions(); };
  async function loadCardTypes(){ const r=await api('/api/1c/card-types/stats'); const box=cardsPanel.querySelector('#mkCardTypes'); if(!box)return;
    if(!r.ok){ box.innerHTML='<div class="muted2" style="padding:14px;font-size:13px">'+(r.status===403?'нужен доступ':'нет связи с 1С')+'</div>'; return; }
    const it=r.data.items||[], t=r.data.totals||{};
    if(!it.length){ box.innerHTML='<div class="muted2" style="padding:14px;font-size:13px">В 1С нет видов карт</div>'; return; }
    const dtxt=x=>x.kind==='fixed'?money(x.discount||0):((x.discount||0)+'%');
    box.innerHTML='<table class="tbl"><thead><tr><th>Вид карты / программа</th><th class="num">Скидка</th><th class="num">Карт</th><th class="num">Исп.</th><th class="num">Выручка</th></tr></thead><tbody>'+it.map((x,i)=>`<tr class="clickable" data-cti="${i}"><td><b>${esc(x.name||'—')}</b>${x.deleted?' <span class="tag red">не активна</span>':''}${x.pending?' <span class="tag amber">⏳ в 1С</span>':''}</td><td class="num">${dtxt(x)}</td><td class="num">${(x.cards||0).toLocaleString('ru-RU')}</td><td class="num">${(x.uses||0).toLocaleString('ru-RU')}</td><td class="num">${money(x.revenue||0)}</td></tr>`).join('')+`</tbody></table><div class="muted2" style="padding:10px 14px;font-size:11.5px">Клик по строке — редактировать название / % скидки / активность → запись в 1С. Итого ${t.types||it.length} видов · ${(t.cards||0).toLocaleString('ru-RU')} карт.</div>`;
    box.querySelectorAll('[data-cti]').forEach(tr=>tr.onclick=()=>cardTypeModal(it[+tr.dataset.cti],loadCardTypes));
  }
  loadCardTypes();
  const tb=panel.querySelector('tbody'), qI=tbar.querySelector('[data-mk=q]');
  const typeTag=(t)=>{ const m={'блогерский код':'pink','сезонная':'cyan','персональный':'violet','общая акция':'blue'}; return `<span class="tag ${m[t]||''}">${esc(t||'—')}</span>`; };
  const expd=(e)=>e&&e<new Date().toISOString().slice(0,10);
  function render(items,tt){
    cards.innerHTML = miniStat('i-tag','#10b981','Активных промокодов',(tt.active||0)) + miniStat('i-doc','#2563eb','Всего промокодов',(tt.total||0)) + miniStat('i-star','#db2777','Блогерских кодов',(tt.blogger||0));
    if(!items.length){ tb.innerHTML='<tr><td colspan="7" class="muted2" style="font-size:13px;padding:16px">Промокодов нет. Нажмите «Промокод».</td></tr>'; return; }
    tb.innerHTML='';
    items.forEach(p=>{ const tr=el(`<tr class="clickable"><td><b>${esc(p.code)}</b><div class="muted2" style="font-size:11px" title="На что распространяется">${scopeSummary(p.scope)}</div></td><td>${typeTag(p.type)}</td>
      <td>−${p.value||0}${p.kind==='fixed'?' с':'%'}</td><td class="muted2">${p.expires_at?(esc(p.expires_at)+(expd(p.expires_at)?' ⚠':'')):'бессрочно'}</td>
      <td class="muted">${esc(p.blogger||'—')}</td><td class="num">${(p.uses_1c!=null?p.uses_1c:(p.uses||0))}${p.limit_uses?('/'+p.limit_uses):''}${p.revenue_1c?`<div class="muted2" style="font-size:11px;font-weight:600">${money(p.revenue_1c)}</div>`:''}</td>
      <td>${p.archived?'<span class="tag">архив</span>':`<span class="tag ${p.active?'green':'red'}">${p.active?'активен':'на паузе'}</span>`}</td></tr>`);
      tr.onclick=()=>promoModalLive(p,load); tb.appendChild(tr); });
  }
  async function load(){
    const q=qI.value.trim();
    const qs=[]; if(q)qs.push('q='+encodeURIComponent(q)); if(showArch)qs.push('archived=1');
    const r=await api('/api/promos'+(qs.length?('?'+qs.join('&')):''));
    if(!r.ok){ cards.innerHTML=miniStat('i-tag','#10b981','Промокоды','демо'); tb.innerHTML=(DB.promos||[]).map(p=>`<tr><td><b>${esc(p.code)}</b></td><td>${typeTag(p.type)}</td><td>−${p.disc}%</td><td class="muted2">${esc(p.until||'')}</td><td class="muted">${esc(p.blogger||'—')}</td><td class="num">${p.used}</td><td><span class="tag ${p.status==='активна'?'green':'red'}">${esc(p.status)}</span></td></tr>`).join(''); return; }
    render(r.data.items||[], r.data.totals||{});
  }
  let qt=null; qI.addEventListener('input',()=>{clearTimeout(qt);qt=setTimeout(load,300);});
  tbar.querySelector('#newPromoBtn').onclick=()=>newPromoLive(load);
  const archBtn=tbar.querySelector('#mkArch'); archBtn.onclick=()=>{ showArch=!showArch; archBtn.classList.toggle('primary',showArch); archBtn.textContent=showArch?'Скрыть архив':'Архив'; load(); };
  tbar.querySelector('#mkExport').onclick=(e)=>withExport(e.currentTarget,async()=>{
    const q=qI.value.trim(); const qs=[]; if(q)qs.push('q='+encodeURIComponent(q)); if(showArch)qs.push('archived=1');
    const r=await api('/api/promos'+(qs.length?('?'+qs.join('&')):''));
    const items=(r&&r.ok&&r.data&&r.data.items)||[];
    if(!items.length){ toast('Нет промокодов для экспорта','i-info'); return; }
    const headers=['Код','Тип','Скидка','Срок','Блогер','Использований','Выручка (1С)','Статус'];
    const data=items.map(p=>[p.code||'', p.type||'', (p.value||0)+(p.kind==='fixed'?' с':'%'), p.expires_at||'бессрочно', p.blogger||'', (p.uses_1c!=null?p.uses_1c:(p.uses||0)), p.revenue_1c||0, p.archived?'архив':(p.active?'активен':'пауза')]);
    downloadCSV('Промокоды_'+csvStamp()+'.csv', headers, data);
    toast('Выгружено промокодов: '+items.length,'i-check2');
  });
  load();
};
const miniStat=(i,col,lbl,val)=>`<div class="kpi"><div class="k-ic" style="background:${col}22;color:${col}">${ic(i)}</div><div class="k-lbl">${lbl}</div><div class="k-val">${val}</div></div>`;
function promoModal(p){openModal(`<div class="modal-h"><div><h3>Промокод ${p.code}</h3><div class="mh-sub">${p.type} · −${p.disc}%</div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b"><div class="cards-row">
    ${miniStat('i-users','#10b981','Клиентов',p.used)}
    ${miniStat('i-money','#2563eb','Средний чек',money(p.revenue/p.used))}
    ${miniStat('i-chart','#7c3aed','Выручка',money(p.revenue))}
  </div>
  <div class="fld section-gap"><label>Срок действия</label><input value="${p.until}"></div>
  ${p.blogger?`<div class="note">${ic('i-star','sm')} Привязан к блогеру ${p.blogger}. KPI считается в разделе «Блогеры».</div>`:''}
  </div><div class="modal-f"><button class="btn" onclick="closeModal()">Закрыть</button></div>`);}
function newPromo(){openModal(`<div class="modal-h"><div><h3>Новый промокод</h3></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b"><div class="fld-row"><div class="fld"><label>Код</label><input placeholder="LETO20"></div><div class="fld"><label>Скидка %</label><input value="10"></div></div>
  <div class="fld"><label>Тип</label><select><option>общая акция</option><option>блогерский код</option><option>персональный</option><option>сезонная</option></select></div>
  <div class="fld"><label>Срок действия</label><input type="date"></div></div>
  <div class="modal-f"><button class="btn" onclick="closeModal()">Отмена</button><button class="btn primary" onclick="closeModal();toast('Промокод создан')">Создать</button></div>`);}
async function newPromoLive(onSaved){
  const cardTypes=await fetchCardTypes();
  const allGroups=await fetchGroups();
  const bg=openModal(`<div class="modal-h"><div><h3>Новый промокод</h3></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="fld-row"><div class="fld"><label>Код *</label><input data-np="code" placeholder="LETO20"></div><div class="fld"><label>Тип</label><select data-np="type"><option>общая акция</option><option>сезонная</option><option>блогерский код</option><option>персональный</option></select></div></div>
    <div class="fld-row"><div class="fld"><label>Скидка</label><input data-np="value" type="number" value="10"></div><div class="fld"><label>Вид</label><select data-np="kind"><option value="percent">% процент</option><option value="fixed">сом фикс.</option></select></div></div>
    <div class="fld-row"><div class="fld"><label>Срок действия</label><input type="date" data-np="exp"></div><div class="fld"><label>Лимит использований</label><input data-np="limit" type="number" placeholder="без лимита"></div></div>
    <div class="fld"><label>Блогер (если код блогерский)</label><input data-np="blogger" placeholder="@nick"></div>
    <div class="fld"><label title="В 1С нет отдельной сущности «промокод» — он хранится как дисконтная карта определённого вида. Выбери вид, под которым промокод запишется в 1С при синхронизации.">Записать в 1С как дисконтную карту</label><select data-np="type_key"><option value="">— не писать в 1С (только CRM) —</option>${cardTypes.map(t=>`<option value="${esc(t.ref_key)}">${esc(t.name)}</option>`).join('')}</select><div class="muted2" style="font-size:11px;margin-top:3px">В 1С промокод = дисконтная карта. Выбранный вид определяет, под какой программой он создастся в 1С.</div></div>
    <div class="fld"><label>Комментарий</label><input data-np="note"></div>
    <div class="fld" style="border-top:1px solid var(--line);padding-top:12px"><label>На что распространяется</label><div data-np="scopebox"></div></div>
  </div>
  <div class="modal-f"><button class="btn" onclick="closeModal()">Отмена</button><button class="btn primary" id="npSave">Создать</button></div>`);
  const scopeEd=makeScopeEditor(bg.querySelector('[data-np=scopebox]'), {}, allGroups);
  bg.querySelector('#npSave').onclick=async()=>{ const code=bg.querySelector('[data-np=code]').value.trim(); if(!code){toast('Укажите код','i-info');return;}
    const body={code,type:bg.querySelector('[data-np=type]').value,kind:bg.querySelector('[data-np=kind]').value,value:Number(bg.querySelector('[data-np=value]').value)||0,expires_at:bg.querySelector('[data-np=exp]').value,limit_uses:bg.querySelector('[data-np=limit]').value,blogger:bg.querySelector('[data-np=blogger]').value.trim(),type_key:bg.querySelector('[data-np=type_key]').value||'',note:bg.querySelector('[data-np=note]').value.trim(),scope:scopeEd.get()};
    const r=await api('/api/promos',{method:'POST',body:JSON.stringify(body)}); if(!r.ok){toast('Не удалось создать','i-x','#dc2626');return;} closeModal(); toast(body.type_key?'Промокод создаётся в 1С (дисконтная карта)':'Промокод создан','i-tag'); onSaved&&onSaved(); };
}
function cardTypeModal(ct,onSaved){
  const isFixed=ct.kind==='fixed';
  const bg=openModal(`<div class="modal-h"><div><h3>${esc(ct.name||'—')}</h3><div class="mh-sub">Вид карты / промо-программа 1С · ${ct.cards||0} карт</div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="fld"><label>Название</label><input data-ct="name" value="${esc(ct.name||'')}"></div>
    <div class="fld"><label>Скидка${isFixed?' (фиксированная, сом)':' (%)'}</label><input data-ct="discount" type="number" step="0.01" min="0" value="${ct.discount||0}"></div>
    <label class="ck" style="display:inline-flex;align-items:center;gap:8px;cursor:pointer;margin-top:4px"><input type="checkbox" data-ct="active" ${ct.deleted?'':'checked'}> Активна <span class="muted2">(снять галочку — пометит на удаление в 1С)</span></label>
    <div class="muted2" style="font-size:11px;margin-top:8px">Скидка применяется ко всем картам этого вида (${ct.cards||0}). Изменение уйдёт в 1С при следующем обмене.</div>
  </div>
  <div class="modal-f"><button class="btn" onclick="closeModal()">Отмена</button><button class="btn primary" id="ctSave">${ic('i-check2','sm')} Сохранить (→ 1С)</button></div>`);
  bg.querySelector('#ctSave').onclick=async()=>{
    const name=bg.querySelector('[data-ct=name]').value.trim();
    const discount=Number(bg.querySelector('[data-ct=discount]').value)||0;
    const active=bg.querySelector('[data-ct=active]').checked;
    if(!name){ toast('Название не может быть пустым','i-info','#d97706'); return; }
    const sb=bg.querySelector('#ctSave'); sb.disabled=true; const old=sb.innerHTML; sb.textContent='Сохранение…';
    const r=await api('/api/1c/card-types/'+encodeURIComponent(ct.key)+'/edit',{method:'POST',body:JSON.stringify({name,discount,deleted:!active})});
    sb.disabled=false; sb.innerHTML=old;
    if(!r.ok){ toast((r.data&&r.data.error)||'Ошибка','i-x','#dc2626'); return; }
    closeModal(); toast('Сохранено — уйдёт в 1С при обмене','i-check2'); onSaved&&onSaved();
  };
}
async function fetchGroups(){ const r=await api('/api/1c/groups'); return (r&&r.ok)?(r.data.items||[]):[]; }
function parseScope(s){ try{ return s?(typeof s==='string'?JSON.parse(s):s):{}; }catch(e){ return {}; } }
// сводка scope для списка: «все товары» / «ROCS, Ирригаторы +N»
function scopeSummary(s){ s=parseScope(s); const g=(s.groups||[]).map(x=>x.name), p=(s.products||[]); const parts=[...g]; if(p.length) parts.push(p.length+' тов.'); if(!parts.length) return '<span class="muted2">все товары</span>'; const head=parts.slice(0,2).join(', '); return esc(head)+(parts.length>2?(' +'+(parts.length-2)):''); }
// Скидка промокода на состав заказа: применяется к товарам из scope (пусто = ко всем). % или фикс.
function computePromoDiscount(items, promo){
  if(!promo||!items||!items.length) return 0;
  const sc=parseScope(promo.scope);
  const groups=new Set((sc.groups||[]).map(g=>g.ref));
  const prods=new Set((sc.products||[]).map(p=>p.key));
  const all=groups.size===0&&prods.size===0;
  let sub=0;
  for(const it of items){ const inScope=all||prods.has(it.ref)||(it.parent&&groups.has(it.parent)); if(inScope) sub+=(it.price||0)*(it.qty||1); }
  if(sub<=0) return 0;
  if(promo.kind==='fixed') return Math.min(Math.round(promo.value||0),Math.round(sub));
  return Math.round(sub*(promo.value||0)/100);
}
// ---------- АКЦИИ (CRM-конструктор) ----------
const ACTION_TYPES=[['percent','% скидка'],['fixed','Скидка, сом'],['1plus1','1+1 / N+1 подарок'],['bundle','Набор со скидкой'],['gift','Подарок за покупку']];
function actionTypeLabel(t){ const m=Object.fromEntries(ACTION_TYPES); return m[t]||t||'—'; }
function actionValueLabel(t){ return ({percent:'Скидка, %',fixed:'Скидка, сом','1plus1':'Купи N (1 = «1+1»)',bundle:'Скидка на набор, %',gift:'Порог суммы, сом (0 = любая)'})[t]||'Параметр'; }
function actionTypeHint(t){ return ({
  percent:'Скидка N% на товары из области ниже.',
  fixed:'Фиксированная скидка (сом) на товары из области.',
  '1plus1':'Купи N шт из области — 1 в подарок (для «1+1» поставь N=1). Бесплатным считается самый дешёвый товар.',
  bundle:'Купи товары набора (область ниже) вместе — скидка N% на набор. Состав набора опиши в комментарии.',
  gift:'Покупка из области на сумму ≥ порога → подарок. Что именно дарим — опиши в комментарии.',
})[t]||''; }
function actionDiscTxt(a){ const t=a.type,v=a.value||0; if(t==='percent')return '−'+v+'%'; if(t==='fixed')return '−'+money(v); if(t==='1plus1')return '1+1'; if(t==='bundle')return 'набор'; if(t==='gift')return 'подарок'; return '—'; }
// Редактор «на что распространяется»: группы (бренды/категории) + конкретные товары. Пусто = все товары.
function makeScopeEditor(box, scope, allGroups){
  let groups=((scope&&scope.groups)||[]).map(g=>({ref:g.ref,name:g.name}));
  let products=((scope&&scope.products)||[]).map(p=>({key:p.key,name:p.name}));
  const chip=(name,kind,i)=>`<span class="chip on" style="cursor:default;margin:0 4px 4px 0">${esc(name)} <span data-rm${kind}="${i}" style="cursor:pointer;color:var(--red);font-weight:700">×</span></span>`;
  function render(){
    box.innerHTML=`<div class="muted2" style="font-size:11px;margin-bottom:6px">Пусто = промокод на ВСЕ товары. Можно выбрать группы (бренды/категории) и/или конкретные товары.</div>
      <div class="row" style="gap:6px;align-items:flex-end;margin-bottom:6px">
        <div class="fld" style="flex:1;margin:0"><label>Группа (бренд / категория)</label><select data-se="gsel"><option value="">— выбрать —</option>${allGroups.map(g=>`<option value="${esc(g.ref_key)}" data-name="${esc(g.name)}">${esc(g.name)} (${g.count})</option>`).join('')}</select></div>
        <button type="button" class="btn sm" data-se="gadd">${ic('i-plus','sm')} группу</button>
      </div>
      <div style="margin-bottom:8px">${groups.length?groups.map((g,i)=>chip(g.name,'g',i)).join(''):'<span class="muted2" style="font-size:12px">группы не выбраны</span>'}</div>
      <div class="fld" style="margin:0;position:relative"><label>Конкретные товары</label><div class="fld-in" style="width:100%">${ic('i-search','sm')}<input data-se="psearch" placeholder="поиск товара в каталоге 1С" autocomplete="off" style="width:100%"></div><div data-se="psug" class="panel" style="position:absolute;left:0;right:0;top:calc(100% + 2px);z-index:40;display:none;max-height:180px;overflow:auto;box-shadow:var(--shadow-lg)"></div></div>
      <div style="margin-top:6px">${products.length?products.map((p,i)=>chip(p.name,'p',i)).join(''):''}</div>`;
    box.querySelector('[data-se=gadd]').onclick=()=>{ const sel=box.querySelector('[data-se=gsel]'); const ref=sel.value; if(!ref)return; const name=sel.options[sel.selectedIndex].dataset.name; if(!groups.some(g=>g.ref===ref)){ groups.push({ref,name}); render(); } };
    box.querySelectorAll('[data-rmg]').forEach(b=>b.onclick=()=>{ groups.splice(+b.dataset.rmg,1); render(); });
    box.querySelectorAll('[data-rmp]').forEach(b=>b.onclick=()=>{ products.splice(+b.dataset.rmp,1); render(); });
    const ps=box.querySelector('[data-se=psearch]'), sug=box.querySelector('[data-se=psug]'); let qt;
    ps.oninput=()=>{ clearTimeout(qt); const v=ps.value.trim(); if(v.length<2){sug.style.display='none';return;} qt=setTimeout(async()=>{ const r=await api('/api/1c/products?limit=8&q='+encodeURIComponent(v)); if(!r.ok||!(r.data.items||[]).length){sug.style.display='none';return;} sug.innerHTML=r.data.items.map(x=>`<div class="doc-row" data-key="${esc(x.ref_key)}" data-name="${esc(x.name)}"><div class="dt">${esc(x.name)}</div></div>`).join(''); sug.style.display='block'; sug.querySelectorAll('[data-key]').forEach(it=>it.onclick=()=>{ const key=it.dataset.key; if(!products.some(p=>p.key===key)) products.push({key,name:it.dataset.name}); ps.value=''; sug.style.display='none'; render(); }); },280); };
  }
  render();
  return { get:()=>({groups:groups.map(g=>({ref:g.ref,name:g.name})), products:products.map(p=>({key:p.key,name:p.name}))}) };
}
async function promoModalLive(p,onSaved){
  const allGroups=await fetchGroups();
  const bg=openModal(`<div class="modal-h"><div><h3>Промокод ${esc(p.code)}</h3><div class="mh-sub">${esc(p.type||'')} · −${p.value||0}${p.kind==='fixed'?' с':'%'}</div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="fld-row"><div class="fld"><label>Код</label><input data-pm="code" value="${esc(p.code||'')}"></div><div class="fld"><label>Тип</label><select data-pm="type">${['общая акция','сезонная','блогерский код','персональный'].map(x=>`<option ${x===p.type?'selected':''}>${x}</option>`).join('')}</select></div></div>
    <div class="fld-row"><div class="fld"><label>Скидка</label><input data-pm="value" type="number" value="${p.value||0}"></div><div class="fld"><label>Вид</label><select data-pm="kind"><option value="percent" ${p.kind!=='fixed'?'selected':''}>% процент</option><option value="fixed" ${p.kind==='fixed'?'selected':''}>сом фикс.</option></select></div></div>
    <div class="fld-row"><div class="fld"><label>Срок действия</label><input type="date" data-pm="exp" value="${esc(p.expires_at||'')}"></div><div class="fld"><label>Лимит</label><input data-pm="limit" type="number" value="${p.limit_uses||''}"></div></div>
    <div class="fld-row"><div class="fld"><label>Использований (конверсии)</label><input data-pm="uses" type="number" min="0" value="${p.uses||0}"></div><div class="fld"><label>Блогер</label><input data-pm="blogger" value="${esc(p.blogger||'')}"></div></div>
    <div class="fld"><label>Комментарий</label><input data-pm="note" value="${esc(p.note||'')}"></div>
    <div class="fld" style="border-top:1px solid var(--line);padding-top:12px"><label>На что распространяется</label><div data-pm="scopebox"></div></div>
  </div>
  <div class="modal-f"><button class="btn" id="pmDel" style="color:var(--red)">${ic('i-x','sm')} Удалить</button><button class="btn" id="pmArchive">${p.archived?'Из архива':'В архив'}</button><button class="btn" id="pmToggle">${p.active?'На паузу':'Активировать'}</button><button class="btn primary" id="pmSave">Сохранить</button></div>`);
  const scopeEd=makeScopeEditor(bg.querySelector('[data-pm=scopebox]'), parseScope(p.scope), allGroups);
  bg.querySelector('#pmArchive').onclick=async()=>{ const r=await api('/api/promos/'+p.id,{method:'POST',body:JSON.stringify({archived:!p.archived})}); if(r.ok){closeModal();toast(p.archived?'Возвращён из архива':'Перенесён в архив','i-tag');onSaved&&onSaved();} else toast('Ошибка','i-x','#dc2626'); };
  bg.querySelector('#pmSave').onclick=async()=>{ const body={code:bg.querySelector('[data-pm=code]').value.trim(),type:bg.querySelector('[data-pm=type]').value,kind:bg.querySelector('[data-pm=kind]').value,value:Number(bg.querySelector('[data-pm=value]').value)||0,expires_at:bg.querySelector('[data-pm=exp]').value,limit_uses:bg.querySelector('[data-pm=limit]').value,uses:Number(bg.querySelector('[data-pm=uses]').value)||0,blogger:bg.querySelector('[data-pm=blogger]').value.trim(),note:bg.querySelector('[data-pm=note]').value.trim(),scope:scopeEd.get()}; const r=await api('/api/promos/'+p.id,{method:'POST',body:JSON.stringify(body)}); if(!r.ok){toast('Ошибка','i-x','#dc2626');return;} closeModal(); toast('Сохранено','i-check2'); onSaved&&onSaved(); };
  bg.querySelector('#pmToggle').onclick=async()=>{ const r=await api('/api/promos/'+p.id,{method:'POST',body:JSON.stringify({active:!p.active})}); if(r.ok){closeModal();toast(p.active?'Промокод на паузе':'Промокод активирован','i-tag');onSaved&&onSaved();} else toast('Ошибка','i-x','#dc2626'); };
  bg.querySelector('#pmDel').onclick=async()=>{ if(!confirm('Удалить промокод?'))return; const r=await api('/api/promos/'+p.id,{method:'DELETE'}); if(r.ok){closeModal();toast('Удалено','i-check2');onSaved&&onSaved();} else toast('Ошибка','i-x','#dc2626'); };
}
async function newActionLive(onSaved){
  const allGroups=await fetchGroups();
  const bg=openModal(`<div class="modal-h"><div><h3>Новая акция</h3></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="fld"><label>Название *</label><input data-na="name" placeholder="напр. 1+1 на детские щётки"></div>
    <div class="fld-row"><div class="fld"><label>Тип</label><select data-na="type">${ACTION_TYPES.map(t=>`<option value="${t[0]}">${t[1]}</option>`).join('')}</select></div><div class="fld"><label data-na="vlabel">Скидка, %</label><input data-na="value" type="number" value="10"></div></div>
    <div class="note blue" data-na="vhint" style="margin:0 0 4px;font-size:11.5px"></div>
    <div class="fld-row"><div class="fld"><label>Начало</label><input type="date" data-na="from"></div><div class="fld"><label>Конец</label><input type="date" data-na="to"></div></div>
    <div class="fld"><label>Комментарий / условия</label><input data-na="note" placeholder="напр. при покупке от 2 шт."></div>
    <div class="fld" style="border-top:1px solid var(--line);padding-top:12px"><label>На какие товары</label><div data-na="scopebox"></div></div>
  </div>
  <div class="modal-f"><button class="btn" onclick="closeModal()">Отмена</button><button class="btn primary" id="naSave">Создать</button></div>`);
  const scopeEd=makeScopeEditor(bg.querySelector('[data-na=scopebox]'), {}, allGroups);
  const typeSel=bg.querySelector('[data-na=type]'), vlabel=bg.querySelector('[data-na=vlabel]'), vhint=bg.querySelector('[data-na=vhint]');
  const upd=()=>{ vlabel.textContent=actionValueLabel(typeSel.value); if(vhint)vhint.innerHTML=ic('i-info','sm')+' '+actionTypeHint(typeSel.value); };
  typeSel.onchange=upd; upd();
  bg.querySelector('#naSave').onclick=async()=>{ const name=bg.querySelector('[data-na=name]').value.trim(); if(!name){toast('Укажите название','i-info');return;}
    const body={name,type:typeSel.value,value:Number(bg.querySelector('[data-na=value]').value)||0,date_from:bg.querySelector('[data-na=from]').value,date_to:bg.querySelector('[data-na=to]').value,note:bg.querySelector('[data-na=note]').value.trim(),scope:scopeEd.get()};
    const r=await api('/api/actions',{method:'POST',body:JSON.stringify(body)}); if(!r.ok){toast('Не удалось создать','i-x','#dc2626');return;} closeModal(); toast('Акция создана','i-tag'); onSaved&&onSaved(); };
}
async function actionModalLive(a,onSaved){
  const allGroups=await fetchGroups();
  const bg=openModal(`<div class="modal-h"><div><h3>${esc(a.name)}</h3><div class="mh-sub">${esc(actionTypeLabel(a.type))} · ${actionDiscTxt(a)}</div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="note">${ic('i-info','sm')} Акция живёт в CRM. Авто-применение скидки на кассе/в 1С (Автоматические скидки) — Фаза 2. Сейчас можно вести правило и смотреть отчёт по продажам этих товаров.</div>
    <div class="fld section-gap"><label>Название</label><input data-am="name" value="${esc(a.name||'')}"></div>
    <div class="fld-row"><div class="fld"><label>Тип</label><select data-am="type">${ACTION_TYPES.map(t=>`<option value="${t[0]}" ${t[0]===a.type?'selected':''}>${t[1]}</option>`).join('')}</select></div><div class="fld"><label data-am="vlabel">${actionValueLabel(a.type)}</label><input data-am="value" type="number" value="${a.value||0}"></div></div>
    <div class="note blue" data-am="vhint" style="margin:0 0 4px;font-size:11.5px"></div>
    <div class="fld-row"><div class="fld"><label>Начало</label><input type="date" data-am="from" value="${esc((a.date_from||'').slice(0,10))}"></div><div class="fld"><label>Конец</label><input type="date" data-am="to" value="${esc((a.date_to||'').slice(0,10))}"></div></div>
    <div class="fld"><label>Комментарий / условия</label><input data-am="note" value="${esc(a.note||'')}"></div>
    <div class="fld" style="border-top:1px solid var(--line);padding-top:12px"><label>На какие товары</label><div data-am="scopebox"></div></div>
    <details class="fold section-gap"><summary>${ic('i-chart','sm')} Отчёт — продажи этих товаров за период</summary><div data-am="report" style="padding-top:8px"><div class="muted2" style="font-size:12px">Раскройте, чтобы загрузить…</div></div></details>
  </div>
  <div class="modal-f"><button class="btn" id="amDel" style="color:var(--red)">${ic('i-x','sm')} Удалить</button><button class="btn" id="amArch">${a.active?'В архив':'Из архива'}</button><button class="btn primary" id="amSave">Сохранить</button></div>`);
  const scopeEd=makeScopeEditor(bg.querySelector('[data-am=scopebox]'), parseScope(a.scope), allGroups);
  const typeSel=bg.querySelector('[data-am=type]'), vlabel=bg.querySelector('[data-am=vlabel]'), vhint=bg.querySelector('[data-am=vhint]');
  const updH=()=>{ vlabel.textContent=actionValueLabel(typeSel.value); if(vhint)vhint.innerHTML=ic('i-info','sm')+' '+actionTypeHint(typeSel.value); };
  typeSel.onchange=updH; updH();
  const rep=bg.querySelector('[data-am=report]'); let repLoaded=false;
  bg.querySelector('details.fold').addEventListener('toggle',async function(){ if(!this.open||repLoaded)return; repLoaded=true;
    const r=await api('/api/actions/'+a.id+'/report'); if(!r.ok){rep.innerHTML='<div class="muted2" style="font-size:12px">'+(r.status===403?'нет доступа':'нет данных / нет связи с 1С')+'</div>';return;}
    const d=r.data, t=d.totals||{};
    rep.innerHTML=`<div class="cards-row" style="margin-bottom:8px">${miniStat('i-box','#2563eb','Продано, шт',(t.qty||0).toLocaleString('ru-RU'))}${miniStat('i-money','#10b981','Выручка',money(t.revenue||0))}${miniStat('i-doc','#7c3aed','Чеков',(t.docs||0).toLocaleString('ru-RU'))}</div>`+
      `<div class="muted2" style="font-size:11px;margin-bottom:6px">период: ${esc(d.from||'весь')} – ${esc(d.to||'сейчас')}${d.scoped?'':' · <b>по ВСЕМ товарам</b> (область не задана)'}</div>`+
      (d.items&&d.items.length?('<table class="tbl"><thead><tr><th>Товар</th><th class="num">Шт</th><th class="num">Выручка</th></tr></thead><tbody>'+d.items.slice(0,30).map(x=>`<tr><td>${esc(x.name)}</td><td class="num">${(x.qty||0).toLocaleString('ru-RU')}</td><td class="num">${money(x.revenue||0)}</td></tr>`).join('')+'</tbody></table>'):'<div class="muted2" style="font-size:12px">Продаж по этим товарам за период нет.</div>'); });
  bg.querySelector('#amArch').onclick=async()=>{ const r=await api('/api/actions/'+a.id,{method:'POST',body:JSON.stringify({active:a.active?0:1})}); if(r.ok){closeModal();toast(a.active?'В архив':'Из архива','i-tag');onSaved&&onSaved();} else toast('Ошибка','i-x','#dc2626'); };
  bg.querySelector('#amSave').onclick=async()=>{ const body={name:bg.querySelector('[data-am=name]').value.trim(),type:typeSel.value,value:Number(bg.querySelector('[data-am=value]').value)||0,date_from:bg.querySelector('[data-am=from]').value,date_to:bg.querySelector('[data-am=to]').value,note:bg.querySelector('[data-am=note]').value.trim(),scope:scopeEd.get()}; if(!body.name){toast('Укажите название','i-info');return;} const r=await api('/api/actions/'+a.id,{method:'POST',body:JSON.stringify(body)}); if(!r.ok){toast('Ошибка','i-x','#dc2626');return;} closeModal(); toast('Сохранено','i-check2'); onSaved&&onSaved(); };
  bg.querySelector('#amDel').onclick=async()=>{ if(!confirm('Удалить акцию?'))return; const r=await api('/api/actions/'+a.id,{method:'DELETE'}); if(r.ok){closeModal();toast('Удалено','i-check2');onSaved&&onSaved();} else toast('Ошибка','i-x','#dc2626'); };
}

// ---------- BLOGGERS ----------
const BLOG_PLATFORMS=[['','—'],['instagram','instagram'],['tiktok','tiktok'],['youtube','youtube'],['telegram','telegram'],['другое','другое']];
const BLOG_MODELS=[['per_sale','За продажу (сом)'],['percent','% от продаж'],['fixed','Фикс / мес'],['barter','Бартер']];
function payoutLabel(b){ const m=b.payout_model||'per_sale', v=b.payout_value||0; if(m==='barter')return 'Бартер'; if(m==='percent')return v+'% с продаж'; if(m==='fixed')return money(v)+'/мес'; return money(v)+' / прод.'; }
function blogStatusTag(s){ return s==='paused'?'<span class="tag amber">пауза</span>':s==='archived'?'<span class="tag">архив</span>':'<span class="tag green">активен</span>'; }
// Сколько причитается блогеру по его модели оплаты (для подсказки «сколько платить»).
function accrualDue(b){
  const r=Number(b.payout_value)||0, m=b.payout_model||'per_sale';
  if(m==='per_sale') return Math.round(r*(b.uses||0));
  if(m==='percent')  return Math.round(r*(b.revenue||0)/100);
  if(m==='fixed')    return Math.round(r);
  return 0; // barter
}
// Стоимость действий: «факт» (по выплатам) если есть выплаты, иначе «план» (ожидаемо по модели оплаты).
// Бартер — деньгами не платим, показываем «бартер».
// ---------- Экспорт в CSV (открывается в Excel: UTF-8 BOM + разделитель «;») ----------
function csvCell(v){ if(v==null) v=''; if(typeof v==='number') return String(v); v=String(v); return /[";\n\r]/.test(v)?('"'+v.replace(/"/g,'""')+'"'):v; }
function downloadCSV(filename, headers, rows){
  const sep=';';
  const body=[headers.map(csvCell).join(sep)].concat((rows||[]).map(r=>r.map(csvCell).join(sep))).join('\r\n');
  const blob=new Blob(['﻿'+body],{type:'text/csv;charset=utf-8;'});
  const url=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=url; a.download=filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}
// Постранично добираем ВСЕ строки (списки лимитированы 500/запрос) под текущие фильтры.
async function fetchAllPaged(path, params){
  const out=[], lim=500; let offset=0;
  for(let i=0;i<600;i++){
    const qs=new URLSearchParams(Object.assign({},params||{},{limit:String(lim),offset:String(offset)}));
    const r=await api(path+(path.indexOf('?')<0?'?':'&')+qs.toString());
    if(!r||!r.ok) break;
    const items=(r.data&&r.data.items)||[];
    out.push(...items);
    if(items.length<lim) break;
    offset+=lim;
  }
  return out;
}
async function withExport(btn, fn){ if(!btn) return fn(); const t=btn.innerHTML; btn.disabled=true; btn.textContent='Готовлю…'; try{ await fn(); }catch(e){ toast('Ошибка экспорта','i-x','#dc2626'); } btn.disabled=false; btn.innerHTML=t; }
function csvStamp(){ const d=new Date(); return d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0'); }
function ymNow(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); }
function ymAdd(ym,delta){ const p=(ym||ymNow()).split('-').map(Number); const d=new Date(p[0],p[1]-1+delta,1); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); }
function recentMonths(n){ const out=[]; let ym=ymNow(); for(let i=0;i<n;i++){ out.push(ym); ym=ymAdd(ym,-1); } return out; }
function ymLabel(m){ if(!m) return 'весь период'; const p=String(m).split('-'); const nm=['','Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь']; return (nm[+p[1]]||m)+' '+p[0]; }
function fmtN(n){ return (Number(n)||0).toLocaleString('ru-RU'); }
function payoutLabel(model,value){ const v=Number(value)||0; if(model==='barter') return 'бартер'; if(model==='percent') return v?(v+'%'):'—'; if(model==='fixed') return v?('фикс '+money(v)):'фикс'; return v?(money(v)+'/прод'):'за продажу'; }
function blogKpiLine(b){ const p=[]; if((b.videos_plan||0)||(b.videos_fact||0)) p.push(`ролики ${b.videos_fact||0}/${b.videos_plan||0}`); if(b.views_target) p.push(`просмотры ${fmtN(b.views||0)}/${fmtN(b.views_target)}`); if(b.reach_target) p.push(`охват ${fmtN(b.reach||0)}/${fmtN(b.reach_target)}`); return p.join(' · '); }
function blogCost(b){
  const isBarter=(b.payout_model||'')==='barter';
  const basis=(b.paid||0)>0?(b.paid||0):accrualDue(b);
  const lbl=(b.paid||0)>0?'факт':'план';
  const cm=(denom,mult)=> isBarter?'бартер':((denom>0&&basis>0)?money(Math.round(basis/denom*(mult||1))):'—');
  return { cpa:cm(b.uses,1), cpc:cm(b.clicks,1), cpm:cm(b.impressions,1000), lbl, basis, isBarter };
}
function blogCard(b){
  const kpi=blogKpiLine(b);
  const vids=((b.videos_plan||0)||(b.videos_fact||0))?`${b.videos_fact||0} / ${b.videos_plan||0}`:'—';
  return `<div class="list-card" style="cursor:pointer">
    <div class="row"><span class="avatar-xs" style="width:42px;height:42px;font-size:14px;background:${avBg(b.nick||b.name||'?')}">${initials(b.name||b.nick||'?')}</span>
      <div style="min-width:0"><div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(b.nick||b.name||'—')}</div><div class="muted" style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(b.name||'')}${b.topic?(' · '+esc(b.topic)):''}</div></div>
      ${b.auto?`<span class="tag green" style="margin-left:auto;flex:none" title="Конверсии и выручка из чеков 1С">1С · авто</span>`:`<span style="margin-left:auto;flex:none">${blogStatusTag(b.status)}</span>`}</div>
    <div class="grid-2b section-gap" style="gap:11px">
      <div><div class="muted" style="font-size:11px" title="Покупки по промокоду из чеков 1С за месяц">Конверсии</div><div style="font-weight:700">${b.uses||0}</div></div>
      <div><div class="muted" style="font-size:11px">Выручка</div><div style="font-weight:700;white-space:nowrap">${money(b.revenue||0)}</div></div>
      <div><div class="muted" style="font-size:11px" title="Просмотры за месяц (вносятся вручную)">Просмотры</div><div style="font-weight:700">${fmtN(b.views||0)}</div></div>
      <div><div class="muted" style="font-size:11px" title="Ролики: факт / план за месяц">Ролики ф/п</div><div style="font-weight:700">${vids}</div></div>
    </div>
    ${kpi?`<div class="muted2" style="font-size:11px;margin-top:8px">KPI · ${esc(kpi)}</div>`:''}
    <div class="row section-gap" style="justify-content:space-between;padding-top:12px;border-top:1px solid var(--line)">
      <div class="row" style="gap:6px"><span class="tag" title="Условия оплаты за месяц">${esc(payoutLabel(b.payout_model,b.payout_value))}</span>${b.platform?`<span class="tag">${esc(b.platform)}</span>`:''}</div>
      <div style="text-align:right"><div class="muted" style="font-size:11px">Выплаты</div><div style="font-weight:800;color:var(--accent2);white-space:nowrap">${money(b.paid||0)}</div></div>
    </div></div>`;
}
function blogCardDemo(b){
  return `<div class="list-card">
    <div class="row"><span class="avatar-xs" style="width:42px;height:42px;font-size:14px;background:${avBg(b.nick)}">${initials(b.name)}</span>
      <div><div style="font-weight:700">${esc(b.nick)}</div><div class="muted" style="font-size:12px">${esc(b.name)} · ${esc(b.topic)}</div></div>
      <span class="tag pink" style="margin-left:auto">${esc(b.code)}</span></div>
    <div class="grid-2b section-gap" style="gap:11px">
      <div><div class="muted" style="font-size:11px">Охват</div><div style="font-weight:700">${esc(b.reach)}</div></div>
      <div><div class="muted" style="font-size:11px">Переходы</div><div style="font-weight:700">${b.clicks}</div></div>
      <div><div class="muted" style="font-size:11px">Продажи</div><div style="font-weight:700">${b.sales}</div></div>
      <div><div class="muted" style="font-size:11px">Средний чек</div><div style="font-weight:700">${money(b.avg)}</div></div>
    </div>
    <div class="row section-gap" style="justify-content:space-between;padding-top:12px;border-top:1px solid var(--line)">
      <div><div class="muted" style="font-size:11px">ROI</div><div style="font-weight:800;color:var(--accent2);font-size:18px">${b.roi}</div></div>
      <div style="text-align:right"><div class="muted" style="font-size:11px">Выплачено</div><div style="font-weight:700">${money(b.paid)}</div></div>
    </div></div>`;
}
PAGES.bloggers=(c)=>{
  const tbar=el(`<div class="toolbar" style="flex-wrap:wrap;gap:10px">
    <div class="fld-in">${ic('i-search','sm')}<input placeholder="Поиск по нику, имени, коду, нише…" data-bl="q"></div>
    <label class="muted" style="font-size:12px;display:flex;align-items:center;gap:6px">Месяц <select class="sel" data-bl="month"><option value="">весь период</option></select></label>
    <label class="muted" style="font-size:12px;display:flex;align-items:center;gap:6px">Филиал <select class="sel" data-bl="store"><option value="">все</option></select></label>
    <div class="spacer"></div>
    <button class="btn" id="blogExport" title="Выгрузить блогеров за выбранный месяц в CSV (Excel)">${ic('i-doc','sm')} Экспорт</button>
    <button class="btn" id="blogHelpBtn">${ic('i-info','sm')} Как считается</button>
    <button class="btn" id="addExistBtn" title="Добавить в выбранный месяц блогера, который уже есть в других месяцах">${ic('i-plus','sm')} Существующего</button>
    <button class="btn primary" id="newBlogBtn">${ic('i-plus','sm')} Блогер</button></div>`);
  const cards=el(`<div class="cards-row section-gap"></div>`);
  const grid=el(`<div class="grid-3 section-gap"></div>`);
  c.appendChild(tbar); c.appendChild(cards); c.appendChild(grid);
  c.appendChild(el(`<div class="note blue section-gap">${ic('i-info','sm')} Данные ведутся <b>по месяцам</b>: выберите месяц вверху — карточки покажут показатели именно за него. Конверсии/выручка — авто из чеков 1С за месяц; охват, просмотры, ролики (план/факт), условия оплаты и выплаты — вносятся вручную за каждый месяц. «Весь период» — суммы по всем месяцам.</div>`));
  const qI=tbar.querySelector('[data-bl=q]'), mSel=tbar.querySelector('[data-bl=month]'), sSel=tbar.querySelector('[data-bl=store]');
  // месяцы: последние 12 + «весь период»; по умолчанию — текущий (workflow «данные за месяц»).
  function fillMonths(extra){ const set=[...new Set([...(extra||[]), ...recentMonths(12)])].filter(Boolean).sort().reverse(); const cur=mSel.value; mSel.innerHTML='<option value="">весь период</option>'+set.map(m=>`<option value="${m}">${ymLabel(m)}</option>`).join(''); mSel.value = cur || ymNow(); }
  fillMonths();
  let storesFilled=false;
  async function fillStores(){ if(storesFilled)return; storesFilled=true; try{ const sr=await api('/api/1c/stores'); if(sr.ok){ sSel.innerHTML='<option value="">все филиалы</option>'+(sr.data.items||[]).map(s=>`<option value="${esc(s.ref_key)}">${esc(s.name)}</option>`).join(''); } }catch(e){} }
  async function load(){
    const q=qI.value.trim();
    const r=await api('/api/bloggers?q='+encodeURIComponent(q)+'&month='+encodeURIComponent(mSel.value)+'&store='+encodeURIComponent(sSel.value));
    if(!r.ok){ cards.innerHTML=miniStat('i-star','#db2777','Блогеры','демо'); grid.innerHTML=(DB.bloggers||[]).map(blogCardDemo).join(''); return; }
    if(!mSel._filled){ fillMonths(r.data.months||[]); mSel._filled=1; fillStores(); }
    const t=r.data.totals||{};
    cards.innerHTML = miniStat('i-star','#db2777','Всего блогеров',t.total||0)
      + miniStat('i-doc','#7c3aed','Охват Σ',(t.reach||0).toLocaleString('ru-RU'))
      + miniStat('i-star','#0891b2','Просмотры Σ',(t.views||0).toLocaleString('ru-RU'))
      + miniStat('i-tag','#10b981','Конверсии',t.conversions||0)
      + miniStat('i-chart','#2563eb','Выручка',money(t.revenue||0))
      + miniStat('i-money','#d97706','Выплаты',money(t.paid||0));
    const items=r.data.items||[];
    if(!items.length){ grid.innerHTML=`<div class="panel" style="grid-column:1/-1;text-align:center;padding:42px;color:var(--muted)">${ic('i-star','lg')}<div style="margin-top:8px;font-weight:600">${q?'Ничего не найдено':'Блогеров пока нет'}</div><div class="muted2" style="font-size:12px;margin-top:4px">${q?'Измените запрос':'Добавьте первого партнёра кнопкой «Блогер»'}</div></div>`; return; }
    grid.innerHTML=''; items.forEach(b=>{ const card=el(blogCard(b)); card.onclick=()=>bloggerModalLive(b,load,mSel.value||ymNow()); grid.appendChild(card); });
  }
  qI.addEventListener('input',()=>{clearTimeout(qI._t);qI._t=setTimeout(load,300);});
  mSel.onchange=load; sSel.onchange=load;
  tbar.querySelector('#newBlogBtn').onclick=()=>newBloggerLive(load,mSel.value||ymNow());
  tbar.querySelector('#addExistBtn').onclick=()=>addExistingBloggerModal(mSel.value||ymNow(),load);
  tbar.querySelector('#blogHelpBtn').onclick=()=>bloggerMethodModal();
  tbar.querySelector('#blogExport').onclick=(e)=>withExport(e.currentTarget,async()=>{
    const q=qI.value.trim(), mo=mSel.value, sv=sSel.value;
    const r=await api('/api/bloggers?q='+encodeURIComponent(q)+'&month='+encodeURIComponent(mo)+'&store='+encodeURIComponent(sv));
    const items=(r&&r.ok&&r.data&&r.data.items)||[];
    if(!items.length){ toast('Нет блогеров для экспорта','i-info'); return; }
    const modelName={per_sale:'за продажу',percent:'% от продаж',fixed:'фикс/мес',barter:'бартер'};
    const headers=['Ник','Имя','Площадка','Ниша','Охват','Просмотры','Показы','Переходы','Ролики план','Ролики факт','Конверсии','Выручка','Модель оплаты','Ставка','Выплаты','Статус'];
    const data=items.map(b=>[b.nick||'', b.name||'', b.platform||'', b.topic||'', b.reach||0, b.views||0, b.impressions||0, b.clicks||0, b.videos_plan||0, b.videos_fact||0, b.uses||0, b.revenue||0, modelName[b.payout_model]||b.payout_model||'', b.payout_value||0, b.paid||0, b.status||'']);
    downloadCSV('Блогеры_'+(mo||'весь_период')+'_'+csvStamp()+'.csv', headers, data);
    toast('Выгружено блогеров: '+items.length,'i-check2');
  });
  load();
};
function bloggerMethodModal(){
  const R='style="padding:4px 0"';
  openModal(`<div class="modal-h"><div><h3>Как считаются метрики блогеров</h3><div class="mh-sub">Откуда данные и формулы</div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b" style="font-size:13.5px;line-height:1.5">
    <div class="panel" style="margin-top:0"><div class="panel-h"><h3>${ic('i-sync','sm')} Откуда данные</h3></div><div class="panel-b">
      <div ${R}><b>Конверсии</b> — автоматически из чеков 1С по промокоду/карте блогера (реальные покупки).</div>
      <div ${R}><b>Выручка</b> — автоматически из тех же чеков.</div>
      <div ${R}><b>Показы / Переходы / ER</b> — вручную (статистика из аккаунта блогера: скрин инсайтов).</div>
    </div></div>
    <div class="panel section-gap"><div class="panel-h"><h3>${ic('i-money','sm')} Модели оплаты</h3></div><div class="panel-b">
      <div ${R}><b>За продажу (сом)</b> — фикс. сумма за каждую конверсию.</div>
      <div ${R}><b>% от продаж</b> — процент от выручки по коду.</div>
      <div ${R}><b>Фикс / мес</b> — фиксированная сумма в месяц.</div>
      <div ${R}><b>Бартер</b> — оплата товаром, без денег.</div>
    </div></div>
    <div class="panel section-gap"><div class="panel-h"><h3>${ic('i-target','sm')} Стоимость · план и факт</h3></div><div class="panel-b">
      <div ${R}><span class="tag amber">план</span> — ожидаемо по модели оплаты (ещё до выплаты).</div>
      <div ${R}><span class="tag green">факт</span> — по реальным выплатам.</div>
      <div ${R}><b>CPA</b> = выплата ÷ конверсии — стоимость одной покупки.</div>
      <div ${R}><b>CPC</b> = выплата ÷ переходы — стоимость клика.</div>
      <div ${R}><b>CPM</b> = выплата ÷ показы × 1000 — стоимость 1000 показов.</div>
    </div></div>
    <div class="panel section-gap"><div class="panel-h"><h3>${ic('i-star','sm')} ER · вовлечённость</h3></div><div class="panel-b">
      <div ${R}>ER = (лайки + комментарии + репосты) ÷ охват × 100%.</div>
      <div ${R}><span style="color:#dc2626;font-weight:700">&lt;1%</span> возможна накрутка · <span style="color:#d97706;font-weight:700">1–3%</span> норма · <span style="color:#16a34a;font-weight:700">3–6%</span> хорошо · <span style="color:#10b981;font-weight:700">&gt;6%</span> отлично.</div>
    </div></div>
    <div class="note blue">${ic('i-info','sm')} Выплаты фиксируются вручную (кнопка «Выплата» в карточке блогера), история — в «Журнале».</div>
  </div>
  <div class="modal-f"><button class="btn primary" onclick="closeModal()">Понятно</button></div>`,'wide');
}
async function fetchBloggerCodes(){ const r=await api('/api/promos'); if(!r||!r.ok) return []; return (r.data.items||[]).filter(p=>(p.type||'')==='блогерский код'); }
function codeSelectHtml(codes, selected, attr){
  const sel=(selected||'').toUpperCase();
  let opts='<option value="">— без кода —</option>'+codes.map(c=>`<option value="${esc(c.code)}" ${(c.code||'').toUpperCase()===sel?'selected':''}>${esc(c.code)}${c.uses?(' · '+c.uses+' исп.'):''}</option>`).join('');
  if(sel && !codes.some(c=>(c.code||'').toUpperCase()===sel)) opts+=`<option value="${esc(selected)}" selected>${esc(selected)} (текущий)</option>`;
  return `<select ${attr}>${opts}</select>`;
}
function blogCodeHint(codes){ return codes.length?'':`<div class="note amber">${ic('i-info','sm')} Блогерских промокодов пока нет. Создайте код в разделе «Маркетинг» (тип «блогерский код») — он появится в списке.</div>`; }
// Промо-карты 1С (виды «Промокод…») — реальный источник конверсий/выручки по чекам.
async function fetchPromoCards(){ const r=await api('/api/1c/promocards'); if(!r||!r.ok) return []; return r.data.items||[]; }
function cardSelectHtml(cards, selectedRef, attr){
  const sel=selectedRef||'';
  let opts='<option value="">— не привязан —</option>'+cards.map(c=>`<option value="${esc(c.ref_key)}" ${c.ref_key===sel?'selected':''}>${esc(c.name)} · ${c.uses||0} исп.</option>`).join('');
  if(sel && !cards.some(c=>c.ref_key===sel)) opts+=`<option value="${esc(sel)}" selected>(текущая карта)</option>`;
  return `<select ${attr}>${opts}</select>`;
}
function cardHint(cards){ return cards.length?'':`<div class="note amber">${ic('i-info','sm')} Промо-карты из 1С не найдены — появятся после синхронизации (виды карт «Промокод…»). Пока конверсии можно не привязывать.</div>`; }
// Поисковый дропдаун промокодов (список растёт — по одному коду на блогера). Скрытый input несёт
// тот же data-*="card_ref", что и прежний select → код сохранения не меняется.
function cardSearchHtml(cards, selectedRef, attr){
  const sel=selectedRef||'';
  const lbl=c=>`${esc(c.name)} · ${c.uses||0} исп.`;
  const cur=cards.find(c=>c.ref_key===sel);
  const curTxt=cur?`${cur.name} · ${cur.uses||0} исп.`:'';
  let opts='<div class="pcpick-opt" data-ref="">— не привязан —</div>';
  opts+=cards.map(c=>`<div class="pcpick-opt" data-ref="${esc(c.ref_key)}" data-lbl="${esc(((c.name||'')+' '+(c.type||'')).toLowerCase())}">${lbl(c)}</div>`).join('');
  if(sel&&!cur) opts+=`<div class="pcpick-opt" data-ref="${esc(sel)}">(текущая карта)</div>`;
  return `<div class="pcpick"><input type="hidden" ${attr} value="${esc(sel)}"><input type="text" class="pcpick-in" autocomplete="off" placeholder="Поиск промокода…" value="${esc(curTxt)}"><div class="pcpick-pop" hidden>${opts}</div></div>`;
}
function wireCardSearch(scope){
  if(!document.getElementById('pcpick-css')){ const st=document.createElement('style'); st.id='pcpick-css'; st.textContent='.pcpick{position:relative}.pcpick .pcpick-in{width:100%}.pcpick-pop{position:absolute;z-index:60;left:0;right:0;top:calc(100% + 4px);max-height:260px;overflow:auto;background:var(--panel,#13211b);border:1px solid var(--line2,#2a4636);border-radius:10px;padding:4px;box-shadow:0 12px 30px rgba(0,0,0,.35)}.pcpick-pop[hidden]{display:none}.pcpick-opt{padding:8px 10px;border-radius:7px;cursor:pointer;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--txt,#e9f3ee)}.pcpick-opt:hover{background:var(--accent-soft,#10b98122)}.pcpick-opt[hidden]{display:none}'; document.head.appendChild(st); }
  (scope||document).querySelectorAll('.pcpick').forEach(pick=>{
    if(pick.__wired) return; pick.__wired=1;
    const hid=pick.querySelector('input[type=hidden]'), txt=pick.querySelector('.pcpick-in'), pop=pick.querySelector('.pcpick-pop');
    const opts=Array.from(pop.querySelectorAll('.pcpick-opt'));
    const labelFor=ref=>{ if(!ref) return ''; const o=opts.find(o=>o.dataset.ref===ref); return o?o.textContent.trim():''; };
    const filter=q=>{ q=(q||'').trim().toLowerCase(); opts.forEach(o=>{ if(!o.dataset.ref){o.hidden=false;return;} const hay=(o.dataset.lbl||'')+' '+o.textContent.toLowerCase(); o.hidden=!!q&&hay.indexOf(q)===-1; }); };
    txt.onfocus=()=>{ filter(''); pop.hidden=false; txt.select(); };
    txt.oninput=()=>{ pop.hidden=false; filter(txt.value); };
    txt.onblur=()=>setTimeout(()=>{ pop.hidden=true; txt.value=labelFor(hid.value); },150);
    opts.forEach(o=>{ o.onmousedown=e=>{ e.preventDefault(); hid.value=o.dataset.ref||''; txt.value=o.dataset.ref?o.textContent.trim():''; pop.hidden=true; }; });
  });
}
async function newBloggerLive(onSaved,ym){
  ym=(ym||ymNow()).slice(0,7);
  const cards=await fetchPromoCards();
  const bg=openModal(`<div class="modal-h"><div><h3>Новый блогер</h3><div class="mh-sub">данные за <b>${esc(ymLabel(ym))}</b></div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="fld-row"><div class="fld"><label>Ник / аккаунт *</label><input data-nb="nick" placeholder="@nick"></div><div class="fld"><label>Имя</label><input data-nb="name" placeholder="Имя Фамилия"></div></div>
    <div class="fld-row"><div class="fld"><label>Площадка</label><select data-nb="platform">${BLOG_PLATFORMS.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></div><div class="fld"><label>Ниша / тематика</label><input data-nb="topic" placeholder="Бьюти, стоматология…"></div></div>
    <div class="fld-row"><div class="fld"><label>Охват (за ${esc(ymLabel(ym))})</label><input data-nb="reach" type="number" min="0" placeholder="напр. 82000"></div><div class="fld"><label>Промокод (карта 1С)</label>${cardSearchHtml(cards,'','data-nb="card_ref"')}</div></div>
    <div class="fld-row"><div class="fld"><label>Модель оплаты</label><select data-nb="payout_model">${BLOG_MODELS.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></div><div class="fld"><label>Ставка</label><input data-nb="payout_value" type="number" value="0"></div></div>
    <div class="fld"><label>Контакт для выплат</label><input data-nb="contact" placeholder="телефон / карта / Kaspi"></div>
    <div class="fld"><label>Комментарий</label><input data-nb="note"></div>
    ${cardHint(cards)}<div class="note blue">${ic('i-info','sm')} Привяжите промо-карту из 1С — конверсии и выручка считаются автоматически из чеков за месяц. Просмотры, ролики и остальное вносятся вручную по месяцам после создания.</div>
  </div>
  <div class="modal-f"><button class="btn" onclick="closeModal()">Отмена</button><button class="btn primary" id="nbSave">Создать</button></div>`);
  wireCardSearch(bg);
  bg.querySelector('#nbSave').onclick=async()=>{
    const g=s=>bg.querySelector('[data-nb='+s+']').value;
    const nick=g('nick').trim(), name=g('name').trim();
    if(!nick&&!name){toast('Укажите ник или имя','i-info');return;}
    const body={nick,name,platform:g('platform'),topic:g('topic').trim(),card_ref:g('card_ref'),payout_model:g('payout_model'),payout_value:Number(g('payout_value'))||0,contact:g('contact').trim(),note:g('note').trim()};
    const r=await api('/api/bloggers',{method:'POST',body:JSON.stringify(body)});
    if(!r.ok){toast('Не удалось создать','i-x','#dc2626');return;}
    const id=r.data&&r.data.id;
    if(id){ await api('/api/bloggers/'+id+'/month',{method:'POST',body:JSON.stringify({ym,reach:Number(String(g('reach')).replace(/[^\d]/g,''))||0,payout_model:g('payout_model'),payout_value:Number(g('payout_value'))||0})}); }
    closeModal(); toast('Блогер добавлен','i-star'); onSaved&&onSaved();
  };
}
// Пикер: добавить СУЩЕСТВУЮЩЕГО блогера (из другого месяца) в выбранный месяц.
async function addExistingBloggerModal(ym, onSaved){
  ym=(ym||ymNow()).slice(0,7);
  const r=await api('/api/bloggers/absent?ym='+encodeURIComponent(ym));
  const items=(r&&r.ok&&r.data&&r.data.items)||[];
  const rowsHtml=items.length?items.map(b=>`<div class="row abx-row" style="justify-content:space-between;align-items:center;padding:9px 4px;border-bottom:1px solid var(--line)">
    <div style="min-width:0"><div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(b.nick||b.name||'—')}</div><div class="muted2" style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(b.name||'')}${b.topic?(' · '+esc(b.topic)):''}</div></div>
    <button class="btn sm primary" data-add="${esc(b.id)}" style="flex:none">Добавить</button></div>`).join('')
    :`<div class="muted2" style="padding:22px;text-align:center;font-size:13px">Все блогеры уже есть в этом месяце</div>`;
  const bg=openModal(`<div class="modal-h"><div><h3>Добавить существующего блогера</h3><div class="mh-sub">в <b>${esc(ymLabel(ym))}</b> · только те, кого ещё нет в этом месяце</div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b"><div class="fld-in">${ic('i-search','sm')}<input id="abxQ" placeholder="Поиск по нику/имени…" autocomplete="off"></div><div id="abxList" class="section-gap">${rowsHtml}</div></div>
  <div class="modal-f"><button class="btn" onclick="closeModal()">Закрыть</button></div>`);
  const q=bg.querySelector('#abxQ');
  q.oninput=()=>{ const s=q.value.trim().toLowerCase(); bg.querySelectorAll('.abx-row').forEach(row=>{ row.hidden=!!s && row.textContent.toLowerCase().indexOf(s)===-1; }); };
  bg.querySelectorAll('[data-add]').forEach(btn=>btn.onclick=async()=>{
    btn.disabled=true;
    const rr=await api('/api/bloggers/'+btn.dataset.add+'/add-month',{method:'POST',body:JSON.stringify({ym})});
    if(!rr.ok){btn.disabled=false;toast((rr.data&&rr.data.error)||'Ошибка','i-x','#dc2626');return;}
    const row=btn.closest('.abx-row'); if(row) row.remove();
    toast('Добавлен в '+ymLabel(ym),'i-check2'); onSaved&&onSaved();
  });
}
// ER (вовлечённость): цвет + словесная оценка. <1% низкий, 1–3 норма, 3–6 хорошо, >6 отлично.
function erRate(er){ er=Number(er)||0; if(!er) return {c:'var(--muted)',w:''}; if(er<1) return {c:'#dc2626',w:'низкий — возможна накрутка'}; if(er<3) return {c:'#d97706',w:'норма'}; if(er<6) return {c:'#16a34a',w:'хорошо'}; return {c:'#10b981',w:'отлично'}; }
function erBadge(er,compact){ er=Number(er)||0; const r=erRate(er); if(!er) return '<span class="muted2">—</span>'; return `<span style="color:${r.c};font-weight:700">${er}%</span>${(!compact&&r.w)?` <span class="muted2" style="font-size:11px">· ${r.w}</span>`:''}`; }
async function bloggerModalLive(b,onSaved,ym){
  ym=(ym||ymNow()).slice(0,7);
  const [cards,mr]=await Promise.all([fetchPromoCards(), api('/api/bloggers/'+b.id+'/month?ym='+encodeURIComponent(ym))]);
  const md=(mr&&mr.ok&&mr.data)?mr.data:{}; const m=md.month||{}; const def=md.defaults||{};
  const uses=(md.uses!=null?md.uses:(b.uses||0)), revenue=(md.revenue!=null?md.revenue:(b.revenue||0));
  const pm=m.payout_model||def.payout_model||b.payout_model||'per_sale';
  const pv=(m.payout_value!=null?m.payout_value:(def.payout_value!=null?def.payout_value:(b.payout_value||0)));
  const mv=(k)=>(m[k]!=null?m[k]:0);
  const nextYm=ymAdd(ym,1);
  const payoutRows=(list)=>(list&&list.length)?list.map(p=>`<tr><td>${new Date(p.created_at).toLocaleDateString('ru-RU')}</td><td class="num">${money(p.amount||0)}</td><td class="muted2" style="font-size:12px">${esc(p.note||'')}</td></tr>`).join(''):`<tr><td colspan="3" class="muted2" style="padding:10px;font-size:12px">Выплат за ${esc(ymLabel(ym))} нет</td></tr>`;
  const bg=openModal(`<div class="modal-h"><div><h3>${esc(b.nick||b.name||'Блогер')}</h3><div class="mh-sub">${esc(b.name||'')}${b.topic?(' · '+esc(b.topic)):''} · <b>${esc(ymLabel(ym))}</b></div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="cards-row">
      ${miniStat('i-tag','#10b981','Конверсии'+(b.auto?' · авто':''),uses)}
      ${miniStat('i-chart','#2563eb','Выручка',money(revenue))}
      ${miniStat('i-star','#0891b2','Просмотры',fmtN(mv('views')))}
      ${miniStat('i-money','#d97706','Выплаты',money(md.paid||0))}
    </div>
    <div class="muted2" style="font-size:11px;margin-top:6px">Конверсии/выручка — авто из чеков 1С за ${esc(ymLabel(ym))}. Остальное вносится вручную за этот месяц.</div>
    <div class="row section-gap" style="align-items:center"><div style="font-weight:700;font-size:13px">Профиль</div><span class="muted2" style="font-size:11px;margin-left:8px">общие данные, не зависят от месяца</span></div>
    <div class="fld-row"><div class="fld"><label>Ник / аккаунт</label><input data-bm="nick" value="${esc(b.nick||'')}"></div><div class="fld"><label>Имя</label><input data-bm="name" value="${esc(b.name||'')}"></div></div>
    <div class="fld-row"><div class="fld"><label>Площадка</label><select data-bm="platform">${BLOG_PLATFORMS.map(([v,t])=>`<option value="${v}" ${v===(b.platform||'')?'selected':''}>${t}</option>`).join('')}</select></div><div class="fld"><label>Ниша</label><input data-bm="topic" value="${esc(b.topic||'')}"></div></div>
    <div class="fld-row"><div class="fld"><label>Промокод (карта 1С)</label>${cardSearchHtml(cards,b.card_ref,'data-bm="card_ref"')}</div><div class="fld"><label>Статус</label><select data-bm="status">${[['active','Активен'],['paused','Пауза'],['archived','Архив']].map(([v,t])=>`<option value="${v}" ${v===(b.status||'active')?'selected':''}>${t}</option>`).join('')}</select></div></div>
    <div class="fld"><label>Контакт для выплат</label><input data-bm="contact" value="${esc(b.contact||'')}"></div>
    <div class="fld"><label>Комментарий (профиль)</label><input data-bm="note" value="${esc(b.note||'')}"></div>
    <div class="row section-gap" style="justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:14px">
      <div style="font-weight:700;font-size:13px">Показатели за ${esc(ymLabel(ym))}</div>
      <button class="btn sm" id="bmCopy" title="Скопировать условия и план (цели/ролики) на ${esc(ymLabel(nextYm))}">Копировать на ${esc(ymLabel(nextYm))} ➜</button>
    </div>
    <div class="fld-row"><div class="fld"><label>Просмотры (факт)</label><input data-mm="views" type="number" min="0" value="${mv('views')}" placeholder="напр. 82000"></div><div class="fld"><label>Просмотры — цель (KPI)</label><input data-mm="views_target" type="number" min="0" value="${mv('views_target')}"></div></div>
    <div class="fld-row"><div class="fld"><label>Охват (факт)</label><input data-mm="reach" type="number" min="0" value="${mv('reach')}"></div><div class="fld"><label>Охват — цель (KPI)</label><input data-mm="reach_target" type="number" min="0" value="${mv('reach_target')}"></div></div>
    <div class="fld-row"><div class="fld"><label>Ролики — план</label><input data-mm="videos_plan" type="number" min="0" value="${mv('videos_plan')}"></div><div class="fld"><label>Ролики — факт</label><input data-mm="videos_fact" type="number" min="0" value="${mv('videos_fact')}"></div></div>
    <div class="fld-row"><div class="fld"><label>Показы</label><input data-mm="impressions" type="number" min="0" value="${mv('impressions')}"></div><div class="fld"><label>Переходы (клики)</label><input data-mm="clicks" type="number" min="0" value="${mv('clicks')}"></div></div>
    <div class="fld-row"><div class="fld"><label>Условия оплаты — модель</label><select data-mm="payout_model">${BLOG_MODELS.map(([v,t])=>`<option value="${v}" ${v===pm?'selected':''}>${t}</option>`).join('')}</select></div><div class="fld"><label>Ставка</label><input data-mm="payout_value" type="number" value="${pv}"></div></div>
    <div class="row section-gap" style="gap:8px;align-items:flex-end;border-top:1px solid var(--line);padding-top:14px">
      <div class="fld" style="flex:1;margin:0"><label>Выплата за ${esc(ymLabel(ym))} — сумма</label><input data-bm="payamt" type="number" placeholder="напр. 18000"></div>
      <div class="fld" style="flex:1.4;margin:0"><label>Комментарий к выплате</label><input data-bm="paynote" placeholder="напр. за 3 ролика"></div>
      <button class="btn" id="bmPay">${ic('i-money','sm')} Внести</button>
    </div>
    <div class="panel section-gap" style="padding:0"><table class="tbl"><thead><tr><th>Дата</th><th class="num">Сумма</th><th>Комментарий</th></tr></thead><tbody id="bmPayRows">${payoutRows(md.payouts)}</tbody></table></div>
  </div>
  <div class="modal-f"><button class="btn" id="bmDel" style="color:var(--red)">${ic('i-x','sm')} Убрать из месяца</button><button class="btn" id="bmDup" title="Создать копию карточки как отдельного блогера">${ic('i-plus','sm')} Дублировать</button><button class="btn primary" id="bmSave">Сохранить</button></div>`);
  wireCardSearch(bg);
  const g=s=>bg.querySelector('[data-bm='+s+']');
  const mm=s=>bg.querySelector('[data-mm='+s+']');
  async function refreshPayouts(){ const rr=await api('/api/bloggers/'+b.id+'/month?ym='+encodeURIComponent(ym)); if(rr&&rr.ok){ bg.querySelector('#bmPayRows').innerHTML=payoutRows(rr.data.payouts); } }
  bg.querySelector('#bmSave').onclick=async()=>{
    const idBody={nick:g('nick').value.trim(),name:g('name').value.trim(),platform:g('platform').value,topic:g('topic').value.trim(),card_ref:g('card_ref').value,contact:g('contact').value.trim(),status:g('status').value,note:g('note').value.trim()};
    if(!idBody.nick&&!idBody.name){toast('Укажите ник или имя','i-info');return;}
    const monBody={ym,reach:Number(mm('reach').value)||0,reach_target:Number(mm('reach_target').value)||0,impressions:Number(mm('impressions').value)||0,clicks:Number(mm('clicks').value)||0,views:Number(mm('views').value)||0,views_target:Number(mm('views_target').value)||0,videos_plan:Number(mm('videos_plan').value)||0,videos_fact:Number(mm('videos_fact').value)||0,payout_model:mm('payout_model').value,payout_value:Number(mm('payout_value').value)||0};
    const r1=await api('/api/bloggers/'+b.id,{method:'POST',body:JSON.stringify(idBody)});
    const r2=await api('/api/bloggers/'+b.id+'/month',{method:'POST',body:JSON.stringify(monBody)});
    if(!r1.ok||!r2.ok){toast('Ошибка сохранения','i-x','#dc2626');return;} closeModal(); toast('Сохранено · '+ymLabel(ym),'i-check2'); onSaved&&onSaved();
  };
  bg.querySelector('#bmPay').onclick=async()=>{ const amt=Number(g('payamt').value)||0; if(amt<=0){toast('Укажите сумму выплаты','i-info');return;} const r=await api('/api/bloggers/'+b.id+'/pay',{method:'POST',body:JSON.stringify({amount:amt,ym,period_label:ymLabel(ym),note:g('paynote').value.trim()})}); if(!r.ok){toast((r.data&&r.data.error)||'Ошибка','i-x','#dc2626');return;} g('payamt').value=''; g('paynote').value=''; toast('Выплата внесена: '+money(amt),'i-money'); await refreshPayouts(); onSaved&&onSaved(); };
  bg.querySelector('#bmCopy').onclick=async()=>{ if(!confirm('Скопировать условия и план на '+ymLabel(nextYm)+'? Факты (просмотры, ролики-факт, выплаты) не копируются.'))return; const r=await api('/api/bloggers/'+b.id+'/copy-month',{method:'POST',body:JSON.stringify({from_ym:ym,to_ym:nextYm})}); if(!r.ok){toast((r.data&&r.data.error)||'Ошибка','i-x','#dc2626');return;} toast('Скопировано на '+ymLabel(nextYm),'i-check2'); };
  bg.querySelector('#bmDel').onclick=async()=>{
    if(!confirm('Убрать блогера из '+ymLabel(ym)+'? В других месяцах он останется.'))return;
    const r=await api('/api/bloggers/'+b.id+'/month?ym='+encodeURIComponent(ym),{method:'DELETE'});
    if(!r.ok){toast('Ошибка','i-x','#dc2626');return;}
    const rem=(r.data&&r.data.remaining_months)||0;
    if(rem===0 && confirm('Это был последний месяц блогера. Удалить его карточку (профиль) полностью?')){
      await api('/api/bloggers/'+b.id,{method:'DELETE'}); toast('Блогер удалён полностью','i-check2');
    } else { toast('Убран из '+ymLabel(ym),'i-check2'); }
    closeModal(); onSaved&&onSaved();
  };
  bg.querySelector('#bmDup').onclick=async()=>{
    if(!confirm('Создать копию карточки «'+(b.nick||b.name||'')+'» как отдельного блогера за '+ymLabel(ym)+'?\nПромокод/карта 1С не копируются — привяжете новый.'))return;
    const r=await api('/api/bloggers/'+b.id+'/duplicate',{method:'POST',body:JSON.stringify({ym})});
    if(!r.ok){toast((r.data&&r.data.error)||'Ошибка','i-x','#dc2626');return;}
    closeModal(); toast('Копия создана — переименуйте и привяжите промокод','i-check2'); onSaved&&onSaved();
  };
}
function blogPayoutsModal(b,onSaved){
  const bg=openModal(`<div class="modal-h"><div><h3>Журнал выплат</h3><div class="mh-sub">${esc(b.nick||b.name||'')}</div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b"><div class="panel"><table class="tbl"><thead><tr><th>Дата</th><th>Период</th><th class="num">Сумма</th><th>Кто</th><th></th></tr></thead><tbody id="bpRows"><tr><td colspan="5" class="muted2" style="padding:14px;font-size:13px">Загрузка…</td></tr></tbody></table></div></div>
  <div class="modal-f"><button class="btn" onclick="closeModal()">Закрыть</button></div>`);
  const fdt=(ms)=>ms?new Date(ms).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'}):'—';
  async function load(){
    const r=await api('/api/bloggers/payouts?blogger_id='+b.id);
    const tb=bg.querySelector('#bpRows');
    if(!r.ok){ tb.innerHTML='<tr><td colspan="5" class="muted2" style="padding:14px">Ошибка загрузки</td></tr>'; return; }
    const items=r.data.items||[];
    if(!items.length){ tb.innerHTML='<tr><td colspan="5" class="muted2" style="padding:14px;font-size:13px">Выплат пока нет</td></tr>'; return; }
    tb.innerHTML=items.map(p=>`<tr><td class="muted2" style="font-size:12px">${fdt(p.created_at)}</td><td>${esc(p.period_label||'—')}</td><td class="num" style="font-weight:700">${money(p.amount)}</td><td class="muted" style="font-size:12px">${esc(p.created_by||'—')}</td><td class="num"><button class="btn sm" data-del="${p.id}" title="Удалить">${ic('i-x','sm')}</button></td></tr>`).join('')
      +`<tr><td colspan="2" style="font-weight:700">Итого</td><td class="num" style="font-weight:800;color:var(--accent2)">${money(r.data.totals.paid||0)}</td><td colspan="2"></td></tr>`;
    tb.querySelectorAll('[data-del]').forEach(btn=>btn.onclick=async()=>{ if(!confirm('Удалить эту выплату?'))return; const rr=await api('/api/bloggers/payouts/'+btn.dataset.del,{method:'DELETE'}); if(rr.ok){toast('Выплата удалена','i-check2');load();onSaved&&onSaved();} else toast('Ошибка','i-x','#dc2626'); });
  }
  load();
}

// ---------- DOCTORS (врачи-партнёры · промокоды · кэшбек) ----------
// Накопительная: покупки + сумма по накопительной карте за месяц+филиал (из чеков 1С) + помесячная динамика.
function loyaltyStatsPanel(){
  const mLabel=(m)=>{ if(!m)return m; const p=m.split('-'); const n=['','Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь']; return (n[+p[1]]||m)+' '+p[0]; };
  const panel=el(`<div class="panel section-gap">
    <div class="panel-h"><h3>${ic('i-gift','sm')} Покупки по накопительной карте</h3><span class="ph-sub" style="margin-left:auto">из чеков 1С · период + филиал</span></div>
    <div class="toolbar" style="padding:10px 12px;gap:12px;flex-wrap:wrap;align-items:center">
      <label class="muted" style="font-size:12px;display:flex;align-items:center;gap:6px">Месяц <select id="lsMonth" class="sel"></select></label>
      <label class="muted" style="font-size:12px;display:flex;align-items:center;gap:6px">Филиал <select id="lsStore" class="sel"><option value="">Все филиалы</option></select></label>
    </div>
    <div id="lsBody"><div class="muted2" style="padding:14px;font-size:13px">Загрузка…</div></div></div>`);
  const mSel=panel.querySelector('#lsMonth'), sSel=panel.querySelector('#lsStore'), body=panel.querySelector('#lsBody');
  function render(d){
    const avg=d.purchases?Math.round(d.sum/d.purchases):0;
    let h=`<div class="cards-row" style="padding:0 12px 12px">${miniStat('i-tag','#16a34a','Покупок за месяц',(d.purchases||0).toLocaleString('ru-RU'))}${miniStat('i-chart','#2563eb','Сумма',money(d.sum||0))}${miniStat('i-money','#d97706','Средний чек',money(avg))}</div>`;
    const tr=d.trend||[];
    if(tr.length){ h+='<table class="tbl"><thead><tr><th>Месяц</th><th class="num">Покупок</th><th class="num">Сумма</th></tr></thead><tbody>'+tr.map(x=>`<tr${x.m===d.month?' style="background:rgba(16,185,129,.06)"':''}><td>${mLabel(x.m)}</td><td class="num">${(x.purchases||0).toLocaleString('ru-RU')}</td><td class="num">${money(x.sum||0)}</td></tr>`).join('')+'</tbody></table>'; }
    body.innerHTML=h;
  }
  async function load(){
    body.innerHTML='<div class="muted2" style="padding:14px;font-size:13px">Загрузка…</div>';
    const r=await api('/api/loyalty/stats?month='+encodeURIComponent(mSel.value)+'&store='+encodeURIComponent(sSel.value));
    if(!r.ok){ body.innerHTML='<div class="muted2" style="padding:14px;font-size:13px">'+(r.status===403?'нужен доступ':'нет связи с 1С')+'</div>'; return; }
    render(r.data);
  }
  (async()=>{
    const [pr,sr]=await Promise.all([api('/api/loyalty/stats'),api('/api/1c/stores')]);
    if(!pr.ok){ body.innerHTML='<div class="muted2" style="padding:14px;font-size:13px">'+(pr.status===403?'нужен доступ':'нет связи с 1С')+'</div>'; return; }
    let months=pr.data.months||[]; if(!months.length&&pr.data.month) months=[pr.data.month];
    mSel.innerHTML=months.length?months.map(m=>`<option value="${m}"${m===pr.data.month?' selected':''}>${mLabel(m)}</option>`).join(''):'<option value="">—</option>';
    const stores=(sr.ok&&sr.data.items)||[];
    sSel.innerHTML='<option value="">Все филиалы</option>'+stores.map(s=>`<option value="${esc(s.ref_key)}">${esc(s.name)}</option>`).join('');
    mSel.onchange=load; sSel.onchange=load;
    render(pr.data);
  })();
  return panel;
}
PAGES.loyalty=(c)=>{
  const tbar=el(`<div class="toolbar">
    <div class="fld-in">${ic('i-search','sm')}<input placeholder="Поиск по ФИО / телефону…" data-ly="q"></div>
    <select class="sel" data-ly="seg" title="Сегмент"><option value="">Все сегменты</option><option value="b2c">B2C · розница</option><option value="b2b">B2B · опт</option><option value="doctor">Врачи</option><option value="supplier">Поставщики</option></select>
    <div class="spacer"></div>
    <span class="ph-sub" data-ly="cnt"></span>
  </div>`);
  const cards=el(`<div class="cards-row section-gap"></div>`);
  const chips=el(`<div class="row section-gap" style="gap:8px;flex-wrap:wrap"></div>`);
  const panel=el(`<div class="panel section-gap"><table class="tbl"><thead><tr>
    <th>Клиент</th><th>Телефон</th><th class="num">Накоплено</th><th class="num">Баллы</th><th class="num">Покупок</th><th>Уровень</th><th>Карта</th><th>До следующего</th></tr></thead>
    <tbody><tr><td colspan="8" class="muted2" style="font-size:13px;padding:16px">Загрузка…</td></tr></tbody></table></div>`);
  c.appendChild(loyaltyStatsPanel()); c.appendChild(tbar); c.appendChild(cards); c.appendChild(chips); c.appendChild(panel);
  c.appendChild(el(`<div class="note blue section-gap">${ic('i-info','sm')} Накопительная «Карта постоянного клиента»: уровень и % кэшбека по сумме покупок из 1С. Баллы начисляются и списываются на кассе 1С. Показаны все держатели карт — фильтруйте по сегменту (B2C — розница, B2B — опт/бонусные карты).</div>`));
  const tb=panel.querySelector('tbody'), cnt=tbar.querySelector('[data-ly=cnt]'), qI=tbar.querySelector('[data-ly=q]');
  let filter='all', lvl=0, q='', seg='', tiers=[];
  const FILTERS=[['all','Все'],['near','Близко к порогу'],['nocard','Без карты (выдать)']];
  function lvlBadge(x){ return x.level>0 ? `<span class="loy-pill">Ур.${x.level} · ${x.pct}%</span>` : '<span class="muted2">—</span>'; }
  function renderChips(){
    const fl=FILTERS.map(([k,t])=>`<button class="chip ${filter===k&&!lvl?'on':''}" data-f="${k}">${t}</button>`).join('');
    const ll=tiers.map((t,i)=>`<button class="chip ${lvl===i+1?'on':''}" data-l="${i+1}">${t.pct}%</button>`).join('');
    chips.innerHTML=fl+(ll?`<span style="width:1px;background:var(--line);margin:2px 4px"></span>`+ll:'');
    chips.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{ filter=b.dataset.f; lvl=0; renderChips(); load(); });
    chips.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{ lvl=(lvl===+b.dataset.l?0:+b.dataset.l); renderChips(); load(); });
  }
  function renderCards(s){
    cards.innerHTML=
      miniStat('i-gift','#16a34a','В системе',(s.in_system||0).toLocaleString('ru-RU'))
      +miniStat('i-info','#d97706','Без карты',(s.nocard||0).toLocaleString('ru-RU'))
      +miniStat('i-target','#2563eb','Близко к порогу',(s.near||0).toLocaleString('ru-RU'))
      +(s.by_level||[]).map(b=>miniStat('i-star','#10b981',b.pct+'% · от '+money(b.min),(b.count||0).toLocaleString('ru-RU'))).join('');
  }
  async function load(){
    const qs=['filter='+filter]; if(lvl)qs.push('level='+lvl); if(q)qs.push('q='+encodeURIComponent(q)); if(seg)qs.push('segment='+seg);
    const r=await api('/api/loyalty?'+qs.join('&'));
    if(!r.ok){ tb.innerHTML=`<tr><td colspan="8" class="muted2" style="padding:16px">${r.status===403?'Нет доступа к разделу':'Нет связи'}</td></tr>`; return; }
    tiers=r.data.tiers||[]; renderChips(); renderCards(r.data.summary||{});
    const items=r.data.items||[];
    cnt.textContent=(r.data.total||0)+' '+plural(r.data.total||0,'клиент','клиента','клиентов');
    if(!items.length){ tb.innerHTML='<tr><td colspan="8" class="muted2" style="padding:16px">Никого нет по фильтру</td></tr>'; return; }
    tb.innerHTML='';
    items.forEach(x=>{
      const near=!!(x.next && x.next.remaining>0 && x.next.remaining<=Math.max(2000,Math.round(x.next.min*0.15)));
      const nx=x.next?('до '+x.next.pct+'% · '+money(x.next.remaining)):(x.level>0?'макс. уровень':'—');
      const card=x.has_card?'<span class="yes">'+ic('i-check2','sm')+'</span>':(x.level>0?'<span class="loy-pill warn">выдать</span>':'<span class="muted2">—</span>');
      const tr=el(`<tr class="clickable${near?' loy-near':''}"><td>${esc(x.name||'—')}</td><td class="muted2">${esc(x.phone||'—')}</td><td class="num">${money(x.total||0)}</td><td class="num">${(x.points||0).toLocaleString('ru-RU')}</td><td class="num muted2">${x.docs||0}</td><td>${lvlBadge(x)}</td><td>${card}</td><td class="${near?'loy-rem':'muted2'}" style="font-size:12px">${nx}</td></tr>`);
      tr.onclick=async()=>{ const rr=await api('/api/1c/contractors?limit=1&ref='+encodeURIComponent(x.ref_key)); const full=rr&&rr.ok&&(rr.data.items||[])[0]; contractorModal(full||{ref_key:x.ref_key,name:x.name,phone:x.phone,segment:'b2c',is_buyer:true}); };
      tb.appendChild(tr);
    });
  }
  let qt; qI.oninput=()=>{ clearTimeout(qt); qt=setTimeout(()=>{ q=qI.value.trim(); load(); },300); };
  tbar.querySelector('[data-ly=seg]').onchange=(e)=>{ seg=e.target.value; load(); };
  renderChips(); load();
};
PAGES.doctors=(c)=>{
  let rates={revyline:10,other:5}; // ставки кэшбека: Revyline / остальное, %
  const tbar=el(`<div class="toolbar">
    <div class="fld-in">${ic('i-search','sm')}<input placeholder="Поиск по ФИО, промокоду, телефону…" data-dr="q"></div>
    <div class="fld-in" title="Ставки кэшбека: Revyline / остальное">${ic('i-gift','sm')}<span class="muted2" style="font-size:11px">Rev</span><input type="number" min="0" max="100" step="1" value="10" style="width:40px" data-dr="rateR">%<span class="muted2" style="font-size:11px;margin-left:5px">ост.</span><input type="number" min="0" max="100" step="1" value="5" style="width:40px" data-dr="rateO">%</div>
    <input type="date" class="sel" data-dr="from" style="padding:5px 7px;font-size:12px" title="Период: с даты">
    <span class="muted2">—</span>
    <input type="date" class="sel" data-dr="to" style="padding:5px 7px;font-size:12px" title="Период: по дату">
    <button class="btn sm" data-dr="perreset" title="Сбросить период">${ic('i-x','sm')}</button>
    <button class="btn sm" data-dr="journal">${ic('i-gift','sm')} Журнал кэшбека</button>
    <button class="btn sm" id="drExport" title="Выгрузить в CSV (открывается в Excel)">${ic('i-doc','sm')} Экспорт</button>
    <div class="spacer"></div>
    <span class="ph-sub" data-dr="cnt"></span>
  </div>`);
  const cards=el(`<div class="cards-row section-gap"></div>`);
  const panel=el(`<div class="panel section-gap"><table class="tbl"><thead><tr>
    <th>Промокод</th><th>Врач</th><th>Телефон</th><th>Город</th><th class="num">Выручка</th><th class="num">Продаж</th><th class="num">Кэшбек</th></tr></thead><tbody><tr><td colspan="7" class="muted2" style="font-size:13px;padding:16px">Загрузка…</td></tr></tbody></table></div>`);
  const pager=el(`<div class="row section-gap" style="justify-content:center;gap:12px" hidden>
    <button class="btn sm" data-pg="prev">‹ Назад</button><span class="muted" style="font-size:13px" data-pg="info"></span><button class="btn sm" data-pg="next">Вперёд ›</button></div>`);
  c.appendChild(tbar); c.appendChild(cards); c.appendChild(panel); c.appendChild(pager);
  c.appendChild(el(`<div class="note blue section-gap">${ic('i-info','sm')} Врачи — контрагенты групп «Врач партнер» из 1С. Продажи привязаны к врачу через контрагента в чеке (промокод = код 1С). Кэшбек считается от выручки по выбранной ставке; реальные правила по брендам уточним.</div>`));
  const tb=panel.querySelector('tbody'), cnt=tbar.querySelector('[data-dr=cnt]'), qI=tbar.querySelector('[data-dr=q]'), fromI=tbar.querySelector('[data-dr=from]'), toI=tbar.querySelector('[data-dr=to]');
  tbar.querySelector('[data-dr=journal]').onclick=()=>cashbackJournalModal();
  tbar.querySelector('#drExport').onclick=(e)=>withExport(e.currentTarget,async()=>{
    const q=qI.value.trim(), from=fromI.value||'', to=toI.value||'';
    const params={}; if(q)params.q=q; if(from)params.from=from; if(to)params.to=to;
    const rows=await fetchAllPaged('/api/1c/doctors',params);
    if(!rows.length){ toast('Нет данных для экспорта','i-info'); return; }
    const fdob=(d)=>{ if(!d)return''; const s=String(d).slice(0,10); const m=s.match(/^(\d{4})-(\d{2})-(\d{2})/); return m?m[3]+'.'+m[2]+'.'+m[1]:s; };
    const headers=['Промокод','Врач','Телефон','Город','Дата рождения','Выручка','в т.ч. Revyline','Продаж (чеки)','Позиций','Кэшбек (Rev '+rates.revyline+'% + ост '+rates.other+'%)','Последняя продажа'];
    const data=rows.map(x=>[x.code||'', x.name||'', x.phone||'', x.city||'', fdob(x.dob), x.revenue||0, x.rev_revyline||0, x.docs||0, x.qty||0, cbOf(x), x.last_sale?String(x.last_sale).slice(0,10):'']);
    downloadCSV('Врачи_'+csvStamp()+'.csv', headers, data);
    toast('Выгружено врачей: '+rows.length,'i-check2');
  });
  const pgInfo=pager.querySelector('[data-pg=info]'), pgPrev=pager.querySelector('[data-pg=prev]'), pgNext=pager.querySelector('[data-pg=next]');
  const PAGE=100; let offset=0, total=0, lastSummary=null, lastItems=[], demoMode=false;
  const cbOf=(x)=>{ const rv=(x&&x.rev_revyline)||0, ot=Math.max(0,((x&&x.revenue)||0)-rv); return Math.round(rv*(rates.revyline||0)/100+ot*(rates.other||0)/100); };
  function renderCards(s){
    cards.innerHTML =
      miniStat('i-tooth','#10b981','Врачей-партнёров',(s.doctors||0).toLocaleString('ru-RU'))
      + miniStat('i-users','#2563eb','С продажами',(s.withSales||0).toLocaleString('ru-RU'))
      + miniStat('i-money','#7c3aed','Выручка по врачам',money(s.revenue||0))
      + miniStat('i-gift','#db2777','Кэшбек (Rev '+rates.revyline+'% · ост '+rates.other+'%)',money(cbOf(s)));
  }
  function renderTable(){
    if(demoMode){
      tb.innerHTML=(DB.doctors||[]).map(d=>`<tr class="clickable" data-id="${d.id}"><td><span class="tag pink">${esc(d.code)}</span></td>
        <td><div class="cell-name"><span class="avatar-xs" style="background:${avBg(d.name)}">${initials(d.name)}</span><div>${esc(d.name)}</div></div></td>
        <td>${esc(d.phone||'—')}</td><td class="muted">${esc(d.clinic||'—')}</td><td class="num">${money(d.revenue)}</td><td class="num">${d.patients}</td><td class="num">${money(d.cashbackSum)}</td></tr>`).join('');
      tb.querySelectorAll('tr.clickable').forEach(tr=>tr.onclick=()=>doctorModal(DB.doctors.find(x=>x.id===tr.dataset.id)));
      return;
    }
    if(!lastItems.length){ tb.innerHTML='<tr><td colspan="7" class="muted2" style="font-size:13px;padding:16px">Ничего не найдено</td></tr>'; return; }
    tb.innerHTML=lastItems.map(x=>`<tr class="clickable"><td><span class="tag pink">${esc(x.code||'—')}</span></td>
      <td><div class="cell-name"><span class="avatar-xs" style="background:${avBg(x.name||'?')}">${initials(x.name||'?')}</span><div>${esc(x.name||'—')}</div></div></td>
      <td>${esc(x.phone||'—')}</td><td class="muted">${esc(x.city||'—')}</td>
      <td class="num">${x.revenue?money(x.revenue):'<span class="muted2">—</span>'}</td>
      <td class="num">${x.docs||'<span class="muted2">0</span>'}</td>
      <td class="num">${x.revenue?money(cbOf(x)):'<span class="muted2">—</span>'}</td></tr>`).join('');
    [...tb.querySelectorAll('tr.clickable')].forEach((tr,i)=>tr.onclick=()=>doctorModalLive(lastItems[i],rates,{from:fromI.value||'',to:toI.value||''}));
  }
  function renderPager(shown){ if(demoMode||total<=PAGE){pager.hidden=true;return;} pager.hidden=false; pgInfo.textContent=(offset+1)+'–'+(offset+shown)+' из '+total; pgPrev.disabled=offset<=0; pgNext.disabled=offset+PAGE>=total; }
  async function load(){
    const q=qI.value.trim(), from=fromI.value||'', to=toI.value||'';
    const r=await api('/api/1c/doctors?limit='+PAGE+'&offset='+offset+(q?('&q='+encodeURIComponent(q)):'')+(from?('&from='+from):'')+(to?('&to='+to):''));
    if(!r.ok){ demoMode=true; cnt.textContent=r.status===403?'демо · нужен доступ':r.status===401?'демо · войдите':'демо · нет связи';
      const docs=DB.doctors||[]; renderCards({doctors:docs.length,withSales:docs.length,revenue:docs.reduce((a,d)=>a+d.revenue,0)}); renderTable(); renderPager(0); return; }
    demoMode=false; const d=r.data; if(d.rates)rates=d.rates; const _rr=tbar.querySelector('[data-dr=rateR]'),_ro=tbar.querySelector('[data-dr=rateO]'); if(_rr&&document.activeElement!==_rr)_rr.value=rates.revyline; if(_ro&&document.activeElement!==_ro)_ro.value=rates.other; total=d.total||0; lastSummary=d.summary||{}; lastItems=d.items||[];
    cnt.textContent=total+' '+plural(total,'врач','врача','врачей')+' · 1С';
    renderCards(lastSummary); renderTable(); renderPager(lastItems.length);
  }
  let qt=null; qI.addEventListener('input',()=>{clearTimeout(qt);qt=setTimeout(()=>{offset=0;load();},300);});
  const rateR=tbar.querySelector('[data-dr=rateR]'), rateO=tbar.querySelector('[data-dr=rateO]'); let rateSaveT=null;
  const onRate=()=>{ rates={revyline:Math.max(0,Math.min(100,+rateR.value||0)), other:Math.max(0,Math.min(100,+rateO.value||0))}; if(lastSummary)renderCards(lastSummary); renderTable(); clearTimeout(rateSaveT); rateSaveT=setTimeout(async()=>{ const rr=await api('/api/1c/doctors/rates',{method:'POST',body:JSON.stringify(rates)}); toast(rr&&rr.ok?('Ставки: Revyline '+rates.revyline+'% · остальное '+rates.other+'%'):(rr&&rr.status===403?'Нужен админ':'Ошибка сохранения'),rr&&rr.ok?'i-check2':'i-x',rr&&rr.ok?'':'#dc2626'); },900); };
  rateR.addEventListener('input',onRate); rateO.addEventListener('input',onRate);
  fromI.addEventListener('change',()=>{offset=0;load();}); toI.addEventListener('change',()=>{offset=0;load();});
  tbar.querySelector('[data-dr=perreset]').onclick=()=>{ fromI.value=''; toI.value=''; offset=0; load(); };
  pgPrev.onclick=()=>{ if(offset>0){offset=Math.max(0,offset-PAGE);load();$('#content').scrollTop=0;} };
  pgNext.onclick=()=>{ if(offset+PAGE<total){offset+=PAGE;load();$('#content').scrollTop=0;} };
  window.__reloadDoctors=load; // для авто-обновления после изменений кэшбека
  load();
};
function doctorModalLive(d,rates,period){
  rates=rates||{revyline:10,other:5};
  const hasPeriod=!!(period&&(period.from||period.to));
  // Двухуровневый кэшбек: Revyline × rev_revyline + остальное × (выручка − rev_revyline). Бэкенд дедупит при начислении.
  const revylineRev=d.rev_revyline||0, otherRev=Math.max(0,(d.revenue||0)-revylineRev);
  let remR=revylineRev, remO=otherRev;
  if(!hasPeriod){ let acc=d.cb_base||0; const cutR=Math.min(acc,remR); remR-=cutR; acc-=cutR; remO=Math.max(0,remO-acc); } // без периода — минус уже начисленная база (Revyline первым)
  const cbSum=Math.round(remR*(rates.revyline||0)/100 + remO*(rates.other||0)/100); // к начислению (оценка)
  const accruedAmt=Math.round(d.cb_amount||0);          // уже начислено (за всё время)
  const perLbl=hasPeriod?(' · период '+(period.from||'…')+'…'+(period.to||'…')):'';
  const cbKpiInner=(rem,acc)=>`<div class="k-ic" style="background:#db277722;color:#db2777">${ic('i-gift')}</div><div class="k-lbl">К начислению${perLbl}</div><div class="k-val">${money(rem)}</div><div class="k-sub">${rem>0?('Revyline '+money(remR)+'×'+rates.revyline+'% + ост. '+money(remO)+'×'+rates.other+'%'):'начислено'}${(acc||0)>0?(' · всего '+money(acc)):''}</div>`;
  openModal(`<div class="modal-h"><div class="cell-name"><span class="avatar-xs" style="width:40px;height:40px;font-size:14px;background:${avBg(d.name||'?')}">${initials(d.name||'?')}</span>
    <div><h3>${esc(d.name||'—')}</h3><div class="mh-sub">Промокод ${esc(d.code||'—')} · ${esc(d.city||'')}</div></div></div>
    <button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="cards-row">
      ${miniStat('i-money','#10b981','Выручка',money(d.revenue||0))}
      ${miniStat('i-cart','#7c3aed','Продаж',(d.docs||0).toLocaleString('ru-RU'))}
      <div class="kpi" id="docProfitKpi" style="cursor:pointer" title="Подробно по каждому товару"><div class="k-ic" style="background:#16a34a22;color:#16a34a">${ic('i-chart')}</div><div class="k-lbl">Доходность ▸</div><div class="k-val" id="docProfitVal">…</div><div class="k-sub">по товарам — клик</div></div>
      <div class="kpi" id="cbKpi">${cbKpiInner(cbSum,accruedAmt)}</div>
    </div>
    <div class="muted2" style="font-size:11px;margin-top:6px">Кэшбэк врачу: <b>Revyline ${rates.revyline}%</b> + <b>остальное ${rates.other}%</b>. Доходность = выручка − себестоимость (1С) − кэшбэк. Разбивка по товарам — клик по «Доходность».</div>
    <div class="grid-2b section-gap">
      <div class="fld"><label>Промокод (код 1С)</label><input value="${esc(d.code||'')}" readonly></div>
      <div class="fld"><label>Телефон</label><input value="${esc(d.phone||'')}" readonly></div>
      <div class="fld"><label>Город</label><input value="${esc(d.city||'')}" readonly></div>
      <div class="fld"><label>Дата рождения</label><input value="${esc((d.dob||'').slice(0,10))}" readonly></div>
    </div>
    <details class="fold section-gap" style="margin-top:14px"><summary><h3>${ic('i-cart','sm')} Продажи по врачу · 1С</h3><span class="ph-sub" id="docHistSub">загрузка…</span></summary>
      <div id="docHist"><div class="muted2" style="padding:14px;font-size:13px">Загрузка…</div></div></details>
    <details class="fold section-gap" style="margin-top:14px"><summary><h3>${ic('i-gift','sm')} Кэшбэк — история начислений</h3><span class="ph-sub" id="docCbSub">загрузка…</span></summary>
      <div id="docCb"><div class="muted2" style="padding:14px;font-size:13px">Загрузка…</div></div></details>
  </div>
  <div class="modal-f">
    <button class="btn" id="cbReportBtn">${ic('i-doc','sm')} Выгрузить отчёт</button>
    <button class="btn primary" id="cbAccrueBtn"${cbSum>0?'':' disabled'}>${ic(cbSum>0?'i-gift':'i-check2','sm')} ${cbSum>0?('Начислить кэшбек '+money(cbSum)):'Кэшбек начислен'}</button>
  </div>`,'wide');
  const cbb=document.getElementById('cbAccrueBtn');
  if(cbb && cbSum>0) cbb.onclick=async()=>{
    cbb.disabled=true; cbb.textContent='Начисляю…';
    const r=await api('/api/1c/doctors/cashback',{method:'POST',body:JSON.stringify({doctor_ref:d.ref_key,from:(period&&period.from)||'',to:(period&&period.to)||''})});
    if(!r.ok){ cbb.disabled=false; cbb.innerHTML=ic('i-gift','sm')+' Начислить кэшбек '+money(cbSum); toast((r.data&&r.data.error)||'Не удалось начислить кэшбек','i-x','#dc2626'); return; }
    cbb.disabled=true; cbb.classList.remove('primary'); cbb.innerHTML=ic('i-check2','sm')+' Начислено '+money(r.data.amount||0);
    const k=document.getElementById('cbKpi'); if(k) k.innerHTML=cbKpiInner(0, accruedAmt+(r.data.amount||0));
    toast('Кэшбек '+money(r.data.amount||0)+' начислен · смотри «Журнал кэшбека»','i-gift','#db2777');
    if(window.__reloadDoctors) window.__reloadDoctors();
  };
  const rep=document.getElementById('cbReportBtn'); if(rep) rep.onclick=()=>exportDoctorReport(d);
  const dpk=document.getElementById('docProfitKpi'); if(dpk) dpk.onclick=()=>doctorProfitModal(d,rates,period);
  (async()=>{ const pr=await api('/api/1c/doctors/profit?doctor='+encodeURIComponent(d.ref_key)+((period&&period.from)?('&from='+period.from):'')+((period&&period.to)?('&to='+period.to):'')); const v=document.getElementById('docProfitVal'); if(!v)return; if(!pr.ok){ v.textContent='—'; return; } const t=pr.data.totals||{}; const eff=((d.revenue||0)>0)?((revylineRev*(rates.revyline||0)+otherRev*(rates.other||0))/(d.revenue||1)):(rates.other||0); const m=Math.round((t.revenue||0)-(t.cost||0)-Math.round((t.revenue||0)*eff/100)); v.textContent=money(m); })();
  loadDoctorHistory(d.ref_key);
  loadDoctorCashback(d.ref_key);
}
async function doctorProfitModal(d,rates,period){
  rates=rates||{revyline:10,other:5};
  const rv=d.rev_revyline||0, ot=Math.max(0,(d.revenue||0)-rv), effRate=((d.revenue||0)>0)?((rv*(rates.revyline||0)+ot*(rates.other||0))/(d.revenue||1)):(rates.other||0);
  const perTxt=(period&&(period.from||period.to))?(' · '+(period.from||'…')+'…'+(period.to||'…')):'';
  const bg=openModal(`<div class="modal-h"><div><h3>Доходность по товарам</h3><div class="mh-sub">${esc(d.name||'')} · кэшбэк: Revyline ${rates.revyline}% · ост. ${rates.other}%${perTxt}</div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
    <div class="modal-b" id="dpBody"><div class="muted2" style="padding:14px;font-size:13px">Загрузка…</div></div>
    <div class="modal-f"><button class="btn" id="dpExport">${ic('i-doc','sm')} Экспорт CSV</button><button class="btn" onclick="closeModal()">Закрыть</button></div>`,'wide');
  const qs='/api/1c/doctors/profit?doctor='+encodeURIComponent(d.ref_key)+((period&&period.from)?('&from='+period.from):'')+((period&&period.to)?('&to='+period.to):'');
  const r=await api(qs); const body=bg.querySelector('#dpBody');
  if(!r.ok){ body.innerHTML='<div class="muted2" style="padding:14px;font-size:13px">'+(r.status===403?'Нужен доступ':'Недоступно')+'</div>'; return; }
  const rows=(r.data.items||[]).map(x=>{ const disc=x.revenue_full-x.revenue, cb=Math.round(x.revenue*effRate/100), margin=x.revenue-x.cost-cb, mp=x.revenue?Math.round(margin/x.revenue*100):0; return Object.assign({disc,cb,margin,mp},x); });
  const tot=rows.reduce((a,x)=>({revenue:a.revenue+x.revenue,disc:a.disc+x.disc,cost:a.cost+x.cost,cb:a.cb+x.cb,margin:a.margin+x.margin,qty:a.qty+x.qty}),{revenue:0,disc:0,cost:0,cb:0,margin:0,qty:0});
  body.innerHTML=`<div class="cards-row" style="margin-bottom:12px">
      ${miniStat('i-money','#10b981','Выручка',money(tot.revenue))}
      ${miniStat('i-tag','#d97706','Скидка клиенту',money(tot.disc))}
      ${miniStat('i-box','#64748b','Себестоимость',money(tot.cost))}
      ${miniStat('i-gift','#db2777','Кэшбэк врача',money(tot.cb))}
      ${miniStat('i-chart','#16a34a','Маржа',money(tot.margin))}
    </div>`+
    (rows.length?`<table class="tbl dp-table"><colgroup><col><col style="width:48px"><col style="width:92px"><col style="width:88px"><col style="width:92px"><col style="width:94px"><col style="width:120px"></colgroup><thead><tr><th>Товар</th><th class="num">Кол</th><th class="num">Выручка</th><th class="num">Скидка</th><th class="num">Себест.</th><th class="num">Кэшбэк</th><th class="num">Маржа</th></tr></thead><tbody>`+
      rows.map(x=>`<tr><td class="dp-name" title="${esc(x.name||'')}">${esc(x.name||'—')}</td><td class="num">${(x.qty||0).toLocaleString('ru-RU')}</td><td class="num">${money(x.revenue)}</td><td class="num muted2">${money(x.disc)}</td><td class="num muted2">${x.unit_cost?money(x.cost):'<span title="нет закупочной цены в 1С">—</span>'}</td><td class="num">${money(x.cb)}</td><td class="num${x.unit_cost?'':' muted2'}"${(x.unit_cost&&x.margin<0)?' style="color:#dc2626;font-weight:600"':''}${x.unit_cost?'':' title="без закупочной цены — маржа неполная"'}>${money(x.margin)} <span class="muted2" style="font-weight:400">${x.unit_cost?x.mp+'%':'?'}</span></td></tr>`).join('')+
      `</tbody></table>`:'<div class="muted2" style="padding:14px;font-size:13px">Нет продаж за период.</div>');
  const ex=bg.querySelector('#dpExport'); if(ex) ex.onclick=()=>{ const csv='﻿'+[['Товар','Кол-во','Выручка','Скидка клиенту','Себестоимость','Кэшбэк врача','Маржа','Маржа %']].concat(rows.map(x=>[x.name||'',x.qty||0,x.revenue,x.disc,x.cost,x.cb,x.margin,x.mp])).map(rr=>rr.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(';')).join('\n'); const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})); a.download='доходность-'+(d.name||'врач')+'.csv'; a.click(); URL.revokeObjectURL(a.href); toast('CSV выгружен','i-doc'); };
}
async function loadDoctorCashback(ref){
  const box=document.getElementById('docCb'), sub=document.getElementById('docCbSub');
  if(!box) return;
  const r=await api('/api/1c/doctors/cashback?doctor='+encodeURIComponent(ref));
  if(!r.ok){ if(sub)sub.textContent='нет связи'; box.innerHTML='<div class="muted2" style="padding:14px;font-size:13px">Недоступно</div>'; return; }
  const it=r.data.items||[];
  const acc=it.filter(x=>x.status==='accrued').reduce((a,x)=>a+(x.amount||0),0), paid=it.filter(x=>x.status==='paid').reduce((a,x)=>a+(x.amount||0),0);
  if(sub) sub.textContent = it.length ? ('к выплате '+money(acc)+' · выплачено '+money(paid)) : 'начислений нет';
  if(!it.length){ box.innerHTML='<div class="muted2" style="padding:14px;font-size:13px">Начислений по этому врачу пока нет — кнопка «Начислить кэшбек» ниже.</div>'; return; }
  const per=x=>(x.period_from||x.period_to)?((x.period_from||'…')+'…'+(x.period_to||'…')):'всё время';
  box.innerHTML='<table class="tbl"><thead><tr><th>Дата</th><th>Период</th><th class="num">База</th><th class="num">Ставка</th><th class="num">Кэшбэк</th><th>Статус</th></tr></thead><tbody>'+it.map(x=>`<tr><td class="muted2">${esc(new Date(x.created_at).toLocaleDateString('ru-RU'))}</td><td class="muted2" style="font-size:12px">${esc(per(x))}</td><td class="num">${money(x.base_revenue||0)}</td><td class="num">${x.rate||0}%${(x.base_other>0||x.rate2)?(' / '+(x.rate2||0)+'%'):''}</td><td class="num">${money(x.amount||0)}</td><td>${x.status==='paid'?'<span class="tag green">выплачено</span>':'<span class="tag amber">начислено</span>'}</td></tr>`).join('')+'</tbody></table>';
}
async function exportDoctorReport(d){
  toast('Готовлю отчёт…','i-doc');
  const r=await api('/api/1c/sales?contractor='+encodeURIComponent(d.ref_key)+'&limit=500');
  const it=(r.ok&&r.data.items)?r.data.items:[];
  const head=[['Врач',d.name||''],['Промокод',d.code||''],['Город',d.city||''],['Выручка (сом)',Math.round(d.revenue||0)],['Продаж',d.docs||0],['']];
  const body=[['Дата','Товар','Кол-во','Сумма (сом)']].concat(it.map(x=>[(x.date||'').slice(0,10),x.name||'',x.qty||0,Math.round(x.amount||0)]));
  const csv='﻿'+head.concat(body).map(row=>row.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(';')).join('\n');
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})); a.download='Отчёт_врач_'+(d.code||'врач')+'.csv'; a.click(); URL.revokeObjectURL(a.href);
  toast('Отчёт по врачу выгружен (CSV)','i-doc');
}
async function cashbackJournalModal(){
  openModal(`<div class="modal-h"><div><h3>Журнал кэшбека врачам</h3><div class="mh-sub">начисления и выплаты</div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
    <div class="modal-b" id="cbBody"><div class="muted2" style="padding:14px;font-size:13px">Загрузка…</div></div>
    <div class="modal-f"><button class="btn" id="cbExport">${ic('i-doc','sm')} Экспорт CSV</button><button class="btn" onclick="closeModal()">Закрыть</button></div>`,'wide');
  renderCashbackJournal();
}
async function renderCashbackJournal(){
  const body=document.getElementById('cbBody'); if(!body) return;
  const r=await api('/api/1c/doctors/cashback');
  if(!r.ok){ body.innerHTML='<div class="muted2" style="padding:14px;font-size:13px">'+(r.status===403?'Нужен доступ':r.status===401?'Войдите':'Недоступно (демо)')+'</div>'; return; }
  const it=r.data.items||[], t=r.data.totals||{};
  const fdt=(ms)=>ms?new Date(ms).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'}):'—';
  body.innerHTML=
    `<div class="cards-row" style="margin-bottom:14px">
      ${dashKpi('i-gift','#db2777','К выплате',money(t.accrued||0),'начислено, не выплачено',0)}
      ${dashKpi('i-check2','#16a34a','Выплачено',money(t.paid||0),'всего',0)}
      ${dashKpi('i-doc','#2563eb','Записей',(t.n||0).toLocaleString('ru-RU'),'в журнале',0)}
    </div>`+
    (it.length?`<table class="tbl"><thead><tr><th>Дата</th><th>Врач</th><th>Промокод</th><th class="num">База</th><th class="num">Ставка</th><th class="num">Кэшбек</th><th>Статус</th><th></th></tr></thead><tbody>`+
      it.map(x=>`<tr><td class="muted2">${fdt(x.created_at)}</td><td>${esc(x.doctor_name||'—')}</td><td><span class="tag pink">${esc(x.doctor_code||'—')}</span></td><td class="num">${money(x.base_revenue||0)}</td><td class="num">${x.rate||0}%${(x.base_other>0||x.rate2)?(' / '+(x.rate2||0)+'%'):''}</td><td class="num">${money(x.amount||0)}</td><td>${x.status==='paid'?'<span class="tag green">выплачено</span>':'<span class="tag amber">начислено</span>'}</td><td><div class="row" style="gap:6px;justify-content:flex-end">${x.status==='accrued'?`<button class="btn sm" data-pay="${x.id}">Выплатить</button>`:''}<button class="btn sm" data-del="${x.id}" title="Удалить запись">${ic('i-x','sm')}</button></div></td></tr>`).join('')+
      `</tbody></table>`:'<div class="muted2" style="padding:16px;font-size:13px">Начислений пока нет. Откройте карточку врача → «Начислить кэшбек».</div>');
  body.querySelectorAll('[data-pay]').forEach(b=>b.onclick=async()=>{ b.disabled=true; const rr=await api('/api/1c/doctors/cashback/'+b.dataset.pay+'/pay',{method:'POST'}); if(rr.ok){ toast('Отмечено выплаченным','i-check2','#16a34a'); renderCashbackJournal(); } else { b.disabled=false; toast('Ошибка','i-x','#dc2626'); } });
  body.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{ if(!confirm('Удалить эту запись начисления? Кэшбек снова станет доступен к начислению.'))return; b.disabled=true; const rr=await api('/api/1c/doctors/cashback/'+b.dataset.del,{method:'DELETE'}); if(rr.ok){ toast('Запись удалена · кэшбек снова доступен','i-check2'); renderCashbackJournal(); if(window.__reloadDoctors) window.__reloadDoctors(); } else { b.disabled=false; toast('Ошибка','i-x','#dc2626'); } });
  const ex=document.getElementById('cbExport'); if(ex) ex.onclick=()=>{ const rows=[['Дата','Врач','Промокод','База','Ставка %','Кэшбек','Статус']].concat(it.map(x=>[new Date(x.created_at).toLocaleString('ru-RU'),x.doctor_name||'',x.doctor_code||'',Math.round(x.base_revenue||0),x.rate||0,Math.round(x.amount||0),x.status==='paid'?'выплачено':'начислено'])); const csv='﻿'+rows.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(';')).join('\n'); const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})); a.download='cashback.csv'; a.click(); URL.revokeObjectURL(a.href); toast('CSV выгружен','i-doc'); };
}
async function loadDoctorHistory(ref){
  const box=document.getElementById('docHist'), sub=document.getElementById('docHistSub');
  if(!box) return;
  if(!ref){ if(sub)sub.textContent=''; box.innerHTML='<div class="muted2" style="padding:14px;font-size:13px">Нет привязки к 1С</div>'; return; }
  const res=await api('/api/1c/sales?contractor='+encodeURIComponent(ref)+'&limit=200');
  if(!res.ok){ if(sub)sub.textContent='нет связи'; box.innerHTML='<div class="muted2" style="padding:14px;font-size:13px">История недоступна</div>'; return; }
  const it=res.data.items||[], docs=res.data.docs||0;
  if(sub) sub.textContent = it.length ? (money(res.data.total||0)+' · '+docs+' '+plural(docs,'продажа','продажи','продаж')) : 'нет продаж';
  if(!it.length){ box.innerHTML='<div class="muted2" style="padding:14px;font-size:13px">Продаж по этому врачу в 1С пока нет.</div>'; return; }
  box.innerHTML='<table class="tbl"><thead><tr><th>Дата</th><th>Товар</th><th class="num">Кол-во</th><th class="num">Сумма</th></tr></thead><tbody>'+it.map(x=>`<tr><td class="muted2">${esc((x.date||'').slice(0,10))}</td><td>${esc(x.name||'—')}</td><td class="num">${(x.qty||0).toLocaleString('ru-RU')}</td><td class="num">${money(x.amount||0)}</td></tr>`).join('')+'</tbody></table>';
}
function doctorModal(d){
  const maxM=Math.max(...d.months.map(m=>m[1]));
  const avg=d.patients?Math.round(d.revenue/d.patients):0;
  openModal(`<div class="modal-h"><div class="cell-name"><span class="avatar-xs" style="width:40px;height:40px;font-size:14px;background:${avBg(d.name)}">${initials(d.name)}</span>
    <div><h3>${d.name}</h3><div class="mh-sub">${d.spec} · ${d.clinic}</div></div></div>
    <button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="cards-row">
      ${miniStat('i-users','#10b981','Пациентов',d.patients)}
      ${miniStat('i-money','#2563eb','Выручка',money(d.revenue))}
      ${miniStat('i-gift','#db2777','Кэшбек',money(d.cashbackSum))}
      ${miniStat('i-cart','#7c3aed','Средний чек',money(avg))}
    </div>
    <div class="grid-2b section-gap">
      <div class="fld"><label>Промокод</label><input value="${d.code}"></div>
      <div class="fld"><label>Телефон</label><input value="${d.phone}"></div>
    </div>
    <div class="grid-3 section-gap">
      <div class="fld"><label>Бренд</label><input value="${d.brand}"></div>
      <div class="fld"><label>Скидка пациенту</label><input value="${d.disc}%"></div>
      <div class="fld"><label>Кэшбек врачу</label><input value="${d.cashback}%"></div>
    </div>
    <h4 class="muted section-gap" style="font-size:11px;text-transform:uppercase;letter-spacing:.5px;margin-bottom:11px">Динамика выручки по месяцам</h4>
    ${barList(d.months.map(m=>[m[0],m[1],'#10b981']),maxM,true)}
    <h4 class="muted section-gap" style="font-size:11px;text-transform:uppercase;letter-spacing:.5px;margin-bottom:11px">Последние продажи по промокоду</h4>
    <div class="timeline">${(d.last||[]).map(h=>tl('#16a34a','i-cart',h.t,h.d)).join('')||'<div class="muted2" style="font-size:13px">Нет данных</div>'}</div>
    <div class="note blue section-gap">${ic('i-info','sm')} Когда подключим 1С — пациенты, суммы и динамика станут реальными: продажи по промокоду ${d.code} из 1С, с учётом бренда.</div>
  </div>
  <div class="modal-f">
    <button class="btn" onclick="toast('Отчёт по врачу выгружен','i-doc')">${ic('i-doc','sm')} Выгрузить отчёт</button>
    <button class="btn primary" onclick="closeModal();toast('Кэшбек ${money(d.cashbackSum)} начислен к выплате','i-gift','#db2777')">${ic('i-gift','sm')} Начислить кэшбек</button>
  </div>`,'wide');
}

// ---------- ANALYTICS ----------
PAGES.analytics=async(c)=>{
  // Без доступа к выручке страница раньше закрывалась целиком. Переписки — не выручка, а маркетингу
  // (в том числе «Операционному маркетологу» с отметкой «без доступа к выручке») они нужны:
  // оставляем выбор периода и блок переписок, продажи не показываем.
  const noRev=noRevAccess();
  const ahStores=noRev?[]:await fetchStores();
  const tbar=el(`<div class="toolbar">
    <div class="seg" data-ah="range"><button data-d="7">7 дней</button><button class="on" data-d="30">30 дней</button><button data-d="90">90 дней</button></div>
    <div class="fld-in">${ic('i-clock','sm')}<input type="date" data-ah="from" title="С даты"></div>
    <div class="fld-in">${ic('i-clock','sm')}<input type="date" data-ah="to" title="По дату"></div>
    <button class="btn sm" data-ah="apply">Показать</button>
    ${noRev?'':storeSelectHtml(ahStores,'','class="sel" data-ah="store" title="Точка"','Все точки')}
    ${noRev?'':'<select class="sel" data-ah="org" title="Организация"><option value="">Все организации</option></select>'}
  </div>`);
  const host=el(`<div class="section-gap"><div class="muted2" style="padding:10px">Загрузка аналитики…</div></div>`);
  const chHost=el(`<div class="section-gap"></div>`);
  c.appendChild(tbar);
  if(noRev) c.appendChild(el(`<div class="note amber section-gap" style="display:block">${ic('i-shield','sm')} Данные по выручке и продажам для вашей учётной записи скрыты. Ниже — статистика переписок.</div>`));
  else c.appendChild(host);
  c.appendChild(chHost);
  const seg=tbar.querySelector('[data-ah=range]'),fromI=tbar.querySelector('[data-ah=from]'),toI=tbar.querySelector('[data-ah=to]'),applyB=tbar.querySelector('[data-ah=apply]');
  const stSel=tbar.querySelector('[data-ah=store]'), orgSel=tbar.querySelector('[data-ah=org]');
  let curF=isoDaysAgo(29), curT=isoDaysAgo(0);
  const loadSales=()=>{ if(!noRev) loadAnalytics(host,curF,curT,stSel?stSel.value:'',orgSel?orgSel.value:''); };
  const go=(f,t)=>{ curF=f; curT=t; loadSales(); loadChatStats(chHost,f,t); };
  seg.querySelectorAll('button').forEach(b=>b.onclick=()=>{ seg.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); fromI.value='';toI.value=''; go(isoDaysAgo(+b.dataset.d-1),isoDaysAgo(0)); });
  applyB.onclick=()=>{ if(fromI.value&&toI.value){ seg.querySelectorAll('button').forEach(x=>x.classList.remove('on')); go(fromI.value,toI.value); } else toast('Укажите обе даты','i-info'); };
  // точка и организация влияют только на продажи — переписки по ним не перезапрашиваем
  if(stSel) stSel.onchange=loadSales;
  if(orgSel) orgSel.onchange=loadSales;
  go(isoDaysAgo(29),isoDaysAgo(0));
};
// Переписки за период: сколько клиентов написало — по номерам WhatsApp (филиалы) и страницам Instagram.
// Все номера, без ограничения по точке (решение заказчика). Цифры — /api/analytics/chats.
async function loadChatStats(box,from,to){
  const seq=(box.__seq=(box.__seq||0)+1);   // быстрая смена периода: старый ответ не перетирает новый
  const dmy=s=>String(s||'').split('-').reverse().join('.');
  const shell=(inner,btn)=>`<div class="panel"><div class="panel-h" style="display:flex;align-items:center;gap:10px"><h3>Переписки</h3><span class="muted2" style="font-size:12px">${esc(dmy(from))} — ${esc(dmy(to))}</span>${btn||''}</div><div class="panel-b">${inner}</div></div>`;
  box.innerHTML=shell(`<div class="muted2" style="padding:6px 2px">Загрузка…</div>`);
  const r=await api('/api/analytics/chats?from='+encodeURIComponent(from)+'&to='+encodeURIComponent(to));
  if(seq!==box.__seq) return;
  if(!r.ok){ box.innerHTML=shell(`<div class="muted2" style="padding:6px 2px">${esc((r.data&&r.data.error)||'Не удалось загрузить статистику переписок')}</div>`); return; }
  const d=r.data, groups=d.groups||[], t=d.total||{}, fmt=n=>(n||0).toLocaleString('ru-RU');
  if(!groups.length){ box.innerHTML=shell(`<div class="muted2" style="padding:6px 2px">Нет подключённых номеров WhatsApp и страниц Instagram.</div>`); return; }
  const head=isIg=>`<tr><th>${isIg?'Страница':'Номер (филиал)'}</th><th class="num">Написали</th><th class="num">Новые</th>${isIg?'<th class="num">В директ</th><th class="num">Только комментарии</th>':''}<th class="num">Сообщений</th></tr>`;
  const line=(x,isIg,bold)=>`<tr${bold?' style="font-weight:700;border-top:2px solid var(--line2)"':''}><td>${esc(x.name)}${(!bold&&x.active===false)?' <span class="tag">отключён</span>':''}</td><td class="num">${fmt(x.chats)}</td><td class="num">${fmt(x.new)}</td>${isIg?`<td class="num">${fmt(x.direct)}</td><td class="num">${fmt(x.comments_only)}</td>`:''}<td class="num">${fmt(x.msgs)}</td></tr>`;
  const tables=groups.map(g=>{ const isIg=g.type==='ig', many=g.rows.length>1;
    const tot=Object.assign({},g.total,{name:'Итого по '+g.title+(isIg?'':' (без повторов)')});
    return `<div style="font-size:12px;font-weight:700;color:var(--muted);margin:12px 0 4px">${esc(g.title)}</div>
      <div style="overflow-x:auto"><table class="tbl"><thead>${head(isIg)}</thead><tbody>${g.rows.map(x=>line(x,isIg)).join('')}${many?line(tot,isIg,true):''}</tbody></table></div>`; }).join('');
  const cards=`<div class="cards-row">${miniStat('i-users','#0891b2','Написали',fmt(t.chats))}${miniStat('i-star','#16a34a','Новые',fmt(t.new))}${miniStat('i-chat','#7c3aed','Входящих сообщений',fmt(t.msgs))}</div>`;
  const note=`<div class="muted2" style="font-size:11.5px;line-height:1.5;margin-top:10px"><b>Написали</b> — сколько разных клиентов прислали хотя бы одно сообщение за период. Если клиент писал на два номера, он есть в обеих строках, а в итоге посчитан один раз. <b>Новые</b> — написали впервые. <b>Только комментарии</b> — в Instagram писали лишь под постами, без сообщения в директ. Время — по Бишкеку.</div>`;
  box.innerHTML=shell(cards+tables+note, `<button class="btn sm" data-cs="csv" style="margin-left:auto">${ic('i-doc','sm')} Экспорт</button>`);
  const csvB=box.querySelector('[data-cs=csv]');
  if(csvB) csvB.onclick=()=>{
    const rows=[]; groups.forEach(g=>g.rows.forEach(x=>rows.push([g.title, x.name, x.chats, x.new, g.type==='ig'?x.direct:'', g.type==='ig'?x.comments_only:'', x.msgs])));
    rows.push(['Всего', '', t.chats, t.new, '', '', t.msgs]);
    downloadCSV('Переписки_'+from+'_'+to+'.csv', ['Канал','Номер / страница','Написали','Новые','В директ','Только комментарии','Сообщений'], rows);
    toast('Выгружено','i-check2');
  };
}
function anMargin(x){ return x.revenue>0?Math.round((x.profit||0)/x.revenue*100):0; }
async function loadAnalytics(host,from,to,store,org){
  host.innerHTML=`<div class="muted2" style="padding:10px">Загрузка…</div>`;
  const r=await api('/api/1c/sales/summary?from='+from+'&to='+to+(store?('&store='+encodeURIComponent(store)):'')+(org?('&org='+encodeURIComponent(org)):''));
  if(!r.ok){
    host.innerHTML=`<div class="note">${ic('i-info','sm')} Аналитика в демо-режиме (нет доступа к 1С).</div>
      <div class="grid-2 section-gap"><div class="panel"><div class="panel-h"><h3>Средний чек по сегментам</h3></div><div class="panel-b">${barList([['Опт',96000,'#7c3aed'],['Врачи',4200,'#2563eb'],['Розница',2180,'#10b981']],96000,true)}</div></div>
      <div class="panel"><div class="panel-h"><h3>Воронка B2B</h3></div><div class="panel-b">${funnelVis([['Заявка',64,'#7c3aed'],['КП',34,'#2563eb'],['Оплата',12,'#16a34a']])}</div></div></div>`;
    return;
  }
  const d=r.data,t=d.totals||{},fmt=n=>(n||0).toLocaleString('ru-RU');
  { const orgSel=document.querySelector('[data-ah=org]'); if(orgSel && orgSel.options.length<=1 && (d.orgs||[]).length){ const cur=orgSel.value; orgSel.innerHTML='<option value="">Все организации</option>'+(d.orgs||[]).map(o=>`<option value="${esc(o.key)}">${esc(o.name)}</option>`).join(''); orgSel.value=cur; } }
  const incompl=d.incompleteMonths||[];
  const warnBanner = incompl.length ? `<div class="note amber section-gap" style="display:block;line-height:1.5">${ic('i-info','sm')} <b>Данные из 1С неполные</b> за ${incompl.length} мес.: ${esc(incompl.join(', '))}. В регистре «Продажи» 1С за эти месяцы есть себестоимость, но нет выручки → прибыль за период занижена. Исправляется перепроведением документов продаж в 1С за это окно.</div>` : '';
  const tp=d.topProducts||[],bs=d.byStore||[],bo=d.byOrg||[];
  const maxTP=Math.max(...tp.map(x=>x.revenue),1);
  const prodRows=tp.length?tp.map((x,i)=>`<tr><td class="muted2">${i+1}</td><td>${esc(x.name||'—')}</td><td class="num">${fmt(x.qty)}</td><td class="num"><div style="font-weight:600">${money(x.revenue)}</div><div style="height:3px;background:var(--line);border-radius:3px;margin-top:3px;overflow:hidden"><div style="height:100%;width:${Math.max(2,Math.round(x.revenue/maxTP*100))}%;background:var(--accent2)"></div></div></td><td class="num">${money(x.profit)}</td><td class="num">${anMargin(x)}%</td></tr>`).join(''):`<tr><td colspan="6" class="muted2" style="padding:14px">Нет данных за период</td></tr>`;
  // Склад выводим ПОСЛЕ торговых точек и с пометкой — иначе он первой строкой выглядит
  // крупнейшим магазином (см. splitStores).
  const chRow=(x)=>`<tr${isWarehouse(x)?' style="background:var(--bg2)"':''}><td>${esc(x.name||'—')}${isWarehouse(x)?' <span class="tag">склад</span>':''}</td><td class="num">${money(x.revenue)}</td><td class="num">${money(x.profit)}</td><td class="num">${anMargin(x)}%</td><td class="num">${fmt(x.docs)}</td></tr>`;
  const chRows=(rows,empty)=>{ const {retail,wh}=splitStores(rows); const all=retail.concat(wh);
    return all.length?all.map(chRow).join(''):`<tr><td colspan="5" class="muted2" style="padding:14px">${empty}</td></tr>`; };
  // По продавцам — данные уже приходят в sales/summary (bySeller), выводим таблицей.
  const bsel=d.bySeller||[], totRev=(t.revenue||0)||1;
  const selRows=bsel.length?bsel.map(s=>`<tr><td><div class="cell-name"><span class="avatar-xs" style="background:${avBg(s.name||s.key||'?')}">${initials(s.name||'П')}</span><div>${esc(s.name||('продавец '+String(s.key||'').slice(0,8)))}${s.crm_name?` <span class="muted2" style="font-size:11px">· ${esc(s.crm_name)}</span>`:''}</div></div></td><td class="num">${money(s.revenue)}</td><td class="num">${money(s.profit)}</td><td class="num">${anMargin(s)}%</td><td class="num">${fmt(s.qty)}</td><td class="num">${fmt(s.docs)}</td><td class="num">${Math.round((s.revenue||0)/totRev*100)}%</td></tr>`).join(''):`<tr><td colspan="7" class="muted2" style="padding:14px">Нет данных за период</td></tr>`;
  const selPanel=`<div class="panel section-gap"><div class="panel-h"><h3>${ic('i-target','sm')} По продавцам</h3><span class="ph-sub" style="margin-left:auto">выручка · прибыль · доля за период</span></div><table class="tbl"><thead><tr><th>Продавец</th><th class="num">Выручка</th><th class="num">Прибыль</th><th class="num">Маржа</th><th class="num">Позиций</th><th class="num">Чеки</th><th class="num">Доля</th></tr></thead><tbody>${selRows}</tbody></table></div>`;
  host.innerHTML=
    warnBanner+`<div class="cards-row">
      ${dashKpi('i-money','#10b981','Выручка',money(t.revenue||0),'',0)}
      ${dashKpi('i-chart','#2563eb','Прибыль · '+(t.margin||0)+'%',money(t.profit||0),'',0)}
      ${dashKpi('i-doc','#7c3aed','Чеки',fmt(t.docs),'',0)}
      ${dashKpi('i-cart','#0891b2','Средний чек',money(t.avg||0),'',0)}
      ${dashKpi('i-box','#db2777','Продано позиций',fmt(t.qty),'',0)}
    </div>
    ${selPanel}
    <div class="panel section-gap"><div class="panel-h"><h3>Топ-20 товаров</h3><span class="ph-sub">по выручке · с прибылью и маржой</span></div>
      <table class="tbl"><thead><tr><th style="width:30px">#</th><th>Товар</th><th class="num">Продано</th><th class="num">Выручка</th><th class="num">Прибыль</th><th class="num">Маржа</th></tr></thead><tbody>${prodRows}</tbody></table></div>
    <div class="grid-2 section-gap">
      <div class="panel"><div class="panel-h"><h3>По торговым точкам</h3><span class="ph-sub" style="margin-left:auto">склад показан отдельно</span></div>
        <table class="tbl"><thead><tr><th>Магазин</th><th class="num">Выручка</th><th class="num">Прибыль</th><th class="num">Маржа</th><th class="num">Чеки</th></tr></thead><tbody>${chRows(bs,'Нет данных')}</tbody></table></div>
      <div class="panel"><div class="panel-h"><h3>По организациям</h3></div>
        <table class="tbl"><thead><tr><th>Организация</th><th class="num">Выручка</th><th class="num">Прибыль</th><th class="num">Маржа</th><th class="num">Чеки</th></tr></thead><tbody>${chRows(bo,'Нет данных')}</tbody></table></div>
    </div>
    <div class="panel section-gap"><div class="panel-h"><h3>Динамика выручки по дням</h3><span class="ph-sub">${esc(from)} — ${esc(to)}</span></div><div class="panel-b">${dashDayChart(d.byDay)}</div></div>
    <div class="note blue section-gap">${ic('i-info','sm')} Аналитика из продаж 1С за период. Прибыль = выручка − себестоимость, маржа = прибыль ÷ выручка.</div>`;
}

// ---------- TASKS ----------
function jparse(s,f){ try{ const v=JSON.parse(s); return v==null?f:v; }catch(e){ return f; } }
const TASK_LABELS=[{k:'vip',t:'VIP',c:'#db2777'},{k:'opt',t:'Опт',c:'#7c3aed'},{k:'complaint',t:'Жалоба',c:'#dc2626'},{k:'wait',t:'Ожидание',c:'#d97706'},{k:'newcl',t:'Новый клиент',c:'#2563eb'},{k:'important',t:'Важное',c:'#16a34a'}];
function labelBars(keys){ const a=keys||[]; if(!a.length)return ''; return `<div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:7px">${a.map(k=>{const L=TASK_LABELS.find(x=>x.k===k);return L?`<span title="${esc(L.t)}" style="height:7px;width:30px;border-radius:4px;background:${L.c}"></span>`:'';}).join('')}</div>`; }
function fmtWhen(ms){ if(!ms)return ''; const d=new Date(ms),p=n=>String(n).padStart(2,'0'); return p(d.getDate())+'.'+p(d.getMonth()+1)+' '+p(d.getHours())+':'+p(d.getMinutes()); }
function fmtSize(b){ b=b||0; return b<1024?b+' Б':b<1048576?(Math.round(b/1024)+' КБ'):((b/1048576).toFixed(1)+' МБ'); }
async function uploadTaskFile(taskId,file){ const t=AUTH.token||getToken();
  try{ const res=await fetch(API_BASE+'/api/tasks/'+taskId+'/attach',{method:'POST',headers:{'Authorization':'Bearer '+t,'Content-Type':file.type||'application/octet-stream','X-File-Name':encodeURIComponent(file.name)},body:file});
    const data=await res.json().catch(()=>null); return {ok:res.ok&&data&&data.ok!==false,data}; }
  catch(e){ return {ok:false,data:{error:'Нет связи'}}; } }
async function downloadTaskFile(taskId,idx,name){ const t=AUTH.token||getToken();
  try{ const res=await fetch(API_BASE+'/api/tasks/'+taskId+'/attach/'+idx,{headers:{'Authorization':'Bearer '+t}});
    if(!res.ok){ toast('Не удалось скачать','i-x','#dc2626'); return; }
    const blob=await res.blob(),url=URL.createObjectURL(blob),a=document.createElement('a'); a.href=url; a.download=name||'file'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),5000); }
  catch(e){ toast('Ошибка скачивания','i-x','#dc2626'); } }
async function uploadOrderFile(orderId,file){ const t=AUTH.token||getToken();
  try{ const res=await fetch(API_BASE+'/api/orders/'+orderId+'/attach',{method:'POST',headers:{'Authorization':'Bearer '+t,'Content-Type':file.type||'application/octet-stream','X-File-Name':encodeURIComponent(file.name)},body:file});
    const data=await res.json().catch(()=>null); return {ok:res.ok&&data&&data.ok!==false,data}; }
  catch(e){ return {ok:false,data:{error:'Нет связи'}}; } }
async function downloadOrderFile(orderId,idx,name){ const t=AUTH.token||getToken();
  try{ const res=await fetch(API_BASE+'/api/orders/'+orderId+'/attach/'+idx,{headers:{'Authorization':'Bearer '+t}});
    if(!res.ok){ toast('Не удалось скачать','i-x','#dc2626'); return; }
    const blob=await res.blob(),url=URL.createObjectURL(blob),a=document.createElement('a'); a.href=url; a.download=name||'file'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),5000); }
  catch(e){ toast('Ошибка скачивания','i-x','#dc2626'); } }
PAGES.tasks=(c)=>{
  let cols=[];
  const stOf=t=>t.status||(t.done?'done':'todo');
  const typeTag=(t)=>{ const m={'звонок':'blue','встреча':'violet','отгрузка':'amber'}; return `<span class="tag ${m[t]||''}">${esc(t||'задача')}</span>`; };
  const overdue=(t)=>{ if(stOf(t)==='done'||!t.due_at)return false; const now=new Date().toISOString(); return String(t.due_at).length>10 ? t.due_at<now.slice(0,16) : t.due_at<now.slice(0,10); };
  const dueSoon=(t)=>{ if(stOf(t)==='done'||!t.due_at)return false; const due=new Date(t.due_at).getTime(),now=Date.now(); return due>now && (due-now)<86400000; };
  const tbar=el(`<div class="toolbar">
    <div class="seg" id="tkView"><button class="on" data-v="board">Доска</button><button data-v="calendar">Календарь</button></div>
    <div id="tkFa" style="min-width:180px;max-width:260px"></div>
    <select class="sel" id="tkFl" style="max-width:160px"><option value="">Все метки</option>${TASK_LABELS.map(L=>`<option value="${L.k}">${esc(L.t)}</option>`).join('')}</select>
    <button class="btn sm" id="tkFclear" title="Сбросить фильтры">${ic('i-x','sm')}</button>
    <div class="spacer"></div><span class="ph-sub" id="tkCnt"></span><button class="btn primary" id="newTaskBtn">${ic('i-plus','sm')} Задача</button></div>`);
  c.appendChild(tbar);
  const board=el(`<div class="kanban" id="tkBoard"><div class="muted2" style="padding:14px">Загрузка…</div></div>`);
  c.appendChild(board);
  const cal=el(`<div id="tkCal" style="display:none"></div>`);
  c.appendChild(cal);
  c.appendChild(el(`<div class="note section-gap">${ic('i-info','sm')} Канбан как в Trello: «К выполнению» → «В работе» → «Готово». Статус сохраняется при перетаскивании. Клик по карточке — детали и редактирование.</div>`));
  const cnt=tbar.querySelector('#tkCnt');
  const faHost=tbar.querySelector('#tkFa'), flSel=tbar.querySelector('#tkFl');
  const TFKEY='pf_taskAsg_'+((AUTH.user&&AUTH.user.id)||'');
  let fAssignees=(()=>{try{const v=JSON.parse(localStorage.getItem(TFKEY)||'[]');return Array.isArray(v)?v:[];}catch(e){return [];}})();
  let faW=null, fLabel='', view='board', calY=null, calM=null;
  const saveTaskFilter=(arr)=>{ try{ localStorage.setItem(TFKEY, JSON.stringify(arr)); }catch(e){} };
  flSel.onchange=()=>{ fLabel=flSel.value; render(); };
  tbar.querySelector('#tkFclear').onclick=()=>{ fAssignees=[];saveTaskFilter([]);fLabel='';if(faW)faW.set([]);flSel.value=''; render(); };
  tbar.querySelector('#tkView').querySelectorAll('button').forEach(b=>b.onclick=()=>{ tbar.querySelector('#tkView').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); view=b.dataset.v; render(); });
  tbar.querySelector('#newTaskBtn').onclick=()=>newTaskLive(load);
  const filtered=()=>current.filter(t=>(!fAssignees.length||taskAssignees(t).some(n=>fAssignees.includes(n)))&&(!fLabel||jparse(t.labels,[]).includes(fLabel)));
  function render(){ if(view==='calendar'){ board.style.display='none'; cal.style.display=''; renderCalendar(); } else { board.style.display=''; cal.style.display='none'; renderBoard(); } }
  let _dx=0,_sc=null;
  board.addEventListener('dragover',e=>{ e.preventDefault(); _dx=e.clientX; if(!_sc) _sc=setInterval(()=>{ const r=board.getBoundingClientRect(); if(_dx>r.right-80)board.scrollLeft+=26; else if(_dx<r.left+80)board.scrollLeft-=26; },16); });
  const stop=()=>{ if(_sc){clearInterval(_sc);_sc=null;} }; board.addEventListener('drop',stop); board.addEventListener('dragend',stop);
  let current=[];
  function card(t){
    const od=overdue(t);
    const cl=jparse(t.checklist,[]),dn=cl.filter(i=>i&&i.done).length,cms=jparse(t.comments,[]),att=jparse(t.attachments,[]);
    const k=el(`<div class="kcard" draggable="true" data-id="${esc(t.id)}">
      ${labelBars(jparse(t.labels,[]))}
      <div style="font-weight:600;font-size:13px;line-height:1.35">${esc(t.title)}</div>
      ${(t.client_name||taskAssignees(t).length)?`<div class="kc-prod">${esc([t.client_name,taskAssignees(t).join(', ')].filter(Boolean).join(' · '))}</div>`:''}
      <div class="kc-meta">${typeTag(t.type)}${t.priority==='high'&&stOf(t)!=='done'?'<span class="tag amber">срочно</span>':''}${cl.length?`<span class="tag ${dn===cl.length?'green':''}">☑ ${dn}/${cl.length}</span>`:''}${cms.length?`<span class="tag">💬 ${cms.length}</span>`:''}${att.length?`<span class="tag">📎 ${att.length}</span>`:''}${t.due_at?`<span class="tag ${od?'red':dueSoon(t)?'amber':''}" style="margin-left:auto">${ic('i-clock','sm')} ${esc(fmtDue(t.due_at))}</span>`:'<span style="margin-left:auto"></span>'}</div></div>`);
    k.addEventListener('dragstart',e=>{e.dataTransfer.setData('id',t.id);k.classList.add('dragging');});
    k.addEventListener('dragend',()=>k.classList.remove('dragging'));
    k.onclick=()=>{ if(!k.classList.contains('dragging')) taskModalLive(t,load); };
    return k;
  }
  function renderBoard(){
    const vis=filtered();
    const adm=typeof isAdminRole==='function'&&hasSection('tasks');
    const colIds=new Set(cols.map(x=>x.id)), first=cols[0]?cols[0].id:'todo';
    const norm=t=>{ const s=stOf(t); return colIds.has(s)?s:first; };
    board.innerHTML='';
    cols.forEach((co,ci)=>{
      const key=co.id, label=co.title;
      const list=vis.filter(t=>norm(t)===key);
      const tools=adm?`<span class="kc-tools"><button class="kc-tool" data-mv="-1" title="Левее">‹</button><button class="kc-tool" data-ren title="Переименовать">✎</button>${(key!=='todo'&&key!=='done')?`<button class="kc-tool" data-del title="Удалить">✕</button>`:''}<button class="kc-tool" data-mv="1" title="Правее">›</button></span>`:'';
      const col=el(`<div class="kcol" data-status="${esc(key)}"><div class="kcol-h"><span class="kc-name">${esc(label)}</span><span class="kc-count">${list.length}</span>${tools}</div><div class="kcol-b"></div></div>`);
      const cb=col.querySelector('.kcol-b');
      list.forEach(t=>cb.appendChild(card(t)));
      col.addEventListener('dragover',e=>{e.preventDefault();col.classList.add('drop-hot');});
      col.addEventListener('dragleave',()=>col.classList.remove('drop-hot'));
      col.addEventListener('drop',async e=>{e.preventDefault();col.classList.remove('drop-hot');
        const id=e.dataTransfer.getData('id'),t=current.find(x=>x.id===id);
        if(t&&stOf(t)!==key){ const oS=t.status,oD=t.done; t.status=key; t.done=(key==='done'?1:0); renderBoard(); badge();
          const r=await api('/api/tasks/'+id,{method:'POST',body:JSON.stringify({status:key})});
          if(r.ok) toast('Перенесено в «'+label+'»','i-check2'); else { t.status=oS;t.done=oD; renderBoard(); badge(); toast('Не удалось сохранить','i-x','#dc2626'); } } });
      if(adm){
        const ren=col.querySelector('[data-ren]'); if(ren)ren.onclick=async(e)=>{ e.stopPropagation(); const nt=prompt('Название колонки:',label); if(nt==null||!nt.trim())return; const r=await api('/api/task-columns/'+key,{method:'POST',body:JSON.stringify({title:nt.trim()})}); if(r.ok)load(); else toast('Ошибка','i-x','#dc2626'); };
        const del=col.querySelector('[data-del]'); if(del)del.onclick=async(e)=>{ e.stopPropagation(); if(!confirm('Удалить колонку «'+label+'»? Её задачи перейдут в «К выполнению».'))return; const r=await api('/api/task-columns/'+key,{method:'DELETE'}); if(r.ok)load(); else toast((r.data&&r.data.error)||'Ошибка','i-x','#dc2626'); };
        col.querySelectorAll('[data-mv]').forEach(b=>b.onclick=async(e)=>{ e.stopPropagation(); const j=ci+(+b.dataset.mv); if(j<0||j>=cols.length)return; const a=cols[ci],bb=cols[j]; await api('/api/task-columns/'+a.id,{method:'POST',body:JSON.stringify({position:bb.position})}); await api('/api/task-columns/'+bb.id,{method:'POST',body:JSON.stringify({position:a.position})}); load(); });
      }
      board.appendChild(col);
    });
    if(adm){ const ac=el(`<div class="kcol kcol-add"><button class="btn" style="width:100%;justify-content:center">${ic('i-plus','sm')} Колонка</button></div>`); ac.querySelector('button').onclick=async()=>{ const nt=prompt('Название новой колонки:'); if(nt==null||!nt.trim())return; const r=await api('/api/task-columns',{method:'POST',body:JSON.stringify({title:nt.trim()})}); if(r.ok)load(); else toast('Ошибка','i-x','#dc2626'); }; board.appendChild(ac); }
    cnt.textContent=vis.length+(vis.length!==current.length?(' из '+current.length):'')+' задач';
  }
  function renderCalendar(){
    const now=new Date(); if(calY==null){ calY=now.getFullYear(); calM=now.getMonth(); }
    const vis=filtered(); const byDay={}; vis.forEach(t=>{ if(t.due_at){ const d=String(t.due_at).slice(0,10); (byDay[d]=byDay[d]||[]).push(t); } });
    const noDue=vis.filter(t=>!t.due_at).length, pad=n=>String(n).padStart(2,'0');
    const first=new Date(calY,calM,1), dow=(first.getDay()+6)%7, start=new Date(calY,calM,1-dow);
    const todayISO=now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate());
    const monthName=first.toLocaleDateString('ru-RU',{month:'long',year:'numeric'});
    let cells='';
    for(let i=0;i<42;i++){ const d=new Date(start.getFullYear(),start.getMonth(),start.getDate()+i);
      const iso=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()), inMonth=d.getMonth()===calM, isToday=iso===todayISO, list=byDay[iso]||[];
      cells+=`<div class="cal-cell ${inMonth?'':'cal-out'} ${isToday?'cal-today':''}"><div class="cal-d">${d.getDate()}</div>`
        +list.slice(0,4).map(t=>{ const ov=overdue(t), sn=dueSoon(t), lb=jparse(t.labels,[])[0], L=lb&&TASK_LABELS.find(x=>x.k===lb); return `<div class="cal-task ${ov?'ov':sn?'soon':''}" data-id="${esc(t.id)}" title="${esc(t.title)}"><span class="cal-dot" style="background:${L?L.c:'var(--muted2)'}"></span>${esc(t.title)}</div>`; }).join('')
        +(list.length>4?`<div class="cal-more">+${list.length-4} ещё</div>`:'')+`</div>`; }
    cal.innerHTML=`<div class="cal-head"><button class="btn sm" id="calPrev">‹</button><div class="cal-title">${esc(monthName)}</div><button class="btn sm" id="calNext">›</button><button class="btn sm" id="calToday">Сегодня</button>${noDue?`<span class="ph-sub" style="margin-left:auto">без срока: ${noDue}</span>`:''}</div>
      <div class="cal-grid cal-dows">${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(x=>`<div class="cal-dow">${x}</div>`).join('')}</div>
      <div class="cal-grid">${cells}</div>`;
    cal.querySelector('#calPrev').onclick=()=>{ calM--; if(calM<0){calM=11;calY--;} renderCalendar(); };
    cal.querySelector('#calNext').onclick=()=>{ calM++; if(calM>11){calM=0;calY++;} renderCalendar(); };
    cal.querySelector('#calToday').onclick=()=>{ const n=new Date(); calY=n.getFullYear(); calM=n.getMonth(); renderCalendar(); };
    cal.querySelectorAll('.cal-task').forEach(e=>e.onclick=()=>{ const t=current.find(x=>x.id===e.dataset.id); if(t)taskModalLive(t,load); });
    cnt.textContent=vis.length+(vis.length!==current.length?(' из '+current.length):'')+' задач';
  }
  function badge(){ window.__taskBadge=current.filter(t=>stOf(t)!=='done').length; if(typeof renderNav==='function')renderNav(); }
  async function load(){
    const [rc,r,us]=await Promise.all([api('/api/task-columns'),api('/api/tasks?status=all'),fetchUsers()]);
    if(!r.ok){ board.innerHTML=`<div class="note" style="margin:0">${ic('i-info','sm')} Задачи в демо-режиме (нет связи с сервером).</div>`; cnt.textContent=''; return; }
    cols=(rc&&rc.ok&&(rc.data.items||[]).length)?rc.data.items:[{id:'todo',title:'К выполнению',position:1},{id:'doing',title:'В работе',position:2},{id:'done',title:'Готово',position:3}];
    current=r.data.items||[];
    const nm=new Set((us||[]).map(u=>u.name).filter(Boolean)); current.flatMap(t=>taskAssignees(t)).forEach(n=>{ if(n)nm.add(n); }); const asUsers=[...nm].sort().map(n=>({name:n}));
    faHost.innerHTML=''; faW=assigneeMulti(asUsers, fAssignees, {emptyLabel:'Все ответственные', onChange:(arr)=>{ fAssignees=arr; saveTaskFilter(arr); render(); }}); faHost.appendChild(faW.node);
    badge(); render();
  }
  window.__reloadTasks=load;
  load();
};
async function fetchUsers(){ let r=await api('/api/users'); if(!(r&&r.ok)){ await new Promise(s=>setTimeout(s,700)); r=await api('/api/users'); } if(!r||!r.ok) return []; return (r.data.items||[]).filter(u=>u.role!=='superadmin'); } // dev/служебные учётки не предлагаем; при разовом сбое — один ретрай, иначе список менеджеров пустеет
let __storesCache=null;
async function fetchStores(){ if(__storesCache&&__storesCache.length) return __storesCache; const r=await api('/api/1c/stores'); if(r&&r.ok&&r.data){ __storesCache=r.data.items||[]; return __storesCache; } return []; } // ошибку/пустой ответ НЕ кэшируем — иначе один сбой прячет все филиалы до перезагрузки страницы
async function fetchCardTypes(){ const r=await api('/api/1c/card-types'); if(!r||!r.ok) return []; return r.data.items||[]; }
function storeSelectHtml(stores, selectedKey, attr, allLabel){ const sel=(selectedKey||'').toString(); return `<select ${attr}><option value="">${allLabel||'— точка —'}</option>`+(stores||[]).map(s=>`<option value="${esc(s.ref_key)}" ${s.ref_key===sel?'selected':''}>${esc(s.name)}</option>`).join('')+`</select>`; }
function userSelectHtml(users, selectedName, attr){
  const sel=(selectedName||'').trim();
  let opts='<option value="">— не назначен —</option>'+users.map(u=>`<option value="${esc(u.name)}" ${u.name===sel?'selected':''}>${esc(u.name)}${u.roleName?(' · '+esc(u.roleName)):''}</option>`).join('');
  if(sel && !users.some(u=>u.name===sel)) opts+=`<option value="${esc(sel)}" selected>${esc(sel)} (текущий)</option>`;
  return `<select ${attr}>${opts}</select>`;
}
// Список ответственных задачи: из assignees(JSON) или старого одиночного assignee
function taskAssignees(t){ const a=jparse(t&&t.assignees,null); if(Array.isArray(a)&&a.length)return a.filter(Boolean); const s=((t&&t.assignee)||'').trim(); return s?[s]:[]; }
// Мультивыбор ответственных — выпадающее меню с чекбоксами
function assigneeMulti(users, selected, opts){
  opts=opts||{}; const empty=opts.emptyLabel||'Выбрать ответственных';
  const sel=new Set((Array.isArray(selected)?selected:(selected?[selected]:[])).map(s=>String(s).trim()).filter(Boolean));
  const node=el('<div class="asg-dd" style="position:relative"></div>');
  const btn=el('<button type="button" class="dd-trigger"><span class="asg-lbl"></span></button>');
  const pop=el('<div class="panel" style="position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:50;display:none;max-height:230px;overflow:auto;box-shadow:var(--shadow-lg);padding:4px"></div>');
  node.appendChild(btn); node.appendChild(pop);
  const lblEl=btn.querySelector('.asg-lbl');
  function updateLbl(){ const a=Array.from(sel); lblEl.textContent = !a.length?empty : (a.length<=2 ? a.join(', ') : (a.length+' выбрано')); lblEl.style.color=a.length?'':'var(--muted)'; lblEl.title=a.join(', '); }
  // В сохранённом списке могут остаться уволенные/переименованные сотрудники: их нет среди users,
  // поэтому чекбокс не рисовался, а счётчик их считал («3 выбрано» при двух галочках) — и снять их
  // было нельзя вообще. Показываем такие записи отдельно с пометкой, чтобы админ мог убрать.
  const _known=new Set(users.map(u=>u.name)), _stale=opts.staleLabels||{};
  const _list=users.concat(Array.from(sel).filter(n=>!_known.has(n)).map(n=>({name:n, roleName:_stale[n]||'нет в системе'})));
  pop.innerHTML=(_list.length?_list.map(u=>`<label class="asg-opt" style="display:flex;align-items:center;gap:9px;padding:7px 9px;border-radius:8px;cursor:pointer;font-size:13px"><input type="checkbox" data-n="${esc(u.name)}" ${sel.has(u.name)?'checked':''} style="width:16px;height:16px;flex:none;accent-color:var(--accent)"><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(u.name)}${u.roleName?(' · <span class="muted2" style="font-size:11px">'+esc(u.roleName)+'</span>'):''}</span></label>`).join(''):'<div class="muted2" style="padding:8px;font-size:12px">Нет пользователей</div>');
  pop.onclick=(e)=>e.stopPropagation();
  pop.querySelectorAll('input[data-n]').forEach(cb=>cb.onchange=()=>{ const n=cb.dataset.n; if(cb.checked)sel.add(n); else sel.delete(n); updateLbl(); if(opts.onChange)opts.onChange(Array.from(sel)); });
  btn.onclick=(e)=>{ e.stopPropagation(); pop.style.display = pop.style.display==='none' ? 'block' : 'none'; };
  document.addEventListener('click',()=>{ pop.style.display='none'; });
  updateLbl();
  return {node, get:()=>Array.from(sel), set:(arr)=>{ sel.clear(); (arr||[]).forEach(n=>sel.add(String(n).trim())); pop.querySelectorAll('input[data-n]').forEach(cb=>{cb.checked=sel.has(cb.dataset.n);}); updateLbl(); }};
}
function fmtDue(s){ if(!s)return ''; const p=String(s).split('T'); const d=p[0].split('-'); if(d.length<3)return s; return d[2]+'.'+d[1]+'.'+d[0]+(p[1]?(' '+p[1].slice(0,5)):''); }
function dtLocal(s){ if(!s)return ''; if(String(s).length===10)return s+'T00:00'; return String(s).slice(0,16); }
async function newTaskLive(onSaved){
  const users=await fetchUsers();
  const bg=openModal(`<div class="modal-h"><div><h3>Новая задача</h3></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="fld"><label>Название *</label><input data-nt="title" placeholder="Напр. перезвонить клиенту"></div>
    <div class="fld-row"><div class="fld"><label>Тип</label><select data-nt="type"><option>задача</option><option>звонок</option><option>встреча</option><option>отгрузка</option><option>email</option></select></div><div class="fld"><label>Срок (дата и время)</label><input type="datetime-local" data-nt="due"></div></div>
    <div class="fld-row"><div class="fld"><label>Приоритет</label><select data-nt="prio"><option value="normal">обычный</option><option value="high">срочно</option></select></div><div class="fld"><label>Ответственные <span class="muted2">(можно несколько)</span></label><div id="ntAsg"></div></div></div>
    <div class="fld"><label>Клиент из 1С (необязательно)</label><div style="position:relative"><div class="fld-in" style="width:100%">${ic('i-search','sm')}<input data-nt="client" placeholder="поиск по 1С" autocomplete="off" style="width:100%"></div><div id="ntSug" class="panel" style="position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:40;display:none;max-height:200px;overflow:auto;box-shadow:var(--shadow-lg)"></div></div></div>
    <div class="fld"><label>Комментарий</label><input data-nt="note"></div>
  </div>
  <div class="modal-f"><button class="btn" onclick="closeModal()">Отмена</button><button class="btn primary" id="ntSave">Создать</button></div>`);
  const ntAsgW=assigneeMulti(users,[(AUTH.user||{}).name||''].filter(Boolean)); bg.querySelector('#ntAsg').appendChild(ntAsgW.node);
  const q=bg.querySelector('[data-nt=client]'), sug=bg.querySelector('#ntSug'); let ref=null,qt=null;
  q.addEventListener('input',()=>{ ref=null; clearTimeout(qt); const v=q.value.trim(); if(v.length<2){sug.style.display='none';return;}
    qt=setTimeout(async()=>{ const r=await api('/api/1c/contractors?limit=6&q='+encodeURIComponent(v)); if(!r.ok||!(r.data.items||[]).length){sug.style.display='none';return;}
      sug.innerHTML=r.data.items.map(x=>`<div class="doc-row" data-ref="${esc(x.ref_key)}" data-name="${esc(x.name||'')}"><div><div class="dt">${esc(x.name||'—')}</div><div class="ds">${esc(x.code||'')} · ${esc(x.phone||'')}</div></div></div>`).join(''); sug.style.display='block';
      sug.querySelectorAll('[data-ref]').forEach(it=>it.onclick=()=>{ref=it.dataset.ref;q.value=it.dataset.name;sug.style.display='none';}); },300); });
  bg.querySelector('#ntSave').onclick=async()=>{ const title=bg.querySelector('[data-nt=title]').value.trim(); if(!title){toast('Укажите название','i-info');return;}
    const body={title,type:bg.querySelector('[data-nt=type]').value,priority:bg.querySelector('[data-nt=prio]').value,due_at:bg.querySelector('[data-nt=due]').value,assignees:ntAsgW.get(),client_ref:ref,client_name:q.value.trim(),note:bg.querySelector('[data-nt=note]').value.trim()};
    const r=await api('/api/tasks',{method:'POST',body:JSON.stringify(body)}); if(!r.ok){toast('Не удалось создать','i-x','#dc2626');return;} closeModal(); toast('Задача создана','i-check2'); onSaved&&onSaved(); };
}
async function taskModalLive(t,onSaved){
  setEntityHash('tasks', t.id);
  const users=await fetchUsers();
  let lbls=jparse(t.labels,[]), cl=jparse(t.checklist,[]), cms=jparse(t.comments,[]), atts=jparse(t.attachments,[]);
  if(!Array.isArray(lbls))lbls=[]; if(!Array.isArray(cl))cl=[]; if(!Array.isArray(cms))cms=[]; if(!Array.isArray(atts))atts=[];
  const bg=openModal(`<div class="modal-h"><div><h3>Задача</h3></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="fld"><label>Название</label><input data-tm="title" value="${esc(t.title||'')}"></div>
    <div class="fld-row"><div class="fld"><label>Тип</label><select data-tm="type">${['задача','звонок','встреча','отгрузка','email'].map(x=>`<option ${x===t.type?'selected':''}>${x}</option>`).join('')}</select></div><div class="fld"><label>Срок (дата и время)</label><input type="datetime-local" data-tm="due" value="${esc(dtLocal(t.due_at))}"></div></div>
    <div class="fld-row"><div class="fld"><label>Приоритет</label><select data-tm="prio"><option value="normal" ${t.priority!=='high'?'selected':''}>обычный</option><option value="high" ${t.priority==='high'?'selected':''}>срочно</option></select></div><div class="fld"><label>Ответственные <span class="muted2">(можно несколько)</span></label><div id="tmAsg"></div></div></div>
    <div class="fld"><label>Метки</label><div id="tmLabels" class="chips"></div></div>
    <div class="fld"><label>Чек-лист <span id="tmClProg" class="muted2" style="font-weight:400;font-size:11px"></span></label><div id="tmCl" style="display:flex;flex-direction:column;gap:5px"></div>
      <div class="row" style="gap:6px;margin-top:7px"><input id="tmClNew" placeholder="Добавить пункт…" style="flex:1"><button class="btn sm" id="tmClAdd">${ic('i-plus','sm')}</button></div></div>
    <div class="fld"><label>Вложения</label><div id="tmAtt" style="display:flex;flex-direction:column;gap:6px"></div>
      <div class="row" style="gap:8px;margin-top:7px"><input type="file" id="tmAttFile" style="display:none"><button class="btn sm" id="tmAttBtn">${ic('i-plus','sm')} Файл</button><span class="muted2" id="tmAttHint" style="font-size:11px">до 15 МБ</span></div></div>
    <div class="fld"><label>Заметка</label><input data-tm="note" value="${esc(t.note||'')}"></div>
    ${t.client_name?`<div class="note blue">${ic('i-info','sm')} Клиент: ${esc(t.client_name)}</div>`:''}
    <div class="fld section-gap"><label>Обсуждение</label><div id="tmCms" style="display:flex;flex-direction:column;gap:8px;max-height:170px;overflow:auto"></div>
      <div class="row" style="gap:6px;margin-top:7px"><input id="tmCmNew" placeholder="Написать комментарий…" style="flex:1"><button class="btn sm" id="tmCmAdd">${ic('i-plus','sm')} Добавить</button></div></div>
  </div>
  <div class="modal-f"><button class="btn" id="tmDel" style="color:var(--red)">${ic('i-x','sm')} Удалить</button><button class="btn" onclick="closeModal()">Отмена</button><button class="btn primary" id="tmSave">Сохранить</button></div>`);
  const tmAsgW=assigneeMulti(users, taskAssignees(t)); bg.querySelector('#tmAsg').appendChild(tmAsgW.node);
  // Метки
  const lblBox=bg.querySelector('#tmLabels');
  function renderLabels(){ lblBox.innerHTML=TASK_LABELS.map(L=>`<button type="button" class="chip ${lbls.includes(L.k)?'on':''}" data-k="${L.k}" style="${lbls.includes(L.k)?('background:'+L.c+'22;border-color:'+L.c+';color:'+L.c):''}">${esc(L.t)}</button>`).join('');
    lblBox.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{ const k=b.dataset.k; lbls=lbls.includes(k)?lbls.filter(x=>x!==k):[...lbls,k]; renderLabels(); }); }
  renderLabels();
  // Чек-лист
  const clBox=bg.querySelector('#tmCl'), clProg=bg.querySelector('#tmClProg');
  function renderCl(){ const dn=cl.filter(i=>i.done).length; clProg.textContent=cl.length?(dn+'/'+cl.length+' выполнено'):'';
    clBox.innerHTML=cl.length?cl.map((it,i)=>`<div class="row" style="gap:9px;align-items:center"><span class="ck-box ${it.done?'on':''}" data-ci="${i}">✓</span><span style="flex:1;font-size:13.5px;${it.done?'text-decoration:line-through;opacity:.55':''}">${esc(it.text)}</span><button type="button" class="btn sm" data-cd="${i}" style="flex:none">${ic('i-x','sm')}</button></div>`).join(''):'<div class="muted2" style="font-size:12px">Пунктов нет</div>';
    clBox.querySelectorAll('[data-ci]').forEach(b=>b.onclick=()=>{ cl[+b.dataset.ci].done=!cl[+b.dataset.ci].done; renderCl(); });
    clBox.querySelectorAll('[data-cd]').forEach(b=>b.onclick=()=>{ cl.splice(+b.dataset.cd,1); renderCl(); }); }
  renderCl();
  const clNew=bg.querySelector('#tmClNew'); const addCl=()=>{ const v=clNew.value.trim(); if(!v)return; cl.push({text:v.slice(0,200),done:false}); clNew.value=''; renderCl(); clNew.focus(); };
  bg.querySelector('#tmClAdd').onclick=addCl; clNew.addEventListener('keydown',e=>{ if(e.key==='Enter'){e.preventDefault();addCl();} });
  // Вложения
  const attBox=bg.querySelector('#tmAtt'), attFile=bg.querySelector('#tmAttFile'), attHint=bg.querySelector('#tmAttHint');
  function renderAtt(){ attBox.innerHTML=atts.length?atts.map((a,i)=>`<div class="row" style="gap:8px;align-items:center;background:var(--bg2);border:1px solid var(--line);border-radius:8px;padding:6px 9px"><span style="flex:1;min-width:0;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(a.name)}</span><span class="muted2" style="font-size:11px;flex:none">${fmtSize(a.size)}</span><button type="button" class="btn sm" data-dl="${i}" title="Скачать">↓</button><button type="button" class="btn sm" data-rm="${esc(a.key)}" title="Удалить">${ic('i-x','sm')}</button></div>`).join(''):'<div class="muted2" style="font-size:12px">Файлов нет</div>';
    attBox.querySelectorAll('[data-dl]').forEach(b=>b.onclick=()=>downloadTaskFile(t.id,+b.dataset.dl,atts[+b.dataset.dl].name));
    attBox.querySelectorAll('[data-rm]').forEach(b=>b.onclick=async()=>{ if(!confirm('Удалить файл?'))return; const r=await api('/api/tasks/'+t.id,{method:'POST',body:JSON.stringify({remove_attach:b.dataset.rm})}); if(r.ok){ atts=atts.filter(a=>a.key!==b.dataset.rm); renderAtt(); if(onSaved)onSaved(); } else toast('Ошибка','i-x','#dc2626'); }); }
  renderAtt();
  bg.querySelector('#tmAttBtn').onclick=()=>attFile.click();
  attFile.onchange=async()=>{ const f=attFile.files[0]; if(!f)return; if(f.size>15*1024*1024){ toast('Файл больше 15 МБ','i-info'); attFile.value=''; return; } attHint.textContent='Загрузка…'; const r=await uploadTaskFile(t.id,f); attHint.textContent='до 15 МБ'; attFile.value=''; if(r.ok&&r.data.attachment){ atts=[...atts,r.data.attachment]; renderAtt(); toast('Файл загружен','i-check2'); if(onSaved)onSaved(); } else toast((r.data&&r.data.error)||'Не удалось загрузить','i-x','#dc2626'); };
  // Комментарии
  const cmsBox=bg.querySelector('#tmCms');
  function renderCms(){ cmsBox.innerHTML=cms.length?cms.map(cm=>`<div style="background:var(--bg2);border:1px solid var(--line);border-radius:9px;padding:8px 10px"><div class="muted2" style="font-size:11px;margin-bottom:3px">${esc(cm.author||'—')} · ${fmtWhen(cm.at)}</div><div style="font-size:13px;white-space:pre-wrap">${esc(cm.text)}</div></div>`).join(''):'<div class="muted2" style="font-size:12px">Комментариев нет</div>'; cmsBox.scrollTop=cmsBox.scrollHeight; }
  renderCms();
  const cmNew=bg.querySelector('#tmCmNew');
  bg.querySelector('#tmCmAdd').onclick=async()=>{ const v=cmNew.value.trim(); if(!v)return; const r=await api('/api/tasks/'+t.id,{method:'POST',body:JSON.stringify({add_comment:{text:v}})}); if(r.ok){ cms=[...cms,{text:v,author:(AUTH.user||{}).name||'—',at:Date.now()}]; cmNew.value=''; renderCms(); if(onSaved)onSaved(); } else toast('Ошибка','i-x','#dc2626'); };
  cmNew.addEventListener('keydown',e=>{ if(e.key==='Enter'){e.preventDefault();bg.querySelector('#tmCmAdd').click();} });
  bg.querySelector('#tmSave').onclick=async()=>{ const body={title:bg.querySelector('[data-tm=title]').value.trim(),type:bg.querySelector('[data-tm=type]').value,priority:bg.querySelector('[data-tm=prio]').value,due_at:bg.querySelector('[data-tm=due]').value,assignees:tmAsgW.get(),note:bg.querySelector('[data-tm=note]').value.trim(),labels:lbls,checklist:cl}; const r=await api('/api/tasks/'+t.id,{method:'POST',body:JSON.stringify(body)}); if(!r.ok){toast('Ошибка','i-x','#dc2626');return;} closeModal(); toast('Сохранено','i-check2'); onSaved&&onSaved(); };
  bg.querySelector('#tmDel').onclick=async()=>{ if(!confirm('Удалить задачу?'))return; const r=await api('/api/tasks/'+t.id,{method:'DELETE'}); if(r.ok){closeModal();toast('Удалено','i-check2');onSaved&&onSaved();} else toast('Ошибка','i-x','#dc2626'); };
}

// ---------- SUBS ----------
PAGES.subs=(c)=>{
  const tbar=el(`<div class="toolbar">
    <div class="seg" data-sb="filter"><button class="on" data-s="active">Активные</button><button data-s="all">Все</button><button data-s="paused">На паузе</button></div>
    <div class="spacer"></div><span class="ph-sub" data-sb="cnt"></span>
    <button class="btn primary" id="newSubBtn">${ic('i-plus','sm')} Подписка</button></div>`);
  const cards=el(`<div class="cards-row section-gap"></div>`);
  const grid=el(`<div class="grid-3 section-gap"><div class="muted2" style="padding:14px">Загрузка…</div></div>`);
  c.appendChild(tbar); c.appendChild(cards); c.appendChild(grid);
  c.appendChild(el(`<div class="note section-gap">${ic('i-info','sm')} Подписки — авто-напоминание о следующем заказе набора. «Доставлено» сдвигает дату на период вперёд. Клиента можно привязать из 1С.</div>`));
  const cnt=tbar.querySelector('[data-sb=cnt]'), seg=tbar.querySelector('[data-sb=filter]');
  let status='active';
  seg.querySelectorAll('button').forEach(b=>b.onclick=()=>{ seg.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); status=b.dataset.s; load(); });
  tbar.querySelector('#newSubBtn').onclick=()=>newSubLive(load);
  const soon=(d)=>d&&d<=new Date(Date.now()+14*864e5).toISOString().slice(0,10);
  function card(s){
    const active=s.status==='active';
    const co=el(`<div class="list-card">
      <div class="row"><div class="k-ic" style="width:38px;height:38px;border-radius:11px;background:#7c3aed22;color:#c4b5fd;display:grid;place-items:center">${ic('i-repeat')}</div>
        <div style="min-width:0"><div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(s.client_name||'—')}</div><div class="muted" style="font-size:12px">${esc(s.product||'—')}</div></div>
        <span class="tag ${active?'green':'amber'}" style="margin-left:auto">${active?'активна':'пауза'}</span></div>
      <div class="grid-3 section-gap" style="gap:10px">
        <div><div class="muted" style="font-size:11px">Период</div><div style="font-weight:600">${s.interval_months||1} мес</div></div>
        <div><div class="muted" style="font-size:11px">Цена</div><div style="font-weight:600">${money(s.amount||0)}</div></div>
        <div><div class="muted" style="font-size:11px">След. отгрузка</div><div style="font-weight:600${soon(s.next_at)&&active?';color:var(--amber)':''}">${s.next_at?esc(s.next_at):'—'}</div></div>
      </div>
      <div class="row section-gap" style="gap:8px;padding-top:12px;border-top:1px solid var(--line);flex-wrap:wrap">
        ${active?`<button class="btn sm" data-act="deliver">${ic('i-check2','sm')} Доставлено</button>`:''}
        <button class="btn sm" data-act="toggle">${ic('i-pause','sm')} ${active?'Пауза':'Возобновить'}</button>
        <button class="btn sm" data-act="edit">${ic('i-edit','sm')} Изменить</button>
      </div></div>`);
    const db=co.querySelector('[data-act=deliver]'); if(db) db.onclick=async()=>{ const r=await api('/api/subs/'+s.id,{method:'POST',body:JSON.stringify({delivered:true})}); if(r.ok){toast('Отгружено · дата сдвинута на '+(s.interval_months||1)+' мес','i-repeat','#7c3aed');load();} else toast('Ошибка','i-x','#dc2626'); };
    co.querySelector('[data-act=toggle]').onclick=async()=>{ const r=await api('/api/subs/'+s.id,{method:'POST',body:JSON.stringify({status:active?'paused':'active'})}); if(r.ok){toast(active?'Подписка на паузе':'Подписка возобновлена','i-pause');load();} else toast('Ошибка','i-x','#dc2626'); };
    co.querySelector('[data-act=edit]').onclick=()=>subModalLive(s,load);
    return co;
  }
  async function load(){
    const r=await api('/api/subs?status='+status);
    if(!r.ok){ cnt.textContent='демо · нет связи'; cards.innerHTML=''; grid.innerHTML=''; (DB.subs||[]).forEach(s=>grid.appendChild(el(`<div class="list-card"><div class="row"><div style="font-weight:700">${esc(s.client)}</div><span class="tag ${s.status==='активна'?'green':'amber'}" style="margin-left:auto">${esc(s.status)}</span></div><div class="muted section-gap" style="font-size:12px">${esc(s.set)} · ${esc(s.period)} · ${money(s.price)} · след ${esc(s.next)}</div></div>`))); return; }
    const items=r.data.items||[], tt=r.data.totals||{};
    cnt.textContent=(tt.active||0)+' активных';
    cards.innerHTML=miniStat('i-repeat','#7c3aed','Активных подписок',(tt.active||0))+miniStat('i-money','#10b981','Сумма активных/период',money(tt.amount||0))+miniStat('i-bell','#d97706','Ближайшие · ≤14 дн',(tt.soon||0));
    grid.innerHTML=''; if(!items.length){ grid.innerHTML='<div class="muted2" style="padding:16px;font-size:13px">Подписок нет. Нажмите «Подписка».</div>'; return; }
    items.forEach(s=>grid.appendChild(card(s)));
  }
  load();
};
// Редактор состава набора: поиск товаров в каталоге 1С + мультивыбор + кол-во + авто-сумма
function makeItemsEditor(initial,onChange,opts){
  opts=opts||{};
  const PT=[['retail','Розничная'],['wholesale','Оптовая']]; // виды цен для продажи (закупочная — себестоимость, не для продажи)
  let ptype=(opts.priceType==='wholesale')?'wholesale':'retail';
  const items=(initial||[]).map(x=>({ref:x.ref||null,name:x.name||'',qty:x.qty||1,price:x.price||0,prices:x.prices||null,parent:x.parent||'',manual:!!x.manual}));
  const node=el(`<div>
    <div class="row" style="gap:7px;align-items:center;margin-bottom:7px;flex-wrap:wrap">
      <span class="muted2" style="font-size:12px">Тип цены:</span>
      <select data-ie="ptype" class="sel sm" style="width:auto">${PT.map(([k,n])=>`<option value="${k}" ${k===ptype?'selected':''}>${n}</option>`).join('')}</select>
      <span class="muted2" style="font-size:11px">— ставится новым позициям; цену можно поправить вручную</span>
    </div>
    <div style="position:relative">
      <div class="fld-in" style="width:100%">${ic('i-search','sm')}<input data-ie="q" placeholder="добавить товар из каталога 1С" autocomplete="off" style="width:100%"></div>
      <div data-ie="sug" class="panel" style="position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:40;display:none;max-height:220px;overflow:auto;box-shadow:var(--shadow-lg)"></div>
    </div>
    <div data-ie="list" style="margin-top:8px"></div>
    <div class="row" style="justify-content:space-between;padding:9px 2px 2px;border-top:1px solid var(--line);margin-top:6px"><span class="muted">Итого за отгрузку</span><b data-ie="total" style="font-size:15px"></b></div>
  </div>`);
  const q=node.querySelector('[data-ie=q]'),sug=node.querySelector('[data-ie=sug]'),list=node.querySelector('[data-ie=list]'),totalEl=node.querySelector('[data-ie=total]'),ptSel=node.querySelector('[data-ie=ptype]');
  const total=()=>items.reduce((a,x)=>a+(x.price||0)*(x.qty||1),0);
  const priceFor=(it)=>{ if(it.prices){ if(it.prices[ptype]!=null) return it.prices[ptype]; if(it.prices.retail!=null) return it.prices.retail; } return it.price||0; };
  function renderList(){
    list.innerHTML = items.length ? items.map((x,i)=>`<div class="row" style="gap:8px;align-items:center;padding:7px 0;border-bottom:1px solid var(--line)">
      <div style="flex:1;min-width:0"><div style="font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(x.name||'—')}</div>
        <div class="row" style="gap:5px;align-items:center;margin-top:3px"><input data-price="${i}" type="number" min="0" value="${x.price||0}" style="width:92px;padding:3px 6px;font-size:12px" title="Цена за единицу — можно изменить"><span class="muted2" style="font-size:11px">× ${x.qty}${x.manual?' · вручную':''}</span></div></div>
      <button class="btn sm" data-q="-" data-i="${i}">−</button><b style="min-width:20px;text-align:center">${x.qty}</b><button class="btn sm" data-q="+" data-i="${i}">+</button>
      <button class="btn sm" data-rm="${i}" title="Убрать">${ic('i-x','sm')}</button></div>`).join('') : '<div class="muted2" style="font-size:12px;padding:6px 2px">Товары не добавлены — найдите выше</div>';
    list.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;items[i].qty=Math.max(1,(items[i].qty||1)+(b.dataset.q==='+'?1:-1));renderList();});
    list.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{items.splice(+b.dataset.rm,1);renderList();});
    list.querySelectorAll('[data-price]').forEach(inp=>inp.onchange=()=>{const i=+inp.dataset.price;items[i].price=Math.max(0,Number(inp.value)||0);items[i].manual=true;renderList();});
    totalEl.textContent=money(total());
    if(onChange)onChange();
  }
  ptSel.onchange=()=>{ ptype=ptSel.value; items.forEach(it=>{ if(!it.manual) it.price=priceFor(it); }); renderList(); }; // сменили тип — переоценили неручные позиции
  let qt=null;
  q.addEventListener('input',()=>{clearTimeout(qt);const v=q.value.trim();if(v.length<2){sug.style.display='none';return;}
    qt=setTimeout(async()=>{const r=await api('/api/1c/products?limit=8&q='+encodeURIComponent(v));if(!r.ok||!(r.data.items||[]).length){sug.style.display='none';return;}
      const found=r.data.items;
      sug.innerHTML=found.map((p,idx)=>`<div class="doc-row" data-idx="${idx}"><div><div class="dt">${esc(p.name||'—')}</div><div class="ds">${esc(p.code||'')} · ${p.price!=null?money(p.price):'без цены'}</div></div></div>`).join('');
      sug.style.display='block';
      sug.querySelectorAll('[data-idx]').forEach(it=>it.onclick=()=>{const p=found[+it.dataset.idx];const ex=items.find(x=>x.ref===p.ref_key);if(ex){ex.qty++;}else{const np={ref:p.ref_key,name:p.name||'',qty:1,prices:p.prices||{retail:p.price},parent:p.parent_key||'',manual:false};np.price=priceFor(np);items.push(np);}q.value='';sug.style.display='none';renderList();});},300);});
  renderList();
  return {node,getItems:()=>{ list.querySelectorAll('[data-price]').forEach(inp=>{ const i=+inp.dataset.price; if(items[i]) items[i].price=Math.max(0,Number(inp.value)||0); }); return items.map(x=>({ref:x.ref,name:x.name,qty:x.qty,price:x.price,parent:x.parent})); },total};
}
function newSubLive(onSaved){
  const ed=makeItemsEditor([]);
  const bg=openModal(`<div class="modal-h"><div><h3>Новая подписка</h3></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="fld"><label>Клиент *</label><div style="position:relative"><div class="fld-in" style="width:100%">${ic('i-search','sm')}<input data-ns="client" placeholder="поиск в 1С или ввод вручную" autocomplete="off" style="width:100%"></div><div id="nsSug" class="panel" style="position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:40;display:none;max-height:200px;overflow:auto;box-shadow:var(--shadow-lg)"></div></div></div>
    <div class="fld-row"><div class="fld"><label>Телефон</label><input data-ns="phone"></div><div class="fld"><label>Ответственный</label><input data-ns="mgr" value="${esc((AUTH.user||{}).name||'')}"></div></div>
    <div class="fld"><label>Состав набора (товары из 1С)</label><div id="nsItems"></div></div>
    <div class="fld-row"><div class="fld"><label>Период</label><select data-ns="interval"><option value="1">1 мес</option><option value="2">2 мес</option><option value="3" selected>3 мес</option><option value="6">6 мес</option><option value="12">12 мес</option></select></div><div class="fld"><label>След. отгрузка</label><input type="date" data-ns="next"></div></div>
  </div>
  <div class="modal-f"><button class="btn" onclick="closeModal()">Отмена</button><button class="btn primary" id="nsSave">Создать</button></div>`);
  bg.querySelector('#nsItems').appendChild(ed.node);
  const q=bg.querySelector('[data-ns=client]'), sug=bg.querySelector('#nsSug'); let ref=null,qt=null;
  q.addEventListener('input',()=>{ ref=null; clearTimeout(qt); const v=q.value.trim(); if(v.length<2){sug.style.display='none';return;}
    qt=setTimeout(async()=>{ const r=await api('/api/1c/contractors?limit=6&q='+encodeURIComponent(v)); if(!r.ok||!(r.data.items||[]).length){sug.style.display='none';return;}
      sug.innerHTML=r.data.items.map(x=>`<div class="doc-row" data-ref="${esc(x.ref_key)}" data-name="${esc(x.name||'')}" data-phone="${esc(x.phone||'')}"><div><div class="dt">${esc(x.name||'—')}</div><div class="ds">${esc(x.code||'')} · ${esc(x.phone||'')}</div></div></div>`).join(''); sug.style.display='block';
      sug.querySelectorAll('[data-ref]').forEach(it=>it.onclick=()=>{ref=it.dataset.ref;q.value=it.dataset.name;bg.querySelector('[data-ns=phone]').value=it.dataset.phone;sug.style.display='none';}); },300); });
  bg.querySelector('#nsSave').onclick=async()=>{ const name=q.value.trim(); if(!name){toast('Укажите клиента','i-info');return;}
    const body={client_ref:ref,client_name:name,phone:bg.querySelector('[data-ns=phone]').value.trim(),items:ed.getItems(),interval_months:bg.querySelector('[data-ns=interval]').value,next_at:bg.querySelector('[data-ns=next]').value,mgr:bg.querySelector('[data-ns=mgr]').value.trim()};
    const r=await api('/api/subs',{method:'POST',body:JSON.stringify(body)}); if(!r.ok){toast('Не удалось создать','i-x','#dc2626');return;} closeModal(); toast('Подписка создана','i-repeat','#7c3aed'); onSaved&&onSaved(); };
}
function subModalLive(s,onSaved){
  let init=[]; try{ init=JSON.parse(s.items||'[]'); }catch(e){}
  const ed=makeItemsEditor(init);
  const bg=openModal(`<div class="modal-h"><div><h3>Подписка</h3><div class="mh-sub">${esc(s.client_name||'')}</div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="fld"><label>Состав набора (товары из 1С)</label><div id="smItems"></div></div>
    <div class="fld-row"><div class="fld"><label>Период</label><select data-sm="interval">${[1,2,3,6,12].map(n=>`<option value="${n}" ${n===s.interval_months?'selected':''}>${n} мес</option>`).join('')}</select></div><div class="fld"><label>След. отгрузка</label><input type="date" data-sm="next" value="${esc(s.next_at||'')}"></div></div>
    <div class="fld-row"><div class="fld"><label>Телефон</label><input data-sm="phone" value="${esc(s.phone||'')}"></div><div class="fld"><label>Ответственный</label><input data-sm="mgr" value="${esc(s.mgr||'')}"></div></div>
    <div class="fld"><label>Комментарий</label><input data-sm="note" value="${esc(s.note||'')}"></div>
    ${!init.length&&s.product?`<div class="note section-gap">${ic('i-info','sm')} Старый набор: ${esc(s.product)}. Добавьте товары из 1С, чтобы цена считалась автоматически.</div>`:''}
  </div>
  <div class="modal-f"><button class="btn" id="smDel" style="color:var(--red)">${ic('i-x','sm')} Удалить</button><button class="btn" onclick="closeModal()">Отмена</button><button class="btn primary" id="smSave">Сохранить</button></div>`);
  bg.querySelector('#smItems').appendChild(ed.node);
  bg.querySelector('#smSave').onclick=async()=>{ const body={items:ed.getItems(),interval_months:bg.querySelector('[data-sm=interval]').value,next_at:bg.querySelector('[data-sm=next]').value,phone:bg.querySelector('[data-sm=phone]').value.trim(),mgr:bg.querySelector('[data-sm=mgr]').value.trim(),note:bg.querySelector('[data-sm=note]').value.trim()}; const r=await api('/api/subs/'+s.id,{method:'POST',body:JSON.stringify(body)}); if(!r.ok){toast('Ошибка','i-x','#dc2626');return;} closeModal(); toast('Сохранено','i-check2'); onSaved&&onSaved(); };
  bg.querySelector('#smDel').onclick=async()=>{ if(!confirm('Удалить подписку?'))return; const r=await api('/api/subs/'+s.id,{method:'DELETE'}); if(r.ok){closeModal();toast('Удалено','i-check2');onSaved&&onSaved();} else toast('Ошибка','i-x','#dc2626'); };
}

// ---------- TRIGGERS ----------
// Подстановка переменных в шаблон (зеркало серверной fillTemplate)
function fillTpl(text,vars){ vars=vars||{}; return String(text||'').replace(/\{(имя|точка|сумма|дней)\}/g,(m,k)=>(vars[k]!=null&&vars[k]!=='')?String(vars[k]):''); }
// Кэш шаблонов на сессию (чтобы не дёргать API на каждый чат)
async function waTplCached(force){ if(!force && window.__waTplCache) return window.__waTplCache; const r=await api('/api/wa/templates'); window.__waTplCache=(r&&r.ok&&r.data&&r.data.templates)||{}; return window.__waTplCache; }
// Всплывающее меню выбора шаблона у кнопки (в композере чата). onPick(filledText).
async function pickTemplate(btn, vars, onPick){
  const tpls=await waTplCached(); const keys=Object.keys(tpls);
  document.querySelectorAll('.tpl-menu').forEach(m=>m.remove());
  const editRow=`<button class="tpl-item tpl-edit" style="display:block;width:100%;text-align:left;padding:9px 10px;border-radius:8px;color:var(--accent2);font-weight:600;border-top:1px solid var(--line);margin-top:5px">${ic('i-plus','sm')} Добавить / редактировать шаблоны</button>`;
  const listHtml = keys.length
    ? `<div class="muted2" style="font-size:10px;text-transform:uppercase;letter-spacing:.5px;padding:5px 8px 6px">Вставить шаблон</div>`
      + keys.map(k=>`<button class="tpl-item" data-k="${esc(k)}" style="display:block;width:100%;text-align:left;padding:8px 10px;border-radius:8px;color:var(--txt)"><b style="font-size:12.5px">${esc(tplLabel(k,tpls[k]))}</b><div class="muted2" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc((fillTpl((tpls[k]||{}).text,vars)||'').slice(0,80))}</div></button>`).join('')
    : `<div class="muted2" style="font-size:12px;padding:9px 10px">Быстрых сообщений пока нет — создайте первое ↓</div>`;
  const menu=el(`<div class="tpl-menu" style="position:fixed;z-index:200;background:var(--panel);border:1px solid var(--line);border-radius:12px;box-shadow:var(--shadow-lg);max-height:280px;overflow:auto;width:320px;max-width:88vw;padding:6px">${listHtml}${editRow}</div>`);
  document.body.appendChild(menu);
  const rect=btn.getBoundingClientRect();
  let top=rect.top-menu.offsetHeight-6; if(top<8) top=rect.bottom+6;
  let left=rect.right-menu.offsetWidth; if(left<8) left=8;
  menu.style.top=top+'px'; menu.style.left=left+'px';
  menu.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{ onPick(fillTpl((tpls[b.dataset.k]||{}).text,vars)); menu.remove(); });
  const eb=menu.querySelector('.tpl-edit'); if(eb) eb.onclick=()=>{ menu.remove(); waTemplatesModal(); };
  setTimeout(()=>{ const close=(e)=>{ if(!menu.contains(e.target)&&e.target!==btn){ menu.remove(); document.removeEventListener('mousedown',close); } }; document.addEventListener('mousedown',close); },10);
}
const TPL_LBL={birthday:'🎂 День рождения',lapsed:'⏳ Давно не покупали',repeat:'🔁 Повтор покупки',order_ready:'📦 Заказ собран',order_shipped:'🚚 Заказ отправлен'};
const tplLabel=(k,t)=>TPL_LBL[k]||(t&&t.name)||k;
// Модалка: отправить сообщение клиенту в WhatsApp (шаблон подставлен, менеджер проверяет)
function waSendModal(opts){
  // opts: { phone, name, text, channels, connected, store_key, trigger, templates, vars }
  const chans=opts.channels||[]; const connected=opts.connected!==false; const phone=(opts.phone||'').trim();
  const tpls=opts.templates||{}; const tkeys=Object.keys(tpls); const vars=opts.vars||{};
  let cur=(chans[0]&&chans[0].id)||null;
  if(opts.store_key){ const sc=chans.find(c=>c.store_key===opts.store_key); if(sc)cur=sc.id; }
  const fromSel = chans.length?`<div class="fld"><label>Отправитель (номер WhatsApp)</label><select data-ws="ch">${chans.map(c=>`<option value="${esc(c.id)}" ${c.id===cur?'selected':''}>${esc(c.name||'WhatsApp')}${c.phone?(' · +'+esc(c.phone)):''}</option>`).join('')}</select></div>`:'';
  const tplSel = tkeys.length?`<div class="fld"><label>Вставить шаблон</label><select data-ws="tpl"><option value="">— выбрать шаблон —</option>${tkeys.map(k=>`<option value="${esc(k)}">${esc(tplLabel(k,tpls[k]))}</option>`).join('')}</select></div>`:'';
  const bg=openModal(`<div class="modal-h"><div><h3>Сообщение клиенту</h3><div class="mh-sub">${esc(opts.name||phone||'—')}${phone?(' · '+esc(phone)):''}</div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    ${!connected?`<div class="note amber">${ic('i-info','sm')} WhatsApp не подключён — добавьте номер в «Интеграции».</div>`:''}
    ${!phone?`<div class="note amber">${ic('i-info','sm')} У клиента нет телефона — отправить нельзя.</div>`:''}
    ${tplSel}
    <div class="fld"><label>Текст сообщения <span class="muted2">(можно отредактировать перед отправкой)</span></label><textarea data-ws="text" rows="5" style="width:100%;resize:vertical">${esc(opts.text||'')}</textarea></div>
    ${fromSel}
    <div class="muted2" style="font-size:11px">Клиент получит сообщение в WhatsApp с выбранного номера.</div>
  </div>
  <div class="modal-f"><button class="btn" onclick="closeModal()">Отмена</button><button class="btn primary" id="wsSend" ${(!connected||!phone)?'disabled':''}>${ic('i-send','sm')} Отправить</button></div>`);
  const tsel=bg.querySelector('[data-ws=tpl]'); if(tsel) tsel.onchange=()=>{ const k=tsel.value; if(!k)return; bg.querySelector('[data-ws=text]').value=fillTpl((tpls[k]||{}).text||'',vars); };
  const btn=bg.querySelector('#wsSend'); if(btn) btn.onclick=async()=>{
    const text=(bg.querySelector('[data-ws=text]').value||'').trim(); if(!text){toast('Пустое сообщение','i-info','#d97706');return;}
    const chSel=bg.querySelector('[data-ws=ch]'); const channel_id=chSel?chSel.value:null;
    btn.disabled=true; btn.textContent='Отправка…';
    const r=await api('/api/wa/send',{method:'POST',body:JSON.stringify({phone,text,channel_id,name:opts.name||'',trigger:opts.trigger||null})});
    btn.disabled=false; btn.innerHTML=ic('i-send','sm')+' Отправить';
    if(!r.ok){ toast((r.data&&r.data.error)||'Не удалось отправить','i-x','#dc2626'); return; }
    closeModal(); const w=r.data&&r.data.whatsapp; toast(w&&w.sent?'Отправлено в WhatsApp':'Записано (доставка при подключённом WhatsApp)','i-send','var(--wa)'); opts.onSent&&opts.onSent();
  };
}
// Редактор шаблонов сообщений (5 базовых + свои)
async function waTemplatesModal(){
  const r=await api('/api/wa/templates'); if(!r.ok){toast('Не удалось загрузить','i-x','#dc2626');return;}
  const tpl=r.data.templates||{};
  const DEF=['birthday','lapsed','repeat','order_ready','order_shipped'];
  let rows=[];
  DEF.forEach(k=>{ rows.push({key:k,name:TPL_LBL[k],text:(tpl[k]||{}).text||'',custom:false}); });
  Object.keys(tpl).forEach(k=>{ if(!DEF.includes(k)) rows.push({key:k,name:(tpl[k]||{}).name||k,text:(tpl[k]||{}).text||'',custom:true}); });
  const bg=openModal(`<div class="modal-h"><div><h3>Шаблоны сообщений</h3><div class="mh-sub">базовые + свои</div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="note blue" style="display:block;line-height:1.6">${ic('i-info','sm')} <b>Переменные</b> подставляются сами:
      <div style="margin-top:7px;display:flex;flex-wrap:wrap;gap:5px 18px;font-size:12.5px">
        <span><b style="color:var(--accent2)">{имя}</b> — имя клиента</span>
        <span><b style="color:var(--accent2)">{точка}</b> — магазин</span>
        <span><b style="color:var(--accent2)">{сумма}</b> — сумма покупок</span>
        <span><b style="color:var(--accent2)">{дней}</b> — дней с покупки</span>
      </div>
    </div>
    <div id="tplBody"></div>
    <button class="btn" id="tplAdd" style="margin-top:10px">${ic('i-plus','sm')} Добавить свой шаблон</button>
  </div>
  <div class="modal-f"><button class="btn" onclick="closeModal()">Отмена</button><button class="btn primary" id="tplSave">${ic('i-check2','sm')} Сохранить</button></div>`);
  const body=bg.querySelector('#tplBody');
  function syncFromDom(){ body.querySelectorAll('[data-row]').forEach(div=>{ const i=+div.dataset.row; if(!rows[i])return; const t=div.querySelector('[data-f=text]'), n=div.querySelector('[data-f=name]'); if(t)rows[i].text=t.value; if(n)rows[i].name=n.value; }); }
  function render(){
    body.innerHTML=rows.map((row,i)=>`<div class="fld section-gap" data-row="${i}">
      ${row.custom
        ? `<div class="row" style="gap:6px;align-items:center"><input data-f="name" value="${esc(row.name||'')}" placeholder="Название шаблона (для себя)" style="flex:1;font-weight:600"><button type="button" class="btn sm" data-del="${i}" title="Удалить шаблон" style="flex:none;color:var(--red)">${ic('i-x','sm')}</button></div>`
        : `<label>${esc(row.name)}</label>`}
      <textarea data-f="text" rows="3" placeholder="Текст сообщения…" style="width:100%;resize:vertical;margin-top:${row.custom?'6px':'0'}">${esc(row.text||'')}</textarea>
    </div>`).join('');
    body.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{ syncFromDom(); rows.splice(+b.dataset.del,1); render(); });
  }
  render();
  bg.querySelector('#tplAdd').onclick=()=>{ syncFromDom(); rows.push({key:'c_'+Math.random().toString(36).slice(2,9),name:'',text:'',custom:true}); render(); setTimeout(()=>{ const last=body.querySelector('[data-row="'+(rows.length-1)+'"] [data-f=name]'); if(last)last.focus(); },20); };
  bg.querySelector('#tplSave').onclick=async()=>{
    syncFromDom();
    const out={};
    for(const row of rows){ if(row.custom && !(row.name||'').trim() && !(row.text||'').trim()) continue; out[row.key]={name:row.custom?((row.name||'').trim()||'Шаблон'):row.name, text:row.text||''}; }
    const rr=await api('/api/wa/templates',{method:'POST',body:JSON.stringify({templates:out})});
    if(!rr.ok){ toast(rr.status===403?'Недостаточно прав для изменения шаблонов':'Ошибка','i-x','#dc2626'); return; }
    window.__waTplCache=null; closeModal(); toast('Шаблоны сохранены','i-check2');
  };
}
PAGES.triggers=(c)=>{
  const tbar=el(`<div class="toolbar">
    <div class="seg" data-tg="tab"><button class="on" data-t="birthdays">🎂 Дни рождения</button><button data-t="lapsed">⏳ Давно не покупали</button><button data-t="repeat">🔁 Повтор покупки</button></div>
    <div class="spacer"></div><span class="ph-sub" data-tg="cnt"></span>
    <button class="btn sm" id="tgTpl">${ic('i-doc','sm')} Шаблоны</button>
  </div>`);
  const panel=el(`<div class="panel section-gap"><div class="muted2" style="padding:16px">Загрузка…</div></div>`);
  c.appendChild(tbar); c.appendChild(panel);
  c.appendChild(el(`<div class="note blue section-gap">${ic('i-info','sm')} Триггеры — списки клиентов из 1С под действие: «🎂» ближайшие ДР, «⏳» не покупали 60+ дней, «🔁» пора повторить покупку. «Написать» — отправить клиенту сообщение по шаблону (можно отредактировать). «Задача» — напоминание менеджеру. Шаблоны настраиваются кнопкой «Шаблоны».</div>`));
  let data=null, tab='birthdays', TPL={}, CHANS=[], waConn=false;
  const seg=tbar.querySelector('[data-tg=tab]'), cnt=tbar.querySelector('[data-tg=cnt]');
  function render(){
    const sgm=(data&&data[tab])||{items:[]}, items=sgm.items||[];
    cnt.textContent=items.length+' клиентов';
    if(!items.length){ panel.innerHTML=`<div class="muted2" style="padding:28px;text-align:center">Нет клиентов в этом сегменте</div>`; return; }
    const dateCol=tab==='birthdays'?'День рождения':'Последняя покупка';
    const rows=items.map(x=>{
      const phone=(x.phone||'').trim();
      const phoneCell=phone?`<a href="tel:${esc(phone)}" style="color:var(--accent2)">${esc(phone)}</a>`:'<span class="muted2">—</span>';
      let info,sub;
      if(tab==='birthdays'){ info=esc(x.next_bday||''); sub=x.days_until<=0?'сегодня! 🎉':x.days_until===1?'завтра':('через '+x.days_until+' дн'); }
      else { info=esc(x.last_buy||''); sub=(x.days_since||0)+' дн назад'+(x.total?(' · '+money(x.total)):''); }
      return `<tr>
        <td style="font-weight:600">${esc(x.name||'—')}</td>
        <td>${phoneCell}</td>
        <td>${info}<div class="muted2" style="font-size:11px">${sub}</div></td>
        <td class="num" style="white-space:nowrap">${phone?`<button class="btn sm" data-msg="${esc(x.ref_key)}">${ic('i-chat','sm')} Написать</button> `:''}<button class="btn sm" data-task="${esc(x.ref_key)}">${ic('i-plus','sm')} Задача</button></td>
      </tr>`;
    }).join('');
    panel.innerHTML=`<table class="tbl"><thead><tr><th>Клиент</th><th>Телефон</th><th>${dateCol}</th><th class="num"></th></tr></thead><tbody>${rows}</tbody></table>`;
    panel.querySelectorAll('[data-task]').forEach(b=>b.onclick=async()=>{
      const x=items.find(i=>i.ref_key===b.dataset.task); if(!x)return;
      const title=tab==='birthdays'?('Поздравить с ДР — '+(x.name||'')):tab==='lapsed'?('Реактивация — '+(x.name||'')):('Напомнить о покупке — '+(x.name||''));
      b.disabled=true;
      const r=await api('/api/tasks',{method:'POST',body:JSON.stringify({title,type:'звонок',client_ref:x.ref_key,client_name:x.name||'',assignee:(AUTH.user||{}).name||''})});
      if(r.ok){ toast('Задача создана','i-check2'); b.outerHTML='<span class="tag green">✓ задача</span>'; }
      else { toast((r.data&&r.data.error)||'Ошибка','i-x','#dc2626'); b.disabled=false; }
    });
    panel.querySelectorAll('[data-msg]').forEach(b=>b.onclick=()=>{
      const x=items.find(i=>i.ref_key===b.dataset.msg); if(!x)return;
      const kind=tab==='birthdays'?'birthday':tab;
      const vars={'имя':x.name||'','дней':(tab==='birthdays'?x.days_until:x.days_since)||'','сумма':x.total?money(x.total):'','точка':''};
      waSendModal({phone:x.phone,name:x.name,text:fillTpl((TPL[kind]||{}).text||'',vars),channels:CHANS,connected:waConn,trigger:kind,templates:TPL,vars});
    });
  }
  seg.querySelectorAll('button').forEach(b=>b.onclick=()=>{ seg.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); tab=b.dataset.t; render(); });
  tbar.querySelector('#tgTpl').onclick=()=>waTemplatesModal();
  (async()=>{
    const r=await api('/api/triggers');
    if(!r.ok){ panel.innerHTML=`<div class="note">${ic('i-info','sm')} Триггеры в демо-режиме (нет доступа к 1С).</div>`; cnt.textContent=''; return; }
    data=r.data;
    const tr=await api('/api/wa/templates'); if(tr.ok){ TPL=tr.data.templates||{}; CHANS=tr.data.channels||[]; waConn=!!tr.data.connected; }
    seg.querySelector('[data-t=birthdays]').textContent='🎂 ДР · '+(data.birthdays.count||0);
    seg.querySelector('[data-t=lapsed]').textContent='⏳ Не покупали · '+(data.lapsed.count||0);
    seg.querySelector('[data-t=repeat]').textContent='🔁 Повтор · '+(data.repeat.count||0);
    render();
  })();
};

// ---------- AI ----------
PAGES.ai=(c)=>{
  c.appendChild(el(`<div class="panel"><div class="panel-h"><div class="k-ic" style="width:40px;height:40px;border-radius:11px;background:var(--blue-soft);color:#93c5fd;display:grid;place-items:center">${ic('i-bot')}</div>
    <div><h3>AI-агент на WhatsApp</h3><span class="ph-sub">ночные консультации без живого менеджера · режим обкатки</span></div>
    <div class="spacer"></div><div class="toggle on" id="aiToggle"></div></div>
    <div class="panel-b"><div class="cards-row">
      ${miniStat('i-chat','#2563eb','Диалогов за ночь','24')}
      ${miniStat('i-check2','#10b981','Закрыто без эскалации','17')}
      ${miniStat('i-users','#d97706','Эскалаций утром','7')}
      ${miniStat('i-money','#7c3aed','Стоимость токенов','$3.20')}
    </div></div></div>`));
  $('#aiToggle').onclick=function(){this.classList.toggle('on');toast('AI-агент '+(this.classList.contains('on')?'включён':'выключен по кнопке'),'i-bot','#2563eb');};
  c.appendChild(el(`<div class="grid-2 section-gap">
    <div class="panel"><div class="panel-h"><h3>Сценарии</h3></div><div class="panel-b">
      <div class="timeline">
        ${tl('#2563eb','i-chat','Приветствие, сбор контактов (ФИО, город, интерес)','шаг 1')}
        ${tl('#10b981','i-info','Ответы на FAQ по обученной базе (наличие, цена, доставка)','шаг 2')}
        ${tl('#7c3aed','i-box','Подбор товара по запросу из каталога 1С','шаг 3')}
        ${tl('#d97706','i-users','Эскалация на консультанта утром — карточка ждёт в CRM','шаг 4')}
      </div></div></div>
    <div class="panel"><div class="panel-h"><h3>Обучение и обкатка</h3></div><div class="panel-b">
      <div class="ctx-row"><span>Источник: история переписок</span><b>загружено</b></div>
      <div class="ctx-row"><span>Скрипты заказчика</span><b>3 файла</b></div>
      <div class="ctx-row"><span>Каталог 1С</span><b>синхронизирован</b></div>
      <div class="ctx-row"><span>Логирование диалогов</span><b>100%</b></div>
      <div class="ctx-row"><span>Период обкатки</span><b>2–4 недели</b></div>
      <div class="note blue section-gap">${ic('i-info','sm')} Решение оставлять агента или нет принимается после обкатки на тестовой группе. 100% покрытие диалогов — для ручной проверки.</div>
    </div></div>
  </div>`));
  const log=el(`<div class="panel section-gap"><div class="panel-h"><h3>Лог ночных диалогов</h3><span class="ph-sub">100% логируется</span></div>
    <table class="tbl"><thead><tr><th>Время</th><th>Клиент</th><th>Запрос</th><th>Ответ AI</th><th>Эскалация</th></tr></thead><tbody>
    ${DB.aiLog.map(l=>`<tr class="clickable"><td>${l.time}</td><td>${l.client}</td><td class="muted">${l.q}</td><td class="muted">${l.a}</td><td>${l.esc?'<span class="tag amber">утром</span>':'<span class="tag green">закрыто</span>'}</td></tr>`).join('')}
    </tbody></table></div>`);
  log.querySelectorAll('tr.clickable').forEach(tr=>tr.onclick=()=>toast('Полная переписка с AI открыта для проверки','i-eye','#2563eb'));
  c.appendChild(log);
};

// ---------- KPI ----------
function isoDaysAgo(n){ const d=new Date(); d.setDate(d.getDate()-n); return d.toISOString().slice(0,10); }
PAGES.kpi=async(c)=>{ if(noRevAccess()){ noRevBlock(c); return; }
  const khStores=await fetchStores();
  const tbar=el(`<div class="toolbar">
    <div class="seg" data-kh="range">
      <button data-d="7">7 дней</button>
      <button class="on" data-d="30">30 дней</button>
      <button data-d="90">90 дней</button>
    </div>
    <div class="fld-in">${ic('i-clock','sm')}<input type="date" data-kh="from" title="С даты"></div>
    <div class="fld-in">${ic('i-clock','sm')}<input type="date" data-kh="to" title="По дату"></div>
    <button class="btn sm" data-kh="apply">Показать</button>
    ${storeSelectHtml(khStores,'','class="sel" data-kh="store" title="Точка"','Все точки')}
  </div>`);
  const cards=el(`<div class="cards-row section-gap"></div>`);
  const panel=el(`<div class="panel section-gap"><table class="tbl"><thead><tr><th style="width:38px">#</th><th>Продавец</th><th class="num">Выручка</th><th class="num">Прибыль</th><th class="num">Маржа</th><th class="num">Чеки</th><th class="num">Ср. чек</th><th class="num">Доля</th></tr></thead><tbody><tr><td colspan="8" class="muted2" style="padding:16px">Загрузка…</td></tr></tbody></table></div>`);
  c.appendChild(tbar); c.appendChild(cards); c.appendChild(panel);
  c.appendChild(el(`<div class="note blue section-gap">${ic('i-info','sm')} KPI из реальных продаж 1С по ответственному (продавцу) за период. «Чеки» — число документов продаж, «Ср. чек» — выручка ÷ чеки, «Маржа» — прибыль ÷ выручка. Планы/бонусы добавим по формуле заказчика.</div>`));
  const seg=tbar.querySelector('[data-kh=range]'), fromI=tbar.querySelector('[data-kh=from]'), toI=tbar.querySelector('[data-kh=to]'), applyB=tbar.querySelector('[data-kh=apply]');
  let curF=isoDaysAgo(29), curT=isoDaysAgo(0);
  const go=(f,t)=>{ curF=f; curT=t; loadKpi(cards,panel,f,t,tbar.querySelector('[data-kh=store]').value); };
  seg.querySelectorAll('button').forEach(b=>b.onclick=()=>{ seg.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); fromI.value='';toI.value=''; go(isoDaysAgo(+b.dataset.d-1),isoDaysAgo(0)); });
  applyB.onclick=()=>{ if(fromI.value&&toI.value){ seg.querySelectorAll('button').forEach(x=>x.classList.remove('on')); go(fromI.value,toI.value); } else toast('Укажите обе даты','i-info'); };
  tbar.querySelector('[data-kh=store]').onchange=()=>go(curF,curT);
  go(isoDaysAgo(29),isoDaysAgo(0));
};
async function loadKpi(cards,panel,from,to,store){
  const tb=panel.querySelector('tbody');
  cards.innerHTML=''; tb.innerHTML=`<tr><td colspan="8" class="muted2" style="padding:16px">Загрузка…</td></tr>`;
  const r=await api('/api/1c/sales/summary?from='+from+'&to='+to+(store?('&store='+encodeURIComponent(store)):''));
  if(!r.ok){
    cards.innerHTML=miniStat('i-target','#7c3aed','KPI продавцов','демо');
    tb.innerHTML=(DB.sellers||[]).map((s,i)=>`<tr><td>${i+1}</td><td>${esc(s.name)}</td><td class="num">${money(s.fact)}</td><td class="num">—</td><td class="num">—</td><td class="num">—</td><td class="num">—</td><td class="num">—</td></tr>`).join('');
    return;
  }
  const t=r.data.totals||{}, sellers=(r.data.bySeller||[]).filter(s=>s.revenue>0);
  cards.innerHTML =
     dashKpi('i-money','#10b981','Выручка',money(t.revenue||0),sellers.length+' прод.',0)
    +dashKpi('i-chart','#2563eb','Прибыль · '+(t.margin||0)+'%',money(t.profit||0),'',0)
    +dashKpi('i-doc','#7c3aed','Чеки',(t.docs||0).toLocaleString('ru-RU'),'',0)
    +dashKpi('i-cart','#0891b2','Средний чек',money(t.avg||0),'',0);
  if(!sellers.length){ tb.innerHTML=`<tr><td colspan="8" class="muted2" style="padding:16px">Нет продаж за выбранный период</td></tr>`; return; }
  const maxRev=Math.max(...sellers.map(s=>s.revenue),1), totalRev=t.revenue||sellers.reduce((a,s)=>a+s.revenue,0)||1;
  tb.innerHTML=sellers.map((s,i)=>{
    const margin=s.revenue>0?Math.round(s.profit/s.revenue*100):0, avg=s.docs?Math.round(s.revenue/s.docs):0;
    const share=Math.round(s.revenue/totalRev*100), barW=Math.max(2,Math.round(s.revenue/maxRev*100));
    const rank=i===0?'🥇':i===1?'🥈':i===2?'🥉':(i+1);
    return `<tr>
      <td style="font-weight:700">${rank}</td>
      <td><div class="row" style="gap:9px"><span class="avatar-xs" style="width:30px;height:30px;font-size:11px;background:${avBg(s.name||'?')}">${initials(s.name||'?')}</span><span style="font-weight:600">${esc(s.name||'—')}</span></div></td>
      <td class="num"><div style="font-weight:700">${money(s.revenue)}</div><div style="height:4px;background:var(--line);border-radius:3px;margin-top:4px;overflow:hidden"><div style="height:100%;width:${barW}%;background:var(--accent2)"></div></div></td>
      <td class="num">${money(s.profit)}</td>
      <td class="num">${margin}%</td>
      <td class="num">${(s.docs||0).toLocaleString('ru-RU')}</td>
      <td class="num">${money(avg)}</td>
      <td class="num">${share}%</td>
    </tr>`;
  }).join('');
}

// ---------- приглашения сотрудников (owner/superadmin) ----------
function roleOptions(sel){
  return DB.roles.map(r=>`<option value="${r.id}"${r.id===sel?' selected':''}>${r.name}</option>`).join('');
}
async function copyText(t){ try{ await navigator.clipboard.writeText(t); toast('Ссылка скопирована','i-check2'); }
  catch(e){ toast('Скопируйте вручную: '+t,'i-info','#d97706'); } }

// Подтверждение инвайта в стиле CRM: отправлено в WhatsApp ✓ либо ручной режим со ссылкой.
function showInviteLinkBox(bg, inv, waLink, sent){
  bg.querySelector('.modal').innerHTML = `<div class="modal-h"><div><h3>${sent?'Приглашение отправлено':'Приглашение создано'}</h3>
    <div class="mh-sub">${sent?'Ссылка ушла сотруднику в WhatsApp ✓':'Авто-отправка не сработала — отправьте ссылку вручную'}</div></div>
    <button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="fld"><label>Ссылка-приглашение <span class="muted2">(сотрудник откроет и сам задаст пароль)</span></label>
      <div style="background:var(--bg2);border:1px solid var(--line);border-radius:10px;padding:11px 13px;font-size:12px;word-break:break-all;font-family:ui-monospace,SFMono-Regular,Menlo,monospace">${esc(inv.link)}</div></div>
  </div>
  <div class="modal-f">
    ${sent?'':`<button class="btn" id="invOpenWa">${ic('i-phone','sm')} Открыть WhatsApp</button>`}
    <button class="btn" id="invCopy">Скопировать ссылку</button>
    <button class="btn primary" id="invClose" style="margin-left:auto">Готово</button></div>`;
  const ow=bg.querySelector('#invOpenWa'); if(ow) ow.onclick=()=>window.open(waLink,'_blank');
  bg.querySelector('#invCopy').onclick=()=>copyText(inv.link);
  bg.querySelector('#invClose').onclick=()=>closeModal();
}

function openInviteModal(onDone){
  const bg = openModal(`<div class="modal-h"><div><h3>Пригласить сотрудника</h3><div class="mh-sub">Сотрудник получит ссылку в WhatsApp и сам задаст пароль для входа.</div></div>
    <button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="fld"><label>Имя</label><input id="invName" placeholder="Имя Фамилия"></div>
    <div class="fld"><label>Телефон · WhatsApp <span class="muted2">(в межд. формате, только цифры)</span></label><input id="invPhone" inputmode="numeric" placeholder="996700123456"></div>
    <div class="fld"><label>Роль</label><select id="invRole" class="sel">${roleOptions('seller')}</select></div>
    <div class="fld"><label>Email <span class="muted2">(опц., для входа через Google)</span></label><input id="invEmail" type="email" placeholder="name@gmail.com"></div>
  </div>
  <div class="modal-f"><button class="btn" id="invCancel">Отмена</button><button class="btn primary" id="invSend">${ic('i-phone','sm')} Создать и отправить</button></div>`);
  bg.querySelector('#invCancel').onclick=()=>closeModal();
  (async()=>{ const rr=await api('/api/admin/roles'); if(rr.ok&&rr.data&&rr.data.roles){ const sel=bg.querySelector('#invRole'); if(sel) sel.innerHTML=rr.data.roles.filter(x=>x.id!=='superadmin').map(x=>`<option value="${esc(x.id)}" ${x.id==='seller'?'selected':''}>${esc(x.name)}</option>`).join(''); } })();
  bg.querySelector('#invSend').onclick=async ()=>{
    const name=bg.querySelector('#invName').value.trim();
    const phone=bg.querySelector('#invPhone').value.trim();
    const role=bg.querySelector('#invRole').value;
    const email=bg.querySelector('#invEmail').value.trim();
    if(!phone){ toast('Укажите телефон','i-info','#d97706'); return; }
    const b=bg.querySelector('#invSend'); b.disabled=true; b.textContent='Отправка…';
    const r=await api('/api/invites',{method:'POST',body:JSON.stringify({role,name,phone,email:email||undefined})});
    b.disabled=false;
    if(!r.ok){ toast((r.data&&r.data.error)||'Не удалось создать приглашение','i-info','#ef4444');
      b.innerHTML=ic('i-phone','sm')+' Создать и отправить'; return; }
    if(onDone) onDone();
    const wa=r.data.whatsapp;
    if(wa&&wa.sent) toast('Приглашение отправлено в WhatsApp ✓','i-check2');
    showInviteLinkBox(bg, r.data.invite, r.data.wa_link, !!(wa&&wa.sent));
  };
}

// Панель активных приглашений: грузит GET /api/invites, копирование ссылки, отзыв.
function invitesPanel(){
  const panel=el(`<div class="panel section-gap"><div class="panel-h"><h3>Приглашения</h3>
    <button class="btn sm" data-inv="add">${ic('i-plus','sm')} Пригласить сотрудника</button></div>
    <div data-inv="body" class="panel-b"><div class="muted2" style="font-size:13px">Загрузка…</div></div></div>`);
  const body=panel.querySelector('[data-inv=body]');
  panel.querySelector('[data-inv=add]').onclick=()=>openInviteModal(()=>load());
  async function load(){
    const r=await api('/api/invites');
    if(!r.ok){ body.innerHTML=`<div class="muted2" style="font-size:13px">${r.status===403?'Недостаточно прав':'Не удалось загрузить'}</div>`; return; }
    const items=r.data.items||[];
    if(!items.length){ body.innerHTML='<div class="muted2" style="font-size:13px">Активных приглашений нет. Нажмите «Пригласить сотрудника».</div>'; return; }
    const stMap={pending:['ожидает','amber'],used:['принято','green'],expired:['истекло','']};
    body.innerHTML=`<table class="tbl"><tbody>${items.map((it,i)=>{
      const st=stMap[it.status]||['—',''];
      return `<tr data-i="${i}"><td><div class="cell-name"><div><div>${esc(it.name||'—')}</div>
        <div class="muted2" style="font-size:11px">${esc(it.roleName||it.role)} · ${esc(it.phone||'')}</div></div></div></td>
        <td style="text-align:right;white-space:nowrap"><span class="tag ${st[1]}">${st[0]}</span>
        ${it.status==='pending'?`<button class="btn sm ghost" data-act="copy" data-i="${i}" style="margin-left:8px">копи</button>
          <button class="btn sm ghost" data-act="revoke" data-i="${i}">отозвать</button>`:''}</td></tr>`;
    }).join('')}</tbody></table>`;
    body.querySelectorAll('[data-act=copy]').forEach(b=>b.onclick=()=>copyText(items[+b.dataset.i].link));
    body.querySelectorAll('[data-act=revoke]').forEach(b=>b.onclick=async ()=>{
      const it=items[+b.dataset.i]; b.disabled=true;
      const r=await api('/api/invites/'+it.token,{method:'DELETE'});
      if(r.ok){ toast('Приглашение отозвано','i-logout','var(--muted)'); load(); }
      else toast('Не удалось отозвать','i-info','#ef4444');
    });
  }
  load();
  return panel;
}

// Живой список сотрудников: GET /api/admin/users (D1). Если нет прав/связи —
// откатываемся на демо-состав из DB.roles, чтобы раздел не выглядел пустым.
function userEditModal(u,onSaved){
  const bg=openModal(`<div class="modal-h"><div class="cell-name"><span class="avatar-xs" style="width:38px;height:38px;background:${avBg(u.name||u.login||'?')}">${initials(u.name||u.login||'?')}</span><div><h3>${esc(u.name||u.login||'—')}</h3><div class="mh-sub">${esc(u.login||'')}${u.is_me?' · это вы':''}</div></div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="fld"><label>Имя</label><input data-ue="name" value="${esc(u.name||'')}"></div>
    <div class="fld"><label>Роль${(u.role==='owner'||u.is_me)?' <span class="muted2">(менять нельзя)</span>':''}</label><select data-ue="role" class="sel" id="ueRole" ${(u.role==='owner'||u.is_me)?'disabled':''}><option>загрузка…</option></select></div>
    <div class="fld"><label>Email <span class="muted2">(опц., для входа через Google)</span></label><input data-ue="email" type="email" value="${esc(u.email||'')}" placeholder="name@gmail.com"></div>
    ${u.is_me?'':`<div class="fld" style="border-top:1px solid var(--line);padding-top:12px;margin-top:4px"><label>Сбросить пароль <span class="muted2">(задать новый сотруднику)</span></label>
      <div class="row" style="gap:8px"><input data-ue="newpass" type="text" placeholder="новый пароль (мин. 6)" autocomplete="new-password" style="flex:1"><button class="btn" type="button" id="ueResetPass">${ic('i-shield','sm')} Сбросить</button></div>
      <div class="muted2" style="font-size:11px;margin-top:4px">Сотрудник выйдет со всех устройств и войдёт с новым паролем.</div></div>`}
  </div>
  <div class="modal-f"><button class="btn" onclick="closeModal()">Отмена</button><button class="btn primary" id="ueSave">${ic('i-check2','sm')} Сохранить</button></div>`);
  (async()=>{ const rr=await api('/api/admin/roles'); const sel=bg.querySelector('#ueRole'); if(!sel)return; const roles=((rr.ok&&rr.data&&rr.data.roles)||[]).filter(x=>x.id!=='superadmin'||u.role==='superadmin'); sel.innerHTML=roles.map(x=>`<option value="${esc(x.id)}" ${x.id===u.role?'selected':''}>${esc(x.name)}</option>`).join(''); })();
  bg.querySelector('#ueSave').onclick=async()=>{
    const name=bg.querySelector('[data-ue=name]').value.trim();
    const email=bg.querySelector('[data-ue=email]').value.trim();
    const roleSel=bg.querySelector('[data-ue=role]'); const role=roleSel.disabled?undefined:roleSel.value;
    if(!name){ toast('Имя не может быть пустым','i-info','#d97706'); return; }
    const body={name,email}; if(role) body.role=role;
    const sb=bg.querySelector('#ueSave'); sb.disabled=true; const old=sb.innerHTML; sb.textContent='Сохранение…';
    const r=await api('/api/admin/users/'+encodeURIComponent(u.id),{method:'POST',body:JSON.stringify(body)});
    sb.disabled=false; sb.innerHTML=old;
    if(!r.ok){ toast((r.data&&r.data.error)||'Ошибка','i-x','#dc2626'); return; }
    closeModal(); toast('Сохранено','i-check2'); onSaved&&onSaved();
  };
  const rp=bg.querySelector('#ueResetPass'); if(rp) rp.onclick=async()=>{
    const np=bg.querySelector('[data-ue=newpass]').value.trim();
    if(np.length<6){ toast('Пароль слишком короткий (мин. 6)','i-info','#d97706'); return; }
    if(!confirm('Сбросить пароль сотруднику «'+(u.name||u.login||'')+'»? Он выйдет со всех устройств.')) return;
    rp.disabled=true; const ro=rp.innerHTML; rp.textContent='…';
    const r=await api('/api/admin/users/'+encodeURIComponent(u.id)+'/password',{method:'POST',body:JSON.stringify({new_password:np})});
    rp.disabled=false; rp.innerHTML=ro;
    if(!r.ok){ toast((r.data&&r.data.error)||'Ошибка','i-x','#dc2626'); return; }
    toast('Пароль сброшен — передайте новый сотруднику','i-check2'); bg.querySelector('[data-ue=newpass]').value='';
  };
}
function teamMembersPanel(){
  const panel=el(`<div class="panel"><div class="panel-h"><h3>Команда</h3>
    <span class="ph-sub" data-tm="cnt"></span></div>
    <table class="tbl"><tbody data-tm="body"><tr><td class="muted2" style="font-size:13px">Загрузка…</td></tr></tbody></table></div>`);
  const body=panel.querySelector('[data-tm=body]');
  const cnt=panel.querySelector('[data-tm=cnt]');
  function renderDemo(note){
    cnt.textContent='';
    body.innerHTML=`<tr><td colspan="2" class="muted2" style="padding:16px;font-size:13px">${esc(note||'Сотрудников пока нет.')}</td></tr>`;
  }
  async function load(){
    const r=await api('/api/admin/users');
    if(!r.ok){ renderDemo(r.status===403?'Недостаточно прав — нужен доступ владельца':'Нет связи с сервером'); return; }
    const items=(r.data.items||[]).filter(u=>u.role!=='superadmin'); // служебные учётки в ростере не показываем
    if(!items.length){ renderDemo('Сотрудников пока нет — пригласите кнопкой «Пригласить сотрудника».'); return; }
    cnt.textContent = items.length+' '+plural(items.length,'сотрудник','сотрудника','сотрудников');
    body.innerHTML=items.map(u=>{
      const st = u.active ? '<span class="tag green">активен</span>' : '<span class="tag">отключён</span>';
      const me = u.is_me ? '<span class="tag blue" style="margin-left:6px">вы</span>' : '';
      const act = (!u.is_me && u.role!=='owner') ? `<button class="btn sm tm-toggle" data-uid="${esc(u.id)}" data-act="${u.active?0:1}" data-name="${esc(u.name||u.login||'')}" style="margin-left:8px">${u.active?'Отключить':'Включить'}</button>` : '';
      const sub = (u.roleName||u.role)+(u.email?' · '+u.email:(u.login?' · '+u.login:''));
      return `<tr class="clickable" data-erow="${esc(u.id)}" title="Изменить сотрудника"><td><div class="cell-name"><span class="avatar-xs" style="background:${avBg(u.name||u.login||'?')}">${initials(u.name||u.login||'?')}</span>
        <div><div>${esc(u.name||u.login||'—')}${me}</div><div class="muted2" style="font-size:11px">${esc(sub)}</div></div></div></td>
        <td style="text-align:right;white-space:nowrap">${st}${act}</td></tr>`;
    }).join('');
    body.querySelectorAll('[data-erow]').forEach(tr=>tr.onclick=()=>{ const usr=items.find(x=>x.id===tr.dataset.erow); if(usr) userEditModal(usr,load); });
    body.querySelectorAll('.tm-toggle').forEach(b=>b.onclick=async(e)=>{
      e.stopPropagation();
      const act=b.dataset.act==='1';
      if(!act && !confirm('Отключить сотрудника «'+b.dataset.name+'»? Он сразу выйдет и больше не сможет войти.')) return;
      const r=await api('/api/admin/users/'+encodeURIComponent(b.dataset.uid)+'/active',{method:'POST',body:JSON.stringify({active:act})});
      if(!r.ok){toast((r.data&&r.data.error)||'Ошибка','i-x','#dc2626');return;}
      const pr=(r.data&&r.data.pools_removed)||0, pe=(r.data&&r.data.pools_emptied)||0;
      toast(act?'Сотрудник включён':('Сотрудник отключён · сессии сброшены'+(pr?' · убран из распределения лидов':'')),'i-check2');
      if(pe) toast('Внимание: '+plural(pe,'воронка','воронки','воронок')+' осталась без менеджеров — новые лиды будут без ответственного','i-info','#f59e0b');
      load();
    });
  }
  load();
  return panel;
}
function plural(n,one,few,many){ const m=n%100, d=n%10;
  if(m>=11&&m<=14) return many; if(d===1) return one; if(d>=2&&d<=4) return few; return many; }

// ---------- TEAM ----------
function teamSellersPanel(){
  const panel=el(`<div class="panel section-gap"><div class="panel-h"><h3>${ic('i-users','sm')} Сотрудники ↔ продавцы 1С</h3><span class="ph-sub" style="margin-left:auto">привязка для KPI и продаж по менеджеру</span></div>
    <div id="teamSellersBody"><div class="muted2" style="padding:14px;font-size:13px">Загрузка…</div></div></div>`);
  (async()=>{
    const [ur,sr,st]=await Promise.all([api('/api/admin/users'),api('/api/1c/sellers'),api('/api/1c/stores')]);
    const users=(ur.ok&&ur.data&&ur.data.items)||[]; const sellers=(sr.ok&&sr.data&&sr.data.items)||[]; const stores=(st.ok&&st.data&&st.data.items)||[];
    const body=panel.querySelector('#teamSellersBody'); if(!body)return;
    const opts=(sel)=>'<option value="">— не привязан —</option>'+sellers.map(s=>`<option value="${esc(s.key)}" ${s.key===sel?'selected':''}>${esc(s.name)} · ${s.cnt} прод.</option>`).join('')+((sel&&!sellers.some(s=>s.key===sel))?`<option value="${esc(sel)}" selected>текущий</option>`:'');
    const stOpts=(sel)=>'<option value="">— все филиалы —</option><option value="__noaccess__" '+(sel==='__noaccess__'?'selected':'')+'>🚫 Нет доступа (ничего не видит)</option>'+stores.map(s=>`<option value="${esc(s.ref_key)}" ${s.ref_key===sel?'selected':''}>${esc(s.name)}</option>`).join('')+((sel&&sel!=='__noaccess__'&&!stores.some(s=>s.ref_key===sel))?`<option value="${esc(sel)}" selected>текущий</option>`:'');
    body.innerHTML=`<table class="tbl"><thead><tr><th>Сотрудник</th><th>Роль</th><th>Продавец в 1С</th><th>Филиал (ограничение выручки)</th></tr></thead><tbody>${users.filter(u=>u.active&&u.role!=='superadmin').map(u=>`<tr><td><div class="cell-name"><span class="avatar-xs" style="background:${avBg(u.name||'?')}">${initials(u.name||'?')}</span>${esc(u.name||u.login||'—')}</div></td><td class="muted">${esc(u.roleName||u.role||'')}</td><td><select class="sel" data-us="${esc(u.id)}" style="min-width:190px">${opts(u.seller_key||'')}</select></td><td><select class="sel" data-uscope="${esc(u.id)}" style="min-width:170px">${stOpts(u.scope_store||'')}</select></td></tr>`).join('')}</tbody></table>
      <div class="muted2" style="padding:10px 14px;font-size:11.5px"><b>Продавец в 1С</b> — чтобы продажи/KPI отображались под именем сотрудника. <b>Филиал (ограничение)</b> — если выбран, сотрудник видит выручку <b>только этого филиала</b> во всех разделах (Продажи, Дашборд, Аналитика, KPI, Клиенты, Врачи). «Все филиалы» = без ограничения.</div>`;
    body.querySelectorAll('[data-us]').forEach(s=>s.onchange=async()=>{ const r=await api('/api/admin/users/'+encodeURIComponent(s.dataset.us)+'/seller',{method:'POST',body:JSON.stringify({seller_key:s.value||null})}); toast(r.ok?'Привязка сохранена':'Ошибка','i-'+(r.ok?'check2':'x'),r.ok?'':'#dc2626'); });
    body.querySelectorAll('[data-uscope]').forEach(s=>s.onchange=async()=>{ const r=await api('/api/admin/users/'+encodeURIComponent(s.dataset.uscope)+'/scope-store',{method:'POST',body:JSON.stringify({scope_store:s.value||null})}); toast(r.ok?'Филиал сохранён · сотрудник увидит только его':'Ошибка','i-'+(r.ok?'check2':'x'),r.ok?'':'#dc2626'); });
  })();
  return panel;
}
// Матрица пуш-уведомлений: событие × роль (кто получает пуш). Правит тот, у кого доступ к «Команда и роли».
function pushMatrixPanel(){
  const panel=el(`<div class="panel section-gap" style="overflow-x:auto"><div class="panel-h"><h3>${ic('i-bell','sm')} Пуш-уведомления — кому приходят</h3><span class="ph-sub" style="margin-left:auto">событие × роль · галочка = роль получает пуш</span></div>
    <div id="pushMxBody"><div class="muted2" style="padding:14px;font-size:13px">Загрузка…</div></div></div>`);
  (async()=>{
    const r=await api('/api/push/matrix');
    const body=panel.querySelector('#pushMxBody'); if(!body)return;
    if(!r.ok){ body.innerHTML=`<div class="muted2" style="padding:14px;font-size:13px">${esc((r.data&&r.data.error)||'Нет доступа')}</div>`; return; }
    const events=r.data.events||[], roles=r.data.roles||[], matrix=r.data.matrix||{};
    const on=(ev,role)=>{ const row=matrix[ev]; return (!row||!(role in row))?true:!!row[role]; };
    body.innerHTML=`<table class="tbl perm-tbl"><thead><tr><th>Событие</th>${roles.map(x=>`<th style="text-align:center">${esc(x.name)}</th>`).join('')}</tr></thead><tbody>
      ${events.map(ev=>`<tr><td>${esc(ev.label)}</td>${roles.map(x=>`<td style="text-align:center"><input type="checkbox" data-ev="${esc(ev.key)}" data-role="${esc(x.id)}" ${on(ev.key,x.id)?'checked':''} style="width:16px;height:16px;accent-color:var(--accent);cursor:pointer"></td>`).join('')}</tr>`).join('')}
    </tbody></table>
    <div class="row" style="padding:12px 14px;justify-content:space-between;gap:12px;border-top:1px solid var(--line);flex-wrap:wrap"><span class="muted" style="font-size:12px">Пусто = всем всё. Получатель — по-прежнему ответственный/исполнитель. Снимите галочку у любой роли (в т.ч. Владелец/Суперадмин), чтобы отключить ей пуши.</span><button class="btn primary" id="pushMxSave">${ic('i-check2','sm')} Сохранить</button></div>`;
    body.querySelector('#pushMxSave').onclick=async(e)=>{
      const btn=e.currentTarget; btn.disabled=true;
      const mx={}; body.querySelectorAll('input[data-ev]').forEach(cb=>{ const ev=cb.dataset.ev, ro=cb.dataset.role; (mx[ev]=mx[ev]||{})[ro]=cb.checked; });
      const rr=await api('/api/push/matrix',{method:'POST',body:JSON.stringify({matrix:mx})});
      btn.disabled=false;
      toast(rr.ok?'Правила пуша сохранены':'Ошибка сохранения', rr.ok?'i-check2':'i-x', rr.ok?'':'#dc2626');
    };
  })();
  return panel;
}
PAGES.team=(c)=>{
  if(hasSection('team')) c.appendChild(teamSellersPanel());
  if(hasSection('team')) c.appendChild(pushMatrixPanel());
  if(hasSection('team')) c.appendChild(invitesPanel());
  const sections=[['Дашборд','dash'],['Воронки','funnels'],['Клиенты','clients'],['Чаты','inbox'],['Заказы','orders'],['Продажи','sales'],['Каталог','catalog'],['Маркетинг','marketing'],['Блогеры','bloggers'],['Врачи-партнёры','doctors'],['Накопительная','loyalty'],['Аналитика','analytics'],['Задачи','tasks'],['Триггеры','triggers'],['KPI','kpi'],['Команда','team'],['Интеграции','integrations'],['Настройки','settings']];
  c.appendChild(el(`<div class="page-sub" style="margin-bottom:14px">${hasSection('team')?'Права ролей — отметьте галочками доступные разделы и сохраните. Владелец и Суперадмин видят всё всегда.':'Каждая роль видит только свои разделы.'}</div>`));
  const panel=el(`<div class="panel" style="overflow-x:auto"><div class="muted2" style="padding:14px;font-size:13px">Загрузка прав…</div></div>`);
  c.appendChild(panel);
  c.appendChild(teamMembersPanel());
  async function loadPerm(){
    const admin=hasSection('team');
    const r= admin ? await api('/api/admin/roles') : {ok:false};
    let roles, editable=false;
    if(r.ok){ roles=r.data.roles; editable=true; ACCESS_MAP={}; roles.forEach(x=>ACCESS_MAP[x.id]=x.sections); renderNav(); }
    else { roles=(DB.roles||[]).map(x=>({id:x.id,name:x.name,locked:(x.id==='owner'||x.id==='superadmin'),sections:(DB.access&&DB.access[x.id])||[]})); }
    panel.innerHTML=`<table class="tbl perm-tbl"><thead><tr><th>Раздел</th>${roles.map(x=>{
        const nm=esc(x.name);
        if(!editable||x.god||x.id==='owner') return `<th style="text-align:center">${nm}</th>`;
        const del=(!x.builtin)?` <span data-delrole="${esc(x.id)}" title="Удалить роль" style="cursor:pointer;color:#dc2626">✕</span>`:'';
        return `<th style="text-align:center"><span data-renrole="${esc(x.id)}" data-rolename="${esc(x.name)}" title="Переименовать (клик)" style="cursor:pointer;border-bottom:1px dashed currentColor">${nm}</span>${del}</th>`;
      }).join('')}</tr></thead><tbody>
      ${sections.map(([lbl,id])=>`<tr><td>${lbl}</td>${roles.map(x=>{const on=(x.sections||[]).includes(id);return `<td style="text-align:center">${editable&&!x.locked?`<input type="checkbox" data-role="${x.id}" data-sec="${id}" ${on?'checked':''} style="width:16px;height:16px;accent-color:var(--accent);cursor:pointer">`:(on?'<span class="yes">'+ic('i-check2','sm')+'</span>':'<span class="no">—</span>')}</td>`;}).join('')}</tr>`).join('')}
    </tbody></table>${editable?`<div class="row" style="padding:12px 14px;justify-content:flex-end;gap:12px;border-top:1px solid var(--line)"><button class="btn" data-perm="addrole" style="margin-right:auto">${ic('i-plus','sm')} Добавить роль</button><span class="muted" style="font-size:12px">Клик по названию — переименовать · ✕ — удалить</span><button class="btn primary" data-perm="save">${ic('i-shield','sm')} Сохранить права</button></div>`:''}`;
    if(editable){
      panel.querySelectorAll('[data-renrole]').forEach(s=>s.onclick=async()=>{ const nv=prompt('Новое название роли:',s.dataset.rolename); if(!nv||!nv.trim())return; const rr=await api('/api/admin/roles/rename',{method:'POST',body:JSON.stringify({role:s.dataset.renrole,name:nv.trim()})}); if(!rr.ok){toast((rr.data&&rr.data.error)||'Ошибка','i-x','#dc2626');return;} toast('Переименовано','i-check2'); loadPerm(); });
      panel.querySelectorAll('[data-delrole]').forEach(s=>s.onclick=async()=>{ if(!confirm('Удалить эту роль? Действие необратимо.'))return; const rr=await api('/api/admin/roles/delete',{method:'POST',body:JSON.stringify({role:s.dataset.delrole})}); if(!rr.ok){toast((rr.data&&rr.data.error)||'Ошибка','i-x','#dc2626');return;} toast('Роль удалена','i-check2'); loadPerm(); });
      const ab=panel.querySelector('[data-perm=addrole]'); if(ab) ab.onclick=async()=>{ const nm=prompt('Название новой роли:'); if(!nm||!nm.trim())return; const rr=await api('/api/admin/roles/create',{method:'POST',body:JSON.stringify({name:nm.trim(),sections:[]})}); if(!rr.ok){toast((rr.data&&rr.data.error)||'Ошибка','i-x','#dc2626');return;} toast('Роль создана — отметьте разделы и сохраните','i-check2'); loadPerm(); };
      const changed=new Set();
      panel.querySelectorAll('input[type=checkbox]').forEach(cb=>cb.onchange=()=>changed.add(cb.dataset.role));
      panel.querySelector('[data-perm=save]').onclick=async(e)=>{
        const btn=e.currentTarget; const toSave=[...changed]; if(!toSave.length){toast('Изменений нет','i-info');return;}
        const byRole={}; panel.querySelectorAll('input[type=checkbox]').forEach(cb=>{ byRole[cb.dataset.role]=byRole[cb.dataset.role]||[]; if(cb.checked) byRole[cb.dataset.role].push(cb.dataset.sec); });
        btn.disabled=true; btn.textContent='Сохраняю…';
        for(const role of toSave){ const rr=await api('/api/admin/roles',{method:'POST',body:JSON.stringify({role,sections:byRole[role]||[]})}); if(!rr.ok){ btn.disabled=false; toast('Ошибка сохранения','i-x','#dc2626'); return; } }
        toast('Права сохранены','i-shield','#10b981');
        try{ const me=await api('/api/auth/me'); if(me.ok) AUTH.user=me.data.user; }catch(e2){}
        loadPerm();
      };
    }
  }
  loadPerm();
};

// ---------- INTEGRATIONS ----------
// ---------- GreenAPI: живая панель настроек (owner/superadmin) ----------
function isAdminRole(){ return ['owner','superadmin'].includes((AUTH.user||{}).role); }
// Доступ к разделу = полный функционал в нём. Владелец/суперадмин — всегда; остальные — по своим sections.
function hasSection(id){ const u=AUTH.user||{}; if(u.role==='owner'||u.role==='superadmin') return true; return Array.isArray(u.sections) && u.sections.includes(id); }

function gaSetBadge(badge, text, color){
  badge.textContent = text;
  badge.style.background = color+'22'; badge.style.color = color; badge.style.borderColor = color+'55';
}
async function gaLoadStatus(refs){
  const { badge, info, idInp, urlInp, tokInp } = refs;
  gaSetBadge(badge, 'проверка…', '#64748b');
  const r = await api('/api/admin/greenapi/status');
  if(!r.ok){ gaSetBadge(badge, r.status===403?'нет прав':'ошибка связи', '#ef4444');
    info.textContent = (r.data&&r.data.error)||''; return; }
  const d = r.data;
  // заполняем поля сохранённым (без перезаписи введённого токена)
  if(d.id_instance && document.activeElement!==idInp) idInp.value = d.id_instance;
  if(document.activeElement!==urlInp) urlInp.value = (d.api_url && d.api_url!=='https://api.green-api.com') ? d.api_url : '';
  if(refs.audioInp) refs.audioInp.checked = !!d.allow_audio;
  if(!d.configured){
    gaSetBadge(badge, 'не настроено', '#64748b');
    info.textContent = d.hint || 'Укажите idInstance и apiTokenInstance из консоли green-api.com.';
    tokInp.placeholder = 'apiTokenInstance';
  } else if(d.authorized){
    gaSetBadge(badge, 'подключено'+(d.phone?(' · +'+d.phone.replace(/\D/g,'')):'')+' · 1 канал', '#16a34a');
    info.textContent = 'WhatsApp привязан. Каналов заведено: 1 (номер выше). Источник конфига: '+(d.source==='crm'?'CRM':'секреты воркера')+'. Состояние: '+d.state+'.';
    tokInp.placeholder = '••• токен сохранён (пусто = не менять)';
  } else if(d.state){
    gaSetBadge(badge, 'не авторизован', '#d97706');
    info.textContent = d.hint || 'Инстанс есть, но WhatsApp не привязан — отсканируйте QR в консоли GreenAPI. Состояние: '+d.state+'.';
    tokInp.placeholder = '••• токен сохранён (пусто = не менять)';
  } else {
    gaSetBadge(badge, 'ошибка инстанса', '#ef4444');
    info.textContent = 'GreenAPI не отвечает ('+(d.error||'')+'). Проверьте idInstance / токен / API URL.';
  }
}
function _legacyGreenApiPanel(){
  const panel = el(`<div class="panel section-gap" style="margin-top:0">
    <button class="panel-h" data-ga="toggle" style="width:100%;text-align:left;background:none;cursor:pointer">
      <span style="width:44px;height:44px;border-radius:12px;background:#25d366;color:#06231a;display:grid;place-items:center;font-weight:800;font-size:17px;flex:none">W</span>
      <span style="flex:1;min-width:0"><span style="display:block;font-weight:700;font-size:15px">WhatsApp · GreenAPI</span><span class="tag" data-ga="badge" style="border:1px solid;margin-top:4px;display:inline-flex">…</span></span>
      <span class="muted" data-ga="chev" style="font-size:12.5px;font-weight:600;flex:none;display:flex;align-items:center;gap:5px">${ic('i-cog','sm')} Настроить</span>
    </button>
    <div class="panel-b" data-ga="body">
      <div class="note">${ic('i-info','sm')} Подключение WhatsApp для авто-отправки приглашений сотрудникам (и далее — омни-чатов). <b>idInstance</b> и <b>apiTokenInstance</b> берутся в консоли green-api.com. Токен хранится на сервере и не показывается целиком.</div>
      <div style="display:grid;gap:10px;margin-top:14px;max-width:540px">
        <label style="display:grid;gap:5px;font-size:12px;color:var(--muted)">idInstance
          <input data-ga="id" class="login-field" inputmode="numeric" placeholder="напр. 1101000001" style="margin:0"></label>
        <label style="display:grid;gap:5px;font-size:12px;color:var(--muted)">apiTokenInstance
          <input data-ga="token" class="login-field" type="password" autocomplete="off" placeholder="apiTokenInstance" style="margin:0"></label>
        <label style="display:grid;gap:5px;font-size:12px;color:var(--muted)">API URL <span class="muted2">(опц., у новых инстансов вида https://1101.api.greenapi.com)</span>
          <input data-ga="url" class="login-field" placeholder="https://api.green-api.com" style="margin:0"></label>
        <label class="ck" style="display:flex;align-items:center;gap:9px;font-size:13px;color:var(--txt);cursor:pointer;margin-top:2px">
          <input type="checkbox" data-ga="audio"> Разрешить отправку аудиосообщений (голосовых) клиентам
          <span class="muted2" style="font-size:11px">— включит микрофон в чате</span></label>
      </div>
      <div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap">
        <button class="btn" data-ga="save">${ic('i-check2','sm')} Сохранить и проверить</button>
        <button class="btn ghost" data-ga="check">${ic('i-sync','sm')} Проверить статус</button>
        <button class="btn ghost" data-ga="test">${ic('i-phone','sm')} Отправить тест</button>
        <button class="btn ghost" data-ga="off" style="margin-left:auto">Отключить</button>
      </div>
      <div class="muted2" data-ga="info" style="margin-top:10px;font-size:12px;line-height:1.5"></div>
    </div></div>`);

  const refs = {
    badge: panel.querySelector('[data-ga=badge]'),
    info:  panel.querySelector('[data-ga=info]'),
    idInp: panel.querySelector('[data-ga=id]'),
    tokInp:panel.querySelector('[data-ga=token]'),
    urlInp:panel.querySelector('[data-ga=url]'),
    audioInp:panel.querySelector('[data-ga=audio]'),
  };
  // галочка «разрешить аудио» — сохраняем сразу при переключении
  if(refs.audioInp) refs.audioInp.onchange=async()=>{ const r=await api('/api/admin/greenapi/settings',{method:'PUT',body:JSON.stringify({allow_audio:refs.audioInp.checked})}); toast(r.ok?(refs.audioInp.checked?'Аудио включено — в чате появился микрофон':'Аудио отключено'):'Ошибка','i-'+(r.ok?'check2':'x'),r.ok?'':'#dc2626'); };
  // сворачиваемая карточка (как 1С): настройки WhatsApp — внутри, по клику на шапку
  const gaTog=panel.querySelector('[data-ga=toggle]'), gaBody=panel.querySelector('[data-ga=body]'), gaChev=panel.querySelector('[data-ga=chev]');
  const gaSetOpen=(open)=>{ gaBody.style.display=open?'':'none'; gaTog.style.borderBottom=open?'':'none'; gaChev.innerHTML=`${ic('i-cog','sm')} ${open?'Свернуть':'Настроить'}`; };
  gaSetOpen(false);
  gaTog.onclick=()=>gaSetOpen(gaBody.style.display==='none');
  const btnSave = panel.querySelector('[data-ga=save]');
  const btnCheck= panel.querySelector('[data-ga=check]');
  const btnTest = panel.querySelector('[data-ga=test]');
  const btnOff  = panel.querySelector('[data-ga=off]');

  btnSave.onclick = async ()=>{
    const body = { id_instance: refs.idInp.value.trim(), api_url: refs.urlInp.value.trim() };
    const tok = refs.tokInp.value.trim(); if(tok) body.token = tok;
    if(!body.id_instance){ toast('Укажите idInstance','i-info','#d97706'); return; }
    btnSave.disabled=true; const old=btnSave.innerHTML; btnSave.textContent='Сохранение…';
    const r = await api('/api/admin/greenapi/settings',{method:'PUT',body:JSON.stringify(body)});
    btnSave.disabled=false; btnSave.innerHTML=old;
    if(!r.ok){ toast((r.data&&r.data.error)||'Не удалось сохранить','i-info','#ef4444'); return; }
    refs.tokInp.value=''; toast('Настройки сохранены','i-check2'); gaLoadStatus(refs);
  };
  btnCheck.onclick = ()=>gaLoadStatus(refs);
  btnTest.onclick = ()=>{
    const bg = openModal(`<h3 style="margin:0 0 4px">Тест WhatsApp</h3>
      <div class="muted" style="font-size:13px;margin-bottom:14px">Отправим сообщение через GreenAPI. Номер в международном формате, только цифры.</div>
      <input id="gaTestPhone" class="login-field" placeholder="996700123456" style="margin:0 0 14px">
      <div class="row" style="gap:8px;justify-content:flex-end">
        <button class="btn ghost" id="gaTestCancel">Отмена</button>
        <button class="btn" id="gaTestSend">Отправить</button></div>`);
    bg.querySelector('#gaTestCancel').onclick=()=>bg.remove();
    bg.querySelector('#gaTestSend').onclick = async ()=>{
      const phone = bg.querySelector('#gaTestPhone').value.trim();
      if(!phone){ toast('Введите номер','i-info','#d97706'); return; }
      const sBtn=bg.querySelector('#gaTestSend'); sBtn.disabled=true; sBtn.textContent='Отправка…';
      const r = await api('/api/admin/greenapi/test',{method:'POST',body:JSON.stringify({phone})});
      bg.remove();
      const wa = r.data && r.data.whatsapp;
      if(wa && wa.sent) toast('Тест отправлен ✓','i-check2');
      else { const link=r.data&&r.data.wa_link;
        toast('Не отправлено через API'+(link?' — открываю WhatsApp':''),'i-info','#d97706');
        if(link) window.open(link,'_blank'); }
    };
  };
  btnOff.onclick = ()=>{
    const bg = openModal(`<h3 style="margin:0 0 4px">Отключить GreenAPI?</h3>
      <div class="muted" style="font-size:13px;margin-bottom:16px">Сохранённые idInstance и токен будут удалены из CRM. Приглашения вернутся в ручной режим (ссылка wa.me).</div>
      <div class="row" style="gap:8px;justify-content:flex-end">
        <button class="btn ghost" id="gaOffCancel">Отмена</button>
        <button class="btn" id="gaOffYes" style="background:#ef4444;border-color:#ef4444">Отключить</button></div>`);
    bg.querySelector('#gaOffCancel').onclick=()=>bg.remove();
    bg.querySelector('#gaOffYes').onclick=async ()=>{
      bg.remove();
      const r = await api('/api/admin/greenapi/settings',{method:'DELETE'});
      if(r.ok){ refs.idInp.value=''; refs.urlInp.value=''; refs.tokInp.value=''; toast('GreenAPI отключён','i-logout','var(--muted)'); gaLoadStatus(refs); }
      else toast('Не удалось отключить','i-info','#ef4444');
    };
  };

  gaLoadStatus(refs);
  return panel;
}

// --- WhatsApp · GreenAPI: менеджер номеров (мульти-инстанс) ---
function greenApiPanel(){
  const panel = el(`<div class="panel section-gap" style="margin-top:0">
    <button class="panel-h" data-ga="toggle" style="width:100%;text-align:left;background:none;cursor:pointer">
      <span style="width:44px;height:44px;border-radius:12px;background:#25d366;color:#06231a;display:grid;place-items:center;font-weight:800;font-size:17px;flex:none">W</span>
      <span style="flex:1;min-width:0"><span style="display:block;font-weight:700;font-size:15px">WhatsApp · GreenAPI</span><span class="muted" data-ga="sub" style="font-size:12.5px">загрузка…</span></span>
      <span class="muted" data-ga="chev" style="font-size:12.5px;font-weight:600;flex:none;display:flex;align-items:center;gap:5px">${ic('i-cog','sm')} Управление</span>
    </button>
    <div class="panel-b" data-ga="body" style="display:none">
      <div class="note" style="display:block;line-height:1.55">${ic('i-info','sm')} Каждый номер — отдельный инстанс GreenAPI, привязан к своей <b>точке</b> и <b>воронке</b>. Входящее сообщение само создаёт лид в воронке и точке этого номера; ответ по умолчанию уходит с того же номера (в чате номер можно сменить). idInstance и токен — в консоли green-api.com.</div>
      <div data-ga="list" style="display:flex;flex-direction:column;gap:12px;margin-top:14px"><div class="muted2" style="font-size:13px">Загрузка…</div></div>
      <button class="btn primary" data-ga="add" style="margin-top:14px">${ic('i-plus','sm')} Добавить номер</button>
      <label class="ck" style="display:flex;align-items:center;gap:9px;font-size:13px;color:var(--txt);cursor:pointer;margin-top:16px;padding-top:14px;border-top:1px solid var(--line)">
        <input type="checkbox" data-ga="autolead"> Авто-лид: входящее сообщение создаёт сделку
        <span class="muted2" style="font-size:11px">— новый/повторный контакт → сделка «Заявка» в воронке номера</span></label>
      <label class="ck" style="display:flex;align-items:center;gap:9px;font-size:13px;color:var(--txt);cursor:pointer;margin-top:10px">
        <input type="checkbox" data-ga="audio"> Разрешить отправку аудиосообщений (голосовых) клиентам
        <span class="muted2" style="font-size:11px">— включит микрофон в чате</span></label>
    </div></div>`);
  const tog=panel.querySelector('[data-ga=toggle]'), gaBody=panel.querySelector('[data-ga=body]'), chev=panel.querySelector('[data-ga=chev]'), sub=panel.querySelector('[data-ga=sub]'), list=panel.querySelector('[data-ga=list]');
  const setOpen=(o)=>{ gaBody.style.display=o?'':'none'; chev.innerHTML=`${ic('i-cog','sm')} ${o?'Свернуть':'Управление'}`; };
  setOpen(false);
  tog.onclick=()=>setOpen(gaBody.style.display==='none');
  panel.querySelector('[data-ga=add]').onclick=()=>waInstanceModal(null);
  const audioCb=panel.querySelector('[data-ga=audio]'), leadCb=panel.querySelector('[data-ga=autolead]');
  api('/api/admin/greenapi/status').then(r=>{ if(r&&r.ok&&r.data){ if(audioCb)audioCb.checked=!!r.data.allow_audio; if(leadCb)leadCb.checked=!!r.data.autolead; } });
  if(audioCb) audioCb.onchange=async()=>{ const r=await api('/api/admin/greenapi/settings',{method:'PUT',body:JSON.stringify({allow_audio:audioCb.checked})}); toast(r.ok?(audioCb.checked?'Аудио включено — в чате появится микрофон':'Аудио отключено'):'Ошибка','i-'+(r.ok?'check2':'x'),r.ok?'':'#dc2626'); };
  if(leadCb) leadCb.onchange=async()=>{ const r=await api('/api/admin/greenapi/settings',{method:'PUT',body:JSON.stringify({autolead:leadCb.checked})}); toast(r.ok?(leadCb.checked?'Авто-лид включён — входящие создают сделки':'Авто-лид выключен'):'Ошибка','i-'+(r.ok?'check2':'x'),r.ok?'':'#dc2626'); };
  const stTag=(s)=> s==='authorized' ? '<span class="tag green">подключён</span>'
    : (s ? `<span class="tag amber">${esc(s==='notAuthorized'?'не авторизован':s)}</span>` : '<span class="tag amber">не проверен</span>');
  async function load(){
    const r=await api('/api/admin/greenapi/instances');
    const items=(r.ok&&r.data&&Array.isArray(r.data.items))?r.data.items:[];
    const okN=items.filter(i=>i.state==='authorized').length;
    sub.textContent = items.length ? (items.length+' '+plural(items.length,'канал','канала','каналов')+' · подключено '+okN) : 'нет номеров';
    if(window.__waStores===undefined) window.__waStores=await fetchStores();
    const sName=(k)=>{ if(!k) return '— без точки —'; const s=(window.__waStores||[]).find(x=>x.ref_key===k); return s?s.name:'точка'; };
    const fName=(id)=>{ const f=FUNNELS.find(x=>x.id===id); return f?f.name:'B2C'; };
    list.innerHTML = items.length ? items.map(i=>`<div class="intg-card" data-id="${esc(i.id)}" style="cursor:pointer">
      <div class="ic" style="background:#25d366">W</div>
      <div class="ii"><div class="in">${esc(i.name||'WhatsApp')}${i.phone?` <span class="muted" style="font-weight:500;font-size:12px">· +${esc(i.phone)}</span>`:''}</div>
        <div class="id">${esc(sName(i.store_key))} · ${ic('i-funnel','sm')} ${esc(fName(i.funnel))} · id ${esc(i.id_instance||'—')}</div>
        <div class="row" style="margin-top:7px">${stTag(i.state)}</div></div>
      <button class="btn sm" data-edit="${esc(i.id)}">${ic('i-cog','sm')}</button></div>`).join('')
      : '<div class="muted2" style="font-size:13px;padding:4px 2px">Номеров пока нет. Нажмите «Добавить номер».</div>';
    list.querySelectorAll('[data-id]').forEach(cd=>cd.onclick=()=>{ const it=items.find(x=>x.id===cd.dataset.id); if(it) waInstanceModal(it); });
    list.querySelectorAll('[data-edit]').forEach(b=>b.onclick=(e)=>{ e.stopPropagation(); const it=items.find(x=>x.id===b.dataset.edit); if(it) waInstanceModal(it); });
  }
  window.__reloadGreenApi=load;
  load();
  return panel;
}
async function waInstanceModal(inst){
  const stores=await fetchStores(); const isEdit=!!(inst&&inst.id);
  const bg=openModal(`<div class="modal-h"><div class="cell-name"><span class="avatar-xs" style="width:40px;height:40px;font-size:15px;background:#25d366;color:#06231a">W</span><div><h3>${isEdit?esc(inst.name||'Номер WhatsApp'):'Новый номер WhatsApp'}</h3><div class="mh-sub">GreenAPI · номер → точка + воронка</div></div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="fld"><label>Название (для себя)</label><input data-wi="name" value="${esc(inst&&inst.name||'')}" placeholder="Напр. Центр / Ала-Арча"></div>
    <div class="fld-row"><div class="fld"><label>Точка (магазин)</label>${storeSelectHtml(stores, inst&&inst.store_key||'', 'data-wi="store_key"','— выбрать точку —')}</div><div class="fld"><label>Воронка <span class="muted2">(куда падают лиды)</span></label><select data-wi="funnel"><option value="">— по умолчанию (B2C) —</option>${FUNNELS.map(f=>`<option value="${esc(f.id)}" ${(inst&&inst.funnel)===f.id?'selected':''}>${esc(f.name)}</option>`).join('')}</select></div></div>
    <div class="fld"><label>idInstance</label><input data-wi="id_instance" inputmode="numeric" value="${esc(inst&&inst.id_instance||'')}" placeholder="напр. 7107651880"></div>
    <div class="fld"><label>apiTokenInstance ${isEdit?'<span class="muted2">(пусто = не менять)</span>':''}</label><input data-wi="token" type="password" autocomplete="off" placeholder="${isEdit?'••• сохранён':'apiTokenInstance'}"></div>
    <div class="fld"><label>API URL <span class="muted2">(у новых инстансов вида https://7107.api.greenapi.com)</span></label><input data-wi="api_url" value="${esc(inst&&inst.api_url||'')}" placeholder="https://api.green-api.com"></div>
    <div class="note blue" style="margin-top:2px">${ic('i-info','sm')} Webhook пропишется автоматически. В консоли GreenAPI этого инстанса включи уведомления (incoming/outgoing).</div>
  </div>
  <div class="modal-f">${isEdit?`<button class="btn" id="wiDel" style="color:var(--red)">${ic('i-x','sm')} Удалить</button><button class="btn" id="wiRewh" title="Переприменить вебхук в GreenAPI — если входящие перестали приходить (напр. после переоплаты)">${ic('i-sync','sm')} Переподключить вебхук</button>`:''}<button class="btn" onclick="closeModal()">Отмена</button><button class="btn primary" id="wiSave">Сохранить и проверить</button></div>`,'wide');
  bg.querySelector('#wiSave').onclick=async()=>{
    const body={ name:bg.querySelector('[data-wi=name]').value.trim(), id_instance:bg.querySelector('[data-wi=id_instance]').value.trim(), api_url:bg.querySelector('[data-wi=api_url]').value.trim(), store_key:bg.querySelector('[data-wi=store_key]').value||null, funnel:bg.querySelector('[data-wi=funnel]').value||null };
    const tok=bg.querySelector('[data-wi=token]').value.trim(); if(tok) body.token=tok;
    if(!body.id_instance){ toast('Укажите idInstance','i-info','#d97706'); return; }
    if(!isEdit && !tok){ toast('Укажите токен','i-info','#d97706'); return; }
    const btn=bg.querySelector('#wiSave'); btn.disabled=true; btn.textContent='Сохранение…';
    const r=await api('/api/admin/greenapi/instances'+(isEdit?('/'+inst.id):''),{method:'POST',body:JSON.stringify(body)});
    btn.disabled=false; btn.textContent='Сохранить и проверить';
    if(!r.ok){ toast(r.data&&r.data.error?r.data.error:'Ошибка','i-x','#dc2626'); return; }
    closeModal(); toast('Номер сохранён'+(r.data&&r.data.state==='authorized'?' · подключён':(r.data&&r.data.state?(' · '+esc(r.data.state)):'')),'i-check2'); if(window.__reloadGreenApi)window.__reloadGreenApi();
  };
  if(isEdit){ bg.querySelector('#wiDel').onclick=async()=>{ if(!confirm('Удалить этот номер из CRM?'))return; const r=await api('/api/admin/greenapi/instances/'+inst.id,{method:'DELETE'}); if(r.ok){closeModal();toast('Номер удалён','i-check2'); if(window.__reloadGreenApi)window.__reloadGreenApi();} else toast('Ошибка','i-x','#dc2626'); };
    bg.querySelector('#wiRewh').onclick=async(e)=>{ const btn=e.currentTarget, t=btn.innerHTML; btn.disabled=true; btn.textContent='Переподключаю…'; const r=await api('/api/admin/greenapi/instances/'+inst.id+'/rewebhook',{method:'POST'}); btn.disabled=false; btn.innerHTML=t; if(r.ok&&r.data&&r.data.applied){ toast('Вебхук переподключён · входящие пойдут через ~1 мин','i-check2'); if(window.__reloadGreenApi)window.__reloadGreenApi(); } else toast((r.data&&r.data.error)||'Не удалось — проверьте оплату и статус инстанса','i-x','#dc2626'); }; }
}

// Телефония Binotel — self-service: креды вводятся тут, агент VM подтягивает их в Asterisk
function sipPanel(){
  const panel=el(`<div class="panel section-gap" style="margin-top:0">
    <button class="panel-h" data-sip="toggle" style="width:100%;text-align:left;background:none;cursor:pointer">
      <span style="width:44px;height:44px;border-radius:12px;background:#2563eb;color:#fff;display:grid;place-items:center;flex:none">${ic('i-phone')}</span>
      <span style="flex:1;min-width:0"><span style="display:block;font-weight:700;font-size:15px">Телефония · Binotel</span><span class="muted" data-sip="sub" style="font-size:12.5px">загрузка…</span></span>
      <span class="muted" data-sip="chev" style="font-size:12.5px;font-weight:600;flex:none;display:flex;align-items:center;gap:5px">${ic('i-cog','sm')} Управление</span>
    </button>
    <div class="panel-b" data-sip="body" style="display:none"><div class="muted2" style="font-size:13px">Загрузка…</div></div></div>`);
  const body=panel.querySelector('[data-sip=body]'), sub=panel.querySelector('[data-sip=sub]'), chev=panel.querySelector('[data-sip=chev]'), tog=panel.querySelector('[data-sip=toggle]');
  const setOpen=(o)=>{ body.style.display=o?'':'none'; chev.innerHTML=`${ic('i-cog','sm')} ${o?'Свернуть':'Управление'}`; };
  setOpen(false);
  tog.onclick=()=>setOpen(body.style.display==='none');
  (async()=>{
    const r=await api('/api/admin/sip/trunk');
    if(!r.ok){ body.innerHTML=`<div class="muted2" style="font-size:13px">${r.status===403?'Доступно только владельцу':'Не удалось загрузить'}</div>`; sub.textContent='—'; return; }
    const d=r.data||{}, t=d.trunk||{}, ep=d.endpoint||{};
    const fdt=(ms)=>ms?new Date(ms).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'—';
    sub.textContent = ep.online ? 'сервер звонков подключён' : 'сервер звонков не поднят';
    body.innerHTML=`
      <div class="muted2" style="font-size:12px;margin-bottom:12px">Введите данные SIP-транка Binotel — сервер звонков подтянет их автоматически (~1 мин). Сменить номер можно тут же, без нашего участия.</div>
      <div class="grid-2b">
        <div class="fld"><label>Логин SIP (Binotel)</label><input id="sipUser" value="${esc(t.username||'')}" placeholder="из кабинета Binotel"></div>
        <div class="fld"><label>Пароль SIP ${t.has_password?'<span class="muted2">(задан — пусто = не менять)</span>':''}</label><input id="sipPass" type="password" placeholder="${t.has_password?'••••••••':'пароль из Binotel'}" autocomplete="new-password"></div>
        <div class="fld"><label>SIP-сервер</label><input id="sipServer" value="${esc(t.server||'sip52.binotel.com')}"></div>
        <div class="fld"><label>Порт</label><input id="sipPort" value="${esc(t.port||'5060')}"></div>
        <div class="fld"><label>Исходящий номер (Caller ID) <span class="muted2">(опц.)</span></label><input id="sipCid" value="${esc(t.caller_id||'')}" placeholder="напр. 0312XXXXXX"></div>
      </div>
      <div class="row" style="margin-top:10px;gap:10px;align-items:center;flex-wrap:wrap">
        <button class="btn primary" id="sipSave">${ic('i-check2','sm')} Сохранить</button>
        <span class="muted2" style="font-size:12px">Сервер звонков: ${ep.domain?('<b>'+esc(ep.domain)+'</b>'):'<span style="color:var(--red)">не подключён</span>'} · синк агента: ${fdt(d.last_sync)}</span>
      </div>
      <details style="margin-top:14px"><summary style="cursor:pointer;font-size:12px;color:var(--muted)">Как поднять сервер звонков (один раз)</summary>
        <div class="note" style="margin-top:8px;font-size:12px">VM: Google Cloud e2-micro, Ubuntu 22.04, статичный IP, порты TCP 22/80/443/8089 + UDP 5060/10000-20000/3478. На VM:
        <pre style="white-space:pre-wrap;background:var(--bg2);border:1px solid var(--line);border-radius:8px;padding:10px;margin:8px 0 0;font-size:11px">git clone https://github.com/crmdentpharmacy-ui/pharmacy-1c-sync.git
cd pharmacy-1c-sync/sip-connector
sudo WORKER_URL="${esc(d.worker_url||'')}" \\
     AGENT_SECRET="${esc(d.agent_secret||'')}" \\
     LE_EMAIL="ваш-email" ./setup-asterisk.sh</pre>
        Binotel-креды — здесь в CRM (выше), в установщик их вписывать не нужно.</div></details>`;
    body.querySelector('#sipSave').onclick=async()=>{
      const b={ username:body.querySelector('#sipUser').value.trim(), server:body.querySelector('#sipServer').value.trim(), port:body.querySelector('#sipPort').value.trim(), caller_id:body.querySelector('#sipCid').value.trim() };
      const pw=body.querySelector('#sipPass').value; if(pw) b.password=pw;
      const sv=body.querySelector('#sipSave'); sv.disabled=true; const old=sv.innerHTML; sv.textContent='Сохранение…';
      const rr=await api('/api/admin/sip/trunk',{method:'PUT',body:JSON.stringify(b)});
      sv.disabled=false; sv.innerHTML=old;
      if(!rr.ok){ toast((rr.data&&rr.data.error)||'Ошибка','i-x','#dc2626'); return; }
      toast('Сохранено — сервер звонков подтянет через ~1 мин','i-check2');
    };
  })();
  return panel;
}
function leadsPanel(){
  const p=el(`<div class="panel section-gap" style="margin-top:0">
    <button class="panel-h" data-lp="toggle" style="width:100%;text-align:left;background:none;cursor:pointer">
      <span style="width:44px;height:44px;border-radius:12px;background:var(--accent-soft);color:var(--accent);display:grid;place-items:center;flex:none">${ic('i-funnel','sm')}</span>
      <span style="flex:1;min-width:0"><span style="display:block;font-weight:700;font-size:15px">Заявки с сайтов</span><span class="muted" style="font-size:12.5px">сайт/форма → сделка автоматически</span></span>
      <span class="muted" data-lp="chev" style="font-size:12.5px;font-weight:600;flex:none;display:flex;align-items:center;gap:5px">${ic('i-cog','sm')} Управление</span>
    </button>
    <div class="panel-b" data-lp="body" style="display:none"><div id="leadsBody" style="padding:14px 0 0"><div class="muted2" style="font-size:13px">Загрузка…</div></div></div></div>`);
  const _t=p.querySelector('[data-lp=toggle]'), _b=p.querySelector('[data-lp=body]'), _c=p.querySelector('[data-lp=chev]');
  const _so=(o)=>{ _b.style.display=o?'':'none'; _c.innerHTML=`${ic('i-cog','sm')} ${o?'Свернуть':'Управление'}`; };
  _so(false); _t.onclick=()=>_so(_b.style.display==='none');
  (async()=>{
    const r=await api('/api/admin/leads/webhook'); const body=p.querySelector('#leadsBody'); if(!body)return;
    if(!r.ok){ body.innerHTML='<div class="muted2" style="font-size:13px">'+(r.status===403?'нужен админ':'нет связи')+'</div>'; return; }
    const url=r.data.webhook_url||'';
    body.innerHTML=`<div style="border:1px solid var(--line);border-radius:10px;padding:12px;margin-bottom:14px">
        <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:8px"><b style="font-size:13px">Автоимпорт заказов с сайтов</b><button class="btn sm" id="soSync">Синхронизировать</button></div>
        <div id="soStatus" class="muted2" style="font-size:12.5px;line-height:1.7">Загрузка статуса…</div>
      </div>
      <label style="font-size:11px;text-transform:uppercase;letter-spacing:.4px;color:var(--muted)">Webhook для других сайтов/форм (push)</label>
      <div class="muted2" style="font-size:12px;margin:4px 0 8px">Если другой сайт или форма должны сами слать заявки — пусть отправляют POST на этот адрес.</div>
      <div class="row" style="gap:6px;margin:4px 0 12px"><input id="leadsUrl" readonly value="${esc(url)}" style="flex:1;font-size:12px;background:var(--bg2);border:1px solid var(--line);border-radius:8px;color:var(--txt);padding:8px 10px"><button class="btn sm" id="leadsCopy">Копировать</button><button class="btn sm" id="leadsRegen" title="Сменить ключ (старый перестанет работать)">Сменить ключ</button></div>
      <pre style="background:var(--bg2);border:1px solid var(--line);border-radius:8px;padding:10px;font-size:12px;overflow:auto;margin:4px 0 0">{
  "name": "Имя клиента",
  "phone": "+996700000000",
  "source": "название формы",
  "message": "текст заявки"
}</pre>`;
    const soEl=body.querySelector('#soStatus');
    const fmtSo=(d)=>{ if(!d||!d.ok||!Array.isArray(d.sources))return '<span style="color:#dc2626">нет данных</span>'; return '<div class="muted2" style="font-size:12px;margin-bottom:6px">Опрос каждые 5 минут · заказы → сделка в воронку «Заявки с сайта»</div>'+d.sources.map(s=>{ let h='<b>'+esc(s.site)+'</b> — '; if(!s.configured)return h+'🔴 не настроено'; h+='🟢 подключено'; if(s.last_poll){const q=s.last_poll; h+=' · опрос '+new Date(q.ts).toLocaleString('ru-RU')+' (новых '+q.created+' из '+q.total+')';} else h+=' · опроса ещё не было'; h+=' · импортировано <b>'+(s.imported||0)+'</b>'; if(s.last_error)h+='<br><span style="color:#dc2626">ошибка: '+esc(String(s.last_error))+'</span>'; return h; }).join('<br>'); };
    const loadSo=async()=>{ const s=await api('/api/admin/site-orders/status'); soEl.innerHTML=fmtSo(s.ok?s.data:null); };
    loadSo();
    body.querySelector('#soSync').onclick=async()=>{ soEl.innerHTML='Опрашиваю…'; const s=await api('/api/admin/site-orders/sync',{method:'POST'}); if(s.ok)toast('Готово: новых '+(s.data.created||0),'i-check2'); else toast('Ошибка синхронизации','i-x','#dc2626'); loadSo(); };
    body.querySelector('#leadsCopy').onclick=()=>{ navigator.clipboard.writeText(url).then(()=>toast('Скопировано','i-check2')).catch(()=>{ const i=body.querySelector('#leadsUrl'); i.select(); try{document.execCommand('copy');}catch(e){} toast('Скопировано','i-check2'); }); };
    body.querySelector('#leadsRegen').onclick=async()=>{ if(!confirm('Сменить ключ? Старый URL перестанет принимать заявки.'))return; const rr=await api('/api/admin/leads/webhook',{method:'POST'}); if(rr.ok){ p.querySelector('#leadsUrl').value=rr.data.webhook_url; toast('Ключ обновлён','i-check2'); } else toast('Ошибка','i-x','#dc2626'); };
  })();
  return p;
}
function leadPoolPanel(){
  const p=el(`<div class="panel section-gap" style="margin-top:0;overflow:visible">
    <button class="panel-h" data-lp="toggle" style="width:100%;text-align:left;background:none;cursor:pointer">
      <span style="width:44px;height:44px;border-radius:12px;background:var(--accent-soft);color:var(--accent);display:grid;place-items:center;flex:none">${ic('i-users','sm')}</span>
      <span style="flex:1;min-width:0"><span style="display:block;font-weight:700;font-size:15px">Распределение лидов</span><span class="muted" style="font-size:12.5px">round-robin по воронкам</span></span>
      <span class="muted" data-lp="chev" style="font-size:12.5px;font-weight:600;flex:none;display:flex;align-items:center;gap:5px">${ic('i-cog','sm')} Управление</span>
    </button>
    <div class="panel-b" data-lp="body" style="display:none;overflow:visible"><div id="leadPoolBody" style="padding:14px 0 0"><div class="muted2" style="font-size:13px">Загрузка…</div></div></div></div>`);
  const _t=p.querySelector('[data-lp=toggle]'), _b=p.querySelector('[data-lp=body]'), _c=p.querySelector('[data-lp=chev]');
  const _so=(o)=>{ _b.style.display=o?'':'none'; _c.innerHTML=`${ic('i-cog','sm')} ${o?'Свернуть':'Управление'}`; };
  _so(false); _t.onclick=()=>_so(_b.style.display==='none');
  (async()=>{
    const body=p.querySelector('#leadPoolBody'); if(!body)return;
    const [users,r]=await Promise.all([fetchUsers(),api('/api/admin/lead-pool')]);
    if(!r.ok){ body.innerHTML='<div class="muted2" style="font-size:13px">'+(r.status===403?'нужен админ':'нет связи')+'</div>'; return; }
    const funnels=Array.isArray(r.data.funnels)?r.data.funnels:[], pools=r.data.pools||{}, leadsFunnel=r.data.leads_funnel||'b2c', igFunnel=r.data.ig_funnel||'b2c', scopeByFunnel=!!r.data.scope_by_funnel;
    body.innerHTML=`<div class="muted2" style="font-size:12.5px;margin-bottom:12px">Для каждой воронки — свой список менеджеров. Лиды воронки (её WhatsApp-номер) раздаются <b>по кругу поровну</b> между выбранными. Один в списке → все лиды ему. Пусто → без ответственного, уведомление руководителям.</div>
      <div style="margin:0 0 14px;padding:10px;background:var(--bg2);border:1px solid var(--line);border-radius:8px;max-width:420px"><label style="font-size:12px;font-weight:600;display:block;margin-bottom:5px">Заявки с сайта попадают в воронку</label><select id="leadsFunnelSel" class="sel" style="width:100%">${funnels.map(f=>`<option value="${esc(f.id)}" ${f.id===leadsFunnel?'selected':''}>${esc(f.name)}</option>`).join('')}</select></div>
      <div style="margin:0 0 14px;padding:10px;background:var(--bg2);border:1px solid var(--line);border-radius:8px;max-width:420px"><label style="font-size:12px;font-weight:600;display:block;margin-bottom:5px">Заявки из Instagram попадают в воронку</label><select id="igFunnelSel" class="sel" style="width:100%">${funnels.map(f=>`<option value="${esc(f.id)}" ${f.id===igFunnel?'selected':''}>${esc(f.name)}</option>`).join('')}</select></div>
      <div style="font-size:11px;text-transform:uppercase;letter-spacing:.4px;color:var(--muted);margin-bottom:6px">Менеджеры по воронкам</div>`;
    // Уволенных в список выбора НЕ даём: лиды им всё равно не назначаются, а галочка создавала
    // иллюзию работающего распределения. Если имя уже сохранено в пуле — покажем его с пометкой
    // «уволен», чтобы было видно и можно было снять.
    const actUsers=users.filter(u=>u.active!==false), fired={};
    users.forEach(u=>{ if(u.active===false && u.name) fired[u.name]='уволен'; });
    const widgets={};
    funnels.forEach(f=>{
      const row=el(`<div style="margin:0 0 12px;max-width:420px"><label style="font-size:12px;font-weight:600;display:block;margin-bottom:5px">${esc(f.name)}</label><div class="lp-pick"></div></div>`);
      const w=assigneeMulti(actUsers, pools[f.id]||[], {emptyLabel:'Выбрать менеджеров', staleLabels:fired});
      row.querySelector('.lp-pick').appendChild(w.node);
      widgets[f.id]=w; body.appendChild(row);
    });
    const scopeRow=el(`<label style="display:flex;align-items:flex-start;gap:9px;margin:8px 0 14px;padding:11px 12px;background:var(--bg2);border:1px solid var(--line);border-radius:8px;max-width:520px;cursor:pointer"><input type="checkbox" id="scopeByFunnel" ${scopeByFunnel?'checked':''} style="width:17px;height:17px;margin-top:1px;accent-color:var(--accent);flex:none"><span><span style="font-weight:600;font-size:13px">Ограничивать видимость по воронкам</span><br><span class="muted2" style="font-size:12px">Менеджер видит чаты и сделки только тех воронок, в чьём списке выше он состоит. Руководители (владелец/суперадмин/РОП) видят всё. Выключено — все видят всё.</span></span></label>`);
    body.appendChild(scopeRow);
    const saveBtn=el('<button class="btn primary sm" style="margin-top:4px">Сохранить</button>'); body.appendChild(saveBtn);
    saveBtn.onclick=async()=>{ const out={}; Object.keys(widgets).forEach(fid=>out[fid]=widgets[fid].get()); const lf=(body.querySelector('#leadsFunnelSel')||{}).value; const igf=(body.querySelector('#igFunnelSel')||{}).value; const sbf=!!(body.querySelector('#scopeByFunnel')||{}).checked; const rr=await api('/api/admin/lead-pool',{method:'POST',body:JSON.stringify({pools:out,leads_funnel:lf,ig_funnel:igf,scope_by_funnel:sbf})}); if(rr.ok)toast('Сохранено','i-check2'); else toast(rr.status===403?'Нужен админ':'Ошибка','i-x','#dc2626'); };
  })();
  return p;
}
function igPanel(){
  const panel=el(`<div class="panel section-gap" style="margin-top:0">
    <button class="panel-h" data-ig="toggle" style="width:100%;text-align:left;background:none;cursor:pointer">
      <span style="width:44px;height:44px;border-radius:12px;background:linear-gradient(135deg,#f58529,#dd2a7b,#8134af);color:#fff;display:grid;place-items:center;font-weight:800;font-size:14px;flex:none">IG</span>
      <span style="flex:1;min-width:0"><span style="display:block;font-weight:700;font-size:15px">Instagram · Wazzup</span><span class="muted" data-ig="sub" style="font-size:12.5px">загрузка…</span></span>
      <span class="muted" data-ig="chev" style="font-size:12.5px;font-weight:600;flex:none;display:flex;align-items:center;gap:5px">${ic('i-cog','sm')} Управление</span>
    </button>
    <div class="panel-b" data-ig="body" style="display:none">
      <div class="note" style="display:block;line-height:1.55">${ic('i-info','sm')} Instagram Direct подключается через агрегатор <b>Wazzup24</b>. Заведи там Instagram (бизнес-аккаунт + страница Facebook), возьми <b>API-ключ</b> (Настройки → API) и вставь сюда. Входящие из Директа станут лидами. Воронку для них выбери в блоке «Распределение лидов» → «Заявки из Instagram».</div>
      <div class="fld" style="margin-top:14px"><label>API-ключ Wazzup</label><input data-ig="key" type="password" autocomplete="off" placeholder="вставь API-ключ из Wazzup" style="width:100%;background:var(--bg2);border:1px solid var(--line);border-radius:8px;color:var(--txt);padding:9px 11px"></div>
      <label style="font-size:11px;text-transform:uppercase;letter-spacing:.4px;color:var(--muted)">Адрес вебхука (указывается в Wazzup)</label>
      <div class="row" style="gap:6px;margin:4px 0 2px"><input data-ig="wh" readonly value="" style="flex:1;font-size:12px;background:var(--bg2);border:1px solid var(--line);border-radius:8px;color:var(--txt);padding:8px 10px"><button class="btn sm" data-ig="copy">Копировать</button></div>
      <button class="btn primary" data-ig="save" style="margin-top:14px">Сохранить</button>
    </div></div>`);
  const tog=panel.querySelector('[data-ig=toggle]'), body=panel.querySelector('[data-ig=body]'), chev=panel.querySelector('[data-ig=chev]'), sub=panel.querySelector('[data-ig=sub]');
  const setOpen=(o)=>{ body.style.display=o?'':'none'; chev.innerHTML=`${ic('i-cog','sm')} ${o?'Свернуть':'Управление'}`; };
  setOpen(false); tog.onclick=()=>setOpen(body.style.display==='none');
  (async()=>{ const r=await api('/api/admin/wazzup/settings');
    if(r&&r.ok){ const chN=(r.data.channels||[]).length; sub.textContent=r.data.configured?(chN?(chN+' Instagram · подключено'):'ключ сохранён · канал не найден'):'не подключено'; const wh=panel.querySelector('[data-ig=wh]'); if(wh)wh.value=r.data.webhook_url||''; if(r.data.configured){const k=panel.querySelector('[data-ig=key]'); if(k)k.placeholder='••• ключ сохранён (пусто = не менять)';} }
    else sub.textContent=r.status===403?'нужен админ':'нет связи'; })();
  panel.querySelector('[data-ig=copy]').onclick=()=>{ const v=(panel.querySelector('[data-ig=wh]')||{}).value||''; navigator.clipboard.writeText(v).then(()=>toast('Скопировано','i-check2')).catch(()=>{}); };
  panel.querySelector('[data-ig=save]').onclick=async()=>{ const key=panel.querySelector('[data-ig=key]').value.trim(); const b={}; if(key)b.api_key=key; const r=await api('/api/admin/wazzup/settings',{method:'PUT',body:JSON.stringify(b)}); if(r.ok){ const d=r.data||{}; if(d.configured){ sub.textContent=(d.channels||0)+' Instagram · вебхук '+(d.webhook_registered?'зарегистрирован':'НЕ зарегистрирован'); toast(d.webhook_registered?('Подключено · каналов: '+(d.channels||0)):'Ключ сохранён, но вебхук не зарегистрирован — проверь ключ','i-'+(d.webhook_registered?'check2':'x'),d.webhook_registered?'':'#dc2626'); } else { sub.textContent='не подключено'; toast('Сохранено','i-check2'); } } else toast(r.status===403?'Нужен админ':'Ошибка','i-x','#dc2626'); };
  return panel;
}
PAGES.integrations=(c)=>{
  if(hasSection('integrations')) c.appendChild(greenApiPanel());
  if(hasSection('integrations')) c.appendChild(igPanel());
  if(hasSection('integrations')) c.appendChild(leadsPanel());
  if(hasSection('integrations')) c.appendChild(leadPoolPanel());
  if(hasSection('integrations') && TELEPHONY_ON) c.appendChild(sipPanel());
  c.appendChild(el(`<div class="note section-gap">${ic('i-info','sm')} Поведение при сбоях: 1С недоступен → заказы копятся в очереди, после восстановления — досинхронизация. GreenAPI/Meta недоступны → сотрудники работают с телефонов, синхронизация подхватит.</div>`));
  const syncBox=el(`<div class="panel section-gap"><div class="panel-h"><h3>${ic('i-sync','sm')} Статус синхронизации 1С</h3><span class="ph-sub" id="syncSub" style="margin-left:auto"></span></div>
    <div id="syncBody"><div class="muted2" style="padding:14px;font-size:13px">Загрузка…</div></div></div>`);
  c.appendChild(syncBox);
  c.appendChild(el(`<div class="note section-gap">${ic('i-info','sm')} Продажи и цены синхронизируются <b>инкрементально</b> (только свежие записи по дате) — поэтому «строк в последнем прогоне» по ним небольшое, а в зеркале — вся история. Справочники и товары — полностью. Полная сверка — ночью (04:00–06:00).</div>`));
  loadSyncStatus();
};
async function loadSyncStatus(){
  const body=document.getElementById('syncBody'), sub=document.getElementById('syncSub');
  if(!body) return;
  const fdt=(ms)=>ms?new Date(ms).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'—';
  const r=await api('/api/1c/sync-status');
  if(!r.ok){ if(sub)sub.textContent=r.status===403?'нужен доступ':r.status===401?'войдите':'демо · нет связи'; body.innerHTML='<div class="muted2" style="padding:14px;font-size:13px">Статус доступен с боевыми данными 1С</div>'; return; }
  const d=r.data, ents=d.entities||[], M=d.mirror||{};
  const L={products:'Товары',categories:'Категории',orgs:'Организации',contractors:'Контрагенты',pricetypes:'Виды цен',prices:'Цены',stock:'Остатки',users:'Пользователи',persons:'Физлица',employees:'Сотрудники',stores:'Склады',sales:'Продажи'};
  const mir={products:M.products,contractors:M.contractors,sales:M.sales,prices:M.prices,persons:M.persons,stores:M.stores};
  const incr={sales:1,prices:1};
  if(sub) sub.textContent = ents.length? ('обновлено '+fdt(Math.max(...ents.map(e=>e.last_sync||0)))) : '';
  if(!ents.length){ body.innerHTML='<div class="muted2" style="padding:14px;font-size:13px">Синхронизация ещё не запускалась</div>'; return; }
  body.innerHTML='<table class="tbl"><thead><tr><th>Сущность</th><th>Последняя синхр.</th><th class="num">Строк в посл. прогоне</th><th class="num">Всего в зеркале</th></tr></thead><tbody>'+
    ents.map(e=>`<tr><td>${esc(L[e.entity]||e.entity)}${incr[e.entity]?' <span class="tag green" style="font-size:9px;vertical-align:middle">инкр.</span>':''}</td>
      <td class="muted2">${fdt(e.last_sync)}</td>
      <td class="num">${(e.last_run_rows||0).toLocaleString('ru-RU')}</td>
      <td class="num">${mir[e.entity]!=null?mir[e.entity].toLocaleString('ru-RU'):'<span class="muted2">—</span>'}</td></tr>`).join('')+
    '</tbody></table>';
}

// ---------- SETTINGS ----------
async function loadStages(){
  try{ const r=await api('/api/settings/stages'); if(r&&r.ok&&r.data){
    if(Array.isArray(r.data.funnels)&&r.data.funnels.length) FUNNELS=r.data.funnels;
    if(Array.isArray(r.data.sources)&&r.data.sources.length) DEAL_SOURCES=r.data.sources;
    FUNNELS.forEach(fn=>{ if(Array.isArray(r.data[fn.id])&&r.data[fn.id].length) STAGES[fn.id]=r.data[fn.id]; });
    if(!FUNNELS.some(f=>f.id===state.funnel)) state.funnel=FUNNELS[0].id;
  } }catch(e){}
}
// Управление воронками (создать/переименовать/удалить)
function funnelsManageModal(){
  const bg=openModal(`<div class="modal-h"><div><h3>Воронки</h3><div class="mh-sub">создание, переименование, удаление</div></div><button class="x" id="fmX">${ic('i-x')}</button></div>
  <div class="modal-b" id="fmBody"></div>
  <div class="modal-f"><button class="btn" id="fmClose">Закрыть</button><button class="btn primary" id="fmAdd">${ic('i-plus','sm')} Добавить воронку</button></div>`);
  const close=()=>{ closeModal(); if(state.page==='funnels') renderPage(); };
  bg.querySelector('#fmX').onclick=close; bg.querySelector('#fmClose').onclick=close;
  function render(){
    bg.querySelector('#fmBody').innerHTML='<table class="tbl"><tbody>'+FUNNELS.map(f=>{
      const builtin=(f.id==='b2c'||f.id==='b2b');
      return `<tr><td><b>${esc(f.name)}</b>${builtin?' <span class="muted2" style="font-size:11px">встроенная</span>':''}</td><td style="text-align:right;white-space:nowrap"><button class="btn sm fm-ren" data-id="${esc(f.id)}" data-name="${esc(f.name)}">Переименовать</button>${builtin?'':`<button class="btn sm fm-del" data-id="${esc(f.id)}" data-name="${esc(f.name)}" style="margin-left:6px">Удалить</button>`}</td></tr>`;
    }).join('')+'</tbody></table><div class="muted2" style="padding:10px 2px;font-size:11.5px">Новой воронке задаются дефолтные этапы — настройте их в Настройки → этапы. Встроенные B2C/B2B удалить нельзя.</div>';
    bg.querySelectorAll('.fm-ren').forEach(b=>b.onclick=async()=>{ const nv=prompt('Новое название воронки:',b.dataset.name); if(!nv||!nv.trim())return; const r=await api('/api/settings/funnels/rename',{method:'POST',body:JSON.stringify({id:b.dataset.id,name:nv.trim()})}); if(!r.ok){toast((r.data&&r.data.error)||'Ошибка','i-x','#dc2626');return;} await loadStages(); render(); toast('Переименовано','i-check2'); });
    bg.querySelectorAll('.fm-del').forEach(b=>b.onclick=async()=>{ if(!confirm('Удалить воронку «'+b.dataset.name+'»? Этапы воронки тоже удалятся.'))return; const r=await api('/api/settings/funnels/delete',{method:'POST',body:JSON.stringify({id:b.dataset.id})}); if(!r.ok){toast((r.data&&r.data.error)||'Ошибка','i-x','#dc2626');return;} await loadStages(); if(state.funnel===b.dataset.id)state.funnel=(FUNNELS[0]||{id:'b2c'}).id; render(); toast('Воронка удалена','i-check2'); });
  }
  render();
  bg.querySelector('#fmAdd').onclick=async()=>{ const nm=prompt('Название новой воронки:'); if(!nm||!nm.trim())return; const r=await api('/api/settings/funnels/create',{method:'POST',body:JSON.stringify({name:nm.trim()})}); if(!r.ok){toast((r.data&&r.data.error)||'Ошибка','i-x','#dc2626');return;} await loadStages(); render(); toast('Воронка создана — настройте этапы в Настройках','i-check2'); };
}
// Редактор этапов воронок (Настройки): добавить/переименовать/удалить + сохранить в D1
function buildStageEditor(){
  const box=document.getElementById('stageEditor'); if(!box) return;
  const funnels=FUNNELS.map(f=>[f.id,f.name]);
  const work={}, won={}; funnels.forEach(([f])=>{ work[f]=(STAGES[f]||[]).slice(); won[f]=new Set(); });
  function render(){
    box.innerHTML = funnels.map(([f,label])=>`
      <div data-f="${f}" style="margin-bottom:18px">
        <div style="font-weight:600;margin-bottom:8px">${label}</div>
        <div class="chips" style="margin-bottom:10px">${work[f].map((s,i)=>`<span class="chip on" style="display:inline-flex;align-items:center;gap:6px${won[f].has(s)?';border-color:#16a34a':''}"><span data-mv="${i}|-1" style="cursor:pointer;opacity:${i===0?'.2':'.6'}" title="Левее">‹</span><span data-ren="${i}" style="cursor:pointer">${esc(s)}</span><span data-won="${i}" title="Этап закрытия — создаёт заказ" style="cursor:pointer;opacity:${won[f].has(s)?'1':'.3'}">🏁</span><span data-mv="${i}|1" style="cursor:pointer;opacity:${i===work[f].length-1?'.2':'.6'}" title="Правее">›</span><span data-del="${i}" style="cursor:pointer;opacity:.6" title="Удалить">✕</span></span>`).join('')}</div>
        <div class="row" style="gap:8px;align-items:center"><input data-add placeholder="Новый этап" style="max-width:240px;background:var(--bg2);border:1px solid var(--line);border-radius:8px;color:var(--txt);padding:8px 10px"><button class="btn sm" data-addbtn>${ic('i-plus','sm')} Добавить</button><button class="btn sm primary" data-save style="margin-left:auto">${ic('i-check2','sm')} Сохранить ${label}</button></div>
      </div>`).join('') + `<div class="muted2" style="font-size:11.5px">Клик по названию — переименовать, ‹ › — порядок, ✕ — удалить, 🏁 — этап закрытия (создаёт заказ). После «Сохранить» применяется в воронке.</div>`;
    funnels.forEach(([f,label])=>{
      const blk=box.querySelector('[data-f="'+f+'"]');
      blk.querySelectorAll('[data-del]').forEach(d=>d.onclick=()=>{ const i=+d.dataset.del; won[f].delete(work[f][i]); work[f].splice(i,1); render(); });
      blk.querySelectorAll('[data-ren]').forEach(rn=>rn.onclick=()=>{ const i=+rn.dataset.ren, oldn=work[f][i]; const nv=prompt('Переименовать этап:', oldn); if(nv&&nv.trim()){ work[f][i]=nv.trim(); if(won[f].has(oldn)){won[f].delete(oldn);won[f].add(nv.trim());} render(); } });
      blk.querySelectorAll('[data-won]').forEach(w=>w.onclick=()=>{ const s=work[f][+w.dataset.won]; if(won[f].has(s))won[f].delete(s); else won[f].add(s); render(); });
      blk.querySelectorAll('[data-mv]').forEach(m=>m.onclick=()=>{ const p=m.dataset.mv.split('|'); const i=+p[0], j=i+(+p[1]); if(j<0||j>=work[f].length)return; const t=work[f][i]; work[f][i]=work[f][j]; work[f][j]=t; render(); });
      const addInp=blk.querySelector('[data-add]');
      const addFn=()=>{ const v=(addInp.value||'').trim(); if(!v)return; if(work[f].includes(v)){toast('Такой этап уже есть','i-info','#d97706');return;} work[f].push(v); render(); };
      blk.querySelector('[data-addbtn]').onclick=addFn;
      addInp.addEventListener('keydown',e=>{ if(e.key==='Enter'){e.preventDefault();addFn();} });
      blk.querySelector('[data-save]').onclick=async()=>{
        if(!work[f].length){ toast('Нужен хотя бы один этап','i-info','#d97706'); return; }
        const r=await api('/api/settings/stages',{method:'POST',body:JSON.stringify({funnel:f,stages:work[f],won:[...won[f]].filter(x=>work[f].includes(x))})});
        if(!r.ok){ toast(r.data&&r.data.error?r.data.error:'Не удалось сохранить','i-x','#dc2626'); return; }
        STAGES[f]=work[f].slice(); toast('Этапы «'+label+'» сохранены — применятся в воронке','i-check2');
      };
    });
  }
  render();
  api('/api/settings/stages').then(r=>{ if(r&&r.ok&&r.data){
    funnels.forEach(([f])=>{ if(Array.isArray(r.data[f])&&r.data[f].length){ STAGES[f]=r.data[f]; work[f]=r.data[f].slice(); } won[f]=new Set(r.data[f+'_won']||[]); });
    render();
  }});
}

PAGES.settings=(c)=>{
  const wrap=el('<div class="set-wrap"></div>'); c.appendChild(wrap);
  wrap.appendChild(el(`<div class="panel"><div class="panel-h"><h3>Воронки · этапы</h3><span class="ph-sub">добавляйте, переименовывайте, удаляйте — без программиста</span></div><div class="panel-b" id="stageEditor"><div class="muted2" style="font-size:13px">Загрузка…</div></div></div>`));
  buildStageEditor();

  // --- Источники сделок (редактируемый список для поля «Источник») ---
  const srcPanel=el(`<div class="panel"><div class="panel-h"><h3>Источники сделок</h3><span class="ph-sub">список для поля «Источник» в карточке сделки</span></div><div class="panel-b">
    <div class="note blue">${ic('i-info','sm')} Эти варианты видны в выпадашке «Источник». Заказы с сайтов приходят как «Сайт revyline.kg» / «Сайт dentalpharmacy.kg» — они уже в списке.</div>
    <div id="srcList" class="row wrap section-gap" style="gap:8px"></div>
    <div class="row section-gap" style="gap:8px"><input id="srcNew" placeholder="Новый источник" style="flex:1;background:var(--bg2);border:1px solid var(--line);border-radius:8px;color:var(--txt);padding:8px 10px"><button class="btn" id="srcAdd">${ic('i-plus','sm')} Добавить</button></div>
    <div class="row section-gap" style="justify-content:flex-end"><button class="btn primary" id="srcSave">${ic('i-check2','sm')} Сохранить</button></div>
  </div></div>`);
  let srcArr=[...DEAL_SOURCES];
  const renderSrc=()=>{ const l=srcPanel.querySelector('#srcList'); l.innerHTML=srcArr.map((s,i)=>`<span style="display:inline-flex;align-items:center;gap:6px;background:var(--bg2);border:1px solid var(--line);border-radius:8px;padding:5px 9px;font-size:13px">${esc(s)} <span data-rm="${i}" title="Убрать" style="cursor:pointer;color:#dc2626;font-weight:700">✕</span></span>`).join('')||'<span class="muted2" style="font-size:13px">Список пуст</span>'; l.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{ srcArr.splice(+b.dataset.rm,1); renderSrc(); }); };
  renderSrc();
  srcPanel.querySelector('#srcAdd').onclick=()=>{ const i=srcPanel.querySelector('#srcNew'); const v=(i.value||'').trim(); if(!v)return; if(!srcArr.includes(v))srcArr.push(v); i.value=''; renderSrc(); };
  srcPanel.querySelector('#srcNew').onkeydown=(e)=>{ if(e.key==='Enter'){ e.preventDefault(); srcPanel.querySelector('#srcAdd').click(); } };
  srcPanel.querySelector('#srcSave').onclick=async()=>{ const r=await api('/api/admin/deal-sources',{method:'POST',body:JSON.stringify({sources:srcArr})}); if(r.ok){ DEAL_SOURCES=r.data.sources||srcArr; srcArr=[...DEAL_SOURCES]; renderSrc(); toast('Источники сохранены','i-check2'); } else toast((r.data&&r.data.error)||'Ошибка','i-x','#dc2626'); };
  wrap.appendChild(srcPanel);

  // --- Курс валюты: ручной ввод + авто из НБ КР ---
  const fxPanel=el(`<div class="panel"><div class="panel-h"><h3>Курс валюты · сом ↔ рубль</h3><span class="ph-sub">ручной ввод или авто (НБ КР)</span></div><div class="panel-b">
    <div class="note blue">${ic('i-info','sm')} В проде пересчёт валют выполняет 1С по курсу НБ КР. Здесь можно задать курс вручную (сохранится в браузере) или подтянуть из НБ КР.</div>
    <div class="row wrap section-gap" style="gap:12px;align-items:flex-end">
      <div class="fld" style="margin:0"><label>1 сом = ₽</label><input data-fx="rate" type="number" step="0.01" min="0" style="width:130px" value="${DB.fx.RUB}"></div>
      <button class="btn primary" data-fx="save">${ic('i-check2','sm')} Сохранить</button>
      <button class="btn" data-fx="nbkr">${ic('i-sync','sm')} Обновить из НБ КР</button>
    </div>
    <div class="muted2" data-fx="info" style="font-size:12px;margin-top:10px">Текущий курс: 1 сом = ${DB.fx.RUB} ₽</div>
  </div></div>`);
  const fxInput=fxPanel.querySelector('[data-fx=rate]');
  const fxInfo=fxPanel.querySelector('[data-fx=info]');
  fxPanel.querySelector('[data-fx=save]').onclick=()=>{
    const v=parseFloat(fxInput.value);
    if(!(v>0)){ toast('Введите корректный курс','i-info','#d97706'); return; }
    setFxRub(v); fxInfo.textContent='Курс сохранён: 1 сом = '+v+' ₽ (вручную)'; toast('Курс сохранён','i-money');
  };
  fxPanel.querySelector('[data-fx=nbkr]').onclick=async()=>{
    fxInfo.textContent='Запрос курса из НБ КР…';
    const r=await api('/api/fx');
    if(r.ok && r.data && r.data.rub>0){
      setFxRub(r.data.rub); fxInput.value=r.data.rub;
      fxInfo.textContent='Курс из НБ КР: 1 сом = '+r.data.rub+' ₽'+(r.data.date?(' · '+r.data.date):'');
      toast('Курс обновлён из НБ КР','i-sync');
    } else {
      fxInfo.textContent='Авто-курс заработает после подключения backend/1С (эндпоинт /api/fx). Пока задайте вручную.';
      toast('Авто-курс — нужен backend/1С','i-info','#d97706');
    }
  };
  wrap.appendChild(fxPanel);

  // --- Накопительная система: пороги уровней ---
  const loyPanel=el(`<div class="panel"><div class="panel-h"><h3>Накопительная система · уровни</h3><span class="ph-sub">порог накоплений (сом) → % кэшбека</span></div><div class="panel-b" id="loyTiers"><div class="muted2" style="font-size:13px">Загрузка…</div></div></div>`);
  wrap.appendChild(loyPanel);
  (async()=>{
    const box=loyPanel.querySelector('#loyTiers');
    const r=await api('/api/loyalty/tiers');
    if(!r.ok){ box.innerHTML='<div class="muted2" style="font-size:13px">'+(r.status===403?'Доступно только администратору':'Не удалось загрузить уровни')+'</div>'; return; }
    let tiers=(r.data.tiers||[]).map(t=>({min:t.min,pct:t.pct}));
    function render(){
      box.innerHTML=`<div class="note blue">${ic('i-info','sm')} Уровень присваивается по сумме покупок клиента из 1С: накопил ≥ порога → получает соответствующий % кэшбека. Применяется и в карточке клиента, и в разделе «Накопительная».</div>
        <div id="loyRows" style="display:flex;flex-direction:column;gap:8px;margin-top:12px"></div>
        <div class="row" style="gap:10px;margin-top:12px"><button class="btn sm" id="loyAdd">${ic('i-plus','sm')} Добавить уровень</button><div class="spacer"></div><button class="btn primary" id="loySave">${ic('i-check2','sm')} Сохранить</button></div>`;
      const rows=box.querySelector('#loyRows');
      rows.innerHTML=tiers.length?tiers.map((t,i)=>`<div class="row" style="gap:10px;align-items:center;flex-wrap:wrap" data-i="${i}">
        <span class="muted2" style="width:74px;font-size:12px">Уровень ${i+1}</span>
        <div class="fld-in" style="margin:0">от&nbsp;<input type="number" min="0" step="1000" value="${t.min}" data-lt="min" style="width:120px">&nbsp;сом</div>
        <div class="fld-in" style="margin:0"><input type="number" min="0" max="100" step="1" value="${t.pct}" data-lt="pct" style="width:56px">&nbsp;% кэшбек</div>
        <button class="btn sm" data-lt="del" title="Удалить уровень" style="color:var(--red)">${ic('i-x','sm')}</button>
      </div>`).join(''):'<div class="muted2" style="font-size:12px">Нет уровней — добавьте хотя бы один.</div>';
      rows.querySelectorAll('[data-i]').forEach(row=>{ const i=+row.dataset.i;
        row.querySelector('[data-lt=min]').oninput=e=>{ tiers[i].min=parseInt(e.target.value,10)||0; };
        row.querySelector('[data-lt=pct]').oninput=e=>{ tiers[i].pct=parseFloat(e.target.value)||0; };
        row.querySelector('[data-lt=del]').onclick=()=>{ tiers.splice(i,1); render(); };
      });
      box.querySelector('#loyAdd').onclick=()=>{ const last=tiers[tiers.length-1]; tiers.push({min:last?last.min*2:10000,pct:last?last.pct+2:3}); render(); };
      box.querySelector('#loySave').onclick=async()=>{
        const clean=tiers.map(t=>({min:parseInt(t.min,10)||0,pct:parseFloat(t.pct)||0})).filter(t=>t.min>0&&t.pct>0).sort((a,b)=>a.min-b.min);
        if(!clean.length){ toast('Нужен хотя бы один уровень (порог и %)','i-info','#d97706'); return; }
        const rr=await api('/api/loyalty/tiers',{method:'POST',body:JSON.stringify({tiers:clean})});
        if(!rr.ok){ toast((rr.data&&rr.data.error)||'Не удалось сохранить','i-x','#dc2626'); return; }
        tiers=(rr.data.tiers||[]).map(t=>({min:t.min,pct:t.pct})); render(); toast('Уровни сохранены','i-check2');
      };
    }
    render();
  })();

};

// ---------- currency ----------
// Курс рубля: ручной override из localStorage имеет приоритет над демо-значением.
function setFxRub(v){ DB.fx.RUB=v; try{ localStorage.setItem('pharmaFxRub', String(v)); }catch(e){} }
try{ const _r=parseFloat(localStorage.getItem('pharmaFxRub')); if(_r>0) DB.fx.RUB=_r; }catch(e){}
$('#curSeg').querySelectorAll('button').forEach(b=>b.onclick=()=>{
  $('#curSeg').querySelectorAll('button').forEach(x=>x.classList.remove('on'));b.classList.add('on');
  state.cur=b.dataset.cur;renderPage();toast('Валюта: '+(state.cur==='KGS'?'сом (Кыргызстан)':'рубль'),'i-money');});

// ---------- theme ----------
function applyTheme(t){
  state.theme=t;
  document.body.classList.toggle('light',t==='light');
  $('#themeBtn')?.querySelector('use')?.setAttribute('href',t==='light'?'#i-moon':'#i-sun');
  try{localStorage.setItem('pllatoTheme',t);}catch(e){}
}
$('#themeBtn').onclick=()=>{const t=state.theme==='light'?'dark':'light';applyTheme(t);
  toast('Тема: '+(t==='light'?'светлая':'тёмная'),t==='light'?'i-sun':'i-moon','var(--accent)');};

// ---------- Документы CRM (подшивка) ----------
// Реестр документов проекта. Файлы лежат в app/pharmacy/docs/.
// Сюда же подшиваем все будущие документы (протоколы, КП, ТЗ, инструкции).
const DOCS = [
  { id:'zadachi-2026-06-02', title:'Задачи проекта', date:'02.06.2026',
    desc:'Список задач по итогам встречи (скелет + интеграции)', file:'docs/zadachi-2026-06-02.pdf',
    type:'PDF', size:'0,3 МБ' },
  { id:'protocol-2026-06-02', title:'Протокол встречи', date:'02.06.2026',
    desc:'Обзор и утверждение скелета CRM', file:'docs/protocol-2026-06-02.pdf',
    type:'PDF', size:'0,5 МБ' },
];
function docEsc(s){return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function renderDocsPop(){
  const pop=$('#docsPop'); if(!pop) return;
  const rows = DOCS.length ? DOCS.map(d=>`
    <a class="doc-row" href="${docEsc(d.file)}" target="_blank" rel="noopener" title="Открыть: ${docEsc(d.title)}">
      <div class="di">${docEsc(d.type||'PDF')}</div>
      <div style="min-width:0">
        <div class="dt">${docEsc(d.title)}</div>
        <div class="ds">${docEsc(d.date)} · ${docEsc(d.desc)} · ${docEsc(d.size||'')}</div>
      </div>
      <span class="dl">${ic('i-eye','sm')}</span>
    </a>`).join('')
    : `<div class="dp-empty">Документов пока нет</div>`;
  pop.innerHTML =
    `<div class="dp-h"><b>Документы</b><span class="dp-cnt">${DOCS.length} ${plural(DOCS.length,'файл','файла','файлов')}</span></div>`
    + rows
    + `<div class="dp-foot">Все документы проекта подшиваются здесь</div>`;
}
function toggleDocsPop(force){
  const pop=$('#docsPop'); if(!pop) return;
  const show = force!=null ? force : pop.hidden;
  if(show){ renderDocsPop(); placeDocsPop($('#docsBtn'), pop); }
  pop.hidden = !show;
}
$('#docsBtn')?.addEventListener('click',e=>{e.stopPropagation();toggleDocsPop();});
document.addEventListener('click',e=>{
  const p=$('#docsPop');
  if(p && !p.hidden && !e.target.closest('.docs-wrap')) p.hidden=true;
});
// На мобиле панели (#docsPop/#bellPop) позиционируем по факт. координате кнопки — иначе right:0 уводит панель за левый край
function placeDocsPop(btn, pop){
  if(!pop) return;
  const mob = window.matchMedia && window.matchMedia('(max-width:760px)').matches;
  if(mob && btn){
    const r=btn.getBoundingClientRect(); const t=Math.round(r.bottom)+6;
    pop.style.position='fixed'; pop.style.top=t+'px'; pop.style.left='8px'; pop.style.right='8px';
    pop.style.width='auto'; pop.style.maxWidth='none';
    pop.style.maxHeight='calc(100vh - '+(t+12)+'px)'; pop.style.overflowY='auto';
  } else {
    ['position','top','left','right','width','maxWidth','maxHeight','overflowY'].forEach(p=>pop.style[p]='');
  }
}
// ---------- Уведомления (колокольчик): события + мои дедлайны ----------
let __prevUnread=null;
function notifBeep(){ try{ const ac=window.__ac; if(!ac)return; if(ac.state==='suspended')ac.resume(); const t=ac.currentTime; [[660,0],[880,.13]].forEach(([f,d])=>{ const o=ac.createOscillator(),g=ac.createGain(); o.type='sine'; o.frequency.value=f; o.connect(g); g.connect(ac.destination); g.gain.setValueAtTime(.0001,t+d); g.gain.exponentialRampToValueAtTime(.18,t+d+.02); g.gain.exponentialRampToValueAtTime(.0001,t+d+.22); o.start(t+d); o.stop(t+d+.24); }); }catch(e){} }
function flashBell(){ const b=document.getElementById('bellBtn'); if(b){ b.style.transition='transform .15s'; b.style.transform='scale(1.3)'; setTimeout(()=>{b.style.transform='';},220); } }
async function loadNotifications(){
  const r=await api('/api/notifications'); if(!r||!r.ok)return;
  window.__notif=r.data; const dot=document.getElementById('bellDot');
  const unread=r.data.unread||0;
  if(dot) dot.hidden=(unread+((r.data.items||[]).length))===0;
  if(__prevUnread!==null && unread>__prevUnread){ notifBeep(); flashBell(); } // прилетело новое → звук + анимация
  __prevUnread=unread;
}
// разблокировать аудио после первого клика (автоплей-политика браузеров)
document.addEventListener('click',function(){ try{ window.__ac=window.__ac||new (window.AudioContext||window.webkitAudioContext)(); if(window.__ac.state==='suspended')window.__ac.resume(); }catch(e){} },{once:true});
function notifAgo(ts){ const s=Math.floor((Date.now()-(ts||0))/1000); if(s<60)return 'только что'; if(s<3600)return Math.floor(s/60)+' мин назад'; if(s<86400)return Math.floor(s/3600)+' ч назад'; return new Date(ts).toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit'}); }
function notifGoEvent(ev){ const pop=document.getElementById('bellPop'); if(pop)pop.hidden=true; if(ev.link_type==='deal'&&ev.link_id) go('funnels',ev.link_id); else if(ev.link_type==='task') go('tasks'); }
function renderBellPop(){
  const pop=document.getElementById('bellPop'); if(!pop)return;
  const d=window.__notif||{}, items=d.items||[], events=d.events||[];
  const icon=t=>t==='task'?'📋':t==='deal'?'🤝':t==='done'?'✅':t==='order'?'🛒':t==='wa_call'?'📞':'🔔';
  let h=`<div class="dp-h"><b>Уведомления</b><span class="dp-cnt">${d.unread||0} новых</span></div>`;
  h+=events.length?events.map(ev=>`<a class="doc-row" data-ev="${esc(ev.id)}" ${ev.read?'':'style="background:rgba(16,185,129,.07)"'}><div class="di" style="background:rgba(16,185,129,.15);color:var(--accent)">${icon(ev.type)}</div><div style="min-width:0"><div class="dt">${esc(ev.title||'')}${ev.body?(' · '+esc(ev.body)):''}</div><div class="ds">${esc(notifAgo(ev.created_at))}</div></div></a>`).join(''):'<div class="dp-empty">Новых уведомлений нет</div>';
  if(items.length){ h+=`<div style="font-size:10px;text-transform:uppercase;letter-spacing:.5px;color:var(--muted);padding:9px 14px 4px">Дедлайны задач</div>`+items.map(t=>{const od=t.kind==='overdue';return `<a class="doc-row" data-tgo="1"><div class="di" style="background:${od?'var(--red-soft)':'var(--amber-soft)'};color:${od?'var(--red)':'var(--amber)'};font-size:15px">${od?'!':'⏰'}</div><div style="min-width:0"><div class="dt">${esc(t.title)}</div><div class="ds">${od?'просрочено':'скоро'} · ${esc(fmtDue(t.due_at))}${t.client_name?(' · '+esc(t.client_name)):''}</div></div></a>`;}).join(''); }
  pop.innerHTML=h;
  pop.querySelectorAll('[data-ev]').forEach(a=>a.onclick=()=>{ const ev=events.find(x=>x.id===a.dataset.ev); if(ev)notifGoEvent(ev); });
  pop.querySelectorAll('[data-tgo]').forEach(a=>a.onclick=()=>{ pop.hidden=true; go('tasks'); });
  if(window.pushFooter)window.pushFooter(pop);
}
document.getElementById('bellBtn')?.addEventListener('click',async e=>{ e.stopPropagation(); const pop=document.getElementById('bellPop'),dp=document.getElementById('docsPop'); if(dp)dp.hidden=true; if(!pop)return; const show=pop.hidden; if(show){ await loadNotifications(); renderBellPop(); placeDocsPop(document.getElementById('bellBtn'), pop); if((window.__notif||{}).unread){ api('/api/notifications/read',{method:'POST'}); window.__notif.unread=0; const dot=document.getElementById('bellDot'); if(dot&&!(((window.__notif||{}).items)||[]).length)dot.hidden=true; } } pop.hidden=!show; });
document.addEventListener('click',e=>{ const p=document.getElementById('bellPop'); if(p&&!p.hidden&&!e.target.closest('.docs-wrap')) p.hidden=true; });
setInterval(()=>{ if(AUTH&&AUTH.token) loadNotifications(); }, 60000);
// ── Глобальный поиск в шапке: клиенты + товары ──
(function(){
  const inp=document.getElementById('topSearch'), pop=document.getElementById('topSearchPop');
  if(!inp||!pop) return;
  let tmr=null, seq=0;
  const close=()=>{ pop.hidden=true; pop.innerHTML=''; };
  async function run(){
    const q=inp.value.trim(); const my=++seq;
    if(q.length<2){ close(); return; }
    pop.hidden=false; pop.innerHTML='<div class="sp-empty">Поиск…</div>';
    const [cl,pr]=await Promise.all([
      api('/api/1c/contractors?limit=6&q='+encodeURIComponent(q)),
      api('/api/1c/products?limit=6&q='+encodeURIComponent(q)),
    ]);
    if(my!==seq) return;
    const clients=(cl&&cl.ok&&cl.data&&cl.data.items)||[];
    const prods=(pr&&pr.ok&&pr.data&&pr.data.items)||[];
    let h='';
    if(clients.length) h+='<div class="sp-sec">Клиенты</div>'+clients.map((c,i)=>`<div class="sp-row" data-cl="${i}"><span class="avatar-xs" style="background:${avBg(c.name||'?')}">${esc(initials(c.name||'?'))}</span><div style="min-width:0"><div class="sp-nm">${esc(c.name||'—')}</div><div class="sp-sub">${esc(c.phone||'')}${c.segment?(' · '+esc(String(c.segment).toUpperCase())):''}${c.pending?' · черновик':''}</div></div></div>`).join('');
    if(prods.length) h+='<div class="sp-sec">Товары</div>'+prods.map((p,i)=>`<div class="sp-row" data-pr="${i}"><span class="sp-ic">📦</span><div style="min-width:0"><div class="sp-nm">${esc(p.name||'—')}</div><div class="sp-sub">код ${esc(p.code||'—')}${p.stock!=null?(' · остаток '+p.stock):''}${p.price!=null?(' · '+money(p.price)):''}</div></div></div>`).join('');
    pop.innerHTML=h||'<div class="sp-empty">Ничего не найдено</div>';
    pop.querySelectorAll('[data-cl]').forEach(x=>x.onclick=()=>{ const c=clients[+x.dataset.cl]; close(); inp.value=''; go('clients'); if(c&&!c.pending) contractorModal(c); });
    pop.querySelectorAll('[data-pr]').forEach(x=>x.onclick=()=>{ close(); inp.value=''; go('catalog'); });
  }
  inp.addEventListener('input',()=>{ clearTimeout(tmr); tmr=setTimeout(run,300); });
  inp.addEventListener('keydown',e=>{ if(e.key==='Escape'){ close(); inp.blur(); } });
  document.addEventListener('click',e=>{ if(!e.target.closest('.search')) close(); });
})();

// ============================================================
//  Плавающий виджет чатов (нижний правый угол) — как в ELC CRM.
//  Кружок 💬 → панель со списком диалогов по каналам → переписка
//  с композером. Данные демо-мокапа: DB.threads / DB.channels.
// ============================================================
const cwEsc = (s)=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const CW = { open:false, view:'list', thread:null, threads:null, source:'demo' };

// Время для строк виджета: сегодня → ЧЧ:ММ, иначе ДД.ММ.
// ── Редактирование/удаление отправленных сообщений WhatsApp (инбокс + карточка сделки) ──
// Безопасные encode/decode URI: обрезанный эмодзи (одиночный суррогат) роняет encodeURIComponent (URIError).
// Без этого рендер ОДНОГО такого сообщения падал → весь чат зависал на «Загрузка...».
function safeUri(s){ try{ return encodeURIComponent(s==null?'':s); }catch(e){ return encodeURIComponent(String(s==null?'':s).replace(/[\uD800-\uDFFF]/g,'')); } }
function safeDeUri(s){ try{ return decodeURIComponent(s==null?'':s); }catch(e){ return String(s==null?'':s); } }
function msgActBtn(m, tid){ if(!m||m.dir!=='out'||!m.id||m.deleted) return ''; const canEdit=!m.media_key&&(Date.now()-(m.ts||0)<15*60*1000); return `<span class="msg-act" data-tid="${esc(String(tid||''))}" data-mid="${esc(String(m.id))}" data-txt="${safeUri(m.body||'')}" data-cane="${canEdit?1:0}" title="Изменить / удалить">⋯</span>`; }
function msgTxt(m, escFn){ if(m.deleted) return '<i style="opacity:.55">🚫 удалено</i>'; return escFn(m.body||'')+(m.edited_at?' <span style="opacity:.5;font-size:10px">(изм.)</span>':''); }
// Автор исходящего: имя менеджера, ответившего из CRM, либо «с телефона» (отправлено из приложения WhatsApp).
function msgWho(m, escFn){ if(!m || m.dir!=='out') return ''; const a=((m.author||'')+'').trim(); if(!a || a==='WhatsApp') return ' <span style="opacity:.6">· с телефона</span>'; return ' <span style="opacity:.9;font-weight:600">· '+escFn(a)+'</span>'; }
function waMsgEditModal(tid, mid, curText, canEdit, onDone){
  openModal(`<div class="modal-h"><div><h3>Сообщение WhatsApp</h3><div class="mh-sub">${canEdit?'Изменить текст или удалить у клиента':'Правку WhatsApp уже не даёт (прошло 15 мин) — можно удалить'}</div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    ${canEdit?`<textarea id="wmeText" rows="3" style="width:100%;resize:vertical;padding:11px 13px;border-radius:10px;background:var(--bg2);border:1px solid var(--line);color:var(--txt);font-family:inherit;font-size:14px;line-height:1.4">${esc(curText||'')}</textarea><div class="muted2" style="font-size:11.5px;margin-top:6px">У клиента пометится «Изменено». WhatsApp разрешает править только текст и только 15 минут после отправки.</div>`:'<div class="muted2" style="font-size:13px">Это сообщение можно только удалить у клиента.</div>'}
    <div class="row" style="gap:10px;margin-top:15px;flex-wrap:wrap;align-items:center">
      <button class="btn" id="wmeDel" style="color:var(--red);border-color:var(--red)">${ic('i-x','sm')} Удалить у клиента</button>
      <div style="flex:1;min-width:8px"></div>
      <button class="btn" onclick="closeModal()">Отмена</button>
      ${canEdit?`<button class="btn primary" id="wmeSave">${ic('i-check2','sm')} Сохранить</button>`:''}
    </div>
  </div>`);
  const done=()=>{ closeModal(); if(typeof onDone==='function') onDone(); };
  const sv=document.getElementById('wmeSave'); if(sv) sv.onclick=async()=>{ const text=(document.getElementById('wmeText').value||'').trim(); if(!text){ toast('Пустой текст','i-x','#dc2626'); return; } sv.disabled=true; const r=await api('/api/inbox/threads/'+encodeURIComponent(tid)+'/messages/'+encodeURIComponent(mid)+'/edit',{method:'POST',body:JSON.stringify({text})}); sv.disabled=false; if(!r.ok){ toast((r.data&&r.data.error)||'Не удалось изменить','i-x','#dc2626'); return; } toast('Изменено','i-check2'); done(); };
  const dl=document.getElementById('wmeDel'); if(dl) dl.onclick=async()=>{ if(!confirm('Удалить это сообщение у клиента в WhatsApp?')) return; dl.disabled=true; const r=await api('/api/inbox/threads/'+encodeURIComponent(tid)+'/messages/'+encodeURIComponent(mid)+'/delete',{method:'POST'}); dl.disabled=false; if(!r.ok){ toast((r.data&&r.data.error)||'Не удалось удалить','i-x','#dc2626'); return; } toast('Удалено','i-check2'); done(); };
}
document.addEventListener('click',e=>{ const b=e.target&&e.target.closest&&e.target.closest('.msg-act'); if(!b)return; e.stopPropagation(); waMsgEditModal(b.dataset.tid,b.dataset.mid,safeDeUri(b.dataset.txt||''),b.dataset.cane==='1',()=>{ if(typeof window.__waMsgReload==='function') window.__waMsgReload(); }); });
// ── Цитата (ответ на конкретное сообщение WhatsApp) ──
function mediaLabelFront(m){ const t=String(m&&m.media_type||''); if(t.indexOf('image/')===0)return '📷 Фото'; if(t.indexOf('video/')===0)return '🎥 Видео'; if(t.indexOf('audio/')===0)return '🎤 Голосовое'; if(t.indexOf('application/pdf')===0)return '📄 PDF'; if(m&&m.media_key)return '📎 Файл'; return ''; }
function replyMap(msgs){ const b={}; (msgs||[]).forEach(x=>{ if(x&&x.ext_id) b[x.ext_id]=x; }); return b; }
// Бейдж реакций (эмодзи) на сообщении. reactions = JSON {"in":"❤️","out":"👍"} (in — клиент, out — с телефона-шлюза)
function reactionBadgeHtml(m, escFn){
  if(!m || !m.reactions) return '';
  let rx; try{ rx = JSON.parse(m.reactions); }catch(_){ return ''; }
  if(!rx || typeof rx!=='object') return '';
  const ems=[]; if(rx.in) ems.push(rx.in); if(rx.out && rx.out!==rx.in) ems.push(rx.out);
  if(!ems.length) return '';
  const e=escFn||esc;
  const title=[rx.in?('Клиент: '+rx.in):'', rx.out?('Вы: '+rx.out):''].filter(Boolean).join(' · ');
  return `<span class="msg-rx" title="${e(title)}">${e(ems.join(' '))}</span>`;
}
function replyBlockHtml(m, byExt, escFn){
  if(!m || !m.reply_to) return '';
  const q = byExt && byExt[m.reply_to];
  let who='', txt='';
  if(q){ who = q.dir==='out'?'Вы':'Клиент'; txt = q.deleted?'удалено':(((q.body||'').trim())||mediaLabelFront(q)||'сообщение'); }
  else { txt = (m.reply_preview||'сообщение'); }
  const jump = (q&&q.id) ? ` data-goto="${escFn(String(q.id))}" title="Показать сообщение" style="cursor:pointer"` : '';
  return `<div class="reply-q"${jump}>${who?`<b>${escFn(who)}</b> `:''}${escFn(String(txt).slice(0,120))}</div>`;
}
// Клик по цитате → прокрутка к исходному сообщению + подсветка (как в WhatsApp)
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest&&e.target.closest('.reply-q[data-goto]'); if(!b)return;
  e.stopPropagation();
  const goto=b.getAttribute('data-goto');
  const cont=b.closest('.ib-chat, #dmChatMsgs, #cw-msgs')||document;
  let el=null; try{ el=cont.querySelector('[data-mid="'+(window.CSS&&CSS.escape?CSS.escape(goto):goto)+'"]'); }catch(_){}
  if(el){ el.scrollIntoView({behavior:'smooth',block:'center'}); el.classList.add('msg-hl'); setTimeout(()=>el.classList.remove('msg-hl'),1600); }
});
// ── Ответ НА сообщение (цитирование): выбрать сообщение → бар над полём → отправка с quotedMessageId ──
let __replyCtx = null; // {tid, ext, preview, who}
function clearReply(){ __replyCtx=null; document.querySelectorAll('.reply-bar').forEach(x=>x.remove()); }
function msgReplyBtn(m, tid){ if(!m||!m.ext_id||m.deleted) return ''; const who=m.dir==='out'?'Вы':'Клиент'; const prev=((m.body||'').trim())||mediaLabelFront(m)||'сообщение'; return `<span class="msg-reply" data-tid="${esc(String(tid==null?'':tid))}" data-rext="${esc(String(m.ext_id))}" data-rwho="${esc(who)}" data-rprev="${safeUri(String(prev).slice(0,120))}" title="Ответить (цитировать)">↩</span>`; }
function mountReplyBar(tid, scope){
  if(!scope||!scope.querySelector) return;
  const ex=scope.querySelector('.reply-bar'); if(ex) ex.remove();
  if(!__replyCtx || String(__replyCtx.tid)!==String(tid==null?'':tid)) return;
  const comp=scope.querySelector('.chat-input, #dmChatComp, .cw-comp'); if(!comp||!comp.parentNode) return;
  const bar=document.createElement('div'); bar.className='reply-bar';
  bar.innerHTML=`<div class="rb-txt"><b>Ответ · ${esc(__replyCtx.who||'')}</b><span>${esc(String(__replyCtx.preview||'').slice(0,90))}</span></div><button class="rb-x" type="button" title="Отменить">✕</button>`;
  bar.querySelector('.rb-x').onclick=(ev)=>{ ev.stopPropagation(); clearReply(); };
  comp.parentNode.insertBefore(bar, comp);
}
// клик по «↩» на сообщении → режим ответа в этом чате
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest&&e.target.closest('.msg-reply'); if(!b)return;
  e.stopPropagation();
  __replyCtx={ tid:b.getAttribute('data-tid')||'', ext:b.getAttribute('data-rext')||'', who:b.getAttribute('data-rwho')||'', preview:safeDeUri(b.getAttribute('data-rprev')||'') };
  let scope=b.parentElement, comp=null;
  while(scope && scope!==document.body){ comp=scope.querySelector&&scope.querySelector('.chat-input, #dmChatComp, .cw-comp'); if(comp) break; scope=scope.parentElement; }
  if(scope){ mountReplyBar(__replyCtx.tid, scope); const input=scope.querySelector('#ibMsgInput, #dmChatInput, #cw-input'); if(input) input.focus(); }
});
// ── Пикер эмодзи для композеров чата ──
const CHAT_EMOJIS='😀 😃 😄 😁 😆 😂 🤣 🙂 😉 😊 😍 😘 😋 😎 🥳 🤗 🤔 🙄 😴 😅 😢 😭 😡 🥺 🙏 👍 👎 👌 ✌️ 🤝 👏 🙌 💪 👋 ❤️ 🧡 💛 💚 💙 💜 🖤 💖 ✨ ⭐ 🔥 💯 ✅ ❌ ⚠️ 🎉 🎁 🚚 📦 🛒 💊 🦷 😷 📞 💬 ⏰ 💰 📍'.split(' ');
function insertAtCaret(ta, text){
  if(!ta) return;
  const s=(ta.selectionStart==null)?ta.value.length:ta.selectionStart, e=(ta.selectionEnd==null)?ta.value.length:ta.selectionEnd;
  ta.value=ta.value.slice(0,s)+text+ta.value.slice(e);
  const p=s+text.length; try{ ta.selectionStart=ta.selectionEnd=p; }catch(_){}
  ta.focus();
  try{ ta.dispatchEvent(new Event('input',{bubbles:true})); }catch(_){}
}
function emojiPicker(btn, ta){
  const ex=document.getElementById('emojiPop'); if(ex){ ex.remove(); return; }
  const pop=document.createElement('div'); pop.id='emojiPop';
  pop.style.cssText='position:fixed;z-index:99999;background:var(--panel);border:1px solid var(--line);border-radius:12px;box-shadow:0 14px 34px rgba(0,0,0,.45);padding:8px;width:290px;max-height:210px;overflow-y:auto;display:flex;flex-wrap:wrap;gap:1px';
  pop.innerHTML=CHAT_EMOJIS.map(e=>`<button type="button" class="emoji-b" style="font-size:21px;line-height:1;padding:5px 6px;border:none;background:none;cursor:pointer;border-radius:8px">${e}</button>`).join('');
  document.body.appendChild(pop);
  const r=btn.getBoundingClientRect(), pw=290, ph=pop.offsetHeight;
  let left=r.left; if(left+pw>window.innerWidth-8) left=window.innerWidth-pw-8; left=Math.max(8,left);
  let top=r.top-ph-8; if(top<8) top=r.bottom+8;
  pop.style.left=left+'px'; pop.style.top=top+'px';
  pop.querySelectorAll('.emoji-b').forEach(b=>b.onclick=(ev)=>{ ev.stopPropagation(); insertAtCaret(ta, b.textContent); });
  setTimeout(()=>{ const close=(ev)=>{ if(!pop.contains(ev.target)&&ev.target!==btn){ pop.remove(); document.removeEventListener('click',close,true); } }; document.addEventListener('click',close,true); },0);
}
// Медиа докачивается в R2 в фоне (1–3с). Если <img> поймал 404 в этом окне, браузер запоминает битую картинку
// и сам не повторяет. Ретраим загрузку с нарастающей задержкой + cache-bust, пока файл не появится (до 6 попыток).
function waImgRetry(el){
  try{ const n=parseInt(el.getAttribute('data-mret')||'0',10); if(n>=6) return; el.setAttribute('data-mret',String(n+1));
    const base=(el.getAttribute('src')||'').split('?')[0]; setTimeout(()=>{ el.src=base+'?r='+Date.now(); }, 1000*(n+1)); }catch(e){}
}
window.waImgRetry=waImgRetry;
function waMediaHtml(m){
  if(!m||!m.media_key) return '';
  const url=API_BASE+'/api/wa/media/'+encodeURIComponent(m.media_key), t=String(m.media_type||'');
  if(t.indexOf('image/')===0) return `<a href="${url}" target="_blank"><img src="${url}" loading="lazy" data-mret="0" onerror="waImgRetry(this)" style="max-width:230px;max-height:280px;border-radius:9px;display:block;margin-bottom:4px"></a>`;
  if(t.indexOf('video/')===0) return `<video src="${url}" controls style="max-width:230px;border-radius:9px;display:block;margin-bottom:4px"></video>`;
  if(t.indexOf('audio/')===0) return `<audio src="${url}" controls style="display:block;margin-bottom:4px;max-width:230px"></audio>`;
  if(t.indexOf('application/pdf')===0) return `<div style="width:230px;margin-bottom:4px;border:1px solid rgba(0,0,0,.15);border-radius:9px;overflow:hidden;background:#fff">`
    +`<iframe src="${url}#toolbar=0&navpanes=0&view=FitH" loading="lazy" title="PDF" style="width:230px;height:250px;border:0;display:block;pointer-events:none;background:#fff"></iframe>`
    +`<a href="${url}" target="_blank" style="display:flex;align-items:center;gap:6px;padding:7px 9px;font-size:12.5px;color:#166534;background:#f0fdf4;text-decoration:none;font-weight:600">📄 Открыть PDF</a></div>`;
  return `<a href="${url}" target="_blank" style="display:inline-block;margin-bottom:4px">📎 Файл</a>`;
}
// Плашка «Пришёл с рекламы» (Click-to-WhatsApp): ad_ref = JSON {app,url,title,thumb} из вебхука GreenAPI.
function adRefHtml(m){
  if(!m||!m.ad_ref) return '';
  let a; try{ a=JSON.parse(m.ad_ref); }catch(e){ return ''; }
  if(!a||(!a.url&&!a.title)) return '';
  const app=a.app==='instagram'?'Instagram':a.app==='facebook'?'Facebook':'';
  const th=httpUrl(a.thumb), href=httpUrl(a.url);
  const thumb=th?`<img src="${esc(th)}" loading="lazy" style="width:34px;height:34px;border-radius:6px;object-fit:cover;flex:none" onerror="this.style.display='none'">`:'';
  const link=href?`<a href="${esc(href)}" target="_blank" rel="noopener" style="color:#e1306c;font-weight:700;text-decoration:none;white-space:nowrap">Открыть пост ↗</a>`:'';
  return `<div style="display:flex;align-items:center;gap:8px;margin-bottom:5px;padding:6px 8px;border-radius:9px;background:linear-gradient(135deg,rgba(245,133,41,.12),rgba(221,42,123,.12));border:1px solid rgba(221,42,123,.35);font-size:11.5px">${thumb}<span style="flex:1;min-width:0"><b>🔗 Пришёл с рекламы${app?(' '+app):''}</b>${a.title?(' · '+esc(a.title)):''}</span>${link}</div>`;
}
function cwFmtTime(ts){
  if(!ts) return '';
  const d=new Date(ts), now=new Date();
  return d.toDateString()===now.toDateString()
    ? d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})
    : d.toLocaleDateString('ru-RU',{day:'2-digit',month:'short'}); // «23 июл» — не путать с временем 23:07
}
// Полная метка для пузырей сообщений: сегодня — время, иначе дата + реальное время отправки.
function cwFmtTimeFull(ts){
  if(!ts) return '';
  const d=new Date(ts), now=new Date();
  const hm=d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
  if(d.toDateString()===now.toDateString()) return hm;
  return d.toLocaleDateString('ru-RU',{day:'2-digit',month:'short'})+', '+hm;
}
// Нормализованный диалог: {id,name,av,groupKey,groupName,chType,unread,time,last,online,phone,msgs,live,loaded}
function cwNormFromDemo(){
  return DB.threads.map(t=>{
    const ch=DB.channels.find(c=>c.id===t.ch)||{id:t.ch,name:'Прочее',type:'wp'};
    return { id:t.id, name:t.name, av:t.av||avBg(t.name), groupKey:ch.id, groupName:ch.name,
      chType:ch.type, unread:t.unread||0, ts:t.ts||0, time:t.time||'', last:t.last||'', online:t.online,
      msgs:(t.msgs||[]).map(m=>({dir:m.dir,t:m.t,tm:m.tm||''})), live:false, loaded:true };
  });
}
function cwNormFromLive(items){
  return (items||[]).map(it=>({
    id:it.id, name:it.title||it.phone||'Диалог', av:avBg(it.title||it.phone||it.id),
    groupKey:it.ch||'wa', groupName:it.chName||chLabel(it.ch||'wa'), chType:it.ch||'wa',
    unread:it.unread||0, ts:it.last_ts||0, time:cwFmtTime(it.last_ts), last:it.preview||'', online:false,
    phone:it.phone||'', msgs:[], live:true, loaded:false }));
}
// Все диалоги (из CRM; пусто, пока не подключён WhatsApp/нет переписок).
function cwAll(){ return CW.threads || []; }
function cwFindThread(tid){ return cwAll().find(t=>t.id===tid); }
// Подтянуть диалоги из CRM (live). Пусто, пока нет реальных переписок (WhatsApp/IG).
async function cwLoadThreads(){
  const r=await api('/api/inbox/threads');
  CW.source='live';
  CW.threads = (r.ok && r.data && Array.isArray(r.data.items)) ? cwNormFromLive(r.data.items) : [];
}

function cwUnreadTotal(){ return cwAll().reduce((s,t)=>s+(t.unread||0),0); }

function cwEnsureStyles(){
  if(document.getElementById('cw-styles')) return;
  const s=document.createElement('style'); s.id='cw-styles';
  s.textContent=`
  #cw-root{position:fixed;bottom:74px;right:20px;z-index:90;font-family:inherit}
  .cw-fab{width:56px;height:56px;border-radius:28px;background:var(--wa);color:#fff;border:none;cursor:pointer;
    box-shadow:0 6px 20px rgba(0,0,0,.28);display:grid;place-items:center;position:relative;transition:transform .14s}
  .cw-fab:hover{transform:scale(1.06)}
  .cw-fab .svg-i{width:26px;height:26px}
  .cw-fab-badge{position:absolute;top:-3px;right:-3px;background:var(--red);color:#fff;border-radius:12px;min-width:22px;height:22px;
    padding:0 6px;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;border:2px solid var(--bg)}
  .cw-panel{width:380px;max-width:calc(100vw - 36px);height:540px;max-height:calc(100vh - 120px);
    background:var(--panel);border:1px solid var(--line);border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.4);
    display:flex;flex-direction:column;overflow:hidden}
  .cw-head{background:var(--wa);color:#fff;padding:12px 14px;display:flex;align-items:center;gap:10px;flex:0 0 auto}
  .cw-head .cw-title{flex:1;font-weight:700;font-size:14px}
  .cw-head .cw-sub{font-size:11px;opacity:.9;margin-top:1px;font-weight:500}
  .cw-iconbtn{background:rgba(255,255,255,.2);border:none;color:#fff;width:30px;height:30px;border-radius:50%;
    cursor:pointer;display:grid;place-items:center}
  .cw-iconbtn:hover{background:rgba(255,255,255,.35)}
  .cw-iconbtn .svg-i{width:16px;height:16px}
  .cw-body{flex:1;overflow-y:auto;background:var(--bg)}
  .cw-sec{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:8px;padding:7px 14px;
    background:var(--panel2);border-bottom:1px solid var(--line);font-size:11px;font-weight:700;color:var(--muted)}
  .cw-sec .cw-sec-ic{width:14px;height:14px}
  .cw-sec-unread{background:var(--wa);color:#fff;min-width:18px;height:18px;padding:0 5px;border-radius:9px;
    font-size:10px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;margin-left:auto}
  .cw-row{display:flex;gap:10px;padding:10px 14px;border-bottom:1px solid var(--line);cursor:pointer}
  .cw-row:hover{background:var(--panel)}
  .cw-av{width:40px;height:40px;border-radius:50%;color:#fff;display:grid;place-items:center;font-weight:800;font-size:13px;flex:0 0 auto}
  .cw-rbody{flex:1;min-width:0}
  .cw-rname{font-weight:700;font-size:13px;color:var(--txt);display:flex;justify-content:space-between;gap:8px}
  .cw-rtime{font-size:10px;color:var(--muted);flex:0 0 auto;font-weight:600}
  .cw-rprev{font-size:12px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:2px;
    display:flex;align-items:center;gap:6px}
  .cw-rprev span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .cw-runread{background:var(--wa);color:#fff;border-radius:10px;padding:0 6px;font-size:10px;font-weight:800;
    min-width:18px;display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;margin-left:auto}
  .cw-empty{padding:34px 14px;text-align:center;color:var(--muted);font-size:12px}
  .cw-chat-head{display:flex;align-items:center;gap:10px;padding:9px 12px;background:var(--panel2);
    border-bottom:1px solid var(--line);flex:0 0 auto}
  .cw-chat-head .cw-back{background:none;border:none;color:var(--txt);cursor:pointer;width:30px;height:30px;
    display:grid;place-items:center;border-radius:8px}
  .cw-chat-head .cw-back:hover{background:var(--panel)}
  .cw-msgs{flex:1;overflow-y:auto;overflow-x:hidden;min-width:0;padding:12px;display:flex;flex-direction:column;gap:6px;background:var(--bg)}
  .cw-msg{max-width:78%;padding:8px 11px;border-radius:13px;font-size:13px;line-height:1.4;word-wrap:break-word;white-space:pre-wrap;position:relative}
  .cw-msg .cw-mt{font-size:9.5px;opacity:.65;margin-top:3px;text-align:right}
  .cw-msg.in{align-self:flex-start;background:var(--panel2);color:var(--txt);border-bottom-left-radius:4px}
  .cw-msg.out{align-self:flex-end;background:var(--wa);color:#fff;border-bottom-right-radius:4px}
  .cw-msg.ai{align-self:flex-start;background:var(--accent-soft);color:var(--txt);border:1px solid var(--accent);border-bottom-left-radius:4px}
  .cw-ai-tag{font-size:9px;font-weight:800;color:var(--accent);text-transform:uppercase;letter-spacing:.4px;margin-bottom:2px}
  .cw-comp{flex:0 0 auto;padding:9px 10px;background:var(--panel2);border-top:1px solid var(--line);display:flex;gap:7px;align-items:flex-end}
  .cw-comp textarea{flex:1;min-width:0;border:1px solid var(--line);border-radius:10px;padding:8px 11px;font-size:13px;resize:none;
    max-height:100px;font-family:inherit;background:var(--bg);color:var(--txt);outline:none}
  .cw-comp textarea:focus{border-color:var(--wa)}
  .cw-comp .cw-send{background:var(--wa);color:#fff;border:none;border-radius:10px;width:38px;height:38px;
    cursor:pointer;flex:0 0 auto;display:grid;place-items:center}
  .cw-comp .cw-send .svg-i{width:17px;height:17px}
  `;
  document.head.appendChild(s);
}

function initChatWidget(){
  cwEnsureStyles();
  if(!document.getElementById('cw-root')){
    const r=document.createElement('div'); r.id='cw-root'; document.body.appendChild(r);
  }
  cwRender();
  cwLoadThreads().then(()=>cwRender()).catch(()=>{});
}

function cwRender(){
  const root=document.getElementById('cw-root'); if(!root) return;
  if(!CW.open){
    const n=cwUnreadTotal();
    root.innerHTML=`<button class="cw-fab" id="cw-fab" title="Чаты WhatsApp / Instagram">${ic('i-chat')}${n>0?`<span class="cw-fab-badge">${n>99?'99+':n}</span>`:''}</button>`;
    $('#cw-fab',root).onclick=()=>{ CW.open=true; CW.view='list'; cwRender();
      cwLoadThreads().then(()=>{ if(CW.open&&CW.view==='list') cwRender(); }); };
    return;
  }
  if(CW.view==='chat' && CW.thread){ cwRenderChat(root); }
  else { cwRenderList(root); }
}

function cwRenderList(root){
  const all=cwAll();
  const total=all.length, unread=cwUnreadTotal();
  // группируем по каналу, как «📞 Канал» в ELC
  const byCh=new Map();
  all.forEach(t=>{ if(!byCh.has(t.groupKey)) byCh.set(t.groupKey,[]); byCh.get(t.groupKey).push(t); });
  const groups=[...byCh.entries()].map(([key,list])=>{
    const ch={name:list[0].groupName||'Прочее', type:list[0].chType||'wp'};
    const u=list.reduce((s,t)=>s+(t.unread||0),0);
    list.sort((a,b)=>(b.ts||0)-(a.ts||0));   // диалоги по дате — свежие сверху (как в основном инбоксе)
    return {ch,list,unread:u,lastTs:(list[0]&&list[0].ts)||0};
  }).sort((a,b)=>(b.lastTs-a.lastTs)||a.ch.name.localeCompare(b.ch.name,'ru'));

  let body='';
  if(total===0){ body='<div class="cw-empty">📭 Диалогов нет</div>'; }
  else groups.forEach(g=>{
    body+=`<div class="cw-sec"><svg class="svg-i cw-sec-ic" style="color:${chColor(g.ch.type)}"><use href="#${chIcon(g.ch.type)}"/></svg>
      <span>${cwEsc(g.ch.name)}</span>${g.unread>0?`<span class="cw-sec-unread">${g.unread}</span>`:''}</div>`;
    body+=g.list.map(cwRowHtml).join('');
  });

  root.innerHTML=`<div class="cw-panel">
    <div class="cw-head">
      <div style="flex:1"><div class="cw-title">Чаты</div>
        <div class="cw-sub">${total} диалог${total%10===1&&total%100!==11?'':'ов'} · ${unread} непрочит.</div></div>
      <button class="cw-iconbtn" id="cw-close" title="Свернуть">${ic('i-x')}</button>
    </div>
    <div class="cw-body" id="cw-list">${body}</div>
  </div>`;
  $('#cw-close',root).onclick=()=>{ CW.open=false; cwRender(); };
  root.querySelectorAll('.cw-row').forEach(r=>r.onclick=()=>cwOpenThread(r.dataset.tid));
}

function cwRowHtml(t){
  const av=t.av||avBg(t.name);
  const prev=(t.msgs&&t.msgs.length?t.msgs[t.msgs.length-1]:null);
  const tick=(prev&&prev.dir==='out')?'✓ ':'';
  const last=t.last||(prev?prev.t:'');
  return `<div class="cw-row" data-tid="${cwEsc(t.id)}">
    <div class="cw-av" style="background:${av}">${cwEsc(initials(t.name))}</div>
    <div class="cw-rbody">
      <div class="cw-rname"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${cwEsc(t.name)}</span>
        <span class="cw-rtime">${cwEsc(t.time||'')}</span></div>
      <div class="cw-rprev"><span>${cwEsc(tick+last)}</span>${t.unread>0?`<span class="cw-runread">${t.unread}</span>`:''}</div>
    </div></div>`;
}

async function cwOpenThread(tid){
  const t=cwFindThread(tid); if(!t) return;
  CW.thread=tid; CW.view='chat'; cwRender();   // мгновенно открываем (может показать «Загрузка…»)
  t.unread=0;                                   // снять счётчик локально
  if(t.live){
    if(t.id) api('/api/inbox/threads/'+encodeURIComponent(t.id)+'/read',{method:'POST'}).catch(()=>{});
    if(!t.loaded){
      const r=await api('/api/inbox/threads/'+encodeURIComponent(t.id)+'/messages');
      if(r.ok && r.data && Array.isArray(r.data.items)){
        t.msgs=r.data.items.map(m=>({id:m.id,dir:m.dir,body:m.body,ts:m.ts,tm:cwFmtTime(m.ts),media_key:m.media_key,media_type:m.media_type,edited_at:m.edited_at,deleted:m.deleted,ext_id:m.ext_id,reply_to:m.reply_to,reply_preview:m.reply_preview,reactions:m.reactions,ig_post:m.ig_post})); t._sig=r.data.items.length+':'+((r.data.items[r.data.items.length-1]||{}).ts||0);
        t.loaded=true;
      }
      if(CW.open && CW.view==='chat' && CW.thread===tid) cwRender();
    }
  }
}

function cwMsgBubble(m, t, byE){
  const cls=m.dir==='out'?'out':(m.dir==='ai'?'ai':'in');
  const tag=m.dir==='ai'?'<div class="cw-ai-tag">AI-агент</div>':'';
  const bd=(m.body!=null)?m.body:(m.t||'');
  const tm=m.tm||(m.ts?cwFmtTime(m.ts):'');
  const media=m.media_key?waMediaHtml(m):'';
  const act=(m.id&&m.dir==='out')?msgActBtn(m,t.id):'';
  const txt=m.deleted?'<i style="opacity:.55">🚫 удалено</i>':(cwEsc(bd)+(m.edited_at?' <span style="opacity:.5;font-size:10px">(изм.)</span>':''));
  return `<div class="cw-msg ${cls}" data-mid="${cwEsc(String(m.id||''))}" data-ext="${cwEsc(String(m.ext_id||''))}" data-sig="${cwEsc(ibMsgSig(m))}">${tag}${igCommentHtml(m,cwEsc)}${replyBlockHtml(m,byE,cwEsc)}${act}${msgReplyBtn(m,t.id)}${media}${txt}<div class="cw-mt">${cwEsc(tm)}</div>${reactionBadgeHtml(m,cwEsc)}</div>`;
}
function cwRenderChat(root){
  const t=cwFindThread(CW.thread); if(!t){ CW.view='list'; cwRender(); return; }
  const ch={name:t.groupName||'', type:t.chType||'wp'};
  const loading=t.live && !t.loaded;
  const byE=replyMap(t.msgs);
  const msgs=loading ? '<div class="cw-empty">Загрузка…</div>' : (t.msgs||[]).map(m=>cwMsgBubble(m,t,byE)).join('');
  root.innerHTML=`<div class="cw-panel">
    <div class="cw-chat-head">
      <button class="cw-back" id="cw-back" title="К списку" style="font-size:22px;line-height:1">‹</button>
      <div class="cw-av" style="width:34px;height:34px;font-size:12px;background:${t.av||avBg(t.name)}">${cwEsc(initials(t.name))}</div>
      <div style="flex:1;min-width:0">
        <div style="font-weight:700;font-size:13px;color:var(--txt);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${cwEsc(t.name)}</div>
        <div style="font-size:11px;color:var(--muted)">${cwEsc(ch.name)} · ${chLabel(ch.type)}${t.online?' · <span style="color:var(--accent)">онлайн</span>':''}</div>
      </div>
    </div>
    <div class="cw-msgs" id="cw-msgs">${msgs}</div>
    <div class="cw-comp">
      <textarea id="cw-input" rows="1" placeholder="Сообщение в ${cwEsc(chLabel(ch.type))}…"></textarea>
      <button class="cw-send" id="cw-emoji" title="Смайлики" style="background:var(--panel2);color:var(--txt);font-size:19px">😊</button>
      <button class="cw-send" id="cw-send" title="Отправить">${ic('i-send')}</button>
    </div>
  </div>`;
  const back=$('#cw-back',root); if(back) back.onclick=()=>{ CW.view='list'; cwRender(); };
  const ta=$('#cw-input',root), msgsBox=$('#cw-msgs',root);
  const cwEmB=$('#cw-emoji',root); if(cwEmB) cwEmB.onclick=(e)=>{ e.stopPropagation(); emojiPicker(cwEmB, ta); };
  if(msgsBox) msgsBox.scrollTop=msgsBox.scrollHeight;
  const send=async ()=>{
    const v=ta.value.trim(); if(!v) return;
    const rc=(__replyCtx&&String(__replyCtx.tid)===String(t.id))?__replyCtx:null;
    const now=new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
    const tmpId='tmp-'+Date.now()+'-'+Math.floor(Math.random()*1e6);
    t.msgs=t.msgs||[]; t.msgs.push({id:tmpId,dir:'out',body:v,ts:Date.now(),tm:now,reply_to:rc?rc.ext:null,reply_preview:rc?rc.preview:null}); t.last=v; t.time=now;
    ta.value=''; ta.style.height='auto';
    if(rc) clearReply();
    cwRenderChat(root);
    if(t.live){
      const r=await api('/api/inbox/threads/'+encodeURIComponent(t.id)+'/send',{method:'POST',body:JSON.stringify({text:v,quoted_message_id:rc?rc.ext:null,quoted_preview:rc?rc.preview:null})});
      if(!r.ok){ toast(r.data&&r.data.error?r.data.error:'Не доставлено','i-info','#dc2626'); return; }
      const w=r.data&&r.data.whatsapp, real=(r.data&&r.data.id)||null, ext=(w&&w.id)||null;
      const mm=(t.msgs||[]).find(x=>x.id===tmpId); if(mm){ if(real!=null)mm.id=real; mm.ext_id=ext; }
      const node=root.querySelector('.cw-msg[data-mid="'+tmpId+'"]'); if(node){ if(real!=null)node.setAttribute('data-mid',String(real)); if(ext)node.setAttribute('data-ext',String(ext)); node.setAttribute('data-sig',ibMsgSig(mm||{})); }
      toast(w&&w.sent?'Доставлено в WhatsApp':'Сохранено · WhatsApp не настроен','i-send','var(--wa)');
    } else {
      toast('Отправлено в '+chLabel(ch.type)+' (демо)','i-send','var(--wa)');
    }
  };
  if(ta){
    ta.addEventListener('input',()=>{ ta.style.height='auto'; ta.style.height=Math.min(ta.scrollHeight,100)+'px'; });
    ta.addEventListener('keydown',e=>{ if(e.key==='Enter'&&!e.shiftKey&&!isTouch()){ e.preventDefault(); send(); } });
    ta.focus();
  }
  const sb=$('#cw-send',root); if(sb) sb.onclick=send;
  mountReplyBar(t.id, root);
  // авто-обновление входящих в открытом диалоге виджета (без перезагрузки страницы)
  if(t.live){
    if(CW.chatPollTimer) clearInterval(CW.chatPollTimer);
    CW.chatPollTimer=setInterval(async()=>{
      if(!(CW.open && CW.view==='chat' && CW.thread===t.id)){ clearInterval(CW.chatPollTimer); CW.chatPollTimer=null; return; }
      const r=await api('/api/inbox/threads/'+encodeURIComponent(t.id)+'/messages'); if(!(r&&r.ok&&r.data&&Array.isArray(r.data.items))) return;
      if(!(CW.open && CW.view==='chat' && CW.thread===t.id)) return;
      const items=r.data.items.map(m=>({id:m.id,dir:m.dir,body:m.body,ts:m.ts,tm:cwFmtTime(m.ts),media_key:m.media_key,media_type:m.media_type,edited_at:m.edited_at,deleted:m.deleted,ext_id:m.ext_id,reply_to:m.reply_to,reply_preview:m.reply_preview,reactions:m.reactions,ig_post:m.ig_post}));
      t.msgs=items; if(items.length){ const lm=items[items.length-1]; t.last=lm.media_key?'📎 вложение':(lm.body||''); }
      const box=$('#cw-msgs',root); if(!box) return;
      const near=chatNearBottom(box);
      // Живое обновление — инкрементально, даже пока менеджер печатает; не мигает.
      const ch=chatReconcile(box, items, {bubbleClass:'cw-msg', renderBubble:(m,byE)=>cwMsgBubble(m,t,byE), sigOf:ibMsgSig});
      if(ch && near) box.scrollTop=box.scrollHeight;
    }, 4000);
  }
}

// ---------- init ----------
let savedTheme='light';try{savedTheme=localStorage.getItem('pllatoTheme')||'light';}catch(e){}
applyTheme(savedTheme);
renderNav();renderRoleSel();renderPage();
initChatWidget();

// ---------- AUTH (вход / выход / Google) ----------
function getToken(){ try{return localStorage.getItem('pharmaToken')||null;}catch(e){return null;} }
function setToken(t){ try{ t?localStorage.setItem('pharmaToken',t):localStorage.removeItem('pharmaToken'); }catch(e){} }

async function api(path, opts={}){
  const headers = Object.assign({'Content-Type':'application/json'}, opts.headers||{});
  const t = AUTH.token || getToken();
  if(t) headers['Authorization'] = 'Bearer '+t;
  let res, data=null;
  try{ res = await fetch(API_BASE+path, Object.assign({}, opts, {headers})); }
  catch(e){ return {ok:false, status:0, data:{error:'Нет связи с сервером'}}; }
  try{ data = await res.json(); }catch(e){}
  return { ok: res.ok && !(data && data.ok===false), status:res.status, data };
}

function loginError(msg){ const e=$('#loginError'); if(!e) return;
  if(!msg){ e.classList.add('hide'); return; } e.textContent=msg; e.classList.remove('hide'); }
function showLogin(){ const s=$('#loginScreen'); if(s) s.style.display='grid'; }
function hideLogin(){ const s=$('#loginScreen'); if(s) s.style.display='none'; }

// Роли вне мокап-матрицы (например superadmin) для навигации показываем как владельца.
function applyUser(user){
  AUTH.user = user;
  $('#userName').textContent = user.name || user.login || 'Пользователь';
  $('#userRole').textContent = user.roleName || user.role || '';
  $('#userAv').textContent = initials(user.name || user.login || '?');
  const r = (DB.access && DB.access[user.role]) ? user.role : 'owner';
  state.role = r;
  const sel=$('#roleSel'); if(sel){ const o=[...sel.options].find(x=>x.value===r); if(o) sel.value=r; }
  const al0=allowedSections(state.role); if(!al0.includes(state.page)) state.page = al0[0]||'dash';
  renderRoleSel(); applyHash();
  // реальный счётчик активных задач для бейджа в меню
  if(allowedSections(state.role).includes('tasks')) api('/api/tasks?status=active').then(r=>{ if(r&&r.ok){ window.__taskBadge=(r.data.totals||{}).active||0; renderNav(); } }).catch(()=>{});
  loadStages().then(()=>{ if(['funnels','dash','settings'].includes(state.page)) renderPage(); });  // реестр воронок+этапы из D1, затем перерисовать воронко-зависимые страницы
  if(allowedSections(state.role).includes('inbox')) api('/api/inbox/threads').then(r=>{ if(r&&r.ok&&r.data&&Array.isArray(r.data.items)){ window.__inboxUnread=(r.data.unread_total!=null?r.data.unread_total:r.data.items.reduce((a,t)=>a+(t.unread||0),0)); renderNav(); } }).catch(()=>{});
  loadNotifications();
  // эффективные права ролей из БД (для меню/превью/матрицы) — для админа
  if(['owner','superadmin'].includes(user.role)) api('/api/admin/roles').then(r=>{ if(r&&r.ok){ ACCESS_MAP={}; r.data.roles.forEach(x=>ACCESS_MAP[x.id]=x.sections); renderNav(); } }).catch(()=>{});
  // SIP-софтфон: пре-варм (если Asterisk не настроен — /sip/token отдаст 503, UI тихо скрыт)
  if(window.SipClient && TELEPHONY_ON) setTimeout(()=>{ window.SipClient.init().catch(e=>{ if(!String((e&&e.message)||'').includes('sip_not_configured')) console.warn('[sip]',e&&e.message); }); }, 2000);
}

async function doLogin(ident, password){
  loginError('');
  const btn=$('#loginSubmit'); const old=btn.textContent; btn.disabled=true; btn.textContent='Вход…';
  const r = await api('/api/auth/login',{method:'POST',body:JSON.stringify({login:ident,password})});
  btn.disabled=false; btn.textContent=old;
  if(!r.ok){ loginError((r.data&&r.data.error)||'Не удалось войти'); return; }
  AUTH.token=r.data.token; setToken(r.data.token); applyUser(r.data.user); hideLogin();
  toast('Вы вошли как '+(r.data.user.name||r.data.user.login),'i-check2');
}
async function doGoogle(credential){
  loginError('');
  const r = await api('/api/auth/google',{method:'POST',body:JSON.stringify({id_token:credential})});
  if(!r.ok){ loginError((r.data&&r.data.error)||'Google-вход не удался'); return; }
  AUTH.token=r.data.token; setToken(r.data.token); applyUser(r.data.user); hideLogin();
  toast('Вход через Google','i-check2');
}
async function doLogout(){
  try{ await api('/api/auth/logout',{method:'POST'}); }catch(e){}
  AUTH={token:null,user:null}; setToken(null);
  if(window.google&&google.accounts&&google.accounts.id) google.accounts.id.disableAutoSelect();
  showLogin();
  toast('Вы вышли','i-logout','var(--muted)');
}
// Смена своего пароля (из меню пользователя слева внизу)
function openChangePassword(){
  const bg=openModal(`<div class="modal-h"><div><h3>Смена пароля</h3><div class="mh-sub">Текущий и новый пароль</div></div><button class="x" onclick="closeModal()">${ic('i-x')}</button></div>
  <div class="modal-b">
    <div class="fld"><label>Текущий пароль</label><input id="cpOld" type="password" autocomplete="current-password"></div>
    <div class="fld"><label>Новый пароль <span class="muted2">(мин. 6 символов)</span></label><input id="cpNew" type="password" autocomplete="new-password"></div>
    <div class="fld"><label>Повторите новый</label><input id="cpNew2" type="password" autocomplete="new-password"></div>
  </div>
  <div class="modal-f"><button class="btn" onclick="closeModal()">Отмена</button><button class="btn primary" id="cpSave">${ic('i-check2','sm')} Сменить</button></div>`);
  bg.querySelector('#cpSave').onclick=async()=>{
    const o=bg.querySelector('#cpOld').value, n=bg.querySelector('#cpNew').value, n2=bg.querySelector('#cpNew2').value;
    if(!o||!n){ toast('Заполните поля','i-info','#d97706'); return; }
    if(n.length<6){ toast('Новый пароль слишком короткий','i-info','#d97706'); return; }
    if(n!==n2){ toast('Пароли не совпадают','i-info','#d97706'); return; }
    const b=bg.querySelector('#cpSave'); b.disabled=true; const old=b.innerHTML; b.textContent='Сохранение…';
    const r=await api('/api/auth/change-password',{method:'POST',body:JSON.stringify({old_password:o,new_password:n})});
    b.disabled=false; b.innerHTML=old;
    if(!r.ok){ toast((r.data&&r.data.error)||'Ошибка','i-x','#dc2626'); return; }
    closeModal(); toast('Пароль изменён','i-check2');
  };
}
// Меню пользователя (клик по себе слева внизу): сменить пароль / выход
function openUserMenu(){
  document.querySelector('.user-menu-pop')?.remove();
  const chip=document.querySelector('.user-chip'); if(!chip) return;
  const r=chip.getBoundingClientRect();
  const pop=el(`<div class="user-menu-pop" style="position:fixed;left:${Math.round(r.left)}px;bottom:${Math.round(window.innerHeight-r.top+6)}px;z-index:200;background:var(--bg2);border:1px solid var(--line);border-radius:12px;box-shadow:0 12px 34px rgba(0,0,0,.28);min-width:200px;overflow:hidden">
    <button data-um="pass" style="display:flex;align-items:center;gap:9px;width:100%;padding:11px 14px;background:none;border:none;color:var(--t);font-size:13px;cursor:pointer;text-align:left">${ic('i-shield','sm')} Сменить пароль</button>
    <button data-um="logout" style="display:flex;align-items:center;gap:9px;width:100%;padding:11px 14px;background:none;border:none;border-top:1px solid var(--line);color:var(--t);font-size:13px;cursor:pointer;text-align:left">${ic('i-logout','sm')} Выход</button>
  </div>`);
  document.body.appendChild(pop);
  pop.querySelector('[data-um=pass]').onclick=()=>{ pop.remove(); openChangePassword(); };
  pop.querySelector('[data-um=logout]').onclick=()=>{ pop.remove(); doLogout(); };
  setTimeout(()=>{ const close=(e)=>{ if(!pop.contains(e.target)){ pop.remove(); document.removeEventListener('mousedown',close); } }; document.addEventListener('mousedown',close); },0);
}

function initGoogleBtn(tries=0){
  if(!(window.google&&google.accounts&&google.accounts.id)){
    if(tries<20) setTimeout(()=>initGoogleBtn(tries+1),300);
    return;
  }
  try{
    google.accounts.id.initialize({ client_id:GOOGLE_CLIENT_ID, callback:(resp)=>doGoogle(resp.credential) });
    google.accounts.id.renderButton($('#googleBtn'), { theme:'filled_black', size:'large', shape:'pill', text:'signin_with', width:330 });
  }catch(e){ /* GIS не загрузился (офлайн/блокировка) — остаётся вход по паролю */ }
}

// Что делать при неуспехе /api/auth/me. Токен стираем ТОЛЬКО при явном отказе авторизации (401/403).
// Сетевой сбой (status 0) и ошибки сервера (5xx) — временные (радио спит после фона, сервер моргнул,
// лимит D1): стирать 30-дневный вход из-за них нельзя, иначе каждое сворачивание приложения =
// повторный ввод логина/пароля.
function authFailAction(status){ return (status===401 || status===403) ? 'clear' : 'retry'; }

// Экран «нет связи» вместо формы входа: сессия сохранена, повторный вход не потребуется.
function showReconnect(){
  hideLogin();
  document.getElementById('reconnectScreen')?.remove();
  const s=el(`<div id="reconnectScreen" style="position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:var(--bg,#0b0b0c);padding:24px">
    <div style="max-width:320px;text-align:center;color:var(--t,#111)">
      <div style="font-size:34px;margin-bottom:12px">📡</div>
      <h3 style="margin:0 0 8px;font-size:18px">Нет связи с сервером</h3>
      <p style="color:var(--muted,#888);font-size:14px;line-height:1.5;margin:0 0 18px">Вы остаётесь в системе — как только связь восстановится, повторный вход не потребуется.</p>
      <button id="reconnectBtn" class="btn primary" style="width:100%">Повторить</button>
    </div></div>`);
  document.body.appendChild(s);
  s.querySelector('#reconnectBtn').onclick=()=>{ s.querySelector('#reconnectBtn').disabled=true; restoreSession(); };
}
function hideReconnect(){ document.getElementById('reconnectScreen')?.remove(); }

// Восстановление сессии по сохранённому токену. 3 попытки с нарастающей паузой — на случай, что при
// возврате из фона сеть ещё не проснулась. Возвращает true при успехе.
let __restoring=false;
async function restoreSession(){
  const t=getToken();
  if(!t){ AUTH.token=null; hideReconnect(); showLogin(); return false; }
  if(__restoring) return false; __restoring=true;
  AUTH.token=t;
  try{
    for(let attempt=0; attempt<3; attempt++){
      const me=await api('/api/auth/me');
      if(me.ok){ hideReconnect(); applyUser(me.data.user); hideLogin(); return true; }
      if(authFailAction(me.status)==='clear'){ setToken(null); AUTH.token=null; hideReconnect(); showLogin(); return false; }
      await new Promise(r=>setTimeout(r, 700*(attempt+1)));  // временный сбой — подождём и повторим
    }
    showReconnect(); return false;   // токен валиден, но связи нет — НЕ разлогиниваем и НЕ просим пароль
  } finally { __restoring=false; }
}

async function bootAuth(){
  const form=$('#loginForm');
  if(form) form.addEventListener('submit', e=>{ e.preventDefault();
    doLogin($('#loginIdent').value.trim(), $('#loginPass').value); });
  const logoutBtn=document.querySelector('.user-chip .icon-btn');
  if(logoutBtn) logoutBtn.onclick=doLogout;
  const uchip=document.querySelector('.user-chip .ui'); if(uchip){ uchip.style.cursor='pointer'; uchip.title='Профиль · сменить пароль'; uchip.onclick=openUserMenu; }
  const uav=document.querySelector('.user-chip #userAv'); if(uav){ uav.style.cursor='pointer'; uav.onclick=openUserMenu; }
  initGoogleBtn();
  await restoreSession();
}
bootAuth();

// Возврат из фона / восстановление сети: если токен есть, а сессия ещё не поднята — тихо пробуем снова,
// БЕЗ формы входа. Это и есть лечение «свернул приложение → снова просит логин».
document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible' && !AUTH.user && getToken()) restoreSession(); });
window.addEventListener('online', ()=>{ if(!AUTH.user && getToken()) restoreSession(); });

// ═══════════ Web Push (пуш-уведомления на телефон) ═══════════
(function () {
  let __vapidKey = null;
  function b64uToU8(s) { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); const pad = '='.repeat((4 - s.length % 4) % 4); const bin = atob(s + pad); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; }
  async function registerSW() { if (!('serviceWorker' in navigator)) return null; try { return await navigator.serviceWorker.register('/sw.js?v=1'); } catch (e) { console.warn('SW reg fail', e); return null; } }
  async function getVapid() { if (__vapidKey) return __vapidKey; const r = await api('/api/push/vapid'); if (r && r.ok && r.data && r.data.publicKey) __vapidKey = r.data.publicKey; return __vapidKey; }
  function pushLabel(txt) { const b = document.getElementById('bellPushBtn'); if (b) b.textContent = txt; }
  async function enablePush() {
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        toast('Нужен «домашний» ярлык: Поделиться → На экран «Домой», затем открой CRM с иконки', undefined, 'var(--amber)'); return;
      }
      const reg = await registerSW(); if (!reg) { toast('Не удалось запустить service worker', undefined, 'var(--red)'); return; }
      let perm = Notification.permission;
      if (perm === 'default') perm = await Notification.requestPermission();
      if (perm !== 'granted') { toast('Уведомления запрещены — разреши их для этого сайта в настройках браузера', undefined, 'var(--amber)'); return; }
      const key = await getVapid(); if (!key) { toast('Сервер не отдал VAPID-ключ', undefined, 'var(--red)'); return; }
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToU8(key) });
      const j = sub.toJSON();
      const rr = await api('/api/push/subscribe', { method: 'POST', body: JSON.stringify({ endpoint: j.endpoint, keys: j.keys }) });
      if (!rr || !rr.ok) { toast('Не удалось сохранить подписку', undefined, 'var(--red)'); return; }
      pushLabel('🔔 Пуш включён · проверить');
      const t = await api('/api/push/test', { method: 'POST' });
      if (t && t.ok && t.data && t.data.sent > 0) toast('✅ Подписка активна — тестовый пуш отправлен');
      else toast('Подписка сохранена, но тест не ушёл: ' + ((t && t.data && t.data.error) || '0 устройств'), undefined, 'var(--amber)');
    } catch (e) { console.error('push', e); toast('Ошибка пуша: ' + ((e && e.message) || e), undefined, 'var(--red)'); }
  }
  window.enablePush = enablePush;
  // Кнопка «включить пуш» — ВНУТРИ popover колокольчика (не грузим шапку на мобиле)
  window.pushFooter = function (pop) {
    if (!pop || document.getElementById('bellPushBtn')) return;
    const granted = ('Notification' in window) && Notification.permission === 'granted';
    const div = document.createElement('div');
    div.style.cssText = 'border-top:1px solid var(--line);margin-top:6px;padding-top:8px';
    const btn = document.createElement('button');
    btn.id = 'bellPushBtn';
    btn.style.cssText = 'width:100%;display:flex;align-items:center;justify-content:center;gap:8px;padding:10px;border-radius:9px;background:var(--accent-soft);color:var(--accent);font-weight:600;font-size:12.5px;cursor:pointer';
    btn.textContent = granted ? '🔔 Пуш включён · проверить' : '🔔 Включить пуш на этом устройстве';
    btn.onclick = (e) => { e.stopPropagation(); enablePush(); };
    div.appendChild(btn); pop.appendChild(div);
  };
  // Мобильная позиция popover: иначе уезжает за левый край (колокольчик не у правого края, когда поиск скрыт)
  const bell = document.getElementById('bellBtn');
  if (bell) bell.addEventListener('click', () => setTimeout(() => {
    const pop = document.getElementById('bellPop'); if (!pop || pop.hidden) return;
    if (window.matchMedia('(max-width:760px)').matches) {
      const r = bell.getBoundingClientRect();
      pop.style.position = 'fixed'; pop.style.top = (Math.round(r.bottom) + 6) + 'px';
      pop.style.left = '10px'; pop.style.right = '10px'; pop.style.width = 'auto';
      pop.style.maxWidth = 'none'; pop.style.maxHeight = '72vh'; pop.style.overflowY = 'auto';
    }
  }, 0));
  if ('serviceWorker' in navigator) registerSW();
})();

