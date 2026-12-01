/* ФОРТИС · демо для Екатерины (2 фитнес-клуба) · данные вымышленные */
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const fmt=n=>new Intl.NumberFormat('ru-RU').format(Math.round(n));
const tg=n=>fmt(n)+' ₸';
const bar=w=>`<div class="bar"><i style="width:${Math.max(2,Math.min(100,w))}%"></i></div>`;
const said=(q,a)=>`<div class="said"><b>ЕКАТЕРИНА, 01.12</b><i>«${q}»</i>${a?`<div class="sa">${a}</div>`:''}</div>`;
const tbl=(h,rows)=>`<div class="tw"><table class="t"><thead><tr>${h.map(x=>`<th${x[0]==='>'?' class="r"':''}>${x.replace(/^>/,'')}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
const strip=a=>`<div class="strip">${a.map(x=>`<div><small>${x[0]}</small><b>${x[1]}</b>${x[2]?`<i>${x[2]}</i>`:''}</div>`).join('')}</div>`;
const hint=t=>`<div class="hint"><b>Подсказка:</b> ${t}</div>`;

const SEC=[
 {k:'own',n:'Владельцу',sub:[['dash','Пульт сети'],['rep','Отчёты по клубам'],['daily','Отчёт в WhatsApp'],['phone','С телефона']]},
 {k:'rec',n:'Ресепшн',sub:[['desk','Скан и вход'],['subs','Абонементы'],['bar','Бар'],['lockers','Шкафчики'],['shift','Касса и смена']]},
 {k:'club',n:'Клуб',sub:[['sched','Групповые занятия'],['trainers','Тренеры'],['clients','Клиенты'],['client','Карточка клиента'],['cab','Кабинет клиента']]},
 {k:'sys',n:'О системе',sub:[['imp','Перенос из Аттики'],['fr','Франшиза · позже'],['rights','Роли и права'],['price','Стоимость']]}
];
const SECOF={},SUBN={},ALL=[];SEC.forEach(s=>s.sub.forEach(x=>{SECOF[x[0]]=s.k;SUBN[x[0]]=x[1];ALL.push(x[0])}));
const ROLES={
 'Владелец':{av:'ЕК',n:'Екатерина',note:'оба клуба, деньги, отчёты, права',s:ALL.slice()},
 'Администратор':{av:'АД',n:'Айгерим',note:'ресепшн своего клуба: скан, абонементы, бар, шкафчики, касса',s:['desk','subs','bar','lockers','shift','sched','clients','client','cab']},
 'Тренер':{av:'ТР',n:'Руслан',note:'свои занятия, свои клиенты, свой процент',s:['sched','trainers','clients','client','cab']}
};
let role='Владелец',cur='dash',club=0;
const CL=['«Центр» · 900 м²','«Самал» · малый зал'];
const CLs=['Центр','Самал'];

/* абонементы: [название, цена, дней, визитов (0=безлимит)] */
const ST=[['Безлимит 1 месяц',22000,30,0],['Безлимит 3 месяца',58000,90,0],['12 занятий',16000,45,12],['Утренний 1 месяц',15000,30,0],['Год безлимит',190000,365,0],['Разовое посещение',3000,1,1]];
/* клиенты: [ФИО, штрихкод, тип, дата конца, клуб покупки, статус ok|frozen|expired|debt, визиты Центр, визиты Самал, тел, шкаф] */
let C=[
 ['Алия Сапарова','4600112',0,'27.12.2026',0,'ok',14,3,'+7 701 ··· 21 44',''],
 ['Данияр Жумабеков','4600139',1,'18.02.2027',0,'ok',22,9,'+7 705 ··· 08 12','VIP-3'],
 ['Мадина Оспанова','4600145',2,'10.12.2026',1,'ok',4,7,'+7 777 ··· 56 30',''],
 ['Ерлан Касымов','4600151',0,'29.11.2026',0,'expired',11,0,'+7 702 ··· 77 19',''],
 ['Светлана Ким','4600168',4,'05.09.2027',0,'frozen',40,12,'+7 701 ··· 34 05','VIP-1'],
 ['Бауыржан Нуров','4600174',0,'15.12.2026',1,'debt',2,9,'+7 747 ··· 12 88',''],
 ['Айжан Мухтарова','4600181',3,'20.12.2026',1,'ok',0,13,'+7 708 ··· 61 02','14'],
 ['Тимур Ахметов','4600197',1,'03.01.2027',0,'ok',17,2,'+7 700 ··· 45 67','22'],
 ['Карина Ли','4600203',2,'12.12.2026',0,'ok',6,1,'+7 776 ··· 90 13',''],
 ['Нурлан Ибраев','4600219',0,'24.12.2026',1,'ok',3,15,'+7 705 ··· 23 70',''],
 ['Жанна Елеусизова','4600226',4,'11.03.2027',1,'ok',8,31,'+7 701 ··· 88 41','VIP-6'],
 ['Руслан Тлеубаев','4600232',0,'08.12.2026',0,'ok',19,0,'+7 702 ··· 19 55','']
];
const STAT={ok:['Активен','ok'],frozen:['Заморожен до 15.12','warn'],expired:['Срок истёк','bad'],debt:['Долг 8 000 ₸','bad']};
let SALES=[ // [клуб, что, сумма, оплата, клиент, кто]
 [0,'Безлимит 3 месяца',58000,'Kaspi','Тимур Ахметов','Айгерим'],[0,'Безлимит 1 месяц',22000,'Наличные','Алия Сапарова','Айгерим'],
 [1,'12 занятий',16000,'Kaspi','Мадина Оспанова','Дина'],[1,'Утренний 1 месяц',15000,'Kaspi','Айжан Мухтарова','Дина'],
 [0,'Бар: вода, протеин-бар',2400,'Наличные','—','Айгерим'],[1,'Бар: изотоник ×2',1600,'Kaspi','—','Дина'],[0,'Шкафчик VIP-3 · месяц',8000,'Kaspi','Данияр Жумабеков','Айгерим']
];
let VIS=[[0,'Данияр Жумабеков','07:12'],[0,'Алия Сапарова','07:40'],[1,'Мадина Оспанова','08:05'],[1,'Нурлан Ибраев','08:21'],[0,'Тимур Ахметов','09:02'],[1,'Жанна Елеусизова','09:30'],[0,'Карина Ли','10:15']];
let LAST=null,SCAN='';

function setClub(v){club=parseInt(v)||0;const c=document.getElementById('csel');if(c)c.value=club;build();toast(`Ресепшн переключён на клуб ${esc(CL[club])}. Клиентская база общая, касса и отчёт — этого клуба.`)}
function scan(code){const c=C.find(x=>x[1]===String(code).trim());SCAN='';if(!c){LAST={none:code};build();return}
 LAST={i:C.indexOf(c)};if(c[5]==='ok'){VIS.unshift([club,c[0],'сейчас']);if(club===0)c[6]++;else c[7]++;toast(`Турникет открыт · ${esc(c[0])} · посещение записано в клуб ${esc(CLs[club])}. Абонемент куплен в «${esc(CLs[c[4]])}» — продажа остаётся там.`)}build()}
function scanInput(){const v=document.getElementById('scn');scan(v?v.value:'')}
function sell(ci,ti,pay){const c=C[ci],t=ST[ti];c[2]=ti;c[3]=ti===4?'01.12.2027':ti===1?'01.03.2027':'31.12.2026';c[5]='ok';c[4]=club;SALES.unshift([club,t[0],t[1],pay,c[0],ROLES[role].n]);closeM();build();toast(`Продано: ${esc(t[0])} · ${tg(t[1])} (${esc(pay)}). Продажа — в отчёт клуба ${esc(CLs[club])}. Ходить можно в оба зала.`)}
function sellM(ci){openM('Продать / продлить абонемент',`${esc(C[ci][0])} · продажа запишется в клуб ${esc(CLs[club])}`,ST.map((t,i)=>`<div class="kv"><span><strong>${esc(t[0])}</strong> · ${t[3]?t[3]+' занятий':'безлимит'}, ${t[2]} дн.</span><span><button class="bt s" onclick="sell(${ci},${i},'Kaspi')">${tg(t[1])} · Kaspi</button> <button class="bt s o" onclick="sell(${ci},${i},'Наличные')">Наличные</button></span></div>`).join(''))}
function freeze(ci){const c=C[ci];c[5]=c[5]==='frozen'?'ok':'frozen';build();toast(c[5]==='frozen'?`${esc(c[0])}: абонемент заморожен на 14 дней — срок сдвинется автоматически.`:`${esc(c[0])}: заморозка снята.`)}
function payDebt(ci){C[ci][5]='ok';SALES.unshift([club,'Погашение долга',8000,'Kaspi',C[ci][0],ROLES[role].n]);build();toast('Долг погашен, вход открыт.')}
function guest(){SALES.unshift([club,'Гостевой визит',3000,'Kaspi','Гость','Айгерим']);VIS.unshift([club,'Гость (разовое)','сейчас']);build();toast('Гостевой визит оформлен: 3 000 ₸, турникет открыт.')}

/* бар: [товар, цена, остаток Центр, остаток Самал] */
let BAR=[['Вода 0,5 л',300,48,20],['Вода 1 л',450,30,12],['Изотоник',800,24,9],['Протеиновый батончик',900,36,14],['Протеиновый коктейль',1500,18,6],['Энергетик',700,20,10],['Полотенце в аренду',500,40,15]];
let CART=[];
function addCart(i){if(BAR[i][2+club]<=0){toast('Нет в наличии в этом клубе — можно переместить из соседнего.');return}CART.push(i);build()}
function payCart(pay){if(!CART.length){toast('Корзина пуста — нажмите на товар.');return}let s=0;CART.forEach(i=>{BAR[i][2+club]--;s+=BAR[i][1]});SALES.unshift([club,'Бар: '+CART.length+' поз.',s,pay,'—',ROLES[role].n]);CART=[];build();toast(`Чек на ${tg(s)} (${esc(pay)}) — в том же окне, без второй программы. Остатки бара уменьшились.`)}

/* шкафчики: клуб → массив [номер, vip, статус free|busy|over, клиент, до] */
const LK=[[],[]];
for(let c=0;c<2;c++){const n=c===0?40:20;for(let i=1;i<=n;i++){const vip=i<=(c===0?8:4);const r=(i*7+c*3)%10;let st=r<5?'busy':r===5?'over':'free';LK[c].push([vip?'VIP-'+i:String(i),vip,st,st==='free'?'':C[(i+c)%C.length][0],st==='over'?'30.11':'31.12'])}}
function lkM(i){const l=LK[club][i];openM(`Шкафчик ${esc(l[0])}${l[1]?' · VIP':''}`,`Клуб ${esc(CLs[club])} · ${l[2]==='free'?'свободен':l[2]==='over'?'аренда просрочена с '+l[4]:'занят до '+l[4]}`,
 l[2]==='free'?`<div class="btns"><button class="bt a" onclick="lkRent(${i})">Сдать на месяц · ${tg(l[1]?8000:3000)}</button></div>`:`<div class="kv"><span>Арендатор</span><b>${esc(l[3])}</b></div><div class="btns"><button class="bt" onclick="lkExt(${i})">Продлить на месяц</button><button class="bt o" onclick="lkFree(${i})">Освободить</button></div>`)}
function lkRent(i){const l=LK[club][i];l[2]='busy';l[3]='Алия Сапарова';l[4]='31.12';SALES.unshift([club,'Шкафчик '+l[0]+' · месяц',l[1]?8000:3000,'Kaspi',l[3],ROLES[role].n]);closeM();build();toast(`Шкафчик ${esc(l[0])} сдан до 31.12 — оплата в кассе, напоминание о продлении уйдёт клиенту за 3 дня.`)}
function lkExt(i){const l=LK[club][i];l[2]='busy';l[4]='31.01';SALES.unshift([club,'Продление шкафчика '+l[0],l[1]?8000:3000,'Kaspi',l[3],ROLES[role].n]);closeM();build();toast(`Аренда шкафчика ${esc(l[0])} продлена до 31.01.`)}
function lkFree(i){const l=LK[club][i];l[2]='free';l[3]='';closeM();build();toast(`Шкафчик ${esc(l[0])} свободен.`)}

let SHIFT=[true,true];
function shiftToggle(){SHIFT[club]=!SHIFT[club];build();toast(SHIFT[club]?'Смена открыта, касса пустая на начало.':'Смена закрыта: Z-отчёт сформирован, наличные к сдаче посчитаны, отчёт ушёл владельцу.')}

/* групповые: [день, время, занятие, тренер, клуб, мест, записано] */
let GR=[['Пн','08:00','Функциональный тренинг','Руслан',0,16,12],['Пн','19:00','Пилатес','Дана',1,10,10],['Вт','18:30','Кроссфит','Руслан',0,14,9],['Ср','09:00','Стретчинг','Дана',1,10,6],['Чт','19:30','Бокс','Арман',0,12,11],['Пт','18:00','Зумба','Дана',0,20,14],['Сб','11:00','Йога','Дана',1,10,8]];
function book(i){const g=GR[i];if(g[6]>=g[5]){toast('Мест нет — клиент поставлен в лист ожидания.');return}g[6]++;build();toast(`Записан на «${esc(g[2])}» (${esc(g[0])} ${esc(g[1])}). Напоминание придёт за 2 часа в WhatsApp.`)}
/* тренеры: [имя, клуб, персоналок мес, цена персоналки, %, групп] */
const TR=[['Руслан',0,46,6000,40,22],['Дана',1,31,5000,40,26],['Арман',0,24,6000,35,12],['Ольга',1,18,5000,40,8]];
let IMP={step:0};
function impRun(){if(IMP.step>=4){toast('Перенос уже завершён.');return}IMP.step++;build();toast(['','Клиенты выгружены из Аттики: 1 846 карточек.','Абонементы и сроки сопоставлены: 612 активных.','Сверка: 3 расхождения отправлены на проверку администратору.','Готово: база в новой системе, штрихкоды старых карт работают.'][IMP.step])}
let SENT=false;

const sumBy=(c,f)=>SALES.filter(s=>s[0]===c&&(!f||f(s))).reduce((a,s)=>a+s[2],0);
const visBy=c=>VIS.filter(v=>v[0]===c).length;
function cBadge(c){const s=STAT[c[5]];return `<span class="tag ${s[1]}">${s[0]}</span>`}

const SC={};
SC.dash=()=>said('Чтобы по одному абонементу человек мог ходить и в тот зал, и в этот — но отчётность разная','Ниже — оба клуба на одном экране: продажи там, где купили, посещения — где были.')+
 strip([['Выручка сегодня',tg(sumBy(0)+sumBy(1)),'оба клуба'],['Центр',tg(sumBy(0)),visBy(0)+' посещений'],['Самал',tg(sumBy(1)),visBy(1)+' посещений'],['Активных абонементов','612','из 1 846 клиентов']])+
 `<div class="g2"><div class="box"><h3>Сегодня по клубам <small>где купили / где были</small></h3>${tbl(['Клуб','>Абонементы','>Бар','>Шкафчики','>Посещений'],[0,1].map(c=>`<tr><td><strong>${esc(CL[c])}</strong></td><td class="r num">${tg(sumBy(c,s=>!/^Бар|Шкаф|Продл/.test(s[1])))}</td><td class="r num">${tg(sumBy(c,s=>/^Бар/.test(s[1])))}</td><td class="r num">${tg(sumBy(c,s=>/Шкаф/.test(s[1])))}</td><td class="r num">${visBy(c)}</td></tr>`))}<div class="note">Клиент купил абонемент в «Центре», а пришёл в «Самал» — деньги остаются в отчёте «Центра», посещение засчитывается «Самалу». Ничего не «прыгает».</div></div>
 <div class="box"><h3>Требует внимания</h3><div class="kv"><span><span class="dot d-bad"></span>Абонемент истёк, клиент приходил на этой неделе</span><b>7</b></div><div class="kv"><span><span class="dot d-warn"></span>Заканчивается в ближайшие 7 дней</span><b>23</b></div><div class="kv"><span><span class="dot d-bad"></span>Шкафчики с просроченной арендой</span><b>${LK[0].filter(l=>l[2]==='over').length+LK[1].filter(l=>l[2]==='over').length}</b></div><div class="kv"><span><span class="dot d-warn"></span>Мало воды в баре «Самал»</span><b>12 шт</b></div><div class="btns"><button class="bt s" onclick="go('daily')">Отчёт в WhatsApp</button><button class="bt s o" onclick="go('rep')">Отчёты по клубам</button></div></div></div>`+
 `<div class="box"><h3>Продажи сегодня <small>последние</small></h3>${tbl(['Клуб','Что','Клиент','Оплата','>Сумма','Кто'],SALES.slice(0,8).map(s=>`<tr><td>${esc(CLs[s[0]])}</td><td>${esc(s[1])}</td><td>${esc(s[4])}</td><td>${esc(s[3])}</td><td class="r num">${tg(s[2])}</td><td>${esc(s[5])}</td></tr>`))}</div>`;
SC.rep=()=>hint('Каждая продажа записывается в клуб, где её пробили. Каждое посещение — в клуб, где клиент прошёл турникет. Поэтому выручка клуба честная, а загрузка залов видна отдельно.')+
 `<div class="g2">${[0,1].map(c=>`<div class="box"><h3>${esc(CL[c])} <small>ноябрь</small></h3>${strip([['Выручка',tg(c?1840000:4120000)],['Абонементов продано',c?'64':'141'],['Посещений',c?'1 912':'4 380']])}<div class="kv"><span>Абонементы</span><b class="num">${tg(c?1460000:3380000)}</b></div><div class="kv"><span>Бар</span><b class="num">${tg(c?212000:448000)}</b></div><div class="kv"><span>Шкафчики (обычные + VIP)</span><b class="num">${tg(c?96000:204000)}</b></div><div class="kv"><span>Персональные тренировки</span><b class="num">${tg(c?72000:88000)}</b></div><div class="kv"><span>Клиенты «из другого клуба» (купили там, ходят сюда)</span><b>${c?'118':'47'}</b></div></div>`).join('')}</div>
 <div class="box"><h3>Сводно по сети <small>сумма двух клубов</small></h3>${strip([['Выручка сети','5 960 000 ₸'],['Посещений','6 292'],['Средний чек абонемента','25 600 ₸'],['Продлили вовремя','68%']])}<div class="note">Владелец видит и каждый клуб отдельно, и сеть целиком. Это пригодится для франшизы: у каждого клуба свой отчёт.</div></div>`;
SC.daily=()=>said('Мне администраторы просто отчётность в WhatsApp скидывают — фото экрана','Теперь отчёт собирается сам и приходит в 22:00 по каждому клубу. Админам не нужно фотографировать.')+
 `<div class="g2">${[0,1].map(c=>`<div class="box"><h3>Сообщение в 22:00 · ${esc(CLs[c])}</h3><div class="wa">ФОРТИС · ${esc(CLs[c])} · 01.12
Выручка: ${tg(sumBy(c))}
 · абонементы: ${tg(sumBy(c,s=>!/^Бар|Шкаф|Продл/.test(s[1])))}
 · бар: ${tg(sumBy(c,s=>/^Бар/.test(s[1])))}
 · шкафчики: ${tg(sumBy(c,s=>/Шкаф/.test(s[1])))}
Наличные: ${tg(sumBy(c,s=>s[3]==='Наличные'))} · Kaspi: ${tg(sumBy(c,s=>s[3]==='Kaspi'))}
Посещений: ${visBy(c)}
Новых абонементов: ${SALES.filter(s=>s[0]===c&&/Безлимит|занятий|Утренний|Год/.test(s[1])).length}
Заканчиваются за 7 дней: ${c?9:14}
Смена: ${SHIFT[c]?'открыта':'закрыта, касса сдана'}</div></div>`).join('')}</div>
 <div class="box"><h3>Настройки отчёта</h3><div class="kv"><span>Куда</span><b>WhatsApp Екатерины · копия в Telegram</b></div><div class="kv"><span>Когда</span><b>каждый день 22:00 + при закрытии смены</b></div><div class="kv"><span>Что ещё</span><b>сигнал, если касса не сошлась</b></div><div class="btns"><button class="bt a" onclick="SENT=true;build();toast('Отчёт отправлен в WhatsApp владельцу по обоим клубам.')">Отправить сейчас</button></div>${SENT?'<div class="note">Отправлено только что.</div>':''}</div>`;
SC.phone=()=>`<div class="g2"><div class="phone"><div class="ph">телефон Екатерины · 22:05</div><div class="pc"><b>Сегодня по сети</b>${tg(sumBy(0)+sumBy(1))} · ${visBy(0)+visBy(1)} посещений</div><div class="pc" onclick="go('rep')"><b>Центр</b>${tg(sumBy(0))} · смена ${SHIFT[0]?'открыта':'закрыта'}</div><div class="pc" onclick="go('rep')"><b>Самал</b>${tg(sumBy(1))} · смена ${SHIFT[1]?'открыта':'закрыта'}</div><div class="pc" onclick="go('lockers')"><b>Шкафчики</b>просрочено: ${LK[0].filter(l=>l[2]==='over').length+LK[1].filter(l=>l[2]==='over').length}</div><div class="pc" onclick="go('clients')"><b>Заканчиваются абонементы</b>23 клиента за 7 дней</div></div>
 <div class="box"><h3>Пульт с телефона</h3><p>Не нужен компьютер и отдельный вход «через Google». Ссылка сохраняется на экран телефона как приложение, приходят уведомления: закрыта смена, касса не сошлась, просрочен шкафчик, крупная продажа.</p><div class="kv"><span>Вход</span><b>по номеру телефона + код</b></div><div class="kv"><span>Видно</span><b>оба клуба, деньги, посещения, отчёты</b></div><div class="kv"><span>Права</span><b>только у владельца</b></div></div></div>`;
SC.desk=()=>{let r='';if(LAST&&LAST.none!==undefined)r=`<div class="res-bad"><h4>Карта не найдена</h4><p>Код ${esc(LAST.none)} не зарегистрирован. Оформите разовое посещение или новый абонемент.</p><div class="btns"><button class="bt" onclick="guest()">Разовое · 3 000 ₸</button></div></div>`;
 else if(LAST){const c=C[LAST.i],ok=c[5]==='ok';r=`<div class="${ok?'res-ok':'res-bad'}"><h4>${ok?'Вход разрешён':'Вход закрыт'} · ${esc(c[0])}</h4><p>${esc(ST[c[2]][0])} до ${esc(c[3])} · куплен в «${esc(CLs[c[4]])}» · ${cBadge(c)}</p><p class="note">Посещения: Центр ${c[6]}, Самал ${c[7]}${c[9]?' · шкафчик '+esc(c[9]):''}</p><div class="btns">${c[5]==='expired'?`<button class="bt a" onclick="sellM(${LAST.i})">Продлить</button>`:''}${c[5]==='debt'?`<button class="bt a" onclick="payDebt(${LAST.i})">Погасить долг 8 000 ₸</button>`:''}${c[5]==='frozen'?`<button class="bt" onclick="freeze(${LAST.i})">Снять заморозку</button>`:''}<button class="bt o" onclick="cur='client';CI=${LAST.i};build()">Карточка</button></div></div>`}
 return said('Сканешь штрих-код — очухался не очухался, пробивает он эту воду или ещё думает','Скан → ответ за секунду: зелёный — турникет открыт, красный — видно почему.')+
 `<div class="scan"><div class="scanbox"><div>Клуб ${esc(CL[club])}</div><div class="big">Поднесите карту к сканеру</div><input id="scn" value="${esc(SCAN)}" placeholder="штрихкод" onkeydown="if(event.key==='Enter')scanInput()"><div class="btns" style="justify-content:center"><button class="bt a" onclick="scanInput()">Сканировать</button><button class="bt o" style="color:#fff;border-color:#fff" onclick="guest()">Гостевой визит</button></div><p class="note" style="color:#c9c3ba">Для демо нажмите на карту справа</p></div>
 <div>${r||'<div class="hint"><b>Подсказка:</b> нажмите «Скан» у любого клиента — увидите вход, заморозку, истёкший срок или долг.</div>'}<div class="box"><h3>Карты для проверки</h3>${C.slice(0,7).map((c,i)=>`<div class="kv"><span>${esc(c[0])} · <span class="mono">${c[1]}</span> ${cBadge(c)}</span><button class="bt s" onclick="scan('${c[1]}')">Скан</button></div>`).join('')}</div></div></div>
 <div class="box"><h3>Вход сегодня · ${esc(CLs[club])}</h3>${tbl(['Время','Клиент','Клуб'],VIS.filter(v=>v[0]===club).slice(0,8).map(v=>`<tr><td class="num">${esc(v[2])}</td><td>${esc(v[1])}</td><td>${esc(CLs[v[0]])}</td></tr>`))}</div>`};
SC.subs=()=>hint('Абонемент действует в обоих клубах. Продажа записывается в клуб, где её оформили. Заморозка сдвигает срок сама.')+
 `<div class="box"><h3>Виды абонементов</h3>${tbl(['Абонемент','>Цена','Срок','Занятий','Где действует'],ST.map(t=>`<tr><td><strong>${esc(t[0])}</strong></td><td class="r num">${tg(t[1])}</td><td>${t[2]} дн.</td><td>${t[3]||'безлимит'}</td><td>оба клуба</td></tr>`))}</div>
 <div class="box"><h3>Клиенты и действия <small>клуб ${esc(CLs[club])}</small></h3>${tbl(['Клиент','Абонемент','До','Куплен в','Статус',''],C.map((c,i)=>`<tr><td>${esc(c[0])}</td><td>${esc(ST[c[2]][0])}</td><td class="num">${esc(c[3])}</td><td>${esc(CLs[c[4]])}</td><td>${cBadge(c)}</td><td><button class="bt s" onclick="sellM(${i})">Продать / продлить</button> <button class="bt s o" onclick="freeze(${i})">${c[5]==='frozen'?'Разморозить':'Заморозить'}</button></td></tr>`))}<div class="btns"><button class="bt a" onclick="guest()">Гостевой визит · 3 000 ₸</button></div></div>`;
SC.bar=()=>{const s=CART.reduce((a,i)=>a+BAR[i][1],0);return said('Чтобы продать воду, надо выйти в другую иконку и зайти в другую программу','Бар — вкладка в том же окне ресепшна. Один чек, одна касса, одна смена.')+
 `<div class="g31"><div class="box"><h3>Товары бара · ${esc(CLs[club])}</h3>${tbl(['Товар','>Цена','>Остаток здесь','>В другом клубе',''],BAR.map((b,i)=>`<tr${b[2+club]<15?' class="hl"':''}><td>${esc(b[0])}</td><td class="r num">${tg(b[1])}</td><td class="r num">${b[2+club]}</td><td class="r num">${b[3-club]}</td><td><button class="bt s" onclick="addCart(${i})">+ в чек</button></td></tr>`))}<div class="note">Строки с подсветкой — мало осталось, владельцу придёт сигнал.</div></div>
 <div class="box"><h3>Чек <small>${CART.length} поз.</small></h3>${CART.length?CART.map(i=>`<div class="kv"><span>${esc(BAR[i][0])}</span><b class="num">${tg(BAR[i][1])}</b></div>`).join(''):'<p class="note">Нажмите «+ в чек» у товара.</p>'}<div class="kv"><span><strong>Итого</strong></span><b class="num">${tg(s)}</b></div><div class="btns"><button class="bt a" onclick="payCart('Kaspi')">Kaspi</button><button class="bt" onclick="payCart('Наличные')">Наличные</button><button class="bt o" onclick="CART=[];build()">Очистить</button></div></div></div>`};
SC.lockers=()=>{const L=LK[club];return said('Аренда шкафчиков, VIP-шкафчики — с сентября до сих пор этот вопрос решают','Здесь шкафчики — отдельная вкладка: план, кто занял, до какого числа, напоминание о продлении.')+
 strip([['Всего',L.length],['Свободно',L.filter(l=>l[2]==='free').length],['Занято',L.filter(l=>l[2]==='busy').length],['Просрочено',L.filter(l=>l[2]==='over').length]])+
 `<div class="box"><h3>План шкафчиков · ${esc(CL[club])} <small>нажмите на шкафчик</small></h3><div class="lk">${L.map((l,i)=>`<div class="${l[2]==='busy'?'busy':l[2]==='over'?'over':''} ${l[1]?'vip':''}" onclick="lkM(${i})">${esc(l[0])}</div>`).join('')}</div><p class="note">Зелёный — занят, красный — аренда просрочена, рамка золотом — VIP. Тарифы: обычный 3 000 ₸/мес, VIP 8 000 ₸/мес.</p></div>
 <div class="box"><h3>Просроченные аренды</h3>${tbl(['Шкафчик','Арендатор','Срок до',''],L.map((l,i)=>[l,i]).filter(x=>x[0][2]==='over').map(([l,i])=>`<tr><td>${esc(l[0])}</td><td>${esc(l[3])}</td><td class="num">${esc(l[4])}</td><td><button class="bt s" onclick="lkM(${i})">Открыть</button></td></tr>`))}</div>`};
SC.shift=()=>{const S=SALES.filter(s=>s[0]===club);const cash=S.filter(s=>s[3]==='Наличные').reduce((a,s)=>a+s[2],0),kas=S.filter(s=>s[3]==='Kaspi').reduce((a,s)=>a+s[2],0);
 return hint('Одна смена на всё: абонементы, бар, шкафчики, персоналки. При закрытии считается, сколько наличных сдать, и владельцу уходит отчёт.')+
 strip([['Смена',SHIFT[club]?'открыта':'закрыта',ROLES['Администратор'].n+', с 07:00'],['Наличные',tg(cash),'в кассе'],['Kaspi',tg(kas),'переводы и QR'],['Всего',tg(cash+kas)]])+
 `<div class="box"><h3>Операции смены · ${esc(CLs[club])}</h3>${tbl(['Что','Клиент','Оплата','>Сумма'],S.map(s=>`<tr><td>${esc(s[1])}</td><td>${esc(s[4])}</td><td>${esc(s[3])}</td><td class="r num">${tg(s[2])}</td></tr>`))}<div class="btns"><button class="bt a" onclick="shiftToggle()">${SHIFT[club]?'Закрыть смену и сдать кассу':'Открыть смену'}</button></div></div>`};
SC.sched=()=>hint('Записаться можно с ресепшна или из кабинета клиента. Напоминание о занятии приходит в WhatsApp за 2 часа.')+
 `<div class="box"><h3>Расписание недели <small>оба клуба</small></h3>${tbl(['День','Время','Занятие','Тренер','Клуб','Места',''],GR.map((g,i)=>`<tr><td>${g[0]}</td><td class="num">${g[1]}</td><td><strong>${esc(g[2])}</strong></td><td>${esc(g[3])}</td><td>${esc(CLs[g[4]])}</td><td style="min-width:110px">${g[6]}/${g[5]}${bar(g[6]/g[5]*100)}</td><td><button class="bt s" onclick="book(${i})">Записать</button></td></tr>`))}</div>`;
SC.trainers=()=>hint('Процент тренера считается сам: персональные тренировки × цена × процент + ставка за групповые.')+
 `<div class="box"><h3>Тренеры · ноябрь</h3>${tbl(['Тренер','Клуб','>Персоналок','>Цена','>%','>Групповых','>К выплате'],TR.map(t=>`<tr><td><strong>${esc(t[0])}</strong></td><td>${esc(CLs[t[1]])}</td><td class="r num">${t[2]}</td><td class="r num">${tg(t[3])}</td><td class="r">${t[4]}%</td><td class="r num">${t[5]}</td><td class="r num">${tg(t[2]*t[3]*t[4]/100+t[5]*2500)}</td></tr>`))}<div class="note">Ставка за групповое занятие — 2 500 ₸. Правила задаёт владелец: процент с персоналки, ставка за группу, бонус за продление абонемента клиентом тренера. Тренер видит только свою строку и свои занятия, администратор — расписание, владелец — всё.</div></div>`;
let CI=1;
SC.clients=()=>hint('Одна база на оба клуба. Видно, где куплен абонемент и сколько раз человек был в каждом зале.')+
 `<div class="box"><h3>Клиенты <small>${C.length} из 1 846 в демо</small></h3>${tbl(['Клиент','Телефон','Абонемент','До','Куплен в','>Центр','>Самал','Статус',''],C.map((c,i)=>`<tr><td>${esc(c[0])}</td><td class="num">${esc(c[8])}</td><td>${esc(ST[c[2]][0])}</td><td class="num">${esc(c[3])}</td><td>${esc(CLs[c[4]])}</td><td class="r num">${c[6]}</td><td class="r num">${c[7]}</td><td>${cBadge(c)}</td><td><button class="bt s o" onclick="CI=${i};go('client')">Открыть</button></td></tr>`))}</div>`;
SC.client=()=>{const c=C[CI];return `<div class="g31"><div class="box"><h3>${esc(c[0])} ${cBadge(c)}</h3><div class="kv"><span>Штрихкод карты</span><b class="mono">${c[1]}</b></div><div class="kv"><span>Телефон</span><b>${esc(c[8])}</b></div><div class="kv"><span>Абонемент</span><b>${esc(ST[c[2]][0])} до ${esc(c[3])}</b></div><div class="kv"><span>Куплен в клубе</span><b>${esc(CL[c[4]])}</b></div><div class="kv"><span>Посещения</span><b>Центр ${c[6]} · Самал ${c[7]}</b></div><div class="kv"><span>Шкафчик</span><b>${esc(c[9]||'нет')}</b></div><div class="btns"><button class="bt a" onclick="sellM(${CI})">Продлить</button><button class="bt o" onclick="freeze(${CI})">${c[5]==='frozen'?'Разморозить':'Заморозить'}</button><button class="bt o" onclick="toast('Сообщение в WhatsApp отправлено: «Ваш абонемент заканчивается ${esc(c[3])}, продлить можно на ресепшне или по ссылке».')">Напомнить в WhatsApp</button></div></div>
 <div class="box"><h3>История</h3>${['01.12 · вход, '+CLs[club],'28.11 · вход, Самал','26.11 · бар, 900 ₸','20.11 · продление, Центр','12.11 · заморозка 7 дней (болезнь)'].map(x=>`<div class="kv"><span>${esc(x)}</span></div>`).join('')}<p class="note">Выбор клиента: ${C.map((x,i)=>`<a style="cursor:pointer;text-decoration:underline" onclick="CI=${i};build()">${esc(x[0].split(' ')[0])}</a>`).join(', ')}</p></div></div>`};
SC.cab=()=>`<div class="g2"><div class="phone"><div class="ph">кабинет клиента · ссылка в WhatsApp</div><div class="pc"><b>Алия, ваш абонемент</b>Безлимит до 27.12 · оба клуба</div><div class="pc" onclick="book(0)"><b>Записаться на занятие</b>Пн 08:00 · Функциональный · 4 места</div><div class="pc"><b>Штрихкод для входа</b><span class="mono">||| 4600112 |||</span></div><div class="pc"><b>Заморозить</b>до 14 дней в год</div><div class="pc"><b>Мой шкафчик</b>не арендован · VIP 8 000 ₸/мес</div></div>
 <div class="box"><h3>Кабинет клиента</h3><p>Клиент открывает ссылку из WhatsApp — без скачивания приложения. Видит срок абонемента, записывается на групповые, показывает штрихкод на ресепшне, если забыл карту. Многие в городе не сидят в Instagram — поэтому всё через WhatsApp и телефон.</p><div class="kv"><span>Вход</span><b>по номеру телефона</b></div><div class="kv"><span>Напоминания</span><b>конец абонемента, занятие, шкафчик</b></div></div></div>`;
SC.imp=()=>{const st=['Доступ к Аттике (официально или по логину)','Выгрузка клиентов и карт','Абонементы, сроки, остатки занятий','Сверка с администраторами','Запуск: старые штрихкоды работают'];return said('Как перенести данные с Аттики, если у них код закрыт?','Два пути: официальный доступ или считывание с экрана по вашему логину. Около суток.')+
 `<div class="box"><h3>Перенос из Аттики</h3><div class="steps">${st.map((x,i)=>`<div class="${i<IMP.step?'dn':i===IMP.step?'on':''}">${i+1}. ${esc(x)}</div>`).join('')}</div>${bar(IMP.step/4*100)}<div class="btns"><button class="bt a" onclick="impRun()">${IMP.step>=4?'Перенос завершён':'Следующий шаг'}</button></div><p class="note">Карты клиентов не меняем: штрихкоды из Аттики работают на новом сканере. Данные хранятся на вашем сервере с ежедневной копией — как с прошлым компьютером больше не случится.</p></div>`};
SC.fr=()=>hint('Это задел на будущее, в первый пакет не входит. Показываем, что система выдержит сеть.')+
 `<div class="g2"><div class="box"><h3>Франшиза · позже</h3><div class="kv"><span>Клубы сети</span><b>2 своих + партнёры</b></div><div class="kv"><span>У каждого клуба</span><b>свой ресепшн, касса, отчёт</b></div><div class="kv"><span>Роялти</span><b>% с выручки считается сам</b></div><div class="kv"><span>Владелец сети видит</span><b>сводно и по каждому клубу</b></div><div class="kv"><span>Стандарты</span><b>единые абонементы, цены, бренд</b></div></div>
 <div class="box"><h3>Почему это важно сейчас</h3><p>Покупатель франшизы смотрит на систему: как ведутся клиенты, касса, отчёты. Своя программа без ежемесячной аренды — сильный аргумент в пакете франшизы. Подключение клуба-партнёра — отдельным этапом, когда будет товарный знак.</p></div></div>`;
SC.rights=()=>`<div class="box"><h3>Роли и права</h3>${tbl(['Роль','Что делает','Что не видит'],[['Владелец','оба клуба, деньги, отчёты, права, перенос','—'],['Администратор','скан, абонементы, бар, шкафчики, касса своего клуба','выручку сети, зарплаты тренеров'],['Тренер','свои занятия и клиенты, свой процент','кассу и чужие деньги']].map(r=>`<tr><td><strong>${r[0]}</strong></td><td>${r[1]}</td><td>${r[2]}</td></tr>`))}<p class="note">Администратор «Самала» видит только свой ресепшн. Владелец переключает клубы. Каждое действие пишется в журнал: кто, когда, какую сумму.</p></div>`+hint('Переключите роль в верхнем правом углу — разделы поменяются.');
SC.price=()=>`<div class="g2"><div class="box"><h3>Стоимость</h3><div class="kv"><span>Разработка «под ключ»</span><b class="num">1 500 000 ₸</b></div><div class="kv"><span>Срок</span><b>4–6 недель</b></div><div class="kv"><span>Предоплата 10%</span><b class="num">150 000 ₸</b></div><div class="kv"><span>После запуска базы 45%</span><b class="num">675 000 ₸</b></div><div class="kv"><span>После сдачи 45%</span><b class="num">675 000 ₸</b></div><div class="kv"><span>Аренда в месяц</span><b>0 ₸</b></div><div class="kv"><span>Сопровождение</span><b>3 месяца включено</b></div></div>
 <div class="box"><h3>Сравнение за 2 года</h3><div class="kv"><span>Аренда текущей программы 70 000 ₸ × 24</span><b class="num">1 680 000 ₸</b></div><div class="kv"><span>Своя система, разово</span><b class="num">1 500 000 ₸</b></div><div class="kv"><span>Сервер</span><b>бесплатно до 10 ГБ, далее ~5 $/мес</b></div><p class="note">Через два года аренда уже дороже, а программа так и не ваша. Своя — навсегда: код, сервер и данные у вас.</p></div></div>`;

function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${esc(k)}')"><div class="rav">${v.av}</div><div><b>${esc(k)}</b><span>${esc(v.n)} · ${esc(v.note)}</span></div></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option>${esc(k)}</option>`).join('')}
const allowed=k=>ROLES[role].s.indexOf(k)>=0;
function enter(k){role=ROLES[k]?k:'Владелец';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');document.getElementById('rsel').value=role;document.getElementById('me').textContent=ROLES[role].av;if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role;if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`Роль <b>${esc(role)}</b>: ${esc(ROLES[role].note)}.`)}
function goSec(k){const S=SEC.find(x=>x.k===k);const f=S.sub.find(x=>allowed(x[0]));if(f)go(f[0])}
function buildRail(){const vis=SEC.filter(s=>s.sub.some(x=>allowed(x[0])));document.getElementById('rail').innerHTML=vis.map((s,i)=>`<div class="ri ${s.k===SECOF[cur]?'on':''}" onclick="goSec('${s.k}')"><span>${String(i+1).padStart(2,'0')}</span>${s.n}</div>`).join('');
 const S=SEC.find(x=>x.k===SECOF[cur]);document.getElementById('tabs').innerHTML=S.sub.filter(x=>allowed(x[0])).map(x=>`<a class="${x[0]===cur?'on':''}" onclick="go('${x[0]}')">${esc(x[1])}</a>`).join('');
 document.getElementById('crumb').innerHTML=`${esc(S.n)} / <b>${esc(SUBN[cur])}</b> · клуб ${esc(CLs[club])} · ${esc(role)}, ${esc(ROLES[role].n)}`}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];buildRail();document.getElementById('ttl').textContent=SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();try{history.replaceState(null,'','?s='+cur)}catch(e){}}
function go(k){if(!allowed(k)){toast('Этой роли раздел недоступен — так работают права. Переключите роль.');return}cur=k;build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(m){const t=document.getElementById('toast');t.innerHTML=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6000)}
const TOUR=[['desk','1 · Скан абонемента — вход за секунду.'],['subs','2 · Один абонемент — два зала.'],['bar','3 · Бар в том же окне.'],['lockers','4 · Шкафчики и VIP.'],['shift','5 · Касса и закрытие смены.'],['rep','6 · Отчёты: продажа там, где купили.'],['daily','7 · Отчёт в WhatsApp вместо фото экрана.'],['imp','8 · Перенос из Аттики.'],['price','9 · 1,5 млн разово вместо аренды.']];
let ti=-1,tRun=false;function tour(){if(tRun){tRun=false;return}tRun=true;ti=-1;step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast('Сценарий закончен — всё кликается.');return}const [k,m]=TOUR[ti];if(!allowed(k))switchRole('Владелец');cur=k;build();toast('<b>'+m+'</b>');setTimeout(step,5200)}
function stopTour(){tRun=false}
(function(){renderRoles();document.getElementById('rsel').addEventListener('change',e=>switchRole(e.target.value));document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeM();tRun=false}});
 let q='';try{q=new URLSearchParams(location.search).get('s')||''}catch(e){}
 if(q&&SECOF[q]){const r=Object.keys(ROLES).find(k=>ROLES[k].s.indexOf(q)>=0);if(r){cur=q;enter(r)}}})();
