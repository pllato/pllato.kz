// Люмера — демо для Дианы: дистрибуция препаратов для эстетической медицины. Компания, бренды, препараты, врачи, люди и суммы вымышленные.
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const fmt=n=>new Intl.NumberFormat('ru-RU').format(Math.round(n));
const tg=n=>fmt(n)+' ₸';
const mln=n=>(n/1e6).toFixed(1).replace('.',',')+' млн ₸';
const pct=(a,b)=>b?Math.round(a/b*100):0;
const bar=(w,c)=>`<div class="bar ${c||''}"><i style="width:${Math.max(2,Math.min(100,w))}%"></i></div>`;
const said=(q,a)=>`<div class="said"><b>ДИАНА, ВСТРЕЧА 09.12</b><i>«${q}»</i>${a?`<div class="sa">${a}</div>`:''}</div>`;
const tbl=(h,rows)=>`<div class="tw"><table class="t"><thead><tr>${h.map(x=>`<th${x[0]==='>'?' class="r"':''}>${x.replace(/^>/,'')}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
const strip=a=>`<div class="strip">${a.map(x=>`<div class="${x[3]||''}"><small>${x[0]}</small><b>${x[1]}</b>${x[2]?`<i>${x[2]}</i>`:''}</div>`).join('')}</div>`;
const hint=t=>`<div class="hint"><b>Как это работает:</b> ${t}</div>`;
const tag=(t,c)=>`<span class="tg ${c||''}">${t}</span>`;

const SEC=[
 {k:'sale',n:'Продажи',sub:[['pult','Пульт РОП'],['plan','Планировщик недели'],['meet','Встречи: план и факт'],['deals','Воронка сделок'],['calc','Калькулятор сделки']]},
 {k:'cli',n:'Врачи и клиники',sub:[['base','База клиентов'],['client','Карточка клиента'],['wa','WhatsApp-центр']]},
 {k:'ord',n:'Заказы и склад',sub:[['orders','Заказы → склад → 1С'],['shop','Интернет-магазин и Kaspi'],['wh','Склад: отгрузки']]},
 {k:'edu',n:'Обучения',sub:[['edu','Семинары для врачей']]},
 {k:'an',n:'Аналитика',sub:[['kpi','KPI менеджеров'],['brands','Бренды и города'],['debt','Дебиторка']]},
 {k:'mob',n:'Телефон менеджера',sub:[['mday','Мой день'],['mrep','Отчёт о встрече'],['morder','Заказ клиента']]},
 {k:'sys',n:'Система',sub:[['onec','Обмен с 1С'],['launch','Стоимость и запуск']]}
];
const SECOF={},SUBN={},ALL=[];SEC.forEach(s=>s.sub.forEach(x=>{SECOF[x[0]]=s.k;SUBN[x[0]]=x[1];ALL.push(x[0])}));
const ROLES={
 'Руководитель продаж':{av:'ДН',n:'Диана',note:'пульт, планы недели, встречи, чаты, KPI, заказы',s:ALL.filter(k=>k!=='launch')},
 'Менеджер':{av:'АЙ',n:'Айгерим, Алматы',note:'телефон: мой день, отчёт о встрече, заказ на склад',s:['mday','mrep','morder','client','base','plan','deals','calc','wa','edu']},
 'Склад':{av:'СК',n:'Ержан, склад Алматы',note:'заявки на отгрузку, статус в 1С, собрано и отгружено',s:['wh','orders','shop','onec']},
 'Собственник':{av:'СБ',n:'Руслан',note:'продажи по брендам и городам, менеджеры, дебиторка',s:['brands','kpi','pult','debt','orders','base','client','edu','launch']},
 'Обучения':{av:'ТР',n:'Алия, врач-тренер',note:'семинары и мастер-классы: запись, посещаемость, закупки после',s:['edu','base','client','plan']}
};
let role='Руководитель продаж',cur='pult';
function allowed(k){return ROLES[role].s.indexOf(k)>=0}

/* ---------- детерминированный генератор ---------- */
let SEED=20261209;function rnd(){SEED|=0;SEED=SEED+0x6D2B79F5|0;let t=Math.imul(SEED^SEED>>>15,1|SEED);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const pick=a=>a[Math.floor(rnd()*a.length)];
const ri=(a,b)=>a+Math.floor(rnd()*(b-a+1));

/* неделя 07.12–11.12, сегодня — среда 09.12 */
const WDAYS=['Пн 07.12','Вт 08.12','Ср 09.12','Чт 10.12','Пт 11.12'];const TD=2;
const MONTHS=['Июл','Авг','Сен','Окт','Ноя','Дек*'];

const CITIES=['Алматы','Астана','Шымкент'];
const BR=[
 {k:'nv',n:'Neuravia',cat:'Ботулотоксин',c:'#14403e'},
 {k:'vf',n:'Velura Fill',cat:'Филлеры HA',c:'#b65a43'},
 {k:'hy',n:'Hydrelle',cat:'Биоревитализанты',c:'#5d8a6a'},
 {k:'mz',n:'Mezalis',cat:'Мезококтейли',c:'#c48a24'},
 {k:'lf',n:'Lifteka',cat:'Нити PDO',c:'#6f7c8c'},
 {k:'dl',n:'Dermalun',cat:'Пилинги и уход',c:'#9b7a6a'}
];
const BK={};BR.forEach((b,i)=>BK[b.k]=i);
const SKU=[
 ['nv','Neuravia 100 ЕД, флакон',68000,47000],['nv','Neuravia 50 ЕД, флакон',39000,27500],
 ['vf','Velura Fill Volume 1 мл',54000,35000],['vf','Velura Fill Lips 1 мл',49000,31500],['vf','Velura Fill Fine 1 мл',46000,29500],
 ['hy','Hydrelle Bio 2 мл',38000,23000],['hy','Hydrelle Eye 1 мл',31000,18800],
 ['mz','Mezalis Hair 5×5 мл',42000,24500],['mz','Mezalis Glow 5×5 мл',36000,21000],
 ['lf','Lifteka Cog 10 шт',58000,34000],['lf','Lifteka Mono 20 шт',27000,15500],
 ['dl','Dermalun Peel 30 мл',19000,10500],['dl','Dermalun Post-care 50 мл',12500,6800]
];
const MG=[
 ['ay','Айгерим','АЙ',0,['nv','vf','hy']],['dm','Дамир','ДМ',0,['nv','vf']],['ln','Лаура','ЛН',0,['hy','mz','dl']],['as','Асель','АС',0,['vf','lf']],
 ['ru','Руслана','РУ',0,['nv','hy']],['ti','Тимур','ТИ',0,['lf','mz']],['ka','Камила','КА',0,['vf','hy','dl']],
 ['bk','Бекзат','БК',1,['nv','vf']],['ad','Адель','АД',1,['hy','mz']],['zh','Жанна','ЖН',1,['vf','lf','dl']],['er','Ерлан','ЕР',1,['nv','hy']],['ma','Мадина','МД',1,['mz','dl']],
 ['nu','Нурлан','НР',2,['nv','vf','hy']],['ak','Акерке','АК',2,['vf','mz']],['sa','Саида','СД',2,['hy','lf','dl']]
].map((m,i)=>({k:m[0],n:m[1],av:m[2],city:CITIES[m[3]],ci:m[3],br:m[4],i}));
const MK={};MG.forEach((m,i)=>MK[m.k]=i);

const FN=['Алия','Динара','Сауле','Жанар','Мадина','Гульнара','Айжан','Карина','Елена','Ольга','Асем','Индира','Лаура','Дана','Аружан','Наталья','Зарина','Томирис','Айгуль','Светлана'];
const LN=['Ахметова','Ким','Сериккызы','Нурланова','Абдрахманова','Пак','Жумабаева','Иванова','Касымова','Ли','Оспанова','Бекова','Смагулова','Тен','Мусина','Ержанова','Цой','Алиева','Садыкова','Петрова'];
const CLN=['Эстетика','Дерма Лайн','Белый Лотос','Атлас Клиник','Мона Бьюти','Сезам','Нур Мед','Фрея','Кожа и Наука','Аура','Лайм','Эпидерма','Виталь','Элит Кэр','Гармония','Шарм','Сапфир','Ботаника','Дерма Про','Медея'];
const TYPES=['Клиника эстетической медицины','Кабинет косметолога','Частный косметолог','Дерматологический центр','Салон с медкабинетом'];
const CL=[];
for(let i=0;i<480;i++){
 const ci=i<240?0:i<390?1:2;const ms=MG.filter(m=>m.ci===ci);const m=ms[i%ms.length];
 const t=pick(TYPES);const doc=pick(LN)+' '+pick(FN)[0]+'.';
 const name=t==='Частный косметолог'?doc+' — косметолог':`«${pick(CLN)}»${rnd()<.3?' '+ri(2,9):''}`;
 const seg=rnd()<.18?'A':rnd()<.55?'B':'C';
 const buy=m.br.filter(()=>rnd()<.7);if(!buy.length)buy.push(m.br[0]);
 const avg=seg==='A'?ri(900,2600)*1000:seg==='B'?ri(280,900)*1000:ri(60,280)*1000;
 const last=seg==='A'?ri(2,40):seg==='B'?ri(5,75):ri(10,140);
 const debt=rnd()<.16?Math.round(avg*(.3+rnd()*.9)/1000)*1000:0;
 CL.push({i,name,type:t,doc:t==='Частный косметолог'?'':'врач '+doc,city:CITIES[ci],ci,m:m.k,seg,buy,avg,last,debt,dOver:debt?ri(3,62):0,ph:'+7 7'+ri(0,7)+ri(0,9)+' ••• '+ri(10,99)+' '+ri(10,99)});
}
/* узнаваемые клиенты для экранов */
Object.assign(CL[3],{name:'«Атлас Клиник»',type:'Клиника эстетической медицины',doc:'гл. врач Касымова Д.',seg:'A',buy:['nv','vf','hy'],avg:2140000,last:47,debt:0,m:'ay'});
Object.assign(CL[10],{name:'Ким Карина — косметолог',type:'Частный косметолог',doc:'',seg:'B',buy:['hy','vf'],avg:410000,last:6,debt:185000,dOver:12,m:'ay'});
Object.assign(CL[17],{name:'«Белый Лотос»',type:'Салон с медкабинетом',doc:'врач Оспанова А.',seg:'B',buy:['mz','dl'],avg:360000,last:58,debt:0,m:'ay'});
let SELC=3;
const mgOf=c=>MG[MK[c.m]];
function mgCl(k){return CL.filter(c=>c.m===k)}

/* продажи по месяцам: бренд × город (млн ₸) */
const SALES=BR.map((b,bi)=>CITIES.map((c,ci)=>MONTHS.map((x,mi)=>{const base=[[46,30,12],[38,24,10],[22,14,7],[12,8,5],[9,6,3],[7,4,2]][bi][ci];return Math.round((base*(0.86+mi*0.04)+(rnd()*4-2))*550000)})));
const salesM=mi=>SALES.reduce((s,b)=>s+b.reduce((x,c)=>x+c[mi],0),0);

/* KPI менеджеров за ноябрь и неделю */
const KP=MG.map(m=>{const plan=m.ci===0?12:m.ci===1?11:10;const fact=Math.max(4,plan-ri(0,3));const rep=Math.min(fact,fact-ri(0,2));const sales=Math.round((m.ci===0?ri(90,140):m.ci===1?ri(70,110):ri(50,80))*1e5);const pl=Math.round(sales*(0.85+rnd()*.35)/1e5)*1e5;return {m,plan,fact,rep,sales,pl,newc:ri(1,6),resp:ri(8,45),wl:ri(0,2)}});
KP[0]=Object.assign(KP[0],{plan:14,fact:13,rep:13,sales:13200000,pl:12000000,newc:5,resp:12,wl:0});
KP[3]=Object.assign(KP[3],{plan:12,fact:7,rep:4,sales:6300000,pl:9000000,newc:1,resp:96,wl:5});

/* ---------- план недели ---------- */
const ETYPE={mt:'Встреча',pr:'Презентация',ed:'Обучение',ts:'Задача',cl:'Звонок'};
const TOPICS={mt:['Встреча: новые филлеры','Встреча: остатки и повторный заказ','Встреча: условия на квартал','Знакомство с врачом'],pr:['Презентация Neuravia','Презентация Velura Fill Lips','Образцы Hydrelle Eye','Демо нитей Lifteka'],ed:['Мастер-класс по биоревитализации','Обучение технике губ','Семинар: протоколы ботулинотерапии'],ts:['Отправить КП на филлеры','Привезти образцы','Сверка долга','Согласовать скидку на объём'],cl:['Перезвонить: повторный заказ','Звонок: обратная связь по курсу']};
const EV=[];let EID=1;
MG.forEach((m,mi)=>{const L=mgCl(m.k);const n=m.k==='ay'?9:ri(5,8);for(let j=0;j<n;j++){const d=j%5;const ty=pick(['mt','mt','mt','pr','ts','cl','ed']);const c=L[(j*7+mi)%L.length];
 let st=d<TD?(rnd()<.86?'done':'ov'):d===TD?(rnd()<.4?'done':'plan'):'plan';if(m.k==='as'&&d<TD)st=rnd()<.6?'ov':'done';
 EV.push({id:EID++,m:m.k,d,t:pick(['10:00','11:30','12:00','14:00','15:30','16:00','17:30']),ty,cl:c.i,txt:pick(TOPICS[ty]),st,rep:st==='done'&&ty!=='ts'?pick(['Интерес к Lips, взяли 2 мл на пробу','Остатки на 2 недели, повтор в пятницу','Хотят скидку 7% на 10 фл.','Перешли с конкурента, первый заказ','Нужен сертификат и обучение для нового врача']):''})}});
/* Айгерим: точные записи для «Моего дня» */
const AY=EV.filter(e=>e.m==='ay');
[[0,'10:00','mt',3,'Встреча: условия на квартал','done','Хотят Neuravia 20 фл. в месяц при 8% скидке — расчёт отправлен'],[1,'12:00','pr',17,'Образцы Hydrelle Eye','done','Взяли 2 образца, врач проведёт 2 процедуры и даст ответ'],[2,'10:00','mt',10,'Встреча: остатки и повторный заказ','done','Hydrelle Bio закончился, нужен повтор'],[2,'14:00','pr',3,'Презентация Velura Fill Lips','plan',''],[2,'16:00','ts',17,'Привезти образцы','plan',''],[2,'17:30','cl',10,'Перезвонить: сверка долга 185 000','plan',''],[3,'11:30','ed',3,'Мастер-класс по биоревитализации','plan',''],[4,'15:30','mt',17,'Встреча: новые филлеры','plan',''],[0,'15:30','ts',10,'Отправить КП на филлеры','done','']].forEach((x,i)=>{Object.assign(AY[i],{d:x[0],t:x[1],ty:x[2],cl:x[3],txt:x[4],st:x[5],rep:x[6]})});
EV.filter(e=>e.m==='as').slice(0,5).forEach((e,j)=>{e.d=j%2;e.st='ov';e.rep=''});
const APR={};MG.forEach((m,i)=>APR[m.k]=i%5!==3);APR.as=false;APR.ay=true;
const evOf=(k,d)=>EV.filter(e=>e.m===k&&(d==null||e.d===d)).sort((a,b)=>a.t<b.t?-1:1);

/* ---------- воронка сделок ---------- */
const STG=['Интерес','Презентация и образцы','Расчёт и КП','Первый заказ','Повторные закупки'];
const DEALS=[];for(let i=0;i<34;i++){const c=CL[(i*13+5)%CL.length];const st=i%5;const b=pick(mgOf(c).br);DEALS.push({id:'С-'+(310+i),cl:c.i,m:c.m,st,br:b,sum:Math.round((st>=3?ri(400,2600):ri(150,1200))*1000/10000)*10000,next:pick(['Пт 11.12 — образцы','Чт 10.12 — звонок','Пн 14.12 — КП','Ср 16.12 — встреча','сегодня — расчёт']),days:ri(1,24)})}
DEALS[0]=Object.assign(DEALS[0],{cl:3,m:'ay',st:2,br:'nv',sum:1250000,next:'сегодня 14:00 — презентация',days:3});
let SELD=0;

/* ---------- заказы ---------- */
const OST=['Заказ принят','Отправлен на склад','Реализация в 1С','Собран','Отгружен','Доставлен'];
const ORD=[];
function mkOrder(no,src,cl,items,st,tm){const c=CL[cl];ORD.push({no,src,cl,m:c.m,items,st,tm,city:c.city})}
mkOrder('ЛМ-2471','Менеджер',10,[[5,3],[2,2]],0,'09.12 · 12:40');
mkOrder('ЛМ-2470','Интернет-магазин',58,[[11,2],[12,4]],1,'09.12 · 11:52');
mkOrder('ЛМ-2469','Kaspi',121,[[12,6]],2,'09.12 · 11:20');
mkOrder('ЛМ-2468','Менеджер',3,[[0,10],[2,4],[5,4]],3,'09.12 · 10:05');
mkOrder('ЛМ-2467','Менеджер',250,[[0,5]],4,'08.12 · 17:30');
mkOrder('ЛМ-2466','Интернет-магазин',301,[[8,1],[11,1]],4,'08.12 · 16:02');
mkOrder('ЛМ-2465','Менеджер',402,[[3,3],[6,2]],5,'08.12 · 12:15');
mkOrder('ЛМ-2464','Kaspi',77,[[12,3]],5,'08.12 · 10:44');
mkOrder('ЛМ-2463','Менеджер',17,[[7,2],[11,2]],5,'07.12 · 15:10');
mkOrder('ЛМ-2462','Менеджер',266,[[9,2],[10,4]],5,'07.12 · 11:00');
const ordSum=o=>o.items.reduce((s,x)=>s+SKU[x[0]][2]*x[1],0);

/* ---------- WhatsApp ---------- */
const WA=[];
[[10,'ay',0.4,[['c','10:41','Айгерим, Hydrelle Bio закончился, можно 3 шт до пятницы?'],['m','10:52','Да, сегодня оформлю, привезём завтра до обеда'],['c','12:38','И Velura Fine 2 мл, пожалуйста']]],
 [3,'ay',1.2,[['c','09:15','Касымова: Айгерим, подтвердите презентацию сегодня в 14:00'],['m','09:20','Подтверждаю, буду с образцами Lips']]],
 [33,'as',6.5,[['c','08:12','Добрый день! Когда будет Lifteka Cog? Пациенты записаны на пятницу'],['c','10:40','Ответьте, пожалуйста, нам надо понимать']]],
 [57,'as',4.2,[['c','10:05','Пришлите, пожалуйста, сертификаты на Velura Fill для проверки']]],
 [260,'bk',3.4,[['c','11:02','Есть акция на Neuravia в декабре? Конкурент предлагает 10%']]],
 [400,'nu',0.3,[['c','12:50','Нурлан, спасибо, всё получили'],['m','12:55','Отлично! Напомню про мастер-класс 18.12']]],
 [140,'ka',2.1,[['c','11:44','Можно перенести встречу на четверг?']]],
 [300,'zh',0.8,[['c','12:10','Счёт оплатили, ждём отгрузку'],['m','12:21','Принято, сегодня соберём']]]
].forEach((x,i)=>WA.push({id:i,cl:x[0],m:x[1],wait:x[2],msgs:x[3].map(y=>[y[0],y[1],y[2]])}));
let SELW=0;
const waLate=()=>WA.filter(w=>w.msgs[w.msgs.length-1][0]==='c'&&w.wait>=3);

/* ---------- семинары ---------- */
const EDU=[
 {id:1,d:'18.11',city:'Алматы',topic:'Протоколы ботулинотерапии: верхняя треть лица',br:'nv',tr:'Алия Тен',reg:24,came:21,bought:14,sum:9400000},
 {id:2,d:'25.11',city:'Астана',topic:'Контурная пластика губ: техника и безопасность',br:'vf',tr:'Алия Тен',reg:18,came:15,bought:9,sum:5100000},
 {id:3,d:'02.12',city:'Шымкент',topic:'Биоревитализация: курсы и сочетания',br:'hy',tr:'приглашённый тренер',reg:14,came:11,bought:5,sum:2300000},
 {id:4,d:'10.12',city:'Алматы',topic:'Мастер-класс по биоревитализации Hydrelle Eye',br:'hy',tr:'Алия Тен',reg:16,came:0,bought:0,sum:0},
 {id:5,d:'18.12',city:'Астана',topic:'Нити PDO: армирование нижней трети',br:'lf',tr:'Алия Тен',reg:9,came:0,bought:0,sum:0}
];
let SELE=3;

/* ---------- 1С ---------- */
const LOG=[
 ['12:41','o','Заказ ЛМ-2471 → 1С: заказ покупателя № 0000-1284 создан'],['12:20','o','Остатки: обновлено 13 позиций по складам Алматы, Астана, Шымкент'],
 ['11:55','o','Реализация № 0000-1281 (ЛМ-2469) проведена, накладная PDF в карточке заказа'],['11:52','o','Заказ с интернет-магазина ЛМ-2470 получен и отправлен на склад'],
 ['11:20','o','Kaspi: заказ ЛМ-2469 получен, статус «принят» передан в Kaspi'],['11:00','e','Контрагент «Ботаника» (Шымкент): нет БИН в 1С — заказ ждёт, менеджеру ушла задача'],
 ['10:30','o','Оплаты: 6 поступлений разнесены по клиентам, долг «Атлас Клиник» закрыт'],['10:05','o','Заказ ЛМ-2468 → 1С: реализация 0000-1280 проведена']
];
/* состояние демо */
const ST={ordNew:null,rep:{stars:0,res:'',next:''},cart:[[5,2],[4,1]],filt:'all',seg:'all',city:'all'};

/* ---------- экраны ---------- */
const SC={};
function brTags(a){return a.map(k=>`<span class="tg" style="border-color:${BR[BK[k]].c};color:${BR[BK[k]].c}">${BR[BK[k]].n}</span>`).join(' ')}
function evCls(e){return e.ty+(e.st==='done'?' dn ok':'')+(e.st==='ov'?' ov':'')}
function chart(vals,labs,h){const W=640,H=h||170,mx=Math.max(...vals)*1.12,bw=W/vals.length;return `<svg class="chart" viewBox="0 0 ${W} ${H+24}">${vals.map((v,i)=>{const bh=v/mx*H;return `<rect x="${i*bw+bw*.18}" y="${H-bh}" width="${bw*.64}" height="${bh}" fill="${i===vals.length-1?'#b65a43':'#14403e'}" rx="2"/><text x="${i*bw+bw/2}" y="${H-bh-5}" text-anchor="middle">${(v/1e6).toFixed(0)}</text><text x="${i*bw+bw/2}" y="${H+16}" text-anchor="middle">${labs[i]}</text>`}).join('')}</svg>`}

SC.pult=()=>{const wk=EV.filter(e=>e.ty!=='ts'),dn=wk.filter(e=>e.st==='done'),ov=EV.filter(e=>e.st==='ov'),old=CL.filter(c=>c.last>45&&c.seg!=='C').length,late=waLate().length;
 const rows=MG.map(m=>{const L=evOf(m.k),t=L.filter(e=>e.d===TD),o=L.filter(e=>e.st==='ov').length,w=WA.filter(x=>x.m===m.k&&x.msgs[x.msgs.length-1][0]==='c'&&x.wait>=3).length;return `<tr class="ck ${o>1||w?'bd':''}" onclick="openMg('${m.k}')"><td><b>${m.n}</b> <span class="tg">${m.city}</span></td><td>${t.map(e=>`${e.t} ${ETYPE[e.ty]}`).join(', ')||'—'}</td><td class="r">${L.filter(e=>e.st==='done').length} / ${L.length}</td><td class="r">${o?`<b style="color:var(--bad)">${o}</b>`:'0'}</td><td>${APR[m.k]?tag('утверждён','ok'):tag('не сдан','warn')}</td><td class="r">${w?`<b style="color:var(--bad)">${w}</b>`:'0'}</td></tr>`});
 return said('Чтобы я не спрашивала сто пятьдесят раз, чем он собирается заниматься на неделе. Мы проговорили — но чтобы это было зафиксировано, проконтролировано и выполнено.','Пульт собирает всё в одном месте: планы недели, встречи план/факт, чаты без ответа, врачи, которые перестали заказывать.')+
 strip([['Продажи декабря','41,2 млн','план 142 млн · 9 дней из 31'],['Встречи недели',`${dn.length} / ${wk.length}`,'проведено / запланировано'],['Просрочено',ov.length,'встречи без отчёта','rd'],['Чаты без ответа > 3 ч',late,'клиент ждёт','rd'],['Врачи 45+ дней без заказа',old,'сегменты A и B'],['Заказов сегодня',ORD.filter(o=>o.tm.startsWith('09.12')).length,'менеджер, сайт, Kaspi','gd']])+
 `<div class="g31"><div class="box"><h3>Команда на этой неделе <small>нажмите на менеджера — его неделя</small></h3>${tbl(['Менеджер','Сегодня','>Сделано','>Просрочено','План недели','>WhatsApp ждёт'],rows)}</div>
 <div><div class="box"><h3>Требует внимания</h3>
 <div class="kv"><span><span class="dot d-bad"></span>Асель: ${EV.filter(e=>e.m==='as'&&e.st==='ov').length} просроченных встреч, план не сдан</span><button class="bt s" onclick="openMg('as')">Открыть</button></div>
 <div class="kv"><span><span class="dot d-bad"></span>«Lifteka Cog когда будет?» — клиент ждёт 6,5 ч</span><button class="bt s" onclick="go('wa')">Чат</button></div>
 <div class="kv"><span><span class="dot d-warn"></span>«Атлас Клиник» (A) не заказывал 47 дней</span><button class="bt s" onclick="openCl(3)">Карточка</button></div>
 <div class="kv"><span><span class="dot d-warn"></span>Дебиторка просрочена: ${CL.filter(c=>c.debt&&c.dOver>30).length} клиентов</span><button class="bt s" onclick="go('debt')">Список</button></div>
 <div class="kv"><span><span class="dot d-ok"></span>Мастер-класс 10.12: 16 врачей записаны</span><button class="bt s" onclick="go('edu')">Обучения</button></div></div>
 <div class="box"><h3>Продажи по месяцам <small>млн ₸, *декабрь — 9 дней</small></h3>${chart(MONTHS.map((x,i)=>i===5?4.12e7:salesM(i)),MONTHS)}</div></div></div>`};

SC.plan=()=>{const ms=MG.filter(m=>ST.city==='all'||m.city===ST.city);
 const head=`<div class="wh">Менеджер</div>`+WDAYS.map((d,i)=>`<div class="wh ${i===TD?'td':''}">${d}${i===TD?' · сегодня':''}</div>`).join('');
 const body=ms.map(m=>`<div class="wm" onclick="openMg('${m.k}')">${m.n}<small>${m.city} · ${evOf(m.k).length} дел</small><span class="apr ${APR[m.k]?'':'no'}">${APR[m.k]?'план утверждён':'план не сдан'}</span></div>`+WDAYS.map((d,i)=>`<div>${evOf(m.k,i).map(e=>`<span class="ev ${evCls(e)}" onclick="openEv(${e.id})">${e.t} ${esc(e.txt.length>34?e.txt.slice(0,32)+'…':e.txt)}</span>`).join('')}</div>`).join('')).join('');
 return said('Это должен быть суперпланировщик: встречи, обучения, задачи, которые ставит сам менеджер — чтобы всё было зафиксировано, проконтролировано и выполнено, и чтобы сам менеджер не терялся.')+
 hint('менеджер в понедельник до 10:00 ставит неделю: встречи, презентации, обучения, задачи. Руководитель утверждает план одной кнопкой. Дело не исчезает, пока его не закроют отчётом, — просроченное горит красным и само переносится в «Требует внимания».')+
 `<div class="fbt">${['all',...CITIES].map(c=>`<button class="${ST.city===c?'on':''}" onclick="setCity('${c}')">${c==='all'?'Все города':c}</button>`).join('')}<button onclick="approveAll()">Утвердить все сданные планы</button><button onclick="newEv()">+ Дело в план</button></div>
 <div class="wkw"><div class="wk">${head}${body}</div></div>
 <div class="note"><span class="ev mt" style="display:inline-block">встреча</span> <span class="ev pr" style="display:inline-block">презентация</span> <span class="ev ed" style="display:inline-block">обучение</span> <span class="ev ts" style="display:inline-block">задача</span> <span class="ev ov" style="display:inline-block">просрочено, нет отчёта</span> <span class="ev mt dn ok" style="display:inline-block">проведено</span></div>`};

SC.meet=()=>{const L=EV.filter(e=>e.ty!=='ts').sort((a,b)=>a.d-b.d||(a.t<b.t?-1:1));const by=MG.map(m=>{const x=L.filter(e=>e.m===m.k);return [m,x.length,x.filter(e=>e.st==='done').length,x.filter(e=>e.st==='ov').length]});
 return said('Контролировать встречи с косметологами: что было, где, что запланировано.')+
 strip([['Запланировано',L.length,'встречи, презентации, обучения'],['Проведено',L.filter(e=>e.st==='done').length,'с отчётом','gd'],['Просрочено',L.filter(e=>e.st==='ov').length,'нет отчёта','rd'],['Отчёт за 30 сек','с телефона','результат, интерес, следующий шаг']])+
 `<div class="g13"><div class="box"><h3>План / факт по менеджерам</h3>${tbl(['Менеджер','>План','>Факт','>Просроч.'],by.map(x=>`<tr class="ck ${x[3]>1?'bd':''}" onclick="openMg('${x[0].k}')"><td>${x[0].n}</td><td class="r">${x[1]}</td><td class="r">${x[2]}</td><td class="r">${x[3]}</td></tr>`))}</div>
 <div class="box"><h3>Встречи недели и отчёты <small>отчёт пишет менеджер с телефона сразу после встречи</small></h3>${tbl(['День','Менеджер','Врач / клиника','Что','Статус','Итог встречи'],L.slice(0,26).map(e=>`<tr class="ck ${e.st==='ov'?'bd':''}" onclick="openEv(${e.id})"><td>${WDAYS[e.d]} ${e.t}</td><td>${MG[MK[e.m]].n}</td><td>${esc(CL[e.cl].name)}</td><td>${ETYPE[e.ty]}</td><td>${e.st==='done'?tag('проведена','ok'):e.st==='ov'?tag('нет отчёта','bad'):tag('в плане','s')}</td><td>${esc(e.rep||'—')}</td></tr>`))}
 <div class="btns"><button class="bt r" onclick="remindOv()">Напомнить всем, у кого нет отчёта</button></div></div></div>`};

SC.deals=()=>`${said('Нужна воронка, калькулятор сделки, контрагенты — как было в Битриксе, только под нас.')}${hint('сделка — это путь врача от интереса до регулярных закупок. На каждой стадии — следующий шаг с датой. Сделка без следующего шага подсвечивается: менеджер не может «забыть» клиента.')}
 <div class="kan">${STG.map((s,i)=>{const L=DEALS.filter(d=>d.st===i);return `<div><h4>${s}<span>${L.length} · ${(L.reduce((x,d)=>x+d.sum,0)/1e6).toFixed(1)} млн</span></h4>${L.map(d=>`<div class="dl" onclick="openDeal(${DEALS.indexOf(d)})"><b>${esc(CL[d.cl].name)}</b><small>${MG[MK[d.m]].n} · ${BR[BK[d.br]].n}</small><span class="num">${tg(d.sum)}</span><small>${d.next}</small></div>`).join('')}</div>`}).join('')}</div>
 <div class="btns"><button class="bt" onclick="go('calc')">Калькулятор сделки</button><button class="bt o" onclick="act('deal')">+ Новая сделка</button></div>`;

function calcRows(){return ST.cart.map((x,i)=>{const s=SKU[x[0]];return {i,s,q:x[1],sum:s[2]*x[1],cost:s[3]*x[1]}})}
SC.calc=()=>{const d=DEALS[SELD],c=CL[d.cl],R=calcRows(),sum=R.reduce((a,r)=>a+r.sum,0),cost=R.reduce((a,r)=>a+r.cost,0),dsc=ST.dsc||0,net=sum*(1-dsc/100),nb=R.filter(r=>r.s[0]==='nv').reduce((a,r)=>a+r.q,0),bonus=nb>=20?Math.round(net*.03):0,mar=net-cost+bonus;
 return said('Калькулятор сделки — чтобы менеджер сразу видел цену, скидку и что мы зарабатываем.')+
 `<div class="g31"><div class="box"><h3>Расчёт для ${esc(c.name)} <small>сделка ${d.id} · ${STG[d.st]}</small></h3>${tbl(['Препарат','>Цена','>Кол-во','>Сумма',''],R.map(r=>`<tr><td>${r.s[1]}<br><small style="color:var(--muted)">${BR[BK[r.s[0]]].cat}</small></td><td class="r">${tg(r.s[2])}</td><td class="r">${r.q}</td><td class="r">${tg(r.sum)}</td><td><button class="bt s o" onclick="cq(${r.i},-1)">−</button> <button class="bt s o" onclick="cq(${r.i},1)">+</button></td></tr>`))}
 <div class="lbl">Добавить препарат</div><div class="chips">${SKU.map((s,i)=>`<button onclick="cadd(${i})">${s[1].split(',')[0]}</button>`).join('')}</div>
 <div class="lbl">Скидка</div><div class="chips">${[0,3,5,7,10].map(p=>`<button class="${dsc===p?'on':''}" onclick="cdsc(${p})">${p}%</button>`).join('')}</div>
 ${dsc>7?`<div class="warnbox">Скидка выше 7% — уйдёт на согласование руководителю продаж.</div>`:''}</div>
 <div><div class="box"><h3>Итог</h3><div class="kv"><span>Сумма по прайсу</span><span class="num">${tg(sum)}</span></div><div class="kv"><span>Скидка ${dsc}%</span><span class="num">− ${tg(sum-net)}</span></div><div class="kv"><span><b>К оплате</b></span><span class="num"><b>${tg(net)}</b></span></div><div class="kv"><span>Себестоимость</span><span class="num">${tg(cost)}</span></div><div class="kv"><span>Бонус бренда Neuravia (от 20 фл.)</span><span class="num">${bonus?tg(bonus):'нет · '+nb+' из 20 фл.'}</span></div><div class="kv"><span><b>Маржа</b></span><span class="num"><b>${tg(mar)} · ${pct(mar,net)}%</b></span></div>
 <div class="btns"><button class="bt r" onclick="act('kp')">КП в WhatsApp</button><button class="bt g" onclick="calcOrder()">Оформить заказ</button></div></div>
 <div class="box"><h3>Сделка</h3><div class="kv"><span>Клиент</span><span>${esc(c.name)}</span></div><div class="kv"><span>Менеджер</span><span>${mgOf(c).n}</span></div><div class="kv"><span>Следующий шаг</span><span>${d.next}</span></div></div></div></div>`};

SC.base=()=>{let L=CL.filter(c=>(ST.seg==='all'||c.seg===ST.seg||(ST.seg==='old'&&c.last>45)||(ST.seg==='debt'&&c.debt))&&(ST.city==='all'||c.city===ST.city));if(role==='Менеджер')L=L.filter(c=>c.m==='ay');
 return said('Карточки клиента — чтобы мы понимали, что они покупают и что не покупают. 1С есть, но руководителю неудобно оттуда вытаскивать информацию.')+
 strip([['Врачей и клиник',CL.length,'3 города'],['Сегмент A',CL.filter(c=>c.seg==='A').length,'закупка от 900 тыс/мес'],['Не заказывали 45+ дней',CL.filter(c=>c.last>45).length,'вернуть в работу','rd'],['С долгом',CL.filter(c=>c.debt).length,tg(CL.reduce((a,c)=>a+c.debt,0))]])+
 `<div class="fbt">${[['all','Все'],['A','Сегмент A'],['B','B'],['C','C'],['old','45+ дней без заказа'],['debt','С долгом']].map(x=>`<button class="${ST.seg===x[0]?'on':''}" onclick="setSeg('${x[0]}')">${x[1]}</button>`).join('')} ${['all',...CITIES].map(c=>`<button class="${ST.city===c?'on':''}" onclick="setCity('${c}')">${c==='all'?'Все города':c}</button>`).join('')}</div>
 <div class="box"><h3>${L.length} клиентов <small>показаны первые 40 · история закупок подтягивается из 1С</small></h3>${tbl(['','Клиент','Тип','Город','Менеджер','Покупает','>Среднее в мес','>Посл. заказ','>Долг'],L.slice(0,40).map(c=>`<tr class="ck ${c.last>45?'hl':''}" onclick="openCl(${c.i})"><td><span class="seg ${c.seg}">${c.seg}</span></td><td><b>${esc(c.name)}</b><br><small style="color:var(--muted)">${esc(c.doc)}</small></td><td>${c.type}</td><td>${c.city}</td><td>${mgOf(c).n}</td><td>${brTags(c.buy)}</td><td class="r">${tg(c.avg)}</td><td class="r">${c.last} дн</td><td class="r">${c.debt?tg(c.debt):'—'}</td></tr>`))}</div>`};

function hist(c){SEED=9000+c.i;return MONTHS.map((m,mi)=>{const L=c.buy.map(k=>{const s=SKU.filter(x=>x[0]===k);const q=mi===5?0:ri(0,c.seg==='A'?12:5);return [k,q*s[0][2]]});return [m,L]})}
SC.client=()=>{const c=CL[SELC],m=mgOf(c),H=hist(c),mgb=m.br,not=BR.filter(b=>!c.buy.includes(b.k)).map(b=>b.k);const ev=EV.filter(e=>e.cl===c.i);const w=WA.find(x=>x.cl===c.i);const ord=ORD.filter(o=>o.cl===c.i);
 return `<div class="box"><h3><span class="serif" style="font-size:20px">${esc(c.name)}</span><small>${c.type} · ${c.city} · сегмент <span class="seg ${c.seg}">${c.seg}</span></small></h3>
 <div class="g3"><div><div class="kv"><span>Врач / контакт</span><span>${esc(c.doc||'сама ведёт приём')}</span></div><div class="kv"><span>Телефон / WhatsApp</span><span class="num">${c.ph}</span></div><div class="kv"><span>Менеджер</span><span>${m.n}, ${m.city}</span></div></div>
 <div><div class="kv"><span>Средняя закупка</span><span class="num">${tg(c.avg)} / мес</span></div><div class="kv"><span>Последний заказ</span><span class="num" style="color:${c.last>45?'var(--bad)':'inherit'}">${c.last} дней назад</span></div><div class="kv"><span>Долг</span><span class="num">${c.debt?tg(c.debt)+' · '+c.dOver+' дн':'нет'}</span></div></div>
 <div><div class="kv"><span>Покупает</span><span>${brTags(c.buy)}</span></div><div class="kv"><span>Не покупает</span><span>${brTags(not)}</span></div><div class="kv"><span>Сертификат врача</span><span>${tag('загружен','ok')}</span></div></div></div>
 ${c.last>45?`<div class="warnbox" style="margin-top:12px"><b>Не заказывал ${c.last} дней</b> при обычном цикле 3–4 недели. Менеджеру автоматически поставлена задача: позвонить и выяснить причину.</div>`:''}
 <div class="btns"><button class="bt" onclick="newEv(${c.i})">Запланировать встречу</button><button class="bt o" onclick="act('task')">Задача</button><button class="bt g" onclick="toOrder(${c.i})">Заказ на склад</button><button class="bt o" onclick="go('wa')">WhatsApp</button></div></div>
 <div class="g2"><div class="box"><h3>Закупки по месяцам <small>из 1С, ₸</small></h3>${tbl(['Месяц',...c.buy.map(k=>'>'+BR[BK[k]].n),'>Итого'],H.map(h=>`<tr><td>${h[0]}</td>${h[1].map(x=>`<td class="r">${x[1]?fmt(x[1]):'—'}</td>`).join('')}<td class="r"><b>${fmt(h[1].reduce((a,x)=>a+x[1],0))}</b></td></tr>`))}
 <div class="note">Можно предложить: ${not.slice(0,3).map(k=>BR[BK[k]].n+' ('+BR[BK[k]].cat.toLowerCase()+')').join(', ')} — их менеджер ${mgb.some(k=>not.includes(k))?'ведёт':'не ведёт, передать коллеге'}.</div></div>
 <div><div class="box"><h3>Встречи и задачи</h3>${ev.length?ev.map(e=>`<div class="kv"><span>${WDAYS[e.d]} ${e.t} · ${esc(e.txt)}</span><span>${e.st==='done'?tag('проведена','ok'):e.st==='ov'?tag('нет отчёта','bad'):tag('в плане','s')}</span></div>`).join(''):'<div class="note">На этой неделе встреч нет.</div>'}</div>
 <div class="box"><h3>WhatsApp <small>переписка менеджера сохраняется в карточке</small></h3>${w?w.msgs.map(x=>`<div class="kv"><span>${x[0]==='c'?'Клиент':'Менеджер'}: ${esc(x[2])}</span><span class="num">${x[1]}</span></div>`).join(''):'<div class="kv"><span>Менеджер: Добрый день! Напоминаю про мастер-класс 10.12</span><span class="num">08.12</span></div><div class="kv"><span>Клиент: Спасибо, буду</span><span class="num">08.12</span></div>'}</div>
 <div class="box"><h3>Заказы</h3>${ord.length?ord.map(o=>`<div class="kv"><span>${o.no} · ${o.src}</span><span>${OST[o.st]}</span></div>`).join(''):'<div class="note">Последние заказы — в истории 1С выше.</div>'}</div></div></div>`};

SC.wa=()=>{const w=WA[SELW],c=CL[w.cl],late=waLate();const L=role==='Менеджер'?WA.filter(x=>x.m==='ay'):WA;
 return said('Очень много чатов у менеджера, несколько брендов, много контрагентов. Через какое-то время чат забывается, теряется, задачи теряются. Хочется минимизировать потери и больше прозрачности.')+
 strip([['Чатов сегодня',WA.length*21,'у 15 менеджеров'],['Ждут ответа > 3 ч',late.length,'видит руководитель','rd'],['Среднее время ответа','24 мин','за неделю'],['Подключение','Green API','≈ 5 000 ₸/мес · номера менеджеров']])+
 `<div class="chat"><div class="chl">${L.map(x=>{const lc=x.msgs[x.msgs.length-1][0]==='c'&&x.wait>=3;return `<a class="${x.id===SELW?'on':''} ${lc?'late':''}" onclick="selW(${x.id})"><b>${esc(CL[x.cl].name)}</b><small>${MG[MK[x.m]].n} · ${lc?'ждёт '+String(x.wait).replace('.',',')+' ч':'отвечено'}</small></a>`}).join('')}</div>
 <div class="chm"><div class="kv" style="padding:9px 12px;background:#fff"><span><b>${esc(c.name)}</b> · менеджер ${MG[MK[w.m]].n}</span><span><button class="bt s o" onclick="openCl(${c.i})">Карточка</button></span></div><div class="msgs">${w.msgs.map(x=>`<div class="msg ${x[0]==='m'?'mine':x[0]==='s'?'sys':''}"><p>${esc(x[2])}</p><small>${x[1]}</small></div>`).join('')}</div>
 <div class="wact"><button class="bt s" onclick="waTask()">Задача из сообщения</button><button class="bt s g" onclick="toOrder(${c.i})">Оформить заказ</button><button class="bt s o" onclick="waPass()">Передать коллеге</button></div>
 <div class="chi"><input class="inp" id="win" placeholder="Ответ клиенту — уйдёт с номера менеджера в WhatsApp"><button class="bt r" onclick="waSend()">Отправить</button></div></div></div>
 <div class="note">Переписка идёт с рабочего номера менеджера, как сейчас. Система только сохраняет её в карточку клиента и следит за временем ответа. Если менеджер уволится — все чаты остаются у компании.</div>`};

function stock(i){SEED=500+i;return [ri(4,120),ri(2,60),ri(0,30)]}
function chainH(st){return `<div class="chain">${OST.map((s,i)=>`<span class="${i<st?'dn':i===st?'cu':''}">${s}</span>`).join('')}</div>`}
const SRC={'Менеджер':'s','Интернет-магазин':'r','Kaspi':'warn'};
SC.orders=()=>said('Сейчас передача информации на склад — ручная. Хочется нажать одну кнопочку, чтобы всё отправлялось на склад. Но основной оставить 1С — там формирование всех документов для бухгалтерии.','Так и сделано: портал передаёт заказ, документы — реализация, счёт-фактура — создаются в 1С, а их номера и PDF возвращаются в заказ.')+
 strip([['Заказов сегодня',ORD.filter(o=>o.tm.startsWith('09.12')).length,'все источники'],['Ждут склад',ORD.filter(o=>o.st>=1&&o.st<=3).length,'отправлен · 1С · собран'],['В пути',ORD.filter(o=>o.st===4).length,'отгружены'],['Сумма за 3 дня',mln(ORD.reduce((a,o)=>a+ordSum(o),0)),'по заказам ниже','gd']])+
 `<div class="box"><h3>Заказы <small>цепочка статусов одинакова для заказа менеджера, сайта и Kaspi</small></h3>${ORD.map((o,i)=>`<div style="border-bottom:1px solid var(--line);padding:8px 0"><div class="kv" style="border:0"><span><b class="num">${o.no}</b> · ${tag(o.src,SRC[o.src])} · ${esc(CL[o.cl].name)} · ${o.city} · ${MG[MK[o.m]].n}</span><span class="num">${tg(ordSum(o))} · ${o.tm}</span></div>${chainH(o.st)}<div class="btns" style="margin-top:4px">${o.st<5?`<button class="bt s" onclick="adv(${i})">${OST[o.st+1]} →</button>`:''}<button class="bt s o" onclick="openOrd(${i})">Состав и документы</button></div></div>`).join('')}</div>`;

SC.shop=()=>{const L=ORD.filter(o=>o.src!=='Менеджер');return said('У нас есть интернет-магазин и Kaspi-магазин.','Заказы оттуда падают в портал сами и идут по той же цепочке на склад и в 1С. Клиент-врач закрепляется за своим менеджером — тот видит заказ у себя.')+
 strip([['С сайта за неделю',14,'заказов · 1,9 млн ₸'],['С Kaspi за неделю',23,'заказов · 0,6 млн ₸'],['Новых клиентов с сайта',4,'отданы менеджерам','gd'],['Остатки на сайте и Kaspi','из 1С','обновление каждые 15 мин']])+
 `<div class="g2"><div class="box"><h3>Входящие заказы</h3>${tbl(['Заказ','Источник','Клиент','>Сумма','Статус'],L.map(o=>`<tr class="ck" onclick="openOrd(${ORD.indexOf(o)})"><td class="num">${o.no}</td><td>${tag(o.src,SRC[o.src])}</td><td>${esc(CL[o.cl].name)}</td><td class="r">${tg(ordSum(o))}</td><td>${OST[o.st]}</td></tr>`))}<div class="btns"><button class="bt" onclick="shopIn()">Пришёл новый заказ с сайта</button></div></div>
 <div class="box"><h3>Что происходит с заказом с сайта</h3>${['Покупатель оформил заказ на сайте или в Kaspi','Портал нашёл врача по телефону/БИН или создал нового клиента','Заказ закрепился за менеджером города — ему уведомление','Отправка на склад — одной кнопкой или автоматически, если клиент оплатил','В 1С создаётся заказ покупателя, затем реализация — документы у бухгалтерии','Статус «отгружен» уходит обратно в Kaspi и клиенту в WhatsApp'].map((t,i)=>`<div class="kv"><span><b class="num">${i+1}.</b> ${t}</span></div>`).join('')}</div></div>`};

SC.wh=()=>{const L=ORD.filter(o=>o.st>=1&&o.st<=4);return said('Нажать одной кнопочкой, чтобы это всё на склад отправлялось.')+
 `<div class="g31"><div class="box"><h3>Заявки на отгрузку <small>склады трёх городов · ${L.length} в работе</small></h3>${L.map(o=>{const i=ORD.indexOf(o);return `<div style="border-bottom:1px solid var(--line);padding:8px 0"><div class="kv" style="border:0"><span><b class="num">${o.no}</b> · ${esc(CL[o.cl].name)} · ${o.city}</span><span>${o.items.map(x=>SKU[x[0]][1].split(',')[0]+' × '+x[1]).join('; ')}</span></div>${chainH(o.st)}<div class="btns" style="margin-top:4px">${o.st===1?`<button class="bt s o" disabled>Ждёт реализацию в 1С</button><button class="bt s" onclick="adv(${i})">Провести в 1С (бухгалтер)</button>`:o.st===2?`<button class="bt s g" onclick="adv(${i})">Собрано</button>`:o.st===3?`<button class="bt s g" onclick="adv(${i})">Отгружено курьеру</button>`:`<button class="bt s" onclick="adv(${i})">Доставлено</button>`}</div></div>`}).join('')}</div>
 <div class="box"><h3>Остатки <small>из 1С · Алматы / Астана / Шымкент</small></h3>${tbl(['Препарат','>АЛА','>АСТ','>ШЫМ'],SKU.map((s,i)=>{const a=stock(i);return `<tr class="${a.some(x=>x<5)?'hl':''}"><td>${s[1]}</td>${a.map(x=>`<td class="r">${x}</td>`).join('')}</tr>`}))}<div class="note">Жёлтым — меньше 5 штук на складе города: менеджер видит это при заказе.</div></div></div>`};

SC.edu=()=>{const e=EDU.find(x=>x.id===SELE)||EDU[0];const past=EDU.filter(x=>x.came);SEED=700+e.id;const docs=CL.filter(c=>c.city===e.city).slice(0,e.reg);
 return said('Суперпланировщик с обучениями — чтобы всё было где-то зафиксировано.','Семинары и мастер-классы для врачей: кто записан, кто пришёл, кто после этого купил.')+
 strip([['Семинаров за 3 мес',past.length+'','+'+(EDU.length-past.length)+' впереди'],['Пришли',past.reduce((a,x)=>a+x.came,0),'из '+past.reduce((a,x)=>a+x.reg,0)+' записанных'],['Купили в течение 30 дн',past.reduce((a,x)=>a+x.bought,0),'врачей','gd'],['Закупки после семинаров',mln(past.reduce((a,x)=>a+x.sum,0)),'отслеживаем по 1С']])+
 `<div class="g13"><div class="box"><h3>Календарь обучений</h3>${EDU.map(x=>`<div class="pc ${x.id===SELE?'done':''}" onclick="selE(${x.id})"><div><b>${x.d} · ${x.city}</b><small>${esc(x.topic)}</small><small>${BR[BK[x.br]].n} · ${x.tr}</small></div><span class="num">${x.came?x.came+'/'+x.reg:x.reg+' зап.'}</span></div>`).join('')}<button class="bt o" onclick="act('newedu')">+ Семинар</button></div>
 <div class="box"><h3>${esc(e.topic)} <small>${e.d} · ${e.city} · ${BR[BK[e.br]].n}</small></h3>
 ${e.came?strip([['Записались',e.reg],['Пришли',e.came,pct(e.came,e.reg)+'%'],['Купили',e.bought,pct(e.bought,e.came)+'% пришедших','gd'],['Сумма',mln(e.sum)]]):`<div class="hint">Семинар впереди. Приглашения уходят в WhatsApp с номера менеджера, за день — напоминание.</div>`}
 ${tbl(['Врач / клиника','Менеджер','Статус','После семинара'],docs.slice(0,12).map((c,i)=>`<tr class="ck" onclick="openCl(${c.i})"><td>${esc(c.name)}</td><td>${mgOf(c).n}</td><td>${e.came?(i<e.came*12/e.reg?tag('пришёл','ok'):tag('не пришёл','bad')):tag('записан','s')}</td><td>${e.came&&i<e.bought*12/e.reg?'заказ '+tg(ri(180,900)*1000):'—'}</td></tr>`))}
 <div class="btns">${e.came?`<button class="bt" onclick="act('eduTasks')">Задачи менеджерам по непришедшим</button>`:`<button class="bt r" onclick="act('invite')">Разослать приглашения</button><button class="bt o" onclick="act('mark')">Отметить пришедших</button>`}</div></div></div>`};

SC.kpi=()=>said('Хочется больше прозрачности — кто что делает и что из этого выходит.')+
 `<div class="box"><h3>Менеджеры · ноябрь и текущая неделя <small>красным — ниже нормы</small></h3>${tbl(['Менеджер','Город','>Встречи факт / план','>Отчёты','>Продажи ноября','>План','>%','>Новых врачей','>Ответ в WA','>Ждут ответа'],KP.map(k=>{const p=pct(k.sales,k.pl);return `<tr class="ck ${p<85||k.resp>60?'bd':''}" onclick="openMg('${k.m.k}')"><td><b>${k.m.n}</b></td><td>${k.m.city}</td><td class="r">${k.fact} / ${k.plan}</td><td class="r">${pct(k.rep,k.fact)}%</td><td class="r">${tg(k.sales)}</td><td class="r">${tg(k.pl)}</td><td class="r">${p}%</td><td class="r">${k.newc}</td><td class="r">${k.resp} мин</td><td class="r">${k.wl}</td></tr>`}))}</div>
 <div class="g2"><div class="box"><h3>Лидер недели</h3><div class="kv"><span>Айгерим · Алматы</span><span>110% плана, 13 встреч из 14, ответ 12 мин</span></div><div class="note">Показатели считаются сами: встречи — из планировщика, продажи — из 1С, ответ — из WhatsApp.</div></div>
 <div class="box"><h3>Нужна помощь</h3><div class="kv"><span>Асель · Алматы</span><span>70% плана, 4 отчёта из 7 встреч, ответ 96 мин</span></div><div class="btns"><button class="bt s" onclick="openMg('as')">Неделя Асель</button><button class="bt s o" onclick="act('oneonone')">Назначить разбор 1:1</button></div></div></div>`;

SC.brands=()=>{const nov=BR.map((b,bi)=>CITIES.map((c,ci)=>SALES[bi][ci][4]));const tot=nov.reduce((a,r)=>a+r.reduce((x,y)=>x+y,0),0);
 return strip([['Продажи ноября',mln(tot),'все бренды, 3 города'],['Рост к июлю',pct(salesM(4)-salesM(0),salesM(0))+'%','',"gd"],['Доля Neuravia',pct(nov[0].reduce((a,b)=>a+b,0),tot)+'%','ботулотоксин'],['Активных врачей',CL.filter(c=>c.last<=45).length,'заказывали за 45 дней']])+
 `<div class="g2"><div class="box"><h3>Бренд × город · ноябрь</h3>${tbl(['Бренд','Категория',...CITIES.map(c=>'>'+c),'>Итого','Доля'],BR.map((b,bi)=>{const s=nov[bi].reduce((a,x)=>a+x,0);return `<tr><td><b style="color:${b.c}">${b.n}</b></td><td>${b.cat}</td>${nov[bi].map(x=>`<td class="r">${mln(x)}</td>`).join('')}<td class="r"><b>${mln(s)}</b></td><td style="min-width:90px">${bar(pct(s,tot)*2.2)}</td></tr>`}))}</div>
 <div class="box"><h3>Динамика по месяцам <small>млн ₸</small></h3>${chart(MONTHS.slice(0,5).map((x,i)=>salesM(i)),MONTHS.slice(0,5))}<div class="note">Финмодель (доход, расход, прогноз, как делали дистрибьютору косметики) — обсуждаем на втором этапе вместе с бухгалтерией.</div></div></div>
 <div class="box"><h3>Города</h3>${tbl(['Город','>Менеджеров','>Врачей','>Продажи ноября','>Средний чек'],CITIES.map((c,ci)=>{const s=BR.reduce((a,b,bi)=>a+SALES[bi][ci][4],0);return `<tr><td>${c}</td><td class="r">${MG.filter(m=>m.ci===ci).length}</td><td class="r">${CL.filter(x=>x.ci===ci).length}</td><td class="r">${mln(s)}</td><td class="r">${tg(s/CL.filter(x=>x.ci===ci&&x.last<=30).length)}</td></tr>`}))}</div>`};

SC.debt=()=>{const L=CL.filter(c=>c.debt).sort((a,b)=>b.dOver-a.dOver);return strip([['Дебиторка',mln(L.reduce((a,c)=>a+c.debt,0)),L.length+' клиентов'],['Просрочка > 30 дн',L.filter(c=>c.dOver>30).length,tg(L.filter(c=>c.dOver>30).reduce((a,c)=>a+c.debt,0)),'rd'],['Оплаты сегодня','6','разнесены из 1С','gd'],['Отгрузка должникам','по правилу','> 45 дн — только по предоплате']])+
 `<div class="box"><h3>Должники <small>суммы из 1С · напоминание уходит с номера менеджера</small></h3>${tbl(['Клиент','Город','Менеджер','>Долг','>Просрочка',''],L.slice(0,25).map(c=>`<tr class="${c.dOver>30?'bd':''}"><td class="ck" onclick="openCl(${c.i})"><b>${esc(c.name)}</b></td><td>${c.city}</td><td>${mgOf(c).n}</td><td class="r">${tg(c.debt)}</td><td class="r">${c.dOver} дн</td><td><button class="bt s o" onclick="act('remind')">Напомнить</button></td></tr>`))}</div>`};

/* телефон менеджера */
function phone(tab,body){return `<div class="phone"><div class="pbar"><span>14:52</span><span>Люмера · Айгерим</span><span>4G</span></div><div class="pbody">${body}</div><div class="ptabs"><a class="${tab==='mday'?'on':''}" onclick="go('mday')">Мой день</a><a class="${tab==='mrep'?'on':''}" onclick="go('mrep')">Отчёт</a><a class="${tab==='morder'?'on':''}" onclick="go('morder')">Заказ</a></div></div>`}
SC.mday=()=>{const L=evOf('ay',TD),wk=evOf('ay');return `<div class="phwrap">${phone('mday',`<div class="serif" style="font-size:18px;font-weight:600">Среда, 9 декабря</div><div class="note" style="margin:0 0 8px">${L.filter(e=>e.st==='done').length} из ${L.length} сделано · план недели утверждён</div>${L.map(e=>`<div class="pc ${e.st==='done'?'done':''}" onclick="${e.st==='done'?`openEv(${e.id})`:`repFor(${e.id})`}"><span class="pt">${e.t}</span><div style="flex:1"><b>${esc(CL[e.cl].name)}</b><small>${ETYPE[e.ty]} · ${esc(e.txt)}</small></div>${e.st==='done'?tag('✓','ok'):tag('отчёт','r')}</div>`).join('')}
 <div class="lbl">Позже на неделе</div>${wk.filter(e=>e.d>TD).map(e=>`<div class="pc" onclick="openEv(${e.id})"><span class="pt">${WDAYS[e.d].slice(0,2)}</span><div style="flex:1"><b>${esc(CL[e.cl].name)}</b><small>${esc(e.txt)}</small></div></div>`).join('')}
 <div class="lbl">Клиенты, которых пора вернуть</div><div class="pc miss" onclick="openCl(17)"><div><b>«Белый Лотос»</b><small>58 дней без заказа · Mezalis, Dermalun</small></div></div>
 <button class="bt bigb" onclick="newEv()">+ Дело в план</button>`)}
 <div>${said('Чтобы сам менеджер не терялся.')}<div class="box"><h3>Что видит менеджер утром</h3><div class="kv"><span>Встречи и задачи дня по времени, с адресом клиники</span></div><div class="kv"><span>Красным — то, что вчера не закрыто отчётом</span></div><div class="kv"><span>Клиенты, которые давно не заказывали, — система подсказывает сама</span></div><div class="kv"><span>Чаты WhatsApp без ответа — прямо в карточке клиента</span></div><div class="note">Работает в браузере телефона, без установки приложения. Значок на экране — как у обычного приложения.</div></div></div></div>`};
SC.mrep=()=>{const e=EV.find(x=>x.id===(ST.repId||AY[3].id));const c=CL[e.cl];const R=ST.rep;
 return `<div class="phwrap">${phone('mrep',`<div class="serif" style="font-size:17px;font-weight:600">Отчёт о встрече</div><div class="note" style="margin:0 0 6px">${esc(c.name)} · ${WDAYS[e.d]} ${e.t} · ${esc(e.txt)}</div>
 <div class="lbl">Итог</div><div class="chips">${['Договорились о заказе','Взяли образцы','Думают','Нужен расчёт','Отказ'].map(x=>`<button class="${R.res===x?'on':''}" onclick="rset('res','${x}')">${x}</button>`).join('')}</div>
 <div class="lbl">Интерес врача</div><div class="stars">${[1,2,3,4,5].map(n=>`<button class="${R.stars>=n?'on':''}" onclick="rset('stars',${n})">${n}</button>`).join('')}</div>
 <div class="lbl">Следующий шаг</div><div class="chips">${['Звонок через 3 дня','Встреча через неделю','Отправить КП','Записать на семинар'].map(x=>`<button class="${R.next===x?'on':''}" onclick="rset('next','${x}')">${x}</button>`).join('')}</div>
 <div class="lbl">Комментарий</div><input class="inp" id="rcom" placeholder="Можно надиктовать голосом">
 <button class="bt r bigb" onclick="repSave()">Сохранить отчёт · 30 секунд</button>`)}
 <div>${said('Контролировать встречи — что было, где, что запланировано.')}<div class="box"><h3>Что происходит после сохранения</h3><div class="kv"><span>Встреча в планировщике становится «проведена» с итогом</span></div><div class="kv"><span>Следующий шаг сам ставится в план менеджера с датой</span></div><div class="kv"><span>Итог виден в карточке врача и у руководителя на пульте</span></div><div class="kv"><span>«Записать на семинар» — врач попадает в список ближайшего обучения</span></div></div></div></div>`};
SC.morder=()=>{const c=CL[ST.oc!=null?ST.oc:10];const sum=ST.cart.reduce((a,x)=>a+SKU[x[0]][2]*x[1],0);
 return `<div class="phwrap">${phone('morder',`<div class="serif" style="font-size:17px;font-weight:600">Заказ клиента</div><div class="note" style="margin:0 0 6px">${esc(c.name)} · ${c.city}${c.debt?` · <b style="color:var(--bad)">долг ${tg(c.debt)}</b>`:''}</div>
 ${ST.cart.map((x,i)=>`<div class="pc"><div style="flex:1"><b>${SKU[x[0]][1]}</b><small>${tg(SKU[x[0]][2])} · остаток ${c.city}: ${stock(x[0])[c.ci]}${stock(x[0])[c.ci]<5?' — мало':''}</small></div><button class="bt s o" onclick="cq(${i},-1)">−</button><b class="num">${x[1]}</b><button class="bt s o" onclick="cq(${i},1)">+</button></div>`).join('')}
 <div class="chips">${SKU.slice(0,8).map((s,i)=>`<button onclick="cadd(${i})">+ ${s[1].split(',')[0]}</button>`).join('')}</div>
 <div class="kv"><span><b>Итого</b></span><span class="num"><b>${tg(sum)}</b></span></div>
 <button class="bt g bigb" onclick="sendWh()">Отправить на склад</button>
 ${ST.ordNew?`<div class="lbl">Заказ ${ST.ordNew}</div>${chainH(ORD.find(o=>o.no===ST.ordNew).st)}`:''}`)}
 <div>${said('Нажать одной кнопочкой, чтобы это всё на склад отправлялось.')}<div class="box"><h3>Одна кнопка вместо переписки со складом</h3><div class="kv"><span>Заказ уходит на склад города и в 1С (заказ покупателя)</span></div><div class="kv"><span>Бухгалтер проводит реализацию в 1С — номер и PDF накладной возвращаются в заказ</span></div><div class="kv"><span>Склад отмечает «собрано», «отгружено» — менеджер и клиент видят статус</span></div><div class="kv"><span>Если у клиента просроченный долг — предупреждение до отправки</span></div></div></div></div>`};

SC.onec=()=>said('Я бы всё-таки хотела оставить основной 1С, где идёт формирование всех документов бухгалтерии.','Так и делаем: склад и документы живут в 1С, портал — для продаж, встреч и контроля.')+
 `<div class="g2"><div class="box"><h3>Из 1С в портал</h3>${['Клиенты-контрагенты и их реквизиты','Номенклатура и цены','Остатки по складам трёх городов — каждые 15 минут','Реализации: история закупок каждого врача','Оплаты и долги — в карточку и дебиторку'].map(x=>`<div class="kv"><span>${x}</span><span>${tag('авто','ok')}</span></div>`).join('')}</div>
 <div class="box"><h3>Из портала в 1С</h3>${['Заказ покупателя — по кнопке «на склад»','Новый клиент с сайта или Kaspi — контрагент','Заказы интернет-магазина и Kaspi','Статусы склада: собрано, отгружено'].map(x=>`<div class="kv"><span>${x}</span><span>${tag('авто','ok')}</span></div>`).join('')}<div class="note">Реализацию, счёт-фактуру и ЭСФ бухгалтер проводит в 1С, как сейчас. Конфигурацию 1С не переделываем.</div></div></div>
 <div class="box"><h3>Журнал обмена · сегодня</h3><div class="log">${LOG.map(x=>`<div class="${x[1]}">${x[0]}  ${esc(x[2])}</div>`).join('')}</div><div class="btns"><button class="bt" onclick="sync()">Обновить сейчас</button></div></div>`;

SC.launch=()=>`<div class="strip"><div><small>Портал</small><b>2 500 000 ₸</b><i>стандартный пакет</i></div><div><small>Интеграция 1С</small><b>800 000 ₸</b><i>двусторонний обмен</i></div><div class="gd"><small>Итого</small><b>3 300 000 ₸</b><i>без абонплаты</i></div><div><small>Срок</small><b>4–6 недель</b><i>с правками</i></div></div>
 <div class="plan"><div><h4>1 · Старт — 10%</h4><b class="num">330 000 ₸</b><div class="note">Утверждаем демо и состав, готовим сервер</div></div><div class="cur"><h4>2 · Портал на вашем сервере — 45%</h4><b class="num">1 485 000 ₸</b><div class="note">Клиенты, планировщик, воронка, WhatsApp, заказы — на ваших данных</div></div><div><h4>3 · Сдача — 45%</h4><b class="num">1 485 000 ₸</b><div class="note">1С, сайт и Kaspi, аналитика, обучение команды</div></div></div>
 <div class="g2" style="margin-top:16px"><div class="box"><h3>Ваши расходы</h3><div class="kv"><span>Домен</span><span>≈ 10 $ в год</span></div><div class="kv"><span>Сервер</span><span>5–10 $ в месяц</span></div><div class="kv"><span>WhatsApp через Green API (рекомендуем)</span><span>≈ 5 000 ₸ / мес</span></div><div class="kv"><span>Wazzup</span><span>≈ 36 000 ₸ / мес</span></div><div class="kv"><span>Официальный WhatsApp Business API</span><span>за сообщения</span></div></div>
 <div class="box"><h3>Сопровождение</h3><div class="kv"><span>3 месяца после сдачи</span><span>бесплатно</span></div><div class="kv"><span>Дальше — по необходимости</span><span>20 $ / час</span></div><div class="kv"><span>Код и данные</span><span>ваши</span></div><div class="note">Второй этап — разговор с бухгалтерией и другими отделами: что ещё автоматизировать.</div></div></div>`;

/* ---------- действия ---------- */
const ACT={deal:'Новая сделка: выберите врача, бренд и следующий шаг — без следующего шага сделку не сохранить.',kp:'КП с расчётом ушло клиенту в WhatsApp PDF-файлом с номера менеджера. Копия — в карточке.',task:'Задача создана: срок, ответственный, клиент. Не исчезнет, пока не закроют.',newedu:'Новый семинар: дата, город, бренд, тренер, лимит мест — менеджеры приглашают своих врачей.',eduTasks:'Менеджерам ушли задачи: позвонить непришедшим врачам и предложить следующий семинар.',invite:'Приглашения ушли 16 врачам в WhatsApp с номеров их менеджеров. Напоминание — за день.',mark:'Отмечено 14 пришедших из 16. Двум непришедшим — задача менеджеру.',oneonone:'Разбор 1:1 с Асель поставлен на четверг 10.12, 9:30 — в её плане и в вашем.',remind:'Напоминание о долге ушло клиенту в WhatsApp с номера менеджера.'};
function act(k){toast(ACT[k]||'Готово.')}
function openCl(i){SELC=i;if(!allowed('client')){toast('Этой роли карточка клиента недоступна.');return}go('client')}
function setCity(c){ST.city=c;build()}
function setSeg(s){ST.seg=s;build()}
function selW(i){SELW=i;build()}
function selE(i){SELE=i;build()}
function openMg(k){const m=MG[MK[k]],L=evOf(k),kp=KP[MK[k]];openM(m.n+' · '+m.city,`бренды: ${m.br.map(b=>BR[BK[b]].n).join(', ')} · клиентов: ${mgCl(k).length}`,`${strip([['Встречи недели',L.filter(e=>e.st==='done').length+' / '+L.length],['Просрочено',L.filter(e=>e.st==='ov').length,'','rd'],['План ноября',pct(kp.sales,kp.pl)+'%'],['Ответ в WA',kp.resp+' мин']])}${tbl(['День','Дело','Клиент','Статус'],L.map(e=>`<tr class="${e.st==='ov'?'bd':''}"><td>${WDAYS[e.d]} ${e.t}</td><td>${esc(e.txt)}</td><td>${esc(CL[e.cl].name)}</td><td>${e.st==='done'?'✓ '+esc(e.rep||'сделано'):e.st==='ov'?'нет отчёта':'в плане'}</td></tr>`))}<div class="btns">${APR[k]?'':`<button class="bt" onclick="apr1('${k}')">Утвердить план</button>`}<button class="bt o" onclick="closeM();act('oneonone')">Разбор 1:1</button></div>`)}
function apr1(k){APR[k]=true;closeM();build();toast(MG[MK[k]].n+': план недели утверждён. Менеджер видит отметку у себя.')}
function approveAll(){let n=0;MG.forEach(m=>{if(!APR[m.k]&&m.k!=='as'){APR[m.k]=true;n++}});build();toast(n?`Утверждено планов: ${n}. Асель план не сдала — ей ушло напоминание.`:'Все сданные планы уже утверждены. Асель план не сдала — ей ушло напоминание.')}
function openEv(id){const e=EV.find(x=>x.id===id),c=CL[e.cl];openM(`${esc(e.txt)}`,`${WDAYS[e.d]} ${e.t} · ${MG[MK[e.m]].n} · ${esc(c.name)}`,`<div class="kv"><span>Статус</span><span>${e.st==='done'?'проведена':e.st==='ov'?'просрочена — нет отчёта':'в плане'}</span></div><div class="kv"><span>Итог</span><span>${esc(e.rep||'—')}</span></div><div class="kv"><span>Клиент</span><span>${esc(c.name)}, ${c.city}</span></div><div class="btns">${e.st!=='done'?`<button class="bt r" onclick="closeM();repFor(${e.id})">Заполнить отчёт</button><button class="bt o" onclick="moveEv(${e.id})">Перенести на завтра</button>`:''}<button class="bt o" onclick="closeM();openCl(${c.i})">Карточка клиента</button></div>`)}
function moveEv(id){const e=EV.find(x=>x.id===id);e.d=Math.min(4,Math.max(e.d,TD)+1);e.st='plan';closeM();build();toast('Перенесено на '+WDAYS[e.d]+'. Перенос виден руководителю в истории дела.')}
function newEv(ci){const c=CL[ci!=null?ci:SELC];openM('Новое дело в план',esc(c.name),`<label class="lbl">Тип</label><div class="chips">${Object.values(ETYPE).map((t,i)=>`<button class="${i===0?'on':''}">${t}</button>`).join('')}</div><label class="lbl">Когда</label><div class="chips">${WDAYS.slice(TD).map((d,i)=>`<button class="${i===1?'on':''}">${d}</button>`).join('')}</div><label class="lbl">Что</label><input class="inp" value="Встреча: новые филлеры"><div class="btns"><button class="bt r" onclick="addEv(${c.i})">Добавить</button></div>`)}
function addEv(ci){EV.push({id:EID++,m:CL[ci].m,d:TD+1,t:'12:00',ty:'mt',cl:ci,txt:'Встреча: новые филлеры',st:'plan',rep:''});closeM();build();toast('Дело добавлено в план на '+WDAYS[TD+1]+'. Руководитель видит его в планировщике.')}
function remindOv(){const n=new Set(EV.filter(e=>e.st==='ov').map(e=>e.m)).size;toast(`Напоминание ушло ${n} менеджерам: закрыть встречи отчётом до 18:00.`)}
function openDeal(i){SELD=i;const d=DEALS[i],c=CL[d.cl];openM('Сделка '+d.id+' · '+esc(c.name),`${STG[d.st]} · ${MG[MK[d.m]].n} · ${BR[BK[d.br]].n}`,`<div class="kv"><span>Сумма</span><span class="num">${tg(d.sum)}</span></div><div class="kv"><span>Следующий шаг</span><span>${d.next}</span></div><div class="kv"><span>В стадии</span><span>${d.days} дн</span></div><div class="btns">${d.st<4?`<button class="bt" onclick="dAdv(${i})">→ ${STG[d.st+1]}</button>`:''}<button class="bt o" onclick="closeM();go('calc')">Калькулятор</button><button class="bt o" onclick="closeM();openCl(${c.i})">Карточка</button></div>`)}
function dAdv(i){DEALS[i].st++;closeM();build();toast('Сделка перешла в «'+STG[DEALS[i].st]+'». Следующий шаг — обязателен.')}
function cq(i,d){ST.cart[i][1]+=d;if(ST.cart[i][1]<=0)ST.cart.splice(i,1);if(!ST.cart.length)ST.cart.push([0,1]);build()}
function cadd(i){const x=ST.cart.find(y=>y[0]===i);if(x)x[1]++;else ST.cart.push([i,1]);build()}
function cdsc(p){ST.dsc=p;build()}
function calcOrder(){ST.oc=DEALS[SELD].cl;sendWh(true)}
function toOrder(ci){ST.oc=ci;ST.ordNew=null;if(allowed('morder'))go('morder');else{sendWh(true)}}
function sendWh(fromCalc){const ci=ST.oc!=null?ST.oc:10;const no='ЛМ-'+(2472+ORD.length-10);ORD.unshift({no,src:'Менеджер',cl:ci,m:CL[ci].m,items:ST.cart.map(x=>[x[0],x[1]]),st:1,tm:'09.12 · 14:53',city:CL[ci].city});ST.ordNew=no;LOG.unshift(['14:53','o',`Заказ ${no} → 1С: заказ покупателя создан, склад ${CL[ci].city} получил заявку`]);build();toast(`Заказ ${no} отправлен на склад${CL[ci].debt?' (у клиента долг — руководитель видит предупреждение)':''}. В 1С создан заказ покупателя.`)}
function adv(i){const o=ORD[i];if(o.st<5)o.st++;if(o.st===2)LOG.unshift(['14:54','o',`Реализация по ${o.no} проведена в 1С, накладная PDF в заказе`]);build();toast(`${o.no}: ${OST[o.st]}. Менеджер видит статус, клиенту ушло сообщение в WhatsApp.`)}
function openOrd(i){const o=ORD[i];openM('Заказ '+o.no,`${o.src} · ${esc(CL[o.cl].name)} · ${o.tm}`,`${tbl(['Препарат','>Кол-во','>Цена','>Сумма'],o.items.map(x=>`<tr><td>${SKU[x[0]][1]}</td><td class="r">${x[1]}</td><td class="r">${tg(SKU[x[0]][2])}</td><td class="r">${tg(SKU[x[0]][2]*x[1])}</td></tr>`))}${chainH(o.st)}<div class="kv"><span>Документ 1С</span><span>${o.st>=2?'Реализация 0000-'+(1270+i)+' · PDF':'появится после проведения в 1С'}</span></div>`)}
function shopIn(){const no='ЛМ-'+(2472+ORD.length-10);ORD.unshift({no,src:'Интернет-магазин',cl:88,m:CL[88].m,items:[[6,2],[11,1]],st:1,tm:'09.12 · 14:55',city:CL[88].city});build();toast(`С сайта пришёл заказ ${no}: врач найден по телефону, закреплён за менеджером ${mgOf(CL[88]).n}, отправлен на склад.`)}
function waSend(){const i=document.getElementById('win');const v=(i&&i.value||'').trim()||'Добрый день! Уточню и отвечу в течение 15 минут.';WA[SELW].msgs.push(['m','14:56',v]);WA[SELW].wait=0;build();toast('Ответ ушёл в WhatsApp с номера менеджера и сохранён в карточке клиента.')}
function waTask(){const w=WA[SELW];WA[SELW].msgs.push(['s','14:56','Создана задача: «'+w.msgs[w.msgs.length-1][2].slice(0,50)+'» — до завтра 12:00']);build();toast('Сообщение стало задачей менеджеру — с клиентом, сроком и ссылкой на чат.')}
function waPass(){const w=WA[SELW];const ms=MG.filter(m=>m.city===MG[MK[w.m]].city&&m.k!==w.m);w.m=ms[0].k;w.msgs.push(['s','14:57','Чат передан: '+ms[0].n]);build();toast('Чат передан '+ms[0].n+'. Вся переписка осталась в карточке.')}
function repFor(id){ST.repId=id;ST.rep={stars:0,res:'',next:''};if(allowed('mrep'))go('mrep');else openEv(id)}
function rset(k,v){ST.rep[k]=v;build()}
function repSave(){const e=EV.find(x=>x.id===(ST.repId||AY[3].id));const R=ST.rep;e.st='done';e.rep=(R.res||'Встреча проведена')+(R.stars?', интерес '+R.stars+'/5':'')+(R.next?' · дальше: '+R.next:'');if(R.next)EV.push({id:EID++,m:e.m,d:Math.min(4,e.d+(R.next.includes('недел')?2:1)),t:'11:00',ty:R.next.includes('Звонок')?'cl':R.next.includes('КП')?'ts':R.next.includes('семинар')?'ed':'mt',cl:e.cl,txt:R.next,st:'plan',rep:''});ST.rep={stars:0,res:'',next:''};go('mday');toast('Отчёт сохранён. Встреча закрыта, следующий шаг уже в плане. Руководитель видит итог на пульте.')}
function sync(){LOG.unshift(['14:58','o','Ручное обновление: остатки, оплаты и реализации подтянуты из 1С']);build();toast('Обмен с 1С выполнен.')}

/* ---------- движок ---------- */
function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${esc(k)}')"><div class="rav">${v.av}</div><div><b>${esc(k)}</b><span>${esc(v.n)} · ${esc(v.note)}</span></div></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option>${esc(k)}</option>`).join('')}
function enter(k){role=ROLES[k]?k:'Руководитель продаж';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');document.getElementById('rsel').value=role;document.getElementById('me').textContent=ROLES[role].av;if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role;if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`Роль <b>${esc(role)}</b>: ${esc(ROLES[role].note)}.`)}
function buildNav(){const late=waLate().length,ov=EV.filter(e=>e.st==='ov').length;
 document.getElementById('nav').innerHTML=SEC.filter(s=>s.sub.some(x=>allowed(x[0]))).map(s=>{const first=s.sub.find(x=>allowed(x[0]))[0];const b=s.k==='sale'&&ov?ov:s.k==='cli'&&late?late:0;return `<a class="ri ${SECOF[cur]===s.k?'on':''}" onclick="go('${first}')">${s.n}${b?`<em>${b}</em>`:''}</a>`}).join('');
 const S=SEC.find(x=>x.k===SECOF[cur]);document.getElementById('subs').innerHTML=S.sub.filter(x=>allowed(x[0])).map(x=>`<a class="${x[0]===cur?'on':''}" onclick="go('${x[0]}')">${esc(x[1])}</a>`).join('');
 document.getElementById('crumb').innerHTML=`${esc(S.n)} / <b>${esc(SUBN[cur])}</b> · ${esc(role)}, ${esc(ROLES[role].n)}`}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];buildNav();document.getElementById('ttl').textContent=SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();try{history.replaceState(null,'','?s='+cur+(location.search.match(/[?&]k=[^&]*/)?'&'+location.search.match(/[?&](k=[^&]*)/)[1]:''))}catch(e){}}
function go(k){if(!allowed(k)){toast('Этой роли раздел недоступен — так работают права. Переключите роль.');return}cur=k;build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(m){const t=document.getElementById('toast');t.innerHTML=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6500)}
const TOUR=[
 ['plan','Менеджер','Понедельник: Айгерим ставит неделю — встречи, презентации, мастер-класс, задачи.'],
 ['plan','Руководитель продаж','Диана видит планы всех 15 менеджеров и утверждает одной кнопкой. Просроченное — красным.',()=>approveAll()],
 ['mday','Менеджер','Утро среды: в телефоне день по часам, красным — что требует отчёта.'],
 ['mrep','Менеджер','После встречи — отчёт за 30 секунд: итог, интерес, следующий шаг.',()=>{ST.rep={stars:4,res:'Договорились о заказе',next:'Звонок через 3 дня'}}],
 ['client','Руководитель продаж','Итог встречи, закупки из 1С и переписка WhatsApp — в карточке врача.',()=>{SELC=10}],
 ['morder','Менеджер','Заказ клиента — и одна кнопка «Отправить на склад».',()=>{ST.oc=10;sendWh()}],
 ['wh','Склад','Склад видит заявку, бухгалтер проводит реализацию в 1С, склад отмечает «собрано».'],
 ['orders','Руководитель продаж','Цепочка статусов одинаковая для заказов менеджера, сайта и Kaspi.'],
 ['wa','Руководитель продаж','WhatsApp-центр: чаты, где клиент ждёт ответа больше 3 часов, подсвечены.'],
 ['kpi','Руководитель продаж','KPI считается сам: встречи — из планировщика, продажи — из 1С, ответ — из WhatsApp.'],
 ['brands','Собственник','Собственник видит продажи по брендам и городам без выгрузок из 1С.']
];
let ti=-1,tRun=false,tTo=null;function tour(){if(tRun){tRun=false;clearTimeout(tTo);return}tRun=true;ti=-1;step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast('Сценарий закончен — всё можно нажимать самому.');return}const [k,r,m,f]=TOUR[ti];if(role!==r){role=r;document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role}if(f){try{f()}catch(e){}}cur=k;build();window.scrollTo(0,0);setTimeout(()=>toast('<b>'+m+'</b>'),40);tTo=setTimeout(step,6000)}
function stopTour(){tRun=false;clearTimeout(tTo)}
(function(){renderRoles();document.getElementById('rsel').addEventListener('change',e=>switchRole(e.target.value));document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeM();stopTour()}});
 let q='';try{q=new URLSearchParams(location.search).get('s')||''}catch(e){}
 if(q&&SECOF[q]){const pref={mday:'Менеджер',mrep:'Менеджер',morder:'Менеджер',wh:'Склад',brands:'Собственник',launch:'Собственник'};const r=pref[q]||'Руководитель продаж';cur=q;enter(r)}})();
