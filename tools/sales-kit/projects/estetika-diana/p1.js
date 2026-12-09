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
