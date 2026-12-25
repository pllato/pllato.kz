/* КАРАСУ ТАРА — производство пластиковых ящиков и корзинок (Дмитрий, Карасу). Демо на вымышленных данных. */
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const fmt=n=>new Intl.NumberFormat('ru-RU').format(Math.round(n));
const tg=n=>fmt(n)+' ₸';
const kg=n=>fmt(n)+' кг';
const pct=(a,b)=>b?Math.round(a/b*100):0;
const TODAY='04.11.2026',NOW='11:40';
const tag=(t,c)=>`<span class="tag ${c||''}">${t}</span>`;
const bar=(w,c)=>`<div class="bar"><i class="${c||''}" style="--w:${Math.max(2,Math.min(100,w))}%"></i></div>`;
const said=(q,a)=>`<div class="said"><b>Из встречи 03.11</b><i>${q}</i>${a?`<div class="said-a">${a}</div>`:''}</div>`;
const crumbs=(...a)=>`<div class="crumbl">${a.map((x,i)=>i<a.length-1?`<a onclick="${x[1]}">${esc(x[0])}</a>`:`<b>${esc(x[0])}</b>`).join(' <i>/</i> ')}</div>`;
const G=d=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const SEC=[
 {k:'day',n:'Пульт',ic:G('<path d="M3 13h4v8H3zM10 8h4v13h-4zM17 3h4v18h-4z"/>'),sub:[['dash','Пульт владельца']]},
 {k:'sale',n:'Продажи',ic:G('<path d="M3 4h18l-7 8v7l-4 2v-9z"/>'),sub:[['funnel','Воронка заказов'],['order','Заказ и калькулятор'],['clients','Клиенты']]},
 {k:'prod',n:'Цех',ic:G('<path d="M3 21V9l6 4V9l6 4V5h6v16z"/>'),sub:[['prod','Производство'],['shift','Смена оператора'],['raw','Сырьё'],['regrind','Возврат брака в сырьё'],['types','Виды ящиков']]},
 {k:'rep',n:'Ремонты',ic:G('<path d="M14.5 6.5a4 4 0 0 0 5 5L11 20l-3-3 8.5-8.5a4 4 0 0 1-2-2z"/><path d="M5 19l2-2"/>'),sub:[['repair','Ремонты и ТО'],['equip','Станки и пресс-формы']]},
 {k:'wh',n:'Склад',ic:G('<path d="M3 9l9-5 9 5v11H3z"/><path d="M8 20v-6h8v6"/>'),sub:[['stock','Готовые ящики'],['ship','Отгрузки и бой'],['inv','Инвентаризация']]},
 {k:'dl',n:'Посредники',ic:G('<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20c1-4 4-6 6-6s5 2 6 6M14 15c3 0 6 2 7 5"/>'),sub:[['dealers','Консигнация и долги'],['cabinet','Кабинет посредника']]},
 {k:'fin',n:'Деньги',ic:G('<rect x="3" y="6" width="18" height="12" rx="1"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9v.01M18 15v.01"/>'),sub:[['money','Деньги и бюджет'],['cal','Платёжный календарь'],['salary','Зарплата'],['power','Электроэнергия'],['pnl','ДДС и прибыль']]},
 {k:'team',n:'Команда',ic:G('<path d="M4 20c0-4 4-6 8-6s8 2 8 6"/><circle cx="12" cy="8" r="4"/>'),sub:[['staff','Сотрудники и доступы'],['reports','Отчёты в Excel'],['audit','Журнал действий'],['launch','Стоимость и этапы']]}
];
const SECOF={},SUBN={};SEC.forEach(s=>s.sub.forEach(x=>{SECOF[x[0]]=s.k;SUBN[x[0]]=x[1]}));
const ALL=[];SEC.forEach(s=>s.sub.forEach(x=>ALL.push(x[0])));
const ROLES={
 'Владелец':{av:'ДВ',n:'Дмитрий Винер',note:'Всё: заказы, цех, сырьё, склад, посредники, деньги',s:ALL.filter(x=>x!=='cabinet')},
 'Менеджер':{av:'АС',n:'Асель · продажи',note:'Заказы, калькулятор, счета, клиенты, отгрузки',s:['funnel','order','clients','stock','ship','dealers']},
 'Оператор':{av:'ЕК',n:'Ерке · оператор ТПА-2',note:'С телефона: выпуск за смену и брак',s:['shift']},
 'Мастер цеха':{av:'СМ',n:'Сергей · мастер',note:'План цеха, смены, сырьё и возврат брака, ремонты и ТО',s:['prod','shift','raw','regrind','types','repair','equip','stock']},
 'Кладовщик':{av:'НБ',n:'Нуржан · склад',note:'Приход сырья, отгрузки, бой при погрузке, возврат брака, инвентаризация',s:['stock','ship','inv','raw','regrind']},
 'Бухгалтер':{av:'ГА',n:'Гульмира · бухгалтер',note:'Деньги, бюджет, календарь платежей, зарплата, электроэнергия, ДДС',s:['money','cal','salary','power','pnl','reports']},
 'Посредник':{av:'БМ',n:'Бахыт · рынок «Алтын Орда»',note:'Свой кабинет: что получил, что продал, сколько должен',s:['cabinet']}
};
let role='Владелец',cur='dash';

/* ===== Виды ящиков ===== w — вес изделия, кг; cyc — секунд на цикл ТПА */
let TYPES=[
 {id:'Я-60',n:'Ящик ягодный 600×400×110',w:0.62,price:520,cost:340,col:'чёрный',min:5000,cyc:42},
 {id:'Я-62',n:'Ящик овощной 600×400×200',w:0.95,price:780,cost:510,col:'чёрный',min:3000,cyc:55},
 {id:'Я-50',n:'Ящик фруктовый 500×300×160',w:0.71,price:610,cost:395,col:'чёрный',min:3000,cyc:46},
 {id:'К-10',n:'Корзинка ягодная 1 кг',w:0.065,price:48,cost:27,col:'чёрный',min:20000,cyc:14},
 {id:'К-05',n:'Корзинка ягодная 0,5 кг',w:0.042,price:34,cost:19,col:'чёрный',min:20000,cyc:12}
];
const TY=id=>TYPES.find(t=>t.id===id)||TYPES[0];
let STOCK={'Я-60':18400,'Я-62':4200,'Я-50':2650,'К-10':61000,'К-05':14800};
let RES={'Я-60':6000,'Я-62':1500,'Я-50':0,'К-10':20000,'К-05':0};
const free=id=>STOCK[id]-(RES[id]||0);

/* ===== Сырьё ===== */
let RAW=[{id:'R1',n:'ПНД вторичный, гранула',unit:'кг',q:21400,min:15000,price:310},{id:'R2',n:'ПП вторичный, гранула',unit:'кг',q:6800,min:5000,price:340},{id:'R3',n:'Краситель чёрный, суперконцентрат',unit:'кг',q:410,min:300,price:1450}];
const RW=id=>RAW.find(r=>r.id===id);
const RAWIN=[['01.11','ТОО «ПолимерВтор»','ПНД вторичный',20000,'Нуржан'],['28.10','ИП Ахметов','ПП вторичный',8000,'Нуржан'],['20.10','ТОО «ПолимерВтор»','Краситель',500,'Нуржан']];
const WASTE=0.03; /* литники и отход 3% */

/* ===== Станки и смены ===== */
const MACH=['ТПА-1','ТПА-2','ТПА-3','ТПА-4'];
let SHIFTS=[
 {d:'04.11',sh:'день',m:'ТПА-1',op:'AB',t:'Я-60',plan:1400,fact:1120,br:18,st:'go'},
 {d:'04.11',sh:'день',m:'ТПА-2',op:'EK',t:'К-10',plan:5200,fact:4310,br:60,st:'go'},
 {d:'04.11',sh:'день',m:'ТПА-3',op:'MZ',t:'Я-62',plan:1000,fact:760,br:9,st:'go'},
 {d:'04.11',sh:'день',m:'ТПА-4',op:'—',t:'Я-50',plan:0,fact:0,br:0,st:'stop'},
 {d:'03.11',sh:'ночь',m:'ТПА-1',op:'RK',t:'Я-60',plan:1400,fact:1390,br:22,st:'done'},
 {d:'03.11',sh:'ночь',m:'ТПА-2',op:'TS',t:'К-10',plan:5200,fact:5240,br:51,st:'done'},
 {d:'03.11',sh:'ночь',m:'ТПА-3',op:'DO',t:'Я-62',plan:1000,fact:980,br:14,st:'done'},
 {d:'03.11',sh:'день',m:'ТПА-4',op:'AB',t:'Я-50',plan:1200,fact:1150,br:16,st:'done'}
];

/* ===== Команда ===== */
let STAFF=[
 {id:'DV',n:'Дмитрий Винер',pos:'Владелец',ph:'+7 701 300 10 20',st:'on',login:'dmitriy'},
 {id:'AS',n:'Асель Нурланова',pos:'Менеджер по продажам',ph:'+7 707 412 50 31',st:'on',login:'asel'},
 {id:'SM',n:'Сергей Мельник',pos:'Мастер цеха',ph:'+7 705 221 77 40',st:'on',login:'sergey'},
 {id:'NB',n:'Нуржан Бекетов',pos:'Кладовщик',ph:'+7 702 118 03 66',st:'on',login:'nurzhan'},
 {id:'EK',n:'Ерке Касымова',pos:'Оператор ТПА',ph:'+7 747 501 29 14',st:'on',login:'erke'},
 {id:'AB',n:'Арман Бейсенов',pos:'Оператор ТПА',ph:'+7 776 300 41 88',st:'on',login:'arman'},
 {id:'MZ',n:'Марат Жумабаев',pos:'Оператор ТПА',ph:'+7 701 640 19 05',st:'on',login:'marat'},
 {id:'RK',n:'Руслан Ким',pos:'Оператор ТПА · ночь',ph:'+7 708 115 62 30',st:'on',login:'ruslan'},
 {id:'TS',n:'Тимур Садыков',pos:'Оператор ТПА · ночь',ph:'+7 705 773 08 47',st:'on',login:'timur'},
 {id:'DO',n:'Данияр Омаров',pos:'Оператор ТПА · ночь',ph:'+7 777 209 51 63',st:'on',login:'daniyar'},
 {id:'GA',n:'Гульмира Аханова',pos:'Бухгалтер',ph:'+7 701 812 44 70',st:'on',login:'gulmira'},
 {id:'VP',n:'Виктор Пак',pos:'Грузчик-водитель',ph:'+7 707 330 26 12',st:'on',login:'viktor'}
];
const SF=id=>STAFF.find(s=>s.id===id)||{n:'—',id:'—',pos:''};
const fn=id=>SF(id).n.split(' ')[0];

/* ===== Клиенты и заказы ===== */
let CLIENTS=[
 {id:'C1',n:'КХ «Ягодная долина»',type:'Фермер, клубника',city:'Есик',ph:'+7 701 455 18 20',vol:'40 000 корзинок за сезон'},
 {id:'C2',n:'ТОО «Талгар Агро»',type:'Овощи, теплицы',city:'Талгар',ph:'+7 727 400 22 10',vol:'8 000 ящиков в месяц'},
 {id:'C3',n:'ИП Сейтказиев',type:'Сад, яблоки',city:'Каскелен',ph:'+7 705 311 70 02',vol:'6 000 ящиков за сезон'},
 {id:'C4',n:'ТОО «FreshLine»',type:'Дистрибуция фруктов',city:'Алматы',ph:'+7 727 355 81 00',vol:'постоянно'},
 {id:'C5',n:'КХ «Байтерек»',type:'Малина, смородина',city:'Карасу',ph:'+7 777 520 43 19',vol:'15 000 корзинок'}
];
const CL=id=>CLIENTS.find(c=>c.id===id)||CLIENTS[0];
const STG=[['new','Новый'],['calc','Расчёт'],['bill','Счёт отправлен'],['make','В производстве'],['ready','Готов'],['ship','Отгружен'],['paid','Оплачен']];
const STN=k=>(STG.find(s=>s[0]===k)||['',''])[1];
let ORDERS=[
 {id:'З-512',cl:'C1',items:[['К-10',20000]],stg:'make',date:'02.11',due:'08.11',pay:'перевод',paid:0,mgr:'AS'},
 {id:'З-514',cl:'C2',items:[['Я-62',1500],['Я-60',2000]],stg:'ready',date:'01.11',due:'05.11',pay:'перевод',paid:0,mgr:'AS'},
 {id:'З-515',cl:'C4',items:[['Я-60',4000]],stg:'bill',date:'03.11',due:'10.11',pay:'перевод',paid:0,mgr:'AS'},
 {id:'З-516',cl:'C3',items:[['Я-50',3000]],stg:'calc',date:'04.11',due:'15.11',pay:'наличные',paid:0,mgr:'DV'},
 {id:'З-517',cl:'C5',items:[['К-05',15000],['К-10',5000]],stg:'new',date:'04.11',due:'—',pay:'—',paid:0,mgr:'AS'},
 {id:'З-509',cl:'C2',items:[['Я-62',2000]],stg:'ship',date:'28.10',due:'31.10',pay:'перевод',paid:800000,mgr:'AS'},
 {id:'З-505',cl:'C4',items:[['Я-60',3000],['Я-50',1000]],stg:'paid',date:'24.10',due:'27.10',pay:'перевод',paid:2104000,mgr:'AS'}
];
const OR=id=>ORDERS.find(o=>o.id===id)||ORDERS[0];
let curO='З-514';
/* скидка за объём */
const disc=q=>q>=10000?0.1:q>=3000?0.05:0;
const oSum=o=>o.items.reduce((a,[t,q])=>a+TY(t).price*q*(1-disc(q)),0);
const oKg=o=>o.items.reduce((a,[t,q])=>a+TY(t).w*q*(1+WASTE),0);

/* ===== Посредники (консигнация) ===== */
let DEALERS=[
 {id:'P1',n:'Бахыт · рынок «Алтын Орда»',ph:'+7 701 777 31 40',lim:1500000,ship:[['20.10','Я-60',1500,520],['28.10','К-10',10000,46],['02.11','Я-62',600,760]],sold:[['Я-60',1300],['К-10',7200],['Я-62',150]],pays:[['25.10',500000],['01.11',320000]]},
 {id:'P2',n:'Ольга · Талгарский рынок',ph:'+7 705 600 12 88',lim:1000000,ship:[['22.10','Я-60',1000,520],['30.10','Я-50',800,600]],sold:[['Я-60',1000],['Я-50',520]],pays:[['29.10',520000]]},
 {id:'P3',n:'ТОО «АгроТара Шымкент»',ph:'+7 725 300 44 00',lim:3000000,ship:[['15.10','Я-62',2000,750],['27.10','Я-60',3000,500]],sold:[['Я-62',2000],['Я-60',1900]],pays:[['20.10',1000000],['30.10',1000000]]}
];
const DLR=id=>DEALERS.find(d=>d.id===id)||DEALERS[0];
const dShip=d=>d.ship.reduce((a,s)=>a+s[2]*s[3],0);
const dSold=d=>d.sold.reduce((a,[t,q])=>{const s=d.ship.find(x=>x[1]===t);return a+q*(s?s[3]:TY(t).price)},0);
const dPaid=d=>d.pays.reduce((a,p)=>a+p[1],0);
const dDebt=d=>dSold(d)-dPaid(d);
const dLeft=d=>dShip(d)-dSold(d);
let curD='P1';
let BREAK=[['03.11','З-509','Я-62',12,'Погрузка, Виктор'],['31.10','З-505','Я-60',8,'Погрузка, Виктор'],['28.10','—','К-10',140,'Склад: упала паллета']];

const SC={};
/* ===== Пульт ===== */
SC.dash=()=>{const today=SHIFTS.filter(s=>s.d==='04.11'),yest=SHIFTS.filter(s=>s.d==='03.11');
 const made=yest.reduce((a,s)=>a+s.fact,0),br=yest.reduce((a,s)=>a+s.br,0);
 const month=96400,plan=100000;const debt=DEALERS.reduce((a,d)=>a+dDebt(d),0),cons=DEALERS.reduce((a,d)=>a+dLeft(d),0);
 const openO=ORDERS.filter(o=>!['paid'].includes(o.stg));const lowRaw=RAW.filter(r=>r.q<r.min*1.5);
 return `<div class="hd"><div><h2>Доброе утро, Дмитрий</h2><p>${TODAY}, ${NOW}. Цех, сырьё, склад, заказы и посредники — на одном экране. Раньше это было в Excel.</p></div><div class="btns"><button class="bt" onclick="xlsDash()">Excel</button><button class="bt p" onclick="newOrder()">+ Заказ</button></div></div>
 <div class="tape">
  <div><small>Сделано за ноябрь</small><b>${fmt(month)} шт</b>${bar(pct(month,plan),'g')}<span>план ${fmt(plan)} · можно до 170 000 при полной загрузке</span></div>
  <div><small>Вчера, 2 смены</small><b>${fmt(made)} шт</b><span>брак ${fmt(br)} шт · ${(br/made*100).toFixed(1).replace('.',',')}%</span></div>
  <div><small>Сырьё на складе</small><b>${kg(RAW[0].q+RAW[1].q)}</b><span>хватит на ~${Math.round((RAW[0].q+RAW[1].q)/2600)} дней работы</span></div>
  <div><small>Открытые заказы</small><b>${openO.length}</b><span>${tg(openO.reduce((a,o)=>a+oSum(o)-o.paid,0))} к оплате</span></div>
  <div><small>Долг посредников</small><b class="bad">${tg(debt)}</b><span>ещё у них на реализации ${tg(cons)}</span></div>
 </div>
 <div class="g21"><div>
  <div class="pan"><h3>Цех сейчас · дневная смена</h3><p>Операторы вносят выпуск с телефона — цифры обновляются в течение смены.</p>
   <div class="machs">${today.map(s=>`<a class="mch ${s.st}" onclick="go('prod')"><code>${s.m}</code><b>${s.st==='stop'?'Стоит':esc(TY(s.t).n)}</b>${s.st==='stop'?'<span>ждёт пресс-форму Я-50 · с 08:00</span>':`<span>${fn(s.op)} · ${fmt(s.fact)} из ${fmt(s.plan)}</span>${bar(pct(s.fact,s.plan),pct(s.fact,s.plan)>70?'g':'w')}`}</a>`).join('')}</div></div>
  <div class="pan"><h3>Склад готовых ящиков</h3><p>По каждому виду: сколько есть, сколько зарезервировано под заказы, сколько свободно.</p>
   <table class="t sm"><thead><tr><th>Вид</th><th class="r">На складе</th><th class="r">Резерв</th><th class="r">Свободно</th><th style="width:28%"></th></tr></thead><tbody>${TYPES.map(t=>`<tr onclick="go('stock')"><td><b>${t.id}</b> ${esc(t.n)}</td><td class="r">${fmt(STOCK[t.id])}</td><td class="r">${fmt(RES[t.id]||0)}</td><td class="r ${free(t.id)<t.min?'bad':''}">${fmt(free(t.id))}</td><td>${bar(pct(free(t.id),t.min*3),free(t.id)<t.min?'r':'g')}</td></tr>`).join('')}</tbody></table></div>
 </div><div>
  <div class="pan"><h3>Требует внимания</h3><div class="alist">
   <a onclick="go('raw')"><i class="dt w"></i><b>Краситель: ${kg(RAW[2].q)}</b><span>хватит на 6 дней — пора заказать</span></a>
   <a onclick="openDealer('P1')"><i class="dt r"></i><b>Бахыт должен ${tg(dDebt(DLR('P1')))}</b><span>продал больше, чем оплатил · лимит ${tg(DLR('P1').lim)}</span></a>
   <a onclick="openOrder('З-514')"><i class="dt g"></i><b>З-514 «Талгар Агро» готов к отгрузке</b><span>3 500 ящиков · счёт не оплачен</span></a>
   <a onclick="go('prod')"><i class="dt w"></i><b>ТПА-4 стоит с утра</b><span>смена без оператора · план Я-50 сорван</span></a>
   ${(()=>{const n=calRows().find(r=>r.b<0);return n?`<a onclick="go('cal')"><i class="dt r"></i><b>Кассовый разрыв ${dOf(n.e[0])}</b><span>остаток уйдёт в ${tg(n.b)} · смотрите календарь платежей</span></a>`:''})()}
   <a onclick="openRep('Р-031')"><i class="dt r"></i><b>ПФ-Я50 в ремонте · ${RSN(RP('Р-031').stg).toLowerCase()}</b><span>ТПА-4 простаивает · смета ${tg(rSum(RP('Р-031')))}</span></a>
   <a onclick="go('stock')"><i class="dt r"></i><b>Я-50 свободно ${fmt(free('Я-50'))} — ниже минимума</b><span>заказ З-516 на 3 000 шт · поставьте в план</span></a>
  </div></div>
  <div class="pan"><h3>Деньги за ноябрь</h3><div class="kv"><span>Отгружено клиентам</span><b>${tg(31800000)}</b></div><div class="kv"><span>Оплачено</span><b>${tg(26400000)}</b></div><div class="kv"><span>Себестоимость (сырьё + смены)</span><b>${tg(20900000)}</b></div><div class="kv"><span>Валовая прибыль</span><b class="ok">${tg(10900000)}</b></div></div>
  <div class="pan"><h3>Деньги, люди, оборудование</h3><div class="kv"><span>Остаток денег сейчас</span><b>${tg(moneyNow())}</b></div><div class="kv"><span>Прогноз через 60 дней</span><b class="${balAt(60)<0?'bad':''}">${tg(balAt(60))}</b></div><div class="kv"><span>Долг по зарплате</span><b class="bad">${tg(PAY.reduce((a,p)=>a+Math.max(0,pDebt(p)),0))}</b></div><div class="kv"><span>Электроэнергия, октябрь</span><b>${(mUse(METERS[0])/96400).toFixed(2).replace('.',',')} кВт·ч на изделие</b></div><div class="kv"><span>Перерасход сырья сверх нормы</span><b class="bad">${kg(RBAL.map(rb).reduce((a,x)=>a+Math.max(0,x.over),0))}</b></div><div class="kv"><span>Оборудование в ремонте</span><b>${EQ.filter(e=>e.st==='rep'||e.st==='idle').map(e=>e.id).join(', ')||'нет'}</b></div><div class="btns l"><button class="bt sm" onclick="go('money')">Бюджет</button><button class="bt sm" onclick="go('salary')">Зарплата</button><button class="bt sm" onclick="go('repair')">Ремонты</button><button class="bt sm" onclick="go('regrind')">Возврат брака</button></div></div>
 </div></div>
 ${said('«Сейчас я это всё сам делаю в Excel… мне нужно больше понимания — объёмы выросли.»','Пульт собирает всё сам: операторы, кладовщик и менеджер вносят свои данные, Дмитрий видит итог.')}`};

/* ===== Воронка ===== */
SC.funnel=()=>`<div class="hd"><div><h2>Воронка заказов</h2><p>Каждый клиент и каждый заказ — карточкой. Перетащите заказ на следующий этап или откройте его. Широкая сверху и узкая снизу: не все, кто спросил, покупают — это и видно.</p></div><div class="btns"><button class="bt" onclick="xlsOrders()">Excel</button><button class="bt p" onclick="newOrder()">+ Заказ</button></div></div>
 <div class="kanban">${STG.map(([k,n])=>{const x=ORDERS.filter(o=>o.stg===k);return `<div class="kcol" ondragover="event.preventDefault()" ondrop="dropO(event,'${k}')"><div class="kh"><b>${n}</b><span>${x.length}</span></div>${x.map(o=>`<div class="kc" draggable="true" ondragstart="event.dataTransfer.setData('t','${o.id}')" onclick="openOrder('${o.id}')"><code>${o.id} · ${o.date}</code><b>${esc(CL(o.cl).n)}</b><span>${o.items.map(([t,q])=>fmt(q)+' × '+t).join(', ')}</span><div class="kf"><em>${tg(oSum(o))}</em><i>${kg(oKg(o))}</i></div></div>`).join('')||'<div class="kempty">пусто</div>'}</div>`}).join('')}</div>`;
function dropO(e,k){const o=OR(e.dataTransfer.getData('t'));if(!o)return;o.stg=k;if(k==='make')o.items.forEach(([t,q])=>RES[t]=(RES[t]||0)+0);render();toast(`${o.id} → <b>${STN(k)}</b>${k==='ship'?'. Ящики списаны со склада, клиенту ушла накладная.':k==='make'?'. Мастер цеха получил задание в план.':''}`)}
function openOrder(id){curO=id;go('order')}
function newOrder(){const id='З-'+(518+ORDERS.length-7);ORDERS.unshift({id,cl:'C1',items:[['К-10',10000]],stg:'calc',date:'04.11',due:'—',pay:'—',paid:0,mgr:'AS'});curO=id;go('order');toast(`Заказ ${id} создан. Выберите клиента и ящики — калькулятор посчитает цену, вес и сырьё.`)}

/* ===== Заказ и калькулятор ===== */
SC.order=()=>{const o=OR(curO),c=CL(o.cl);const si=STG.findIndex(s=>s[0]===o.stg);const sum=oSum(o);
 return crumbs(['Воронка',"go('funnel')"],[o.id])+`<div class="hd"><div><h2>Заказ ${o.id} · ${esc(c.n)}</h2><p>${esc(c.type)} · ${c.city} · ${c.ph} · срок ${o.due}</p></div><div class="btns"><button class="bt" onclick="bill()">Счёт в WhatsApp</button><button class="bt" onclick="toMake()">В производство</button><button class="bt p" onclick="shipO()">Отгрузить</button></div></div>
 <div class="chainS">${STG.map(([k,n],i)=>`<a class="${i<si?'ok':i===si?'cur':''}" onclick="OR(curO).stg='${k}';render()">${n}</a>`).join('')}</div>
 <div class="g21"><div>
  <div class="pan"><h3>Калькулятор заказа</h3><p>Выберите вид и количество — цена со скидкой за объём, вес и сырьё считаются сразу. Скидка: от 3 000 шт — 5%, от 10 000 — 10%.</p>
   <div class="tw"><table class="t"><thead><tr><th>Вид ящика</th><th class="r">Кол-во</th><th class="r">Цена</th><th class="r">Скидка</th><th class="r">Сумма</th><th class="r">Сырьё</th><th class="r">Свободно</th><th></th></tr></thead><tbody>
   ${o.items.map(([t,q],i)=>{const T=TY(t),d=disc(q);return `<tr><td><select class="sel sm" onchange="OR(curO).items[${i}][0]=this.value;render()">${TYPES.map(x=>`<option value="${x.id}" ${x.id===t?'selected':''}>${x.id} · ${esc(x.n)}</option>`).join('')}</select></td><td class="r"><input class="qin" type="number" value="${q}" onchange="OR(curO).items[${i}][1]=+this.value||0;render()"></td><td class="r">${tg(T.price)}</td><td class="r">${d?'−'+d*100+'%':'—'}</td><td class="r"><b>${tg(T.price*q*(1-d))}</b></td><td class="r">${kg(T.w*q*(1+WASTE))}</td><td class="r ${free(t)<q?'bad':'ok'}">${fmt(free(t))}</td><td><button class="xb" onclick="OR(curO).items.splice(${i},1);render()">×</button></td></tr>`}).join('')}
   <tr><td colspan="8"><a class="lnk" onclick="OR(curO).items.push(['Я-60',1000]);render()">+ добавить вид ящика</a></td></tr>
   <tr class="total"><td>Итого</td><td class="r">${fmt(o.items.reduce((a,x)=>a+x[1],0))} шт</td><td></td><td></td><td class="r">${tg(sum)}</td><td class="r">${kg(oKg(o))}</td><td></td><td></td></tr></tbody></table></div>
   ${o.items.some(([t,q])=>free(t)<q)?`<div class="warnb">Части ящиков нет на складе. Не хватает: ${o.items.filter(([t,q])=>free(t)<q).map(([t,q])=>fmt(q-free(t))+' × '+t).join(', ')}. «В производство» — мастер получит задание, система посчитает смены: ~${Math.ceil(o.items.reduce((a,[t,q])=>a+Math.max(0,q-free(t))*TY(t).cyc,0)/3600/11)} смен на одном ТПА.</div>`:'<div class="okb">Всё есть на складе — можно отгружать сразу после оплаты.</div>'}</div>
  <div class="pan"><h3>История заказа</h3>${[[o.date+' 10:12','Асель','Заказ из WhatsApp: «'+o.items.map(([t,q])=>fmt(q)+' '+TY(t).n.toLowerCase()).join(', ')+'»'],[o.date+' 10:30','Система','Расчёт: '+tg(sum)+', сырья '+kg(oKg(o))],si>=2?[o.date+' 11:00','Асель','Счёт № '+o.id.slice(2)+' отправлен клиенту в WhatsApp']:null,si>=3?['03.11 08:00','Сергей','Поставлен в план цеха: ТПА-1, ТПА-3']:null].filter(Boolean).map(h=>`<div class="kv"><span><code>${h[0]}</code> ${h[1]}</span><b class="wrap">${esc(h[2])}</b></div>`).join('')}</div>
 </div><div>
  <div class="pan inv"><div class="invh"><b>СЧЁТ № ${o.id.slice(2)}</b><span>от ${o.date}.2026</span></div><p class="mini">Покупатель: ${esc(c.n)}</p>${o.items.map(([t,q])=>`<div class="kv"><span>${esc(TY(t).n)} × ${fmt(q)}</span><b>${tg(TY(t).price*q*(1-disc(q)))}</b></div>`).join('')}<div class="kv tot"><span>К оплате</span><b>${tg(sum)}</b></div><div class="kv"><span>Оплачено</span><b>${tg(o.paid)}</b></div><div class="kv"><span>Способ</span><b>${o.pay}</b></div><button class="bt full" onclick="payO()">Отметить оплату</button></div>
  <div class="pan"><h3>Клиент</h3><div class="kv"><span>Объём</span><b>${esc(c.vol)}</b></div><div class="kv"><span>Заказов</span><b>${ORDERS.filter(x=>x.cl===c.id).length}</b></div><div class="kv"><span>Ответственный</span><b>${esc(SF(o.mgr).n)}</b></div></div>
 </div></div>`};
function bill(){const o=OR(curO);o.stg='bill';render();toast(`Счёт на ${tg(oSum(o))} сформирован и ушёл клиенту в WhatsApp.`)}
function toMake(){const o=OR(curO);o.stg='make';o.items.forEach(([t,q])=>RES[t]=(RES[t]||0)+Math.min(q,free(t)));render();toast('Заказ в производстве: свободные ящики зарезервированы, недостающие — в плане цеха у мастера.')}
function payO(){const o=OR(curO);o.paid=oSum(o);if(o.stg!=='ship')o.stg='paid';render();toast('Оплата отмечена. Бухгалтер видит её в отчёте, долг клиента закрыт.')}
function shipO(){go('ship');toast('Оформите отгрузку: количество, машина, бой при погрузке.')}

/* ===== Клиенты ===== */
SC.clients=()=>`<div class="hd"><div><h2>Клиенты</h2><p>Фермеры, сады, дистрибьюторы. Кто, что берёт, когда сезон — чтобы заранее напомнить и запланировать цех.</p></div><div class="btns"><button class="bt" onclick="xls('Клиенты',['Клиент','Тип','Город','Телефон','Объём'],CLIENTS.map(c=>[c.n,c.type,c.city,c.ph,c.vol]))">Excel</button></div></div>
 <div class="tw"><table class="t"><thead><tr><th>Клиент</th><th>Что выращивает</th><th>Город</th><th>Объём</th><th class="r">Заказов</th><th class="r">Сумма</th></tr></thead><tbody>${CLIENTS.map(c=>{const os=ORDERS.filter(o=>o.cl===c.id);return `<tr onclick="${os[0]?`openOrder('${os[0].id}')`:''}"><td><b>${esc(c.n)}</b><span class="sub">${c.ph}</span></td><td>${esc(c.type)}</td><td>${c.city}</td><td class="mini">${esc(c.vol)}</td><td class="r">${os.length}</td><td class="r">${tg(os.reduce((a,o)=>a+oSum(o),0))}</td></tr>`}).join('')}</tbody></table></div>
 <div class="pan" style="margin-top:12px"><h3>Сезонность</h3><p>Клубника — май–июнь, малина — июль, яблоки — сентябрь. Система напомнит менеджеру связаться за месяц до сезона, а мастеру — нарастить корзинки на склад.</p><div class="season">${['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'].map((m,i)=>`<div><i style="height:${[10,12,25,55,95,100,80,60,85,50,20,12][i]}%"></i><span>${m}</span></div>`).join('')}</div></div>`;

/* ===== Производство ===== */
let pDay='04.11';
SC.prod=()=>{const S=SHIFTS.filter(s=>s.d===pDay);const f=S.reduce((a,s)=>a+s.fact,0),p=S.reduce((a,s)=>a+s.plan,0),b=S.reduce((a,s)=>a+s.br,0);const used=S.reduce((a,s)=>a+s.fact*TY(s.t).w*(1+WASTE),0);
 return `<div class="hd"><div><h2>Производство</h2><p>План и факт по станкам и сменам. Операторы сами вносят выпуск и брак с телефона — Дмитрию не нужно собирать цифры. Сырьё списывается автоматически: ящики × вес + 3% отхода.</p></div><div class="btns"><div class="seg">${['03.11','04.11'].map(d=>`<a class="${pDay===d?'on':''}" onclick="pDay='${d}';render()">${d==='04.11'?'Сегодня':'Вчера'}</a>`).join('')}</div><button class="bt" onclick="xlsProd()">Excel</button><button class="bt p" onclick="planM()">+ Задание на смену</button></div></div>
 <div class="tape t4"><div><small>Выпуск</small><b>${fmt(f)} шт</b><span>план ${fmt(p)} · ${pct(f,p)}%</span></div><div><small>Брак</small><b>${fmt(b)} шт</b><span>${(b/(f||1)*100).toFixed(1).replace('.',',')}% · идёт в дробилку</span></div><div><small>Сырья ушло</small><b>${kg(used)}</b><span>по весу изделий</span></div><div><small>Себестоимость</small><b>${tg(used*315+S.filter(s=>s.st!=='stop').length*18000)}</b><span>сырьё + смены</span></div></div>
 <div class="tw"><table class="t"><thead><tr><th>Станок</th><th>Смена</th><th>Оператор</th><th>Изделие</th><th class="r">План</th><th class="r">Факт</th><th style="width:16%"></th><th class="r">Брак</th><th class="r">Сырьё</th><th>Статус</th></tr></thead><tbody>
 ${S.map(s=>`<tr><td class="mono">${s.m}</td><td>${s.sh}</td><td>${s.op==='—'?'<span class="bad">нет оператора</span>':esc(SF(s.op).n)}</td><td>${s.st==='stop'?'—':esc(TY(s.t).id+' '+TY(s.t).n)}</td><td class="r">${fmt(s.plan)}</td><td class="r"><b>${fmt(s.fact)}</b></td><td>${bar(pct(s.fact,s.plan||1),pct(s.fact,s.plan||1)>=90?'g':'w')}</td><td class="r">${s.br}</td><td class="r">${kg(s.fact*TY(s.t).w*(1+WASTE))}</td><td>${tag(s.st==='go'?'идёт':s.st==='done'?'закрыта':'стоит',s.st==='go'?'i':s.st==='done'?'g':'r')}</td></tr>`).join('')}</tbody></table></div>
 ${said('«Отчёт, сколько ящиков сделали мои операторы, — можно сделать, чтобы они сами куда-то вносили, а не я?»','Да: у каждого оператора свой логин, он открывает смену на телефоне и вносит выпуск и брак. Посмотрите «Смена оператора».')}`};
function planM(){openM('Задание на смену','Мастер ставит план — оператор видит его на телефоне',`<div class="form"><label>Станок<select>${MACH.map(m=>`<option>${m}</option>`).join('')}</select></label><label>Смена<select><option>день 08:00–20:00</option><option>ночь 20:00–08:00</option></select></label><label>Изделие<select>${TYPES.map(t=>`<option>${t.id} · ${esc(t.n)}</option>`).join('')}</select></label><label>Оператор<select>${STAFF.filter(s=>s.pos.startsWith('Оператор')).map(s=>`<option>${esc(s.n)}</option>`).join('')}</select></label><label>План, шт<input value="1200"></label><label>Под заказ<select><option>З-516 · ИП Сейтказиев</option><option>на склад</option></select></label></div><div class="btns l"><button class="bt p" onclick="SHIFTS.find(s=>s.m==='ТПА-4'&&s.d==='04.11').op='AB';SHIFTS.find(s=>s.m==='ТПА-4'&&s.d==='04.11').plan=1200;SHIFTS.find(s=>s.m==='ТПА-4'&&s.d==='04.11').st='go';closeM();render();toast('Задание отправлено оператору. ТПА-4 в работе.')">Поставить</button></div>`)}

/* ===== Смена оператора (телефон) ===== */
let shOut=0,shBr=0;
SC.shift=()=>{const s=SHIFTS.find(x=>x.m==='ТПА-2'&&x.d==='04.11');
 return `<div class="hd"><div><h2>Смена оператора</h2><p>Так видит оператор на своём телефоне. Логин и пароль — свои у каждого. Вносит выпуск каждые 2 часа или в конце смены, брак — отдельно. Если оператор уволился — владелец отключает его кнопкой и добавляет нового.</p></div></div>
 <div class="phw"><div class="phone3"><div class="phs">
  <div class="phtop"><b>Ерке К.</b><span>${s.m} · дневная смена</span></div>
  <div class="phbig"><small>Сделано</small><b>${fmt(s.fact)}</b><span>из ${fmt(s.plan)} · ${esc(TY(s.t).n)}</span>${bar(pct(s.fact,s.plan),'g')}</div>
  <label>Добавить выпуск, шт<div class="stepr"><button onclick="shOut=Math.max(0,shOut-100);render()">−</button><input value="${shOut}" onchange="shOut=+this.value||0"><button onclick="shOut+=100;render()">+</button></div></label>
  <label>Брак, шт<div class="stepr"><button onclick="shBr=Math.max(0,shBr-1);render()">−</button><input value="${shBr}" onchange="shBr=+this.value||0"><button onclick="shBr+=1;render()">+</button></div></label>
  <div class="chipr">${['Облой','Недолив','Трещина','Цвет'].map(x=>`<a onclick="this.classList.toggle('on')">${x}</a>`).join('')}</div>
  <button class="bt p full" onclick="shSave()">Внести</button>
  <button class="bt full" onclick="toast('Простой отмечен: «нет сырья». Мастер и владелец получили уведомление.')">Станок стоит</button>
  <button class="bt full" onclick="repM('ТПА-2')">Заявка на ремонт · с фото</button>
  <div class="phlog">${[['10:00','+1 100'],['08:00','смена открыта']].map(x=>`<div><time>${x[0]}</time>${x[1]}</div>`).join('')}</div>
 </div></div>
 <div class="pan"><h3>Что происходит после «Внести»</h3><div class="kv"><span>Склад готовых ящиков</span><b>+ выпуск</b></div><div class="kv"><span>Сырьё</span><b>− выпуск × ${TY(s.t).w} кг + 3%</b></div><div class="kv"><span>Брак</span><b>в журнал, в дробилку</b></div><div class="kv"><span>Пульт владельца и мастера</span><b>сразу</b></div><div class="kv"><span>Зарплата оператора</span><b>сдельно, по факту</b></div></div></div>`};
function shSave(){if(!shOut&&!shBr){toast('Укажите выпуск или брак.');return}const s=SHIFTS.find(x=>x.m==='ТПА-2'&&x.d==='04.11');s.fact+=shOut;s.br+=shBr;STOCK[s.t]+=shOut;RAW[0].q-=Math.round(shOut*TY(s.t).w*(1+WASTE));toast(`Внесено: +${fmt(shOut)} шт, брак ${shBr}. Склад и сырьё обновились.`);shOut=0;shBr=0;render()}

/* ===== Сырьё ===== */
SC.raw=()=>`<div class="hd"><div><h2>Сырьё</h2><p>Купили гранулу — кладовщик вносит приход в кг. Расход считается сам: каждый ящик имеет свой вес. Остаток сырья = приход − (ящики × вес + 3% отхода). Видно, на сколько дней хватит.</p></div><div class="btns"><button class="bt p" onclick="rawIn()">+ Приход сырья</button></div></div>
 <div class="rawg">${RAW.map(r=>{const days=Math.round(r.q/(r.id==='R3'?68:r.id==='R2'?700:1900));return `<div class="pan"><code>${r.id}</code><h3>${esc(r.n)}</h3><b class="big">${kg(r.q)}</b>${bar(pct(r.q,r.min*3),r.q<r.min*1.5?'w':'g')}<div class="kv"><span>Хватит</span><b class="${days<8?'bad':''}">~${days} дн.</b></div><div class="kv"><span>Минимум</span><b>${kg(r.min)}</b></div><div class="kv"><span>Цена</span><b>${tg(r.price)}/кг</b></div><div class="kv"><span>Стоимость остатка</span><b>${tg(r.q*r.price)}</b></div></div>`}).join('')}</div>
 <div class="g2"><div class="pan"><h3>Расход за ноябрь по видам</h3><table class="t sm"><thead><tr><th>Вид</th><th class="r">Сделано</th><th class="r">Вес, кг</th><th class="r">Сырьё + отход</th></tr></thead><tbody>${TYPES.map((t,i)=>{const q=[31200,9800,7400,38600,9400][i];return `<tr><td>${t.id}</td><td class="r">${fmt(q)}</td><td class="r">${String(t.w).replace('.',',')}</td><td class="r">${kg(q*t.w*(1+WASTE))}</td></tr>`}).join('')}</tbody></table></div>
 <div class="pan"><h3>Приходы</h3>${RAWIN.map(x=>`<div class="kv"><span><code>${x[0]}</code> ${esc(x[1])} · ${x[2]}</span><b>${kg(x[3])}</b></div>`).join('')}<p class="mini">Сверка: по весу сырья и по выпуску — расхождение больше 3% подсвечивается красным (утечки, неучтённый брак).</p></div></div>`;
function rawIn(){openM('Приход сырья','',`<div class="form"><label>Сырьё<select>${RAW.map(r=>`<option value="${r.id}">${esc(r.n)}</option>`).join('')}</select></label><label>Поставщик<input value="ТОО «ПолимерВтор»"></label><label>Вес, кг<input id="rq" value="20000"></label><label>Цена за кг<input value="305"></label></div><div class="btns l"><button class="bt p" onclick="RAW[0].q+=+document.getElementById('rq').value||0;RAWIN.unshift(['04.11','ТОО «ПолимерВтор»','ПНД вторичный',+document.getElementById('rq').value,'Нуржан']);closeM();render();toast('Приход проведён — остаток сырья обновился.')">Провести</button></div>`)}

/* ===== Виды ящиков ===== */
SC.types=()=>`<div class="hd"><div><h2>Виды ящиков</h2><p>Сейчас 5 видов. Появился новый — нажмите «+», укажите вес и цену: он сразу появится в калькуляторе, на складе, в плане цеха и в отчётах. Программиста звать не нужно.</p></div><div class="btns"><button class="bt p" onclick="addType()">+ Новый вид</button></div></div>
 <div class="typeg">${TYPES.map(t=>`<div class="tcard">${crateSVG(t.id[0]==='К')}<code>${t.id}</code><b>${esc(t.n)}</b><div class="kv"><span>Вес</span><b>${String(t.w).replace('.',',')} кг</b></div><div class="kv"><span>Цена</span><b>${tg(t.price)}</b></div><div class="kv"><span>Себестоимость</span><b>${tg(t.cost)}</b></div><div class="kv"><span>Цикл ТПА</span><b>${t.cyc} с · ${fmt(Math.floor(39600/t.cyc))}/смена</b></div><div class="kv"><span>Мин. на складе</span><b>${fmt(t.min)}</b></div></div>`).join('')}</div>`;
const crateSVG=k=>k?`<svg viewBox="0 0 80 50" class="crs"><path d="M14 14h52l-6 30H20z" fill="#24272b"/><path d="M22 20h36M24 28h32M26 36h28" stroke="#4b5058" stroke-width="3"/><circle cx="30" cy="12" r="6" fill="#c8323f"/><circle cx="42" cy="10" r="6" fill="#c8323f"/><circle cx="53" cy="12" r="6" fill="#c8323f"/></svg>`:`<svg viewBox="0 0 80 50" class="crs"><rect x="8" y="12" width="64" height="32" rx="2" fill="#24272b"/><path d="M14 18h12v8H14zM30 18h12v8H30zM46 18h12v8H46zM62 18h4v8h-4zM14 30h52v8H14z" fill="#3a3e45"/><rect x="32" y="8" width="16" height="6" rx="2" fill="#24272b"/></svg>`;
function addType(){openM('Новый вид ящика','',`<div class="form"><label>Артикул<input id="tid" value="Я-40"></label><label>Название<input id="tn" value="Ящик для черешни 400×300×100"></label><label>Вес, кг<input id="tw" value="0.38"></label><label>Цена, ₸<input id="tp" value="340"></label><label>Цикл ТПА, сек<input value="34"></label><label>Мин. остаток<input value="2000"></label></div><div class="btns l"><button class="bt p" onclick="const id=document.getElementById('tid').value;TYPES.push({id,n:document.getElementById('tn').value,w:+document.getElementById('tw').value,price:+document.getElementById('tp').value,cost:210,col:'чёрный',min:2000,cyc:34});STOCK[id]=0;RES[id]=0;closeM();render();toast('Новый вид добавлен — уже есть в калькуляторе, на складе и в плане цеха.')">Добавить</button></div>`)}

/* ===== Склад ===== */
SC.stock=()=>`<div class="hd"><div><h2>Склад готовых ящиков</h2><p>Отдельно по каждому виду. Остаток растёт от выпуска смен и уменьшается от отгрузок, боя и передачи посредникам.</p></div><div class="btns"><button class="bt" onclick="go('inv')">Инвентаризация</button><button class="bt p" onclick="xlsStock()">Excel</button></div></div>
 <div class="typeg">${TYPES.map(t=>`<div class="tcard st">${crateSVG(t.id[0]==='К')}<code>${t.id}</code><b>${esc(t.n)}</b><div class="bign">${fmt(STOCK[t.id])}</div><div class="kv"><span>Резерв под заказы</span><b>${fmt(RES[t.id]||0)}</b></div><div class="kv"><span>Свободно</span><b class="${free(t.id)<t.min?'bad':'ok'}">${fmt(free(t.id))}</b></div><div class="kv"><span>У посредников</span><b>${fmt(DEALERS.reduce((a,d)=>{const s=d.ship.filter(x=>x[1]===t.id).reduce((b,x)=>b+x[2],0),so=(d.sold.find(x=>x[0]===t.id)||[0,0])[1];return a+s-so},0))}</b></div><div class="kv"><span>В деньгах</span><b>${tg(STOCK[t.id]*t.cost)}</b></div></div>`).join('')}</div>
 <div class="pan"><h3>Движение за сегодня</h3>${[['10:00','Выпуск','ТПА-2 · Ерке','+1 100 К-10'],['09:20','Отгрузка','З-509 · Талгар Агро','−2 000 Я-62'],['09:20','Бой при погрузке','Виктор','−12 Я-62'],['08:00','Передано посреднику','Бахыт','−600 Я-62']].map(m=>`<div class="mv"><time>${m[0]}</time><b>${m[1]}</b><span>${m[2]}</span><em>${m[3]}</em></div>`).join('')}</div>`;

/* ===== Отгрузки и бой ===== */
SC.ship=()=>`<div class="hd"><div><h2>Отгрузки и бой</h2><p>Отгрузка списывает ящики со склада. Если при погрузке что-то сломалось — кладовщик вносит бой одной строкой, и этих ящиков больше нет на складе.</p></div><div class="btns"><button class="bt w" onclick="breakM()">Внести бой</button><button class="bt p" onclick="shipM()">+ Отгрузка</button></div></div>
 <div class="g21"><div class="pan"><h3>Отгрузки</h3><div class="tw"><table class="t"><thead><tr><th>Заказ</th><th>Клиент</th><th>Что</th><th>Статус</th></tr></thead><tbody>${ORDERS.filter(o=>['ready','ship','paid'].includes(o.stg)).map(o=>`<tr onclick="openOrder('${o.id}')"><td class="mono">${o.id}</td><td>${esc(CL(o.cl).n)}</td><td>${o.items.map(([t,q])=>fmt(q)+' × '+t).join(', ')}</td><td>${o.stg==='ready'?`<button class="bt sm p" onclick="event.stopPropagation();doShip('${o.id}')">Отгрузить</button>`:tag(STN(o.stg),'g')}</td></tr>`).join('')}</tbody></table></div></div>
 <div class="pan"><h3>Журнал боя</h3>${BREAK.map(b=>`<div class="kv"><span><code>${b[0]}</code> ${b[1]} · ${esc(b[4])}</span><b class="bad">−${b[3]} ${b[2]}</b></div>`).join('')}<div class="kv"><span>За октябрь</span><b>${tg(BREAK.reduce((a,b)=>a+b[3]*TY(b[2]).cost,0))}</b></div></div></div>`;
function doShip(id){const o=OR(id);o.items.forEach(([t,q])=>{STOCK[t]-=q;RES[t]=Math.max(0,(RES[t]||0)-q)});o.stg='ship';render();toast(`${id} отгружен. Склад списан, клиенту — накладная в WhatsApp. Если что-то сломалось при погрузке — «Внести бой».`)}
function breakM(){openM('Бой при погрузке','Ящики списываются со склада',`<div class="form"><label>Вид<select id="bt">${TYPES.map(t=>`<option value="${t.id}">${t.id} · ${esc(t.n)}</option>`).join('')}</select></label><label>Сколько, шт<input id="bq" value="15"></label><label>Отгрузка<select><option>З-514 · Талгар Агро</option><option>склад, без отгрузки</option></select></label><label>Кто<input value="Виктор Пак"></label><label class="cbx"><input type="checkbox" checked> Бой — в дробилку, сырьё вернётся в работу</label></div><div class="btns l"><button class="bt w" onclick="const t=document.getElementById('bt').value,q=+document.getElementById('bq').value;STOCK[t]-=q;BREAK.unshift(['04.11','З-514',t,q,'Погрузка, Виктор']);closeM();render();toast('Списано '+q+' шт '+t+'. На складе их больше нет.')">Списать</button></div>`)}
function shipM(){openM('Отгрузка','',`<div class="form"><label>Заказ<select><option>З-514 · Талгар Агро</option></select></label><label>Машина<input value="ГАЗель 777 ABK 02"></label></div><div class="btns l"><button class="bt p" onclick="closeM();doShip('З-514')">Отгрузить</button></div>`)}

/* ===== Инвентаризация ===== */
let INV={st:'count',rows:null};
SC.inv=()=>{if(!INV.rows)INV.rows=TYPES.map(t=>({t:t.id,book:STOCK[t.id],fact:null}));const done=INV.rows.every(r=>r.fact!==null);
 return `<div class="hd"><div><h2>Инвентаризация склада</h2><p>Кладовщик пересчитывает паллеты по видам, система сравнивает с учётом и показывает разницу. После утверждения остаток становится фактическим, акт — в Excel.</p></div><div class="btns"><button class="bt" onclick="xls('Акт_инвентаризации',['Вид','Учёт','Факт','Разница'],INV.rows.map(r=>[r.t,r.book,r.fact===null?r.book:r.fact,(r.fact===null?r.book:r.fact)-r.book]))">Акт в Excel</button></div></div>
 <div class="tw"><table class="t"><thead><tr><th>Вид</th><th class="r">Паллет × шт</th><th class="r">Учёт</th><th class="r">Факт</th><th class="r">Разница</th><th class="r">Сумма</th></tr></thead><tbody>${INV.rows.map((r,i)=>{const d=r.fact===null?null:r.fact-r.book;return `<tr><td><b>${r.t}</b> ${esc(TY(r.t).n)}</td><td class="r mini">по ${r.t[0]==='К'?'2 000':'200'} шт</td><td class="r">${fmt(r.book)}</td><td class="r"><input class="qin" type="number" value="${r.fact===null?'':r.fact}" onchange="INV.rows[${i}].fact=+this.value;render()"></td><td class="r ${d<0?'bad':''}">${d===null?'—':(d>0?'+':'')+fmt(d)}</td><td class="r">${d===null?'':tg(d*TY(r.t).cost)}</td></tr>`}).join('')}</tbody></table></div>
 <div class="btns l"><button class="bt" onclick="INV.rows.forEach((r,i)=>{if(r.fact===null)r.fact=r.book-[40,0,12,600,0][i]});render()">Посчитать (демо)</button><button class="bt p" ${done?'':'disabled'} onclick="INV.rows.forEach(r=>STOCK[r.t]=r.fact);INV.rows=null;render();toast('Акт проведён, остатки стали фактическими.')">Утвердить акт</button></div>`};

/* ===== Посредники: консигнация ===== */
SC.dealers=()=>`<div class="hd"><div><h2>Посредники · консигнация</h2><p>Посредникам отгружаете без оплаты, они продают и платят потом. По каждому видно: сколько отгружено, сколько он уже продал, сколько оплатил — и сколько должен. Лимит: больше лимита не отгрузить без вашего разрешения.</p></div><div class="btns"><button class="bt" onclick="xlsDealers()">Excel</button></div></div>
 <div class="tw"><table class="t"><thead><tr><th>Посредник</th><th class="r">Отгружено</th><th class="r">Продал</th><th class="r">Оплатил</th><th class="r">Должен</th><th class="r">Ещё у него</th><th style="width:15%">Лимит</th></tr></thead><tbody>
 ${DEALERS.map(d=>`<tr onclick="openDealer('${d.id}')"><td><b>${esc(d.n)}</b><span class="sub">${d.ph}</span></td><td class="r">${tg(dShip(d))}</td><td class="r">${tg(dSold(d))}</td><td class="r">${tg(dPaid(d))}</td><td class="r"><b class="${dDebt(d)>0?'bad':''}">${tg(dDebt(d))}</b></td><td class="r">${tg(dLeft(d))}</td><td>${bar(pct(dDebt(d)+dLeft(d),d.lim),dDebt(d)+dLeft(d)>d.lim*.8?'r':'g')}<span class="sub">${pct(dDebt(d)+dLeft(d),d.lim)}% из ${tg(d.lim)}</span></td></tr>`).join('')}
 <tr class="total"><td>Итого</td><td class="r">${tg(DEALERS.reduce((a,d)=>a+dShip(d),0))}</td><td class="r">${tg(DEALERS.reduce((a,d)=>a+dSold(d),0))}</td><td class="r">${tg(DEALERS.reduce((a,d)=>a+dPaid(d),0))}</td><td class="r">${tg(DEALERS.reduce((a,d)=>a+dDebt(d),0))}</td><td class="r">${tg(DEALERS.reduce((a,d)=>a+dLeft(d),0))}</td><td></td></tr></tbody></table></div>
 ${said('«Есть посредники — я им отгружаю, а деньги они платят потом. Это можно учитывать?»','Да: карточка на каждого, отгрузки, продажи по его отчёту, оплаты и долг. Напоминание о долге — в WhatsApp.')}`;
function openDealer(id){curD=id;const d=DLR(id);openM(esc(d.n),d.ph+' · лимит '+tg(d.lim),`<div class="tape t4"><div><small>Отгружено</small><b>${tg(dShip(d))}</b></div><div><small>Продал</small><b>${tg(dSold(d))}</b></div><div><small>Оплатил</small><b>${tg(dPaid(d))}</b></div><div><small>Должен</small><b class="bad">${tg(dDebt(d))}</b></div></div>
 <div class="pan"><h3>Отгрузки на реализацию</h3><table class="t sm"><thead><tr><th>Дата</th><th>Вид</th><th class="r">Шт</th><th class="r">Цена</th><th class="r">Продано</th><th class="r">Осталось</th></tr></thead><tbody>${d.ship.map(s=>{const so=(d.sold.find(x=>x[0]===s[1])||[0,0])[1];return `<tr><td class="mono">${s[0]}</td><td>${s[1]}</td><td class="r">${fmt(s[2])}</td><td class="r">${tg(s[3])}</td><td class="r">${fmt(so)}</td><td class="r">${fmt(s[2]-so)}</td></tr>`}).join('')}</tbody></table></div>
 <div class="pan"><h3>Оплаты</h3>${d.pays.map(p=>`<div class="kv"><span>${p[0]}</span><b>${tg(p[1])}</b></div>`).join('')}</div>
 <div class="btns l"><button class="bt p" onclick="DLR('${id}').pays.push(['04.11',200000]);openDealer('${id}');toast('Оплата 200 000 ₸ принята, долг уменьшился.')">+ Оплата</button><button class="bt" onclick="toast('Посреднику ушло напоминание в WhatsApp: долг ${tg(dDebt(d))}.')">Напомнить о долге</button><button class="bt" onclick="toast('Отгрузка на реализацию создана. Ящики списаны со склада и числятся у посредника.')">+ Отгрузить на реализацию</button></div>`)}

/* ===== Кабинет посредника ===== */
SC.cabinet=()=>{const d=DLR('P1');return `<div class="hd"><div><h2>Кабинет посредника</h2><p>Посредник заходит по своему логину с телефона: видит, что получил, отмечает, сколько продал, и видит свой долг. Вам не нужно обзванивать — отчёт приходит сам.</p></div></div>
 <div class="phw"><div class="phone3"><div class="phs"><div class="phtop"><b>Бахыт</b><span>рынок «Алтын Орда»</span></div>
 <div class="phbig"><small>Ваш долг</small><b class="bad">${tg(dDebt(d))}</b><span>ещё на реализации: ${tg(dLeft(d))}</span></div>
 ${d.ship.map((s,i)=>{const so=(d.sold.find(x=>x[0]===s[1])||[0,0])[1];return `<div class="kv"><span>${s[1]} · получено ${fmt(s[2])}</span><b>продано ${fmt(so)}</b></div>`}).join('')}
 <label>Отметить продажу<div class="stepr"><select class="sel sm">${d.ship.map(s=>`<option>${s[1]}</option>`).join('')}</select><input value="100"></div></label>
 <button class="bt p full" onclick="DLR('P1').sold[0][1]+=100;render();toast('Продажа отмечена — Дмитрий видит её у себя.')">Сохранить</button>
 <button class="bt full" onclick="toast('Заявка на 2 000 Я-60 отправлена Асель.')">Заказать ещё</button></div></div>
 <div class="pan"><h3>Что видит посредник</h3><p>Только своё: свои отгрузки, свои продажи, свой долг. Цены других клиентов и остатки склада ему не видны.</p></div></div>`};

/* ===== Сотрудники ===== */
SC.staff=()=>`<div class="hd"><div><h2>Сотрудники и доступы</h2><p>Новый оператор — кнопка «+»: имя, телефон, роль. Логин и пароль приходят ему в WhatsApp. Уволили — «Отключить»: доступ закрыт сразу, история его смен сохраняется.</p></div><div class="btns"><button class="bt p" onclick="addEmp()">+ Сотрудник</button></div></div>
 <div class="tw"><table class="t"><thead><tr><th>Сотрудник</th><th>Должность</th><th>Телефон</th><th>Логин</th><th>Статус</th><th></th></tr></thead><tbody>${STAFF.map(s=>`<tr class="${s.st==='off'?'off':''}"><td><b>${esc(s.n)}</b></td><td>${esc(s.pos)}</td><td class="mono">${s.ph}</td><td class="mono">${s.login}</td><td>${s.st==='on'?tag('работает','g'):tag('отключён','r')}</td><td class="r">${s.st==='on'&&s.id!=='DV'?`<button class="bt sm" onclick="offEmp('${s.id}')">Отключить</button>`:''}</td></tr>`).join('')}</tbody></table></div>`;
function addEmp(){openM('Новый сотрудник','Логин и пароль придут ему в WhatsApp',`<div class="form"><label>Имя<input id="en" value="Айдос Сериков"></label><label>Телефон<input id="ep" value="+7 701 555 44 33"></label><label>Роль<select id="er"><option>Оператор ТПА</option><option>Кладовщик</option><option>Менеджер по продажам</option><option>Мастер цеха</option></select></label><label>Станок / смена<select><option>ТПА-4 · день</option><option>ТПА-1 · ночь</option></select></label></div><div class="btns l"><button class="bt p" onclick="const n=document.getElementById('en').value;STAFF.push({id:'N'+STAFF.length,n,pos:document.getElementById('er').value,ph:document.getElementById('ep').value,st:'on',login:'aidos'});closeM();render();toast(esc(n)+' добавлен. Логин aidos и пароль ушли в WhatsApp.')">Добавить</button></div>`)}
function offEmp(id){SF(id).st='off';render();toast(esc(SF(id).n)+' отключён: войти больше не сможет, его смены и отчёты сохранены.')}

/* ===== Excel ===== */
function xls(name,head,rows,title){const h=`<html><head><meta charset="utf-8"></head><body>${title?`<h3>${esc(title)}</h3>`:''}<table border="1"><tr>${head.map(x=>`<th style="background:#24272b;color:#fff">${esc(x)}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></body></html>`;
 try{const b=new Blob(['﻿'+h],{type:'application/vnd.ms-excel'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name+'.xls';document.body.appendChild(a);a.click();a.remove()}catch(e){}
 toast(`Файл <b>${esc(name)}.xls</b> скачан — откройте в Excel.`)}
const xlsStock=()=>xls('Склад_'+TODAY,['Вид','Название','На складе','Резерв','Свободно','Себестоимость','Сумма'],TYPES.map(t=>[t.id,t.n,STOCK[t.id],RES[t.id]||0,free(t.id),t.cost,STOCK[t.id]*t.cost]));
const xlsOrders=()=>xls('Заказы',['Заказ','Клиент','Состав','Этап','Сумма','Оплачено'],ORDERS.map(o=>[o.id,CL(o.cl).n,o.items.map(([t,q])=>q+' × '+t).join(', '),STN(o.stg),Math.round(oSum(o)),o.paid]));
const xlsProd=()=>xls('Производство_'+pDay,['Дата','Смена','Станок','Оператор','Изделие','План','Факт','Брак','Сырьё, кг'],SHIFTS.map(s=>[s.d,s.sh,s.m,SF(s.op).n,s.t,s.plan,s.fact,s.br,Math.round(s.fact*TY(s.t).w*(1+WASTE))]));
const xlsDealers=()=>xls('Посредники',['Посредник','Отгружено','Продал','Оплатил','Должен','Ещё у него'],DEALERS.map(d=>[d.n,dShip(d),dSold(d),dPaid(d),dDebt(d),dLeft(d)]));
const xlsDash=()=>xls('Сводка_'+TODAY,['Показатель','Значение'],[['Сделано за ноябрь, шт',96400],['Сырьё, кг',RAW[0].q+RAW[1].q],['Долг посредников',DEALERS.reduce((a,d)=>a+dDebt(d),0)]]);
const REPS=[['Склад готовых ящиков','по видам: остаток, резерв, свободно, в деньгах',()=>xlsStock()],['Производство по сменам','станок, оператор, план, факт, брак, сырьё',()=>xlsProd()],['Выработка операторов за месяц','для сдельной зарплаты',()=>xls('Выработка',['Оператор','Смен','Сделано','Брак'],[['Ерке Касымова',22,98400,1120],['Арман Бейсенов',21,27300,390],['Марат Жумабаев',20,18100,240]])],['Сырьё: приход, расход, остаток','сверка по весу',()=>xls('Сырьё',['Сырьё','Остаток, кг','Цена','Сумма'],RAW.map(r=>[r.n,r.q,r.price,r.q*r.price]))],['Заказы и оплаты','воронка, суммы, долги клиентов',()=>xlsOrders()],['Посредники и долги','консигнация',()=>xlsDealers()],['Бой и брак','потери в штуках и деньгах',()=>xls('Бой',['Дата','Заказ','Вид','Шт','Кто'],BREAK)]];
SC.reports=()=>`<div class="hd"><div><h2>Отчёты в Excel</h2><p>Всё, что сейчас ведётся в Excel вручную, — одной кнопкой. Файлы реально скачиваются.</p></div></div><div class="reps">${REPS.map((r,i)=>`<div class="rep"><code>XLS</code><div><b>${r[0]}</b><span>${r[1]}</span></div><button class="bt" onclick="REPS[${i}][2]()">Скачать</button></div>`).join('')}</div>`;

/* ===== Стоимость ===== */
SC.launch=()=>`<div class="hd"><div><h2>Стоимость и этапы</h2><p>Пишем с нуля под ваше производство. Сервер, код и все ключи передаём вам — один раз платите, дальше платить никому не надо.</p></div></div>
 <div class="g21"><div class="pan"><h3>Как работаем</h3>${[['~10 дней','Поднимаем базу: заказы, цех, сырьё, склад, посредники; заносим ваш Excel'],['2–3 недели','Полировка: 2–3 созвона в неделю по часу, вы кликаете и говорите, что поправить'],['4–6 недель','Боевая версия, обучение вас и сотрудников, передача сервера и кода']].map((x,i)=>`<div class="stp"><b>${i+1}</b><div><em>${x[0]}</em><p>${x[1]}</p></div></div>`).join('')}</div>
 <div><div class="pan price"><h3>Стоимость</h3><div class="kv tot"><span>Разработка и внедрение · договор YSH-2026-01</span><b>${tg(1800000)}</b></div><div class="kv"><span>Предоплата 10% · 25.12.2026</span><b>${tg(180000)}</b></div><div class="kv"><span>До 10.02.2027 · база</span><b>${tg(400000)}</b></div><div class="kv"><span>До 10.03.2027 · сдача</span><b>${tg(400000)}</b></div><div class="kv"><span>До 10.05.2027 · остаток</span><b>${tg(820000)}</b></div><div class="kv"><span>Поддержка после сдачи</span><b>6 месяцев бесплатно</b></div><div class="kv"><span>Доработки после поддержки</span><b>20 $ в час</b></div><div class="kv"><span>Абонентская плата</span><b>нет</b></div></div>
 <div class="pan"><h3>Что входит по ТЗ</h3>${[['Р1–Р3','Заказы и калькулятор, производство по станкам и сменам, экран оператора'],['Р4–Р7','Сырьё по весу и возврат брака, виды ящиков, склад, отгрузки и бой'],['Р8–Р11','Посредники и кабинет, пульт владельца, сотрудники, отчёты в Excel'],['Р12','Финансовое планирование: деньги, бюджет, платёжный календарь, зарплата, электроэнергия, ДДС и прибыль'],['Р13','Ремонт станков и пресс-форм, плановое ТО'],['Р14','Роли и журнал действий, сервер, перенос из Excel, запуск']].map(x=>`<div class="kv"><span><b>${x[0]}</b> ${x[1]}</span><b></b></div>`).join('')}</div></div></div>`;


/* ===== Р12 · Финансовое планирование и учёт денег ===== */
const D0=new Date(2026,10,4);
const dOf=n=>{const t=new Date(D0);t.setDate(t.getDate()+n);return String(t.getDate()).padStart(2,'0')+'.'+String(t.getMonth()+1).padStart(2,'0')};
let ACCS=[{id:'KB',n:'Kaspi Bank',b:4820000},{id:'HB',n:'Halyk Bank',b:2150000},{id:'CS',n:'Касса, наличные',b:380000}];
const ACN=id=>(ACCS.find(a=>a.id===id)||ACCS[0]).n;
const moneyNow=()=>ACCS.reduce((a,x)=>a+x.b,0);
let ART_IN=['Продажи клиентам','Оплаты посредников','Прочие поступления'];
let ART_OUT=['Сырьё','Зарплата','Аренда цеха','Электроэнергия','Ремонты','Доставка и ГСМ','Налоги','Прочее'];
/* бюджет: [статья, план, факт] по периодам */
const BUD={
 oct:{n:'Октябрь · закрыт',in:[['Продажи клиентам',28000000,26900000],['Оплаты посредников',3000000,2700000]],
  out:[['Сырьё',14000000,14300000],['Зарплата',5400000,5200000],['Аренда цеха',600000,600000],['Электроэнергия',900000,980000],['Ремонты',400000,610000],['Доставка и ГСМ',450000,420000],['Налоги',900000,890000],['Прочее',300000,350000]]},
 nov:{n:'Ноябрь · идёт (на 04.11)',in:[['Продажи клиентам',30000000,2904000],['Оплаты посредников',3500000,200000]],
  out:[['Сырьё',15500000,3100000],['Зарплата',5800000,0],['Аренда цеха',600000,0],['Электроэнергия',950000,912000],['Ремонты',500000,53000],['Доставка и ГСМ',480000,38000],['Налоги',1000000,0],['Прочее',300000,12000]]}
};
BUD.year={n:'2026 год · янв–окт факт',in:BUD.oct.in.map(r=>[r[0],r[1]*12,Math.round(r[2]*10.2/1000)*1000]),out:BUD.oct.out.map(r=>[r[0],r[1]*12,Math.round(r[2]*(r[0]==='Ремонты'?11.8:10.1)/1000)*1000])};
let budP='oct';
let MOV=[
 ['04.11','KB','in','Оплаты посредников','Бахыт · рынок «Алтын Орда»',200000],
 ['03.11','HB','out','Сырьё','ТОО «ПолимерВтор» · ПНД 10 т',3100000],
 ['03.11','KB','in','Продажи клиентам','ТОО «Талгар Агро» · З-509',800000],
 ['02.11','CS','out','Доставка и ГСМ','АЗС · ГАЗель 777 ABK 02',38000],
 ['02.11','CS','out','Ремонты','Уплотнения для ТПА-2',18000],
 ['01.11','HB','out','Электроэнергия','АлматыЭнергоСбыт · октябрь',912000],
 ['31.10','KB','in','Продажи клиентам','ТОО «FreshLine» · З-505',2104000],
 ['30.10','HB','in','Оплаты посредников','ТОО «АгроТара Шымкент»',1000000],
 ['30.10','CS','out','Ремонты','ТЭН для ТПА-1',35000],
 ['29.10','KB','in','Оплаты посредников','Ольга · Талгарский рынок',520000],
 ['25.10','HB','out','Зарплата','Зарплата за октябрь, 12 человек',3300000]
];
let movF='all';
const budRow=(r,isOut)=>{const over=isOut?r[2]>r[1]:r[2]<r[1]*0.9;const p=pct(r[2],r[1]);return `<tr><td>${esc(r[0])}</td><td class="r">${tg(r[1])}</td><td class="r">${tg(r[2])}</td><td class="r ${isOut&&r[2]>r[1]?'bad':''}">${r[2]-r[1]>0?'+':''}${fmt(r[2]-r[1])}</td><td>${bar(p,isOut?(r[2]>r[1]?'r':'g'):(over&&budP!=='nov'?'w':'g'))}</td><td>${isOut&&r[2]>r[1]?tag('перерасход','r'):''}</td></tr>`};
SC.money=()=>{const B=BUD[budP];const si=B.in.reduce((a,r)=>a+r[2],0),so=B.out.reduce((a,r)=>a+r[2],0),pi=B.in.reduce((a,r)=>a+r[1],0),po=B.out.reduce((a,r)=>a+r[1],0);
 const M=MOV.filter(m=>movF==='all'||m[2]===movF);
 return `<div class="hd"><div><h2>Деньги и бюджет</h2><p>Все поступления и платежи — по счетам Kaspi, Halyk и кассе, с привязкой к статье и контрагенту. Бюджет на месяц и год, план-факт с подсветкой перерасхода.</p></div><div class="btns"><button class="bt" onclick="xlsBud()">Excel</button><button class="bt" onclick="artM()">+ Статья</button><button class="bt p" onclick="movM()">+ Операция</button></div></div>
 <div class="tape t4">${ACCS.map(a=>`<div><small>${esc(a.n)}</small><b>${tg(a.b)}</b><span>остаток на ${TODAY}, ${NOW}</span></div>`).join('')}<div><small>Всего денег</small><b>${tg(moneyNow())}</b><span>прогноз и разрывы — в <a class="lnk" onclick="go('cal')">календаре</a></span></div></div>
 <div class="pan"><div class="hd" style="margin:0 0 8px"><div><h3>Бюджет: план-факт по статьям</h3></div><div class="seg">${Object.keys(BUD).map(k=>`<a class="${k===budP?'on':''}" onclick="budP='${k}';render()">${BUD[k].n}</a>`).join('')}</div></div>
  <div class="tw"><table class="t sm"><thead><tr><th>Статья</th><th class="r">План</th><th class="r">Факт</th><th class="r">Отклонение</th><th style="width:18%"></th><th></th></tr></thead><tbody>
  <tr class="total"><td colspan="6">Поступления</td></tr>${B.in.map(r=>budRow(r,false)).join('')}
  <tr class="total"><td colspan="6">Расходы</td></tr>${B.out.map(r=>budRow(r,true)).join('')}
  <tr class="total"><td>Итог: поступления − расходы</td><td class="r">${tg(pi-po)}</td><td class="r">${tg(si-so)}</td><td colspan="3"></td></tr></tbody></table></div>
  ${budP==='oct'?`<div class="warnb">Перерасход в октябре: сырьё +300 000 ₸, электроэнергия +80 000 ₸, ремонты +210 000 ₸ (пресс-форма К-10), прочее +50 000 ₸. Ремонты подтягиваются из раздела <a class="lnk" onclick="go('repair')">«Ремонты и ТО»</a> автоматически.</div>`:''}</div>
 <div class="g21"><div class="pan"><div class="hd" style="margin:0 0 8px"><div><h3>Операции</h3></div><div class="seg">${[['all','Все'],['in','Поступления'],['out','Платежи']].map(x=>`<a class="${x[0]===movF?'on':''}" onclick="movF='${x[0]}';render()">${x[1]}</a>`).join('')}</div></div>
  <div class="tw"><table class="t sm"><thead><tr><th>Дата</th><th>Счёт</th><th>Статья</th><th>Контрагент</th><th class="r">Сумма</th></tr></thead><tbody>${M.map(m=>`<tr><td class="mono">${m[0]}</td><td>${esc(ACN(m[1]))}</td><td>${esc(m[3])}</td><td>${esc(m[4])}</td><td class="r"><b class="${m[2]==='in'?'ok':'bad'}">${m[2]==='in'?'+':'−'}${tg(m[5])}</b></td></tr>`).join('')}</tbody></table></div></div>
 <div class="pan"><h3>Статьи</h3><p class="mini">Справочник ведёт владелец: добавьте свою статью — она появится в бюджете, операциях и отчётах.</p><div class="kv"><span>Поступления</span><b></b></div><div class="chipr">${ART_IN.map(a=>`<a>${esc(a)}</a>`).join('')}</div><div class="kv"><span>Расходы</span><b></b></div><div class="chipr">${ART_OUT.map(a=>`<a>${esc(a)}</a>`).join('')}</div></div></div>`};
function movM(){openM('Новая операция','Поступление или платёж — сразу меняет остаток счёта и факт бюджета',`<div class="form"><label>Тип<select id="mt2"><option value="in">Поступление</option><option value="out" selected>Платёж</option></select></label><label>Счёт<select id="ma">${ACCS.map(a=>`<option value="${a.id}">${esc(a.n)}</option>`).join('')}</select></label><label>Статья<select id="mr">${ART_IN.concat(ART_OUT).map(a=>`<option ${a==='Доставка и ГСМ'?'selected':''}>${esc(a)}</option>`).join('')}</select></label><label>Контрагент<input id="mc" value="ИП Жунусов · доставка в Есик"></label><label>Сумма, ₸<input id="ms2" value="45000"></label></div><div class="btns l"><button class="bt p" onclick="saveMov()">Сохранить</button></div>`)}
function saveMov(){const t=document.getElementById('mt2').value,a=document.getElementById('ma').value,r=document.getElementById('mr').value,c=document.getElementById('mc').value,s=+document.getElementById('ms2').value||0;if(!s){toast('Укажите сумму.');return}
 MOV.unshift([TODAY.slice(0,5),a,t,r,c,s]);const A=ACCS.find(x=>x.id===a);A.b+=t==='in'?s:-s;const row=BUD.nov[t==='in'?'in':'out'].find(x=>x[0]===r);if(row)row[2]+=s;closeM();movF='all';render();toast(`Операция ${t==='in'?'+':'−'}${tg(s)} проведена: остаток «${esc(A.n)}» и факт бюджета ноября по статье «${esc(r)}» обновлены.`)}
function artM(){openM('Новая статья','',`<div class="form"><label>Тип<select id="at"><option value="out">Расход</option><option value="in">Поступление</option></select></label><label>Название<input id="an" value="Упаковка и стрейч-плёнка"></label></div><div class="btns l"><button class="bt p" onclick="saveArt()">Добавить</button></div>`)}
function saveArt(){const t=document.getElementById('at').value,n=document.getElementById('an').value.trim();if(!n)return;(t==='in'?ART_IN:ART_OUT).push(n);Object.values(BUD).forEach(B=>B[t].push([n,0,0]));closeM();render();toast(`Статья «${esc(n)}» добавлена в бюджет, операции и отчёты.`)}

/* платёжный календарь: [день от 04.11, тип, что, сумма] */
let CAL=[
 [1,'out','Аренда цеха · ноябрь',600000],[4,'in','ТОО «Талгар Агро» · счёт З-514',0,'З-514'],[6,'out','Зарплата · аванс',1900000],[6,'in','ТОО «FreshLine» · счёт З-515',0,'З-515'],
 [8,'out','ТОО «ПолимерВтор» · сырьё 20 т',6200000],[11,'out','Электроэнергия',950000],[11,'in','ТОО «АгроТара Шымкент» · долг',1000000],[13,'in','Бахыт · долг по консигнации',500000],
 [14,'in','Продажи по плану · 3-я неделя',4000000],[21,'out','Зарплата за ноябрь',3900000],[21,'out','Налоги и взносы',1100000],[24,'in','КХ «Ягодная долина» · З-512',0,'З-512'],[24,'in','Продажи по плану · конец месяца',3000000],
 [31,'out','Аренда цеха · декабрь',600000],[36,'out','Зарплата · аванс',1900000],[36,'in','Продажи по плану · начало декабря',4000000],[38,'out','ТОО «ПрессФорм Сервис» · ремонт ПФ-Я50',368000],
 [41,'out','Сырьё на сезон · 21 т',6500000],[46,'in','Продажи по плану · середина декабря',3500000],[51,'out','Зарплата + налоги за декабрь',5000000],[55,'out','Премии к Новому году',1200000],
 [62,'in','Продажи по плану · январь',4500000],[62,'out','Аренда цеха · январь',600000],[67,'out','Зарплата · аванс',1900000],[72,'in','Оплаты посредников · январь',2000000],[82,'out','Зарплата + налоги за январь',4200000],[86,'in','Продажи по плану · конец января',4000000]
];
const calSum=e=>e[4]?Math.round(oSum(OR(e[4]))-OR(e[4]).paid):e[3];
const calRows=()=>{let b=moneyNow();return CAL.slice().sort((x,y)=>x[0]-y[0]).map(e=>{const s=calSum(e);b+=e[1]==='in'?s:-s;return {e,s,b}})};
const balAt=n=>{const R=calRows().filter(r=>r.e[0]<=n);return R.length?R[R.length-1].b:moneyNow()};
SC.cal=()=>{const R=calRows();const neg=R.find(r=>r.b<0);const minR=R.reduce((m,r)=>r.b<m.b?r:m,R[0]);
 return `<div class="hd"><div><h2>Платёжный календарь</h2><p>Ожидаемые поступления (счета клиентов, долги посредников, план продаж) и плановые платежи по датам. Система считает остаток денег на каждый день и заранее предупреждает о кассовом разрыве.</p></div><div class="btns"><button class="bt" onclick="xlsCal()">Excel</button><button class="bt p" onclick="calM()">+ Плановый платёж</button></div></div>
 <div class="tape t4"><div><small>Сейчас</small><b>${tg(moneyNow())}</b><span>Kaspi + Halyk + касса</span></div>${[30,60,90].map(n=>{const v=balAt(n);return `<div><small>Через ${n} дней · ${dOf(n)}</small><b class="${v<0?'bad':''}">${tg(v)}</b><span>прогноз остатка</span></div>`}).join('')}</div>
 ${neg?`<div class="warnb"><b>Кассовый разрыв ${dOf(neg.e[0])}:</b> после «${esc(neg.e[2])}» остаток уйдёт в ${tg(neg.b)}. Минимум — ${tg(minR.b)} на ${dOf(minR.e[0])}. Варианты: перенести закуп сырья ${dOf(41)} на январь, получить долги посредников раньше или разбить премии.</div>`:'<div class="pan"><b class="ok">Кассовых разрывов на 90 дней не видно.</b></div>'}
 <div class="pan"><div class="tw"><table class="t sm"><thead><tr><th>Дата</th><th>Что</th><th class="r">Поступление</th><th class="r">Платёж</th><th class="r">Остаток после</th></tr></thead><tbody>${R.map(r=>`<tr class="${r.b<0?'off':''}"><td class="mono">${dOf(r.e[0])}</td><td>${esc(r.e[2])}${r.e[4]?' '+tag('из заказа','b'):''}${/по плану/.test(r.e[2])?' '+tag('план','i'):''}</td><td class="r ok">${r.e[1]==='in'?tg(r.s):''}</td><td class="r">${r.e[1]==='out'?'−'+tg(r.s):''}</td><td class="r"><b class="${r.b<0?'bad':''}">${tg(r.b)}</b></td></tr>`).join('')}</tbody></table></div></div>`};
function calM(){openM('Плановый платёж','Попадёт в календарь и прогноз остатка',`<div class="form"><label>Через, дней<input id="cd" value="20"></label><label>Тип<select id="ct"><option value="out">Платёж</option><option value="in">Поступление</option></select></label><label>Что<input id="cn" value="Новая пресс-форма Я-40 · аванс 30%"></label><label>Сумма, ₸<input id="cs" value="900000"></label></div><div class="btns l"><button class="bt p" onclick="saveCal()">Добавить</button></div>`)}
function saveCal(){const d=+document.getElementById('cd').value||0,t=document.getElementById('ct').value,n=document.getElementById('cn').value,s=+document.getElementById('cs').value||0;if(!s)return;CAL.push([d,t,n,s]);closeM();render();toast(`«${esc(n)}» на ${dOf(d)} добавлено. Прогноз остатка пересчитан.`)}

/* ДДС и прибыль за октябрь */
const PNL=[['Выручка (отгружено клиентам и посредникам)',31200000,'in'],['Сырьё в проданных ящиках',-14300000],['Зарплата цеха (операторы, мастер)',-4300000],['=Валовая прибыль'],['Зарплата офиса и склада',-900000],['Аренда цеха',-600000],['Электроэнергия',-980000],['Ремонты станков и пресс-форм',-610000],['Доставка и ГСМ',-420000],['Прочее',-350000],['=Прибыль до налогов'],['Налоги',-890000],['=Чистая прибыль']];
const pnlRows=()=>{let acc=0,sub=0;return PNL.map(r=>{if(r[0][0]==='='){return [r[0].slice(1),acc,true]}acc+=r[1];return [r[0],r[1],false]})};
SC.pnl=()=>{const ins=BUD.oct.in.reduce((a,r)=>a+r[2],0),outs=BUD.oct.out.reduce((a,r)=>a+r[2],0),start=moneyNow()-(ins-outs);
 return `<div class="hd"><div><h2>ДДС и прибыль</h2><p>Движение денег по статьям и упрощённый отчёт о прибылях и убытках за период. Себестоимость — по сырью и сменам из цеха, расходы — из операций. Выгрузка в Excel одной кнопкой.</p></div><div class="btns"><div class="seg"><a class="on">Октябрь</a><a onclick="toast('Период: любой месяц, квартал или год — в демо показан октябрь.')">Квартал</a><a onclick="toast('Период: любой месяц, квартал или год — в демо показан октябрь.')">Год</a></div><button class="bt" onclick="xlsDDS()">ДДС в Excel</button><button class="bt p" onclick="xlsPnl()">Прибыль в Excel</button></div></div>
 <div class="g2"><div class="pan"><h3>Движение денег (ДДС) · октябрь</h3><div class="kv"><span>Остаток на 01.10</span><b>${tg(start)}</b></div>
  <div class="kv"><span><b>Поступления</b></span><b class="ok">+${tg(ins)}</b></div>${BUD.oct.in.map(r=>`<div class="kv"><span>&nbsp;&nbsp;${esc(r[0])}</span><b>${tg(r[2])}</b></div>`).join('')}
  <div class="kv"><span><b>Платежи</b></span><b class="bad">−${tg(outs)}</b></div>${BUD.oct.out.map(r=>`<div class="kv"><span>&nbsp;&nbsp;${esc(r[0])}</span><b>${tg(r[2])}</b></div>`).join('')}
  <div class="kv tot"><span>Остаток на 31.10</span><b>${tg(moneyNow())}</b></div></div>
 <div class="pan"><h3>Прибыли и убытки · октябрь</h3>${pnlRows().map(r=>`<div class="kv ${r[2]?'tot':''}"><span>${r[2]?'<b>'+esc(r[0])+'</b>':esc(r[0])}</span><b class="${r[2]?(r[1]>0?'ok':'bad'):''}">${tg(r[1])}</b></div>`).join('')}
  <p class="mini">Рентабельность по чистой прибыли — ${pct(pnlRows().slice(-1)[0][1],31200000)}%. Ремонты подтягиваются из раздела «Ремонты и ТО», сырьё — по весу каждого ящика.</p></div></div>`};
const xlsBud=()=>{const B=BUD[budP];xls('Бюджет_'+budP,['Статья','Тип','План','Факт','Отклонение'],B.in.map(r=>[r[0],'поступление',r[1],r[2],r[2]-r[1]]).concat(B.out.map(r=>[r[0],'расход',r[1],r[2],r[2]-r[1]])),'Бюджет: '+B.n)};
const xlsCal=()=>xls('Платёжный_календарь',['Дата','Что','Поступление','Платёж','Остаток'],calRows().map(r=>[dOf(r.e[0]),r.e[2],r.e[1]==='in'?r.s:'',r.e[1]==='out'?r.s:'',r.b]));
const xlsDDS=()=>xls('ДДС_октябрь',['Статья','Тип','Сумма'],BUD.oct.in.map(r=>[r[0],'поступление',r[2]]).concat(BUD.oct.out.map(r=>[r[0],'платёж',r[2]])));
const xlsPnl=()=>xls('Прибыль_октябрь',['Строка','Сумма'],pnlRows().map(r=>[r[0],r[1]]));

/* ===== Р13 · Ремонт станков и пресс-форм ===== */
let EQ=[
 {id:'ТПА-1',k:'m',inv:'ОС-0101',model:'Haitian MA1600 · термопластавтомат',hrs:11460,every:500,last:11000,st:'ok'},
 {id:'ТПА-2',k:'m',inv:'ОС-0102',model:'Haitian MA1200 · термопластавтомат',hrs:9820,every:500,last:9500,st:'warn'},
 {id:'ТПА-3',k:'m',inv:'ОС-0103',model:'Borche BS1300 · термопластавтомат',hrs:7340,every:500,last:7000,st:'ok',date:'15.11'},
 {id:'ТПА-4',k:'m',inv:'ОС-0104',model:'Haitian MA2500 · термопластавтомат',hrs:12900,every:500,last:12600,st:'idle'},
 {id:'ПФ-Я60',k:'f',inv:'ПФ-0201',model:'Форма ящика 600×400×110 · 1 гнездо',mach:'ТПА-1',t:'Я-60',cyc:412000,res:500000,every:50000,last:365000,st:'ok'},
 {id:'ПФ-Я62',k:'f',inv:'ПФ-0202',model:'Форма ящика 600×400×200 · 1 гнездо',mach:'ТПА-3',t:'Я-62',cyc:188000,res:500000,every:50000,last:150000,st:'ok'},
 {id:'ПФ-Я50',k:'f',inv:'ПФ-0203',model:'Форма ящика 500×300×160 · 1 гнездо',mach:'ТПА-4',t:'Я-50',cyc:296000,res:400000,every:50000,last:250000,st:'rep'},
 {id:'ПФ-К10',k:'f',inv:'ПФ-0204',model:'Форма корзинки 1 кг · 4 гнезда',mach:'ТПА-2',t:'К-10',cyc:1240000,res:2000000,every:100000,last:1200000,st:'ok'},
 {id:'ПФ-К05',k:'f',inv:'ПФ-0205',model:'Форма корзинки 0,5 кг · 4 гнезда',mach:'ТПА-2',t:'К-05',cyc:640000,res:2000000,every:100000,last:600000,st:'ok'}
];
const EQf=id=>EQ.find(e=>e.id===id)||EQ[0];
const EQST={ok:['работает','g'],warn:['работает · замечание','w'],rep:['в ремонте','r'],idle:['стоит','r']};
const toLeft=e=>e.k==='m'?e.last+e.every-e.hrs:e.last+e.every-e.cyc;
/* история за 2026: ремонтов, ₸, часов простоя */
let EQH={'ТПА-1':[4,160000,19],'ТПА-2':[6,240000,31],'ТПА-3':[2,70000,8],'ТПА-4':[5,310000,44],'ПФ-Я60':[1,40000,6],'ПФ-Я62':[1,30000,4],'ПФ-Я50':[3,520000,96],'ПФ-К10':[3,150000,22],'ПФ-К05':[0,0,0]};
const RSTG=[['new','Принято'],['work','В работе'],['part','Ждём запчасть'],['done','Готово']];
let REP=[
 {id:'Р-031',eq:'ПФ-Я50',what:'Износ толкателей, задиры на знаке — ящик не выталкивается',who:'ТОО «ПрессФорм Сервис» · подрядчик',stg:'part',from:'Сергей · мастер',d:'02.11',stop:true,down:30,parts:[['Толкатели Ø10, 6 шт',48000],['Работа подрядчика: шлифовка знака',320000]]},
 {id:'Р-032',eq:'ТПА-2',what:'Подтекает гидравлика у узла смыкания',who:'Сергей Мельник · свой мастер',stg:'work',from:'Ерке · оператор',d:'03.11',stop:false,down:0,parts:[['Комплект уплотнений',18000]]},
 {id:'Р-033',eq:'ПФ-К10',what:'Облой на 2-м гнезде, нужна проверка разъёма',who:'—',stg:'new',from:'Ерке · оператор',d:'04.11',stop:false,down:0,parts:[]},
 {id:'Р-030',eq:'ТПА-1',what:'Не греет зона 3 — замена ТЭНа',who:'Сергей Мельник · свой мастер',stg:'done',from:'Арман · оператор',d:'30.10',stop:true,down:3,parts:[['ТЭН хомутовый 1,2 кВт',35000]]},
 {id:'Р-029',eq:'ПФ-К10',what:'Облой по разъёму — полировка плоскости',who:'ТОО «ПрессФорм Сервис» · подрядчик',stg:'done',from:'Сергей · мастер',d:'21.10',stop:true,down:14,parts:[['Полировка и доводка',60000]]}
];
const RP=id=>REP.find(r=>r.id===id)||REP[0];
const rSum=r=>r.parts.reduce((a,p)=>a+p[1],0);
const RSN=k=>(RSTG.find(s=>s[0]===k)||['',''])[1];
SC.equip=()=>{const M=EQ.filter(e=>e.k==='m'),F=EQ.filter(e=>e.k==='f');const rat=Object.entries(EQH).sort((a,b)=>b[1][1]-a[1][1]);
 return `<div class="hd"><div><h2>Станки и пресс-формы</h2><p>Карточка на каждую единицу: инвентарный номер, модель, к какому станку и изделию относится форма, ресурс и наработка. Наработка растёт сама — от смен операторов.</p></div><div class="btns"><button class="bt" onclick="xlsEq()">Excel</button><button class="bt p" onclick="toast('Новое оборудование: инвентарный номер, модель, ресурс, интервал ТО — и оно в плане ТО.')">+ Оборудование</button></div></div>
 <div class="tape t4"><div><small>Станков</small><b>${M.length}</b><span>в работе ${M.filter(e=>e.st==='ok'||e.st==='warn').length}</span></div><div><small>Пресс-форм</small><b>${F.length}</b><span>в ремонте ${F.filter(e=>e.st==='rep').length}</span></div><div><small>Открытых ремонтов</small><b>${REP.filter(r=>r.stg!=='done').length}</b><span><a class="lnk" onclick="go('repair')">к ремонтам</a></span></div><div><small>Ремонты за 2026</small><b>${tg(Object.values(EQH).reduce((a,h)=>a+h[1],0))}</b><span>статья «Ремонты» в бюджете</span></div></div>
 <div class="pan"><h3>Станки</h3><div class="tw"><table class="t sm"><thead><tr><th>Станок</th><th>Инв. №</th><th>Модель</th><th class="r">Моточасы</th><th class="r">До ТО</th><th>Статус</th></tr></thead><tbody>${M.map(e=>`<tr onclick="openEq('${e.id}')"><td class="mono"><b>${e.id}</b></td><td class="mono">${e.inv}</td><td>${esc(e.model)}</td><td class="r">${fmt(e.hrs)}</td><td class="r ${toLeft(e)<60?'bad':''}">${e.date?'по дате '+e.date:fmt(toLeft(e))+' ч'}</td><td>${tag(EQST[e.st][0],EQST[e.st][1])}</td></tr>`).join('')}</tbody></table></div></div>
 <div class="pan"><h3>Пресс-формы</h3><div class="tw"><table class="t sm"><thead><tr><th>Форма</th><th>Инв. №</th><th>Изделие</th><th>Станок</th><th class="r">Циклов</th><th style="width:15%">Ресурс</th><th class="r">До ТО</th><th>Статус</th></tr></thead><tbody>${F.map(e=>`<tr onclick="openEq('${e.id}')"><td class="mono"><b>${e.id}</b></td><td class="mono">${e.inv}</td><td>${e.t} · ${esc(TY(e.t).n)}</td><td class="mono">${e.mach}</td><td class="r">${fmt(e.cyc)}</td><td>${bar(pct(e.cyc,e.res),pct(e.cyc,e.res)>80?'w':'g')}<span class="sub">${pct(e.cyc,e.res)}% из ${fmt(e.res)}</span></td><td class="r ${toLeft(e)<5000?'bad':''}">${fmt(toLeft(e))}</td><td>${tag(EQST[e.st][0],EQST[e.st][1])}</td></tr>`).join('')}</tbody></table></div></div>
 <div class="pan"><h3>Проблемное оборудование · 2026</h3><p class="mini">Рейтинг по стоимости ремонтов и часам простоя — видно, что дешевле: чинить дальше или заказать новую форму.</p><div class="tw"><table class="t sm"><thead><tr><th>#</th><th>Оборудование</th><th class="r">Ремонтов</th><th class="r">Стоимость</th><th class="r">Простой, ч</th><th style="width:22%"></th></tr></thead><tbody>${rat.map(([id,h],i)=>`<tr onclick="openEq('${id}')"><td>${i+1}</td><td class="mono"><b>${id}</b> <span class="sub">${esc(EQf(id).model)}</span></td><td class="r">${h[0]}</td><td class="r">${tg(h[1])}</td><td class="r ${h[2]>40?'bad':''}">${h[2]}</td><td>${bar(pct(h[1],rat[0][1][1]),i<2?'r':'g')}</td></tr>`).join('')}</tbody></table></div></div>`};
function openEq(id){const e=EQf(id),h=EQH[id]||[0,0,0],R=REP.filter(r=>r.eq===id);openM(esc(e.id)+' · '+esc(e.inv),esc(e.model)+(e.mach?' · стоит на '+e.mach+', изделие '+e.t:''),`<div class="tape t4"><div><small>Статус</small><b>${EQST[e.st][0]}</b></div><div><small>${e.k==='m'?'Моточасы':'Циклов'}</small><b>${fmt(e.k==='m'?e.hrs:e.cyc)}</b></div><div><small>До ТО</small><b>${e.date?e.date:fmt(toLeft(e))+(e.k==='m'?' ч':' цикл.')}</b></div><div><small>Ремонты за 2026</small><b>${h[0]} · ${tg(h[1])}</b></div></div>
 <div class="pan"><h3>Ремонты</h3>${R.length?R.map(r=>`<div class="kv"><span><code>${r.d}</code> ${r.id} · ${esc(r.what)}</span><b>${RSN(r.stg)} · ${tg(rSum(r))}</b></div>`).join(''):'<p class="mini">В этом году открытых ремонтов нет.</p>'}<div class="kv"><span>Простой за 2026</span><b>${h[2]} ч</b></div></div>
 <div class="btns l"><button class="bt p" onclick="closeM();repM('${id}')">Заявка на ремонт</button><button class="bt" onclick="closeM();go('repair')">План ТО</button></div>`)}
SC.repair=()=>{const TO=EQ.map(e=>({e,l:toLeft(e)})).sort((a,b)=>(a.e.date?0:a.l/(a.e.every))-(b.e.date?0:b.l/(b.e.every)));
 return `<div class="hd"><div><h2>Ремонты и плановое ТО</h2><p>Заявку создаёт оператор или мастер с телефона: что сломалось, фото, стоит ли станок. Ремонт проходит этапы, запчасти и работа считаются — расход сам попадает в статью «Ремонты» бюджета.</p></div><div class="btns"><button class="bt" onclick="xlsRep()">Excel</button><button class="bt p" onclick="repM()">+ Заявка на ремонт</button></div></div>
 <div class="kanban" style="grid-template-columns:repeat(4,minmax(200px,1fr))">${RSTG.map(([k,n])=>{const x=REP.filter(r=>r.stg===k);return `<div class="kcol" ondragover="event.preventDefault()" ondrop="dropR(event,'${k}')"><div class="kh"><b>${n}</b><span>${x.length}</span></div>${x.map(r=>`<div class="kc" draggable="true" ondragstart="event.dataTransfer.setData('r','${r.id}')" onclick="openRep('${r.id}')"><code>${r.id} · ${r.d}</code><b>${esc(r.eq)} · ${esc(r.what)}</b><span>${esc(r.who)}</span><span>${r.stop?'<b class="bad">станок стоит</b> · ':''}${rSum(r)?tg(rSum(r)):'смета не составлена'}</span></div>`).join('')}</div>`}).join('')}</div>
 <div class="g21"><div class="pan"><h3>Плановое ТО</h3><p class="mini">Интервалы: станки — каждые 500 моточасов или по дате, пресс-формы — по числу циклов. Мастер получает напоминание заранее: за 50 часов или 5 000 циклов.</p><div class="tw"><table class="t sm"><thead><tr><th>Оборудование</th><th>Интервал</th><th class="r">Осталось</th><th>Когда</th><th></th></tr></thead><tbody>${TO.map(({e,l})=>{const soon=e.date||(e.k==='m'?l<60:l<5000);return `<tr><td class="mono"><b>${e.id}</b></td><td>${e.k==='m'?(e.date?'по дате':'каждые '+e.every+' ч'):'каждые '+fmt(e.every)+' циклов'}</td><td class="r ${soon?'bad':''}">${e.date?'—':fmt(l)+(e.k==='m'?' ч':'')}</td><td>${e.date?e.date:soon?tag('скоро','w'):'по графику'}</td><td>${e.st==='rep'?tag('в ремонте','r'):`<a class="lnk" onclick="doTO('${e.id}')">ТО выполнено</a>`}</td></tr>`}).join('')}</tbody></table></div></div>
 <div class="pan"><h3>Ремонты в деньгах</h3><div class="kv"><span>Открытые ремонты, смета</span><b>${tg(REP.filter(r=>r.stg!=='done').reduce((a,r)=>a+rSum(r),0))}</b></div><div class="kv"><span>Закрыто в октябре</span><b>${tg(95000)}</b></div><div class="kv"><span>Бюджет «Ремонты», ноябрь</span><b>${tg(BUD.nov.out.find(r=>r[0]==='Ремонты')[1])}</b></div><div class="kv"><span>Факт ноября</span><b>${tg(BUD.nov.out.find(r=>r[0]==='Ремонты')[2])}</b></div><p class="mini">Закрыли ремонт — сумма уходит в операции и факт бюджета. <a class="lnk" onclick="go('money')">Открыть бюджет</a></p>
  <div class="kv"><span>Простой из-за ремонтов сейчас</span><b class="bad">${REP.filter(r=>r.stg!=='done'&&r.stop).map(r=>EQf(r.eq).mach||r.eq).join(', ')||'нет'}</b></div><p class="mini">Простой связан с производством: ТПА-4 в плане цеха помечен «стоит · ждёт пресс-форму Я-50».</p></div></div>`};
function dropR(e,k){const r=RP(e.dataTransfer.getData('r'));if(r)setRStg(r.id,k)}
function setRStg(id,k){const r=RP(id);if(r.stg===k)return;r.stg=k;let msg=`${r.id} → <b>${RSN(k)}</b>`;
 if(k==='done'){const s=rSum(r);const e=EQf(r.eq);e.st='ok';const h=EQH[r.eq]||(EQH[r.eq]=[0,0,0]);h[0]++;h[1]+=s;h[2]+=r.down;if(s){MOV.unshift([TODAY.slice(0,5),'HB','out','Ремонты',r.who.split(' · ')[0]+' · '+r.eq,s]);ACCS[1].b-=s;BUD.nov.out.find(x=>x[0]==='Ремонты')[2]+=s}
  msg+=`. ${esc(r.eq)} снова в работе${s?`, ${tg(s)} проведено платежом в статье «Ремонты»`:''}. Мастер и владелец получили уведомление.`}
 else if(k==='work'&&r.who==='—'){r.who='Сергей Мельник · свой мастер';msg+='. Назначен мастер Сергей.'}
 render();toast(msg)}
function openRep(id){const r=RP(id),si=RSTG.findIndex(s=>s[0]===r.stg);openM(r.id+' · '+esc(r.eq),esc(r.what),`<div class="chainS">${RSTG.map(([k,n],i)=>`<a class="${i<si?'ok':i===si?'cur':''}" onclick="closeM();setRStg('${r.id}','${k}')">${n}</a>`).join('')}</div>
 <div class="g2"><div class="pan"><h3>Заявка</h3><div class="kv"><span>Создал</span><b>${esc(r.from)} · ${r.d}</b></div><div class="kv"><span>Исполнитель</span><b>${esc(r.who)}</b></div><div class="kv"><span>Станок стоит</span><b class="${r.stop?'bad':''}">${r.stop?'да · простой '+r.down+' ч':'нет'}</b></div><div class="phph">${G('<rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="12" cy="13.5" r="3.5"/><path d="M8 7l2-3h4l2 3"/>')}<span>Фото с телефона оператора</span></div></div>
 <div class="pan"><h3>Запчасти и работа</h3>${r.parts.map(p=>`<div class="kv"><span>${esc(p[0])}</span><b>${tg(p[1])}</b></div>`).join('')||'<p class="mini">Мастер ещё не составил смету.</p>'}<div class="kv tot"><span>Итого</span><b>${tg(rSum(r))}</b></div><a class="lnk" onclick="RP('${r.id}').parts.push(['Подшипник 6205',6500]);openRep('${r.id}')">+ запчасть</a></div></div>
 <div class="btns l">${si<3?`<button class="bt p" onclick="closeM();setRStg('${r.id}','${RSTG[si+1][0]}')">→ ${RSTG[si+1][1]}</button>`:''}<button class="bt" onclick="closeM();openEq('${r.eq}')">Карточка оборудования</button></div>`)}
function repM(eq){const phone=role==='Оператор';openM('Заявка на ремонт',phone?'С телефона оператора · уйдёт мастеру Сергею':'Уйдёт мастеру, простой отметится в производстве',`<div class="form"><label>Оборудование<select id="re">${EQ.map(e=>`<option ${e.id===(eq||'ТПА-2')?'selected':''}>${e.id}</option>`).join('')}</select></label><label>Что случилось<input id="rw" value="Сильный стук при смыкании, сработала защита"></label><label class="cbx"><input type="checkbox" id="rs" checked> Станок стоит</label></div><div class="phph">${G('<rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="12" cy="13.5" r="3.5"/><path d="M8 7l2-3h4l2 3"/>')}<span>Нажмите, чтобы сделать фото (в демо — пример)</span></div><div class="btns l"><button class="bt p" onclick="saveRep()">Отправить заявку</button></div>`)}
function saveRep(){const eq=document.getElementById('re').value,w=document.getElementById('rw').value,st=document.getElementById('rs').checked;const id='Р-0'+(34+REP.length-5);REP.unshift({id,eq,what:w,who:'—',stg:'new',from:role==='Оператор'?'Ерке · оператор':esc(ROLES[role].n),d:TODAY.slice(0,5),stop:st,down:0,parts:[]});if(st){EQf(eq).st=EQf(eq).k==='m'?'idle':'rep'}closeM();render();toast(`Заявка ${id} на ${esc(eq)} отправлена мастеру Сергею${st?'. Простой отмечен в производстве — владелец получил уведомление':''}.`)}
function doTO(id){const e=EQf(id);if(e.k==='m'){e.last=e.hrs;if(e.date)e.date='15.12'}else e.last=e.cyc;render();toast(`ТО ${esc(id)} отмечено выполненным, следующее — через ${e.k==='m'?e.every+' моточасов':fmt(e.every)+' циклов'}.`)}
const xlsEq=()=>xls('Оборудование',['Оборудование','Инв. №','Модель','Станок','Наработка','До ТО','Статус','Ремонтов 2026','Стоимость 2026','Простой, ч'],EQ.map(e=>[e.id,e.inv,e.model,e.mach||'',e.k==='m'?e.hrs:e.cyc,toLeft(e),EQST[e.st][0],(EQH[e.id]||[0])[0],(EQH[e.id]||[0,0])[1],(EQH[e.id]||[0,0,0])[2]]));
const xlsRep=()=>xls('Ремонты',['№','Дата','Оборудование','Что','Исполнитель','Этап','Стоимость','Простой, ч'],REP.map(r=>[r.id,r.d,r.eq,r.what,r.who,RSN(r.stg),rSum(r),r.down]));

/* ===== Зарплата (в финансах) ===== */
/* [id, тип, оклад, шт, ставка ₸/шт, премия, аванс, питание, прочие удержания(+)/доплаты(−), выплачено] за октябрь */
let PAYP='Октябрь 2026';
let PAY=[
 ['SM','оклад',380000,0,0,40000,150000,18000,0,252000],
 ['AS','оклад + % продаж',250000,0,0,95000,100000,15000,0,230000],
 ['NB','оклад',230000,0,0,15000,90000,16000,0,139000],
 ['GA','оклад',260000,0,0,0,100000,0,0,160000],
 ['EK','сдельно',0,118600,1.4,10000,70000,21000,0,85040],
 ['AB','сдельно',0,26400,9,15000,70000,19000,5000,0],
 ['MZ','сдельно',0,21700,9.5,0,70000,17000,0,80000],
 ['RK','сдельно',0,25900,9,12000,70000,22000,0,153100],
 ['TS','сдельно',0,141200,1.4,0,70000,20000,0,107680],
 ['DO','сдельно',0,20800,9.5,0,70000,18000,12000,60000],
 ['VP','оклад',200000,0,0,0,80000,14000,0,106000]
];
const pAcc=p=>p[2]+Math.round(p[3]*p[4])+p[5];
const pNet=p=>pAcc(p)-p[6]-p[7]-p[8];
const pDebt=p=>pNet(p)-p[9];
SC.salary=()=>{const acc=PAY.reduce((a,p)=>a+pAcc(p),0),adv=PAY.reduce((a,p)=>a+p[6],0),food=PAY.reduce((a,p)=>a+p[7],0),debt=PAY.reduce((a,p)=>a+Math.max(0,pDebt(p)),0);
 return `<div class="hd"><div><h2>Зарплата</h2><p>Начисление по каждому сотруднику: оклад или сдельно по выпуску смен (данные операторов из цеха), премии. Минус аванс, питание и прочие удержания — к выплате. Выплатили — расход сам падает в статью «Зарплата».</p></div><div class="btns"><div class="seg"><a class="on">${PAYP}</a><a onclick="toast('Ноябрь откроется 01.12 — выпуск смен подтянется сам.')">Ноябрь</a></div><button class="bt" onclick="xlsPay()">Ведомость в Excel</button><button class="bt p" onclick="payAll()">Выплатить остатки</button></div></div>
 <div class="tape t4"><div><small>Начислено</small><b>${tg(acc)}</b><span>${PAY.length} сотрудников</span></div><div><small>Авансы</small><b>${tg(adv)}</b><span>выдано 10.10</span></div><div><small>Питание</small><b>${tg(food)}</b><span>удержано из зарплаты</span></div><div><small>Долг по зарплате</small><b class="${debt?'bad':''}">${tg(debt)}</b><span>${PAY.filter(p=>pDebt(p)>0).length} чел. не выплачено полностью</span></div></div>
 <div class="pan"><h3>Ведомость · ${PAYP}</h3><div class="tw"><table class="t sm"><thead><tr><th>Сотрудник</th><th>Система</th><th class="r">Оклад / сдельно</th><th class="r">Премия</th><th class="r">Начислено</th><th class="r">Аванс</th><th class="r">Питание</th><th class="r">Прочее</th><th class="r">К выплате</th><th class="r">Выплачено</th><th class="r">Долг</th><th></th></tr></thead><tbody>${PAY.map((p,i)=>`<tr onclick="slip(${i})"><td><b>${esc(SF(p[0]).n)}</b><span class="sub">${esc(SF(p[0]).pos)}</span></td><td>${p[1]}${p[3]?`<span class="sub">${fmt(p[3])} шт × ${String(p[4]).replace('.',',')} ₸</span>`:''}</td><td class="r">${tg(p[2]+Math.round(p[3]*p[4]))}</td><td class="r">${p[5]?tg(p[5]):'—'}</td><td class="r"><b>${tg(pAcc(p))}</b></td><td class="r">${tg(p[6])}</td><td class="r">${p[7]?tg(p[7]):'—'}</td><td class="r">${p[8]?tg(p[8]):'—'}</td><td class="r">${tg(pNet(p))}</td><td class="r">${tg(p[9])}</td><td class="r"><b class="${pDebt(p)>0?'bad':'ok'}">${pDebt(p)>0?tg(pDebt(p)):'0'}</b></td><td>${pDebt(p)>0?`<a class="lnk" onclick="event.stopPropagation();payOne(${i})">выплатить</a>`:tag('выплачено','g')}</td></tr>`).join('')}
 <tr class="total"><td colspan="4">Итого</td><td class="r">${tg(acc)}</td><td class="r">${tg(adv)}</td><td class="r">${tg(food)}</td><td class="r">${tg(PAY.reduce((a,p)=>a+p[8],0))}</td><td class="r">${tg(PAY.reduce((a,p)=>a+pNet(p),0))}</td><td class="r">${tg(PAY.reduce((a,p)=>a+p[9],0))}</td><td class="r">${tg(debt)}</td><td></td></tr></tbody></table></div>
 <p class="mini">Сдельно: выпуск берётся из смен оператора (Р2–Р3) по ставке за штуку своего вида. «Прочее» — неучтённые расходы и удержания: недостача, штраф, компенсация за ГСМ (со знаком минус). Нажмите на строку — расчётный листок.</p></div>`};
function slip(i){const p=PAY[i],s=SF(p[0]);openM('Расчётный листок · '+esc(s.n),esc(s.pos)+' · '+PAYP,`<div class="pan">${[['Оклад',p[2]],[p[3]?`Сдельно: ${fmt(p[3])} шт × ${String(p[4]).replace('.',',')} ₸`:'Сдельно',Math.round(p[3]*p[4])],['Премия',p[5]]].map(x=>`<div class="kv"><span>${x[0]}</span><b>${tg(x[1])}</b></div>`).join('')}<div class="kv tot"><span>Начислено</span><b>${tg(pAcc(p))}</b></div>
 ${[['Аванс 10.10',p[6]],['Питание',p[7]],['Прочие удержания',p[8]]].map(x=>`<div class="kv"><span>− ${x[0]}</span><b>${tg(x[1])}</b></div>`).join('')}<div class="kv tot"><span>К выплате</span><b>${tg(pNet(p))}</b></div><div class="kv"><span>Выплачено 25.10</span><b>${tg(p[9])}</b></div><div class="kv tot"><span>Остаток долга</span><b class="${pDebt(p)>0?'bad':'ok'}">${tg(Math.max(0,pDebt(p)))}</b></div></div>
 <div class="btns l">${pDebt(p)>0?`<button class="bt p" onclick="payOne(${i});closeM()">Выплатить ${tg(pDebt(p))}</button>`:''}<button class="bt" onclick="toast('Листок ушёл сотруднику в WhatsApp.')">Отправить в WhatsApp</button></div>`)}
function payOne(i){const p=PAY[i],d=pDebt(p);if(d<=0)return;p[9]+=d;MOV.unshift([TODAY.slice(0,5),'KB','out','Зарплата',SF(p[0]).n+' · остаток за октябрь',d]);ACCS[0].b-=d;BUD.nov.out.find(x=>x[0]==='Зарплата')[2]+=d;render();toast(`${esc(SF(p[0]).n)}: выплачено ${tg(d)}. Платёж в статье «Зарплата», долг закрыт.`)}
function payAll(){const L=PAY.map((p,i)=>i).filter(i=>pDebt(PAY[i])>0);if(!L.length){toast('Долгов по зарплате нет.');return}const s=L.reduce((a,i)=>a+pDebt(PAY[i]),0);L.forEach(i=>{const p=PAY[i];const d=pDebt(p);p[9]+=d;MOV.unshift([TODAY.slice(0,5),'KB','out','Зарплата',SF(p[0]).n+' · остаток за октябрь',d])});ACCS[0].b-=s;BUD.nov.out.find(x=>x[0]==='Зарплата')[2]+=s;render();toast(`Выплачено ${tg(s)} по ${L.length} сотрудникам. Всё в статье «Зарплата».`)}
const xlsPay=()=>xls('Ведомость_'+PAYP,['Сотрудник','Должность','Система','Оклад','Сдельно, шт','Ставка','Премия','Начислено','Аванс','Питание','Прочее','К выплате','Выплачено','Долг'],PAY.map(p=>[SF(p[0]).n,SF(p[0]).pos,p[1],p[2],p[3],p[4],p[5],pAcc(p),p[6],p[7],p[8],pNet(p),p[9],Math.max(0,pDebt(p))]));

/* ===== Электроэнергия ===== */
const TARIF=32.5;
let METERS=[['Общий (ввод)','СЭТ-4ТМ № 0817',412380,442560],['ТПА-1','Меркурий 230 № 1101',88420,95660],['ТПА-2','Меркурий 230 № 1102',61200,66480],['ТПА-3','Меркурий 230 № 1103',70110,76430],['ТПА-4','Меркурий 230 № 1104',95300,101980],['Дробилка','Меркурий 230 № 1105',12040,12940],['Свет, компрессор, офис','—',0,0]];
const mUse=m=>m[3]-m[2];
const PWM=[['Июль',24800,82000,800000],['Август',26100,88500,850000],['Сентябрь',28300,94200,880000],['Октябрь',30180,96400,900000]];
SC.power=()=>{const tot=mUse(METERS[0]),sub=METERS.slice(1,6).reduce((a,m)=>a+mUse(m),0),other=tot-sub;const out=96400;const per=tot/out;
 return `<div class="hd"><div><h2>Электроэнергия</h2><p>Показания общего счётчика и счётчиков по станкам. Расход в кВт·ч и тенге по месяцам, кВт·ч на один ящик и на смену, план-факт по бюджету. Счёт энергосбыта сразу встаёт платежом.</p></div><div class="btns"><button class="bt" onclick="xlsPow()">Excel</button><button class="bt" onclick="meterM()">+ Показания</button><button class="bt p" onclick="powBill()">Счёт энергосбыта → в платежи</button></div></div>
 <div class="tape t4"><div><small>Октябрь, кВт·ч</small><b>${fmt(tot)}</b><span>${tg(tot*TARIF)} · тариф ${String(TARIF).replace('.',',')} ₸</span></div><div><small>На 1 изделие</small><b>${per.toFixed(2).replace('.',',')} кВт·ч</b><span>${tg(per*TARIF)} в себестоимости</span></div><div><small>На смену</small><b>${fmt(tot/56)} кВт·ч</b><span>56 смен в октябре</span></div><div><small>План-факт бюджета</small><b class="bad">${tg(Math.round(tot*TARIF))}</b><span>план ${tg(900000)} · перерасход ${tg(Math.round(tot*TARIF)-900000)}</span></div></div>
 <div class="g21"><div class="pan"><h3>Показания · октябрь</h3><div class="tw"><table class="t sm"><thead><tr><th>Счётчик</th><th>Прибор</th><th class="r">На 01.10</th><th class="r">На 31.10</th><th class="r">кВт·ч</th><th class="r">₸</th><th style="width:16%">Доля</th></tr></thead><tbody>${METERS.map((m,i)=>{const u=i===6?other:mUse(m);return `<tr class="${i===0?'total':''}"><td><b>${esc(m[0])}</b></td><td class="mono">${esc(m[1])}</td><td class="r">${i===6?'—':fmt(m[2])}</td><td class="r">${i===6?'—':fmt(m[3])}</td><td class="r">${fmt(u)}</td><td class="r">${tg(u*TARIF)}</td><td>${i?bar(pct(u,tot),u/tot>0.25?'w':'b'):''}</td></tr>`}).join('')}</tbody></table></div>
  <p class="mini">«Свет, компрессор, офис» = общий − сумма по станкам и дробилке. ТПА-4 ест больше всех при меньшем выпуске — проверьте нагреватели (заявка Р-028 по защите насоса закрыта 22.10).</p></div>
 <div class="pan"><h3>По месяцам</h3><table class="t sm"><thead><tr><th>Месяц</th><th class="r">кВт·ч</th><th class="r">₸</th><th class="r">План</th><th class="r">кВт·ч/шт</th></tr></thead><tbody>${PWM.map(r=>`<tr><td>${r[0]}</td><td class="r">${fmt(r[1])}</td><td class="r ${r[1]*TARIF>r[3]?'bad':''}">${tg(r[1]*TARIF)}</td><td class="r">${tg(r[3])}</td><td class="r">${(r[1]/r[2]).toFixed(3).replace('.',',')}</td></tr>`).join('')}</tbody></table><p class="mini">Расход растёт вместе с выпуском, но на одно изделие — стабилен. Если кВт·ч на штуку выросли, а выпуск нет — станок или форма требуют ТО.</p></div></div>`};
function meterM(){openM('Показания счётчиков','Кладовщик или мастер вносит раз в месяц или по смене',`<div class="form">${METERS.slice(0,6).map((m,i)=>`<label>${esc(m[0])}<input id="mtr${i}" value="${m[3]+[1050,240,180,210,230,30][i]}"></label>`).join('')}</div><div class="btns l"><button class="bt p" onclick="saveMeter()">Сохранить</button></div>`)}
function saveMeter(){closeM();toast('Показания на 04.11 сохранены: расход за 4 дня — 1 050 кВт·ч, 0,33 кВт·ч на изделие. Отклонений нет.')}
function powBill(){const tot=mUse(METERS[0]),s=Math.round(tot*TARIF);CAL.push([10,'out','АлматыЭнергоСбыт · счёт за октябрь',s]);render();toast(`Счёт энергосбыта на ${tg(s)} поставлен в платёжный календарь на ${dOf(10)}. После оплаты — факт статьи «Электроэнергия».`)}
const xlsPow=()=>xls('Электроэнергия_октябрь',['Счётчик','Прибор','Начало','Конец','кВт·ч','₸'],METERS.slice(0,6).map(m=>[m[0],m[1],m[2],m[3],mUse(m),Math.round(mUse(m)*TARIF)]));

/* ===== Возврат брака в сырьё ===== */
let REG={wait:286,crushed:1240,back:3870};/* кг: ждёт дробления, дроблёнка на складе, возвращено на линию за октябрь */
let REGIN=[['04.11','Брак на линии','ТПА-1 · Я-60',18,0.62],['04.11','Брак на линии','ТПА-2 · К-10',60,0.065],['03.11','Бой при погрузке','З-509 · Я-62',12,0.95],['02.11','Возврат от посредника','Бахыт · Я-60, трещины',40,0.62],['01.11','Возврат от клиента','ТОО «FreshLine» · Я-60',25,0.62]];
/* октябрь по станкам: [станок, выдано первички кг, выдано дроблёнки кг, выпуск шт, вес изделия, возврат брака кг] */
const RBAL=[['ТПА-1','Я-60',15700,1110,25900,0.62,320],['ТПА-2','К-10',7950,600,121800,0.065,410],['ТПА-3','Я-62',18030,1300,19400,0.95,290],['ТПА-4','Я-50',14100,860,19300,0.71,590]];
const rb=r=>{const issued=r[2]+r[3],w=Math.round(r[4]*r[5]),loss=issued-w-r[6],norm=Math.round(w*WASTE);return {issued,w,loss,norm,over:loss-norm}};
SC.regrind=()=>{const T=RBAL.map(rb);const over=T.reduce((a,x)=>a+Math.max(0,x.over),0);
 return `<div class="hd"><div><h2>Возврат брака в сырьё</h2><p>Брак на линии, бой при погрузке и возвраты от клиентов и посредников не выбрасываются: их взвешивают, дробят и возвращают на линию как дроблёнку. Система сводит баланс: выдано сырья − выпуск по весу − возврат брака = потери.</p></div><div class="btns"><button class="bt" onclick="xlsReg()">Отчёт в Excel</button><button class="bt" onclick="crush()">Дробление выполнено</button><button class="bt p" onclick="regM()">+ Принять брак</button></div></div>
 <div class="tape t4"><div><small>Ждёт дробления</small><b>${kg(REG.wait)}</b><span>${REGIN.length} поступлений</span></div><div><small>Дроблёнка на складе</small><b>${kg(REG.crushed)}</b><span><a class="lnk" onclick="issueReg()">выдать на линию</a></span></div><div><small>Возвращено на линию · октябрь</small><b>${kg(REG.back)}</b><span>≈ ${tg(REG.back*RW('R1').price*0.8)} сэкономлено на грануле</span></div><div><small>Перерасход сверх нормы 3%</small><b class="${over>0?'bad':''}">${kg(over)}</b><span>≈ ${tg(over*RW('R1').price)}</span></div></div>
 <div class="pan"><h3>Баланс сырья по станкам · октябрь</h3><div class="tw"><table class="t sm"><thead><tr><th>Станок</th><th>Вид</th><th class="r">Первичка</th><th class="r">Дроблёнка</th><th class="r">Выпуск по весу</th><th class="r">Возврат брака</th><th class="r">Потери</th><th class="r">Норма 3%</th><th class="r">Перерасход</th></tr></thead><tbody>${RBAL.map((r,i)=>{const x=T[i];return `<tr><td class="mono"><b>${r[0]}</b></td><td>${r[1]}</td><td class="r">${kg(r[2])}</td><td class="r">${kg(r[3])}</td><td class="r">${kg(x.w)}<span class="sub">${fmt(r[4])} шт × ${String(r[5]).replace('.',',')}</span></td><td class="r">${kg(r[6])}</td><td class="r">${kg(x.loss)}</td><td class="r">${kg(x.norm)}</td><td class="r"><b class="${x.over>0?'bad':'ok'}">${x.over>0?'+':''}${kg(x.over)}</b></td></tr>`}).join('')}
 <tr class="total"><td colspan="2">Итого</td><td class="r">${kg(RBAL.reduce((a,r)=>a+r[2],0))}</td><td class="r">${kg(RBAL.reduce((a,r)=>a+r[3],0))}</td><td class="r">${kg(T.reduce((a,x)=>a+x.w,0))}</td><td class="r">${kg(RBAL.reduce((a,r)=>a+r[6],0))}</td><td class="r">${kg(T.reduce((a,x)=>a+x.loss,0))}</td><td class="r">${kg(T.reduce((a,x)=>a+x.norm,0))}</td><td class="r"><b class="bad">${kg(over)}</b><span class="sub">только сверх нормы</span></td></tr></tbody></table></div>
 ${T.some(x=>x.over>0)?`<div class="warnb">Перерасход по весу: ${RBAL.map((r,i)=>T[i].over>0?`${r[0]} (${r[1]}) +${kg(T[i].over)}`:'').filter(Boolean).join(', ')}. На ТПА-4 потери выше всех — форма Я-50 в ремонте (Р-031), литник и облой уходят в отход. По сменам и операторам — в отчёте Excel.</div>`:''}</div>
 <div class="g21"><div class="pan"><h3>Поступления брака</h3><div class="tw"><table class="t sm"><thead><tr><th>Дата</th><th>Откуда</th><th>Что</th><th class="r">Шт</th><th class="r">Вес</th></tr></thead><tbody>${REGIN.map(x=>`<tr><td class="mono">${x[0]}</td><td>${tag(x[1],x[1].includes('линии')?'w':x[1].includes('Бой')?'r':'b')}</td><td>${esc(x[2])}</td><td class="r">${fmt(x[3])}</td><td class="r">${(x[3]*x[4]).toFixed(1).replace('.',',')} кг</td></tr>`).join('')}</tbody></table></div></div>
 <div class="pan"><h3>Как это работает</h3><div class="kv"><span>1. Брак на линии</span><b>оператор вносит в смене</b></div><div class="kv"><span>2. Бой при погрузке</span><b>кладовщик в отгрузке</b></div><div class="kv"><span>3. Возврат от клиента или посредника</span><b>приёмка с весом</b></div><div class="kv"><span>4. Дробилка</span><b>брак → дроблёнка, кг</b></div><div class="kv"><span>5. На линию</span><b>дроблёнка в расход сырья</b></div><p class="mini">Расход сырья = первичка + дроблёнка. Норма — вес изделия × выпуск + 3% отхода. Всё, что сверх, — перерасход по станку, смене и виду ящика.</p></div></div>`};
function regM(){openM('Принять брак на дробление','Взвешиваем — и в очередь на дробилку',`<div class="form"><label>Откуда<select id="rgs"><option>Брак на линии</option><option>Бой при погрузке</option><option>Возврат от клиента</option><option>Возврат от посредника</option></select></label><label>Вид<select id="rgt">${TYPES.map(t=>`<option value="${t.id}">${t.id} · ${esc(t.n)}</option>`).join('')}</select></label><label>Количество, шт<input id="rgq" value="30"></label><label>Комментарий<input id="rgc" value="ТПА-3 · недолив"></label></div><div class="btns l"><button class="bt p" onclick="saveReg()">Принять</button></div>`)}
function saveReg(){const s=document.getElementById('rgs').value,t=document.getElementById('rgt').value,q=+document.getElementById('rgq').value||0,c=document.getElementById('rgc').value;if(!q)return;const w=TY(t).w;REGIN.unshift([TODAY.slice(0,5),s,c+' · '+t,q,w]);REG.wait=Math.round(REG.wait+q*w);closeM();render();toast(`Принято ${fmt(q)} шт ${t} — ${(q*w).toFixed(1).replace('.',',')} кг в очередь на дробление.`)}
function crush(){if(!REG.wait){toast('Очередь на дробление пуста.');return}const k=REG.wait;REG.crushed+=Math.round(k*0.98);REG.wait=0;render();toast(`Раздроблено ${kg(k)} → ${kg(Math.round(k*0.98))} дроблёнки на складе (2% — пыль).`)}
function issueReg(){const k=Math.min(500,REG.crushed);if(!k)return;REG.crushed-=k;REG.back+=k;render();toast(`${kg(k)} дроблёнки выдано на ТПА-3 — вошло в расход сырья смены.`)}
const xlsReg=()=>xls('Возврат_брака_и_перерасход',['Станок','Вид','Первичка, кг','Дроблёнка, кг','Выпуск, шт','Выпуск по весу, кг','Возврат брака, кг','Потери, кг','Норма, кг','Перерасход, кг'],RBAL.map(r=>{const x=rb(r);return [r[0],r[1],r[2],r[3],r[4],x.w,r[6],x.loss,x.norm,x.over]}));

/* ===== Журнал действий (только владелец) ===== */
/* [дата, время, сотрудник, раздел, что, было, стало, устройство, переход] */
let LOG=[
 ['04.11','11:32','Асель Нурланова','Заказы','З-517 «Байтерек»: изменено количество К-05','10 000 шт','15 000 шт','компьютер','order:З-517'],
 ['04.11','11:05','Ерке Касымова','Выпуск и брак','ТПА-2, дневная смена: внесён выпуск К-10','3 210 шт','4 310 шт','телефон','shift'],
 ['04.11','10:58','Ерке Касымова','Ремонты','Создана заявка Р-033: облой на 2-м гнезде ПФ-К10','—','Принято','телефон','repair'],
 ['04.11','10:20','Нуржан Бекетов','Сырьё и возвраты','Принят брак на дробление: ТПА-1 · Я-60','268 кг','286 кг','телефон','regrind'],
 ['04.11','09:41','Гульмира Аханова','Деньги и зарплата','Операция: поступление от Бахыта, Kaspi','—','+200 000 ₸','компьютер','money'],
 ['04.11','09:20','Нуржан Бекетов','Склад и отгрузки','З-509: бой при погрузке Я-62','0 шт','12 шт','телефон','ship'],
 ['04.11','08:55','Асель Нурланова','Заказы','З-515 «FreshLine»: цена Я-60 со скидкой','520 ₸','494 ₸','компьютер','order:З-515'],
 ['04.11','08:12','Сергей Мельник','Ремонты','Р-031 ПФ-Я50: этап','В работе','Ждём запчасть','телефон','repair'],
 ['03.11','18:40','Дмитрий Винер','Сотрудники и права','Мастеру Сергею открыт раздел «Сырьё»','нет доступа','просмотр и приход','компьютер','staff'],
 ['03.11','17:15','Гульмира Аханова','Деньги и зарплата','Ведомость октября: Арман Бейсенов, прочие удержания','0 ₸','5 000 ₸ (недостача)','компьютер','salary'],
 ['03.11','16:02','Нуржан Бекетов','Склад и отгрузки','Инвентаризация: К-10 факт','61 600 шт','61 000 шт','телефон','inv'],
 ['03.11','14:30','Гульмира Аханова','Деньги и зарплата','Платёж ПолимерВтор, Halyk · статья «Сырьё»','—','−3 100 000 ₸','компьютер','money'],
 ['03.11','12:10','Сергей Мельник','Выпуск и брак','ТПА-3, ночная смена: брак Я-62','10 шт','14 шт','телефон','prod'],
 ['02.11','19:05','Дмитрий Винер','Сотрудники и права','Отключён доступ: Ермек Т. (уволен)','активен','отключён','телефон','staff'],
 ['02.11','10:44','Нуржан Бекетов','Сырьё и возвраты','Возврат от посредника Бахыта: Я-60 с трещинами','—','40 шт · 24,8 кг','телефон','regrind'],
 ['01.11','15:20','Асель Нурланова','Заказы','З-512 «Ягодная долина»: этап','Счёт отправлен','В производстве','компьютер','order:З-512']
];
const LOGSEC=['Заказы','Выпуск и брак','Сырьё и возвраты','Склад и отгрузки','Деньги и зарплата','Ремонты','Сотрудники и права'];
const SEC2LOG={funnel:0,order:0,clients:0,prod:1,shift:1,raw:2,regrind:2,types:2,stock:3,ship:3,inv:3,money:4,cal:4,salary:4,power:4,pnl:4,equip:5,repair:5,staff:6};
let lgF={who:'',sec:'',per:'all',q:''};
function logA(what,was,now){LOG.unshift([TODAY.slice(0,5),new Date().toTimeString().slice(0,5),ROLES[role].n.split(' · ')[0],LOGSEC[SEC2LOG[cur]]||'Заказы',what,was||'—',now||'—',matchMedia&&matchMedia('(max-width:700px)').matches?'телефон':'компьютер',cur])}
SC.audit=()=>{const W=[...new Set(LOG.map(l=>l[2]))];const L=LOG.filter(l=>(!lgF.who||l[2]===lgF.who)&&(!lgF.sec||l[3]===lgF.sec)&&(lgF.per==='all'||(lgF.per==='today'?l[0]===TODAY.slice(0,5):true))&&(!lgF.q||(l.join(' ').toLowerCase().includes(lgF.q.toLowerCase()))));
 return `<div class="hd"><div><h2>Журнал действий</h2><p>Кто, когда и что сделал или изменил: заказы, выпуск и брак, сырьё и возвраты, склад, деньги и зарплата, ремонты, сотрудники и права. Было → стало, с телефона или компьютера. Удалить или исправить запись нельзя. Доступ — только владельцу.</p></div><div class="btns"><button class="bt" onclick="xlsLog()">Excel</button></div></div>
 <div class="pan"><div class="form" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr))"><label>Сотрудник<select onchange="lgF.who=this.value;render()"><option value="">Все</option>${W.map(w=>`<option ${w===lgF.who?'selected':''}>${esc(w)}</option>`).join('')}</select></label><label>Раздел<select onchange="lgF.sec=this.value;render()"><option value="">Все</option>${LOGSEC.map(s=>`<option ${s===lgF.sec?'selected':''}>${s}</option>`).join('')}</select></label><label>Период<select onchange="lgF.per=this.value;render()"><option value="all">Неделя</option><option value="today" ${lgF.per==='today'?'selected':''}>Сегодня</option></select></label><label>Поиск<input value="${esc(lgF.q)}" placeholder="З-515, Ерке, бой…" onchange="lgF.q=this.value;render()"></label></div></div>
 <div class="pan"><div class="tw"><table class="t sm"><thead><tr><th>Когда</th><th>Кто</th><th>Раздел</th><th>Что</th><th class="r">Было</th><th class="r">Стало</th><th>Откуда</th><th></th></tr></thead><tbody>${L.map(l=>`<tr><td class="mono">${l[0]} ${l[1]}</td><td>${esc(l[2])}</td><td>${tag(l[3],'i')}</td><td>${esc(l[4])}</td><td class="r"><s>${esc(l[5])}</s></td><td class="r"><b>${esc(l[6])}</b></td><td>${l[7]}</td><td><a class="lnk" onclick="logGo('${l[8]}')">открыть →</a></td></tr>`).join('')||'<tr><td colspan="8">Ничего не найдено.</td></tr>'}</tbody></table></div><p class="mini">Записей: ${L.length} из ${LOG.length}. Действия в этом демо тоже пишутся в журнал — попробуйте внести выпуск или закрыть ремонт.</p></div>`};
function logGo(t){const [k,id]=t.split(':');if(k==='order'&&id){openOrder(id);return}go(k)}
const xlsLog=()=>xls('Журнал_действий',['Дата','Время','Сотрудник','Раздел','Что','Было','Стало','Устройство'],LOG.map(l=>l.slice(0,8)));

/* ===== Каркас ===== */
function searchDemo(v){if(!v)return;const q=v.toLowerCase();const c=CLIENTS.find(x=>x.n.toLowerCase().includes(q));if(c){const o=ORDERS.find(x=>x.cl===c.id);if(o&&allowed('order')){openOrder(o.id);return}}const d=DEALERS.find(x=>x.n.toLowerCase().includes(q));if(d&&allowed('dealers')){go('dealers');openDealer(d.id);return}toast('Не найдено. Попробуйте: «Талгар», «Бахыт».')}
function renderRoles(){const r=document.getElementById('roles');if(r)r.innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${esc(k)}')"><div class="rav">${esc(v.av)}</div><div><b>${esc(k)}</b><span>${esc(v.n)} · ${esc(v.note)}</span></div></div>`).join('');const s=document.getElementById('rsel');if(s)s.innerHTML=Object.keys(ROLES).map(k=>`<option>${esc(k)}</option>`).join('')}
const allowed=k=>ROLES[role].s.indexOf(k)>=0;
function enter(k){role=ROLES[k]?k:'Владелец';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');const s=document.getElementById('rsel');if(s)s.value=role;document.getElementById('me').textContent=ROLES[role].av;if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;document.getElementById('me').textContent=ROLES[role].av;const s=document.getElementById('rsel');if(s)s.value=role;if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`Роль <b>${esc(role)}</b>: ${esc(ROLES[role].note)}.`)}
function buildRail(){document.getElementById('rail').innerHTML=SEC.filter(s=>s.sub.some(x=>allowed(x[0]))).map(s=>`<div class="ri ${s.k===SECOF[cur]?'on':''}" onclick="go('${s.sub.filter(x=>allowed(x[0]))[0][0]}')" title="${esc(s.n)}"><i>${s.ic}</i><span>${esc(s.n)}</span></div>`).join('');
 const S=SEC.find(x=>x.k===SECOF[cur]);document.getElementById('sub').innerHTML=`<h4>${esc(S.n)}</h4>`+S.sub.filter(x=>allowed(x[0])).map(x=>`<a class="${x[0]===cur?'on':''}" onclick="go('${x[0]}')">${esc(x[1])}</a>`).join('')+`<div class="shint"><b>${esc(role)}</b><br>${esc(ROLES[role].note)}</div>`}
function build(){buildRail();render()}
function render(){const f=SC[cur]||SC.dash;document.getElementById('ttl').textContent=SUBN[cur]||'Карасу Тара';document.getElementById('content').innerHTML=`<div class="screen">${f()}</div>`;buildRail();try{history.replaceState(null,'','?s='+cur)}catch(e){}}
function go(k){if(!allowed(k)){toast('Этой роли раздел недоступен — так работают права. Переключите роль справа вверху.');return}cur=k;build();const c=document.querySelector('.content');if(c)c.scrollTop=0}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(m){try{if(!tRun&&cur!=='audit'&&!/^(Роль|Этой роли|Сценарий|Файл|Период|Ноябрь откроется|Новое оборудование|Листок|Укажите|Очередь|Долгов)/.test(String(m).replace(/<[^>]+>/g,'')))logA(String(m).replace(/<[^>]+>/g,'').slice(0,140))}catch(e){}const t=document.getElementById('toast');t.innerHTML=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6400)}
let theme='light';function applyTheme(){document.body.classList.toggle('dark',theme==='dark')}function toggleTheme(){theme=theme==='dark'?'light':'dark';applyTheme()}
const TOUR=[['dash','1 · Пульт: цех сейчас, склад по 5 видам, сырьё, заказы, долги посредников.'],['funnel','2 · Воронка заказов: от «Новый» до «Оплачен».'],['order','3 · Заказ: калькулятор — цена со скидкой за объём, вес, сырьё, счёт в WhatsApp.'],['prod','4 · Производство: план и факт по станкам и сменам.'],['shift','5 · Оператор вносит выпуск и брак с телефона — не вы.'],['raw','6 · Сырьё: остаток = приход − ящики × вес. На сколько дней хватит.'],['types','7 · Новый вид ящика — кнопкой «+».'],['stock','8 · Склад готовых ящиков по видам.'],['ship','9 · Отгрузки и бой при погрузке — списывается сразу.'],['dealers','10 · Посредники: отгружено, продано, оплачено, долг.'],['staff','11 · Новый оператор — кнопкой «+», уволенный — «Отключить».'],['reports','12 · Excel одной кнопкой.'],['regrind','13 · Возврат брака: брак и бой → дроблёнка → снова на линию; перерасход сырья по станкам.'],['money','14 · Деньги: счета, операции, бюджет план-факт с перерасходом.'],['cal','15 · Платёжный календарь: прогноз остатка и кассовый разрыв заранее.'],['salary','16 · Зарплата: оклад и сдельно по сменам, аванс, питание, расчётный листок.'],['repair','17 · Ремонты: заявка с телефона → этапы → расход в бюджет; плановое ТО.'],['audit','18 · Журнал действий: кто, что и когда изменил.'],['launch','19 · 1 800 000 ₸ · 4 платежа до мая 2027 · поддержка 6 месяцев.']];
let ti=-1,tRun=false;
function tour(){if(tRun){stopTour();return}tRun=true;ti=-1;step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){stopTour();toast('Сценарий закончен — всё кликается.');return}const [k,m]=TOUR[ti];if(!allowed(k))switchRole('Владелец');cur=k;build();toast('<b>'+m+'</b>');setTimeout(step,5200)}
function stopTour(){tRun=false;ti=-1}
function act(){}
(function(){renderRoles();applyTheme();const s=document.getElementById('rsel');if(s)s.addEventListener('change',e=>switchRole(e.target.value));document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeM();stopTour()}});
 let q='';try{q=new URLSearchParams(location.search).get('s')||''}catch(e){}
 if(q&&SECOF[q]){const r=Object.keys(ROLES).find(k=>ROLES[k].s.indexOf(q)>=0);if(r){cur=q;enter(r)}}})();
