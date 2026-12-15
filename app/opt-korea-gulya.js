// Арирам Трейд — демо для оптового импортёра корейских продуктов, косметики и хозтоваров (Алматы). Двуязычное: RU / 한국어.
// Компания, клиенты, люди и цифры вымышленные.
let LANG='ru';
try{const q=new URLSearchParams(location.search).get('lang');if(q==='ko'||q==='ru')LANG=q;else{const s=localStorage.getItem('ariram-lang');if(s==='ko')LANG='ko'}}catch(e){}
const T=(ru,ko)=>LANG==='ko'?ko:ru;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const fmt=n=>new Intl.NumberFormat('ru-RU').format(Math.round(n));
const tg=n=>fmt(n)+' ₸';
const mln=n=>(n/1e6).toLocaleString(LANG==='ko'?'ko-KR':'ru-RU',{maximumFractionDigits:1})+T(' млн ₸',' 백만 ₸');
const pct=(a,b)=>b?Math.round(a/b*100):0;
const bar=(w,c)=>`<div class="bar ${c||''}"><i style="width:${Math.max(2,Math.min(100,w))}%"></i></div>`;
const tbl=(h,rows)=>`<div class="tw"><table class="t"><thead><tr>${h.map(x=>`<th${x[0]==='>'?' class="r"':''}>${x.replace(/^>/,'')}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
const strip=a=>`<div class="strip">${a.map(x=>`<div class="${x[3]||''}"><small>${x[0]}</small><b>${x[1]}</b>${x[2]?`<i>${x[2]}</i>`:''}</div>`).join('')}</div>`;
const hint=t=>`<div class="hint"><b>${T('Как это работает:','작동 방식:')}</b> ${t}</div>`;
const tag=(t,c)=>`<span class="tg ${c||''}">${t}</span>`;
const head=(t,s)=>`<div class="ph1">${t}</div><div class="psub">${s}</div>`;
const said=(ru,ko,aru,ako)=>`<div class="said"><b>${T('ЗЕЙНЕГУЛЬ, ВСТРЕЧА 15.12','미팅 메모 · 12월 15일')}</b><i>«${T(ru,ko)}»</i>${aru?`<div class="sa">${T(aru,ako)}</div>`:''}</div>`;
const TODAY=new Date(2026,11,15);
const dd=d=>String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+d.getFullYear();
const addD=n=>{const d=new Date(TODAY);d.setDate(d.getDate()+n);return d};
const daysTo=d=>Math.round((d-TODAY)/864e5);

/* ---------- товарные группы и зоны склада ---------- */
const GR=[
 {ru:'Рамен и лапша',ko:'라면·면류',z:'A',fl:1},
 {ru:'Соусы и пасты',ko:'소스·장류',z:'B',fl:1},
 {ru:'Напитки',ko:'음료',z:'C',fl:1},
 {ru:'Снеки и сладости',ko:'과자·간식',z:'D',fl:1},
 {ru:'Косметика',ko:'화장품',z:'E',fl:2},
 {ru:'Хозтовары',ko:'생활용품',z:'F',fl:2}
];
const gname=i=>T(GR[i].ru,GR[i].ko);
/* ---------- номенклатура: срез 45 позиций из ~1 900 ----------
 [арт, рус, кор, группа, в коробке, цена опт за коробку, себестоимость за коробку, срок хранения мес] */
const IT=[
 ['AR-1001','Рамен острый с говядиной 120 г','매운 소고기 라면 120g',0,40,16800,12400,8],
 ['AR-1002','Лапша жареная с курицей, очень острая 140 г','매운 닭고기 볶음면 140g',0,40,22400,16600,8],
 ['AR-1003','Рамен с морепродуктами 120 г','해물 라면 120g',0,40,15600,11500,8],
 ['AR-1004','Лапша с чёрной бобовой пастой 140 г','짜장 라면 140g',0,40,19200,14100,8],
 ['AR-1005','Рамен в стакане острый 65 г','매운 컵라면 65g',0,30,9900,7100,7],
 ['AR-1006','Удон быстрого приготовления 200 г','즉석 우동 200g',0,30,15900,11800,9],
 ['AR-1007','Лапша сомён пшеничная 900 г','소면 900g',0,15,13500,9800,18],
 ['AR-1008','Лапша из батата 500 г','당면 500g',0,20,21000,15400,24],
 ['AR-1009','Рамен с кимчи 120 г','김치 라면 120g',0,40,16400,12000,8],
 ['AR-1010','Холодная лапша нэнмён, 2 порции','물냉면 2인분',0,20,24000,17600,9],
 ['AR-2001','Паста кочхуджан 500 г','고추장 500g',1,20,26000,19000,18],
 ['AR-2002','Паста твенджан 500 г','된장 500g',1,20,22000,16100,18],
 ['AR-2003','Соевый соус 1,8 л','진간장 1.8L',1,6,15600,11400,24],
 ['AR-2004','Кимчи из пекинской капусты 1 кг','배추김치 1kg',1,10,32000,23800,3],
 ['AR-2005','Маринад для пульгоги 840 г','불고기 양념 840g',1,12,27600,20200,15],
 ['AR-2006','Кунжутное масло 320 мл','참기름 320ml',1,12,30000,22000,18],
 ['AR-2007','Перец кочукару, хлопья 500 г','고춧가루 500g',1,20,48000,35600,12],
 ['AR-2008','Рисовые клёцки для ттокпокки 600 г','떡볶이 떡 600g',1,20,23000,16900,6],
 ['AR-3001','Рисовый напиток сикхе 238 мл','식혜 238ml',2,30,10500,7400,12],
 ['AR-3002','Напиток алоэ 500 мл','알로에 음료 500ml',2,20,13000,9300,12],
 ['AR-3003','Банановое молоко 240 мл','바나나 우유 240ml',2,24,14400,10400,4],
 ['AR-3004','Газировка со вкусом дыни 350 мл','멜론 탄산음료 350ml',2,24,12000,8600,12],
 ['AR-3005','Ячменный чай 500 мл','보리차 500ml',2,20,9000,6300,12],
 ['AR-3006','Кофе 3-в-1, 100 стиков','커피믹스 100개입',2,8,32000,23500,18],
 ['AR-4001','Снек со вкусом креветки 90 г','새우맛 스낵 90g',3,20,9800,7000,9],
 ['AR-4002','Шоколадные пирожные, 12 шт','초코 케이크 과자 12개',3,8,15200,11000,9],
 ['AR-4003','Морская капуста жареная 5 г × 10','조미김 5g×10',3,12,14400,10300,10],
 ['AR-4004','Мармелад фруктовый 50 г','과일맛 젤리 50g',3,30,13500,9600,12],
 ['AR-4005','Рисовые хлебцы 160 г','쌀과자 160g',3,16,12800,9200,9],
 ['AR-4006','Палочки в шоколаде 46 г','초코 막대과자 46g',3,40,18000,13000,10],
 ['AR-4007','Картофельные чипсы медовые 60 г','허니 감자칩 60g',3,20,10600,7600,8],
 ['AR-5001','Тканевая маска с гиалуроном, 10 шт','히알루론산 시트 마스크 10매',4,50,60000,42000,30],
 ['AR-5002','Крем с муцином улитки 50 мл','달팽이 크림 50ml',4,48,115200,81600,30],
 ['AR-5003','Пенка для умывания 150 мл','폼 클렌저 150ml',4,48,86400,61000,30],
 ['AR-5004','Солнцезащитный крем SPF50 50 мл','선크림 SPF50 50ml',4,48,96000,68000,24],
 ['AR-5005','Шампунь с женьшенем 500 мл','인삼 샴푸 500ml',4,20,62000,44000,36],
 ['AR-5006','Тонер с центеллой 200 мл','병풀 토너 200ml',4,40,104000,74000,30],
 ['AR-5007','BB-крем 40 мл','BB크림 40ml',4,48,100800,71500,30],
 ['AR-5008','Гидрогелевые патчи для глаз, 60 шт','하이드로겔 아이패치 60매',4,30,75000,53000,24],
 ['AR-6001','Средство для мытья посуды 1,2 л','주방세제 1.2L',5,12,15600,11000,36],
 ['AR-6002','Стиральный порошок 3 кг','세탁세제 3kg',5,6,33000,24000,36],
 ['AR-6003','Кондиционер для белья 2,1 л','섬유유연제 2.1L',5,8,30400,21800,36],
 ['AR-6004','Зубная паста 120 г','치약 120g',5,48,43200,30500,36],
 ['AR-6005','Перчатки резиновые хозяйственные','고무장갑',5,50,25000,17000,60],
 ['AR-6006','Пакеты с застёжкой 50 шт','지퍼백 50매',5,40,28000,19800,60]
];
const ITEMS=IT.map((a,i)=>({i,art:a[0],ru:a[1],ko:a[2],g:a[3],box:a[4],p:a[5],c:a[6],shelf:a[7],bc:'880'+String(4512000000+i*7919+31).slice(0,10)}));
const iname=it=>T(it.ru,it.ko);
const iname2=it=>LANG==='ko'?it.ko+'<div class="small muted">'+esc(it.ru)+'</div>':esc(it.ru)+'<div class="small muted">'+it.ko+'</div>';

/* ---------- партии: у одного штрихкода разные партии и сроки ---------- */
let LN=1;
const LOTS=[];
const lotSeed=[ // [позиция, дни до срока, коробок, место]
 [0,38,64,'1A-02'],[0,212,180,'1A-03'],[1,24,22,'1A-05'],[1,190,240,'1A-06'],[2,150,96,'1A-08'],[3,170,120,'1A-09'],[4,55,48,'1A-11'],[4,200,90,'1A-12'],
 [5,160,60,'1A-14'],[6,420,40,'1A-15'],[7,610,52,'1A-16'],[8,9,14,'1A-17'],[8,180,150,'1A-18'],[9,120,44,'1A-20'],
 [10,320,70,'1B-01'],[11,300,50,'1B-02'],[12,520,36,'1B-03'],[13,18,26,'1B-05'],[13,70,40,'1B-06'],[14,260,30,'1B-07'],[15,380,28,'1B-08'],[16,200,18,'1B-09'],[17,26,34,'1B-10'],[17,130,60,'1B-11'],
 [18,240,80,'1C-01'],[19,220,46,'1C-02'],[20,12,20,'1C-03'],[20,95,54,'1C-04'],[21,260,40,'1C-05'],[22,300,62,'1C-06'],[23,410,30,'1C-07'],
 [24,140,70,'1D-01'],[25,48,26,'1D-02'],[25,210,40,'1D-03'],[26,230,36,'1D-04'],[27,280,44,'1D-05'],[28,160,30,'1D-06'],[29,190,66,'1D-07'],[30,35,18,'1D-08'],[30,170,40,'1D-09'],
 [31,700,22,'2E-01'],[32,820,14,'2E-02'],[33,760,18,'2E-03'],[34,410,16,'2E-04'],[35,980,12,'2E-05'],[36,690,9,'2E-06'],[37,640,15,'2E-07'],[38,520,11,'2E-08'],
 [39,960,40,'2F-01'],[40,1000,24,'2F-02'],[41,940,20,'2F-03'],[42,1020,18,'2F-04'],[43,1700,30,'2F-05'],[44,1650,26,'2F-06']
];
lotSeed.forEach(s=>{const it=ITEMS[s[0]];const exp=addD(s[1]);const rcv=new Date(exp);rcv.setMonth(rcv.getMonth()-it.shelf);LOTS.push({id:'П-'+String(2400+LN++),i:s[0],exp,qty:s[2],pal:s[3],rcv:rcv>TODAY?addD(-20):rcv})});
const lotsOf=i=>LOTS.filter(l=>l.i===i&&l.qty>0).sort((a,b)=>a.exp-b.exp);
const stockOf=i=>lotsOf(i).reduce((s,l)=>s+l.qty,0);
const expTag=l=>{const d=daysTo(l.exp);return d<0?tag(T('просрочено','기한 경과'),'bad'):d<=30?tag(T('≤ 30 дней','30일 이내'),'bad'):d<=60?tag(T('≤ 60 дней','60일 이내'),'wr'):tag(dd(l.exp),'')};
const fefo=i=>lotsOf(i)[0]||null;

/* ---------- клиенты: магазины и сети ---------- */
const TERMS={
 pre:{ru:'Предоплата 100%',ko:'100% 선불',c:'ok'},
 post:{ru:'Оплата после доставки',ko:'배송 후 결제',c:'bl'},
 cash:{ru:'Наличные водителю',ko:'기사 현금 수금',c:'wr'},
 bank:{ru:'Безнал с отсрочкой',ko:'계좌이체(지급 유예)',c:'in'},
 cons:{ru:'Под реализацию',ko:'위탁 판매',c:'rd'}
};
const termName=k=>T(TERMS[k].ru,TERMS[k].ko);
const CL=[
 {n:'Сеул Маркет · Абая',city:'Алматы',who:'Айгерим',ph:'+7 701 ··· 12 40',term:'post',days:0,lim:3000000,since:2022},
 {n:'К-Фуд Алатау',city:'Алматы',who:'Ринат',ph:'+7 707 ··· 88 15',term:'cash',days:0,lim:1500000,since:2023},
 {n:'Ханыль · сеть, 4 магазина',city:'Алматы',who:'Светлана',ph:'+7 777 ··· 03 61',term:'bank',days:7,lim:8000000,since:2021},
 {n:'Кимчи-Хаус',city:'Астана',who:'Ерлан',ph:'+7 701 ··· 57 02',term:'pre',days:0,lim:0,since:2024},
 {n:'Бусан Стор',city:'Шымкент',who:'Дана',ph:'+7 705 ··· 19 77',term:'pre',days:0,lim:0,since:2025},
 {n:'Корейский уголок · Тулебаева',city:'Алматы',who:'Ольга',ph:'+7 702 ··· 44 90',term:'cons',days:30,lim:2500000,since:2019},
 {n:'Asia Beauty · косметика',city:'Алматы',who:'Мадина',ph:'+7 708 ··· 65 23',term:'bank',days:14,lim:5000000,since:2022},
 {n:'Мира Маркет',city:'Каскелен',who:'Асель',ph:'+7 776 ··· 31 08',term:'cash',days:0,lim:1000000,since:2024},
 {n:'Ханок · кафе и лавка',city:'Алматы',who:'Тимур',ph:'+7 700 ··· 72 55',term:'post',days:0,lim:1200000,since:2023},
 {n:'Сувон · минимаркет',city:'Талгар',who:'Жанна',ph:'+7 747 ··· 26 14',term:'pre',days:0,lim:0,since:2025}
].map((c,i)=>({...c,i}));
const cityName=c=>LANG==='ko'?({'Алматы':'알마티','Астана':'아스타나','Шымкент':'쉼켄트','Каскелен':'카스켈렌','Талгар':'탈가르'}[c]||c):c;

/* ---------- заказы ----------
 стадии: 0 заявка в WhatsApp · 1 счёт выставлен · 2 согласовано к отгрузке · 3 сборка · 4 собрано · 5 в доставке · 6 доставлено · 7 закрыт */
const STG=[['Заявка','주문 접수'],['Счёт выставлен','청구서 발행'],['Согласовано к отгрузке','출고 승인'],['Сборка','피킹 중'],['Собрано','피킹 완료'],['В доставке','배송 중'],['Доставлено','배송 완료'],['Закрыт','완료']];
const stg=k=>T(STG[k][0],STG[k][1]);
let ON=3418,DN=7712;
let ORD=[
 {id:'З-3417',c:0,st:0,dt:'15.12 10:42',lines:[[0,10],[1,6],[10,4],[24,8]],paid:0,wa:1},
 {id:'З-3416',c:6,st:0,dt:'15.12 10:05',lines:[[31,4],[32,2],[34,2],[38,3]],paid:0,wa:1},
 {id:'З-3415',c:3,st:1,dt:'15.12 09:30',lines:[[0,20],[2,10],[13,6],[18,10],[25,6]],paid:0,inv:'СЧ-7709'},
 {id:'З-3414',c:2,st:2,dt:'14.12 17:20',lines:[[1,24],[3,12],[8,12],[11,8],[16,4],[29,10]],paid:0,inv:'СЧ-7706',due:addD(7)},
 {id:'З-3413',c:4,st:2,dt:'14.12 16:02',lines:[[5,10],[9,6],[17,8],[21,6]],paid:1,inv:'СЧ-7704'},
 {id:'З-3412',c:1,st:3,dt:'14.12 14:40',lines:[[0,8],[4,6],[24,10],[18,6],[27,4]],paid:0,inv:'СЧ-7701',pk:'Бахтияр'},
 {id:'З-3411',c:8,st:3,dt:'14.12 12:15',lines:[[13,4],[10,3],[14,2],[15,2]],paid:0,inv:'СЧ-7699',pk:'Арман',late:1},
 {id:'З-3410',c:5,st:4,dt:'14.12 10:50',lines:[[0,6],[1,6],[8,6],[24,6],[26,6]],paid:0,inv:'СЧ-7696',pk:'Бахтияр'},
 {id:'З-3409',c:7,st:5,dt:'13.12 17:30',lines:[[2,8],[4,10],[22,6],[30,4]],paid:0,inv:'СЧ-7692',pk:'Арман',dr:'Нурлан',cash:1},
 {id:'З-3408',c:0,st:5,dt:'13.12 15:10',lines:[[1,10],[6,6],[11,4],[23,4]],paid:0,inv:'СЧ-7690',pk:'Бахтияр',dr:'Нурлан'},
 {id:'З-3407',c:2,st:6,dt:'12.12 16:45',lines:[[0,30],[1,20],[9,12],[19,10],[28,10]],paid:0,inv:'СЧ-7684',pk:'Арман',dr:'Серик',due:addD(4)},
 {id:'З-3406',c:6,st:6,dt:'11.12 11:30',lines:[[31,6],[33,3],[35,2],[36,3]],paid:0,inv:'СЧ-7679',pk:'Бахтияр',dr:'Серик',due:addD(10)},
 {id:'З-3405',c:5,st:6,dt:'05.12 10:00',lines:[[0,10],[10,6],[24,10],[25,6]],paid:0,inv:'СЧ-7651',pk:'Арман',dr:'Нурлан',cons:1},
 {id:'З-3404',c:3,st:7,dt:'10.12 09:10',lines:[[0,20],[1,10],[13,6]],paid:1,inv:'СЧ-7672',pk:'Бахтияр',dr:'Серик'},
 {id:'З-3403',c:8,st:6,dt:'09.12 13:20',lines:[[10,4],[11,4],[15,3],[16,2]],paid:0,inv:'СЧ-7665',pk:'Арман',dr:'Нурлан',late:1},
 {id:'З-3402',c:1,st:7,dt:'09.12 10:30',lines:[[0,10],[4,8],[24,6]],paid:1,inv:'СЧ-7660',pk:'Арман',dr:'Нурлан',cash:1}
];
let SELO='З-3414',SELC=0;
const ordById=id=>ORD.find(o=>o.id===id);
const ordSum=o=>o.lines.reduce((s,l)=>s+ITEMS[l[0]].p*l[1],0);
const ordBoxes=o=>o.lines.reduce((s,l)=>s+l[1],0);
const termOf=o=>CL[o.c].term;
const debtOf=o=>o.paid?0:(o.st>=5||(o.st>=2&&termOf(o)!=='pre'))?ordSum(o):0;

/* ---------- WhatsApp-переписка в карточке ---------- */
const WA={
 0:[['in','10:31','Добрый день! На завтра: острый рамен с говядиной 10 кор, жареная лапша 6, кочхуджан 4, креветочный снек 8','안녕하세요! 내일 배송으로 매운 소고기 라면 10박스, 볶음면 6, 고추장 4, 새우맛 스낵 8 부탁드려요'],['me','10:38','Айгерим, принято. Всё есть, отгрузим завтра до 12:00. Оплата после доставки, как обычно.','아이게림 님, 접수했습니다. 재고 모두 있습니다. 내일 12시 전 출고, 결제는 평소처럼 배송 후입니다.']],
 6:[['in','09:58','Мадина: маски 4 кор, улитка 2, солнцезащитный 2, BB 3. Счёт на ТОО, оплата как всегда через 14 дней','마디나: 마스크 4박스, 달팽이 크림 2, 선크림 2, BB크림 3. 법인 명의 청구서, 결제는 평소처럼 14일 후']],
 3:[['in','09:12','Ерлан: нужен счёт, оплатим сегодня, отправьте в Астану','예를란: 청구서 보내 주세요. 오늘 입금하고 아스타나로 발송 부탁합니다'],['me','09:31','Счёт СЧ-7709 отправлен PDF. После оплаты сразу отгружаем.','청구서 СЧ-7709 PDF로 보냈습니다. 입금 확인 후 바로 출고합니다.']]
};

/* ---------- приёмка контейнера ---------- */
let CONT={id:'KR-2512',from:'Пусан → Алматы',dt:'15.12',lines:[[0,600],[1,480],[10,240],[18,300],[31,80],[39,160]],got:{},exp:{},err:0,done:0};

/* ---------- сборка на ТСД ---------- */
let PICK={id:'З-3412',done:[],err:0,last:''};

/* ---------- инвентаризация по зонам ---------- */
let ZINV=GR.map((g,k)=>({z:g.z,pl:[22,14,10,12,10,8][k],done:[22,9,10,4,0,0][k],diff:[1,0,0,0,0,0][k]}));

/* ---------- перемещения (по местам: зона приёмки → зона, 1 этаж ↔ 2 этаж) ---------- */
let MOVES=[
 ['ПМ-0418','15.12','R → 1A-18','Рамен с кимчи · П-2413 × 40 кор','김치 라면 · П-2413 × 40박스','done'],
 ['ПМ-0417','14.12','1B-05 → 1B-04','Кимчи 1 кг · П-2418 × 12 кор (холодная зона)','배추김치 1kg · П-2418 × 12박스 (냉장 구역)','done'],
 ['ПМ-0416','14.12','2E-02 → S','Крем с муцином улитки × 2 кор (на отгрузку)','달팽이 크림 × 2박스 (출고 구역)','done']
];

/* ---------- 1С ---------- */
let C1=[
 ['15.12 10:00','1С → портал','Номенклатура и остатки: 1 912 позиций · 14 изменений','품목·재고: 1,912개 · 변경 14건','ok'],
 ['15.12 09:31','портал → 1С','Счёт на оплату СЧ-7709 · Кимчи-Хаус','청구서 СЧ-7709 · 김치하우스','ok'],
 ['14.12 18:05','портал → 1С','Расходная накладная РН-7692 · Мира Маркет','출고 송장 РН-7692 · 미라 마켓','ok'],
 ['14.12 18:05','портал → 1С','Счёт-фактура ЭСФ к РН-7690 · Сеул Маркет','전자 세금계산서(ЭСФ) РН-7690 · 서울 마켓','ok'],
 ['14.12 12:00','1С → портал','Контрагент «Сувон · минимаркет»: новый договор','거래처 «수원 미니마켓»: 신규 계약','wr']
];

/* ================= СТРУКТУРА ================= */
const SEC=[
 {k:'own',ru:'Директору',ko:'대표',sub:[['dash','Пульт директора','대표 대시보드'],['anal','Аналитика: сроки, залежалые, топ','분석: 유통기한·장기재고·인기상품']]},
 {k:'crm',ru:'Продажи',ko:'영업',sub:[['clients','Клиенты и воронка продаж','거래처·영업 파이프라인'],['ccard','Карточка клиента и WhatsApp','거래처 카드·WhatsApp'],['calc','Калькулятор заказа','주문 계산기'],['docs','Счёт и накладная','청구서·출고 송장'],['pays','Оплаты и долги','결제·미수금']]},
 {k:'wh',ru:'Склад',ko:'창고',sub:[['wfun','Воронка склада','창고 진행 현황'],['recv','Приёмка контейнера · ТСД','컨테이너 입고 · PDA'],['pick','Сборка заказа · ТСД','주문 피킹 · PDA'],['map','Карта склада','창고 배치도'],['lots','Партии и сроки годности','로트·유통기한'],['inv','Инвентаризация','재고 실사'],['move','Перемещения','재고 이동'],['labels','Этикетки и штрихкоды','라벨·바코드']]},
 {k:'log',ru:'Доставка',ko:'배송',sub:[['deliv','Рейсы и логист','배차·물류 담당'],['drv','Телефон водителя','기사용 모바일']]},
 {k:'sys',ru:'1С и запуск',ko:'1С·도입',sub:[['c1','Обмен с 1С','1С 연동'],['launch','Стоимость и сроки','비용·일정']]}
];
const SECOF={},SUBN={},ALL=[];
function rebuildNames(){SEC.forEach(s=>s.sub.forEach(x=>{SECOF[x[0]]=s.k;SUBN[x[0]]=T(x[1],x[2]);if(ALL.indexOf(x[0])<0)ALL.push(x[0])}))}
rebuildNames();
const ROLES={
 'Директор':{ko:'대표',av:'ДР',avk:'대표',n:'Пак Мин Хо',nk:'박민호',note:'всё: пульт, продажи, склад, долги, аналитика, 1С',notek:'전체: 대시보드, 영업, 창고, 미수금, 분석, 1С',s:ALL.slice()},
 'Менеджер по продажам':{ko:'영업 담당',av:'МН',avk:'영업',n:'Айжан',nk:'아이잔',note:'клиенты, WhatsApp, калькулятор заказа, счета, оплаты',notek:'거래처, WhatsApp, 주문 계산기, 청구서, 결제',s:['clients','ccard','calc','docs','pays','lots','wfun','anal']},
 'Кладовщик':{ko:'창고 담당',av:'КЛ',avk:'창고',n:'Бахтияр',nk:'바흐티야르',note:'ТСД: приёмка, сборка, места, партии, инвентаризация',notek:'PDA: 입고, 피킹, 위치, 로트, 재고 실사',s:['pick','recv','wfun','map','lots','inv','move','labels']},
 'Логист · водитель':{ko:'물류·기사',av:'ЛГ',avk:'물류',n:'Нурлан',nk:'누를란',note:'рейсы, накладные, «взять оплату наличными», доставлено',notek:'배차, 송장, «현금 수금», 배송 완료',s:['drv','deliv','docs']},
 'Бухгалтер':{ko:'회계',av:'БХ',avk:'회계',n:'Гульнара',nk:'굴나라',note:'обмен с 1С, накладные и ЭСФ, оплаты и долги',notek:'1С 연동, 송장·전자 세금계산서, 결제·미수금',s:['c1','docs','pays','anal','clients']}
};
const rname=k=>T(k,ROLES[k].ko);
let role='Директор',cur='dash';
function allowed(k){return ROLES[role].s.indexOf(k)>=0}

/* ================= ЭКРАНЫ: директор ================= */
const SC={};
const stTag=o=>tag(stg(o.st),['rd','in','bl','in','in','wr','ok','ok'][o.st]);
const payTag=o=>o.paid?tag(T('оплачен','결제 완료'),'ok'):o.cons||termOf(o)==='cons'?tag(T('реализация','위탁'),'rd'):termOf(o)==='cash'&&o.st<7?tag(T('наличные при доставке','배송 시 현금'),'wr'):o.due?tag(T('ждём до ','입금 예정 ')+dd(o.due),'in'):tag(T('не оплачен','미결제'),'');

SC.dash=()=>{
 const sales=[41.2,38.7,44.9,47.3,52.8,49.6];const mon=['июл','авг','сен','окт','ноя','дек'],monk=['7월','8월','9월','10월','11월','12월'];
 const debt=ORD.reduce((s,o)=>s+debtOf(o),0);
 const stockMoney=ITEMS.reduce((s,it)=>s+stockOf(it.i)*it.c,0);
 const soon=LOTS.filter(l=>l.qty>0&&daysTo(l.exp)<=60);
 const soonMoney=soon.reduce((s,l)=>s+l.qty*ITEMS[l.i].c,0);
 const open=ORD.filter(o=>o.st<7);
 const top=ITEMS.map(it=>({it,v:ORD.reduce((s,o)=>s+o.lines.filter(l=>l[0]===it.i).reduce((a,l)=>a+l[1]*it.p,0),0)})).sort((a,b)=>b.v-a.v).slice(0,6);
 return head(T('Пульт директора','대표 대시보드'),T('Продажи, долги клиентов, деньги на складе и сроки годности — на одном экране. Цифры обновляются из заказов, склада и 1С.','매출, 거래처 미수금, 창고 재고 금액, 유통기한을 한 화면에서 봅니다. 주문·창고·1С 데이터로 자동 갱신됩니다.'))+
 strip([[T('Продажи, декабрь','12월 매출'),mln(sales[5]*1e6),T('план 55 млн','목표 55백만')],[T('Заказов в работе','진행 중 주문'),open.length,T('из них сборка ','피킹 중 ')+ORD.filter(o=>o.st===3).length],[T('Долги клиентов','거래처 미수금'),mln(debt),T('просрочено 1','연체 1건'),'bd'],[T('Деньги на складе','창고 재고 금액'),mln(stockMoney),T('по себестоимости','원가 기준')],[T('Срок ≤ 60 дней','유통기한 60일 이내'),soon.length+T(' парт.',' 로트'),mln(soonMoney),'wr']])+
 `<div class="g21"><div class="box"><h3>${T('Продажи по месяцам','월별 매출')}<small>${T('млн ₸','백만 ₸')}</small></h3>${sales.map((v,k)=>`<div style="display:grid;grid-template-columns:44px 1fr 60px;gap:8px;align-items:center;margin:5px 0"><span class="small">${T(mon[k],monk[k])}</span>${bar(v/60*100,k===5?'rd':'')}<span class="num rt">${v.toFixed(1)}</span></div>`).join('')}</div>
 <div class="box"><h3>${T('Что требует внимания','확인 필요 사항')}</h3>
  <div class="errmsg">${T('Кимчи 1 кг, партия П-2418: до конца срока 18 дней — 26 кор. Предложите сетям со скидкой.','배추김치 1kg, 로트 П-2418: 유통기한 18일 남음 — 26박스. 할인 판매 제안 필요.')}</div>
  <div class="wrmsg">${T('«Ханок»: заказ З-3403 доставлен 09.12, оплата после доставки ещё не пришла.','«하녹»: 주문 З-3403 12월 9일 배송 완료, 배송 후 결제 아직 미입금.')}</div>
  <div class="wrmsg">${T('Сборка З-3411 идёт дольше 3 часов — регламент нарушен.','З-3411 피킹이 3시간 넘게 진행 중 — 기준 초과.')}</div>
  <div class="okmsg">${T('Контейнер KR-2512 пришёл сегодня: 6 позиций, приёмка по ТСД.','컨테이너 KR-2512 오늘 도착: 6개 품목, PDA로 입고 중.')}</div>
 </div></div>
 <div class="g2"><div class="box"><h3>${T('Топ позиций в текущих заказах','현재 주문 인기 품목')}</h3>${tbl([T('Товар','상품'),T('>Сумма','>금액')],top.map(x=>`<tr><td>${iname2(x.it)}</td><td class="r">${fmt(x.v)}</td></tr>`))}</div>
 <div class="box"><h3>${T('Заказы по стадиям','단계별 주문')}</h3>${STG.map((s,k)=>{const n=ORD.filter(o=>o.st===k).length;return `<div style="display:grid;grid-template-columns:190px 1fr 28px;gap:8px;align-items:center;margin:4px 0"><span class="small">${stg(k)}</span>${bar(n/6*100,k===5?'wr':'')}<span class="num rt">${n}</span></div>`}).join('')}
 <div class="btns"><button class="bt p" onclick="go('clients')">${T('Открыть воронку продаж','영업 파이프라인 열기')}</button><button class="bt" onclick="go('pays')">${T('Долги клиентов','거래처 미수금')}</button></div></div></div>`;
};

SC.anal=()=>{
 const soon=LOTS.filter(l=>l.qty>0&&daysTo(l.exp)<=90).sort((a,b)=>a.exp-b.exp);
 const slow=[[7,95],[15,71],[23,64],[40,58],[38,52]];
 const groups=GR.map((g,k)=>({k,m:ITEMS.filter(it=>it.g===k).reduce((s,it)=>s+stockOf(it.i)*it.c,0)}));
 const total=groups.reduce((s,x)=>s+x.m,0);
 return head(T('Аналитика','분석'),T('Что подходит к концу срока, что лежит без движения, сколько денег в каждой группе товара.','유통기한 임박 상품, 장기 미판매 상품, 품목군별 재고 금액을 확인합니다.'))+
 said('Нам надо и хорошо, и просто: чем проще, тем лучше.','좋으면서도 단순해야 합니다. 단순할수록 좋습니다.','Поэтому аналитика — три таблицы, без сложных отчётов.','그래서 분석 화면은 복잡한 보고서 대신 표 세 개로 구성했습니다.')+
 `<div class="box"><h3>${T('Сроки годности: ближайшие 90 дней','유통기한: 90일 이내')}<small>${T('FEFO — первым уходит то, у чего срок раньше','FEFO — 유통기한이 빠른 것부터 출고')}</small></h3>${tbl([T('Товар','상품'),T('Партия','로트'),T('Место','위치'),T('>Кор','>박스'),T('>На сумму','>금액'),T('Срок','기한')],soon.map(l=>{const it=ITEMS[l.i];return `<tr><td>${iname2(it)}</td><td class="mono">${l.id}</td><td class="mono">${l.pal}</td><td class="r">${l.qty}</td><td class="r">${fmt(l.qty*it.c)}</td><td>${expTag(l)}</td></tr>`}))}</div>
 <div class="g2"><div class="box"><h3>${T('Залежалые: без движения','장기 미판매 재고')}<small>${T('дней без отгрузки','미출고 일수')}</small></h3>${tbl([T('Товар','상품'),T('>Дней','>일'),T('>Деньги','>금액')],slow.map(x=>{const it=ITEMS[x[0]];return `<tr><td>${iname2(it)}</td><td class="r">${x[1]}</td><td class="r">${fmt(stockOf(it.i)*it.c)}</td></tr>`}))}</div>
 <div class="box"><h3>${T('Деньги на складе по группам','품목군별 재고 금액')}<small>${mln(total)}</small></h3>${groups.map(x=>`<div style="display:grid;grid-template-columns:150px 1fr 90px;gap:8px;align-items:center;margin:6px 0"><span class="small">${gname(x.k)}</span>${bar(pct(x.m,total)*2.2)}<span class="num rt">${mln(x.m)}</span></div>`).join('')}</div></div>`;
};

/* ================= ЭКРАНЫ: продажи ================= */
SC.clients=()=>{
 const cols=[0,1,2,3,5,6];
 return head(T('Клиенты и воронка продаж','거래처·영업 파이프라인'),T('Каждая заявка из WhatsApp — карточка заказа. Видно, на какой стадии заказ и кто за него отвечает.','WhatsApp으로 들어온 주문마다 주문 카드가 생깁니다. 주문 단계와 담당자를 바로 확인할 수 있습니다.'))+
 `<div class="kan" style="--cols:6">${cols.map(k=>`<div class="kcol"><h4>${stg(k)}<span>${ORD.filter(o=>o.st===k||(k===3&&o.st===4)).length}</span></h4>${ORD.filter(o=>o.st===k||(k===3&&o.st===4)).map(o=>`<div class="kc ${o.late?'late':''} ${termOf(o)==='cash'?'cash':''}" onclick="SELO='${o.id}';SELC=${o.c};go('docs')"><b>${o.id}</b>${esc(CL[o.c].n)}<span>${fmt(ordSum(o))} ₸ · ${ordBoxes(o)} ${T('кор','박스')}</span><span>${termName(termOf(o))}</span></div>`).join('')}</div>`).join('')}</div>
 <div class="box"><h3>${T('Клиенты','거래처')}<small>${CL.length} ${T('из 140 активных','/ 활성 140곳')}</small></h3>${tbl([T('Клиент','거래처'),T('Город','도시'),T('Условия оплаты','결제 조건'),T('>Долг','>미수금'),T('>Лимит','>한도'),''],CL.map(c=>{const d=ORD.filter(o=>o.c===c.i).reduce((s,o)=>s+debtOf(o),0);return `<tr onclick="SELC=${c.i};go('ccard')"><td><b>${esc(c.n)}</b><div class="small muted">${esc(c.who)} · ${c.ph}</div></td><td>${cityName(c.city)}</td><td>${tag(termName(c.term),TERMS[c.term].c)}${c.days?` <span class="small muted">${c.days} ${T('дн.','일')}</span>`:''}</td><td class="r">${d?fmt(d):'—'}</td><td class="r">${c.lim?fmt(c.lim):'—'}</td><td><button class="bt s" onclick="event.stopPropagation();SELC=${c.i};go('ccard')">${T('Карточка','카드')}</button></td></tr>`}))}</div>`;
};

SC.ccard=()=>{
 const c=CL[SELC]||CL[0];const os=ORD.filter(o=>o.c===c.i);const d=os.reduce((s,o)=>s+debtOf(o),0);
 const msgs=(WA[c.i]||[['in','09:00','Здравствуйте! Пришлите, пожалуйста, прайс на январь.','안녕하세요! 1월 가격표 보내 주세요.']]);
 return head(esc(c.n),T('Карточка клиента: условия, долг, история заказов и вся переписка WhatsApp в одном месте.','거래처 카드: 결제 조건, 미수금, 주문 이력, WhatsApp 대화를 한곳에서 봅니다.'))+
 `<div class="btns" style="margin:-6px 0 12px">${CL.map(x=>`<button class="bt s ${x.i===c.i?'p':''}" onclick="SELC=${x.i};build()">${esc(x.n.split(' · ')[0])}</button>`).join('')}</div>
 <div class="g12"><div class="box"><h3>${T('Условия','조건')}</h3><div class="kv"><span>${T('Контакт','담당자')}</span><b>${esc(c.who)} · ${c.ph}</b><span>${T('Город','도시')}</span><b>${cityName(c.city)}</b><span>${T('Оплата','결제')}</span><b>${termName(c.term)}${c.days?' · '+c.days+T(' дн.','일'):''}</b><span>${T('Кредитный лимит','신용 한도')}</span><b>${c.lim?tg(c.lim):'—'}</b><span>${T('Долг сейчас','현재 미수금')}</span><b>${d?tg(d):'—'}</b><span>${T('Клиент с','거래 시작')}</span><b>${c.since}</b></div>
  <div class="btns"><button class="bt r" onclick="newOrderFor(${c.i})">${T('Новый заказ в калькуляторе','계산기에서 새 주문')}</button></div></div>
 <div class="box"><h3>WhatsApp<small>${T('переписка привязана к клиенту','거래처별 대화 자동 연결')}</small></h3><div class="wa">${msgs.map(m=>`<div class="msg ${m[0]==='me'?'me':''}">${esc(T(m[2],m[3]))}<small>${m[1]}</small></div>`).join('')}${os.filter(o=>o.inv).slice(0,1).map(o=>`<div class="msg me doc">${T('Счёт','청구서')} ${o.inv} · PDF · ${tg(ordSum(o))}<small>${T('отправлено из системы','시스템에서 발송')}</small></div>`).join('')}</div>
  <div class="btns"><button class="bt" onclick="waSend(${c.i})">${T('Ответить шаблоном «принято»','«접수 완료» 템플릿으로 답장')}</button></div></div></div>
 <div class="box"><h3>${T('Заказы клиента','거래처 주문')}</h3>${tbl([T('Заказ','주문'),T('Дата','날짜'),T('Стадия','단계'),T('Оплата','결제'),T('>Сумма','>금액')],os.map(o=>`<tr onclick="SELO='${o.id}';go('docs')"><td class="mono">${o.id}</td><td>${o.dt}</td><td>${stTag(o)}</td><td>${payTag(o)}</td><td class="r">${fmt(ordSum(o))}</td></tr>`))}</div>`;
};

let CALC={c:0,g:0,lines:{},q:''};
SC.calc=()=>{
 const c=CL[CALC.c];const list=ITEMS.filter(it=>it.g===CALC.g);
 const ln=Object.entries(CALC.lines).map(([i,q])=>[+i,q]);const sum=ln.reduce((s,l)=>s+ITEMS[l[0]].p*l[1],0);
 return head(T('Калькулятор заказа','주문 계산기'),T('Менеджер выбирает позиции из номенклатуры — сразу видит остаток, партию и срок годности. Одна кнопка: счёт на оплату и расходная накладная, клиенту в WhatsApp.','영업 담당자가 품목을 고르면 재고·로트·유통기한이 바로 보입니다. 버튼 하나로 청구서와 출고 송장이 만들어져 WhatsApp으로 발송됩니다.'))+
 said('Менеджер накликал то, что нужно, нажал одну кнопку — и клиенту полетели документы.','담당자가 필요한 품목을 클릭하고 버튼 하나만 누르면 거래처에 서류가 바로 갑니다.')+
 `<div class="box"><div class="kv"><span>${T('Клиент','거래처')}</span><select class="pin" style="margin:0" onchange="CALC.c=+this.value;build()">${CL.map(x=>`<option value="${x.i}" ${x.i===CALC.c?'selected':''}>${esc(x.n)}</option>`).join('')}</select><span>${T('Условия','조건')}</span><b>${termName(c.term)}${c.lim?' · '+T('лимит ','한도 ')+tg(c.lim):''}</b></div></div>
 <div class="g21 calc"><div class="box"><h3>${T('Номенклатура','품목')}<small>${T('остаток · ближайшая партия по сроку','재고 · 유통기한이 가장 빠른 로트')}</small></h3>
  <div class="btns" style="margin:0 0 8px">${GR.map((g,k)=>`<button class="bt s ${k===CALC.g?'p':''}" onclick="CALC.g=${k};build()">${gname(k)}</button>`).join('')}</div>
  ${tbl([T('Товар','상품'),T('>Цена/кор','>박스 단가'),T('>Остаток','>재고'),T('Ближайший срок','최단 유통기한'),T('Кол-во, кор','수량(박스)')],list.map(it=>{const f=fefo(it.i);const q=CALC.lines[it.i]||0;return `<tr><td>${iname2(it)}<div class="small muted mono">${it.art} · ${it.box} ${T('шт в кор','개입')}</div></td><td class="r">${fmt(it.p)}</td><td class="r">${stockOf(it.i)}</td><td>${f?expTag(f)+' <span class="small muted mono">'+f.id+'</span>':'—'}</td><td><span class="qty"><button onclick="cq(${it.i},-1)">−</button><b>${q}</b><button onclick="cq(${it.i},1)">+</button></span></td></tr>`}))}</div>
 <div class="box"><h3>${T('Заказ','주문')}<small>${esc(c.n)}</small></h3>${ln.length?ln.map(l=>{const it=ITEMS[l[0]];const over=l[1]>stockOf(it.i);return `<div class="line"><span>${esc(iname(it))}${over?`<div class="small" style="color:var(--bad)">${T('больше, чем на складе','재고 초과')}</div>`:''}</span><b class="num">${l[1]} × ${fmt(it.p)}</b></div>`}).join(''):`<div class="muted small">${T('Добавьте позиции слева.','왼쪽에서 품목을 추가하세요.')}</div>`}
  <div class="total"><span>${T('Итого','합계')}</span><span class="num">${tg(sum)}</span></div>
  ${c.lim&&sum>c.lim?`<div class="errmsg">${T('Сумма выше кредитного лимита клиента — нужно согласование директора.','거래처 신용 한도 초과 — 대표 승인 필요.')}</div>`:''}
  <button class="bigb" onclick="calcMake()">${T('Счёт + накладная → WhatsApp','청구서 + 송장 → WhatsApp')}</button>
  <div class="small muted" style="margin-top:8px">${T('Цены — из прайса клиента; партии подбираются по сроку (FEFO); документы уходят в 1С.','단가는 거래처 가격표 기준, 로트는 유통기한 순(FEFO)으로 배정, 서류는 1С로 전송됩니다.')}</div></div></div>`;
};

SC.docs=()=>{
 const o=ordById(SELO)||ORD[3];const c=CL[o.c];
 const rows=o.lines.map((l,k)=>{const it=ITEMS[l[0]];const f=fefo(it.i);return `<tr><td>${k+1}</td><td>${esc(iname(it))}</td><td class="mono">${it.bc}</td><td class="mono">${f?f.id+' · '+dd(f.exp):'—'}</td><td class="r">${l[1]}</td><td class="r">${fmt(it.p)}</td><td class="r">${fmt(it.p*l[1])}</td></tr>`}).join('');
 return head(T('Счёт на оплату и расходная накладная','청구서·출고 송장'),T('Документы собираются из заказа автоматически: позиции, партии со сроками, сумма. Уходят клиенту в WhatsApp или PDF и в 1С для бухгалтерии.','서류는 주문 내용으로 자동 작성됩니다: 품목, 로트·유통기한, 금액. WhatsApp 또는 PDF로 거래처에 보내고, 회계용으로 1С에 전송됩니다.'))+
 `<div class="btns" style="margin:-6px 0 12px">${ORD.filter(x=>x.inv).slice(0,9).map(x=>`<button class="bt s ${x.id===o.id?'p':''}" onclick="SELO='${x.id}';build()">${x.id}</button>`).join('')}</div>
 <div class="path">${STG.map((s,k)=>`<div class="${k<o.st?'dn':k===o.st?'nw':''}"><b>${stg(k)}</b></div>`).join('')}</div>
 <div class="g21"><div class="doc"><h4>${T('Расходная накладная','출고 송장')} РН-${o.inv?o.inv.slice(3):'—'} · ${T('Счёт','청구서')} ${o.inv||'—'}</h4><div class="small">${T('Поставщик: ТОО «Арирам Трейд», Алматы · Покупатель:','공급자: TOO «아리람 트레이드», 알마티 · 구매자:')} ${esc(c.n)}, ${cityName(c.city)}</div>
  <table><thead><tr><th>№</th><th>${T('Товар','상품')}</th><th>${T('Штрихкод','바코드')}</th><th>${T('Партия · срок','로트 · 기한')}</th><th>${T('Кор','박스')}</th><th>${T('Цена','단가')}</th><th>${T('Сумма','금액')}</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="total" style="font-size:14px"><span>${T('Итого без НДС','합계')}</span><span class="num">${tg(ordSum(o))}</span></div><div class="small muted">${T('Условия оплаты: ','결제 조건: ')}${termName(termOf(o))}</div></div>
 <div class="box"><h3>${o.id}<small>${esc(c.n)}</small></h3><div class="kv"><span>${T('Стадия','단계')}</span><b>${stTag(o)}</b><span>${T('Оплата','결제')}</span><b>${payTag(o)}</b><span>${T('Собирает','피킹 담당')}</span><b>${o.pk||'—'}</b><span>${T('Водитель','기사')}</span><b>${o.dr||'—'}</b></div>
  <div class="btns">${orderActions(o)}</div></div></div>`;
};
function orderActions(o){const b=[];
 if(o.st===0)b.push(`<button class="bt r" onclick="mkInv('${o.id}')">${T('Выставить счёт','청구서 발행')}</button>`);
 if(o.st===1)b.push(`<button class="bt r" onclick="approve('${o.id}')">${termOf(o)==='pre'?T('Оплата пришла → к отгрузке','입금 확인 → 출고 승인'):T('Согласовать к отгрузке','출고 승인')}</button>`);
 if(o.st===2)b.push(`<button class="bt r" onclick="toPick('${o.id}')">${T('Передать на сборку','피킹 지시')}</button>`);
 if(o.st===3)b.push(`<button class="bt" onclick="PICK.id='${o.id}';PICK.done=[];PICK.err=0;go('pick')">${T('Открыть сборку на ТСД','PDA 피킹 열기')}</button>`);
 if(o.st===4)b.push(`<button class="bt r" onclick="ship('${o.id}')">${T('Отгрузить водителю','기사에게 출고')}</button>`);
 if(o.st===5)b.push(`<button class="bt r" onclick="deliver('${o.id}')">${T('Отметить «доставлено»','«배송 완료» 처리')}</button>`);
 if(o.st===6&&!o.paid)b.push(`<button class="bt r" onclick="payIn('${o.id}')">${T('Оплата получена','입금 확인')}</button>`);
 b.push(`<button class="bt" onclick="sendDocs('${o.id}')">${T('Отправить в WhatsApp','WhatsApp 발송')}</button>`);
 return b.join('')}

SC.pays=()=>{
 const deb=ORD.filter(o=>debtOf(o)>0);const byT=Object.keys(TERMS).map(k=>({k,s:deb.filter(o=>(o.cons?'cons':termOf(o))===k).reduce((a,o)=>a+debtOf(o),0)}));
 return head(T('Оплаты и долги','결제·미수금'),T('Кто оплатил, кто не доплатил и когда ждём деньги. Пять схем оплаты в одной таблице.','누가 결제했고 누가 미납인지, 언제 입금 예정인지 확인합니다. 결제 방식 5가지를 한 표에서 관리합니다.'))+
 said('Предоплата 100%, оплата после доставки, наличные водителю, безнал с датой, несколько клиентов под реализацию — всё это надо отслеживать.','100% 선불, 배송 후 결제, 기사 현금 수금, 입금일 지정 계좌이체, 일부 위탁 판매까지 모두 관리해야 합니다.')+
 strip(byT.map(x=>[termName(x.k),x.s?mln(x.s):'—','',x.k==='cons'?'wr':'']))+
 `<div class="box"><h3>${T('Ожидаем оплату','입금 대기')}</h3>${tbl([T('Заказ','주문'),T('Клиент','거래처'),T('Схема','방식'),T('Стадия','단계'),T('Ждём','예정일'),T('>Сумма','>금액'),''],deb.map(o=>{const late=o.st>=6&&!o.due&&termOf(o)==='post';return `<tr class="${late?'sel':''}"><td class="mono">${o.id}</td><td>${esc(CL[o.c].n)}</td><td>${tag(termName(o.cons?'cons':termOf(o)),TERMS[o.cons?'cons':termOf(o)].c)}</td><td>${stg(o.st)}</td><td>${o.due?dd(o.due):termOf(o)==='cash'?T('при доставке','배송 시'):o.cons?T('по продаже','판매 후'):late?`<b style="color:var(--bad)">${T('просрочено','연체')}</b>`:T('после доставки','배송 후')}</td><td class="r">${fmt(debtOf(o))}</td><td><button class="bt s" onclick="payIn('${o.id}')">${T('Оплачено','입금')}</button></td></tr>`}))}</div>
 ${hint(T('Менеджер отмечает, кто и как платит; водитель видит «взять наличные»; бухгалтер получает поступления из 1С. Под реализацию — отдельный учёт: сколько продано и сколько вернуть.','영업 담당자는 결제 방식을 표시하고, 기사는 «현금 수금»을 보고, 회계는 1С에서 입금 내역을 받습니다. 위탁 판매는 판매 수량과 반품 수량을 따로 관리합니다.'))}`;
};

/* ================= ЭКРАНЫ: склад ================= */
SC.wfun=()=>{
 const cols=[2,3,4,5];
 return head(T('Воронка склада','창고 진행 현황'),T('На склад приходит только согласованный заказ. Кладовщик собирает по ТСД, отгружает водителю — статус видят менеджер и клиент.','창고에는 승인된 주문만 들어옵니다. 창고 담당자가 PDA로 피킹 후 기사에게 출고하면 영업 담당자와 거래처가 상태를 바로 봅니다.'))+
 `<div class="kan" style="--cols:4">${cols.map(k=>`<div class="kcol"><h4>${stg(k)}<span>${ORD.filter(o=>o.st===k).length}</span></h4>${ORD.filter(o=>o.st===k).map(o=>`<div class="kc ${o.late?'late':''}" onclick="SELO='${o.id}';go('docs')"><b>${o.id}</b>${esc(CL[o.c].n)}<span>${ordBoxes(o)} ${T('кор','박스')} · ${o.lines.length} ${T('поз.','품목')}</span>${o.pk?`<span>${T('собирает','피킹')}: ${o.pk}</span>`:''}${o.late?`<span style="color:var(--bad)">${T('дольше регламента','기준 시간 초과')}</span>`:''}</div>`).join('')}</div>`).join('')}</div>
 <div class="g3"><div class="box"><h3>${T('Сегодня собрано','오늘 피킹')}</h3><b class="num" style="font-size:26px">312 ${T('кор','박스')}</b><div class="small muted">${T('14 заказов · ошибок скана 2 · пересорт 0','주문 14건 · 스캔 오류 2 · 오출고 0')}</div></div>
 <div class="box"><h3>${T('Среднее время сборки','평균 피킹 시간')}</h3><b class="num" style="font-size:26px">38 ${T('мин','분')}</b><div class="small muted">${T('регламент — до 3 часов','기준 — 3시간 이내')}</div></div>
 <div class="box"><h3>${T('Ошибки до клиента','거래처 도달 오류')}</h3><b class="num" style="font-size:26px">0</b><div class="small muted">${T('недовложение и пересорт ловит скан','누락·오출고는 스캔 단계에서 차단')}</div></div></div>`;
};

SC.recv=()=>{
 const L=CONT.lines;const n=L.filter((l,k)=>CONT.got[k]).length;
 const k0=L.findIndex((l,k)=>!CONT.got[k]);const it=k0>=0?ITEMS[L[k0][0]]:null;
 return head(T('Приёмка контейнера · ТСД','컨테이너 입고 · PDA'),T('Контейнер принимается по штрихкодам, а не по распечаткам. Для каждой партии кладовщик вводит срок годности — так у одного штрихкода появляются разные партии.','컨테이너는 출력물이 아니라 바코드로 입고합니다. 로트마다 유통기한을 입력하므로 같은 바코드라도 로트별로 구분됩니다.'))+
 said('Как минимизировать ошибки работников склада: не доложили коробку, пересорт.','창고 직원의 실수를 어떻게 줄일 수 있나요? 박스 누락이나 오출고 같은 것이요.','При приёмке количество сверяется с инвойсом, расхождение видно сразу — до того, как товар ушёл на место.','입고 시 인보이스와 수량을 대조하므로 적치 전에 차이를 바로 확인할 수 있습니다.')+
 `<div class="phwrap"><div class="phone tsd"><div class="pst"><span>TSD-02</span><span>${T('Wi-Fi склада','창고 Wi-Fi')}</span></div><div class="phd"><b>${T('Приёмка','입고')} ${CONT.id}</b><small>${T(CONT.from,'부산 → 알마티')} · ${n}/${L.length}</small></div><div class="pbody">
  ${CONT.done?`<div class="okmsg">${T('Контейнер принят. Партии на местах, документ ушёл в 1С.','컨테이너 입고 완료. 로트 적치 완료, 문서가 1С로 전송되었습니다.')}</div>`:it?`<div class="scanbox"><b>${it.bc}</b>${esc(iname(it))}<div class="small muted">${T('ожидается','예정')} ${L[k0][1]} ${T('кор','박스')}</div></div>
   <label class="small">${T('Срок годности партии','로트 유통기한')}</label><input class="pin" id="expin" value="${dd(addD(it.shelf*30))}">
   <button class="bigb" onclick="recvScan(${k0},0)">${T('Сканировать · количество сходится','스캔 · 수량 일치')}</button>
   <button class="bigb g" onclick="recvScan(${k0},1)">${T('Сканировать · не хватает 2 кор','스캔 · 2박스 부족')}</button>`:`<button class="bigb p" onclick="recvDone()">${T('Закрыть приёмку и разместить','입고 마감 및 적치')}</button>`}
  ${CONT.err?`<div class="wrmsg">${T('Расхождений: ','차이: ')}${CONT.err} — ${T('акт поставщику сформирован','공급사용 확인서 작성')}</div>`:''}
 </div></div>
 <div class="box"><h3>${T('Инвойс контейнера','컨테이너 인보이스')}<small>${CONT.id} · ${CONT.dt}</small></h3>${tbl([T('Товар','상품'),T('>Ожидается','>예정'),T('>Принято','>입고'),T('Срок партии','로트 기한'),T('Место','위치')],L.map((l,k)=>{const it=ITEMS[l[0]];const g=CONT.got[k];return `<tr class="${g&&g<l[1]?'sel':''}"><td>${iname2(it)}</td><td class="r">${l[1]}</td><td class="r">${g||'—'}</td><td>${CONT.exp[k]||'—'}</td><td class="mono">${g?'1'+GR[it.g].z+'-'+(30+k):'—'}</td></tr>`}))}
 ${hint(T('Раньше: менеджер заводит инвойс в 1С, склад считает по бумаге. Теперь: инвойс загружается в систему, ТСД сверяет каждую коробку, партия со сроком сразу получает паллетное место.','기존: 영업 담당자가 1С에 인보이스를 입력하고 창고는 종이로 수량 확인. 변경 후: 인보이스를 시스템에 올리면 PDA가 박스마다 대조하고, 유통기한이 있는 로트에 바로 팔레트 위치가 배정됩니다.'))}</div></div>`;
};

function pickOrd(){return ordById(PICK.id)&&ordById(PICK.id).st===3?ordById(PICK.id):ORD.find(o=>o.st===3)}
SC.pick=()=>{
 const o=pickOrd();
 if(!o)return head(T('Сборка заказа · ТСД','주문 피킹 · PDA'),T('Сейчас нет заказов на сборке.','현재 피킹할 주문이 없습니다.'))+`<div class="box">${T('Заказы на сборку появятся, когда менеджер передаст их на склад. Пример: откройте «Воронку склада».','영업 담당자가 창고로 넘기면 피킹 주문이 표시됩니다. «창고 진행 현황»을 열어 보세요.')}<div class="btns"><button class="bt" onclick="go('wfun')">${T('Воронка склада','창고 진행 현황')}</button></div></div>`;
 const route=o.lines.map((l,k)=>({k,l,it:ITEMS[l[0]],lot:fefo(l[0])})).sort((a,b)=>(a.lot?a.lot.pal:'').localeCompare(b.lot?b.lot.pal:''));
 const nx=route.find(x=>PICK.done.indexOf(x.k)<0);
 return head(T('Сборка заказа · ТСД','주문 피킹 · PDA'),T('ТСД ведёт по маршруту мест и подсказывает партию с ближайшим сроком. Не тот товар или не то количество — дальше не пустит.','PDA가 위치 순서대로 안내하고 유통기한이 가장 빠른 로트를 알려 줍니다. 상품이나 수량이 틀리면 다음 단계로 넘어가지 않습니다.'))+
 `<div class="phwrap"><div class="phone tsd"><div class="pst"><span>TSD-01</span><span>${PICK.done.length}/${route.length}</span></div><div class="phd"><b>${o.id} · ${esc(CL[o.c].n.split(' · ')[0])}</b><small>${ordBoxes(o)} ${T('кор','박스')} · ${T('маршрут по местам','위치 순 경로')}</small></div><div class="pbody">
  ${nx?`<div class="pc"><span>${T('Иди к месту','이동 위치')}</span><b class="mono" style="font-size:22px">${nx.lot?nx.lot.pal:'—'}</b><span>${esc(iname(nx.it))}</span></div>
   <div class="scanbox"><b>${nx.l[1]} ${T('кор','박스')}</b>${T('партия','로트')} ${nx.lot?nx.lot.id+' · '+T('срок ','기한 ')+dd(nx.lot.exp):'—'}<div class="small muted">FEFO: ${T('берите эту партию — у неё срок раньше','이 로트를 먼저 — 유통기한이 가장 빠름')}</div></div>
   ${PICK.last?`<div class="errmsg">${PICK.last}</div>`:''}
   <button class="bigb" onclick="pickScan()">${T('Скан: товар и количество верны','스캔: 상품·수량 일치')}</button>
   <button class="bigb g" onclick="pickWrong()">${T('Скан: взял не тот товар','스캔: 다른 상품 선택')}</button>`:`<div class="okmsg">${T('Все позиции собраны со сканом. Ошибок поймано: ','모든 품목 스캔 완료. 차단된 오류: ')}${PICK.err}</div><button class="bigb p" onclick="picked('${o.id}')">${T('Собрано → в зону отгрузки','피킹 완료 → 출고 구역')}</button>`}
 </div></div>
 <div class="box"><h3>${T('Маршрут сборки','피킹 경로')}<small>${o.id}</small></h3>${tbl([T('Место','위치'),T('Товар','상품'),T('Партия · срок','로트 · 기한'),T('>Кор','>박스'),''],route.map(x=>`<tr class="${PICK.done.indexOf(x.k)>=0?'':x===nx?'sel':''}"><td class="mono">${x.lot?x.lot.pal:'—'}</td><td>${iname2(x.it)}</td><td>${x.lot?`<span class="mono">${x.lot.id}</span> ${expTag(x.lot)}`:'—'}</td><td class="r">${x.l[1]}</td><td>${PICK.done.indexOf(x.k)>=0?tag(T('собрано','완료'),'ok'):''}</td></tr>`))}
 ${hint(T('Менеджер выписал накладную — кладовщик собирает по ТСД. Пересорт и недовложение блокируются сканом, каждая ошибка видна в отчёте по сотруднику.','영업 담당자가 송장을 발행하면 창고 담당자가 PDA로 피킹합니다. 오출고와 누락은 스캔으로 차단되고, 오류는 직원별 보고서에 남습니다.'))}</div></div>`;
};

function zoneSvg(fl){const zs=GR.map((g,k)=>({g,k})).filter(x=>x.g.fl===fl);
 const W=760,H=fl===1?250:170;let x=14;const pos=[];
 const box=(lbl,lb2,xx,y,w,h,col,on)=>`<g class="zone" ${on||''}><rect class="zr" x="${xx}" y="${y}" width="${w}" height="${h}" fill="${col}" stroke="#14213d" stroke-width="1.5" rx="6"/><text x="${xx+10}" y="${y+22}" font-size="13" font-weight="700" fill="#14213d">${lbl}</text><text x="${xx+10}" y="${y+40}" font-size="11" fill="#5d6676">${lb2}</text></g>`;
 let s=`<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:820px;display:block" role="img" aria-label="map">`;
 const w=fl===1?172:300;
 zs.forEach((z,i)=>{const pl=LOTS.filter(l=>l.pal.slice(0,2)===String(fl)+z.g.z&&l.qty>0).length;s+=box(z.g.z+' · '+esc(gname(z.k)),pl+T(' паллет',' 팔레트'),x,14,w,H-90,i%2?'#eef1f7':'#f6f2e8',`onclick="MAPZ='${z.g.z}';build()"`);x+=w+12});
 if(fl===1){s+=box(T('R · приёмка','R · 입고'),T('контейнер','컨테이너'),14,H-66,220,52,'#fbe6e3');s+=box(T('S · отгрузка','S · 출고'),T('собранные заказы','피킹 완료 주문'),246,H-66,220,52,'#ddefe3');s+=box(T('Холодная зона','냉장 구역'),T('кимчи, молоко','김치, 우유'),478,H-66,268,52,'#e1ecf8')}
 else s+=box(T('Лестница / подъёмник','계단 / 리프트'),'',14,H-66,220,52,'#efede7');
 return s+'</svg>'}
let MAPZ='A';
SC.map=()=>{
 const gz=GR.findIndex(g=>g.z===MAPZ);const lots=LOTS.filter(l=>l.pal.slice(1,2)===MAPZ);
 return head(T('Карта склада','창고 배치도'),T('2 000 м², два этажа. Стеллажей нет — паллеты стоят по зонам, у каждого паллетного места свой код и штрихкод. Нажмите на зону.','2,000㎡, 2개 층. 랙 없이 구역별로 팔레트를 놓고, 팔레트 위치마다 코드와 바코드를 부여합니다. 구역을 클릭하세요.'))+
 said('Мы сами распределяем примерно: здесь лапша, там косметика, на втором этаже хозтовары.','지금은 대략 나눠 놓았어요. 여기는 라면, 저기는 화장품, 2층은 생활용품.','Оставляем вашу логику зон, но даём каждому паллетному месту адрес — товар ищется по коду, а не по памяти.','기존 구역 방식은 그대로 두고 팔레트 위치마다 주소를 부여합니다. 기억이 아니라 코드로 상품을 찾습니다.')+
 `<div class="wmap"><div class="small muted" style="padding:8px 12px 0">${T('1 этаж','1층')}</div>${zoneSvg(1)}<div class="small muted" style="padding:0 12px">${T('2 этаж','2층')}</div>${zoneSvg(2)}</div>
 <div class="box" style="margin-top:16px"><h3>${T('Зона','구역')} ${MAPZ} · ${gname(gz)}<small>${lots.length} ${T('паллетных мест занято','팔레트 위치 사용 중')}</small></h3><div class="pals">${lots.map(l=>{const d=daysTo(l.exp);return `<div class="pal ${d<=30?'exp':d<=60?'soon':''}" onclick="lotInfo('${l.id}')"><b>${l.pal}</b>${esc(iname(ITEMS[l.i]).slice(0,26))}<div class="small muted">${l.qty} ${T('кор','박스')} · ${dd(l.exp)}</div></div>`}).join('')}${[1,2,3].map(k=>`<div class="pal em"><b>${(GR[gz].fl)}${MAPZ}-${40+k}</b>${T('свободно','비어 있음')}</div>`).join('')}</div></div>`;
};

SC.lots=()=>{
 const rows=LOTS.filter(l=>l.qty>0).sort((a,b)=>a.exp-b.exp).slice(0,30);
 return head(T('Партии и сроки годности','로트·유통기한'),T('Один штрихкод — несколько партий с разными сроками. Отгружается партия, у которой срок раньше (FEFO).','바코드 하나에 유통기한이 다른 로트가 여러 개 있을 수 있습니다. 유통기한이 빠른 로트부터 출고합니다(FEFO).'))+
 said('У них есть штрихкод, но партии разные — как это функционально сделать?','바코드는 같은데 로트가 다르면 기능적으로 어떻게 구분하나요?','Партию создаёт приёмка: штрихкод + срок годности + паллетное место. Дальше система сама предлагает, какую брать.','로트는 입고 시 생성됩니다: 바코드 + 유통기한 + 팔레트 위치. 이후 어떤 로트를 꺼낼지 시스템이 알려 줍니다.')+
 strip([[T('Партий на складе','창고 로트'),LOTS.filter(l=>l.qty>0).length,''],[T('Срок ≤ 30 дней','30일 이내'),LOTS.filter(l=>l.qty>0&&daysTo(l.exp)<=30).length,T('отгрузка с согласованием','승인 후 출고'),'bd'],[T('Срок ≤ 60 дней','60일 이내'),LOTS.filter(l=>l.qty>0&&daysTo(l.exp)<=60&&daysTo(l.exp)>30).length,T('предложить со скидкой','할인 판매 제안'),'wr']])+
 `<div class="box">${tbl([T('Партия','로트'),T('Товар','상품'),T('Штрихкод','바코드'),T('Место','위치'),T('Принята','입고일'),T('>Кор','>박스'),T('Срок','유통기한')],rows.map(l=>{const it=ITEMS[l.i];return `<tr onclick="lotInfo('${l.id}')"><td class="mono">${l.id}</td><td>${iname2(it)}</td><td class="mono small">${it.bc}</td><td class="mono">${l.pal}</td><td>${dd(l.rcv)}</td><td class="r">${l.qty}</td><td>${expTag(l)}</td></tr>`}))}</div>`;
};

SC.inv=()=>{
 const tot=ZINV.reduce((s,z)=>s+z.pl,0),dn=ZINV.reduce((s,z)=>s+z.done,0);
 return head(T('Инвентаризация','재고 실사'),T('По зонам, без остановки склада: зона считается со сканом, пока другие работают. Расхождения — в акт и в 1С.','창고 운영을 멈추지 않고 구역별로 실사합니다. 한 구역을 스캔하는 동안 다른 구역은 계속 작업합니다. 차이는 확인서와 1С에 반영됩니다.'))+
 strip([[T('Паллетных мест','팔레트 위치'),tot,''],[T('Посчитано','실사 완료'),dn,pct(dn,tot)+'%','gd'],[T('Расхождений','차이'),ZINV.reduce((s,z)=>s+z.diff,0),'','wr']])+
 `<div class="box">${tbl([T('Зона','구역'),T('Группа','품목군'),T('Прогресс','진행'),T('>Мест','>위치'),T('>Расх.','>차이'),''],ZINV.map((z,k)=>`<tr><td class="mono">${z.z}</td><td>${gname(k)}</td><td style="min-width:140px">${bar(pct(z.done,z.pl),z.done>=z.pl?'ok':'')}</td><td class="r">${z.done}/${z.pl}</td><td class="r">${z.diff}</td><td><button class="bt s" onclick="invStep(${k})">${T('+ скан мест','+ 위치 스캔')}</button></td></tr>`))}<div class="btns"><button class="bt r" onclick="invAct()">${T('Провести акт и отправить в 1С','확인서 처리 후 1С 전송')}</button></div></div>`;
};

SC.move=()=>head(T('Перемещения','재고 이동'),T('Из зоны приёмки на паллетное место, между этажами, в холодную зону, в зону отгрузки. Каждое движение — со сканом места.','입고 구역에서 팔레트 위치로, 층간, 냉장 구역, 출고 구역으로의 이동. 모든 이동은 위치 스캔으로 기록됩니다.'))+
 `<div class="box">${tbl([T('Документ','문서'),T('Дата','날짜'),T('Откуда → куда','출발 → 도착'),T('Что','내용'),''],MOVES.map(m=>`<tr><td class="mono">${m[0]}</td><td>${m[1]}</td><td class="mono">${m[2]}</td><td>${esc(T(m[3],m[4]))}</td><td>${m[5]==='done'?tag(T('проведено','완료'),'ok'):tag(T('в процессе','진행 중'),'wr')}</td></tr>`))}<div class="btns"><button class="bt r" onclick="moveDo()">${T('Переместить кимчи в холодную зону','김치를 냉장 구역으로 이동')}</button></div></div>`;

SC.labels=()=>{
 const it=ITEMS[0],l=fefo(0);
 return head(T('Этикетки и штрихкоды','라벨·바코드'),T('Заводские штрихкоды остаются. Система печатает этикетку паллетного места и паллеты: товар, партия, срок, место.','제조사 바코드는 그대로 사용합니다. 시스템은 팔레트 위치 라벨과 팔레트 라벨(상품, 로트, 유통기한, 위치)을 출력합니다.'))+
 `<div class="g2"><div class="box"><h3>${T('Этикетка паллеты','팔레트 라벨')}</h3><div class="label"><div class="ln1">${esc(it.ru)}</div><div>${it.ko}</div><div class="cd"><span>${T('Партия','로트')} ${l.id}</span><span>${T('до','기한')} ${dd(l.exp)}</span></div><div class="cd"><span>${l.pal}</span><span>${l.qty} ${T('кор','박스')}</span></div><svg viewBox="0 0 300 46" width="100%" style="margin-top:6px">${Array.from({length:60},(_,k)=>`<rect x="${k*5}" y="0" width="${(k*7)%3+1}" height="40" fill="#111"/>`).join('')}</svg><div class="mono" style="text-align:center">${it.bc}</div></div><div class="btns"><button class="bt p" onclick="toast(T('Отправлено на термопринтер: 1 этикетка 100×70.','감열 프린터로 전송: 라벨 1장 100×70.'))">${T('Печать','인쇄')}</button></div></div>
 <div class="box"><h3>${T('Пакетная печать','일괄 인쇄')}</h3>${tbl([T('Что','항목'),T('>Шт','>수량'),''],[[T('Места зоны A','A구역 위치'),22],[T('Паллеты контейнера KR-2512','컨테이너 KR-2512 팔레트'),6],[T('Места 2 этажа','2층 위치'),18]].map(x=>`<tr><td>${x[0]}</td><td class="r">${x[1]}</td><td><button class="bt s" onclick="toast(T('В очереди печати: ','인쇄 대기: ')+${x[1]})">${T('Печать','인쇄')}</button></td></tr>`))}</div></div>
 ${hint(T('Оборудование: термопринтер этикеток 100×70 мм и 2–3 ТСД с Wi-Fi. Этикетка места клеится на пол или стойку один раз; этикетка паллеты печатается при приёмке контейнера. Если на коробке нет заводского штрихкода, система выдаёт свой.','장비: 100×70mm 라벨 감열 프린터와 Wi-Fi PDA 2–3대. 위치 라벨은 바닥이나 기둥에 한 번만 붙이고, 팔레트 라벨은 컨테이너 입고 시 출력합니다. 박스에 제조사 바코드가 없으면 시스템이 자체 바코드를 발급합니다.'))}`;
};

/* ================= ЭКРАНЫ: доставка ================= */
SC.deliv=()=>{
 const tr=ORD.filter(o=>o.st===4||o.st===5);
 return head(T('Рейсы и логист','배차·물류 담당'),T('Логист видит собранные заказы, ставит их в рейсы. У водителя свой вход: адреса, накладные и пометка «взять оплату наличными».','물류 담당자는 피킹 완료 주문을 배차에 배정합니다. 기사는 별도 로그인으로 주소, 송장, «현금 수금» 표시를 확인합니다.'))+
 `<div class="box">${tbl([T('Заказ','주문'),T('Клиент','거래처'),T('Город','도시'),T('Кор','박스'),T('Оплата','결제'),T('Водитель','기사'),T('Стадия','단계'),''],tr.map(o=>`<tr><td class="mono">${o.id}</td><td>${esc(CL[o.c].n)}</td><td>${cityName(CL[o.c].city)}</td><td class="num">${ordBoxes(o)}</td><td>${termOf(o)==='cash'?tag(T('взять наличными ','현금 수금 ')+fmt(ordSum(o)),'wr'):payTag(o)}</td><td>${o.dr||'—'}</td><td>${stTag(o)}</td><td>${o.st===4?`<button class="bt s r" onclick="ship('${o.id}')">${T('В рейс','배차')}</button>`:`<button class="bt s" onclick="deliver('${o.id}')">${T('Доставлено','배송 완료')}</button>`}</td></tr>`))}</div>
 ${hint(T('Межгород (Астана, Шымкент) — через транспортную компанию: номер накладной перевозчика хранится в заказе.','장거리(아스타나, 쉼켄트)는 운송사를 이용하며 운송장 번호를 주문에 저장합니다.'))}`;
};

SC.drv=()=>{
 const mine=ORD.filter(o=>o.st===5);
 return head(T('Телефон водителя','기사용 모바일'),T('Водитель видит свои адреса и сумму к получению. Нажал «доставлено» — менеджер и бухгалтер видят это сразу.','기사는 자기 배송지와 수금액을 봅니다. «배송 완료»를 누르면 영업 담당자와 회계가 바로 확인합니다.'))+
 `<div class="phwrap"><div class="phone"><div class="pst"><span>09:41</span><span>4G</span></div><div class="phd"><b>${T('Мои рейсы','내 배송')}</b><small>Нурлан · ${mine.length} ${T('адреса','곳')}</small></div><div class="pbody">
  ${mine.length?mine.map(o=>`<div class="pc"><b>${esc(CL[o.c].n)}</b><span>${cityName(CL[o.c].city)} · ${ordBoxes(o)} ${T('кор','박스')} · ${o.id}</span>${termOf(o)==='cash'?`<div class="wrmsg" style="margin:6px 0 0">${T('Взять оплату наличными: ','현금 수금: ')}<b>${tg(ordSum(o))}</b></div>`:''}<button class="bigb" onclick="deliver('${o.id}')">${T('Доставлено','배송 완료')}${termOf(o)==='cash'?T(', деньги получены',', 현금 수령'):''}</button></div>`).join(''):`<div class="okmsg">${T('Все адреса закрыты.','모든 배송 완료.')}</div>`}
 </div></div>
 <div class="box"><h3>${T('Что видит водитель','기사 화면 구성')}</h3><div class="kv"><span>${T('Адрес и контакт','주소·연락처')}</span><b>${T('из карточки клиента','거래처 카드에서')}</b><span>${T('Накладная','송장')}</span><b>${T('PDF в заказе — бумага не нужна','주문 내 PDF — 종이 불필요')}</b><span>${T('Наличные','현금')}</span><b>${T('сумма и отметка «получено»','금액 및 «수령» 표시')}</b><span>${T('Расхождение','차이 발생')}</span><b>${T('фото и комментарий клиента','사진 및 거래처 코멘트')}</b></div></div></div>`;
};

/* ================= ЭКРАНЫ: 1С и запуск ================= */
SC.c1=()=>head(T('Обмен с 1С','1С 연동'),T('Первичка — в системе, бухгалтерия — в 1С. Из 1С приходят номенклатура и остатки, в 1С уходят накладные и счета-фактуры. Протокол OData, обмен по расписанию и по кнопке.','1차 데이터는 시스템에, 회계는 1С에서 처리합니다. 1С에서 품목과 재고를 받고, 송장과 세금계산서를 1С로 보냅니다. OData 프로토콜, 예약 및 수동 연동.'))+
 said('Вся основная бухгалтерия ведётся в 1С — нам обязательно нужно решение для бухгалтерии.','주요 회계는 모두 1С에서 하므로 회계용 솔루션이 꼭 필요합니다.','Бухгалтер работает в 1С как раньше, но документы приходят сами — по каждой отгрузке.','회계 담당자는 기존처럼 1С를 사용하고, 출고마다 문서가 자동으로 들어옵니다.')+
 `<div class="g12"><div class="box"><h3>${T('Что куда','데이터 흐름')}</h3><div class="kv"><span>${T('1С → система','1С → 시스템')}</span><b>${T('номенклатура, цены, остатки, контрагенты','품목, 단가, 재고, 거래처')}</b><span>${T('Система → 1С','시스템 → 1С')}</span><b>${T('расходные накладные, счета на оплату, счета-фактуры (ЭСФ), поступления, акты инвентаризации','출고 송장, 청구서, 세금계산서(ЭСФ), 입고, 재고 실사 확인서')}</b><span>${T('Частота','주기')}</span><b>${T('каждые 15 минут и по кнопке','15분마다 + 수동')}</b></div><div class="btns"><button class="bt r" onclick="c1Sync()">${T('Обменяться сейчас','지금 연동')}</button></div></div>
 <div class="box"><h3>${T('Журнал обмена','연동 기록')}</h3>${tbl([T('Время','시간'),T('Направление','방향'),T('Что','내용'),''],C1.map(x=>`<tr><td class="mono">${x[0]}</td><td>${x[1]}</td><td>${esc(T(x[2],x[3]))}</td><td>${x[4]==='ok'?tag('ok','ok'):tag(T('проверить','확인'),'wr')}</td></tr>`))}</div></div>`;

SC.launch=()=>head(T('Стоимость и сроки','비용·일정'),T('Одна система: продажи (CRM), склад и обмен с 1С. Делаем под вашу работу, сервер и код передаём вам.','하나의 시스템: 영업(CRM), 창고, 1С 연동. 귀사 업무에 맞춰 개발하고 서버와 소스 코드를 이전해 드립니다.'))+
 `<div class="g2"><div class="box"><h3>${T('Стоимость','비용')}</h3>${tbl([T('Что','항목'),T('>₸','>₸')],[[T('Стандартный пакет: CRM + склад в одной системе, WhatsApp, аналитика','표준 패키지: CRM + 창고 통합, WhatsApp, 분석'),'2 500 000'],[T('Интеграция с 1С','1С 연동'),'800 000'],[`<b>${T('Итого','합계')}</b>`,'<b>3 300 000</b>']].map(x=>`<tr><td>${x[0]}</td><td class="r">${x[1]}</td></tr>`))}<div class="small muted" style="margin-top:8px">${T('Без абонентской платы. Расходы на сервер — по факту, около 5–15 тыс. ₸ в месяц.','월 이용료 없음. 서버 비용은 실비로 월 약 5–15천 ₸.')}</div></div>
 <div class="box"><h3>${T('Этапы и оплата','단계·결제')}</h3>${tbl([T('Этап','단계'),T('Что','내용'),T('>₸','>₸')],[[1,T('Предоплата · старт, демо по вашим процессам','선불 · 착수, 업무 맞춤 데모'),'330 000'],[2,T('База на вашем сервере: склад, продажи, 1С','귀사 서버에 기본 시스템 구축: 창고, 영업, 1С'),'1 485 000'],[3,T('Полировка до сдачи, обучение, передача кода','완성도 개선, 교육, 소스 코드 이전'),'1 485 000']].map(x=>`<tr><td class="num">${x[0]}</td><td>${x[1]}</td><td class="r">${x[2]}</td></tr>`))}<div class="small muted" style="margin-top:8px">${T('Срок 4–6 недель. 3 месяца сопровождения после запуска.','기간 4–6주. 도입 후 3개월 지원.')}</div></div></div>
 <div class="box"><h3>${T('Следующий шаг','다음 단계')}</h3>${T('Январь 2027: встреча с директором и переводчиком — показываем демо на ваших товарах и процессе, уточняем детали.','2027년 1월: 대표님·통역과 미팅 — 귀사 상품과 업무 흐름으로 데모를 보여 드리고 세부 사항을 확정합니다.')}</div>`;

/* ================= ДЕЙСТВИЯ ================= */
const now=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
function newOrderFor(c){CALC={c,g:0,lines:{},q:''};go('calc')}
function cq(i,d){const v=Math.max(0,(CALC.lines[i]||0)+d*(ITEMS[i].p>50000?1:2));if(v)CALC.lines[i]=v;else delete CALC.lines[i];build()}
function calcMake(){const ln=Object.entries(CALC.lines).map(([i,q])=>[+i,q]);if(!ln.length){toast(T('Добавьте хотя бы одну позицию.','품목을 하나 이상 추가하세요.'));return}
 const o={id:'З-'+(ON++),c:CALC.c,st:1,dt:'15.12 '+now(),lines:ln,paid:0,inv:'СЧ-'+(DN++)};ORD.unshift(o);SELO=o.id;CALC.lines={};
 C1.unshift(['15.12 '+now(),'портал → 1С','Счёт на оплату '+o.inv+' · '+CL[o.c].n,'청구서 '+o.inv+' · '+CL[o.c].n,'ok']);
 go('docs');toast(T('Заказ <b>'+o.id+'</b>: счёт '+o.inv+' и накладная сформированы и отправлены клиенту в WhatsApp. Партии подобраны по сроку.','주문 <b>'+o.id+'</b>: 청구서 '+o.inv+'와 송장이 생성되어 WhatsApp으로 발송되었습니다. 로트는 유통기한 순으로 배정되었습니다.'))}
function mkInv(id){const o=ordById(id);if(!o||o.st!==0)return;o.st=1;o.inv='СЧ-'+(DN++);build();toast(T('Счёт '+o.inv+' выставлен и отправлен в WhatsApp.','청구서 '+o.inv+' 발행 및 WhatsApp 발송 완료.'))}
function approve(id){const o=ordById(id);if(!o||o.st!==1)return;if(termOf(o)==='pre')o.paid=1;o.st=2;build();toast(T('Заказ согласован к отгрузке — он появился в воронке склада.','출고 승인 완료 — 창고 진행 현황에 표시됩니다.'))}
function toPick(id){const o=ordById(id);if(!o||o.st!==2)return;o.st=3;o.pk='Бахтияр';PICK={id,done:[],err:0,last:''};build();toast(T('Заказ на ТСД у кладовщика: маршрут по местам готов.','창고 담당자 PDA로 전송: 위치 순 경로 준비 완료.'))}
function pickScan(){const o=pickOrd();if(!o)return;if(PICK.id!==o.id)PICK={id:o.id,done:[],err:0,last:''};const route=o.lines.map((l,k)=>({k,lot:fefo(l[0])})).sort((a,b)=>(a.lot?a.lot.pal:'').localeCompare(b.lot?b.lot.pal:''));const n=route.find(x=>PICK.done.indexOf(x.k)<0);if(n)PICK.done.push(n.k);PICK.last='';build()}
function pickWrong(){PICK.err++;PICK.last=T('Не тот товар: штрихкод не из этого заказа. Положите обратно и возьмите нужный — ошибка записана.','다른 상품입니다: 이 주문의 바코드가 아닙니다. 되돌려 놓고 올바른 상품을 선택하세요 — 오류가 기록되었습니다.');build()}
function picked(id){const o=ordById(id);if(!o||o.st!==3)return;o.lines.forEach(l=>{let q=l[1];lotsOf(l[0]).forEach(lt=>{const t=Math.min(q,lt.qty);lt.qty-=t;q-=t})});o.st=4;o.late=0;build();toast(T('Заказ <b>'+id+'</b> собран, остатки по партиям списаны, ждёт водителя.','주문 <b>'+id+'</b> 피킹 완료, 로트별 재고 차감, 기사 대기 중.'))}
function ship(id){const o=ordById(id);if(!o||o.st!==4)return;o.st=5;o.dr='Нурлан';C1.unshift(['15.12 '+now(),'портал → 1С','Расходная накладная РН-'+o.inv.slice(3)+' · '+CL[o.c].n,'출고 송장 РН-'+o.inv.slice(3)+' · '+CL[o.c].n,'ok']);build();toast(T('Отгружено. Клиент получил в WhatsApp: «заказ в пути». Накладная ушла в 1С.','출고 완료. 거래처에 WhatsApp으로 «배송 중» 알림 발송. 송장이 1С로 전송되었습니다.'))}
function deliver(id){const o=ordById(id);if(!o||o.st!==5)return;o.st=6;if(termOf(o)==='cash'){o.paid=1;o.st=7}build();toast(termOf(o)==='cash'?T('Доставлено, наличные '+tg(ordSum(o))+' получены водителем — заказ закрыт.','배송 완료, 기사가 현금 '+tg(ordSum(o))+' 수령 — 주문 완료.'):T('Доставлено. Ждём оплату по условиям клиента.','배송 완료. 거래처 결제 조건에 따라 입금 대기.'))}
function payIn(id){const o=ordById(id);if(!o)return;o.paid=1;if(o.st===6)o.st=7;build();toast(T('Оплата по <b>'+id+'</b> отмечена, долг клиента уменьшен.','<b>'+id+'</b> 입금 처리, 거래처 미수금 감소.'))}
function sendDocs(id){const o=ordById(id);toast(T('Счёт и накладная по '+id+' отправлены в WhatsApp клиенту «'+esc(CL[o.c].n)+'».','<b>'+id+'</b> 청구서와 송장을 «'+esc(CL[o.c].n)+'»에 WhatsApp으로 발송했습니다.'))}
function waSend(c){WA[c]=(WA[c]||[]).concat([['me',now(),'Принято, спасибо! Счёт пришлём в течение 10 минут.','접수했습니다. 감사합니다! 10분 안에 청구서를 보내 드리겠습니다.']]);build()}
function recvScan(k,short){const l=CONT.lines[k];const inp=document.getElementById('expin');CONT.got[k]=short?l[1]-2:l[1];CONT.exp[k]=inp?inp.value:'';if(short)CONT.err++;build()}
function recvDone(){CONT.lines.forEach((l,k)=>{const it=ITEMS[l[0]];LOTS.push({id:'П-'+String(2400+LN++),i:l[0],exp:addD(it.shelf*30),qty:CONT.got[k]||l[1],pal:'1'+GR[it.g].z+'-'+(30+k),rcv:TODAY})});CONT.done=1;C1.unshift(['15.12 '+now(),'портал → 1С','Поступление по контейнеру '+CONT.id+' · 6 позиций','컨테이너 '+CONT.id+' 입고 · 6개 품목','ok']);build();toast(T('Контейнер принят: партии со сроками созданы, места назначены, документ ушёл в 1С.','컨테이너 입고 완료: 유통기한별 로트 생성, 위치 배정, 문서 1С 전송.'))}
function lotInfo(id){const l=LOTS.find(x=>x.id===id);if(!l)return;const it=ITEMS[l.i];openM(esc(iname(it)),T('Партия ','로트 ')+l.id,`<div class="kv"><span>${T('Штрихкод','바코드')}</span><b class="mono">${it.bc}</b><span>${T('Место','위치')}</span><b class="mono">${l.pal}</b><span>${T('Принята','입고일')}</span><b>${dd(l.rcv)}</b><span>${T('Срок годности','유통기한')}</span><b>${dd(l.exp)} · ${daysTo(l.exp)} ${T('дн.','일')}</b><span>${T('Остаток','재고')}</span><b>${l.qty} ${T('кор','박스')} · ${l.qty*it.box} ${T('шт','개')}</b></div><div class="hint" style="margin-top:10px">${daysTo(l.exp)<=30?T('Срок меньше 30 дней — отгрузка только с согласованием, предложите клиентам со скидкой.','유통기한 30일 미만 — 승인 후 출고, 거래처에 할인 판매 제안.'):T('Партия отгружается по очереди FEFO.','이 로트는 FEFO 순서대로 출고됩니다.')}</div>`)}
function invStep(k){const z=ZINV[k];z.done=Math.min(z.pl,z.done+4);if(k===3&&z.done>=z.pl)z.diff=1;build()}
function invAct(){const d=ZINV.reduce((a,z)=>a+z.diff,0);C1.unshift(['15.12 '+now(),'портал → 1С','Акт инвентаризации ИНВ-031: расхождений '+d,'재고 실사 확인서 ИНВ-031: 차이 '+d+'건','ok']);build();toast(T('Акт ИНВ-031 проведён, корректировка ушла в 1С.','확인서 ИНВ-031 처리, 조정 내역 1С 전송.'))}
function moveDo(){MOVES.unshift(['ПМ-0419','15.12','1B-05 → 1B-04','Кимчи 1 кг · 10 кор (холодная зона)','배추김치 1kg · 10박스 (냉장 구역)','done']);build();toast(T('Перемещение ПМ-0419 проведено по скану мест.','위치 스캔으로 이동 ПМ-0419 처리 완료.'))}
function c1Sync(){C1.unshift(['15.12 '+now(),'1С ↔ портал','Обмен: остатки, цены, 2 накладные, 1 ЭСФ','연동: 재고, 단가, 송장 2건, 전자 세금계산서 1건','ok']);build();toast(T('Обмен с 1С выполнен.','1С 연동 완료.'))}

/* ================= КАРКАС ================= */
function langBtns(){return `<button class="${LANG==='ru'?'on':''}" onclick="setLang('ru')">RU</button><button class="${LANG==='ko'?'on':''}" onclick="setLang('ko')">한국어</button>`}
function setLang(l){LANG=l;try{localStorage.setItem('ariram-lang',l)}catch(e){}document.documentElement.lang=l==='ko'?'ko':'ru';document.body.classList.toggle('ko',l==='ko');rebuildNames();renderGate();renderRoles();if(!document.getElementById('app').classList.contains('hidden'))build()}
function renderGate(){
 const s=(id,h)=>{const e=document.getElementById(id);if(e)e.innerHTML=h};
 s('lang1',langBtns());s('lang2',langBtns());
 s('g-brand',T('АРИРАМ ТРЕЙД','아리람 트레이드'));s('g-brand2',T('опт · корейские продукты, косметика, хозтовары','도매 · 한국 식품, 화장품, 생활용품'));
 s('t-brand',T('АРИРАМ','아리람'));s('t-brand2',T('продажи · склад · 1С','영업 · 창고 · 1С'));
 s('g-tag',T('демо для Зейнегуль и директора · по встрече 15.12.2026','제이네굴 님·대표님용 데모 · 2026년 12월 15일 미팅 기준'));
 s('g-h1',T('Менеджер собирает заказ в два клика, <em>склад отгружает по сканеру</em>, бухгалтерия получает документы в 1С сама.','영업 담당자는 클릭 두 번으로 주문을 만들고, <em>창고는 스캐너로 출고하며</em>, 회계는 1С에서 서류를 자동으로 받습니다.'));
 s('g-p',T('Одна система вместо бумаги: продажи и WhatsApp, склад 2 000 м² по паллетным местам, партии и сроки годности, доставка и оплаты, обмен с 1С. Сделано под оптовую торговлю корейскими товарами.','종이 대신 하나의 시스템: 영업과 WhatsApp, 팔레트 위치별 2,000㎡ 창고, 로트·유통기한, 배송·결제, 1С 연동. 한국 상품 도매에 맞춰 만들었습니다.'));
 s('g-flow',[T('Заявка в WhatsApp','WhatsApp 주문'),T('Счёт и накладная','청구서·송장'),T('Сборка по ТСД','PDA 피킹'),T('Доставка и оплата','배송·결제')].map((x,k)=>`<span>${x}</span>`).join('')+`<span class="r">${T('Документы в 1С','1С로 서류 전송')}</span>`);
 s('g-stat',[[T('экранов','화면'),18],[T('ролей','역할'),5],[T('позиций в срезе','샘플 품목'),45],[T('клиентов','거래처'),10]].map(x=>`<div><small>${x[0]}</small><b>${x[1]}</b></div>`).join(''));
 s('g-in',T('Вход','로그인'));s('g-in2',T('Выберите роль — у каждой свои разделы и права.','역할을 선택하세요. 역할마다 메뉴와 권한이 다릅니다.'));
 s('g-note',`<b>${T('Как смотреть','보는 방법')}</b>${T('Директору — «Пульт» и «Оплаты и долги». Менеджеру — карточка клиента и калькулятор заказа. Кладовщику — ТСД: приёмка контейнера и сборка. Кнопка ▶ проведёт по всему пути заказа. Компания, клиенты и цифры вымышленные.','대표님은 «대시보드»와 «결제·미수금», 영업 담당자는 거래처 카드와 주문 계산기, 창고 담당자는 PDA 화면(컨테이너 입고, 피킹)을 보시면 됩니다. ▶ 버튼으로 주문 전체 흐름을 볼 수 있습니다. 회사·거래처·수치는 가상입니다.')}`);
 const tb=document.getElementById('tourb');if(tb)tb.textContent=T('▶ Сценарий','▶ 시나리오');
 const mc=document.getElementById('mclose');if(mc)mc.textContent=T('Закрыть','닫기');
}
function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${esc(k)}')"><div class="rav">${T(v.av,v.avk)}</div><div><b>${esc(rname(k))}</b><span>${esc(T(v.n,v.nk))} · ${esc(T(v.note,v.notek))}</span></div></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option value="${esc(k)}">${esc(rname(k))}</option>`).join('');document.getElementById('rsel').value=role}
function enter(k){role=ROLES[k]?k:'Директор';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');document.getElementById('rsel').value=role;document.getElementById('me').textContent=T(ROLES[role].av,ROLES[role].avk);if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;document.getElementById('me').textContent=T(ROLES[role].av,ROLES[role].avk);document.getElementById('rsel').value=role;if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`${T('Роль','역할')} <b>${esc(rname(role))}</b>: ${esc(T(ROLES[role].note,ROLES[role].notek))}.`)}
function buildNav(){const secs=SEC.filter(s=>s.sub.some(x=>allowed(x[0])));const S=SEC.find(x=>x.k===SECOF[cur]);
 document.getElementById('secs').innerHTML=secs.map(s=>`<button class="sec ${s.k===S.k?'on':''}" onclick="go('${s.sub.find(x=>allowed(x[0]))[0]}')">${T(s.ru,s.ko)}</button>`).join('');
 document.getElementById('subs').innerHTML=S.sub.filter(x=>allowed(x[0])).map(x=>`<button class="sub ${x[0]===cur?'on':''}" onclick="go('${x[0]}')">${esc(T(x[1],x[2]))}</button>`).join('');
 document.getElementById('crumb').textContent=T(S.ru,S.ko)+' · '+rname(role)+', '+T(ROLES[role].n,ROLES[role].nk)}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];buildNav();document.getElementById('ttl').textContent=SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();try{history.replaceState(null,'','?s='+cur+(LANG==='ko'?'&lang=ko':''))}catch(e){}}
function go(k){if(!allowed(k)){toast(T('Этой роли раздел недоступен — так работают права. Переключите роль.','이 역할은 해당 메뉴에 접근할 수 없습니다. 역할을 바꿔 보세요.'));return}cur=k;build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(m){const t=document.getElementById('toast');t.innerHTML=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6500)}
const TOUR=[
 ['dash','Директор',['1 · Пульт: продажи, долги, деньги на складе, сроки годности.','1 · 대시보드: 매출, 미수금, 재고 금액, 유통기한.']],
 ['ccard','Менеджер по продажам',['2 · Заявка пришла в WhatsApp — она уже в карточке клиента.','2 · WhatsApp 주문이 거래처 카드에 바로 표시됩니다.'],()=>{SELC=0}],
 ['calc','Менеджер по продажам',['3 · Менеджер выбирает позиции: видит остаток и срок партии.','3 · 영업 담당자가 품목을 선택하며 재고와 로트 유통기한을 확인합니다.'],()=>{CALC={c:0,g:0,lines:{},q:''};cq(0,1);cq(0,1);cq(1,1);cq(8,1)}],
 ['docs','Менеджер по продажам',['4 · Одна кнопка — счёт и накладная ушли клиенту и в 1С.','4 · 버튼 하나로 청구서와 송장이 거래처와 1С로 전송됩니다.'],()=>{calcMake();approve(SELO)}],
 ['wfun','Кладовщик',['5 · Заказ в воронке склада.','5 · 주문이 창고 진행 현황에 표시됩니다.'],()=>toPick(SELO)],
 ['pick','Кладовщик',['6 · ТСД ведёт по местам, партия по сроку. Не тот товар — блок.','6 · PDA가 위치와 로트를 안내합니다. 다른 상품이면 차단.'],()=>{pickWrong();pickScan()}],
 ['recv','Кладовщик',['7 · Приёмка контейнера по штрихкодам с вводом срока партии.','7 · 바코드로 컨테이너 입고, 로트 유통기한 입력.']],
 ['drv','Логист · водитель',['8 · Водитель видит адреса и «взять наличные».','8 · 기사는 배송지와 «현금 수금»을 확인합니다.']],
 ['pays','Директор',['9 · Оплаты и долги по пяти схемам оплаты.','9 · 결제 방식 5가지별 결제·미수금 현황.']],
 ['c1','Бухгалтер',['10 · Бухгалтер получает документы в 1С автоматически.','10 · 회계는 1С에서 서류를 자동으로 받습니다.']],
 ['launch','Директор',['11 · 3,3 млн ₸ с 1С, 4–6 недель, сервер и код — ваши.','11 · 1С 포함 3.3백만 ₸, 4–6주, 서버와 코드는 귀사 소유.']]
];
let ti=-1,tRun=false,tTo=null;function tour(){if(tRun){tRun=false;clearTimeout(tTo);return}tRun=true;ti=-1;step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast(T('Сценарий закончен — всё можно нажимать самому.','시나리오가 끝났습니다. 직접 눌러 보세요.'));return}const [k,r,m,f]=TOUR[ti];if(role!==r){role=r;document.getElementById('me').textContent=T(ROLES[role].av,ROLES[role].avk);document.getElementById('rsel').value=role}cur=k;if(f){try{f()}catch(e){}}cur=k;build();window.scrollTo(0,0);setTimeout(()=>toast('<b>'+T(m[0],m[1])+'</b>'),40);tTo=setTimeout(step,6500)}
function stopTour(){tRun=false;clearTimeout(tTo)}
(function(){document.body.classList.toggle('ko',LANG==='ko');document.documentElement.lang=LANG==='ko'?'ko':'ru';renderGate();renderRoles();document.getElementById('rsel').addEventListener('change',e=>switchRole(e.target.value));document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeM();stopTour()}});
 let q='';try{q=new URLSearchParams(location.search).get('s')||''}catch(e){}
 if(q&&SECOF[q]){const pref={pick:'Кладовщик',recv:'Кладовщик',drv:'Логист · водитель',calc:'Менеджер по продажам',ccard:'Менеджер по продажам'};cur=q;enter(pref[q]||'Директор')}})();
