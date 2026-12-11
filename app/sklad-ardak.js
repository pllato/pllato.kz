// ПалетПорт — демо WMS ответственного хранения для Ардака (Астана). Компании, товары, люди и цифры вымышленные.
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const fmt=n=>new Intl.NumberFormat('ru-RU').format(Math.round(n));
const tg=n=>fmt(n)+' ₸';
const mln=n=>(n/1e6).toLocaleString('ru-RU',{maximumFractionDigits:1})+' млн ₸';
const pct=(a,b)=>b?Math.round(a/b*100):0;
const bar=(w,c)=>`<div class="bar ${c||''}"><i style="width:${Math.max(2,Math.min(100,w))}%"></i></div>`;
const said=(q,a)=>`<div class="said"><b>АРДАК, ВСТРЕЧА 11.12</b><i>«${q}»</i>${a?`<div class="sa">${a}</div>`:''}</div>`;
const tbl=(h,rows)=>`<div class="tw"><table class="t"><thead><tr>${h.map(x=>`<th${x[0]==='>'?' class="r"':''}>${x.replace(/^>/,'')}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
const kpi=a=>`<div class="kpi">${a.map(x=>`<div class="${x[3]||''}"><small>${x[0]}</small><b>${x[1]}</b>${x[2]?`<i>${x[2]}</i>`:''}</div>`).join('')}</div>`;
const hint=t=>`<div class="hint"><b>Как это работает:</b> ${t}</div>`;
const tag=(t,c)=>`<span class="tg ${c||''}">${t}</span>`;
const head=(t,s)=>`<div class="ph1">${t}</div><div class="psub">${s}</div>`;
const adr=a=>`<span class="adr">${a}</span>`;
const TODAY=new Date(2026,11,11);
const days=iso=>Math.round((new Date(iso+'T00:00:00')-TODAY)/864e5);
const dt=iso=>iso.split('-').reverse().join('.');
function expTag(iso,cl){if(!iso)return '—';const d=days(iso);const mn=cl?CL[cl].min:30;const c=d<mn?'bad':d<mn*2?'wr':'ok';return `<span class="exp ${c}">${dt(iso)}</span> <span class="small muted">${d<0?'просрочен':d+' дн.'}</span>`}

const SEC=[
 {k:'own',c:'01',n:'Пульт',sub:[['dash','Пульт собственника'],['report','Отчёты']]},
 {k:'req',c:'02',n:'Заявки',sub:[['reqs','Заявки клиентов'],['rq','Карточка заявки'],['log','Журнал операций и услуг']]},
 {k:'wh',c:'03',n:'Склад',sub:[['map','Карта склада'],['cell','Карточка ячейки'],['batches','Партии и сроки'],['nom','Номенклатура клиентов'],['move','Перемещения'],['inv','Инвентаризация'],['labels','Этикетки'],['topo','Топология склада']]},
 {k:'tsd',c:'04',n:'ТСД',sub:[['tin','Приёмка и размещение'],['tpick','Отбор по заявке']]},
 {k:'cli',c:'05',n:'Клиенты',sub:[['rules','Правила клиентов'],['cab','Кабинет клиента'],['cnew','Заявка из кабинета']]},
 {k:'fin',c:'06',n:'Деньги',sub:[['bill','Биллинг за месяц'],['tariffs','Тарифы клиентов'],['launch','Стоимость и запуск']]}
];
const SECOF={},SUBN={},ALL=[];SEC.forEach(s=>s.sub.forEach(x=>{SECOF[x[0]]=s.k;SUBN[x[0]]=x[1];ALL.push(x[0])}));
const ROLES={
 'Собственник':{av:'АР',n:'Ардак',note:'всё: пульт, заявки, склад, клиенты, биллинг',s:ALL.slice()},
 'Менеджер склада':{av:'ДС',n:'Динара, диспетчер',note:'заявки клиентов, назначение, партии и сроки, правила',s:['reqs','rq','log','dash','map','cell','batches','nom','move','inv','labels','topo','rules']},
 'Заскладом':{av:'ЕР',n:'Ержан + ТСД',note:'терминал: приёмка, размещение, отбор, инвентаризация',s:['tin','tpick','inv','map','cell','move','labels','batches','rq']},
 'Клиент':{av:'НБ',n:'ТОО «Нурбейкер»',note:'кабинет: свои остатки, сроки, заявки, отчёты, счёт',s:['cab','cnew','rq']},
 'Бухгалтер':{av:'ГЛ',n:'Гульмира',note:'биллинг из журнала операций, тарифы, акты',s:['bill','tariffs','log','rq','report']}
};
let role='Собственник',cur='dash';
function allowed(k){return ROLES[role].s.indexOf(k)>=0}

/* ---------- клиенты-поклажедатели и их правила ---------- */
const CL={
 nb:{n:'Нурбейкер',seg:'продукты: мука, сахар, крупы',c:'c1',col:'#2f5d8a',mode:'FEFO',min:30,mix:'запрещено',wk:'да, +50%',photo:'да',t:{in:1500,out:1500,day:320,sv:300,hr:4500}},
 cd:{n:'ЧистоДом KZ',seg:'бытовая химия',c:'c2',col:'#2b7a4b',mode:'FIFO',min:0,mix:'запрещено',wk:'нет',photo:'нет',t:{in:1400,out:1400,day:300,sv:250,hr:4500}},
 sl:{n:'СладЛайн',seg:'кондитерка, FMCG',c:'c3',col:'#c79600',mode:'FEFO',min:45,mix:'запрещено',wk:'да, +50%',photo:'да',t:{in:1600,out:1600,day:340,sv:300,hr:5000}},
 sm:{n:'СтройМикс',seg:'сухие смеси, стройматериалы',c:'c4',col:'#8a5a9e',mode:'FIFO',min:60,mix:'разрешено в своей зоне',wk:'да, +50%',photo:'нет',t:{in:1300,out:1300,day:280,sv:250,hr:4000}},
 af:{n:'АкваФреш',seg:'вода и напитки',c:'c5',col:'#b86a2a',mode:'FEFO',min:20,mix:'запрещено',wk:'да, +50%',photo:'нет',t:{in:1500,out:1500,day:320,sv:300,hr:4500}},
 zm:{n:'ЗооМир',seg:'корма для животных',c:'c6',col:'#5a7d2a',mode:'FEFO',min:30,mix:'запрещено',wk:'нет',photo:'да',t:{in:1400,out:1400,day:300,sv:300,hr:4500}}
};
const CLK=Object.keys(CL);
/* номенклатура: [код, клиент, наименование, упаковка, шт на паллете, штрихкод (null — клеим свой), срок годности, зона] */
const SKU=[
 ['NB-01','nb','Мука пшеничная в/с, мешок 50 кг','мешок',40,'4870101000017','12 мес','A'],
 ['NB-02','nb','Сахар-песок, мешок 50 кг','мешок',40,'4870101000024','24 мес','A'],
 ['NB-03','nb','Крупа гречневая, мешок 25 кг','мешок',48,'4870101000031','18 мес','A'],
 ['NB-04','nb','Мука ржаная обдирная, 50 кг','мешок',40,null,'9 мес','A'],
 ['CD-01','cd','Порошок стиральный 9 кг','коробка',60,'4607001200014','36 мес','B'],
 ['CD-02','cd','Средство для посуды 5 л × 4','коробка',36,'4607001200021','24 мес','B'],
 ['CD-03','cd','Отбеливатель 1 л × 12','коробка',54,'4607001200038','12 мес','B'],
 ['SL-01','sl','Печенье сахарное, короб 4 кг','короб',96,'4870202000016','6 мес','A'],
 ['SL-02','sl','Конфеты глазированные, короб 5 кг','короб',80,'4870202000023','9 мес','A'],
 ['SL-03','sl','Вафли, короб 3,6 кг','короб',120,'4870202000030','8 мес','A'],
 ['SM-01','sm','Смесь штукатурная гипсовая 30 кг','мешок',40,'4870303000011','12 мес','C'],
 ['SM-02','sm','Клей плиточный 25 кг','мешок',48,'4870303000028','12 мес','C'],
 ['SM-03','sm','Грунтовка глубокого проникновения 10 л','канистра',60,null,'24 мес','C'],
 ['AF-01','af','Вода питьевая 0,5 л × 12','упаковка',84,'4870404000016','12 мес','C'],
 ['AF-02','af','Вода питьевая 19 л','бутыль',40,'4870404000023','6 мес','C'],
 ['ZM-01','zm','Корм сухой для собак 15 кг','мешок',50,'4870505000015','18 мес','B'],
 ['ZM-02','zm','Корм влажный, пауч 85 г × 24','короб',90,'4870505000022','24 мес','D'],
 ['ZM-03','zm','Наполнитель древесный 10 кг','мешок',60,null,'—','B']
];
const SK={};SKU.forEach(s=>SK[s[0]]={c:s[0],cl:s[1],n:s[2],u:s[3],pp:s[4],bc:s[5],sl:s[6],z:s[7]});
/* партии на складе: [sku, партия, срок годности, адрес, паллет] */
const LOT=[
 ['NB-01','2609','2026-12-29','A-03-1-02',2],['NB-01','2610','2027-02-20','A-03-1-04',4],['NB-01','2611','2027-05-15','A-03-2-07',6],
 ['NB-02','S-118','2028-03-01','A-03-2-01',5],['NB-02','S-121','2028-06-10','A-03-3-03',3],['NB-03','G-44','2027-08-12','A-03-3-08',4],['NB-04','R-07','2027-01-05','A-03-4-05',2],
 ['SL-01','PC-1102','2027-01-14','A-05-1-01',6],['SL-01','PC-1123','2027-04-02','A-05-1-03',8],['SL-02','KN-0931','2027-02-18','A-05-2-02',5],['SL-03','WF-1115','2027-07-30','A-05-3-06',7],
 ['CD-01','P-552','2029-01-01','B-02-1-01',9],['CD-02','F-210','2028-05-01','B-02-2-04',6],['CD-03','W-077','2027-03-15','B-02-3-02',4],
 ['SM-01','GS-31','2027-09-01','C-01-0-03',12],['SM-02','KL-19','2027-06-20','C-01-0-05',10],['SM-03','GR-04','2028-10-01','C-02-0-01',6],
 ['AF-01','V-1201','2027-11-30','C-03-0-02',14],['AF-02','B-1130','2026-12-28','C-03-0-06',3],['AF-02','B-1207','2027-05-25','C-03-0-07',8],
 ['ZM-01','DG-88','2027-10-10','B-04-1-02',7],['ZM-02','WT-15','2028-08-01','D-01-2-03',3],['ZM-03','WD-12','2030-01-01','B-04-2-05',5]
].map(x=>({sku:x[0],b:x[1],exp:x[2],a:x[3],p:x[4]}));
const lotsOf=cl=>LOT.filter(l=>SK[l.sku].cl===cl&&l.p>0);
/* ---------- топология: 3 000 паллетомест ---------- */
const ZONES=[
 {z:'A',n:'Стеллажи · продукты, сухое',type:'стеллаж',racks:13,lv:4,cells:20,temp:'+5…+25',x:20,y:20,w:300,h:180},
 {z:'B',n:'Стеллажи · химия, корма',type:'стеллаж',racks:12,lv:4,cells:20,temp:'+5…+25',x:340,y:20,w:280,h:180},
 {z:'C',n:'Напольное хранение',type:'напольное',racks:8,lv:1,cells:80,temp:'0…+30',x:20,y:220,w:300,h:130},
 {z:'D',n:'Холод +2…+8',type:'стеллаж',racks:6,lv:4,cells:10,temp:'+2…+8',x:340,y:220,w:150,h:130},
 {z:'R',n:'Приёмка / отгрузка (буфер)',type:'буфер',racks:2,lv:1,cells:40,temp:'—',x:500,y:220,w:120,h:60},
 {z:'X',n:'Брак и карантин',type:'брак',racks:1,lv:1,cells:40,temp:'—',x:500,y:290,w:120,h:60}
];
ZONES.forEach(z=>z.cap=z.racks*z.lv*z.cells);
const CAP=ZONES.reduce((s,z)=>s+z.cap,0);
const OCC={A:874,B:806,C:512,D:146,R:38,X:9};
const OCCT=Object.values(OCC).reduce((a,b)=>a+b,0);
function hsh(s){let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))%9973;return h}
function cellInfo(a){const l=LOT.find(x=>x.a===a&&x.p>0);if(l)return {lot:l,cl:SK[l.sku].cl};const z=a[0];const h=hsh(a);const fill=(OCC[z]||0)/(ZONES.find(q=>q.z===z)||{cap:1}).cap;if((h%100)/100>fill)return null;
 const pool=z==='A'?['nb','sl','nb','sl']:z==='B'?['cd','zm','cd']:z==='C'?['sm','af','sm']:['zm'];return {gen:true,cl:pool[h%pool.length],p:1+(h%3)}}
/* ---------- заявки клиентов ---------- */
const ST=['Новая','Принята','В работе (ТСД)','Выполнена','В биллинге'];
const TYP={in:'Приход',out:'Отгрузка',sv:'Услуга'};
let REQ=[
 {id:'ЗП-0418',t:'in',cl:'nb',src:'кабинет',st:1,cr:'11.12 08:40',need:'11.12 до 14:00',who:'Ержан',car:'Isuzu 017 ABA 01',lines:[['NB-01',12,'2612','2027-06-10'],['NB-02',6,'S-124','2028-07-01'],['NB-03',4,'G-47','2027-10-20']],hist:[['08:40','Нурбейкер (кабинет)','подал заявку на приход: 22 паллеты'],['08:52','Динара','приняла, ворота 2, назначен Ержан']]},
 {id:'ЗО-0592',t:'out',cl:'nb',src:'кабинет',st:1,cr:'11.12 09:15',need:'11.12 до 16:00',who:'Ержан',car:'самовывоз клиента',lines:[['NB-01',6],['NB-02',2]],hist:[['09:15','Нурбейкер (кабинет)','заявка на отгрузку: мука 6 пал, сахар 2 пал'],['09:20','Динара','приняла, назначен Ержан']]},
 {id:'ЗО-0591',t:'out',cl:'sl',src:'e-mail → внесла Динара',st:2,cr:'11.12 08:05',need:'11.12 до 12:00',who:'Асхат',car:'Газель 554 KZA 01',lines:[['SL-01',4],['SL-02',2]],hist:[['08:05','Динара','внесла заявку из письма СладЛайн, PDF приложен'],['08:30','Асхат','начал отбор на ТСД']]},
 {id:'ЗУ-0117',t:'sv',cl:'cd',src:'кабинет',st:0,cr:'11.12 10:02',need:'12.12',who:'',car:'—',svc:'Переклейка этикеток · 240 коробок',lines:[['CD-02',4]],hist:[['10:02','ЧистоДом (кабинет)','заказал переклейку этикеток на 240 коробок']]},
 {id:'ЗП-0417',t:'in',cl:'af',src:'e-mail → внесла Динара',st:0,cr:'11.12 10:20',need:'12.12 до 10:00',who:'',car:'фура 412 AFR 02',lines:[['AF-01',20,'V-1210','2027-12-08'],['AF-02',10,'B-1211','2027-06-05']],hist:[['10:20','Динара','внесла заявку из письма АкваФреш']]},
 {id:'ЗО-0590',t:'out',cl:'sm',src:'кабинет',st:3,cr:'10.12 15:40',need:'11.12 до 09:00',who:'Асхат',car:'КамАЗ 301 SMX 01',lines:[['SM-01',6],['SM-02',4]],hist:[['15:40','СтройМикс (кабинет)','заявка на отгрузку 10 пал'],['07:50','Асхат','отбор со сканом, 10/10'],['08:40','Динара','отгружено, подпись водителя']]},
 {id:'ЗУ-0116',t:'sv',cl:'nb',src:'кабинет',st:3,cr:'10.12 11:00',need:'10.12',who:'Ержан',car:'—',svc:'Пересыпка повреждённых мешков · 2 ч',lines:[['NB-01',1]],hist:[['11:00','Нурбейкер (кабинет)','пересыпка 3 повреждённых мешков'],['13:10','Ержан','выполнено, 2 ч, фото до/после']]},
 {id:'ЗП-0416',t:'in',cl:'zm',src:'кабинет',st:4,cr:'09.12 09:30',need:'09.12',who:'Ержан',car:'фура 118 ZOO 02',lines:[['ZM-01',7,'DG-91','2028-01-15'],['ZM-03',5,'WD-14','2030-03-01']],hist:[['09:30','ЗооМир (кабинет)','приход 12 пал'],['11:05','Ержан','принято со сканом, размещено'],['11:20','система','операции переданы в биллинг декабря']]},
 {id:'ЗО-0589',t:'out',cl:'cd',src:'e-mail → внесла Динара',st:4,cr:'08.12 14:10',need:'09.12',who:'Асхат',car:'Газель 905 CHD 01',lines:[['CD-01',3]],hist:[['14:10','Динара','внесла из письма'],['09:12','Асхат','отбор, отгрузка'],['09:40','система','в биллинге']]}
];
let SELR='ЗО-0592',SELC='A-03-2-07',RACK='A-03',CABCL='nb';
const reqById=id=>REQ.find(r=>r.id===id);
const reqPal=r=>r.lines.reduce((s,l)=>s+l[1],0);
/* ---------- журнал операций за ноябрь (для биллинга) ---------- */
function rnd(seed){let s=seed;return()=>{s=(s*16807)%2147483647;return s/2147483647}}
const NOV={};CLK.forEach((k,i)=>{const r=rnd(101+i*37);const base=[520,410,450,380,350,228][i];
 const inP=Math.round(base*(.32+r()*.1)),outP=Math.round(base*(.3+r()*.1)),pd=Math.round(base*30*(.93+r()*.05)),sv=Math.round(60+r()*240),hr=Math.round(4+r()*16),wk=CL[k].wk==='нет'?0:Math.round(r()*14);
 NOV[k]={inP,outP,pd,sv,hr,wk,base,ops:inP+outP+Math.round(sv/40)+hr}});
function billOf(k,m){const d=m||NOV[k],t=CL[k].t;const lines=[['Приёмка, паллет',d.inP,t.in],['Отгрузка, паллет',d.outP,t.out],['Хранение, паллето-дней',d.pd,t.day],['Переклейка / маркировка, ед.',d.sv,t.sv],['Сортировка, пересыпка, часов',d.hr,t.hr]];
 if(d.wk)lines.push(['Работа в выходные (+50%), паллет',d.wk,Math.round(t.out*.5)]);return lines}
const billSum=k=>billOf(k).reduce((s,l)=>s+l[1]*l[2],0);
/* журнал операций: последние */
let LOG=[
 ['11.12 08:58','Приёмка (ТСД)','Нурбейкер','ЗП-0418','—','Ержан',''],
 ['11.12 08:31','Отбор (ТСД)','СладЛайн','ЗО-0591','2 пал из 6','Асхат',''],
 ['11.12 07:50','Отгрузка','СтройМикс','ЗО-0590','10 пал','Асхат',''],
 ['10.12 13:10','Пересыпка','Нурбейкер','ЗУ-0116','2 ч','Ержан',''],
 ['10.12 11:40','Перемещение в брак','АкваФреш','—','1 пал (B-1130, срок)','Ержан',''],
 ['09.12 11:05','Приёмка (ТСД)','ЗооМир','ЗП-0416','12 пал','Ержан',''],
 ['09.12 09:12','Отгрузка','ЧистоДом KZ','ЗО-0589','3 пал','Асхат',''],
 ['07.12 10:30','Отгрузка (выходной)','Нурбейкер','ЗО-0585','8 пал','Ержан','вых']
];
const MOVES=[['ПМ-0088','10.12','C-03-0-06 → X-01-0-04','АкваФреш · Вода 19 л · B-1130 · 1 пал','срок 17 дн. < 20 по правилу клиента','выполнено'],['ПМ-0087','09.12','A-05-1-01 → A-05-1-02','СладЛайн · Печенье · PC-1102 · 2 пал','по заявке клиента — ближе к отгрузке','выполнено'],['ПМ-0086','06.12','B-02-3-02 → B-02-3-01','ЧистоДом · Отбеливатель · W-077','консолидация ячеек','выполнено']];
const ZINV=[{z:'A',cells:120,done:120,diff:0},{z:'B',cells:96,done:72,diff:1},{z:'C',cells:80,done:31,diff:0},{z:'D',cells:40,done:0,diff:0}];

/* ================= ЭКРАНЫ ================= */
const SC={};
const stTag=s=>tag(ST[s],s===0?'ye':s===1?'st':s===2?'wr':s===3?'ok':'');
const typTag=t=>tag(TYP[t],t==='in'?'ok':t==='out'?'st':'ye');
SC.dash=()=>{const exp=LOT.filter(l=>l.p>0&&days(l.exp)<CL[SK[l.sku].cl].min*2).sort((a,b)=>days(a.exp)-days(b.exp));const rev=CLK.reduce((s,k)=>s+billSum(k),0);
 return head('Пульт собственника','Склад, заявки, сроки и деньги — на одном экране. Цифры собираются из сканов ТСД и заявок, а не из таблицы бухгалтера.')+
 kpi([['Занято паллетомест',fmt(OCCT)+' / '+fmt(CAP),pct(OCCT,CAP)+'% заполнено'],['Заявок сегодня',REQ.filter(r=>r.cr.startsWith('11.12')).length,REQ.filter(r=>r.st<3).length+' в работе'],['Операций сегодня','14','приёмка 22 пал · отгрузка 12 пал'],['Сроки: риск',exp.filter(l=>days(l.exp)<CL[SK[l.sku].cl].min).length+' партии','ниже порога клиента','bd'],['Биллинг ноября',mln(rev),'6 клиентов, из журнала','gd'],['Расхождений склад ↔ учёт','0','одна база, нет ручного ввода','gd']])+
 `<div class="g21"><div class="box"><h3>Заполненность по зонам <small>клик — карта</small></h3>${tbl(['Зона','Тип','>Мест','>Занято','Заполнено'],ZONES.map(z=>`<tr onclick="RACK='${z.z==='A'?'A-03':z.z==='B'?'B-02':z.z==='C'?'C-01':z.z==='D'?'D-01':z.z+'-01'}';go('map')"><td><span class="adr">${z.z}</span> ${esc(z.n)}</td><td>${z.type}</td><td class="r">${fmt(z.cap)}</td><td class="r">${fmt(OCC[z.z])}</td><td style="min-width:140px">${bar(pct(OCC[z.z],z.cap),pct(OCC[z.z],z.cap)>85?'bad':'ye')}<span class="small muted">${pct(OCC[z.z],z.cap)}%</span></td></tr>`))}</div>
 <div class="box"><h3>Заявки по статусам</h3>${ST.map((s,i)=>`<div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid var(--line)"><span>${stTag(i)}</span><b class="num">${REQ.filter(r=>r.st===i).length}</b></div>`).join('')}<div class="btns"><button class="bt p" onclick="go('reqs')">Открыть заявки</button></div></div></div>
 <div class="g2"><div class="box"><h3>Сроки годности: ближе к порогу <small>правило клиента</small></h3>${tbl(['Клиент','Товар · партия','Адрес','Срок'],exp.slice(0,6).map(l=>`<tr onclick="SELC='${l.a}';go('cell')"><td>${esc(CL[SK[l.sku].cl].n)}</td><td>${esc(SK[l.sku].n.split(',')[0])} · <span class="mono">${l.b}</span></td><td>${adr(l.a)}</td><td>${expTag(l.exp,SK[l.sku].cl)}</td></tr>`))}</div>
 <div class="box"><h3>Клиенты: паллеты и биллинг ноября</h3>${tbl(['Клиент','>Паллет сейчас','>Биллинг ноября'],CLK.map(k=>`<tr onclick="go('bill')"><td><span class="dot" style="background:${CL[k].col}"></span>${esc(CL[k].n)}</td><td class="r">${NOV[k].base}</td><td class="r">${fmt(billSum(k))}</td></tr>`).concat([`<tr class="tot"><td>Итого</td><td class="r">${fmt(CLK.reduce((s,k)=>s+NOV[k].base,0))}</td><td class="r">${fmt(rev)}</td></tr>`]))}</div></div>`};
SC.report=()=>{const d=[78,79,79,80,81,80,79,80,81,82,80];const rev=CLK.reduce((s,k)=>s+billSum(k),0);
 return head('Отчёты','Готовые отчёты для собственника и для клиентов — выгружаются в Excel/PDF одной кнопкой.')+
 `<div class="g2"><div class="box"><h3>Заполненность склада, декабрь <small>% мест</small></h3><svg viewBox="0 0 440 150" width="100%" role="img" aria-label="Заполненность по дням">${d.map((v,i)=>`<rect x="${14+i*38}" y="${140-(v-60)*5}" width="26" height="${(v-60)*5}" fill="${v>=82?'#b3362b':'#2f5d8a'}"/><text x="${27+i*38}" y="${134-(v-60)*5}" font-size="10" text-anchor="middle" font-family="IBM Plex Mono">${v}</text><text x="${27+i*38}" y="149" font-size="9" text-anchor="middle" fill="#5d6872">${i+1}</text>`).join('')}</svg></div>
 <div class="box"><h3>Оборот по клиентам, ноябрь</h3>${tbl(['Клиент','>Приёмка, пал','>Отгрузка, пал','>Паллето-дни','>Сумма'],CLK.map(k=>`<tr><td>${esc(CL[k].n)}</td><td class="r">${NOV[k].inP}</td><td class="r">${NOV[k].outP}</td><td class="r">${fmt(NOV[k].pd)}</td><td class="r">${fmt(billSum(k))}</td></tr>`).concat([`<tr class="tot"><td>Итого</td><td class="r">${CLK.reduce((s,k)=>s+NOV[k].inP,0)}</td><td class="r">${CLK.reduce((s,k)=>s+NOV[k].outP,0)}</td><td class="r">${fmt(CLK.reduce((s,k)=>s+NOV[k].pd,0))}</td><td class="r">${fmt(rev)}</td></tr>`]))}</div></div>
 <div class="box"><h3>Отчёты одной кнопкой</h3>${[['Остатки клиента по ячейкам, партиям и срокам','клиенту — в кабинет и на почту'],['Движение товара за период','приход, отгрузка, перемещения, услуги'],['Скорость обработки заявок','от подачи до выполнения, по сотрудникам'],['Работа кладовщиков','сканов, паллет, ошибок, часов'],['Акт оказанных услуг за месяц','основа для счёта бухгалтера']].map((x,i)=>`<div style="display:flex;justify-content:space-between;gap:10px;align-items:center;padding:7px 0;border-bottom:1px solid var(--line)"><div><b>${x[0]}</b><div class="small muted">${x[1]}</div></div><button class="bt s" onclick="toast('Отчёт «${x[0]}» выгружен в Excel.')">Excel</button></div>`).join('')}</div>`};
/* ---------- заявки ---------- */
SC.reqs=()=>head('Заявки клиентов','Все заявки в одном месте: из кабинета клиента или внесённые из письма. Больше не распечатываем почту — кладовщик видит задание на ТСД.')+
 said('Сейчас заявки идут по почте — отправляют накладную на погрузку или разгрузку, ребята распечатывают и просто исполняют, а бухгалтер потом вносит в 1С вручную.','Заявка живёт в системе: статус видят все три стороны, операции сами уходят в биллинг.')+
 `<div class="kan">${ST.map((s,i)=>`<div class="kcol"><h4><span>${s}</span><span class="num">${REQ.filter(r=>r.st===i).length}</span></h4>${REQ.filter(r=>r.st===i).map(r=>`<div class="kc ${r.t}" onclick="SELR='${r.id}';go('rq')"><b>${r.id}</b>${typTag(r.t)}<span>${esc(CL[r.cl].n)} · ${r.t==='sv'?esc(r.svc):reqPal(r)+' пал'}</span><span>к ${esc(r.need)}</span><span>${r.src==='кабинет'?'из кабинета':'из письма'}${r.who?' · '+esc(r.who):''}</span></div>`).join('')}</div>`).join('')}</div>
 <div class="btns"><button class="bt y" onclick="mailReq()">+ Внести заявку из письма</button></div>`;
SC.rq=()=>{let r=reqById(SELR);if(role==='Клиент'&&(!r||r.cl!==CABCL)){r=REQ.find(x=>x.cl===CABCL);SELR=r.id}
 const steps=ST.map((s,i)=>`<div class="${i<r.st?'dn':i===r.st?'nw':''}"><b>${s}</b>${i===0?r.cr:i===r.st?'сейчас':''}</div>`).join('');
 const act=role==='Клиент'?(r.st===0?`<button class="bt d" onclick="cancelReq('${r.id}')">Отменить заявку</button>`:''):
  r.st===0?`<button class="bt y" onclick="acceptReq('${r.id}')">Принять и назначить кладовщика</button>`:
  r.st===1?`<button class="bt y" onclick="go('${r.t==='in'?'tin':'tpick'}')">Открыть на ТСД</button>`:
  r.st===2?`<button class="bt y" onclick="doneReq('${r.id}')">Отметить выполненной</button>`:
  r.st===3?`<button class="bt p" onclick="billReq('${r.id}')">Передать в биллинг</button>`:'';
 return head(`Заявка ${r.id} · ${TYP[r.t]}`,`${esc(CL[r.cl].n)} · ${r.src==='кабинет'?'подана в кабинете клиента':'внесена диспетчером из письма'} · срок ${esc(r.need)}`)+
 `<div class="path">${steps}</div><div class="g21"><div class="box"><h3>${r.t==='sv'?esc(r.svc):'Позиции'}</h3>${tbl(['Товар','>Паллет','>Ед.',r.t==='in'?'Партия · срок':'Подбор (FEFO)'],r.lines.map(l=>{const s=SK[l[0]];let pk='';if(r.t==='out'){pk=fefoPlan(l[0],l[1]).map(p=>`${adr(p.a)} <span class="mono small">${p.b}·${p.q}п</span>`).join(' ')}else if(r.t==='in'){pk=`<span class="mono">${l[2]}</span> · ${expTag(l[3],r.cl)}`}else pk='—';return `<tr><td>${esc(s.n)}<div class="small muted">${s.c} · ${s.bc?'ШК производителя':'клеим свой ШК'}</div></td><td class="r">${l[1]}</td><td class="r">${fmt(l[1]*s.pp)}</td><td>${pk}</td></tr>`}))}<div class="btns">${act}</div></div>
 <div class="box"><h3>Детали</h3><div class="kv"><span>Клиент</span><b>${esc(CL[r.cl].n)}</b><span>Транспорт</span><b>${esc(r.car)}</b><span>Исполнитель</span><b>${esc(r.who||'не назначен')}</b><span>Правило клиента</span><b>${CL[r.cl].mode}${CL[r.cl].min?', не отгружать при остатке < '+CL[r.cl].min+' дн.':''}</b><span>Источник</span><b>${esc(r.src)}</b></div><h3 style="margin-top:12px">История</h3>${r.hist.map(h=>`<div class="small" style="padding:4px 0;border-bottom:1px solid var(--line)"><span class="mono">${h[0]}</span> · <b>${esc(h[1])}</b> — ${esc(h[2])}</div>`).join('')}</div></div>`};
SC.log=()=>head('Журнал операций и услуг','Каждый скан и каждая услуга — строка журнала с клиентом, заявкой и исполнителем. Из этих строк собирается биллинг.')+
 hint('приёмка и отгрузка записываются сканом ТСД; доп. услуги (переклейка, сортировка, пересыпка, упаковка) кладовщик или диспетчер отмечает в заявке — с количеством или часами; выходной день помечается сам по календарю.')+
 `<div class="box">${tbl(['Время','Операция','Клиент','Заявка','Объём','Исполнитель',''],LOG.map(l=>`<tr><td class="mono">${l[0]}</td><td>${esc(l[1])}</td><td>${esc(l[2])}</td><td class="mono">${l[3]}</td><td>${esc(l[4])}</td><td>${esc(l[5])}</td><td>${l[6]?tag('выходной','wr'):''}</td></tr>`))}<div class="btns"><button class="bt y" onclick="addSvc()">+ Отметить услугу</button></div></div>`;
/* ---------- склад ---------- */
SC.map=()=>{const z=RACK[0];const Z=ZONES.find(q=>q.z===z);const rk=RACK;
 const svg=`<svg viewBox="0 0 640 384" width="100%" role="img" aria-label="Схема склада"><text x="320" y="380" font-size="10" text-anchor="middle" fill="#5d6872">рампа · ворота 1–4</text>${ZONES.map(q=>`<g class="zn" onclick="RACK='${q.z}-${q.z==='A'?'03':q.z==='B'?'02':'01'}';build()"><rect class="zr" x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" fill="${q.z===z?'#fdf3cf':'#fff'}" stroke="#21262b" stroke-width="2"/>${q.type==='стеллаж'?Array.from({length:Math.min(q.racks,13)},(_,i)=>`<rect x="${q.x+10+i*((q.w-20)/Math.min(q.racks,13))}" y="${q.y+30}" width="${Math.max(6,(q.w-20)/Math.min(q.racks,13)-6)}" height="${q.h-44}" fill="${pct(OCC[q.z],q.cap)>85?'#e8b4ae':'#c8d6e4'}"/>`).join(''):`<rect x="${q.x+10}" y="${q.y+30}" width="${q.w-20}" height="${q.h-44}" fill="#e6e9ec" stroke="#98a2ab" stroke-dasharray="4 3"/>`}<text x="${q.x+8}" y="${q.y+20}" font-size="13" font-weight="700" font-family="IBM Plex Mono">${q.z}</text><text x="${q.x+26}" y="${q.y+20}" font-size="11">${q.w<200?(q.z==='R'?'буфер':q.z==='X'?'брак':'холод'):esc(q.n)} · ${pct(OCC[q.z],q.cap)}%</text></g>`).join('')}<rect x="20" y="358" width="600" height="8" fill="#f2b705"/></svg>`;
 const racks=Z.type==='стеллаж'?Array.from({length:Z.racks},(_,i)=>z+'-'+String(i+1).padStart(2,'0')):Array.from({length:Z.racks},(_,i)=>z+'-'+String(i+1).padStart(2,'0'));
 const lv=Z.lv;const cells=Math.min(10,Z.cells);
 const grid=Array.from({length:lv},(_,k)=>lv-k).map(L=>`<div class="lvl"><div class="lv">${Z.type==='стеллаж'?'ярус '+L:'пол'}</div>${Array.from({length:cells},(_,c)=>{const a=`${rk}-${Z.type==='стеллаж'?L:0}-${String(c+1).padStart(2,'0')}`;const ci=cellInfo(a);if(!ci)return `<div class="cl em" onclick="SELC='${a}';go('cell')"><b>${a.slice(2)}</b>свободно</div>`;const xp=ci.lot&&days(ci.lot.exp)<CL[ci.cl].min;return `<div class="cl ${CL[ci.cl].c} ${xp?'xp':''} ${a===SELC?'on':''}" onclick="SELC='${a}';go('cell')"><b>${a.slice(2)}</b>${esc(CL[ci.cl].n.split(' ')[0])}<span><br>${ci.lot?ci.lot.p+' пал':ci.p+' пал'}</span></div>`}).join('')}</div>`).join('');
 return head('Карта склада','Зоны, стеллажи, ярусы и ячейки — у каждой ячейки постоянный адрес и штрихкод. Клик по зоне — её стеллажи, клик по ячейке — что лежит.')+
 said('Склад будет разбит на зоны — зона A, зона B, C. В зоне есть стеллажное и напольное хранение, у стеллажа ярусы, у ячейки постоянный адрес и на ней штрихкод.','Адрес «зона-стеллаж-ярус-ячейка», напр. A-03-2-07, печатается этикеткой; ТСД сканирует его при размещении и отборе.')+
 `<div class="g2"><div class="wmap">${svg}</div><div class="box"><h3>Зона ${z} · ${esc(Z.n)} <small>${Z.temp} °C</small></h3><div class="kv"><span>Тип хранения</span><b>${Z.type}</b><span>Мест в зоне</span><b class="num">${fmt(Z.cap)}</b><span>Занято</span><b class="num">${fmt(OCC[z])} · ${pct(OCC[z],Z.cap)}%</b><span>${Z.type==='стеллаж'?'Стеллажей × ярусов × ячеек':'Рядов × мест'}</span><b class="num">${Z.racks} × ${Z.type==='стеллаж'?Z.lv+' × '+Z.cells:Z.cells}</b></div><div style="margin-top:10px"><label class="small muted">Стеллаж / ряд</label><select class="pin" onchange="RACK=this.value;build()">${racks.map(x=>`<option ${x===rk?'selected':''}>${x}</option>`).join('')}</select></div></div></div>
 <div class="box"><h3>${Z.type==='стеллаж'?'Стеллаж':'Ряд'} ${rk} <small>ячейки 01–${String(cells).padStart(2,'0')} из ${Z.cells}</small></h3><div class="leg">${CLK.map(k=>`<span><i style="background:${CL[k].col}"></i>${esc(CL[k].n)}</span>`).join('')}<span><i style="background:#f7dedb;border:1px solid #b3362b"></i>срок ниже порога</span><span><i style="background:#eef0f2;border:1px solid #bcc4cb"></i>свободно</span></div><div class="rack">${grid}</div></div>`};
SC.cell=()=>{const a=SELC;const ci=cellInfo(a);const Z=ZONES.find(q=>q.z===a[0])||ZONES[0];const p=a.split('-');
 const body=ci?(ci.lot?`<div class="kv"><span>Клиент</span><b>${esc(CL[ci.cl].n)}</b><span>Товар</span><b>${esc(SK[ci.lot.sku].n)}</b><span>Партия</span><b class="mono">${ci.lot.b}</b><span>Срок годности</span><b>${expTag(ci.lot.exp,ci.cl)}</b><span>Паллет / единиц</span><b class="num">${ci.lot.p} / ${fmt(ci.lot.p*SK[ci.lot.sku].pp)} ${SK[ci.lot.sku].u}</b><span>Правило клиента</span><b>${CL[ci.cl].mode}, порог ${CL[ci.cl].min||'—'} дн.</b></div>`:`<div class="kv"><span>Клиент</span><b>${esc(CL[ci.cl].n)}</b><span>Паллет</span><b>${ci.p}</b></div><div class="small muted" style="margin-top:6px">Содержимое подтягивается из сканов приёмки.</div>`):'<div class="okm">Ячейка свободна — ТСД предложит её при размещении подходящего товара.</div>';
 const xp=ci&&ci.lot&&days(ci.lot.exp)<CL[ci.cl].min;
 return head('Карточка ячейки '+a,'Постоянный адрес, штрихкод, что лежит и вся история движений по этой ячейке.')+
 `<div class="g12"><div class="box"><div class="lab"><div class="small mono">ПАЛЕТПОРТ · ЗОНА ${p[0]}</div><div class="big">${a}</div><div class="bc"></div><small>*${a.replace(/-/g,'')}*  · стеллаж ${p[1]} · ярус ${p[2]} · ячейка ${p[3]}</small></div><div class="kv"><span>Зона</span><b>${esc(Z.n)}</b><span>Тип</span><b>${Z.type}, ${Z.temp} °C</b><span>Грузоподъёмность</span><b>1 000 кг / паллета</b></div><div class="btns"><button class="bt s" onclick="toast('Этикетка ячейки ${a} отправлена на принтер.')">Печать этикетки</button><button class="bt s" onclick="go('map')">← Карта</button></div></div>
 <div class="box"><h3>Что лежит</h3>${body}${xp?`<div class="erm">Срок ниже порога клиента — отгрузка заблокирована. <button class="bt s d" onclick="toBrak('${a}')">В зону брака и уведомить клиента</button></div>`:''}<h3 style="margin-top:12px">История ячейки</h3>${tbl(['Когда','Операция','Кто'],[['11.12 08:31','скан при инвентаризации зоны A','Ержан'],['02.12 10:14','размещение по ЗП-0409, скан товара + ячейки','Ержан'],['28.11 16:40','отбор по ЗО-0571, 2 пал','Асхат']].map(x=>`<tr><td class="mono">${x[0]}</td><td>${x[1]}</td><td>${x[2]}</td></tr>`))}</div></div>`};
SC.batches=()=>{const l=LOT.filter(x=>x.p>0).slice().sort((a,b)=>days(a.exp)-days(b.exp));
 return head('Партии и сроки годности','Все партии всех клиентов по сроку. Красное — ниже порога клиента: такую партию ТСД не даст отгрузить.')+
 said('Есть клиенты, у кого в приоритете отгружать товар, у которого подходит срок. А есть такие: если остался месяц срока — он этот товар не отгружает. У разных клиентов разные потребности.')+
 `<div class="box">${tbl(['Клиент','Товар','Партия','Адрес','>Пал','Срок','Правило',''],l.map(x=>{const cl=SK[x.sku].cl;const d=days(x.exp);const bad=d<CL[cl].min;return `<tr><td><span class="dot" style="background:${CL[cl].col}"></span>${esc(CL[cl].n)}</td><td>${esc(SK[x.sku].n)}</td><td class="mono">${x.b}</td><td>${adr(x.a)}</td><td class="r">${x.p}</td><td>${expTag(x.exp,cl)}</td><td class="small">${CL[cl].mode}${CL[cl].min?' · ≥'+CL[cl].min+' дн.':''}</td><td>${bad&&x.a[0]!=='X'?`<button class="bt s d" onclick="toBrak('${x.a}')">В брак</button>`:x.a[0]==='X'?tag('карантин','bad'):''}</td></tr>`}))}</div>`};
SC.nom=()=>{const f=NOMF;const list=SKU.filter(s=>!f||s[1]===f);
 return head('Номенклатура клиентов','Справочник товаров каждого клиента: штрихкод производителя или наш, упаковка, сколько на паллете, срок годности.')+
 hint('приходит товар без штрихкода — кладовщик заводит позицию с ТСД, система печатает свой штрихкод, его клеят на коробки или паллету.')+
 `<div class="btns" style="margin:0 0 10px"><button class="bt ${!f?'p':''}" onclick="NOMF='';build()">Все</button>${CLK.map(k=>`<button class="bt ${f===k?'p':''}" onclick="NOMF='${k}';build()">${esc(CL[k].n)}</button>`).join('')}</div>
 <div class="box">${tbl(['Код','Клиент','Наименование','Штрихкод','Упаковка','>На паллете','Срок годн.','Зона'],list.map(s=>`<tr><td class="mono">${s[0]}</td><td>${esc(CL[s[1]].n)}</td><td>${esc(s[2])}</td><td class="mono small">${s[5]||tag('свой ШК PP-'+s[0],'ye')}</td><td>${s[3]}</td><td class="r">${s[4]}</td><td>${s[6]}</td><td>${adr(s[7])}</td></tr>`))}</div>`};
let NOMF='';
SC.move=()=>head('Перемещения','Любое перемещение — по скану «откуда» и «куда»: по заявке клиента, консолидация, в зону брака по сроку.')+
 `<div class="box">${tbl(['№','Дата','Откуда → куда','Что','Причина','Статус'],MOVES.map(m=>`<tr><td class="mono">${m[0]}</td><td>${m[1]}</td><td class="mono">${m[2]}</td><td>${esc(m[3])}</td><td class="small">${esc(m[4])}</td><td>${tag(m[5],m[5]==='выполнено'?'ok':'wr')}</td></tr>`))}<div class="btns"><button class="bt y" onclick="newMove()">+ Перемещение по заявке клиента</button></div></div>`;
SC.inv=()=>{const t=ZINV.reduce((s,z)=>s+z.cells,0),d=ZINV.reduce((s,z)=>s+z.done,0);
 return head('Инвентаризация','Параллельно по зонам, без остановки склада: кладовщик сканирует ячейку и паллеты, система сравнивает с учётом.')+
 kpi([['Ячеек к пересчёту',fmt(t)],['Пересчитано',fmt(d),pct(d,t)+'%'],['Расхождений',ZINV.reduce((s,z)=>s+z.diff,0),'по ячейкам','wr']])+
 `<div class="box">${tbl(['Зона','>Ячеек','>Пересчитано','Прогресс','>Расхождений',''],ZINV.map((z,i)=>`<tr><td>${adr(z.z)} ${esc(ZONES.find(q=>q.z===z.z).n)}</td><td class="r">${z.cells}</td><td class="r">${z.done}</td><td style="min-width:140px">${bar(pct(z.done,z.cells),z.done>=z.cells?'ok':'ye')}</td><td class="r">${z.diff}</td><td>${z.done<z.cells?`<button class="bt s" onclick="invStep(${i})">+ 12 ячеек скан</button>`:tag('готово','ok')}</td></tr>`))}<div class="btns"><button class="bt p" onclick="invAct()">Провести акт и показать клиентам</button></div></div>`};
SC.labels=()=>head('Этикетки','Этикетки ячеек (постоянные) и паллет (при приёмке). Термопринтер у ворот приёмки.')+
 `<div class="box"><div class="lab"><div class="small mono">ЯЧЕЙКА · ЗОНА A</div><div class="big">A-03-2-07</div><div class="bc"></div><small>*A03207* · стеллаж 03 · ярус 2 · ячейка 07</small></div><div class="lab"><div class="small mono">ПАЛЛЕТА · НУРБЕЙКЕР</div><div class="big">PL-118042</div><div class="bc"></div><small>Мука в/с 50 кг · 40 меш · партия 2611 · до 15.05.2027 · ЗП-0411</small></div><div class="lab"><div class="small mono">ТОВАР БЕЗ ШК · ЗООМИР</div><div class="big" style="font-size:22px">PP-ZM-03</div><div class="bc"></div><small>Наполнитель древесный 10 кг</small></div>${tbl(['Очередь печати','Шаблон','>Этикеток','Принтер'],[['Стеллаж A-14 (новый)','ячейка 100×70','80','ворота 1'],['ЗП-0418 · Нурбейкер','паллета 100×150','22','ворота 2'],['ЗооМир · товар без ШК','товар 58×40','120','ворота 2'],['Зона D · переразметка','ячейка 100×70','40','ворота 4']].map(x=>`<tr><td>${x[0]}</td><td>${x[1]}</td><td class="r">${x[2]}</td><td>${x[3]}</td></tr>`))}<div class="btns"><button class="bt y" onclick="toast('Отправлено на печать: 40 этикеток ячеек стеллажа A-03.')">Печать стеллажа A-03</button><button class="bt" onclick="toast('Этикетки паллет ЗП-0418 в очереди печати.')">Паллеты по заявке</button></div></div>`;
SC.topo=()=>head('Топология склада','Склад настраивается без программиста: зоны, тип хранения, стеллажи, ярусы, ячейки, температура. Адреса и этикетки создаются сами.')+
 said('Топологию склада мы потом сделаем — склад разбит на зоны, в зоне стеллажное и напольное хранение, у стеллажа ярусы и высота яруса, у ячейки постоянный адрес.')+
 `<div class="box">${tbl(['Зона','Назначение','Тип','>Стеллажей / рядов','>Ярусов','>Ячеек в ярусе','>Мест','t °C'],ZONES.map(z=>`<tr><td>${adr(z.z)}</td><td>${esc(z.n)}</td><td>${z.type}</td><td class="r">${z.racks}</td><td class="r">${z.lv}</td><td class="r">${z.cells}</td><td class="r">${fmt(z.cap)}</td><td>${z.temp}</td></tr>`).concat([`<tr class="tot"><td colspan="6">Итого паллетомест</td><td class="r">${fmt(CAP)}</td><td></td></tr>`]))}<div class="btns"><button class="bt y" onclick="toast('Стеллаж A-14 добавлен: 4 яруса × 20 ячеек, 80 адресов и этикеток созданы.')">+ Стеллаж в зону A</button><button class="bt" onclick="toast('Формат адреса: ЗОНА-СТЕЛЛАЖ-ЯРУС-ЯЧЕЙКА. Напольное хранение: ярус 0.')">Формат адреса</button></div></div>`;

/* ---------- FEFO / FIFO подбор ---------- */
function fefoPlan(sku,need){const cl=SK[sku].cl,R=CL[cl];let ls=LOT.filter(l=>l.sku===sku&&l.p>0&&l.a[0]!=='X'&&days(l.exp)>=R.min);if(R.mode==='FEFO')ls=ls.slice().sort((a,b)=>days(a.exp)-days(b.exp));
 const out=[];let n=need;for(const l of ls){if(n<=0)break;const q=Math.min(n,l.p);out.push({a:l.a,b:l.b,q,exp:l.exp,lot:l});n-=q}return out}
/* ---------- ТСД: приёмка ---------- */
let TIN={li:0,step:0,msg:'',sec:0};
function freeCell(z){const racks=z==='A'?['A-03','A-04','A-06']:['C-02'];for(const r of racks)for(let L=1;L<=4;L++)for(let c=1;c<=10;c++){const a=`${r}-${z==='C'?0:L}-${String(c).padStart(2,'0')}`;if(!cellInfo(a)&&!(TIN.used||[]).includes(a))return a}return 'A-06-1-01'}
SC.tin=()=>{const r=reqById('ЗП-0418');const done=r.st>=3;const ln=r.lines[TIN.li];const s=ln&&SK[ln[0]];const sug=ln?freeCell(s.z):'';
 let scr;if(done)scr=`<div class="okm"><b>Заявка ${r.id} принята полностью.</b> 22 паллеты на адресах, клиент видит остатки в кабинете, операции ушли в журнал и биллинг.</div><button class="bigb p" onclick="go('rq')">Открыть заявку</button>`;
 else if(r.st<1)scr=`<div class="wrm">Заявку ещё не приняли — диспетчер назначит кладовщика.</div>`;
 else scr=`<div class="nav"><small>${r.id} · ${esc(CL[r.cl].n)} · ворота 2</small><b>${TIN.li+1} / ${r.lines.length}</b><span>${esc(s.n)} · ${ln[1]} пал</span></div>`+
  (TIN.step===0?`<div class="scan" onclick="tinScan()"><b>▌▌▌ Скан ШК товара</b><span>${s.bc?'ШК производителя '+s.bc:'ШК нет — заведём и напечатаем свой'}</span></div>`:'')+
  (TIN.step===1?`<div class="pc cur"><b>${esc(s.n)}</b><span>Кол-во: ${ln[1]} пал × ${s.pp} = ${fmt(ln[1]*s.pp)} ${s.u}</span><span>Партия <b class="mono">${ln[2]}</b> · годен до <b class="mono">${dt(ln[3])}</b> (${days(ln[3])} дн.)</span></div><button class="bigb" onclick="TIN.step=2;TIN.msg='';build()">Подтвердить количество и срок</button><button class="bigb g" onclick="toast('Расхождение с заявкой фиксируется: фото + комментарий, клиент видит в кабинете.')">Расхождение / повреждение</button>`:'')+
  (TIN.step===2?`<div class="nav"><small>Разместить в ячейку</small><b>${sug}</b><span>свободна · ${esc(ZONES.find(z=>z.z===sug[0]).n)}</span></div><div class="scan" onclick="tinCell('${sug}')"><b>▌▌▌ Скан ячейки ${sug}</b><span>сканируйте этикетку на стеллаже</span></div><button class="bigb g" onclick="tinCell('B-02-1-01')">Скан другой ячейки: B-02-1-01</button>`:'')+
  (TIN.msg?TIN.msg:'');
 return head('ТСД · приёмка и размещение','Скан товара → количество и срок → скан ячейки. Через 10–15 секунд паллета на адресе, а клиент видит её в кабинете.')+
 said('Ребята пикают штрихкод товара, вводят количество, потом пикают ячейку — и программа видит, что в таком-то ряду, на таком-то стеллаже стоит мука в таком-то количестве.')+
 `<div class="phwrap"><div class="tsd"><div class="scr"><div class="tsdh"><span>ТСД-07 · Ержан</span><b>ПРИЁМКА</b></div><div class="tsdb">${scr}</div></div><div class="tsdkey"><span></span><span class="y"></span><span></span></div></div>
 <div class="box"><h3>Заявка ${r.id} <small>${stTag(r.st)}</small></h3>${tbl(['Товар','>Пал','Партия · срок','Ячейка'],r.lines.map((l,i)=>`<tr><td>${esc(SK[l[0]].n)}</td><td class="r">${l[1]}</td><td><span class="mono">${l[2]}</span> · ${expTag(l[3],r.cl)}</td><td>${(TIN.placed||{})[i]?adr(TIN.placed[i]):i===TIN.li&&!done?tag('сейчас','ye'):'—'}</td></tr>`))}
 ${hint('ячейку подбирает система: зона по типу товара, свободное место, не смешивать клиентов (правило клиента). Сканировать другую ячейку можно — если она занята чужим товаром или не та зона, ТСД не даст разместить.')}</div></div>`};
/* ---------- ТСД: отбор ---------- */
let PICK={plan:null,i:0,msg:''};
function pickPlan(){if(!PICK.plan){const r=reqById('ЗО-0592');PICK.plan=[];r.lines.forEach(l=>fefoPlan(l[0],l[1]).forEach(p=>PICK.plan.push({...p,sku:l[0]})));PICK.plan.sort((a,b)=>a.a.localeCompare(b.a))}return PICK.plan}
SC.tpick=()=>{const r=reqById('ЗО-0592');const pl=pickPlan();const done=r.st>=3;const p=pl[PICK.i];
 const old=LOT.find(l=>l.sku==='NB-01'&&l.b==='2609'&&l.p>0),fresh=LOT.find(l=>l.sku==='NB-01'&&l.b==='2611');
 let scr;if(done)scr=`<div class="okm"><b>Отбор завершён.</b> 8 паллет в зоне отгрузки, остатки и партии клиента обновлены, отгрузка — строкой в биллинг.</div><button class="bigb p" onclick="go('rq')">Открыть заявку</button>`;
 else if(r.st<1)scr=`<div class="wrm">Заявку ещё не приняли.</div>`;
 else if(!p)scr=`<div class="okm">Все паллеты отсканированы.</div><button class="bigb" onclick="pickDone()">Завершить отбор → зона отгрузки</button>`;
 else scr=`<div class="nav"><small>${r.id} · ${esc(CL[r.cl].n)} · шаг ${PICK.i+1} из ${pl.length}</small><b>${p.a}</b><span>стеллаж ${p.a.split('-')[1]}, ярус ${p.a.split('-')[2]}, ячейка ${p.a.split('-')[3]} · ${esc(SK[p.sku].n.split(',')[0])}</span></div>
  <div class="pc cur"><b>Взять ${p.q} пал · партия <span class="mono">${p.b}</span></b><span>годен до ${dt(p.exp)} — ${days(p.exp)} дн. · ${CL[r.cl].mode}: это самая ранняя допустимая партия</span></div>
  <div class="scan" onclick="pickScan()"><b>▌▌▌ Скан ячейки и паллеты</b><span>ячейка ${p.a} → паллета партии ${p.b}</span></div>
  ${p.sku==='NB-01'&&old?`<button class="bigb g" onclick="pickWrong('old')">Скан паллеты партии 2609 (ближе к выходу)</button>`:''}${p.sku==='NB-01'&&fresh?`<button class="bigb g" onclick="pickWrong('fresh')">Скан партии 2611 (свежая)</button>`:''}`+(PICK.msg||'');
 return head('ТСД · отбор по заявке','Терминал ведёт как навигатор: ряд, ярус, ячейка. Партию выбирает система по FEFO и правилам клиента — нарушить их нельзя.')+
 said('Чтобы человек не бегал по всему складу целый день — ТСД ему говорит: иди в третий ряд, ячейка такая-то. И пусть берёт ту муку, у которой срок подходит, а свежий товар лежит на полке.')+
 `<div class="phwrap"><div class="tsd"><div class="scr"><div class="tsdh"><span>ТСД-07 · Ержан</span><b>ОТБОР</b></div><div class="tsdb">${scr}</div></div><div class="tsdkey"><span></span><span class="y"></span><span></span></div></div>
 <div class="box"><h3>Маршрут отбора ${r.id} <small>отсортирован по адресам</small></h3>${tbl(['#','Ячейка','Товар','Партия','Срок','>Пал',''],pl.map((x,i)=>`<tr${i===PICK.i&&!done?' class="sel"':''}><td>${i+1}</td><td>${adr(x.a)}</td><td>${esc(SK[x.sku].n.split(',')[0])}</td><td class="mono">${x.b}</td><td>${expTag(x.exp,r.cl)}</td><td class="r">${x.q}</td><td>${i<PICK.i||done?tag('✓','ok'):''}</td></tr>`))}
 <div class="erm small">Партия <b class="mono">2609</b> (мука, до 29.12.2026, 18 дн.) в маршрут не попала: у «Нурбейкер» правило — не отгружать при остатке срока &lt; 30 дней. Она подсвечена в «Партиях и сроках» и ждёт решения клиента.</div></div></div>`};
/* ---------- клиенты ---------- */
SC.rules=()=>head('Правила клиентов','У каждого клиента свои условия — система проверяет их на каждом скане и просто не даёт сделать неправильную операцию.')+
 said('Это всё прописывается — и система либо даёт, либо не даёт делать ту или иную операцию.')+
 `<div class="box">${tbl(['Клиент','Порядок отбора','Не отгружать, если до конца срока меньше','Смешивать с другими клиентами','Работа в выходные','Фото при приёмке'],CLK.map(k=>{const c=CL[k];return `<tr><td><span class="dot" style="background:${c.col}"></span><b>${esc(c.n)}</b><div class="small muted">${esc(c.seg)}</div></td><td><select class="pin" style="margin:0" onchange="setRule('${k}','mode',this.value)">${['FEFO','FIFO'].map(o=>`<option ${o===c.mode?'selected':''}>${o}</option>`).join('')}</select></td><td><select class="pin" style="margin:0" onchange="setRule('${k}','min',+this.value)">${[0,20,30,45,60,90].map(o=>`<option value="${o}" ${o===c.min?'selected':''}>${o?o+' дней':'без ограничения'}</option>`).join('')}</select></td><td>${esc(c.mix)}</td><td>${esc(c.wk)}</td><td>${esc(c.photo)}</td></tr>`}))}</div>`+
 hint('FEFO — первым уходит то, у чего раньше истекает срок; FIFO — то, что раньше пришло. Порог срока проверяется при отборе: партия ниже порога не попадает в маршрут ТСД, а скан такой паллеты блокируется.');
SC.cab=()=>{const k=CABCL,c=CL[k];const ls=lotsOf(k);const pal=ls.reduce((s,l)=>s+l.p,0);const rs=REQ.filter(r=>r.cl===k);
 return head(`Кабинет клиента · ${esc(c.n)}`,'Урезанный доступ: только свои остатки, сроки, движения, заявки, отчёты и счета. Цены и закупки клиента системе не нужны.')+
 said('Нам нужно, чтобы они видели отчёт в режиме онлайн — дадим урезанный доступ: зайти, скачать отчёт или просто посмотреть.')+
 (role==='Собственник'?`<div class="btns" style="margin:0 0 10px">${CLK.map(x=>`<button class="bt ${x===k?'p':''}" onclick="CABCL='${x}';build()">${esc(CL[x].n)}</button>`).join('')}<span class="small muted" style="align-self:center">— так кабинет видит каждый клиент</span></div>`:'')+
 kpi([['Паллет на складе',fmt(NOV[k].base),'в т. ч. в таблице — срез '+pal],['Позиций',new Set(ls.map(l=>l.sku)).size],['Партий в срезе',ls.length],['Срок ниже порога',ls.filter(l=>days(l.exp)<c.min).length,'не отгружаются','bd'],['Заявок в работе',rs.filter(r=>r.st<3).length]])+
 `<div class="g21"><div class="box"><h3>Мои остатки <small>онлайн, по ячейкам и партиям</small></h3>${tbl(['Товар','Партия','Срок','Адрес','>Пал','>Ед.'],ls.slice().sort((a,b)=>days(a.exp)-days(b.exp)).map(l=>`<tr><td>${esc(SK[l.sku].n)}</td><td class="mono">${l.b}</td><td>${expTag(l.exp,k)}</td><td>${adr(l.a)}</td><td class="r">${l.p}</td><td class="r">${fmt(l.p*SK[l.sku].pp)}</td></tr>`))}<div class="btns"><button class="bt" onclick="toast('Отчёт об остатках выгружен в Excel.')">Скачать остатки (Excel)</button><button class="bt" onclick="toast('Движение товара за месяц выгружено в Excel.')">Движение за месяц</button></div></div>
 <div><div class="box"><h3>Мои заявки</h3>${rs.map(r=>`<div class="pc" style="cursor:pointer" onclick="SELR='${r.id}';go('rq')"><b class="mono">${r.id} ${typTag(r.t)}</b><span>${r.t==='sv'?esc(r.svc):reqPal(r)+' пал'} · ${stTag(r.st)}</span></div>`).join('')||'<div class="muted small">нет заявок</div>'}<button class="bigb" onclick="go('cnew')">+ Новая заявка</button></div>
 <div class="box"><h3>Документы</h3><div class="pc" style="cursor:pointer" onclick="billDoc('${k}')"><b>Акт услуг за ноябрь 2026</b><span>${tg(billSum(k))} · из журнала операций</span></div><div class="pc"><b>Акт инвентаризации зоны A</b><span>11.12 · расхождений 0</span></div></div></div></div>`};
let NEW={t:'out',lines:{},svc:'Переклейка этикеток',sq:100,date:'12.12'};
SC.cnew=()=>{const k=CABCL;const ls=lotsOf(k);const skus=[...new Set(SKU.filter(s=>s[1]===k).map(s=>s[0]))];
 const avail=s=>fefoPlan(s,999).reduce((a,p)=>a+p.q,0);
 return head('Заявка из кабинета клиента',`${esc(CL[k].n)} подаёт заявку сам — без писем и звонков. Диспетчер видит её первой колонкой, клиент — статус.`)+
 `<div class="phwrap"><div class="box"><h3>Новая заявка</h3><div class="btns" style="margin:0 0 10px">${['out','in','sv'].map(t=>`<button class="bt ${NEW.t===t?'p':''}" onclick="NEW.t='${t}';NEW.lines={};build()">${TYP[t]}</button>`).join('')}</div>
 ${NEW.t==='sv'?`<label class="small muted">Услуга</label><select class="pin" onchange="NEW.svc=this.value">${['Переклейка этикеток','Сортировка','Пересыпка','Упаковка / стрейч','Перемещение по складу'].map(o=>`<option ${o===NEW.svc?'selected':''}>${o}</option>`).join('')}</select><label class="small muted">Количество (ед. или часов)</label><input class="pin" type="number" value="${NEW.sq}" onchange="NEW.sq=+this.value">`:
 skus.map(s=>{const q=NEW.lines[s]||0;const av=avail(s);return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--line)"><div><b>${esc(SK[s].n)}</b><div class="small muted">${NEW.t==='out'?'доступно к отгрузке: '+av+' пал (с учётом срока)':'на паллете '+SK[s].pp+' '+SK[s].u}</div></div><div style="display:flex;gap:6px;align-items:center;flex:none"><button class="bt s" onclick="nq('${s}',-1,${NEW.t==='out'?av:99})">−</button><b class="num" style="min-width:26px;text-align:center">${q}</b><button class="bt s" onclick="nq('${s}',1,${NEW.t==='out'?av:99})">+</button></div></div>`}).join('')}
 <label class="small muted" style="display:block;margin-top:10px">Дата</label><select class="pin" onchange="NEW.date=this.value">${['12.12','13.12','14.12','15.12'].map(o=>`<option ${o===NEW.date?'selected':''}>${o}</option>`).join('')}</select><button class="bigb" onclick="sendNew()">Отправить заявку</button></div>
 <div class="box"><h3>Что происходит дальше</h3>${tbl(['Шаг','Кто'],[['Заявка появляется у диспетчера в колонке «Новая»','Динара'],['Принята, назначен кладовщик и ворота — вам уведомление','Динара'],['ТСД: отбор по маршруту ячеек, партии по вашему правилу FEFO и порогу срока','Ержан'],['Выполнена — остатки в кабинете обновились','система'],['Операции попали в биллинг месяца — акт без ручного пересчёта','система']].map(x=>`<tr><td>${x[0]}</td><td>${x[1]}</td></tr>`))}</div></div>`};
/* ---------- деньги ---------- */
let BILLC='nb';
SC.bill=()=>{const rev=CLK.reduce((s,k)=>s+billSum(k),0);const k=BILLC;
 return head('Биллинг за месяц','Сколько приёмок, отгрузок, паллето-дней хранения и доп. услуг — по каждому клиенту из журнала операций. Бухгалтер не пересчитывает бумажки, а проверяет и выставляет счёт.')+
 said('За это в конце выставляем счёт — нужен отчёт за месяц: сколько погрузок, отгрузок, сколько паллет хранилось, выходили ли ребята в выходные. Это у нас называется биллинг.')+
 kpi([['Месяц','ноябрь 2026','закрыт 01.12'],['Клиентов','6'],['Операций',fmt(CLK.reduce((s,k)=>s+NOV[k].ops,0)),'все из журнала'],['Без заявки','0','каждая строка с заявкой','gd'],['К выставлению',mln(rev),'','gd']])+
 `<div class="g12"><div class="box"><h3>Клиенты</h3>${tbl(['Клиент','>Сумма'],CLK.map(x=>`<tr onclick="BILLC='${x}';build()"${x===k?' class="sel"':''}><td><span class="dot" style="background:${CL[x].col}"></span>${esc(CL[x].n)}</td><td class="r">${fmt(billSum(x))}</td></tr>`).concat([`<tr class="tot"><td>Итого</td><td class="r">${fmt(rev)}</td></tr>`]))}</div>
 <div class="box"><h3>${esc(CL[k].n)} · ноябрь <small>тарифы клиента</small></h3>${tbl(['Услуга','>Кол-во','>Тариф','>Сумма'],billOf(k).map(l=>`<tr><td>${l[0]}</td><td class="r">${fmt(l[1])}</td><td class="r">${fmt(l[2])}</td><td class="r">${fmt(l[1]*l[2])}</td></tr>`).concat([`<tr class="tot"><td colspan="3">Итого без НДС</td><td class="r">${fmt(billSum(k))}</td></tr>`]))}
 <div class="hint" style="margin-top:10px"><b>Сверка:</b> паллето-дни = остаток на конец каждого дня по сканам; приёмка и отгрузка — сканы ТСД по заявкам; услуги — отметки в заявках с фото; выходные — по календарю.</div><div class="btns"><button class="bt y" onclick="billDoc('${k}')">Акт и основа для счёта</button><button class="bt" onclick="toast('Детализация по дням и заявкам выгружена в Excel.')">Детализация в Excel</button></div></div></div>`};
SC.tariffs=()=>head('Тарифы клиентов','У каждого клиента свой прайс по договору хранения. Меняется здесь — биллинг пересчитывается сам.')+
 `<div class="box">${tbl(['Клиент','>Приёмка, ₸/пал','>Отгрузка, ₸/пал','>Хранение, ₸/пал·сут','>Переклейка, ₸/ед','>Сортировка, ₸/час','Выходные'],CLK.map(k=>{const t=CL[k].t;return `<tr><td>${esc(CL[k].n)}</td>${['in','out','day','sv','hr'].map(f=>`<td class="r"><input class="pin" style="margin:0;width:90px;text-align:right" type="number" value="${t[f]}" onchange="setTar('${k}','${f}',+this.value)"></td>`).join('')}<td>${esc(CL[k].wk)}</td></tr>`}))}</div>`+hint('тарифы вымышленные. Настраиваются любые единицы: паллета, паллето-сутки, коробка, час, м², фиксированная плата за месяц.');
SC.launch=()=>head('Стоимость и запуск','Стандартный пакет разработки: всё, что на этих экранах, под ваш склад, на вашем облачном сервере. Код, доступы и ключи — ваши.')+
 kpi([['Стоимость','2 800 000 ₸','без НДС, фиксированная'],['Срок','4–6 недель','с приёмкой'],['Предоплата','280 000 ₸','10% — старт'],['Абонплата','нет','сервер ≈ 5 $/мес']])+
 `<div class="g2"><div class="box"><h3>Три этапа и оплата</h3>${tbl(['Этап','Что получаете','>Оплата'],[['1. Старт','договор, утверждаем функционал и топологию, закреплённый инженер','280 000'],['2. База на сервере','адреса, ТСД-приёмка и отбор, заявки, кабинет клиента — работает на вашем сервере, акт','1 260 000'],['3. Полировка и сдача','5–7 версий по вашим правкам, биллинг, отчёты, обучение, передача кода и ключей, акт','1 260 000']].map(x=>`<tr><td><b>${x[0]}</b></td><td>${x[1]}</td><td class="r">${x[2]}</td></tr>`))}</div>
 <div class="box"><h3>Что важно знать</h3>${['Отвечаем в рабочем чате в течение суток; 2–3 созвона в неделю по 30 минут на полировке.','Оплата этапа — только после вашего акта: сначала видите работающее, потом платите.','3 месяца сопровождения после сдачи бесплатно, дальше — 20 $/час по факту.','ТСД, принтер этикеток и облачный сервер (Cloudflare, ≈ 5 $/мес, откат на 30 дней) оплачиваете вы напрямую.','1С не нужна: учёт товара клиентов — в системе; при желании позже выгрузка актов в 1С.'].map(x=>`<div class="small" style="padding:5px 0;border-bottom:1px solid var(--line)">${x}</div>`).join('')}</div></div>`;

/* ================= ДЕЙСТВИЯ ================= */
const now=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
function hist(r,w,t){r.hist.push([now(),w,t])}
function acceptReq(id){const r=reqById(id);if(!r||r.st!==0)return;r.st=1;r.who=r.t==='out'?'Асхат':'Ержан';hist(r,'Динара',`приняла, назначен ${r.who}`);build();toast(`Заявка <b>${id}</b> принята. Клиент получил уведомление, задание ушло на ТСД ${esc(r.who)}.`)}
function doneReq(id){const r=reqById(id);if(!r||r.st!==2)return;r.st=3;hist(r,r.who||'склад','выполнено, все паллеты отсканированы');LOG.unshift(['11.12 '+now(),TYP[r.t],CL[r.cl].n,r.id,r.t==='sv'?r.svc:reqPal(r)+' пал',r.who||'—','']);build();toast('Заявка выполнена — остатки клиента обновлены, строка в журнале.')}
function billReq(id){const r=reqById(id);if(!r||r.st!==3)return;r.st=4;hist(r,'система','операции переданы в биллинг декабря');build();toast('Операции заявки — в биллинге декабря.')}
function cancelReq(id){const r=reqById(id);if(!r||r.st!==0)return;REQ=REQ.filter(x=>x.id!==id);SELR=REQ.find(x=>x.cl===CABCL).id;go('cab');toast('Заявка отменена.')}
let QN=593,PN=419;
function mailReq(){const r={id:'ЗО-0'+(QN++),t:'out',cl:'zm',src:'e-mail → внесла Динара',st:0,cr:'11.12 '+now(),need:'12.12 до 12:00',who:'',car:'уточняется',lines:[['ZM-01',2]],hist:[[now(),'Динара','внесла из письма ЗооМир, PDF приложен']]};REQ.unshift(r);SELR=r.id;go('rq');toast('Заявка из письма внесена за минуту — дальше тот же путь, клиенту можно дать кабинет.')}
function addSvc(){LOG.unshift(['11.12 '+now(),'Переклейка этикеток','ЧистоДом KZ','ЗУ-0117','240 коробок','Ержан','']);build();toast('Услуга отмечена: 240 ед. × тариф клиента — попадёт в биллинг декабря.')}
let XN=4;function toBrak(a){const l=LOT.find(x=>x.a===a&&x.p>0);if(!l)return;const to='X-01-0-0'+(XN++);MOVES.unshift(['ПМ-00'+(89+MOVES.length-3),'11.12',a+' → '+to,`${CL[SK[l.sku].cl].n} · ${SK[l.sku].n.split(',')[0]} · ${l.b} · ${l.p} пал`,'срок ниже порога клиента','выполнено']);LOG.unshift(['11.12 '+now(),'Перемещение в брак',CL[SK[l.sku].cl].n,'—',l.p+' пал ('+l.b+')','Ержан','']);l.a=to;OCC.X+=l.p;SELC=to;build();toast(`Партия <b>${l.b}</b> перемещена в карантин <b>${to}</b>. Клиенту ушло уведомление: забрать или утилизировать.`)}
function newMove(){MOVES.unshift(['ПМ-0'+(90+MOVES.length),'11.12','A-05-2-02 → R-01-0-03','СладЛайн · Конфеты · KN-0931 · 2 пал','по заявке клиента — к отгрузке завтра','в работе']);build();toast('Задание на перемещение ушло на ТСД. Выполнится сканом «откуда» и «куда».')}
function invStep(i){const z=ZINV[i];z.done=Math.min(z.cells,z.done+12);if(i===2&&z.done>=55&&!z.diff)z.diff=1;build()}
function invAct(){toast('Акт инвентаризации проведён. Клиенты видят его в кабинете, расхождения — с адресом ячейки и фото.')}
function setRule(k,f,v){CL[k][f]=v;PICK.plan=null;build();toast(`Правило «${esc(CL[k].n)}» изменено — ТСД применяет его со следующего скана.`)}
function setTar(k,f,v){CL[k].t[f]=v;toast('Тариф сохранён — биллинг пересчитан.')}
function nq(s,d,max){const v=Math.max(0,Math.min(max,(NEW.lines[s]||0)+d));if(v)NEW.lines[s]=v;else delete NEW.lines[s];build()}
function sendNew(){const k=CABCL;let r;if(NEW.t==='sv'){r={id:'ЗУ-0'+(118+QN-593),t:'sv',cl:k,src:'кабинет',st:0,cr:'11.12 '+now(),need:NEW.date,who:'',car:'—',svc:NEW.svc+' · '+NEW.sq,lines:[[SKU.find(s=>s[1]===k)[0],1]],hist:[[now(),CL[k].n+' (кабинет)','заказал услугу: '+NEW.svc]]}}
 else{const ls=Object.keys(NEW.lines).map(s=>NEW.t==='in'?[s,NEW.lines[s],'новая','2027-09-01']:[s,NEW.lines[s]]);if(!ls.length){toast('Добавьте хотя бы одну позицию.');return}
  r={id:(NEW.t==='in'?'ЗП-0'+(PN++):'ЗО-0'+(QN++)),t:NEW.t,cl:k,src:'кабинет',st:0,cr:'11.12 '+now(),need:NEW.date,who:'',car:'уточняется',lines:ls,hist:[[now(),CL[k].n+' (кабинет)','подал заявку: '+ls.reduce((a,l)=>a+l[1],0)+' пал']]}}
 REQ.unshift(r);SELR=r.id;NEW={t:'out',lines:{},svc:'Переклейка этикеток',sq:100,date:'12.12'};go('rq');toast(`Заявка <b>${r.id}</b> отправлена — диспетчер видит её первой, вы — статус в кабинете.`)}
function tinScan(){TIN.step=1;TIN.msg='';build()}
function tinCell(a){const r=reqById('ЗП-0418');const ln=r.lines[TIN.li];const ci=cellInfo(a);
 if(ci){TIN.msg=`<div class="erm"><b>Разместить нельзя.</b> Ячейка ${a} занята товаром клиента «${esc(CL[ci.cl].n)}» — смешивать клиентов запрещено. Сканируйте ${freeCell(SK[ln[0]].z)}.</div>`;build();return}
 LOT.push({sku:ln[0],b:ln[2],exp:ln[3],a,p:ln[1]});OCC[a[0]]+=ln[1];TIN.used=(TIN.used||[]).concat(a);TIN.placed=TIN.placed||{};TIN.placed[TIN.li]=a;
 LOG.unshift(['11.12 '+now(),'Приёмка (ТСД)',CL[r.cl].n,r.id,ln[1]+' пал → '+a,'Ержан','']);TIN.msg=`<div class="okm">Размещено: ${ln[1]} пал в ${a} за 12 с. Клиент видит в кабинете.</div>`;TIN.li++;TIN.step=0;
 if(TIN.li>=r.lines.length){r.st=3;hist(r,'Ержан (ТСД)','принято 22 пал со сканом, размещено по адресам')}build()}
function pickScan(){const pl=pickPlan();PICK.i++;PICK.msg=`<div class="okm">Скан верный: ячейка и партия совпали.</div>`;if(PICK.i>=pl.length)PICK.msg='';build()}
function pickWrong(w){PICK.msg=w==='old'?`<div class="erm"><b>Стоп. Отгрузка запрещена.</b> Партия 2609 годна до 29.12.2026 — осталось 18 дн., а правило «Нурбейкер» — не менее 30. Паллета не списывается, диспетчер получил сигнал.</div>`:`<div class="wrm"><b>Не та партия.</b> По FEFO сначала уходит более ранняя допустимая партия (2610, до 20.02.2027). Свежую 2611 оставьте на полке — или диспетчер подтвердит замену.</div>`;build()}
function pickDone(){const r=reqById('ЗО-0592');PICK.plan.forEach(p=>{p.lot.p-=p.q;OCC[p.a[0]]-=p.q});r.st=3;hist(r,'Ержан (ТСД)','отбор 8 пал по FEFO, в зоне отгрузки');LOG.unshift(['11.12 '+now(),'Отгрузка (ТСД)','Нурбейкер','ЗО-0592','8 пал','Ержан','']);PICK.msg='';build();toast('Отбор завершён — 8 паллет в зоне отгрузки, остатки клиента обновлены.')}
function billDoc(k){openM(`Акт оказанных услуг · ${esc(CL[k].n)}`,'ноябрь 2026 · основа для счёта на оплату',`<div class="doc"><h4>Акт № ПП-11/${CLK.indexOf(k)+1} от 30.11.2026</h4><div class="small">Исполнитель: ТОО «ПалетПорт» · Заказчик: ТОО «${esc(CL[k].n)}» · Договор ответственного хранения</div><table style="margin-top:8px"><tr><th>Услуга</th><th>Кол-во</th><th>Тариф</th><th>Сумма</th></tr>${billOf(k).map(l=>`<tr><td>${l[0]}</td><td class="r">${fmt(l[1])}</td><td class="r">${fmt(l[2])}</td><td class="r">${fmt(l[1]*l[2])}</td></tr>`).join('')}<tr><td colspan="3"><b>Итого</b></td><td class="r"><b>${fmt(billSum(k))}</b></td></tr></table><div class="small" style="margin-top:8px">Сформировано из журнала операций: ${NOV[k].ops} операций, у каждой — заявка, время, исполнитель.</div></div>`)}

/* ================= КАРКАС ================= */
function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${esc(k)}')"><div class="rav">${v.av}</div><div><b>${esc(k)}</b><span>${esc(v.n)} · ${esc(v.note)}</span></div></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option>${esc(k)}</option>`).join('')}
function enter(k){role=ROLES[k]?k:'Собственник';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');document.getElementById('rsel').value=role;document.getElementById('me').textContent=ROLES[role].av;if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role;if(role==='Клиент')CABCL='nb';if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`Роль <b>${esc(role)}</b>: ${esc(ROLES[role].note)}.`)}
function buildNav(){document.getElementById('railnav').innerHTML=SEC.filter(s=>s.sub.some(x=>allowed(x[0]))).map(s=>{const first=s.sub.find(x=>allowed(x[0]))[0];return `<a class="ri ${SECOF[cur]===s.k?'on':''}" onclick="go('${first}')"><b>${s.c}</b>${s.n}</a>`}).join('');
 const S=SEC.find(x=>x.k===SECOF[cur]);document.getElementById('tabs').innerHTML=S.sub.filter(x=>allowed(x[0])).map(x=>`<a class="tab ${x[0]===cur?'on':''}" onclick="go('${x[0]}')">${esc(x[1])}</a>`).join('');
 document.getElementById('sect').innerHTML=`<small>${S.c} · ${esc(S.n.toUpperCase())} · ${esc(role)}, ${esc(ROLES[role].n)}</small><b>${esc(SUBN[cur])}</b>`}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];buildNav();document.getElementById('ttl').textContent=SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();try{history.replaceState(null,'','?s='+cur)}catch(e){}}
function go(k){if(!allowed(k)){toast('Этой роли раздел недоступен — так работают права. Переключите роль.');return}cur=k;document.getElementById('rail').classList.remove('open');build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(m){const t=document.getElementById('toast');t.innerHTML=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6500)}
const TOUR=[
 ['dash','Собственник','1 · Пульт: заполненность 3 000 мест, заявки, сроки ниже порога, биллинг — из одной базы, без ручного ввода.'],
 ['cnew','Клиент','2 · Клиент сам подаёт заявку в кабинете: отгрузка 2 паллет муки на завтра.',()=>{CABCL='nb';NEW.t='out';NEW.lines={'NB-01':2}}],
 ['reqs','Менеджер склада','3 · У диспетчера она первой колонкой — без писем и распечаток.',()=>{sendNew();cur='reqs'}],
 ['tin','Заскладом','4 · Приёмка на ТСД: скан товара → количество и срок → скан ячейки. Паллета на адресе.',()=>{tinScan();TIN.step=2}],
 ['tin','Заскладом','5 · Ошибся ячейкой — ТСД не даст положить к чужому клиенту.',()=>tinCell('B-02-1-01')],
 ['tpick','Заскладом','6 · Отбор: ТСД ведёт к ячейке, партию выбирает по FEFO.'],
 ['tpick','Заскладом','7 · Попытка взять партию с остатком срока 18 дней — стоп, правило клиента «не меньше 30».',()=>pickWrong('old')],
 ['batches','Менеджер склада','8 · Партии и сроки всех клиентов: красное — ниже порога, одной кнопкой в карантин.'],
 ['map','Собственник','9 · Карта склада: зоны, стеллажи, ярусы, ячейки с постоянными адресами.'],
 ['cab','Клиент','10 · Клиент видит свои остатки, партии и сроки онлайн и скачивает отчёт.'],
 ['bill','Бухгалтер','11 · Биллинг за месяц собран из журнала: приёмки, отгрузки, паллето-дни, услуги, выходные.'],
 ['launch','Собственник','12 · Всё это — стандартный пакет: 2,8 млн ₸, 4–6 недель, 10/45/45, без абонплаты.']
];
let ti=-1,tRun=false,tTo=null;function stopTour(){tRun=false;clearTimeout(tTo)}function tour(){if(tRun){tRun=false;clearTimeout(tTo);return}tRun=true;ti=-1;step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast('Сценарий закончен — всё можно нажимать самому.');return}const [k,r,m,f]=TOUR[ti];if(role!==r){role=r;document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role}cur=k;build();window.scrollTo(0,0);if(f){try{f();build()}catch(e){}}setTimeout(()=>toast('<b>'+m+'</b>'),40);tTo=setTimeout(step,6500)}
(function(){renderRoles();document.getElementById('rsel').addEventListener('change',e=>switchRole(e.target.value));document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeM();tRun=false}});
 let q='';try{q=new URLSearchParams(location.search).get('s')||''}catch(e){}
 if(q&&SECOF[q]){const pref={tin:'Заскладом',tpick:'Заскладом',cab:'Клиент',cnew:'Клиент',bill:'Бухгалтер',tariffs:'Бухгалтер'};cur=q;enter(pref[q]||'Собственник')}})();
