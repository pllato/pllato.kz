/* Вольт Сервис · демо для Олжаса (автоэлектрика и диагностика, Алматы). Pllato, 30.12.2026.
   Компания, клиенты, машины, мастера, суммы — вымышленные. Цитаты — со встречи 29.12.2026. Состояние — localStorage браузера. */
'use strict';
const TODAY='2026-12-30',NOW='11:40';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=n=>Math.round(+n||0).toLocaleString('ru-RU').replace(/,/g,' ').replace(/\u00a0/g,' ');
const tg=n=>fmt(n)+' ₸';
const mln=n=>(Math.round((+n||0)/100000)/10).toLocaleString('ru-RU')+' млн ₸';
const pct=n=>(isFinite(n)?Math.round(n):0)+'%';
const D0=s=>new Date(s+'T12:00:00');
const addD=(s,n)=>{const d=D0(s);d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)};
const dt=s=>{if(!s)return '—';const [y,m,d]=s.split('-');return d+'.'+m};
const mins=t=>{const [h,m]=t.split(':');return +h*60+ +m};
const ago=t=>{const d=mins(NOW)-mins(t);return d<60?d+' мин':Math.floor(d/60)+' ч '+(d%60)+' мин'};
let rnd=11;const R=()=>(rnd=(rnd*16807)%2147483647)/2147483647;
const pick=a=>a[Math.floor(R()*a.length)];

/* ---------- меню и роли ---------- */
const SEC=[
 {k:'p',c:'01',n:'Пульт',sub:[['dash','Пульт владельца'],['ads','Реклама и окупаемость'],['loss','Где теряем клиентов']]},
 {k:'l',c:'02',n:'Заявки',sub:[['inbox','Единый чат'],['funnel','Воронка'],['lost','Уехали · дожим'],['bot','Бот и шаблоны']]},
 {k:'z',c:'03',n:'Запись',sub:[['cal','Календарь боксов'],['today','Приёмка сегодня']]},
 {k:'w',c:'04',n:'Заказ-наряды',sub:[['wo','Заказ-наряды'],['cars','Машины и история'],['clients','Клиенты'],['mech','Экран мастера']]},
 {k:'s',c:'05',n:'Склад',sub:[['parts','Запчасти'],['pin','Приход'],['inv','Инвентаризация']]},
 {k:'t',c:'06',n:'Команда',sub:[['pay','Зарплата мастеров'],['tasks','Задачи'],['rights','Роли и права']]},
 {k:'y',c:'07',n:'Ещё',sub:[['branch','Вторая точка'],['meet','Со встречи → в демо'],['cost','Стоимость']]}
];
const SC={},CARD={};
const SECOF={},SUBN={},ALL=[];SEC.forEach(s=>s.sub.forEach(x=>{SECOF[x[0]]=s.k;SUBN[x[0]]=x[1];ALL.push(x[0])}));
const ROLES={
 'Владелец':{av:'ОЛ',n:'Олжас',do:['видит всё: деньги, рекламу, боксы','ставит цену после диагностики','смотрит, где теряются клиенты'],s:ALL.slice(),rec:1},
 'Администратор':{av:'АЙ',n:'Айым Бекова',do:['отвечает в WhatsApp и Instagram','записывает в боксы','напоминает тем, кто уехал'],s:['inbox','funnel','lost','bot','cal','today','clients','cars','tasks']},
 'Приёмщик':{av:'ЕР',n:'Ерлан Мусин',do:['встречает машину, открывает заказ-наряд','согласует цену с клиентом','выдаёт машину, принимает оплату'],s:['today','cal','wo','cars','clients','inbox','parts','tasks']},
 'Мастер':{av:'СА',n:'Самат Ержанов · бокс 2',do:['видит свои машины на телефоне','отмечает статус, фото, что нашёл','просит запчасть со склада'],s:['mech','tasks']},
 'Кладовщик':{av:'БА',n:'Бахыт Оразов',do:['принимает запчасти','выдаёт в заказ-наряд','считает остатки'],s:['parts','pin','inv','wo','tasks']}
};
const allowed=k=>ROLES[role]&&ROLES[role].s.includes(k);

/* ---------- справочники ---------- */
const CAMP={
 c1:{n:'Чистка форсунок',wa:'WhatsApp ·01',ph:'+7 707 410 22 01',bud:210000,since:'01.12',cls:'c1',st:'идёт'},
 c2:{n:'Диагностика электрики',wa:'WhatsApp ·02',ph:'+7 707 410 22 02',bud:95000,since:'18.12',cls:'c2',st:'идёт'},
 c3:{n:'Шиномонтаж',wa:'WhatsApp ·03',ph:'+7 707 410 22 03',bud:24000,since:'26.12',cls:'c3',st:'идёт · новая'},
 c4:{n:'Замена масла',wa:'WhatsApp ·04',ph:'+7 707 410 22 04',bud:0,since:'—',cls:'c4',st:'в планах · январь'},
 c0:{n:'Instagram · органика',wa:'Instagram Direct',ph:'@volt.service',bud:0,since:'—',cls:'c0',st:'всегда'},
 c9:{n:'Повторные и сарафан',wa:'WhatsApp основной',ph:'+7 707 410 22 00',bud:0,since:'—',cls:'c9',st:'всегда'}
};
const ST=[['new','Новый'],['ans','Ответили'],['qual','Квалифицирован'],['book','Записан'],['arr','Приехал'],['diag','Диагностика'],['price','Цена названа'],['work','В работе'],['paid','Оплачен']];
const STN=Object.fromEntries(ST);STN.lost='Отказ';
const LOSTR=['уехал после цены','дорого','подумаю','не наш профиль','спам / не ответил','не дозвонились'];
const MECH={
 m1:{n:'Нурбол Сейтказы',sp:'электрик',box:1,pct:40},
 m2:{n:'Самат Ержанов',sp:'диагност',box:2,pct:40},
 m3:{n:'Алибек Турсунов',sp:'форсунки, топливная',box:3,pct:40},
 m4:{n:'Дидар Касымов',sp:'электрика кузова, стеклоподъёмники',box:4,pct:40},
 m5:{n:'Руслан Ахметов',sp:'помощник, шиномонтаж',box:4,pct:35,base:150000}
};
const CARS=['Toyota Camry 2014','Hyundai Sonata 2019','Kia K5 2021','Chevrolet Cobalt 2020','Lada Vesta 2021','Geely Monjaro 2023','Chery Tiggo 7 Pro 2022','Haval Jolion 2022','Volkswagen Polo 2018','Mercedes-Benz E200 2016','BMW 520i 2015','Lexus RX350 2012','Nissan X-Trail 2017','Hyundai Tucson 2020','Kia Rio 2019','Changan CS55 2023','Toyota Land Cruiser Prado 2013','Daewoo Nexia 2015','Hyundai Accent 2018','Audi A6 2014','Kia Sportage 2022','Toyota Corolla 2017','JAC J7 2023','Skoda Octavia 2019'];
const FN=['Ерлан','Дамир','Азамат','Тимур','Асель','Нуржан','Мадина','Руслан','Бекзат','Сергей','Айгуль','Данияр','Алия','Ринат','Виктор','Жанар','Ербол','Аружан','Олег','Кайрат','Саят','Динара','Максат','Гульнар'];
const LN=['Сапаров','Ким','Ахметов','Нургалиев','Иванов','Жумабаев','Ли','Сатпаев','Абенов','Мухамеджанов','Пак','Тулеген','Оспанов','Есенов','Цой','Байжанов'];
const PLATE=()=>String(100+Math.floor(R()*899))+' '+pick(['ABA','BCD','KLM','AXT','DDA','HKE','ZTR','AOM'])+' 02';
const VIN=()=>{const c='ABCDEFGHJKLMNPRSTUVWXYZ0123456789';let s='';for(let i=0;i<17;i++)s+=c[Math.floor(R()*c.length)];return s};
const SVC={
 c1:[['Чистка форсунок на стенде (4 шт)',18000],['Ультразвуковая чистка форсунок',24000],['Замена уплотнителей форсунок',6000]],
 c2:[['Компьютерная диагностика',8000],['Поиск утечки тока',15000],['Ремонт проводки',22000],['Ремонт генератора',28000],['Ремонт стартера',25000]],
 c3:[['Шиномонтаж R16 (4 колеса)',12000],['Балансировка (4 колеса)',6000],['Сезонная перебортовка R17',16000]],
 c4:[['Замена масла и фильтра',7000]],
 c0:[['Ремонт стеклоподъёмника',14000],['Диагностика ABS',10000],['Замена датчика',9000]],
 c9:[['Компьютерная диагностика',8000],['Ремонт проводки',22000],['Чистка форсунок на стенде (4 шт)',18000]]
};
const PARTS=[
 ['Z01','Свеча зажигания NGK (иридий)','шт',2600,3900,38,16],
 ['Z02','Уплотнители форсунок (комплект 4 шт)','компл',2400,4200,22,10],
 ['Z03','Промывочная жидкость для стенда 1 л','л',3100,0,14,6],
 ['Z04','Фильтр-сетка форсунки','шт',350,800,60,20],
 ['Z05','Датчик положения коленвала (ДПКВ)','шт',6800,11500,5,3],
 ['Z06','Датчик массового расхода воздуха (ДМРВ)','шт',14500,23000,2,2],
 ['Z07','Лямбда-зонд универсальный','шт',16200,26000,3,2],
 ['Z08','Реле 12 В 40 А','шт',900,2000,26,10],
 ['Z09','Предохранители (набор)','набор',700,1800,18,8],
 ['Z10','Регулятор напряжения генератора','шт',5400,9800,4,3],
 ['Z11','Щётки стартера (комплект)','компл',3200,6200,6,3],
 ['Z12','Мотор стеклоподъёмника (универс.)','шт',11800,19500,1,2],
 ['Z13','Блок кнопок стеклоподъёмника','шт',7900,13500,3,2],
 ['Z14','Аккумулятор 60 Ач','шт',32000,42000,4,2],
 ['Z15','Лампа H7 (пара)','пара',2100,4200,20,8],
 ['Z16','Провод ПВАМ 1,5 мм² (м)','м',120,400,240,100],
 ['Z17','Масло 5W-30 синтетика 4 л','шт',13200,18900,8,6],
 ['Z18','Фильтр масляный','шт',1900,3600,12,8]
].map(r=>({id:r[0],n:r[1],u:r[2],buy:r[3],sell:r[4],q:r[5],min:r[6]}));
const PT=id=>PARTS.find(p=>p.id===id)||PARTS[0];
const LSK='volt_service_demo_v1';
let role='Владелец',cur='dash',D;

/* ---------- данные ---------- */
function mkName(i){return FN[i%FN.length]+' '+LN[(i*7)%LN.length]}
function seed(){
 rnd=11;
 const d={log:[],sc:{},parts:PARTS.map(p=>({...p})),tasks:[],rcv:[],cnt:{lead:1300,wo:418}};
 // клиенты и машины
 d.cli=[];for(let i=0;i<24;i++){d.cli.push({id:'K'+String(i+1).padStart(3,'0'),n:mkName(i),ph:'+7 7'+String(Math.floor(10+R()*89))+' '+String(Math.floor(100+R()*899))+' '+String(Math.floor(10+R()*89))+' '+String(Math.floor(10+R()*89)),car:CARS[i],plate:PLATE(),vin:VIN(),km:Math.round((40+R()*180))*1000,src:pick(['c1','c1','c2','c0','c9','c3']),first:addD(TODAY,-Math.floor(5+R()*170)),visits:[]})}
 const histW=[['Компьютерная диагностика',8000],['Чистка форсунок на стенде (4 шт)',18000],['Ремонт проводки',22000],['Ремонт стеклоподъёмника',14000],['Ремонт генератора',28000],['Замена датчика',9000]];
 d.cli.forEach((c,i)=>{const n=i%4===0?3:i%3===0?2:1;for(let k=0;k<n;k++){const w=pick(histW);c.visits.push({d:addD(TODAY,-Math.floor(10+R()*160)),w:w[0],sum:w[1]+Math.round(R()*12)*1000,m:pick(['m1','m2','m3','m4']),km:c.km-Math.round(R()*9000)})}c.visits.sort((a,b)=>a.d<b.d?1:-1)});
 // лиды: живые за сегодня/вчера
 const T=[
  ['c1','wa','new','11:31','Здравствуйте, сколько стоит чистка форсунок на Камри 2.5?',null],
  ['c1','wa','new','11:18','Добрый день. Машина троит на холостых, можно сегодня?',null],
  ['c2','wa','new','11:02','Аккумулятор садится за ночь, где-то утечка. Сколько диагностика?',null],
  ['c0','ig','new','10:47','Стеклоподъёмник водителя не работает, делаете?',null],
  ['c3','wa','ans','10:40','Переобуться R17 сколько?',null],
  ['c1','wa','ans','10:22','А ультразвук или стенд? В чём разница?',null],
  ['c2','wa','qual','10:05','Горит чек, ошибка P0300',true],
  ['c1','ig','qual','09:51','Хочу почистить форсунки, Хёндай Соната',true],
  ['c2','wa','qual','09:40','Подработать бы стартер, крутит медленно',true],
  ['c1','wa','qual','09:12','Сколько по времени чистка?',false],
  ['c3','wa','book','09:03','Шиномонтаж на 15:00 можно?',true],
  ['c1','wa','book','29.12','Запишите на завтра на чистку',true],
  ['c2','wa','book','29.12','Генератор не заряжает',true],
  ['c9','wa','book','29.12','Это Дамир, снова к вам по проводке',true],
  ['c1','wa','arr','08:40','Я подъехал',true],
  ['c2','wa','diag','08:55','Машина у вас, что там?',true],
  ['c1','wa','price','09:30','Дороговато, подумаю',true],
  ['c2','ig','work','27.12','Ок, делайте',true],
  ['c1','wa','work','29.12','Согласен на ультразвук',true],
  ['c9','wa','paid','29.12','Спасибо, всё работает',true],
  ['c1','wa','paid','29.12','Оплатил на Kaspi',true],
  ['c3','wa','paid','29.12','Спасибо!',true]];
 d.leads=[];
 T.forEach((x,i)=>{const id='Л-'+(d.cnt.lead++);const nm=mkName(i<14?i+5:i+10);const svc=pick(SVC[x[0]]);
  const msgs=[['cl',x[4],x[3].includes('.')?'09:10':x[3]]];
  if(x[2]!=='new'){msgs.push(['me',x[0]==='c3'?'Здравствуйте! Шиномонтаж R17 — 16 000 ₸ за 4 колеса, есть окно сегодня в 15:00 и 16:00. Записать?':'Здравствуйте! Это Вольт Сервис. Подскажите марку и год машины — скажу цену и запишу на удобное время.',x[3].includes('.')?'09:12':x[3]])}
  if(['qual','book','arr','diag','price','work','paid'].includes(x[2]))msgs.push(['cl',CARS[(i+3)%CARS.length],'']);
  if(['book','arr','diag','price','work','paid'].includes(x[2]))msgs.push(['bot','Вы записаны: '+(x[2]==='book'?'31.12 в 10:00':'30.12 в 08:30')+', бокс '+(1+i%4)+'. Адрес: ул. Рыскулова 140/3. За 2 часа пришлём напоминание.','']);
  d.leads.push({id,n:nm,ph:'+7 70'+(1+i%8)+' '+String(300+i*37).slice(0,3)+' '+String(10+i*3).slice(-2)+' '+String(40+i*7).slice(-2),ch:x[1],camp:x[0],st:x[2],t:x[3],liq:x[5],svc:svc[0],car:CARS[(i+3)%CARS.length],who:x[2]==='new'?(i%2?'Айым Бекова':null):'Айым Бекова',msgs,reason:'',fu:null,wo:null,price:0})});
 // клиенты, уехавшие после цены — дожим
 const LST=[['Асель Ким','Kia Rio 2019','c1','уехал после цены',29000,'27.12',1],['Ринат Цой','Lexus RX350 2012','c2','дорого',46000,'26.12',2],['Виктор Иванов','Daewoo Nexia 2015','c1','подумаю',18000,'28.12',1],['Жанар Оспанова','Hyundai Accent 2018','c2','уехал после цены',22000,'29.12',0],['Олег Пак','Audi A6 2014','c2','уехал после цены',64000,'23.12',3],['Динара Абенова','Toyota Corolla 2017','c1','подумаю',24000,'25.12',2],['Максат Тулеген','Skoda Octavia 2019','c3','дорого',16000,'28.12',1]];
 LST.forEach((x,i)=>{d.leads.push({id:'Л-'+(d.cnt.lead++),n:x[0],ph:'+7 777 '+(210+i*13)+' '+(31+i)+' '+(10+i*4),ch:i%3?'wa':'ig',camp:x[2],st:'lost',t:x[5],liq:true,svc:pick(SVC[x[2]])[0],car:x[1],who:'Айым Бекова',msgs:[['cl','Сколько будет стоить?','10:15'],['me','После диагностики: '+tg(x[4])+' с запчастями.','12:40'],['cl',x[3]==='дорого'?'Дорого, поищу дешевле':x[3]==='подумаю'?'Подумаю, напишу':'Ок, я пока поеду','12:44']],reason:x[3],fu:{step:x[6],last:x[5]},wo:null,price:x[4]})});
 // помесячные итоги по рекламе (1–29 декабря)
 d.agg={c1:{lead:1148,liq:612,book:214,arr:161,price:149,paid:118,rev:3870000},c2:{lead:322,liq:190,book:71,arr:52,price:47,paid:37,rev:1520000},c3:{lead:64,liq:41,book:18,arr:12,price:12,paid:10,rev:146000},c4:{lead:0,liq:0,book:0,arr:0,price:0,paid:0,rev:0},c0:{lead:140,liq:96,book:44,arr:37,price:35,paid:31,rev:1210000},c9:{lead:58,liq:58,book:41,arr:39,price:38,paid:36,rev:1640000}};
 d.lostR={'не ответили вовремя':168,'не наш профиль / спам':487,'не дозвонились / пропал':211,'не записался: «подумаю»':232,'не приехал на запись':74,'уехал после цены':51,'дорого':17};
 // заказ-наряды
 const WO=[
  [1,1,'m1','work','Не заряжает АКБ, лампа горит','c2',[['Ремонт генератора',28000],['Компьютерная диагностика',8000]],[['Z10',1]],'08:30'],
  [2,2,'m2','diag','Чек горит, троит на холостых','c2',[['Компьютерная диагностика',8000]],[],'09:10'],
  [0,3,'m3','appr','Плавают обороты, расход вырос','c1',[['Ультразвуковая чистка форсунок',24000],['Замена уплотнителей форсунок',6000]],[['Z02',1],['Z04',4]],'09:00'],
  [3,null,'m4','ready','Не работает стеклоподъёмник пассажира','c0',[['Ремонт стеклоподъёмника',14000]],[['Z12',1]],'10:05'],
  [4,null,'m1','paid','Утечка тока, садится АКБ','c2',[['Поиск утечки тока',15000],['Ремонт проводки',22000]],[['Z08',2],['Z16',6]],'29.12'],
  [5,null,'m3','paid','Чистка форсунок','c1',[['Чистка форсунок на стенде (4 шт)',18000]],[['Z02',1]],'29.12'],
  [6,null,'m2','left','Ошибка по лямбде','c1',[['Компьютерная диагностика',8000],['Замена датчика',9000]],[['Z07',1]],'29.12'],
  [7,null,'m5','paid','Переобуть, R17','c3',[['Сезонная перебортовка R17',16000]],[],'29.12'],
  [8,null,'m4','paid','Не работают кнопки на двери','c0',[['Ремонт стеклоподъёмника',14000]],[['Z13',1]],'28.12'],
  [9,null,'m1','paid','Не крутит стартер','c9',[['Ремонт стартера',25000]],[['Z11',1]],'28.12']];
 d.wo=WO.map((x,i)=>{const c=d.cli[x[0]];return {id:'ЗН-'+(d.cnt.wo++),cli:c.id,box:x[1],m:x[2],st:x[3],comp:x[4],camp:x[5],works:x[6].map(w=>({n:w[0],p:w[1]})),parts:x[7].map(p=>({s:p[0],q:p[1]})),t:x[8],diag:x[3]==='work'||x[3]==='appr'||x[3]==='ready'||x[3]==='paid'||x[3]==='left'?(i===2?'Форсунки льют, 2 и 4 — факел с подтёками. Уплотнители задубели. Рекомендую ультразвук + уплотнители.':i===0?'Выгорел регулятор напряжения, щётки на исходе. Остальное в норме.':'Проверено, причина найдена — см. работы.'):'',photos:x[3]==='diag'?1:3,pay:x[3]==='paid'?pick(['Kaspi QR','Kaspi перевод','наличные']):'',appr:x[3]==='work'||x[3]==='ready'||x[3]==='paid'?'согласовано в WhatsApp':'',lead:null}});
 // календарь (сегодня): [бокс, с, до, машина · работа, статус, заказ-наряд, заявка]
 d.cal=[
  [1,'08:30','11:30','Hyundai Sonata · генератор','g',0],[1,'12:00','13:00','Kia Rio · диагностика','b',null],[1,'14:00','16:00','Toyota Corolla · проводка','b',null],
  [2,'09:00','10:30','Kia K5 · диагностика','y',1],[2,'11:00','12:00','Chevrolet Cobalt · чек','b',null],[2,'15:00','16:00','Lada Vesta · АКБ','b',null],
  [3,'09:00','12:00','Toyota Camry · форсунки','y',2],[3,'13:00','15:00','Geely Monjaro · форсунки','b',null],[3,'16:00','18:00','Nissan X-Trail · форсунки','b',null],
  [4,'10:00','11:00','Chevrolet Cobalt · стеклоподъёмник','g',3],[4,'15:00','16:00','Шиномонтаж R16 · Тимур','b',null],[4,'16:00','17:00','Шиномонтаж R17','b',null]];
 d.cal.forEach(x=>{if(x[5]!=null)x[5]=d.wo[x[5]].id});
 d.tasks=[
  {id:1,t:'Заказать уплотнители форсунок — осталось 22 компл.',who:'Бахыт Оразов',due:'31.12',st:'в работе'},
  {id:2,t:'Обзвонить 7 клиентов «уехал после цены» за неделю',who:'Айым Бекова',due:'30.12',st:'новая'},
  {id:3,t:'Запустить рекламу «Замена масла» — отдельный номер WhatsApp ·04',who:'Олжас',due:'05.01',st:'новая'},
  {id:4,t:'Откалибровать стенд для форсунок',who:'Алибек Турсунов',due:'31.12',st:'новая'},
  {id:5,t:'Сверить кассу Kaspi за декабрь',who:'Олжас',due:'31.12',st:'в работе'},
  {id:6,t:'Фото «до/после» чистки форсунок — в Instagram',who:'Айым Бекова',due:'29.12',st:'готово'}];
 d.rcv=[{id:'ПР-112',sup:'ТОО «Автоэлектрика Опт»',doc:'Накл. № 3381 от 30.12',st:'в пути',lines:[['Z02',30],['Z08',40],['Z10',4]]},{id:'ПР-111',sup:'ИП «Форсаж Запчасти»',doc:'Накл. № 0917 от 27.12',st:'принято',lines:[['Z01',40],['Z04',80],['Z15',20]]}];
 d.inv={done:false,f:{}};
 d.branch='Рыскулова 140/3';
 d.log=[
  {t:'30.12 11:31',w:'Система',a:'Новый лид Л-1300 · WhatsApp ·01 «Чистка форсунок» → назначен Айым Бековой',sec:'Заявки'},
  {t:'30.12 10:12',w:'Алибек Турсунов',a:'ЗН-420 Toyota Camry: диагностика готова, 3 фото — ждёт цену',sec:'Боксы'},
  {t:'30.12 09:40',w:'Система',a:'Напоминание о записи отправлено 6 клиентам (за 2 часа)',sec:'Запись'},
  {t:'30.12 09:05',w:'Ерлан Мусин',a:'Приёмка: Kia K5 · бокс 2 · ЗН-419',sec:'Боксы'},
  {t:'29.12 18:20',w:'Олжас',a:'ЗН-424 закрыт — оплата Kaspi QR 41 000 ₸',sec:'Деньги'},
  {t:'29.12 17:02',w:'Система',a:'Дожим: 3 клиентам «уехал после цены» отправлено напоминание (день 1)',sec:'Заявки'}];
 return d;
}
function load(){try{const s=localStorage.getItem(LSK);if(s){const x=JSON.parse(s);if(x&&x.leads&&x.wo&&x.agg)return x}}catch(e){}return seed()}
function save(){try{localStorage.setItem(LSK,JSON.stringify(D))}catch(e){}}
function resetAll(){D=seed();save();build();toast('Данные демо возвращены к исходным.')}
function logA(w,a,sec){D.log.unshift({t:'30.12 '+NOW,w,a,sec});save()}

/* ---------- расчёты ---------- */
const LD=id=>D.leads.find(l=>l.id===id);
const WOx=id=>D.wo.find(w=>w.id===id);
const CL=id=>D.cli.find(c=>c.id===id);
const woSum=w=>w.works.reduce((a,x)=>a+x.p,0)+w.parts.reduce((a,p)=>a+PT(p.s).sell*p.q,0);
const woLab=w=>w.works.reduce((a,x)=>a+x.p,0);
const WOST=[['recv','Приёмка'],['diag','Диагностика'],['appr','Согласование цены'],['work','В работе'],['ready','Готово к выдаче'],['paid','Выдан · оплачен']];
const WOSTN=Object.fromEntries(WOST);WOSTN.left='Уехал после цены';
const wodot=s=>dot(s==='paid'?'ok':s==='left'?'bad':s==='appr'?'y':s==='ready'?'b':s==='work'?'b':'wr',WOSTN[s]);
const newLeads=()=>D.leads.filter(l=>l.st==='new');
const lateLeads=()=>newLeads().filter(l=>!l.t.includes('.')&&mins(NOW)-mins(l.t)>15);
const lostDue=()=>D.leads.filter(l=>l.st==='lost'&&l.fu&&l.fu.step<3&&['уехал после цены','дорого','подумаю'].includes(l.reason));
function campStat(k){const a=D.agg[k],c=CAMP[k];const spend=c.bud;return {...a,spend,cpl:a.lead?spend/a.lead:0,cpp:a.paid?spend/a.paid:0,romi:spend?(a.rev*0.55-spend)/spend*100:null,conv:a.lead?a.paid/a.lead*100:0,avg:a.paid?a.rev/a.paid:0}}
const totAgg=()=>Object.keys(D.agg).reduce((s,k)=>{Object.keys(D.agg[k]).forEach(f=>s[f]=(s[f]||0)+D.agg[k][f]);return s},{});

/* ---------- элементы интерфейса ---------- */
const head=(t,p,b='')=>`<div class="hd"><div><h2>${t}</h2>${p?`<p>${p}</p>`:''}</div>${b?`<div class="btns">${b}</div>`:''}</div>`;
const kpi=a=>`<div class="kpis">${a.map(x=>`<div class="k ${x[3]||''}"><small>${x[0]}</small><b>${x[1]}</b>${x[2]?`<i>${x[2]}</i>`:''}</div>`).join('')}</div>`;
const blk=(t,b,s='',bt='')=>`<div class="blk"><div class="bh"><h3>${t}</h3>${s||bt?`<div class="btns">${s?`<small>${s}</small>`:''}${bt}</div>`:''}</div><div class="bb">${b}</div></div>`;
const blk0=(t,b,s='',bt='')=>`<div class="blk"><div class="bh"><h3>${t}</h3>${s||bt?`<div class="btns">${s?`<small>${s}</small>`:''}${bt}</div>`:''}</div><div class="tw">${b}</div></div>`;
const tbl=(h,rows)=>`<table class="t"><thead><tr>${h.map(x=>x[0]==='>'?`<th class="r">${x.slice(1)}</th>`:`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.join('')||`<tr><td colspan="${h.length}" class="small">Пусто</td></tr>`}</tbody></table>`;
const dot=(c,t)=>`<span class="dt ${c}">${t}</span>`;
const bar=(v,c='')=>`<div class="bar ${c}"><i style="width:${Math.max(0,Math.min(100,v))}%"></i></div>`;
const said=(t,w='Олжас')=>`<div class="said"><b>СО ВСТРЕЧИ 29.12 · ${w.toUpperCase()}</b>«${t}»</div>`;
const btn=(t,f,c='g')=>`<button class="btn ${c}" onclick="${f}">${t}</button>`;
const sbtn=(t,f,c='g')=>`<button class="btn sm ${c}" onclick="${f}">${t}</button>`;
const chi=c=>c==='ig'?'<span class="ch ig" title="Instagram">IG</span>':c==='tel'?'<span class="ch tel">☎</span>':'<span class="ch wa" title="WhatsApp">WA</span>';
const camp=k=>`<span class="lbl ${k==='c1'?'y':k==='c2'?'b':k==='c3'?'g':k==='c0'?'r':''}">${esc(CAMP[k].n)}</span>`;

/* ---------- 01 · пульт ---------- */
SC.dash=()=>{const A=totAgg();
 const late=lateLeads().length,nl=newLeads().length,lost=lostDue().length,appr=D.wo.filter(w=>w.st==='appr').length;
 const spend=Object.values(CAMP).reduce((a,c)=>a+c.bud,0);const load=[1,2,3,4].map(b=>{const s=D.cal.filter(x=>x[0]===b);return s.reduce((a,x)=>a+mins(x[2])-mins(x[1]),0)/(10*60)*100});
 const M=Object.entries(MECH).map(([k,m])=>{const W=D.wo.filter(w=>w.m===k&&['paid','ready','work'].includes(w.st));return {k,m,n:W.length,lab:W.reduce((a,w)=>a+woLab(w),0)}});
 return head('Пульт владельца','Главное за сегодня и за декабрь. Каждая цифра открывается — до заявки, машины или заказ-наряда.',btn('Где теряем клиентов',"go('loss')")+btn('Окупаемость рекламы',"go('ads')",'y'))
 +kpi([['Выручка декабря',mln(A.rev),A.paid+' оплат · средний чек '+tg(A.rev/A.paid)],['Заявок за декабрь',fmt(A.lead),'ликвидных '+fmt(A.liq)+' · '+pct(A.liq/A.lead*100)],['Доехали до бокса',fmt(A.arr),pct(A.arr/A.liq*100)+' от ликвидных','wr'],['Реклама за декабрь',tg(spend),'на 1 оплату — '+tg(spend/(D.agg.c1.paid+D.agg.c2.paid+D.agg.c3.paid)),'ok'],['Загрузка боксов',pct(load.reduce((a,x)=>a+x,0)/4),'сегодня, 10 рабочих часов','y']])
 +`<div class="g64">${blk('Требует решения сейчас',tbl(['Что','Сколько',''],[
   `<tr class="${late?'hl':''}"><td>${dot(late?'bad':'ok','Заявки без ответа больше 15 минут')}</td><td class="r num">${late} из ${nl}</td><td class="r">${sbtn('Ответить',"go('inbox')",late?'r':'g')}</td></tr>`,
   `<tr class="${appr?'wl':''}"><td>${dot(appr?'y':'ok','Машины ждут вашу цену после диагностики')}</td><td class="r num">${appr}</td><td class="r">${sbtn('Открыть',"go('wo')",'y')}</td></tr>`,
   `<tr><td>${dot('wr','Уехали после цены — пора напомнить')}</td><td class="r num">${lost}</td><td class="r">${sbtn('Дожим',"go('lost')")}</td></tr>`,
   `<tr><td>${dot('b','Записаны на сегодня, ещё не приехали')}</td><td class="r num">${D.cal.filter(x=>x[4]==='b').length}</td><td class="r">${sbtn('Календарь',"go('cal')")}</td></tr>`,
   `<tr><td>${dot(D.parts.filter(p=>p.q<p.min).length?'wr':'ok','Запчасти ниже минимума')}</td><td class="r num">${D.parts.filter(p=>p.q<p.min).length}</td><td class="r">${sbtn('Склад',"go('parts')")}</td></tr>`]))}
  ${blk('Боксы сейчас',[1,2,3,4].map((b,i)=>{const w=D.wo.find(x=>x.box===b&&!['paid','left','ready'].includes(x.st));return `<div style="display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px solid var(--line);align-items:center"><div><b>Бокс ${b}</b> <span class="small">${MECH['m'+b].n}</span><br>${w?`<a style="cursor:pointer" onclick="card('wo','${w.id}')">${esc(CL(w.cli).car)} · ${wodot(w.st)}</a>`:'<span class="small">свободен до '+(D.cal.find(x=>x[0]===b&&x[4]==='b')||[0,'','—'])[1]+'</span>'}</div><div style="width:110px">${bar(load[i],load[i]>80?'bad':load[i]>55?'y':'')}<span class="small">${pct(load[i])}</span></div></div>`}).join(''))}</div>`
 +`<div class="g2">${blk0('Реклама — что приносит деньги',tbl(['Кампания','>Заявок','>Оплат','>Выручка','>На 1 оплату'],['c1','c2','c3','c0','c9'].map(k=>{const s=campStat(k);return `<tr class="cl" onclick="go('ads')"><td>${camp(k)}</td><td class="r num">${fmt(s.lead)}</td><td class="r num">${s.paid}</td><td class="r num">${tg(s.rev)}</td><td class="r num">${s.spend?tg(s.cpp):'—'}</td></tr>`})),'1–29 декабря')}
  ${blk0('Мастера за сегодня',tbl(['Мастер','Специализация','>Машин','>Работы'],M.map(x=>`<tr><td>${esc(x.m.n)}</td><td class="small">${esc(x.m.sp)}</td><td class="r num">${x.n}</td><td class="r num">${tg(x.lab)}</td></tr>`)),'',sbtn('Зарплата',"go('pay')"))}</div>`;
};

SC.ads=()=>{const K=['c1','c2','c3','c4','c0','c9'];const A=totAgg();
 return head('Реклама и окупаемость','По каждой рекламе — путь от заявки до оплаты. Бюджет вносите сами, остальное система считает по заявкам и заказ-нарядам.',btn('Изменить бюджеты',"card('budget')")+btn('Новая реклама',"card('newcamp')",'y'))
 +said('Я же должен понимать, что реклама окупается, не окупается, где теряется. Если тридцать человек, две рекламы — пятьдесят. Это искать, разделять и считать — гиблое дело.')
 +blk0('Кампании · 1–29 декабря',tbl(['Кампания','Канал / номер','>Бюджет','>Заявок','>Ликвидных','>Записались','>Приехали','>Оплатили','>Выручка','>Цена заявки','>Цена клиента','>Окупаемость'],K.map(k=>{const s=campStat(k),c=CAMP[k];return `<tr class="cl" onclick="card('camp','${k}')"><td>${camp(k)}<br><span class="small">${esc(c.st)}</span></td><td class="small">${esc(c.wa)}<br>${esc(c.ph)}</td><td class="r num">${c.bud?tg(c.bud):'—'}</td><td class="r num">${fmt(s.lead)}</td><td class="r num">${fmt(s.liq)}</td><td class="r num">${s.book}</td><td class="r num">${s.arr}</td><td class="r num"><b>${s.paid}</b></td><td class="r num">${tg(s.rev)}</td><td class="r num">${s.spend&&s.lead?tg(s.cpl):'—'}</td><td class="r num">${s.spend&&s.paid?tg(s.cpp):'—'}</td><td class="r">${s.romi==null?'<span class="small">без бюджета</span>':dot(s.romi>100?'ok':s.romi>0?'wr':'bad','×'+(1+s.romi/100).toFixed(1))}</td></tr>`}).concat([`<tr class="tot"><td>Итого</td><td></td><td class="r num">${tg(K.reduce((a,k)=>a+CAMP[k].bud,0))}</td><td class="r num">${fmt(A.lead)}</td><td class="r num">${fmt(A.liq)}</td><td class="r num">${A.book}</td><td class="r num">${A.arr}</td><td class="r num">${A.paid}</td><td class="r num">${tg(A.rev)}</td><td></td><td></td><td></td></tr>`])),'окупаемость = (выручка × 55% маржи − бюджет) / бюджет')
 +`<div class="g2">${blk('Как система узнаёт, с какой рекламы клиент',`<ol class="steps" style="margin:0;padding-left:18px;line-height:1.55"><li><b>Отдельный номер WhatsApp на рекламу</b> — самый точный способ: каждая кампания ведёт на свой номер (·01, ·02, ·03), все номера приходят в один общий чат. Метка ставится сама, 100%.</li><li><b>Метка в ссылке</b> (текст «Здравствуйте! Чистка форсунок» или ref) — работает, но WhatsApp передаёт её <u>не всегда</u>.</li><li><b>По услуге</b> — если человек пишет про шиномонтаж, а реклама шиномонтажа одна — администратор ставит метку одной кнопкой.</li></ol>`)}
 ${blk('Сколько приходит в день · ·01 «Чистка форсунок»',`<div class="chart">${[38,41,36,44,40,29,33,42,45,39,37,40,43,38].map((v,i)=>`<div class="${i===13?'y':''}" style="height:${v*2.6}px"><span>${16+i}</span></div>`).join('')}</div><p class="small" style="margin:14px 0 0">≈40 заявок в день с одной рекламы. После запуска ·02 и ·03 — каждая считается отдельно, без «каши».</p>`)}</div>`;
};

SC.loss=()=>{const A=totAgg();const S=[['Заявок',A.lead,''],['Ликвидных',A.liq,'не наш профиль, спам'],['Записались',A.book,'не ответили вовремя, «подумаю»'],['Приехали',A.arr,'не приехали на запись'],['Узнали цену',A.price,''],['Оплатили',A.paid,'уехали после цены']];
 const LR=Object.entries(D.lostR).sort((a,b)=>b[1]-a[1]);const mx=LR[0][1];
 return head('Где теряем клиентов','Каждый этап — сколько дошло и сколько потеряли. Причину отказа администратор выбирает одной кнопкой, система собирает статистику.',btn('Список «уехали»',"go('lost')",'y'))
 +said('Даём про цену информацию — и они уезжают и теряются.')
 +`<div class="flowx">${S.map((x,i)=>`<div class="${i===5?'on':''}"><small>${x[0]}</small><b>${fmt(x[1])}</b>${i?`<span class="small">${pct(x[1]/S[i-1][1]*100)} от прошлого</span><br><span class="lost">−${fmt(S[i-1][1]-x[1])}</span>`:'<span class="small">1–29 декабря</span>'}</div>`).join('')}</div>`
 +`<div class="g2">${blk('Причины потерь',LR.map(([k,v])=>`<div style="display:grid;grid-template-columns:1fr 70px 150px;gap:10px;align-items:center;padding:5px 0;border-bottom:1px solid var(--line)"><span>${esc(k)}</span><span class="num" style="text-align:right">${v}</span>${bar(v/mx*100,k.includes('цены')||k==='дорого'?'bad':k.includes('вовремя')?'wr':'')}</div>`).join(''))}
 ${blk('Что возвращаем',`<p style="margin-top:0"><b>168 заявок</b> потеряны, потому что ответили позже 15 минут. В системе таймер: заявка без ответа краснеет и через 15 минут уходит второму человеку.</p><p><b>${A.price-A.paid} клиентов</b> узнали цену и уехали. Каждому через 1, 3 и 7 дней уходит напоминание в WhatsApp — шаблон с именем, машиной и ценой.</p><p style="margin-bottom:0"><b>${D.lostR['не приехал на запись']} не приехали</b> — напоминание о записи за день и за 2 часа уже включено.</p>`,'',btn('Настроить напоминания',"go('bot')"))}</div>`;
};

/* ---------- 02 · заявки ---------- */
let INF='all';
SC.inbox=()=>{const L=D.leads.filter(l=>l.st!=='paid'&&(INF==='all'||(INF==='new'?l.st==='new':INF==='mine'?l.who==='Айым Бекова':l.camp===INF))).sort((a,b)=>(a.st==='new'?0:1)-(b.st==='new'?0:1)||(b.t>a.t?1:-1));
 const sel=LD(D.sc.lead)||L[0]||D.leads[0];D.sc.lead=sel.id;const late=!sel.t.includes('.')&&sel.st==='new'&&mins(NOW)-mins(sel.t)>15;
 return head('Единый чат','WhatsApp (все номера) и Instagram Direct — в одном окне. Новая заявка назначается ответственному сама, таймер считает время ответа.',`<div class="seg">${[['all','Все'],['new','Новые '+newLeads().length],['mine','Мои'],['c1','·01 форсунки'],['c2','·02 электрика'],['c3','·03 шины']].map(x=>`<a class="${INF===x[0]?'on':''}" onclick="INF='${x[0]}';build()">${x[1]}</a>`).join('')}</div>`+btn('+ Заявка вручную',"card('newlead')"))
 +said('Некоторые пишут в Инстаграм, отвечает один человек, другой — иногда бывает поздно отвечают. Вот это надо отрегулировать.')
 +`<div class="inbox"><div class="ilist">${L.map(l=>{const lt=l.st==='new'&&!l.t.includes('.')&&mins(NOW)-mins(l.t)>15;return `<div class="it ${l.id===sel.id?'on':''}" onclick="D.sc.lead='${l.id}';build()">${chi(l.ch)}<div class="w"><b>${esc(l.n)}</b><span class="m">${esc(l.msgs[l.msgs.length-1][1])}</span><span class="m">${camp(l.camp)} · ${STN[l.st]}</span></div><div class="tm ${lt?'late':''}">${l.t.includes('.')?l.t:l.st==='new'?ago(l.t):l.t}${lt?'<br>без ответа':''}</div></div>`}).join('')}</div>
 <div class="chat"><div class="chh"><div>${chi(sel.ch)} <b>${esc(sel.n)}</b> <span class="small">${esc(sel.ph)} · ${esc(sel.car)}</span><br>${camp(sel.camp)} <span class="small">${esc(CAMP[sel.camp].wa)} · ответственный: ${esc(sel.who||'— назначается')}</span></div><div class="btns">${late?`<span class="lbl r">без ответа ${ago(sel.t)}</span>`:''}${dot(sel.st==='lost'?'bad':sel.st==='new'?'wr':'b',STN[sel.st])}${sbtn('Записать в бокс',`card('book','${sel.id}')`,'y')}${sbtn('Не ликвид',`card('notliq','${sel.id}')`)}</div></div>
 <div class="msgs">${sel.msgs.map(m=>`<div class="mg ${m[0]==='me'?'me':m[0]==='bot'?'bot':''}">${esc(m[1])}<small>${m[0]==='bot'?'бот · ':m[0]==='me'?'Вольт Сервис · ':''}${m[2]||''}</small></div>`).join('')}</div>
 <div class="tpl">${TPL.slice(0,5).map((t,i)=>`<a onclick="sendTpl('${sel.id}',${i})">${esc(t[0])}</a>`).join('')}</div>
 <div class="compose"><input id="msgin" placeholder="Ответ клиенту — уйдёт в ${sel.ch==='ig'?'Instagram Direct':'WhatsApp'}" onkeydown="if(event.key==='Enter')sendMsg('${sel.id}')">${btn('Отправить',`sendMsg('${sel.id}')`,'b')}</div></div></div>`;
};
const TPL=[
 ['Приветствие и вопрос о машине','Здравствуйте! Это Вольт Сервис, автоэлектрика и диагностика. Подскажите марку, год и что беспокоит — скажу цену и запишу.'],
 ['Цена чистки форсунок','Чистка форсунок на стенде — 18 000 ₸ за 4 шт, ультразвук — 24 000 ₸. Занимает 2–3 часа. Есть окно сегодня в 13:00. Записать?'],
 ['Свободные окна','Свободно сегодня: 13:00 (бокс 3), 15:00 (бокс 2). Завтра с 09:00. Какое время удобно?'],
 ['Адрес и как проехать','Мы на ул. Рыскулова 140/3, въезд со двора, ворота с жёлтой полосой. Карта: 2GIS «Вольт Сервис».'],
 ['Диагностика бесплатно при ремонте','Диагностика 8 000 ₸ — если ремонтируете у нас, она бесплатна.'],
 ['Напоминание · день 1','{имя}, здравствуйте! Вчера смотрели вашу {машина}. Цена ремонта {цена} держится до конца недели. Записать на удобное время?'],
 ['Напоминание · день 3','{имя}, напоминаем про {машина}: если тянуть с {работа}, может выйти дороже. Сделаем за один день, можно в рассрочку Kaspi.'],
 ['Напоминание · день 7','{имя}, для вас скидка 10% на {работа} до конца месяца. Ответьте «да» — подберём время.']];
function sendTpl(id,i){const l=LD(id);l.msgs.push(['me',TPL[i][1].replace('{имя}',l.n.split(' ')[0]).replace('{машина}',l.car).replace('{цена}',tg(l.price)).replace('{работа}',l.svc.toLowerCase()),NOW]);if(l.st==='new'){l.st='ans';l.who=l.who||'Айым Бекова';logA('Айым Бекова',`${l.id}: ответ по шаблону «${TPL[i][0]}»`,'Заявки')}save();build()}
function sendMsg(id){const v=(document.getElementById('msgin')||{}).value;if(!v){toast('Напишите ответ или выберите шаблон сверху.');return}const l=LD(id);l.msgs.push(['me',v,NOW]);if(l.st==='new'){l.st='ans';l.who=l.who||ROLES[role].n}save();build()}

SC.funnel=()=>{const C=['new','ans','qual','book','arr','diag','price','work','paid'];const L=D.leads.filter(l=>l.st!=='lost');
 return head('Воронка заявок','Перетащите карточку на следующий этап или откройте её. Цвет полосы — реклама, из которой пришёл клиент.',btn('+ Заявка',"card('newlead')")+btn('Уехали · дожим',"go('lost')",'y'))
 +`<div class="btns" style="margin-bottom:10px">${['c1','c2','c3','c0','c9'].map(k=>camp(k)).join(' ')}</div>`
 +`<div class="kan">${C.map(s=>{const I=L.filter(l=>l.st===s);return `<div class="col" ondragover="event.preventDefault();this.classList.add('drop')" ondragleave="this.classList.remove('drop')" ondrop="dropL(event,'${s}')"><h4>${STN[s]}<b>${I.length}</b></h4><div class="cc">${I.map(l=>`<div class="cd ${CAMP[l.camp].cls} ${l.st==='new'&&!l.t.includes('.')&&mins(NOW)-mins(l.t)>15?'late':''}" draggable="true" ondragstart="event.dataTransfer.setData('t','${l.id}')" onclick="card('lead','${l.id}')"><b>${esc(l.n)}</b>${esc(l.car)}<div class="r2">${chi(l.ch)}<span>${esc(l.svc.length>26?l.svc.slice(0,26)+'…':l.svc)}</span><span class="num">${l.t}</span></div></div>`).join('')}</div></div>`}).join('')}</div>`;
};
function dropL(e,s){e.preventDefault();const id=e.dataTransfer.getData('t');moveL(id,s)}
function moveL(id,s){const l=LD(id);if(!l)return;const was=l.st;l.st=s;if(s==='paid'){D.agg[l.camp].paid++;D.agg[l.camp].rev+=l.price||18000}logA(ROLES[role].n,`${id} ${esc(l.n)}: «${STN[was]}» → «${STN[s]}»`,'Заявки');save();build();toast(`${esc(l.n)} → <b>${STN[s]}</b>. Этап и время записаны — по ним считается конверсия рекламы.`)}

SC.lost=()=>{const L=D.leads.filter(l=>l.st==='lost').sort((a,b)=>(a.fu&&a.fu.step)-(b.fu&&b.fu.step));
 return head('Уехали после цены · дожим','Клиенты, которые узнали цену и не остались. Система сама напоминает через 1, 3 и 7 дней — шаблоном с именем, машиной и ценой. Ответил — заявка возвращается в воронку.',btn('Напомнить всем, кому пора',"remindAll()",'y'))
 +said('Записался, пришёл — даём про цену информацию, и они уезжают и теряются. Нужно напоминанием.')
 +kpi([['Уехали за декабрь',D.agg.c1.price-D.agg.c1.paid+D.agg.c2.price-D.agg.c2.paid+D.agg.c3.price-D.agg.c3.paid,'узнали цену, не оплатили'],['Сейчас в дожиме',L.length,'',''],['Вернулись после напоминания','14','за декабрь · 23%','ok'],['Выручка с вернувшихся',tg(486000),'','ok']])
 +blk0('Клиенты в дожиме',tbl(['Клиент','Машина','Причина','>Цена','Ушёл','Напоминания','Следующее',''],L.map(l=>{const f=l.fu||{step:0};const nx=f.step>=3?'—':['день 1','день 3','день 7'][f.step];return `<tr class="cl ${f.step===0?'wl':''}"><td onclick="card('lead','${l.id}')">${chi(l.ch)} ${esc(l.n)}<br>${camp(l.camp)}</td><td>${esc(l.car)}<br><span class="small">${esc(l.svc)}</span></td><td>${dot(l.reason==='дорого'?'bad':'wr',esc(l.reason))}</td><td class="r num">${tg(l.price)}</td><td class="num">${l.t}</td><td>${[0,1,2].map(i=>`<span class="lbl ${i<f.step?'g':''}">${['1','3','7'][i]}</span>`).join(' ')}</td><td>${nx}</td><td class="r" style="white-space:nowrap">${f.step<3?sbtn('Напомнить',`remind('${l.id}')`,'y'):''} ${sbtn('Вернулся',`back('${l.id}')`,'b')}</td></tr>`})))
 +`<div class="note">Сообщение уходит с того номера, на который клиент писал. Если клиент ответил «нет» — дожим останавливается сам, чтобы не раздражать.</div>`;
};
function remind(id){const l=LD(id);l.fu=l.fu||{step:0};const i=5+Math.min(2,l.fu.step);l.msgs.push(['bot',TPL[i][1].replace('{имя}',l.n.split(' ')[0]).replace('{машина}',l.car).replace('{цена}',tg(l.price)).replace('{работа}',l.svc.toLowerCase()),NOW]);l.fu.step++;l.fu.last='30.12';logA('Система',`Дожим ${l.id} ${l.n}: напоминание «${TPL[i][0]}»`,'Заявки');save();build();toast(`Напоминание отправлено <b>${esc(l.n)}</b> в ${l.ch==='ig'?'Instagram':'WhatsApp'}.`)}
function remindAll(){const L=lostDue();L.forEach(l=>{if(l.fu.step<3){const i=5+l.fu.step;l.msgs.push(['bot',TPL[i][1].replace('{имя}',l.n.split(' ')[0]).replace('{машина}',l.car).replace('{цена}',tg(l.price)).replace('{работа}',l.svc.toLowerCase()),NOW]);l.fu.step++}});logA('Система',`Дожим: напоминания отправлены ${L.length} клиентам`,'Заявки');save();build();toast(`Напоминания отправлены <b>${L.length}</b> клиентам.`)}
function back(id){const l=LD(id);l.st='book';l.msgs.push(['cl','Да, давайте запишусь',NOW]);l.msgs.push(['bot','Записали вас на 31.12 в 10:00. До встречи!',NOW]);D.agg[l.camp].book++;logA(ROLES[role].n,`${l.id} ${l.n} вернулся после напоминания → записан`,'Заявки');save();build();toast(`<b>${esc(l.n)}</b> вернулся — снова в воронке, этап «Записан».`)}

SC.bot=()=>head('Бот и шаблоны','Бот отвечает ночью и в первые секунды днём: спрашивает машину и проблему, называет цену по прайсу, предлагает окна и записывает. Сложное — передаёт человеку.',btn('Проверить бота',"card('bottest')",'y'))
 +`<div class="g2">${blk('Как работает бот',`<ol class="steps" style="margin:0;padding-left:18px;line-height:1.6"><li>Клиент пишет в WhatsApp или Instagram — бот отвечает сразу, даже в 23:00.</li><li>Спрашивает марку, год, что беспокоит. Отвечает по прайсу (форсунки, диагностика, шиномонтаж).</li><li>Показывает свободные окна из календаря боксов и записывает.</li><li>Если вопрос сложный или клиент просит человека — передаёт администратору, таймер стартует.</li><li>Напоминает о записи за день и за 2 часа. Не приехал — спрашивает, перенести ли.</li></ol><p class="small" style="margin-bottom:0">Бот работает на ИИ, токены оплачиваются отдельно, обычно 10–20 тыс. ₸ в месяц при 40 заявках в день.</p>`)}
 ${blk('Правила распределения заявок',tbl(['Если','То'],[`<tr><td>Пришло на ·01 «Чистка форсунок»</td><td>метка «Форсунки», ответственный — Айым, копия Алибеку</td></tr>`,`<tr><td>Пришло на ·02 «Диагностика»</td><td>метка «Электрика», ответственный — Айым</td></tr>`,`<tr><td>Пришло на ·03 «Шиномонтаж»</td><td>метка «Шины», ответственный — Ерлан</td></tr>`,`<tr><td>Instagram Direct</td><td>метка «Органика», ответственный — Айым</td></tr>`,`<tr class="wl"><td>Нет ответа 15 минут</td><td>заявка краснеет и уходит Ерлану, Олжасу — уведомление</td></tr>`,`<tr><td>Клиент писал раньше</td><td>открывается его карточка и история машины</td></tr>`]),'',sbtn('Изменить',"toast('Правила меняет владелец: канал → метка → ответственный → время ответа.')"))}</div>`
 +blk0('Шаблоны сообщений',tbl(['Шаблон','Текст',''],TPL.map((t,i)=>`<tr><td><b>${esc(t[0])}</b></td><td>${esc(t[1])}</td><td>${i>=5?'<span class="lbl y">дожим</span>':''}</td></tr>`)),'подставляются имя, машина, цена, работа');

/* ---------- 03 · запись ---------- */
const HRS=['09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00'];
SC.cal=()=>{const cell=(b,h)=>{const s=D.cal.find(x=>x[0]===b&&mins(x[1])<=mins(h)&&mins(x[2])>mins(h));if(!s)return `<div><div class="free" onclick="card('slot','${b}|${h}')"></div></div>`;const oc=s[5]!=null?`card('wo','${s[5]}')`:`toast('Запись: ${esc(s[3])}. Напоминание клиенту уйдёт за 2 часа.')`;if(mins(s[1])<mins(h)&&mins(h)!==mins(HRS[0]))return `<div style="padding:0 3px"><div class="slot ${s[4]}" style="border-top:0;opacity:.75" onclick="${oc}"></div></div>`;return `<div><div class="slot ${s[4]}" onclick="${oc}"><b>${s[1]}–${s[2]}</b>${esc(s[3])}</div></div>`};
 return head('Календарь боксов · 30 декабря','4 бокса и мастера. Нажмите на пустое время — запишете клиента. За день и за 2 часа клиенту уходит напоминание в WhatsApp.',`<div class="seg"><a>29.12</a><a class="on">Сегодня</a><a onclick="toast('Завтра свободно 9 окон — бот предлагает их клиентам сам.')">31.12</a></div>`+btn('+ Запись',"card('slot','1|13:00')",'y'))
 +`<div class="btns" style="margin-bottom:10px">${dot('ok','в работе / готово')} ${dot('y','диагностика, ждёт цену')} ${dot('b','записан, ещё не приехал')}</div>`
 +`<div class="tw"><div class="cal"><div class="ch2"></div>${[1,2,3,4].map(b=>`<div class="ch2">Бокс ${b}<small>${esc(MECH['m'+b].n)} · ${esc(MECH['m'+b].sp)}</small></div>`).join('')}${HRS.map(h=>`<div class="hh">${h}</div>${[1,2,3,4].map(b=>cell(b,h)).join('')}`).join('')}</div></div>`;
};
SC.today=()=>{const L=D.cal.filter(x=>x[4]==='b').sort((a,b)=>mins(a[1])-mins(b[1]));
 return head('Приёмка сегодня','Кто записан и ещё не приехал. Приехал — одна кнопка: открывается заказ-наряд с машиной и историей.',btn('Клиент без записи',"card('walkin')",'y'))
 +kpi([['Записано на сегодня',D.cal.length,'во всех боксах'],['Ещё не приехали',L.length,'напоминание за 2 часа отправлено','wr'],['В боксах сейчас',D.wo.filter(w=>['diag','appr','work'].includes(w.st)).length,'','y'],['Готово к выдаче',D.wo.filter(w=>w.st==='ready').length,'позвать клиента','ok']])
 +blk0('Ожидаем',tbl(['Время','Бокс','Машина и работа','Напоминание',''],L.map((x,i)=>`<tr><td class="num">${x[1]}</td><td>Бокс ${x[0]}</td><td>${esc(x[3])}</td><td>${dot(i<2?'ok':'nu',i<2?'отправлено 09:40 · подтвердил':'уйдёт за 2 часа')}</td><td class="r">${sbtn('Приехал',`arrive(${D.cal.indexOf(x)})`,'y')}</td></tr>`)))
 +blk0('Готово к выдаче',tbl(['Заказ-наряд','Машина','Клиент','>Сумма',''],D.wo.filter(w=>w.st==='ready').map(w=>`<tr class="cl" onclick="card('wo','${w.id}')"><td>${w.id}</td><td>${esc(CL(w.cli).car)}</td><td>${esc(CL(w.cli).n)}</td><td class="r num">${tg(woSum(w))}</td><td class="r">${sbtn('Выдать и принять оплату',`event.stopPropagation();card('pay','${w.id}')`,'y')}</td></tr>`)));
};
function arrive(ci){const x=D.cal[ci];x[4]='y';const c=D.cli[(ci*5)%D.cli.length];const w={id:'ЗН-'+(D.cnt.wo++),cli:c.id,box:x[0],m:'m'+x[0],st:'diag',comp:x[3].split('·')[1]?x[3].split('·')[1].trim():'диагностика',camp:c.src,works:[{n:'Компьютерная диагностика',p:8000}],parts:[],t:NOW,diag:'',photos:0,pay:'',appr:'',lead:null};D.wo.unshift(w);x[5]=w.id;logA(ROLES[role].n,`Приехал: ${c.car} → ${w.id}, бокс ${x[0]}`,'Боксы');save();build();card('wo',w.id)}

/* ---------- 04 · заказ-наряды ---------- */
let WOF='act';
SC.wo=()=>{const L=D.wo.filter(w=>WOF==='all'||(WOF==='act'?!['paid','left'].includes(w.st):w.st===WOF));
 return head('Заказ-наряды','Машина, жалоба, диагностика мастера с фото, цена, согласование с клиентом в WhatsApp, работы и запчасти, акт и оплата Kaspi.',`<div class="seg">${[['act','В работе'],['appr','Ждут цену'],['paid','Оплачены'],['left','Уехали'],['all','Все']].map(x=>`<a class="${WOF===x[0]?'on':''}" onclick="WOF='${x[0]}';build()">${x[1]}</a>`).join('')}</div>`+btn('+ Заказ-наряд',"card('walkin')",'y'))
 +blk0('',tbl(['№','Машина','Клиент','Жалоба','Мастер','Статус','>Сумма',''],L.map(w=>{const c=CL(w.cli);return `<tr class="cl ${w.st==='appr'?'wl':w.st==='left'?'hl':''}" onclick="card('wo','${w.id}')"><td class="num">${w.id}<br><span class="small">${w.t}</span></td><td><b>${esc(c.car)}</b><br><span class="small num">${esc(c.plate)}</span></td><td>${esc(c.n)}<br>${camp(w.camp)}</td><td>${esc(w.comp)}</td><td>${esc(MECH[w.m].n)}${w.box?'<br><span class="small">бокс '+w.box+'</span>':''}</td><td>${wodot(w.st)}</td><td class="r num">${tg(woSum(w))}</td><td class="r">${w.st==='appr'?sbtn('Поставить цену',`event.stopPropagation();card('wo','${w.id}')`,'y'):''}</td></tr>`})));
};
let CARQ='';
SC.cars=()=>{const L=D.cli.filter(c=>!CARQ||(c.car+c.plate+c.vin+c.n+c.ph).toLowerCase().includes(CARQ.toLowerCase()));
 return head('Машины и история','Вместо Excel: по госномеру, VIN или телефону — вся история машины: что делали, кто, за сколько, какой пробег, гарантия.',`<input placeholder="госномер, VIN, телефон…" value="${esc(CARQ)}" oninput="CARQ=this.value;clearTimeout(window._cq);window._cq=setTimeout(()=>{build();const e=document.querySelector('#content input');if(e){e.focus();e.setSelectionRange(e.value.length,e.value.length)}},250)" style="border:1px solid var(--line2);padding:7px 10px;font:inherit;min-width:240px">`)
 +said('Сейчас проблематично. Реализовано на Excel таблице.')
 +blk0('Машины · '+L.length,tbl(['Машина','Госномер','VIN','Владелец','>Пробег','>Визитов','Последний визит','>Всего'],L.map(c=>`<tr class="cl" onclick="card('car','${c.id}')"><td><b>${esc(c.car)}</b></td><td class="num">${esc(c.plate)}</td><td class="num small">${esc(c.vin)}</td><td>${esc(c.n)}</td><td class="r num">${fmt(c.km)}</td><td class="r num">${c.visits.length}</td><td>${c.visits[0]?dt(c.visits[0].d)+' · <span class="small">'+esc(c.visits[0].w)+'</span>':'—'}</td><td class="r num">${tg(c.visits.reduce((a,v)=>a+v.sum,0))}</td></tr>`)));
};
SC.clients=()=>head('Клиенты','База клиентов из всех каналов: откуда пришёл, сколько раз был, сколько принёс. Отсюда — рассылки: «пора менять масло», «скидка постоянным».',btn('Рассылка',"card('mail')",'y'))
 +kpi([['Клиентов в базе',fmt(412),'за 6 месяцев'],['Вернулись повторно',fmt(97),'24%','ok'],['Средний чек',tg(31400),''],['Давно не были (90+ дней)',fmt(63),'кандидаты на рассылку','wr']])
 +blk0('',tbl(['Клиент','Телефон','Машина','Откуда пришёл','Первый визит','>Визитов','>Принёс'],D.cli.map(c=>`<tr class="cl" onclick="card('car','${c.id}')"><td><b>${esc(c.n)}</b></td><td class="num">${esc(c.ph)}</td><td>${esc(c.car)}</td><td>${camp(c.src)}</td><td>${dt(c.first)}</td><td class="r num">${c.visits.length}</td><td class="r num">${tg(c.visits.reduce((a,v)=>a+v.sum,0))}</td></tr>`)));

SC.mech=()=>{const me=role==='Мастер'?'m2':(D.sc.mech||'m2');const L=D.wo.filter(w=>w.m===me&&!['paid','left'].includes(w.st));const m=MECH[me];
 const ph=`<div class="phone"><div class="phh">${esc(m.n)} · бокс ${m.box}<b>Мои машины · ${L.length}</b></div><div class="phb">${L.length?L.map(w=>{const c=CL(w.cli);return `<div class="mcar"><div class="mh2"><b>${esc(c.car)}</b><span class="num small">${esc(c.plate)}</span></div><div class="mb2"><div class="small">Жалоба</div>${esc(w.comp)}<div style="margin:6px 0">${wodot(w.st)}</div>${w.diag?`<div class="small">Что нашёл</div>${esc(w.diag)}`:''}<div style="margin-top:6px">${Array.from({length:w.photos},(_,i)=>`<span class="photo">фото ${i+1}</span>`).join('')}</div>
 ${w.st==='diag'?`<textarea id="dg_${w.id}" style="width:100%;border:1px solid var(--line2);padding:6px;font:inherit;margin-top:6px" rows="2" placeholder="Что нашёл, что рекомендуешь"></textarea><button class="bigbtn g" onclick="addPhoto('${w.id}')">+ Фото</button><button class="bigbtn y" onclick="diagDone('${w.id}')">Диагностика готова → на цену</button>`:w.st==='appr'?`<div class="note" style="margin:6px 0 0">Ждём цену и согласие клиента. Работы не начинать.</div>`:w.st==='work'?`<button class="bigbtn g" onclick="card('needpart','${w.id}')">Нужна запчасть со склада</button><button class="bigbtn y" onclick="woSt('${w.id}','ready')">Готово → на выдачу</button>`:`<div class="note" style="margin:6px 0 0">Готово, ждёт выдачи.</div>`}</div></div>`}).join(''):'<p class="small">Свободен. Следующая запись в календаре.</p>'}</div></div>`;
 return head('Экран мастера','Мастер с телефона видит только свои машины: жалобу, что делать, фото, статус. Цену он не ставит — только пишет, что нашёл.',role==='Мастер'?'':`<select onchange="D.sc.mech=this.value;save();build()" style="border:1px solid var(--line2);padding:7px">${Object.entries(MECH).map(([k,x])=>`<option value="${k}" ${k===me?'selected':''}>${esc(x.n)}</option>`).join('')}</select>`)
 +`<div class="phwrap">${ph}<div style="flex:1;min-width:260px">${said('Мастера смогут — заходить на своих телефонах и проставлять статусы.','Олжас · ответ')}${blk('Как работает',`<ol class="steps" style="margin:0;padding-left:18px;line-height:1.6"><li>Приёмщик открыл заказ-наряд — машина появилась у мастера на телефоне.</li><li>Мастер делает диагностику, пишет «что нашёл», прикладывает фото.</li><li>Нажимает «Диагностика готова» — у владельца и приёмщика появляется «Ждёт цену».</li><li>Цену ставите вы, клиенту уходит сообщение «Согласовать?». Согласовал — мастеру приходит «Можно делать».</li><li>Запчасть со склада — кнопкой, кладовщик видит заявку и списывает в этот заказ-наряд.</li><li>«Готово» — приёмщик зовёт клиента, печатает акт, принимает Kaspi.</li></ol>`)}</div></div>`;
};
function addPhoto(id){const w=WOx(id);w.photos++;save();build();toast('Фото прикреплено к заказ-наряду — владелец и клиент его увидят.')}
function diagDone(id){const w=WOx(id);const t=(document.getElementById('dg_'+id)||{}).value;w.diag=t||'Датчик ДПКВ — нет сигнала на высоких оборотах, разъём окислен. Рекомендую замену датчика и чистку разъёма.';if(!w.photos)w.photos=2;w.st='appr';logA(MECH[w.m].n,`${w.id}: диагностика готова — ждёт цену`,'Боксы');save();build();toast('Диагностика отправлена. У владельца и приёмщика — «Ждёт цену».')}
function woSt(id,s){const w=WOx(id);w.st=s;logA(ROLES[role].n,`${w.id}: статус «${WOSTN[s]}»`,'Боксы');save();build();toast(`${w.id}: <b>${WOSTN[s]}</b>.`)}

/* ---------- 05 · склад ---------- */
SC.parts=()=>head('Запчасти','Небольшой склад: остатки, минимумы, что списано в какой заказ-наряд. Ниже минимума — подсвечено и уходит в заказ поставщику.',btn('Приход',"go('pin')")+btn('Инвентаризация',"go('inv')",'g'))
 +kpi([['Позиций',D.parts.length,''],['На сумму',tg(D.parts.reduce((a,p)=>a+p.q*p.buy,0)),'по закупке'],['Ниже минимума',D.parts.filter(p=>p.q<p.min).length,'','wr'],['Списано в декабре',tg(412300),'в 96 заказ-нарядов']])
 +blk0('',tbl(['Код','Запчасть','>Остаток','>Минимум','>Закуп','>Продажа',''],D.parts.map(p=>`<tr class="${p.q<p.min?'wl':''}"><td class="num">${p.id}</td><td>${esc(p.n)}</td><td class="r num">${p.q} ${p.u}</td><td class="r num">${p.min}</td><td class="r num">${tg(p.buy)}</td><td class="r num">${p.sell?tg(p.sell):'<span class="small">расходник</span>'}</td><td>${p.q<p.min?dot('wr','заказать'):''}</td></tr>`)));
SC.pin=()=>head('Приход запчастей','Поставка по накладной: проверили количество — остатки обновились, цена закупа сохранилась.',btn('+ Поставка',"card('newrcv')",'y'))
 +D.rcv.map(r=>blk0(`${r.id} · ${esc(r.sup)}`,tbl(['Запчасть','>Количество','>Цена закупа','>Сумма'],r.lines.map(l=>`<tr><td>${esc(PT(l[0]).n)}</td><td class="r num">${l[1]} ${PT(l[0]).u}</td><td class="r num">${tg(PT(l[0]).buy)}</td><td class="r num">${tg(PT(l[0]).buy*l[1])}</td></tr>`)),esc(r.doc)+' · '+r.st,r.st==='в пути'?sbtn('Принять всё',`rcvAll('${r.id}')`,'y'):dot('ok','принято'))).join('');
function rcvAll(id){const r=D.rcv.find(x=>x.id===id);r.lines.forEach(l=>{const p=D.parts.find(x=>x.id===l[0]);p.q+=l[1]});r.st='принято';logA(ROLES[role].n,`Приход ${id} принят: ${r.lines.length} позиции`,'Склад');save();build();toast('Поставка принята — остатки обновлены.')}
SC.inv=()=>head('Инвентаризация','Посчитали полку — вписали факт. Система покажет расхождение и в какие заказ-наряды списывали.',btn('Провести',"invDone()",'y'))
 +blk0('',tbl(['Запчасть','>Учёт','>Факт','>Разница'],D.parts.map(p=>{const f=D.inv.f[p.id];const df=f==null||f===''?null:+f-p.q;return `<tr class="${df?'wl':''}"><td>${esc(p.n)}</td><td class="r num">${p.q}</td><td class="r"><input style="width:70px;border:1px solid var(--line2);padding:4px;text-align:right" value="${f==null?'':f}" onchange="D.inv.f['${p.id}']=this.value;save();build()"></td><td class="r num">${df==null?'—':(df>0?'+':'')+df}</td></tr>`})));
function invDone(){let n=0;Object.entries(D.inv.f).forEach(([k,v])=>{const p=D.parts.find(x=>x.id===k);if(v!==''&&+v!==p.q){n++;p.q=+v}});D.inv.f={};logA(ROLES[role].n,`Инвентаризация: ${n} расхождений исправлено`,'Склад');save();build();toast(n?`Исправлено расхождений: <b>${n}</b>.`:'Расхождений нет.')}

/* ---------- 06 · команда ---------- */
SC.pay=()=>{const R2=Object.entries(MECH).map(([k,m])=>{const lab=k==='m1'?612000:k==='m2'?548000:k==='m3'?734000:k==='m4'?421000:186000;const n=k==='m1'?31:k==='m2'?44:k==='m3'?39:k==='m4'?27:22;return {k,m,lab,n,sum:Math.round(lab*m.pct/100)+(m.base||0)}});
 return head('Зарплата мастеров · декабрь','Процент от работ по закрытым заказ-нарядам. Работа без оплаты в расчёт не попадает. Авансы и штрафы — строкой.',btn('Ведомость в Excel',"toast('Ведомость выгружена в Excel.')")+btn('Начислить',"toast('Начисление за декабрь зафиксировано. Мастерам ушла выписка в WhatsApp.')",'y'))
 +blk0('',tbl(['Мастер','Специализация','>Заказ-нарядов','>Работы на сумму','>Процент','>Оклад','>К выплате'],R2.map(x=>`<tr><td><b>${esc(x.m.n)}</b></td><td class="small">${esc(x.m.sp)}</td><td class="r num">${x.n}</td><td class="r num">${tg(x.lab)}</td><td class="r num">${x.m.pct}%</td><td class="r num">${x.m.base?tg(x.m.base):'—'}</td><td class="r num"><b>${tg(x.sum)}</b></td></tr>`).concat([`<tr class="tot"><td>Итого</td><td></td><td class="r num">${R2.reduce((a,x)=>a+x.n,0)}</td><td class="r num">${tg(R2.reduce((a,x)=>a+x.lab,0))}</td><td></td><td></td><td class="r num">${tg(R2.reduce((a,x)=>a+x.sum,0))}</td></tr>`])),'процент и оклад задаёт владелец')
 +`<div class="note">Администратору и приёмщику можно настроить бонус за конверсию: % от оплаченных заявок, которые они записали.</div>`;
};
SC.tasks=()=>{const C=['новая','в работе','готово'];
 return head('Задачи команды','Не ремонт машин, а дела сервиса: заказать запчасти, обзвонить, запустить рекламу. Вместо ежедневных собраний.',btn('+ Задача',"card('newtask')",'y'))
 +`<div class="kan" style="grid-auto-columns:minmax(240px,1fr)">${C.map(s=>`<div class="col" ondragover="event.preventDefault()" ondrop="dropT(event,'${s}')"><h4>${s}<b>${D.tasks.filter(t=>t.st===s).length}</b></h4><div class="cc">${D.tasks.filter(t=>t.st===s).map(t=>`<div class="cd ${s==='готово'?'c3':s==='в работе'?'c2':'c1'}" draggable="true" ondragstart="event.dataTransfer.setData('t','${t.id}')"><b>${esc(t.t)}</b><div class="r2"><span>${esc(t.who)}</span><span class="num">до ${t.due}</span></div>${s!=='готово'?`<div style="margin-top:5px">${sbtn(s==='новая'?'Взять':'Готово',`taskSt(${t.id},'${s==='новая'?'в работе':'готово'}')`)}</div>`:''}</div>`).join('')}</div></div>`).join('')}</div>`;
};
function dropT(e,s){e.preventDefault();taskSt(+e.dataTransfer.getData('t'),s)}
function taskSt(id,s){const t=D.tasks.find(x=>x.id===id);if(!t)return;t.st=s;save();build()}
SC.rights=()=>{const keys=['inbox','funnel','lost','cal','wo','mech','parts','pay','ads','cost'];
 return head('Роли и права','Каждый видит только своё: мастер — свои машины, администратор — заявки и запись, деньги и реклама — только владелец.')
 +blk0('',tbl(['Роль'].concat(keys.map(k=>SUBN[k])),Object.entries(ROLES).map(([r,v])=>`<tr><td><b>${esc(r)}</b><br><span class="small">${esc(v.n)}</span></td>${keys.map(k=>`<td style="text-align:center">${v.s.includes(k)?'<span style="color:var(--ok);font-weight:700">✓</span>':'<span class="small">—</span>'}</td>`).join('')}</tr>`)))
 +blk0('Журнал действий',tbl(['Когда','Кто','Что','Раздел'],D.log.slice(0,14).map(l=>`<tr><td class="num">${l.t}</td><td>${esc(l.w)}</td><td>${l.a}</td><td class="small">${l.sec}</td></tr>`)));
};

/* ---------- 07 · ещё ---------- */
SC.branch=()=>head('Вторая точка','Система с первого дня рассчитана на сеть: филиал — это переключатель. Общая база клиентов и машин, своя касса, свои боксы и мастера, общий пульт.',btn('+ Добавить филиал',"toast('Филиал добавляется за день: адрес, боксы, мастера, номер WhatsApp. Клиенты и история — общие.')",'y'))
 +said('Пошли к увеличению. Сейчас нам нужна система, чтобы расти дальше. Без системы уже никуда.')
 +`<div class="g2">${blk('Рыскулова 140/3 · работает',kpi([['Боксов','4',''],['Мастеров','5',''],['Выручка декабря',mln(totAgg().rev),'','ok']]))}${blk('Точка 2 · в планах',`<p style="margin-top:0">Замена масла и шиномонтаж — отдельная точка или новые боксы. В системе:</p><ul style="margin:0;padding-left:18px;line-height:1.6"><li>свои боксы, календарь и мастера;</li><li>общая база клиентов: машина, обслуженная в одной точке, видна во второй;</li><li>реклама и заявки — общий чат, заявка уходит в ближайшую точку;</li><li>пульт владельца: обе точки рядом, сравнение по выручке и конверсии.</li></ul>`)}</div>`;
const MEET=[
 ['По таргету лиды надо обрабатывать, консультировать и видеть, чтобы никто не потерялся','Единый чат WhatsApp + Instagram, ответственный назначается сам','inbox'],
 ['Пишут в Инстаграм — отвечает один, иногда поздно отвечают','Таймер ответа 15 минут, заявка краснеет и уходит второму','inbox'],
 ['Если запустим вторую рекламу — будет фарш, лиды потеряются','Каждая реклама на свой номер WhatsApp, все номера в одном окне, метка ставится сама','ads'],
 ['Надо знать, сколько потеряли, слили','Воронка потерь: сколько дошло на каждом этапе и почему ушли','loss'],
 ['Реклама окупается или нет','Окупаемость по каждой кампании: бюджет, оплаты, цена клиента','ads'],
 ['Записался, пришёл, узнал цену — уезжает и теряется','Дожим: напоминания через 1, 3, 7 дней шаблонами','lost'],
 ['Чат-бот какой-то, запись вести','Бот отвечает сразу, называет цену, записывает в свободное окно','bot'],
 ['Предупреждать о записи клиента','Напоминание о записи за день и за 2 часа','cal'],
 ['Цену назначаю я — от проблемы зависит','Мастер пишет, что нашёл; цену ставит владелец, клиент согласует в WhatsApp','wo'],
 ['Мастера смогут заходить на телефонах и ставить статусы','Экран мастера на телефоне: свои машины, фото, статусы','mech'],
 ['История машин сейчас в Excel','Машины и история: по номеру, VIN, телефону','cars'],
 ['Счета выставляем только через Kaspi','Оплата Kaspi QR и перевод прямо из заказ-наряда, акт работ','wo'],
 ['Запчасти на складе','Небольшой склад: приход, списание в заказ-наряд, минимумы','parts'],
 ['Расти дальше — вторая точка','Филиалы: переключатель, общая база клиентов','branch']];
SC.meet=()=>head('Со встречи → в демо','Что вы рассказали 29.12 и где это в демо. Нажмите строку — откроется экран.')
 +blk0('',tbl(['Вы сказали','Что сделано','Экран'],MEET.map(m=>`<tr class="cl" onclick="go('${m[2]}')"><td>«${esc(m[0])}»</td><td>${esc(m[1])}</td><td><span class="lbl">${esc(SUBN[m[2]])}</span></td></tr>`)));
SC.cost=()=>head('Стоимость и этапы','Разовая разработка под ваш сервис. Без абонентской платы: код и сервер — ваши.')
 +`<div class="g2">${blk('Стандартный пакет',`<div class="price">${[['Заявки: единый чат WhatsApp + Instagram, воронка, дожим, бот','входит'],['Запись: календарь боксов, напоминания клиентам','входит'],['Заказ-наряды, экран мастера, история машин, акт, Kaspi','входит'],['Склад запчастей, задачи, зарплата мастеров','входит'],['Аналитика рекламы и окупаемость, роли, журнал','входит']].map(x=>`<div class="pr"><span>${x[0]}</span><b>${x[1]}</b></div>`).join('')}<div class="pr tot"><span>Итого</span><b>2 500 000 ₸</b></div></div><div class="pay"><div><small>1 · старт и демо · 10%</small><b>250 000 ₸</b></div><div><small>2 · база на сервере · 45%</small><b>1 125 000 ₸</b></div><div><small>3 · полировка и сдача · 45%</small><b>1 125 000 ₸</b></div></div>`)}
 ${blk('Что важно знать',`<ul style="margin:0;padding-left:18px;line-height:1.6"><li>Срок 4–6 недель, 5–7 версий на полировке вместе с вами.</li><li>~15% запаса на то, что вылезет при полировке, — без доплаты.</li><li>3 месяца поддержки включены, дальше — 20 $ в час по факту.</li><li>Отдельно платите: сервер 5–10 $ в месяц, WhatsApp-провайдер ≈5 000 ₸ в месяц за каждый номер, токены ИИ для бота.</li><li>Опции: 1С — 800 000 ₸, ЭДО и ЭЦП — около 150 000 ₸.</li></ul>`)}</div>`;

/* ---------- карточки ---------- */
function card(k,a){const C=CARD[k];if(C)C(a)}
const g=i=>(document.getElementById(i)||{}).value;
CARD.lead=id=>{const l=LD(id);openM(esc(l.n),`${l.ch==='ig'?'Instagram':'WhatsApp'} · ${esc(l.ph)} · ${esc(CAMP[l.camp].n)}`,
 `<div class="wohd"><div><small>Этап</small>${STN[l.st]}</div><div><small>Машина</small>${esc(l.car)}</div><div><small>Услуга</small>${esc(l.svc)}</div><div><small>Ответственный</small>${esc(l.who||'—')}</div></div>
 <div class="msgs" style="max-height:260px">${l.msgs.map(m=>`<div class="mg ${m[0]==='me'?'me':m[0]==='bot'?'bot':''}">${esc(m[1])}<small>${m[2]||''}</small></div>`).join('')}</div>
 <div class="btns" style="margin-top:12px">${ST.map(s=>s[0]===l.st?'':sbtn(s[1],`closeM();moveL('${l.id}','${s[0]}')`)).join('')}${sbtn('Отказ…',`card('notliq','${l.id}')`,'r')}${sbtn('Открыть чат',`closeM();D.sc.lead='${l.id}';go('inbox')`,'b')}</div>`)};
CARD.book=id=>{const l=LD(id);openM('Запись в бокс',esc(l.n)+' · '+esc(l.car),`<div class="frm"><label class="fld">Бокс<select id="bkb">${[1,2,3,4].map(b=>`<option value="${b}">Бокс ${b} · ${esc(MECH['m'+b].n)}</option>`).join('')}</select></label><label class="fld">Время<select id="bkt">${['13:00','14:00','15:00','16:00','17:00'].map(t=>`<option>${t}</option>`).join('')}</select></label><label class="fld">Работа<input id="bkw" value="${esc(l.svc)}"></label></div><p class="small">Клиенту сразу уйдёт подтверждение с адресом, а за 2 часа — напоминание.</p>${btn('Записать',`bookLead('${id}',+g('bkb'),g('bkt'));closeM()`,'y')}`)};
function bookLead(id,b,t){const l=LD(id);l.st='book';l.who=l.who||'Айым Бекова';const e=String(mins(t)/60+1).padStart(2,'0')+':00';D.cal=D.cal.filter(x=>!(x[0]===b&&x[1]===t));D.cal.push([b,t,e,l.car.split(' ').slice(0,2).join(' ')+' · '+l.svc.split(' ').slice(0,2).join(' ').toLowerCase(),'b',null,l.id]);l.msgs.push(['bot',`Вы записаны: сегодня в ${t}, бокс ${b}. Адрес: ул. Рыскулова 140/3. За 2 часа пришлём напоминание.`,NOW]);D.agg[l.camp].book++;logA(ROLES[role].n,`${l.id} ${l.n} записан: бокс ${b}, ${t}`,'Запись');save();build();toast(`${esc(l.n)} записан: <b>бокс ${b}, ${t}</b>. Подтверждение ушло в WhatsApp.`)}
CARD.notliq=id=>{const l=LD(id);openM('Отказ или не ликвид',esc(l.n),`<p>Причину выбирают одной кнопкой — по ним считается, где теряем клиентов.</p><div class="btns">${LOSTR.map(r=>sbtn(r,`setLost('${id}','${r}')`,r.includes('цены')||r==='дорого'?'r':'g')).join('')}</div>`)};
function setLost(id,r){const l=LD(id);l.st='lost';l.reason=r;l.liq=!['не наш профиль','спам / не ответил'].includes(r);l.fu=l.liq?{step:0,last:'30.12'}:null;l.price=l.price||18000;l.t='30.12';closeM();logA(ROLES[role].n,`${id} ${l.n}: отказ — ${r}`,'Заявки');save();build();toast(l.liq?`Причина «${r}» — клиент попал в дожим, напоминания уйдут через 1, 3 и 7 дней.`:`Помечено «${r}» — в аналитике не будет считаться ликвидным.`)}
CARD.newlead=()=>openM('Заявка вручную','звонок или клиент с улицы',`<div class="frm"><label class="fld">Имя<input id="nln" value="Арман"></label><label class="fld">Телефон<input id="nlp" value="+7 701 555 20 20"></label><label class="fld">Машина<input id="nlc" value="Toyota RAV4 2018"></label><label class="fld">Откуда<select id="nls">${Object.keys(CAMP).map(k=>`<option value="${k}">${esc(CAMP[k].n)}</option>`).join('')}</select></label></div>${btn('Создать',"mkLead()",'y')}`);
function mkLead(){const k=g('nls');const l={id:'Л-'+(D.cnt.lead++),n:g('nln'),ph:g('nlp'),ch:'tel',camp:k,st:'new',t:NOW,liq:null,svc:SVC[k][0][0],car:g('nlc'),who:ROLES[role].n,msgs:[['cl','Звонок: '+SVC[k][0][0],NOW]],reason:'',fu:null,wo:null,price:0};D.leads.unshift(l);D.agg[k].lead++;closeM();save();D.sc.lead=l.id;go('inbox');toast('Заявка создана и попала в воронку.')}
CARD.wo=id=>{const w=WOx(id),c=CL(w.cli);const si=WOST.findIndex(x=>x[0]===w.st);const ed=w.st==='appr'&&(role==='Владелец'||role==='Приёмщик');
 openM(`${w.id} · ${esc(c.car)}`,`${esc(c.plate)} · VIN ${esc(c.vin)} · пробег ${fmt(c.km)} км`,
 `<div class="stp">${WOST.map((x,i)=>`<span class="${w.st==='left'?'':i<si?'d':i===si?'c':''}">${x[1]}</span>`).join('')}</div>${w.st==='left'?`<div class="note" style="border-color:var(--bad);color:var(--bad)">Клиент уехал после цены — он в дожиме, напоминания уходят сами.</div>`:''}
 <div class="wohd"><div><small>Клиент</small>${esc(c.n)}<br><span class="num small">${esc(c.ph)}</span></div><div><small>Мастер</small>${esc(MECH[w.m].n)}${w.box?' · бокс '+w.box:''}</div><div><small>Откуда</small>${camp(w.camp)}</div><div><small>Визитов раньше</small>${c.visits.length} · <a style="cursor:pointer;color:var(--wire)" onclick="card('car','${c.id}')">история</a></div></div>
 <p style="margin:0 0 4px"><b>Жалоба:</b> ${esc(w.comp)}</p>${w.diag?`<p style="margin:0 0 4px"><b>Мастер нашёл:</b> ${esc(w.diag)}</p>`:'<p class="small">Диагностика у мастера — он заполнит с телефона.</p>'}<div>${Array.from({length:w.photos},(_,i)=>`<span class="photo">фото ${i+1}</span>`).join('')}</div>
 <table class="t" style="margin-top:8px"><thead><tr><th>Работа</th><th class="r">Цена</th></tr></thead><tbody>${w.works.map((x,i)=>`<tr><td>${esc(x.n)}</td><td class="r">${ed?`<input id="wp${i}" value="${x.p}" style="width:100px;text-align:right;border:1px solid var(--volt2);padding:4px">`:`<span class="num">${tg(x.p)}</span>`}</td></tr>`).join('')}${w.parts.map(p=>`<tr><td>${esc(PT(p.s).n)} × ${p.q} <span class="lbl">склад</span></td><td class="r num">${tg(PT(p.s).sell*p.q)}</td></tr>`).join('')}<tr class="tot"><td>Итого</td><td class="r num">${tg(woSum(w))}</td></tr></tbody></table>
 ${w.appr?`<p class="small">${dot('ok',esc(w.appr))}</p>`:''}
 <div class="btns" style="margin-top:12px">${
  w.st==='diag'?sbtn('Открыть экран мастера',`closeM();D.sc.mech='${w.m}';go('mech')`):
  w.st==='appr'?(ed?btn('Поставить цену и отправить клиенту',`setPrice('${w.id}')`,'y')+btn('Клиент согласовал',`apprOk('${w.id}')`,'b')+btn('Уехал после цены',`woLeft('${w.id}')`,'r'):'<span class="small">Цену ставит владелец или приёмщик.</span>'):
  w.st==='work'?btn('Готово к выдаче',`closeM();woSt('${w.id}','ready')`,'y'):
  w.st==='ready'?btn('Выдать: акт и оплата Kaspi',`card('pay','${w.id}')`,'y'):
  w.st==='paid'?btn('Акт работ',`card('pay','${w.id}')`)+`<span class="small">${dot('ok','оплачено · '+esc(w.pay))}</span>`:
  btn('Открыть дожим',`closeM();go('lost')`)}</div>`)};
function setPrice(id){const w=WOx(id);w.works.forEach((x,i)=>{const v=g('wp'+i);if(v!=null&&v!=='')x.p=+v});const c=CL(w.cli);w.appr='отправлено клиенту в WhatsApp '+NOW+' — ждём ответа';const l=w.lead&&LD(w.lead);if(l){l.st='price';l.price=woSum(w);l.msgs.push(['me',`${l.n.split(' ')[0]}, по вашей ${c.car}: ${w.diag} Стоимость с запчастями — ${tg(woSum(w))}. Делаем?`,NOW])}logA(ROLES[role].n,`${w.id}: цена ${tg(woSum(w))} отправлена клиенту`,'Боксы');save();closeM();build();toast(`Цена <b>${tg(woSum(w))}</b> ушла клиенту в WhatsApp с фото мастера.`)}
function apprOk(id){const w=WOx(id);w.st='work';w.appr='согласовано в WhatsApp '+NOW;const l=w.lead&&LD(w.lead);if(l){l.st='work';l.msgs.push(['cl','Да, делайте',NOW])}logA('Система',`${w.id}: клиент согласовал — мастеру «можно делать»`,'Боксы');save();closeM();build();toast('Клиент согласовал — мастеру пришло «Можно делать».')}
function woLeft(id){const w=WOx(id),c=CL(w.cli);w.st='left';w.box=null;let l=w.lead&&LD(w.lead);if(!l){l={id:'Л-'+(D.cnt.lead++),n:c.n,ph:c.ph,ch:'wa',camp:w.camp,svc:w.works[0].n,car:c.car,who:'Айым Бекова',msgs:[],wo:w.id};D.leads.unshift(l);w.lead=l.id}l.st='lost';l.reason='уехал после цены';l.liq=true;l.price=woSum(w);l.fu={step:0,last:'30.12'};l.t='30.12';l.msgs.push(['cl','Дороговато, я подумаю',NOW]);logA(ROLES[role].n,`${w.id}: клиент уехал после цены → дожим`,'Заявки');save();closeM();build();toast('Клиент уехал — он в дожиме: напоминания через 1, 3 и 7 дней.')}
CARD.pay=id=>{const w=WOx(id),c=CL(w.cli);openM('Акт выполненных работ · '+w.id,esc(c.car)+' · '+esc(c.plate),`<div class="act"><h4>ВОЛЬТ СЕРВИС · автоэлектрика и диагностика</h4><div class="small">г. Алматы, ул. Рыскулова 140/3 · +7 707 410 22 00</div><p style="margin:10px 0 6px">Акт № ${w.id} от 30.12.2026 · Клиент: ${esc(c.n)}, ${esc(c.ph)}<br>Автомобиль: ${esc(c.car)}, ${esc(c.plate)}, VIN ${esc(c.vin)}, пробег ${fmt(c.km)} км</p>
 <table class="t"><thead><tr><th>Работы и запчасти</th><th class="r">Сумма</th></tr></thead><tbody>${w.works.map(x=>`<tr><td>${esc(x.n)}</td><td class="r num">${tg(x.p)}</td></tr>`).join('')}${w.parts.map(p=>`<tr><td>${esc(PT(p.s).n)} × ${p.q}</td><td class="r num">${tg(PT(p.s).sell*p.q)}</td></tr>`).join('')}<tr class="tot"><td>Итого к оплате</td><td class="r num">${tg(woSum(w))}</td></tr></tbody></table>
 <p class="small" style="margin:8px 0 0">Гарантия на работы — 30 дней, на запчасти — по гарантии производителя. Мастер: ${esc(MECH[w.m].n)}. Работы приняты, претензий нет: ________ / ${esc(c.n)}</p></div>
 ${w.st==='paid'?`<p>${dot('ok','Оплачено: '+esc(w.pay))}</p>`:`<div style="display:flex;gap:16px;align-items:center;margin-top:12px;flex-wrap:wrap"><div class="qr" title="Kaspi QR"></div><div><b>Kaspi QR на ${tg(woSum(w))}</b><br><span class="small">Клиент сканирует — оплата приходит в систему, акт закрывается.</span><div class="btns" style="margin-top:8px">${btn('Оплачено Kaspi QR',`payWO('${w.id}','Kaspi QR')`,'y')}${btn('Kaspi перевод',`payWO('${w.id}','Kaspi перевод')`)}${btn('Наличные',`payWO('${w.id}','наличные')`)}</div></div></div>`}
 <div class="btns noprint" style="margin-top:10px">${btn('Печать акта','window.print()')}${btn('Отправить акт в WhatsApp',"toast('Акт ушёл клиенту в WhatsApp PDF-файлом.')")}</div>`)};
function payWO(id,m){const w=WOx(id),c=CL(w.cli);w.st='paid';w.pay=m;w.box=null;const s=woSum(w);D.agg[w.camp].paid++;D.agg[w.camp].rev+=s;c.visits.unshift({d:TODAY,w:w.works[0].n,sum:s,m:w.m,km:c.km});w.parts.forEach(p=>{const x=D.parts.find(y=>y.id===p.s);if(x)x.q=Math.max(0,x.q-p.q)});const l=w.lead&&LD(w.lead);if(l)l.st='paid';logA(ROLES[role].n,`${w.id} оплачен: ${m} ${tg(s)} → засчитано рекламе «${CAMP[w.camp].n}»`,'Деньги');save();closeM();build();toast(`Оплата <b>${tg(s)}</b> (${m}) — засчитана рекламе «${esc(CAMP[w.camp].n)}», в истории машины.`)}
CARD.car=id=>{const c=CL(id);openM(esc(c.car)+' · '+esc(c.plate),'VIN '+esc(c.vin)+' · пробег '+fmt(c.km)+' км',`<div class="wohd"><div><small>Владелец</small>${esc(c.n)}</div><div><small>Телефон</small><span class="num">${esc(c.ph)}</span></div><div><small>Пришёл</small>${camp(c.src)}<br><span class="small">с ${dt(c.first)}</span></div><div><small>Всего</small>${tg(c.visits.reduce((a,v)=>a+v.sum,0))}</div></div>${tbl(['Дата','Работа','Мастер','>Пробег','>Сумма','Гарантия'],c.visits.map(v=>`<tr><td class="num">${dt(v.d)}</td><td>${esc(v.w)}</td><td>${esc(MECH[v.m].n)}</td><td class="r num">${fmt(v.km)}</td><td class="r num">${tg(v.sum)}</td><td>${(D0(TODAY)-D0(v.d))/864e5<30?dot('ok','действует'):'<span class="small">истекла</span>'}</td></tr>`))}<div class="btns" style="margin-top:10px">${btn('Записать снова',"closeM();go('cal')",'y')}${btn('Написать в WhatsApp',"toast('Открыт чат с клиентом — история машины рядом.')")}</div>`)};
CARD.camp=k=>{const s=campStat(k),c=CAMP[k];openM('Реклама «'+esc(c.n)+'»',esc(c.wa)+' · '+esc(c.ph)+' · с '+c.since,`${kpi([['Заявок',fmt(s.lead),''],['Оплатили',s.paid,pct(s.conv)+' от заявок','ok'],['Выручка',tg(s.rev),''],['Цена клиента',s.spend&&s.paid?tg(s.cpp):'—','']])}<div class="flowx">${[['Заявки',s.lead],['Ликвидные',s.liq],['Записались',s.book],['Приехали',s.arr],['Узнали цену',s.price],['Оплатили',s.paid]].map((x,i,a)=>`<div><small>${x[0]}</small><b>${fmt(x[1])}</b>${i?`<span class="lost">−${fmt(a[i-1][1]-x[1])}</span>`:''}</div>`).join('')}</div><p class="small" style="margin:0">Средний чек ${tg(s.avg)} · ${s.romi==null?'бюджет не задан':'окупаемость ×'+(1+s.romi/100).toFixed(1)}</p>`)};
CARD.budget=()=>openM('Бюджеты рекламы','декабрь · вносите из рекламного кабинета',`<div class="frm">${['c1','c2','c3','c4'].map(k=>`<label class="fld">${esc(CAMP[k].n)}<input id="bg_${k}" value="${CAMP[k].bud}"></label>`).join('')}</div>${btn('Сохранить',"['c1','c2','c3','c4'].forEach(k=>CAMP[k].bud=+g('bg_'+k)||0);closeM();build();toast('Бюджеты обновлены — окупаемость пересчитана.')",'y')}`);
CARD.newcamp=()=>openM('Новая реклама','например «Замена масла»',`<p>Чтобы считать точно, каждой рекламе — свой номер WhatsApp. Все номера приходят в один общий чат, метка ставится сама.</p><div class="frm"><label class="fld">Название<input value="Замена масла"></label><label class="fld">Номер WhatsApp<input value="+7 707 410 22 04"></label><label class="fld">Ответственный<select><option>Айым Бекова</option><option>Ерлан Мусин</option></select></label><label class="fld">Бюджет в месяц<input value="60000"></label></div>${btn('Запустить',"CAMP.c4.st='идёт · новая';CAMP.c4.bud=60000;CAMP.c4.since='30.12';closeM();build();toast('Кампания «Замена масла» подключена на номер ·04.')",'y')}`);
CARD.slot=v=>{const [b,t]=v.split('|');openM('Запись · бокс '+b+' · '+t,esc(MECH['m'+b].n),`<div class="frm"><label class="fld">Клиент<input id="sln" value="Новый клиент"></label><label class="fld">Машина<input id="slc" value="Kia Sportage 2022"></label><label class="fld">Работа<input id="slw" value="диагностика"></label></div>${btn('Записать',`D.cal.push([${b},'${t}',String(mins('${t}')/60+1).padStart(2,'0')+':00',g('slc')+' · '+g('slw'),'b',null]);save();closeM();build();toast('Записано. Клиенту ушло подтверждение, за 2 часа — напоминание.')`,'y')}`)};
CARD.walkin=()=>openM('Клиент без записи','заказ-наряд открывается сразу',`<div class="frm"><label class="fld">Госномер<input id="wkp" value="777 AXT 02"></label><label class="fld">Машина<input id="wkc" value="Hyundai Creta 2021"></label><label class="fld">Жалоба<input id="wkj" value="Не горит ближний свет"></label><label class="fld">Бокс<select id="wkb">${[1,2,3,4].map(b=>`<option>${b}</option>`).join('')}</select></label></div>${btn('Открыть заказ-наряд',"walkIn()",'y')}`);
function walkIn(){const c={id:'K'+String(D.cli.length+1).padStart(3,'0'),n:'Клиент с улицы',ph:'+7 7__ ___ __ __',car:g('wkc'),plate:g('wkp'),vin:VIN(),km:96000,src:'c9',first:TODAY,visits:[]};D.cli.push(c);const b=+g('wkb');const w={id:'ЗН-'+(D.cnt.wo++),cli:c.id,box:b,m:'m'+b,st:'diag',comp:g('wkj'),camp:'c9',works:[{n:'Компьютерная диагностика',p:8000}],parts:[],t:NOW,diag:'',photos:0,pay:'',appr:'',lead:null};D.wo.unshift(w);save();closeM();build();card('wo',w.id)}
CARD.needpart=id=>{const w=WOx(id);openM('Запчасть со склада',w.id,`<div class="frm"><label class="fld">Запчасть<select id="npp">${D.parts.map(p=>`<option value="${p.id}">${esc(p.n)} · ${p.q} ${p.u}</option>`).join('')}</select></label><label class="fld">Кол-во<input id="npq" value="1"></label></div>${btn('Запросить',`addPart('${id}')`,'y')}`)};
function addPart(id){const w=WOx(id);w.parts.push({s:g('npp'),q:+g('npq')||1});logA(ROLES[role].n,`${w.id}: запрос со склада — ${PT(g('npp')).n}`,'Склад');save();closeM();build();toast('Кладовщик видит заявку; запчасть спишется в этот заказ-наряд.')}
CARD.newrcv=()=>openM('Новая поставка','по накладной поставщика',`<div class="frm"><label class="fld">Поставщик<input id="nrs" value="ТОО «Автоэлектрика Опт»"></label><label class="fld">Запчасть<select id="nrp">${D.parts.map(p=>`<option value="${p.id}">${esc(p.n)}</option>`).join('')}</select></label><label class="fld">Кол-во<input id="nrq" value="10"></label></div>${btn('Создать',"D.rcv.unshift({id:'ПР-'+(113+D.rcv.length),sup:g('nrs'),doc:'Накл. от 30.12',st:'в пути',lines:[[g('nrp'),+g('nrq')||1]]});save();closeM();build()",'y')}`);
CARD.newtask=()=>openM('Новая задача','для команды',`<div class="frm"><label class="fld">Что сделать<input id="ntt" value="Проверить стенд перед праздниками"></label><label class="fld">Кто<select id="ntw">${['Олжас','Айым Бекова','Ерлан Мусин','Бахыт Оразов'].concat(Object.values(MECH).map(m=>m.n)).map(x=>`<option>${x}</option>`).join('')}</select></label><label class="fld">Срок<input id="ntd" value="31.12"></label></div>${btn('Создать',"D.tasks.unshift({id:Date.now(),t:g('ntt'),who:g('ntw'),due:g('ntd'),st:'новая'});save();closeM();build()",'y')}`);
CARD.mail=()=>openM('Рассылка клиентам','WhatsApp · по сегменту',`<div class="frm"><label class="fld">Кому<select><option>Были 90+ дней назад · 63</option><option>Чистили форсунки 6+ мес назад · 41</option><option>Все клиенты · 412</option></select></label></div><label class="fld">Текст<textarea rows="3">{имя}, здравствуйте! Прошло полгода с чистки форсунок на вашей {машина}. Пора повторить — в январе скидка 10%.</textarea></label><p class="small">Рассылка идёт порциями, чтобы номер не заблокировали.</p>${btn('Отправить',"closeM();toast('Рассылка поставлена в очередь: 41 сообщение.')",'y')}`);
CARD.bottest=()=>openM('Проверка бота','так клиент видит ответ в 23:10',`<div class="msgs" style="max-height:none"><div class="mg">Здравствуйте, сколько чистка форсунок на Соляриc 1.6?<small>23:10</small></div><div class="mg bot">Здравствуйте! Это Вольт Сервис. Чистка форсунок на стенде для Hyundai Solaris 1.6 — 18 000 ₸ (4 шт), ультразвук — 24 000 ₸, 2–3 часа. Есть окна завтра: 09:00, 11:00, 14:00. Записать?<small>бот · 23:10</small></div><div class="mg">Давайте на 11<small>23:11</small></div><div class="mg bot">Записал: 31.12 в 11:00, бокс 3. Адрес: ул. Рыскулова 140/3. Утром пришлю напоминание. Как вас зовут?<small>бот · 23:11</small></div></div>`);

/* ---------- движок ---------- */
function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role ${v.rec?'rec':''}" onclick="enter('${k}')"><div class="rh"><div class="rav">${v.av}</div><div><b>${esc(k)}</b><span class="rn">${esc(v.n)}</span></div></div><ul>${v.do.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option>${esc(k)}</option>`).join('')}
function setMe(){document.getElementById('me').textContent=ROLES[role].av.slice(0,2);document.getElementById('rsel').value=role}
function enter(k){role=ROLES[k]?k:'Владелец';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');setMe();if(!allowed(cur))cur=ROLES[role].s[0];build();window.scrollTo(0,0)}
function quick(k){cur=k;enter(k==='mech'?'Мастер':'Владелец')}
function switchRole(k){role=k;setMe();if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`Роль <b>${esc(role)}</b>: ${esc(ROLES[role].do.join(', '))}.`)}
function buildNav(){
 const cnt={l:newLeads().length,w:D.wo.filter(w=>w.st==='appr').length};
 document.getElementById('secs').innerHTML=SEC.filter(s=>s.sub.some(x=>allowed(x[0]))).map(s=>{const first=s.sub.find(x=>allowed(x[0]))[0];return `<a class="${SECOF[cur]===s.k?'on':''}" onclick="go('${first}')"><em>${s.c}</em>${esc(s.n)}${cnt[s.k]?`<span class="cnt">${cnt[s.k]}</span>`:''}</a>`}).join('');
 const S=SEC.find(x=>x.k===SECOF[cur]);const subs=S.sub.filter(x=>allowed(x[0]));
 document.getElementById('sub').innerHTML=subs.length>1?subs.map(x=>`<a class="${x[0]===cur?'on':''}" onclick="go('${x[0]}')">${esc(x[1])}</a>`).join(''):'';
 document.getElementById('sub').style.display=subs.length>1?'':'none';
 const B=[1,2,3,4].map(b=>{const w=D.wo.find(x=>x.box===b&&['recv','diag','appr','work'].includes(x.st));const nx=D.cal.filter(x=>x[0]===b&&x[4]==='b').sort((a,c)=>mins(a[1])-mins(c[1]))[0];
  return w?`<div class="bx" onclick="card('wo','${w.id}')"><small>Бокс ${b} · ${esc(MECH['m'+b].n.split(' ')[0])}</small><b>${esc(CL(w.cli).car)}</b><span class="${w.st==='appr'?'s1':w.st==='work'?'s2':'s1'}">${WOSTN[w.st]}</span></div>`:`<div class="bx free" onclick="go('cal')"><small>Бокс ${b} · ${esc(MECH['m'+b].n.split(' ')[0])}</small><b>свободен</b><span class="s0">${nx?'следующий в '+nx[1]:'нет записей'}</span></div>`}).join('');
 const late=lateLeads().length;
 document.getElementById('boxes').innerHTML=B+`<div class="bx sum"><small>Сейчас · ${NOW}</small><b>Новых заявок: ${newLeads().length}${late?` · <span style="color:#ff9d92">${late} без ответа</span>`:''}</b><span class="s0">ждут цену: ${cnt.w} · в дожиме: ${lostDue().length}</span></div>`;
}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];buildNav();document.getElementById('ttl').textContent=SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();try{history.replaceState(null,'','?s='+cur+(location.search.match(/[?&]k=[^&]*/)||[''])[0].replace('?','&'))}catch(e){}}
function go(k){if(!allowed(k)){toast('Этой роли раздел недоступен — так работают права. Переключите роль.');return}cur=k;build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(m){const t=document.getElementById('toast');t.innerHTML=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6500)}

/* ---------- сценарий ▶ ---------- */
let TL=null,TW=null;
function tLead(){return LD(TL)}
function tStart(){const l=D.leads.find(x=>x.st==='new'&&x.camp==='c1');TL=l.id;D.sc.lead=l.id;INF='all'}
function tWO(){const l=tLead();const c={id:'K'+String(D.cli.length+1).padStart(3,'0'),n:l.n,ph:l.ph,car:'Toyota Camry 2014',plate:'214 KLM 02',vin:'JTNBF3EK8E3012846',km:186000,src:'c1',first:TODAY,visits:[]};D.cli.push(c);
 const w={id:'ЗН-'+(D.cnt.wo++),cli:c.id,box:2,m:'m2',st:'diag',comp:'Троит на холостых, расход вырос',camp:'c1',works:[{n:'Компьютерная диагностика',p:8000},{n:'Ультразвуковая чистка форсунок',p:24000}],parts:[{s:'Z02',q:1}],t:NOW,diag:'',photos:0,pay:'',appr:'',lead:l.id};D.wo.unshift(w);TW=w.id;l.wo=w.id;l.st='diag';l.car=c.car;const s=D.cal.find(x=>x[6]===l.id);if(s){s[4]='y';s[5]=w.id}}
const TOUR=[
 ['ads','Владелец','Реклама «Чистка форсунок» — около 40 заявок в день. Каждая реклама на свой номер WhatsApp, метка ставится сама.',()=>tStart()],
 ['inbox','Администратор','Новая заявка из ·01 уже в общем чате и назначена Айым. Таймер: больше 15 минут — заявка краснеет.',()=>tStart()],
 ['inbox','Администратор','Ответ шаблоном за минуту: цена и свободные окна.',()=>sendTpl(TL,1)],
 ['cal','Администратор','Записали в бокс 2 на 13:00 — клиенту ушло подтверждение, за 2 часа уйдёт напоминание.',()=>bookLead(TL,2,'13:00')],
 ['today','Приёмщик','Клиент приехал — одной кнопкой открыт заказ-наряд: машина, VIN, пробег, жалоба.',()=>{tWO();D.agg.c1.arr++}],
 ['mech','Мастер','Мастер с телефона: «что нашёл» и фото → «Диагностика готова». Цену он не ставит.',()=>{const w=WOx(TW);w.diag='Форсунки 2 и 4 льют, уплотнители задубели. Рекомендую ультразвук + уплотнители.';w.photos=3;w.st='appr'}],
 ['wo','Владелец','Цену ставите вы: 36 200 ₸ с запчастями — клиенту ушло в WhatsApp с фото мастера.',()=>{WOF='act';setPrice(TW);D.agg.c1.price++}],
 ['lost','Администратор','Клиент написал «дороговато, подумаю» и уехал — он не потерялся: попал в дожим.',()=>woLeft(TW)],
 ['lost','Администратор','На следующий день — напоминание шаблоном с именем, машиной и ценой.',()=>remind(TL)],
 ['funnel','Администратор','Клиент ответил «да» — вернулся в воронку, мастеру «можно делать».',()=>{const l=tLead();l.st='work';l.msgs.push(['cl','Давайте, сделаю',NOW]);const w=WOx(TW);w.st='work';w.box=2;w.appr='согласовано в WhatsApp после напоминания'}],
 ['mech','Мастер','Мастер сделал — «Готово к выдаче».',()=>{WOx(TW).st='ready'}],
 ['today','Приёмщик','Выдача: акт работ и Kaspi QR — оплата приходит в систему.',()=>{}],
 ['cars','Приёмщик','Оплачено. Визит, работы и пробег — в истории машины, гарантия 30 дней.',()=>payWO(TW,'Kaspi QR')],
 ['ads','Владелец','Оплата засчитана рекламе «Чистка форсунок» — видно, окупается ли каждый тенге.',()=>{}],
 ['loss','Владелец','Где теряем клиентов: каждый этап и причина — больше не нужно считать вручную.',()=>{}],
 ['cost','Владелец','Всё это — стандартный пакет 2 500 000 ₸, оплата 10/45/45, без абонплаты.',()=>{}]
];
let ti=-1,tRun=false,tTo=null;function stopTour(){tRun=false;clearTimeout(tTo)}
function tour(){if(tRun){stopTour();toast('Сценарий остановлен.');return}D=seed();tRun=true;ti=-1;document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast('Сценарий закончен — всё можно нажимать самому. «Сброс» вернёт исходные данные.');return}
 const [k,r,m,f]=TOUR[ti];closeM();role=r;setMe();cur=k;if(f){try{f()}catch(e){console.warn(e)}}closeM();role=r;setMe();cur=k;build();window.scrollTo(0,0);setTimeout(()=>toast(`<b>${ti+1} из ${TOUR.length} · ${m}</b>`),60);tTo=setTimeout(step,7500)}
D=load();
(function(){renderRoles();document.getElementById('nsc').textContent=ALL.length;document.getElementById('nro').textContent=Object.keys(ROLES).length;
 document.getElementById('rsel').addEventListener('change',e=>switchRole(e.target.value));document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeM();stopTour()}});
 let q='';try{q=new URLSearchParams(location.search).get('s')||''}catch(e){}
 if(q&&SECOF[q]){cur=q;enter(q==='mech'?'Мастер':'Владелец')}})();
