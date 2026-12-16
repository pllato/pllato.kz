// ПетроЛайн — демо для поставщика оборудования АЗС и нефтебаз (Виктор). Компания, клиенты, люди и цифры вымышленные.
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const fmt=n=>new Intl.NumberFormat('ru-RU').format(Math.round(n||0));
const tg=n=>fmt(n)+' ₸';
const mln=n=>((n||0)/1e6).toLocaleString('ru-RU',{maximumFractionDigits:1})+' млн ₸';
const pct=(a,b)=>b?Math.round(a/b*100):0;
const bar=(w,c)=>`<div class="bar ${c||''}"><i style="width:${Math.max(2,Math.min(100,w))}%"></i></div>`;
const said=(q,a)=>`<div class="said"><b>ВИКТОР, ВСТРЕЧА 16.12</b><i>«${q}»</i>${a?`<div class="sa">${a}</div>`:''}</div>`;
const tbl=(h,rows)=>`<div class="tw"><table class="t"><thead><tr>${h.map(x=>`<th${x[0]==='>'?' class="r"':''}>${x.replace(/^>/,'')}</th>`).join('')}</tr></thead><tbody>${rows.join('')||`<tr><td colspan="${h.length}" class="muted">Пока пусто</td></tr>`}</tbody></table></div>`;
const strip=a=>`<div class="strip">${a.map(x=>`<div class="${x[3]||''}"><small>${x[0]}</small><b>${x[1]}</b>${x[2]?`<i>${x[2]}</i>`:''}</div>`).join('')}</div>`;
const hint=t=>`<div class="hint"><b>Как это работает:</b> ${t}</div>`;
const tag=(t,c)=>`<span class="tg ${c||''}">${t}</span>`;
const head=(t,s)=>`<div class="ph1">${t}</div><div class="psub">${s}</div>`;
const TODAY='16.12.2026';
const nowT=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};

/* ---------- номенклатура: срез из ~1 000 позиций ----------
 [арт, наименование, синонимы, группа, ед, себестоимость, цена прайса, остаток, ячейка, срок поставки (дн), дней без движения, поставщик] */
const NOM0=[
 ['TRK-24','ТРК «Нара-27М», 2 вида топлива, 4 рукава',['колонка','трк нара','топливораздаточная колонка','нара 27'],'ТРК',  'шт',4900000,6400000,0,'',35,0,'Россия, завод'],
 ['TRK-48','ТРК «Шельф-100», 4 вида топлива, 8 рукавов',['колонка шельф','трк 8 рукавов','многопродуктовая колонка'],'ТРК','шт',9200000,11800000,1,'A-01',45,150,'Россия, завод'],
 ['TRK-LPG','ТРК для АГЗС (пропан-бутан), 2 рукава',['газовая колонка','агзс','колонка газ'],'ТРК','шт',5600000,7300000,0,'',40,0,'Италия, дистрибьютор'],
 ['PMP-SUB','Насос погружной 1,5 л.с. для резервуара',['погружной насос','субмерсибл','насос в резервуар','red jacket'],'Насосы','шт',1150000,1520000,3,'A-02',21,40,'США, дистрибьютор'],
 ['PMP-SLV','Насос сливной самовсасывающий 80 м³/ч',['сливной насос','насос слива','самовсасывающий'],'Насосы','шт',880000,1160000,1,'A-03',25,60,'Россия'],
 ['PMP-KM','Насосный агрегат КМ-100 для нефтебазы',['км-100','насос налива','агрегат нефтебаза'],'Насосы','шт',1420000,1890000,0,'',28,0,'Россия'],
 ['RGS-25','Резервуар РГС-25, двустенный, подземный',['емкость 25','резервуар 25 кубов','ргс 25'],'Резервуары','шт',6800000,8900000,0,'',60,0,'Казахстан, завод'],
 ['RGS-50','Резервуар РГС-50, двустенный',['емкость 50','резервуар 50 кубов','ргс 50'],'Резервуары','шт',11200000,14600000,0,'',70,0,'Казахстан, завод'],
 ['LVL-PRB','Уровнемер магнитострикционный (зонд), 3 м',['зонд','уровнемер','измерительный зонд','pmp зонд'],'Уровнемеры и датчики','шт',640000,860000,6,'B-01',30,35,'Россия'],
 ['SNS-USS','Датчик утечки межстенного пространства (УСС)',['усс','датчик усс','усс-1','сигнализатор утечки','датчик межстенки','датчик утечек','датч. усс'],'Уровнемеры и датчики','шт',96000,138000,14,'B-02',20,210,'Россия'],
 ['LVL-SYS','Система измерения уровня на 4 резервуара (контроллер + ПО)',['система уровня','контроллер уровня','сиу'],'Уровнемеры и датчики','компл',2100000,2850000,1,'B-03',30,200,'Россия'],
 ['SNS-WTR','Датчик подтоварной воды',['датчик воды','подтоварная вода','датч воды'],'Уровнемеры и датчики','шт',58000,84000,22,'B-04',20,320,'Россия'],
 ['FLM-PPO','Счётчик жидкости ППО-40 (овальные шестерни)',['ппо','счетчик ппо','расходомер ппо','счётчик топлива'],'Счётчики','шт',420000,590000,4,'B-05',30,55,'Россия'],
 ['FLM-COR','Массомер кориолисовый Ду50',['кориолис','массомер','массовый расходомер'],'Счётчики','шт',3900000,5100000,0,'',50,0,'Германия, дистрибьютор'],
 ['FLT-FTO','Фильтр тонкой очистки ФТО-60 с сепаратором воды',['фто','фильтр сепаратор','фто-60'],'Фильтры','шт',210000,298000,9,'C-01',20,70,'Россия'],
 ['FLT-CRT','Картридж фильтрующий 10 мкм',['картридж','фильтроэлемент','элемент фильтра'],'Фильтры','шт',14500,24000,140,'C-02',14,12,'Россия'],
 ['DRN-MS','Муфта сливная МС-80 с крышкой',['мс-80','мс 80','сливная муфта','муфта слива'],'Сливные устройства','шт',68000,99000,18,'C-03',20,90,'Россия'],
 ['DRN-KD','Клапан дыхательный совмещённый СМДК-50',['смдк','дыхательный клапан','кдс','смдк-50'],'Сливные устройства','шт',125000,178000,7,'C-04',25,190,'Россия'],
 ['DRN-OP','Огнепреградитель ОП-50',['оп-50','огнепреградитель','огневой предохранитель'],'Сливные устройства','шт',42000,63000,25,'C-05',20,400,'Россия'],
 ['NZL-ZVA','Пистолет раздаточный 21 мм с автоотсечкой',['пистолет','кран раздаточный','zva','зва','раздаточный пистолет'],'Пистолеты и шланги','шт',118000,165000,26,'D-01',18,25,'Германия, дистрибьютор'],
 ['HSE-4M','Шланг раздаточный 3/4", 4 м, с муфтами',['рукав','шланг','шланг трк'],'Пистолеты и шланги','шт',46000,69000,34,'D-02',18,30,'Италия'],
 ['SWV-BRK','Разрывная муфта 3/4"',['разрывная муфта','сейфбрейк','брейк'],'Пистолеты и шланги','шт',52000,78000,11,'D-03',18,45,'Италия'],
 ['CTR-TRK','Контроллер управления ТРК на 8 рукавов',['контроллер','ку трк','кутрк','блок управления колонками'],'Контроллеры и ПО','шт',520000,720000,2,'E-01',21,80,'Россия'],
 ['SW-AZS','ПО управления АЗС, лицензия на объект',['по азс','программа азс','софт азс'],'Контроллеры и ПО','лиц',380000,560000,0,'',3,0,'разработчик ПО'],
 ['POS-TRM','Терминал оплаты с топливными картами',['терминал','топливная карта','пос'],'Контроллеры и ПО','шт',690000,940000,0,'',30,0,'Казахстан'],
 ['KIP-MAN','Манометр МП-100, 0–1,6 МПа',['манометр','мп-100'],'КИПиА','шт',9800,15500,60,'E-02',10,280,'Россия'],
 ['KIP-GAS','Газоанализатор стационарный (довзрывные концентрации)',['газоанализатор','сигнализатор загазованности','дкв'],'КИПиА','шт',310000,445000,2,'E-03',25,240,'Россия'],
 ['SP-BRD','Плата управления для ТРК «Нара»',['плата','блок управления нара','плата нара'],'Запчасти','шт',280000,410000,3,'F-01',30,60,'Россия, завод'],
 ['SP-GEN','Генератор импульсов (датчик расхода) ТРК',['генератор импульсов','гиу','датчик расхода трк'],'Запчасти','шт',74000,112000,8,'F-02',21,50,'Россия'],
 ['SP-VLV','Клапан электромагнитный ТРК 3/4"',['электроклапан','соленоид','клапан трк'],'Запчасти','шт',56000,86000,12,'F-03',21,75,'Россия'],
 ['SP-MON','Моноблок насосный ТРК (запасной)',['моноблок','насосный блок трк'],'Запчасти','шт',390000,560000,4,'F-04',30,260,'Россия'],
 ['SRV-MNT','Монтаж ТРК (за единицу)',['монтаж колонки','установка трк'],'Услуги','усл',180000,320000,0,'',0,0,'своя бригада'],
 ['SRV-PNR','Пусконаладочные работы, объект',['пнр','пусконаладка','наладка'],'Услуги','усл',420000,780000,0,'',0,0,'своя бригада'],
 ['SRV-TO','Техническое обслуживание АЗС, выезд',['то','обслуживание','сервисный выезд'],'Услуги','усл',45000,95000,0,'',0,0,'своя бригада'],
 ['SRV-CAL','Поверка счётчиков и уровнемеров (организация)',['поверка','калибровка','метрология'],'Услуги','усл',60000,110000,0,'',0,0,'метрологи, партнёр']
];
const GROUPS=['ТРК','Насосы','Резервуары','Уровнемеры и датчики','Счётчики','Фильтры','Сливные устройства','Пистолеты и шланги','Контроллеры и ПО','КИПиА','Запчасти','Услуги'];
const MGRS=['Айгерим','Данияр','Ерлан'];
const ENGS=['Сергей К.','Нурлан Т.','Артём В.'];
const STG=['Лид','Квалификация','Обследование и ТЗ','КП отправлено','Переговоры','Договор и счёт','Выиграна'];
const PSTG=['Поставка','Монтаж','ПНР','Сдача','Сервис'];

function seed(){
 return {
  v:3,
  nom:NOM0.map((a,i)=>({i,art:a[0],n:a[1],syn:a[2].slice(),g:a[3],u:a[4],c:a[5],p:a[6],st:a[7],cell:a[8],lead:a[9],idle:a[10],sup:a[11],svc:a[3]==='Услуги',promo:0})),
  cl:[
   {i:0,n:'Сеть АЗС «Жол Ойл»',t:'Сеть АЗС, 14 станций',city:'Алматы',who:'Бакытжан Омаров, техдиректор',ph:'+7 701 *** 12 40',mgr:'Айгерим'},
   {i:1,n:'Нефтебаза «Степь-Терминал»',t:'Нефтебаза, налив 4 эстакады',city:'Караганда',who:'Олег Ветров, главный механик',ph:'+7 702 *** 33 18',mgr:'Данияр'},
   {i:2,n:'Агрохолдинг «Кен Дала»',t:'Свои заправки на 6 отделениях',city:'Костанай',who:'Марат Жумабаев, зам. по технике',ph:'+7 705 *** 90 11',mgr:'Айгерим'},
   {i:3,n:'ТОО «КазТрансЛогистик»',t:'Ведомственная АЗС автопарка',city:'Шымкент',who:'Азамат Сеитов, начальник гаража',ph:'+7 707 *** 45 02',mgr:'Данияр'},
   {i:4,n:'Аэропорт «Северный», служба ГСМ',t:'Склад авиатоплива',city:'Петропавловск',who:'Игорь Литвинов, начальник ГСМ',ph:'+7 777 *** 61 70',mgr:'Айгерим'},
   {i:5,n:'Сеть АЗС «Нур Петрол»',t:'Сеть АЗС, 9 станций',city:'Астана',who:'Ринат Ахметов, закупки',ph:'+7 701 *** 77 25',mgr:'Ерлан'},
   {i:6,n:'ТОО «ЮгСтройМаш»',t:'Карьерная техника, мини-АЗС',city:'Тараз',who:'Талгат Ермеков, директор',ph:'+7 708 *** 14 88',mgr:'Ерлан'},
   {i:7,n:'АЗС «Береке»',t:'Частная АЗС',city:'Талдыкорган',who:'Самат Нуриев, владелец',ph:'+7 776 *** 02 39',mgr:'Данияр'}
  ],
  deals:[
   {id:'С-214',cl:0,ttl:'Реконструкция АЗС №14: колонки, насосы, система уровня',st:4,mgr:'Айгерим',next:'17.12 · согласовать скидку с техдиректором',created:'02.11',lines:[[0,2,5],[3,4,3],[10,1,0],[9,8,0],[31,2,0],[32,1,0]],kp:'КП-0412'},
   {id:'С-215',cl:2,ttl:'Мини-АЗС на элеваторе отделения №5',st:3,mgr:'Айгерим',next:'18.12 · звонок по КП',created:'20.11',lines:[[6,1,0],[0,1,3],[3,1,0],[8,1,0],[9,2,0],[16,1,0],[31,1,0],[32,1,0]],kp:'КП-0418'},
   {id:'С-216',cl:1,ttl:'Замена насосов налива и счётчиков, эстакада 2',st:2,mgr:'Данияр',next:'19.12 · выезд на обследование',created:'01.12',lines:[[5,2,0],[12,2,0],[14,2,0]]},
   {id:'С-217',cl:3,ttl:'Договор ТО на 2027 год: 12 выездов + поверка',st:5,mgr:'Данияр',next:'17.12 · подписание договора',created:'25.11',lines:[[33,12,10],[34,2,0]],kp:'КП-0409'},
   {id:'С-218',cl:5,ttl:'Пистолеты, шланги и разрывные муфты на 9 станций',st:1,mgr:'Ерлан',next:'17.12 · уточнить количество по станциям',created:'10.12',lines:[[19,18,0],[20,18,0],[21,18,0]]},
   {id:'С-219',cl:6,ttl:'Контейнерная мини-АЗС для карьера',st:0,mgr:'Ерлан',next:'18.12 · квалификация: бюджет, сроки',created:'15.12',lines:[]},
   {id:'С-220',cl:4,ttl:'Массомеры и фильтры для склада ГСМ',st:3,mgr:'Айгерим',next:'21.12 · ответ по КП',created:'27.11',lines:[[13,2,0],[14,4,0],[15,20,0]],kp:'КП-0415'},
   {id:'С-211',cl:7,ttl:'Замена плат управления и ТО колонок',st:6,mgr:'Данияр',next:'проект П-33',created:'30.10',lines:[[27,2,0],[33,2,0]],kp:'КП-0398',proj:'П-33'}
  ],
  projs:[
   {id:'П-31',cl:0,ttl:'АЗС №9 «Жол Ойл» · реконструкция под ключ',amt:38600000,cost:27900000,paid:30800000,stg:2,start:96,plan:[[96,175],[176,280],[281,356],[357,365],[366,730]],tasks:[['Поставка 4 ТРК и насосов',1],['Монтаж колонок и трубопроводов',1],['ПНР: система уровня, контроллер ТРК',0],['Поверка счётчиков',0],['Обучение операторов',0]],used:[[8,2],[19,8],[22,1]]},
   {id:'П-32',cl:2,ttl:'Нефтесклад отделения №3 «Кен Дала»',amt:22400000,cost:16100000,paid:22400000,stg:3,start:71,plan:[[71,150],[151,250],[251,330],[331,352],[353,718]],tasks:[['Поставка резервуара и ТРК',1],['Монтаж',1],['ПНР',1],['Акт сдачи',0]],used:[[15,2],[16,2]]},
   {id:'П-33',cl:7,ttl:'АЗС «Береке» · замена плат и ТО',amt:1010000,cost:650000,paid:500000,stg:1,start:338,plan:[[338,345],[346,354],[355,358],[359,362],[363,728]],tasks:[['Поставка плат',1],['Замена плат',0],['Проверка и ТО',0]],used:[]}
  ],
  to:[
   {i:0,cl:0,obj:'14 станций',per:'ежемесячно',next:'22.12',sum:9800000,till:'31.12.2026',st:'продление'},
   {i:1,cl:3,obj:'1 станция',per:'ежемесячно',next:'—',sum:1360000,till:'новый, с 01.01.2027',st:'на подписи'},
   {i:2,cl:1,obj:'нефтебаза, 4 эстакады',per:'ежеквартально',next:'14.01',sum:4200000,till:'31.03.2027',st:'действует'},
   {i:3,cl:2,obj:'6 отделений',per:'раз в 2 месяца',next:'09.01',sum:3600000,till:'30.06.2027',st:'действует'}
  ],
  reqs:[
   {id:'СЗ-118',cl:0,obj:'АЗС №3',iss:'ТРК №2 не отпускает АИ-95, ошибка по датчику расхода',pr:'срочно',eng:'Сергей К.',st:1,d:'16.12'},
   {id:'СЗ-117',cl:5,obj:'Станция Сарыарка',iss:'Подтекает пистолет на 4-м рукаве',pr:'обычно',eng:'',st:0,d:'16.12'},
   {id:'СЗ-116',cl:1,obj:'Эстакада 1',iss:'Плановое ТО: фильтры, клапаны, проверка налива',pr:'план',eng:'Нурлан Т.',st:2,d:'15.12'},
   {id:'СЗ-115',cl:2,obj:'Отделение №2',iss:'Уровнемер показывает 0 по резервуару №1',pr:'срочно',eng:'Артём В.',st:3,d:'12.12',act:'Заменён зонд LVL-PRB, калибровка, работает'}
  ],
  cold:[
   {n:'Сеть АЗС «Сапар»',city:'Алматы',t:'сеть АЗС, 6 станций',st:'new',note:''},
   {n:'ТОО «Иртыш Нефтепродукт»',city:'Павлодар',t:'нефтебаза',st:'new',note:''},
   {n:'АО «КарагандаУголь Транс»',city:'Караганда',t:'ведомственная АЗС',st:'callback',note:'перезвонить 17.12 после 15:00, главный механик в отпуске'},
   {n:'Сеть АЗС «Алтын Жол»',city:'Тараз',t:'сеть АЗС, 4 станции',st:'noans',note:'2 попытки'},
   {n:'ТОО «Агро-Север»',city:'Петропавловск',t:'свои заправки',st:'new',note:''},
   {n:'ТОО «Каспий Ойл Сервис»',city:'Атырау',t:'нефтебаза',st:'refuse',note:'работают с другим поставщиком до 2028'},
   {n:'ТОО «Мегастрой»',city:'Астана',t:'стройка, мини-АЗС',st:'new',note:''},
   {n:'Сеть АЗС «Нұрлы Жол»',city:'Кызылорда',t:'сеть АЗС, 5 станций',st:'new',note:''},
   {n:'ТОО «ШымкентАвтоТранс»',city:'Шымкент',t:'автопарк, АЗС',st:'new',note:''},
   {n:'ТОО «Талас Агро»',city:'Тараз',t:'свои заправки',st:'new',note:''}
  ],
  calls:[['16.12','Айгерим','Агрохолдинг «Кен Дала»','разговор, КП получили',6],['16.12','Ерлан','ТОО «ЮгСтройМаш»','интерес — лид',9],['16.12','Ерлан','Сеть АЗС «Алтын Жол»','не ответили',0],['15.12','Данияр','Нефтебаза «Степь-Терминал»','назначен выезд 19.12',5],['15.12','Айгерим','Сеть АЗС «Жол Ойл»','обсудили скидку',12]],
  stat:{'Айгерим':{calls:142,meet:11,kp:9,won:41200000,marg:12400000},'Данияр':{calls:118,meet:8,kp:7,won:23600000,marg:6900000},'Ерлан':{calls:64,meet:2,kp:1,won:0,marg:0}},
  chat:{0:[{me:0,t:'Добрый день! Получили КП по АЗС №14. Можно ещё скидку на колонки?',h:'15.12 11:02',ch:'WA'},{me:1,t:'Бакытжан, здравствуйте! Посчитаю варианты и пришлю сегодня.',h:'15.12 11:10',ch:'WA'}],2:[{me:1,t:'Марат, добрый день! Отправил КП-0418 по мини-АЗС на элеваторе.',h:'20.11 16:40',ch:'mail'},{me:0,t:'Получил, смотрим с агрономами по срокам. Резервуар успеете до посевной?',h:'16.12 09:25',ch:'WA'}],4:[{me:1,t:'Игорь, КП по массомерам — во вложении. Срок поставки 50 дней.',h:'27.11 12:00',ch:'mail'}]},
  kps:[],
  appr:[{id:'СГ-07',deal:'С-214',what:'Скидка 5% на ТРК «Нара-27М» (выше лимита менеджера 3%)',who:'Айгерим',st:0}],
  moves:[['15.12','Приход','FLT-CRT',60,'C-02','поставщик, накл. 4471'],['14.12','Списание на проект','LVL-PRB',2,'B-01','П-31'],['12.12','Списание на сервис','LVL-PRB',1,'B-01','СЗ-115'],['10.12','Перемещение','DRN-MS',4,'C-03','из C-05']],
  ev:[
   {d:'16.12',t:'18:00',k:'встреча',x:'Zoom с Pllato: показ демо системы',who:'Виктор'},
   {d:'17.12',t:'10:00',k:'звонок',x:'«Жол Ойл»: скидка по АЗС №14 (С-214)',who:'Айгерим',ref:'С-214'},
   {d:'17.12',t:'11:30',k:'подписание',x:'«КазТрансЛогистик»: договор ТО на 2027 (С-217)',who:'Данияр',ref:'С-217'},
   {d:'17.12',t:'15:00',k:'звонок',x:'«КарагандаУголь Транс»: перезвонить',who:'Ерлан'},
   {d:'18.12',t:'09:00',k:'выезд',x:'АЗС №9: ПНР системы уровня (П-31)',who:'Сергей К.',ref:'П-31'},
   {d:'18.12',t:'14:00',k:'оплата',x:'Ожидается оплата «Береке» 510 000 ₸',who:'финдиректор'},
   {d:'19.12',t:'10:00',k:'выезд',x:'«Степь-Терминал»: обследование эстакады 2 (С-216)',who:'Данияр',ref:'С-216'},
   {d:'22.12',t:'09:00',k:'выезд',x:'ТО «Жол Ойл»: 4 станции',who:'Нурлан Т.'}
  ],
  c1:[['16.12 09:00','из 1С','Номенклатура и остатки: 1 014 позиций','ок'],['15.12 17:20','в 1С','Счёт на оплату № 0412 («Жол Ойл»)','ок'],['15.12 12:05','в 1С','Реализация П-32 · акт ПНР','ок'],['14.12 18:00','из 1С','Поступления денег: 3 платежа','ок']],
  fin:{plan:[38,40,42,45,48,52,55,55,50,48,46,60],fact:[31,36,44,39,51,47,58,53,49,45,52,27],varp:0.71,fixed:9.8},
  set:{maxDisc:3,ownDisc:10,floor:20,bonus:4,meetB:5000,vat:1},
  seq:{kp:420,deal:221,req:119,proj:34,appr:8},
  dep:{'С-211':500000}
 };
}
let S;
function load(){try{const r=JSON.parse(localStorage.getItem('azsv-demo')||'null');if(r&&r.v===3){S=r;return}}catch(e){}S=seed()}
function save(){try{localStorage.setItem('azsv-demo',JSON.stringify(S))}catch(e){}}
load();
const N=i=>S.nom[i];
const CL=i=>S.cl[i];
const dealOf=id=>S.deals.find(d=>d.id===id);
const projOf=id=>S.projs.find(p=>p.id===id);
/* расчёт строки и сделки */
function lineCalc(l){const it=N(l[0]),q=l[1],d=l[2]||0,price=it.p*(1-(it.promo||0)/100),sum=price*q*(1-d/100),cost=it.c*q;return{it,q,d,price,sum,cost,marg:sum-cost,avail:it.svc?'услуга':(it.st>=q?'в наличии':(it.st>0?`есть ${it.st}, остальное ${it.lead} дн.`:`под заказ ${it.lead} дн.`)),late:!it.svc&&it.st<q?it.lead:0}}
function dealCalc(d){let sum=0,cost=0,lead=0;(d.lines||[]).forEach(l=>{const r=lineCalc(l);sum+=r.sum;cost+=r.cost;lead=Math.max(lead,r.late)});const vat=S.set.vat?sum*0.16:0;return{sum,cost,marg:sum-cost,mp:sum?Math.round((sum-cost)/sum*100):0,lead,vat,total:sum+vat}}
/* поиск по названию, артикулу и синонимам — «датчик УСС» найдётся как ни записан */
const norm=s=>String(s||'').toLowerCase().replace(/ё/g,'е').replace(/[.,\-"«»()]/g,' ').replace(/\s+/g,' ').trim();
function findNom(q){q=norm(q);if(!q)return S.nom.slice();const ws=q.split(' ');return S.nom.filter(it=>{const hay=norm([it.n,it.art,it.g].concat(it.syn).join(' '));return ws.every(w=>hay.indexOf(w)>=0)})}

/* ---------- навигация ---------- */
const MODS=[
 {k:'top',n:'Пульт',sub:[['dash','Пульт собственника'],['cal','Календарь: звонки, встречи, оплаты']]},
 {k:'sale',n:'Продажи',sub:[['cold','Холодная база и звонки'],['pipe','Воронка сделок'],['deal','Карточка сделки'],['client','Карточка клиента']]},
 {k:'kp',n:'Коммерческие',sub:[['calc','Калькулятор КП'],['kp','КП: превью и отправка'],['nom','Номенклатура и синонимы']]},
 {k:'prj',n:'Проекты',sub:[['projs','Проекты и график'],['proj','Карточка проекта']]},
 {k:'svc',n:'Сервис',sub:[['svc','Договоры ТО и заявки'],['eng','Выезды инженеров']]},
 {k:'wh',n:'Склад запчастей',sub:[['wh','Ячейки склада'],['stock','Остатки и движения'],['dead','Неликвид и оборачиваемость'],['inv','Инвентаризация и этикетки']]},
 {k:'an',n:'Аналитика',sub:[['kpi','KPI менеджеров и бонусы'],['anl','Аналитика продаж'],['fin','Финмодель: план-факт'],['dds','Деньги и дебиторка']]},
 {k:'sys',n:'Система',sub:[['c1','Обмен с 1С'],['set','Настройки: прайс, скидки'],['launch','Стоимость и запуск']]}
];
const MODOF={},SUBN={},ALL=[];MODS.forEach(m=>m.sub.forEach(x=>{MODOF[x[0]]=m.k;SUBN[x[0]]=x[1];ALL.push(x[0])}));
const ROLES={
 'Собственник':{av:'ВЭ',n:'Виктор',note:'всё: пульт, продажи, проекты, сервис, склад, финансы, настройки',s:ALL.slice()},
 'Менеджер продаж':{av:'АЙ',n:'Айгерим',note:'холодные звонки, воронка, калькулятор КП, клиенты, свой KPI',s:['cold','pipe','deal','client','calc','kp','nom','cal','kpi','projs','wh']},
 'Инженер · сервис':{av:'СК',n:'Сергей К.',note:'проекты: монтаж и ПНР, заявки и выезды, акты, запчасти',s:['projs','proj','svc','eng','stock','wh','cal','nom']},
 'Кладовщик':{av:'БН',n:'Болат',note:'ячейки, приход и списание на проект, инвентаризация, этикетки',s:['wh','stock','dead','inv','nom','proj','projs']},
 'Финдиректор':{av:'ГМ',n:'Гульмира',note:'финмодель, деньги и дебиторка, обмен с 1С, маржа по сделкам',s:['dash','fin','dds','c1','anl','kpi','set','launch','deal','projs','proj']}
};
let role='Собственник',cur='dash',SELD='С-214',SELC=0,SELP='П-31',CQ='',CG='',NQ='',WZ='',INVZ='B',INVF={};
function allowed(k){return ROLES[role].s.indexOf(k)>=0}
const isOwner=()=>role==='Собственник';

/* ---------- пульт ---------- */
function scDash(){
 const open=S.deals.filter(d=>d.st<6&&!d.lost);const pipeSum=open.reduce((a,d)=>a+dealCalc(d).sum,0);
 const w=open.reduce((a,d)=>a+dealCalc(d).sum*[.05,.1,.2,.35,.5,.8][d.st],0);
 const deb=S.projs.reduce((a,p)=>a+Math.max(0,p.amt-p.paid),0);
 const dead=S.nom.filter(it=>!it.svc&&it.st>0&&it.idle>=180).reduce((a,it)=>a+it.st*it.c,0);
 const fm=S.fin.fact.slice(0,11).reduce((a,b)=>a+b,0),pm=S.fin.plan.slice(0,11).reduce((a,b)=>a+b,0);
 const ap=S.appr.filter(a=>!a.st);
 return head('Пульт собственника','Деньги в воронке, проекты по этапам, сервис, склад и неликвид — на одном экране. Каждая цифра кликается и ведёт в свой раздел.')+
 strip([['Воронка, открытые',mln(pipeSum),open.length+' сделок','',],['Взвешенно по этапам',mln(w),'вероятность × сумма'],['Проекты в работе',S.projs.filter(p=>p.stg<4).length,'монтаж, ПНР, сдача'],['Дебиторка',mln(deb),'по проектам','bd'],['Неликвид на складе',mln(dead),'без движения 180+ дн.','wr'],['Выручка 11 мес.',fmt(fm)+' млн',pct(fm,pm)+'% к плану',fm>=pm?'gd':'wr']])+
 (ap.length?`<div class="wrmsg"><b>Ждут вашего решения: ${ap.length}</b> · ${ap.map(a=>`${esc(a.what)} — ${esc(a.who)}, ${esc(a.deal)} <button class="bt s a" onclick="approve('${a.id}',1)">Согласовать</button> <button class="bt s" onclick="approve('${a.id}',0)">Отклонить</button>`).join('<br>')}</div>`:'')+
 `<div class="g21"><div class="box"><h3>Воронка в деньгах <small>клик по этапу — сделки</small></h3>${STG.slice(0,6).map((s,i)=>{const ds=open.filter(d=>d.st===i);const sm=ds.reduce((a,d)=>a+dealCalc(d).sum,0);return `<div style="display:grid;grid-template-columns:150px minmax(0,1fr) 120px;gap:10px;align-items:center;margin:6px 0;cursor:pointer" onclick="go('pipe')"><span>${s} · ${ds.length}</span>${bar(pct(sm,pipeSum),'am')}<span class="mono rt">${mln(sm)}</span></div>`}).join('')}</div>
 <div class="box"><h3>Сегодня у команды</h3>${S.ev.filter(e=>e.d==='16.12'||e.d==='17.12').map(e=>`<div class="ri" onclick="evGo('${e.ref||''}')"><span class="tm">${e.d} ${e.t}</span> <b>${esc(e.x)}</b><span>${esc(e.who)} · ${e.k}</span></div>`).join('')}</div></div>
 <div class="g2"><div class="box"><h3>Проекты по этапам <small><a onclick="go('projs')" style="cursor:pointer">график →</a></small></h3>${tbl(['Проект','Этап','>Сумма','>Оплачено'],S.projs.map(p=>`<tr onclick="openProj('${p.id}')"><td><b>${p.id}</b> ${esc(p.ttl)}</td><td>${tag(PSTG[p.stg],p.stg>=3?'ok':'am')}</td><td class="r">${mln(p.amt)}</td><td class="r">${pct(p.paid,p.amt)}%</td></tr>`))}</div>
 <div class="box"><h3>Менеджеры за месяц <small><a onclick="go('kpi')" style="cursor:pointer">KPI →</a></small></h3>${tbl(['Менеджер','>Звонки','>Встречи','>КП','>Выиграно'],MGRS.map(m=>{const x=S.stat[m];return `<tr onclick="go('kpi')"><td>${m}</td><td class="r">${x.calls}</td><td class="r">${x.meet}</td><td class="r">${x.kp}</td><td class="r">${mln(x.won)}</td></tr>`}))}</div></div>
 <div class="g2"><div class="box"><h3>Сервис <small><a onclick="go('svc')" style="cursor:pointer">заявки →</a></small></h3>${S.reqs.filter(r=>r.st<3).map(r=>`<div class="ri" onclick="go('svc')"><b>${r.id} · ${esc(CL(r.cl).n)}, ${esc(r.obj)}</b><span>${esc(r.iss)} · ${r.eng?esc(r.eng):'<span style="color:var(--bad)">не назначен</span>'} · ${tag(r.pr,r.pr==='срочно'?'bad':'')}</span></div>`).join('')}</div>
 <div class="box"><h3>Склад: что держать, что продавать <small><a onclick="go('dead')" style="cursor:pointer">неликвид →</a></small></h3>${tbl(['Позиция','>Остаток','>Без движения','>Деньги'],S.nom.filter(it=>!it.svc&&it.st>0).sort((a,b)=>b.idle-a.idle).slice(0,6).map(it=>`<tr onclick="go('dead')"><td>${esc(it.n)}</td><td class="r">${it.st}</td><td class="r">${it.idle} дн.</td><td class="r">${tg(it.st*it.c)}</td></tr>`))}</div></div>`;
}
function approve(id,ok){const a=S.appr.find(x=>x.id===id);if(!a)return;a.st=ok?1:2;save();build();toast(ok?`Согласовано: ${esc(a.what)}. Менеджер увидит это в сделке ${a.deal} и сможет отправить КП.`:`Отклонено — менеджер получит уведомление и пересчитает КП.`)}
function evGo(ref){if(!ref){go('cal');return}if(ref[0]==='С'){SELD=ref;go('deal')}else if(ref[0]==='П'){SELP=ref;go('proj')}else go('cal')}

/* ---------- календарь ---------- */
const DAYS=['14.12','15.12','16.12','17.12','18.12','19.12','20.12','21.12','22.12'];
function scCal(){
 return head('Календарь: звонки, встречи, оплаты, выезды','У каждого свой календарь, у собственника — общий. Звонок, назначенный в сделке, сам появляется здесь, оплата по графику проекта — тоже.')+
 `<div class="btns" style="margin:0 0 12px"><button class="bt a" onclick="newEv()">+ Событие</button><span class="muted small" style="align-self:center">Цвет: звонок · встреча · выезд · оплата</span></div>
 <div class="tw"><div style="display:grid;grid-template-columns:repeat(9,minmax(150px,1fr));gap:6px">${DAYS.map(d=>`<div class="box" style="padding:8px;min-height:220px;margin:0;${d==='16.12'?'border-color:var(--amb)':''}"><h3 style="font-size:13px">${d}${d==='16.12'?' · сегодня':''}</h3>${S.ev.filter(e=>e.d===d).sort((a,b)=>a.t<b.t?-1:1).map((e,i)=>`<div class="ri" onclick="evGo('${e.ref||''}')"><span class="tm">${e.t}</span> <span class="dot ${({'звонок':'bl','встреча':'am','выезд':'ok','оплата':'wr','подписание':'am'})[e.k]||''}"></span><b>${esc(e.x)}</b><span>${esc(e.who)}</span></div>`).join('')||'<span class="muted small">свободно</span>'}</div>`).join('')}</div></div>`;
}
function newEv(){openM('Новое событие','Попадёт в календарь сотрудника и на пульт собственника.',`<label class="fld">День<select id="ed">${DAYS.map(d=>`<option ${d==='17.12'?'selected':''}>${d}</option>`).join('')}</select></label><label class="fld">Время<input id="et" value="12:00"></label><label class="fld">Тип<select id="ek"><option>звонок</option><option>встреча</option><option>выезд</option><option>оплата</option></select></label><label class="fld">Что<input id="ex" value="Звонок клиенту по КП"></label><label class="fld">Кто<select id="ew">${MGRS.concat(ENGS).map(m=>`<option>${m}</option>`).join('')}</select></label><div class="btns"><button class="bt a" onclick="addEv()">Добавить</button></div>`)}
function addEv(){const g=id=>document.getElementById(id);S.ev.push({d:g('ed').value,t:g('et').value,k:g('ek').value,x:g('ex').value||'Событие',who:g('ew').value});save();closeM();go('cal');toast('Событие добавлено в календарь.')}

/* ---------- холодная база ---------- */
const CST={new:['новый',''],noans:['не ответили','wr'],callback:['перезвонить','bl'],interest:['интерес → лид','ok'],refuse:['отказ','bad']};
function scCold(){
 const c=S.cold;const done=c.filter(x=>x.st!=='new').length;
 return head('Холодная база и звонки','Менеджер берёт следующий номер, звонит с IP-телефонии прямо из системы, говорит по скрипту и одним кликом ставит результат. Интерес — сразу лид в воронке. Звонки считаются в KPI сами.')+
 said('Холодных звонков ещё явных нет, но мы пришли к этому — хотелось бы, чтобы это было реализовано.','База, скрипт, результат звонка и запись разговора — в одном окне.')+
 strip([['В базе',c.length],['Обработано',done,pct(done,c.length)+'%'],['Интерес',c.filter(x=>x.st==='interest').length,'лиды','gd'],['Перезвонить',c.filter(x=>x.st==='callback').length,'','wr'],['Звонков сегодня',S.calls.filter(x=>x[0]==='16.12').length]])+
 `<div class="box"><h3>База на обзвон <small>сегмент: АЗС, нефтебазы, автопарки, агро</small></h3>${tbl(['Компания','Город','Тип','Статус','Заметка',''],c.map((x,i)=>`<tr><td><b>${esc(x.n)}</b></td><td>${esc(x.city)}</td><td>${esc(x.t)}</td><td>${tag(CST[x.st][0],CST[x.st][1])}</td><td class="small">${esc(x.note)}</td><td><button class="bt s ${x.st==='new'||x.st==='callback'||x.st==='noans'?'a':''}" onclick="coldCall(${i})">Позвонить</button></td></tr>`))}<div class="btns"><button class="bt" onclick="addCold()">+ Добавить компанию в базу</button></div></div>
 <div class="box"><h3>Журнал звонков</h3>${tbl(['Дата','Менеджер','С кем','Результат','>Мин.'],S.calls.slice().reverse().slice(0,10).map(x=>`<tr><td>${x[0]}</td><td>${x[1]}</td><td>${esc(x[2])}</td><td>${esc(x[3])}</td><td class="r">${x[4]}</td></tr>`))}</div>`;
}
function coldCall(i){const x=S.cold[i];openM('Звонок: '+esc(x.n),'IP-телефония: звонок идёт, разговор записывается. Скрипт подсказывает следующий шаг.',
 `<div class="okmsg">☎ Соединено · ${esc(x.city)} · запись идёт</div><ol style="margin:0 0 10px 18px;font-size:13px"><li>Представиться: «ПетроЛайн, оборудование для АЗС и нефтебаз — поставка, монтаж, сервис».</li><li>Вопрос-квалификация: «Кто у вас отвечает за колонки и резервуары? Планируете ли модернизацию или новые станции в 2027?»</li><li>Боль: простои ТРК, поверка, утечки, учёт топлива.</li><li>Шаг: «Давайте пришлю инженера на бесплатное обследование» или «отправлю каталог в WhatsApp».</li></ol>
 <label class="fld">Заметка по звонку<input id="cn" value="${esc(x.note||'')}"></label>
 <div class="btns"><button class="bt a" onclick="callRes(${i},'interest')">Интерес → создать лид</button><button class="bt" onclick="callRes(${i},'callback')">Перезвонить завтра</button><button class="bt" onclick="callRes(${i},'noans')">Не ответили</button><button class="bt d" onclick="callRes(${i},'refuse')">Отказ</button></div>`)}
function callRes(i,r){const x=S.cold[i];const n=(document.getElementById('cn')||{}).value||'';x.st=r;x.note=n||({interest:'интерес, нужен расчёт',callback:'перезвонить 17.12',noans:'не ответили',refuse:'не актуально'})[r];const m=role==='Менеджер продаж'?'Айгерим':'Ерлан';S.calls.push([TODAY.slice(0,5),m,x.n,CST[r][0],r==='noans'?0:4]);S.stat[m].calls++;
 if(r==='callback')S.ev.push({d:'17.12',t:'15:30',k:'звонок',x:'Перезвонить: '+x.n,who:m});
 if(r==='interest'){const id='С-'+(S.seq.deal++);S.cl.push({i:S.cl.length,n:x.n,t:x.t,city:x.city,who:'контакт из холодного звонка',ph:'+7 7** *** ** **',mgr:m});S.deals.unshift({id,cl:S.cl.length-1,ttl:'Интерес после холодного звонка: '+x.t,st:0,mgr:m,next:'17.12 · квалификация',created:TODAY.slice(0,5),lines:[]});SELD=id;save();closeM();build();toast(`Лид <b>${id}</b> создан в воронке, звонок записан в KPI менеджера ${m}.`);return}
 save();closeM();build();toast('Результат звонка сохранён: '+CST[r][0]+'. Звонок учтён в KPI.')}
function addCold(){openM('Компания в базу обзвона','',`<label class="fld">Компания<input id="an" value="ТОО «Новый Клиент»"></label><label class="fld">Город<input id="ac" value="Алматы"></label><label class="fld">Тип<input id="at" value="сеть АЗС"></label><div class="btns"><button class="bt a" onclick="addCold2()">Добавить</button></div>`)}
function addCold2(){const g=id=>document.getElementById(id).value;S.cold.unshift({n:g('an'),city:g('ac'),t:g('at'),st:'new',note:''});save();closeM();build();toast('Компания добавлена в базу обзвона.')}

/* ---------- воронка ---------- */
function scPipe(){
 const ds=S.deals.filter(d=>!d.lost);
 return head('Воронка сделок','Этапы — как вы продаёте оборудование: от лида до договора. Карточку можно двигать кнопками, у каждой сделки следующий шаг и сумма из калькулятора.')+
 `<div class="btns" style="margin:0 0 12px"><button class="bt a" onclick="newLead()">+ Новый лид</button><button class="bt" onclick="go('cold')">Холодная база</button><span class="muted small" style="align-self:center">Проиграно: ${S.deals.filter(d=>d.lost).length}</span></div>
 <div class="pipe">${STG.map((s,i)=>{const col=ds.filter(d=>d.st===i);return `<div class="pcol"><h4>${s}</h4><div class="sum">${col.length} · ${mln(col.reduce((a,d)=>a+dealCalc(d).sum,0))}</div>${col.map(d=>{const c=dealCalc(d);return `<div class="dc ${d.st>=4?'hot':''}" onclick="openDeal('${d.id}')"><b>${d.id} · ${esc(CL(d.cl).n)}</b><span>${esc(d.ttl)}</span><span class="m">${c.sum?tg(c.sum):'сумма не посчитана'}${c.sum?' · маржа '+c.mp+'%':''}</span><span>→ ${esc(d.next)} · ${d.mgr}</span></div>`}).join('')}</div>`}).join('')}</div>`;
}
function newLead(){openM('Новый лид','Из звонка, WhatsApp, Instagram или сайта — всё попадает сюда.',`<label class="fld">Клиент<select id="lc"><option value="-1">+ новый клиент</option>${S.cl.map(c=>`<option value="${c.i}">${esc(c.n)}</option>`).join('')}</select></label><label class="fld">Название нового клиента<input id="ln" value="Сеть АЗС «Демо Ойл»"></label><label class="fld">Что нужно<input id="lt" value="Замена 2 колонок и уровнемеров на станции"></label><label class="fld">Источник<select id="ls"><option>Входящий звонок</option><option>WhatsApp</option><option>Instagram</option><option>Холодный звонок</option><option>Рекомендация</option></select></label><label class="fld">Менеджер<select id="lm">${MGRS.map(m=>`<option>${m}</option>`).join('')}</select></label><div class="btns"><button class="bt a" onclick="createLead()">Создать лид</button></div>`)}
function createLead(){const g=id=>document.getElementById(id).value;let c=+g('lc');if(c<0){S.cl.push({i:S.cl.length,n:g('ln')||'Новый клиент',t:'новый клиент',city:'—',who:'контакт',ph:'+7 7** *** ** **',mgr:g('lm')});c=S.cl.length-1}const id='С-'+(S.seq.deal++);S.deals.unshift({id,cl:c,ttl:g('lt')||'Новая сделка',st:0,mgr:g('lm'),next:'17.12 · квалификация ('+g('ls')+')',created:TODAY.slice(0,5),lines:[]});SELD=id;save();closeM();go('deal');toast(`Лид <b>${id}</b> создан. Следующий шаг — собрать КП в калькуляторе.`)}
function openDeal(id){SELD=id;go('deal')}

/* ---------- карточка сделки ---------- */
function scDeal(){
 const d=dealOf(SELD)||S.deals[0];SELD=d.id;const c=dealCalc(d),cl=CL(d.cl);
 return head(`${d.id} · ${esc(cl.n)}`,esc(d.ttl)+' · менеджер '+d.mgr+' · создана '+d.created)+
 `<div class="stages">${STG.map((s,i)=>`<div class="${i<d.st?'dn':i===d.st?'nw':''}" onclick="setStage('${d.id}',${i})"><b>${s}</b>${i===d.st?'сейчас':i<d.st?'пройден':''}</div>`).join('')}</div>
 ${d.lost?`<div class="errmsg">Сделка проиграна: ${esc(d.lost)}</div>`:''}
 ${strip([['Сумма КП',c.sum?tg(c.sum):'—'],['Маржа',c.sum?tg(c.marg):'—',c.mp+'%',c.mp<S.set.floor&&c.sum?'bd':'gd'],['Срок поставки',c.lead?c.lead+' дн.':'со склада'],['Следующий шаг',esc(d.next.split('·')[0]),esc((d.next.split('·')[1]||'').trim())]])}
 <div class="btns" style="margin:0 0 14px"><button class="bt" onclick="moveDeal('${d.id}',-1)">← Этап назад</button><button class="bt a" onclick="moveDeal('${d.id}',1)">Этап вперёд →</button><button class="bt p" onclick="SELD='${d.id}';go('calc')">Калькулятор КП</button><button class="bt" onclick="dealCall('${d.id}')">☎ Позвонить</button><button class="bt" onclick="dealWA('${d.id}')">WhatsApp</button><button class="bt" onclick="nextStep('${d.id}')">Следующий шаг</button>${d.st===6&&!d.proj?`<button class="bt a" onclick="toProject('${d.id}')">Создать проект</button>`:''}${d.st<6&&!d.lost?`<button class="bt d" onclick="loseDeal('${d.id}')">Проиграна</button>`:''}</div>
 <div class="g21"><div class="box"><h3>Состав КП <small>${d.kp?'последнее: '+d.kp:'КП ещё не отправлено'}</small></h3>${d.lines.length?tbl(['Позиция','>Кол-во','>Скидка','>Сумма','Наличие'],d.lines.map(l=>{const r=lineCalc(l);return `<tr><td>${esc(r.it.n)}</td><td class="r">${r.q}</td><td class="r">${r.d}%</td><td class="r">${tg(r.sum)}</td><td>${tag(r.avail,r.late?'wr':'ok')}</td></tr>`})):`<div class="wrmsg">Позиции не добавлены. <button class="bt s a" onclick="SELD='${d.id}';go('calc')">Собрать КП</button></div>`}</div>
 <div class="box"><h3>Клиент</h3><div class="kv"><span>Компания</span><b style="cursor:pointer" onclick="openClient(${cl.i})">${esc(cl.n)} →</b><span>Тип</span><div>${esc(cl.t)}</div><span>Город</span><div>${esc(cl.city)}</div><span>Контакт</span><div>${esc(cl.who)}</div><span>Телефон</span><div class="mono">${esc(cl.ph)}</div></div>${chatBox(d.cl,4)}</div></div>`;
}
function setStage(id,i){const d=dealOf(id);if(!d)return;if(i===6&&!d.lines.length){toast('Нельзя выиграть сделку без КП — сначала соберите позиции в калькуляторе.');return}d.st=i;if(i===6){S.stat[d.mgr].won+=dealCalc(d).sum;S.stat[d.mgr].marg+=dealCalc(d).marg}save();build();toast(`Сделка ${id}: этап «${STG[i]}».`+(i===6?' Теперь можно создать проект — поставка, монтаж, ПНР.':''))}
function moveDeal(id,dir){const d=dealOf(id);if(!d)return;const n=Math.max(0,Math.min(6,d.st+dir));if(n===d.st){toast(dir>0?'Сделка уже выиграна.':'Это первый этап.');return}setStage(id,n)}
function dealCall(id){const d=dealOf(id);S.calls.push([TODAY.slice(0,5),d.mgr,CL(d.cl).n,'разговор по сделке '+id,5]);S.stat[d.mgr].calls++;(S.chat[d.cl]=S.chat[d.cl]||[]).push({me:1,t:'☎ Исходящий звонок, 5 мин, запись сохранена',h:'16.12 '+nowT(),ch:'call'});save();build();toast('Звонок через IP-телефонию записан в историю клиента и в KPI.')}
function dealWA(id,txt){const d=dealOf(id);(S.chat[d.cl]=S.chat[d.cl]||[]).push({me:1,t:txt||'Добрый день! Подготовили расчёт по вашей заявке, отправлю КП сегодня.',h:'16.12 '+nowT(),ch:'WA'});save();build();toast('Сообщение ушло в WhatsApp клиента и сохранилось в карточке.')}
function nextStep(id){const d=dealOf(id);openM('Следующий шаг по '+id,'Шаг попадёт в календарь менеджера.',`<label class="fld">Когда<select id="nd">${DAYS.slice(3).map(x=>`<option>${x}</option>`).join('')}</select></label><label class="fld">Что сделать<input id="nx" value="Звонок по КП, обсудить сроки поставки"></label><div class="btns"><button class="bt a" onclick="nextStep2('${id}')">Сохранить</button></div>`)}
function nextStep2(id){const d=dealOf(id),g=x=>document.getElementById(x).value;d.next=g('nd')+' · '+g('nx');S.ev.push({d:g('nd'),t:'11:00',k:'звонок',x:CL(d.cl).n+': '+g('nx'),who:d.mgr,ref:id});save();closeM();build();toast('Следующий шаг сохранён и стоит в календаре.')}
function loseDeal(id){openM('Почему проиграна '+id,'Причины отказов попадают в аналитику — видно, где теряем.',`<div class="btns">${['Цена выше конкурента','Сроки поставки','Отложили бюджет на 2027','Выбрали другое оборудование'].map(r=>`<button class="bt" onclick="loseDeal2('${id}','${r}')">${r}</button>`).join('')}</div>`)}
function loseDeal2(id,r){const d=dealOf(id);d.lost=r;save();closeM();build();toast('Сделка закрыта как проигранная: '+esc(r)+'.')}
function toProject(id){const d=dealOf(id);if(d.proj){SELP=d.proj;go('proj');return}const c=dealCalc(d);const pid='П-'+(S.seq.proj++);const st=350;const lead=Math.max(c.lead,10);S.projs.unshift({id:pid,cl:d.cl,ttl:CL(d.cl).n+' · '+d.ttl,amt:Math.round(c.total),cost:c.cost,paid:0,stg:0,start:st,plan:[[st,st+lead],[st+lead+1,st+lead+20],[st+lead+21,st+lead+30],[st+lead+31,st+lead+34],[st+lead+35,st+lead+400]],tasks:[['Заказ оборудования у поставщиков',0],['Поставка на объект',0],['Монтаж',0],['ПНР и обучение',0],['Акт сдачи',0]],used:[]});d.proj=pid;save();SELP=pid;go('proj');toast(`Проект <b>${pid}</b> создан из сделки ${id}: график поставки, монтажа и ПНР построен по срокам поставки позиций.`)}

/* ---------- карточка клиента ---------- */
function chatBox(ci,n){const m=(S.chat[ci]||[]).slice(-(n||40));return `<div class="chat" style="margin-top:10px">${m.length?m.map(x=>`<div class="msg ${x.me?'me':''}">${esc(x.t)}<small>${x.h} · ${({WA:'WhatsApp',mail:'почта',call:'звонок',tg:'Telegram',ig:'Instagram'})[x.ch]||x.ch}</small></div>`).join(''):'<div class="msg sys">Переписки пока нет</div>'}</div>`}
function openClient(i){SELC=i;go('client')}
function scClient(){
 const cl=CL(SELC)||S.cl[0];SELC=cl.i;const ds=S.deals.filter(d=>d.cl===cl.i),ps=S.projs.filter(p=>p.cl===cl.i),rs=S.reqs.filter(r=>r.cl===cl.i);
 return head(esc(cl.n),esc(cl.t)+' · '+esc(cl.city)+' · ответственный '+cl.mgr)+
 `<div class="btns" style="margin:0 0 12px"><select class="bt" onchange="openClient(+this.value)">${S.cl.map(c=>`<option value="${c.i}" ${c.i===cl.i?'selected':''}>${esc(c.n)}</option>`).join('')}</select><button class="bt" onclick="cliMsg(${cl.i},'WA')">WhatsApp</button><button class="bt" onclick="cliMsg(${cl.i},'mail')">Письмо</button><button class="bt" onclick="cliMsg(${cl.i},'call')">☎ Звонок</button><button class="bt a" onclick="newLeadFor(${cl.i})">+ Сделка</button></div>
 ${strip([['Сделок',ds.length],['Проектов',ps.length],['Купили всего',mln(ps.reduce((a,p)=>a+p.amt,0))],['Долг',mln(ps.reduce((a,p)=>a+Math.max(0,p.amt-p.paid),0)),'',ps.some(p=>p.amt>p.paid)?'bd':''],['Сервисных заявок',rs.length]])}
 <div class="g2"><div class="box"><h3>Вся переписка: WhatsApp, почта, звонки, Telegram, Instagram</h3>${chatBox(cl.i)}<div class="btns"><input id="cmsg" class="bt" style="flex:1" placeholder="Написать клиенту в WhatsApp…" value="Добрый день! Напоминаю про КП, готов ответить на вопросы."><button class="bt a" onclick="cliSend(${cl.i})">Отправить</button></div></div>
 <div><div class="box"><h3>Сделки</h3>${tbl(['№','Сделка','Этап','>Сумма'],ds.map(d=>`<tr onclick="openDeal('${d.id}')"><td>${d.id}</td><td>${esc(d.ttl)}</td><td>${d.lost?tag('проиграна','bad'):tag(STG[d.st],d.st===6?'ok':'')}</td><td class="r">${tg(dealCalc(d).sum)}</td></tr>`))}</div>
 <div class="box"><h3>Проекты и сервис</h3>${tbl(['№','Что','Статус'],ps.map(p=>`<tr onclick="openProj('${p.id}')"><td>${p.id}</td><td>${esc(p.ttl)}</td><td>${tag(PSTG[p.stg],'am')}</td></tr>`).concat(rs.map(r=>`<tr onclick="go('svc')"><td>${r.id}</td><td>${esc(r.iss)}</td><td>${tag(RST[r.st],r.st===3?'ok':'')}</td></tr>`)))}</div></div></div>`;
}
function cliMsg(i,ch){(S.chat[i]=S.chat[i]||[]).push({me:1,t:({WA:'Добрый день! Высылаю каталог оборудования и прайс.',mail:'Письмо: техническое описание ТРК и уровнемеров во вложении.',call:'☎ Исходящий звонок, 3 мин, запись сохранена'})[ch],h:'16.12 '+nowT(),ch});save();build();toast('Сохранено в истории клиента.')}
function cliSend(i){const v=(document.getElementById('cmsg')||{}).value||'Сообщение';(S.chat[i]=S.chat[i]||[]).push({me:1,t:v,h:'16.12 '+nowT(),ch:'WA'});setTimeout(()=>{(S.chat[i]=S.chat[i]||[]).push({me:0,t:'Спасибо, посмотрим и вернёмся до конца недели.',h:'16.12 '+nowT(),ch:'WA'});save();if(cur==='client')build()},1200);save();build();toast('Отправлено в WhatsApp.')}
function newLeadFor(i){newLead();setTimeout(()=>{const s=document.getElementById('lc');if(s)s.value=i},0)}

/* ---------- калькулятор КП ---------- */
function scCalc(){
 const d=dealOf(SELD)||S.deals[0];SELD=d.id;const c=dealCalc(d),cl=CL(d.cl);
 const lim=isOwner()?S.set.ownDisc:S.set.maxDisc;const over=d.lines.filter(l=>(l[2]||0)>lim);const okA=S.appr.some(a=>a.deal===d.id&&a.st===1);
 return head('Калькулятор КП','Как ваш Word с Excel-формулами, только внутри системы: позиции из прайса, наличие на складе и срок поставки, скидка по строке и на всё КП, маржа пересчитывается сразу. Ниже маржи «пола» или выше лимита скидки — нужно согласование.')+
 said('Когда стоял вопрос о скидках, мы быстренько всё перекидывали — всё само считалось. В Битриксе стали считать вручную, были ошибки.','Скидка меняется — сумма, НДС, маржа и итог КП пересчитываются сами. КП собирается из этих же цифр.')+
 `<div class="btns" style="margin:0 0 12px"><select class="bt" onchange="SELD=this.value;build()">${S.deals.filter(x=>!x.lost).map(x=>`<option value="${x.id}" ${x.id===d.id?'selected':''}>${x.id} · ${esc(CL(x.cl).n)}</option>`).join('')}</select><span class="muted small" style="align-self:center">${esc(d.ttl)}</span></div>
 <div class="g12"><div class="box"><h3>Добавить из номенклатуры <small>поиск по синонимам</small></h3><input class="srch" id="cq" placeholder="например: усс, колонка, зонд, мс-80…" value="${esc(CQ)}" oninput="CQ=this.value;calcRes()"><div class="chips" style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px">${['усс','колонка','зонд','пистолет','фто','пнр'].map(x=>`<button class="bt s" onclick="CQ='${x}';document.getElementById('cq').value='${x}';calcRes()">${x}</button>`).join('')}</div><div id="cres">${calcList()}</div></div>
 <div class="box"><h3>Позиции КП · ${esc(cl.n)} <small>лимит скидки вашей роли: ${lim}%</small></h3>
 ${d.lines.length?tbl(['Позиция','>Цена','>Кол-во','>Скидка %','>Сумма','>Маржа','Наличие',''],d.lines.map((l,i)=>{const r=lineCalc(l);const mp=r.sum?Math.round(r.marg/r.sum*100):0;return `<tr><td>${esc(r.it.n)}${r.it.promo?' '+tag('акция −'+r.it.promo+'%','am'):''}<div class="small muted">${r.it.art}</div></td><td class="r">${fmt(r.price)}</td><td class="r"><button class="bt s" onclick="cq2(${i},-1)">−</button> ${r.q} <button class="bt s" onclick="cq2(${i},1)">+</button></td><td class="r"><input class="inl" type="number" min="0" max="50" value="${r.d}" onchange="cd2(${i},this.value)" ${r.d>lim?'style="border-color:var(--bad)"':''}></td><td class="r">${fmt(r.sum)}</td><td class="r" style="color:${mp<S.set.floor?'var(--bad)':'var(--ok)'}">${mp}%</td><td>${tag(r.avail,r.late?'wr':'ok')}</td><td><button class="bt s d" onclick="cdel(${i})">✕</button></td></tr>`})):'<div class="wrmsg">Пока пусто — найдите позицию слева и нажмите «+».</div>'}
 <div class="btns"><span class="muted small" style="align-self:center">Скидка на всё КП:</span>${[0,2,3,5,8].map(v=>`<button class="bt s" onclick="cdAll(${v})">${v}%</button>`).join('')}</div>
 <table class="t" style="margin-top:10px;max-width:420px;margin-left:auto"><tr><td>Сумма без НДС</td><td class="r">${tg(c.sum)}</td></tr><tr><td>НДС 16%${S.set.vat?'':' (не начисляется)'}</td><td class="r">${tg(c.vat)}</td></tr><tr class="tot"><td>Итого по КП</td><td class="r">${tg(c.total)}</td></tr><tr><td>Себестоимость</td><td class="r">${tg(c.cost)}</td></tr><tr><td>Маржа</td><td class="r" style="color:${c.mp<S.set.floor?'var(--bad)':'var(--ok)'}">${tg(c.marg)} · ${c.mp}%</td></tr><tr><td>Срок поставки</td><td class="r">${c.lead?c.lead+' дн. (позиции под заказ)':'со склада'}</td></tr></table>
 ${c.sum&&c.mp<S.set.floor?`<div class="errmsg">Маржа ${c.mp}% ниже минимума ${S.set.floor}% — КП уйдёт только после согласования собственником.</div>`:''}
 ${over.length&&!okA?`<div class="wrmsg">Скидка выше лимита ${lim}% по ${over.length} поз. <button class="bt s a" onclick="reqAppr('${d.id}')">Запросить согласование</button></div>`:''}${okA?'<div class="okmsg">Скидка согласована собственником.</div>':''}
 <div class="btns l"><button class="bt" onclick="SELD='${d.id}';go('deal')">← В сделку</button><button class="bt a" onclick="makeKP('${d.id}')" ${!d.lines.length?'disabled':''}>Сформировать КП</button></div></div></div>`;
}
function calcList(){const r=findNom(CQ).filter(it=>!CG||it.g===CG).slice(0,12);const q=norm(CQ);return r.length?r.map(it=>`<div class="ri" style="cursor:default"><b>${esc(it.n)}</b><span>${it.art} · ${tg(it.p*(1-(it.promo||0)/100))} · ${it.svc?'услуга':it.st>0?`<span style="color:var(--ok)">на складе ${it.st} ${it.u}, ячейка ${it.cell}</span>`:`под заказ ${it.lead} дн.`}${q&&it.syn.some(s=>norm(s).indexOf(q)>=0)&&norm(it.n).indexOf(q)<0?' · найдено по синониму':''}</span> <button class="bt s a" onclick="cadd(${it.i})">+ в КП</button></div>`).join(''):'<div class="muted small">Ничего не нашлось. Добавьте синоним в номенклатуре — и в следующий раз найдётся.</div>'}
function calcRes(){const e=document.getElementById('cres');if(e)e.innerHTML=calcList()}
function cadd(i){const d=dealOf(SELD);const it=N(i);const ex=d.lines.find(l=>l[0]===i);if(ex)ex[1]++;else d.lines.push([i,1,0]);
 if(!it.svc&&it.st===0){const alt=S.nom.filter(x=>x.i!==i&&x.g===it.g&&x.st>0&&!x.svc);save();build();toast(`${esc(it.n)} — под заказ ${it.lead} дн.${alt.length?' На складе есть похожее: '+esc(alt[0].n)+' — проверьте, может подойдёт.':''}`);return}
 save();build();toast(`Добавлено: ${esc(it.n)}${it.st>0&&!it.svc?' — есть на складе ('+it.st+' '+it.u+'), закупать не нужно':''}.`)}
function cq2(i,dl){const d=dealOf(SELD);d.lines[i][1]=Math.max(1,d.lines[i][1]+dl);save();build()}
function cd2(i,v){const d=dealOf(SELD);d.lines[i][2]=Math.max(0,Math.min(50,+v||0));save();build();const lim=isOwner()?S.set.ownDisc:S.set.maxDisc;if(d.lines[i][2]>lim)toast(`Скидка ${d.lines[i][2]}% выше лимита роли (${lim}%) — потребуется согласование.`)}
function cdAll(v){const d=dealOf(SELD);d.lines.forEach(l=>{if(!N(l[0]).promo)l[2]=v});save();build();toast('Скидка '+v+'% применена ко всем позициям — итог и маржа пересчитаны.')}
function cdel(i){const d=dealOf(SELD);d.lines.splice(i,1);save();build()}
function reqAppr(id){const d=dealOf(id);const mx=Math.max.apply(null,d.lines.map(l=>l[2]||0));S.appr.push({id:'СГ-'+String(S.seq.appr++).padStart(2,'0'),deal:id,what:`Скидка до ${mx}% по ${CL(d.cl).n}`,who:d.mgr,st:0});save();build();toast('Запрос ушёл собственнику — он увидит его на пульте и согласует одной кнопкой.')}
function makeKP(id){const d=dealOf(id);const c=dealCalc(d);const lim=isOwner()?S.set.ownDisc:S.set.maxDisc;if(!isOwner()&&d.lines.some(l=>(l[2]||0)>lim)&&!S.appr.some(a=>a.deal===id&&a.st===1)){toast('Сначала согласуйте скидку выше лимита — кнопка «Запросить согласование».');return}
 const num='КП-0'+(S.seq.kp++);S.kps.unshift({num,deal:id,cl:d.cl,lines:d.lines.map(l=>l.slice()),sum:c.sum,vat:c.vat,total:c.total,lead:c.lead,d:TODAY,sent:''});d.kp=num;save();go('kp');toast(`${num} сформировано из калькулятора — цифры те же, без ручного пересчёта.`)}

/* ---------- КП-превью ---------- */
function scKP(){
 let k=S.kps[0];if(!k){const d=dealOf('С-214');const c=dealCalc(d);k={num:d.kp||'КП-0412',deal:d.id,cl:d.cl,lines:d.lines,sum:c.sum,vat:c.vat,total:c.total,lead:c.lead,d:'14.12.2026',sent:'WhatsApp, 15.12'}}
 const cl=CL(k.cl);
 return head('КП: превью и отправка','Документ собирается из калькулятора: ваш шаблон, логотип, условия поставки и оплаты. Отправка в WhatsApp или на почту — PDF уходит клиенту и сохраняется в сделке.')+
 `<div class="btns" style="margin:0 0 12px">${S.kps.length?`<select class="bt" onchange="kpPick(this.value)">${S.kps.map(x=>`<option>${x.num}</option>`).join('')}</select>`:''}<button class="bt a" onclick="sendKP('WA')">Отправить в WhatsApp</button><button class="bt" onclick="sendKP('mail')">Отправить на почту</button><button class="bt" onclick="toast('PDF сохранён: ${k.num}.pdf — в сделке и в папке клиента.')">Скачать PDF</button><button class="bt" onclick="SELD='${k.deal}';go('calc')">Изменить в калькуляторе</button></div>
 <div class="kpv"><div class="hd"><div><b style="font-size:16px;letter-spacing:.05em">ПЕТРОЛАЙН</b><div class="small muted">оборудование АЗС и нефтебаз · поставка · монтаж · ПНР · сервис</div></div><div class="rt small"><b class="mono">${k.num}</b><br>от ${k.d}<br>действует 14 дней</div></div>
 <div class="small muted">Кому: ${esc(cl.n)} · ${esc(cl.who)}</div><h2>Коммерческое предложение</h2><p class="small" style="margin-bottom:8px">По сделке ${k.deal}. Цены в тенге, ${S.set.vat?'с НДС 16%':'без НДС'}.</p>
 ${tbl(['№','Наименование','Ед.','>Кол-во','>Цена','>Скидка','>Сумма','Срок'],k.lines.map((l,i)=>{const r=lineCalc(l);return `<tr><td>${i+1}</td><td>${esc(r.it.n)}</td><td>${r.it.u}</td><td class="r">${r.q}</td><td class="r">${fmt(r.price)}</td><td class="r">${r.d?r.d+'%':'—'}</td><td class="r">${fmt(r.sum)}</td><td class="small">${r.it.svc?'по графику':r.late?r.late+' дн.':'со склада'}</td></tr>`}))}
 <table class="t" style="max-width:360px;margin-left:auto"><tr><td>Итого без НДС</td><td class="r">${fmt(k.sum)}</td></tr><tr><td>НДС</td><td class="r">${fmt(k.vat)}</td></tr><tr class="tot"><td>Всего</td><td class="r">${fmt(k.total)} ₸</td></tr></table>
 <p class="small" style="margin-top:10px"><b>Срок поставки:</b> ${k.lead?k.lead+' календарных дней с предоплаты':'со склада, 3 рабочих дня'}. <b>Оплата:</b> 50% предоплата, 50% по факту поставки. <b>Гарантия:</b> 12 месяцев на оборудование и монтаж. Монтаж и ПНР — собственная бригада.</p>
 <p class="small muted">${k.sent?'Отправлено: '+esc(k.sent):'Ещё не отправлено'}</p></div>`;
}
let KPSEL=null;function kpPick(n){const i=S.kps.findIndex(x=>x.num===n);if(i>0){const x=S.kps.splice(i,1)[0];S.kps.unshift(x);save()}build()}
function sendKP(ch){let k=S.kps[0];const d=k?dealOf(k.deal):dealOf('С-214');const num=k?k.num:(d.kp||'КП-0412');if(k)k.sent=(ch==='WA'?'WhatsApp':'почта')+', 16.12 '+nowT();(S.chat[d.cl]=S.chat[d.cl]||[]).push({me:1,t:`📎 ${num}.pdf — коммерческое предложение по ${d.ttl}`,h:'16.12 '+nowT(),ch});if(d.st<3)d.st=3;S.stat[d.mgr].kp++;S.ev.push({d:'18.12',t:'11:00',k:'звонок',x:CL(d.cl).n+': звонок по '+num,who:d.mgr,ref:d.id});save();build();toast(`${num} отправлено ${ch==='WA'?'в WhatsApp':'на почту'}. Сделка перешла в «КП отправлено», звонок-напоминание через 2 дня стоит в календаре.`)}

/* ---------- номенклатура ---------- */
function scNom(){
 const r=findNom(NQ).filter(it=>!CG||it.g===CG);
 return head('Номенклатура и синонимы','~1 000 позиций из 1С (здесь срез). У каждой — синонимы: как её называют менеджеры, клиенты и поставщики. Поиск находит позицию по любому из них и сразу показывает остаток — чтобы не заказывать то, что уже лежит на складе.')+
 said('Есть у нас датчик УСС, а он бывает по-другому прописан. Чтобы по одному слову выходило, есть на складе или нет — зачем закупать, когда он есть.','Наберите «усс», «датчик утечек» или «сигнализатор» — найдётся одна и та же позиция с остатком 14 шт.')+
 `<input class="srch" placeholder="Поиск: название, артикул или синоним" value="${esc(NQ)}" oninput="NQ=this.value;nomRes()"><div class="btns" style="margin:0 0 10px"><select class="bt" onchange="CG=this.value;build()"><option value="">Все группы</option>${GROUPS.map(g=>`<option ${g===CG?'selected':''}>${g}</option>`).join('')}</select></div>
 <div class="box" id="nres">${nomTable(r)}</div>`;
}
function nomTable(r){return tbl(['Арт.','Наименование','Синонимы','Группа','>Остаток','Ячейка','>Цена','>Себест.',''],r.map(it=>`<tr><td class="mono small">${it.art}</td><td>${esc(it.n)}</td><td class="small muted">${it.syn.map(esc).join(', ')}</td><td class="small">${it.g}</td><td class="r">${it.svc?'—':it.st}</td><td class="mono small">${it.cell||'—'}</td><td class="r">${fmt(it.p)}</td><td class="r">${fmt(it.c)}</td><td><button class="bt s" onclick="addSyn(${it.i})">+ синоним</button></td></tr>`))}
function nomRes(){const e=document.getElementById('nres');if(e)e.innerHTML=nomTable(findNom(NQ).filter(it=>!CG||it.g===CG))}
function addSyn(i){const it=N(i);openM('Синоним для «'+esc(it.n)+'»','Как ещё называют эту позицию — в переписке, у поставщика, у клиента.',`<label class="fld">Синоним<input id="sy" value="${it.art==='SNS-USS'?'датчик межстенный':'новое название'}"></label><div class="btns"><button class="bt a" onclick="addSyn2(${i})">Добавить</button></div>`)}
function addSyn2(i){const v=(document.getElementById('sy').value||'').trim();if(v){N(i).syn.push(v);save()}closeM();build();toast('Синоним добавлен — поиск в калькуляторе и на складе теперь находит позицию и по нему.')}

/* ---------- проекты ---------- */
const G0=60,G1=396,gx=d=>((Math.max(G0,Math.min(G1,d))-G0)/(G1-G0)*100);
function scProjs(){
 const months=['мар','апр','май','июн','июл','авг','сен','окт','ноя','дек','янв'];
 return head('Проекты и график','Каждая выигранная сделка становится проектом: поставка → монтаж → пусконаладка → сдача → сервис. Видно, кто где и что задерживает. Красная линия — сегодня.')+
 said('Проект начали в марте, сейчас закрываем перед новым годом: поставка, потом монтаж, пусконаладка и всё прочее.','')+
 strip([['Проектов',S.projs.length],['Сумма',mln(S.projs.reduce((a,p)=>a+p.amt,0))],['Маржа',mln(S.projs.reduce((a,p)=>a+p.amt-p.cost,0))],['Не оплачено',mln(S.projs.reduce((a,p)=>a+Math.max(0,p.amt-p.paid),0)),'','bd']])+
 `<div class="box"><h3>График <small>мар 2026 — янв 2027</small></h3><div class="tw"><div class="gantt" style="min-width:640px"><div class="gl gh">Проект / этап</div><div class="gr gh" style="display:grid;grid-template-columns:repeat(11,1fr)">${months.map(m=>`<span style="padding:4px">${m}</span>`).join('')}</div>${S.projs.map(p=>`<div class="gl" style="cursor:pointer;font-weight:600" onclick="openProj('${p.id}')">${p.id} ${esc(CL(p.cl).n)}</div><div class="gr" style="height:28px"><span class="today" style="left:${gx(350)}%"></span></div>`+p.plan.slice(0,4).map((x,i)=>`<div class="gl small" style="padding-left:18px">${PSTG[i]}</div><div class="gr" style="height:26px"><span class="gb ${i<p.stg?'ok':i===p.stg?'am':'bl'}" style="left:${gx(x[0])}%;width:${Math.max(.8,gx(x[1])-gx(x[0]))}%"></span><span class="today" style="left:${gx(350)}%"></span></div>`).join('')).join('')}</div></div></div>
 <div class="box"><h3>Все проекты</h3>${tbl(['№','Проект','Этап','>Сумма','>Маржа','>Оплачено',''],S.projs.map(p=>`<tr onclick="openProj('${p.id}')"><td>${p.id}</td><td>${esc(p.ttl)}</td><td>${tag(PSTG[p.stg],p.stg>=3?'ok':'am')}</td><td class="r">${tg(p.amt)}</td><td class="r">${pct(p.amt-p.cost,p.amt)}%</td><td class="r">${pct(p.paid,p.amt)}%</td><td><button class="bt s">Открыть</button></td></tr>`))}</div>`;
}
function openProj(id){SELP=id;go('proj')}
function scProj(){
 const p=projOf(SELP)||S.projs[0];SELP=p.id;const cl=CL(p.cl);
 return head(`${p.id} · ${esc(p.ttl)}`,esc(cl.n)+' · '+esc(cl.city))+
 `<div class="btns" style="margin:0 0 12px"><select class="bt" onchange="openProj(this.value)">${S.projs.map(x=>`<option ${x.id===p.id?'selected':''}>${x.id}</option>`).join('')}</select></div>
 <div class="stages">${PSTG.map((s,i)=>`<div class="${i<p.stg?'dn':i===p.stg?'nw':''}" onclick="projStage('${p.id}',${i})"><b>${s}</b>${i===p.stg?'сейчас':i<p.stg?'готово':''}</div>`).join('')}</div>
 ${strip([['Сумма договора',tg(p.amt)],['Себестоимость',tg(p.cost)],['Маржа',tg(p.amt-p.cost),pct(p.amt-p.cost,p.amt)+'%','gd'],['Оплачено',tg(p.paid),pct(p.paid,p.amt)+'%',p.paid<p.amt?'wr':'gd']])}
 <div class="btns" style="margin:0 0 14px"><button class="bt a" onclick="projStage('${p.id}',${Math.min(4,p.stg+1)})">Следующий этап →</button><button class="bt" onclick="writeOff('${p.id}')">Списать запчасти на проект</button><button class="bt" onclick="addTask('${p.id}')">+ Задача</button><button class="bt" onclick="projAct('${p.id}')">Акт ${p.stg>=2?'ПНР':'выполненных работ'}</button><button class="bt" onclick="payIn('${p.id}')">Отметить оплату</button></div>
 <div class="g2"><div class="box"><h3>Задачи</h3>${p.tasks.map((t,i)=>`<div class="ri" onclick="togTask('${p.id}',${i})"><b>${t[1]?'☑':'☐'} ${esc(t[0])}</b><span>${t[1]?'выполнено':'в работе'} · клик — отметить</span></div>`).join('')}</div>
 <div class="box"><h3>Запчасти и материалы со склада</h3>${tbl(['Позиция','>Кол-во','>Себест.'],p.used.map(u=>`<tr><td>${esc(N(u[0]).n)}</td><td class="r">${u[1]}</td><td class="r">${tg(N(u[0]).c*u[1])}</td></tr>`))}<div class="small muted" style="margin-top:6px">Списания уменьшают остаток на складе и попадают в себестоимость проекта.</div></div></div>`;
}
function projStage(id,i){const p=projOf(id);p.stg=i;save();build();toast(`${id}: этап «${PSTG[i]}».`+(i===4?' Объект ушёл на сервис — следующий плановый выезд в календаре.':''));if(i===4){S.ev.push({d:'22.12',t:'10:00',k:'выезд',x:'Первое ТО после сдачи '+id,who:'Нурлан Т.',ref:id});save()}}
function togTask(id,i){const p=projOf(id);p.tasks[i][1]=p.tasks[i][1]?0:1;save();build()}
function addTask(id){openM('Задача по '+id,'',`<label class="fld">Задача<input id="tk" value="Согласовать дату ПНР с заказчиком"></label><div class="btns"><button class="bt a" onclick="addTask2('${id}')">Добавить</button></div>`)}
function addTask2(id){projOf(id).tasks.push([document.getElementById('tk').value||'Задача',0]);save();closeM();build();toast('Задача добавлена в проект.')}
function writeOff(id){const opts=S.nom.filter(it=>!it.svc&&it.st>0);openM('Списать на '+id,'Остаток уменьшится, себестоимость проекта вырастет, движение попадёт в журнал склада.',`<label class="fld">Позиция<select id="wo">${opts.map(it=>`<option value="${it.i}">${esc(it.n)} · остаток ${it.st}</option>`).join('')}</select></label><label class="fld">Количество<input id="wq" type="number" value="1" min="1"></label><div class="btns"><button class="bt a" onclick="writeOff2('${id}')">Списать</button></div>`)}
function writeOff2(id){const i=+document.getElementById('wo').value,q=Math.max(1,+document.getElementById('wq').value||1),it=N(i),p=projOf(id);if(q>it.st){toast('На складе только '+it.st+' — столько не списать.');return}it.st-=q;it.idle=0;p.cost+=it.c*q;const u=p.used.find(x=>x[0]===i);if(u)u[1]+=q;else p.used.push([i,q]);S.moves.unshift([TODAY.slice(0,5),'Списание на проект',it.art,q,it.cell,id]);save();closeM();build();toast(`Списано ${q} × ${esc(it.n)} на ${id}.`)}
function projAct(id){const p=projOf(id);openM('Акт по проекту '+id,'Формируется из проекта, уходит заказчику на подпись и в 1С как закрывающий документ.',`<div class="kpv" style="box-shadow:none"><b>АКТ ${p.stg>=2?'пусконаладочных работ':'выполненных работ'} № ${id}-${p.stg+1}</b><p class="small">Заказчик: ${esc(CL(p.cl).n)}. Объект: ${esc(p.ttl)}.</p><p class="small">Работы этапа «${PSTG[p.stg]}» выполнены в полном объёме. Оборудование проверено, параметры соответствуют паспортам. Замечаний нет.</p><p class="small">Исполнитель ______ · Заказчик ______</p></div><div class="btns"><button class="bt a" onclick="actSend('${id}')">Отправить на подпись и в 1С</button></div>`)}
function actSend(id){S.c1.unshift([TODAY.slice(0,5)+' '+nowT(),'в 1С','Акт по проекту '+id,'ок']);save();closeM();toast('Акт отправлен заказчику в WhatsApp и выгружен в 1С как реализация.')}
function payIn(id){const p=projOf(id);const rest=p.amt-p.paid;if(rest<=0){toast('Проект оплачен полностью.');return}const x=Math.min(rest,Math.round(p.amt*0.25));p.paid+=x;S.c1.unshift([TODAY.slice(0,5)+' '+nowT(),'из 1С','Поступление по '+id+': '+tg(x),'ок']);save();build();toast(`Поступление ${tg(x)} по ${id} — пришло из выписки через 1С.`)}

/* ---------- сервис ---------- */
const RST=['Новая','Назначена','На выезде','Выполнена'];
function scSvc(){
 return head('Договоры ТО и сервисные заявки','Договоры обслуживания с графиком выездов и заявки от клиентов. Заявка назначается инженеру, он едет, закрывает с актом — клиент получает отчёт в WhatsApp.')+
 strip([['Договоров ТО',S.to.length,mln(S.to.reduce((a,t)=>a+t.sum,0))+' в год'],['Открытых заявок',S.reqs.filter(r=>r.st<3).length,'','wr'],['Срочных',S.reqs.filter(r=>r.st<3&&r.pr==='срочно').length,'','bd'],['Закрыто в декабре',S.reqs.filter(r=>r.st===3).length,'','gd']])+
 `<div class="btns" style="margin:0 0 12px"><button class="bt a" onclick="newReq()">+ Сервисная заявка</button><button class="bt" onclick="go('eng')">Выезды инженеров</button></div>
 <div class="box"><h3>Заявки</h3>${tbl(['№','Клиент, объект','Что случилось','Приоритет','Инженер','Статус',''],S.reqs.map((r,i)=>`<tr><td>${r.id}<div class="small muted">${r.d}</div></td><td>${esc(CL(r.cl).n)}<div class="small muted">${esc(r.obj)}</div></td><td>${esc(r.iss)}${r.act?`<div class="small" style="color:var(--ok)">Акт: ${esc(r.act)}</div>`:''}</td><td>${tag(r.pr,r.pr==='срочно'?'bad':r.pr==='план'?'bl':'')}</td><td>${r.eng?esc(r.eng):'<span style="color:var(--bad)">—</span>'}</td><td>${tag(RST[r.st],r.st===3?'ok':r.st===0?'wr':'')}</td><td>${r.st===0?`<button class="bt s a" onclick="assign(${i})">Назначить</button>`:r.st===1?`<button class="bt s" onclick="reqGo(${i})">Выехал</button>`:r.st===2?`<button class="bt s a" onclick="reqDone(${i})">Закрыть с актом</button>`:''}</td></tr>`))}</div>
 <div class="box"><h3>Договоры ТО</h3>${tbl(['Клиент','Объекты','Периодичность','Следующий выезд','>Сумма в год','До','Статус',''],S.to.map((t,i)=>`<tr><td>${esc(CL(t.cl).n)}</td><td>${esc(t.obj)}</td><td>${t.per}</td><td>${t.next}</td><td class="r">${tg(t.sum)}</td><td class="small">${t.till}</td><td>${tag(t.st,t.st==='продление'?'wr':t.st==='на подписи'?'bl':'ok')}</td><td>${t.st==='продление'?`<button class="bt s a" onclick="renewTO(${i})">Продлить на 2027</button>`:''}</td></tr>`))}</div>`;
}
function newReq(){openM('Сервисная заявка','От клиента по WhatsApp, звонку или из кабинета.',`<label class="fld">Клиент<select id="rc">${S.cl.map(c=>`<option value="${c.i}">${esc(c.n)}</option>`).join('')}</select></label><label class="fld">Объект<input id="ro" value="Станция №1"></label><label class="fld">Что случилось<input id="ri" value="Колонка не печатает чек, ошибка связи с контроллером"></label><label class="fld">Приоритет<select id="rp"><option>срочно</option><option>обычно</option><option>план</option></select></label><div class="btns"><button class="bt a" onclick="newReq2()">Создать</button></div>`)}
function newReq2(){const g=id=>document.getElementById(id).value;S.reqs.unshift({id:'СЗ-'+(S.seq.req++),cl:+g('rc'),obj:g('ro'),iss:g('ri'),pr:g('rp'),eng:'',st:0,d:TODAY.slice(0,5)});save();closeM();build();toast('Заявка создана. Назначьте инженера — он получит её на телефон.')}
function assign(i){openM('Назначить инженера: '+S.reqs[i].id,'',`<div class="btns">${ENGS.map(e=>`<button class="bt" onclick="assign2(${i},'${e}')">${e} · заявок ${S.reqs.filter(r=>r.eng===e&&r.st<3).length}</button>`).join('')}</div>`)}
function assign2(i,e){const r=S.reqs[i];r.eng=e;r.st=1;S.ev.push({d:'17.12',t:'09:30',k:'выезд',x:r.id+' · '+CL(r.cl).n+', '+r.obj,who:e});save();closeM();build();toast(`${r.id} назначена: ${e}. Выезд стоит в календаре, клиенту ушло уведомление.`)}
function reqGo(i){S.reqs[i].st=2;save();build();toast('Инженер на выезде — клиент видит статус.')}
function reqDone(i){const r=S.reqs[i];r.st=3;r.act=r.act||'Неисправность устранена, оборудование проверено, клиент подписал акт на телефоне';const it=S.nom.find(x=>x.art==='SP-GEN');if(/расход/.test(r.iss)&&it&&it.st>0){it.st--;S.moves.unshift([TODAY.slice(0,5),'Списание на сервис',it.art,1,it.cell,r.id])}(S.chat[r.cl]=S.chat[r.cl]||[]).push({me:1,t:`Заявка ${r.id} закрыта: ${r.act}. Акт во вложении.`,h:'16.12 '+nowT(),ch:'WA'});save();build();toast('Заявка закрыта, акт ушёл клиенту в WhatsApp, запчасть списана со склада.')}
function renewTO(i){const t=S.to[i];t.st='на подписи';t.till='31.12.2027';save();build();toast('Договор ТО на 2027 подготовлен и ушёл клиенту на подпись.')}
function scEng(){
 return head('Выезды инженеров','Кто куда едет на этой неделе: плановые ТО, заявки, монтаж и ПНР по проектам. Инженер видит свои выезды на телефоне и закрывает их актом.')+
 `<div class="tw"><table class="t"><thead><tr><th>Инженер</th>${DAYS.slice(2).map(d=>`<th>${d}</th>`).join('')}</tr></thead><tbody>${ENGS.map(e=>`<tr><td><b>${e}</b><div class="small muted">открыто: ${S.reqs.filter(r=>r.eng===e&&r.st<3).length}</div></td>${DAYS.slice(2).map(d=>`<td>${S.ev.filter(x=>x.d===d&&x.who===e).map(x=>`<div class="ri" style="margin:0 0 4px" onclick="evGo('${x.ref||''}')"><span class="tm">${x.t}</span> <b>${esc(x.x)}</b></div>`).join('')||'<span class="muted small">—</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
 <div class="box" style="margin-top:14px"><h3>Заявки без инженера</h3>${S.reqs.filter(r=>r.st===0).map(r=>`<div class="ri"><b>${r.id} · ${esc(CL(r.cl).n)}</b><span>${esc(r.iss)}</span> <button class="bt s a" onclick="assign(${S.reqs.indexOf(r)})">Назначить</button></div>`).join('')||'<span class="muted">Все заявки распределены.</span>'}</div>`;
}

/* ---------- склад ---------- */
const ZONES=[['A','Оборудование: ТРК и насосы'],['B','Уровнемеры, датчики, счётчики'],['C','Фильтры и сливная арматура'],['D','Пистолеты, шланги, муфты'],['E','Контроллеры и КИПиА'],['F','Запчасти ТРК']];
function scWh(){
 return head('Ячейки склада запчастей','Оборудование идёт «с колёс», а запчасти и материалы лежат по ячейкам. Клик по ячейке — что лежит, сколько стоит, сколько без движения; оттуда же приход, списание и перемещение.')+
 strip([['Позиций на складе',S.nom.filter(it=>!it.svc&&it.st>0).length],['Деньги на складе',mln(S.nom.filter(it=>!it.svc).reduce((a,it)=>a+it.st*it.c,0))],['Без движения 180+ дн.',mln(S.nom.filter(it=>!it.svc&&it.st>0&&it.idle>=180).reduce((a,it)=>a+it.st*it.c,0)),'','wr']])+
 `<div class="btns" style="margin:0 0 12px"><button class="bt a" onclick="stockOp('in')">Приход</button><button class="bt" onclick="stockOp('out')">Списание</button><button class="bt" onclick="stockOp('mv')">Перемещение</button><span class="muted small" style="align-self:center">Красная ячейка — неликвид, жёлтая — мало</span></div>
 ${ZONES.map(z=>`<div class="box"><h3>Зона ${z[0]} · ${z[1]}</h3><div class="cells">${[1,2,3,4,5].map(n=>{const cell=z[0]+'-0'+n;const it=S.nom.find(x=>x.cell===cell);if(!it)return `<div class="cell em" onclick="toast('Ячейка ${cell} свободна — можно разместить приход.')"><b>${cell}</b>свободно</div>`;const dead=it.st>0&&it.idle>=180,lo=it.st>0&&it.st<3;return `<div class="cell ${it.st===0?'em':dead?'dead':lo?'lo':''}" onclick="cellInfo('${cell}')"><b>${cell}</b>${esc(it.n.slice(0,34))}<div class="mono">${it.st} ${it.u}</div></div>`}).join('')}</div></div>`).join('')}`;
}
function cellInfo(cell){const it=S.nom.find(x=>x.cell===cell);if(!it)return;openM('Ячейка '+cell,esc(it.n),`<div class="kv"><span>Артикул</span><div class="mono">${it.art}</div><span>Остаток</span><div>${it.st} ${it.u}</div><span>Себестоимость</span><div>${tg(it.st*it.c)}</div><span>Без движения</span><div>${it.idle} дн.</div><span>Синонимы</span><div class="small">${it.syn.map(esc).join(', ')}</div></div><div class="label" style="margin-top:10px"><b>${esc(it.n)}</b><div class="bc"></div><div class="mono small">${it.art} · ${cell}</div></div><div class="btns"><button class="bt a" onclick="stockOp('in',${it.i})">Приход</button><button class="bt" onclick="stockOp('out',${it.i})">Списать</button><button class="bt" onclick="stockOp('mv',${it.i})">Переместить</button></div>`)}
function stockOp(k,pre){const opts=S.nom.filter(it=>!it.svc);openM(({in:'Приход на склад',out:'Списание со склада',mv:'Перемещение между ячейками'})[k],'Движение запишется в журнал, остатки обновятся и уйдут в 1С.',`<label class="fld">Позиция<select id="so">${opts.map(it=>`<option value="${it.i}" ${it.i===pre?'selected':''}>${esc(it.n)} · ${it.st} ${it.u}</option>`).join('')}</select></label>${k!=='mv'?`<label class="fld">Количество<input id="sq" type="number" min="1" value="${k==='in'?5:1}"></label>`:''}${k==='out'?`<label class="fld">Куда<select id="sw">${S.projs.map(p=>`<option>${p.id}</option>`).join('')}${S.reqs.map(r=>`<option>${r.id}</option>`).join('')}<option>брак</option></select></label>`:''}${k==='mv'?`<label class="fld">В ячейку<select id="sc">${ZONES.map(z=>[1,2,3,4,5].map(n=>`<option>${z[0]}-0${n}</option>`).join('')).join('')}</select></label>`:''}${k==='in'?'<label class="fld">Основание<input id="sb" value="поставщик, накладная 4502"></label>':''}<div class="btns"><button class="bt a" onclick="stockOp2('${k}')">Провести</button></div>`)}
function stockOp2(k){const g=id=>(document.getElementById(id)||{}).value;const it=N(+g('so'));const q=Math.max(1,+g('sq')||1);
 if(k==='in'){it.st+=q;it.idle=0;if(!it.cell)it.cell='A-05';S.moves.unshift([TODAY.slice(0,5),'Приход',it.art,q,it.cell,g('sb')||'поставщик'])}
 if(k==='out'){if(q>it.st){toast('На складе только '+it.st+'.');return}it.st-=q;it.idle=0;const w=g('sw');S.moves.unshift([TODAY.slice(0,5),w==='брак'?'Списание в брак':'Списание',it.art,q,it.cell,w]);const p=projOf(w);if(p){p.cost+=it.c*q;const u=p.used.find(x=>x[0]===it.i);if(u)u[1]+=q;else p.used.push([it.i,q])}}
 if(k==='mv'){const c=g('sc');const occ=S.nom.find(x=>x.cell===c&&x.i!==it.i);if(occ){toast('Ячейка '+c+' занята: '+esc(occ.n)+'. Выберите свободную.');return}S.moves.unshift([TODAY.slice(0,5),'Перемещение',it.art,it.st,c,'из '+it.cell]);it.cell=c}
 S.c1.unshift([TODAY.slice(0,5)+' '+nowT(),'в 1С','Складская операция: '+it.art,'ок']);save();closeM();build();toast('Проведено. Остаток обновлён, движение в журнале, 1С получила изменение.')}
function scStock(){
 return head('Остатки и движения','Остатки по позициям с себестоимостью и минимальными запасами. Журнал движений: приход, списание на проекты и сервис, перемещения, брак.')+
 `<div class="btns" style="margin:0 0 12px"><button class="bt a" onclick="stockOp('in')">Приход</button><button class="bt" onclick="stockOp('out')">Списание</button><button class="bt" onclick="stockOp('mv')">Перемещение</button></div>
 <div class="g21"><div class="box"><h3>Остатки</h3>${tbl(['Позиция','Ячейка','>Остаток','>Себест.','>Сумма','Сигнал'],S.nom.filter(it=>!it.svc).map(it=>`<tr onclick="${it.cell?`cellInfo('${it.cell}')`:`toast('Позиция под заказ — на складе не хранится.')`}"><td>${esc(it.n)}</td><td class="mono small">${it.cell||'—'}</td><td class="r">${it.st}</td><td class="r">${fmt(it.c)}</td><td class="r">${fmt(it.st*it.c)}</td><td>${it.st===0?tag('под заказ',''):it.idle>=180?tag('неликвид','bad'):it.st<3?tag('мало','wr'):tag('норма','ok')}</td></tr>`))}</div>
 <div class="box"><h3>Журнал движений</h3>${tbl(['Дата','Операция','Арт.','>Кол-во','Куда/откуда'],S.moves.slice(0,14).map(m=>`<tr><td>${m[0]}</td><td>${m[1]}</td><td class="mono small">${m[2]}</td><td class="r">${m[3]}</td><td class="small">${esc(m[5])}</td></tr>`))}</div></div>`;
}
function scDead(){
 const dead=S.nom.filter(it=>!it.svc&&it.st>0).sort((a,b)=>b.idle-a.idle);const sum=dead.filter(it=>it.idle>=180).reduce((a,it)=>a+it.st*it.c,0);
 return head('Неликвид и оборачиваемость','Что лежит без движения и сколько денег в этом застряло. Решение — уценка, акция для клиентов, возврат поставщику или не закупать больше. Отдельно — что продаётся часто и должно быть в запасе.')+
 said('Последний раз смотрели — около десяти миллионов накопилось на складе. Будем делать аналитику: что у нас продаётся, что держать на складе.','')+
 strip([['Без движения 180+ дн.',mln(sum),dead.filter(it=>it.idle>=180).length+' позиций','bd'],['90–180 дн.',mln(dead.filter(it=>it.idle>=90&&it.idle<180).reduce((a,it)=>a+it.st*it.c,0))],['Ходовые (до 60 дн.)',dead.filter(it=>it.idle<60).length+' позиций','держать запас','gd']])+
 `<div class="box"><h3>Позиции по дням без движения</h3>${tbl(['Позиция','>Остаток','>Без движения','>Деньги','Решение',''],dead.map(it=>`<tr><td>${esc(it.n)}${it.promo?' '+tag('акция −'+it.promo+'%','am'):''}</td><td class="r">${it.st}</td><td class="r">${it.idle} дн.</td><td class="r">${fmt(it.st*it.c)}</td><td>${it.idle>=180?tag('продать','bad'):it.idle>=90?tag('следить','wr'):tag('держать запас','ok')}</td><td>${it.idle>=90&&!it.promo?`<button class="bt s a" onclick="promo(${it.i})">Акция −15%</button> <button class="bt s" onclick="offer(${it.i})">Предложить клиентам</button>`:''}</td></tr>`))}</div>`;
}
function promo(i){const it=N(i);it.promo=15;save();build();toast(`На «${esc(it.n)}» акция −15% — в калькуляторе КП менеджеры видят её и предлагают первой.`)}
function offer(i){const it=N(i);const n=S.cl.filter(c=>/АЗС|нефтебаз|заправ/i.test(c.t)).length;S.cl.forEach(c=>{if(/АЗС|нефтебаз|заправ/i.test(c.t))(S.chat[c.i]=S.chat[c.i]||[]).push({me:1,t:`Есть в наличии: ${it.n} — ${it.st} шт., спеццена. Отгрузим за 1 день.`,h:'16.12 '+nowT(),ch:'WA'})});save();toast(`Рассылка в WhatsApp ушла ${n} клиентам, у которых это оборудование стоит. Ответы придут в их карточки.`)}
function scInv(){
 const z=INVZ;const items=S.nom.filter(it=>it.cell&&it.cell[0]===z);
 return head('Инвентаризация и этикетки','Инвентаризация по зонам без остановки склада: кладовщик вводит факт (или сканирует), система показывает расхождения и проводит корректировку. Этикетки со штрихкодом — на ячейку и на позицию.')+
 `<div class="btns" style="margin:0 0 12px">${ZONES.map(x=>`<button class="bt ${x[0]===z?'p':''}" onclick="INVZ='${x[0]}';INVF={};build()">Зона ${x[0]}</button>`).join('')}</div>
 <div class="g21"><div class="box"><h3>Инвентаризация зоны ${z} <small>${ZONES.find(x=>x[0]===z)[1]}</small></h3>${tbl(['Ячейка','Позиция','>Учёт','>Факт','>Разница'],items.map(it=>{const f=INVF[it.i]==null?it.st:INVF[it.i];const df=f-it.st;return `<tr><td class="mono small">${it.cell}</td><td>${esc(it.n)}</td><td class="r">${it.st}</td><td class="r"><input class="inl" type="number" value="${f}" onchange="INVF[${it.i}]=+this.value;build()"></td><td class="r" style="color:${df<0?'var(--bad)':df>0?'var(--ok)':'inherit'}">${df>0?'+':''}${df}</td></tr>`}))}<div class="btns l"><button class="bt" onclick="invDemo()">Пример: найти расхождение</button><button class="bt a" onclick="invPost()">Провести инвентаризацию</button></div></div>
 <div class="box"><h3>Этикетка ячейки</h3>${items[0]?`<div class="label"><b>${esc(items[0].n)}</b><div class="bc"></div><div class="mono small" style="display:flex;justify-content:space-between"><span>${items[0].art}</span><span>${items[0].cell}</span></div></div>`:''}<div class="btns"><button class="bt" onclick="toast('Этикетки зоны ${z} отправлены на принтер: ${items.length} шт.')">Печать этикеток зоны</button></div></div></div>`;
}
function invDemo(){const it=S.nom.find(x=>x.cell&&x.cell[0]===INVZ&&x.st>1);if(it)INVF[it.i]=it.st-1;build();toast('Введён факт на 1 меньше учёта — видно расхождение. Нажмите «Провести».')}
function invPost(){let n=0;Object.keys(INVF).forEach(k=>{const it=N(+k);const f=INVF[k];if(f!==it.st){S.moves.unshift([TODAY.slice(0,5),'Инвентаризация',it.art,f-it.st,it.cell,'зона '+INVZ]);it.st=Math.max(0,f);n++}});INVF={};save();build();toast(n?`Проведено: ${n} корректировок, остатки обновлены, акт инвентаризации ушёл в 1С.`:'Расхождений нет — учёт совпадает с фактом.')}

/* ---------- KPI ---------- */
function bonusOf(m){const x=S.stat[m];return Math.round(x.marg*S.set.bonus/100+x.meet*S.set.meetB)}
function scKpi(){
 return head('KPI менеджеров и бонусы','Звонки, встречи, отправленные КП, выигранные сделки и маржа — считаются сами из того, что менеджер делает в системе. Бонус — по вашей формуле, её можно поменять ниже.')+
 said('Я хочу всё это контролировать и видеть, и по их заслугам оценивать их труд.','')+
 `<div class="box"><h3>Декабрь 2026</h3>${tbl(['Менеджер','>Звонки','>Встречи','>КП','>Конверсия КП → договор','>Выиграно','>Маржа','>Бонус'],MGRS.map(m=>{const x=S.stat[m];return `<tr><td><b>${m}</b>${m==='Ерлан'?' '+tag('стажёр'):''}</td><td class="r">${x.calls}</td><td class="r">${x.meet}</td><td class="r">${x.kp}</td><td class="r">${x.kp?pct(S.deals.filter(d=>d.mgr===m&&d.st===6).length,x.kp):0}%</td><td class="r">${tg(x.won)}</td><td class="r">${tg(x.marg)}</td><td class="r"><b>${tg(bonusOf(m))}</b></td></tr>`}))}</div>
 <div class="g2"><div class="box"><h3>Формула бонуса</h3><label class="fld">% от маржи выигранных сделок<input type="number" value="${S.set.bonus}" onchange="S.set.bonus=+this.value;save();build()"></label><label class="fld">₸ за проведённую встречу (обследование, презентация)<input type="number" value="${S.set.meetB}" onchange="S.set.meetB=+this.value;save();build()"></label><div class="small muted">Поменяли — бонусы пересчитались сразу. Формулу утверждаете вы, менеджер видит только свою строку.</div></div>
 <div class="box"><h3>Воронка по менеджерам</h3>${MGRS.map(m=>{const ds=S.deals.filter(d=>d.mgr===m&&!d.lost&&d.st<6);const s=ds.reduce((a,d)=>a+dealCalc(d).sum,0);return `<div style="margin:8px 0"><b>${m}</b> · ${ds.length} сделок · ${mln(s)}${bar(pct(s,60e6),'am')}</div>`}).join('')}<div class="btns"><button class="bt" onclick="meetAdd()">+ Отметить встречу Айгерим</button></div></div></div>`;
}
function meetAdd(){S.stat['Айгерим'].meet++;save();build();toast('Встреча учтена — бонус Айгерим вырос на '+tg(S.set.meetB)+'.')}
/* ---------- аналитика ---------- */
function scAnl(){
 const by=GROUPS.map(g=>{let s=0,m=0;S.deals.filter(d=>!d.lost).forEach(d=>d.lines.forEach(l=>{const r=lineCalc(l);if(r.it.g===g){s+=r.sum;m+=r.marg}}));return [g,s,m]}).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);const mx=Math.max.apply(null,by.map(x=>x[1]).concat([1]));
 const lost=S.deals.filter(d=>d.lost);
 return head('Аналитика продаж','Что продаём, на чём зарабатываем, откуда приходят клиенты и почему отказывают. Отчёты, которые вы сейчас собираете вручную, — здесь сами.')+
 strip([['Сделок в работе',S.deals.filter(d=>!d.lost&&d.st<6).length],['Выиграно',S.deals.filter(d=>d.st===6).length],['Проиграно',lost.length,'','bd'],['Средний чек',mln(S.deals.filter(d=>d.lines.length).reduce((a,d)=>a+dealCalc(d).sum,0)/Math.max(1,S.deals.filter(d=>d.lines.length).length))],['Средняя маржа',Math.round(S.deals.filter(d=>d.lines.length).reduce((a,d)=>a+dealCalc(d).mp,0)/Math.max(1,S.deals.filter(d=>d.lines.length).length))+'%']])+
 `<div class="g2"><div class="box"><h3>Сумма в КП по группам оборудования</h3>${by.map(x=>`<div style="display:grid;grid-template-columns:170px minmax(0,1fr) 110px;gap:8px;align-items:center;margin:5px 0"><span class="small">${x[0]}</span>${bar(pct(x[1],mx),'am')}<span class="mono small rt">${mln(x[1])} · ${pct(x[2],x[1])}%</span></div>`).join('')}</div>
 <div class="box"><h3>Источники лидов и причины отказов</h3>${tbl(['Источник','>Лиды','>Договоры'],[['Рекомендации',9,4],['Входящие звонки',7,2],['Instagram',5,1],['Холодные звонки',3,0],['Тендеры',2,1]].map(x=>`<tr><td>${x[0]}</td><td class="r">${x[1]}</td><td class="r">${x[2]}</td></tr>`))}<div style="margin-top:10px">${lost.length?lost.map(d=>`<div class="ri" onclick="openDeal('${d.id}')"><b>${d.id} · ${esc(CL(d.cl).n)}</b><span>${esc(d.lost)}</span></div>`).join(''):'<span class="muted small">Проигранных сделок нет — отметьте «Проиграна» в карточке, причина появится здесь.</span>'}</div></div></div>`;
}
/* ---------- финмодель ---------- */
const MON=['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
let SCN=0;
function scFin(){
 const f=S.fin;const k=1+SCN/100;const rows=MON.map((m,i)=>{const pl=f.plan[i]*k,fa=f.fact[i],mp=fa*(1-f.varp),pr=mp-f.fixed;return [m,pl,fa,mp,pr]});const T=rows.reduce((a,r)=>[0,a[1]+r[1],a[2]+r[2],a[3]+r[3],a[4]+r[4]],[0,0,0,0,0]);
 return head('Финмодель: план-факт','По логике, которую вы строите с финсоветом: выручка → переменные затраты (оборудование, материалы, бригада) → маржинальный доход → постоянные затраты → прибыль. Факт приходит из 1С и проектов, план вводится здесь. Финдиректор видит то же самое.')+
 said('У меня сейчас финансовая модель по методике, которую прошли на обучении. Финдиректора я обязательно приглашаю — взаимодействие с 1С, налоги.','Модель переносим 1-в-1: ваши статьи и формулы, факт — автоматически.')+
 strip([['Выручка план',fmt(T[1])+' млн'],['Выручка факт',fmt(T[2])+' млн',pct(T[2],T[1])+'%',T[2]>=T[1]?'gd':'wr'],['Маржинальный доход',fmt(T[3])+' млн',Math.round((1-f.varp)*100)+'% от выручки'],['Постоянные',fmt(f.fixed*12)+' млн','в год'],['Прибыль',fmt(T[4])+' млн','',T[4]>0?'gd':'bd']])+
 `<div class="btns" style="margin:0 0 12px"><span class="muted small" style="align-self:center">Сценарий плана:</span>${[0,10,-10].map(v=>`<button class="bt ${SCN===v?'p':''}" onclick="SCN=${v};build()">${v===0?'базовый':v>0?'+10% продаж':'−10% продаж'}</button>`).join('')}<label class="small muted" style="align-self:center">Доля переменных затрат <input class="inl" type="number" step="1" value="${Math.round(f.varp*100)}" onchange="S.fin.varp=(+this.value||71)/100;save();build()">%</label><label class="small muted" style="align-self:center">Постоянные в месяц, млн <input class="inl" type="number" step="0.1" value="${f.fixed}" onchange="S.fin.fixed=+this.value||9.8;save();build()"></label></div>
 <div class="box"><h3>По месяцам, млн ₸ <small>план можно править прямо в таблице</small></h3>${tbl(['Месяц','>План','>Факт','>Отклонение','>Маржинальный доход','>Прибыль'],rows.map((r,i)=>`<tr><td>${r[0]}</td><td class="r"><input class="inl" type="number" value="${f.plan[i]}" onchange="S.fin.plan[${i}]=+this.value||0;save();build()"></td><td class="r">${fmt(r[2])}</td><td class="r" style="color:${r[2]>=r[1]?'var(--ok)':'var(--bad)'}">${r[2]-r[1]>=0?'+':''}${(r[2]-r[1]).toFixed(1)}</td><td class="r">${r[3].toFixed(1)}</td><td class="r" style="color:${r[4]>=0?'var(--ok)':'var(--bad)'}">${r[4].toFixed(1)}</td></tr>`).concat([`<tr class="tot"><td>Итого</td><td class="r">${fmt(T[1])}</td><td class="r">${fmt(T[2])}</td><td class="r">${(T[2]-T[1]).toFixed(1)}</td><td class="r">${T[3].toFixed(1)}</td><td class="r">${T[4].toFixed(1)}</td></tr>`]))}<div class="small muted" style="margin-top:6px">Декабрь — факт на 16.12. Проекты П-31 и П-32 закрываются до конца года и добавят выручку.</div></div>
 <div class="box"><h3>План-факт по проектам</h3>${tbl(['Проект','>Сумма','>Себест. план','>Себест. факт','>Маржа факт'],S.projs.map(p=>`<tr onclick="openProj('${p.id}')"><td>${p.id} ${esc(p.ttl)}</td><td class="r">${tg(p.amt)}</td><td class="r">${tg(Math.round(p.amt*.7))}</td><td class="r">${tg(p.cost)}</td><td class="r">${pct(p.amt-p.cost,p.amt)}%</td></tr>`))}</div>`;
}
/* ---------- ДДС и дебиторка ---------- */
function scDds(){
 const deb=S.projs.filter(p=>p.amt>p.paid);
 return head('Деньги и дебиторка','Кто сколько должен по проектам и сделкам, когда ждём оплату, что платим поставщикам. Поступления приходят из банковской выписки через 1С — вручную ничего сверять не надо.')+
 strip([['Должны нам',mln(deb.reduce((a,p)=>a+p.amt-p.paid,0)),deb.length+' проекта','bd'],['Ждём в декабре',mln(deb.reduce((a,p)=>a+(p.amt-p.paid)*.6,0))],['Платим поставщикам в декабре',mln(18.4)],['Остаток на счетах',mln(26.7),'по данным 1С на 16.12']])+
 `<div class="box"><h3>Дебиторка по проектам</h3>${tbl(['Проект','Клиент','>Сумма','>Оплачено','>Долг',''],deb.map(p=>`<tr><td>${p.id}</td><td>${esc(CL(p.cl).n)}</td><td class="r">${tg(p.amt)}</td><td class="r">${tg(p.paid)}</td><td class="r" style="color:var(--bad)">${tg(p.amt-p.paid)}</td><td><button class="bt s a" onclick="payIn('${p.id}')">Пришла оплата</button> <button class="bt s" onclick="remind(${p.cl},'${p.id}')">Напомнить</button></td></tr>`))}</div>
 <div class="box"><h3>Платёжный календарь</h3>${tbl(['Дата','Что','>Сумма','Тип'],[['18.12','Оплата «Береке» по П-33',510000,'приход'],['20.12','Поставщик ТРК: предоплата по С-214',12800000,'расход'],['24.12','«Жол Ойл»: финальный платёж П-31',7800000,'приход'],['25.12','Зарплата и налоги',8900000,'расход'],['28.12','Поставщик резервуаров: аванс С-215',3400000,'расход']].map(x=>`<tr><td>${x[0]}</td><td>${x[1]}</td><td class="r" style="color:${x[3]==='приход'?'var(--ok)':'var(--bad)'}">${x[3]==='приход'?'+':'−'}${fmt(x[2])}</td><td>${tag(x[3],x[3]==='приход'?'ok':'bad')}</td></tr>`))}</div>`;
}
function remind(ci,pid){(S.chat[ci]=S.chat[ci]||[]).push({me:1,t:`Напоминаем об оплате по проекту ${pid}. Счёт во вложении.`,h:'16.12 '+nowT(),ch:'WA'});save();toast('Напоминание со счётом ушло клиенту в WhatsApp и сохранено в его карточке.')}
/* ---------- 1С ---------- */
function scC1(){
 return head('Обмен с 1С','1С остаётся у бухгалтерии: номенклатура, остатки и поступления денег приходят в систему, а счета на оплату, реализации, акты и закрывающие документы уходят в 1С из сделок и проектов. Менеджер в 1С не заходит.')+
 strip([['Последний обмен',S.c1[0]?S.c1[0][0]:'—'],['Позиций из 1С','1 014'],['Документов в 1С за декабрь',S.c1.filter(x=>x[1]==='в 1С').length+18],['Ошибок',0,'','gd']])+
 `<div class="g2"><div class="box"><h3>Из 1С в систему</h3><div class="ri" style="cursor:default"><b>Номенклатура и цены</b><span>раз в час и по кнопке</span> <button class="bt s a" onclick="sync1c('из 1С','Номенклатура и цены: 1 014 позиций')">Загрузить сейчас</button></div><div class="ri" style="cursor:default"><b>Остатки</b><span>после каждой складской операции</span> <button class="bt s a" onclick="sync1c('из 1С','Остатки склада')">Загрузить</button></div><div class="ri" style="cursor:default"><b>Поступления денег</b><span>из банковской выписки</span> <button class="bt s a" onclick="sync1c('из 1С','Поступления денег: 2 платежа')">Загрузить</button></div></div>
 <div class="box"><h3>Из системы в 1С</h3><div class="ri" style="cursor:default"><b>Счёт на оплату</b><span>по выигранной сделке, из калькулятора</span> <button class="bt s a" onclick="sync1c('в 1С','Счёт на оплату по ${S.deals.find(d=>d.st>=5)?S.deals.find(d=>d.st>=5).id:'С-217'}')">Выгрузить</button></div><div class="ri" style="cursor:default"><b>Реализация и накладная</b><span>при отгрузке оборудования</span> <button class="bt s a" onclick="sync1c('в 1С','Реализация П-31: накладная на оборудование')">Выгрузить</button></div><div class="ri" style="cursor:default"><b>Акт выполненных работ</b><span>монтаж, ПНР, ТО</span> <button class="bt s a" onclick="sync1c('в 1С','Акт ПНР П-31')">Выгрузить</button></div></div></div>
 <div class="box"><h3>Журнал обмена</h3>${tbl(['Когда','Куда','Что','Статус'],S.c1.slice(0,14).map(x=>`<tr><td class="mono small">${x[0]}</td><td>${tag(x[1],x[1]==='в 1С'?'bl':'am')}</td><td>${esc(x[2])}</td><td>${tag(x[3],'ok')}</td></tr>`))}</div>`;
}
function sync1c(dir,what){S.c1.unshift([TODAY.slice(0,5)+' '+nowT(),dir,what,'ок']);save();build();toast(`${dir==='в 1С'?'Выгружено в 1С':'Загружено из 1С'}: ${esc(what)}.`)}
/* ---------- настройки ---------- */
function scSet(){
 return head('Настройки: прайс, скидки, синонимы, НДС','Правила, по которым работает калькулятор КП. Меняет собственник — сразу действует у всех.')+
 `<div class="g2"><div class="box"><h3>Скидки и маржа</h3><label class="fld">Лимит скидки менеджера, %<input type="number" value="${S.set.maxDisc}" onchange="S.set.maxDisc=+this.value;save();build()"></label><label class="fld">Лимит скидки собственника, %<input type="number" value="${S.set.ownDisc}" onchange="S.set.ownDisc=+this.value;save();build()"></label><label class="fld">Минимальная маржа КП, % (ниже — согласование)<input type="number" value="${S.set.floor}" onchange="S.set.floor=+this.value;save();build()"></label><label class="fld">НДС<select onchange="S.set.vat=+this.value;save();build()"><option value="1" ${S.set.vat?'selected':''}>начислять 16% (с 2026 года)</option><option value="0" ${!S.set.vat?'selected':''}>не начислять</option></select></label></div>
 <div class="box"><h3>Прайс</h3><div class="small muted" style="margin-bottom:8px">Цены приходят из 1С. Можно поднять прайс группы на процент — например, при росте курса.</div>${GROUPS.filter(g=>g!=='Услуги').slice(0,6).map(g=>`<div class="ri" style="cursor:default"><b>${g}</b><span>${S.nom.filter(it=>it.g===g).length} поз.</span> <button class="bt s" onclick="priceUp('${g}',5)">+5%</button> <button class="bt s" onclick="priceUp('${g}',-5)">−5%</button></div>`).join('')}</div></div>
 <div class="box"><h3>Демо</h3><div class="small muted" style="margin-bottom:8px">Все ваши действия сохраняются в этом браузере. Сброс вернёт исходные данные.</div><button class="bt d" onclick="resetDemo()">Сбросить демо</button></div>`;
}
function priceUp(g,p){S.nom.forEach(it=>{if(it.g===g)it.p=Math.round(it.p*(1+p/100))});save();build();toast(`Прайс группы «${g}» изменён на ${p>0?'+':''}${p}% — калькулятор и новые КП считают по новым ценам.`)}
function resetDemo(){S=seed();save();SELD='С-214';SELP='П-31';SELC=0;build();toast('Демо сброшено к исходным данным.')}
/* ---------- стоимость ---------- */
function scLaunch(){
 return head('Стоимость и запуск','Одна система под ваш процесс: CRM, калькулятор КП, проекты, сервис, склад, аналитика и обмен с 1С. Делаем с нуля под вас — без лишнего, как у коробочных CRM.')+
 strip([['Стандартный пакет','2 800 000 ₸','CRM, КП, склад, аналитика, интеграции'],['Интеграция с 1С','800 000 ₸','отдельный пакет'],['Итого','3 600 000 ₸','без абонплаты','gd'],['Срок','4–6 недель','с полировкой']])+
 `<div class="g2"><div class="box"><h3>Этапы и оплата стандартного пакета</h3>${tbl(['Этап','Что','>Оплата'],[['1. Старт','утверждаем функционал по демо',280000],['2. Выкатка базы','рабочая система на вашем сервере',1260000],['3. Полировка и сдача','5–7 версий по вашим правкам, обучение, передача кода',1260000]].map(x=>`<tr><td>${x[0]}</td><td>${x[1]}</td><td class="r">${tg(x[2])}</td></tr>`))}<div class="small muted" style="margin-top:6px">1С — отдельным пакетом, график оплаты согласуем в договоре.</div></div>
 <div class="box"><h3>Что входит</h3><ul style="margin-left:18px;font-size:13px"><li>Холодная база, воронка, карточки клиентов</li><li>Калькулятор КП из прайса, скидки и маржа, КП в PDF → WhatsApp/почта</li><li>WhatsApp, почта, IP-телефония, Telegram, Instagram</li><li>Календари: звонки, встречи, оплаты, выезды</li><li>Проекты: поставка → монтаж → ПНР → сдача → сервис</li><li>Договоры ТО, сервисные заявки, выезды инженеров</li><li>Склад запчастей: ячейки, движения, инвентаризация, неликвид</li><li>KPI и бонусы менеджеров, аналитика, финмодель план-факт</li><li>Сервер ~5 $/мес, бэкапы 30 дней; код и права — ваши</li><li>3 месяца поддержки, дальше 20 $/ч по необходимости</li></ul></div></div>`;
}

/* ---------- правая рейка ---------- */
function rail(){const ap=S.appr.filter(a=>!a.st);return `<h4>Сегодня, 16.12</h4>${S.ev.filter(e=>e.d==='16.12'||e.d==='17.12').slice(0,6).map(e=>`<div class="ri" onclick="evGo('${e.ref||''}')"><span class="tm">${e.d} ${e.t}</span><b>${esc(e.x)}</b><span>${esc(e.who)}</span></div>`).join('')}${ap.length&&isOwner()?`<h4>Согласовать</h4>${ap.map(a=>`<div class="ri" onclick="go('dash')"><b>${esc(a.what)}</b><span>${esc(a.who)} · ${a.deal}</span></div>`).join('')}`:''}<h4>Горит</h4>${S.reqs.filter(r=>r.st<3&&r.pr==='срочно').map(r=>`<div class="ri" onclick="go('${allowed('svc')?'svc':cur}')"><b>${r.id} · ${esc(CL(r.cl).n)}</b><span>${esc(r.iss)}</span></div>`).join('')||'<span class="small muted">ничего</span>'}`}

/* ---------- каркас ---------- */
const SC={dash:scDash,cal:scCal,cold:scCold,pipe:scPipe,deal:scDeal,client:scClient,calc:scCalc,kp:scKP,nom:scNom,projs:scProjs,proj:scProj,svc:scSvc,eng:scEng,wh:scWh,stock:scStock,dead:scDead,inv:scInv,kpi:scKpi,anl:scAnl,fin:scFin,dds:scDds,c1:scC1,set:scSet,launch:scLaunch};
function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${esc(k)}')"><div class="rav">${v.av}</div><div><b>${esc(k)}</b><span>${esc(v.n)} · ${esc(v.note)}</span></div></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option>${esc(k)}</option>`).join('')}
function enter(k){role=ROLES[k]?k:'Собственник';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');document.getElementById('rsel').value=role;document.getElementById('me').textContent=ROLES[role].av;if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role;if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`Роль <b>${esc(role)}</b>: ${esc(ROLES[role].note)}.`)}
function buildNav(){const ms=MODS.filter(m=>m.sub.some(x=>allowed(x[0])));const M=MODS.find(m=>m.k===MODOF[cur]);
 document.getElementById('mods').innerHTML=ms.map(m=>`<a class="${m.k===M.k?'on':''}" onclick="go('${m.sub.find(x=>allowed(x[0]))[0]}')">${m.n}</a>`).join('');
 document.getElementById('subs').innerHTML=M.sub.filter(x=>allowed(x[0])).map(x=>`<a class="${x[0]===cur?'on':''}" onclick="go('${x[0]}')">${esc(x[1])}</a>`).join('');
 document.getElementById('crumb').textContent=role+' · '+ROLES[role].n;document.getElementById('rail').innerHTML=rail()}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];buildNav();document.getElementById('ttl').textContent=SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();try{history.replaceState(null,'','?s='+cur)}catch(e){}}
function go(k){if(!allowed(k)){toast('Этой роли раздел недоступен — так работают права. Переключите роль.');return}cur=k;build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(m){const t=document.getElementById('toast');t.innerHTML=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6500)}
const TOUR=[
 ['dash','Собственник','1 · Пульт: воронка в деньгах, проекты по этапам, сервис, неликвид на складе и что ждёт вашего решения.'],
 ['cold','Менеджер продаж','2 · Холодный звонок по скрипту: интерес — и лид уже в воронке, звонок в KPI.',()=>{const i=S.cold.findIndex(x=>x.st==='new');if(i>=0){coldCall(i);setTimeout(()=>callRes(i,'interest'),1200)}}],
 ['calc','Менеджер продаж','3 · Калькулятор КП: ищем «усс» — находится датчик, он есть на складе, закупать не надо.',()=>{SELD='С-215';CQ='усс';build();setTimeout(()=>cadd(9),600)}],
 ['calc','Менеджер продаж','4 · Скидка 5% — сумма, НДС и маржа пересчитались сами. Выше лимита — запрос собственнику.',()=>{SELD='С-215';cdAll(5);setTimeout(()=>reqAppr('С-215'),600)}],
 ['dash','Собственник','5 · Собственник согласует скидку одной кнопкой прямо на пульте.',()=>{const a=S.appr.filter(x=>!x.st).pop();if(a)setTimeout(()=>approve(a.id,1),900)}],
 ['kp','Менеджер продаж','6 · КП собирается из калькулятора и уходит в WhatsApp. Звонок-напоминание — в календаре.',()=>{SELD='С-215';makeKP('С-215');setTimeout(()=>sendKP('WA'),900)}],
 ['proj','Собственник','7 · Сделку выиграли — проект с графиком поставки, монтажа и ПНР по срокам позиций.',()=>{setStage('С-215',6);setTimeout(()=>toProject('С-215'),600)}],
 ['svc','Инженер · сервис','8 · Сервис: заявка, назначение инженера, закрытие с актом — клиенту в WhatsApp.',()=>{const i=S.reqs.findIndex(r=>r.st===0);if(i>=0)assign2(i,'Нурлан Т.')}],
 ['dead','Собственник','9 · Неликвид: ~10 млн без движения. Акция −15% или рассылка клиентам — в один клик.'],
 ['fin','Финдиректор','10 · Финмодель план-факт по вашей методике: факт — из 1С и проектов.'],
 ['launch','Собственник','11 · Всё одной системой: 2,8 млн + 1С 0,8 млн, 4–6 недель, без абонплаты.']
];
let ti=-1,tRun=false,tTo=null;function tour(){if(tRun){tRun=false;clearTimeout(tTo);return}tRun=true;ti=-1;step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast('Сценарий закончен — всё можно нажимать самому. Сброс данных — в «Настройках».');return}const [k,r,m,f]=TOUR[ti];if(role!==r){role=r;document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role}cur=k;closeM();build();window.scrollTo(0,0);if(f){try{f()}catch(e){}}setTimeout(()=>toast('<b>'+m+'</b>'),1400);tTo=setTimeout(step,7000)}
function stopTour(){tRun=false;clearTimeout(tTo)}
(function(){renderRoles();document.getElementById('rsel').addEventListener('change',e=>switchRole(e.target.value));document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeM();stopTour()}});
 let q='';try{q=new URLSearchParams(location.search).get('s')||''}catch(e){}
 if(q&&MODOF[q]){const pref={cold:'Менеджер продаж',svc:'Инженер · сервис',eng:'Инженер · сервис',inv:'Кладовщик',fin:'Финдиректор',dds:'Финдиректор'};cur=q;enter(pref[q]||'Собственник')}})();
