/* ПневмоДала · демо для Егора (компрессоры) · данные вымышленные */
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const fmt=n=>new Intl.NumberFormat('ru-RU').format(Math.round(n));
const tg=n=>fmt(n)+' ₸';
const pct=(a,b)=>b?Math.round(a/b*100):0;
const bar=w=>`<div class="bar"><i style="width:${Math.max(2,Math.min(100,w))}%"></i></div>`;
const said=(q,a)=>`<div class="said"><b>ЕГОР, 30.11</b><i>«${q}»</i>${a?`<div class="sa">${a}</div>`:''}</div>`;
const tbl=(h,rows)=>`<div class="tw"><table class="t"><thead><tr>${h.map(x=>`<th${x[0]==='>'?' class="r"':''}>${x.replace(/^>/,'')}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
const strip=a=>`<div class="strip">${a.map(x=>`<div><small>${x[0]}</small><b>${x[1]}</b>${x[2]?`<i>${x[2]}</i>`:''}</div>`).join('')}</div>`;
const hint=t=>`<div class="hint"><b>Подсказка:</b> ${t}</div>`;

const SEC=[
 {k:'own',n:'Руководителю',sub:[['dash','Пульт'],['anal','Маржа и оборачиваемость'],['reorder','Закуп у завода']]},
 {k:'sale',n:'Продажи',sub:[['funnel','Воронки'],['lead','Карточка заявки'],['pick','Подбор компрессора'],['kp','КП · шаблоны'],['inv','Счёт и резерв'],['clients','Клиенты и дилеры'],['service','Сервис по наработке']]},
 {k:'skl',n:'Склад',sub:[['stock','Остатки и резерв'],['income','Приход партии'],['moves','Движения · FIFO'],['rev','Инвентаризация']]},
 {k:'com',n:'Связь',sub:[['wa','WhatsApp'],['calls','Звонки и почта']]},
 {k:'ch',n:'Сайт и маркетплейсы',sub:[['site','Сайт: цены и остатки'],['mp','Kaspi и Ozon']]},
 {k:'acc',n:'Бухгалтеру',sub:[['buh','Выгрузки в 1С'],['imp','Перенос из 1С']]},
 {k:'sys',n:'О системе',sub:[['help','Как смотреть демо'],['rights','Роли и права'],['launch','Стоимость']]}
];
const SECOF={},SUBN={},ALL=[];SEC.forEach(s=>s.sub.forEach(x=>{SECOF[x[0]]=s.k;SUBN[x[0]]=x[1];ALL.push(x[0])}));
const ROLES={
 'Руководитель':{av:'ЕГ',n:'Егор',note:'всё: деньги, маржа, закуп у завода, права',s:ALL.slice()},
 'Менеджер':{av:'МН',n:'Алексей',note:'заявки, подбор, КП, счета, резерв, WhatsApp; закупочные цены не видит',s:['help','funnel','lead','pick','kp','inv','clients','service','stock','wa','calls','site','mp']},
 'Бухгалтер':{av:'БХ',n:'Галина',note:'склад, приход, движения, инвентаризация, выгрузки в 1С',s:['help','stock','income','moves','rev','buh','imp','inv']}
};
let role='Руководитель',cur='dash';

/* номенклатура: [код, наименование, группа, цена ₸, себест ₸, остаток, резерв, продано 30 дн, дней без продаж, л/мин, бар, ресивер л, тип] */
const P=[
 ['KP-50','Компрессор поршневой 50 л, 260 л/мин','Оборудование',189000,121000,14,2,6,3,260,8,50,'масл'],
 ['KP-100','Компрессор поршневой 100 л, 420 л/мин','Оборудование',329000,214000,9,1,4,5,420,10,100,'масл'],
 ['KP-270','Компрессор поршневой 270 л, 690 л/мин','Оборудование',612000,402000,4,1,1,12,690,10,270,'масл'],
 ['VK-7','Винтовой компрессор 7,5 кВт, 1050 л/мин','Оборудование',2350000,1610000,3,1,1,9,1050,8,0,'масл'],
 ['VK-15','Винтовой компрессор 15 кВт, 2200 л/мин','Оборудование',3980000,2790000,2,0,0,41,2200,10,0,'масл'],
 ['VK-22R','Винтовой 22 кВт с ресивером 500 л','Оборудование',5640000,3920000,1,1,0,18,3300,10,500,'масл'],
 ['BM-24','Безмасляный 24 л, 160 л/мин (стоматология)','Оборудование',268000,171000,7,0,3,6,160,8,24,'безм'],
 ['BM-90','Безмасляный 90 л, 2 поста, тихий','Оборудование',742000,486000,3,1,1,14,330,8,90,'безм'],
 ['OSU-1','Осушитель рефрижераторный 1,2 м³/мин','Оборудование',418000,276000,5,0,2,8,1200,13,0,'—'],
 ['RS-500','Ресивер 500 л, 11 бар','Оборудование',296000,188000,6,0,1,22,0,11,500,'—'],
 ['MS-1L','Масло компрессорное, 1 л','Расходники',4200,2300,180,12,96,0,0,0,0,'—'],
 ['MS-5L','Масло компрессорное, 5 л','Расходники',18500,10200,64,4,31,1,0,0,0,'—'],
 ['MSV-20','Масло для винтовых, 20 л','Расходники',96000,58000,18,2,7,2,0,0,0,'—'],
 ['FV-50','Фильтр воздушный (поршневые)','Расходники',3900,1900,210,10,88,0,0,0,0,'—'],
 ['FV-7','Фильтр воздушный VK-7','Запчасти',14800,8400,26,2,9,3,0,0,0,'—'],
 ['FM-7','Фильтр масляный VK-7','Запчасти',12600,7100,31,2,11,2,0,0,0,'—'],
 ['SEP-7','Сепаратор масляный VK-7','Запчасти',48900,29800,8,1,3,6,0,0,0,'—'],
 ['KL-90','Клапан обратный 1/2"','Запчасти',7600,3900,44,0,12,4,0,0,0,'—'],
 ['PR-30','Прессостат 3-фазный','Запчасти',21400,12700,12,0,2,37,0,0,0,'—'],
 ['RK-50','Ремкомплект поршневой группы','Запчасти',36800,21900,9,0,1,64,0,0,0,'—'],
 ['SL-8','Шланг спиральный 8 м','Расходники',6900,3400,58,0,14,2,0,0,0,'—'],
 ['PV-1','Пистолет продувочный','Расходники',5400,2600,40,0,9,5,0,0,0,'—']
];
const C=[
 ['ТОО «ШинСервис Алматы»','Розница · шиномонтаж','+7 701 ***-12-40','WhatsApp',412000],
 ['Стоматология «Дент-Арт»','Розница · клиника','+7 777 ***-08-15','Звонок',268000],
 ['ТОО «КазМеталлКонструкция»','Промышленность','zakup@***.kz','Почта',5640000],
 ['ИП «АвтоТехЦентр» (дилер)','Дилер · Шымкент','+7 705 ***-33-02','WhatsApp',1840000],
 ['ТОО «ДревПром»','Промышленность','+7 727 ***-19-88','Звонок',2350000],
 ['ТОО «ПневмоСнаб Караганда» (дилер)','Дилер · Караганда','+7 701 ***-70-11','WhatsApp',980000]
];
/* сделки: [клиент, воронка 0/1, этап, сумма, менеджер, источник, комментарий] */
const STG=[['Новая заявка','Подбор','КП отправлено','Счёт · резерв','Оплачено','Отгружено'],['Новая заявка','Уточнение','Счёт · резерв','Оплачено','Отгружено']];
let D=[
 [0,0,0,189000,'Алексей','WhatsApp','Нужен компрессор на шиномонтаж, 2 поста'],
 [1,0,2,268000,'Алексей','Звонок','Безмасляный для 2 установок'],
 [2,0,3,5640000,'Егор','Почта','Винтовой 22 кВт + осушитель'],
 [4,0,1,2350000,'Егор','Звонок','Замена старого винтового'],
 [3,0,4,1840000,'Алексей','WhatsApp','Дилерская партия: 6 поршневых'],
 [3,1,0,96000,'Алексей','WhatsApp','Масло 20 л ×1, фильтры'],
 [5,1,2,74800,'Алексей','WhatsApp','Фильтры VK-7 комплект ×2'],
 [0,1,3,23100,'Алексей','Сайт','Масло 5 л + фильтр воздушный'],
 [4,1,4,61500,'Егор','Почта','Сепаратор + фильтр масляный']
];
let fnl=0;
function mv(i,dir){const d=D[i],n=STG[d[1]].length;d[2]=Math.max(0,Math.min(n-1,d[2]+dir));build();toast(`«${esc(C[d[0]][0])}» → <b>${esc(STG[d[1]][d[2]])}</b>. История и переписка остаются в карточке.`)}
function setF(f){fnl=f;build()}
function newLead(){D.unshift([5,fnl,0,0,'Алексей','WhatsApp','Новое сообщение: «Есть фильтры на VK-7?»']);build();toast('Сообщение из WhatsApp стало заявкой — ничего не потеряется, менеджер получил уведомление.')}

/* подбор */
let PK={flow:400,bar:8,rec:100,type:'масл'};
function setPK(k,v){PK[k]=k==='type'?v:(parseInt(v)||0);build()}
function fits(){return P.filter(p=>p[2]==='Оборудование'&&p[9]>=PK.flow&&p[10]>=PK.bar&&(PK.type==='любой'||p[12]===PK.type)).sort((a,b)=>a[3]-b[3])}
function kitFor(p){return p[0].indexOf('VK')===0?['MSV-20','FV-7','FM-7','SEP-7']:p[12]==='безм'?['FV-50','SL-8']:['MS-1L','FV-50','SL-8']}
let KP={tpl:'short',model:'KP-100',cl:0,disc:0};
function toKP(code){KP.model=code;go('kp');toast('Модель и комплект расходников перенесены в КП.')}
function setTpl(t){KP.tpl=t;build()}
function setKP(k,v){KP[k]=k==='model'?v:(parseInt(v)||0);build()}
const byCode=c=>P.find(p=>p[0]===c);

/* резерв */
let RES=[{c:'VK-22R',q:1,who:'Егор',doc:'Счёт № 412 · ТОО «КазМеталлКонструкция»'},{c:'KP-100',q:1,who:'Алексей',doc:'Счёт № 415 · ТОО «ШинСервис Алматы»'},{c:'BM-90',q:1,who:'Алексей',doc:'КП № 207 · «Дент-Арт»'}];
const free=p=>p[5]-RES.filter(r=>r.c===p[0]).reduce((a,r)=>a+r.q,0);
let INV={c:'VK-22R',q:1,cl:1};
function setInv(k,v){INV[k]=k==='c'?v:(parseInt(v)||0);build()}
function makeInv(){const p=byCode(INV.c);if(INV.q>free(p)){const r=RES.find(x=>x.c===p[0]);openM('Нельзя продать — товар уже в резерве',`${esc(p[1])}: на складе ${p[5]} шт, свободно ${free(p)} шт.`,`<div class="said"><b>ЗАЩИТА ОТ ДВОЙНОЙ ПРОДАЖИ</b><i>${r?`Уже продано: ${esc(r.who)} · ${esc(r.doc)}`:'Нет свободного остатка'}</i><div class="sa">Варианты: поставить клиента в лист ожидания под ближайшую партию из Беларуси или предложить аналог.</div></div><div class="btns"><button class="bt" onclick="closeM();toast('Клиент в листе ожидания — система напомнит при приходе партии.')">В лист ожидания</button><button class="bt o" onclick="closeM();go('pick')">Подобрать аналог</button></div>`);return}
 RES.push({c:p[0],q:INV.q,who:ROLES[role].n,doc:'Счёт № '+(416+RES.length)+' · '+C[INV.cl][0]});build();toast(`Счёт выставлен, <b>${INV.q} шт «${esc(p[1])}»</b> в резерве — второй менеджер это уже не продаст.`)}
function unres(i){const r=RES[i];RES.splice(i,1);build();toast(`Резерв снят: ${esc(r.c)} снова свободен.`)}

/* склад */
let INC=[['KP-100',6,214000],['VK-7',2,1610000],['MS-5L',40,10200],['FV-7',20,8400],['FM-7',20,7100]];let incDone=false;
function setInc(i,v){INC[i][1]=Math.max(0,parseInt(v)||0);build()}
function postInc(){if(incDone){toast('Партия уже оприходована.');return}INC.forEach(l=>{byCode(l[0])[5]+=l[1]});incDone=true;build();toast('Партия № BY-2611 оприходована: остатки выросли, цены и наличие ушли на сайт, бухгалтеру готова выгрузка.')}
let REV={'MS-1L':176,'FV-50':210,'SL-8':57,'KL-90':44,'PR-30':12};let revDone=false;
function setRev(c,v){REV[c]=parseInt(v)||0;build()}
function postRev(){if(revDone){toast('Инвентаризация уже проведена.');return}Object.keys(REV).forEach(c=>{byCode(c)[5]=REV[c]});revDone=true;build();toast('Инвентаризация проведена: остатки выровнены, акт расхождений — в выгрузку для 1С.')}
let SYNC='12:40';function syncNow(){SYNC='сейчас';build();toast('Цены и остатки отправлены на сайт: 22 позиции обновлены, 0 ошибок.')}
let SRV=[[0,'KP-50',480,500,'MS-1L, FV-50'],[4,'VK-7',1870,2000,'FV-7, FM-7, MSV-20'],[2,'VK-22R',3920,4000,'сепаратор SEP-7'],[1,'BM-24',260,1000,'FV-50']];
function remind(i){toast(`Клиенту «${esc(C[SRV[i][0]][0])}» ушло напоминание в WhatsApp: «скоро плановое ТО — подготовили комплект ${esc(SRV[i][4])}». Создана заявка во воронке запчастей.`);D.unshift([SRV[i][0],1,0,0,'Алексей','Сервис','ТО по наработке: '+SRV[i][4]])}

const SC={};
SC.dash=()=>{const res=RES.reduce((a,r)=>a+byCode(r.c)[3]*r.q,0),st=P.reduce((a,p)=>a+p[4]*p[5],0);return said('Чтобы заявки не терялись и я мог легко смотреть, какая работа ведётся по запросам.','Пульт показывает всё сразу: новые заявки, счета, резервы и склад.')+
 strip([['Заявки сегодня','3','2 WhatsApp · 1 звонок'],['В работе',String(D.filter(d=>d[2]<STG[d[1]].length-1).length),'сделок по 2 воронкам'],['В резерве',tg(res),RES.length+' счёта/КП'],['Склад по себестоимости',(st/1e6).toFixed(1).replace('.',',')+' млн ₸','~1 000 позиций'],['Маржа ноября','34%','после скидок дилерам']])+
 `<div class="g31"><div class="box"><h3>Сегодня <small>понедельник, 30.11</small></h3>${tbl(['Что','Кто','>Сумма',''],[
 `<tr><td>Новая заявка из WhatsApp: шиномонтаж, 2 поста</td><td>Алексей</td><td class="r num">${tg(189000)}</td><td><span class="tag warn">ответить</span></td></tr>`,
 `<tr><td>КП «Дент-Арт» без ответа 3 дня</td><td>Алексей</td><td class="r num">${tg(268000)}</td><td><span class="tag">напомнить</span></td></tr>`,
 `<tr class="hl"><td>Счёт «КазМеталлКонструкция» — ждём оплату, товар в резерве</td><td>Егор</td><td class="r num">${tg(5640000)}</td><td><span class="tag ok">резерв</span></td></tr>`,
 `<tr><td>Партия из Беларуси в пути, приход ~12.12</td><td>Галина</td><td class="r num">38 мест</td><td><span class="tag">в пути</span></td></tr>`])}
 <div class="btns"><button class="bt" onclick="go('funnel')">Открыть воронки</button><button class="bt o" onclick="go('pick')">Подобрать компрессор</button><button class="bt o" onclick="go('reorder')">Что заказать на заводе</button></div></div>
 <div class="box"><h3>Сигналы</h3>
 <div class="kv"><span><span class="dot d-bad"></span>VK-15 — 41 день без продаж</span><b class="num">2 шт</b></div>
 <div class="kv"><span><span class="dot d-warn"></span>Фильтр FV-7 закончится через 3 недели</span><b class="num">26 шт</b></div>
 <div class="kv"><span><span class="dot d-warn"></span>4 клиентам скоро ТО по наработке</span><b class="num">комплекты</b></div>
 <div class="kv"><span><span class="dot d-ok"></span>Сайт синхронизирован</span><b class="num">${SYNC}</b></div>
 <p class="note">Сигналы считаются сами из остатков, продаж и срока поставки с завода (~5 недель).</p></div></div>`};
SC.anal=()=>hint('Маржу и закупочные цены видит только руководитель.')+strip([['Выручка ноябрь','14,2 млн ₸','+18% к октябрю'],['Маржа','34%','оборудование 31% · запчасти 46%'],['Оборачиваемость','52 дня','в среднем по складу'],['Залежалое >30 дней',tg(P.filter(p=>p[8]>30).reduce((a,p)=>a+p[4]*p[5],0)),'по себестоимости']])+
 `<div class="box"><h3>Маржа и движение по позициям <small>за 30 дней</small></h3>${tbl(['Код','Позиция','>Продано','>Маржа ₸','>Маржа %','>Дней без продаж','Статус'],P.map(p=>{const m=(p[3]-p[4])*p[7];return `<tr${p[8]>30?' class="hl"':''}><td class="mono">${p[0]}</td><td>${esc(p[1])}</td><td class="r num">${p[7]}</td><td class="r num">${fmt(m)}</td><td class="r num">${pct(p[3]-p[4],p[3])}%</td><td class="r num">${p[8]}</td><td>${p[8]>30?'<span class="tag bad">залежалое</span>':p[7]>20?'<span class="tag ok">ходовое</span>':'<span class="tag">норма</span>'}</td></tr>`}))}</div>`;
SC.reorder=()=>{const rows=P.map(p=>{const day=p[7]/30,days=day?Math.round(free(p)/day):999,need=day?Math.max(0,Math.ceil(day*(35+30))-free(p)):0;return {p,days,need}}).filter(x=>x.need>0).sort((a,b)=>a.days-b.days);
 return hint('Система считает: скорость продаж × срок доставки с завода (~5 недель) + запас на месяц − свободный остаток.')+strip([['Срок поставки','~35 дней','Беларусь → Алматы'],['Позиций к заказу',String(rows.length),'по скорости продаж'],['Сумма заказа заводу',tg(rows.reduce((a,x)=>a+x.need*x.p[4],0)),'по закупочной цене'],['Отправить до','04.12','чтобы не уйти в ноль']])+
 `<div class="box"><h3>Прогноз закупа у завода</h3>${tbl(['Код','Позиция','>Свободно','>Хватит, дней','>Заказать','>Сумма'],rows.map(x=>`<tr${x.days<35?' class="hl"':''}><td class="mono">${x.p[0]}</td><td>${esc(x.p[1])}</td><td class="r num">${free(x.p)}</td><td class="r num">${x.days}</td><td class="r num"><b>${x.need}</b></td><td class="r num">${fmt(x.need*x.p[4])}</td></tr>`))}
 <div class="btns"><button class="bt" onclick="toast('Заявка заводу сформирована в Excel и PDF — отправьте менеджеру завода.')">Сформировать заявку заводу</button></div></div>`};
SC.funnel=()=>{const st=STG[fnl];return said('Чтобы вот эти лиды, заявки падали — в основном с WhatsApp — и не терялись.','Две воронки, как у вас в Битриксе: оборудование и запчасти/расходники.')+hint('Нажмите на карточку — откроется сделка. Стрелки ← → двигают по этапам.')+
 `<div class="btns" style="margin:0 0 12px"><div class="seg"><button class="${fnl===0?'on':''}" onclick="setF(0)">Оборудование</button><button class="${fnl===1?'on':''}" onclick="setF(1)">Запчасти и расходники</button></div><button class="bt a" onclick="newLead()">+ Пришло в WhatsApp</button></div>
 <div class="kan" style="grid-template-columns:repeat(${st.length},minmax(170px,1fr))">${st.map((s,si)=>`<div class="col"><h4>${s}<span>${D.filter(d=>d[1]===fnl&&d[2]===si).length}</span></h4>${D.map((d,i)=>d[1]===fnl&&d[2]===si?`<div class="dl ${d[3]>1e6?'hot':''}" onclick="go('lead')"><b>${esc(C[d[0]][0])}</b>${esc(d[6])}<br><span class="num">${d[3]?tg(d[3]):'сумма уточняется'}</span> · ${esc(d[5])}<div class="btns" style="margin-top:6px"><button class="bt s o" onclick="event.stopPropagation();mv(${i},-1)">←</button><button class="bt s" onclick="event.stopPropagation();mv(${i},1)">→</button></div></div>`:'').join('')}</div>`).join('')}</div>`};
SC.lead=()=>{const d=D.find(x=>x[0]===1)||D[0],c=C[d[0]];return hint('В карточке вся история: переписка WhatsApp, звонки с записью, письма, КП и счета.')+`<div class="g31"><div class="box"><h3>${esc(c[0])} <small>${esc(c[1])}</small></h3>
 <div class="kv"><span>Контакт</span><b>${esc(c[2])}</b></div><div class="kv"><span>Источник</span><b>${esc(d[5])}</b></div><div class="kv"><span>Воронка / этап</span><b>${esc(['Оборудование','Запчасти'][d[1]])} · ${esc(STG[d[1]][d[2]])}</b></div><div class="kv"><span>Сумма</span><b class="num">${tg(d[3])}</b></div><div class="kv"><span>Ответственный</span><b>${esc(d[4])}</b></div>
 <h3 style="margin-top:14px">Лента</h3>
 <div class="kv"><span>27.11 10:14 · WhatsApp</span><span>«Нужен тихий безмасляный на 2 установки»</span></div>
 <div class="kv"><span>27.11 10:40 · Звонок 4:12</span><span>Запись разговора ▶ · обсудили ресивер 50–90 л</span></div>
 <div class="kv"><span>27.11 12:05 · КП № 207</span><span>шаблон «Подробное», отправлено в WhatsApp</span></div>
 <div class="kv"><span>30.11 · Задача</span><span>напомнить о КП, если нет ответа</span></div>
 <div class="btns"><button class="bt" onclick="go('kp')">Сделать КП</button><button class="bt o" onclick="go('inv')">Выставить счёт</button><button class="bt o" onclick="toast('Задача «Перезвонить» поставлена на завтра 11:00.')">Задача</button></div></div>
 <div class="box"><h3>Что уже было</h3>${tbl(['Дата','Документ','>Сумма'],[`<tr><td>03.2026</td><td>Счёт № 88 · BM-24</td><td class="r num">${fmt(268000)}</td></tr>`,`<tr><td>06.2026</td><td>Фильтры FV-50 ×4</td><td class="r num">${fmt(15600)}</td></tr>`])}<p class="note">Клиент вернулся через полгода — история на месте, даже если менеджер сменился.</p></div></div>`};
SC.pick=()=>{const f=fits();return said('Каждый тип компрессора под каждую задачу.','Менеджер вводит потребность клиента — система показывает подходящие модели в наличии и комплект расходников.')+
 `<div class="box"><h3>Потребность клиента</h3><div class="g3"><label>Производительность, л/мин<input class="inp" type="number" value="${PK.flow}" onchange="setPK('flow',this.value)"></label><label>Давление, бар<input class="inp" type="number" value="${PK.bar}" onchange="setPK('bar',this.value)"></label><label>Тип<select class="inp" onchange="setPK('type',this.value)">${['масл','безм','любой'].map(t=>`<option ${PK.type===t?'selected':''} value="${t}">${{'масл':'масляный','безм':'безмасляный (медицина, пищевка)','любой':'любой'}[t]}</option>`).join('')}</select></label></div></div>
 <div class="box"><h3>Подходит ${f.length} ${f.length===1?'модель':'модели'} <small>по возрастанию цены</small></h3>${f.length?tbl(['Код','Модель','>л/мин','>бар','>Цена','>Свободно','Комплект',''],f.map(p=>`<tr><td class="mono">${p[0]}</td><td>${esc(p[1])}</td><td class="r num">${p[9]}</td><td class="r num">${p[10]}</td><td class="r num">${fmt(p[3])}</td><td class="r num">${free(p)}</td><td>${kitFor(p).join(', ')}</td><td><button class="bt s" onclick="toKP('${p[0]}')">В КП</button></td></tr>`)):'<p class="note">Нет модели под такие параметры — уменьшите производительность или предложите винтовой.</p>'}</div>`};
SC.kp=()=>{const p=byCode(KP.model),c=C[KP.cl],kit=kitFor(p).map(byCode),sum=p[3]+kit.reduce((a,k)=>a+k[3],0),tot=Math.round(sum*(100-KP.disc)/100);
 const head=`<div class="btns" style="margin:0 0 12px;align-items:center"><div class="seg"><button class="${KP.tpl==='short'?'on':''}" onclick="setTpl('short')">Краткое</button><button class="${KP.tpl==='full'?'on':''}" onclick="setTpl('full')">Подробное</button></div>
 <select class="inp" style="width:auto" onchange="setKP('model',this.value)">${P.filter(x=>x[2]==='Оборудование').map(x=>`<option ${x[0]===KP.model?'selected':''} value="${x[0]}">${x[0]}</option>`).join('')}</select>
 <select class="inp" style="width:auto" onchange="setKP('cl',this.value)">${C.map((x,i)=>`<option ${i===KP.cl?'selected':''} value="${i}">${esc(x[0])}</option>`).join('')}</select>
 <label>Скидка % <input class="inp qty" type="number" value="${KP.disc}" onchange="setKP('disc',this.value)"></label></div>`;
 const short=`<div class="kp"><h4>Коммерческое предложение № 208</h4><p class="note">${esc(c[0])} · 30.11.2026</p>${tbl(['Наименование','>Кол-во','>Сумма'],[`<tr><td>${esc(p[1])}</td><td class="r num">1</td><td class="r num">${fmt(p[3])}</td></tr>`])}<p style="margin-top:8px">Итого: <b class="num">${tg(Math.round(p[3]*(100-KP.disc)/100))}</b> · срок действия 10 дней</p></div>`;
 const full=`<div class="kp"><div class="g2"><div><h4>${esc(p[1])}</h4><p class="note">Коммерческое предложение № 208 для ${esc(c[0])}</p><div class="ph">фото оборудования из каталога</div></div><div><h3>Технические характеристики</h3><div class="kv"><span>Производительность</span><b>${p[9]} л/мин</b></div><div class="kv"><span>Давление</span><b>${p[10]} бар</b></div><div class="kv"><span>Ресивер</span><b>${p[11]?p[11]+' л':'—'}</b></div><div class="kv"><span>Тип</span><b>${p[12]==='безм'?'безмасляный':'масляный'}</b></div></div></div>
 <h3 style="margin-top:14px">Состав поставки</h3>${tbl(['Позиция','>Цена'],[`<tr><td>${esc(p[1])}</td><td class="r num">${fmt(p[3])}</td></tr>`].concat(kit.map(k=>`<tr><td>${esc(k[1])} (стартовый комплект)</td><td class="r num">${fmt(k[3])}</td></tr>`)))}
 <div class="g3" style="margin-top:12px"><div><b>Оплата</b><p class="note">100% предоплата или 50/50 для дилеров</p></div><div><b>Поставка</b><p class="note">со склада в Алматы 1–2 дня; под заказ ~5 недель</p></div><div><b>Гарантия</b><p class="note">24 месяца, сервис и запчасти в наличии</p></div></div>
 <p style="margin-top:10px">Итого со скидкой ${KP.disc}%: <b class="num">${tg(tot)}</b></p></div>`;
 return said('Хотелось бы несколько шаблонов: дешёвое — одной строкой, серьёзный проект — с картинкой, характеристиками, условиями оплаты, поставки, гарантии.')+hint('Переключите «Краткое / Подробное» — данные те же, меняется только вид. Фото и характеристики берутся из каталога.')+head+(KP.tpl==='short'?short:full)+
 `<div class="btns"><button class="bt" onclick="toast('КП № 208 (PDF) отправлено клиенту в WhatsApp и записано в ленту сделки.')">Отправить в WhatsApp</button><button class="bt o" onclick="toast('КП ушло на почту клиента с вашего ящика.')">На почту</button><button class="bt o" onclick="go('inv')">Выставить счёт</button></div>`};
SC.inv=()=>said('Выставляю счёт, смотрю что есть на складе — а оказывается, второй человек это уже продал, просто не успели списать.','Теперь при счёте товар сразу встаёт в резерв. Попробуйте продать VK-22R — система не даст.')+
 `<div class="g2"><div class="box"><h3>Новый счёт</h3><label>Товар<select class="inp" onchange="setInv('c',this.value)">${P.map(p=>`<option ${p[0]===INV.c?'selected':''} value="${p[0]}">${p[0]} · ${esc(p[1])} · свободно ${free(p)}</option>`).join('')}</select></label>
 <div class="g2" style="margin-top:8px"><label>Кол-во<input class="inp" type="number" value="${INV.q}" onchange="setInv('q',this.value)"></label><label>Клиент<select class="inp" onchange="setInv('cl',this.value)">${C.map((c,i)=>`<option ${i===INV.cl?'selected':''} value="${i}">${esc(c[0])}</option>`).join('')}</select></label></div>
 <div class="btns"><button class="bt a" onclick="makeInv()">Выставить счёт и зарезервировать</button></div><p class="note">Счёт — по вашей стандартной форме, PDF в WhatsApp или на почту.</p></div>
 <div class="box"><h3>Резервы <small>${RES.length}</small></h3>${tbl(['Товар','>Шт','Кто · документ',''],RES.map((r,i)=>`<tr><td class="mono">${r.c}</td><td class="r num">${r.q}</td><td>${esc(r.who)} · ${esc(r.doc)}</td><td><button class="bt s o" onclick="unres(${i})">Снять</button></td></tr>`))}<p class="note">Резерв снимается сам через 5 дней без оплаты — с предупреждением менеджеру.</p></div></div>`;
SC.clients=()=>hint('Дилеры и розница в одной базе: цена-тип, долги, вся история.')+`<div class="box"><h3>Клиенты и дилеры</h3>${tbl(['Клиент','Тип','Контакт','Канал','>Покупки за год'],C.map(c=>`<tr><td>${esc(c[0])}</td><td>${esc(c[1])}</td><td class="mono">${esc(c[2])}</td><td>${esc(c[3])}</td><td class="r num">${fmt(c[4])}</td></tr>`))}
 <div class="btns"><button class="bt" onclick="toast('Проверка дублей по телефону и БИН — совпадений нет, клиент создан.')">+ Клиент</button><button class="bt o" onclick="toast('Дилерский прайс (−15%) отправлен 2 дилерам в WhatsApp.')">Разослать дилерский прайс</button></div></div>`;
SC.service=()=>hint('Идея-бонус: продавать расходники по наработке. Знаем, кому что продали — система напоминает о ТО.')+`<div class="box"><h3>Скоро плановое ТО</h3>${tbl(['Клиент','Модель','>Наработка','>ТО на','Комплект',''],SRV.map((s,i)=>`<tr${s[3]-s[2]<100?' class="hl"':''}><td>${esc(C[s[0]][0])}</td><td class="mono">${s[1]}</td><td class="r num">${fmt(s[2])} ч</td><td class="r num">${fmt(s[3])} ч</td><td>${esc(s[4])}</td><td><button class="bt s" onclick="remind(${i})">Напомнить</button></td></tr>`))}<p class="note">Наработка — со слов клиента или по дате продажи × часы в день. Каждое напоминание создаёт заявку в воронке «Запчасти».</p></div>`;
SC.stock=()=>hint('Свободно = на складе − в резерве. Именно «свободно» видит менеджер и сайт.')+strip([['Позиций','~1 000','в демо 22 ходовых'],['На складе',fmt(P.reduce((a,p)=>a+p[5],0))+' шт',''],['В резерве',fmt(RES.reduce((a,r)=>a+r.q,0))+' шт','под счета и КП'],['Склад','Алматы','один склад']])+
 `<div class="box"><h3>Остатки</h3>${tbl(['Код','Позиция','Группа','>На складе','>Резерв','>Свободно','>Цена'],P.map(p=>`<tr${free(p)<=0?' class="hl"':''}><td class="mono">${p[0]}</td><td>${esc(p[1])}</td><td>${p[2]}</td><td class="r num">${p[5]}</td><td class="r num">${p[5]-free(p)}</td><td class="r num"><b>${free(p)}</b></td><td class="r num">${fmt(p[3])}</td></tr>`))}</div>`;
SC.income=()=>hint('Партия с завода приходит контейнером. Проверьте количество и проведите — остатки, сайт и выгрузка для 1С обновятся сами.')+
 `<div class="box"><h3>Партия BY-2611 · завод, Беларусь <small>${incDone?'оприходована':'в пути, ~12.12'}</small></h3>${tbl(['Код','Позиция','>Кол-во','>Закуп ₸','>Сумма'],INC.map((l,i)=>{const p=byCode(l[0]);return `<tr><td class="mono">${l[0]}</td><td>${esc(p[1])}</td><td class="r"><input class="inp qty" type="number" value="${l[1]}" onchange="setInc(${i},this.value)" ${incDone?'disabled':''}></td><td class="r num">${fmt(l[2])}</td><td class="r num">${fmt(l[1]*l[2])}</td></tr>`}))}
 <p style="margin-top:8px">Итого партия: <b class="num">${tg(INC.reduce((a,l)=>a+l[1]*l[2],0))}</b> + доставка распределяется на себестоимость</p>
 <div class="btns"><button class="bt a" onclick="postInc()">Оприходовать партию</button><button class="bt o" onclick="toast('Акт расхождения: нехватка/брак фиксируются построчно и уходят заводу.')">Акт расхождения</button></div></div>`;
SC.moves=()=>hint('FIFO: при продаже списывается самая старая партия — себестоимость считается честно.')+`<div class="box"><h3>Движения за неделю</h3>${tbl(['Дата','Документ','Товар','>±','Партия (FIFO)','Кто'],[
 `<tr><td>30.11</td><td>Отгрузка · счёт № 409</td><td class="mono">KP-100</td><td class="r num">−2</td><td>BY-2609 (сентябрь)</td><td>Галина</td></tr>`,
 `<tr><td>29.11</td><td>Продажа розница</td><td class="mono">MS-1L</td><td class="r num">−6</td><td>BY-2607</td><td>Алексей</td></tr>`,
 `<tr><td>28.11</td><td>Возврат клиента</td><td class="mono">PV-1</td><td class="r num">+1</td><td>BY-2609</td><td>Галина</td></tr>`,
 `<tr><td>27.11</td><td>Списание · брак</td><td class="mono">KL-90</td><td class="r num">−1</td><td>BY-2605</td><td>Галина</td></tr>`,
 `<tr><td>25.11</td><td>Приход партии</td><td class="mono">FV-50</td><td class="r num">+120</td><td>BY-2610</td><td>Галина</td></tr>`])}
 <div class="btns"><button class="bt o" onclick="toast('Списание создано: причина обязательна, документ попадёт в выгрузку для 1С.')">+ Списание</button><button class="bt o" onclick="toast('Возврат от клиента оформлен, товар вернулся в свободный остаток.')">+ Возврат</button></div></div>`;
SC.rev=()=>hint('Простая инвентаризация: введите факт — система покажет расхождения в штуках и тенге.')+`<div class="box"><h3>Инвентаризация · расходники <small>${revDone?'проведена':'черновик'}</small></h3>${tbl(['Код','Позиция','>Учёт','>Факт','>Разница','>₸'],Object.keys(REV).map(c=>{const p=byCode(c),d=REV[c]-p[5];return `<tr${d?' class="hl"':''}><td class="mono">${c}</td><td>${esc(p[1])}</td><td class="r num">${p[5]}</td><td class="r"><input class="inp qty" type="number" value="${REV[c]}" onchange="setRev('${c}',this.value)" ${revDone?'disabled':''}></td><td class="r num">${d>0?'+':''}${d}</td><td class="r num">${fmt(d*p[4])}</td></tr>`}))}
 <div class="btns"><button class="bt a" onclick="postRev()">Провести инвентаризацию</button><button class="bt o" onclick="toast('Бланк пересчёта распечатан: код, позиция, место, графа «факт».')">Бланк пересчёта</button></div><p class="note">При ~1 000 позиций удобно считать по группам: расходники раз в месяц, оборудование — поштучно при каждом приходе. Недостача и излишки фиксируются актом, акт уходит бухгалтеру выгрузкой в 1С. Проведённую инвентаризацию повторно провести нельзя.</p></div>`;
SC.wa=()=>said('В основном к нам приходят с WhatsApp — либо звонки, либо сообщения.')+`<div class="chat"><div class="chl"><div class="on"><b>ШинСервис Алматы</b><small>Есть 100 литров в наличии?</small></div><div><b>АвтоТехЦентр (дилер)</b><small>Счёт получили, оплатим завтра</small></div><div><b>+7 747 ***-55-10</b><small>Новый номер · стал заявкой</small></div><div><b>ПневмоСнаб Караганда</b><small>Фильтры VK-7 ×10</small></div></div>
 <div class="chm"><div class="msg">Здравствуйте! Есть компрессор на 100 литров в наличии? Нужен на 2 поста.</div><div class="msg me">Да, KP-100 — свободно ${free(byCode('KP-100'))} шт. Отправляю КП с комплектом масла и фильтров.</div><div class="msg">Хорошо, жду</div><div class="btns"><button class="bt" onclick="go('kp')">Сделать КП из чата</button><button class="bt o" onclick="toast('Шаблон «Реквизиты и счёт» вставлен.')">Шаблон</button><button class="bt o" onclick="go('lead')">Открыть карточку</button></div></div></div>
 <p class="note">Подключение через Green API — около 5 000 ₸/мес за номер вместо ~37 000 ₸ у типового коннектора. Переписка хранится в системе, даже если её удалили в телефоне.</p>`;
SC.calls=()=>hint('Звонки через IP-телефонию — с записью; пропущенный звонок сам становится задачей. Письма с общего ящика попадают в карточку клиента.')+`<div class="g2"><div class="box"><h3>Звонки сегодня</h3>${tbl(['Время','Номер','Клиент','Итог'],[
 `<tr><td>09:12</td><td class="mono">+7 727 ***-19-88</td><td>ДревПром</td><td>4:12 ▶ запись</td></tr>`,`<tr class="hl"><td>10:40</td><td class="mono">+7 708 ***-21-07</td><td>новый</td><td><span class="tag bad">пропущен</span> → задача</td></tr>`,`<tr><td>11:05</td><td class="mono">+7 777 ***-08-15</td><td>Дент-Арт</td><td>2:30 ▶ запись</td></tr>`])}<div class="btns"><button class="bt" onclick="toast('Звонок из карточки — номер набран через IP-АТС, запись появится в ленте.')">Позвонить из системы</button></div></div>
 <div class="box"><h3>Почта · sales@</h3>${tbl(['От','Тема',''],[`<tr><td>zakup@***.kz</td><td>Запрос на винтовой 22 кВт</td><td><button class="bt s" onclick="toast('Письмо стало заявкой в воронке «Оборудование».')">В заявку</button></td></tr>`,`<tr><td>info@***.kz</td><td>Нужны фильтры, прайс</td><td><button class="bt s" onclick="toast('Письмо привязано к клиенту, задача менеджеру.')">В карточку</button></td></tr>`])}</div></div>`;
SC.site=()=>said('Чтобы на нашем сайте подтягивалась информация по остаткам и обновлялась, и цены были актуальны.')+hint('Сайт остаётся вашим. Мы передаём на него цены и свободные остатки — автоматически.')+strip([['Последняя синхронизация',SYNC,'каждые 15 минут'],['Позиций на сайте','1 004','цены и «в наличии»'],['Ошибок','0',''],['Заявки с формы сайта','2','за месяц → в воронку']])+
 `<div class="box"><h3>Что уходит на сайт</h3>${tbl(['Код','Позиция','>Цена','Наличие на сайте'],P.slice(0,8).map(p=>`<tr><td class="mono">${p[0]}</td><td>${esc(p[1])}</td><td class="r num">${fmt(p[3])}</td><td>${free(p)>0?'<span class="tag ok">в наличии</span>':'<span class="tag warn">под заказ</span>'}</td></tr>`))}
 <div class="btns"><button class="bt" onclick="syncNow()">Синхронизировать сейчас</button></div></div>`;
SC.mp=()=>hint('Kaspi и Ozon — когда откроете магазины. Заказы падают в воронку, остатки резервируются так же, как при счёте.')+`<div class="g2"><div class="box"><h3>Kaspi <small>подключается по API</small></h3><div class="kv"><span>Статус</span><b>магазин не открыт · после запуска</b></div><div class="kv"><span>Что будет</span><b>заказы → воронка, остатки → Kaspi</b></div><div class="btns"><button class="bt o" onclick="toast('Инструкция по открытию магазина Kaspi отправлена.')">Как подключить</button></div></div>
 <div class="box"><h3>Ozon <small>при наличии API</small></h3><div class="kv"><span>Статус</span><b>планируется</b></div><div class="kv"><span>Что будет</span><b>заказы и остатки, как у Kaspi</b></div><div class="btns"><button class="bt o" onclick="toast('Ozon подключаем, если их API отдаёт заказы и остатки — проверим на старте.')">Проверить API</button></div></div></div>
 <div class="box"><h3>Пример заказа с Kaspi</h3>${tbl(['№','Товар','>Сумма','Статус'],[`<tr><td class="mono">KSP-55120</td><td>Компрессор 50 л</td><td class="r num">${fmt(189000)}</td><td><span class="tag">демо-пример</span></td></tr>`])}</div>`;
SC.buh=()=>`<div class="said"><b>КАК РАБОТАЕТ С 1С</b><i>Бухгалтер продолжает вести 1С: накладные, ЭСФ. Портал отдаёт ей готовые документы выгрузкой — без постоянной связки, которая тормозит и ломается.</i></div>`+hint('Для бухгалтера: выберите период и скачайте файл для загрузки в 1С.')+
 `<div class="box"><h3>Выгрузки в 1С</h3>${tbl(['Документ','Период','>Кол-во',''],[
 `<tr><td>Реализации (счета-накладные)</td><td>ноябрь</td><td class="r num">48</td><td><button class="bt s" onclick="toast('Файл реализаций за ноябрь сформирован (XML для загрузки в 1С).')">Скачать</button></td></tr>`,
 `<tr><td>Поступления (партии с завода)</td><td>ноябрь</td><td class="r num">2</td><td><button class="bt s" onclick="toast('Файл поступлений сформирован.')">Скачать</button></td></tr>`,
 `<tr><td>Списания и акты инвентаризации</td><td>ноябрь</td><td class="r num">3</td><td><button class="bt s" onclick="toast('Акты списания выгружены.')">Скачать</button></td></tr>`,
 `<tr><td>Оплаты клиентов</td><td>ноябрь</td><td class="r num">41</td><td><button class="bt s" onclick="toast('Реестр оплат выгружен в Excel.')">Скачать</button></td></tr>`])}
 <p class="note">Если захотите обмен «в реальном времени» в обе стороны — это отдельная опция (интеграция 1С). Мы её не рекомендуем: усложняет и замедляет, выгрузок обычно достаточно.</p></div>`;
SC.imp=()=>hint('Разово забираем из 1С номенклатуру, цены, остатки и клиентов — потом склад живёт в портале.')+`<div class="box"><h3>Перенос из 1С <small>разово, на старте</small></h3>${tbl(['Что','>Записей','Статус'],[
 `<tr><td>Номенклатура с характеристиками</td><td class="r num">1 004</td><td><span class="tag ok">перенесено</span></td></tr>`,`<tr><td>Остатки на 01.01</td><td class="r num">1 004</td><td><span class="tag ok">сверено с 1С</span></td></tr>`,`<tr><td>Клиенты и дилеры</td><td class="r num">312</td><td><span class="tag ok">дубли объединены: 9</span></td></tr>`,`<tr><td>Сделки из Битрикс24 (открытые)</td><td class="r num">27</td><td><span class="tag warn">по желанию</span></td></tr>`])}
 <div class="btns"><button class="bt" onclick="toast('Сверка: остатки портала = остатки 1С на дату переноса, расхождений 0.')">Сверить остатки</button></div><p class="note">Как это проходит: бухгалтер делает выгрузку из 1С (или даёт копию базы), мы загружаем, вместе сверяем остатки на дату. С этого дня склад ведётся в портале, а 1С получает документы выгрузками. Битрикс24 можно отключить после переноса открытых сделок.</p></div>`;
SC.help=()=>`<div class="box"><h3>Как смотреть демо самостоятельно</h3>
 <div class="kv"><span><b>Продажник</b> (роль «Менеджер»)</span><span>Воронки → нажмите «+ Пришло в WhatsApp» → Подбор компрессора → «В КП» → переключите шаблон → Счёт и резерв</span></div>
 <div class="kv"><span><b>Бухгалтер</b> (роль «Бухгалтер»)</span><span>Остатки и резерв → Приход партии (проведите) → Инвентаризация → Выгрузки в 1С</span></div>
 <div class="kv"><span><b>Руководитель</b></span><span>Пульт → Маржа и оборачиваемость → Закуп у завода</span></div>
 <div class="kv"><span><b>Проверьте защиту</b></span><span>В «Счёт и резерв» выберите VK-22R и выставьте счёт — система не даст продать дважды</span></div>
 <div class="btns"><button class="bt" onclick="tour()">▶ Запустить сценарий</button><button class="bt o" onclick="go('funnel')">Начать с воронок</button></div>
 <p class="note">Роль переключается внизу слева. Данные вымышленные; после старта — ваши товары, клиенты и цены. Демо можно смело кликать — ничего не сломается.</p></div>`;
SC.rights=()=>`<div class="box"><h3>Роли и права</h3>${tbl(['Роль','Кто','Что может'],Object.entries(ROLES).map(([k,v])=>`<tr><td><b>${esc(k)}</b></td><td>${esc(v.n)}</td><td>${esc(v.note)}</td></tr>`))}<p class="note">Менеджер не видит закупочные цены и маржу. Бухгалтер не видит переписку. Количество пользователей не ограничено и не влияет на цену. Каждое действие — кто создал счёт, снял резерв, провёл приход — пишется в журнал. При увольнении менеджера его клиенты и переписка остаются в компании и передаются другому сотруднику.</p></div>`;
SC.launch=()=>strip([['Разработка','2 000 000 ₸','разово, без подписки'],['Срок','3–6 недель','старт — середина января'],['Оплата','10 / 45 / 45','200 / 900 / 900 тыс.'],['Поддержка','3 месяца','включена']])+
 `<div class="box"><h3>Что входит</h3><div class="kv"><span>CRM: 2 воронки, карточки, задачи</span><b>в пакете</b></div><div class="kv"><span>Подбор, КП в 2 шаблонах, счета, резерв</span><b>в пакете</b></div><div class="kv"><span>Склад в портале + разовый перенос из 1С</span><b>в пакете</b></div><div class="kv"><span>WhatsApp, IP-телефония, почта</span><b>в пакете</b></div><div class="kv"><span>Цены и остатки на сайт (стандартный сайт)</span><b>в пакете</b></div><div class="kv"><span>Kaspi / Ozon при наличии API</span><b>в пакете</b></div><div class="kv"><span>Интеграция 1С в обе стороны</span><b>опция 800 000 ₸</b></div>
 <p class="note">Ежемесячно провайдерам: сервер 0–5 $ (или KZ-сервер от 15 000 ₸), WhatsApp ~5 000 ₸, IP-телефония 15–20 тыс. ₸.</p></div>`;

function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${esc(k)}')"><div class="rav">${v.av}</div><div><b>${esc(k)}</b><span>${esc(v.n)} · ${esc(v.note)}</span></div></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option>${esc(k)}</option>`).join('')}
const allowed=k=>ROLES[role].s.indexOf(k)>=0;
function enter(k){role=ROLES[k]?k:'Руководитель';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');document.getElementById('rsel').value=role;document.getElementById('me').textContent=ROLES[role].av;if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role;if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`Роль <b>${esc(role)}</b>: ${esc(ROLES[role].note)}.`)}
function goSec(k){const S=SEC.find(x=>x.k===k);const f=S.sub.find(x=>allowed(x[0]));if(f)go(f[0])}
function buildRail(){const vis=SEC.filter(s=>s.sub.some(x=>allowed(x[0])));document.getElementById('rail').innerHTML=vis.map((s,i)=>`<div class="ri ${s.k===SECOF[cur]?'on':''}" onclick="goSec('${s.k}')"><span>${String(i+1).padStart(2,'0')}</span>${s.n}</div>`).join('');
 const S=SEC.find(x=>x.k===SECOF[cur]);document.getElementById('tabs').innerHTML=S.sub.filter(x=>allowed(x[0])).map(x=>`<a class="${x[0]===cur?'on':''}" onclick="go('${x[0]}')">${esc(x[1])}</a>`).join('');
 document.getElementById('crumb').innerHTML=`${esc(S.n)} / <b>${esc(SUBN[cur])}</b> · ${esc(role)}, ${esc(ROLES[role].n)}`}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];buildRail();document.getElementById('ttl').textContent=SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();try{history.replaceState(null,'','?s='+cur)}catch(e){}}
function go(k){if(!allowed(k)){toast('Этой роли раздел недоступен — так работают права. Переключите роль.');return}cur=k;build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(m){const t=document.getElementById('toast');t.innerHTML=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6000)}
const TOUR=[['dash','1 · Пульт: заявки, резервы, склад, сигналы.'],['funnel','2 · Две воронки: оборудование и запчасти.'],['wa','3 · WhatsApp внутри — заявка не потеряется.'],['pick','4 · Подбор компрессора под задачу клиента.'],['kp','5 · КП: краткое или подробное — один клик.'],['inv','6 · Счёт ставит товар в резерв — двойной продажи не будет.'],['stock','7 · Склад: на складе / в резерве / свободно.'],['site','8 · Цены и остатки сами уходят на сайт.'],['buh','9 · Бухгалтеру — выгрузки в 1С.'],['reorder','10 · Прогноз закупа у завода.']];
let ti=-1,tRun=false;function tour(){if(tRun){tRun=false;return}tRun=true;ti=-1;step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast('Сценарий закончен — всё кликается.');return}const [k,m]=TOUR[ti];if(!allowed(k))switchRole('Руководитель');cur=k;build();toast('<b>'+m+'</b>');setTimeout(step,5200)}
function stopTour(){tRun=false}
(function(){renderRoles();document.getElementById('rsel').addEventListener('change',e=>switchRole(e.target.value));document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeM();tRun=false}});
 let q='';try{q=new URLSearchParams(location.search).get('s')||''}catch(e){}
 if(q&&SECOF[q]){const r=Object.keys(ROLES).find(k=>ROLES[k].s.indexOf(q)>=0);if(r){cur=q;enter(r)}}})();
