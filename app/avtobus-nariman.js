// Магистраль — демо для склада запчастей на автобусы (Нариман, Астана). Компания, клиенты, люди и цифры вымышленные.
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const fmt=n=>new Intl.NumberFormat('ru-RU').format(Math.round(n));
const tg=n=>fmt(n)+' ₸';
const mln=n=>(n/1e6).toLocaleString('ru-RU',{maximumFractionDigits:1})+' млн';
const pct=(a,b)=>b?Math.round(a/b*100):0;
const bar=(w,c)=>`<div class="bar ${c||''}"><i style="width:${Math.max(2,Math.min(100,w))}%"></i></div>`;
const said=(q,a)=>`<div class="said"><b>НАРИМАН, ВСТРЕЧА 04.12</b><i>«${q}»</i>${a?`<div class="sa">${a}</div>`:''}</div>`;
const tbl=(h,rows)=>`<div class="tw"><table class="t"><thead><tr>${h.map(x=>`<th${x[0]==='>'?' class="r"':''}>${x.replace(/^>/,'')}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
const strip=a=>`<div class="strip">${a.map(x=>`<div class="${x[3]||''}"><small>${x[0]}</small><b>${x[1]}</b>${x[2]?`<i>${x[2]}</i>`:''}</div>`).join('')}</div>`;
const hint=t=>`<div class="hint"><b>Как это работает:</b> ${t}</div>`;
const tag=(t,c)=>`<span class="tg ${c||''}">${t}</span>`;
const adr=a=>a?`<span class="addr">${a}</span>`:`<span class="addr no">нет адреса</span>`;

const SEC=[
 {k:'own',n:'Владельцу',sub:[['dash','Пульт владельца'],['reorder','Пора заказать'],['stale','Оборачиваемость и мёртвый сток']]},
 {k:'wh',n:'Склад',sub:[['map','Карта склада 2 400 м²'],['item','Карточка товара'],['income','Приход по ГТД'],['labels','Этикетки и штрихкоды'],['move','Перемещения Астана ↔ Актобе'],['inv','Инвентаризация по зонам'],['branch','Филиал Актобе']]},
 {k:'sale',n:'Продажи',sub:[['reqs','Заявки юрлиц'],['deal','Счёт → оплата → отгрузка'],['pos','Касса']]},
 {k:'web',n:'Интернет-магазин',sub:[['shop','Каталог для клиентов'],['cab','Кабинет юрлица']]},
 {k:'tsd',n:'Телефон кладовщика',sub:[['scan','Приёмка и размещение'],['pick','Сборка заказа'],['recount','Пересчёт зоны']]},
 {k:'sys',n:'Внедрение и 1С',sub:[['c1','Обмен с 1С'],['order','Наведение порядка'],['launch','Стоимость и запуск']]}
];
const SECOF={},SUBN={},ALL=[];SEC.forEach(s=>s.sub.forEach(x=>{SECOF[x[0]]=s.k;SUBN[x[0]]=x[1];ALL.push(x[0])}));
const ROLES={
 'Владелец':{av:'РК',n:'Руслан',note:'всё: деньги, остатки, заказы поставщикам, порядок на складе',s:ALL.slice()},
 'Менеджер по продажам':{av:'АС',n:'Айгерим',note:'заявки юрлиц, резерв, счёт в 1С, касса, магазин',s:['reqs','deal','pos','item','shop','cab','reorder','move','c1','map']},
 'Кладовщик':{av:'ДН',n:'Данияр',note:'телефон: приёмка, адреса, сборка по ячейкам, пересчёт',s:['scan','pick','recount','labels','map','item','income','move','inv','order']},
 'Филиал Актобе':{av:'СА',n:'Самат',note:'остатки филиала, заявка на перемещение, касса',s:['branch','move','item','pos','scan','pick']},
 'Клиент · юрлицо':{av:'ОЖ',n:'Олжас, снабженец ТОО «Сарыарқа Транзит»',note:'сайт: каталог, заказ, счёт, статусы',s:['shop','cab']}
};
let role='Владелец',cur='dash';
function allowed(k){return ROLES[role].s.indexOf(k)>=0}

/* ---------- номенклатура: срез из 5 000 позиций ----------
 [арт, наименование, бренд, OEM, применимость, ТН ВЭД, страна, ед, цена, себест, Астана, Актобе, мин, зона, ячейка, дней без продаж, продано за 90 дн] */
const IT=[
 ['MG-01120','Колодки тормозные задние, к-т на ось','Yutong','3502-00436','Yutong ZK6122H9, ZK6118','8708 30 910 9','Китай','к-т',38500,25600,14,4,10,'B','B-02-3-04',3,46],
 ['MG-01121','Колодки тормозные передние, к-т на ось','Yutong','3501-00375','Yutong ZK6122H9','8708 30 910 9','Китай','к-т',36800,24400,6,2,10,'B','B-02-3-05',2,52],
 ['MG-01188','Колодки тормозные дисковые','Knorr-Bremse','K004873','Higer KLQ6129, King Long XMQ6127','8708 30 910 9','Германия','к-т',61200,43800,9,0,6,'B','B-03-2-01',11,14],
 ['MG-02014','Подшипник ступицы задний','SKF','VKBA 5314','Yutong ZK6122, Higer KLQ6119','8482 20 000 9','Швеция','шт',42300,29500,4,1,8,'A','A-01-1-03',6,21],
 ['MG-02015','Подшипник ступицы передний','SKF','VKBA 5377','King Long XMQ6127, Golden Dragon XML6125','8482 20 000 9','Швеция','шт',39800,27900,11,2,8,'A','A-01-1-04',9,17],
 ['MG-02031','Сальник ступицы','Corteco','01033806B','Yutong ZK6122, МАЗ-103','4016 93 000 8','Германия','шт',6200,3900,38,10,20,'A','A-01-2-02',4,64],
 ['MG-03007','Пневмоподушка задняя','ContiTech','1D 28 C-3','Yutong ZK6122H9, Higer KLQ6129','4016 99 520 9','Германия','шт',95400,66800,6,1,6,'A','A-04-1-01',8,19],
 ['MG-03009','Пневмоподушка передняя','Firestone','W01-358-9781','King Long XMQ6127','4016 99 520 9','США','шт',88700,62100,2,0,4,'A','A-04-1-02',15,7],
 ['MG-03140','Амортизатор передний','Sachs','315 941','Yutong ZK6122, Golden Dragon XML6125','8708 80 350 9','Германия','шт',58600,40900,7,2,6,'A','A-05-2-03',12,12],
 ['MG-03222','Втулка стабилизатора','Lemförder','35 498 01','МАЗ-103, МАЗ-206','4016 99 520 9','Беларусь','шт',3800,2200,64,12,30,'A','A-06-3-08',5,88],
 ['MG-03305','Наконечник рулевой тяги','Febi','39 381','Yutong ZK6122, Higer KLQ6119','8708 94 350 9','Германия','шт',26200,17900,5,0,6,'A','A-06-1-02',19,9],
 ['MG-04001','Камера тормозная 24/30','Knorr-Bremse','BS 9480','Yutong ZK6122, King Long XMQ6127','8708 30 910 9','Германия','шт',68400,48100,3,0,6,'B','B-05-1-02',7,16],
 ['MG-04012','Кран ускорительный','Wabco','973 011 000 0','МАЗ-103, Higer KLQ6129','8481 20 900 9','Германия','шт',48200,33600,4,1,3,'B','B-05-2-04',41,4],
 ['MG-04020','Осушитель воздуха в сборе','Wabco','432 410 222 7','Yutong ZK6122H9','8421 39 200 9','Германия','шт',145000,103500,1,0,2,'B','',63,2],
 ['MG-04021','Картридж осушителя','Wabco','432 410 020 2','Yutong, Higer, King Long','8421 39 200 9','Германия','шт',22100,15200,16,4,12,'B','B-05-3-01',3,41],
 ['MG-04033','Диск тормозной','Brembo','09.B536.10','Higer KLQ6129, King Long XMQ6127','8708 30 910 9','Италия','шт',88300,62900,2,0,4,'B','',27,5],
 ['MG-04050','Шланг тормозной','Haldex','EF 2216','ПАЗ-3204, МАЗ-206','4009 42 000 9','Польша','шт',7500,4700,22,6,10,'B','',9,26],
 ['MG-04066','Датчик ABS','Wabco','441 032 808 0','Yutong ZK6122, Higer KLQ6119','9031 80 380 0','Германия','шт',18200,12400,9,2,8,'B','',14,15],
 ['MG-05003','Фильтр масляный','Fleetguard','LF9009','Cummins ISLe/ISDe · Yutong, Higer','8421 23 000 0','США','шт',9800,6400,46,14,40,'C','C-01-2-06',1,182],
 ['MG-05004','Фильтр топливный','Fleetguard','FS1006','Cummins ISLe · Yutong, King Long','8421 23 000 0','США','шт',11500,7600,31,8,30,'C','C-01-2-07',1,141],
 ['MG-05011','Фильтр воздушный','Mann-Filter','C 33 1460/2','Yutong ZK6122, Higer KLQ6129','8421 31 000 0','Германия','шт',24100,16800,12,2,14,'C','C-02-1-01',4,47],
 ['MG-05019','Фильтр салона','Mann-Filter','CU 4495','Golden Dragon XML6125','8421 39 200 9','Германия','шт',8000,5100,19,3,10,'C','',22,11],
 ['MG-05040','Ремень поликлиновый 8PK1795','Gates','8PK1795','Cummins ISLe · Yutong ZK6122','4010 33 000 0','Бельгия','шт',14300,9300,9,1,12,'C','',6,33],
 ['MG-05052','Помпа водяная','Cummins','C4934058','Cummins ISDe · Yutong, Higer','8413 30 800 8','Китай','шт',96200,68100,2,1,3,'C','',33,6],
 ['MG-05061','Корзина сцепления 430','Sachs','3482 083 118','Yutong ZK6122, King Long XMQ6127','8708 93 900 9','Германия','шт',212000,151000,3,0,2,'C','',57,3],
 ['MG-05062','Диск сцепления 430','Sachs','1878 004 832','Yutong ZK6122, King Long XMQ6127','8708 93 900 9','Германия','шт',126000,89800,4,1,2,'C','',57,3],
 ['MG-06002','Стартер 24V 7,8 кВт','Prestolite','MS3-501','Cummins ISLe · Yutong, Higer','8511 40 000 8','Китай','шт',286000,204000,2,0,2,'D','',38,3],
 ['MG-06005','Генератор 28V 150A','Prestolite','AVI160P2013','Yutong ZK6122H9','8511 50 000 8','Китай','шт',321000,229000,1,0,2,'D','',44,2],
 ['MG-06031','Лампа H7 24V 70W','Osram','64215','все модели','8539 21 980 8','Германия','шт',2400,1400,120,30,60,'D','',2,214],
 ['MG-06040','Щётка стеклоочистителя 1000 мм','Bosch','3 397 018 300','Yutong, Higer, King Long','8512 40 000 9','Бельгия','шт',6500,4100,26,6,16,'D','',7,39],
 ['MG-06052','Реле поворотов 24V','Hella','4DM 003 360-02','ПАЗ-3204, МАЗ-103','8536 49 000 0','Германия','шт',5200,3100,4,0,8,'D','',10,18],
 ['MG-06077','Компрессор кондиционера','Bitzer','4UFC','Yutong ZK6122H9, Higer KLQ6129','8414 30 810 9','Германия','шт',384000,276000,1,0,1,'D','',212,0],
 ['MG-07004','Стекло боковое сдвижное','Yutong','5403-01019','Yutong ZK6122H9','7007 21 200 9','Китай','шт',118000,82000,3,0,1,'E','',196,0],
 ['MG-07012','Зеркало наружное левое с подогревом','Higer','82V11-01010','Higer KLQ6129','7009 10 000 9','Китай','шт',34100,22900,5,1,2,'E','',121,1],
 ['MG-07020','Ручка двери водителя','King Long','61N01-02150','King Long XMQ6127','8302 30 000 9','Китай','шт',9200,5600,14,0,4,'E','',264,0],
 ['MG-07031','Фара головная левая','Golden Dragon','37V11-11010','Golden Dragon XML6125','8512 20 000 9','Китай','шт',76500,51800,2,0,2,'E','',187,1]
];
let ITEMS=IT.map((a,i)=>({i,art:a[0],n:a[1],br:a[2],oem:a[3],fit:a[4],tn:a[5],cn:a[6],u:a[7],p:a[8],c:a[9],qa:a[10],qk:a[11],mn:a[12],z:a[13],cell:a[14],d:a[15],s90:a[16],res:0}));
const ANALOG={0:['Remsa 2918.00 (Испания)','Sorl SL-3502 (Китай)'],2:['Textar 29174 (Германия)','Ferodo FCV1405 (Великобритания)'],3:['FAG 566834 (Германия)','Timken JRM 3939 (США)'],6:['Phoenix 1 D 28 C-3 (Нидерланды)','Sampa SP 554 (Турция)'],11:['Wabco 423 106 935 0 (Германия)','Sorl 3519-00065 (Китай)'],18:['Mann W 962/2 (Германия)','Donaldson P550425 (США)'],19:['Mann WK 1060/3 (Германия)','Donaldson P551000 (США)'],22:['Dayco 8PK1795 (Италия)','ContiTech 8PK1795 (Германия)']};

/* ---------- зоны склада: оцифровка ---------- */
let ZONES=[
 {z:'A',n:'Ходовая и подвеска',sku:1120,done:1120,cells:420,who:'Бекзат (стажёр)',wk:'неделя 1'},
 {z:'B',n:'Тормозная система и пневматика',sku:940,done:230,cells:360,who:'Бекзат (стажёр)',wk:'неделя 2'},
 {z:'C',n:'Двигатель, фильтры, сцепление',sku:1080,done:100,cells:400,who:'Данияр',wk:'неделя 2'},
 {z:'D',n:'Электрика и свет',sku:860,done:0,cells:300,who:'—',wk:'неделя 3'},
 {z:'E',n:'Кузов, стёкла, крупногабарит',sku:620,done:0,cells:120,who:'—',wk:'неделя 3'},
 {z:'N',n:'Новые приходы с 01.12 (сразу с адресом)',sku:380,done:380,cells:0,who:'все',wk:'с первого дня'}
];
const zdone=()=>ZONES.reduce((s,z)=>s+z.done,0),zsku=()=>ZONES.reduce((s,z)=>s+z.sku,0);

/* ---------- стеллажи на карте (60×40 м = 2 400 м²) ---------- */
let RACKS=[];
(function(){
 const add=(z,n,x0,y0,dx,dy,w,h)=>{for(let k=0;k<n;k++)RACKS.push({id:z+'-'+String(k+1).padStart(2,'0'),z,x:x0+dx*k,y:y0+dy*k,w,h})};
 add('A',6,40,40,0,40,150,22);add('B',5,230,40,0,40,130,22);add('C',5,400,40,0,40,130,22);
 add('D',5,40,280,60,0,22,90);add('E',3,360,280,46,0,36,90);
})();
function rackSt(r){const Z=ZONES.find(z=>z.z===r.z);const p=Z.done/Z.sku;const idx=parseInt(r.id.slice(2),10);const n=RACKS.filter(x=>x.z===r.z).length;return p>=1?'ok':(idx<=Math.round(p*n)?'ok':(idx===Math.round(p*n)+1&&p>0?'wip':'no'))}

/* ---------- клиенты-юрлица ---------- */
const CL=[
 {n:'ТОО «Сарыарқа Транзит»',city:'Астана',bin:'180340021457',pr:'опт −12%',debt:0,lim:3000000,mgr:'Айгерим'},
 {n:'ТОО «Столичный автопарк № 7»',city:'Астана',bin:'150940017733',pr:'опт −10%',debt:412000,lim:2500000,mgr:'Айгерим'},
 {n:'ТОО «Ақтөбе Жолаушы»',city:'Актобе',bin:'190240008812',pr:'опт −8%',debt:0,lim:1500000,mgr:'Самат'},
 {n:'ТОО «ДорТранс Қарағанды»',city:'Караганда',bin:'120540033106',pr:'опт −8%',debt:188000,lim:1500000,mgr:'Айгерим'},
 {n:'ИП «Мұқанов Б.»',city:'Кокшетау',bin:'870713301245',pr:'розница',debt:0,lim:0,mgr:'Айгерим'},
 {n:'ТОО «ПавлодарПассажир»',city:'Павлодар',bin:'110840019925',pr:'опт −10%',debt:0,lim:2000000,mgr:'Айгерим'}
];
const disc=c=>{const m=/−(\d+)%/.exec(CL[c].pr);return m?+m[1]/100:0};

/* ---------- заявки ---------- */
const STAGES=['новая','резерв','счёт','оплачен','собран','отгружен'];
let REQ=[
 {id:'З-1841',c:1,src:'сайт',t:'сегодня 09:12',lines:[[0,4],[18,10],[19,6]],st:'новая',inv:'',ship:'самовывоз'},
 {id:'З-1840',c:3,src:'WhatsApp',t:'сегодня 08:47',lines:[[6,2],[8,2],[5,4]],st:'резерв',inv:'',ship:'транспортная компания, Караганда'},
 {id:'З-1839',c:5,src:'сайт',t:'вчера 18:20',lines:[[3,2],[5,4],[9,8]],st:'счёт',inv:'СЧ-2026-4412',ship:'ТК, Павлодар'},
 {id:'З-1838',c:0,src:'сайт',t:'вчера 16:05',lines:[[11,2],[14,4],[1,2]],st:'оплачен',inv:'СЧ-2026-4409',ship:'доставка по городу'},
 {id:'З-1836',c:2,src:'звонок',t:'вчера 11:30',lines:[[18,20],[19,12],[28,40]],st:'собран',inv:'СЧ-2026-4402',ship:'перемещение + отгрузка из Актобе'},
 {id:'З-1833',c:4,src:'сайт',t:'03.12 15:44',lines:[[29,4],[21,2]],st:'отгружен',inv:'СЧ-2026-4391',ship:'Kaspi-перевод, самовывоз'}
];
let SELR=0;
const lineSum=(r)=>r.lines.reduce((s,l)=>s+ITEMS[l[0]].p*l[1]*(1-disc(r.c)),0);

/* ---------- обмен с 1С ---------- */
let C1=[
 ['09:14','→ 1С','Контрагент ТОО «Столичный автопарк № 7»: сверен по БИН, без изменений','ok'],
 ['09:00','← 1С','Цены: прайс «Опт» обновлён, 5 000 позиций, изменено 37','ok'],
 ['08:30','← 1С','Оплаты: выписка Kaspi Business — 3 поступления, привязаны к СЧ-2026-4409, 4402, 4391','ok'],
 ['08:30','→ 1С','Реализация РН-2026-2207 по СЧ-2026-4391 (ИП «Мұқанов Б.»)','ok'],
 ['вчера 19:00','→ 1С','Поступление по ГТД 50408/031226/0102318: 18 позиций, коды ТН ВЭД и страна происхождения','ok'],
 ['вчера 19:00','→ 1С','Остатки: 2 склада (Астана, Актобе), 4 перемещения','ok'],
 ['вчера 12:02','→ 1С','Контрагент «ИП Сағынов» — нет БИН, ждёт менеджера','warn']
];

/* ---------- перемещения ---------- */
let MOV=[
 {id:'ПМ-118',from:'Астана',to:'Актобе',lines:[[18,20],[19,12],[28,40]],st:'в пути',t:'вчера 17:40',car:'ТК «Сапар», накладная 2231'},
 {id:'ПМ-117',from:'Астана',to:'Актобе',lines:[[0,4],[5,10],[9,12]],st:'принято',t:'01.12',car:'ТК «Сапар»',diff:'сальник: отправили 10, приняли 9 — акт расхождения'},
 {id:'ПМ-116',from:'Актобе',to:'Астана',lines:[[34,4]],st:'принято',t:'28.11',car:'попутно',diff:''}
];
let MREQ={sent:0};

/* ---------- приход по ГТД ---------- */
let INC={gtd:'50408/031226/0102318',sup:'Xiamen Golden Bus Parts Co., Ltd',inv:'GBP-2026-1187',date:'03.12.2026',cur:'USD 18 412',lines:[[0,12],[1,10],[15,4],[3,6],[6,4],[23,3],[26,2]],acc:0,printed:0,placed:0};
const INC_CELL={0:'B-02-3-04',1:'B-02-3-05',15:'B-06-1-02',3:'A-01-1-03',6:'A-04-1-01',23:'C-05-2-01',26:'D-01-1-01'};

/* ---------- телефон: размещение, сборка, пересчёт ---------- */
let SCN={step:0,log:[]};
let PICK={req:3,done:[],err:0,shipped:0};
let RC={zone:'B',rack:'B-05',list:[[11,3,3],[12,4,4],[14,16,15],[13,1,1]],done:[],fixed:0};

/* ---------- касса ---------- */
let POS={lines:[[28,4],[29,2],[9,4]],pay:'Kaspi QR',paid:0,shift:[['10:42','ИП Тлеубаев','Kaspi QR',46800],['11:15','физлицо','наличные',12400],['12:03','ТОО «АлемТранс»','перевод по счёту',184600]]};

/* ---------- магазин ---------- */
let SHOP={q:'',f:'все',cart:{},sent:0,client:0,order:''};
let SELI=0;
let REO={made:0};

/* ================= ЭКРАНЫ: ВЛАДЕЛЬЦУ ================= */
const SC={};
const low=()=>ITEMS.filter(x=>x.qa+x.qk-x.res<=x.mn);
const deadI=()=>ITEMS.filter(x=>x.d>=180);
const stockVal=x=>(x.qa+x.qk)*x.c;
function needQty(x){const perDay=x.s90/90;const lead=x.cn==='Китай'?45:30;return Math.max(x.mn,Math.ceil(perDay*(lead+30))-(x.qa+x.qk))}

SC.dash=()=>{
 const L=low(),D=deadI(),dz=zdone(),tot=zsku();
 const open=REQ.filter(r=>r.st!=='отгружен');
 return said('Хочу, чтобы склад показывал остатки, показывал, что товар заканчивается — пора заказать ещё.','Пульт собран под это: деньги на складе, что заказать, что стоит без движения и сколько склада уже приведено в порядок.')+
 strip([['Выручка ноябрь','124,6 млн','план 1,5 млрд в год → 125 млн/мес'],['Склад по себестоимости','386,2 млн','Астана 341,8 · Актобе 44,4'],['Пора заказать',String(L.length+19),'позиций ниже минимума','al'],['Без движения >180 дн.','41,2 млн','10,7% склада заморожено','al'],['Склад оцифрован',pct(dz,tot)+'%',fmt(dz)+' из '+fmt(tot)+' наименований'],['Заявки в работе',String(open.length),'из них новые: '+REQ.filter(r=>r.st==='новая').length]])+
 `<div class="g31"><div>
 <div class="box"><h3>Что требует решения сегодня <small>обновляется само</small></h3>
 ${tbl(['Сигнал','Деталь','>Сумма','Действие'],[
  `<tr class="bd"><td><span class="dot d-bad"></span>Заканчивается</td><td>Фильтр масляный LF9009 — 60 шт на 2 склада, уходит 2 шт в день</td><td class="r">${tg(needQty(ITEMS[18])*ITEMS[18].c)}</td><td><button class="bt s v" onclick="go('reorder')">Заказать</button></td></tr>`,
  `<tr class="bd"><td><span class="dot d-bad"></span>Уйдёт под резерв</td><td>Камера тормозная 24/30 — свободно 3, в заявке З-1838 ещё 2, минимум 6</td><td class="r">${tg(136800)}</td><td><button class="bt s o" onclick="go('reqs')">Заявки</button></td></tr>`,
  `<tr class="hl"><td><span class="dot d-warn"></span>Мёртвый сток</td><td>Компрессор кондиционера Bitzer — 212 дней без продаж</td><td class="r">${tg(276000)}</td><td><button class="bt s o" onclick="go('stale')">Решить</button></td></tr>`,
  `<tr class="hl"><td><span class="dot d-warn"></span>Расхождение</td><td>ПМ-117 в Актобе: сальник — отправили 10, приняли 9</td><td class="r">${tg(3900)}</td><td><button class="bt s o" onclick="go('move')">Акт</button></td></tr>`,
  `<tr><td><span class="dot d-b"></span>Долг клиента</td><td>ТОО «Столичный автопарк № 7» — 412 000 ₸, просрочка 9 дней</td><td class="r">${tg(412000)}</td><td><button class="bt s o" onclick="act('debt')">Напомнить</button></td></tr>`
 ])}</div>
 <div class="box"><h3>Продажи по неделям, млн ₸ <small>Астана + Актобе, без НДС</small></h3>${weeks()}</div>
 </div><div>
 <div class="box"><h3>Порядок на складе <small>${fmt(dz)} / ${fmt(tot)}</small></h3>${ZONES.map(z=>`<div class="prog"><span>${z.z==='N'?'Новые приходы':'Зона '+z.z+' · '+esc(z.n)}</span><b>${pct(z.done,z.sku)}%</b></div>${bar(pct(z.done,z.sku),z.done>=z.sku?'g':'v')}<div style="height:8px"></div>`).join('')}<button class="bt s o" onclick="go('order')">План наведения порядка →</button></div>
 <div class="box"><h3>Каналы заявок <small>ноябрь</small></h3>
 <div class="kv"><span>Сайт (сами заказывают)</span><b class="num">38%</b></div><div class="kv"><span>WhatsApp</span><b class="num">31%</b></div><div class="kv"><span>Звонки</span><b class="num">22%</b></div><div class="kv"><span>Касса, розница</span><b class="num">9%</b></div>
 <div class="note">Цель после запуска магазина — 60% заявок без звонков: клиент сам видит остаток и цену.</div></div>
 </div></div>`};
function weeks(){const w=[[27.1,3.2],[29.4,3.9],[26.8,4.4],[30.2,5.1],[24.9,4.8]];const mx=36;return `<svg viewBox="0 0 520 170" style="max-width:620px" role="img" aria-label="Продажи по неделям">${w.map((v,i)=>{const x=30+i*98,ha=v[0]/mx*130,hk=v[1]/mx*130;return `<rect x="${x}" y="${150-ha-hk}" width="54" height="${ha}" fill="#22262b"/><rect x="${x}" y="${150-hk}" width="54" height="${hk}" fill="#e66a1f"/><text x="${x+27}" y="${144-ha-hk}" font-size="11" text-anchor="middle" font-family="JetBrains Mono">${(v[0]+v[1]).toFixed(1)}</text><text x="${x+27}" y="165" font-size="10.5" text-anchor="middle" fill="#5d646b">${['02.11','09.11','16.11','23.11','30.11'][i]}</text>`}).join('')}<line x1="20" y1="150" x2="510" y2="150" stroke="#c6c2b8"/></svg><div class="legend"><span><i style="background:#22262b"></i>Астана</span><span><i style="background:#e66a1f"></i>Актобе</span></div>`}

SC.reorder=()=>{const L=ITEMS.filter(x=>x.qa+x.qk<=x.mn*1.2&&x.s90>0).sort((a,b)=>(a.qa+a.qk)/a.mn-(b.qa+b.qk)/b.mn);
 const sum=L.reduce((s,x)=>s+needQty(x)*x.c,0);
 return said('Чтобы показывал, что товары заканчиваются — пора заказать ещё что-то.')+
 hint('минимум считается по продажам за 90 дней и сроку поставки: Китай — 45 дней, Европа — 30. Если на складе меньше минимума — позиция здесь. Кнопка собирает заказ поставщику по брендам и отправляет в 1С как «Заказ поставщику».')+
 strip([['В списке сейчас',String(L.length),'из среза; по всей базе — '+(L.length+19)],['Сумма заказа',mln(sum)+' ₸','по себестоимости'],['Поставщиков','4','Xiamen GBP, Knorr, Fleetguard, SKF'],['Заказ отправлен',REO.made?'да':'нет',REO.made?'ЗП-2026-0312 в 1С':'']])+
 `<div class="box">${tbl(['Деталь','OEM','Страна','>Астана','>Актобе','>Мин.','>Продано 90 дн.','>Заказать','>Сумма'],L.map(x=>`<tr class="ck ${x.qa+x.qk<x.mn?'bd':''}" onclick="openItem(${x.i})"><td><b>${esc(x.n)}</b><br><small class="mono">${x.art} · ${esc(x.br)}</small></td><td class="mono">${esc(x.oem)}</td><td>${x.cn}</td><td class="r">${x.qa}</td><td class="r">${x.qk}</td><td class="r">${x.mn}</td><td class="r">${x.s90}</td><td class="r"><b>${needQty(x)}</b></td><td class="r">${tg(needQty(x)*x.c)}</td></tr>`))}
 <div class="btns"><button class="bt v" onclick="reoMake()">${REO.made?'Заказ ЗП-2026-0312 отправлен ✓':'Сформировать заказ поставщикам'}</button><button class="bt o" onclick="act('xls')">Выгрузить в Excel</button></div></div>`};

SC.stale=()=>{const D=ITEMS.filter(x=>x.d>=90).sort((a,b)=>b.d-a.d);
 const tv=D.reduce((s,x)=>s+stockVal(x),0);
 return said('Закуп и там, что долго стоит, что недолго стоит — это всё прописывается.','Это слова Платона на встрече: оборачиваемость считается по каждой позиции и каждому складу.')+
 strip([['Без движения 90+ дней',String(D.length)+' поз.','в срезе'],['Заморожено (срез)',tg(tv),'по себестоимости'],['По всей базе >180 дн.','41,2 млн ₸','612 позиций','al'],['Оборачиваемость склада','94 дня','цель — 60']])+
 `<div class="g31"><div class="box"><h3>Что лежит без продаж <small>от старых к новым</small></h3>${tbl(['Деталь','>Дней без продаж','>Остаток','>Деньги','Где','Решение'],D.map(x=>`<tr class="${x.d>=180?'bd':'hl'}"><td><b>${esc(x.n)}</b><br><small>${esc(x.fit)}</small></td><td class="r">${x.d}</td><td class="r">${x.qa+x.qk}</td><td class="r">${tg(stockVal(x))}</td><td>${adr(x.cell)}</td><td><button class="bt s o" onclick="staleAct(${x.i})">${x.d>=180?'Скидка −20% на сайте':'Предложить автопаркам'}</button></td></tr>`))}</div>
 <div><div class="box"><h3>Оборачиваемость по группам</h3>${[['Фильтры и расходники',21],['Тормоза и пневматика',48],['Ходовая',63],['Электрика',118],['Кузов и стёкла',241]].map(g=>`<div class="prog"><span>${g[0]}</span><b class="num">${g[1]} дн.</b></div>${bar(g[1]/2.5,g[1]>100?'r':'g')}<div style="height:8px"></div>`).join('')}</div>
 <div class="box"><h3>Подсказка закупщику</h3><div class="note" style="margin:0">Кузов и стёкла крутятся медленнее всего: возить под заказ клиента, а не впрок. Фильтры — наоборот, держать запас на 45 дней пути из Китая.</div></div></div></div>`};

/* ================= СКЛАД ================= */
SC.map=()=>{const dz=zdone(),tot=zsku();
 return said('Физически просто не знаешь, где что лежит. Никакого товарного кода нету.','На карте — каждый стеллаж. Цвет показывает, размечен он уже или нет. Нажмите на стеллаж — увидите ячейки и что в них.')+
 strip([['Площадь','2 400 м²','60 × 40 м'],['Стеллажей',String(RACKS.length),'+ напольное хранение E'],['Ячеек с адресом','1 600','формат A-03-2-04'],['Оцифровано',pct(dz,tot)+'%',fmt(dz)+' наименований']])+
 `<div class="box" style="padding:0"><div class="wmap">${mapSvg()}</div><div class="legend"><span><i style="background:#2b7a4b"></i>размечено, всё по адресам</span><span><i style="background:#e66a1f"></i>сейчас размечают</span><span><i style="background:#d6d3cb"></i>ещё не размечено</span><span>Адрес ячейки: <b class="mono">зона-стеллаж-полка-место</b> → <span class="addr">B-02-3-04</span></span></div></div>
 ${hint('кладовщик кладёт деталь только в ячейку с наклейкой и сканирует обе: деталь и ячейку. Без скана ячейки приход не закрывается — так «лежит где-то» больше не бывает.')}`};
function mapSvg(){let s=`<svg viewBox="0 0 600 400" style="max-width:900px;margin:0 auto" role="img" aria-label="Карта склада"><rect x="10" y="10" width="580" height="380" fill="#fbfaf7" stroke="#22262b" stroke-width="2"/>`;
 [['A','Ходовая',40],['B','Тормоза',230],['C','Двигатель',400]].forEach(z=>s+=`<text x="${z[2]}" y="30" font-size="12" font-weight="700" fill="#22262b">${z[0]} · ${z[1]}</text>`);
 s+=`<text x="40" y="272" font-size="12" font-weight="700" fill="#22262b">D · Электрика</text><text x="360" y="272" font-size="12" font-weight="700" fill="#22262b">E · Кузов</text>`;
 RACKS.forEach(r=>{const st=rackSt(r);const f=st==='ok'?'#2b7a4b':st==='wip'?'#e66a1f':'#d6d3cb';const tc=st==='no'?'#22262b':'#fff';
  s+=`<g class="rk" onclick="openRack('${r.id}')"><rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${f}" stroke="#22262b" stroke-width="1"/><text x="${r.x+r.w/2}" y="${r.y+r.h/2+4}" font-size="${r.w<30?9:11}" text-anchor="middle" fill="${tc}" font-family="JetBrains Mono" ${r.w<30?`transform="rotate(-90 ${r.x+r.w/2} ${r.y+r.h/2})"`:''}>${r.id}</text></g>`});
 s+=`<rect x="510" y="280" width="70" height="44" fill="#dcecee" stroke="#1d6b73"/><text x="545" y="306" font-size="10.5" text-anchor="middle" fill="#1d6b73">Приёмка</text><rect x="510" y="330" width="70" height="44" fill="#fbe6d8" stroke="#e66a1f"/><text x="545" y="356" font-size="10.5" text-anchor="middle" fill="#a0480f">Отгрузка</text><rect x="550" y="40" width="30" height="120" fill="#fff" stroke="#c6c2b8"/><text x="565" y="104" font-size="9.5" text-anchor="middle" fill="#5d646b" transform="rotate(-90 565 100)">офис · касса</text><path d="M290 395 v-8 h40 v8" fill="none" stroke="#22262b" stroke-width="2"/><text x="310" y="384" font-size="9" text-anchor="middle" fill="#5d646b">ворота</text></svg>`;return s}
function openRack(id){const r=RACKS.find(x=>x.id===id);const st=rackSt(r);const Z=ZONES.find(z=>z.z===r.z);
 const its=ITEMS.filter(x=>x.cell&&x.cell.startsWith(id));let cells='';
 for(let lv=4;lv>=1;lv--)for(let m=1;m<=5;m++){const a=`${id}-${lv}-${String(m).padStart(2,'0')}`;const it=its.find(x=>x.cell===a);
  const fake=st!=='no'&&!it&&((lv*7+m*3+id.charCodeAt(2))%4!==0);
  cells+=it?`<div class="cl hit" onclick="closeM();openItem(${it.i})"><b>${a}</b>${esc(it.n.split(',')[0])} · ${it.qa} ${it.u}</div>`:fake?`<div class="cl"><b>${a}</b>${['фильтр','втулка','шланг','датчик','лампа','болт ступицы','сайлентблок'][(lv+m)%7]} · ${(lv*m)%9+2} шт</div>`:`<div class="cl e"><b>${a}</b>${st==='no'?'не размечено':'пусто'}</div>`}
 openM(`Стеллаж ${id}`,`Зона ${r.z} · ${esc(Z.n)} · ${st==='ok'?'размечен, все детали с адресом':st==='wip'?'размечают сейчас ('+esc(Z.who)+')':'ещё не размечен — в плане на '+esc(Z.wk)}`,`<div class="cells">${cells}</div><div class="note">Полки снизу вверх 1–4, места слева направо. Нажмите на подсвеченную ячейку — откроется карточка товара.</div>`)}

SC.item=()=>{const x=ITEMS[SELI];const an=ANALOG[x.i]||['аналоги ещё не заведены — добавляются из карточки'];
 return `<div class="box" style="padding:10px 14px"><label class="lbl" style="margin-top:0">Найти по артикулу, OEM или названию</label><select class="inp" onchange="SELI=+this.value;build()">${ITEMS.map(y=>`<option value="${y.i}" ${y.i===SELI?'selected':''}>${y.art} · ${esc(y.n)} · ${esc(y.oem)}</option>`).join('')}</select></div>
 <div class="g31"><div>
 <div class="box"><h3>${esc(x.n)} <small class="mono">${x.art}</small></h3>
 <div class="g2"><div>
 <div class="kv"><span>Бренд</span><b>${esc(x.br)}</b></div><div class="kv"><span>OEM-номер</span><b class="mono">${esc(x.oem)}</b></div><div class="kv"><span>Применимость</span><span>${esc(x.fit)}</span></div><div class="kv"><span>Код ТН ВЭД</span><b class="mono">${x.tn}</b></div><div class="kv"><span>Страна происхождения</span><b>${x.cn}</b></div>
 </div><div>
 <div class="kv"><span>Цена розница</span><b class="num">${tg(x.p)}</b></div><div class="kv"><span>Опт −10%</span><span class="num">${tg(x.p*.9)}</span></div><div class="kv"><span>Себестоимость (средняя)</span><span class="num">${tg(x.c)}</span></div><div class="kv"><span>Наценка</span><span class="num">${pct(x.p-x.c,x.c)}%</span></div><div class="kv"><span>Мин. остаток</span><span class="num">${x.mn} ${x.u}</span></div>
 </div></div></div>
 <div class="box"><h3>Остатки и адреса</h3>${tbl(['Склад','Ячейка','>Остаток','>Резерв','>Свободно'],[`<tr><td>Астана, основной</td><td>${adr(x.cell)}</td><td class="r">${x.qa}</td><td class="r">${x.res}</td><td class="r"><b>${x.qa-x.res}</b></td></tr>`,`<tr><td>Актобе, филиал</td><td>${x.qk?'<span class="addr">AK-'+x.z+'-01-'+(x.i%4+1)+'</span>':'—'}</td><td class="r">${x.qk}</td><td class="r">0</td><td class="r">${x.qk}</td></tr>`])}
 ${x.cell?'':`<div class="note" style="color:var(--bad)">Зона ${x.z} ещё не размечена — деталь лежит без адреса. После разметки зоны здесь появится ячейка.</div>`}</div>
 <div class="box"><h3>Аналоги и кроссы</h3>${an.map(a=>`<div class="kv"><span>${esc(a)}</span><button class="bt s o" onclick="act('analog')">Показать остаток</button></div>`).join('')}</div>
 </div><div>
 <div class="box"><h3>Этикетка</h3>${label(x)}<div class="btns"><button class="bt s v" onclick="act('print1')">Печать этикетки</button></div></div>
 <div class="box"><h3>История движения</h3><div class="feed">
 <div class="fi o">Приход по ГТД 50408/031226/0102318 · +${Math.max(2,x.mn)} ${x.u}<small>03.12 · Xiamen GBP · ТН ВЭД и страна взяты из ГТД</small></div>
 <div class="fi">Продажа З-1838 · −2 ${x.u}<small>02.12 · ТОО «Сарыарқа Транзит» · скан при отгрузке</small></div>
 <div class="fi">Перемещение ПМ-117 в Актобе · −${Math.min(4,x.qa)} ${x.u}<small>01.12 · принято филиалом</small></div>
 <div class="fi">Инвентаризация зоны ${x.z}<small>${x.cell?'28.11 · расхождений нет':'запланирована — '+esc(ZONES.find(z=>z.z===x.z).wk)}</small></div>
 </div></div></div></div>`};
function openItem(i){SELI=i;if(allowed('item'))go('item');else{const x=ITEMS[i];openM(esc(x.n),`${x.art} · ${esc(x.br)} · OEM ${esc(x.oem)}`,`<div class="kv"><span>Остаток Астана</span><b>${x.qa}</b></div><div class="kv"><span>Ячейка</span>${adr(x.cell)}</div><div class="kv"><span>Цена</span><b>${tg(x.p)}</b></div>`)}}

function bars(code){let h=7;for(const ch of code)h=(h*31+ch.charCodeAt(0))>>>0;let x=4,s='';for(let k=0;k<44;k++){h=(h*1103515245+12345)>>>0;const w=1+(h>>>28)%3;if(k%2===0)s+=`<rect x="${x}" y="0" width="${w}" height="54" fill="#000"/>`;x+=w+((h>>>24)%2)}return `<svg viewBox="0 0 ${x+4} 54" preserveAspectRatio="none" aria-hidden="true">${s}</svg>`}
function label(x){return `<div class="lab"><div class="lt">${esc(x.n)}</div><div class="ls"><span>${esc(x.br)} · OEM ${esc(x.oem)}</span></div>${bars(x.art)}<div class="lc">${x.art}</div><div class="ls"><span>${x.cell||'адрес: после разметки'}</span><span>${x.cn} · ${x.tn}</span></div></div>`}
function cellLabel(a){return `<div class="lab cell"><div class="lt">ЯЧЕЙКА ${a}</div><div class="ls"><span>зона ${a[0]} · стеллаж ${a.slice(2,4)} · полка ${a[5]} · место ${a.slice(7)}</span></div>${bars('CELL'+a)}<div class="lc">${a}</div></div>`}

SC.income=()=>{const L=INC.lines;const sum=L.reduce((s,l)=>s+ITEMS[l[0]].c*l[1],0);
 return said('Последние пару лет всё официально завозим — чтобы код назначения, код происхождения товаров, чтоб всё это было.','Поэтому приход идёт по ГТД: код ТН ВЭД и страна попадают в карточку товара, в 1С и в этикетку.')+
 `<div class="flow"><div class="${INC.acc?'dn':'nw'}"><b>1 · Принять по ГТД</b>сверка количества</div><div class="${INC.printed?'dn':INC.acc?'nw':''}"><b>2 · Печать этикеток</b>на каждую деталь</div><div class="${INC.placed?'dn':INC.printed?'nw':''}"><b>3 · Разместить</b>скан детали + ячейки</div><div class="${INC.placed?'dn':''}"><b>4 · В 1С</b>поступление и остатки</div></div>
 <div class="g31"><div class="box"><h3>Поступление по ГТД <small class="mono">${INC.gtd}</small></h3>
 ${tbl(['Деталь','OEM','ТН ВЭД','Страна','>Кол-во','>Себест.','Ячейка'],L.map(l=>{const x=ITEMS[l[0]];return `<tr class="ck" onclick="openItem(${x.i})"><td><b>${esc(x.n)}</b><br><small class="mono">${x.art}</small></td><td class="mono">${esc(x.oem)}</td><td class="mono">${x.tn}</td><td>${x.cn}</td><td class="r">${l[1]}</td><td class="r">${tg(x.c)}</td><td>${INC.placed?adr(INC_CELL[l[0]]):'<span class="tg">после размещения</span>'}</td></tr>`}))}
 <div class="btns"><button class="bt ${INC.acc?'g':'v'}" onclick="incAcc()">${INC.acc?'Принято ✓':'Принять по ГТД'}</button><button class="bt ${INC.printed?'g':'o'}" onclick="incPrint()" ${INC.acc?'':'disabled'}>${INC.printed?'Этикетки напечатаны ✓':'Печать '+L.reduce((s,l)=>s+l[1],0)+' этикеток'}</button><button class="bt o" onclick="go('scan')">Разместить с телефона →</button></div></div>
 <div class="box"><h3>Документ</h3><div class="kv"><span>Поставщик</span><span>${INC.sup}</span></div><div class="kv"><span>Инвойс</span><span class="mono">${INC.inv}</span></div><div class="kv"><span>Дата</span><span>${INC.date}</span></div><div class="kv"><span>Сумма инвойса</span><span class="mono">${INC.cur}</span></div><div class="kv"><span>Себестоимость с доставкой и пошлиной</span><b class="num">${tg(sum)}</b></div>
 <div class="note">Пошлина, НДС на импорт и доставка распределяются на себестоимость позиций пропорционально стоимости.</div></div></div>`};

SC.labels=()=>{const x=ITEMS[SELI];
 return said('Мне надо, это всё наклейки приклеить — коды нет.','Этикетки печатаются из системы на термопринтере: на деталь — штрихкод артикула, на полку — штрихкод ячейки.')+
 `<div class="g2"><div class="box"><h3>Этикетка на деталь <small>58 × 40 мм</small></h3><div class="labs">${label(ITEMS[0])}${label(ITEMS[18])}</div>
 <label class="lbl">Печатать для</label><select class="inp" onchange="SELI=+this.value;build()">${ITEMS.map(y=>`<option value="${y.i}" ${y.i===SELI?'selected':''}>${y.art} · ${esc(y.n)}</option>`).join('')}</select>
 <div class="btns"><button class="bt v" onclick="act('print1')">Печать: ${esc(x.n.split(',')[0])} × ${x.qa}</button></div></div>
 <div class="box"><h3>Этикетки на ячейки <small>ламинированные, на полку</small></h3><div class="labs">${cellLabel('B-02-3-04')}${cellLabel('C-01-2-06')}</div>
 <label class="lbl">Пакет на стеллаж</label><select class="inp" id="rkSel">${RACKS.map(r=>`<option>${r.id}</option>`).join('')}</select>
 <div class="btns"><button class="bt v" onclick="act('printRack')">Печать 20 ячеек стеллажа</button></div></div></div>
 <div class="box"><h3>Очередь печати</h3>${tbl(['Что','>Штук','Принтер','Статус'],[`<tr><td>Приход ГТД ${INC.gtd.slice(-7)}</td><td class="r">41</td><td>Xprinter XP-365B · склад</td><td>${INC.printed?tag('напечатано','ok'):tag('ждёт приёмки','warn')}</td></tr>`,`<tr><td>Зона B, стеллажи B-03…B-05</td><td class="r">60</td><td>Xprinter XP-365B · склад</td><td>${tag('напечатано','ok')}</td></tr>`,`<tr><td>Перемещение ПМ-118 → Актобе</td><td class="r">72</td><td>Актобе, филиал</td><td>${tag('в очереди','b')}</td></tr>`])}</div>`};

SC.move=()=>{
 return said('Пару месяцев назад филиал в Актобе открывали… около семидесяти позиций отправили, всё прочиповали, но как-то дальше не пошло.','Здесь перемещение — часть одной системы: отправили по скану, филиал принимает по скану, расхождение видно сразу.')+
 `<div class="box">${tbl(['№','Маршрут','Когда','>Позиций','>Штук','Перевозка','Статус',''],MOV.map((m,k)=>`<tr><td class="mono">${m.id}</td><td>${m.from} → ${m.to}</td><td>${m.t}</td><td class="r">${m.lines.length}</td><td class="r">${m.lines.reduce((s,l)=>s+l[1],0)}</td><td>${esc(m.car)}</td><td>${m.st==='в пути'?tag('в пути','warn'):tag('принято','ok')}${m.diff?'<br><small style="color:var(--bad)">'+esc(m.diff)+'</small>':''}</td><td>${m.st==='в пути'?`<button class="bt s v" onclick="movAcc(${k})">Принять в Актобе</button>`:''}</td></tr>`))}</div>
 <div class="g2"><div class="box"><h3>Заявка филиала на перемещение</h3>${tbl(['Деталь','>Актобе','>Мин.','>Просят'],[18,19,28,0].map(i=>{const x=ITEMS[i];return `<tr><td>${esc(x.n)}</td><td class="r">${x.qk}</td><td class="r">${Math.ceil(x.mn/3)}</td><td class="r"><b>${Math.max(4,Math.ceil(x.mn/3)*2-x.qk)}</b></td></tr>`}))}
 <div class="btns"><button class="bt ${MREQ.sent?'g':'v'}" onclick="movReq()">${MREQ.sent?'Собирается в Астане ✓':'Отправить заявку в Астану'}</button></div></div>
 <div class="box"><h3>Как это устроено</h3><div class="rule"><b class="n">1</b><span>Филиал видит остатки Астаны и просит, что нужно. Минимумы для Актобе свои.</span></div><div class="rule"><b class="n">2</b><span>Астана собирает по ячейкам со сканом — отправить можно только то, что отсканировано.</span></div><div class="rule"><b class="n">3</b><span>Актобе принимает по скану. Не сошлось — акт расхождения, деньги не теряются.</span></div><div class="rule"><b class="n">4</b><span>В 1С уходит документ «Перемещение» между складами одной организации или реализация, если филиал — отдельное ТОО.</span></div></div></div>`};

SC.inv=()=>{const dz=zdone(),tot=zsku();
 return strip([['Оцифровано',fmt(dz)+' из '+fmt(tot),pct(dz,tot)+'% наименований'],['Зон закрыто',String(ZONES.filter(z=>z.done>=z.sku).length)+' из 6',''],['Расхождений найдено','37','на 214 000 ₸'],['Следующая зона','C','Двигатель и фильтры']])+
 hint('инвентаризация идёт по зонам, магазин не закрывается. Зона, которую считают, на 1–2 часа блокируется для отгрузки — заказы собираются из других. Пересчёт делается телефоном: скан ячейки → скан деталей → количество.')+
 `<div class="box">${tbl(['Зона','Что хранится','>Наименований','>Оцифровано','','Кто','Когда',''],ZONES.map((z,k)=>`<tr><td><b>${z.z}</b></td><td>${esc(z.n)}</td><td class="r">${fmt(z.sku)}</td><td class="r">${fmt(z.done)}</td><td style="min-width:120px">${bar(pct(z.done,z.sku),z.done>=z.sku?'g':'v')}</td><td>${esc(z.who)}</td><td>${z.wk}</td><td>${z.done<z.sku?`<button class="bt s o" onclick="zoneGo(${k})">+ партия</button>`:tag('готово','ok')}</td></tr>`))}</div>
 <div class="box"><h3>Последние расхождения</h3>${tbl(['Ячейка','Деталь','>Учёт','>Факт','Решение'],[`<tr><td>${adr('A-01-2-02')}</td><td>Сальник ступицы</td><td class="r">40</td><td class="r">38</td><td>${tag('списано, акт ИНВ-041','ok')}</td></tr>`,`<tr><td>${adr('B-05-3-01')}</td><td>Картридж осушителя</td><td class="r">15</td><td class="r">16</td><td>${tag('оприходован излишек','ok')}</td></tr>`,`<tr><td>${adr('A-04-1-02')}</td><td>Пневмоподушка передняя</td><td class="r">3</td><td class="r">2</td><td>${tag('ищут в зоне E','warn')}</td></tr>`])}</div>`};

SC.branch=()=>{const B=ITEMS.filter(x=>x.qk>0);const v=B.reduce((s,x)=>s+x.qk*x.c,0);
 return strip([['Склад Актобе',mln(v)+' ₸','по себестоимости, срез'],['Продажи ноябрь','21,4 млн','+18% к октябрю'],['В пути из Астаны','ПМ-118','72 шт'],['Ниже минимума',String(B.filter(x=>x.qk<Math.ceil(x.mn/3)).length),'позиций']])+
 `<div class="box"><h3>Остатки филиала <small>видны и в Астане</small></h3>${tbl(['Деталь','OEM','>Актобе','>Астана','Ячейка','>Цена'],B.map(x=>`<tr class="ck ${x.qk<Math.ceil(x.mn/3)?'bd':''}" onclick="openItem(${x.i})"><td>${esc(x.n)}</td><td class="mono">${esc(x.oem)}</td><td class="r"><b>${x.qk}</b></td><td class="r">${x.qa}</td><td><span class="addr">AK-${x.z}-01-${x.i%4+1}</span></td><td class="r">${tg(x.p)}</td></tr>`))}
 <div class="btns"><button class="bt v" onclick="go('move')">Заявка на перемещение</button><button class="bt o" onclick="go('pos')">Касса филиала</button></div></div>`};

/* ================= ПРОДАЖИ ================= */
const stTag=s=>({'новая':tag('новая','o'),'резерв':tag('резерв','b'),'счёт':tag('счёт выставлен','warn'),'оплачен':tag('оплачен','ok'),'собран':tag('собран','ok'),'отгружен':tag('отгружен')}[s]);
SC.reqs=()=>{
 return said('Приходит нам заявка, скидываем счёт на оплату, забирает.','Каждая заявка — одна строка: откуда пришла, что в ней, на какой стадии. Счёт выставляется в 1С одной кнопкой.')+
 strip([['Новых',String(REQ.filter(r=>r.st==='новая').length),'ждут резерва'],['Ждут оплаты',String(REQ.filter(r=>r.st==='счёт').length),'счёт выставлен'],['К сборке',String(REQ.filter(r=>r.st==='оплачен').length),'уйдут на телефон кладовщика'],['Сумма в работе',mln(REQ.filter(r=>r.st!=='отгружен').reduce((s,r)=>s+lineSum(r),0))+' ₸','']])+
 `<div class="box">${tbl(['№','Клиент','Канал','Когда','>Позиций','>Сумма','Доставка','Стадия'],REQ.map((r,k)=>`<tr class="ck ${r.st==='новая'?'hl':''}" onclick="SELR=${k};go('deal')"><td class="mono">${r.id}</td><td><b>${esc(CL[r.c].n)}</b><br><small>${CL[r.c].city} · ${CL[r.c].pr}</small></td><td>${r.src}</td><td>${r.t}</td><td class="r">${r.lines.length}</td><td class="r">${tg(lineSum(r))}</td><td><small>${esc(r.ship)}</small></td><td>${stTag(r.st)}</td></tr>`))}</div>
 ${hint('заявки с сайта падают сюда сами. WhatsApp и звонки менеджер заводит за минуту: клиент находится по БИН, цены — по его прайсу, остатки видны сразу по двум складам.')}`};

SC.deal=()=>{const r=REQ[SELR],c=CL[r.c],si=STAGES.indexOf(r.st),sum=lineSum(r);
 const nx={'новая':['Зарезервировать','dealNext()'],'резерв':['Выставить счёт в 1С','dealNext()'],'счёт':['Оплата пришла (из выписки)','dealNext()'],'оплачен':['Отдать на сборку → телефон','dealNext()'],'собран':['Отгрузить по скану','dealNext()'],'отгружен':['Отгружено ✓','']}[r.st];
 return `<div class="box" style="padding:10px 14px"><label class="lbl" style="margin-top:0">Заявка</label><select class="inp" onchange="SELR=+this.value;build()">${REQ.map((q,k)=>`<option value="${k}" ${k===SELR?'selected':''}>${q.id} · ${esc(CL[q.c].n)} · ${q.st}</option>`).join('')}</select></div>
 <div class="flow">${STAGES.map((s,k)=>`<div class="${k<si?'dn':k===si?'nw':''}"><b>${k+1} · ${s}</b>${['с сайта, WhatsApp, звонка','товар не продадут другому','документ в 1С, PDF клиенту','выписка банка → 1С → сюда','кладовщик собрал по ячейкам','скан на выходе, реализация в 1С'][k]}</div>`).join('')}</div>
 <div class="g31"><div>
 <div class="box"><h3>${r.id} · ${esc(c.n)} <small>${r.src}, ${r.t}</small></h3>
 ${tbl(['Деталь','Ячейка','>Свободно','>Кол-во','>Цена','>Сумма'],r.lines.map(l=>{const x=ITEMS[l[0]];const pr=x.p*(1-disc(r.c));return `<tr class="${x.qa<l[1]?'bd':''}"><td><b>${esc(x.n)}</b><br><small class="mono">${x.art} · ${esc(x.oem)}</small></td><td>${adr(x.cell)}</td><td class="r">${x.qa}</td><td class="r">${l[1]}</td><td class="r">${tg(pr)}</td><td class="r">${tg(pr*l[1])}</td></tr>`}))}
 <div class="kv"><span>Итого без НДС (${c.pr})</span><b class="num">${tg(sum)}</b></div>
 <div class="btns">${nx[1]?`<button class="bt v" onclick="${nx[1]}">${nx[0]}</button>`:`<button class="bt g" disabled>${nx[0]}</button>`}<button class="bt o" onclick="act('wa')">Отправить клиенту в WhatsApp</button></div></div>
 ${si>=2?`<div class="paper"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><b>ТОО «Магистраль Деталь»</b><span class="stamp">из 1С</span></div><h2>Счёт на оплату № ${r.inv||'СЧ-2026-4415'} от 04.12.2026</h2><div>Покупатель: ${esc(c.n)}, БИН ${c.bin}</div><table><tr><th>№</th><th>Наименование</th><th>Кол-во</th><th>Цена</th><th>Сумма</th></tr>${r.lines.map((l,k)=>{const x=ITEMS[l[0]];const pr=x.p*(1-disc(r.c));return `<tr><td>${k+1}</td><td>${esc(x.n)} (${esc(x.oem)})</td><td>${l[1]}</td><td>${fmt(pr)}</td><td>${fmt(pr*l[1])}</td></tr>`}).join('')}</table><div>Итого: <b>${tg(sum)}</b>. Срок оплаты — 3 банковских дня.</div></div>`:''}
 </div><div>
 <div class="box"><h3>Клиент</h3><div class="kv"><span>БИН</span><span class="mono">${c.bin}</span></div><div class="kv"><span>Город</span><span>${c.city}</span></div><div class="kv"><span>Прайс</span><span>${c.pr}</span></div><div class="kv"><span>Кредитный лимит</span><span class="num">${c.lim?tg(c.lim):'нет, предоплата'}</span></div><div class="kv"><span>Долг</span><b class="num" style="color:${c.debt?'var(--bad)':'inherit'}">${tg(c.debt)}</b></div><div class="kv"><span>Доставка</span><span>${esc(r.ship)}</span></div></div>
 <div class="box"><h3>Лента заявки</h3><div class="feed">${STAGES.slice(0,si+1).map((s,k)=>`<div class="fi ${k===si?'o':''}">${['Заявка создана: '+r.src,'Резерв на складе Астана','Счёт '+(r.inv||'СЧ-2026-4415')+' создан в 1С и отправлен клиенту','Оплата из выписки Kaspi Business привязана к счёту','Собрано по ячейкам, '+r.lines.length+' скана','Отгружено, реализация в 1С'][k]}<small>${esc(c.mgr)} · ${k===0?r.t:'сегодня'}</small></div>`).join('')}</div></div></div></div>`};

SC.pos=()=>{const sum=POS.lines.reduce((s,l)=>s+ITEMS[l[0]].p*l[1],0);const sh=POS.shift.reduce((s,x)=>s+x[3],0)+(POS.paid?sum:0);
 return `<div class="g31"><div class="box"><h3>Чек ${POS.paid?'№ 0418 · пробит':'· новый'} <small>скан штрихкода с этикетки</small></h3>
 ${tbl(['Деталь','Ячейка','>Кол-во','>Цена','>Сумма'],POS.lines.map(l=>{const x=ITEMS[l[0]];return `<tr><td><b>${esc(x.n)}</b><br><small class="mono">${x.art}</small></td><td>${adr(x.cell)}</td><td class="r">${l[1]}</td><td class="r">${tg(x.p)}</td><td class="r">${tg(x.p*l[1])}</td></tr>`}))}
 <div class="kv"><span>К оплате</span><b class="num" style="font-size:18px">${tg(sum)}</b></div>
 <label class="lbl">Способ оплаты</label><div class="fbt">${['Kaspi QR','наличные','карта','перевод по счёту'].map(p=>`<button class="${POS.pay===p?'on':''}" onclick="POS.pay='${p}';build()">${p}</button>`).join('')}</div>
 <div class="btns"><button class="bt ${POS.paid?'g':'v'}" onclick="posPay()">${POS.paid?'Пробито ✓ чек в ОФД':'Пробить чек'}</button><button class="bt o" onclick="act('scanpos')">+ Скан детали</button></div></div>
 <div class="box"><h3>Смена · Астана <small>открыта 09:00</small></h3>${POS.shift.map(x=>`<div class="kv"><span>${x[0]} · ${esc(x[1])}<br><small>${x[2]}</small></span><b class="num">${tg(x[3])}</b></div>`).join('')}${POS.paid?`<div class="kv"><span>сейчас · розница<br><small>${POS.pay}</small></span><b class="num">${tg(sum)}</b></div>`:''}
 <div class="kv"><span><b>Итого за смену</b></span><b class="num">${tg(sh)}</b></div><div class="note">Чек — через онлайн-кассу (ОФД). Продажа сразу списывает остаток из ячейки и уходит в 1С.</div></div></div>`};

/* ================= ИНТЕРНЕТ-МАГАЗИН ================= */
function shopList(){const q=SHOP.q.toLowerCase();return ITEMS.filter(x=>(SHOP.f==='все'||x.fit.indexOf(SHOP.f)>=0)&&(!q||(x.n+x.oem+x.art+x.br+x.fit).toLowerCase().indexOf(q)>=0))}
SC.shop=()=>{const L=shopList();const c=SHOP.client;const ck=Object.keys(SHOP.cart);const sum=ck.reduce((s,i)=>s+ITEMS[i].p*(1-disc(c))*SHOP.cart[i],0);
 return said('Мне надо, чтобы он просто сам зашёл на сайт, сам всё заказал, я заявку видел, собрал, отправил.','Компактный каталог как у больших сайтов запчастей: поиск по OEM и модели автобуса, свой оптовый прайс после входа, остаток в Астане и Актобе.')+
 `<div class="g31"><div class="shop"><div class="shh"><b>МАГИСТРАЛЬ</b><input class="inp" placeholder="OEM, артикул или название: 3502-00436, LF9009, колодки" value="${esc(SHOP.q)}" oninput="SHOP.q=this.value;shopRedraw()"><span class="tg b">вход: ${esc(CL[c].n)}</span></div>
 <div class="shf">${['все','Yutong','Higer','King Long','Golden Dragon','МАЗ','ПАЗ'].map(f=>`<button class="${SHOP.f===f?'on':''}" onclick="SHOP.f='${f}';build()">${f}</button>`).join('')}</div>
 <div id="plist">${plist(L,c)}</div></div>
 <div class="cart"><div class="box"><h3>Корзина <small>${ck.length} поз.</small></h3>${ck.length?ck.map(i=>`<div class="kv"><span>${esc(ITEMS[i].n)} × ${SHOP.cart[i]}</span><b class="num">${tg(ITEMS[i].p*(1-disc(c))*SHOP.cart[i])}</b></div>`).join(''):'<div class="note">Добавьте детали из каталога.</div>'}
 <div class="kv"><span><b>Итого (${CL[c].pr})</b></span><b class="num">${tg(sum)}</b></div>
 <label class="lbl">Доставка</label><select class="inp" id="shipSel"><option>Самовывоз, Астана</option><option>Транспортная компания по РК</option><option>Доставка по городу</option></select>
 <div class="btns"><button class="bt v" onclick="shopOrder()" ${ck.length?'':'disabled'}>${SHOP.sent?'Заказ '+SHOP.order+' отправлен ✓':'Оформить заказ'}</button></div>
 <div class="note">Заказ сразу становится заявкой у менеджера, товар уходит в резерв, счёт придёт на почту и в кабинет.</div></div></div></div>`};
function plist(L,c){return L.length?L.map(x=>{const st=x.qa+x.qk;return `<div class="prow"><div class="pimg">${partIco(x.z)}</div><div><b>${esc(x.n)}</b><small>${esc(x.br)} · OEM <span class="mono">${esc(x.oem)}</span> · ${esc(x.fit)}</small><small>${st?`<span class="dot d-ok"></span>Астана ${x.qa} · Актобе ${x.qk}`:'<span class="dot d-n"></span>под заказ, 45 дней'}</small></div><div class="pr">${tg(x.p*(1-disc(c)))}<small>розница ${tg(x.p)}</small></div><div class="qty"><button class="bt s ${SHOP.cart[x.i]?'g':'v'}" onclick="shopAdd(${x.i})">${SHOP.cart[x.i]?'В корзине: '+SHOP.cart[x.i]:'В корзину'}</button></div></div>`}).join(''):'<div style="padding:16px" class="note">Ничего не нашлось. Попробуйте OEM-номер — например 3502-00436.</div>'}
function partIco(z){const p={A:'<circle cx="20" cy="17" r="11" fill="none" stroke="#22262b" stroke-width="3"/><circle cx="20" cy="17" r="4" fill="#e66a1f"/>',B:'<path d="M6 26a14 14 0 0 1 28 0" fill="none" stroke="#22262b" stroke-width="5"/><path d="M10 26h20" stroke="#e66a1f" stroke-width="3"/>',C:'<rect x="11" y="5" width="18" height="26" rx="3" fill="none" stroke="#22262b" stroke-width="3"/><path d="M11 13h18M11 21h18" stroke="#e66a1f" stroke-width="2"/>',D:'<path d="M22 4l-10 15h8l-3 13 11-17h-8z" fill="#e66a1f" stroke="#22262b" stroke-width="2"/>',E:'<rect x="5" y="7" width="30" height="22" fill="none" stroke="#22262b" stroke-width="3"/><path d="M9 25l10-12" stroke="#e66a1f" stroke-width="2"/>'};return `<svg width="40" height="36" viewBox="0 0 40 36" aria-hidden="true">${p[z]}</svg>`}
function shopRedraw(){const el=document.getElementById('plist');if(el)el.innerHTML=plist(shopList(),SHOP.client)}

SC.cab=()=>{const c=0;const my=REQ.filter(r=>r.c===c);
 return `<div class="strip"><div><small>Компания</small><b style="font-size:16px">${esc(CL[c].n)}</b><i>БИН ${CL[c].bin}</i></div><div><small>Ваш прайс</small><b>${CL[c].pr}</b><i>от розничной цены</i></div><div><small>Кредитный лимит</small><b>${mln(CL[c].lim)}</b><i>использовано 0</i></div><div><small>Заказов в работе</small><b>${my.filter(r=>r.st!=='отгружен').length}</b><i></i></div></div>
 <div class="g31"><div class="box"><h3>Мои заказы</h3>${tbl(['№','Дата','>Сумма','Счёт','Статус',''],my.map(r=>`<tr><td class="mono">${r.id}</td><td>${r.t}</td><td class="r">${tg(lineSum(r))}</td><td>${r.inv?`<a onclick="act('pdf')" style="cursor:pointer;text-decoration:underline">${r.inv}.pdf</a>`:'—'}</td><td>${stTag(r.st)}</td><td><button class="bt s o" onclick="repeatOrd('${r.id}')">Повторить</button></td></tr>`))}
 ${hint('клиент видит, где его заказ: зарезервирован, счёт выставлен, оплата получена, собран, отгружен — и трек-номер транспортной компании. Звонить «ну что там?» больше не нужно.')}</div>
 <div><div class="box"><h3>Документы</h3><div class="kv"><span>Акт сверки на 01.12</span><button class="bt s o" onclick="act('pdf')">PDF</button></div><div class="kv"><span>Договор поставки № 14/2026</span><button class="bt s o" onclick="act('pdf')">PDF</button></div><div class="kv"><span>Прайс «Опт −12%», 5 000 позиций</span><button class="bt s o" onclick="act('xls')">Excel</button></div></div>
 <div class="box"><h3>Часто берёте</h3>${[18,19,0,5].map(i=>`<div class="kv"><span>${esc(ITEMS[i].n)}</span><button class="bt s v" onclick="shopAdd(${i});go('shop')">+ в корзину</button></div>`).join('')}</div></div></div>`};

/* ================= ТЕЛЕФОН КЛАДОВЩИКА ================= */
function phone(tab,body){return `<div class="phone"><div class="pbar"><span>Магистраль · склад</span><span>14:${String(20+SCN.log.length).padStart(2,'0')}</span></div><div class="pbody">${body}</div><div class="ptabs">${[['scan','Приёмка'],['pick','Сборка'],['recount','Пересчёт']].map(t=>`<a class="${tab===t[0]?'on':''}" onclick="go('${t[0]}')">${t[1]}</a>`).join('')}</div></div>`}
SC.scan=()=>{const L=INC.lines;const k=SCN.step;const done=k>=L.length;const l=L[Math.min(k,L.length-1)],x=ITEMS[l[0]],a=INC_CELL[l[0]];
 const body=`<div class="prog"><span>ГТД …${INC.gtd.slice(-7)} · размещено</span><b>${Math.min(k,L.length)} / ${L.length}</b></div>${bar(pct(Math.min(k,L.length),L.length),'v')}<div style="height:10px"></div>
 ${done?`<div class="pc done"><span class="n">✓</span><div><b>Приход размещён полностью</b><small>${L.length} позиций по адресам, остатки ушли в 1С</small></div></div>`:`<div class="cam"><span>${SCN.half?'сканируйте ЯЧЕЙКУ '+a:'сканируйте ДЕТАЛЬ'}</span></div>
 <div class="pc now"><span class="n">${x.art.slice(3)}</span><div><b>${esc(x.n)}</b><small>${l[1]} ${x.u} · положить в</small><div style="margin-top:4px">${adr(a)}</div></div></div>
 <button class="bt v bigb" onclick="scanStep()">${SCN.half?'▣ Скан ячейки '+a:'▣ Скан детали '+x.art}</button>
 <button class="bt o bigb" onclick="scanWrong()">Положить в другую ячейку</button>`}
 ${SCN.log.slice(-3).reverse().map(s=>`<div class="pc ${s[2]?'err':'done'}"><span class="n">${s[2]?'!':'✓'}</span><div><b>${esc(s[0])}</b><small>${esc(s[1])}</small></div></div>`).join('')}`;
 return `<div class="phwrap">${phone('scan',body)}<div>${said('Мне что-то типа такого надо.','Это про авторазбор, который Платон показывал: принтер этикеток и телефон, которым наводят и считывают штрихкод.')}${hint('кладовщик сначала сканирует деталь, потом ячейку. Если ячейка не та, что предложила система, — можно, но система спросит причину и запомнит новый адрес. Без скана ячейки приход не закроется.')}<div class="box"><h3>Правила, которые держит телефон</h3><div class="rule"><b class="n">1</b><span>Не положить на полку, пока не оприходовано.</span></div><div class="rule"><b class="n">2</b><span>Не отдать клиенту без скана детали.</span></div><div class="rule"><b class="n">3</b><span>Зона считается заново раз в месяц — система сама ставит задачу.</span></div></div></div></div>`};

SC.pick=()=>{const r=REQ[PICK.req];const L=r.lines.map(l=>({x:ITEMS[l[0]],q:l[1]})).sort((a,b)=>(a.x.cell||'Z').localeCompare(b.x.cell||'Z'));
 const nxt=L.find(o=>PICK.done.indexOf(o.x.i)<0);
 const body=`<div class="prog"><span>${r.id} · ${esc(CL[r.c].n)}</span><b>${PICK.done.length} / ${L.length}</b></div>${bar(pct(PICK.done.length,L.length),'v')}<div class="note" style="margin:6px 0 10px">Маршрут по ячейкам — от ближней к дальней, без лишних кругов.</div>
 ${L.map((o,k)=>`<div class="pc ${PICK.done.indexOf(o.x.i)>=0?'done':o===nxt?'now':''}"><span class="n">${k+1}</span><div><b>${esc(o.x.n)}</b><small>${o.q} ${o.x.u} · </small>${adr(o.x.cell)}</div></div>`).join('')}
 ${PICK.err&&nxt?`<div class="pc err"><span class="n">!</span><div><b>Не та деталь</b><small>Отсканирован MG-05003 (фильтр масляный) вместо ${nxt?nxt.x.art:'детали из заказа'} — система не дала положить в заказ</small></div></div>`:''}
 ${nxt?`<button class="bt v bigb" onclick="pickNext()">▣ Скан: ${esc(nxt.x.n.split(',')[0])}</button><button class="bt o bigb" onclick="pickErr()">Отсканировать не ту деталь</button>`:`<button class="bt ${PICK.shipped?'g':'v'} bigb" onclick="pickShip()">${PICK.shipped?'Отгружено ✓':'Собрано → в зону отгрузки'}</button>`}`;
 return `<div class="phwrap">${phone('pick',body)}<div><div class="box"><h3>Заказ на сборку <small>${r.st}</small></h3><label class="lbl" style="margin-top:0">Выбрать заказ</label><select class="inp" onchange="PICK={req:+this.value,done:[],err:0,shipped:0};build()">${REQ.map((q,k)=>`<option value="${k}" ${k===PICK.req?'selected':''}>${q.id} · ${esc(CL[q.c].n)} · ${q.st}</option>`).join('')}</select>
 <div class="note">Оплаченные заказы приходят на телефон кладовщика сами. Пока все детали не отсканированы — кнопка «Собрано» не появится.</div></div>
 ${said('Поток людей постоянно, заявки по регионам, по городу — туда-сюда, и ты не успеваешь.','Поэтому сборка — по маршруту ячеек и со сканом: быстрее и без ошибок, даже если собирает новый человек.')}</div></div>`};

SC.recount=()=>{const L=RC.list;const nx=L.findIndex((o,k)=>RC.done.indexOf(k)<0);
 const body=`<div class="prog"><span>Пересчёт · стеллаж ${RC.rack}</span><b>${RC.done.length} / ${L.length}</b></div>${bar(pct(RC.done.length,L.length),'v')}<div style="height:10px"></div>
 ${L.map((o,k)=>{const x=ITEMS[o[0]];const d=RC.done.indexOf(k)>=0;const df=o[2]!==o[1];return `<div class="pc ${d?(df?'err':'done'):k===nx?'now':''}"><span class="n">${x.cell?x.cell.slice(5):'—'}</span><div><b>${esc(x.n)}</b><small>учёт ${o[1]}${d?' · факт '+o[2]+(df?' · расхождение '+(o[2]-o[1]>0?'+':'')+(o[2]-o[1]):' · сошлось'):''}</small></div></div>`}).join('')}
 ${nx>=0?`<button class="bt v bigb" onclick="rcStep()">▣ Скан ячейки и деталей</button>`:`<button class="bt ${RC.fixed?'g':'v'} bigb" onclick="rcFix()">${RC.fixed?'Акт ИНВ-042 проведён ✓':'Провести акт и закрыть стеллаж'}</button>`}`;
 return `<div class="phwrap">${phone('recount',body)}<div>${hint('пересчёт идёт стеллажами по 15–20 минут, магазин работает. Учётное количество кладовщик не видит до скана — так считают честно, а не «подгоняют».')}<div class="box"><h3>Задачи на пересчёт</h3><div class="kv"><span>Стеллаж B-05 · пневматика</span>${tag('сейчас','o')}</div><div class="kv"><span>Стеллаж A-04 · пневмоподушки</span>${tag('завтра')}</div><div class="kv"><span>Вся зона A · ежемесячно</span>${tag('28.12')}</div></div></div></div>`};

/* ================= ВНЕДРЕНИЕ И 1С ================= */
SC.c1=()=>{
 return said('Вот то, что вы мне сделаете — программа, она вот будет с ней как-то…','Полная синхронизация с 1С: учёт и бухгалтерия остаются в 1С, а работа склада и продаж — в портале.')+
 `<div class="g31"><div class="box"><h3>Журнал обмена <small>каждые 30 минут и по событию</small></h3>${tbl(['Когда','Куда','Что','Статус'],C1.map(e=>`<tr class="${e[3]==='warn'?'hl':''}"><td class="mono">${e[0]}</td><td class="mono">${e[1]}</td><td>${esc(e[2])}</td><td>${e[3]==='ok'?tag('ок','ok'):tag('ждёт','warn')}</td></tr>`))}
 <div class="btns"><button class="bt v" onclick="c1Sync()">Обменяться сейчас</button></div></div>
 <div><div class="box"><h3>Что куда идёт</h3>${[['Номенклатура, коды ТН ВЭД','↔'],['Цены и прайсы','← из 1С'],['Остатки по 2 складам','→ в 1С'],['Контрагенты по БИН','↔'],['Счета на оплату','→ в 1С'],['Оплаты из выписки','← из 1С'],['Реализации, ЭСФ','→ в 1С'],['Поступления по ГТД','→ в 1С'],['Перемещения','→ в 1С']].map(r=>`<div class="kv"><span>${r[0]}</span><b class="mono">${r[1]}</b></div>`).join('')}</div>
 <div class="box"><h3>Где что живёт</h3><div class="note" style="margin:0">В 1С — бухгалтерия, налоги, ЭСФ, зарплата. В портале — склад по ячейкам, заявки, сборка, магазин, аналитика. Двойного ввода нет: документ создаётся один раз.</div></div></div></div>`};

SC.order=()=>{const dz=zdone(),tot=zsku();
 return said('Мне сейчас просто не знаю, с чего начать. Не надо вот утром на месяц закрыть магазин?','Платон: «Нет, это убьёт бизнес. Начать с малого: утвердить функционал, взять стажёра, размечать по зонам, все новые приходы — сразу с адресом».')+
 strip([['Оцифровано',pct(dz,tot)+'%',fmt(dz)+' из '+fmt(tot)],['Неделя','2 из 3','идёт зона B'],['Стажёр','Бекзат','30 000 ₸ в неделю'],['Бюджет на порядок','≈ 200 тыс. ₸','стажёр + принтер + этикетки']])+
 `<div class="plan">${[['Неделя 1 · старт','Новые приходы — сразу с адресом. Печать наклеек на ячейки зоны A. Стажёр размечает зону A (ходовая, 1 120 позиций).',['принтер и этикетки на месте','ячейки зоны A подписаны','зона A пересчитана и в системе']],['Неделя 2 · ядро склада','Зоны B и C — тормоза, пневматика, двигатель, фильтры: то, что продаётся чаще всего. Сборка заказов только по скану.',['зона B — 940 позиций','зона C — 1 080 позиций','сборка без скана запрещена']],['Неделя 3 · хвосты','Зоны D и E — электрика, кузов, крупногабарит. Сверка с 1С, акт расхождений, первая ежемесячная инвентаризация по графику.',['зоны D и E','акт сверки с 1С','график пересчётов на год']]].map((w,k)=>`<div class="${k===1?'cur':''}"><h4>${w[0]}</h4><div class="note" style="margin:0 0 8px">${w[1]}</div>${w[2].map((c,j)=>`<div class="chk"><input type="checkbox" ${k===0||(k===1&&j===2)?'checked':''} onclick="return false"><span>${c}</span></div>`).join('')}</div>`).join('')}</div>
 <div class="g2" style="margin-top:16px"><div class="box"><h3>Оборудование <small>ориентир, цены уточнить</small></h3>${[['Термопринтер этикеток (Xprinter XP-365B или аналог)','25–35 тыс. ₸'],['Bluetooth-сканер штрихкодов (можно без него — камера телефона)','20–35 тыс. ₸'],['Термоэтикетки 58×40, 15 рулонов по 1 000','30–45 тыс. ₸'],['Ламинированные ярлыки на ячейки, 1 600 шт','15–25 тыс. ₸'],['Стажёр на 3 недели','90–120 тыс. ₸']].map(r=>`<div class="kv"><span>${r[0]}</span><b class="num">${r[1]}</b></div>`).join('')}<div class="kv"><span><b>Всего</b></span><b class="num">≈ 180–260 тыс. ₸</b></div></div>
 <div class="box"><h3>Кто что делает</h3><div class="rule"><b class="n">P</b><span><b>Pllato:</b> программа под ваш склад, адреса и этикетки, телефон кладовщика, обучение, регламент разметки, связь с 1С.</span></div><div class="rule"><b class="n">М</b><span><b>Магистраль:</b> стажёр клеит этикетки и сканирует по нашему регламенту, кладовщик принимает и собирает по скану.</span></div><div class="note">На встрече вы спросили, кто займётся автоматизацией на месте. Программу делаем мы, а движение на складе может делать только ваш человек — зато по готовым шагам, без догадок.</div></div></div>`};

SC.launch=()=>`<div class="strip"><div><small>Стандартный пакет: склад и продажи</small><b>2 000 000 ₸</b></div><div><small>Интеграция с 1С</small><b>800 000 ₸</b></div><div><small>Интернет-магазин и кабинет юрлица</small><b>800 000 ₸</b></div><div><small>Итого</small><b>3 600 000 ₸</b><i>без НДС</i></div></div>
 <div class="g2"><div class="box"><h3>Этапы и оплата <small>по перечислению</small></h3>${tbl(['Этап','Что получаете','>Доля','>Сумма'],[`<tr><td>Старт</td><td>Договор, сбор данных, утверждение функционала</td><td class="r">10%</td><td class="r">360 000 ₸</td></tr>`,`<tr><td>Показ</td><td>Весь функционал работает на ваших данных: склад, заявки, магазин, 1С</td><td class="r">45%</td><td class="r">1 620 000 ₸</td></tr>`,`<tr><td>Сдача</td><td>Полировка, приёмка, обучение, передача</td><td class="r">45%</td><td class="r">1 620 000 ₸</td></tr>`])}<div class="note">Срок — 4–6 недель с согласованием. 3 месяца сопровождения включены, дальше — 20 $/час по запросу.</div></div>
 <div class="box"><h3>Что дальше</h3><div class="kv"><span>Показ демо</span><b>пн 07.12, 17:30</b></div><div class="kv"><span>Созвон с семьёй и руководителями</span><b>≈ 14–16.12</b></div><div class="kv"><span>Исполнитель</span><span>ТОО «ELC ALMATY», без НДС</span></div><div class="kv"><span>Сервер</span><span>≈ 5 $/мес</span></div></div></div>`;

/* ================= ДЕЙСТВИЯ ================= */
const ACT={debt:'Напоминание о долге 412 000 ₸ ушло в WhatsApp бухгалтеру клиента, задача менеджеру на завтра.',xls:'Файл Excel сформирован — в демо скачивание не запускается.',analog:'Аналог есть: Астана 6 шт, ячейка B-02-3-06. Можно предложить клиенту вместо оригинала.',print1:'Этикетки отправлены на принтер склада Xprinter XP-365B.',printRack:'20 ярлыков ячеек стеллажа отправлены на печать.',wa:'Счёт и состав заказа отправлены клиенту в WhatsApp с номера компании.',scanpos:'Скан: втулка стабилизатора MG-03222 — добавлена в чек.',pdf:'PDF открывается в кабинете клиента — в демо файл не скачивается.'};
function act(k){toast(ACT[k]||'Готово.')}
function reoMake(){REO.made=1;C1.unshift(['сейчас','→ 1С','Заказ поставщику ЗП-2026-0312: '+ITEMS.filter(x=>x.qa+x.qk<=x.mn*1.2&&x.s90>0).length+' позиций, 4 поставщика','ok']);build();toast('Заказ поставщикам собран по брендам и ушёл в 1С как ЗП-2026-0312.')}
function staleAct(i){const x=ITEMS[i];toast(x.d>=180?`«${esc(x.n)}»: на сайте −20%, в карточке метка «распродажа». Через 30 дней — отчёт, продалось ли.`:`Предложение по «${esc(x.n)}» отправлено автопаркам, у которых эта модель автобуса.`)}
function incAcc(){INC.acc=1;build();toast('Приход принят по ГТД: количество сверено, ТН ВЭД и страна записаны в карточки.')}
function incPrint(){if(!INC.acc)return;INC.printed=1;build();toast('41 этикетка ушла на принтер. Дальше — размещение с телефона.')}
function movAcc(k){const m=MOV[k];m.st='принято';m.diff='сошлось по всем позициям';m.lines.forEach(l=>{ITEMS[l[0]].qk+=l[1];ITEMS[l[0]].qa=Math.max(0,ITEMS[l[0]].qa-l[1])});C1.unshift(['сейчас','→ 1С','Перемещение '+m.id+' Астана → Актобе принято','ok']);build();toast(m.id+' принято в Актобе по скану. Остатки филиала обновились.')}
function movReq(){MREQ.sent=1;build();toast('Заявка Актобе пришла в Астану — кладовщик соберёт её по ячейкам как обычный заказ.')}
function zoneGo(k){const z=ZONES[k];z.done=Math.min(z.sku,z.done+120);build();toast(`Зона ${z.z}: ещё 120 позиций с адресом и этикеткой. Всего оцифровано ${fmt(zdone())}.`)}
function dealNext(){const r=REQ[SELR];const i=STAGES.indexOf(r.st);if(i>=STAGES.length-1)return;r.st=STAGES[i+1];
 if(r.st==='резерв')r.lines.forEach(l=>ITEMS[l[0]].res+=l[1]);
 if(r.st==='счёт'){r.inv=r.inv||'СЧ-2026-4415';C1.unshift(['сейчас','→ 1С','Счёт '+r.inv+' для '+CL[r.c].n,'ok'])}
 if(r.st==='оплачен')C1.unshift(['сейчас','← 1С','Оплата по '+r.inv+' из выписки','ok']);
 if(r.st==='собран')PICK={req:SELR,done:r.lines.map(l=>l[0]),err:0,shipped:0};
 if(r.st==='отгружен'){r.lines.forEach(l=>{const x=ITEMS[l[0]];x.qa=Math.max(0,x.qa-l[1]);x.res=Math.max(0,x.res-l[1])});C1.unshift(['сейчас','→ 1С','Реализация по '+r.inv+', ЭСФ в очереди','ok'])}
 build();toast({'резерв':'Товар зарезервирован — другой клиент его не купит.','счёт':'Счёт создан в 1С и отправлен клиенту — PDF ниже.','оплачен':'Оплата пришла из выписки и сама привязалась к счёту.','собран':'Кладовщик собрал заказ по ячейкам со сканом.','отгружен':'Отгружено по скану. Реализация ушла в 1С, остатки списаны.'}[r.st])}
function posPay(){if(POS.paid)return;POS.paid=1;POS.lines.forEach(l=>ITEMS[l[0]].qa=Math.max(0,ITEMS[l[0]].qa-l[1]));build();toast('Чек пробит через ОФД, оплата: '+POS.pay+'. Остатки списаны с ячеек.')}
function shopAdd(i){SHOP.cart[i]=(SHOP.cart[i]||0)+1;SHOP.sent=0;build();toast(`«${esc(ITEMS[i].n)}» в корзине.`)}
function shopOrder(){const ks=Object.keys(SHOP.cart);if(!ks.length)return;const id='З-'+(1842+REQ.length-6);const sh=(document.getElementById('shipSel')||{}).value||'Самовывоз, Астана';
 REQ.unshift({id,c:SHOP.client,src:'сайт',t:'сейчас',lines:ks.map(i=>[+i,SHOP.cart[i]]),st:'новая',inv:'',ship:sh});SELR=0;SHOP.sent=1;SHOP.order=id;SHOP.cart={};build();toast(`Заказ ${id} отправлен. У менеджера он уже в «Заявках юрлиц», клиент видит его в кабинете.`)}
function repeatOrd(id){const r=REQ.find(q=>q.id===id);r.lines.forEach(l=>SHOP.cart[l[0]]=(SHOP.cart[l[0]]||0)+l[1]);SHOP.sent=0;go('shop');toast('Заказ '+id+' скопирован в корзину — можно поправить количество.')}
function scanStep(){const L=INC.lines;if(SCN.step>=L.length)return;const l=L[SCN.step],x=ITEMS[l[0]];
 if(!SCN.half){SCN.half=1;build();toast('Деталь опознана: '+esc(x.n)+'. Теперь — ячейка.');return}
 SCN.half=0;SCN.step++;SCN.log.push([x.n,'→ '+INC_CELL[l[0]]+' · '+l[1]+' '+x.u,0]);x.cell=x.cell||INC_CELL[l[0]];if(SCN.step>=L.length){INC.placed=1;C1.unshift(['сейчас','→ 1С','Поступление по ГТД '+INC.gtd+' размещено, остатки','ok'])}build()}
function scanWrong(){const l=INC.lines[SCN.step];if(!l)return;SCN.log.push(['Ячейка B-02-3-09 вместо '+INC_CELL[l[0]],'система спросила причину: «место занято» — новый адрес запомнен',1]);build();toast('Кладовщик положил в другую ячейку — система запомнила новый адрес и причину.')}
function pickNext(){const r=REQ[PICK.req];const L=r.lines.map(l=>ITEMS[l[0]]).sort((a,b)=>(a.cell||'Z').localeCompare(b.cell||'Z'));const n=L.find(x=>PICK.done.indexOf(x.i)<0);if(n){PICK.done.push(n.i);PICK.err=0}build()}
function pickErr(){PICK.err=1;build();toast('Не та деталь — система не дала положить её в заказ.')}
function pickShip(){PICK.shipped=1;const r=REQ[PICK.req];if(STAGES.indexOf(r.st)<4)r.st='собран';build();toast('Заказ '+r.id+' собран и лежит в зоне отгрузки. Менеджер видит статус «собран».')}
function rcStep(){const k=RC.list.findIndex((o,j)=>RC.done.indexOf(j)<0);if(k>=0)RC.done.push(k);build()}
function rcFix(){RC.fixed=1;ZONES[1].done=Math.min(ZONES[1].sku,ZONES[1].done+22);build();toast('Акт ИНВ-042: картридж осушителя −1. Стеллаж B-05 закрыт, зона B оцифрована дальше.')}
function c1Sync(){C1.unshift(['сейчас','↔ 1С','Обмен: остатки 2 склада, 3 новых контрагента, прайс без изменений','ok']);build();toast('Обмен с 1С выполнен.')}

/* ================= КАРКАС ================= */
function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${esc(k)}')"><div class="rav">${v.av}</div><div><b>${esc(k)}</b><span>${esc(v.n)} · ${esc(v.note)}</span></div></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option>${esc(k)}</option>`).join('');
 const g=document.getElementById('glbar');if(g)g.innerHTML=bars('A-03-2-04').replace(/^<svg[^>]*>|<\/svg>$/g,'');if(g)g.setAttribute('viewBox','0 0 120 54'),g.setAttribute('preserveAspectRatio','none')}
function enter(k){role=ROLES[k]?k:'Владелец';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');document.getElementById('rsel').value=role;document.getElementById('me').textContent=ROLES[role].av;if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role;if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`Роль <b>${esc(role)}</b>: ${esc(ROLES[role].note)}.`)}
function buildRail(){const secs=SEC.filter(s=>s.sub.some(x=>allowed(x[0])));
 document.getElementById('rail').innerHTML=secs.map(s=>`<a class="ri ${s.k===SECOF[cur]?'on':''}" onclick="go('${s.sub.find(x=>allowed(x[0]))[0]}')">${s.n}</a>`).join('');
 const S=SEC.find(x=>x.k===SECOF[cur]);
 document.getElementById('stops').innerHTML=`<div class="ln">${S.sub.filter(x=>allowed(x[0])).map(x=>`<div class="stp ${x[0]===cur?'on':''}" onclick="go('${x[0]}')"><i></i><span>${esc(x[1])}</span></div>`).join('')}</div>`;
 document.getElementById('crumb').innerHTML=`${esc(S.n)} / <b>${esc(SUBN[cur])}</b> · ${esc(role)}, ${esc(ROLES[role].n)}`}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];buildRail();document.getElementById('ttl').textContent=SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();try{history.replaceState(null,'','?s='+cur)}catch(e){}}
function go(k){if(!allowed(k)){toast('Этой роли раздел недоступен — так работают права. Переключите роль.');return}cur=k;build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(m){const t=document.getElementById('toast');t.innerHTML=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6500)}
const TOUR=[
 ['dash','Владелец','1 · Пульт: деньги на складе, что заканчивается, что лежит мёртвым грузом, сколько склада уже в порядке.'],
 ['shop','Клиент · юрлицо','2 · Снабженец автопарка ищет по OEM, видит свой оптовый прайс и остаток в Астане и Актобе.',()=>{SHOP.q='';shopAdd(18);shopAdd(19);shopAdd(0)}],
 ['shop','Клиент · юрлицо','3 · Оформляет заказ сам — без звонка.',()=>shopOrder()],
 ['reqs','Менеджер по продажам','4 · Заказ уже в заявках у менеджера — с ценами клиента и остатками.'],
 ['deal','Менеджер по продажам','5 · Резерв → счёт в 1С одной кнопкой.',()=>{SELR=0;dealNext();dealNext()}],
 ['deal','Менеджер по продажам','6 · Оплата пришла из выписки и сама привязалась к счёту.',()=>dealNext()],
 ['pick','Кладовщик','7 · Кладовщик собирает по маршруту ячеек и сканирует каждую деталь.',()=>{PICK={req:0,done:[],err:0,shipped:0};pickNext();pickNext()}],
 ['pick','Кладовщик','8 · Не та деталь — телефон не даст положить её в заказ.',()=>pickErr()],
 ['c1','Менеджер по продажам','9 · В 1С ушли счёт, оплата, реализация — без двойного ввода.'],
 ['income','Владелец','10 · Приход по ГТД: ТН ВЭД и страна происхождения — в карточку и в 1С.',()=>{incAcc();incPrint()}],
 ['map','Владелец','11 · Карта склада 2 400 м²: что уже размечено, что в работе.'],
 ['order','Владелец','12 · План на 3 недели: стажёр, зоны, оборудование — магазин не закрываем.']
];
let ti=-1,tRun=false,tTo=null;function tour(){if(tRun){tRun=false;clearTimeout(tTo);return}tRun=true;ti=-1;step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast('Сценарий закончен — всё можно нажимать самому.');return}const [k,r,m,f]=TOUR[ti];if(role!==r){role=r;document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role}cur=k;build();window.scrollTo(0,0);if(f){try{f()}catch(e){}}setTimeout(()=>toast('<b>'+m+'</b>'),40);tTo=setTimeout(step,6000)}
function stopTour(){tRun=false;clearTimeout(tTo)}
(function(){renderRoles();document.getElementById('rsel').addEventListener('change',e=>switchRole(e.target.value));document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeM();stopTour()}});
 let q='';try{q=new URLSearchParams(location.search).get('s')||''}catch(e){}
 if(q&&SECOF[q]){const pref={scan:'Кладовщик',pick:'Кладовщик',recount:'Кладовщик',shop:'Клиент · юрлицо',cab:'Клиент · юрлицо',branch:'Филиал Актобе'};const r=pref[q]||'Владелец';cur=q;enter(r)}})();
