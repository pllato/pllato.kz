/* СтальКонтакт · модуль «по ТЗ клиента» (ред. 2, 18.12.2026). Подключается после metall-ilyas.js.
   Покрывает разделы ТЗ 1–13: карточка и дубли, «нет закрытия без следующего шага», горячие заявки, стройки и карта,
   воронка с причинами отказа, ИИ-договорённости, приёмка металла, цены конкурентов, межфилиальная логистика,
   очередь профилирования, аналитика РОП, аудит и безопасность, архитектура обмена с 1С, соответствие ТЗ.
   Компания, клиенты, цифры — вымышленные. Состояние модуля хранится в localStorage браузера. */

/* ---------- состояние ---------- */
const TZK='mi-tz-v2';
const TODAY='2026-12-18';
const dd=s=>{const [y,m,d]=s.split('-');return d+'.'+m};
const addD=(s,n)=>{const t=new Date(s+'T12:00:00');t.setDate(t.getDate()+n);return t.toISOString().slice(0,10)};
const addW=(s,n)=>{let t=new Date(s+'T12:00:00'),k=0;while(k<n){t.setDate(t.getDate()+1);const w=t.getDay();if(w&&w<6)k++}return t.toISOString().slice(0,10)};
const dif=(a,b)=>Math.round((new Date(a+'T12:00:00')-new Date(b+'T12:00:00'))/864e5);
const said2=(p,q,a)=>`<div class="said"><b>ТЗ КЛИЕНТА · ${p}</b><i>«${q}»</i>${a?`<div class="sa">${a}</div>`:''}</div>`;
const SORT=['арматура','труба профильная','труба круглая','лист г/к','лист х/к','уголок','швеллер','балка','сетка','профнастил'];
const LOST=['Цена выше рынка','Нет нужного сортамента','Не устроил срок поставки','Объект заморожен','Ушёл к поставщику «по связям»','Пропал / не дозвонились','Отказ по кредитному лимиту'];
const STG6=['Первичный запрос','Расчёт / КП','Счёт / резерв в 1С','Оплата','Отгрузка','Повторный контакт'];
const OBJST=[['новый','#8a96a3'],['связались','#d39b26'],['КП отправлено','#3f7cac'],['оплачен заказ','#2f8a5b'],['отказ','#b4483c']];

function tzSeed(){return {
 v:2,seq:200,
 cards:{
  0:{opf:'ТОО',bin:'040340012345',st:'работает',prio:5,sort:['арматура','сетка','труба профильная'],src:'архив 1С',id1c:'00-000412',lpr:'Марат Сейткали, директор · +7 701 ··· 14 22',vol:41200000,next:{d:'2026-12-18',t:'10:00',x:'Счёт на арматуру Ø14 — 12 т'},last:'2026-12-16',fin:{flag:'—',debt:0,over:0,defer:'отсрочка 14 дней по договору',limit:15000000,disc:['арматура −2%','доставка по городу бесплатно от 10 т']}},
  1:{opf:'ТОО',bin:'090140023456',st:'работает',prio:5,sort:['арматура','балка','швеллер'],src:'выезд замерщика',id1c:'00-000977',lpr:'Ерболат Нуржанов, снабжение',vol:63800000,next:{d:'2026-12-15',t:'11:00',x:'Подтвердить цену к марту'},last:'2026-12-10',fin:{flag:'просроченная дебиторка',debt:2840000,over:2840000,defer:'рассрочка 3 платежа (доп. согл. №2)',limit:20000000,disc:['арматура −3% от 20 т']}},
  2:{opf:'ИП',bin:'870512300456',st:'работает',prio:3,sort:['труба профильная','профнастил','уголок'],src:'сайт · Битрикс24',id1c:'00-001240',lpr:'Ерлан Сериков',vol:8900000,next:{d:'2026-12-18',t:'14:00',x:'Сроки по второму ангару'},last:'2026-12-14',fin:{flag:'—',debt:0,over:0,defer:'предоплата 100%',limit:0,disc:[]}},
  3:{opf:'ТОО',bin:'011140009871',st:'работает',prio:2,sort:['арматура'],src:'обзвон',id1c:'00-000233',lpr:'Нурлан, прораб',vol:12400000,next:null,last:'2026-07-14',fin:{flag:'—',debt:0,over:0,defer:'предоплата 50%',limit:3000000,disc:[]}},
  4:{opf:'ТОО',bin:'150640011223',st:'работает',prio:4,sort:['лист г/к','уголок','швеллер'],src:'архив 1С',id1c:'00-000891',lpr:'Асхат, главный инженер',vol:15600000,next:{d:'2026-12-17',t:'09:00',x:'Перезвонить по пропущенному'},last:'2026-12-11',fin:{flag:'—',debt:0,over:0,defer:'отсрочка 7 дней',limit:5000000,disc:['лист −1,5%']}},
  5:{opf:'ТОО',bin:'030940004410',st:'закрыта',prio:1,sort:['арматура'],src:'архив 1С',id1c:'00-000104',lpr:'—',vol:4100000,next:null,last:'2026-05-03',fin:{flag:'закрыт',debt:0,over:0,defer:'—',limit:0,disc:[]}},
  6:{opf:'ИП',bin:'910227401188',st:'работает',prio:2,sort:['труба профильная','профнастил'],src:'касса',id1c:'00-001377',lpr:'Нурланов Б.',vol:2100000,next:null,last:'2026-11-30',fin:{flag:'—',debt:0,over:0,defer:'наличный расчёт',limit:0,disc:[]}},
  7:{opf:'ТОО',bin:'190540017760',st:'работает',prio:5,sort:['арматура','сетка','балка'],src:'выезд замерщика',id1c:'—',lpr:'Самат Абенов, техдиректор',vol:0,next:{d:'2026-12-19',t:'11:00',x:'Расчёт на первый дом ЖК'},last:'2026-12-17',fin:{flag:'не проверено',debt:0,over:0,defer:'договор не заключён',limit:0,disc:[]}},
  8:{opf:'ТОО',bin:'070740005521',st:'работает',prio:4,sort:['труба профильная','лист г/к','уголок','балка'],src:'архив 1С',id1c:'00-000566',lpr:'Ольга Ким, снабжение',vol:28700000,next:{d:'2026-12-22',t:'10:00',x:'КП на квартал'},last:'2026-12-12',fin:{flag:'чёрный список',debt:1200000,over:1200000,defer:'только предоплата (решение РОП 05.11)',limit:0,disc:[]}},
  9:{opf:'ТОО',bin:'120440030019',st:'не звонить',prio:1,sort:['арматура'],src:'обзвон',id1c:'00-000702',lpr:'—',vol:9800000,next:null,last:'2026-08-09',fin:{flag:'банкрот',debt:640000,over:640000,defer:'—',limit:0,disc:[]}}
 },
 touches:[
  [0,'2026-12-16 15:20','Айжан','звонок · Бинотел','договорились о счёте','12 т Ø14, резка 6 м','2026-12-18'],
  [1,'2026-12-10 11:05','Тимур','WhatsApp · Wazzup','ждут цену к марту','просят зафиксировать цену','2026-12-15'],
  [7,'2026-12-17 16:40','Асель','звонок · Бинотел','потребность подтверждена','первый дом: Ø10–25, ~55 т','2026-12-19'],
  [4,'2026-12-11 09:12','Руслан','звонок · Бинотел','пропущенный','—','2026-12-17']
 ],
 audit:[
  ['2026-12-18 08:41','Тимур','изменил телефон контакта','ТОО «Батыс Құрылыс Групп»'],
  ['2026-12-18 08:12','система','синхронизация с 1С: 1 184 позиции, 3 новых оплаты','1С'],
  ['2026-12-17 18:30','Руслан','перевёл сделку в «Счёт / резерв в 1С»','ТОО «ЗапКазАгроСервис»'],
  ['2026-12-17 17:02','РОП Гульнара','объединил дубли (БИН 070740005521)','ТОО «Орал Металл Конструкция»']
 ],
 trash:[['ТОО «Стройка-2019» (дубль)','РОП Гульнара','2026-12-02']],
 dups:[
  ['ТОО «Орал Металл Конструкция»','ТОО Орал Металл Конструкция (старый Excel)','БИН 070740005521',0],
  ['ИП Сериков · ангары','Сериков Ерлан (Google Таблица)','телефон +7 777 ··· 61 03',0],
  ['ТОО «БетонСтрой-Уральск»','БетонСтрой Уральск ТОО','название + телефон',0],
  ['ТОО «Аксай Монтаж»','ТОО «АКСАЙ-МОНТАЖ»','БИН 011140009871',0]
 ],
 imported:0,
 hot:[
  {id:101,c:'ТОО «Нұр Сәулет»',from:'Мадина (обзвон)',to:'Асель',need:'Арматура Ø12–16, ~18 т, старт в январе',dl:'2026-12-18',acc:null,res:null,sum:7100000},
  {id:102,c:'ЖК «Самал-3» (объект замерщика)',from:'Берик (замерщик)',to:'Тимур',need:'Балка 20Б1, швеллер 12П — каркас паркинга',dl:'2026-12-16',acc:'2026-12-16',res:null,sum:12400000},
  {id:103,c:'ИП Жумабаев · навесы',from:'Мадина (обзвон)',to:'Айжан',need:'Профтруба 60×60, профнастил С21',dl:'2026-12-12',acc:'2026-12-12',res:'счёт оплачен',sum:1850000},
  {id:104,c:'ТОО «ЖелДорСтрой»',from:'Мадина (обзвон)',to:'Руслан',need:'Уголок, лист 3 мм — ремонт депо',dl:'2026-12-15',acc:null,res:null,sum:3300000}
 ],
 obj:[
  {id:1,d:'2026-12-17',m:'Берик',dev:'ТОО «ЖК Самал Девелопмент»',type:'жилой комплекс',addr:'мкр. Северо-Восток, 34',x:72,y:22,st:2,mgr:'Асель',fc:'2026-12-17',cr:'2026-12-17',need:'арматура ~55 т',sum:21500000,paid:0},
  {id:2,d:'2026-12-16',m:'Берик',dev:'ТОО «Батыс Құрылыс Групп»',type:'паркинг',addr:'ул. Есенжанова, 12',x:44,y:40,st:1,mgr:'Тимур',fc:'2026-12-16',cr:'2026-12-16',need:'балка, швеллер',sum:12400000,paid:0},
  {id:3,d:'2026-12-15',m:'Данияр В.',dev:'ИП Абилов',type:'частный дом',addr:'пос. Зачаганск, ул. Шолохова',x:26,y:58,st:0,mgr:'Айжан',fc:null,cr:'2026-12-15',need:'арматура Ø10, сетка',sum:1200000,paid:0},
  {id:4,d:'2026-12-12',m:'Данияр В.',dev:'ТОО «Орал Металл Конструкция»',type:'цех',addr:'промзона, ул. Гагарина 2/9',x:58,y:70,st:3,mgr:'Ольга',fc:'2026-12-12',cr:'2026-12-12',need:'профтруба, лист',sum:6800000,paid:6800000},
  {id:5,d:'2026-12-10',m:'Берик',dev:'ТОО «Нұр Сәулет»',type:'школа',addr:'мкр. Строитель',x:82,y:52,st:1,mgr:'Асель',fc:'2026-12-11',cr:'2026-12-10',need:'арматура Ø12–16',sum:7100000,paid:0},
  {id:6,d:'2026-12-05',m:'Данияр В.',dev:'ИП Сарсенов',type:'склад',addr:'трасса Уральск–Атырау, 4 км',x:18,y:84,st:4,mgr:'Руслан',fc:'2026-12-06',cr:'2026-12-05',need:'профнастил, ферма',sum:2400000,paid:0},
  {id:7,d:'2026-12-14',m:'Берик',dev:'новый застройщик: ТОО «Арай Құрылыс»',type:'офисное здание',addr:'пр. Назарбаева, 201',x:50,y:28,st:0,mgr:'',fc:null,cr:'2026-12-14',need:'каркас: балка, швеллер',sum:9800000,paid:0}
 ],
 deals:[
  {c:'ТОО «ЖайыкСтройМонтаж»',m:'Айжан',s:2,sum:4610000,one:'Счёт № 2412 · резерв 12 т',pay:0,shp:0},
  {c:'ТОО «Батыс Құрылыс Групп»',m:'Тимур',s:1,sum:12400000,one:'—',pay:0,shp:0},
  {c:'ТОО «ЗапКазАгроСервис»',m:'Руслан',s:3,sum:3150000,one:'Счёт № 2398 · оплачено 50%',pay:50,shp:0},
  {c:'ИП Сериков · ангары',m:'Асель',s:4,sum:1920000,one:'Реализация № 1877 · отгружено 60%',pay:100,shp:60},
  {c:'ТОО «ЖК Самал Девелопмент»',m:'Асель',s:0,sum:21500000,one:'—',pay:0,shp:0},
  {c:'ТОО «Орал Металл Конструкция»',m:'Ольга',s:5,sum:6800000,one:'Реализация № 1862 · закрыта',pay:100,shp:100},
  {c:'ТОО «Нұр Сәулет»',m:'Асель',s:1,sum:7100000,one:'—',pay:0,shp:0}
 ],
 lost:[['ТОО «Стальмаш»','Тимур','Цена выше рынка',2300000,'2026-11-28'],['ИП Сарсенов','Руслан','Объект заморожен',2400000,'2026-12-09'],['ТОО «КазДорСтрой»','Айжан','Не устроил срок поставки',5400000,'2026-11-19'],['ТОО «Аксу Профиль»','Ольга','Цена выше рынка',1700000,'2026-11-12'],['ИП Жакупов','Данияр','Нет нужного сортамента',640000,'2026-12-01']],
 prom:[
  {c:0,txt:'Обещана скидка 3% при оплате до пятницы (19.12)',src:'звонок 16.12, 15:20 · Айжан',st:'ждёт подтверждения'},
  {c:1,txt:'Бесплатная доставка на объект при заказе от 20 т',src:'WhatsApp 10.12 · Тимур',st:'подтверждено'},
  {c:7,txt:'Зафиксировать цену на арматуру до 31.01',src:'звонок 17.12 · Асель',st:'ждёт подтверждения'}
 ],
 rem:[
  {c:3,ask:'«Перезвоните к началу стройки, в марте»',d:'2027-03-02',brief:'Объект в Аксае, нужна арматура ~20 т. Возражение: цена у «Металлсервиса» ниже на 2%.',st:'ждёт подтверждения'},
  {c:9,ask:'«Через два месяца вернусь к вопросу»',d:'2027-02-16',brief:'Статус 1С «банкрот» — ИИ не ставит задачу, предлагает закрыть.',st:'отклонено ИИ'}
 ],
 recv:[
  {id:'П-0418',car:'Фура 898 ABC 07 · ТОО «ЗапСибМеталл»',it:'Арматура А500С Ø16, 11,7 м',packs:6,pcs:150,len:11.7,kgm:1.58,fact:null,code:'',done:0},
  {id:'П-0419',car:'Фура 898 ABC 07 · ТОО «ЗапСибМеталл»',it:'Труба профильная 80×80×4, 6 м',packs:4,pcs:36,len:6,kgm:9.22,fact:null,code:'',done:0},
  {id:'П-0420',car:'Фура 898 ABC 07 · ТОО «ЗапСибМеталл»',it:'Лист г/к 4 мм 1,5×6 (Ст3сп, ГОСТ 19903)',packs:2,pcs:20,len:6,kgm:47.1,fact:null,code:'',done:0}
 ],
 priceq:[
  {it:'Швеллер 12П (приход П-0411)',cost:372000,cur:421000,mkt:415000,prop:0,st:'ждёт цены'},
  {it:'Арматура А500С Ø12 (приход П-0409)',cost:338000,cur:384000,mkt:379000,prop:0,st:'ждёт цены'}
 ],
 comp:[
  ['Арматура А500С Ø12',384000,371000,'Металлсервис',338000],['Арматура А500С Ø16',381000,383000,'ЗапКазМеталл',337000],['Труба профильная 60×60×3',447000,431000,'Металлсервис',401000],
  ['Лист г/к 3 мм',418000,416000,'Сталь-Орал',379000],['Уголок 50×5',409000,398000,'ЗапКазМеталл',372000],['Швеллер 12П',421000,415000,'Металлсервис',372000],['Балка 20Б1',433000,447000,'Сталь-Орал',395000],['Профнастил С8 0,45',560000,529000,'Профиль-Плюс',508000]
 ],
 compFiles:[['Металлсервис','Excel','2026-12-15'],['ЗапКазМеталл','PDF','2026-12-15'],['Сталь-Орал','фото прайса','2026-12-16'],['Профиль-Плюс','ссылка на сайт','2026-12-16']],
 br:[
  {id:'М-311',from:'Уральск',to:'Аксай',what:'Арматура Ø12 — 8 т, профтруба 60×60 — 2 т',why:'автозаказ: остаток ниже минимума',st:'предложен',kind:'материал'},
  {id:'М-310',from:'Уральск',to:'Атырау',what:'Лист г/к 3 мм — 6 т',why:'заявка филиала',st:'в пути',kind:'материал'},
  {id:'М-309',from:'Поставщик · ТОО «ЗапСибМеталл»',to:'Уральск',what:'Фура: арматура, профтруба, лист — 21 т',why:'закупка',st:'принято',kind:'закупка'},
  {id:'ОС-27',from:'Уральск',to:'Аксай',what:'Погрузчик вилочный (ОС, инв. № 0041)',why:'перевод основного средства',st:'в пути',kind:'ОС'}
 ],
 minrules:[['Аксай','Арматура Ø12',5,2.1],['Аксай','Профтруба 60×60',1.5,0.4],['Атырау','Лист г/к 3 мм',4,3.2],['Атырау','Уголок 50×5',2,2.6]],
 prof:[
  {id:'З-551',c:'ИП Жумабаев',pr:'С21',sh:'0,5 RAL 3005',m2:420,d:'2026-12-16',st:'очередь'},
  {id:'З-552',c:'ТОО «Орал Металл Конструкция»',pr:'С8',sh:'0,45 оцинк.',m2:1200,d:'2026-12-17',st:'очередь'},
  {id:'З-553',c:'ИП Сарсенов',pr:'НС35',sh:'0,6 оцинк.',m2:860,d:'2026-12-17',st:'очередь'},
  {id:'З-554',c:'ТОО «Нұр Сәулет»',pr:'С21',sh:'0,5 RAL 3005',m2:310,d:'2026-12-17',st:'очередь'},
  {id:'З-555',c:'ИП Нурланов · заборы',pr:'С8',sh:'0,45 оцинк.',m2:240,d:'2026-12-18',st:'очередь'},
  {id:'З-556',c:'ТОО «ЖайыкСтройМонтаж»',pr:'С21',sh:'0,5 RAL 6005',m2:540,d:'2026-12-18',st:'очередь'}
 ],
 batches:[],
 exportLog:[]
}}
let S;try{S=JSON.parse(localStorage.getItem(TZK)||'null')}catch(e){S=null}
if(!S||S.v!==2)S=tzSeed();
function sv(){try{localStorage.setItem(TZK,JSON.stringify(S))}catch(e){}}
function tzReset(){if(!confirm('Сбросить все изменения модуля демо к исходным данным?'))return;S=tzSeed();sv();build();toast('Демо сброшено к исходным данным.')}
const now=()=>{const t=new Date();return TODAY+' '+String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0')};
function logA(act,obj){S.audit.unshift([now(),ROLES[role].n+' ('+role+')',act,obj||'—']);S.audit=S.audit.slice(0,120);sv()}
function RO(){if(ROLES[role]&&ROLES[role].ro){logA('попытка изменения — отклонено (роль «только чтение»)');toast('Роль «Ревизор» — <b>только чтение</b>: изменить, удалить или выгрузить нельзя. Попытка записана в журнал аудита.');return true}return false}
const isBoss=()=>role==='Директор отдела продаж'||role==='РОП';
const cn=i=>C[i]?C[i][0]:i;
const fbadge=f=>f==='—'?tag('без ограничений','ok'):tag(f,f==='не проверено'?'warn':'bad');

/* ---------- разделы и роли ---------- */
{const y=SEC.find(s=>s.k==='sys');if(y)y.n='Система';}
SEC.splice(1,0,{k:'base',n:'Клиенты',sub:[['card','Карточка клиента'],['myday','Мой день и просрочки'],['hot','Горячие заявки'],['deal','Воронка до повторной продажи'],['dedup','Импорт и дубли']]});
SEC.splice(2,0,{k:'obj',n:'Стройки',sub:[['objnew','Новый объект (телефон)'],['objmap','Карта объектов'],['objrep','Отчёт по замерщикам']]});
SEC.find(s=>s.k==='ai').sub.push(['aiplus','Договорённости и напоминания']);
SEC.find(s=>s.k==='ops').sub.push(['accept','Приёмка металла'],['priceok','Согласование цены'],['compet','Цены конкурентов'],['branch','Межфилиальная логистика'],['prof','Очередь профилирования']);
SEC.find(s=>s.k==='mgmt').sub.unshift(['rop','Аналитика РОП']);
SEC.find(s=>s.k==='mgmt').sub.push(['audit','Аудит и безопасность']);
SEC.find(s=>s.k==='sys').sub.unshift(['tz','Соответствие ТЗ'],['arch','Архитектура и 1С']);
for(const k in SECOF)delete SECOF[k];ALL.length=0;SEC.forEach(s=>s.sub.forEach(x=>{SECOF[x[0]]=s.k;SUBN[x[0]]=x[1];ALL.push(x[0])}));
const MGRS=['ws','tasks','com','funnel','clients','defer','invoice','special','callsum','stock','mesh','delivery','card','myday','hot','deal','aiplus','objmap'];
delete ROLES['Логист'];
Object.assign(ROLES['Директор отдела продаж'],{n:'Ильяс',note:'директор / зам. по продажам: всё, согласование цен, цены конкурентов, экспорт базы, настройки',s:ALL.slice()});
Object.assign(ROLES,{
 'РОП':{av:'ГУ',n:'Гульнара',note:'ответственные, дубли, справочники, согласование цен, просрочки и нагрузка; «мягкое удаление» без безвозвратного',s:ALL.filter(k=>k!=='launch')}
});
Object.assign(ROLES['Менеджер'],{note:'менеджер продаж: свои клиенты в «едином окне», счёт в 1С, остатки, скидки и условия; без удаления и выгрузки',s:MGRS.slice()});
Object.assign(ROLES['Кассир / менеджер'],{note:'менеджер-кассир: счёт, оплата, остатки, адрес и телефон получателя для доставки; без удаления и выгрузки',s:['ws','tasks','invoice','clients','stock','delivery','com','card','myday','hot','deal']});
Object.assign(ROLES,{
 'Менеджер обзвона':{av:'МА',n:'Мадина',note:'права как у менеджера продаж + квалификация базы и передача горячих клиентов; другой план KPI',s:MGRS.filter(k=>k!=='objmap')},
 'Замерщик (выезд)':{av:'БЕ',n:'Берик',note:'с телефона: новые стройки, свои объекты, карта и отчёт по конверсии',s:['objnew','objmap','objrep']},
 'Кладовщик-логист':{av:'ЕР',n:'Ерлан',note:'приёмка с весами, подсказка кодов 1С, загрузка машин и доставка по городу; видит только адрес, груз и телефон получателя',s:['accept','delivery','stock','branch']},
 'Логист межфилиальный':{av:'КА',n:'Канат',note:'перемещения между филиалами, закупочные поставки и ОС, автозаказы на склады филиалов',s:['branch','accept','stock','delivery']},
 'Начальник цеха':{av:'НЦ',n:'Владимир',note:'очередь профилирования и сетки своего участка: партии, сроки, статусы',s:['prof','mesh','stock']},
 'Ревизор (только чтение)':{av:'РВ',n:'Ревизор',note:'гостевой вход: всё смотреть, ничего не менять и не выгружать',s:ALL.filter(k=>k!=='launch'),ro:true}
});
/* «только чтение» для действий основного модуля */
['setInv','addLine','delLine','makeInvoice','toDelivery','dlvNext','meshNext','meshNew','specNew','togglePrompt','editPrompt','savePrompt','confirmTasks','setHO','doHandover','setStatus','doneTask','newTask','syncNow'].forEach(n=>{const f=window[n];if(typeof f==='function')window[n]=function(){if(RO())return;return f.apply(this,arguments)}});

/* ---------- 7.A–7.C Карточка, касания, следующий шаг ---------- */
const NOSTEP=['закрыта','не звонить'];
function cardSel(i){sel=+i;build()}
SC.card=()=>{const i=sel,c=C[i],k=S.cards[i];const f=k.fin;const tch=S.touches.filter(t=>t[0]===i);const stop=['чёрный список','банкрот','закрыт'].includes(f.flag);
 return said2('7.A, 7.G','В карточке клиента должны сразу отображаться учётные статусы из 1С, особые условия договора и персональные скидки.','Слева — клиент и следующий шаг, справа — панель условий из 1С. Записать касание без даты следующего шага нельзя.')+
 `<div class="box" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><b>Клиент:</b><select class="inp" style="width:auto;max-width:100%;display:inline-block" onchange="cardSel(this.value)">${C.map((x,j)=>`<option value="${j}" ${j===i?'selected':''}>${esc(x[0])}</option>`).join('')}</select><span class="note" style="margin:0">выбор синхронизирован с «Рабочим местом»</span></div>`+
 `<div class="g31"><div><div class="box"><h3 style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">${esc(c[0])} ${fbadge(f.flag)} ${tag('приоритет '+k.prio+' из 5',k.prio>=4?'warn':'')}</h3>
 <div class="g2"><div>
 <div class="kv"><span>Форма · БИН/ИИН</span><b class="mono">${esc(k.opf)} · ${esc(k.bin)}</b></div>
 <div class="kv"><span>Статус компании</span><b>${esc(k.st)}</b></div>
 <div class="kv"><span>Ответственный</span><b>${esc(c[1])}</b></div>
 <div class="kv"><span>ЛПР и контакты</span><b style="text-align:right">${esc(k.lpr)}</b></div>
 <div class="kv"><span>Телефон</span><b class="mono">${esc(c[4])}</b></div></div><div>
 <div class="kv"><span>Сортамент</span><b style="text-align:right">${k.sort.map(s=>tag(s)).join(' ')}</b></div>
 <div class="kv"><span>Профиль работ</span><b>${esc(c[3])}</b></div>
 <div class="kv"><span>Источник</span><b>${esc(k.src)}</b></div>
 <div class="kv"><span>Закупки за всё время</span><b class="mono">${tg(k.vol)}</b></div>
 <div class="kv"><span>ID контрагента в 1С</span><b class="mono">${esc(k.id1c)}</b></div></div></div>
 <div class="fact" style="margin-top:10px"><small>СЛЕДУЮЩИЙ ШАГ</small>${k.next?`<b>${dd(k.next.d)} ${esc(k.next.t)}</b> — ${esc(k.next.x)} ${k.next.d<TODAY?tag('просрочен · эскалация РОП','bad'):k.next.d===TODAY?tag('сегодня','warn'):''}`:NOSTEP.includes(k.st)||stop?'не требуется: '+esc(k.st==='работает'?f.flag:k.st):'<b style="color:var(--bad)">не назначен</b> — клиент в списке «Без следующего шага»'}</div>
 <div class="btns"><button class="bt a" onclick="touchM(${i})">Записать касание</button><button class="bt o" onclick="go('invoice')">Выставить счёт в 1С</button><button class="bt o" onclick="stM(${i})">Сменить статус</button><button class="bt o" onclick="softDel(${i})">В архив</button></div></div>
 <div class="box"><h3>Единая лента <small>звонки Бинотел, WhatsApp через Wazzup, заметки — по номеру телефона</small></h3><div class="feed">${tch.map(t=>`<div class="fi"><small>${esc(t[1])} · ${esc(t[2])} · ${esc(t[3])}</small><b>${esc(t[4])}</b><div class="sum">${esc(t[5])}${t[6]?` · следующий шаг ${dd(t[6])}`:''}</div></div>`).join('')||'<p class="note">Касаний пока нет.</p>'}</div></div></div>
 <div><div class="box"><h3>Условия из 1С <small>только чтение, источник — 1С</small></h3>
 <div class="kv"><span>Финансовый статус</span><b>${fbadge(f.flag)}</b></div>
 <div class="kv"><span>Дебиторка / просрочка</span><b class="mono">${tg(f.debt)} / ${tg(f.over)}</b></div>
 <div class="kv"><span>Условия договора</span><b style="text-align:right">${esc(f.defer)}</b></div>
 <div class="kv"><span>Кредитный лимит</span><b class="mono">${f.limit?tg(f.limit):'—'}</b></div>
 <div class="kv"><span>Персональные скидки</span><b style="text-align:right">${f.disc.length?f.disc.map(x=>esc(x)).join('<br>'):'—'}</b></div>
 ${stop?`<div class="hint" style="margin-top:10px;border-color:var(--bad)"><b>Стоп-статус:</b> счёт можно выставить только по предоплате и с согласия РОП.</div>`:''}
 <p class="note">Обновлено из 1С: сегодня 08:12. Менять условия может только 1С — портал их показывает.</p></div>
 <div class="box"><h3>Договорённости ИИ <small>${S.prom.filter(p=>p.c===i).length}</small></h3>${S.prom.filter(p=>p.c===i).map(p=>`<div class="fact"><small>${esc(p.src)}</small>${esc(p.txt)} ${tag(p.st,p.st==='подтверждено'?'ok':'warn')}</div>`).join('')||'<p class="note">Нет.</p>'}</div></div></div>`};
function touchM(i){if(RO())return;const k=S.cards[i];openM('Записать касание · '+esc(cn(i)),'Правило ТЗ 7.C: без следующего шага с датой сохранить нельзя (кроме статусов «Компания закрыта», «Банкрот», «Не звонить» и закрытия в отказ).',
 `<div class="g2"><label>Тип<br><select class="inp" id="tTy"><option>звонок · Бинотел</option><option>WhatsApp · Wazzup</option><option>встреча на объекте</option><option>e-mail</option></select></label><label>Итог<br><select class="inp" id="tRe"><option>договорились о счёте</option><option>потребность подтверждена</option><option>нужен расчёт / КП</option><option>не дозвонились</option><option>отказ</option><option>компания закрыта</option></select></label></div>
 <label style="display:block;margin-top:8px">Комментарий<br><input class="inp" id="tCo" style="width:100%" placeholder="что обсудили"></label>
 <div class="g2" style="margin-top:8px"><label>Следующий шаг<br><input class="inp" id="tNx" style="width:100%" value="${k.next?esc(k.next.x):''}" placeholder="что сделать"></label><label>Дата и время<br><input class="inp" type="date" id="tNd" value="${addW(TODAY,1)}"> <input class="inp" type="time" id="tNt" value="10:00"></label></div>
 <div id="tErr" class="note" style="color:var(--bad)"></div><div class="btns"><button class="bt a" onclick="touchSave(${i})">Сохранить касание</button></div>`)}
function touchSave(i){const re=document.getElementById('tRe').value,nx=document.getElementById('tNx').value.trim(),nd=document.getElementById('tNd').value,nt=document.getElementById('tNt').value;const k=S.cards[i];
 const exempt=['отказ','компания закрыта'].includes(re)||NOSTEP.includes(k.st)||['банкрот'].includes(k.fin.flag);
 if(!exempt&&(!nx||!nd)){document.getElementById('tErr').textContent='Укажите следующий шаг и дату — без этого касание не сохраняется.';return}
 if(!exempt&&nd<TODAY){document.getElementById('tErr').textContent='Дата следующего шага не может быть в прошлом.';return}
 S.touches.unshift([i,now(),ROLES[role].n,document.getElementById('tTy').value,re,document.getElementById('tCo').value||'—',exempt?'':nd]);
 k.last=TODAY;if(re==='компания закрыта'){k.st='закрыта';k.next=null}else if(re==='отказ'){k.next=null}else k.next={d:nd,t:nt,x:nx};
 logA('касание: '+re+(exempt?'':' · следующий шаг '+dd(nd)),cn(i));sv();closeM();build();toast('Касание записано, «дата последнего контакта» обновлена, событие — в журнале аудита.')}
function stM(i){if(RO())return;openM('Статус компании · '+esc(cn(i)),'Статусы: работает, закрыта, не проверено, не звонить.',`<div class="btns">${['работает','закрыта','не проверено','не звонить'].map(s=>`<button class="bt o" onclick="stSet(${i},'${s}')">${s}</button>`).join('')}</div>`)}
function stSet(i,s){S.cards[i].st=s;if(NOSTEP.includes(s))S.cards[i].next=null;logA('статус компании → '+s,cn(i));sv();closeM();build();toast('Статус изменён: <b>'+s+'</b>.')}
function softDel(i){if(RO())return;if(!isBoss()){toast('Удалять карточки менеджерам нельзя. «Мягкое удаление» (в архив) — только у РОП и директора.');logA('попытка удаления — нет прав',cn(i));return}
 S.trash.unshift([cn(i),ROLES[role].n,TODAY]);logA('мягкое удаление: карточка в архиве, история сохранена',cn(i));sv();toast('Карточка перемещена в архив. Безвозвратное удаление недоступно — восстановить можно в «Аудит и безопасность».')}

/* «Мой день» */
SC.myday=()=>{const R=Object.entries(S.cards).map(([i,k])=>[+i,k]);
 const today=R.filter(([i,k])=>k.next&&k.next.d===TODAY),late=R.filter(([i,k])=>k.next&&k.next.d<TODAY),none=R.filter(([i,k])=>!k.next&&!NOSTEP.includes(k.st)&&!['банкрот','закрыт'].includes(k.fin.flag));
 const trig=[[3,'не покупал 157 дней',60],[6,'не покупал 18 дней',14],[4,'не покупал 27 дней',21]];
 const row=([i,k],extra)=>`<tr><td><a onclick="cardSel(${i});go('card')" style="cursor:pointer;text-decoration:underline">${esc(cn(i))}</a></td><td>${esc(C[i][1])}</td><td>${k.next?dd(k.next.d)+' '+esc(k.next.t)+' · '+esc(k.next.x):'—'}</td><td>${extra}</td></tr>`;
 return said2('7.C, 4','Просроченные задачи и перезвоны автоматически формируются в единую ежедневную сводку для РОП.','Три списка считаются сами из карточек. Просрочка больше суток — автоматическая эскалация РОП.')+
 strip([['На сегодня',today.length,'звонки и дела'],['Просрочено',late.length,'эскалация РОП'],['Без следующего шага',none.length,'цель ТЗ — 0'],['Триггеры «давно не покупал»',trig.length,'по циклу закупок']])+
 `<div class="box"><h3>На сегодня, ${dd(TODAY)}</h3>${tbl(['Клиент','Ответственный','Шаг','Напоминание'],today.map(x=>row(x,tag('за 15 мин — уведомление','ok'))))}</div>
 <div class="box"><h3>Просроченные</h3>${tbl(['Клиент','Ответственный','Шаг','Эскалация'],late.map(x=>row(x,`${tag('просрочено '+dif(TODAY,x[1].next.d)+' дн.','bad')} <button class="bt s o" onclick="esc2(${x[0]})">Напомнить РОП</button>`)))}</div>
 <div class="box"><h3>Клиенты без следующего шага</h3>${tbl(['Клиент','Ответственный','Шаг',''],none.map(x=>row(x,`<button class="bt s a" onclick="touchM(${x[0]})">Назначить шаг</button>`)))}</div>
 <div class="box"><h3>Триггеры: клиент выпал из своего цикла закупок <small>ТЗ 7.C [S]</small></h3>${tbl(['Клиент','Сигнал','Обычный цикл','Действие'],trig.map(([i,s,cy])=>`<tr><td>${esc(cn(i))}</td><td>${tag(s,'warn')}</td><td>раз в ${cy} дн.</td><td><button class="bt s o" onclick="trigTask(${i})">Поставить звонок</button></td></tr>`))}</div>
 <div class="box"><h3>Ежедневная сводка для РОП <small>уходит в 09:00</small></h3><p>Просрочено: <b>${late.length}</b> · без следующего шага: <b>${none.length}</b> · горячие заявки не приняты: <b>${S.hot.filter(h=>!h.acc).length}</b> · новые объекты без первого звонка: <b>${S.obj.filter(o=>!o.fc).length}</b>.</p><div class="btns"><button class="bt o" onclick="toast('Сводка отправлена РОП в WhatsApp и в портал.')">Отправить сводку сейчас</button></div></div>`};
function esc2(i){if(RO())return;logA('эскалация РОП: просрочен шаг',cn(i));toast('РОП получил уведомление о просрочке по «'+esc(cn(i))+'».')}
function trigTask(i){if(RO())return;S.cards[i].next={d:TODAY,t:'16:00',x:'Позвонить: давно не покупал — предложить по сезону'};logA('задача по триггеру «давно не покупал»',cn(i));sv();build();toast('Звонок поставлен на сегодня, 16:00.')}

/* ---------- 7.D Горячие заявки ---------- */
SC.hot=()=>{const H=S.hot;const acc=H.filter(h=>h.acc),ok=H.filter(h=>h.res==='счёт оплачен');
 return said2('7.D','100% горячих заявок принимаются в работу в день передачи, итог первичной отработки — не позднее 3 рабочих дней.','Обзвон или замерщик передаёт заявку — ответственный получает уведомление. Таймер «принять сегодня» и «итог за 3 рабочих дня».')+
 strip([['Горячих заявок',H.length,'в декабре'],['Принято день в день',H.filter(h=>h.acc&&h.acc===h.dl).length+' из '+H.length,''],['Без итога > 3 раб. дней',H.filter(h=>h.acc&&!h.res&&dif(TODAY,h.acc)>3).length,''],['Конверсия в оплату',pct(ok.length,H.length)+'%','оплаченный счёт']])+
 `<div class="box"><h3>Заявки</h3>${tbl(['№','Клиент и потребность','От кого → кому','>Сумма','Принять','Итог (≤ 3 раб. дн.)',''],H.map((h,j)=>{const late=!h.acc&&h.dl<TODAY;const resLeft=h.acc?3-dif(TODAY,h.acc):null;
  return `<tr><td class="num">${h.id}</td><td><b>${esc(h.c)}</b><br><small>${esc(h.need)}</small></td><td>${esc(h.from)} → <b>${esc(h.to)}</b></td><td class="r num">${tg(h.sum)}</td><td>${h.acc?tag('принята '+dd(h.acc),h.acc===h.dl?'ok':'warn'):tag(late?'просрочено — РОП уведомлён':'до конца дня '+dd(h.dl),late?'bad':'warn')}</td><td>${h.res?tag(h.res,'ok'):h.acc?tag(resLeft>=0?'осталось '+resLeft+' дн.':'срок вышел',resLeft>=0?'':'bad'):'—'}</td><td>${!h.acc?`<button class="bt s a" onclick="hotAcc(${j})">Принять</button>`:!h.res?`<button class="bt s o" onclick="hotRes(${j})">Итог</button>`:''}</td></tr>`}))}
 <div class="btns"><button class="bt a" onclick="hotNew()">+ Передать горячую заявку</button></div></div>
 <div class="box"><h3>Отчёт РОП по скорости реакции</h3>${tbl(['Менеджер','Получено','Принято день в день','Без итога > 3 дн.','В оплату'],['Асель','Тимур','Айжан','Руслан'].map(m=>{const x=H.filter(h=>h.to===m);return `<tr><td>${m}</td><td class="num">${x.length}</td><td class="num">${x.filter(h=>h.acc===h.dl).length}</td><td class="num">${x.filter(h=>h.acc&&!h.res&&dif(TODAY,h.acc)>3).length}</td><td class="num">${x.filter(h=>h.res==='счёт оплачен').length}</td></tr>`}))}</div>`};
function hotAcc(j){if(RO())return;const h=S.hot[j];h.acc=TODAY;logA('горячая заявка принята в работу','№'+h.id+' '+h.c);sv();build();toast('Заявка принята. Итог нужно зафиксировать до '+dd(addW(TODAY,3))+'.')}
function hotRes(j){if(RO())return;openM('Итог по заявке №'+S.hot[j].id,esc(S.hot[j].c),`<div class="btns">${['КП отправлено','счёт выставлен','счёт оплачен','отказ: цена','отказ: нет сортамента'].map(r=>`<button class="bt o" onclick="hotSet(${j},'${r}')">${r}</button>`).join('')}</div>`)}
function hotSet(j,r){S.hot[j].res=r;logA('итог горячей заявки: '+r,'№'+S.hot[j].id);sv();closeM();build();toast('Итог зафиксирован.')}
function hotNew(){if(RO())return;openM('Передать горячую заявку','Получатель получит уведомление сразу; принять — в тот же рабочий день.',`<label>Клиент<br><input class="inp" id="hC" style="width:100%" value="ТОО «Новый подрядчик»"></label><label style="display:block;margin-top:8px">Потребность и срок<br><input class="inp" id="hN" style="width:100%" value="Арматура Ø14, ~10 т, нужна на следующей неделе"></label><div class="g2" style="margin-top:8px"><label>Кому<br><select class="inp" id="hT">${['Айжан','Тимур','Асель','Руслан','Ольга'].map(m=>`<option>${m}</option>`).join('')}</select></label><label>Сумма, ₸<br><input class="inp" id="hS" value="4200000"></label></div><div class="btns"><button class="bt a" onclick="hotAdd()">Передать</button></div>`)}
function hotAdd(){const h={id:++S.seq,c:document.getElementById('hC').value,from:ROLES[role].n+' ('+role+')',to:document.getElementById('hT').value,need:document.getElementById('hN').value,dl:TODAY,acc:null,res:null,sum:+document.getElementById('hS').value||0};S.hot.unshift(h);logA('передана горячая заявка → '+h.to,h.c);sv();closeM();build();toast('Заявка передана: <b>'+esc(h.to)+'</b> получил уведомление в портал и WhatsApp.')}

/* ---------- 7.E Воронка с причинами отказа и статусами 1С ---------- */
SC.deal=()=>{const D6=S.deals;
 return said2('7.E','Первичный запрос → Расчёт / КП → Счёт / Резерв в 1С → Оплата → Отгрузка → Повторный контакт; обязательная причина отказа.','Статусы счетов, оплат и отгрузок приходят из 1С. Закрыть в проигрыш без причины нельзя.')+
 `<div class="kan">${STG6.map((s,k)=>`<div class="col"><h4>${s}<span>${D6.filter(d=>d.s===k).length}</span></h4>${D6.map((d,i)=>[d,i]).filter(x=>x[0].s===k).map(([d,i])=>`<div class="dl ${d.sum>5000000?'hot':''}"><b>${esc(d.c)}</b><br><small>${esc(d.m)} · ${tg(d.sum)}</small><br><small class="mono">1С: ${esc(d.one)}</small>${k>=3?`<br>${bar(k===3?d.pay:d.shp)}`:''}<div class="btns" style="margin-top:6px">${k<5?`<button class="bt s" onclick="dealMv(${i})">→</button>`:''}<button class="bt s o" onclick="dealLost(${i})">отказ</button></div></div>`).join('')}</div>`).join('')}</div>
 <div class="g2" style="margin-top:16px"><div class="box"><h3>Проигранные сделки <small>причина обязательна</small></h3>${tbl(['Клиент','Менеджер','Причина','>Сумма','Дата'],S.lost.map(l=>`<tr><td>${esc(l[0])}</td><td>${esc(l[1])}</td><td>${tag(l[2],'bad')}</td><td class="r num">${tg(l[3])}</td><td>${dd(l[4])}</td></tr>`))}</div>
 <div class="box"><h3>Справочник причин отказа <small>правит РОП</small></h3>${LOST.map(r=>{const n=S.lost.filter(l=>l[2]===r).length;return `<div class="kv"><span>${esc(r)}</span><b>${n}</b></div>`}).join('')}</div></div>`};
function dealMv(i){if(RO())return;const d=S.deals[i];d.s++;if(d.s===2)d.one='Счёт № '+(2420+S.seq%50)+' создан в 1С · резерв поставлен';if(d.s===3){d.one='Ждём оплату (1С)';d.pay=0}if(d.s===4){d.pay=100;d.one='Оплата получена · реализация в 1С'}if(d.s===5){d.shp=100;d.one='Отгружено полностью · повторный контакт через 30 дней'}logA('сделка → '+STG6[d.s],d.c);sv();build();toast('Этап: <b>'+STG6[d.s]+'</b>'+(d.s===2?'. Документ «Счёт покупателю» создан в 1С, товар зарезервирован.':''))}
function dealLost(i){if(RO())return;openM('Закрыть в отказ · '+esc(S.deals[i].c),'Причина обязательна — без неё сделку закрыть нельзя.',`<select class="inp" id="lR" style="width:100%"><option value="">— выберите причину —</option>${LOST.map(r=>`<option>${esc(r)}</option>`).join('')}</select><div id="lE" class="note" style="color:var(--bad)"></div><div class="btns"><button class="bt a" onclick="lostSave(${i})">Закрыть сделку</button></div>`)}
function lostSave(i){const r=document.getElementById('lR').value;if(!r){document.getElementById('lE').textContent='Выберите причину отказа из справочника.';return}const d=S.deals.splice(i,1)[0];S.lost.unshift([d.c,d.m,r,d.sum,TODAY]);logA('сделка закрыта в отказ: '+r,d.c);sv();closeM();build();toast('Сделка закрыта, причина попала в аналитику РОП.')}

/* ---------- 7.A Импорт и дедупликация ---------- */
SC.dedup=()=>said2('7.A, 9','Консолидировать разрозненную клиентскую базу и архив исторических покупателей в едином реестре с очисткой дублей по БИН и телефону.','Импорт Excel / Google Таблиц и архива 1С, нормализация телефонов и БИН (строкой, с ведущими нулями), слияние дублей без потери истории.')+
 strip([['Загружено строк',S.imported?fmt(S.imported):'—','Excel, Google Таблицы, архив 1С'],['Найдено дублей',S.imported?214:'—','БИН 96 · телефон 88 · название 30'],['Ждут решения РОП',S.dups.filter(d=>!d[3]).length,''],['Объединено',S.dups.filter(d=>d[3]).length,'история сохранена']])+
 `<div class="g2"><div class="box"><h3>Импорт</h3><p>Источники: «Клиенты 2019–2024.xlsx», «Обзвон Google», архив контрагентов 1С.</p><div class="btns"><button class="bt a" onclick="imp()">Загрузить файлы (≈ 2 000 записей)</button></div>${S.imported?`<p class="note">Нормализовано телефонов: 1 842 · БИН приведено к 12 знакам: 1 517 · без телефона и БИН: 63 (в карантин).</p>`:''}</div>
 <div class="box"><h3>Проверка при создании карточки</h3><label>БИН / ИИН<br><input class="inp mono" id="dB" value="070740005521" style="width:180px"></label> <button class="bt o" onclick="binChk()">Проверить</button><div id="dR" class="note"></div></div></div>
 <div class="box"><h3>Найденные дубли</h3>${tbl(['Карточка в базе','Похожая запись','Совпадение','Решение'],S.dups.map((d,j)=>`<tr><td><b>${esc(d[0])}</b></td><td>${esc(d[1])}</td><td>${tag(d[2],'warn')}</td><td>${d[3]?tag('объединено','ok'):`<button class="bt s a" onclick="merge(${j})">Объединить</button> <button class="bt s o" onclick="toast('Помечено «не дубль» — больше не предлагаем.')">Не дубль</button>`}</td></tr>`))}<p class="note">Объединять может только РОП. Звонки, переписки, сделки и счета второй карточки переносятся в основную; вторая уходит в архив.</p></div>`;
function imp(){if(RO())return;S.imported=2004;logA('импорт клиентской базы: 2 004 строки','Excel / Google / 1С');sv();build();toast('Импорт завершён: 2 004 строки, найдено 214 возможных дублей.')}
function binChk(){const b=document.getElementById('dB').value.replace(/\D/g,'');const ex=Object.entries(S.cards).find(([i,k])=>k.bin===b);document.getElementById('dR').innerHTML=b.length!==12?'<b style="color:var(--bad)">БИН/ИИН — 12 цифр (ведущие нули сохраняются).</b>':ex?`<b style="color:var(--bad)">Такой БИН уже есть: ${esc(cn(+ex[0]))}, ответственный ${esc(C[+ex[0]][1])}. Новую карточку создать нельзя — откройте существующую.</b>`:'<b style="color:var(--ok)">Дублей нет — карточку можно создать.</b>'}
function merge(j){if(RO())return;if(!isBoss()){toast('Объединять дубли может только РОП.');return}S.dups[j][3]=1;logA('объединены дубли ('+S.dups[j][2]+')',S.dups[j][0]);S.trash.unshift([S.dups[j][1]+' (дубль)',ROLES[role].n,TODAY]);sv();build();toast('Карточки объединены, история перенесена, дубль — в архиве.')}

/* ---------- 7.F Замерщики, объекты, карта ---------- */
const DEVMGR={'ТОО «ЖК Самал Девелопмент»':'Асель','ТОО «Батыс Құрылыс Групп»':'Тимур','ТОО «Орал Металл Конструкция»':'Ольга','ТОО «Нұр Сәулет»':'Асель','ТОО «ЖайыкСтройМонтаж»':'Айжан'};
const fcState=o=>{if(o.fc)return['первый звонок '+dd(o.fc),'ok'];const a=dif(TODAY,o.cr);return a<=1?['позвонить сегодня','warn']:a<=3?['просрочка '+a+' дн.','warn']:['просрочка '+a+' дн. · РОП','bad']};
let OF={st:'все',m:'все',mgr:'все'};
SC.objnew=()=>said2('7.F','Замерщик вносит новый объект со смартфона за 2–3 минуты; объект отображается на карте и автоматически назначается закреплённому за застройщиком менеджеру.','Форма открывается с телефона. Застройщик из базы — объект сразу уходит его менеджеру; новый застройщик — РОП назначает ответственного.')+
 `<div class="g2"><div class="phone"><div class="ph">замерщик · ${esc(ROLES[role].n)} · ${dd(TODAY)}</div>
 <div class="pc"><b>Новая стройка</b><br><small>дата визита ${dd(TODAY)}</small></div>
 <label class="pc" style="display:block">Застройщик<br><select class="inp" id="oD" style="width:100%">${Object.keys(DEVMGR).map(d=>`<option>${esc(d)}</option>`).join('')}<option value="__new">+ новый застройщик</option></select><input class="inp" id="oDn" style="width:100%;margin-top:6px" placeholder="название нового застройщика"></label>
 <label class="pc" style="display:block">Тип объекта<br><select class="inp" id="oT" style="width:100%"><option>жилой комплекс</option><option>частный дом</option><option>склад / ангар</option><option>цех</option><option>социальный объект</option></select></label>
 <label class="pc" style="display:block">Адрес<br><input class="inp" id="oA" style="width:100%" value="мкр. Деркул, участок 18"></label>
 <div class="pc"><button class="bt s o" onclick="geo()">Определить геолокацию</button> <span id="oG" class="mono note">—</span><br><button class="bt s o" style="margin-top:6px" onclick="ph()">Сделать фото</button> <span id="oP" class="note">0 фото</span></div>
 <label class="pc" style="display:block">Контакт на объекте<br><input class="inp" id="oK" style="width:100%" value="Прораб Мурат · +7 705 ··· 11 40"></label>
 <label class="pc" style="display:block">Предварительный запрос<br><input class="inp" id="oN" style="width:100%" value="Арматура Ø12–16, сетка, ~25 т к марту"></label>
 <div class="pc">Статус: ${OBJST.map((s,k)=>`<span class="dot" style="background:${s[1]}"></span>${s[0]}`).slice(0,2).join(' ')}</div>
 <button class="bt a" style="width:100%" onclick="objSave()">Сохранить объект</button></div>
 <div class="box"><h3>Мои объекты <small>${esc(ROLES[role].n)}</small></h3>${tbl(['Дата','Объект','Менеджер','Первый звонок'],S.obj.slice(0,8).map(o=>{const f=fcState(o);return `<tr><td>${dd(o.d)}</td><td><b>${esc(o.type)}</b><br><small>${esc(o.dev)} · ${esc(o.addr)}</small></td><td>${o.mgr?esc(o.mgr):tag('назначит РОП','warn')}</td><td>${tag(f[0],f[1])}</td></tr>`}))}<p class="note">Цвет срока: до 1 дня — жёлтый, до 3 дней — оранжевый, дольше — красный с уведомлением РОП.</p></div></div>`;
let gP=0,gG='';function geo(){gG=(51.2+Math.random()*.06).toFixed(5)+', '+(51.33+Math.random()*.08).toFixed(5);document.getElementById('oG').textContent=gG}
function ph(){gP++;document.getElementById('oP').textContent=gP+' фото'}
function objSave(){if(RO())return;let dev=document.getElementById('oD').value;if(dev==='__new')dev='новый застройщик: '+(document.getElementById('oDn').value||'без названия');const mgr=DEVMGR[dev]||'';
 const o={id:++S.seq,d:TODAY,m:ROLES[role].n,dev,type:document.getElementById('oT').value,addr:document.getElementById('oA').value,x:20+Math.round(Math.random()*65),y:15+Math.round(Math.random()*70),st:0,mgr,fc:null,cr:TODAY,need:document.getElementById('oN').value,sum:0,paid:0};
 S.obj.unshift(o);if(mgr)S.deals.unshift({c:dev+' · '+o.type,m:mgr,s:0,sum:0,one:'—',pay:0,shp:0});logA('новый объект замерщика'+(mgr?' → '+mgr:' → РОП (новый застройщик)'),o.addr);gP=0;gG='';sv();build();
 toast(mgr?`Объект сохранён и передан <b>${esc(mgr)}</b>: создана сделка «Первичный запрос», первый звонок — сегодня.`:'Застройщик новый — объект ушёл РОП на назначение ответственного.')}
SC.objmap=()=>{const L=S.obj.filter(o=>(OF.st==='все'||OBJST[o.st][0]===OF.st)&&(OF.m==='все'||o.m===OF.m)&&(OF.mgr==='все'||o.mgr===OF.mgr));
 const sel3=(id,v,arr)=>`<select class="inp" style="width:auto;display:inline-block" onchange="OF.${id}=this.value;build()"><option>все</option>${arr.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('')}</select>`;
 return said2('7.F','Отображение объектов на карте с фильтрацией по статусам, менеджерам и замерщикам.','Схема Уральска: точки окрашены по статусу. В рабочей версии — 2ГИС, Яндекс.Карты или Google Maps с теми же фильтрами.')+
 `<div class="box" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">Статус ${sel3('st',OF.st,OBJST.map(s=>s[0]))} Замерщик ${sel3('m',OF.m,['Берик','Данияр В.'])} Менеджер ${sel3('mgr',OF.mgr,['Асель','Тимур','Айжан','Ольга','Руслан'])} <span class="note" style="margin:0">показано ${L.length} из ${S.obj.length}</span></div>
 <div class="g31"><div class="box" style="padding:0"><svg viewBox="0 0 100 100" style="width:100%;height:min(520px,90vw);display:block;background:#eef1ec" role="img" aria-label="Схема объектов в Уральске">
 <path d="M0 62 C20 58 30 70 48 64 S80 50 100 56" stroke="#9fc3d8" stroke-width="3.5" fill="none"/><path d="M38 0 C40 20 34 34 42 46 S44 60 48 64" stroke="#9fc3d8" stroke-width="2.2" fill="none"/>
 <text x="4" y="58" font-size="3" fill="#6b7a86">р. Урал</text><text x="40" y="8" font-size="3" fill="#6b7a86">р. Чаган</text><text x="60" y="12" font-size="3.2" fill="#6b7a86">Северо-Восток</text><text x="8" y="72" font-size="3.2" fill="#6b7a86">Зачаганск</text><text x="62" y="92" font-size="3.2" fill="#6b7a86">промзона</text>
 ${L.map(o=>`<g style="cursor:pointer" onclick="objCard(${o.id})"><circle cx="${o.x}" cy="${o.y}" r="2.6" fill="${OBJST[o.st][1]}" stroke="#fff" stroke-width=".8"/>${!o.fc?`<circle cx="${o.x}" cy="${o.y}" r="4" fill="none" stroke="#b4483c" stroke-width=".5"/>`:''}</g>`).join('')}</svg></div>
 <div class="box"><h3>Легенда</h3>${OBJST.map(s=>`<div class="kv"><span><span class="dot" style="background:${s[1]}"></span>${s[0]}</span><b>${S.obj.filter(o=>OBJST[o.st][0]===s[0]).length}</b></div>`).join('')}<p class="note">Красное кольцо — первый звонок ещё не сделан.</p></div></div>
 <div class="box"><h3>Объекты</h3>${tbl(['Объект','Застройщик','Замерщик','Менеджер','Статус','Первый звонок',''],L.map(o=>{const f=fcState(o);return `<tr><td>${esc(o.type)}<br><small>${esc(o.addr)}</small></td><td>${esc(o.dev)}</td><td>${esc(o.m)}</td><td>${o.mgr?esc(o.mgr):`<button class="bt s o" onclick="objAssign(${o.id})">Назначить</button>`}</td><td><span class="dot" style="background:${OBJST[o.st][1]}"></span>${OBJST[o.st][0]}</td><td>${tag(f[0],f[1])}</td><td>${!o.fc&&o.mgr?`<button class="bt s a" onclick="objCall(${o.id})">Позвонил</button>`:''}</td></tr>`}))}</div>`};
function objCard(id){const o=S.obj.find(x=>x.id===id);const f=fcState(o);openM(esc(o.type)+' · '+esc(o.addr),esc(o.dev),`<div class="kv"><span>Замерщик · дата</span><b>${esc(o.m)} · ${dd(o.d)}</b></div><div class="kv"><span>Менеджер</span><b>${o.mgr?esc(o.mgr):'не назначен'}</b></div><div class="kv"><span>Запрос</span><b>${esc(o.need)}</b></div><div class="kv"><span>Статус</span><b>${OBJST[o.st][0]}</b></div><div class="kv"><span>Первый звонок</span><b>${tag(f[0],f[1])}</b></div><div class="btns">${OBJST.map((s,k)=>`<button class="bt s o" onclick="objSt(${id},${k})">${s[0]}</button>`).join('')}</div>`)}
function objSt(id,k){if(RO())return;const o=S.obj.find(x=>x.id===id);o.st=k;if(k===3&&!o.paid)o.paid=o.sum||2500000;if(k>0&&!o.fc)o.fc=TODAY;logA('объект → '+OBJST[k][0],o.addr);sv();closeM();build()}
function objCall(id){if(RO())return;const o=S.obj.find(x=>x.id===id);o.fc=TODAY;if(o.st===0)o.st=1;logA('первый звонок по объекту',o.addr);sv();build();toast('Первый звонок отмечен — срок реакции соблюдён.')}
function objAssign(id){if(RO())return;if(!isBoss()){toast('Ответственного по новому застройщику назначает РОП.');return}const o=S.obj.find(x=>x.id===id);o.mgr='Руслан';S.deals.unshift({c:o.dev+' · '+o.type,m:'Руслан',s:0,sum:o.sum,one:'—',pay:0,shp:0});logA('РОП назначил ответственного: Руслан',o.addr);sv();build();toast('Назначен Руслан, создана сделка в воронке.')}
SC.objrep=()=>{const M=['Берик','Данияр В.'];const cost={'Берик':280000,'Данияр В.':250000};
 return said2('7.F','Количество добавленных объектов, доля объектов, перешедших в оплаченные заказы, и общая сумма продаж по ним.','Окупаемость замерщика: продажи по его объектам против затрат на выезды.')+
 `<div class="box"><h3>Замерщики за декабрь</h3>${tbl(['Замерщик','>Объектов','>В оплату','>Конверсия','>Продажи по объектам','>Затраты (ЗП + ГСМ)','Окупаемость'],M.map(m=>{const x=S.obj.filter(o=>o.m===m),p=x.filter(o=>o.st===3);const s=p.reduce((a,o)=>a+(o.paid||0),0);const r=s?Math.round(s*0.12/cost[m]*10)/10:0;return `<tr><td><b>${m}</b></td><td class="r num">${x.length}</td><td class="r num">${p.length}</td><td class="r num">${pct(p.length,x.length)}%</td><td class="r num">${tg(s)}</td><td class="r num">${tg(cost[m])}</td><td>${tag(r>=1?'×'+r+' по марже':'пока не окупился',r>=1?'ok':'warn')}</td></tr>`}))}<p class="note">Окупаемость считаем по марже (ориентир 12%) с продаж по объектам — коэффициент настраивается.</p></div>
 <div class="box"><h3>Воронка объектов</h3>${OBJST.map(s=>{const n=S.obj.filter(o=>OBJST[o.st][0]===s[0]).length;return `<div class="kv"><span><span class="dot" style="background:${s[1]}"></span>${s[0]}</span><b style="flex:0 0 55%">${bar(pct(n,S.obj.length))}</b><b>${n}</b></div>`}).join('')}</div>`};

/* ---------- 7.H ИИ: договорённости, напоминания, даты, NBA, обезличка ---------- */
SC.aiplus=()=>said2('7.H','Фиксирует устные договорённости (например, обещанную скидку) и напоминает о них при выставлении счёта.','ИИ только предлагает — менеджер подтверждает. Без подтверждения ни скидка, ни цена не меняются (принцип «человек в контуре»).')+
 `<div class="box"><h3>Устные договорённости из звонков и чатов</h3>${tbl(['Клиент','Договорённость','Источник','Статус',''],S.prom.map((p,j)=>`<tr><td>${esc(cn(p.c))}</td><td><b>${esc(p.txt)}</b></td><td><small>${esc(p.src)}</small></td><td>${tag(p.st,p.st==='подтверждено'?'ok':p.st==='отклонено'?'bad':'warn')}</td><td>${p.st==='ждёт подтверждения'?`<button class="bt s a" onclick="prom(${j},1)">Подтвердить</button> <button class="bt s o" onclick="prom(${j},0)">Отклонить</button>`:`<button class="bt s o" onclick="cardSel(${p.c});go('invoice')">К счёту</button>`}</td></tr>`))}<p class="note">Подтверждённая договорённость всплывает при выставлении счёта этому клиенту и уходит в 1С комментарием к документу (1–2 строки).</p></div>
 <div class="box"><h3>Умные напоминания с контекстом</h3>${tbl(['Клиент','Просьба клиента','Задача на дату','Справка перед звонком',''],S.rem.map((r,j)=>`<tr><td>${esc(cn(r.c))}</td><td>${esc(r.ask)}</td><td class="mono">${dd(r.d)}.${r.d.slice(0,4)}</td><td><small>${esc(r.brief)}</small></td><td>${r.st==='ждёт подтверждения'?`<button class="bt s a" onclick="remOk(${j})">Поставить задачу</button>`:tag(r.st,r.st==='задача создана'?'ok':'bad')}</td></tr>`))}</div>
 <div class="g3"><div class="box"><h3>Значимые даты <small>[S]</small></h3><div class="fact"><small>23.12 · день рождения</small>Марат Сейткали (ЖайыкСтройМонтаж) — повод поздравить и напомнить о счёте</div><div class="fact"><small>11.08 · День строителя</small>рассылка 40 подрядчикам — черновик готов</div></div>
 <div class="box"><h3>Сводка при передаче <small>[S]</small></h3><div class="fact"><small>«Что нужно знать о клиенте» · Батыс Құрылыс</small>Паркинг на Есенжанова; ждут фикс цены к марту; просрочка 2,84 млн — рассрочка по доп. согл. №2; обещана бесплатная доставка от 20 т.</div><button class="bt s o" onclick="go('handover')">Передача клиентов</button></div>
 <div class="box"><h3>Следующее лучшее действие <small>[S]</small></h3><div class="fact"><small>ЗапКазАгроСервис · покупает раз в 21 день</small>Позвонить сегодня: прошло 27 дней, в прошлом году в декабре брали лист 3 мм</div><div class="fact"><small>Аксай Монтаж · спит 157 дней</small>Предложить арматуру к сезону — цена у нас ниже рынка на Ø16</div></div></div>
 <div class="box"><h3>Обезличка перед отправкой во внешний ИИ <small>раздел 8 ТЗ</small></h3><div class="g2"><div><small class="note">Хранится в РК, видят сотрудники</small><div class="sum">Марат Сейткали (ТОО «ЖайыкСтройМонтаж», БИН 040340012345, +7 701 555 14 22): «по Ø14 сделаете 3%, если оплатим до пятницы?»</div></div><div><small class="note">Уходит в модель транскрибации/анализа</small><div class="sum mono">[ИМЯ_1] ([КОМПАНИЯ_1], БИН [БИН_1], [ТЕЛ_1]): «по Ø14 сделаете 3%, если оплатим до пятницы?»</div></div></div><p class="note">ФИО, телефоны, БИН и названия заменяются метками; ответ модели собирается обратно уже на сервере в РК.</p></div>`;
function prom(j,ok){if(RO())return;S.prom[j].st=ok?'подтверждено':'отклонено';logA('договорённость ИИ '+(ok?'подтверждена':'отклонена')+': '+S.prom[j].txt,cn(S.prom[j].c));sv();build();toast(ok?'Подтверждено: напоминание появится при выставлении счёта.':'Отклонено — ИИ больше не напоминает.')}
function remOk(j){if(RO())return;const r=S.rem[j];r.st='задача создана';S.cards[r.c].next={d:r.d,t:'10:00',x:'Звонок по просьбе клиента · '+r.brief.slice(0,40)+'…'};logA('ИИ-напоминание подтверждено, задача на '+dd(r.d),cn(r.c));sv();build();toast('Задача создана на '+dd(r.d)+', справка прикреплена к звонку.')}
/* напоминание о договорённости прямо в счёте */
const _invSC=SC.invoice;SC.invoice=()=>{const p=S.prom.filter(x=>x.c===sel&&x.st==='подтверждено');const k=S.cards[sel];const stop=k&&['чёрный список','банкрот','закрыт','просроченная дебиторка'].includes(k.fin.flag);
 return (p.length?`<div class="hint" style="border-color:var(--acc)"><b>ИИ напоминает о договорённости с ${esc(cn(sel))}:</b> ${p.map(x=>esc(x.txt)).join('; ')}. Применить — решает менеджер.</div>`:'')+(stop?`<div class="hint" style="border-color:var(--bad)"><b>1С: ${esc(k.fin.flag)}.</b> ${esc(k.fin.defer)}. Счёт с отсрочкой не пройдёт — только предоплата или согласование РОП.</div>`:'')+_invSC()};

/* ---------- 7.I Приёмка металла и согласование цены ---------- */
const N1C=[['00-002214','Арматура А500С Ø16 11,7 м','арматура','16','А500С','ГОСТ 34028'],['00-002215','Арматура А500С Ø16 6 м','арматура','16','А500С','ГОСТ 34028'],['00-003108','Труба профильная 80×80×4 6 м','труба профильная','80×80×4','Ст3','ГОСТ 30245'],['00-003109','Труба профильная 80×80×3 6 м','труба профильная','80×80×3','Ст3','ГОСТ 30245'],['00-004020','Лист г/к 4 мм 1,5×6 Ст3сп','лист г/к','4','Ст3сп','ГОСТ 19903']];
const calcW=r=>Math.round(r.packs*r.pcs*r.len*r.kgm);
SC.accept=()=>said2('7.I','Оприходование материала с ручным вводом фактического веса, сверкой с расчётным весом и подсказкой существующей номенклатурной карточки 1С.','Кладовщик вводит вес с весов — расхождение считается само. Система предлагает существующий код 1С, чтобы не плодить номенклатуру. Затем позиция уходит на согласование цены.')+
 `<div class="box"><h3>Приход · ${esc(S.recv[0].car)} <small>документы: ТТН № 5512, сертификаты</small></h3>${tbl(['№','Позиция','>Пачек × шт × м','>Расчётный вес, кг','Факт (весы), кг','>Расхождение','Код 1С',''],S.recv.map((r,j)=>{const cw=calcW(r);const d=r.fact==null?null:r.fact-cw;const p=d==null?null:Math.round(d/cw*1000)/10;const bad=p!=null&&Math.abs(p)>1.5;
  return `<tr><td class="num">${r.id}</td><td>${esc(r.it)}</td><td class="r num">${r.packs} × ${r.pcs} × ${String(r.len).replace('.',',')}</td><td class="r num">${fmt(cw)}</td><td><input class="inp qty" style="width:90px" value="${r.fact==null?'':r.fact}" placeholder="кг" onchange="wSet(${j},this.value)" ${r.done?'disabled':''}></td><td class="r num">${d==null?'—':`<b style="color:${bad?'var(--bad)':'var(--ok)'}">${d>0?'+':''}${fmt(d)} кг · ${p}%</b>`}</td><td>${r.code?tag(r.code,'ok'):`<button class="bt s o" onclick="codeM(${j})">Подобрать</button>`}</td><td>${r.done?tag('оприходовано','ok'):`<button class="bt s a" onclick="post(${j})">Оприходовать</button>`}</td></tr>`}))}<p class="note">Расчётный вес = пачки × штук × длина × теоретическая масса метра. Отклонение больше ±1,5% подсвечивается и попадает в отчёт по складским расхождениям.</p></div>`;
function wSet(j,v){if(RO()){build();return}S.recv[j].fact=v===''?null:Math.round(+String(v).replace(/\s/g,'').replace(',','.'));sv();build()}
function codeM(j){const r=S.recv[j];const key=r.it.toLowerCase();const m=N1C.map(n=>{let s=0;if(key.includes(n[2]))s+=40;if(key.includes(n[3].replace('×','×')))s+=35;if(key.includes(n[4].toLowerCase()))s+=10;if(key.includes(n[1].split(' ').slice(-2)[0].toLowerCase()))s+=10;return [n,s]}).filter(x=>x[1]>=40).sort((a,b)=>b[1]-a[1]);
 openM('Подсказка кода 1С · '+esc(r.it),'Сравниваем сортамент, размер, марку стали, длину и ГОСТ с номенклатурой 1С.',tbl(['Код','Карточка 1С','Совпадение',''],m.map(([n,s])=>`<tr><td class="mono">${n[0]}</td><td>${esc(n[1])}<br><small>${esc(n[4])} · ${esc(n[5])}</small></td><td>${tag(Math.min(99,s+(r.it.includes(n[1].split(' ').pop())?14:0))+'%',s>=85?'ok':'warn')}</td><td><button class="bt s a" onclick="codeSet(${j},'${n[0]}')">Привязать</button></td></tr>`))+`<div class="btns"><button class="bt o" onclick="codeSet(${j},'новая карточка')">Создать новую карточку (только если аналога нет)</button></div>`)}
function codeSet(j,c){if(RO())return;S.recv[j].code=c;logA('приход привязан к коду 1С '+c,S.recv[j].it);sv();closeM();build();toast(c==='новая карточка'?'Новая карточка уйдёт в 1С после проверки РОП.':'Приход привязан к существующей карточке — дубля номенклатуры не будет.')}
function post(j){if(RO())return;const r=S.recv[j];if(r.fact==null){toast('Сначала введите фактический вес с весов.');return}if(!r.code){toast('Сначала привяжите позицию к коду 1С.');return}r.done=1;const cw=calcW(r);S.priceq.unshift({it:r.it+' (приход '+r.id+')',cost:Math.round(395000+Math.random()*40000),cur:0,mkt:0,prop:0,st:'ждёт цены'});logA('оприходовано: факт '+fmt(r.fact)+' кг / расчёт '+fmt(cw)+' кг',r.it);sv();build();toast('Оприходовано и передано в 1С. Позиция ушла на согласование отпускной цены директору / РОП.')}
SC.priceok=()=>{const MIN=0.08;return said2('7.I','После фиксации прихода позиция автоматически передаётся на согласование и фиксацию отпускной цены директору/заму или РОП.','Видны себестоимость, наша и рыночная цена и порог минимальной маржи. Цену фиксирует только уполномоченный — система сама цены не меняет.')+
 `<div class="box"><h3>Ждут согласования цены</h3>${tbl(['Позиция','>Себестоимость, ₸/т','>Текущая','>Рынок (мин.)','Предложить, ₸/т','>Маржа',''],S.priceq.map((q,j)=>{const pr=q.prop||Math.round((q.mkt||q.cost*1.12)/1000)*1000;const mg=(pr-q.cost)/pr;return `<tr><td>${esc(q.it)}</td><td class="r num">${fmt(q.cost)}</td><td class="r num">${q.cur?fmt(q.cur):'—'}</td><td class="r num">${q.mkt?fmt(q.mkt):'—'}</td><td><input class="inp qty" style="width:100px" value="${pr}" onchange="pq(${j},this.value)" ${q.st!=='ждёт цены'?'disabled':''}></td><td class="r num"><b style="color:${mg<MIN?'var(--bad)':'var(--ok)'}">${Math.round(mg*1000)/10}%</b></td><td>${q.st==='ждёт цены'?`<button class="bt s a" onclick="pfix(${j})">Зафиксировать</button>`:tag(q.st,'ok')}</td></tr>`}))}<p class="note">Порог минимальной маржи — 8% (настройка директора). Ниже порога зафиксировать может только директор.</p></div>`};
function pq(j,v){S.priceq[j].prop=+String(v).replace(/\s/g,'')||0;sv();build()}
function pfix(j){if(RO())return;if(!isBoss()){toast('Фиксировать цену может директор / зам или РОП.');return}const q=S.priceq[j];const pr=q.prop||Math.round((q.mkt||q.cost*1.12)/1000)*1000;if((pr-q.cost)/pr<0.08&&role!=='Директор отдела продаж'){toast('Маржа ниже порога 8% — фиксирует только директор.');return}q.prop=pr;q.st='зафиксировано '+fmt(pr)+' ₸/т';logA('цена зафиксирована '+fmt(pr)+' ₸/т',q.it);sv();build();toast('Цена зафиксирована и уйдёт в 1С при следующем обмене.')}

/* ---------- 7.J Цены конкурентов ---------- */
SC.compet=()=>{const MIN=0.08;return said2('7.J','Еженедельная загрузка прайсов конкурентов в разных форматах с подсветкой позиций, где цена компании выше рыночной, с себестоимостью и порогом минимальной маржи.','Загрузили прайс — позиции сопоставлены с нашей номенклатурой. Красное — мы дороже рынка; серое — рынок ниже нашей минимальной маржи, в убыток не продаём.')+
 `<div class="g31"><div class="box"><h3>Сравнение цен, ₸/т <small>неделя 15–21.12</small></h3>${tbl(['Позиция','>Наша','>Рынок мин.','У кого','>Себест.','>Наша маржа','Вывод'],S.comp.map(r=>{const hi=r[1]>r[2];const floor=Math.round(r[4]/(1-MIN));const below=r[2]<floor;return `<tr style="${hi?'background:#fbeeec':''}"><td>${esc(r[0])}</td><td class="r num">${fmt(r[1])}</td><td class="r num">${fmt(r[2])}</td><td>${esc(r[3])}</td><td class="r num">${fmt(r[4])}</td><td class="r num">${Math.round((r[1]-r[4])/r[1]*1000)/10}%</td><td>${hi?(below?tag('дороже рынка, но ниже нельзя: порог '+fmt(floor),'warn'):tag('дороже на '+fmt(r[1]-r[2])+' — на согласование','bad')):tag('в рынке','ok')}</td></tr>`}))}</div>
 <div class="box"><h3>Загруженные прайсы</h3>${S.compFiles.map(f=>`<div class="kv"><span>${esc(f[0])}</span><b>${esc(f[1])} · ${dd(f[2])}</b></div>`).join('')}<div class="btns">${['Excel','PDF','фото / скан','ссылка на сайт'].map(t=>`<button class="bt s o" onclick="compUp('${t}')">+ ${t}</button>`).join('')}</div><p class="note">Распознавание прайса из PDF и фото — ИИ; сопоставление по сортаменту, размеру и марке. Спорные позиции — на ручную проверку.</p></div></div>`};
function compUp(t){if(RO())return;if(!isBoss()){toast('Загрузка и просмотр прайсов конкурентов — директор и РОП.');return}S.compFiles.unshift(['Новый поставщик',t,TODAY]);S.comp.forEach(r=>{r[2]=Math.round(r[2]*(0.99+Math.random()*0.02)/1000)*1000});logA('загружен прайс конкурента ('+t+')','мониторинг цен');sv();build();toast('Прайс распознан: 46 позиций сопоставлено, 3 — на ручную проверку. Подсветка обновлена.')}

/* ---------- 7.K Межфилиальная логистика ---------- */
SC.branch=()=>said2('7.K','Автоматическое формирование заказов на доставку на склады филиалов и автоматическая привязка материалов к складам.','Минимальные остатки филиалов проверяются ежедневно — заказ на перемещение формируется сам, логист подтверждает и ставит машину.')+
 `<div class="box"><h3>Перемещения и поставки</h3>${tbl(['№','Откуда → куда','Что','Основание','Тип','Статус',''],S.br.map((b,j)=>`<tr><td class="num">${b.id}</td><td>${esc(b.from)} → <b>${esc(b.to)}</b></td><td>${esc(b.what)}</td><td><small>${esc(b.why)}</small></td><td>${tag(b.kind)}</td><td>${tag(b.st,b.st==='принято'?'ok':b.st==='предложен'?'warn':'')}</td><td>${b.st==='предложен'?`<button class="bt s a" onclick="brNx(${j})">Подтвердить</button>`:b.st==='в пути'?`<button class="bt s o" onclick="brNx(${j})">Принято на складе</button>`:''}</td></tr>`))}</div>
 <div class="g2"><div class="box"><h3>Минимальные остатки филиалов</h3>${tbl(['Филиал','Позиция','>Минимум, т','>Сейчас, т',''],S.minrules.map(r=>`<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td class="r num">${r[2]}</td><td class="r num">${r[3]}</td><td>${r[3]<r[2]?tag('ниже минимума','bad'):tag('норма','ok')}</td></tr>`))}<div class="btns"><button class="bt o" onclick="brAuto()">Проверить остатки и сформировать заказы</button></div></div>
 <div class="box"><h3>Основные средства</h3><p>Перевод ОС между филиалами (погрузчики, весы, станки) — с инвентарным номером, актом и отметкой «принято».</p><div class="kv"><span>ОС в пути</span><b>${S.br.filter(b=>b.kind==='ОС'&&b.st!=='принято').length}</b></div></div></div>`;
function brNx(j){if(RO())return;const b=S.br[j];b.st=b.st==='предложен'?'в пути':'принято';logA('перемещение '+b.id+' → '+b.st,b.to);sv();build();toast(b.st==='в пути'?'Заказ подтверждён, машина назначена, кладовщик получил задание на сборку.':'Принято на складе филиала — остатки в 1С обновятся при обмене.')}
function brAuto(){if(RO())return;const low=S.minrules.filter(r=>r[3]<r[2]);low.forEach(r=>{if(!S.br.some(b=>b.st==='предложен'&&b.what.includes(r[1])))S.br.unshift({id:'М-'+(++S.seq),from:'Уральск',to:r[0],what:r[1]+' — '+fmt2(Math.round((r[2]*1.5-r[3])*10)/10)+' т',why:'автозаказ: остаток '+r[3]+' т ниже минимума '+r[2]+' т',st:'предложен',kind:'материал'})});logA('автозаказы на филиалы: '+low.length,'логистика');sv();build();toast('Проверено. Ниже минимума: '+low.length+' позиции — заказы сформированы, ждут подтверждения логиста.')}

/* ---------- 7.L Очередь профилирования ---------- */
SC.prof=()=>{const Q=S.prof.filter(p=>p.st==='очередь');const groups={};Q.forEach(p=>{const k=p.pr+' · '+p.sh;(groups[k]=groups[k]||[]).push(p)});
 return said2('7.L','Предлагает объединять однотипные позиции в общую партию для минимизации переналадок, не допуская срока поставки больше 2–3 рабочих дней.','Система предлагает очередь, начальник цеха подтверждает. Без подтверждения в производство ничего не уходит.')+
 strip([['Заказов в очереди',Q.length,''],['Переналадок без группировки',Q.length,'каждый заказ отдельно'],['С группировкой',Object.keys(groups).length,'экономия '+(Q.length-Object.keys(groups).length)],['Риск срока',Q.filter(p=>dif(addW(p.d,3),TODAY)<1).length,'срок ≤ 3 раб. дня']])+
 `<div class="box"><h3>Рекомендованная очередь на линию профилирования</h3>${Object.entries(groups).sort((a,b)=>a[1].reduce((m,p)=>p.d<m?p.d:m,'9')<b[1].reduce((m,p)=>p.d<m?p.d:m,'9')?-1:1).map(([k,arr],n)=>{const dl=arr.map(p=>addW(p.d,3)).sort()[0];const m2=arr.reduce((a,p)=>a+p.m2,0);return `<div class="dl" style="margin-bottom:8px"><b>Партия ${n+1}: ${esc(k)}</b> · ${fmt(m2)} м² · ${arr.length} заказ(а) ${tag('крайний срок отгрузки '+dd(dl),dif(dl,TODAY)<=1?'warn':'ok')}<br><small>${arr.map(p=>esc(p.id+' '+p.c+' — '+p.m2+' м²')).join(' · ')}</small><div class="btns" style="margin-top:6px"><button class="bt s a" onclick="profGo('${esc(k)}')">Подтвердить партию в работу</button></div></div>`}).join('')||'<p class="note">Очередь пуста.</p>'}</div>
 <div class="box"><h3>Цех · статусы</h3>${tbl(['№','Клиент','Профиль · лист','>м²','Заказ','Отгрузка до','Статус',''],S.prof.map((p,j)=>`<tr><td class="num">${p.id}</td><td>${esc(p.c)}</td><td>${esc(p.pr+' · '+p.sh)}</td><td class="r num">${fmt(p.m2)}</td><td>${dd(p.d)}</td><td>${dd(addW(p.d,3))}</td><td>${tag(p.st,p.st==='готово'?'ok':p.st==='в работе'?'warn':'')}</td><td>${p.st==='в работе'?`<button class="bt s o" onclick="profDone(${j})">Готово</button>`:''}</td></tr>`))}</div>`};
function profGo(k){if(RO())return;if(!['Начальник цеха','Директор отдела продаж'].includes(role)){toast('Запускает партию в производство начальник цеха — переключите роль.');return}let n=0;S.prof.forEach(p=>{if(p.st==='очередь'&&(p.pr+' · '+p.sh)===k){p.st='в работе';n++}});logA('партия в работу: '+k+' ('+n+' заказа)','цех профилирования');sv();build();toast('Партия «'+esc(k)+'» в работе: '+n+' заказа, одна переналадка вместо '+n+'.')}
function profDone(j){if(RO())return;S.prof[j].st='готово';logA('заказ профилирования готов',S.prof[j].id);sv();build();toast('Готово — менеджер и клиент видят статус, логист получил заявку на доставку.')}

/* ---------- 7.M Аналитика РОП ---------- */
SC.rop=()=>{const D6=S.deals;const W=[.1,.3,.6,.85,.95,1];const pot=D6.reduce((a,d)=>a+d.sum*W[d.s],0);const big=D6.filter(d=>d.sum>=5000000&&d.s<4);
 const A=[['Айжан',212,31,9,0.29,48.6,96],['Тимур',168,22,6,0.27,38.1,71],['Асель',190,34,7,0.21,46.9,88],['Руслан',121,14,5,0.36,31.2,58],['Данияр',96,11,14,0.4,22.4,92],['Ольга',175,26,8,0.31,41.0,90],['Мадина (обзвон)',412,0,0,0,0,94]];
 const lr={};S.lost.forEach(l=>{lr[l[2]]=(lr[l[2]]||0)+l[3]});const lt=Object.values(lr).reduce((a,b)=>a+b,0);
 return said2('7.M','Подсветка крупных и перспективных заявок, разбор причин проигранных и факторов успешных сделок, мониторинг нагрузки и показателей сотрудников.','Всё считается из первички — звонков, касаний, сделок и данных 1С. Ручного сведения отчётов нет.')+
 strip([['Потенциал воронки',tg(pot),'взвешено по этапам'],['Крупных сделок в работе',big.length,'от 5 млн ₸'],['Проиграно за месяц',tg(lt),S.lost.length+' сделок'],['Выполнение плана касаний','86%','цель — 100%']])+
 `<div class="box"><h3>Крупные сделки <small>видит руководство сразу</small></h3>${tbl(['Сделка','Менеджер','Этап','>Сумма','Рекомендация ИИ'],big.map(d=>`<tr><td><b>${esc(d.c)}</b></td><td>${esc(d.m)}</td><td>${STG6[d.s]}</td><td class="r num">${tg(d.sum)}</td><td><small>${d.s===0?'Выезд с замерщиком и КП в течение 2 дней — объект на стадии котлована':d.s===1?'Предложить фиксацию цены до марта с предоплатой 30%':'Напомнить об обещанной скидке и закрыть оплату до пятницы'}</small></td></tr>`))}</div>
 <div class="g2"><div class="box"><h3>Почему проигрываем</h3>${Object.entries(lr).sort((a,b)=>b[1]-a[1]).map(([r,s])=>`<div class="kv"><span>${esc(r)}</span><b style="flex:0 0 45%">${bar(pct(s,lt))}</b><b class="mono">${tg(s)}</b></div>`).join('')}</div>
 <div class="box"><h3>Что работает в выигранных</h3><div class="fact">Первый звонок по объекту в день выезда — конверсия в оплату 41% против 17%</div><div class="fact">КП в течение 24 часов — средний чек выше на 23%</div><div class="fact">Подтверждённая договорённость в счёте — меньше «передумали» на этапе оплаты</div></div></div>
 <div class="box"><h3>Активность и нагрузка команды, декабрь</h3>${tbl(['Сотрудник','>Звонков','>КП','>Счетов','>Конверсия','>Выручка, млн ₸','>План касаний','Сигнал'],A.map(r=>`<tr><td>${esc(r[0])}</td><td class="r num">${r[1]}</td><td class="r num">${r[2]}</td><td class="r num">${r[3]}</td><td class="r num">${r[4]?Math.round(r[4]*100)+'%':'—'}</td><td class="r num">${r[5]?fmt2(r[5]):'—'}</td><td class="r num">${r[6]}%</td><td>${r[6]<75?tag('просадка касаний','bad'):r[1]>380?tag('высокая нагрузка','warn'):tag('норма','ok')}</td></tr>`))}<p class="note">У менеджера обзвона — свой план KPI: дозвоны, квалифицированные и переданные горячие заявки.</p></div>`};

/* ---------- 8 Аудит и безопасность ---------- */
SC.audit=()=>said2('8','Автоматическое логирование всех действий; физическое удаление карточек запрещено; выгрузка базы — только директору с фиксацией в журнале.','Журнал нельзя изменить. Удаление — только «мягкое», в архив. Попытки выгрузки и изменений без прав тоже записываются.')+
 `<div class="g31"><div class="box"><h3>Журнал аудита <small>${S.audit.length} записей · только добавление</small></h3>${tbl(['Когда','Кто','Действие','Объект'],S.audit.slice(0,30).map(a=>`<tr><td class="mono">${esc(a[0])}</td><td>${esc(a[1])}</td><td>${esc(a[2])}</td><td>${esc(a[3])}</td></tr>`))}</div>
 <div><div class="box"><h3>Выгрузка базы</h3><p>CSV, Excel, JSON, SQL — без «вендор-лока».</p><div class="btns">${['CSV','Excel','JSON','SQL'].map(f=>`<button class="bt s o" onclick="expo('${f}')">${f}</button>`).join('')}</div><p class="note">Разрешено только директору / заму. Менеджерам, замерщикам, обзвону и ревизорам — запрещено.</p></div>
 <div class="box"><h3>Архив (мягкое удаление)</h3>${S.trash.map((t,j)=>`<div class="kv"><span>${esc(t[0])}<br><small class="note">${esc(t[1])} · ${dd(t[2])}</small></span><b><button class="bt s o" onclick="restore(${j})">Восстановить</button></b></div>`).join('')||'<p class="note">Пусто.</p>'}</div>
 <div class="box"><h3>Резервные копии</h3><div class="kv"><span>CRM + записи звонков</span><b>ежедневно 03:00</b></div><div class="kv"><span>Последняя копия</span><b>${dd(TODAY)} 03:00 · ок</b></div><div class="kv"><span>Хранение</span><b>30 дней · сервер в РК</b></div></div></div></div>`;
function expo(f){if(RO())return;if(role!=='Директор отдела продаж'){logA('попытка выгрузки базы ('+f+') — запрещено','безопасность');sv();build();toast('Выгрузка базы запрещена для этой роли. Попытка записана в журнал безопасности.');return}logA('выгрузка базы клиентов ('+f+'): 1 790 записей','безопасность');sv();build();toast('Файл '+f+' сформирован. Выгрузка зафиксирована в журнале.')}
function restore(j){if(RO())return;if(!isBoss()){toast('Восстанавливает РОП или директор.');return}const t=S.trash.splice(j,1)[0];logA('восстановлено из архива',t[0]);sv();build();toast('Карточка восстановлена со всей историей.')}

/* ---------- 5, 9, 10 Архитектура и обмен с 1С ---------- */
SC.arch=()=>said2('5, 8, 10','Серверная 1С является мастер-системой по номенклатуре, ценам, остаткам, договорам, скидкам, статусам, счетам и реализациям. Точечный двусторонний обмен.','Предлагаем вариант 4 из ТЗ — гибрид: свой портал продаж + серверная 1С + ИИ-модуль; Битрикс24 остаётся для внутренних чатов.')+
 `<div class="g2"><div class="box"><h3>Из 1С в портал <small>основной поток</small></h3>${tbl(['Данные','Частота'],[['Номенклатура, цены','каждые 15 мин и по кнопке'],['Остатки и резервы','каждые 5 мин'],['Договоры, скидки, условия','каждые 15 мин'],['Стоп-статусы (должник, ЧС, закрыт)','каждые 15 мин'],['Оплаты и отгрузки','каждые 5 мин']].map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`))}</div>
 <div class="box"><h3>Из портала в 1С <small>точечно</small></h3>${tbl(['Данные','Когда'],[['Новые контрагенты (проверенные по БИН)','при создании'],['Счёт покупателю + резерв','по кнопке «Счёт»'],['Заказ покупателя','по кнопке'],['Резюме договорённости от ИИ (1–2 строки)','комментарием к документу'],['Оприходование, коды номенклатуры','после проверки']].map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`))}<div class="fact"><small>пример комментария в 1С</small>«Обещана скидка 3% при оплате до пятницы» · Айжан · 16.12</div></div></div>
 <div class="g3"><div class="box"><h3>Хранение в РК</h3><p>Портал, база клиентов, переписки и записи звонков — на сервере в Казахстане (облако в РК) или на вашем сервере (On-Premise).</p><p class="note">Во внешний ИИ — только обезличенный текст.</p></div>
 <div class="box"><h3>Бинотел и Wazzup</h3><p>Звонки, записи и чаты подтягиваются в ленту клиента по номеру телефона. Битрикс24 — чаты и лиды сайта: лиды уходят в портал.</p></div>
 <div class="box"><h3>Миграция</h3><div class="kv"><span>Клиенты (таблицы + архив 1С)</span><b>≈ 2 000</b></div><div class="kv"><span>Строящиеся объекты</span><b>≈ 100</b></div><div class="kv"><span>История касаний</span><b>с нормализацией</b></div><p class="note">Телефоны и БИН нормализуются, дубли объединяются до запуска.</p></div></div>
 <div class="box"><h3>Пилот</h3><p>Этап 1 (MVP) → пилотная эксплуатация 60 календарных дней → утверждаем целевые KPI по конверсии и скорости реакции.</p></div>`;

/* ---------- Соответствие ТЗ ---------- */
const TZM=[
 ['1.1','Единое окно менеджера: счёт в 1С, остатки и цены, мессенджеры и звонки','M','ws','в демо'],
 ['1.1','Учётные статусы, особые условия, персональные скидки в карточке','M','card','в демо'],
 ['1.1','Персональный ИИ-ассистент: договорённости, напоминания, контекст','M','aiplus','в демо'],
 ['3, 4','Дисциплина касаний: ответственный и дата следующего контакта у 100% клиентов','M','myday','в демо'],
 ['7.A','Карточка компании: ОПФ, БИН строкой, статус, ЛПР, сортамент, приоритет 1–5, объём, источник, ID 1С','M','card','в демо'],
 ['7.A','Импорт из Excel/Google и синхронизация контрагентов с 1С','M','dedup','в демо'],
 ['7.A','Дедупликация по БИН, телефону, названию; слияние без потери истории','M','dedup','в демо'],
 ['7.A','Фильтры и «Мой день»','M','myday','в демо'],
 ['7.B','Фиксация касаний и автообновление «даты последнего контакта»','M','card','в демо'],
 ['7.B','Звонки Бинотел и WhatsApp (Wazzup) в ленте по номеру','M','com','в демо (симуляция; подключение — этап 1)'],
 ['7.B','Неизменяемый журнал аудита','M','audit','в демо'],
 ['7.C','Нет закрытия без следующего шага (с исключениями)','M','card','в демо'],
 ['7.C','Списки «На сегодня», «Просроченные», «Без следующего шага»','M','myday','в демо'],
 ['7.C','Уведомления и эскалация РОП','M','myday','в демо'],
 ['7.C','Триггеры «не покупал N дней» по циклу закупок','S','myday','в демо'],
 ['7.D','Передача горячей заявки от обзвона/замерщика','M','hot','в демо'],
 ['7.D','Контроль: принять день в день, итог ≤ 3 раб. дней','M','hot','в демо'],
 ['7.D','Отчёт РОП по скорости реакции и конверсии','M','hot','в демо'],
 ['7.E','Воронка из 6 этапов до повторной продажи','M','deal','в демо'],
 ['7.E','Обязательная причина отказа из справочника','M','deal','в демо'],
 ['7.E','Статусы счетов, оплат, отгрузок из 1С в сделке','M','deal','в демо'],
 ['7.F','Мобильный ввод объекта: застройщик, тип, адрес, гео, фото, контакт, запрос, статус','M','objnew','в демо'],
 ['7.F','Маршрутизация менеджеру застройщика / через РОП + сделка','M','objnew','в демо'],
 ['7.F','Цветовой контроль первого звонка (1 / 3 дня)','M','objmap','в демо'],
 ['7.F','Карта объектов с фильтрами','M','objmap','в демо (схема; 2ГИС / Яндекс / Google — этап 1)'],
 ['7.F','Отчёт по замерщикам и окупаемость','M','objrep','в демо'],
 ['7.G','Счёт из портала → «Счёт покупателю» в 1С + резерв','M','invoice','в демо'],
 ['7.G','Остатки и цены из 1С в реальном времени','M','stock','в демо'],
 ['7.G','Панель условий клиента из 1С','M','card','в демо'],
 ['7.G','Двусторонний обмен по схеме раздела 5','M','arch','в демо (схема); реализация — пакет 1С'],
 ['7.H','Транскрибация и саммари звонков и переписок','M','callsum','в демо'],
 ['7.H','Контроль устных договорённостей + напоминание в счёте','M','aiplus','в демо'],
 ['7.H','Умные напоминания с контекстом','M','aiplus','в демо'],
 ['7.H','Значимые даты','S','aiplus','в демо'],
 ['7.H','Сводка «Что нужно знать о клиенте» при передаче','S','aiplus','в демо'],
 ['7.H','Следующее лучшее действие','S','aiplus','в демо'],
 ['7.H','«Человек в контуре»: ИИ только предлагает','M','aiplus','в демо'],
 ['7.I','Расчётный и фактический вес, расхождение кг и %','S','accept','в демо'],
 ['7.I','Подсказка существующего кода 1С','S','accept','в демо'],
 ['7.I','Согласование цены после оприходования','S','priceok','в демо'],
 ['7.J','Загрузка прайсов конкурентов (Excel, PDF, фото, ссылки)','S','compet','в демо (распознавание — на этапе разработки)'],
 ['7.J','Подсветка завышенных цен с себестоимостью и мин. маржой','S','compet','в демо'],
 ['7.K','Городская логистика: рейсы, тоннаж, машины, адрес и телефон получателя','S','delivery','в демо'],
 ['7.K','Межфилиальная и закупочная логистика, автозаказы, ОС','S','branch','в демо'],
 ['7.L','Группировка заказов профилирования в партии','C','prof','в демо'],
 ['7.L','Ограничение срока 2–3 рабочих дня','C','prof','в демо'],
 ['7.L','Рабочее место начальника цеха','C','prof','в демо'],
 ['7.M','Подсветка крупных сделок и рекомендации','M','rop','в демо'],
 ['7.M','Потенциал воронки, причины проигрышей, факторы успеха','M','rop','в демо'],
 ['7.M','Сводные дашборды активности','M','rop','в демо'],
 ['7.M','Индикаторы нагрузки и просадок','S','rop','в демо'],
 ['6','Ролевая модель: 10 ролей, включая «только чтение»','M','rights','в демо'],
 ['8','Запрет массовой выгрузки, журнал безопасности, мягкое удаление','M','audit','в демо'],
 ['8','Хранение в РК, обезличка для ИИ','M','arch','в демо (описание); реализация — этап 1'],
 ['8','Ежедневные резервные копии','M','audit','на этапе разработки'],
 ['9','Мобильная версия для замерщиков и руководства','M','objnew','в демо'],
 ['9','Полная выгрузка данных (CSV/Excel/JSON/SQL)','M','audit','в демо'],
 ['9','Миграция ≈ 2 000 клиентов и ≈ 100 объектов','M','arch','на этапе разработки'],
 ['4, 11','Пилот 60 дней после этапа 1','M','arch','в плане работ']
];
SC.tz=()=>{const inD=TZM.filter(r=>r[4].startsWith('в демо')).length;return said2('ТЗ','Документ описывает целевые бизнес-процессы и функциональные требования…','Каждый пункт вашего ТЗ — где он в демо. Нажмите на экран, чтобы открыть.')+
 strip([['Пунктов ТЗ',TZM.length,'разделы 1–12'],['Показано в демо',inD,pct(inD,TZM.length)+'%'],['На этапе разработки',TZM.length-inD,'интеграции, миграция, бэкап'],['Must для MVP',TZM.filter(r=>r[2]==='M').length,'этап 1']])+
 `<div class="box">${tbl(['Раздел','Требование','Приоритет','Где в демо','Статус'],TZM.map(r=>`<tr><td class="mono">${r[0]}</td><td>${esc(r[1])}</td><td>${tag(r[2]==='M'?'Must':r[2]==='S'?'Should':'Could',r[2]==='M'?'warn':'')}</td><td><a style="cursor:pointer;text-decoration:underline" onclick="tzGo('${r[3]}')">${esc(SUBN[r[3]]||r[3])}</a></td><td>${tag(r[4],r[4].startsWith('в демо')?'ok':'')}</td></tr>`))}<div class="btns"><button class="bt o" onclick="tzReset()">Сбросить данные демо</button></div><p class="note">«В демо» — экран можно открыть и прокликать; интеграции Бинотел, Wazzup, карт и 1С показаны на симуляции и подключаются на этапе 1.</p></div>`};
function tzGo(k){if(!allowed(k)){const r=Object.keys(ROLES).find(x=>ROLES[x].s.indexOf(k)>=0&&!ROLES[x].ro);if(r){switchRole(r)}}go(k)}

/* роли и права — расширенная таблица из ТЗ (раздел 6) */
SC.rights=()=>`<div class="box"><h3>Роли и права <small>по разделу 6 ТЗ</small></h3>${tbl(['Роль','Кто','Что может','Удаление','Выгрузка базы'],Object.entries(ROLES).map(([k,v])=>`<tr><td><b>${esc(k)}</b></td><td>${esc(v.n)}</td><td>${esc(v.note)}</td><td>${k==='Директор отдела продаж'||k==='РОП'?tag('мягкое (архив)','warn'):tag('нет','')}</td><td>${k==='Директор отдела продаж'?tag('да, с журналом','ok'):tag('нет','')}</td></tr>`))}<p class="note">Кладовщик-логист видит только адрес доставки, состав груза и телефон получателя — без клиентской базы и финансовых условий. Лицензий нет: пользователей сколько угодно (в ТЗ — 15–20).</p></div>`;

/* сценарий ▶ — дополненный по ТЗ */
TOUR.length=0;TOUR.push(['tz','1 · Соответствие ТЗ: каждый пункт — где он в демо.'],['card','2 · Карточка: условия из 1С, стоп-статусы, касание без следующего шага не сохранить.'],['myday','3 · Мой день: сегодня, просрочки, без шага, эскалация РОП.'],['hot','4 · Горячие заявки: принять сегодня, итог за 3 дня.'],['objnew','5 · Замерщик вносит стройку с телефона — она уходит менеджеру.'],['objmap','6 · Карта объектов и контроль первого звонка.'],['deal','7 · Воронка до повторной продажи, причина отказа обязательна.'],['aiplus','8 · ИИ: устные договорённости и напоминания, обезличка.'],['invoice','9 · Счёт в 1С с напоминанием о договорённости.'],['accept','10 · Приёмка металла: весы, расхождение, код 1С.'],['compet','11 · Цены конкурентов против нашей маржи.'],['prof','12 · Очередь профилирования: партии и срок 2–3 дня.'],['rop','13 · Аналитика РОП: крупные сделки, потери, нагрузка.'],['audit','14 · Аудит, запрет выгрузки, мягкое удаление.']);

/* цифры на экране входа */
(function(){const g=document.querySelector('.gstat');if(g)g.innerHTML=`<div><small>экранов</small><b>${ALL.length}</b></div><div><small>ролей</small><b>${Object.keys(ROLES).length}</b></div><div><small>пунктов ТЗ</small><b>${TZM.length}</b></div><div><small>подписка</small><b>0 ₸</b></div>`})();

/* стоимость: единый график 10 / 45 / 45 на всю сумму */
const _launch=SC.launch;SC.launch=()=>_launch()+`<div class="box"><h3>График оплаты <small>единый на всю сумму 3 700 000 ₸, включая обмен с 1С и ИИ</small></h3>${tbl(['Платёж','Когда','>Доля','>Сумма'],[['Предоплата','при подписании договора','10%','370 000 ₸'],['Второй платёж','после выкатки базы на сервер','45%','1 665 000 ₸'],['Третий платёж','после сдачи (акт приёмки)','45%','1 665 000 ₸']].map(r=>`<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td class="r num">${r[2]}</td><td class="r num">${r[3]}</td></tr>`))}</div>`;
