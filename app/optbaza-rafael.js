/* Береке Опт · демо для Рафаэля Нарзиева (оптовая база продуктов + соки). Pllato, 28.12.2026.
   Компания, товары, люди, суммы — вымышленные. Цитаты — со встречи 28.12.2026. Состояние — localStorage браузера. */
'use strict';
const TODAY='2026-12-28',NOW='10:20';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=n=>Math.round(+n||0).toLocaleString('ru-RU').replace(/,/g,' ');
const tg=n=>fmt(n)+' ₸';
const mln=n=>(Math.round((+n||0)/100000)/10).toLocaleString('ru-RU')+' млн ₸';
const D0=s=>new Date(s+'T12:00:00');
const addD=(s,n)=>{const d=D0(s);d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)};
const days=(a,b=TODAY)=>Math.round((D0(a)-D0(b))/864e5);
const dt=s=>{if(!s)return '—';const [y,m,d]=s.split('-');return d+'.'+m+'.'+y.slice(2)};
const pct=n=>Math.round(n)+'%';
const pl=(n,a,b,c)=>{const m=n%10,h=n%100;return n+' '+(m===1&&h!==11?a:m>=2&&m<=4&&(h<12||h>14)?b:c)};
let rnd=7;const R=()=>(rnd=(rnd*16807)%2147483647)/2147483647;
const pick=a=>a[Math.floor(R()*a.length)];

/* ---------- меню и роли ---------- */
const SEC=[
 {k:'b',c:'01',n:'Пульт',sub:[['dash','Пульт собственника'],['money','Деньги на складе']]},
 {k:'e',c:'02',n:'Сроки годности',sub:[['exp','Сроки и пороги'],['promo','Акции на истекающее']]},
 {k:'w',c:'03',n:'Склады',sub:[['map','Карта складов'],['stock','Остатки и партии'],['recv','Приёмка и размещение'],['inv','Инвентаризация']]},
 {k:'s',c:'04',n:'Сборка и отгрузка',sub:[['wave','Сводная заявка'],['pick','Сборка по штрихкоду'],['check','Контроль погрузки'],['trips','Рейсы и фуры'],['drv','Водитель'],['claims','Расхождения']]},
 {k:'t',c:'05',n:'Торговые',sub:[['orders','Заявки магазинов'],['tps','Торговые представители'],['tpapp','Приложение торгового'],['shops','Магазины и долги'],['prices','Прайсы']]},
 {k:'j',c:'06',n:'Соки «Шырын»',sub:[['prod','Выпуск партий'],['recipe','Рецептуры и сырьё']]},
 {k:'a',c:'07',n:'Аналитика',sub:[['abc','ABC и оборачиваемость'],['reorder','Автозаказ поставщикам'],['sales','Продажи']]},
 {k:'y',c:'08',n:'Система',sub:[['onec','Обмен с 1С · опция'],['rights','Роли и права'],['log','Журнал действий'],['meet','Со встречи → в демо'],['cost','Стоимость и этапы']]}
];
const SC={},CARD={};
const SECOF={},SUBN={},ALL=[];SEC.forEach(s=>s.sub.forEach(x=>{SECOF[x[0]]=s.k;SUBN[x[0]]=x[1];ALL.push(x[0])}));
const ROLES={
 'Директор базы':{av:'РН',n:'Рафаэль Нарзиев',note:'всё: склады, сборка, торговые, соки, аналитика',s:ALL.slice()},
 'Собственник':{av:'СБ',n:'смотрит удалённо',note:'пульт, деньги, сроки, аналитика — крупно и просто',s:['dash','money','exp','abc','sales','claims','meet','cost']},
 'Оператор офиса':{av:'ОФ',n:'Айгерим Сапарова',note:'заявки торговых, сводная заявка, рейсы, прайсы',s:['orders','wave','trips','shops','prices','claims','onec']},
 'Кладовщик':{av:'КЛ',n:'Бахтияр Оспанов',note:'карта складов, приёмка, партии, инвентаризация, сроки',s:['map','stock','recv','inv','exp','wave','pick']},
 'Сборщик':{av:'СБР',n:'Ерлан Тулегенов',note:'сборка на телефоне со сканером: штрихкод, ячейка, количество',s:['pick','stock']},
 'Контролёр погрузки':{av:'КТ',n:'Динара Ахметова',note:'проверка каждой машины перед выездом, расхождения',s:['check','trips','claims']},
 'Торговый представитель':{av:'ТП',n:'Марат Жунусов',note:'маршрут по магазинам, заказ с остатками и ценами, акции',s:['tpapp','shops','promo']},
 'Водитель':{av:'ВД',n:'Ержан Касымов',note:'рейс на телефоне: точки, выгрузка, возвраты',s:['drv']},
 'Производство соков':{av:'ЦХ',n:'Гульнара Бекова',note:'партии соков «Шырын», сырьё, тара, сроки',s:['prod','recipe','stock']},
 'Бухгалтер':{av:'БХ',n:'Сауле Ким',note:'деньги, долги магазинов, расхождения, 1С',s:['money','shops','claims','prices','onec','log']}
};
const allowed=k=>ROLES[role]&&ROLES[role].s.includes(k);

/* ---------- справочники ---------- */
const CATS=['Печенье','Конфеты','Вафли и торты','Чай и кофе','Бакалея','Напитки','Соки «Шырын»','Бытовая химия'];
// id, название, категория, шт в коробке, коробок на паллете, срок (дней), закуп за кор, продажа за кор, поставщик
const PR=[
 ['P101','Печенье «Юбилейное» 112 г','Печенье',24,48,180,5520,6480,'ТОО «Кондитер-Трейд»'],
 ['P102','Печенье «Овсяное» 400 г','Печенье',12,60,120,5640,6720,'ТОО «Алматинская кондитерская»'],
 ['P103','Крекер «Солёный» 200 г','Печенье',20,54,240,4600,5500,'ТОО «Кондитер-Трейд»'],
 ['P104','Печенье «Шоколадное» 250 г','Печенье',16,48,180,6720,7900,'ТОО «Баян Сулу Дистрибуция»'],
 ['P105','Пряники «Тульские» 300 г','Печенье',14,50,90,4900,5880,'ИП «Тараз Нан»'],
 ['P106','Галеты «Армейские» 500 г','Печенье',10,60,365,3900,4600,'ТОО «Кондитер-Трейд»'],
 ['P201','Конфеты «Рахат» ассорти 1 кг','Конфеты',6,72,270,17400,20400,'АО «Рахат»'],
 ['P202','Конфеты «Казахстанские» 1 кг','Конфеты',6,72,270,16800,19800,'АО «Рахат»'],
 ['P203','Карамель «Барбарис» 1 кг','Конфеты',10,60,365,14500,17200,'ТОО «Баян Сулу Дистрибуция»'],
 ['P204','Шоколад молочный 90 г','Конфеты',20,80,300,9800,11600,'АО «Рахат»'],
 ['P205','Батончик «Нуга» 50 г','Конфеты',36,90,240,8640,10440,'ТОО «Мир Сладостей»'],
 ['P206','Ирис «Кис-кис» 1 кг','Конфеты',8,64,180,11200,13360,'ТОО «Мир Сладостей»'],
 ['P301','Вафли «Артек» 250 г','Вафли и торты',18,48,150,7020,8280,'ТОО «Алматинская кондитерская»'],
 ['P302','Рулет бисквитный 300 г','Вафли и торты',12,40,45,6000,7200,'ИП «Тараз Нан»'],
 ['P303','Торт «Медовик» 500 г','Вафли и торты',6,36,30,7200,8640,'ИП «Тараз Нан»'],
 ['P304','Кекс «Столичный» 300 г','Вафли и торты',16,48,60,7040,8320,'ТОО «Алматинская кондитерская»'],
 ['P401','Чай чёрный гранулированный 250 г','Чай и кофе',24,60,730,12480,14640,'ТОО «Чай-Сервис»'],
 ['P402','Чай пакетированный 100 шт','Чай и кофе',12,60,730,10200,12000,'ТОО «Чай-Сервис»'],
 ['P403','Кофе растворимый 95 г','Чай и кофе',24,54,540,26400,30960,'ТОО «Кофе Импорт»'],
 ['P404','Кофе 3 в 1, 50 пакетиков','Чай и кофе',10,60,365,18500,21800,'ТОО «Кофе Импорт»'],
 ['P501','Макароны «Рожки» 400 г','Бакалея',20,60,540,4600,5400,'ТОО «Цесна-Макарон»'],
 ['P502','Рис «Кызылорда» 1 кг','Бакалея',10,80,365,5300,6200,'КХ «Сырдария»'],
 ['P503','Масло подсолнечное 1 л','Бакалея',12,60,300,9600,11160,'ТОО «Май Ойл»'],
 ['P504','Сахар-песок 1 кг','Бакалея',10,100,730,4200,4800,'ТОО «Таразский сахар»'],
 ['P505','Мука в/с 2 кг','Бакалея',8,80,240,4400,5120,'ТОО «Цесна-Макарон»'],
 ['P601','Вода питьевая 1,5 л','Напитки',6,96,365,900,1140,'ТОО «Тассай»'],
 ['P602','Газ. напиток «Кола» 1 л','Напитки',12,72,270,3960,4800,'ТОО «Напитки Азии»'],
 ['P603','Холодный чай лимон 1 л','Напитки',12,72,240,4200,5040,'ТОО «Напитки Азии»'],
 ['S701','Сок «Шырын» яблочный 1 л','Соки «Шырын»',12,72,365,3600,5040,'собственное производство'],
 ['S702','Сок «Шырын» апельсиновый 1 л','Соки «Шырын»',12,72,365,3960,5400,'собственное производство'],
 ['S703','Нектар «Шырын» вишнёвый 1 л','Соки «Шырын»',12,72,365,3840,5280,'собственное производство'],
 ['S704','Сок «Шырын» мультифрукт 0,2 л','Соки «Шырын»',27,80,365,2970,4320,'собственное производство'],
 ['P801','Порошок стиральный 3 кг','Бытовая химия',4,60,1095,9200,10800,'ТОО «Чистый Дом»'],
 ['P802','Средство для посуды 500 мл','Бытовая химия',20,48,730,6400,7600,'ТОО «Чистый Дом»'],
 ['P803','Мыло туалетное 4×90 г','Бытовая химия',24,60,1095,7680,9120,'ТОО «Чистый Дом»'],
 ['P804','Отбеливатель 1 л','Бытовая химия',12,60,730,3960,4800,'ТОО «Химпром Азия»'],
 ['P805','Туалетная бумага 12 рул.','Бытовая химия',4,40,1095,6800,8000,'ТОО «Целлюлоза KZ»']
].map((r,i)=>({id:r[0],n:r[1],cat:r[2],pk:r[3],pal:r[4],life:r[5],buy:r[6],sell:r[7],sup:r[8],bc:'48'+String(70012000000+i*7919).slice(0,11)}));
const P=id=>PR.find(p=>p.id===id)||PR[0];
const WH=[
 {id:'W1',n:'Склад 1',addr:'Бурундай, ул. Промышленная 12',m2:1000,rows:['A','B','C','D','E','F'],st:'работает'},
 {id:'W2',n:'Склад 2',addr:'там же, новый корпус',m2:1000,rows:['G','H','J','K','L','M'],st:'работает'},
 {id:'W3',n:'Склад 3',addr:'строится · ввод весной 2027',m2:1200,rows:['N','P','R','S','T','U'],st:'строится'}
];
const ZONEOF={'Печенье':'A','Конфеты':'B','Вафли и торты':'C','Чай и кофе':'D','Бакалея':'E','Напитки':'G','Соки «Шырын»':'H','Бытовая химия':'K'};
const FN=['Марат','Азамат','Данияр','Ерболат','Нуржан','Асхат','Руслан','Тимур','Бауыржан','Олжас','Самат','Ильяс','Арман','Канат','Жандос','Максат','Айбек'];
const LN=['Жунусов','Ахметов','Ибраев','Сеитов','Касенов','Омаров','Нуртаев','Бекенов','Сулейменов','Абдрахманов','Мусин','Ержанов','Тлеубаев','Кенжебаев'];
const AREAS=['Алматы · Алатауский','Алматы · Ауэзовский','Алматы · Турксибский','Алматы · Наурызбайский','Талгар','Есик','Каскелен','Узынагаш','Конаев','Иссык','Чемолган','Шамалган'];
const SHOPN=['Маркет «Ақ жол»','Магазин «Айгерим»','Минимаркет «Нурлы»','Магазин «Достык»','Маркет «Жулдыз»','Магазин у дома «Асем»','Супермаркет «Самал»','Магазин «Арай»','Маркет «Шапагат»','Магазин «Бота»','Минимаркет «Ырыс»','Магазин «Мерей»','Маркет «Алтын»','Магазин «Сая»','Маркет «Нур-Ай»','Магазин «Карлыгаш»'];
const DRV=[['Ержан Касымов','Газель Next · 712 ABA 02'],['Бекзат Алиев','Газель Next · 455 BCD 02'],['Нурлан Ташенов','Isuzu NQR · 908 KLM 05'],['Серик Даулетов','Isuzu NQR · 371 HKA 05'],['Ахмет Иванов','Volvo FH · фура 20 т · 115 AZX 02'],['Виктор Ли','MAN TGX · фура 20 т · 640 ATR 02']];
const PICKERS=['Ерлан Тулегенов','Асет Нурланов','Ринат Халиков','Ербол Сейткали','Данияр Мухтаров'];
const LSK='bereke_opt_demo_v1';
let role='Директор базы',cur='dash',D;

/* ---------- данные ---------- */
function seed(){
 rnd=7;
 const d={th:{w:50,c:30},log:[],promo:[],sc:{}};
 // торговые представители (34)
 d.tp=[];for(let i=0;i<34;i++){const n=FN[i%FN.length]+' '+LN[(i*5)%LN.length];d.tp.push({id:'TP'+String(i+1).padStart(2,'0'),n,area:AREAS[i%AREAS.length],plan:Math.round((9+R()*9))*1e6,fact:0,shops:0,visits:0})}
 d.tp[0].n='Марат Жунусов';
 // магазины (96)
 d.shops=[];for(let i=0;i<136;i++){const tp=d.tp[i%34];const lim=pick([300000,500000,800000,1200000]);const debt=Math.round((i%17===3?lim*(1.1+R()*0.3):R()*lim*0.92)/1000)*1000;
  d.shops.push({id:'M'+String(i+1).padStart(3,'0'),n:SHOPN[i%SHOPN.length]+(i>=SHOPN.length?' · '+(Math.floor(i/SHOPN.length)+1):''),area:tp.area,tp:tp.id,lim,debt,price:i%9===0?'Крупный опт':'Магазины',last:addD(TODAY,-Math.floor(R()*9)),pay:pick(['наличные','Kaspi','перечисление'])});tp.shops++}
 // партии
 d.bat=[];let bn=1;
 PR.forEach((p,pi)=>{const z=ZONEOF[p.cat];const wh=['G','H','J','K','L','M'].includes(z)?'W2':'W1';const nb=p.life<=60?2:(pi%3===0?3:2);
  for(let k=0;k<nb;k++){let age;// сколько дней прошло с производства
   if(k===0)age=Math.round(p.life*(0.12+R()*0.45));else age=Math.round(p.life*(0.03+R()*0.2));
   if(p.id==='P102')age=k===0?Math.round(p.life*0.74):10; if(p.id==='P302'&&k===0)age=36; if(p.id==='P303'&&k===0)age=24;
   if(p.id==='P201'&&k===0)age=150; if(p.id==='P405')age=10; if(p.id==='P503'&&k===0)age=215; if(p.id==='P206'&&k===0)age=132;if(p.id==='P602'&&k===0)age=178;
   const prd=addD(TODAY,-age);const rack=String(1+((pi*3+k*2)%8)).padStart(2,'0');const lvl=1+((pi+k)%3);
   d.bat.push({id:'Б-'+String(2600+bn++),s:p.id,cell:z+'-'+rack+'-'+lvl,q:Math.round(8+R()*(p.pal*1.4)),prd,exp:addD(prd,p.life),price:Math.round(p.buy*(0.97+R()*0.06)/10)*10,arr:addD(prd,Math.min(age,4+Math.floor(R()*12)))})}});
 // продажи за 30 дней по SKU (коробки) — для аналитики
 d.sold={};PR.forEach(p=>{const base={'Печенье':140,'Конфеты':90,'Вафли и торты':60,'Чай и кофе':55,'Бакалея':120,'Напитки':170,'Соки «Шырын»':210,'Бытовая химия':45}[p.cat];d.sold[p.id]=Math.round(base*(0.35+R()*1.3))});
 d.sold.P106=6;d.sold.P805=4;d.sold.P404=9;d.sold.S701=420;d.sold.P601=390;
 // заявки торговых на 29.12
 d.ord=[];for(let i=0;i<42;i++){const sh=d.shops[(i*7)%136];const n=4+Math.floor(R()*5);const items=[];const used={};
  for(let j=0;j<n;j++){let p=pick(PR);if(used[p.id]||p.id==='P403')continue;used[p.id]=1;const q=R()<0.3?Math.max(1,Math.round(R()*p.pk*0.8)):p.pk*(2+Math.floor(R()*7));items.push({s:p.id,q})}
  d.ord.push({id:'З-'+String(1201+i),shop:sh.id,tp:sh.tp,date:addD(TODAY,1),items,st:i<36?'в сводной':'новая',trip:null,cm:i===3?'Привезти до 10:00':''})}
 // фиксированная заявка из примера «10 магазинов по банке»
 for(let i=0;i<10;i++){const o=d.ord[i];if(!o.items.find(x=>x.s==='P403'))o.items.push({s:'P403',q:1})}
 // рейсы
 d.trips=[
  {id:'Р-01',n:'Алматы · север',kind:'город',drv:0,ords:[],st:'сборка',plan:'07:30',fact:null},
  {id:'Р-02',n:'Алматы · юг',kind:'город',drv:1,ords:[],st:'сборка',plan:'07:45',fact:null},
  {id:'Р-03',n:'Талгар — Есик',kind:'область',drv:2,ords:[],st:'сборка',plan:'08:00',fact:null},
  {id:'Р-04',n:'Каскелен — Узынагаш',kind:'область',drv:3,ords:[],st:'сборка',plan:'08:15',fact:null},
  {id:'Ф-01',n:'Фура · Астана',kind:'регион',drv:4,ords:[],st:'погрузка',plan:'14:00',fact:null,reg:[['ТОО «Есиль Маркет»',6420000],['ИП «Сарыарка Опт»',3180000]]},
  {id:'Ф-02',n:'Фура · Шымкент',kind:'регион',drv:5,ords:[],st:'ожидает',plan:'29.12 06:00',fact:null,reg:[['ТОО «Онтустик Трейд»',7240000]]}];
 d.ord.slice(0,36).forEach((o,i)=>{const sh=d.shops.find(s=>s.id===o.shop);const t=/Талгар|Есик|Иссык/.test(sh.area)?'Р-03':/Каскелен|Узынагаш/.test(sh.area)?'Р-04':/Конаев/.test(sh.area)?'Р-01':/Чемолган|Шамалган/.test(sh.area)?'Р-02':(i%2?'Р-02':'Р-01');o.trip=t;d.trips.find(x=>x.id===t).ords.push(o.id)});
 // сборка: строки сводной заявки по рейсу Р-01 с примером ошибки
 d.pk={trip:'Р-01',picker:'Ерлан Тулегенов',scan:{}};
 const w=waveOf(d,'Р-01');w.forEach((x,i)=>{if(i<4)d.pk.scan[x.s]=x.q});const ex=w[4];if(ex)d.pk.scan[ex.s]=ex.q+10;
 // контроль погрузки: Ф-01 частично
 d.chk={trip:'Р-01',scan:{}};
 // расхождения
 d.cl=[
  {id:'Р-118',d:'24.12',shop:'ТОО «Есиль Маркет» · Астана',trip:'Ф-01 (24.12)',what:'Лишнее: «Печенье Юбилейное» — пришло 30 кор вместо 20',sum:64800,who:'Асет Нурланов',st:'вернуть с фурой 28.12',cause:'пересорт при сборке без сканера'},
  {id:'Р-119',d:'25.12',shop:'Маркет «Жулдыз» · Талгар',trip:'Р-03 (25.12)',what:'Не хватает 2 кор «Кофе растворимый 95 г»',sum:61920,who:'Ринат Халиков',st:'довезти 29.12',cause:'не догрузили — водитель не сверил'},
  {id:'Р-120',d:'26.12',shop:'Магазин «Айгерим» · Алматы',trip:'Р-01 (26.12)',what:'Бой: 6 шт «Масло подсолнечное 1 л»',sum:5580,who:'водитель Ержан Касымов',st:'списано, акт',cause:'повреждение при выгрузке'},
  {id:'Р-121',d:'27.12',shop:'Супермаркет «Самал» · Каскелен',trip:'Р-04 (27.12)',what:'Пересорт: вместо «Сок яблочный» — «мультифрукт 0,2 л»',sum:0,who:'Ербол Сейткали',st:'на разборе',cause:'похожие коробки «Шырын»'}];
 // приёмка
 d.rcv=[
  {id:'ПР-341',sup:'АО «Рахат»',doc:'Накл. № 7781 от 28.12',st:'на приёмке',lines:[['P201',60,'2026-12-20'],['P204',120,'2026-12-18'],['P202',48,'2026-12-21']],done:{}},
  {id:'ПР-342',sup:'ТОО «Чистый Дом»',doc:'Накл. № 15-220 от 28.12',st:'в пути',lines:[['P801',80,'2026-11-30'],['P802',96,'2026-12-01']],done:{}},
  {id:'ПР-340',sup:'ТОО «Кондитер-Трейд»',doc:'Накл. № 4410 от 27.12',st:'размещено',lines:[['P101',96,'2026-12-22'],['P103',54,'2026-12-19']],done:{P101:96,P103:54}}];
 // сырьё и выпуск соков
 d.raw=[{id:'C1',n:'Концентрат яблочный 70°Brix',u:'кг',q:1840,min:800,pr:1450},{id:'C2',n:'Концентрат апельсиновый 65°Brix',u:'кг',q:620,min:600,pr:2350},{id:'C3',n:'Концентрат вишнёвый',u:'кг',q:410,min:300,pr:2100},{id:'SG',n:'Сахар',u:'кг',q:3200,min:1000,pr:420},{id:'B1',n:'ПЭТ-бутылка 1 л',u:'шт',q:38400,min:20000,pr:46},{id:'B2',n:'Тетрапак 0,2 л',u:'шт',q:16200,min:20000,pr:31},{id:'CP',n:'Крышка 38 мм',u:'шт',q:41000,min:20000,pr:9},{id:'LB',n:'Этикетка «Шырын» 1 л (все вкусы)',u:'шт',q:35800,min:20000,pr:6},{id:'BX',n:'Гофрокороб на 12 шт',u:'шт',q:2900,min:1500,pr:180}];
 d.rec={S701:[['C1',0.13],['SG',0.02],['B1',1],['CP',1],['LB',1],['BX',1/12]],S702:[['C2',0.15],['SG',0.03],['B1',1],['CP',1],['LB',1],['BX',1/12]],S703:[['C3',0.12],['SG',0.06],['B1',1],['CP',1],['LB',1],['BX',1/12]],S704:[['C1',0.02],['C2',0.01],['SG',0.004],['B2',1],['BX',1/27]]};
 d.prod=[{id:'ВП-512',s:'S701',plan:6000,fact:6000,d:'26.12',st:'на складе'},{id:'ВП-513',s:'S702',plan:4800,fact:4740,d:'27.12',st:'на складе',def:60},{id:'ВП-514',s:'S703',plan:3600,fact:0,d:'28.12',st:'в работе'},{id:'ВП-515',s:'S704',plan:10800,fact:0,d:'29.12',st:'план'}];
 d.log=[
  {t:'28.12 09:58',w:'Бахтияр Оспанов',a:'Приёмка ПР-341: начата, АО «Рахат», 3 позиции',sec:'Склад'},
  {t:'28.12 09:41',w:'Айгерим Сапарова',a:'Сводная заявка на 29.12 сформирована: 36 заявок, рейсы Р-01…Р-04',sec:'Офис'},
  {t:'28.12 09:12',w:'Система',a:'Порог 30%: 3 партии ушли в «красную» зону — предложены акции',sec:'Сроки'},
  {t:'28.12 08:47',w:'Динара Ахметова',a:'Контроль погрузки Ф-01 (Астана): 412 из 520 коробок отсканировано',sec:'Отгрузка'},
  {t:'27.12 18:30',w:'Гульнара Бекова',a:'Выпуск ВП-513: 4 740 бут., брак 60 — партия на склад H-02',sec:'Соки'},
  {t:'27.12 17:05',w:'Сауле Ким',a:'Оплата 450 000 ₸ от «Супермаркет «Самал»» — долг пересчитан',sec:'Деньги'}];
 return d;
}
function load(){try{const s=localStorage.getItem(LSK);if(s){const x=JSON.parse(s);if(x&&x.bat&&x.ord&&x.pk)return x}}catch(e){}return seed()}
function save(){try{localStorage.setItem(LSK,JSON.stringify(D))}catch(e){}}
function resetAll(){D=seed();save();build();toast('Данные демо возвращены к исходным.')}
function logA(w,a,sec){D.log.unshift({t:'28.12 '+NOW,w,a,sec});save()}

/* ---------- расчёты ---------- */
const SH=id=>D.shops.find(s=>s.id===id);
const TPx=id=>D.tp.find(t=>t.id===id);
const ORD=id=>D.ord.find(o=>o.id===id);
const TRIP=id=>D.trips.find(t=>t.id===id);
const left=b=>{const p=P(b.s);return Math.max(0,days(b.exp))/p.life*100};
const zone=b=>{const l=left(b);return l<=D.th.c?'e':l<=D.th.w?'w':'g'};
const stockQ=s=>D.bat.filter(b=>b.s===s).reduce((a,b)=>a+b.q,0);
const stockSum=()=>D.bat.reduce((a,b)=>a+b.q*b.price,0);
const fefoD=(d,s)=>d.bat.filter(b=>b.s===s&&b.q>0).sort((a,b)=>a.exp<b.exp?-1:1);
const fefo=s=>fefoD(D,s);
const ordSum=o=>o.items.reduce((a,x)=>a+x.q/P(x.s).pk*P(x.s).sell,0);
const kb=(q,pk)=>{const k=Math.floor(q/pk),r=q%pk;return (k?k+' кор':'')+(k&&r?' + ':'')+(r?r+' шт':'')||'0'};
function waveOf(d,trip){const m={};d.ord.filter(o=>o.trip===trip||(!trip&&o.st!=='новая')).forEach(o=>o.items.forEach(x=>{m[x.s]=m[x.s]||{s:x.s,q:0,n:0};m[x.s].q+=x.q;m[x.s].n++}));
 return Object.values(m).sort((a,b)=>{const ca=(fefoD(d,a.s)[0]||{cell:'Z'}).cell,cb=(fefoD(d,b.s)[0]||{cell:'Z'}).cell;return ca<cb?-1:1})}
const tripSum=t=>t.reg?t.reg.reduce((a,x)=>a+x[1],0):t.ords.reduce((a,id)=>a+ordSum(ORD(id)),0);
const tripBoxes=t=>t.reg?520:Math.round(t.ords.reduce((a,id)=>a+ORD(id).items.reduce((s,x)=>s+Math.ceil(x.q/P(x.s).pk),0),0));

/* ---------- элементы интерфейса ---------- */
const head=(t,p,b='')=>`<div class="hd"><div><h2>${t}</h2>${p?`<p>${p}</p>`:''}</div>${b?`<div class="btns">${b}</div>`:''}</div>`;
const kpi=a=>`<div class="kpis">${a.map(x=>`<div class="k ${x[3]||''}"><small>${x[0]}</small><b>${x[1]}</b>${x[2]?`<i>${x[2]}</i>`:''}</div>`).join('')}</div>`;
const blk=(t,b,s='',btn='')=>`<div class="blk"><div class="bh"><h3>${t}</h3>${s||btn?`<div class="btns" style="align-items:center">${s?`<small>${s}</small>`:''}${btn}</div>`:''}</div><div class="bb">${b}</div></div>`;
const blk0=(t,b,s='',btn='')=>`<div class="blk"><div class="bh"><h3>${t}</h3>${s||btn?`<div class="btns" style="align-items:center">${s?`<small>${s}</small>`:''}${btn}</div>`:''}</div><div class="tw">${b}</div></div>`;
const tbl=(h,rows)=>`<table class="t"><thead><tr>${h.map(x=>x[0]==='>'?`<th class="r">${x.slice(1)}</th>`:`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.join('')||`<tr><td colspan="${h.length}" class="small">Пусто</td></tr>`}</tbody></table>`;
const dot=(c,t)=>`<span class="dt ${c}">${t}</span>`;
const bar=(v,c='')=>`<div class="bar ${c}"><i style="width:${Math.max(0,Math.min(100,v))}%"></i></div>`;
const said=(t,w='Рафаэль')=>`<div class="said"><b>СО ВСТРЕЧИ 28.12 · ${w.toUpperCase()}</b>«${t}»</div>`;
const zl={g:['ok','в норме'],w:['wr','меньше '+'50%'],e:['bad','критично']};
const zdot=b=>{const z=zone(b);return dot(z==='e'?'bad':z==='w'?'wr':'ok',pct(left(b))+' срока')};
const btn=(t,f,c='g')=>`<button class="btn ${c}" onclick="${f}">${t}</button>`;
const sbtn=(t,f,c='g')=>`<button class="btn sm ${c}" onclick="${f}">${t}</button>`;

/* ---------- 01 · пульт ---------- */
function riskSum(z){return D.bat.filter(b=>zone(b)===z).reduce((a,b)=>a+b.q*b.price,0)}
function salesMonth(){return PR.reduce((a,p)=>a+D.sold[p.id]*p.sell,0)}
function marginMonth(){return PR.reduce((a,p)=>a+D.sold[p.id]*(p.sell-p.buy),0)}
function whFill(w){const cells=w.rows.length*8;const used=new Set(D.bat.filter(b=>w.rows.includes(b.cell[0])&&b.q>0).map(b=>b.cell.slice(0,4))).size;return Math.round(used/cells*100)}
SC.dash=()=>{const debt=D.shops.reduce((a,s)=>a+s.debt,0),over=D.shops.filter(s=>s.debt>s.lim);const errs=D.cl.length;
 const att=[
  [`${D.bat.filter(b=>zone(b)==='e').length} партий — меньше ${D.th.c}% срока`,`на ${tg(riskSum('e'))} — нужна акция или возврат поставщику`,'exp','bad'],
  [`${D.bat.filter(b=>zone(b)==='w').length} партий — меньше ${D.th.w}% срока`,`на ${tg(riskSum('w'))} — отдать торговым в приоритет`,'promo','wr'],
  [`${over.length} магазинов превысили лимит долга`,`на ${tg(over.reduce((a,s)=>a+s.debt-s.lim,0))} сверх лимита — отгрузка только по оплате`,'shops','wr'],
  [`Сборка Р-01: излишек по 1 позиции`,`сборщик отсканировал больше, чем в заявке — система не пустит в погрузку`,'pick','bad'],
  [`Концентрат апельсиновый — ${fmt(D.raw[1].q)} кг`,`ниже нормы запаса ${fmt(D.raw[1].min)} кг — заказать до 03.01`,'recipe','wr'],
  [`Фура Ф-01 Астана — 412 из 520 коробок проверено`,`выезд в 14:00, контролёр на погрузке`,'check','ju']];
 return head('Пульт собственника',`Сегодня ${dt(TODAY)}, ${NOW}. Всё главное по базе — крупно, без таблиц из 1С. Нажмите на любую строку, чтобы увидеть подробности.`,btn('Сроки годности',"go('exp')")+btn('Деньги на складе',"go('money')",'o'))+
 said('Хотелось бы, чтобы аналитика была полностью в программе: кто продаётся, какой следующий заказ делать, срок годности смотреть.')+
 kpi([['Деньги на складе',mln(stockSum()),'по цене прихода'],['Продажи за 30 дней',mln(salesMonth()),'маржа '+mln(marginMonth()),'ok'],['Риск по срокам',mln(riskSum('e')+riskSum('w')),`красных ${D.bat.filter(b=>zone(b)==='e').length} · жёлтых ${D.bat.filter(b=>zone(b)==='w').length}`,'bad'],['Ошибки отгрузки за неделю',errs,'было: находили по звонку клиента','wr'],['Долги магазинов',mln(debt),over.length+' сверх лимита','ju']])+
 `<div class="g64"><div>`+blk0('Что требует решения сегодня',tbl(['Что','Подробно',''],att.map(r=>`<tr class="cl" onclick="go('${r[2]}')"><td>${dot(r[3],'')}<b>${r[0]}</b></td><td class="small">${r[1]}</td><td class="r">›</td></tr>`)))+
 blk0('Отгрузки сегодня',tbl(['Рейс','Направление','Водитель','>Товара','Статус'],D.trips.map(t=>`<tr class="cl" onclick="D.sc.trip='${t.id}';go('trips')"><td class="num">${t.id}</td><td>${t.n}</td><td class="small">${DRV[t.drv][0]}</td><td class="r">${tg(tripSum(t))}</td><td>${dot(t.st==='в пути'?'ok':t.st==='погрузка'?'ju':'nu',t.st)}</td></tr>`)))+`</div><div>`+
 blk('Склады',WH.map(w=>`<div style="margin-bottom:12px"><div style="display:flex;justify-content:space-between"><b>${w.n}</b><span class="small">${w.m2} м² · ${w.st}</span></div>${w.st==='строится'?`<div class="small">Карта склада 3 уже заложена в системе — включим, когда откроется.</div>`:bar(whFill(w),whFill(w)>85?'bad':'')+`<div class="small">занято ${whFill(w)}% ячеек</div>`}</div>`).join(''))+
 blk('Продажи по категориям, 30 дней',`<div class="chart">${CATS.map(c=>{const v=PR.filter(p=>p.cat===c).reduce((a,p)=>a+D.sold[p.id]*p.sell,0);return `<div class="${c.includes('Шырын')?'j':''}" style="height:${Math.round(v/salesMonth()*300)}%" title="${c}: ${tg(v)}"><span>${c.split(' ')[0].slice(0,6)}</span></div>`}).join('')}</div><div class="small" style="margin-top:22px">Оранжевым — свои соки «Шырын».</div>`)+`</div></div>`};
SC.money=()=>{const rows=CATS.map(c=>{const B=D.bat.filter(b=>P(b.s).cat===c);const sum=B.reduce((a,b)=>a+b.q*b.price,0);const sale=B.reduce((a,b)=>a+b.q*P(b.s).sell,0);const sold=PR.filter(p=>p.cat===c).reduce((a,p)=>a+D.sold[p.id],0);const q=B.reduce((a,b)=>a+b.q,0);return {c,sum,sale,turn:sold?Math.round(q/sold*30):999,risk:B.filter(b=>zone(b)!=='g').reduce((a,b)=>a+b.q*b.price,0)}});
 const tot=rows.reduce((a,r)=>a+r.sum,0),tsale=rows.reduce((a,r)=>a+r.sale,0);
 return head('Деньги на складе','Сколько денег лежит на складах: по цене прихода каждой партии, сколько это стоит в продаже и сколько дней товар пролежит при текущих продажах.',btn('Выгрузить в Excel',"toast('Файл «Деньги на складе 28.12.xlsx» сформирован.')"))+
 said('Конкретно: пришло такое-то количество по такой-то цене — и как оно всё это выходит.')+
 kpi([['На складе по приходу',tg(tot)],['В продажных ценах',tg(tsale),'наценка '+pct((tsale/tot-1)*100),'ok'],['Под риском срока',tg(rows.reduce((a,r)=>a+r.risk,0)),'красные и жёлтые партии','bad'],['Средняя оборачиваемость',Math.round(rows.reduce((a,r)=>a+r.turn*r.sum,0)/tot)+' дн.','сколько дней лежит товар']])+
 blk0('По категориям',tbl(['Категория','>По приходу','>В продаже','>Доля','Оборачиваемость','>Под риском'],rows.map(r=>`<tr class="cl" onclick="D.sc.cat='${r.c}';go('stock')"><td><b>${r.c}</b></td><td class="r">${tg(r.sum)}</td><td class="r">${tg(r.sale)}</td><td class="r">${pct(r.sum/tot*100)}</td><td>${dot(r.turn>60?'bad':r.turn>30?'wr':'ok',r.turn+' дн.')}</td><td class="r">${r.risk?tg(r.risk):'—'}</td></tr>`)))+
 `<div class="g2">`+blk0('Приход по цене → выход (последние партии)',tbl(['Товар','Партия','>Приход','>Продажа','>Маржа'],D.bat.slice(0,9).map(b=>{const p=P(b.s);return `<tr><td>${p.n}</td><td class="num">${b.id}</td><td class="r">${tg(b.price)}</td><td class="r">${tg(p.sell)}</td><td class="r">${pct((p.sell/b.price-1)*100)}</td></tr>`})))+
 blk0('Долго лежит — деньги заморожены',tbl(['Товар','>Остаток','>Продаж/мес','Хватит на'],PR.map(p=>({p,q:stockQ(p.id),s:D.sold[p.id]})).filter(x=>x.q/x.s>2).sort((a,b)=>b.q/b.s-a.q/a.s).slice(0,7).map(x=>`<tr class="cl" onclick="card('sku','${x.p.id}')"><td>${x.p.n}</td><td class="r">${fmt(x.q)} кор</td><td class="r">${fmt(x.s)}</td><td>${dot('bad',Math.round(x.q/x.s*30)+' дн.')}</td></tr>`)))+`</div>`};

/* ---------- 02 · сроки ---------- */
function setTh(k,v){D.th[k]=v;logA(ROLES[role].n,`Порог «${k==='w'?'внимание':'критично'}» изменён на ${v}% остатка срока`,'Сроки');save();build();toast(`Порог изменён: ${v}%. Партии пересчитаны сразу — обходить склад не нужно.`)}
let EXF='all';
SC.exp=()=>{const B=D.bat.filter(b=>b.q>0).map(b=>({b,l:left(b),z:zone(b)})).filter(x=>EXF==='all'?x.z!=='g':x.z===EXF).sort((a,b)=>a.l-b.l);
 const cnt=z=>D.bat.filter(b=>zone(b)===z).length;
 return head('Сроки годности и пороги','Каждая партия хранит дату производства и срок. Система каждую ночь пересчитывает, сколько процентов срока осталось, и сама присылает сигнал — вместо обхода рядов раз в две недели.',btn('Запустить акции на красные',"autoPromo()",'o'))+
 said('Каждые две недели берём бумагу, остаток на складе и проходимся по рядам: у этого шесть месяцев осталось, у этого три. Вот так вручную.')+
 said('Поставили бы на определённый товар 50% срока, на другой 30% — чтобы нам раз и команду давало, и мы на этот товар делали акции.')+
 kpi([['В норме',cnt('g'),'партий','ok'],['Внимание: ≤ '+D.th.w+'%',cnt('w'),tg(riskSum('w')),'wr'],['Критично: ≤ '+D.th.c+'%',cnt('e'),tg(riskSum('e')),'bad'],['Обход склада вручную','не нужен','раньше — 2 раза в месяц','ju']])+
 blk('Пороги — задаёте сами',`<div class="frm"><div class="fld">Внимание (жёлтый), % срока<div class="seg">${[60,50,40].map(v=>`<a class="${D.th.w===v?'on':''}" onclick="setTh('w',${v})">${v}%</a>`).join('')}</div></div><div class="fld">Критично (красный), % срока<div class="seg">${[35,30,20].map(v=>`<a class="${D.th.c===v?'on':''}" onclick="setTh('c',${v})">${v}%</a>`).join('')}</div></div><div class="fld">Кому сигнал<span style="color:var(--txt)">директору, кладовщику и торговым — в WhatsApp и в приложение</span></div></div><div class="small">Порог можно задать и для отдельной категории: тортам и рулетам (срок 30–45 дней) — 50%, бытовой химии (3 года) — 20%.</div>`)+
 blk0('Партии под риском',`<div class="bb" style="padding-bottom:0"><div class="seg">${[['all','Все под риском'],['e','Критично'],['w','Внимание'],['g','В норме']].map(x=>`<a class="${EXF===x[0]?'on':''}" onclick="EXF='${x[0]}';build()">${x[1]}</a>`).join('')}</div></div><div style="height:10px"></div>`+
 tbl(['Товар','Партия','Ячейка','Произведён','Годен до','Осталось','>Остаток','>На сумму',''],B.map(x=>{const p=P(x.b.s);return `<tr class="${x.z==='e'?'hl':x.z==='w'?'wl':''}"><td class="cl" onclick="card('sku','${p.id}')"><b>${p.n}</b><div class="small">${p.cat}</div></td><td class="num">${x.b.id}</td><td class="num">${x.b.cell}</td><td class="num">${dt(x.b.prd)}</td><td class="num">${dt(x.b.exp)}</td><td>${zdot(x.b)}<div class="small">${days(x.b.exp)} дн.</div></td><td class="r">${fmt(x.b.q)} кор</td><td class="r">${tg(x.b.q*x.b.price)}</td><td>${D.promo.find(pr=>pr.b===x.b.id)?'<span class="lbl g">акция идёт</span>':sbtn('Акция',`mkPromo('${x.b.id}')`,'o')}</td></tr>`})))};
function mkPromo(bid,quiet){const b=D.bat.find(x=>x.id===bid);if(!b||D.promo.find(p=>p.b===bid))return;const z=zone(b);const disc=z==='e'?15:8;D.promo.unshift({id:'А-'+(40+D.promo.length),b:bid,s:b.s,disc,from:TODAY,to:addD(TODAY,z==='e'?10:21),sold:0,tp:true});logA(ROLES[role].n,`Акция −${disc}% на «${P(b.s).n}», партия ${bid}`,'Сроки');save();if(!quiet){build();toast(`Акция −${disc}% запущена: торговые видят её в приложении первой строкой, магазины — в прайсе.`)}}
function autoPromo(){const B=D.bat.filter(b=>zone(b)==='e'&&b.q>0);B.forEach(b=>mkPromo(b.id,true));build();toast(`Запущено акций: ${B.length}. Торговые получили задачу «предложить в первую очередь».`);}
SC.promo=()=>{const sug=D.bat.filter(b=>zone(b)!=='g'&&b.q>0&&!D.promo.find(p=>p.b===b.id)).sort((a,b)=>left(a)-left(b));
 return head('Акции на истекающее','Товар с подходящим к концу сроком уходит в акцию: скидка, приоритет в приложении торговых и в прайсе магазинов. Видно, сколько уже продали и успеваем ли до конца срока.',btn('Запустить все предложенные',"autoPromo()",'o'))+
 said('Как бы от него побыстрее избавиться — быстрее распродать.')+
 kpi([['Акций идёт',D.promo.length],['Предложено системой',sug.length,'','wr'],['Продано по акциям',fmt(D.promo.reduce((a,p)=>a+p.sold,0))+' кор','за неделю','ok'],['Списано по сроку в декабре','0 ₸','цель месяца','ok']])+
 blk0('Идут сейчас',tbl(['Акция','Товар','Партия','Скидка','Период','В приложении торговых','>Продано'],D.promo.map(p=>`<tr><td class="num">${p.id}</td><td>${P(p.s).n}</td><td class="num">${p.b}</td><td><span class="lbl j">−${p.disc}%</span></td><td class="small">${dt(p.from)} — ${dt(p.to)}</td><td>${dot('ok','первой строкой')}</td><td class="r">${p.sold} кор</td></tr>`)))+
 blk0('Система предлагает',tbl(['Товар','Партия','Осталось срока','>Остаток','Предложение',''],sug.map(b=>`<tr><td>${P(b.s).n}</td><td class="num">${b.id}</td><td>${zdot(b)}</td><td class="r">${fmt(b.q)} кор</td><td class="small">${zone(b)==='e'?'−15%, 10 дней, всем торговым':'−8%, 3 недели, магазины с хорошим оборотом'}</td><td>${sbtn('Запустить',`mkPromo('${b.id}')`,'o')}</td></tr>`)))};

/* ---------- 03 · склады ---------- */
function cellBat(id){return D.bat.filter(b=>b.cell.startsWith(id)&&b.q>0)}
function cellCls(id){const B=cellBat(id);if(!B.length)return 'n';if(B.some(b=>zone(b)==='e'))return 'e';if(B.some(b=>zone(b)==='w'))return 'w';if(B.some(b=>P(b.s).cat.includes('Шырын')))return 'j';return 'g'}
SC.map=()=>head('Карта складов','Адресное хранение: ряд → стеллаж → ярус. Каждая полоска — ярус ячейки; цвет показывает самую «старую» партию на нём. Нажмите на ячейку — что лежит, сколько и до какого числа.',btn('Печать этикеток ячеек',"toast('Этикетки со штрихкодами ячеек A-01-1 … M-08-3 отправлены на принтер.')"))+
 said('Один склад тысяча квадратов, второй тоже, сейчас третий строится.')+
 `<div class="whs">${WH.map(w=>`<div class="wh ${w.st==='строится'?'off':''}"><div class="bh"><h3>${w.n}</h3><small>${w.m2} м² · ${w.addr}</small></div><div class="whg">${w.rows.map(r=>`<div class="row"><em>${r}</em>${[1,2,3,4,5,6,7,8].map(k=>{const id=r+'-'+String(k).padStart(2,'0');if(w.st==='строится')return `<div class="cell" title="${id}"></div>`;return `<div class="cell" title="${id}" onclick="card('cell','${id}')">${[3,2,1].map(l=>{const B=D.bat.filter(b=>b.cell===id+'-'+l&&b.q>0);const z=!B.length?'n':B.some(b=>zone(b)==='e')?'e':B.some(b=>zone(b)==='w')?'w':B.some(b=>P(b.s).cat.includes('Шырын'))?'j':'';return `<i class="${z}"></i>`}).join('')}</div>`}).join('')}</div>`).join('')}</div>${w.st==='строится'?`<div class="leg">Склад 3 строится: план стеллажей уже в системе, включим в день открытия.</div>`:`<div class="leg"><span>в норме</span><span class="j">соки «Шырын»</span><span class="w">≤ ${D.th.w}% срока</span><span class="e">≤ ${D.th.c}% срока</span><span class="n">свободно</span></div>`}</div>`).join('')}</div>`+
 blk0('Зоны хранения',tbl(['Ряды','Склад','Что хранится','>Партий','Заполнено'],Object.entries(ZONEOF).map(([c,z])=>{const w=WH.find(x=>x.rows.includes(z));const B=D.bat.filter(b=>b.cell[0]===z);return `<tr><td class="num">${z}</td><td>${w.n}</td><td>${c}</td><td class="r">${B.length}</td><td>${bar(Math.min(100,B.length/24*100))}</td></tr>`})));
let SKF='';
SC.stock=()=>{const cat=D.sc.cat||'Все';const L=PR.filter(p=>(cat==='Все'||p.cat===cat)&&(!SKF||p.n.toLowerCase().includes(SKF.toLowerCase())));
 return head('Остатки и партии','Каждый товар — по партиям, ячейкам и срокам. Первым всегда уходит партия с ближайшим сроком (FEFO): система подсказывает сборщику, с какой полки брать.',`<input placeholder="Поиск товара" value="${esc(SKF)}" oninput="SKF=this.value;clearTimeout(window.sk);window.sk=setTimeout(build,350)" style="border:1px solid var(--line2);padding:7px 9px;min-width:200px">`)+
 said('Привезли свежий товар, старое ещё есть — свежий наверх ставят, а этот внизу лежит, он первым уходит на заявку.')+
 `<div class="seg" style="margin-bottom:12px;flex-wrap:wrap">${['Все',...CATS].map(c=>`<a class="${cat===c?'on':''}" onclick="D.sc.cat='${c}';build()">${c}</a>`).join('')}</div>`+
 blk0(`Товаров: ${L.length} из 527 в базе (показан ассортимент демо)`,tbl(['Артикул','Товар','Штрихкод','>Остаток','Партий','Брать первой (FEFO)','Ближайший срок','>Сумма'],L.map(p=>{const F=fefo(p.id);const q=stockQ(p.id);const f=F[0];return `<tr class="cl" onclick="card('sku','${p.id}')"><td class="num">${p.id}</td><td><b>${p.n}</b><div class="small">${p.pk} шт в кор · ${p.pal} кор на паллете</div></td><td class="num small">${p.bc}</td><td class="r">${fmt(q)} кор</td><td class="r">${F.length}</td><td class="num">${f?f.cell+' · '+f.id:'—'}</td><td>${f?zdot(f):'—'}</td><td class="r">${tg(F.reduce((a,b)=>a+b.q*b.price,0))}</td></tr>`})))};
SC.recv=()=>{const sel=D.sc.rcv||'ПР-341';const r=D.rcv.find(x=>x.id===sel);
 return head('Приёмка и размещение','Поставка принимается по штрихкоду: количество, дата производства, срок. Система сама предлагает ячейку в зоне категории и печатает этикетку партии — на полке сразу видно, что и до какого числа.',btn('Новая поставка',"card('newrcv')"))+
 `<div class="flowx">${D.rcv.map(x=>`<div class="${x.id===sel?'on':''}" style="cursor:pointer" onclick="D.sc.rcv='${x.id}';build()"><small>${x.id} · ${x.doc}</small><b>${x.sup}</b>${dot(x.st==='размещено'?'ok':x.st==='на приёмке'?'ju':'nu',x.st)}</div>`).join('')}</div>`+
 blk0(`${r.id} · ${r.sup}`,tbl(['Товар','Штрихкод','>По накладной','>Принято','Дата пр-ва','Годен до','Ячейка (предложена)',''],r.lines.map(([s,q,prd])=>{const p=P(s);const got=r.done[s]||0;const z=ZONEOF[p.cat];const cell=z+'-0'+(1+(q%7))+'-'+(1+(q%3));return `<tr class="${got>=q?'ok':''}"><td><b>${p.n}</b></td><td class="num small">${p.bc}</td><td class="r">${q} кор</td><td class="r">${got} кор</td><td class="num">${dt(prd)}</td><td class="num">${dt(addD(prd,p.life))}</td><td class="num">${cell}</td><td>${got>=q?dot('ok','размещено'):sbtn('Скан +1 паллета',`rcvScan('${r.id}','${s}')`,'o')}</td></tr>`})),r.doc,r.st!=='размещено'?sbtn('Принять всё',`rcvAll('${r.id}')`):'')+
 `<div class="note">Если дата производства на коробке отличается от накладной — кладовщик вводит её с коробки, и срок считается по факту. Поставщик с короткими сроками (меньше 70% срока при приёмке) подсвечивается — с ним можно договориться о возврате.</div>`};
function rcvScan(id,s){const r=D.rcv.find(x=>x.id===id);const l=r.lines.find(x=>x[0]===s);const p=P(s);r.done[s]=Math.min(l[1],(r.done[s]||0)+p.pal);if(r.done[s]>=l[1])putAway(r,l);if(r.lines.every(x=>(r.done[x[0]]||0)>=x[1]))r.st='размещено';else r.st='на приёмке';save();build();toast(`Отсканирована паллета: ${p.pal} кор «${p.n}». Этикетка партии напечатана.`)}
function putAway(r,l){const p=P(l[0]);const z=ZONEOF[p.cat];if(D.bat.find(b=>b.rcv===r.id&&b.s===l[0]))return;D.bat.push({id:'Б-'+(2700+D.bat.length),s:l[0],cell:z+'-0'+(1+(l[1]%7))+'-'+(1+(l[1]%3)),q:l[1],prd:l[2],exp:addD(l[2],p.life),price:p.buy,arr:TODAY,rcv:r.id});logA(ROLES[role].n,`Размещено ${l[1]} кор «${p.n}» (${r.id})`,'Склад')}
function rcvAll(id){const r=D.rcv.find(x=>x.id===id);r.lines.forEach(l=>{r.done[l[0]]=l[1];putAway(r,l)});r.st='размещено';save();build();toast('Поставка принята и размещена: партии появились на карте склада со сроками.')}
SC.inv=()=>{const rw=D.sc.invr||'A';const B=D.bat.filter(b=>b.cell[0]===rw&&b.q>0).sort((a,b)=>a.cell<b.cell?-1:1);D.sc.invf=D.sc.invf||{};const F=D.sc.invf;
 const diff=B.filter(b=>F[b.id]!=null&&+F[b.id]!==b.q);
 return head('Инвентаризация','Не весь склад сразу, а по рядам: один ряд за смену, по штрихкоду ячейки и партии. Расхождения видны сразу, остаток в системе исправляется с подписью кладовщика.',btn('Провести ряд',`invDone('${rw}')`,'o'))+
 `<div class="seg" style="margin-bottom:12px;flex-wrap:wrap">${WH.filter(w=>w.st!=='строится').flatMap(w=>w.rows).map(r=>`<a class="${r===rw?'on':''}" onclick="D.sc.invr='${r}';build()">Ряд ${r}</a>`).join('')}</div>`+
 kpi([['Ячеек в ряду',new Set(B.map(b=>b.cell)).size],['Партий',B.length],['Посчитано',Object.keys(F).filter(k=>B.find(b=>b.id===k)).length+' из '+B.length],['Расхождений',diff.length,'',diff.length?'bad':'ok']])+
 blk0('Ряд '+rw,tbl(['Ячейка','Товар','Партия','Годен до','>В системе','Факт'],B.map(b=>`<tr class="${F[b.id]!=null&&+F[b.id]!==b.q?'hl':F[b.id]!=null?'ok':''}"><td class="num">${b.cell}</td><td>${P(b.s).n}</td><td class="num">${b.id}</td><td class="num">${dt(b.exp)}</td><td class="r">${b.q} кор</td><td><input style="width:80px;border:1px solid var(--line2);padding:4px" value="${F[b.id]==null?'':F[b.id]}" onchange="D.sc.invf['${b.id}']=this.value;save();build()" placeholder="кор"> ${F[b.id]==null?sbtn('= как в системе',`D.sc.invf['${b.id}']=${b.q};save();build()`):''}</td></tr>`)))};
function invDone(rw){const F=D.sc.invf||{};let n=0;D.bat.filter(b=>b.cell[0]===rw).forEach(b=>{if(F[b.id]!=null&&+F[b.id]!==b.q){n++;b.q=+F[b.id]}});logA(ROLES[role].n,`Инвентаризация ряда ${rw}: расхождений ${n}`,'Склад');D.sc.invf={};save();build();toast(`Ряд ${rw} проведён. Расхождений: ${n} — остатки исправлены, акт в журнале.`)}

/* ---------- 04 · сборка и отгрузка ---------- */
let WVT='all';
SC.wave=()=>{const W=waveOf(D,WVT==='all'?null:WVT);const L=D.ord.filter(o=>WVT==='all'?o.st!=='новая':o.trip===WVT);const ex=W.find(x=>x.s==='P403');
 return head('Сводная заявка на 29.12','Заявки 34 торговых по магазинам сводятся в одну для склада автоматически: по каждому товару — сколько всего, в коробках и штуках, из какой ячейки брать первой. Больше не нужно печатать и складывать вручную.',btn('Отправить на сборку',"toWave()",'o')+btn('Печать листа сборки',"toast('Лист сборки со штрихкодами ячеек отправлен на принтер.')"))+
 said('Один магазин взял одну банку, второй вторую, третий — и получается десять магазинов по одной банке, десять банок у тебя общее.')+
 `<div class="seg" style="margin-bottom:12px;flex-wrap:wrap">${[['all','Все рейсы'],...D.trips.filter(t=>!t.reg).map(t=>[t.id,t.id+' · '+t.n])].map(x=>`<a class="${WVT===x[0]?'on':''}" onclick="WVT='${x[0]}';build()">${x[1]}</a>`).join('')}</div>`+
 kpi([['Заявок',L.length,'от '+new Set(L.map(o=>o.tp)).size+' торговых'],['Магазинов',new Set(L.map(o=>o.shop)).size],['Позиций к сборке',W.length],['Коробок',fmt(W.reduce((a,x)=>a+Math.ceil(x.q/P(x.s).pk),0)),'с учётом штучных'],['Сумма',tg(L.reduce((a,o)=>a+ordSum(o),0)),'','ju']])+
 (ex?`<div class="note"><b style="color:var(--txt)">Пример из вашей практики:</b> «${P('P403').n}» — заказали ${ex.n} магазинов по 1–${Math.max(1,...L.flatMap(o=>o.items.filter(i=>i.s==='P403').map(i=>i.q)))} шт. В сводной это одна строка: ${ex.q} шт = ${kb(ex.q,P('P403').pk)}. Сборщик берёт ${kb(ex.q,P('P403').pk)} из ячейки ${(fefo('P403')[0]||{}).cell}, а раскладка по магазинам — уже по накладным в машине.</div>`:'')+
 blk0('Лист сборки — по порядку ячеек (короткий путь по складу)',tbl(['Ячейка (FEFO)','Товар','Штрихкод','>Из заявок','>Всего, шт','К сборке','>На складе','Срок партии'],W.map(x=>{const p=P(x.s),f=fefo(x.s)[0];const st=stockQ(x.s)*p.pk;return `<tr class="${x.s==='P403'?'wl':''} cl" onclick="card('sku','${p.id}')"><td class="num"><b>${f?f.cell:'—'}</b></td><td>${p.n}</td><td class="num small">${p.bc}</td><td class="r">${x.n}</td><td class="r">${fmt(x.q)}</td><td><b>${kb(x.q,p.pk)}</b></td><td class="r">${fmt(Math.floor(st/p.pk))} кор</td><td>${f?zdot(f):dot('bad','нет')}</td></tr>`})))};
function toWave(){D.ord.filter(o=>o.st==='новая').forEach(o=>{o.st='в сводной';o.trip=o.trip||'Р-01';const t=TRIP(o.trip);if(!t.ords.includes(o.id))t.ords.push(o.id)});logA(ROLES[role].n,'Сводная заявка передана на сборку, сборщики назначены','Отгрузка');save();build();toast('Сводная заявка ушла на сборку: у каждого сборщика на телефоне свой список по ячейкам.')}
function pkLines(){return waveOf(D,D.pk.trip).map(x=>({...x,sc:D.pk.scan[x.s]||0}))}
function pkScan(s,n){const p=P(s);D.pk.scan[s]=(D.pk.scan[s]||0)+n;const l=pkLines().find(x=>x.s===s);save();build();
 if(l.sc>l.q)toast(`<b style="color:#ffb39a">Излишек!</b> «${p.n}»: в заявке ${kb(l.q,p.pk)}, отсканировано ${kb(l.sc,p.pk)}. Уберите ${kb(l.sc-l.q,p.pk)} — иначе погрузка не пройдёт.`);
 else if(l.sc===l.q)toast(`«${p.n}» собрано точно: ${kb(l.q,p.pk)}.`)}
function pkFix(s){const l=pkLines().find(x=>x.s===s);D.pk.scan[s]=l.q;logA(D.pk.picker,`Исправлен излишек: «${P(s).n}» — ${kb(l.q,P(s).pk)}`,'Сборка');save();build();toast('Излишек убран, строка совпала с заявкой.')}
function pkDone(){const L=pkLines();const bad=L.filter(l=>l.sc!==l.q);if(bad.length){toast(`Нельзя закрыть сборку: ${bad.length} строк не совпадают с заявкой. Система не даст отгрузить лишнее или недостачу.`);return}const t=TRIP(D.pk.trip);t.st='погрузка';logA(D.pk.picker,`Сборка ${t.id} закрыта: ${L.length} позиций, без расхождений`,'Сборка');save();build();toast(`Сборка ${t.id} закрыта без расхождений — рейс передан контролёру погрузки.`)}
SC.pick=()=>{const L=pkLines();const ok=L.filter(l=>l.sc===l.q).length,over=L.filter(l=>l.sc>l.q);const t=TRIP(D.pk.trip);
 const phone=`<div class="phone"><div class="phh">Сборка · ТСД / телефон<b>${t.id} · ${t.n}</b>${D.pk.picker} · ${ok} из ${L.length} строк</div><div class="phb"><div class="scan" onclick="pkScan('${(L.find(l=>l.sc<l.q)||L[0]).s}',${P((L.find(l=>l.sc<l.q)||L[0]).s).pk})">▦ НАВЕСТИ СКАНЕР НА ШТРИХКОД</div>${L.slice(0,9).map(l=>{const p=P(l.s);return `<div class="pl ${l.sc>l.q?'over':l.sc===l.q?'done':''}"><div><b>${p.n}</b><div class="small">${(fefo(l.s)[0]||{}).cell||'—'} · нужно ${kb(l.q,p.pk)}</div></div><div class="q">${kb(l.sc,p.pk)}</div></div>`}).join('')}<div class="small" style="margin-top:8px">…ещё ${Math.max(0,L.length-9)} строк ниже по маршруту</div></div></div>`;
 return head('Сборка по штрихкоду','Сборщик идёт по ячейкам в порядке маршрута и сканирует: коробку — плюс коробка, штуку — плюс штука, паллету — сразу 48 коробок. Если положил больше, чем в заявке, строка краснеет и сборку нельзя закрыть.',btn('Закрыть сборку',"pkDone()",'o'))+
 said('Написано 20 штук нужно положить — он взял, запутался, 30 штук положил. Утром водитель увидел — вернул. Не увидел — то, что ушло, потом ревизию делаешь.')+
 kpi([['Строк собрано',ok+' из '+L.length,'',ok===L.length?'ok':''],['Излишек',over.length,over.length?'исправить до погрузки':'нет','bad'],['Сборщик',D.pk.picker.split(' ')[0],'рейс '+t.id],['Время сборки','38 мин','норма 45 мин','ok']])+
 `<div class="phwrap">${phone}<div style="flex:1;min-width:300px">`+
 blk0('Строки сборки',tbl(['Ячейка','Товар','Нужно','Отсканировано','Скан',''],L.map(l=>{const p=P(l.s);const st=l.sc>l.q?'hl':l.sc===l.q?'ok':'';return `<tr class="${st}"><td class="num">${(fefo(l.s)[0]||{}).cell||'—'}</td><td>${p.n}<div class="small">${p.pk} шт в кор</div></td><td><b>${kb(l.q,p.pk)}</b></td><td><b style="color:${l.sc>l.q?'var(--tom)':'inherit'}">${kb(l.sc,p.pk)}</b>${l.sc>l.q?`<div class="small" style="color:var(--tom)">излишек ${kb(l.sc-l.q,p.pk)}</div>`:''}</td><td style="white-space:nowrap">${sbtn('+кор',`pkScan('${l.s}',${p.pk})`)} ${sbtn('+шт',`pkScan('${l.s}',1)`)}</td><td>${l.sc>l.q?sbtn('Убрать лишнее',`pkFix('${l.s}')`,'o'):''}</td></tr>`})),'',`<select onchange="D.pk.picker=this.value;save();build()" style="border:1px solid var(--line2);padding:4px">${PICKERS.map(x=>`<option ${x===D.pk.picker?'selected':''}>${x}</option>`).join('')}</select>`)+
 `<div class="note">Штрихкод упаковки: на паллете 48 коробок, в коробке 24 шт — один скан паллеты засчитывает 48 коробок. Для этого товару заводится штрихкод коробки и паллеты (у поставщика или печатаем свою этикетку).</div></div></div>`};
function chkPlan(o){return o.items.reduce((s,x)=>s+Math.ceil(x.q/P(x.s).pk),0)}
SC.check=()=>{const t=TRIP(D.chk.trip)||D.trips[0];const S=D.chk.scan;
 if(t.reg){const done=D.chk.reg==null?412:D.chk.reg;return head('Контроль погрузки','Контролёр сканирует каждую коробку при погрузке в машину. Совпало с накладной — машина выезжает; нет — видно, какой позиции не хватает или что лишнее.',tripSel())+kpi([['Коробок по накладным',520],['Отсканировано',done,'',done>=520?'ok':'ju'],['Осталось',520-done,'','wr'],['Сумма',tg(tripSum(t))]])+blk(t.id+' · '+t.n,`${bar(done/520*100,'ju')}<div class="small" style="margin:6px 0 12px">Получатели: ${t.reg.map(r=>r[0]+' — '+tg(r[1])).join(' · ')}</div>${btn('Досканировать остаток',"D.chk.reg=520;logA('Динара Ахметова','Фура Ф-01: все 520 коробок совпали, рейс отпущен','Отгрузка');save();build();toast('Все 520 коробок совпали с накладными — фура отпущена.')",'o')}`)}
 const rows=t.ords.map(id=>{const o=ORD(id),pl=chkPlan(o),sc=S[id]==null?0:S[id];return {o,pl,sc}});const done=rows.filter(r=>r.sc===r.pl).length;
 return head('Контроль погрузки','Перед выездом контролёр сканирует коробки по каждой накладной. Совпало — зелёная строка. Лишнее или не хватает — машина не выезжает, пока не исправят. Пересматривать камеры больше не нужно.',tripSel()+btn('Отпустить машину',`chkGo('${t.id}')`,'o'))+
 said('За каждой отгрузкой по камере не будешь сидеть пересчитывать. Отгружали в Астану — проверяешь, оттуда лишнее положили.')+
 kpi([['Накладных',rows.length],['Совпало',done,'',done===rows.length?'ok':''],['Коробок',fmt(rows.reduce((a,r)=>a+r.pl,0))],['Товара в машине',tg(tripSum(t)),'водитель отвечает за сумму','ju']])+
 blk0(t.id+' · '+t.n+' · '+DRV[t.drv][1],tbl(['Накладная','Магазин','>Коробок','>Отсканировано','Статус',''],rows.map(r=>{const sh=SH(r.o.shop);const st=r.sc===r.pl?'ok':r.sc>r.pl?'hl':'';return `<tr class="${st}"><td class="num">${r.o.id}</td><td>${sh.n}<div class="small">${sh.area}</div></td><td class="r">${r.pl}</td><td class="r">${r.sc}</td><td>${r.sc===r.pl?dot('ok','совпало'):r.sc>r.pl?dot('bad','лишнее '+(r.sc-r.pl)):r.sc?dot('wr','не хватает '+(r.pl-r.sc)):dot('nu','не начато')}</td><td style="white-space:nowrap">${sbtn('Скан всех',`D.chk.scan['${r.o.id}']=${r.pl};save();build()`)} ${sbtn('+1',`D.chk.scan['${r.o.id}']=${r.sc+1};save();build()`)}</td></tr>`})))};
function tripSel(){return `<select onchange="D.chk.trip=this.value;save();build()" style="border:1px solid var(--line2);padding:7px">${D.trips.filter(t=>t.st!=='ожидает').map(t=>`<option value="${t.id}" ${t.id===D.chk.trip?'selected':''}>${t.id} · ${t.n}</option>`).join('')}</select>`}
function chkGo(id){const t=TRIP(id);const bad=t.ords.filter(o=>(D.chk.scan[o]||0)!==chkPlan(ORD(o)));if(bad.length){toast(`Машина не выезжает: ${bad.length} накладных не совпали. Досканируйте или исправьте.`);return}t.st='в пути';t.fact=NOW;logA('Динара Ахметова',`Рейс ${id} проверен и отпущен`,'Отгрузка');save();build();toast(`Рейс ${id} отпущен: все коробки совпали с накладными.`)}
SC.trips=()=>{const sel=TRIP(D.sc.trip)||D.trips[0];
 return head('Рейсы и фуры','Город и область — свои машины, утром. Регионы — фурами. По каждому рейсу: что в машине, на какую сумму, кто водитель, план и факт выезда, статус в пути.',btn('Новый рейс',"toast('Новый рейс: направление, машина, водитель — заявки добавляются из сводной.')"))+
 said('По Алматы и Алматинской области миллион, два миллиона забирает один водитель. А регионы — фуры забирают.')+
 kpi([['Рейсов сегодня',D.trips.length],['Город и область',D.trips.filter(t=>!t.reg).length,tg(D.trips.filter(t=>!t.reg).reduce((a,t)=>a+tripSum(t),0))],['Фуры в регионы',D.trips.filter(t=>t.reg).length,tg(D.trips.filter(t=>t.reg).reduce((a,t)=>a+tripSum(t),0)),'ju'],['В пути',D.trips.filter(t=>t.st==='в пути').length,'','ok']])+
 blk0('Рейсы',tbl(['Рейс','Направление','Машина и водитель','Точек','>Коробок','>Товара','Выезд план / факт','Статус'],D.trips.map(t=>`<tr class="cl ${t===sel?'wl':''}" onclick="D.sc.trip='${t.id}';build()"><td class="num"><b>${t.id}</b></td><td>${t.n}<div class="small">${t.kind}</div></td><td class="small">${DRV[t.drv][0]}<br>${DRV[t.drv][1]}</td><td class="r">${t.reg?t.reg.length:t.ords.length}</td><td class="r">${fmt(tripBoxes(t))}</td><td class="r">${tg(tripSum(t))}</td><td class="num">${t.plan} / ${t.fact||'—'}</td><td>${dot(t.st==='в пути'?'ok':t.st==='погрузка'?'ju':'nu',t.st)}</td></tr>`)))+
 blk0(sel.id+' · точки маршрута',sel.reg?tbl(['Получатель','>Сумма','Документы'],sel.reg.map(r=>`<tr><td>${r[0]}</td><td class="r">${tg(r[1])}</td><td class="small">накладная, ЭСФ, сертификаты</td></tr>`)):tbl(['№','Магазин','Район','>Сумма','Выгрузка'],sel.ords.map((id,i)=>{const o=ORD(id),sh=SH(o.shop);return `<tr><td class="num">${i+1}</td><td>${sh.n}</td><td class="small">${sh.area}</td><td class="r">${tg(ordSum(o))}</td><td>${(D.dlv||{})[id]?dot('ok',D.dlv[id]):dot('nu','ожидает')}</td></tr>`})))};
SC.drv=()=>{const t=TRIP('Р-01');D.dlv=D.dlv||{};const L=t.ords.map(id=>ORD(id));const nx=L.find(o=>!D.dlv[o.id]);
 return head('Водитель на телефоне','Водитель видит свой рейс: точки по порядку, сумму к получению, контакт магазина. Выгрузил — отметка с фото накладной, вернул или бой — сразу строкой, офис видит это в ту же минуту.')+
 `<div class="phwrap"><div class="phone"><div class="phh">Рейс ${t.id} · ${t.n}<b>${DRV[t.drv][0]}</b>${Object.keys(D.dlv).filter(k=>t.ords.includes(k)).length} из ${L.length} точек · ${tg(tripSum(t))} в машине</div><div class="phb">${nx?`<div class="small">СЛЕДУЮЩАЯ ТОЧКА</div><div class="big" style="font-size:22px">${SH(nx.shop).n}</div><div class="small">${SH(nx.shop).area} · накладная ${nx.id} · ${chkPlan(nx)} кор · ${tg(ordSum(nx))}</div><div class="btns" style="margin:10px 0">${btn('Выгружено',`dlv('${nx.id}','выгружено')`,'o')}${btn('Возврат / бой',`dlv('${nx.id}','возврат 2 шт')`)}</div>`:'<b>Все точки пройдены</b>'}${L.map(o=>`<div class="pl ${D.dlv[o.id]?'done':''}"><div>${SH(o.shop).n}<div class="small">${o.id}</div></div><div class="q" style="font-size:12px">${D.dlv[o.id]||'—'}</div></div>`).join('')}</div></div>`+
 `<div style="flex:1;min-width:280px">`+blk('Что видит офис',`<ul class="steps"><li>Где машина и сколько точек пройдено — без звонков водителю.</li><li>Возвраты и бой — сразу в расхождения, с фото.</li><li>Наличные и Kaspi на точке — в долг магазина.</li><li>Опоздание против плана выезда — на пульте директора.</li></ul>`)+`</div></div>`};
function dlv(id,s){D.dlv=D.dlv||{};D.dlv[id]=s;if(s.startsWith('возврат'))D.cl.unshift({id:'Р-'+(122+D.cl.length),d:'28.12',shop:SH(ORD(id).shop).n,trip:'Р-01 (28.12)',what:'Возврат 2 шт при выгрузке',sum:2400,who:'водитель '+DRV[0][0],st:'на разборе',cause:'отметил водитель с фото'});logA(DRV[0][0],`${id}: ${s}`,'Отгрузка');save();build();toast(s==='выгружено'?'Отмечено: выгружено, фото накладной прикреплено.':'Возврат записан в расхождения — офис уже видит.')}
SC.claims=()=>head('Расхождения и претензии','Лишнее, недостача, бой, пересорт — по каждой претензии видно, какой рейс, кто собирал и что было отсканировано. Раньше это выяснялось ревизией.',btn('Новая претензия',"card('newcl')"))+
 kpi([['Открытых',D.cl.filter(c=>!/списано/.test(c.st)).length,'','wr'],['За неделю',D.cl.length],['Сумма',tg(D.cl.reduce((a,c)=>a+c.sum,0))],['Причина №1','сборка без сканера','уйдёт со сканированием','bad']])+
 blk0('Претензии',tbl(['№','Дата','Клиент','Рейс','Что','>Сумма','Кто собирал / вёз','Причина','Статус'],D.cl.map(c=>`<tr class="cl" onclick="card('claim','${c.id}')"><td class="num">${c.id}</td><td class="num">${c.d}</td><td>${esc(c.shop)}</td><td class="small">${c.trip}</td><td>${c.what}</td><td class="r">${c.sum?tg(c.sum):'—'}</td><td class="small">${c.who}</td><td class="small">${c.cause}</td><td>${dot(/списано|вернуть/.test(c.st)?'ok':'wr',c.st)}</td></tr>`)))+
 `<div class="note">С экрана сборки и контроля погрузки каждая коробка привязана к сборщику и времени скана — по претензии сразу видно, на каком шаге ошибка.</div>`;

/* ---------- 05 · торговые ---------- */
let ORF='all';
SC.orders=()=>{const L=D.ord.filter(o=>ORF==='all'||o.st===ORF);
 return head('Заявки магазинов','Заявки приходят из приложения торговых прямо в систему — не нужно печатать и перебивать. Остатки и цены видны торговому в момент заказа.',btn('Собрать сводную',"toWave();go('wave')",'o'))+
 said('Торговая команда в магазин заходит, собирает заявки, скидывает — потом девочки с неё уже распечатывают.')+
 `<div class="seg" style="margin-bottom:12px">${[['all','Все'],['новая','Новые'],['в сводной','В сводной']].map(x=>`<a class="${ORF===x[0]?'on':''}" onclick="ORF='${x[0]}';build()">${x[1]}</a>`).join('')}</div>`+
 kpi([['Заявок на 29.12',D.ord.length],['Новых',D.ord.filter(o=>o.st==='новая').length,'','ju'],['Сумма',tg(D.ord.reduce((a,o)=>a+ordSum(o),0))],['Средняя заявка',tg(D.ord.reduce((a,o)=>a+ordSum(o),0)/D.ord.length)]])+
 blk0('Заявки',tbl(['№','Магазин','Торговый','Позиций','>Сумма','Рейс','Статус'],L.map(o=>{const sh=SH(o.shop);return `<tr class="cl" onclick="card('ord','${o.id}')"><td class="num">${o.id}</td><td>${sh.n}<div class="small">${sh.area}</div></td><td class="small">${TPx(o.tp).n}</td><td class="r">${o.items.length}</td><td class="r">${tg(ordSum(o))}</td><td class="num">${o.trip||'—'}</td><td>${dot(o.st==='новая'?'ju':'ok',o.st)}</td></tr>`})))};
SC.tps=()=>{const T=D.tp.map((t,i)=>{const O=D.ord.filter(o=>o.tp===t.id);const fact=Math.round(t.plan*(0.55+((i*37)%40)/100));return {t,O,fact,debt:D.shops.filter(s=>s.tp===t.id).reduce((a,s)=>a+s.debt,0)}});
 return head('Торговые представители','34 торговых по Алматы и области: план и факт месяца, сколько магазинов, сколько заявок сегодня, долги их магазинов. Работают в приложении на телефоне — внутри этой же системы.')+
 said('У нас 34 торговых по Алматинской области.')+
 kpi([['Торговых',D.tp.length],['План декабря',mln(T.reduce((a,x)=>a+x.t.plan,0))],['Факт',mln(T.reduce((a,x)=>a+x.fact,0)),pct(T.reduce((a,x)=>a+x.fact,0)/T.reduce((a,x)=>a+x.t.plan,0)*100)+' плана','ok'],['Магазинов',D.shops.length,'в демо; в работе ~1 000']])+
 blk0('Рейтинг за декабрь',tbl(['#','Торговый','Район','>Магазинов','>Заявок сегодня','>План','>Факт','Выполнение','>Долги магазинов'],T.sort((a,b)=>b.fact/b.t.plan-a.fact/a.t.plan).map((x,i)=>`<tr><td class="num">${i+1}</td><td><b>${x.t.n}</b></td><td class="small">${x.t.area}</td><td class="r">${x.t.shops}</td><td class="r">${x.O.length}</td><td class="r">${mln(x.t.plan)}</td><td class="r">${mln(x.fact)}</td><td>${bar(x.fact/x.t.plan*100,x.fact/x.t.plan<0.7?'bad':x.fact/x.t.plan<0.9?'wr':'')}</td><td class="r">${tg(x.debt)}</td></tr>`)))};
SC.tpapp=()=>{const me=D.tp[0];const S=D.shops.filter(s=>s.tp===me.id).slice(0,5);const cs=SH(D.sc.tps||S[0].id);D.cart=D.cart||{};const promos=D.promo.map(p=>p.s);
 const list=PR.filter(p=>!p.cat.includes('химия')).slice(0,12).sort((a,b)=>(promos.includes(b.id)?1:0)-(promos.includes(a.id)?1:0));
 const sum=Object.entries(D.cart).reduce((a,[s,q])=>a+q/P(s).pk*P(s).sell,0);const vis=D.shops.filter(s=>s.tp===me.id);
 return head('Приложение торгового','Торговый на телефоне: маршрут по магазинам на сегодня, долг магазина, заказ с живыми остатками и ценами склада, акции на истекающий товар — первыми строками. Заказ сразу попадает в сводную заявку.')+
 `<div class="phwrap"><div class="phone"><div class="phh">Маршрут на сегодня · ${pl(S.length,'магазин','магазина','магазинов')}<b>${me.n}</b>${me.area}</div><div class="phb">${S.map(s=>`<div class="pl" style="cursor:pointer;${s.id===cs.id?'background:var(--kraftL);margin:0 -12px;padding:8px 12px':''}" onclick="D.sc.tps='${s.id}';build()"><div><b>${s.n}</b><div class="small">долг ${tg(s.debt)} · лимит ${tg(s.lim)}</div></div><div class="q" style="font-size:12px">${s.debt>s.lim?'<span style="color:var(--tom)">стоп</span>':'›'}</div></div>`).join('')}<div class="btns" style="margin-top:10px">${btn('Фото полки',"toast('Фото полки прикреплено к визиту — руководитель видит выкладку.')")}${btn('Приём оплаты',"toast('Оплата 50 000 ₸ наличными записана, долг пересчитан.')")}</div></div></div>`+
 `<div class="phone"><div class="phh">Заказ · ${esc(cs.n)}<b>${tg(sum)}</b>${Object.keys(D.cart).length} позиций · цены «${cs.price}»</div><div class="phb">${cs.debt>cs.lim?`<div class="note" style="color:var(--tom)">Долг ${tg(cs.debt)} больше лимита ${tg(cs.lim)} — отгрузка только после оплаты.</div>`:''}${list.map(p=>{const q=D.cart[p.id]||0;const pr=D.promo.find(x=>x.s===p.id);return `<div class="pl"><div><b>${p.n}</b>${pr?` <span class="lbl j">−${pr.disc}%</span>`:''}<div class="small">${tg(Math.round(p.sell*(pr?1-pr.disc/100:1)/p.pk))}/шт · на складе ${fmt(stockQ(p.id))} кор</div></div><div style="display:flex;gap:4px;align-items:center">${sbtn('−',`cartQ('${p.id}',-${p.pk})`)}<span class="q" style="font-size:12px;min-width:64px;text-align:center">${q?kb(q,p.pk):'0'}</span>${sbtn('+',`cartQ('${p.id}',${p.pk})`)}</div></div>`}).join('')}<div class="btns" style="margin-top:10px">${btn('Отправить заказ',`sendCart('${cs.id}')`,'o')}</div></div></div><div style="flex:1;min-width:280px">`+blk0('Что видит директор по торговому',tbl(['Магазин','Визит','>Заказ','>Долг'],vis.map((s,i)=>`<tr><td>${s.n}<div class="small">${s.area}</div></td><td>${i<2?dot('ok','был, фото полки'):dot('nu','по плану')}</td><td class="r">${i<2?tg(180000+i*64000):'—'}</td><td class="r">${tg(s.debt)}</td></tr>`)))+`<div class="note">Кнопка «+» добавляет коробку. Штучный заказ (1 банка) — через поле количества; в сводной заявке штуки от всех магазинов сложатся сами.</div></div></div>`};
function cartQ(s,d){D.cart=D.cart||{};D.cart[s]=Math.max(0,(D.cart[s]||0)+d);if(!D.cart[s])delete D.cart[s];save();build()}
function sendCart(sid){const it=Object.entries(D.cart||{}).map(([s,q])=>({s,q}));if(!it.length){toast('Добавьте товары кнопкой «+».');return}const sh=SH(sid);const id='З-'+(1201+D.ord.length);D.ord.push({id,shop:sid,tp:sh.tp,date:addD(TODAY,1),items:it,st:'новая',trip:null,cm:''});D.cart={};logA(TPx(sh.tp).n,`Заказ ${id} · ${sh.n}`,'Торговые');save();build();toast(`Заказ ${id} отправлен — он уже в «Заявках магазинов» и попадёт в сводную.`)}
let SHF='all';
SC.shops=()=>{const L=D.shops.filter(s=>SHF==='all'||(SHF==='over'?s.debt>s.lim:s.debt===0));
 return head('Магазины и долги','Все магазины: чей торговый, какой прайс, долг и лимит. Сверх лимита — отгрузка только по оплате, торговый видит это в приложении.',btn('Внести оплату',"card('pay')"))+
 `<div class="seg" style="margin-bottom:12px">${[['all','Все'],['over','Сверх лимита'],['zero','Без долга']].map(x=>`<a class="${SHF===x[0]?'on':''}" onclick="SHF='${x[0]}';build()">${x[1]}</a>`).join('')}</div>`+
 kpi([['Магазинов',D.shops.length],['Общий долг',tg(D.shops.reduce((a,s)=>a+s.debt,0)),'','ju'],['Сверх лимита',D.shops.filter(s=>s.debt>s.lim).length,'','bad'],['Без долга',D.shops.filter(s=>!s.debt).length,'','ok']])+
 blk0('Магазины',tbl(['Код','Магазин','Район','Торговый','Прайс','>Долг','>Лимит','Последний заказ','Оплата'],L.slice(0,40).map(s=>`<tr class="${s.debt>s.lim?'hl':''}"><td class="num">${s.id}</td><td><b>${s.n}</b></td><td class="small">${s.area}</td><td class="small">${TPx(s.tp).n}</td><td class="small">${s.price}</td><td class="r">${tg(s.debt)}</td><td class="r">${tg(s.lim)}</td><td class="num">${dt(s.last)}</td><td class="small">${s.pay}</td></tr>`)),L.length>40?'показаны 40 из '+L.length:'')};
SC.prices=()=>head('Прайсы','Несколько прайсов на одну номенклатуру: магазины, крупный опт, регионы. Акции на истекающий товар подставляются в прайс сами, на время акции.',btn('Новый прайс',"toast('Новый прайс: основа, наценка или скидка, период действия — без программиста.')"))+
 blk0('Цены за коробку',tbl(['Товар','>Закуп','>Магазины','>Крупный опт −4%','>Регионы −6%','Акция'],PR.slice(0,24).map(p=>{const pr=D.promo.find(x=>x.s===p.id);return `<tr><td>${p.n}</td><td class="r">${tg(p.buy)}</td><td class="r">${tg(p.sell)}</td><td class="r">${tg(Math.round(p.sell*0.96/10)*10)}</td><td class="r">${tg(Math.round(p.sell*0.94/10)*10)}</td><td>${pr?`<span class="lbl j">−${pr.disc}% до ${dt(pr.to)}</span>`:''}</td></tr>`})),'показаны 24 позиции')+
 `<div class="note">Прайс «Регионы» — для фур от 1 млн ₸. Цена в заказе фиксируется на момент заказа: если прайс поменяли, уже собранная заявка не пересчитывается.</div>`;

/* ---------- 06 · соки ---------- */
const RAW=id=>D.raw.find(r=>r.id===id);
function canMake(s,n){return D.rec[s].every(([r,k])=>RAW(r).q>=k*n)}
function makeBatch(id){const b=D.prod.find(x=>x.id===id);if(!canMake(b.s,b.plan)){toast('Не хватает сырья или тары — смотрите «Рецептуры и сырьё».');return}
 D.rec[b.s].forEach(([r,k])=>{RAW(r).q=Math.round(RAW(r).q-k*b.plan)});b.fact=b.plan-Math.round(b.plan*0.01);b.def=b.plan-b.fact;b.st='на складе';const p=P(b.s);
 D.bat.push({id:'Б-'+(2800+D.bat.length),s:b.s,cell:'H-0'+(2+D.prod.indexOf(b)%5)+'-1',q:Math.floor(b.fact/p.pk),prd:TODAY,exp:addD(TODAY,p.life),price:p.buy,arr:TODAY});
 logA('Гульнара Бекова',`Выпуск ${b.id}: ${fmt(b.fact)} бут. «${p.n}», брак ${b.def}`,'Соки');save();build();toast(`Партия ${b.id} выпущена: ${fmt(Math.floor(b.fact/p.pk))} кор на склад, срок до ${dt(addD(TODAY,p.life))}. Сырьё списано по рецептуре.`)}
SC.prod=()=>head('Соки «Шырын» · выпуск партий','Своё производство: план выпуска, факт и брак по каждой партии. Выпуск сам списывает концентрат, сахар, бутылки, крышки, этикетки и короба по рецептуре и ставит партию на склад с датой и сроком.',btn('Новая партия',"card('newprod')"))+
 said('Раз и два — производим соки.')+
 kpi([['Выпущено в декабре',fmt(D.prod.reduce((a,b)=>a+b.fact,0)+48200)+' бут.'],['Брак',pct((D.prod.reduce((a,b)=>a+(b.def||0),0)+520)/(D.prod.reduce((a,b)=>a+b.fact,0)+48200)*100),'норма до 1,5%','ok'],['Соки на складе',fmt(PR.filter(p=>p.cat.includes('Шырын')).reduce((a,p)=>a+stockQ(p.id),0))+' кор','','ju'],['Хиты продаж','яблочный','420 кор / мес','ok']])+
 blk0('Партии',tbl(['Партия','Продукт','Дата','>План, бут.','>Факт','>Брак','Сырьё хватает','Статус',''],D.prod.map(b=>{const p=P(b.s);const ok=canMake(b.s,b.plan);return `<tr><td class="num">${b.id}</td><td>${p.n}</td><td class="num">${b.d}</td><td class="r">${fmt(b.plan)}</td><td class="r">${fmt(b.fact)}</td><td class="r">${b.def||'—'}</td><td>${b.st==='на складе'?'—':dot(ok?'ok':'bad',ok?'да':'нет')}</td><td>${dot(b.st==='на складе'?'ok':b.st==='в работе'?'ju':'nu',b.st)}</td><td>${b.st!=='на складе'?sbtn('Выпустить',`makeBatch('${b.id}')`,'o'):''}</td></tr>`})))+
 `<div class="note">Партия сока получает свой срок (12 месяцев) и попадает в контроль сроков вместе со всем складом. Акции на сок с подходящим сроком запускаются так же, как на покупной товар.</div>`;
SC.recipe=()=>head('Рецептуры и сырьё','Норма на 1 бутылку по каждому соку и остатки сырья и тары. Видно, на сколько партий хватит и что пора заказать.',btn('Заказать сырьё',"toast('Заявка поставщику концентрата сформирована: апельсиновый 1 000 кг.')",'o'))+
 `<div class="g2">`+blk0('Сырьё и тара',tbl(['Позиция','>Остаток','>Мин. запас','>Цена','Статус'],D.raw.map(r=>`<tr class="${r.q<r.min?'hl':''}"><td>${r.n}</td><td class="r">${fmt(r.q)} ${r.u}</td><td class="r">${fmt(r.min)}</td><td class="r">${tg(r.pr)}</td><td>${dot(r.q<r.min?'bad':r.q<r.min*1.5?'wr':'ok',r.q<r.min?'заказать':'в норме')}</td></tr>`)))+
 blk0('Рецептуры на 1 бутылку',tbl(['Сок','Состав','>Себестоимость бут.'],Object.entries(D.rec).map(([s,R])=>`<tr><td><b>${P(s).n}</b></td><td class="small">${R.map(([r,k])=>RAW(r).n.split(' ')[0]+' '+(k<1?k.toFixed(3).replace(/0+$/,''):k)+' '+RAW(r).u).join(' · ')}</td><td class="r">${tg(R.reduce((a,[r,k])=>a+k*RAW(r).pr,0))}</td></tr>`)))+`</div>`;

/* ---------- 07 · аналитика ---------- */
function abcRows(){const L=PR.map(p=>({p,rev:D.sold[p.id]*p.sell,q:stockQ(p.id),s:D.sold[p.id]})).sort((a,b)=>b.rev-a.rev);const tot=L.reduce((a,x)=>a+x.rev,0);let acc=0;
 return L.map((x,i)=>{acc+=x.rev;x.abc=acc/tot<=0.8?'A':acc/tot<=0.95?'B':'C';x.xyz=['X','Y','Z'][(i*7+x.p.id.charCodeAt(2))%3];x.turn=x.s?Math.round(x.q/x.s*30):999;return x})}
SC.abc=()=>{const L=abcRows();const cnt=k=>L.filter(x=>x.abc===k).length;
 return head('ABC и оборачиваемость','Что приносит деньги (A — 80% выручки), что стабильно продаётся (X) и что лежит. Помогает решить, что держать всегда, что заказывать под заявку, а что убрать из ассортимента.',btn('Выгрузить в Excel',"toast('ABC-XYZ за 30 дней выгружен в Excel.')"))+
 said('Кто продаётся хорошо, следующий заказ в смысле какие делать.')+
 kpi([['Группа A',cnt('A'),'80% выручки','ok'],['Группа B',cnt('B'),'15%'],['Группа C',cnt('C'),'5% — кандидаты на вывод','wr'],['Лежит > 60 дней',L.filter(x=>x.turn>60).length,'позиций','bad']])+
 `<div class="g64"><div>`+blk0('Товары',tbl(['Товар','ABC','XYZ','>Продано, кор','>Выручка','>Остаток','Оборачиваемость'],L.map(x=>`<tr class="cl" onclick="card('sku','${x.p.id}')"><td>${x.p.n}</td><td><span class="lbl ${x.abc==='A'?'g':x.abc==='C'?'r':''}">${x.abc}</span></td><td><span class="lbl">${x.xyz}</span></td><td class="r">${fmt(x.s)}</td><td class="r">${tg(x.rev)}</td><td class="r">${fmt(x.q)}</td><td>${dot(x.turn>60?'bad':x.turn>30?'wr':'ok',x.turn+' дн.')}</td></tr>`)))+`</div><div>`+
 blk('Матрица ABC × XYZ',`<table class="t"><tr><th></th><th>X · стабильно</th><th>Y · колеблется</th><th>Z · редко</th></tr>${['A','B','C'].map(a=>`<tr><th>${a}</th>${['X','Y','Z'].map(z=>`<td class="r" style="background:${a==='A'&&z==='X'?'var(--leafL)':a==='C'&&z==='Z'?'var(--tomL)':''}"><b>${L.filter(x=>x.abc===a&&x.xyz===z).length}</b></td>`).join('')}</tr>`).join('')}</table><div class="small" style="margin-top:8px">AX — держать всегда, автозаказ. CZ — заказывать только под заявку или убрать.</div>`)+`</div></div>`};
SC.reorder=()=>{const L=PR.filter(p=>!p.cat.includes('Шырын')).map(p=>{const q=stockQ(p.id),day=D.sold[p.id]/30,lead=p.sup.includes('Рахат')||p.sup.includes('Алматин')?3:7,need=Math.max(0,Math.ceil(day*(lead+14)-q));return {p,q,day,lead,need,dl:day?Math.round(q/day):999}}).filter(x=>x.need>0||x.dl<20).sort((a,b)=>a.dl-b.dl);
 const by={};L.filter(x=>x.need).forEach(x=>{by[x.p.sup]=by[x.p.sup]||[];by[x.p.sup].push(x)});
 return head('Автозаказ поставщикам','Система считает: продажи в день × (срок поставки + 14 дней запаса) − остаток. Получается готовый заказ по каждому поставщику — остаётся проверить и отправить.',btn('Отправить все заказы',"toast('Заказы отправлены поставщикам в WhatsApp и на почту, копия — в журнале.')",'o'))+
 kpi([['Позиций к заказу',L.filter(x=>x.need).length],['Поставщиков',Object.keys(by).length],['Сумма заказа',tg(L.reduce((a,x)=>a+x.need*x.p.buy,0)),'','ju'],['Закончится < 7 дней',L.filter(x=>x.dl<7).length,'','bad']])+
 Object.entries(by).map(([s,X])=>blk0(s,tbl(['Товар','>Остаток','>Продажи в день','Хватит на','>Срок поставки','>Заказать','>Сумма'],X.map(x=>`<tr><td>${x.p.n}</td><td class="r">${fmt(x.q)} кор</td><td class="r">${x.day.toFixed(1)}</td><td>${dot(x.dl<7?'bad':x.dl<14?'wr':'ok',x.dl+' дн.')}</td><td class="r">${x.lead} дн.</td><td class="r"><b>${x.need} кор</b></td><td class="r">${tg(x.need*x.p.buy)}</td></tr>`)),tg(X.reduce((a,x)=>a+x.need*x.p.buy,0)),sbtn('Отправить',`toast('Заказ «${s.replace(/[«»"]/g,'')}» отправлен.')`))).join('')};
SC.sales=()=>{const M=['Июл','Авг','Сен','Окт','Ноя','Дек'],V=[118,124,131,142,149,salesMonth()/1e6];
 return head('Продажи','Выручка по месяцам, категориям и районам. Собственник видит это из любой страны — без звонков и бумажных отчётов.')+
 kpi([['Декабрь',mln(salesMonth())],['Рост к ноябрю',pct((V[5]/V[4]-1)*100),'','ok'],['Доля своих соков',pct(PR.filter(p=>p.cat.includes('Шырын')).reduce((a,p)=>a+D.sold[p.id]*p.sell,0)/salesMonth()*100),'','ju'],['Средний чек магазина',tg(D.ord.reduce((a,o)=>a+ordSum(o),0)/D.ord.length)]])+
 `<div class="g2">`+blk('Выручка по месяцам, млн ₸',`<div class="chart">${V.map((v,i)=>`<div class="${i===5?'j':''}" style="height:${Math.round(v/Math.max(...V)*100)}%" title="${v.toFixed(1)}"><span>${M[i]}</span></div>`).join('')}</div><div style="height:16px"></div>`)+
 blk0('По районам',tbl(['Район','>Магазинов','>Долг'],AREAS.map(a=>{const S=D.shops.filter(s=>s.area===a);return `<tr><td>${a}</td><td class="r">${S.length}</td><td class="r">${tg(S.reduce((x,s)=>x+s.debt,0))}</td></tr>`})))+`</div>`};

/* ---------- 08 · система ---------- */
SC.onec=()=>head('Обмен с 1С · опция','В стандартном пакете склад, заявки и торговые работают в этой системе — 1С для склада больше не нужна. Если бухгалтерию оставляете в 1С, подключаем обмен отдельным модулем.')+
 said('Торговая программа — она вся на 1С завязана.')+
 `<div class="cmp"><div><h3 style="margin-top:0">Без обмена (в пакете)</h3><ul class="steps"><li>Номенклатура, остатки, партии, сроки — здесь.</li><li>Заявки торговых, сборка, отгрузка — здесь.</li><li>Накладные печатаются отсюда.</li><li>Бухгалтер выгружает реестр в Excel для 1С.</li></ul></div><div><h3 style="margin-top:0">С обменом · +800 000 ₸</h3><ul class="steps"><li>Номенклатура и контрагенты — синхронно с 1С.</li><li>Реализации, возвраты, поступления — в 1С автоматически.</li><li>Оплаты из 1С — в долги магазинов.</li><li>~4 недели, сначала на копии базы.</li></ul></div></div><div style="height:16px"></div>`+
 blk0('Пример журнала обмена (после подключения)',tbl(['Время','Направление','Что','Статус'],[['28.12 09:00','1С → система','Номенклатура: 3 новые позиции','ok'],['28.12 09:00','система → 1С','Реализации за 27.12: 41 документ','ok'],['28.12 09:05','1С → система','Оплаты: 17 поступлений','ok'],['28.12 09:05','система → 1С','Поступление ПР-340','ok']].map(r=>`<tr><td class="num">${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${dot('ok','обменено')}</td></tr>`)));
SC.rights=()=>head('Роли и права','Каждый видит только своё: сборщик — свои строки, торговый — свои магазины, собственник — всё в цифрах. Права меняет директор, без программиста.')+
 blk0('Кто что видит',tbl(['Роль','Кто','Разделы'],Object.entries(ROLES).map(([k,v])=>`<tr class="cl" onclick="switchRole('${k}')"><td><b>${k}</b></td><td class="small">${v.n}</td><td class="small">${v.s.map(s=>SUBN[s]).join(' · ')}</td></tr>`)),'нажмите — войти под ролью')+
 `<div class="note">Сколько пользователей: директор, офис, 3–5 кладовщиков и сборщиков, контролёр, 34 торговых, водители, производство, бухгалтерия — без ограничения и без платы за каждого.</div>`;
SC.log=()=>head('Журнал действий','Кто, когда и что сделал: приёмка, сборка, погрузка, акции, оплаты, выпуск соков. Записи не удаляются.')+blk0('Последние действия',tbl(['Время','Кто','Раздел','Действие'],D.log.slice(0,40).map(l=>`<tr><td class="num">${l.t}</td><td>${esc(l.w)}</td><td><span class="lbl">${l.sec}</span></td><td>${esc(l.a)}</td></tr>`)));
const MEET=[
 ['Сроки годности проверяем вручную каждые две недели, проходим по рядам','Сроки и пороги: каждая партия со сроком, пересчёт каждую ночь','exp'],
 ['Поставить порог 50% или 30% срока — чтобы давало команду на акцию','Пороги задаёте сами, акции одной кнопкой','promo'],
 ['Свежий наверх, старый внизу — первым уходит на заявку','FEFO: система говорит, из какой ячейки брать','stock'],
 ['Склад 1 000 м², второй 1 000 м², третий строится','Карта трёх складов, ряды и ячейки, склад 3 заложен','map'],
 ['Девочки печатают, склад собирает по бумажным накладным','Сводная заявка и лист сборки по ячейкам','wave'],
 ['10 магазинов по одной банке — 10 банок общее','Сводная заявка сама суммирует штуки и коробки','wave'],
 ['Написано 20 — положил 30; водитель не увидел — ревизия','Сборка по штрихкоду: излишек краснеет, сборку не закрыть','pick'],
 ['На паллете 48 коробок — стандартное количество','Скан паллеты = 48 коробок, скан коробки = 24 шт','pick'],
 ['Отгружали в Астану — лишнее положили; по камере не пересчитаешь','Контроль погрузки по каждой накладной','check'],
 ['Водитель забирает 1–2 млн, регионы — фурами','Рейсы и фуры, сумма в машине, водитель на телефоне','trips'],
 ['34 торговых, своя программа на 1С','Приложение торгового внутри системы','tpapp'],
 ['Аналитика: кто продаётся, какой следующий заказ','ABC-XYZ, оборачиваемость, автозаказ','reorder'],
 ['Пришло по такой цене — и как выходит','Деньги на складе: приход → продажа → маржа','money'],
 ['Производим соки','Выпуск партий «Шырын», рецептуры, сырьё','prod'],
 ['Объяснить собственнику, который за границей и привык к бумаге','Пульт собственника: крупно, без таблиц','dash']];
SC.meet=()=>head('Со встречи → в демо','Что вы рассказали 28.12 и где это в демо. Нажмите строку — откроется экран.')+
 blk0('Ваши слова и экраны',tbl(['Вы сказали','Что сделано','Экран'],MEET.map(r=>`<tr class="cl" onclick="go('${r[2]}')"><td>«${r[0]}»</td><td class="small">${r[1]}</td><td>${SUBN[r[2]]}</td></tr>`)));
SC.cost=()=>head('Стоимость и этапы','Разовая разработка под вас. Без абонентской платы: код и сервер передаются компании.')+
 `<div class="g64"><div>`+blk('Стандартный пакет',`<div class="price">${[['Склады: карта трёх складов, адресное хранение, партии и сроки, пороги и акции, приёмка, инвентаризация','входит'],['Сборка по штрихкоду, сводная заявка, контроль погрузки, рейсы, фуры, водитель, расхождения','входит'],['Торговая часть: приложение 34 торговых, магазины, долги, прайсы, акции','входит'],['Производство соков: партии, рецептуры, сырьё и тара','входит'],['Аналитика: пульт собственника, деньги на складе, ABC-XYZ, автозаказ, продажи','входит'],['WhatsApp, телефония, роли, журнал, обучение, перенос номенклатуры','входит']].map(r=>`<div class="pr"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}<div class="pr tot"><span>Итого</span><b>2 500 000 ₸</b></div></div><div class="pay"><div><small>10% · старт и демо</small><b>250 000</b></div><div><small>45% · система на сервере</small><b>1 125 000</b></div><div><small>45% · полировка и сдача</small><b>1 125 000</b></div></div>`)+
 blk('Почему сразу весь пакет',`<div class="cmp"><div><b>Только склад</b><div class="small">склад ~1 500 000 ₸ + обязательный обмен с 1С 800 000 ₸ (торговые остаются на 1С) = <b>2 300 000 ₸</b>, а торговую часть потом всё равно делать отдельно</div></div><div><b>Стандартный пакет</b><div class="small">склад + торговые + логистика + соки + аналитика в одной системе = <b>2 500 000 ₸</b>; 1С для склада не нужна</div></div></div>`)+`</div><div>`+
 blk0('Опции',tbl(['Что','>Стоимость'],[['Обмен с 1С (бухгалтерия, номенклатура, документы)','800 000 ₸'],['ЭДО / ЭЦП: подпись накладных онлайн','≈ 150 000 ₸'],['ТСД-сканеры, принтеры этикеток','оборудование ваше']].map(r=>`<tr><td>${r[0]}</td><td class="r">${r[1]}</td></tr>`)))+
 blk0('Ежемесячно — напрямую поставщикам',tbl(['Что','>Сколько'],[['Сервер','5–10 $'],['WhatsApp','≈ 5 000 ₸'],['Телефония','по тарифу'],['ИИ-функции','по факту'],['Абонплата Pllato','нет']].map(r=>`<tr><td>${r[0]}</td><td class="r">${r[1]}</td></tr>`)))+
 blk('Сроки',`<ol class="steps"><li>Демо под вас — показ с собственником после 08.01.</li><li>2–3 недели: склад, сборка, заявки на сервере на ваших данных.</li><li>Ещё 2–3 недели: полировка с вашей командой, обучение, сдача.</li><li>3 месяца поддержки обязательно, затем 20 $/час.</li></ol>`)+`</div></div>`;

/* ---------- карточки ---------- */
function card(k,a){const C=CARD[k];if(C)C(a)}
CARD.cell=id=>{const B=cellBat(id);openM('Ячейка '+id,B.length?B.length+' партий · стеллаж '+id+', ярусы 1–3':'свободна',B.length?tbl(['Ярус','Товар','Партия','Годен до','Срок','>Остаток'],B.map(b=>`<tr><td class="num">${b.cell.slice(-1)}</td><td>${P(b.s).n}</td><td class="num">${b.id}</td><td class="num">${dt(b.exp)}</td><td>${zdot(b)}</td><td class="r">${b.q} кор</td></tr>`)):'<p>Ячейка свободна — система предложит её при приёмке товара этой зоны.</p>')};
CARD.sku=id=>{const p=P(id),F=fefo(id);openM(p.n,`${p.id} · ${p.cat} · ${p.pk} шт в кор · ${p.pal} кор на паллете · срок ${p.life} дн. · ${esc(p.sup)}`,kpi([['Остаток',fmt(stockQ(id))+' кор'],['Продажи / мес',D.sold[id]+' кор'],['Закуп',tg(p.buy)],['Продажа',tg(p.sell)]])+tbl(['Очередь FEFO','Партия','Ячейка','Произведён','Годен до','Срок','>Остаток'],F.map((b,i)=>`<tr class="${i===0?'ok':''}"><td>${i===0?'<b>брать первой</b>':i+1}</td><td class="num">${b.id}</td><td class="num">${b.cell}</td><td class="num">${dt(b.prd)}</td><td class="num">${dt(b.exp)}</td><td>${zdot(b)}</td><td class="r">${b.q} кор</td></tr>`)))};
CARD.ord=id=>{const o=ORD(id),sh=SH(o.shop);openM('Заявка '+o.id,`${sh.n} · ${sh.area} · торговый ${TPx(o.tp).n} · на ${dt(o.date)}`,tbl(['Товар','>Кол-во','В коробках','>Сумма'],o.items.map(x=>`<tr><td>${P(x.s).n}</td><td class="r">${x.q} шт</td><td>${kb(x.q,P(x.s).pk)}</td><td class="r">${tg(x.q/P(x.s).pk*P(x.s).sell)}</td></tr>`))+`<p class="small">Итого ${tg(ordSum(o))}. Рейс: ${o.trip||'не назначен'}. ${o.cm?'Комментарий: '+esc(o.cm):''}</p>`)};
CARD.claim=id=>{const c=D.cl.find(x=>x.id===id);openM('Претензия '+c.id,c.shop+' · '+c.trip,`<p><b>${c.what}</b></p><table class="t"><tr><td>Кто собирал / вёз</td><td>${c.who}</td></tr><tr><td>Причина</td><td>${c.cause}</td></tr><tr><td>Сумма</td><td>${c.sum?tg(c.sum):'—'}</td></tr><tr><td>Решение</td><td>${c.st}</td></tr></table><p class="small">После запуска сканирования у каждой претензии будет лог: какая коробка, кем и во сколько отсканирована.</p><div class="btns">${btn('Закрыть претензию',`closeCl('${c.id}')`,'o')}</div>`)};
function closeCl(id){const c=D.cl.find(x=>x.id===id);c.st='списано, акт';logA(ROLES[role].n,`Претензия ${id} закрыта`,'Отгрузка');save();closeM();build();toast('Претензия закрыта, акт в журнале.')}
CARD.newcl=()=>openM('Новая претензия','от магазина или с рейса',`<div class="frm"><label class="fld">Клиент<select id="ncs">${D.shops.slice(0,20).map(s=>`<option>${esc(s.n)}</option>`).join('')}</select></label><label class="fld">Что<input id="ncw" value="Не хватает 1 кор"></label><label class="fld">Сумма<input id="ncm" value="6480"></label></div>${btn('Создать',"mkClaim()",'o')}`);
function mkClaim(){const g=i=>document.getElementById(i).value;D.cl.unshift({id:'Р-'+(122+D.cl.length),d:'28.12',shop:g('ncs'),trip:'—',what:g('ncw'),sum:+g('ncm')||0,who:'—',st:'на разборе',cause:'выясняется'});save();closeM();build();toast('Претензия создана.')}
CARD.newrcv=()=>openM('Новая поставка','кладовщик видит её в приёмке',`<div class="frm"><label class="fld">Поставщик<select id="nrs">${[...new Set(PR.map(p=>p.sup))].filter(s=>!s.includes('собств')).map(s=>`<option>${esc(s)}</option>`).join('')}</select></label><label class="fld">Документ<input id="nrd" value="Накл. № 512 от 28.12"></label></div>${btn('Создать',"mkRcv()",'o')}`);
function mkRcv(){const g=i=>document.getElementById(i).value;const s=g('nrs');const L=PR.filter(p=>p.sup===s).slice(0,3).map(p=>[p.id,p.pal,addD(TODAY,-5)]);const id='ПР-'+(343+D.rcv.length);D.rcv.unshift({id,sup:s,doc:g('nrd'),st:'в пути',lines:L,done:{}});D.sc.rcv=id;save();closeM();build();toast('Поставка создана — кладовщик примет её по штрихкоду.')}
CARD.pay=()=>openM('Оплата от магазина','наличные, Kaspi или перечисление',`<div class="frm"><label class="fld">Магазин<select id="pys">${D.shops.filter(s=>s.debt).slice(0,30).map(s=>`<option value="${s.id}">${esc(s.n)} · долг ${tg(s.debt)}</option>`).join('')}</select></label><label class="fld">Сумма<input id="pyv" value="100000"></label></div>${btn('Провести',"doPay()",'o')}`);
function doPay(){const s=SH(document.getElementById('pys').value),v=+document.getElementById('pyv').value||0;s.debt=Math.max(0,s.debt-v);logA(ROLES[role].n,`Оплата ${tg(v)} от ${s.n}`,'Деньги');save();closeM();build();toast('Оплата проведена, долг пересчитан.')}
CARD.newprod=()=>openM('Новая партия сока','план выпуска',`<div class="frm"><label class="fld">Сок<select id="nps">${PR.filter(p=>p.cat.includes('Шырын')).map(p=>`<option value="${p.id}">${p.n}</option>`).join('')}</select></label><label class="fld">Бутылок<input id="npq" value="4800"></label></div>${btn('Запланировать',"mkProd()",'o')}`);
function mkProd(){const s=document.getElementById('nps').value,q=+document.getElementById('npq').value||1200;D.prod.push({id:'ВП-'+(512+D.prod.length),s,plan:q,fact:0,d:'30.12',st:'план'});save();closeM();build();toast('Партия запланирована. Проверка сырья — в таблице.')}

/* ---------- движок ---------- */
function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${k}')"><div class="rav">${v.av}</div><div><b>${esc(k)}</b><span>${esc(v.n)} — ${esc(v.note)}</span></div><i>›</i></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option>${esc(k)}</option>`).join('')}
function setMe(){document.getElementById('me').textContent=ROLES[role].av.slice(0,2);document.getElementById('rsel').value=role}
function enter(k){role=ROLES[k]?k:'Директор базы';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');setMe();if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;setMe();if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`Роль <b>${esc(role)}</b>: ${esc(ROLES[role].note)}.`)}
function buildNav(){
 document.getElementById('railnav').innerHTML=SEC.filter(s=>s.sub.some(x=>allowed(x[0]))).map(s=>{const first=s.sub.find(x=>allowed(x[0]))[0];const on=SECOF[cur]===s.k;return `<a class="ri ${on?'on':''}" onclick="go('${first}')"><em>${s.c}</em>${esc(s.n)}</a>${on?`<div class="subs">${s.sub.filter(x=>allowed(x[0])).map(x=>`<a class="${x[0]===cur?'on':''}" onclick="go('${x[0]}')">${esc(x[1])}</a>`).join('')}</div>`:''}`}).join('');
 const S=SEC.find(x=>x.k===SECOF[cur]);
 document.getElementById('tabs').innerHTML=S.sub.filter(x=>allowed(x[0])).map(x=>`<a class="${x[0]===cur?'on':''}" onclick="go('${x[0]}')">${esc(x[1])}</a>`).join('');
 document.getElementById('crumb').innerHTML=`${esc(S.n)}<b>${esc(SUBN[cur])}</b>`;
 const e=D.bat.filter(b=>zone(b)==='e').length,w=D.bat.filter(b=>zone(b)==='w').length,over=pkLines().filter(l=>l.sc>l.q).length;
 const T=[['r','Критично по сроку',e+' партий','exp'],['a','Внимание по сроку',w+' партий','exp'],[over?'r':'g','Излишек в сборке',over,'pick'],['a','Рейсов на погрузке',D.trips.filter(t=>t.st!=='в пути').length,'trips'],['g','Акций идёт',D.promo.length,'promo']].filter(x=>allowed(x[3]));
 document.getElementById('tick').innerHTML=T.length?`<a class="tl">СЕГОДНЯ</a>`+T.map(x=>`<a class="${x[0]}" onclick="go('${x[3]}')">${x[1]}<b>${x[2]}</b></a>`).join(''):'';
}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];buildNav();document.getElementById('ttl').textContent=SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();try{history.replaceState(null,'','?s='+cur+(location.search.match(/[?&]k=[^&]*/)||[''])[0].replace('?','&'))}catch(e){}}
function go(k){if(!allowed(k)){toast('Этой роли раздел недоступен — так работают права. Переключите роль.');return}cur=k;build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(m){const t=document.getElementById('toast');t.innerHTML=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6500)}

/* ---------- сценарий ▶ ---------- */
const TOUR=[
 ['dash','Собственник','Пульт собственника: деньги на складе, продажи, риск по срокам, ошибки отгрузки, долги — крупно, из любой страны.'],
 ['exp','Директор базы','Сроки годности: каждая партия со сроком, система сама считает процент — обходить ряды с бумагой не нужно.'],
 ['exp','Директор базы','Порог «внимание» 50%, «критично» 30% — задаёте сами, на категорию или товар.'],
 ['promo','Директор базы','Одна кнопка — акции на все красные партии: торговые видят их первой строкой.',()=>autoPromo()],
 ['map','Кладовщик','Карта трёх складов: ряд, стеллаж, ярус. Цвет — самая «старая» партия на ярусе. Склад 3 уже заложен.'],
 ['recv','Кладовщик','Приёмка по штрихкоду: дата производства, срок, ячейку система предлагает сама.'],
 ['tpapp','Торговый представитель','Торговый в магазине: долг, остатки склада, цены и акции — заказ уходит сразу в систему.',()=>{D.cart={P101:48,S701:24,P403:24}}],
 ['orders','Оператор офиса','Заявки 34 торговых уже в системе — ничего не печатаем.'],
 ['wave','Оператор офиса','Сводная заявка: «10 магазинов по банке» = одна строка, порядок по ячейкам — короткий путь сборщика.'],
 ['pick','Сборщик','Сборка по штрихкоду: положил 30 вместо 20 — строка красная, сборку не закрыть.'],
 ['pick','Сборщик','Лишнее убрано — все строки совпали, сборка закрыта.',()=>{pkLines().forEach(l=>D.pk.scan[l.s]=l.q);pkDone()}],
 ['check','Контролёр погрузки','Контроль погрузки: каждая накладная по коробкам. Не совпало — машина не выезжает.',()=>{TRIP('Р-01').ords.forEach(id=>D.chk.scan[id]=chkPlan(ORD(id)))}],
 ['trips','Оператор офиса','Рейсы: город, область, фуры в регионы — что в машине и на какую сумму.',()=>{chkGo('Р-01')}],
 ['drv','Водитель','Водитель: точки по порядку, выгрузка с фото, возвраты — офис видит сразу.'],
 ['prod','Производство соков','Соки «Шырын»: выпуск партии списывает сырьё и ставит сок на склад со сроком.'],
 ['cost','Директор базы','Всё это — стандартный пакет 2 500 000 ₸, оплата 10/45/45, без абонплаты.']
];
let ti=-1,tRun=false,tTo=null;function stopTour(){tRun=false;clearTimeout(tTo)}
function tour(){if(tRun){stopTour();toast('Сценарий остановлен.');return}D=seed();tRun=true;ti=-1;document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast('Сценарий закончен — всё можно нажимать самому. «Сброс» вернёт исходные данные.');return}
 const [k,r,m,f]=TOUR[ti];role=r;setMe();cur=k;if(f){try{f()}catch(e){console.warn(e)}}role=r;setMe();cur=k;build();window.scrollTo(0,0);setTimeout(()=>toast(`<b>${ti+1} из ${TOUR.length} · ${m}</b>`),60);tTo=setTimeout(step,7500)}
D=load();
(function(){renderRoles();document.getElementById('nsc').textContent=ALL.length;document.getElementById('nro').textContent=Object.keys(ROLES).length;
 document.getElementById('rsel').addEventListener('change',e=>switchRole(e.target.value));document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeM();stopTour()}});
 let q='';try{q=new URLSearchParams(location.search).get('s')||''}catch(e){}
 if(q&&SECOF[q]){const pref={pick:'Сборщик',drv:'Водитель',tpapp:'Торговый представитель',check:'Контролёр погрузки'};cur=q;enter(pref[q]&&ROLES[pref[q]].s.includes(q)?'Директор базы':'Директор базы')}})();
