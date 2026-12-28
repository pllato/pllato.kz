
/* ================= движок ================= */
function card(k,a){const C=CARD[k];if(C)C(a)}
function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${esc(k)}')"><div class="rav">${v.av}</div><div><b>${esc(k)}</b><span>${esc(v.n)} — ${esc(v.note)}</span></div><i>›</i></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option>${esc(k)}</option>`).join('')}
function syncBr(){const s=document.getElementById('brsel');s.innerHTML=`<option value="all">Все филиалы</option>`+BR.map(b=>`<option value="${b.id}">${esc(b.n)}</option>`).join('');s.value=BRF}
let BRL=false;
function setMe(){document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role;document.getElementById('sfb').textContent=ROLES[role].n;document.getElementById('sfs').textContent=role;
 if(role==='Руководитель филиала'){BRF='shy';BRL=true}else if(BRL){BRF='all';BRL=false}syncBr();document.getElementById('brsel').disabled=role==='Руководитель филиала'}
function enter(k){role=ROLES[k]?k:'Собственник';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');setMe();if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;setMe();if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`Роль <b>${esc(role)}</b>: ${esc(ROLES[role].note)}.`)}
function badge(k){if(k==='deb')return D.inv.filter(i=>!i.paid&&days(i.due)<0).length;if(k==='tsk')return D.tasks.filter(t=>t.st<3&&days(t.due)<0).length;if(k==='msg')return sum(D.chats,c=>c.unread);if(k==='sys')return D.integ.filter(x=>x.st==='bad').length;if(k==='sal')return D.leads.filter(l=>!l.own).length;return 0}
function buildNav(){
 document.getElementById('railnav').innerHTML=SEC.filter(s=>s.sub.some(x=>allowed(x[0]))).map(s=>{const on=SECOF[cur]===s.k;const first=s.sub.find(x=>allowed(x[0]))[0];const bd=badge(s.k);
  return `<a class="ri ${on?'on':''}" onclick="go('${first}')">${esc(s.n)}${bd?`<em>${bd}</em>`:''}</a>`+(on?`<div class="sub">${s.sub.filter(x=>allowed(x[0])).map(x=>`<a class="${x[0]===cur?'on':''}" onclick="go('${x[0]}')">${esc(x[1])}</a>`).join('')}</div>`:'')}).join('');
 const S=SEC.find(x=>x.k===SECOF[cur]);document.getElementById('crumb').innerHTML=`${esc(S.n)} / <b>${esc(SUBN[cur])}</b>`;
 const mob=(ROLES[role].mob||ROLES[role].s.slice(0,5)).filter(allowed).slice(0,5);
 document.getElementById('bnav').innerHTML=mob.map(k=>`<a class="${k===cur?'on':''}" onclick="go('${k}')">${svg(IC[SECOF[k]])}<span>${esc(SUBN[k].split(' ')[0].replace(/[·—]/g,''))}</span></a>`).join('')}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];buildNav();setAlert();document.getElementById('ttl').textContent=SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();try{history.replaceState(null,'','?s='+cur+(location.search.match(/[?&]k=[^&]*/)||[''])[0].replace('?','&'))}catch(e){}}
function go(k){if(!allowed(k)){toast('Этой роли раздел недоступен — так работают права. Переключите роль.');return}cur=k;build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(m){const t=document.getElementById('toast');t.innerHTML=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6500)}

/* сценарий ▶ */
const TOUR=[
 ['dash','Собственник','1 · Пульт Ерлана: продажи, дебиторка, просроченные задачи и связь по всем 17 филиалам — одним экраном.'],
 ['leads','Руководитель продаж','2 · Все лиды в одну ленту: WhatsApp, звонки, пропущенные, сайт, Instagram. Анель распределяет в один клик.'],
 ['funnel','Менеджер продаж','3 · Воронка как в Битриксе, только проще: карточки перетаскиваются, без следующего шага — подсвечены красным.'],
 ['client','Менеджер продаж','4 · Карточка клиента: переписка WhatsApp и записи звонков в одной ленте, счета и оплаты из 1С рядом.',()=>{D.sc.cl='K1'}],
 ['invoices','Руководитель продаж','5 · Отдел продаж онлайн видит выставленные и оплаченные счета — без запросов в бухгалтерию.'],
 ['debt','Бухгалтерия · дебиторка','6 · Дебиторка воронкой: счёт из 1С сам падает в этап, просрочка двигает дальше и шлёт напоминание клиенту.'],
 ['debt','Бухгалтерия · дебиторка','7 · Пришла оплата в 1С — карточка сама ушла в «Оплачено», менеджер получил уведомление. Без посредника и бота.',()=>{payFrom1C()}],
 ['tasks','Исполнительный директор','8 · Задачи между отделами и филиалами — доска как в Trello, срок и ответственный обязательны.'],
 ['chat','Исполнительный директор','9 · Корпоративный мессенджер: группы, отделы, филиалы, личные. Сообщение → задача в один клик.',()=>{D.sc.chat='c3'}],
 ['load','Руководитель филиала','10 · Руководитель филиала Шымкент видит только своих: задачи, просрочки, звонки каждого сотрудника.'],
 ['pvz','Сотрудник ПВЗ','11 · Кабинет ПВЗ: выдача по коду, приём с наклейкой, наложенный платёж — крупные кнопки и на телефоне.'],
 ['courier','Курьер','12 · Курьер на телефоне: следующий адрес крупно, звонок клиенту, «Доставлено» с фото.'],
 ['health','Администратор системы','13 · Здоровье интеграций: телефония, WhatsApp, 1С и API проверяются каждую минуту.'],
 ['health','Администратор системы','14 · Сбой телефонии: тревога всем руководителям и поддержке сразу, входящие уходят на мобильные — не неделя, а минуты.',()=>{if(!D.down)simDown()}],
 ['saving','Собственник','15 · Экономия: подписки за 250 пользователей в год против разовой разработки — подставьте свои счета.',()=>{if(D.down)fixDown()}],
 ['cost','Собственник','16 · Стоимость: 2,5 млн стандартный пакет + 800 тыс. интеграция с 1С = 3,3 млн ₸, оплата 10/45/45, без абонплаты.']
];
let ti=-1,tRun=false,tTo=null;function stopTour(){tRun=false;clearTimeout(tTo)}
function tour(){if(tRun){stopTour();toast('Сценарий остановлен.');return}D=seed();tRun=true;ti=-1;document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast('Сценарий закончен — всё можно нажимать самому. «Сброс» вернёт исходные данные.');return}
 const [k,r,m,f]=TOUR[ti];role=r;setMe();cur=k;if(f){try{f()}catch(e){console.warn(e)}}role=r;setMe();cur=k;build();window.scrollTo(0,0);setTimeout(()=>toast('<b>'+m.replace(/^\d+ · /,(ti+1)+' из '+TOUR.length+' · ')+'</b>'),60);tTo=setTimeout(step,7500)}
(function(){renderRoles();syncBr();document.getElementById('nsc').textContent=ALL.length;document.getElementById('nro').textContent=Object.keys(ROLES).length;document.getElementById('nbr').textContent=BR.length;
 document.getElementById('rsel').addEventListener('change',e=>switchRole(e.target.value));
 document.getElementById('brsel').addEventListener('change',e=>{BRF=e.target.value;build()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeM();stopTour()}});
 let q='';try{q=new URLSearchParams(location.search).get('s')||''}catch(e){}
 if(q&&SECOF[q]){const pref={courier:'Курьер',pvz:'Сотрудник ПВЗ'};cur=q;enter(pref[q]||'Собственник')}})();
