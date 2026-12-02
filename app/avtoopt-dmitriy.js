/* АзияПарт Опт — демо для Дмитрия (опт автозапчастей Япония/Корея, Алматы). Данные вымышленные. */
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const fmt=n=>new Intl.NumberFormat('ru-RU').format(Math.round(n));
const tg=n=>fmt(n)+' ₸';
const bar=(w,y)=>`<div class="bar${y?' y':''}"><i style="width:${Math.max(2,Math.min(100,w))}%"></i></div>`;
const said=(q,a)=>`<div class="said"><b>ДМИТРИЙ, 02.12</b><i>«${q}»</i>${a?`<div class="sa">${a}</div>`:''}</div>`;
const tbl=(h,rows)=>`<div class="tw"><table class="t"><thead><tr>${h.map(x=>`<th${x[0]==='>'?' class="r"':''}>${x.replace(/^>/,'')}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
const kpi=a=>`<div class="kpi">${a.map(x=>`<div><small>${x[0]}</small><b>${x[1]}</b>${x[2]?`<i>${x[2]}</i>`:''}</div>`).join('')}</div>`;
const now=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};

/* ---------- каталог: оригинал + кроссы ---------- */
// [OEM, наименование, марка/модели, группа, закуп, остаток, мин, дней без продаж, место, кроссы [[бренд, номер, закуп, остаток]]]
const RAW=[
 ['04465-33471','Колодки тормозные передние','Toyota Camry 40/50','tor',14200,18,6,4,'A-1-3',[['Sangsin','SP1376',8900,24],['CTR','GK1051',7600,0],['Kashiyama','D2257',8200,12]]],
 ['04466-33180','Колодки тормозные задние','Toyota Camry 40/50','tor',11800,9,5,11,'A-1-4',[['Sangsin','SP1504',7100,14],['Masuma','MS-2264',6800,6]]],
 ['90915-YZZE1','Фильтр масляный','Toyota (1AZ/2AZ/2AR)','to',2100,140,40,2,'B-2-1',[['Masuma','MFC-112',1100,90],['Parts-Mall','PBF-004',950,60],['Sakura','C-1139',1200,0]]],
 ['17801-0H050','Фильтр воздушный','Toyota Camry 40','to',5400,22,10,6,'B-2-2',[['Masuma','MFA-1146',3100,18],['Parts-Mall','PAF-074',2700,0]]],
 ['87139-33010','Фильтр салона','Toyota Camry/RAV4','to',3900,31,12,9,'B-2-3',[['Masuma','MC-411',1900,40],['Sakura','CA-1163',2100,15]]],
 ['48510-80683','Амортизатор передний правый','Toyota Camry 70','pod',38500,4,2,46,'C-1-1',[['KYB','339337',27900,3],['GMB','GSA-0401',21500,0]]],
 ['48820-33070','Стойка стабилизатора передняя','Toyota Camry 40/50','pod',6200,26,8,5,'C-2-1',[['CTR','CLT-23',3400,30],['555','SL-T145',3900,12],['Masuma','ML-3201',3300,8]]],
 ['43330-09510','Шаровая опора нижняя','Toyota Camry 40','pod',12400,8,4,22,'C-2-2',[['555','SB-3881',7200,10],['CTR','CBT-49',6500,6]]],
 ['16100-29415','Помпа охлаждения','Toyota 2AZ-FE','dv',26800,5,3,38,'D-1-2',[['GMB','GWT-98A',16900,7],['Aisin','WPT-100',19400,2]]],
 ['13568-09130','Ремень ГРМ','Toyota 1ZZ/2ZZ','dv',9800,0,4,0,'D-1-3',[['Gates','T331',6100,8],['Bando','107ZBS25',5600,4]]],
 ['90919-02244','Катушка зажигания','Toyota 1ZZ/2ZZ','el',18900,12,4,14,'D-2-1',[['Denso','673-1301',13800,6],['Masuma','MIC-111',9800,10]]],
 ['89467-33140','Датчик кислорода','Toyota Camry 40','el',33500,3,2,71,'D-2-2',[['Denso','234-9065',24600,1]]],
 ['58101-2SA30','Колодки тормозные передние','Hyundai Tucson/ix35, Kia Sportage','tor',13600,16,6,3,'A-2-1',[['Sangsin','SP1401',8200,22],['Mando','MPH40',7900,14],['Parts-Mall','PKA-E52',6900,0]]],
 ['58302-1HA00','Колодки тормозные задние','Hyundai Accent, Kia Rio','tor',9400,20,8,7,'A-2-2',[['Sangsin','SP1238',5600,18],['Mando','MPH07',5200,9]]],
 ['26300-35505','Фильтр масляный','Hyundai/Kia (G4FC/G4KD)','to',1900,210,60,1,'B-3-1',[['Parts-Mall','PBA-001',800,120],['Mando','MOF4459',900,80],['Masuma','MFC-H01',950,0]]],
 ['28113-2S000','Фильтр воздушный','Hyundai Tucson ix35','to',4800,19,8,10,'B-3-2',[['Parts-Mall','PAA-062',2300,25],['Sakura','A-28120',2600,0]]],
 ['97133-2H001','Фильтр салона','Hyundai Elantra/i30, Kia Ceed','to',3500,8,10,15,'B-3-3',[['Parts-Mall','PMA-015',1500,35],['Mando','M97133',1700,20]]],
 ['54651-2S000','Амортизатор передний левый','Hyundai Tucson ix35','pod',29700,2,2,58,'C-3-1',[['Mando','EX546512S000',21400,4],['KYB','339285',23800,0]]],
 ['54830-2S000','Стойка стабилизатора передняя','Hyundai Tucson, Kia Sportage','pod',5400,34,10,4,'C-3-2',[['CTR','CLKH-34',2900,40],['555','SL-H090',3300,0]]],
 ['51760-2S000','Шаровая опора','Hyundai Tucson ix35','pod',11200,0,3,0,'C-3-3',[['CTR','CBKH-24',5800,6],['555','SB-B282',6400,4]]],
 ['25100-2B700','Помпа охлаждения','Hyundai/Kia G4FC','dv',21400,6,3,19,'D-3-1',[['GMB','GWHY-56A',13200,9]]],
 ['27300-2B010','Катушка зажигания','Hyundai/Kia G4FC','el',16200,14,5,8,'D-3-2',[['Parts-Mall','PXRA-031',8900,12]]],
 ['39210-2B110','Датчик кислорода','Hyundai/Kia 1.6','el',27900,1,2,96,'D-3-3',[['Denso','DOX-0233',19900,0]]],
 ['41060-JD00J','Колодки тормозные передние','Nissan Qashqai/X-Trail','tor',15800,10,5,9,'A-3-1',[['Sangsin','SP1416',9300,8],['CTR','GK0897',8100,5]]],
 ['15208-65F0E','Фильтр масляный','Nissan (QG/QR/MR)','to',2200,95,30,2,'B-4-1',[['Masuma','MFC-212',1150,70],['Sakura','C-1821',1300,10]]],
 ['54618-JG00A','Стойка стабилизатора передняя','Nissan X-Trail T31','pod',6900,0,4,0,'C-4-1',[['CTR','CLN-34',3600,14],['555','SL-N370',4100,6]]],
 ['21010-ED00A','Помпа охлаждения','Nissan HR15/HR16','dv',23600,2,2,64,'D-4-1',[['GMB','GWN-98A',14900,3]]],
 ['22448-JA00C','Катушка зажигания','Nissan QR25','el',21800,7,3,27,'D-4-2',[['Masuma','MIC-202',11400,6]]]
];
const GRP={tor:'Тормоза',to:'Фильтры / ТО',pod:'Подвеска',dv:'Двигатель',el:'Электрика'};
const CL_CAT={opt1:{n:'Опт 1',m:22},opt2:{n:'Опт 2',m:30},roz:{n:'Розница',m:45}};
let IDS=0;const P=[];
RAW.forEach(r=>{const o={id:'P'+(++IDS),oem:r[0],name:r[1],cars:r[2],g:r[3],buy:r[4],q:r[5],min:r[6],still:r[7],place:r[8],brand:'Оригинал',orig:true};P.push(o);
 r[9].forEach(c=>P.push({id:'P'+(++IDS),oem:c[1],name:r[1],cars:r[2],g:r[3],buy:c[2],q:c[3],min:Math.max(2,Math.round(r[6]/2)),still:(c[3]?Math.round(r[7]*1.4+3):0),place:r[8].replace(/-\d$/,'-'+(5+Math.floor(c[2]%3))),brand:c[0],orig:false,of:o.id}))});
P.forEach(x=>{x.res=0;x.sold30=x.q?Math.max(0,Math.round((x.min*3)/(1+x.still/15))):0});
const byId=id=>P.find(x=>x.id===id);
const price=(x,c)=>Math.ceil(x.buy*(1+CL_CAT[c||'opt1'].m/100)/10)*10;
const family=x=>{const o=x.orig?x:byId(x.of);return [o].concat(P.filter(y=>y.of===o.id))};
const norm=s=>String(s).toLowerCase().replace(/[\s\-.]/g,'');
function search(q){q=norm(q);if(!q)return [];const hit=P.filter(x=>norm(x.oem).includes(q)||norm(x.name+x.cars+x.brand).includes(q));const seen={},out=[];hit.forEach(h=>family(h).forEach(f=>{if(!seen[f.id]){seen[f.id]=1;out.push(f)}}));return out}
const stockMoney=()=>P.reduce((s,x)=>s+x.q*x.buy,0);
const st=x=>x.q-x.res<=0?['нет','bad']:x.q<=x.min?['заканчивается','y']:['есть','ok'];
const TOTAL_SKU=11240;

/* ---------- клиенты, менеджеры, заказы ---------- */
const MGR=['Айдана','Руслан','Ербол'];const TRADE=['Самат','Данияр'];
const CL=[
 {id:'C1',n:'СТО «Автолайф»',t:'СТО',cat:'opt1',lim:1500000,debt:420000,mgr:'Айдана',ph:'+7 701 ··· 14 22',last:'01.12'},
 {id:'C2',n:'Магазин «Корея Моторс»',t:'Магазин',cat:'opt1',lim:3000000,debt:1180000,mgr:'Руслан',ph:'+7 777 ··· 80 31',last:'02.12'},
 {id:'C3',n:'ИП Сейткалиев (перекуп)',t:'Перекуп',cat:'opt2',lim:500000,debt:0,mgr:'Ербол',ph:'+7 705 ··· 66 10',last:'28.11'},
 {id:'C4',n:'СТО «Тойота Сервис Плюс»',t:'СТО',cat:'opt1',lim:2000000,debt:860000,mgr:'Айдана',ph:'+7 701 ··· 09 47',last:'30.11'},
 {id:'C5',n:'Магазин «JapanParts» (Каскелен)',t:'Магазин',cat:'opt2',lim:1200000,debt:1340000,mgr:'Руслан',ph:'+7 778 ··· 41 05',last:'25.11'},
 {id:'C6',n:'СТО «Мастер Кузов»',t:'СТО',cat:'opt2',lim:800000,debt:95000,mgr:'Ербол',ph:'+7 702 ··· 77 18',last:'02.12'},
 {id:'C7',n:'Такси-парк «Сапар»',t:'Автопарк',cat:'opt1',lim:2500000,debt:0,mgr:'Айдана',ph:'+7 700 ··· 32 90',last:'27.11'}
];
const clById=id=>CL.find(c=>c.id===id);
const OST=['Новый','Собирается','Готов','Отгружен','Оплачен'];
let ORD=[
 {n:'ЗК-3418',cl:'C2',src:'сайт',lines:[['P1',6],['P13',8],['P20',20]],st:0,t:'09:41'},
 {n:'ЗК-3417',cl:'C1',src:'WhatsApp',lines:[['P3',40],['P26',10]],st:1,t:'09:12'},
 {n:'ЗК-3416',cl:'C4',src:'торговый',lines:[['P8',4],['P5',2]],st:2,t:'вчера'},
 {n:'ЗК-3415',cl:'C6',src:'звонок',lines:[['P14',4]],st:3,t:'вчера'},
 {n:'ЗК-3414',cl:'C7',src:'сайт',lines:[['P30',30],['P3',30]],st:4,t:'30.11'},
 {n:'ЗК-3413',cl:'C3',src:'WhatsApp',lines:[['P18',6]],st:3,t:'30.11'}
];
const ordSum=o=>o.lines.reduce((a,l)=>{const x=byId(l[0]);return a+price(x,clById(o.cl).cat)*l[1]},0);
const ordMargin=o=>o.lines.reduce((a,l)=>{const x=byId(l[0]);return a+(price(x,clById(o.cl).cat)-x.buy)*l[1]},0);
let TPL=[
 [true,'Новый','{имя}, заказ {номер} принят: {позиций} поз. на {сумма}. Менеджер {менеджер} подтвердит наличие в течение часа.'],
 [true,'Собирается','Заказ {номер} собирается на складе. Отгрузка сегодня до 17:00.'],
 [true,'Готов','Заказ {номер} готов к выдаче / отправке. Адрес склада: ул. Рыскулова, 57 (вымышл.).'],
 [true,'Отгружен','Заказ {номер} отгружен. Накладная во вложении. Долг по вашему счёту: {долг}.'],
 [false,'Оплачен','Оплата по заказу {номер} получена. Спасибо!']
];
let WALOG=[['09:42','«Корея Моторс»','Новый','ЗК-3418 принят: 3 поз. на …'],['09:13','«Автолайф»','Собирается','ЗК-3417 собирается…']];
let LOG=[['09:42','Сайт','Заявка','ЗК-3418 от «Корея Моторс» с сайта'],['09:15','Айдана','Статус','ЗК-3417 → Собирается'],['08:50','1С','Обмен','Остатки и цены: 11 240 поз.']];
function toLog(a,b){LOG.unshift([now(),ROLES[role].n,a,b])}

/* ---------- действия: заказы и статусы ---------- */
let ORDSEL='ЗК-3418';
function fillTpl(t,o){const c=clById(o.cl);return t.replace('{имя}',c.n).replace('{номер}',o.n).replace('{позиций}',o.lines.length).replace('{сумма}',tg(ordSum(o))).replace('{менеджер}',c.mgr).replace('{долг}',tg(c.debt))}
function nextSt(n){const o=ORD.find(x=>x.n===n);if(!o)return;if(o.st>=4){toast('Заказ уже оплачен — цикл закрыт.');return}
 if(o.st===0){o.lines.forEach(l=>{const x=byId(l[0]);x.res+=l[1]})}
 if(o.st===2){o.lines.forEach(l=>{const x=byId(l[0]);x.res=Math.max(0,x.res-l[1]);x.q=Math.max(0,x.q-l[1])});const c=clById(o.cl);c.debt+=ordSum(o)}
 if(o.st===3){const c=clById(o.cl);c.debt=Math.max(0,c.debt-ordSum(o))}
 o.st++;const tp=TPL[o.st];toLog('Статус',o.n+' → '+OST[o.st]);
 if(tp[0]){WALOG.unshift([now(),clById(o.cl).n,OST[o.st],fillTpl(tp[2],o)]);toast(`<b>${o.n} → ${OST[o.st]}</b>. Клиенту ушло в WhatsApp: «${esc(fillTpl(tp[2],o)).slice(0,110)}…»`)}
 else toast(`<b>${o.n} → ${OST[o.st]}</b>. Рассылка на этот статус выключена — клиенту ничего не ушло.`);build()}
function tplToggle(i){TPL[i][0]=!TPL[i][0];build();toast(`Рассылка на статус «${TPL[i][1]}» ${TPL[i][0]?'включена':'выключена'}.`)}
function tplEdit(i){openM('Шаблон: «'+TPL[i][1]+'»','подстановки: {имя} {номер} {позиций} {сумма} {менеджер} {долг}',`<textarea class="inp" id="tpltx" rows="4">${esc(TPL[i][2])}</textarea><div class="btns"><button class="bt y" onclick="tplSave(${i})">Сохранить</button></div>`)}
function tplSave(i){TPL[i][2]=document.getElementById('tpltx').value||TPL[i][2];closeM();build();toast('Шаблон сохранён — следующие сообщения уйдут с новым текстом.')}
function selOrd(n){ORDSEL=n;go('order')}

/* ---------- калькулятор заказа ---------- */
let CALC={cl:'C1',q:'04465',lines:[],disc:0};
function setCq(v){CALC.q=v;build();const i=document.getElementById('cq');if(i){i.focus();i.setSelectionRange(v.length,v.length)}}
function setCcl(v){CALC.cl=v;build()}
function setDisc(v){CALC.disc=Math.max(0,Math.min(15,parseInt(v)||0));build()}
function cAdd(id){const x=byId(id);if(x.q-x.res<=0){const alt=family(x).find(y=>y.q-y.res>0);toast(`<b>${esc(x.oem)}</b> нет в наличии.${alt?` Есть аналог <b>${esc(alt.brand)} ${esc(alt.oem)}</b> — ${alt.q-alt.res} шт.`:''}`);return}const l=CALC.lines.find(y=>y[0]===id);if(l)l[1]++;else CALC.lines.push([id,1]);build()}
function cQty(i,v){CALC.lines[i][1]=Math.max(1,parseInt(v)||1);build()}
function cRm(i){CALC.lines.splice(i,1);build()}
const cSum=()=>CALC.lines.reduce((a,l)=>a+price(byId(l[0]),clById(CALC.cl).cat)*l[1],0)*(1-CALC.disc/100);
function cMake(){if(!CALC.lines.length){toast('Добавьте позиции — найдите по артикулу или кроссу.');return}const c=clById(CALC.cl);const sum=cSum();if(c.debt+sum>c.lim)toast(`Внимание: долг ${tg(c.debt)} + заказ ${tg(sum)} больше лимита ${tg(c.lim)}. Заказ создан, но отгрузку подтвердит владелец.`);
 const n='ЗК-'+(3419+ORD.length-6);ORD.unshift({n,cl:CALC.cl,src:'менеджер',lines:CALC.lines.map(l=>[l[0],l[1]]),st:0,t:now()});CALC.lines=[];ORDSEL=n;
 WALOG.unshift([now(),c.n,'Новый',fillTpl(TPL[0][2],ORD[0])]);toLog('Заказ',n+' для '+c.n);go('order');toast(`Создан <b>${n}</b>. КП/счёт ушёл клиенту в WhatsApp.`)}

/* ---------- склад ---------- */
let INC={doc:'ПН-0912',sup:'Поставщик «Seoul Auto Trade» (вымышл.)',lines:[['P15',100],['P13',10],['P2',0]],posted:false};
function incAdd(){const x=P.filter(y=>!y.orig)[Math.floor(Math.random()*40)];INC.lines.push([x.id,5]);build();toast(`Скан: <b>${esc(x.brand)} ${esc(x.oem)}</b> +5`)}
function incQty(i,v){INC.lines[i][1]=Math.max(0,parseInt(v)||0);build()}
function incPost(){if(INC.posted){toast('Приход уже проведён.');return}INC.lines.forEach(l=>byId(l[0]).q+=l[1]);INC.posted=true;toLog('Приход',INC.doc);build();toast('Приход проведён: остатки обновлены, на сайте наличие сменилось сразу, в 1С ушло поступление.')}
let INV={shelf:'C-2',rows:null,posted:false};
function invRows(){if(!INV.rows)INV.rows=P.filter(x=>x.place.startsWith(INV.shelf)).slice(0,6).map((x,i)=>({id:x.id,exp:x.q,fact:Math.max(0,x.q-(i===1?2:i===4?1:0))}));return INV.rows}
function invFact(i,v){invRows()[i].fact=Math.max(0,parseInt(v)||0);build()}
function invPost(){if(INV.posted){toast('Инвентаризация полки уже проведена.');return}let d=0;invRows().forEach(r=>{const x=byId(r.id);d+=(r.fact-r.exp)*x.buy;x.q=r.fact});INV.posted=true;toLog('Инвентаризация','полка '+INV.shelf+' · '+tg(d));build();toast(`Полка ${INV.shelf} проведена. Расхождение ${tg(d)} — записано на кладовщика.`)}

/* ---------- менеджеры и торговые ---------- */
const CALLS=[['09:05','Айдана','СТО «Автолайф»','исходящий','3:12',true],['09:21','Руслан','«Корея Моторс»','входящий','1:48',true],['09:34','—','+7 747 ··· 12 03','пропущенный','—',false],['09:50','Ербол','ИП Сейткалиев','исходящий','0:41',true],['10:02','Айдана','Такси-парк «Сапар»','входящий','5:30',true]];
function callBack(){toast('Задача «перезвонить +7 747 ··· 12 03» поставлена Руслану (он сейчас свободен). Через 15 минут без звонка — напоминание вам.')}
function listen(i){toast(`Запись разговора ${CALLS[i][1]} — ${esc(CALLS[i][2])}, ${CALLS[i][4]}. В демо звук не воспроизводится.`)}
const ROUTE=[['10:00','СТО «Мастер Кузов»','ул. Райымбека (вымышл.)',true,'ЗК-3412'],['11:30','СТО «Тойота Сервис Плюс»','Северное кольцо',true,'ЗК-3416'],['13:00','Магазин «Авто-Корея»','барахолка, ряд 4',false,''],['15:00','Такси-парк «Сапар»','мкр. Шанырак',false,'']];
function visit(i){if(ROUTE[i][3]){toast('Визит уже отмечен.');return}ROUTE[i][3]=true;ROUTE[i][4]='ЗК-'+(3420+i);toLog('Визит',ROUTE[i][1]);build();toast(`Визит в ${esc(ROUTE[i][1])} отмечен с геометкой. Заказ ${ROUTE[i][4]} с телефона ушёл менеджеру.`)}

/* ---------- рассылки, 1С ---------- */
let NEWS=[['Новинка: тормоза Sangsin на Tucson/Sportage','02.12','СТО + магазины',34,true],['Акция: фильтры Masuma −10% до 15.12','28.11','все оптовики',61,true]];
function newsSend(){NEWS.unshift(['Поступление: стойки CTR на Camry/Tucson/X-Trail','сегодня','СТО',0,false]);build();toast('Рассылка запланирована на 10:00 завтра: 34 СТО в WhatsApp + баннер «Новинки» на сайте для оптовиков.')}
let SYNC=[['08:50','Остатки и цены','из 1С','11 240 поз.','ок'],['08:50','Клиенты и долги','из 1С','212','ок'],['09:43','Заказ ЗК-3418','в 1С','реализация','ок'],['09:44','Поступление ПН-0911','в 1С','—','ошибка: нет контрагента']];
function syncNow(){SYNC.unshift([now(),'Остатки и цены','из 1С','11 240 поз.','ок']);document.getElementById('syncst').textContent='1С: обмен только что';build();toast('Обмен с 1С выполнен: остатки, цены, клиенты и долги обновлены.')}
function syncFix(){SYNC.forEach(r=>{if(r[4]!=='ок')r[4]='ок (повтор)'});build();toast('Контрагент создан в 1С, поступление ПН-0911 передано повторно.')}

/* ---------- сайт для оптовиков ---------- */
let SITE={login:false,q:'04465-33471',cart:[],sent:null,brand:'Toyota',model:'Camry 40'};
const WCL='C2';
function siteLogin(){SITE.login=true;build();toast('Вход: «Корея Моторс», категория цен «Опт 1». Теперь видны цены и наличие.')}
function siteReq(){toast('Заявка на доступ ушла менеджеру Руслану: он проверит компанию и выдаст логин с категорией цен.')}
function setSq(v){SITE.q=v;build();const i=document.getElementById('sq');if(i){i.focus();i.setSelectionRange(v.length,v.length)}}
function sAdd(id){if(!SITE.login){toast('Войдите в кабинет, чтобы видеть цены и заказывать.');return}const x=byId(id);if(x.q-x.res<=0){toast('Нет в наличии — добавлено в «Ожидаю поступления», сообщим в WhatsApp.');return}const l=SITE.cart.find(y=>y[0]===id);if(l)l[1]++;else SITE.cart.push([id,1]);build();toast(`В корзине: <b>${esc(x.brand)} ${esc(x.oem)}</b>`)}
function sQty(i,v){SITE.cart[i][1]=Math.max(1,parseInt(v)||1);build()}
function sRm(i){SITE.cart.splice(i,1);build()}
function sSend(){if(!SITE.cart.length){toast('Корзина пустая.');return}const n='ЗК-'+(3430+ORD.length);ORD.unshift({n,cl:WCL,src:'сайт',lines:SITE.cart.map(l=>[l[0],l[1]]),st:0,t:now()});SITE.sent=n;SITE.cart=[];WALOG.unshift([now(),clById(WCL).n,'Новый',fillTpl(TPL[0][2],ORD[0])]);toLog('Заявка с сайта',n);build();toast(`Заявка <b>${n}</b> ушла в портал — менеджер Руслан видит её в «Заказах». Клиенту пришло подтверждение в WhatsApp.`)}
function setBrand(v){SITE.brand=v;SITE.model=MODELS[v][0];build()}
function setModel(v){SITE.model=v;build()}
const MODELS={Toyota:['Camry 40','Camry 70','RAV4','Corolla'],Hyundai:['Tucson ix35','Accent','Elantra'],Kia:['Sportage','Rio','Ceed'],Nissan:['Qashqai','X-Trail T31']};

/* ---------- разделы и роли ---------- */
let MODE='portal';
const SEC=[
 {k:'own',m:'portal',n:'Владельцу',sub:[['dash','Пульт владельца'],['phone','С телефона'],['fin','Фин. модель (опция)']]},
 {k:'ord',m:'portal',n:'Заказы',sub:[['orders','Заказы и статусы'],['order','Карточка заказа'],['wa','Авторассылки WhatsApp']]},
 {k:'sal',m:'portal',n:'Продажи',sub:[['calc','Калькулятор заказа'],['funnel','Воронка оптовиков'],['clients','Клиенты'],['news','Рассылки оптовикам']]},
 {k:'team',m:'portal',n:'Команда',sub:[['mgr','Контроль менеджеров'],['trade','Торговые']]},
 {k:'sk',m:'portal',n:'Склад',sub:[['stock','Остатки и места'],['cross','Артикул и аналоги'],['inc','Приход'],['inv','Инвентаризация']]},
 {k:'an',m:'portal',n:'Аналитика',sub:[['abc','Ходовые и маржа'],['still','Залежалое > 30 дн.']]},
 {k:'sys',m:'portal',n:'Система',sub:[['sync','Обмен с 1С'],['rights','Сотрудники и права'],['cost','Стоимость']]},
 {k:'site',m:'site',n:'Сайт для оптовиков',sub:[['shome','Главная (визитка)'],['ssearch','Поиск и аналоги'],['spick','Подбор по машине'],['scart','Корзина'],['shist','Мои заказы'],['spromo','Акции и новинки'],['scat','Как собирается каталог']]}
];
const SECOF={},SUBN={},ALL=[];SEC.forEach(s=>s.sub.forEach(x=>{SECOF[x[0]]=s.k;SUBN[x[0]]=x[1];ALL.push(x[0])}));
const ROLES={
 'Владелец':{av:'ДМ',n:'Дмитрий',note:'всё: пульт, маржа, долги, контроль менеджеров, аналитика, сайт',s:ALL.slice()},
 'Менеджер':{av:'АЙ',n:'Айдана',note:'заказы и статусы, калькулятор, клиенты, рассылки, остатки и аналоги; без закупочных цен',s:['orders','order','wa','calc','funnel','clients','news','stock','cross','shome','ssearch','spick','scart','shist','spromo','scat']},
 'Торговый':{av:'СА',n:'Самат',note:'маршрут и визиты, заказ с телефона, клиенты, остатки',s:['trade','calc','clients','stock','cross','orders']},
 'Кладовщик':{av:'КЛ',n:'Бекзат',note:'сборка заказов, приход, места, инвентаризация',s:['orders','order','stock','cross','inc','inv']}
};
let role='Владелец',cur='dash';
const SC={};
const isOwn=()=>role==='Владелец';
const buyShow=x=>isOwn()?tg(x.buy):'—';
const stillList=()=>P.filter(x=>x.q>0&&x.still>30).sort((a,b)=>b.still*b.q*b.buy-a.still*a.q*a.buy);
const lowList=()=>P.filter(x=>x.q-x.res<=x.min);

/* ---------- ПОРТАЛ ---------- */
SC.dash=()=>{const sum=ORD.reduce((a,o)=>a+ordSum(o),0),mar=ORD.reduce((a,o)=>a+ordMargin(o),0),debt=CL.reduce((a,c)=>a+c.debt,0);const sl=stillList();
 return said('Стремимся автоматизироваться полностью. Хочу видеть ходовые, маржинальные, залежалые больше месяца — и что делают менеджеры.','Пульт владельца: продажи и маржа, деньги в складе, долги клиентов, что заканчивается и что лежит без движения.')+
 kpi([['Заказы за неделю',tg(sum),ORD.length+' заказов'],['Маржа',tg(mar),Math.round(mar/Math.max(1,sum)*100)+'%'],['Деньги в складе',(stockMoney()*TOTAL_SKU/P.length/1e6).toFixed(1).replace('.',',')+' млн','по закупу · '+fmt(TOTAL_SKU)+' поз.'],['Долги клиентов',tg(debt),CL.filter(c=>c.debt>c.lim).length+' сверх лимита'],['Заканчивается',lowList().length*42+' поз.','ниже минимума'],['Залежалое',sl.length*38+' поз.','> 30 дней без продаж']])+
 `<div class="g21"><div class="box"><h3>Заказы по статусам <small>клик — карточка</small></h3>${tbl(['Заказ','Клиент','Откуда','>Сумма','Статус'],ORD.slice(0,6).map(o=>`<tr class="click" onclick="selOrd('${o.n}')"><td class="mono">${o.n}</td><td>${esc(clById(o.cl).n)}</td><td>${o.src}</td><td class="r mono">${tg(ordSum(o))}</td><td><span class="tag ${o.st===4?'ok':o.st===0?'y':'b'}">${OST[o.st]}</span></td></tr>`))}<div class="btns"><button class="bt s" onclick="go('orders')">Все заказы</button><button class="bt s o" onclick="go('phone')">Как на телефоне</button></div></div>
 <div class="box"><h3>Менеджеры сегодня</h3>${tbl(['Менеджер','>Звонков','>Ответ в WA','>Заказов'],[['Айдана',14,'4 мин',3],['Руслан',9,'11 мин',2],['Ербол',6,'27 мин',1]].map(r=>`<tr><td>${r[0]}</td><td class="r">${r[1]}</td><td class="r ${r[2]==='27 мин'?'bad':''}">${r[2]}</td><td class="r">${r[3]}</td></tr>`))}<p class="note">1 пропущенный звонок без перезвона — подсвечен в «Контроле менеджеров».</p><div class="btns"><button class="bt s o" onclick="go('mgr')">Подробно</button></div></div></div>
 <div class="g2"><div class="box"><h3>Должники сверх лимита</h3>${tbl(['Клиент','>Долг','>Лимит'],CL.filter(c=>c.debt>c.lim*0.5).map(c=>`<tr class="${c.debt>c.lim?'hl':''}"><td>${esc(c.n)}</td><td class="r mono">${tg(c.debt)}</td><td class="r mono">${tg(c.lim)}</td></tr>`))}</div>
 <div class="box"><h3>Лежит дольше всего <small>деньги без движения</small></h3>${tbl(['Артикул','Наименование','>Дней','>В деньгах'],sl.slice(0,5).map(x=>`<tr><td class="mono">${esc(x.brand)} ${esc(x.oem)}</td><td>${esc(x.name)}</td><td class="r">${x.still}</td><td class="r mono">${tg(x.q*x.buy)}</td></tr>`))}<div class="btns"><button class="bt s o" onclick="go('still')">Что с этим делать</button></div></div></div>`};

SC.phone=()=>{const debt=CL.reduce((a,c)=>a+c.debt,0);return `<div class="g2"><div class="phone"><div class="ph">09:58 · АзияПарт</div>
 <div class="task"><b>${tg(ORD.reduce((a,o)=>a+ordSum(o),0))}</b>заказы за неделю · маржа ${Math.round(ORD.reduce((a,o)=>a+ordMargin(o),0)/Math.max(1,ORD.reduce((a,o)=>a+ordSum(o),0))*100)}%</div>
 <button class="big" onclick="go('orders')">Новых заказов: ${ORD.filter(o=>o.st===0).length}<small>с сайта, WhatsApp и от торговых</small></button>
 <button class="big" onclick="go('clients')">Долги: ${tg(debt)}<small>${CL.filter(c=>c.debt>c.lim).length} клиент сверх лимита</small></button>
 <button class="big" onclick="go('mgr')">Пропущенный звонок<small>09:34 · не перезвонили · нажмите, чтобы назначить</small></button>
 <button class="big y" onclick="go('still')">Залежалое: ${stillList().length*38} поз.<small>предложить СТО со скидкой</small></button></div>
 <div class="box"><h3>Что владелец видит с телефона</h3><div class="kv"><span>Продажи и маржа</span><span>за день, неделю, месяц</span></div><div class="kv"><span>Заказы</span><span>новые, зависшие в статусе дольше 2 часов</span></div><div class="kv"><span>Менеджеры</span><span>звонки, ответы, пропущенные</span></div><div class="kv"><span>Склад</span><span>деньги в складе, что заканчивается, залежалое</span></div><div class="kv"><span>Клиенты</span><span>долги, лимиты, кто давно не заказывал</span></div><p class="note">Это не отдельное приложение — портал открывается в браузере телефона, ярлык на рабочем столе, уведомления в Telegram.</p></div></div>`};

SC.fin=()=>`<div class="g2"><div class="box"><h3>Доходы и расходы <small>ноябрь · пример</small></h3>${[['Выручка опт',38400000],['Себестоимость',-28900000],['Зарплата (3 менеджера, 2 торговых, склад)',-3250000],['Аренда склада и точки',-1100000],['Доставка и бензин',-640000],['Реклама и прочее',-310000]].map(r=>`<div class="kv"><span>${r[0]}</span><b class="mono">${tg(r[1])}</b></div>`).join('')}<div class="kv"><span><b>Чистая прибыль</b></span><b class="mono">${tg(4200000)}</b></div></div>
 <div class="box"><h3>Движение денег</h3>${tbl(['Неделя','>Поступило','>Оплачено поставщикам','>Остаток'],[['1',9100000,7800000,4300000],['2',8700000,9400000,3600000],['3',10200000,6900000,6900000],['4',10400000,8100000,9200000]].map(r=>`<tr><td>${r[0]}</td><td class="r mono">${tg(r[1])}</td><td class="r mono">${tg(r[2])}</td><td class="r mono">${tg(r[3])}</td></tr>`))}<p class="note">Фин. модель — по желанию: данные берутся из заказов, оплат и прихода, формулы — ваши. На встрече: «если есть фин. модель — реализуем в пакете».</p></div></div>`;

SC.orders=()=>`${said('Нужны статусы и автоматические рассылки.','Каждый заказ проходит 5 статусов. На каждом статусе клиенту автоматически уходит сообщение в WhatsApp — менеджер ничего не пишет руками.')}
 <div class="pipe">${OST.map((s,i)=>`<div><h4>${s}<span class="tag">${ORD.filter(o=>o.st===i).length}</span></h4>${ORD.filter(o=>o.st===i).map(o=>`<div class="oc" onclick="selOrd('${o.n}')"><b>${o.n} · ${tg(ordSum(o))}</b>${esc(clById(o.cl).n)}<br><span class="note">${o.src} · ${o.t}</span></div>`).join('')}${i<4?'':'<p class="note">цикл закрыт</p>'}</div>`).join('')}</div>
 <div class="box" style="margin-top:16px"><h3>Быстрое движение <small>кнопка — следующий статус + WhatsApp клиенту</small></h3>${tbl(['Заказ','Клиент','Статус',''],ORD.map(o=>`<tr><td class="mono">${o.n}</td><td>${esc(clById(o.cl).n)}</td><td><span class="tag ${o.st===4?'ok':'b'}">${OST[o.st]}</span></td><td>${o.st<4?`<button class="bt s y" onclick="nextSt('${o.n}')">→ ${OST[o.st+1]}</button>`:'—'}</td></tr>`))}</div>`;

SC.order=()=>{const o=ORD.find(x=>x.n===ORDSEL)||ORD[0];const c=clById(o.cl);return `<div class="steps">${OST.map((s,i)=>`<div class="${i<o.st?'dn':i===o.st?'on':''}">${i+1}. ${s}</div>`).join('')}</div>
 <div class="g21"><div class="box"><h3>${o.n} · ${esc(c.n)} <small>${o.src} · ${o.t} · ${CL_CAT[c.cat].n}</small></h3>${tbl(['Артикул','Бренд','Наименование','Место','>Кол-во','>Цена','>Сумма'],o.lines.map(l=>{const x=byId(l[0]);return `<tr><td class="mono">${esc(x.oem)}</td><td>${esc(x.brand)}</td><td>${esc(x.name)}</td><td class="mono">${x.place}</td><td class="r">${l[1]}</td><td class="r mono">${tg(price(x,c.cat))}</td><td class="r mono">${tg(price(x,c.cat)*l[1])}</td></tr>`}))}
 <div class="kv"><span><b>Итого</b></span><b class="mono">${tg(ordSum(o))}</b></div>${isOwn()?`<div class="kv"><span>Маржа</span><span class="mono">${tg(ordMargin(o))}</span></div>`:''}
 <div class="btns">${o.st<4?`<button class="bt y" onclick="nextSt('${o.n}')">→ ${OST[o.st+1]} и сообщить клиенту</button>`:''}<button class="bt o" onclick="toast('Счёт и накладная сформированы — PDF ушёл клиенту в WhatsApp, документ реализации — в 1С.')">Счёт / накладная</button></div></div>
 <div class="box"><h3>WhatsApp клиента</h3>${WALOG.filter(w=>w[1]===c.n).slice(0,4).map(w=>`<div class="wa"><small>${w[0]} · статус «${w[2]}»</small>${esc(w[3])}</div>`).join('')||'<p class="note">Сообщений по этому клиенту пока нет — нажмите кнопку статуса.</p>'}<div class="kv"><span>Менеджер</span><span>${c.mgr}</span></div><div class="kv"><span>Долг / лимит</span><span class="mono">${tg(c.debt)} / ${tg(c.lim)}</span></div><p class="note">При «Собирается» товар встаёт в резерв — его не продадут другому. При «Отгружен» списывается со склада и уходит реализацией в 1С.</p></div></div>`};

SC.wa=()=>`<div class="g21"><div class="box"><h3>Шаблоны по статусам <small>вкл/выкл и текст</small></h3>${tbl(['Статус','Текст','Вкл',''],TPL.map((t,i)=>`<tr><td><b>${t[1]}</b></td><td class="note">${esc(t[2])}</td><td><button class="bt s ${t[0]?'y':'o'}" onclick="tplToggle(${i})">${t[0]?'вкл':'выкл'}</button></td><td><button class="bt s o" onclick="tplEdit(${i})">Изменить</button></td></tr>`))}<p class="note">Канал — WhatsApp через Green API (≈ 5 000 ₸ в месяц за номер, а не 36 000). Дубль — в Telegram, если клиенту так удобнее.</p></div>
 <div class="box"><h3>Ушло клиентам</h3>${WALOG.slice(0,7).map(w=>`<div class="wa"><small>${w[0]} · ${esc(w[1])} · ${w[2]}</small>${esc(w[3]).slice(0,140)}</div>`).join('')}</div></div>`;

SC.calc=()=>{const c=clById(CALC.cl);const res=search(CALC.q).slice(0,14);return said('Чтобы набить заказ, менеджер ищет по номеру — а у каждой детали десять номеров разных брендов.','Калькулятор: вводите любой номер — оригинал или кросс — и видите всю семью аналогов с наличием и ценой этого клиента.')+
 `<div class="g21"><div class="box"><h3>Поиск по артикулу / кроссу <small>клиент: <select class="inp" style="width:auto" aria-label="Клиент" onchange="setCcl(this.value)">${CL.map(x=>`<option value="${x.id}" ${x.id===CALC.cl?'selected':''}>${esc(x.n)} · ${CL_CAT[x.cat].n}</option>`).join('')}</select></small></h3>
 <input class="inp" id="cq" aria-label="Артикул" value="${esc(CALC.q)}" oninput="setCq(this.value)" placeholder="04465-33471, SP1376, колодки camry…">
 ${tbl(['Бренд','Артикул','Наименование','>Нал.','>Цена клиента',''],res.map(x=>{const s=st(x);return `<tr class="${x.orig?'hl':''}"><td><b>${esc(x.brand)}</b></td><td class="oem">${esc(x.oem)}</td><td>${esc(x.name)}<br><span class="note">${esc(x.cars)}</span></td><td class="r"><span class="tag ${s[1]}">${x.q-x.res}</span></td><td class="r mono">${tg(price(x,c.cat))}</td><td><button class="bt s y" onclick="cAdd('${x.id}')">+</button></td></tr>`}))}
 <p class="note">Подсвечен оригинал. Ниже — аналоги Sangsin, CTR, 555, Mando, Masuma… Кроссы берутся из Laximo или купленной базы кроссов.</p></div>
 <div class="box"><h3>Заказ · ${esc(c.n)} <small>${CL_CAT[c.cat].n}</small></h3>${CALC.lines.length?tbl(['Позиция','>Кол.','>Сумма',''],CALC.lines.map((l,i)=>{const x=byId(l[0]);return `<tr><td>${esc(x.brand)} <span class="mono">${esc(x.oem)}</span></td><td class="r"><input class="inp sm" aria-label="Количество" value="${l[1]}" onchange="cQty(${i},this.value)"></td><td class="r mono">${tg(price(x,c.cat)*l[1])}</td><td><button class="bt s o" onclick="cRm(${i})">×</button></td></tr>`})):'<p class="note">Нажмите «+» у позиции.</p>'}
 <div class="fld"><span>Скидка, %</span><input class="inp sm" aria-label="Скидка" value="${CALC.disc}" onchange="setDisc(this.value)"></div>
 <div class="kv"><span><b>Итого</b></span><b class="mono">${tg(cSum())}</b></div><div class="kv"><span>Долг / лимит</span><span class="mono">${tg(c.debt)} / ${tg(c.lim)}</span></div>
 <div class="btns"><button class="bt y" onclick="cMake()">Создать заказ + КП в WhatsApp</button></div></div></div>`};

SC.funnel=()=>{const ST=[['Новый контакт',['Магазин «Авто-Корея»','СТО «Профи Мотор»']],['Прислали прайс',['СТО «Мастер Кузов»','ИП Нургалиев']],['Первый заказ',['ИП Сейткалиев (перекуп)']],['Постоянный',['СТО «Автолайф»','«Корея Моторс»','Такси-парк «Сапар»']],['Уснул > 30 дн.',['«JapanParts» (Каскелен)']]];
 return `<div class="pipe">${ST.map(s=>`<div><h4>${s[0]}<span class="tag">${s[1].length}</span></h4>${s[1].map(n=>`<div class="oc" onclick="toast('${esc(n)}: карточка клиента — контакты, менеджер, история заказов, переписка WhatsApp и записи звонков.')"><b>${esc(n)}</b><span class="note">СТО / магазин / перекуп</span></div>`).join('')}</div>`).join('')}</div>
 <div class="g2" style="margin-top:16px"><div class="box"><h3>Роботы воронки</h3><div class="kv"><span>Новый контакт</span><span>через 1 час — прайс и ссылка на сайт для оптовиков</span></div><div class="kv"><span>Прислали прайс</span><span>через 3 дня — задача менеджеру «позвонить»</span></div><div class="kv"><span>Уснул > 30 дней</span><span>WhatsApp с акцией + задача менеджеру</span></div></div>
 <div class="box"><h3>Откуда клиенты</h3>${tbl(['Канал','>Новых за месяц','>Стали постоянными'],[['Торговые представители',9,4],['Сайт для оптовиков',6,2],['WhatsApp / звонок',11,3],['Рекомендация',4,3]].map(r=>`<tr><td>${r[0]}</td><td class="r">${r[1]}</td><td class="r">${r[2]}</td></tr>`))}</div></div>`};

SC.clients=()=>`${tbl(['Клиент','Тип','Цены','Менеджер','>Лимит','>Долг','Последний заказ',''],CL.map(c=>`<tr class="${c.debt>c.lim?'hl':''}"><td><b>${esc(c.n)}</b><br><span class="note">${c.ph}</span></td><td>${c.t}</td><td>${CL_CAT[c.cat].n}</td><td>${c.mgr}</td><td class="r mono">${tg(c.lim)}</td><td class="r mono">${tg(c.debt)}</td><td>${c.last}</td><td><button class="bt s o" onclick="CALC.cl='${c.id}';go('calc')">Заказ</button></td></tr>`))}
 <div class="g3" style="margin-top:16px"><div class="box"><h3>Категории цен</h3>${Object.values(CL_CAT).map(x=>`<div class="kv"><span>${x.n}</span><span>закуп + ${x.m}%</span></div>`).join('')}</div><div class="box"><h3>Лимит и долг</h3><p class="note">Если долг + новый заказ больше лимита — заказ создаётся, но отгрузку подтверждает владелец. «JapanParts» сейчас сверх лимита.</p></div><div class="box"><h3>Личный кабинет</h3><p class="note">Каждый клиент получает логин на сайт для оптовиков — видит свои цены, долг и историю заказов.</p></div></div>`;

SC.news=()=>`<div class="g21"><div class="box"><h3>Рассылки оптовикам</h3>${tbl(['Тема','Дата','Кому','>Заказов после'],NEWS.map(n=>`<tr><td>${esc(n[0])}</td><td>${n[1]}</td><td>${n[2]}</td><td class="r">${n[3]}</td></tr>`))}<div class="btns"><button class="bt y" onclick="newsSend()">Новая рассылка о поступлении</button></div></div>
 <div class="box"><h3>Как это работает</h3><div class="kv"><span>Сегменты</span><span>СТО, магазины, перекупы, по маркам</span></div><div class="kv"><span>Канал</span><span>WhatsApp + баннер на сайте</span></div><div class="kv"><span>Результат</span><span>сколько заказов пришло после рассылки</span></div><p class="note">Новинки и акции, которые вы видите у конкурентов на сайтах, — у вас тоже: раздел «Акции и новинки» в кабинете оптовика.</p></div></div>`;

SC.mgr=()=>said('Чтобы я видел, куда менеджеры звонят, кому звонят, как они на клиента реагируют.','Каждый звонок и каждая переписка привязаны к клиенту. Видно время ответа, пропущенные и сколько заказов получилось.')+
 kpi([['Звонков сегодня','29','Айдана 14 · Руслан 9 · Ербол 6'],['Пропущенных','1','без перезвона'],['Ответ в WhatsApp','11 мин','в среднем'],['Заказов','6','из 29 разговоров'],['Конверсия','21%','звонок → заказ'],['Новых клиентов','2','за неделю']])+
 `<div class="g21"><div class="box"><h3>Звонки <small>IP-телефония, записи</small></h3>${tbl(['Время','Менеджер','Клиент','Тип','Длит.',''],CALLS.map((c,i)=>`<tr class="${c[5]?'':'hl'}"><td>${c[0]}</td><td>${c[1]}</td><td>${esc(c[2])}</td><td>${c[3]}</td><td>${c[4]}</td><td>${c[5]?`<button class="bt s o" onclick="listen(${i})">Запись</button>`:`<button class="bt s y" onclick="callBack()">Назначить перезвон</button>`}</td></tr>`))}</div>
 <div class="box"><h3>Рейтинг за неделю</h3>${tbl(['Менеджер','>Ответ','>Заказов','>Выручка'],[['Айдана','4 мин',18,6200000],['Руслан','11 мин',12,4900000],['Ербол','27 мин',7,1800000]].map(r=>`<tr><td>${r[0]}</td><td class="r">${r[1]}</td><td class="r">${r[2]}</td><td class="r mono">${tg(r[3])}</td></tr>`))}<p class="note">Ербол дольше всех отвечает в WhatsApp — заказов вдвое меньше. Это видно без «сидеть рядом».</p></div></div>`;

SC.trade=()=>`<div class="g2"><div class="phone"><div class="ph">Самат · маршрут на сегодня</div>${ROUTE.map((r,i)=>`<button class="big ${r[3]?'':'y'}" onclick="visit(${i})">${r[0]} · ${esc(r[1])}<small>${esc(r[2])} · ${r[3]?'визит ✓ '+r[4]:'нажмите — отметить визит и заказ'}</small></button>`).join('')}</div>
 <div class="box"><h3>Торговые представители</h3>${tbl(['Торговый','>Визитов','>Заказов','>Сумма'],[['Самат',ROUTE.filter(r=>r[3]).length+'/'+ROUTE.length,ROUTE.filter(r=>r[4]).length,1240000],['Данияр','3/5',2,610000]].map(r=>`<tr><td>${r[0]}</td><td class="r">${r[1]}</td><td class="r">${r[2]}</td><td class="r mono">${tg(r[3])}</td></tr>`))}<p class="note">Визит отмечается с геометкой. Заказ с телефона набирается тем же калькулятором с аналогами и сразу уходит менеджеру и на склад.</p><div class="btns"><button class="bt s o" onclick="go('calc')">Открыть калькулятор</button></div></div></div>`;

let STF={g:'',q:''};function setStf(k,v){STF[k]=v;build()}
SC.stock=()=>{const list=P.filter(x=>(!STF.g||x.g===STF.g)&&(!STF.q||norm(x.oem+x.name+x.brand+x.cars).includes(norm(STF.q))));
 return `<div class="btns" style="margin-top:0;margin-bottom:10px"><select class="inp" style="width:auto" aria-label="Группа" onchange="setStf('g',this.value)"><option value="">Все группы</option>${Object.keys(GRP).map(g=>`<option value="${g}" ${STF.g===g?'selected':''}>${GRP[g]}</option>`).join('')}</select><input class="inp" style="width:260px" aria-label="Поиск" placeholder="артикул, бренд, машина" value="${esc(STF.q)}" onchange="setStf('q',this.value)"></div>
 ${tbl(['Бренд','Артикул','Наименование','Место','>Остаток','>Резерв','>Закуп','Статус'],list.map(x=>{const s=st(x);return `<tr><td>${esc(x.brand)}</td><td class="oem">${esc(x.oem)}</td><td>${esc(x.name)}<br><span class="note">${esc(x.cars)}</span></td><td class="mono">${x.place}</td><td class="r">${x.q}</td><td class="r">${x.res}</td><td class="r mono">${buyShow(x)}</td><td><span class="tag ${s[1]}">${s[0]}</span></td></tr>`}))}<p class="note">В демо ${P.length} позиций из ≈ ${fmt(TOTAL_SKU)}. Место = стеллаж-полка-ячейка. Остатки и цены — синхронно с 1С и с сайтом.</p>`};

SC.cross=()=>{const fam=search(CALC.q||'04465').slice(0,10);return said('Чтобы ввёл номер — и он показал аналоги, какие существуют и под какими номерами.','Семья артикула: оригинал + кроссы брендов. Источник — Laximo (Cat + Doc) или купленная база кроссов; ручная правка остаётся.')+
 `<div class="box"><h3>Артикул <input class="inp" style="width:260px" aria-label="Артикул" value="${esc(CALC.q)}" onchange="setCq(this.value);go('cross')"></h3>${tbl(['Бренд','Номер','Тип','>Нал.','>Закуп','>Опт 1'],fam.map(x=>`<tr class="${x.orig?'hl':''}"><td><b>${esc(x.brand)}</b></td><td class="oem">${esc(x.oem)}</td><td>${x.orig?'оригинал':'аналог (кросс)'}</td><td class="r">${x.q}</td><td class="r mono">${buyShow(x)}</td><td class="r mono">${tg(price(x))}</td></tr>`))}
 <div class="btns"><button class="bt s o" onclick="toast('Кросс добавлен вручную: менеджер связал номер с семьёй. Правка сохраняется и не затирается обновлением базы.')">+ Добавить кросс вручную</button><button class="bt s o" onclick="toast('Обновление базы кроссов: проверено 11 240 артикулов, новых связей 312 (демо).')">Обновить из базы кроссов</button></div></div>
 <div class="g3"><div class="box"><h3>Путь 1 · Laximo API</h3><p class="note">Laximo.Cat — оригиналы, Laximo.Doc — кроссы. Ориентир 100–200 $/мес, данные всегда свежие.</p></div><div class="box"><h3>Путь 2 · Разовая база</h3><p class="note">Готовая база кроссов 100–300 $ один раз. Проверяем на ваших 10 артикулах — если покрывает, подписка не нужна.</p></div><div class="box"><h3>Путь 3 · Сбор данных</h3><p class="note">Если не подойдёт — собираем кроссы по вашим 11 000 артикулам из открытых источников, 2–3 недели.</p><div class="btns"><button class="bt y" onclick="go('scat')">Пример: как собирается каталог · ${RC.length} реальных позиций</button></div></div></div>`};

SC.inc=()=>`<div class="g21"><div class="box"><h3>${INC.doc} · ${esc(INC.sup)}</h3>${tbl(['Бренд','Артикул','Наименование','Место','>Кол-во'],INC.lines.map((l,i)=>{const x=byId(l[0]);return `<tr><td>${esc(x.brand)}</td><td class="oem">${esc(x.oem)}</td><td>${esc(x.name)}</td><td class="mono">${x.place}</td><td class="r"><input class="inp sm" aria-label="Количество" value="${l[1]}" onchange="incQty(${i},this.value)" ${INC.posted?'disabled':''}></td></tr>`}))}
 <div class="btns"><button class="bt o" onclick="incAdd()">Скан штрихкода</button><button class="bt y" onclick="incPost()">${INC.posted?'Проведено ✓':'Провести приход'}</button></div></div>
 <div class="box"><h3>Что происходит при проведении</h3><div class="kv"><span>Остатки</span><span>+ по местам хранения</span></div><div class="kv"><span>Сайт оптовиков</span><span>наличие обновляется сразу</span></div><div class="kv"><span>1С</span><span>поступление уходит автоматически</span></div><div class="kv"><span>Ожидающие клиенты</span><span>WhatsApp «пришло то, что вы ждали»</span></div><p class="note">Ноль в строке — недовоз: позиция остаётся в «ожидается», поставщику — акт расхождения.</p></div></div>`;

SC.inv=()=>{const r=invRows();let d=0;r.forEach(x=>d+=(x.fact-x.exp)*byId(x.id).buy);return `<div class="g21"><div class="box"><h3>Инвентаризация полки ${INV.shelf} <small>кладовщик · с телефона</small></h3>${tbl(['Артикул','Наименование','>По учёту','>Факт','>Разница'],r.map((x,i)=>{const p=byId(x.id);return `<tr class="${x.fact!==x.exp?'hl':''}"><td class="oem">${esc(p.brand)} ${esc(p.oem)}</td><td>${esc(p.name)}</td><td class="r">${x.exp}</td><td class="r"><input class="inp sm" aria-label="Факт" value="${x.fact}" onchange="invFact(${i},this.value)" ${INV.posted?'disabled':''}></td><td class="r">${x.fact-x.exp}</td></tr>`}))}<div class="kv"><span><b>Расхождение</b></span><b class="mono">${tg(d)}</b></div><div class="btns"><button class="bt y" onclick="invPost()">${INV.posted?'Проведено ✓':'Провести'}</button></div></div>
 <div class="box"><h3>Без остановки продаж</h3><p class="note">Склад считают по полкам в течение дня: пока полка на пересчёте, её товар продаётся из резерва. Расхождения в тенге видит только владелец.</p><div class="kv"><span>Последние</span><span>B-3 (27.11, 0 ₸) · A-1 (20.11, −8 200 ₸)</span></div></div></div>`};

SC.abc=()=>{const L=P.filter(x=>x.q>0).map(x=>({x,rev:x.sold30*price(x),m:(price(x)-x.buy)/price(x)})).sort((a,b)=>b.rev-a.rev);const tot=L.reduce((a,b)=>a+b.rev,0);let acc=0;L.forEach(l=>{acc+=l.rev;l.abc=acc/tot<=.8?'A':acc/tot<=.95?'B':'C';l.xyz=l.x.still<7?'X':l.x.still<21?'Y':'Z'});
 return `${tbl(['Бренд','Артикул','Наименование','>Продано 30 дн.','>Выручка','>Маржа','ABC','XYZ'],L.slice(0,22).map(l=>`<tr><td>${esc(l.x.brand)}</td><td class="oem">${esc(l.x.oem)}</td><td>${esc(l.x.name)}</td><td class="r">${l.x.sold30}</td><td class="r mono">${tg(l.rev)}</td><td class="r">${Math.round(l.m*100)}%</td><td><span class="tag ${l.abc==='A'?'ok':l.abc==='C'?'bad':''}">${l.abc}</span></td><td>${l.xyz}</td></tr>`))}
 <p class="note">A — 80% выручки, C — хвост. X — продаётся ровно, Z — редко. Маржинальные и немаржинальные видны сразу: аналоги дают маржу выше оригинала.</p>`};

SC.still=()=>{const sl=stillList();const sum=sl.reduce((a,x)=>a+x.q*x.buy,0);return said('Какие позиции на складе належались больше месяца.','Список залежалого с деньгами и готовыми действиями: рассылка СТО со скидкой, перенос на видное место на сайте, возврат поставщику.')+
 kpi([['Позиций > 30 дн.',sl.length*38,'по всему складу'],['В деньгах',(sum*38/1e6).toFixed(1).replace('.',',')+' млн','по закупу'],['Самое старое',(sl[0]||{still:0}).still+' дн.',(sl[0]||{name:'—'}).name],['Оборачиваемость','47 дн.','в среднем по складу'],['Ходовых (A)','1 180','позиций'],['Без продаж > 90 дн.',sl.filter(x=>x.still>90).length*38,'кандидаты на возврат']])+
 tbl(['Бренд','Артикул','Наименование','>Дней','>Остаток','>В деньгах',''],sl.map(x=>`<tr><td>${esc(x.brand)}</td><td class="oem">${esc(x.oem)}</td><td>${esc(x.name)}</td><td class="r">${x.still}</td><td class="r">${x.q}</td><td class="r mono">${tg(x.q*x.buy)}</td><td><button class="bt s o" onclick="toast('Позиция ${esc(x.oem)} добавлена в рассылку «Акция для СТО −10%» и в раздел «Акции» на сайте.')">В акцию</button></td></tr>`))};

SC.sync=()=>`${said('Все наименования у нас в 1С. Бухгалтерия, отчёты — это всё сейчас в 1С.','1С остаётся для бухгалтерии. Портал забирает номенклатуру, остатки, цены, клиентов и долги и отдаёт в 1С реализации и поступления.')}
 <div class="g21"><div class="box"><h3>Журнал обмена</h3>${tbl(['Время','Что','Куда','Объём','Статус'],SYNC.map(r=>`<tr class="${r[4].startsWith('ошибка')?'hl':''}"><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td></tr>`))}<div class="btns"><button class="bt y" onclick="syncNow()">Обменяться сейчас</button><button class="bt o" onclick="syncFix()">Исправить ошибку</button></div></div>
 <div class="box"><h3>Что и куда</h3><div class="kv"><span>Номенклатура, цены, остатки</span><span>1С → портал</span></div><div class="kv"><span>Клиенты и долги</span><span>1С ↔ портал</span></div><div class="kv"><span>Заказы → реализации</span><span>портал → 1С</span></div><div class="kv"><span>Приход → поступления</span><span>портал → 1С</span></div><p class="note">Пакет «Интеграция с 1С» — 400 000 ₸. Первый перенос 11 000 позиций — в первые дни, дальше обмен каждые 5 минут.</p></div></div>`;

SC.rights=()=>`<div class="g2"><div class="box"><h3>Сотрудники</h3>${tbl(['Имя','Роль','Видит закупку'],[['Дмитрий','Владелец','да'],['Айдана','Менеджер','нет'],['Руслан','Менеджер','нет'],['Ербол','Менеджер','нет'],['Самат','Торговый','нет'],['Данияр','Торговый','нет'],['Бекзат','Кладовщик','нет']].map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`))}</div>
 <div class="box"><h3>Кто что видит</h3>${Object.keys(ROLES).map(k=>`<div class="kv"><span><b>${k}</b></span><span class="note">${ROLES[k].note}</span></div>`).join('')}<p class="note">Оптовики входят на сайт под своими логинами и видят только свои цены, долг и заказы.</p></div></div>`;

SC.cost=()=>`<div class="g2"><div class="box"><h3>Три пакета</h3><div class="kv"><span>Портал: заказы и статусы, рассылки, склад, клиенты, менеджеры, торговые, аналитика</span><b class="mono">1 900 000 ₸</b></div><div class="kv"><span>Интеграция с 1С</span><b class="mono">400 000 ₸</b></div><div class="kv"><span>Сайт для оптовиков: визитка + закрытый кабинет, аналоги, корзина</span><b class="mono">800 000 ₸</b></div><div class="kv"><span><b>Итого</b></span><b class="mono">3 100 000 ₸</b></div><div class="kv"><span>Абонентская плата</span><b>нет</b></div><div class="kv"><span>Сопровождение</span><span>3 месяца включено, дальше 20 $/час</span></div></div>
 <div class="box"><h3>Оплата</h3>${[['10%','старт',310000],['45%','база на сервере (~15 дней)',1395000],['45%','полировка и передача ключей',1395000]].map(x=>`<div class="kv"><span>${x[0]} · ${x[1]}</span><b class="mono">${tg(x[2])}</b></div>`).join('')}<p class="note">Срок 6–8 недель. Сервер — Cloudflare, 0–5 $ в месяц. Сторонние сервисы (кроссы, WhatsApp, телефония) — по тарифам провайдеров.</p></div></div>`;

/* ---------- САЙТ ДЛЯ ОПТОВИКОВ ---------- */
const shopHead=()=>`<div class="sh"><b>АЗИЯПАРТ</b><nav><span>Каталог</span><span>Бренды</span><span>Акции</span><span>Контакты</span></nav><span class="lk">${SITE.login?`<span class="tag ok">«Корея Моторс» · Опт 1</span> <button class="bt s o" onclick="SITE.login=false;build()">Выйти</button>`:`<button class="bt s y" onclick="siteLogin()">Войти</button> <button class="bt s o" onclick="siteReq()">Заявка на доступ</button>`}</span></div>`;
SC.shome=()=>`<div class="shop">${shopHead()}<div class="hero"><h2>Запчасти на японские и корейские авто — оптом</h2><p>Оригинал и проверенные аналоги со склада в Алматы. Цены и наличие — в личном кабинете оптовика, после регистрации.</p><div class="btns"><button class="bt y" onclick="${SITE.login?"go('ssearch')":'siteLogin()'}">${SITE.login?'Перейти к поиску':'Войти в кабинет'}</button><button class="bt o" style="color:#fff;border-color:#fff" onclick="siteReq()">Стать оптовиком</button></div></div>
 <div class="brands">${['TOYOTA','HYUNDAI','KIA','NISSAN','SANGSIN','CTR','555','MANDO','MASUMA','PARTS-MALL','KASHIYAMA','GMB'].map(b=>`<span>${b}</span>`).join('')}</div>
 <div class="cards"><div><small>Новинка</small><b>Колодки Sangsin на Tucson / Sportage</b><br><span class="${SITE.login?'':'lock'}">от 9 900 ₸</span></div><div><small>Акция</small><b>Фильтры Masuma −10%</b><br>до 15.12</div><div><small>О компании</small><b>11 000+ позиций на складе</b><br>отгрузка в день заказа</div><div><small>Контакты</small><b>Алматы, склад и торговая точка</b><br>WhatsApp · звонок</div></div></div>
 <p class="note">Без входа цены и наличие скрыты — как у крупных оптовых игроков. Логин выдаёт менеджер после проверки компании.</p>`;
const RC=[{"n": "Болт развальный TO RZJ120 в сборе ПРЗ", "a": "48190-60020", "oem": "Toyota 48190-60020", "an": "FEBEST 0129-009", "ap": "Hilux GGN15/25/35, KUN1#/2#/3#, LAN15/25/35, TGN1#/26/36; 2004–2012", "note": "Prado J120 из исходника отдельно не подтверждён. Проверить состав комплекта.", "src": ["https://febest.kz/site/products"], "d": "2026-12-02"}, {"n": "Болт развальный TO UZJ200/GRJ200 в сборе ПРЗ", "a": "48190-34010", "oem": "Toyota 48190-34010", "an": "FEBEST 0129-011", "ap": "Land Cruiser 200; Lexus LX450d/460/570; Sequoia UCK6#/UPK6#/USK6#; Tundra GSK5#/UCK5#/UPK5#/USK5#", "note": "Проверить исполнение по VIN и состав комплекта.", "src": ["https://febest.com.au/0129-011-febest-cam.html"], "d": "2026-12-02"}, {"n": "Втулка стабилизатора зад TO SXV20", "a": "48818-06100", "oem": "Toyota 48818-06100", "an": "FEBEST TSB-MCV20R", "ap": "Camry SXV20/MCV20, отдельные ACV36/MCV36; Avalon MCX20", "note": "Задняя втулка Ø17 мм. Проверять диаметр стабилизатора.", "src": ["https://febest.com.au/tsb-mcv20r-febest-rear-stabilizer-bar-bush-d17.html"], "d": "2026-12-02"}, {"n": "Втулка стабилизатора пер TO ST191", "a": "48815-30040", "oem": "Toyota 48815-30040", "an": "JIKIU BL21043", "ap": "В частности Corona ST191, двигатель 3S-FE; в каталоге 1992–1998", "note": "Передняя, слева/справа; отверстие 20 мм. Список применяемости неполный.", "src": ["https://www.jikiu.com/catalogue/302815"], "d": "2026-12-02"}, {"n": "Гантеля TO ACV30/2.4", "a": "12363-28060", "oem": "Toyota 12363-28060; 12363-28061 (кросс FEBEST)", "an": "FEBEST TM-043", "ap": "Camry ACV30/ACV3#/MCV30/MCV3#; Daihatsu Altis", "note": "В исходнике ACV30/2.4. Предыдущее упоминание ACV40 в ответе было ошибкой чтения. Официальная последовательность OEM-замены не установлена.", "src": ["https://febest.com.au/tm-043-febest-right-engine-mount.html"], "d": "2026-12-02"}, {"n": "Генератор TO ACV40/2.4", "a": "27060-28310", "oem": "Toyota 27060-28300; 27060-28301; 27060-28310; 27060-28311 (кроссы ERA)", "an": "ERA 209653A", "ap": "Toyota Camry, RAV4; конкретные модификации требуют уточнения", "note": "Аналог 12 В, 100 А. Проверить разъём, крепления и шкив. Кроссы шкива не считать аналогами генератора.", "src": ["https://ecom-ru.eraspares.com/ec/TabelloneRicercaNew.asp?CodOrig=2706028300&TR=RCR"], "d": "2026-12-02"}, {"n": "Диск тормозной пер TO ACV30/35/2.4/VCV10", "a": "43512-33060", "oem": "Toyota 43512-33060", "an": "SB BR21106T", "ap": "В частности Camry ACV30/31/35/36, MCV10/20/36, SXV10/20; отдельные Camry Gracia, Estima", "note": "Передний вентилируемый диск 275×28 мм; высота 49 мм; 5×114,3. Применяемость аналога не означает совместимость любого исполнения модели.", "src": ["https://sbparts.jp/catalogue/110861"], "d": "2026-12-02"}, {"n": "Колодки пер TO ACV40", "a": "D-2270", "oem": "Toyota 04465-06080; 04465-06100; 04465-06110; 04465-33440; 04465-33450; 04465-33470; 04465-33471", "an": "NiBK PN1521; Akebono AN-734K; Bendix DB1800", "ap": "Отдельные Camry XV40/XV50; Lexus ES240/250/350/300h; Avalon; Daihatsu Altis", "note": "Уточнить бренд исходной детали: D2270 встречается у Kashiyama. Система Akebono; размер NiBK 157,6×57×17,5 мм. OEM-кроссы не являются установленной цепочкой замен.", "src": ["https://nibk.jp/catalogue/cars/brake/1381/PN1521"], "d": "2026-12-02"}, {"n": "Моторчик печки TO SXV20/MCV20", "a": "87103-06021", "oem": "Toyota 87103-06021 заменяет 87103-06020", "an": "DEYE DY8457 (кандидат по каталогу производителя)", "ap": "Camry 1992–2001 по каталогу DEYE; Camry/Solara по дилеру Toyota", "note": "Направление вращения, крыльчатку и сторону руля проверить. В исходнике сторона руля не указана; прежнее упоминание правого руля было ошибочным.", "src": ["https://exhibitorsearch.messefrankfurt.com/images/original/document_downloads/10000007202401/375841/1721634559671_3055069073.pdf#page=245", "https://parts.capitoltoyota.com/oem-parts/toyota-hvac-blower-motor-assembly-8710306021"], "d": "2026-12-02"}, {"n": "Наконечник рулевой TO ACV30/35/40 L", "a": "45470-39215", "oem": "Toyota 45470-39215; 45470-09010 (связанный номер для той же модели и стороны по CHASE)", "an": "CHASE ES-3601 (кандидат из таблицы соответствующих деталей)", "ap": "Camry с 2002 года; левая сторона", "note": "ACV40 из исходника не подтверждён. ES-3601 требует дополнительной проверки прямого соответствия.", "src": ["https://www.chasesteeringparts.tw/Product/1120"], "d": "2026-12-02"}, {"n": "Наконечник рулевой TO GX90/GX100", "a": "45046-29285", "oem": "Toyota 45046-29285", "an": "JIKIU ET26511; SLOOP SLSE-0085; дополнительные кроссы SE-3511 / CET-92", "ap": "Mark II, Chaser, Cresta X90/X100; в частности GX90/GX100, JZX90/JZX100", "note": "Наружный, слева/справа по каталогам аналогов. Проверять конкретное исполнение.", "src": ["https://www.jikiu.jp/catalogue/524987", "https://www.sloopweb.com/product_detail.php?pdid=85", "https://www.king-autoparts.com/products-show.asp?seq=65595"], "d": "2026-12-02"}, {"n": "Наконечник рулевой TO AE101/SXV10/SXV20/25", "a": "45046-29255", "oem": "Toyota 45046-29255; 45046-09020 (кроссы MEYLE)", "an": "MEYLE 30-16 020 0097", "ap": "Camry V10/V20 по каталогу MEYLE", "note": "Наружный, передняя ось, слева/справа; M15×1,5 и M12×1,25; длина 83 мм. AE101 отдельно не подтверждён. PDF найден в поисковом индексе, полное открытие недоступно.", "src": ["https://www.meyle.com/fileadmin/user_upload/service/downloads/kataloge/Q4-2015/Kat_Li_TOYOTA_en_Data_b4144.pdf#page=178"], "d": "2026-12-02"}];

const RCF={q:''};
const rcNorm=v=>String(v).toUpperCase().replace(/[^0-9A-ZА-Я]/g,'');
const rcFlag=x=>/провер|не подтвержд|уточн|ошибк|кандидат/i.test(x.note);
const rcDom=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return u}};
const rcSrc=x=>x.src.map(u=>`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(rcDom(u))}</a>`).join('<br>');
const rcHit=q=>{q=rcNorm(q);if(!q)return RC;return RC.filter(x=>rcNorm(x.a+' '+x.oem+' '+x.an+' '+x.n).includes(q))};
const rcSplit=v=>String(v).split(';').map(t=>t.trim()).filter(Boolean);
function setRcq(v){RCF.q=v;build();const i=document.getElementById('rcq');if(i){i.focus();i.setSelectionRange(v.length,v.length)}}
function rcCard(i){const x=RC[i];openM(esc(x.n),'Карточка, как её увидит оптовик · данные проверены '+esc(x.d.split('-').reverse().join('.')),
 `<div class="kv"><span>Артикул из прайса</span><b class="mono">${esc(x.a)}</b></div>
 <h4 style="margin:10px 0 4px">Оригинал и OEM-кроссы</h4>${rcSplit(x.oem).map(t=>`<div class="kv"><span class="oem">${esc(t)}</span><span class="tag">оригинал / OEM</span></div>`).join('')}
 <h4 style="margin:10px 0 4px">Аналоги других брендов</h4>${rcSplit(x.an).map(t=>`<div class="kv"><span><b>${esc(t.split(' ')[0])}</b> <span class="oem">${esc(t.split(' ').slice(1).join(' '))}</span></span><span class="tag ok">аналог</span></div>`).join('')}
 <h4 style="margin:10px 0 4px">Применяемость</h4><p>${esc(x.ap)}</p>
 <h4 style="margin:10px 0 4px">Параметры и проверка</h4><p>${rcFlag(x)?'<span class="tag y">проверить</span> ':''}${esc(x.note)}</p>
 <h4 style="margin:10px 0 4px">Источники</h4><p>${rcSrc(x)}</p>`)}
SC.scat=()=>{const L=rcHit(RCF.q);const fl=RC.filter(rcFlag).length;return `<div class="shop">${shopHead()}<div style="padding:16px 18px">
 <h3 style="margin-bottom:6px">Как собирается каталог</h3>
 <p>По каждой позиции вашего прайса (артикул из 1С) система сама собирает данные из открытых каталогов производителей и аналогов: OEM-номера и кроссы, аналоги других брендов, применяемость (модели, кузова, годы), технические параметры, источник и дату проверки. Спорные места помечаются «проверить» — менеджер подтверждает их одной кнопкой. Так из ≈11 000 позиций собирается полный каталог с подбором аналогов, и он обновляется по расписанию.</p>
 <div class="rcsteps">${[['1','Артикул из 1С','номер и название из прайса'],['2','Поиск по источникам','каталоги производителей и аналогов'],['3','Сопоставление','OEM-номера и кроссы брендов'],['4','Проверка','флаги «проверить» → менеджер'],['5','Карточка на сайте','оригинал, аналоги, применяемость']].map(c=>`<div class="box" style="margin:0;padding:10px"><b>${c[0]} · ${c[1]}</b><p class="note" style="margin:4px 0 0">${c[2]}</p></div>`).join('')}</div>
 <div class="kv" style="flex-wrap:wrap;gap:4px"><span>Обработано тестовых позиций</span><b class="mono" style="white-space:normal">${RC.length} из ${RC.length} · с пометкой «проверить»: ${fl} · следующий шаг — весь прайс ≈11 000</b></div>
 <p class="note"><span class="tag y">реальные данные</span> по ${RC.length} тестовым позициям из вашего прайса, собраны 02.12.2026. Клик по строке — карточка товара для оптовика.</p>
 <input class="inp" id="rcq" aria-label="Поиск по артикулу" value="${esc(RCF.q)}" oninput="setRcq(this.value)" placeholder="артикул, OEM или номер аналога: 48190-60020, D-2270, TSB-MCV20R">
 ${tbl(['Наименование','Артикул','OEM и кроссы','Аналоги','Применяемость','Проверка','Источники'],L.map(x=>{const i=RC.indexOf(x);return `<tr style="cursor:pointer" onclick="if(event.target.tagName!=='A')rcCard(${i})"><td><b>${esc(x.n)}</b></td><td class="oem">${esc(x.a)}</td><td class="oem">${rcSplit(x.oem).map(esc).join('<br>')}</td><td>${rcSplit(x.an).map(esc).join('<br>')}</td><td>${esc(x.ap)}</td><td>${rcFlag(x)?'<span class="tag y">проверить</span> ':'<span class="tag ok">ок</span> '}${esc(x.note)}</td><td>${rcSrc(x)}</td></tr>`}))}
 ${L.length?'':'<p class="note">Ничего не найдено среди тестовых позиций.</p>'}
 </div></div>`};
SC.ssearch=()=>{const res=search(SITE.q).slice(0,12);return `<div class="shop">${shopHead()}<div style="padding:16px 18px"><h3 style="margin-bottom:8px">Поиск по номеру детали</h3><input class="inp" id="sq" aria-label="Номер детали" value="${esc(SITE.q)}" oninput="setSq(this.value)" placeholder="оригинальный номер или номер аналога">
 ${tbl(['Бренд','Номер','Наименование','Наличие','>Ваша цена',''],res.map(x=>{const s=st(x);return `<tr class="${x.orig?'hl':''}"><td><b>${esc(x.brand)}</b>${x.orig?' <span class="tag">оригинал</span>':''}</td><td class="oem">${esc(x.oem)}</td><td>${esc(x.name)}<br><span class="note">${esc(x.cars)}</span></td><td>${SITE.login?`<span class="tag ${s[1]}">${x.q-x.res>0?(x.q-x.res>10?'> 10':x.q-x.res)+' шт':'нет'}</span>`:'<span class="lock">есть</span>'}</td><td class="r mono">${SITE.login?tg(price(x,'opt1')):'<span class="lock">00 000 ₸</span>'}</td><td><button class="bt s y" onclick="sAdd('${x.id}')">В корзину</button></td></tr>`}))}
 <p class="note">Ввели один номер — показаны оригинал и все аналоги (кроссы через Laximo / базу кроссов) с наличием на складе и ценой вашей категории.</p>${(()=>{const R=SITE.q?rcHit(SITE.q):[];return R.length?`<h4 style="margin:14px 0 6px">Из собранного каталога (реальные данные, 02.12.2026)</h4>`+tbl(['Артикул','Наименование','Аналоги','Применяемость',''],R.map(x=>`<tr><td class="oem">${esc(x.a)}</td><td>${esc(x.n)}</td><td>${rcSplit(x.an).map(esc).join('<br>')}</td><td class="note">${esc(x.ap)}</td><td><button class="bt s o" onclick="rcCard(${RC.indexOf(x)})">Карточка</button></td></tr>`)):''})()}</div></div>`};
SC.spick=()=>{const L=P.filter(x=>x.cars.toLowerCase().includes(SITE.brand.toLowerCase())&&(x.cars.toLowerCase().includes(SITE.model.split(' ')[0].toLowerCase())||x.cars.includes('/')));return `<div class="shop">${shopHead()}<div style="padding:16px 18px"><div class="btns" style="margin-top:0"><select class="inp" style="width:auto" aria-label="Марка" onchange="setBrand(this.value)">${Object.keys(MODELS).map(b=>`<option ${b===SITE.brand?'selected':''}>${b}</option>`).join('')}</select><select class="inp" style="width:auto" aria-label="Модель" onchange="setModel(this.value)">${MODELS[SITE.brand].map(m=>`<option ${m===SITE.model?'selected':''}>${m}</option>`).join('')}</select></div>
 ${tbl(['Группа','Бренд','Номер','Наименование','>Цена',''],L.slice(0,14).map(x=>`<tr><td>${GRP[x.g]}</td><td>${esc(x.brand)}</td><td class="oem">${esc(x.oem)}</td><td>${esc(x.name)}</td><td class="r mono">${SITE.login?tg(price(x,'opt1')):'<span class="lock">00 000 ₸</span>'}</td><td><button class="bt s y" onclick="sAdd('${x.id}')">В корзину</button></td></tr>`))}<p class="note">Подбор по марке и модели. По VIN — через Laximo.Cat, если подключим этот путь.</p></div></div>`};
SC.scart=()=>`<div class="shop">${shopHead()}<div style="padding:16px 18px">${SITE.cart.length?tbl(['Позиция','>Кол.','>Сумма',''],SITE.cart.map((l,i)=>{const x=byId(l[0]);return `<tr><td>${esc(x.brand)} <span class="oem">${esc(x.oem)}</span> · ${esc(x.name)}</td><td class="r"><input class="inp sm" aria-label="Количество" value="${l[1]}" onchange="sQty(${i},this.value)"></td><td class="r mono">${tg(price(x,'opt1')*l[1])}</td><td><button class="bt s o" onclick="sRm(${i})">×</button></td></tr>`})):`<p class="note">${SITE.sent?`Заявка ${SITE.sent} отправлена — статус в «Мои заказы».`:'Корзина пустая — найдите деталь по номеру.'}</p>`}
 <div class="kv"><span><b>Итого</b></span><b class="mono">${tg(SITE.cart.reduce((a,l)=>a+price(byId(l[0]),'opt1')*l[1],0))}</b></div><div class="btns"><button class="bt y" onclick="sSend()">Отправить заявку</button><button class="bt o" onclick="go('ssearch')">К поиску</button></div><p class="note">Онлайн-оплаты нет — заявка уходит в портал менеджеру, дальше статусы и счёт в WhatsApp.</p></div><div class="g3" style="padding:0 18px 18px"><div><b>Доставка</b><p class="note">По Алматы — в день заказа до 17:00, по Казахстану — транспортной компанией, накладная в WhatsApp.</p></div><div><b>Оплата</b><p class="note">Безнал по счёту или Kaspi. Отсрочка — по лимиту вашей компании, долг виден в кабинете.</p></div><div><b>Менеджер</b><p class="note">Ваш менеджер — Руслан. Вопросы по заявке — в WhatsApp, ответ в течение 15 минут в рабочее время.</p></div></div></div>`;
SC.shist=()=>`<div class="shop">${shopHead()}<div style="padding:16px 18px">${SITE.login?tbl(['Заказ','Дата','>Сумма','Статус'],ORD.filter(o=>o.cl===WCL).map(o=>`<tr><td class="mono">${o.n}</td><td>${o.t}</td><td class="r mono">${tg(ordSum(o))}</td><td><span class="tag ${o.st===4?'ok':'b'}">${OST[o.st]}</span></td></tr>`))+`<div class="kv"><span>Ваш долг</span><b class="mono">${tg(clById(WCL).debt)}</b></div><div class="kv"><span>Лимит</span><span class="mono">${tg(clById(WCL).lim)}</span></div>`:'<p class="note">Войдите, чтобы увидеть свои заказы, статусы и долг.</p><div class="btns"><button class="bt y" onclick="siteLogin()">Войти</button></div>'}<p class="note">Статусы те же, что видит менеджер в портале: Новый → Собирается → Готов → Отгружен → Оплачен.</p></div><div class="g3" style="padding:0 18px 18px"><div><b>Доставка</b><p class="note">По Алматы — в день заказа до 17:00, по Казахстану — транспортной компанией, накладная в WhatsApp.</p></div><div><b>Оплата</b><p class="note">Безнал по счёту или Kaspi. Отсрочка — по лимиту вашей компании, долг виден в кабинете.</p></div><div><b>Менеджер</b><p class="note">Ваш менеджер — Руслан. Вопросы по заявке — в WhatsApp, ответ в течение 15 минут в рабочее время.</p></div></div></div>`;
SC.spromo=()=>`<div class="shop">${shopHead()}<div class="cards" style="padding:18px">${[['Акция','Фильтры Masuma −10%','до 15.12'],['Новинка','Колодки Sangsin на Tucson/Sportage','поступление 02.12'],['Новинка','Стойки CTR на Camry/Tucson/X-Trail','поступление 05.12'],['Распродажа','Залежалое: датчики кислорода','−15% на остаток']].map(c=>`<div><small>${c[0]}</small><b>${c[1]}</b><br>${c[2]}<div class="btns"><button class="bt s y" onclick="setSq('${c[1].includes('Masuma')?'MFC':c[1].includes('Sangsin')?'SP1401':c[1].includes('CTR')?'CLT':'89467'}');go('ssearch')">Смотреть</button></div></div>`).join('')}</div><p class="note" style="padding:0 18px 14px">Акции и новинки заводит менеджер в портале — они сразу появляются здесь и уходят рассылкой в WhatsApp.</p></div>`;

/* ---------- каркас ---------- */
function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${esc(k)}')"><div class="rav">${v.av}</div><div><b>${esc(k)}</b><span>${esc(v.n)} · ${esc(v.note)}</span></div></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option>${esc(k)}</option>`).join('')}
const allowed=k=>ROLES[role].s.indexOf(k)>=0;
function setMode(m){MODE=m;const f=SEC.find(s=>s.m===m&&s.sub.some(x=>allowed(x[0])));if(!f){toast('Этой роли раздел недоступен.');return}go(f.sub.find(x=>allowed(x[0]))[0])}
function enter(k){role=ROLES[k]?k:'Владелец';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');document.getElementById('rsel').value=role;if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;document.getElementById('rsel').value=role;if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`Роль <b>${esc(role)}</b>: ${esc(ROLES[role].note)}.`)}
function goSec(k){const S=SEC.find(x=>x.k===k);const f=S.sub.find(x=>allowed(x[0]));if(f)go(f[0])}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];
 const S=SEC.find(s=>s.k===SECOF[cur]);MODE=S.m;
 document.getElementById('mode').innerHTML=`<button class="${MODE==='portal'?'on':''}" onclick="setMode('portal')">Портал</button><button class="${MODE==='site'?'on':''}" onclick="setMode('site')">Сайт для оптовиков</button>`;
 const vis=SEC.filter(s=>s.m===MODE&&s.sub.some(x=>allowed(x[0])));
 document.getElementById('rail').innerHTML=vis.map((s,i)=>`<div class="ri ${s.k===SECOF[cur]?'on':''}" onclick="goSec('${s.k}')"><span>${String(i+1).padStart(2,'0')}</span>${s.n}</div>`).join('');
 document.getElementById('tabs').innerHTML=S.sub.filter(x=>allowed(x[0])).map(x=>`<a class="${x[0]===cur?'on':''}" onclick="go('${x[0]}')">${x[1]}</a>`).join('')+`<div class="me"><span>${esc(ROLES[role].n)} · ${esc(role)}</span><b>${ROLES[role].av}</b></div>`;
 document.getElementById('ttl').textContent=(MODE==='site'?'Сайт · ':'')+SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();
 try{history.replaceState(null,'','?s='+cur+location.search.replace(/^\?/,'&').replace(/&s=[^&]*/,''))}catch(e){}}
function go(k){if(!allowed(k)){toast('Этой роли раздел недоступен — так работают права. Переключите роль.');return}cur=k;build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(x){const t=document.getElementById('toast');t.innerHTML=x;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6000)}
const TOUR=[['dash','1 · Пульт владельца: продажи, маржа, долги, залежалое, менеджеры.'],['orders','2 · Заказы по статусам: кнопка — следующий статус и WhatsApp клиенту.'],['wa','3 · Шаблоны рассылки на каждый статус — вкл/выкл и текст.'],['calc','4 · Калькулятор: любой номер → оригинал и аналоги с ценой клиента.'],['mgr','5 · Контроль менеджеров: звонки, ответы, пропущенные.'],['trade','6 · Торговый: маршрут, визит, заказ с телефона.'],['still','7 · Залежалое > 30 дней — в деньгах и с действиями.'],['sync','8 · Обмен с 1С.'],['shome','9 · Сайт для оптовиков: без входа цен не видно.'],['ssearch','10 · В кабинете: номер → аналоги, наличие, своя цена → корзина → заявка в портал.']];
let ti=-1,tRun=false;function tour(){if(tRun){tRun=false;return}tRun=true;ti=-1;step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast('Сценарий закончен — всё кликается.');return}const [k,mm]=TOUR[ti];if(!allowed(k))switchRole('Владелец');if(k==='ssearch')SITE.login=true;cur=k;build();toast('<b>'+mm+'</b>');setTimeout(step,5200)}
function stopTour(){tRun=false}
renderRoles();
(function(){const s=new URLSearchParams(location.search).get('s');if(s&&SUBN[s]){cur=s;enter('Владелец')}})();
