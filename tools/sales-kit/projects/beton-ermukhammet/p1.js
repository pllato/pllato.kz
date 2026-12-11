// ТасБетон Групп — демо для Ермухаммета: бетонный завод + транспорт + стройка группы. Компании, люди, объекты и суммы вымышленные.
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const fmt=n=>new Intl.NumberFormat('ru-RU').format(Math.round(n));
const tg=n=>fmt(n)+' ₸';
const mln=n=>(n/1e6).toFixed(1).replace('.',',')+' млн';
const pct=(a,b)=>b?Math.round(a/b*100):0;
const bar=(w,c)=>`<div class="bar ${c||''}"><i style="width:${Math.max(2,Math.min(100,w))}%"></i></div>`;
const said=(q,a)=>`<div class="said"><b>ЕРМУХАММЕТ, ВСТРЕЧА 10.12</b><i>«${q}»</i>${a?`<div class="sa">${a}</div>`:''}</div>`;
const tbl=(h,rows)=>`<div class="tw"><table class="t"><thead><tr>${h.map(x=>`<th${x[0]==='>'?' class="r"':''}>${x.replace(/^>/,'')}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
const strip=a=>`<div class="strip">${a.map(x=>`<div class="${x[3]||''}"><small>${x[0]}</small><b>${x[1]}</b>${x[2]?`<i>${x[2]}</i>`:''}</div>`).join('')}</div>`;
const hint=t=>`<div class="hint"><b>Как это работает:</b> ${t}</div>`;
const tag=(t,c)=>`<span class="tg ${c||''}">${t}</span>`;
const hm=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(Math.round(m%60)).padStart(2,'0');

const SEC=[
 {k:'own',n:'Пульт',no:'01',sub:[['dash','Пульт группы'],['sales','Заявки и продажи'],['contracts','Договоры']]},
 {k:'log',n:'Логистика',no:'02',sub:[['sched','График отгрузок'],['trips','Рейсы и ТТН']]},
 {k:'prod',n:'Завод',no:'03',sub:[['batch','Замесы и рецептуры'],['raw','Склад сырья'],['buy','Закупки']]},
 {k:'ppl',n:'Люди и документы',no:'04',sub:[['tabel','Табель и переработки'],['docs','Документооборот']]},
 {k:'fin',n:'Финансы',no:'05',sub:[['budget','Бюджет план-факт'],['dds','ДДС'],['pnl','P&L и баланс'],['ig','Внутри группы'],['fm','Финмодель 2027']]},
 {k:'drv',n:'Водитель',no:'06',sub:[['drv','Мой рейс'],['drvt','Мои рейсы и часы']]},
 {k:'sys',n:'Система',no:'07',sub:[['onec','Обмен с 1С'],['access','Доступы и NDA'],['launch','Стоимость и запуск']]}
];
const SECOF={},SUBN={},ALL=[];SEC.forEach(s=>s.sub.forEach(x=>{SECOF[x[0]]=s.k;SUBN[x[0]]=x[1];ALL.push(x[0])}));
const ROLES={
 'Руководство':{av:'РК',n:'Серик Т., генеральный директор',note:'всё: пульт, бюджет, деньги, рейсы, люди',s:ALL.slice()},
 'Финансист':{av:'ФН',n:'Ермухаммет, финансист-экономист',note:'бюджет, ДДС, P&L, внутригрупповые, финмодель, 1С',s:['budget','dds','pnl','ig','fm','dash','contracts','tabel','buy','onec','access','launch']},
 'Диспетчер':{av:'ДС',n:'Асель, диспетчер',note:'заявки, график отгрузок, рейсы и ТТН',s:['sched','trips','sales','batch','raw']},
 'Мастер завода':{av:'МЗ',n:'Болат, начальник РБУ',note:'замесы, рецептуры, склад сырья',s:['batch','raw','buy','sched']},
 'Снабжение':{av:'СН',n:'Дана, снабженец',note:'закупки, склад сырья, договоры поставщиков',s:['buy','raw','contracts','docs']},
 'Кадры и документы':{av:'КД',n:'Жанна, кадры и делопроизводство',note:'табель, переработки, документооборот',s:['tabel','docs','contracts']},
 'Водитель':{av:'ВД',n:'Бахыт, миксер М-04',note:'телефон: рейс, отметки времени, фото ТТН',s:['drv','drvt']}
};
let role='Руководство',cur='dash';
function allowed(k){return ROLES[role].s.indexOf(k)>=0}

/* ---------- детерминированный генератор ---------- */
let SEED=20261210;function rnd(){SEED|=0;SEED=SEED+0x6D2B79F5|0;let t=Math.imul(SEED^SEED>>>15,1|SEED);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const pick=a=>a[Math.floor(rnd()*a.length)];

/* ---------- группа ---------- */
const CO={B:{n:'ТОО «ТасБетон»',s:'ТасБетон',d:'завод РБУ: производство и продажа бетона'},T:{n:'ТОО «ТасТранс»',s:'ТасТранс',d:'миксеры, насосы, самосвалы: доставка бетона и инертных'},S:{n:'ТОО «ТасСтрой»',s:'ТасСтрой',d:'строительство: свои объекты группы'}};

/* марки: цена ₸/м³ без доставки и рецептура на 1 м³ (цемент кг, песок т, щебень т, добавка л, вода л) */
const MARKS=[
 {k:'М100',b:'B7,5',p:24500,r:[170,0.86,1.10,1.2,200]},
 {k:'М150',b:'B12,5',p:26500,r:[210,0.83,1.09,1.6,195]},
 {k:'М200',b:'B15',p:28500,r:[250,0.80,1.08,2.1,190]},
 {k:'М250',b:'B20',p:31000,r:[290,0.77,1.07,2.6,185]},
 {k:'М300',b:'B22,5',p:33500,r:[330,0.74,1.06,3.0,182]},
 {k:'М350',b:'B25',p:36500,r:[380,0.70,1.05,3.6,178]},
 {k:'М400',b:'B30',p:40000,r:[430,0.66,1.04,4.2,175]}
];
const MK={};MARKS.forEach((m,i)=>MK[m.k]=i);
const RAWP={cem:36,sand:3800,gravel:6200,add:880,water:1.1}; /* ₸ за кг / т / т / л / л */
const ANTIFROST=1.6; /* л/м³ противоморозной добавки зимой */
function costM3(m){const r=MARKS[MK[m]].r;return r[0]*RAWP.cem+r[1]*RAWP.sand+r[2]*RAWP.gravel+(r[3]+ANTIFROST)*RAWP.add+r[4]*RAWP.water}
const DELIV=[{z:'Зона 1 · до 10 км',p:2800},{z:'Зона 2 · 10–25 км',p:4200},{z:'Зона 3 · 25–45 км',p:6000}];

const CLIENTS=[
 {k:'nk',n:'ТОО «Нурлы Курылыс»',lim:18000000,debt:6400000,over:0,pay:'отсрочка 14 дн',ig:0},
 {k:'ak',n:'ТОО «Алтын Квартал»',lim:12000000,debt:13100000,over:2300000,pay:'отсрочка 10 дн',ig:0},
 {k:'bd',n:'ТОО «Бастау Девелопмент»',lim:9000000,debt:2100000,over:0,pay:'отсрочка 7 дн',ig:0},
 {k:'mm',n:'ТОО «Мега Монолит»',lim:6000000,debt:4800000,over:1150000,pay:'отсрочка 7 дн',ig:0},
 {k:'sk',n:'ИП Сейткали Е.',lim:0,debt:0,over:0,pay:'100% предоплата',ig:0},
 {k:'ts',n:'ТОО «ТасСтрой» (группа)',lim:40000000,debt:21600000,over:0,pay:'внутригрупповая цена −7%',ig:1}
];
const CK={};CLIENTS.forEach((c,i)=>CK[c.k]=i);
const OBJ=[
 {k:'o1',n:'ЖК «Самал Парк», блок 3',c:'nk',z:1},
 {k:'o2',n:'Школа на 600 мест, мкр. Жулдыз',c:'bd',z:2},
 {k:'o3',n:'ЖК «Алтын Квартал», очередь 2',c:'ak',z:0},
 {k:'o4',n:'Склад-ангар, промзона Север',c:'mm',z:2},
 {k:'o5',n:'Частный дом, пос. Береке',c:'sk',z:2},
 {k:'o6',n:'ЖК «Тас Сити», блоки 1–2',c:'ts',z:0},
 {k:'o7',n:'Паркинг «Тас Сити»',c:'ts',z:0}
];
const OK={};OBJ.forEach((o,i)=>OK[o.k]=i);

const DRIVERS=['Марат Есенов','Ерлан Тулегенов','Канат Сарсенов','Бахыт Ахметов','Даурен Нуров','Арман Кемелов','Талгат Оспанов','Руслан Жаксылыков','Нурлан Абенов','Серик Бекетов','Жандос Мухамедов','Азамат Ибраев'];
const MIX=DRIVERS.map((d,i)=>({k:'М-'+String(i+1).padStart(2,'0'),plate:String(300+i*37)+' '+['ATB','BTK','KTA','ATM'][i%4]+' 01',cap:i<8?9:7,d,own:'T'}));
/* водитель-герой телефона: М-04 */
const ME_MIX=3;

/* ---------- заказы и рейсы на сегодня (пт 11.12.2026, сейчас 14:35) ---------- */
const NOW=14*60+35;
const ORD=[
 {id:'З-1841',o:'o1',m:'М300',v:54,t0:7*60+30,pump:1,st:'отгружается'},
 {id:'З-1842',o:'o6',m:'М250',v:72,t0:7*60,pump:1,st:'отгружается'},
 {id:'З-1843',o:'o2',m:'М200',v:27,t0:9*60,pump:0,st:'отгружается'},
 {id:'З-1844',o:'o3',m:'М350',v:36,t0:8*60,pump:1,st:'отгружается'},
 {id:'З-1845',o:'o5',m:'М200',v:9,t0:11*60,pump:0,st:'закрыта'},
 {id:'З-1846',o:'o4',m:'М250',v:18,t0:15*60,pump:0,st:'стоп: просрочка'},
 {id:'З-1847',o:'o7',m:'М300',v:45,t0:12*60,pump:1,st:'отгружается'},
 {id:'З-1848',o:'o2',m:'М250',v:45,t0:15*60+30,pump:1,st:'подтверждена'},
 {id:'З-1849',o:'o1',m:'М200',v:36,t0:16*60+10,pump:0,st:'подтверждена'},
 {id:'З-1850',o:'o6',m:'М300',v:27,t0:17*60,pump:1,st:'подтверждена'}
];
ORD.forEach(o=>{o.ob=OBJ[OK[o.o]];o.cl=CLIENTS[CK[o.ob.c]]});
const TRIPS=[];
(function(){let tn=1;const busy=MIX.map(()=>6*60+40);
 ORD.forEach(o=>{if(o.st==='стоп: просрочка'){const v=o.v;let left=v;while(left>0){const vol=Math.min(9,left);left-=vol;TRIPS.push({id:'Р-'+String(tn++).padStart(3,'0'),o,mix:-1,vol,ld:o.t0,st:'стоп'})}return}
  let left=o.v;let t=o.t0-40;
  while(left>0){let mi=0;for(let i=1;i<MIX.length;i++)if(busy[i]<busy[mi])mi=i;const mx=MIX[mi];const vol=Math.min(mx.cap,left);left-=vol;
   const ld=Math.max(busy[mi],t);const dur=[22,34,48][o.ob.z];const un=Math.round(18+vol*2.2+rnd()*10);
   const tr={id:'Р-'+String(tn++).padStart(3,'0'),o,mix:mi,vol,ld,dep:ld+14,arr:ld+14+dur,unl:ld+14+dur+un,ret:ld+14+dur*2+un+8};
   busy[mi]=tr.ret+6;t+=Math.round(vol*3.4);TRIPS.push(tr)}});
 TRIPS.forEach((t,i)=>{if(t.st==='стоп')return;
  if(t.ret<=NOW){t.st='завершён';t.ttn=(i%9===4||i%13===7)?'':'фото';}
  else if(t.ld<=NOW){t.st=t.unl<=NOW?'возврат':t.arr<=NOW?'выгрузка':t.dep<=NOW?'в пути':'загрузка';t.ttn=t.unl<=NOW&&i%5!==0?'фото':''}
  else{t.st='план';t.ttn=''}
 });
 /* рейс героя: М-04 сейчас на объекте */
 const h=TRIPS.find(t=>t.mix===ME_MIX&&t.st!=='завершён'&&t.st!=='план');if(h){h.hero=1}
})();
const TTN_PAY=4200; /* оплата водителю за засчитанный рейс, ₸ */

/* ---------- материалы (силосы / склад) ---------- */
const RAW=[
 {k:'cem1',n:'Цемент ЦЕМ I 42,5Н · силос 1',u:'т',cap:60,q:13.8,day:21.4,p:RAWP.cem*1000,sup:'ТОО «Цемент Альянс»'},
 {k:'cem2',n:'Цемент ЦЕМ II 32,5 · силос 2',u:'т',cap:60,q:41.2,day:6.3,p:32500,sup:'ТОО «Цемент Альянс»'},
 {k:'sand',n:'Песок мытый Мк 2,0–2,5',u:'т',cap:900,q:612,day:58,p:RAWP.sand,sup:'ТОО «Карьер Сай»'},
 {k:'g520',n:'Щебень фр. 5–20',u:'т',cap:1100,q:286,day:79,p:RAWP.gravel,sup:'ТОО «Тау Тас»'},
 {k:'g2040',n:'Щебень фр. 20–40',u:'т',cap:600,q:402,day:12,p:5900,sup:'ТОО «Тау Тас»'},
 {k:'add',n:'Добавка противоморозная',u:'л',cap:12000,q:2350,day:620,p:RAWP.add,sup:'ТОО «ХимСтрой»'}
];
RAW.forEach(r=>{r.days=r.q/r.day});
