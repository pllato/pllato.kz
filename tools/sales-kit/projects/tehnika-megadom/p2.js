
/* ---------- элементы интерфейса ---------- */
const K=(ru,kk)=>LANG==='kk'?kk:ru;
const head=(t,p,b='')=>`<div class="hd"><div><h2>${T(t)}</h2>${p?`<p>${T(p)}</p>`:''}</div>${b?`<div class="btns">${b}</div>`:''}</div>`;
const kpi=a=>`<div class="kpis">${a.map(x=>`<div class="k ${x[3]||''}"><small>${T(x[0])}</small><b>${x[1]}</b>${x[2]?`<i>${T(x[2])}</i>`:''}</div>`).join('')}</div>`;
const blk=(t,b,s='',bt='')=>`<div class="blk"><div class="bh"><h3>${T(t)}</h3>${s||bt?`<div class="btns" style="align-items:center">${s?`<small>${s}</small>`:''}${bt}</div>`:''}</div><div class="bb">${b}</div></div>`;
const tbl=(h,rows)=>`<div class="tw"><table class="t"><thead><tr>${h.map(x=>x[0]==='>'?`<th class="r">${x.slice(1)}</th>`:`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.join('')||`<tr><td colspan="${h.length}" class="small">Пусто</td></tr>`}</tbody></table></div>`;
const dot=(c,t)=>`<span class="dt ${c}">${t}</span>`;
const bar=(v,c='')=>`<div class="bar ${c}"><i style="width:${Math.max(0,Math.min(100,v))}%"></i></div>`;
const said=(t,w='Ермек')=>`<div class="said"><b>СО ВСТРЕЧИ 28.12 · ${esc(w).toUpperCase()}</b>«${t}»</div>`;
const btn=(t,f,c='g')=>`<button class="btn ${c}" onclick="${f}">${t}</button>`;
const sbtn=(t,f,c='g')=>`<button class="btn sm ${c}" onclick="${f}">${t}</button>`;
const ICP={
 fr:'<rect x="14" y="4" width="20" height="40" rx="2"/><path d="M14 18h20M18 9v5M18 23v7"/>',
 wm:'<rect x="10" y="5" width="28" height="38" rx="2"/><circle cx="24" cy="27" r="9"/><path d="M10 13h28M15 9h5"/>',
 tv:'<rect x="5" y="9" width="38" height="24" rx="1.5"/><path d="M18 40h12M24 33v7"/>',
 ac:'<rect x="5" y="12" width="38" height="14" rx="2"/><path d="M9 22h30M14 31l-2 6M24 31v7M34 31l2 6"/>',
 st:'<rect x="10" y="6" width="28" height="36" rx="2"/><path d="M10 18h28"/><circle cx="18" cy="12" r="2.5"/><circle cx="30" cy="12" r="2.5"/><rect x="15" y="23" width="18" height="12"/>',
 dw:'<rect x="10" y="5" width="28" height="38" rx="2"/><path d="M10 12h28M15 21h18v15H15z"/><circle cx="33" cy="8.5" r="1.3"/>',
 wh:'<rect x="15" y="4" width="18" height="34" rx="9"/><path d="M20 38v6M28 38v6M24 14v10"/>'};
const icon=(c,s=44,col='#24689f')=>`<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" stroke="${col}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${ICP[CIC[c]]||ICP.fr}</svg>`;
const price=p=>{const n=priceNow(p);return n<p.price?`<span class="pr"><s>${fmt(p.price)}</s>${tg(n)}</span>`:`<span class="pr">${tg(p.price)}</span>`};
const clName=id=>{const c=CL(id);return `<a onclick="card('cl','${id}')" style="cursor:pointer;color:var(--blue)">${esc(c.n)}</a>`};
const decSales=()=>D.ord.filter(o=>o.st==='оплачен');
const sumSales=()=>decSales().reduce((a,o)=>a+ordSum(o),0);
const sumMargin=()=>decSales().reduce((a,o)=>a+ordSum(o)-ordCost(o),0);
const stockMoney=pt=>D.units.filter(u=>u.st!=='продан'&&(!pt||u.pt===pt)).reduce((a,u)=>a+u.cost,0);

/* ---------- 01 · пульт ---------- */
SC.dash=()=>{const S=sumSales(),M=sumMargin(),cr=decSales().filter(o=>/Рассрочка|Кредит|Red/.test(o.pay));const crS=cr.reduce((a,o)=>a+ordSum(o),0);
 const nl=D.leads.filter(l=>l.st==='Новая заявка').length,dl=D.dlv.filter(x=>x.slot.startsWith('29.12')||x.slot.startsWith('28.12')&&x.st!=='установлено');
 const ch={};decSales().forEach(o=>ch[o.src]=(ch[o.src]||0)+ordSum(o));const chs=Object.entries(ch).sort((a,b)=>b[1]-a[1]);const mx=chs[0]?chs[0][1]:1;
 const top={};decSales().forEach(o=>o.items.forEach(x=>top[x.s]=(top[x.s]||0)+x.q));const tops=Object.entries(top).sort((a,b)=>b[1]-a[1]).slice(0,6);
 const late=D.leads.filter(l=>l.late&&l.st==='Новая заявка');const lowSt=PR.filter(p=>stockQ(p.id)<=1);const waitPay=D.ord.filter(o=>o.st==='ждёт оплаты');
 const att=[
  late.length?[K(`${late.length} заявка без ответа больше часа`,`${late.length} өтінім 1 сағаттан астам жауапсыз`),'leads','r']:null,
  waitPay.length?[K(`${waitPay.length} заказа ждут оплаты — резерв снимется через 3 дня`,`${waitPay.length} тапсырыс төлемді күтуде — резерв 3 күннен кейін алынады`),'orders','wr']:null,
  lowSt.length?[K('Заканчиваются: ','Аяқталып жатыр: ')+lowSt.slice(0,3).map(p=>p.n).join(', '),'stock','wr']:null,
  [K(`Kaspi: ${D.kz.orders.filter(o=>o.st==='новый').length} новый заказ — принять до 18:00`,`Kaspi: ${D.kz.orders.filter(o=>o.st==='новый').length} жаңа тапсырыс — 18:00-ге дейін қабылдау`),'kaspi','r'],
  [K('ЭСФ: 1 документ ждёт отправки (срок — 15 дней)','ЭШФ: 1 құжат жіберуді күтуде (мерзімі — 15 күн)'),'docs','wr'],
  [K('Доставки на завтра: ','Ертеңгі жеткізулер: ')+D.dlv.filter(x=>x.slot.startsWith('29.12')).length+K(', из них с установкой ',', оның ішінде орнатумен ')+D.dlv.filter(x=>x.slot.startsWith('29.12')&&x.inst).length,'dlv','b']].filter(Boolean);
 const M6=[['Июл',9.8],['Авг',11.2],['Сен',12.4],['Окт',13.9],['Ноя',15.1],['Дек',S/1e6]];const mm=Math.max(...M6.map(x=>x[1]));
 return head('Пульт собственника','Всё о магазине — одним экраном: деньги, техника, заявки, доставка. Цифры считаются сами из продаж, кассы и склада.',btn(T('Сравнение с подписками'),"go('subs')"))+
 kpi([['Выручка за декабрь',mln(S),'+'+pct((S/1e6/15.1-1)*100)+K(' к ноябрю',' қарашаға қарағанда'),'bl'],['Маржа',mln(M),pct(M/S*100)+' '+T('от выручки'),'ok'],['Техника на складе',mln(stockMoney()),'по себестоимости'],['Заявок сегодня',D.leads.filter(l=>/:/.test(l.t)).length,nl+' '+T('новых')],['Доставок сегодня',dl.length,T('из них с установкой')+' '+dl.filter(x=>x.inst).length],['В рассрочку и кредит',pct(crS/S*100),'доля продаж','wr']])+
 `<div class="g64">`+blk('Что требует решения сегодня',att.map(a=>`<div style="display:flex;justify-content:space-between;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)">${dot(a[2]==='b'?'bl':a[2]==='r'?'bad':'wr',esc(a[0]))}${sbtn(K('Открыть','Ашу'),`go('${a[1]}')`)}</div>`).join(''))+
 blk('Продажи по каналам · декабрь',chs.map(([k,v])=>`<div style="display:grid;grid-template-columns:90px 1fr 110px;gap:10px;align-items:center;margin:6px 0"><span>${k}</span>${bar(v/mx*100,k==='Instagram'?'r':'')}<span class="mono" style="text-align:right">${mln(v)}</span></div>`).join('')+`<p class="small" style="margin:8px 0 0">${K('Источник ставится при создании заявки — менеджер выбирает одним нажатием.','Дереккөз өтінім құрылғанда бір рет басу арқылы таңдалады.')}</p>`)+`</div>`+
 `<div class="g2">`+blk('Выручка по месяцам',`<div class="chart">${M6.map((x,i)=>`<div class="${i===5?'cur':''}"><em>${x[1].toFixed(1)}</em><i style="height:${x[1]/mm*120}px"></i>${x[0]}</div>`).join('')}</div><p class="small" style="margin:6px 0 0">${K('млн ₸ · июль–ноябрь перенесены из uMag и Wipon','млн ₸ · шілде–қараша uMag пен Wipon-нан көшірілді')}</p>`)+
 blk('Топ моделей · декабрь',tbl([K('Модель','Модель'),K('>Продано','>Сатылды'),K('>Остаток','>Қалдық'),K('>Маржа с шт','>Бір данадан маржа')],tops.map(([s,q])=>{const p=P(s);return `<tr class="cl" onclick="card('sku','${s}')"><td>${icon(p.cat,20)} ${esc(p.n)}</td><td class="r">${q}</td><td class="r">${stockQ(s)}</td><td class="r">${tg(p.price-p.cost)}</td></tr>`})))+`</div>`+
 blk('Остатки по точкам · в деньгах',`<div class="g3">${PTS.map(p=>`<div><b>${p.n}</b><div class="small">${p.addr}</div><div class="mono" style="font-size:20px;margin-top:6px">${mln(stockMoney(p.id))}</div><div class="small">${D.units.filter(u=>u.pt===p.id&&u.st!=='продан').length} ${K('ед. техники','дана техника')}</div></div>`).join('')}</div>`);};

function daySend(){logA(ROLES[role].n,'Отправлена сводка дня','Пульт');toast('Сводка за 28.12 отправлена Алмату в WhatsApp (в демо — имитация).')}
SC.day=()=>{const ops=D.shift.ops;const by={};ops.forEach(o=>by[o[1]]=(by[o[1]]||0)+o[2]);const tot=ops.reduce((a,o)=>a+o[2],0);
 return head('Итоги дня · 28.12','Короткая сводка, которая в 19:00 приходит собственнику в WhatsApp: продажи, касса, заявки, доставки.',btn('Отправить сводку в WhatsApp',"daySend()",'o'))+
 kpi([['Продано за день',tg(tot),ops.length+' чеков'],['Средний чек',tg(ops.length?tot/ops.length:0)],['Новых заявок',D.leads.filter(l=>/:/.test(l.t)).length],['Доставлено и установлено',D.dlv.filter(x=>x.slot.startsWith('28.12')&&x.st==='установлено').length]])+
 `<div class="g2">`+blk('Касса по способам оплаты',tbl(['Способ','>Сумма','>Доля'],Object.entries(by).map(([k,v])=>`<tr><td>${k}</td><td class="r">${tg(v)}</td><td class="r">${pct(v/tot*100)}</td></tr>`)))+
 blk('Текст сводки',`<div class="rcpt" style="max-width:none">ЖАЙЛЫ ҮЙ · 28.12<hr>Продажи: ${tg(tot)} (${ops.length} чеков)<br>Kaspi и рассрочки: ${pct(tot?((by['Kaspi QR']||0)+(by['Kaspi Red']||0)+(by['Рассрочка Kaspi 0-0-12']||0))/tot*100:0)}<br>Новые заявки: ${D.leads.filter(l=>/:/.test(l.t)).length} · без ответа &gt;1 ч: ${D.leads.filter(l=>l.late).length}<br>Доставки завтра: ${D.dlv.filter(x=>x.slot.startsWith('29.12')).length}<br>Остаток техники: ${mln(stockMoney())}<hr>Подробно: пульт → Итоги дня</div>`)+`</div>`;};

/* ---------- 02 · продажи ---------- */
let LDRAG=null;
function ldDrop(st){if(!LDRAG)return;const l=LD(LDRAG);if(!l)return;l.st=st;if(st==='Продано')toast(`Заявка ${l.id} продана — в аналитике и у клиента в истории.`);logA(ROLES[role].n,`Заявка ${l.id} → «${st}»`,'Продажи');LDRAG=null;save();build()}
function ldNext(id){const l=LD(id);const i=STAGES.indexOf(l.st);if(i<STAGES.length-1){l.st=STAGES[i+1];logA(ROLES[role].n,`Заявка ${id} → «${l.st}»`,'Продажи');save();closeM();build();toast(`Заявка ${id}: этап «${l.st}».`)}}
SC.leads=()=>{const act=D.leads.filter(l=>!l.lost);const work=act.filter(l=>l.st!=='Продано');const ws=work.reduce((a,l)=>a+P(l.s).price*l.q,0);
 return head('Заявки и воронка','Заявки из Instagram, WhatsApp, звонков, ярмарок и Kaspi — в одной воронке. Перетащите карточку на следующий этап.',btn(T('Новая заявка +'),"card('newlead')",'o'))+
 said('Мне, конечно, нужны воронки. Основная продажа — через ярмарки, через Instagram.')+
 kpi([['в воронке',work.length],['сумма в работе',mln(ws)],['конверсия в продажу','31%','за декабрь'],['без ответа больше 1 часа',work.filter(l=>l.late).length,'','bad']])+
 `<div class="kb">${STAGES.map(st=>{const L=act.filter(l=>l.st===st);return `<div class="kc" ondragover="event.preventDefault();this.classList.add('drop')" ondragleave="this.classList.remove('drop')" ondrop="ldDrop('${st}')"><h4>${T(st)}<span>${L.length}</span></h4>${L.map(l=>{const p=P(l.s),c=CL(l.cl);return `<div class="kcard ${l.late?'r':st==='Продано'?'ok':''}" draggable="true" ondragstart="LDRAG='${l.id}'" onclick="card('lead','${l.id}')"><b>${esc(c.n)}</b>${esc(l.need)}<div class="kf"><span class="tag ${l.src==='Instagram'?'r':l.src==='Kaspi'?'k':''}">${l.src}</span><span class="mono">${fmt(p.price*l.q)}</span></div><div class="kf"><span>${l.mgr.split(' ')[0]}</span><span>${l.t}${l.late?' · ждёт':''}</span></div></div>`}).join('')}</div>`}).join('')}</div>`+
 `<p class="small">На телефоне колонки листаются пальцем. Карточку можно открыть — там переписка, подбор техники по остаткам и счёт.</p>`;};
let CLF='all';
SC.clients=()=>{const L=D.cl.filter(c=>CLF==='all'||(CLF==='gold'?lvlOf(c.sum)[0]==='Золото':CLF==='sleep'?c.last<addD(TODAY,-120):c.bd));
 return head('Клиенты и повторные продажи','Вся история покупок, гарантии, бонусы. Система подсказывает, кому позвонить: день рождения, конец гарантии, «спящие» клиенты.',btn('Рассылка по сегменту',"card('mail')"))+
 `<div class="flt">${[['all','Все'],['gold','Золото'],['sleep','Не покупали 4+ мес'],['bd','День рождения скоро']].map(x=>`<a class="${CLF===x[0]?'on':''}" onclick="CLF='${x[0]}';build()">${x[1]}</a>`).join('')}</div>`+
 blk(`Клиенты · ${L.length}`,tbl(['Клиент','Телефон','Город','Источник','Уровень','>Покупок на','>Бонусы','Последняя покупка'],L.map(c=>{const l=lvlOf(c.sum);return `<tr class="cl" onclick="card('cl','${c.id}')"><td>${esc(c.n)}${c.bd?' <span class="tag r">ДР '+dt(c.bd)+'</span>':''}</td><td class="mono">${c.ph}</td><td>${c.city}</td><td>${c.src}</td><td>${l[0]}</td><td class="r">${tg(c.sum)}</td><td class="r">${fmt(c.bon)}</td><td>${dt(c.last)}</td></tr>`})))+
 blk('Повторные продажи — подсказки',`<div class="g3"><div><b>Купили холодильник 1–2 года назад</b><p class="small">14 клиентов — предложить стиральную или посудомойку со скидкой бонусами.</p>${sbtn('Создать задачу',"toast('Задача менеджеру создана: обзвон 14 клиентов.')")}</div><div><b>Заканчивается гарантия</b><p class="small">6 клиентов — предложить продлённую гарантию или обслуживание кондиционера.</p>${sbtn('Создать задачу',"toast('Задача создана: 6 звонков по гарантии.')")}</div><div><b>Сезон кондиционеров</b><p class="small">Весной — тем, кто купил в 2025 году, напоминание о чистке.</p>${sbtn('Запланировать',"toast('Напоминание запланировано на 01.04.2027.')")}</div></div>`);};
SC.orders=()=>{const L=D.ord.slice(0,22);return head('Заказы и счета','Каждый заказ: товар с серийным номером, оплата, резерв, доставка. Счёт и накладная — одной кнопкой, без бумажной книги.',btn('Новый заказ',"go('pos')",'o'))+
 kpi([['Заказов в декабре',D.ord.length],['Ждут оплаты',D.ord.filter(o=>o.st==='ждёт оплаты').length,'резерв 3 дня','wr'],['В резерве',D.ord.filter(o=>o.st==='в резерве').length],['Со скидкой',D.ord.filter(o=>o.disc).length]])+
 blk('Заказы',tbl(['№','Дата','Клиент','Техника','Оплата','Менеджер','>Сумма','Статус',''],L.map(o=>{const p=P(o.items[0].s);return `<tr><td class="mono">${o.id}</td><td>${dt(o.d)}</td><td>${clName(o.cl)}</td><td>${esc(p.n)}${o.items[0].q>1?' × '+o.items[0].q:''}</td><td>${o.pay}</td><td>${o.mgr.split(' ')[0]}</td><td class="r">${tg(ordSum(o))}</td><td>${dot(o.st==='оплачен'?'ok':o.st==='ждёт оплаты'?'wr':'bl',o.st)}</td><td>${sbtn('Счёт',`card('inv','${o.id}')`)}</td></tr>`})));};
SC.credit=()=>{const L=D.ord.filter(o=>/Рассрочка|Кредит|Red/.test(o.pay));const by={};L.forEach(o=>{by[o.pay]=(by[o.pay]||0)+ordSum(o)});const tot=L.reduce((a,o)=>a+ordSum(o),0);
 return head('Рассрочка и кредит','Kaspi Red, рассрочка Kaspi и Halyk, кредит Home Credit — как способы оплаты в заказе. Видно, сколько продаёте в рассрочку и сколько стоит комиссия банков.',btn('Калькулятор рассрочки',"card('calc')",'o'))+
 kpi([['Продано в рассрочку и кредит',mln(tot),L.length+' заказов'],['Доля в продажах',pct(tot/sumSales()*100)],['Комиссия банков (оценка)',tg(tot*0.07),'условно 7%','wr'],['Средний чек в рассрочку',tg(tot/L.length)]])+
 `<div class="g2">`+blk('По способам',tbl(['Способ','>Сумма','>Доля'],Object.entries(by).map(([k,v])=>`<tr><td>${k}</td><td class="r">${tg(v)}</td><td class="r">${pct(v/tot*100)}</td></tr>`)))+
 blk('Как это работает',`<div class="steps"><div>Менеджер выбирает модель и способ «Рассрочка Kaspi 0-0-12» — система показывает платёж в месяц.</div><div>Клиент подтверждает в приложении банка (QR на кассе). Заказ получает отметку банка.</div><div>Деньги приходят от банка за вычетом комиссии — бухгалтер видит сверку по каждому заказу.</div><div>Интеграция — через кабинеты банков/API партнёров, где они доступны; иначе — отметка вручную.</div></div>`)+`</div>`+
 blk('Заказы в рассрочку',tbl(['№','Клиент','Техника','Способ','>Сумма','>В месяц'],L.slice(0,12).map(o=>{const m=/12/.test(o.pay)?12:/6/.test(o.pay)?6:/Home/.test(o.pay)?24:3;return `<tr><td class="mono">${o.id}</td><td>${clName(o.cl)}</td><td>${esc(P(o.items[0].s).n)}</td><td>${o.pay}</td><td class="r">${tg(ordSum(o))}</td><td class="r">${tg(ordSum(o)/m)}</td></tr>`})));};
