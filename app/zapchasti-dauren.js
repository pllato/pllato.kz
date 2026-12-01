/* ЗапчастьОпт · склад и касса автозапчастей · демо для Даурена (данные вымышленные) */
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const fmt=n=>new Intl.NumberFormat('ru-RU').format(Math.round(n));
const tg=n=>fmt(n)+' ₸';
const bar=(w,y)=>`<div class="bar${y?' y':''}"><i style="width:${Math.max(2,Math.min(100,w))}%"></i></div>`;
const said=(q,a)=>`<div class="said"><b>ДАУРЕН, 01.12</b><i>«${q}»</i>${a?`<div class="sa">${a}</div>`:''}</div>`;
const tbl=(h,rows)=>`<div class="tw"><table class="t"><thead><tr>${h.map(x=>`<th${x[0]==='>'?' class="r"':''}>${x.replace(/^>/,'')}</th>`).join('')}</tr></thead><tbody>${rows.join('')||`<tr><td colspan="${h.length}" class="note">Пока пусто</td></tr>`}</tbody></table></div>`;
const kpi=a=>`<div class="kpi">${a.map(x=>`<div><small>${x[0]}</small><b>${x[1]}</b>${x[2]?`<i>${x[2]}</i>`:''}</div>`).join('')}</div>`;
const now=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646};

/* ---------- справочники ---------- */
const PT={T:'Тараз',A:'Алматы',S:'Шымкент'};
const CAT={
 brg:{n:'Подшипники',mk:20},kit:{n:'Ремкомплекты',mk:18},seal:{n:'Сальники и прокладки',mk:12},rad:{n:'Радиаторы',mk:20},
 heat:{n:'Печки и моторчики',mk:20},mnt:{n:'Подушки и опоры',mk:18},cv:{n:'Гранаты (ШРУС)',mk:20},lamp:{n:'Фары и фонари',mk:25},
 oil:{n:'Масла и жидкости',mk:12},flt:{n:'Фильтры',mk:15},pad:{n:'Тормозные колодки',mk:18},bulb:{n:'Лампы, мелочь',mk:10}
};
const CARS=['Toyota Camry 40','Toyota Camry 70','Toyota Corolla 120','Toyota Land Cruiser 200','Hyundai Accent','Hyundai Tucson','Kia Rio','Lada Priora','Lada Granta','Mitsubishi Pajero 4','Daewoo Nexia','VW Passat B5','Nissan X-Trail T31','универсальный'];
const RAW=[
 ['brg','SKF','6203-2RS','Подшипник 6203-2RS (17×40×12)',1400],['brg','NSK','6205DDU','Подшипник 6205DDU (25×52×15)',1900],['brg','FAG','30205-A','Подшипник роликовый 30205',3200],
 ['brg','NTN','6304LLU','Подшипник 6304LLU генератора',2100],['brg','Koyo','DAC3974W','Подшипник ступицы перед. 39×74×39',9800],['brg','SKF','VKBA 3525','Ступичный комплект задний',14600],
 ['brg','NSK','90363-40071','Подшипник ступицы (OEM Toyota)',12400],['brg','FAG','713 6191 60','Подшипник ступицы Passat B5',16800],['brg','Koyo','6202RS','Подшипник 6202RS',1100],
 ['kit','Gates','K015578XS','Ремкомплект ГРМ (ремень+ролики) 1ZZ',28400],['kit','INA','530 0236 10','Ремкомплект ГРМ 2.0 MPI Hyundai',31200],['kit','Lemforder','MR491123','Ремкомплект стабилизатора Pajero',7600],
 ['kit','Febi','04402','Ремкомплект суппорта переднего',3900],['kit','Elring','21421-2W100','Ремкомплект прокладок ДВС G4KE',24800],['kit','CTR','48815-33150','Ремкомплект втулок стабилизатора',4200],
 ['seal','Corteco','90311-38047','Сальник коленвала передний (Toyota)',1800],['seal','Elring','12251-2B000','Прокладка клапанной крышки',3600],['seal','Corteco','12011541','Сальник распредвала 35×48×7',900],
 ['seal','Victor Reinz','71-35345-00','Прокладка ГБЦ',7200],['seal','NOK','AE2865E','Сальник полуоси',1300],
 ['rad','Nissens','16400-28610','Радиатор охлаждения Camry 40 AT',58000],['rad','Nissens','25310-1R050','Радиатор охлаждения Accent',39000],['rad','Luzar','LRc 0127','Радиатор Priora с кондиц.',21800],
 ['rad','NRF','53628','Радиатор кондиционера X-Trail',36500],
 ['heat','Luzar','LRh 0127','Радиатор печки Priora',8400],['heat','Nissens','87016-33040','Радиатор печки Camry',22600],['heat','Bosch','0 130 115 517','Моторчик печки Nexia',18900],
 ['mnt','Lemforder','12361-0H120','Подушка двигателя правая Camry',19800],['mnt','CTR','21810-2E000','Опора двигателя передняя Tucson',14200],['mnt','Febi','14955','Подушка КПП Passat B5',7800],
 ['cv','GKN','304751','Граната наружная Camry 40',28600],['cv','GSP','823028','Граната внутренняя Accent',17400],['cv','Trialli','GO 0127','Граната наружная Priora',8900],
 ['lamp','Depo','212-11L9R','Фара правая Camry 40',64000],['lamp','Depo','221-1928L','Фонарь задний левый Accent',21500],['lamp','TYC','20-6532','Фара левая Rio',38900],
 ['oil','Mobil','Super 3000 5W-40 4л','Масло моторное синтетика 4 л',16400],['oil','Shell','Helix HX7 10W-40 4л','Масло моторное п/синт 4 л',12900],['oil','Castrol','EDGE 5W-30 1л','Масло моторное 1 л',5600],
 ['oil','Total','Dexron III 1л','Масло трансмиссионное ATF 1 л',3400],['oil','Felix','Антифриз G12 5кг','Антифриз красный 5 кг',4900],['oil','ZIC','X7 5W-30 4л','Масло моторное 4 л',13800],
 ['flt','Mann','W 712/75','Фильтр масляный',2100],['flt','Bosch','F 026 400 162','Фильтр воздушный',3800],['flt','Mann','CU 2442','Фильтр салона',2600],['flt','Toyota','90915-YZZE1','Фильтр масляный (OEM)',3200],
 ['flt','Filtron','PP 836/3','Фильтр топливный',2400],['flt','Bosch','0 451 103 336','Фильтр масляный',1900],
 ['pad','Brembo','P 83 117','Колодки передние Camry 40',18400],['pad','TRW','GDB3420','Колодки передние Accent',9800],['pad','Nisshinbo','NP1005','Колодки передние Land Cruiser 200',27600],
 ['pad','Sangsin','SP1401','Колодки передние Rio',8200],['pad','ATE','13.0460-2756.2','Колодки задние Passat B5',9200],
 ['bulb','Philips','H4 12V 60/55W','Лампа H4',1200],['bulb','Osram','W5W','Лампа габарит W5W (10 шт)',900],['bulb','Philips','H7 Vision','Лампа H7',1500],['bulb','Bosch','Свеча FR7DC+','Свеча зажигания',1100],
 ['bulb','NGK','BKR6E-11','Свеча зажигания',1300],['bulb','Hella','Предохранитель 15A','Предохранитель (10 шт)',400],['bulb','Bosch','AR21 щётка 530мм','Щётка стеклоочистителя',2900]
];
const RACKS=['A','B','C','D','E','F'];
const CMAP=[['Camry','Toyota Camry 40','Toyota Camry 70'],['Land Cruiser','Toyota Land Cruiser 200','Toyota Land Cruiser 200'],['Accent','Hyundai Accent','Kia Rio'],['Tucson','Hyundai Tucson','Kia Sportage'],['G4KE','Hyundai Tucson','Kia Sportage'],['Hyundai','Hyundai Accent','Hyundai Tucson'],['Rio','Kia Rio','Hyundai Accent'],['Priora','Lada Priora','Lada Granta'],['Pajero','Mitsubishi Pajero 4','Mitsubishi L200'],['Nexia','Daewoo Nexia','Chevrolet Cobalt'],['Passat','VW Passat B5','Audi A4 B5'],['X-Trail','Nissan X-Trail T31','Nissan Qashqai'],['1ZZ','Toyota Corolla 120','Toyota Camry 40'],['Toyota','Toyota Camry 40','Toyota Corolla 120']];
function carsFor(n,brand,i){const t=n+' '+brand;const m=CMAP.find(c=>t.includes(c[0]));if(m)return [m[1],m[2]];return ['универсальный','Toyota · Hyundai · Lada']}
const P=RAW.map((r,i)=>{const id='Z'+String(1001+i);const rk=RACKS[i%6];const sh=1+Math.floor(rnd()*5);const q={T:Math.floor(rnd()*14),A:Math.floor(rnd()*6),S:Math.floor(rnd()*4)};if(i%9===4)q.T=0;if(i%11===3)q.T=1;
 return {id,cat:r[0],brand:r[1],art:r[2],name:r[3],buy:r[4],place:rk+'-'+sh+'-'+String(1+Math.floor(rnd()*12)).padStart(2,'0'),q,min:r[0]==='oil'||r[0]==='flt'||r[0]==='bulb'?6:2,
  cars:carsFor(r[3],r[1],i),bc:'48'+String(60000000000+i*7919).slice(0,11),own:null,hist:[['28.11','Инвентаризация','+'+(q.T||0)+' Тараз']]}});
P.push({id:'Z2001',cat:'kit',brand:'без номера',art:'—',name:'Ремкомплект клапанной крышки Pajero (вскрыт)',buy:6800,place:'F-2-04',q:{T:1,A:0,S:0},min:0,cars:['Mitsubishi Pajero 4','—'],bc:'—',own:null,noNum:true,hist:[['28.11','Инвентаризация','товар без номера · фото']]});
const mk=x=>x.own!=null?x.own:CAT[x.cat].mk;
const retail=x=>Math.ceil(x.buy*(1+mk(x)/100)/10)*10;
const qtyAll=x=>x.q.T+x.q.A+x.q.S;
const stat=(x,pt)=>{const q=pt?x.q[pt]:qtyAll(x);return q<=0?['нет','bad']:q<=x.min?['заканчивается','y']:['есть','ok']};
const byId=id=>P.find(x=>x.id===id);
const money=(pt,ret)=>P.reduce((s,x)=>s+(pt?x.q[pt]:qtyAll(x))*(ret?retail(x):x.buy),0);
const TOTAL_SKU=9480;

/* ---------- журнал и продажи ---------- */
let LOG=[['10:42','Арайлым','Продажа','чек №1184 · 3 поз. · 24 860 ₸'],['10:05','Нурлан','Приход','Накл. ТД «Автодеталь» № 552 · 18 поз.'],['09:31','Арайлым','Продажа','чек №1183 · Kaspi · 18 400 ₸'],['09:10','Даурен','Наценка','Масла: 12% → 13%']];
const SELLER={T:'Арайлым',A:'Ерболат',S:'Мадина'};
let SALES=[
 {n:1179,pt:'T',who:'Арайлым',t:'16:20',pay:'Наличные',lines:[['Z1016',2],['Z1043',1]]},{n:1180,pt:'A',who:'Ерболат',t:'17:02',pay:'Kaspi',lines:[['Z1037',2]]},
 {n:1181,pt:'T',who:'Нурлан',t:'08:55',pay:'Kaspi',lines:[['Z1050',1],['Z1056',2]]},{n:1182,pt:'S',who:'Мадина',t:'09:20',pay:'Карта',lines:[['Z1031',1]]},
 {n:1183,pt:'T',who:'Арайлым',t:'09:31',pay:'Kaspi',lines:[['Z1050',1]]},{n:1184,pt:'T',who:'Арайлым',t:'10:42',pay:'Наличные',lines:[['Z1001',4],['Z1044',2],['Z1017',2]]}
];
const saleSum=s=>s.lines.reduce((a,l)=>a+retail(byId(l[0]))*l[1],0);
const saleMargin=s=>s.lines.reduce((a,l)=>{const x=byId(l[0]);return a+(retail(x)-x.buy)*l[1]},0);
function toLog(a,b){LOG.unshift([now(),ROLES[role].n,a,b])}

/* ---------- инвентаризация ---------- */
const PEOPLE=['Арайлым','Нурлан','Ерболат','Сын Даурена','Новый продавец'];
let INV={assign:{A:'Арайлым',B:'Нурлан',C:'Ерболат',D:'Сын Даурена',E:'Новый продавец',F:'Нурлан'},prog:{A:100,B:72,C:55,D:38,E:20,F:0},lines:[],rack:'C',started:true,closed:false,sales:true};
INV.lines=[['C-3-04','6304LLU','NTN',4,'Ерболат','09:12'],['C-3-05','30205-A','FAG',6,'Ерболат','09:14'],['C-4-01','K015578XS','Gates',2,'Ерболат','09:20'],['B-2-07','90311-38047','Corteco',11,'Нурлан','09:22']];
const counted=()=>8240+INV.lines.length;
function setAssign(r,p){INV.assign[r]=p;build();toast(`Стеллаж <b>${r}</b> закреплён за <b>${esc(p)}</b>. У него на телефоне — только эти полки.`)}
function setRack(r){INV.rack=r;build()}
let SC_I=0;
function invScan(){const pool=P.filter(x=>x.place[0]===INV.rack&&!x.noNum);const x=pool[SC_I++%pool.length];const q=x.q.T||1;INV.lines.unshift([x.place,x.art,x.brand,q,INV.assign[INV.rack],now()]);INV.prog[INV.rack]=Math.min(100,INV.prog[INV.rack]+4);build();toast(`Пик! <b>${esc(x.art)}</b> · ${esc(x.brand)} · ${esc(x.name)} — посчитано <b>${q} шт</b> на ${x.place}.`)}
function invManual(){const v=(document.getElementById('invnum')||{}).value||'';const x=P.find(y=>y.art.toLowerCase().replace(/\s/g,'')===v.toLowerCase().replace(/\s/g,''));if(!v){toast('Введите номер с коробки, например 6205DDU.');return}if(!x){toast(`Номера <b>${esc(v)}</b> нет в базе — нажмите «Товар без номера», заведём новую карточку.`);return}INV.lines.unshift([x.place,x.art,x.brand,1,INV.assign[INV.rack],now()]);build();toast(`Найден по номеру: <b>${esc(x.name)}</b>. Укажите количество — по умолчанию 1.`)}
function invNoNum(){openM('Товар без номера','на коробке нет штрихкода и номера',`<div class="fld"><span>Фото</span><button class="bt s o" onclick="toast('Фото сделано камерой телефона и прикреплено к карточке.')">Сфотографировать</button></div>
 <div class="fld"><span>Название</span><input class="inp" id="nn_n" value="Сальник клапанов (из вскрытого ремкомплекта)"></div><div class="fld"><span>Машина</span><input class="inp" id="nn_c" value="Mitsubishi Pajero 4"></div>
 <div class="fld"><span>Кол-во</span><input class="inp sm" id="nn_q" value="8"></div><div class="fld"><span>Место</span><input class="inp sm" value="${INV.rack}-2-11"></div>
 <div class="btns"><button class="bt y" onclick="saveNoNum()">Сохранить и напечатать свой штрихкод</button></div>`)}
function saveNoNum(){const n=document.getElementById('nn_n').value||'Товар без номера',c=document.getElementById('nn_c').value||'—',q=parseInt(document.getElementById('nn_q').value)||1;
 const id='Z'+(2001+P.filter(x=>x.noNum).length);P.push({id,cat:'seal',brand:'без номера',art:'—',name:n,buy:400,place:INV.rack+'-2-11',q:{T:q,A:0,S:0},min:0,cars:[c,'—'],bc:'ЗО-'+id,own:null,noNum:true,hist:[['01.12','Инвентаризация','без номера · фото · +'+q]]});
 INV.lines.unshift([INV.rack+'-2-11','без номера',n.slice(0,22),q,INV.assign[INV.rack],now()]);closeM();build();toast(`Заведено: <b>${esc(n)}</b>, ${q} шт. Принтер печатает свой штрихкод <b>ЗО-${id}</b> — дальше товар пикается как обычный.`)}
function invClose(){if(INV.closed){toast('Инвентаризация уже закрыта.');return}const left=RACKS.filter(r=>INV.prog[r]<100);if(left.length){RACKS.forEach(r=>INV.prog[r]=100)}INV.closed=true;toLog('Инвентаризация','закрыта · '+fmt(TOTAL_SKU)+' позиций');build();toast(`Инвентаризация закрыта: заведено <b>${fmt(TOTAL_SKU)}</b> позиций на <b>${tg(money('T'))}</b> по закупу. С этой минуты продажи списываются автоматически.`)}

/* ---------- касса ---------- */
let CART=[],Q='',CARF='',PT_SALE='T',LASTCHK=null;
function setQ(v){Q=v;build();const i=document.getElementById('kq');if(i){i.focus();i.setSelectionRange(v.length,v.length)}}
function setCar(v){CARF=v;build()}
function findP(){const q=Q.toLowerCase().replace(/[\s-]/g,'');return P.filter(x=>(!q||(x.art+x.name+x.brand).toLowerCase().replace(/[\s-]/g,'').includes(q))&&(!CARF||x.cars.includes(CARF))).slice(0,9)}
function addCart(id){const x=byId(id);if(x.q[PT_SALE]<=0){toast(`<b>${esc(x.art)}</b> в ${PT[PT_SALE]} нет. ${x.q.A?'В Алматы есть '+x.q.A+' шт — можно сделать перемещение.':'Добавьте в заказ поставщику.'}`);return}const c=CART.find(l=>l[0]===id);const inCart=c?c[1]:0;if(inCart>=x.q[PT_SALE]){toast('Больше нет на полке: остаток '+x.q[PT_SALE]+' шт.');return}if(c)c[1]++;else CART.push([id,1]);build()}
function scanCash(){const x=P.filter(y=>y.q[PT_SALE]>0&&!y.noNum)[Math.floor(rnd()*30)];addCart(x.id);toast(`Пик сканера: <b>${esc(x.art)}</b> ${esc(x.name)} — в чеке.`)}
function rmCart(i){CART.splice(i,1);build()}
function pay(m){if(!CART.length){toast('Чек пустой — найдите товар по номеру, названию или машине.');return}const s={n:1185+SALES.length-6,pt:PT_SALE,who:ROLES[role].n==='Даурен'?SELLER[PT_SALE]:ROLES[role].n,t:now(),pay:m,lines:CART.map(l=>l.slice())};
 s.lines.forEach(l=>{const x=byId(l[0]);x.q[PT_SALE]-=l[1];x.hist.unshift(['01.12','Продажа','−'+l[1]+' '+PT[PT_SALE]+' · чек №'+s.n])});SALES.push(s);LASTCHK=s;CART=[];toLog('Продажа','чек №'+s.n+' · '+m+' · '+tg(saleSum(s)));build();
 toast(`Чек <b>№${s.n}</b> пробит (${m}) на <b>${tg(saleSum(s))}</b>. Товар списан с полки ${PT[s.pt]}, маржа ${tg(saleMargin(s))} — видна только владельцу.`)}
function retLine(si,li){const s=SALES.find(x=>x.n===si);if(!s)return;const l=s.lines[li];if(!l||l[2]){toast('Эта позиция уже возвращена.');return}const x=byId(l[0]);x.q[s.pt]+=l[1];l[2]=1;x.hist.unshift(['01.12','Возврат','+'+l[1]+' '+PT[s.pt]+' · чек №'+s.n]);toLog('Возврат','чек №'+s.n+' · '+x.art);build();toast(`Возврат по чеку №${s.n}: <b>${esc(x.art)}</b> ${l[1]} шт вернулись на полку ${x.place}. Деньги — ${s.pay==='Kaspi'?'возвратом Kaspi':'из кассы'}.`)}

/* ---------- приход ---------- */
let INC={sup:'ТД «Автодеталь» (Алматы)',doc:'552',lines:[['Z1002',10,1900],['Z1011',4,24800],['Z1031',2,28600],['Z1037',12,16400]],posted:false,lbl:false};
function incScan(){const x=P[Math.floor(rnd()*P.length)];if(x.noNum)return incScan();const l=INC.lines.find(y=>y[0]===x.id);if(l)l[1]++;else INC.lines.push([x.id,1,x.buy]);build();toast(`Пик: <b>${esc(x.art)}</b> — в приходе. Розница посчитается от закупа по наценке «${CAT[x.cat].n}» ${mk(x)}%.`)}
function incBuy(i,v){INC.lines[i][2]=Math.max(0,parseInt(String(v).replace(/\s/g,''))||0);build()}
function incQty(i,v){INC.lines[i][1]=Math.max(0,parseInt(v)||0);build()}
function incPost(){if(INC.posted){toast('Приход уже проведён.');return}let chg=0;INC.lines.forEach(l=>{const x=byId(l[0]);if(x.buy!==l[2])chg++;x.buy=l[2];x.q.T+=l[1];x.hist.unshift(['01.12','Приход','+'+l[1]+' Тараз · закуп '+tg(l[2])])});INC.posted=true;toLog('Приход','накл. №'+INC.doc+' · '+INC.lines.length+' поз.');build();
 toast(`Приход проведён: ${INC.lines.length} позиций на полки Тараза. ${chg?`<b>${chg}</b> закупочных цен изменились — розница пересчитана автоматически.`:'Розница пересчитана по наценке.'}`)}
function incLabels(){INC.lbl=true;build();toast('На принтер этикеток ушло '+INC.lines.reduce((a,l)=>a+l[1],0)+' наклеек: номер, название, место, розничная цена.')}

/* ---------- наценка ---------- */
function setMk(c,v){CAT[c].mk=Math.max(0,Math.min(200,parseInt(v)||0));toLog('Наценка',CAT[c].n+' → '+CAT[c].mk+'%');build();toast(`«${CAT[c].n}»: наценка <b>${CAT[c].mk}%</b>. Розница пересчитана у ${P.filter(x=>x.cat===c&&x.own==null).length} позиций в демо (у вас — у всей группы).`)}
function setOwn(id,v){const x=byId(id);x.own=v===''?null:Math.max(0,parseInt(v)||0);build();toast(x.own==null?`${esc(x.art)}: вернулась наценка группы.`:`${esc(x.art)}: своя наценка <b>${x.own}%</b> — исключение из правила группы.`)}
let MKC='brg';function setMkc(c){MKC=c;build()}

/* ---------- перемещения ---------- */
let MOV=[{n:'ПМ-031',from:'T',to:'A',lines:[['Z1037',4],['Z1043',6]],st:2},{n:'ПМ-032',from:'A',to:'T',lines:[['Z1030',1]],st:1}];
const MST=['Создано','Собрано','В пути','Принято'];
function newMove(){MOV.unshift({n:'ПМ-0'+(33+MOV.length-2),from:'T',to:'S',lines:[['Z1001',5],['Z1050',2]],st:0});build();toast('Создано перемещение Тараз → Шымкент: 2 позиции. Кладовщик соберёт по списку.')}
function mvNext(i){const m=MOV[i];if(m.st>=3){toast('Перемещение уже принято.');return}m.st++;if(m.st===1)m.lines.forEach(l=>{byId(l[0]).q[m.from]-=Math.min(l[1],byId(l[0]).q[m.from])});if(m.st===3)m.lines.forEach(l=>{byId(l[0]).q[m.to]+=l[1]});toLog('Перемещение',m.n+' · '+MST[m.st]);build();toast(`${m.n}: <b>${MST[m.st]}</b>. ${m.st===1?'Списано с '+PT[m.from]+'.':m.st===3?'Оприходовано в '+PT[m.to]+'.':'Водитель в пути.'}`)}

/* ---------- недостачи ---------- */
let SHORT={shelf:'B-2',rows:null,posted:false,hist:[['24.11','A-4','Нурлан',-2,-3800],['17.11','D-1','Арайлым',0,0]]};
function shortRows(){if(!SHORT.rows)SHORT.rows=P.filter(x=>x.place.startsWith(SHORT.shelf)||x.place[0]==='B').slice(0,6).map((x,i)=>({id:x.id,exp:x.q.T,fact:i===1?Math.max(0,x.q.T-2):i===4?Math.max(0,x.q.T-1):x.q.T}));return SHORT.rows}
function setFact(i,v){shortRows()[i].fact=Math.max(0,parseInt(v)||0);build()}
function shortPost(){if(SHORT.posted){toast('Пересчёт уже проведён.');return}const r=shortRows();let d=0,m=0;r.forEach(x=>{const p=byId(x.id);const k=x.fact-x.exp;d+=k;m+=k*p.buy;p.q.T=x.fact});SHORT.hist.unshift(['01.12',SHORT.shelf,'Нурлан',d,m]);SHORT.posted=true;toLog('Пересчёт полки',SHORT.shelf+' · '+d+' шт · '+tg(m));build();toast(`Полка ${SHORT.shelf} пересчитана: расхождение <b>${d} шт на ${tg(m)}</b>. Остатки выровнены, владелец получил уведомление.`)}

/* ---------- ремкомплекты ---------- */
let KIT={id:'Z1010',parts:[['Ремень ГРМ',true],['Ролик натяжной',true],['Ролик обводной',true],['Сальник коленвала',true],['Сальник распредвала',true]],split:false};
function takePart(i){const p=KIT.parts[i];if(!p[1]){toast('Эта деталь уже вынута из комплекта.');return}p[1]=false;KIT.split=true;toLog('Разукомплектация','ГРМ 1ZZ · вынут: '+p[0]);build();toast(`Из комплекта вынут «${p[0]}» — продаётся поштучно. Комплект теперь <b>«неполный»</b>, цена комплекта снижена, в кассе он с пометкой.`)}

/* ---------- права ---------- */
let STAFF=[['Арайлым','Продавец','Тараз',true],['Нурлан','Кладовщик','Тараз',true],['Ерболат','Продавец','Алматы',true],['Мадина','Продавец','Шымкент',true],['Новый продавец','Продавец','Тараз',true]];
function toggleStaff(i){STAFF[i][3]=!STAFF[i][3];build();toast(STAFF[i][3]?`${STAFF[i][0]}: доступ включён.`:`${STAFF[i][0]}: доступ отключён мгновенно — его продажи и пересчёты остаются в истории.`)}

/* ---------- разделы ---------- */
const SEC=[
 {k:'own',n:'Владельцу',sub:[['dash','Пульт владельца'],['phone','С телефона'],['short','Недостачи']]},
 {k:'inv',n:'Инвентаризация',sub:[['invplan','Инвентаризация с нуля'],['invmob','Экран счётчика'],['invres','Итог инвентаризации']]},
 {k:'kas',n:'Касса',sub:[['kassa','Касса'],['ret','Возврат'],['sales','Продажи сегодня']]},
 {k:'sk',n:'Склад',sub:[['stock','Остатки'],['item','Карточка товара'],['inc','Приход'],['move','Перемещения'],['kits','Ремкомплекты']]},
 {k:'pr',n:'Цены',sub:[['markup','Наценка по группам']]},
 {k:'sys',n:'О системе',sub:[['rights','Сотрудники и права'],['cost','Стоимость']]}
];
const SECOF={},SUBN={},ALL=[];SEC.forEach(s=>s.sub.forEach(x=>{SECOF[x[0]]=s.k;SUBN[x[0]]=x[1];ALL.push(x[0])}));
const ROLES={
 'Владелец':{av:'ДА',n:'Даурен',note:'всё: деньги в складе, маржа, продажи по точкам, недостачи — и с телефона',s:ALL.slice()},
 'Продавец':{av:'АР',n:'Арайлым',note:'касса, поиск по номеру и машине, возврат, остатки; без закупочных цен',s:['kassa','ret','sales','stock','item','kits','invmob','move']},
 'Кладовщик':{av:'НУ',n:'Нурлан',note:'инвентаризация с телефона, приход, перемещения, ремкомплекты',s:['invmob','invplan','invres','inc','stock','item','move','kits','short']}
};
let role='Владелец',cur='dash',ITEM='Z1005';
const SC={};
const isOwn=()=>role==='Владелец';
const lowList=()=>P.filter(x=>x.q.T<=x.min);

SC.dash=()=>{const today=SALES.filter(s=>s.t<'24'&&s.n>=1181);const sum=today.reduce((a,s)=>a+saleSum(s),0),mar=today.reduce((a,s)=>a+saleMargin(s),0);
 const byPt=Object.keys(PT).map(k=>{const a=today.filter(s=>s.pt===k);return `<tr><td><b>${PT[k]}</b></td><td class="r">${a.length}</td><td class="r mono">${tg(a.reduce((x,s)=>x+saleSum(s),0))}</td><td class="r mono">${tg(a.reduce((x,s)=>x+saleMargin(s),0))}</td><td class="r mono">${tg(money(k))}</td></tr>`});
 return said('Я не могу понять, сколько товаров есть, сколько нет. Я бы хотел всё с телефона смотреть.','Пульт владельца: деньги в складе, продажи и маржа по точкам, что заканчивается и где недостачи — в одном экране.')+
 kpi([['Деньги в складе',(money()/1e6).toFixed(1).replace('.',',')+' млн','по закупу · 3 точки'],['В рознице',(money(null,1)/1e6).toFixed(1).replace('.',',')+' млн','по вашей наценке'],['Продажи сегодня',tg(sum),today.length+' чеков'],['Маржа сегодня',tg(mar),Math.round(mar/Math.max(1,sum)*100)+'%'],['Заканчивается',lowList().length,'в Таразе'],['Недостачи за месяц',tg(Math.abs(SHORT.hist.reduce((a,h)=>a+h[4],0))),SHORT.hist.length+' пересчёта']])+
 `<div class="g21"><div class="box"><h3>Точки сегодня</h3>${tbl(['Точка','>Чеков','>Выручка','>Маржа','>Склад по закупу'],byPt)}<div class="btns"><button class="bt s" onclick="go('sales')">Все чеки</button><button class="bt s o" onclick="go('phone')">Как это выглядит на телефоне</button></div></div>
 <div class="box"><h3>Заканчивается в Таразе <small>${lowList().length} поз.</small></h3>${lowList().slice(0,7).map(x=>`<div class="kv"><span><b class="mono">${esc(x.art)}</b> ${esc(x.name)}</span><span class="tag ${stat(x,'T')[1]}">${x.q.T} шт</span></div>`).join('')}<div class="btns"><button class="bt s y" onclick="go('stock')">Все остатки</button></div></div></div>
 <div class="g2"><div class="box"><h3>Запуск <small>с чистого листа</small></h3>${['Портал готов','Инвентаризация',`Работа в учёте`].map((s,i)=>`<div class="kv"><span>${i+1}. ${s}</span><span class="tag ${i===0||INV.closed?'ok':i===1?'y':''}">${i===0?'сделано':i===1?(INV.closed?'закрыта':'идёт · '+Math.round(RACKS.reduce((a,r)=>a+INV.prog[r],0)/6)+'%'):(INV.closed?'идёт':'после пересчёта')}</span></div>`).join('')}<div class="btns"><button class="bt s" onclick="go('invplan')">Инвентаризация</button></div></div>
 <div class="box"><h3>Последние действия</h3>${LOG.slice(0,6).map(l=>`<div class="kv"><span><span class="mono note">${l[0]}</span> ${esc(l[1])} · ${esc(l[2])}</span><span class="note">${esc(l[3])}</span></div>`).join('')}</div></div>`};

SC.phone=()=>{const today=SALES.filter(s=>s.n>=1181);const sum=today.reduce((a,s)=>a+saleSum(s),0);
 return said('Я сейчас в Алмате, отправляю товар — а они записывают в книжку.','Телефон владельца: не нужна программа — ссылка сохраняется на экран, приходят уведомления.')+
 `<div class="g2"><div class="phone"><div class="ph">09:41 · ЗапчастьОпт</div><div class="task"><b>${tg(sum)}</b>выручка сегодня · ${today.length} чеков · 3 точки</div>
 ${Object.keys(PT).map(k=>`<button class="big" onclick="go('sales')">${PT[k]}<small>${today.filter(s=>s.pt===k).length} чеков · ${tg(today.filter(s=>s.pt===k).reduce((a,s)=>a+saleSum(s),0))}</small></button>`).join('')}
 <button class="big y" onclick="go('stock')">Заканчивается: ${lowList().length}<small>нажмите — список для заказа</small></button><button class="big" onclick="go('short')">Недостачи<small>последний пересчёт ${SHORT.hist[0][0]} · ${tg(SHORT.hist[0][4])}</small></button></div>
 <div class="box"><h3>Уведомления владельцу</h3>${[['Продажа','Чек №1184 · 24 860 ₸ · Арайлым'],['Заканчивается','Масло Mobil 5W-40 — осталось 2 шт'],['Возврат','Ерболат оформил возврат — нужна причина'],['Пересчёт','Полка A-4: −2 шт на 3 800 ₸'],['Касса закрыта','Шымкент: смена 196 400 ₸']].map(x=>`<div class="kv"><span><b>${x[0]}</b></span><span class="note">${x[1]}</span></div>`).join('')}<p class="note">Какие уведомления присылать — настраиваете сами: всё подряд или только недостачи и крупные чеки.</p></div></div>`};

SC.short=()=>{const r=shortRows();const diff=r.reduce((a,x)=>a+(x.fact-x.exp)*byId(x.id).buy,0);
 return said('Если учёта нет, то воровство есть — вы же не знаете, три фильтра там или пять.','Выборочный пересчёт полки в любой день без остановки продаж: расхождения сразу в деньгах и видно, кто считал.')+
 `<div class="g21"><div class="box"><h3>Пересчёт полки ${SHORT.shelf} <small>считает Нурлан · ${SHORT.posted?'проведён':'идёт'}</small></h3>${tbl(['Товар','>По учёту','>Факт','>Разница'],r.map((x,i)=>{const p=byId(x.id);const d=x.fact-x.exp;return `<tr class="${d?'hl':''}"><td><b class="mono">${esc(p.art)}</b> ${esc(p.name)}<br><small class="note">${p.place}</small></td><td class="r">${x.exp}</td><td class="r"><input class="inp sm" aria-label="Факт" value="${x.fact}" onchange="setFact(${i},this.value)" ${SHORT.posted?'disabled':''}></td><td class="r mono">${d?d+' · '+tg(d*p.buy):'—'}</td></tr>`}))}
 <div class="btns"><button class="bt y" onclick="shortPost()">Провести пересчёт</button></div><p class="note">Расхождение сейчас: <b>${tg(diff)}</b> по закупу.</p></div>
 <div class="box"><h3>История пересчётов</h3>${tbl(['Дата','Полка','Считал','>Шт','>Сумма'],SHORT.hist.map(h=>`<tr><td>${h[0]}</td><td class="mono">${h[1]}</td><td>${h[2]}</td><td class="r">${h[3]}</td><td class="r mono">${tg(h[4])}</td></tr>`))}<p class="note">Совет: раз в неделю 2–3 случайные полки. Продавцы знают, что пересчёт может быть в любой день.</p></div></div>`};

SC.invplan=()=>{const avg=Math.round(RACKS.reduce((a,r)=>a+INV.prog[r],0)/6);
 return said('Сейчас всё надо полностью пересчитать. Магазин большой: двадцать семь метров в длину, тринадцать в ширину.','Инвентаризация с нуля: зал разбит на стеллажи A–F, у каждого счётчика свой участок и свой логин. Все считают одновременно со своих телефонов.')+
 kpi([['Прогресс',avg+'%','по всем стеллажам'],['Заведено',fmt(counted()),'позиций из ≈ '+fmt(TOTAL_SKU)],['Счётчиков',new Set(Object.values(INV.assign)).size,'одновременно'],['Без номера',P.filter(x=>x.noNum).length,'с фото и своим штрихкодом'],['Продажи',INV.sales?'не стоят':'остановлены','пересчитанное списывается'],['План','2 дня','сб–вс, 5 человек']])+
 `<div class="box"><h3>План зала 27 × 13 м <small>нажмите стеллаж — назначить счётчика</small></h3><div class="rack">${RACKS.map(r=>`<div class="rk ${INV.rack===r?'on':''}" onclick="setRack('${r}')"><b>${r}</b><div class="note">${esc(INV.assign[r])}</div>${bar(INV.prog[r],INV.prog[r]<100)}<div class="shelf">${[0,1,2,3,4].map(i=>`<i class="${INV.prog[r]>=(i+1)*20?'d':INV.prog[r]>i*20?'p':''}"></i>`).join('')}</div><small class="note">${INV.prog[r]}%</small></div>`).join('')}</div>
 <div class="fld" style="margin-top:12px"><span>Стеллаж ${INV.rack} считает</span><select class="inp" aria-label="Счётчик" onchange="setAssign('${INV.rack}',this.value)">${PEOPLE.map(p=>`<option ${INV.assign[INV.rack]===p?'selected':''}>${esc(p)}</option>`).join('')}</select></div>
 <div class="btns"><button class="bt" onclick="go('invmob')">Открыть экран счётчика</button><button class="bt y" onclick="invClose()">Закрыть инвентаризацию</button><button class="bt o" onclick="INV.sales=!INV.sales;build();toast(INV.sales?'Продажи идут: проданное до пересчёта полки не учитывается, после — списывается.':'Продажи остановлены на время пересчёта.')">Режим: ${INV.sales?'продажи идут':'продажи стоят'}</button></div></div>
 <div class="box"><h3>Как провести</h3><div class="kv"><span>1. Выходные или 2 дня, 3–5 человек — каждому стеллаж и логин</span></div><div class="kv"><span>2. Пикаете заводской штрихкод или вводите номер с коробки, ставите количество</span></div><div class="kv"><span>3. Товар без номера — фото, название, машина; принтер печатает свой штрихкод</span></div><div class="kv"><span>4. Закрываете — с этой минуты каждая продажа списывается сама</span></div></div>`};

SC.invmob=()=>`<div class="g2"><div class="phone"><div class="ph">Счётчик · ${esc(INV.assign[INV.rack])} · стеллаж ${INV.rack}</div>
 <div class="task"><b>Стеллаж ${INV.rack} · ${INV.prog[INV.rack]}%</b>полки ${INV.rack}-1 … ${INV.rack}-5</div>
 <button class="huge" onclick="invScan()">Пикнуть штрихкод<small>сканер или камера телефона</small></button>
 <input class="inp" id="invnum" aria-label="Номер с коробки" placeholder="или номер с коробки: 6205DDU" style="margin-bottom:6px"><button class="big" onclick="invManual()">Найти по номеру<small>OEM или артикул производителя</small></button>
 <button class="big" onclick="invNoNum()">Товар без номера<small>фото + название + машина</small></button>
 <div class="note">Стеллаж: ${RACKS.map(r=>`<button class="bt s ${r===INV.rack?'y':'o'}" onclick="setRack('${r}')">${r}</button>`).join(' ')}</div></div>
 <div class="box"><h3>Посчитано на стеллаже ${INV.rack} и рядом <small>последние</small></h3>${tbl(['Место','Номер','Бренд','>Шт','Кто','Время'],INV.lines.slice(0,10).map(l=>`<tr><td class="mono">${l[0]}</td><td class="mono">${esc(l[1])}</td><td>${esc(l[2])}</td><td class="r">${l[3]}</td><td>${esc(l[4])}</td><td class="mono">${l[5]}</td></tr>`))}<p class="note">Каждая строка сразу на сервере: если телефон сел — ничего не теряется. Два счётчика одну полку не посчитают — участки не пересекаются.</p></div></div>`;

SC.invres=()=>{const byCat=Object.keys(CAT).map(c=>{const a=P.filter(x=>x.cat===c);return `<tr><td>${CAT[c].n}</td><td class="r">${fmt(a.length*143)}</td><td class="r mono">${isOwn()?tg(a.reduce((s,x)=>s+x.q.T*x.buy,0)*143):'—'}</td><td class="r mono">${tg(a.reduce((s,x)=>s+x.q.T*retail(x),0)*143)}</td></tr>`});
 return `<div class="box"><h3>${INV.closed?'Инвентаризация закрыта':'Предварительный итог'} <small>Тараз</small></h3>${kpi([['Заведено позиций',fmt(INV.closed?TOTAL_SKU:counted()),'из ≈ '+fmt(TOTAL_SKU)],['По закупу',isOwn()?((money('T')*143)/1e6).toFixed(1).replace('.',',')+' млн':'скрыто','деньги в складе'],['В рознице',((P.reduce((s,x)=>s+x.q.T*retail(x),0)*143)/1e6).toFixed(1).replace('.',',')+' млн','по наценке'],['Без номера',P.filter(x=>x.noNum).length*37,'свой штрихкод'],['Пустые места',212,'можно занять'],['Длилось','2 дня','5 человек']])}
 ${tbl(['Группа','>Позиций','>По закупу','>В рознице'],byCat)}<p class="note">В демо 63 позиции × коэффициент, чтобы показать масштаб вашего зала. Реальные цифры будут после пересчёта.</p><div class="btns"><button class="bt y" onclick="invClose()">Закрыть инвентаризацию</button><button class="bt o" onclick="toast('Выгрузка итогов инвентаризации в Excel готова.')">Выгрузить в Excel</button></div></div>`};

SC.kassa=()=>{const res=findP();const sum=CART.reduce((a,l)=>a+retail(byId(l[0]))*l[1],0);
 return said('Например, фару задний левый он продал — как продажа будет? Как его списать?','Касса: ищете по номеру, названию или машине, или пикаете сканером. Чек пробит — товар сам ушёл с полки.')+
 `<div class="g21"><div class="box"><h3>Поиск <small>точка: ${PT[PT_SALE]}</small></h3><div class="fld"><span>Номер или название</span><input class="inp" id="kq" aria-label="Поиск" value="${esc(Q)}" placeholder="6205, сальник, 90311…" oninput="setQ(this.value)"></div>
 <div class="fld"><span>Машина</span><select class="inp" aria-label="Машина" onchange="setCar(this.value)"><option value="">любая</option>${CARS.map(c=>`<option ${CARF===c?'selected':''}>${c}</option>`).join('')}</select></div>
 <div class="btns"><button class="bt" onclick="scanCash()">Пикнуть сканером</button>${Object.keys(PT).map(k=>`<button class="bt s ${PT_SALE===k?'y':'o'}" onclick="PT_SALE='${k}';CART=[];build()">${PT[k]}</button>`).join('')}</div>
 ${tbl(['Номер','Товар','Место','>Есть','>Цена',''],res.map(x=>`<tr><td class="mono">${esc(x.art)}<br><small class="note">${esc(x.brand)}</small></td><td>${esc(x.name)}<br><small class="note">${esc(x.cars[0])}</small></td><td class="mono">${x.place}</td><td class="r"><span class="tag ${stat(x,PT_SALE)[1]}">${x.q[PT_SALE]}</span></td><td class="r mono">${tg(retail(x))}</td><td><button class="bt s y" onclick="addCart('${x.id}')">В чек</button></td></tr>`))}</div>
 <div class="box"><h3>Чек <small>${CART.length} поз.</small></h3>${CART.map((l,i)=>{const x=byId(l[0]);return `<div class="kv"><span>${esc(x.name)} × ${l[1]}<br><small class="note mono">${esc(x.art)}</small></span><span class="mono">${tg(retail(x)*l[1])} <button class="bt s o" onclick="rmCart(${i})">×</button></span></div>`}).join('')||'<p class="note">Пусто. Найдите товар или пикните сканером.</p>'}
 <div class="kv"><b>Итого</b><b class="mono">${tg(sum)}</b></div><div class="btns"><button class="bt y" onclick="pay('Наличные')">Наличные</button><button class="bt" onclick="pay('Kaspi')">Kaspi</button><button class="bt o" onclick="pay('Карта')">Карта</button></div>
 ${LASTCHK?`<p class="note">Последний чек №${LASTCHK.n} · ${tg(saleSum(LASTCHK))} · ${LASTCHK.pay}</p>`:''}</div></div>`};

SC.ret=()=>{const last=SALES.slice(-4).reverse();
 return `<div class="box"><h3>Возврат по чеку <small>товар возвращается на полку</small></h3>${last.map(s=>`<div class="box" style="margin-bottom:8px"><b>Чек №${s.n}</b> · ${PT[s.pt]} · ${esc(s.who)} · ${s.t} · ${s.pay} · ${tg(saleSum(s))}${tbl(['Товар','>Шт','>Сумма',''],s.lines.map((l,li)=>{const x=byId(l[0]);return `<tr><td><b class="mono">${esc(x.art)}</b> ${esc(x.name)}</td><td class="r">${l[1]}</td><td class="r mono">${tg(retail(x)*l[1])}</td><td>${l[2]?'<span class="tag">возвращено</span>':`<button class="bt s o" onclick="retLine(${s.n},${li})">Вернуть</button>`}</td></tr>`}))}</div>`).join('')}
 <p class="note">Возврат без чека не пробивается. Каждый возврат виден владельцу с именем продавца.</p></div>`};

SC.sales=()=>{const rows=SALES.slice().reverse().map(s=>`<tr><td class="mono">№${s.n}</td><td>${s.t}</td><td>${PT[s.pt]}</td><td>${esc(s.who)}</td><td>${s.pay}</td><td class="r">${s.lines.length}</td><td class="r mono">${tg(saleSum(s))}</td><td class="r mono">${isOwn()?tg(saleMargin(s)):'—'}</td></tr>`);
 const bySel={};SALES.forEach(s=>{bySel[s.who]=(bySel[s.who]||0)+saleSum(s)});
 return kpi([['Чеков',SALES.length,'вчера и сегодня'],['Выручка',tg(SALES.reduce((a,s)=>a+saleSum(s),0)),''],['Kaspi',SALES.filter(s=>s.pay==='Kaspi').length,'чеков'],['Наличные',SALES.filter(s=>s.pay==='Наличные').length,'чеков'],['Карта',SALES.filter(s=>s.pay==='Карта').length,'чеков'],['Средний чек',tg(SALES.reduce((a,s)=>a+saleSum(s),0)/SALES.length),''] ])+
 `<div class="g21"><div class="box"><h3>Чеки</h3>${tbl(['Чек','Время','Точка','Продавец','Оплата','>Поз.','>Сумма','>Маржа'],rows)}</div><div class="box"><h3>По продавцам</h3>${Object.keys(bySel).map(k=>`<div class="kv"><span>${esc(k)}</span><span class="mono">${tg(bySel[k])}</span></div>`).join('')}<p class="note">Камера фиксирует зал, а система — что именно продано и кем. Сверка кассы в конце смены.</p></div></div>`};

let STF={pt:'T',cat:'',st:'',q:''};
function setStf(k,v){STF[k]=v;build()}
SC.stock=()=>{const a=P.filter(x=>(!STF.cat||x.cat===STF.cat)&&(!STF.st||stat(x,STF.pt)[0]===STF.st)&&(!STF.q||(x.art+x.name).toLowerCase().includes(STF.q.toLowerCase())));
 return said('Ваша программа будет говорить, что в наличии есть, чего нет, что заканчивается?','Остатки по трём точкам: есть / заканчивается / нет, место на полке и деньги в складе.')+
 kpi([['Позиций',fmt(TOTAL_SKU),'в демо '+P.length],['Есть',P.filter(x=>stat(x,STF.pt)[0]==='есть').length,PT[STF.pt]],['Заканчивается',P.filter(x=>stat(x,STF.pt)[0]==='заканчивается').length,'ниже минимума'],['Нет',P.filter(x=>stat(x,STF.pt)[0]==='нет').length,'нужен заказ'],['Склад по закупу',isOwn()?tg(money(STF.pt)):'скрыто',PT[STF.pt]],['В рознице',tg(money(STF.pt,1)),PT[STF.pt]]])+
 `<div class="box"><div class="btns" style="margin-top:0">${Object.keys(PT).map(k=>`<button class="bt s ${STF.pt===k?'y':'o'}" onclick="setStf('pt','${k}')">${PT[k]}</button>`).join('')}
 <select class="inp" style="width:auto" aria-label="Группа" onchange="setStf('cat',this.value)"><option value="">все группы</option>${Object.keys(CAT).map(c=>`<option value="${c}" ${STF.cat===c?'selected':''}>${CAT[c].n}</option>`).join('')}</select>
 <select class="inp" style="width:auto" aria-label="Статус" onchange="setStf('st',this.value)"><option value="">любой статус</option>${['есть','заканчивается','нет'].map(s=>`<option ${STF.st===s?'selected':''}>${s}</option>`).join('')}</select>
 <input class="inp" style="width:200px" aria-label="Поиск" placeholder="номер или название" value="${esc(STF.q)}" onchange="setStf('q',this.value)"></div>
 ${tbl(['Номер','Товар','Место','>Тараз','>Алматы','>Шымкент','Статус','>Розница',''],a.map(x=>`<tr class="click" onclick="ITEM='${x.id}';go('item')"><td class="mono">${esc(x.art)}<br><small class="note">${esc(x.brand)}</small></td><td>${esc(x.name)}${x.noNum?' <span class="tag y">без номера</span>':''}</td><td class="mono">${x.place}</td><td class="r">${x.q.T}</td><td class="r">${x.q.A}</td><td class="r">${x.q.S}</td><td><span class="tag ${stat(x,STF.pt)[1]}">${stat(x,STF.pt)[0]}</span></td><td class="r mono">${tg(retail(x))}</td><td><button class="bt s o" onclick="event.stopPropagation();ITEM='${x.id}';go('item')">Открыть</button></td></tr>`))}</div>`};

SC.item=()=>{const x=byId(ITEM)||P[4];const an=P.filter(y=>y.id!==x.id&&y.cat===x.cat).slice(0,4);
 return said('Он будет показывать номерации? Поиск как будет — по номеру?','Карточка товара: номер, штрихкод, машины, место на полке, цена от закупа и остатки по всем точкам.')+`<div class="g21"><div class="box"><h3>${esc(x.name)} <small class="mono">${esc(x.art)} · ${esc(x.brand)}</small></h3>
 <div class="kv"><span>Группа</span><span>${CAT[x.cat].n}</span></div><div class="kv"><span>Штрихкод</span><span class="mono">${esc(x.bc)}</span></div><div class="kv"><span>Подходит</span><span>${x.cars.filter(c=>c!=='—').map(esc).join(', ')}</span></div><div class="kv"><span>Место (Тараз)</span><span class="mono">${x.place}</span></div>
 <div class="kv"><span>Закуп</span><span class="mono">${isOwn()?tg(x.buy):'скрыто'}</span></div><div class="kv"><span>Наценка</span><span>${mk(x)}% ${x.own!=null?'<span class="tag y">своя</span>':'<span class="tag">группы</span>'}</span></div><div class="kv"><span><b>Розница</b></span><b class="mono">${tg(retail(x))}</b></div>
 <div class="btns"><button class="bt s y" onclick="addCart('${x.id}');go('kassa')">Продать</button><button class="bt s o" onclick="toast('Наклейка с номером, местом и ценой ушла на принтер этикеток.')">Печать этикетки</button><button class="bt s o" onclick="go('stock')">К остаткам</button></div></div>
 <div class="box"><h3>Остатки по точкам</h3>${Object.keys(PT).map(k=>`<div class="kv"><span>${PT[k]}</span><span class="tag ${stat(x,k)[1]}">${x.q[k]} шт · ${stat(x,k)[0]}</span></div>`).join('')}<h3 style="margin-top:12px">История движения</h3>${x.hist.slice(0,8).map(h=>`<div class="kv"><span class="mono note">${h[0]}</span><span>${esc(h[1])}</span><span class="note">${esc(h[2])}</span></div>`).join('')}</div></div>
 <div class="box"><h3>Похожие в этой группе <small>${CAT[x.cat].n}</small></h3>${tbl(['Номер','Товар','Место','>Тараз','>Розница',''],an.map(y=>`<tr><td class="mono">${esc(y.art)}</td><td>${esc(y.name)}</td><td class="mono">${y.place}</td><td class="r">${y.q.T}</td><td class="r mono">${tg(retail(y))}</td><td><button class="bt s o" onclick="ITEM='${y.id}';build()">Открыть</button></td></tr>`))}</div>`};

SC.inc=()=>{const sumB=INC.lines.reduce((a,l)=>a+l[1]*l[2],0);
 return said('Своя цена прихода, например, двадцать тысяч. Мы сверху двадцать процентов накинем — программа будет пересчитывать или вручную набирать?','Приход: пикаете или вводите номер, ставите закупочную цену — розница считается сама по наценке группы.')+
 `<div class="box"><h3>Накладная №${INC.doc} · ${esc(INC.sup)} <small>${INC.posted?'проведена':'черновик'} · Тараз</small></h3>
 ${tbl(['Номер','Товар','>Кол-во','>Закуп, ₸','>Наценка','>Розница',''],INC.lines.map((l,i)=>{const x=byId(l[0]);const r=Math.ceil(l[2]*(1+mk(x)/100)/10)*10;return `<tr class="${x.buy!==l[2]&&!INC.posted?'hl':''}"><td class="mono">${esc(x.art)}</td><td>${esc(x.name)}</td><td class="r"><input class="inp sm" aria-label="Количество" value="${l[1]}" onchange="incQty(${i},this.value)" ${INC.posted?'disabled':''}></td><td class="r"><input class="inp sm" aria-label="Закуп" value="${l[2]}" onchange="incBuy(${i},this.value)" ${INC.posted?'disabled':''}></td><td class="r">${mk(x)}%</td><td class="r mono"><b>${tg(r)}</b></td><td>${x.buy!==l[2]&&!INC.posted?'<span class="tag y">новая цена</span>':''}</td></tr>`}))}
 <div class="kv"><b>Сумма по закупу</b><b class="mono">${tg(sumB)}</b></div>
 <div class="btns"><button class="bt" onclick="incScan()">Пикнуть товар</button><button class="bt y" onclick="incPost()">Провести приход</button><button class="bt o" onclick="incLabels()">Печать этикеток${INC.lbl?' ✓':''}</button></div>
 <p class="note">Измените закуп в любой строке — розница пересчитается сразу. Сканер и принтер этикеток у вас уже есть — подключаем их.</p></div>`};

SC.move=()=>said('В Алматы тоже точки есть, в другом городе тоже — там через Excel работаем.','Три точки в одной базе: перемещения со статусами, у каждой точки свои остатки.')+kpi(Object.keys(PT).map(k=>[PT[k],fmt(P.reduce((a,x)=>a+x.q[k],0))+' шт',isOwn()?tg(money(k)):'по закупу скрыто']).concat([['В пути',MOV.filter(m=>m.st===2).length,'перемещений'],['Создано',MOV.filter(m=>m.st<2).length,'ждут сборки'],['Принято',MOV.filter(m=>m.st===3).length,'за неделю']]))+`<div class="box"><h3>Перемещения между точками <small>Тараз · Алматы · Шымкент</small></h3>${tbl(['№','Откуда → куда','Товары','Статус',''],MOV.map((m,i)=>`<tr><td class="mono">${m.n}</td><td>${PT[m.from]} → ${PT[m.to]}</td><td>${m.lines.map(l=>esc(byId(l[0]).art)+' × '+l[1]).join(', ')}</td><td><span class="tag ${m.st===3?'ok':m.st===2?'y':''}">${MST[m.st]}</span></td><td>${m.st<3?`<button class="bt s y" onclick="mvNext(${i})">${['Собрать','Отправить','Принять'][m.st]}</button>`:''}</td></tr>`))}
 <div class="btns"><button class="bt" onclick="newMove()">Новое перемещение</button></div><p class="note">Пока товар «в пути», он не числится ни в одной точке как свободный — его не продадут дважды. Алматы и Шымкент больше не ведут Excel.</p></div>`;

SC.kits=()=>{const x=byId(KIT.id);const left=KIT.parts.filter(p=>p[1]).length;
 return said('На Митсубиси ремкомплект: сальники клапанов оттуда вытащили, некоторые позиции вытащили — и он стоит.','Ремкомплекты: если из комплекта вынули деталь, система это знает — комплект «неполный», деталь продаётся поштучно.')+
 `<div class="g21"><div class="box"><h3>${esc(x.name)} <small class="mono">${esc(x.art)}</small></h3>${KIT.parts.map((p,i)=>`<div class="kv"><span>${p[0]}</span><span>${p[1]?`<span class="tag ok">в комплекте</span> <button class="bt s o" onclick="takePart(${i})">Вынуть и продать</button>`:'<span class="tag y">вынута, продана отдельно</span>'}</span></div>`).join('')}
 <div class="kv"><b>Статус комплекта</b><span class="tag ${KIT.split?'y':'ok'}">${KIT.split?'неполный · '+left+' из 5':'полный'}</span></div><div class="kv"><span>Цена комплекта</span><b class="mono">${tg(retail(x)*(KIT.split?left/5*0.9:1))}</b></div></div>
 <div class="box"><h3>Вскрытые комплекты на полках</h3>${tbl(['Комплект','Место','Не хватает'],[['Ремкомплект клапанной крышки Pajero','F-2-04','2 сальника'],['Ремкомплект суппорта Febi 04402','C-1-07','пыльник'],['Комплект ГРМ INA 530 0236 10','A-3-02','—']].map(r=>`<tr><td>${r[0]}</td><td class="mono">${r[1]}</td><td>${r[2]}</td></tr>`))}<p class="note">При инвентаризации такие комплекты заводятся с пометкой и фото — больше не «непонятно что стоит».</p></div></div>`};

SC.markup=()=>{const it=P.filter(x=>x.cat===MKC);
 return said('Например, на одни мы двадцать процентов ставим, если маленькие сайлентблоки — уже пятнадцать, десять процентов.','Наценка задаётся по группам и, если нужно, на отдельный товар. Новый приход — розница пересчитается сама.')+
 `<div class="g21"><div class="box"><h3>Правила наценки по группам</h3>${tbl(['Группа','>Наценка, %','>Позиций',''],Object.keys(CAT).map(c=>`<tr class="${MKC===c?'hl':''}"><td>${CAT[c].n}</td><td class="r"><input class="inp sm" aria-label="Наценка" value="${CAT[c].mk}" onchange="setMk('${c}',this.value)" ${isOwn()?'':'disabled'}></td><td class="r">${P.filter(x=>x.cat===c).length*150}</td><td><button class="bt s o" onclick="setMkc('${c}')">Товары</button></td></tr>`))}</div>
 <div class="box"><h3>${CAT[MKC].n} <small>исключения на товар</small></h3>${tbl(['Номер','>Закуп','>Своя %','>Розница'],it.map(x=>`<tr><td class="mono">${esc(x.art)}</td><td class="r mono">${isOwn()?tg(x.buy):'—'}</td><td class="r"><input class="inp sm" aria-label="Своя наценка" value="${x.own==null?'':x.own}" placeholder="${CAT[x.cat].mk}" onchange="setOwn('${x.id}',this.value)" ${isOwn()?'':'disabled'}></td><td class="r mono">${tg(retail(x))}</td></tr>`))}<p class="note">Пустое поле — действует наценка группы. Меняет наценку только владелец.</p></div></div>`};

SC.rights=()=>`<div class="g2"><div class="box"><h3>Сотрудники</h3>${tbl(['Имя','Роль','Точка','Доступ'],STAFF.map((s,i)=>`<tr><td>${esc(s[0])}</td><td>${s[1]}</td><td>${s[2]}</td><td><button class="bt s ${s[3]?'o':'y'}" onclick="toggleStaff(${i})">${s[3]?'включён':'отключён'}</button></td></tr>`))}</div>
 <div class="box"><h3>Кто что видит</h3>${Object.keys(ROLES).map(k=>`<div class="kv"><span><b>${k}</b></span><span class="note">${ROLES[k].note}</span></div>`).join('')}<p class="note">Продавец не видит закупочные цены и маржу. Отключённый сотрудник теряет доступ сразу, его чеки и пересчёты остаются в истории.</p></div></div>`;

SC.cost=()=>`<div class="g2"><div class="box"><h3>Стоимость</h3><div class="kv"><span>Склад, касса, инвентаризация, наценка, 3 точки, пульт владельца</span><b class="mono">1 500 000 ₸</b></div><div class="kv"><span>Абонентская плата</span><b>нет</b></div><div class="kv"><span>Сервер</span><span>бесплатно до 10 ГБ, дальше ≈ 5 $ в месяц</span></div><div class="kv"><span>Сопровождение</span><span>3 месяца включено, дальше 20 $/час</span></div><div class="kv"><span>Срок</span><span>≈ 4 недели</span></div></div>
 <div class="box"><h3>Оплата</h3>${[['10%','старт работ',150000],['45%','портал на вашем сервере, начинаете инвентаризацию',675000],['45%','после доводки и передачи',675000]].map(x=>`<div class="kv"><span>${x[0]} · ${x[1]}</span><b class="mono">${tg(x[2])}</b></div>`).join('')}<p class="note">Сканер, принтер этикеток и ноутбук у вас уже есть — подключаем их. Вирусов на сервере нет: программа не стоит на одном компьютере, который может сломаться.</p></div></div>`;

/* ---------- каркас ---------- */
function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${esc(k)}')"><div class="rav">${v.av}</div><div><b>${esc(k)}</b><span>${esc(v.n)} · ${esc(v.note)}</span></div></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option>${esc(k)}</option>`).join('')}
const allowed=k=>ROLES[role].s.indexOf(k)>=0;
function enter(k){role=ROLES[k]?k:'Владелец';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');document.getElementById('rsel').value=role;if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;document.getElementById('rsel').value=role;if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`Роль <b>${esc(role)}</b>: ${esc(ROLES[role].note)}.`)}
function goSec(k){const S=SEC.find(x=>x.k===k);const f=S.sub.find(x=>allowed(x[0]));if(f)go(f[0])}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];
 const vis=SEC.filter(s=>s.sub.some(x=>allowed(x[0])));
 document.getElementById('rail').innerHTML=vis.map((s,i)=>`<div class="ri ${s.k===SECOF[cur]?'on':''}" onclick="goSec('${s.k}')"><span>${String(i+1).padStart(2,'0')}</span>${s.n}</div>`).join('');
 const S=SEC.find(s=>s.k===SECOF[cur]);
 document.getElementById('tabs').innerHTML=S.sub.filter(x=>allowed(x[0])).map(x=>`<a class="${x[0]===cur?'on':''}" onclick="go('${x[0]}')">${x[1]}</a>`).join('')+`<div class="me"><span>${esc(ROLES[role].n)} · ${esc(role)}</span><b>${ROLES[role].av}</b></div>`;
 document.getElementById('ttl').textContent=SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();
 document.getElementById('syncst').textContent='точки онлайн: Тараз · Алматы · Шымкент';
 try{history.replaceState(null,'','?s='+cur+location.search.replace(/^\?/,'&').replace(/&s=[^&]*/,''))}catch(e){}}
function go(k){if(!allowed(k)){toast('Этой роли раздел недоступен — так работают права. Переключите роль.');return}cur=k;build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(x){const t=document.getElementById('toast');t.innerHTML=x;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6000)}
const TOUR=[['dash','1 · Пульт владельца: деньги в складе, продажи по точкам, что заканчивается.'],['invplan','2 · Запуск: зал разбит на стеллажи, у каждого счётчика свой участок.'],['invmob','3 · Счётчик с телефона: пик штрихкода, номер с коробки или товар без номера.'],['invres','4 · Итог: сколько позиций и денег в складе.'],['kassa','5 · Касса: поиск по номеру или машине, чек — и товар списан.'],['inc','6 · Приход: закуп → розница по вашей наценке автоматически.'],['markup','7 · Наценка по группам и исключения.'],['kits','8 · Вскрытые ремкомплекты под контролем.'],['short','9 · Выборочный пересчёт полки — недостачи в деньгах.'],['phone','10 · Всё это — с телефона из Алматы.']];
let ti=-1,tRun=false;function tour(){if(tRun){tRun=false;return}tRun=true;ti=-1;step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast('Сценарий закончен — всё кликается.');return}const [k,mm]=TOUR[ti];if(!allowed(k))switchRole('Владелец');cur=k;build();toast('<b>'+mm+'</b>');setTimeout(step,5200)}
function stopTour(){tRun=false}
renderRoles();
(function(){const s=new URLSearchParams(location.search).get('s');if(s&&SUBN[s]){cur=s;enter('Владелец')}})();
