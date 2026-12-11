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

/* ---------- финансы: помесячно 2026 ---------- */
const MON=['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
const VOL=[1800,2100,4800,9200,12600,14100,15200,14800,13900,11200,6200,1350]; /* дек — на 11.12 */
const VOLPLAN=[2000,2000,5500,10000,13000,14500,15000,15000,14000,11000,7000,4000];
const AVGP=31400,DLV=3900,IGSHARE=0.34;
const PL=VOL.map((v,i)=>{const rev=v*AVGP*(1-IGSHARE*0.07)+v*DLV;const mat=v*21800;const fuel=v*1650+(i<3||i>9?900000:1400000);const sal=i<3||i>9?14800000:21500000;const rep=i<3?2600000:1900000;const am=3150000;const adm=4200000;const ebitda=rev-mat-fuel-sal-rep-adm;return {v,rev,mat,fuel,sal,rep,am,adm,ebitda,np:(ebitda-am)*0.8}});
const YTD=k=>PL.slice(0,11).reduce((s,x)=>s+x[k],0);

/* бюджет декабря по ЦФО и статьям: [ЦФО, статья, план, факт на 11.12, прогноз месяца] */
const BUD=[
 ['Завод РБУ','Цемент',38500000,14900000,41600000],
 ['Завод РБУ','Инертные (песок, щебень)',21000000,7300000,19800000],
 ['Завод РБУ','Добавки, противоморозная',4100000,2350000,6100000],
 ['Завод РБУ','Электроэнергия, прогрев',2600000,1200000,3300000],
 ['Транспорт','ГСМ',9800000,4100000,10400000],
 ['Транспорт','Ремонт и запчасти',3200000,2750000,4900000],
 ['Транспорт','Переработки водителей',900000,620000,1650000],
 ['Стройка','Субподряд',12000000,3100000,11200000],
 ['Администрация','ФОТ (все компании)',15200000,0,15200000],
 ['Администрация','Налоги и отчисления',7900000,0,7900000],
 ['Администрация','Аренда, связь, прочее',1800000,640000,1750000],
 ['Резерв','Резерв на зимний ремонт техники',4000000,0,4000000]
];
const INCBUD=[['Бетон внешним клиентам',76000000,27200000,73400000],['Бетон ТасСтрой (группа)',34000000,12100000,33200000],['Доставка и насосы',18500000,6600000,17600000]];
/* ДДС по неделям декабря: [неделя, вход, выход, остаток на начало] — с прогнозом */
const DDSW=[
 ['01–06.12','факт',[['Оплаты клиентов',24600000],['ТасСтрой (группа)',9000000]],[['Цемент',12400000],['Инертные',6100000],['ГСМ',3200000],['Ремонт',1900000],['Прочее',1300000]]],
 ['07–13.12','факт + план',[['Оплаты клиентов',19800000],['ТасСтрой (группа)',6000000]],[['Цемент',9800000],['Инертные',4300000],['ГСМ',2600000],['Ремонт',2400000],['Прочее',900000]]],
 ['14–20.12','план',[['Оплаты клиентов',14200000],['ТасСтрой (группа)',5000000]],[['Цемент',8600000],['Инертные',3900000],['ГСМ',2500000],['Прочее',1100000]]],
 ['21–27.12','план',[['Оплаты клиентов',11900000],['ТасСтрой (группа)',4000000]],[['ФОТ за декабрь',15200000],['Налоги (25.12)',7900000],['Цемент',9400000],['Лизинг миксеров',6200000],['ГСМ',2100000],['Прочее',900000]]],
 ['28–31.12','план',[['Оплаты клиентов',9400000]],[['Резерв на ремонт',4000000],['Инертные',2800000],['Прочее',700000]]]
];
const OPEN_CASH=2400000;
/* внутригрупповые обороты янв–ноя: [продавец, покупатель, что, по книгам продавца, по книгам покупателя] */
const IG=[
 ['B','S','Бетон по внутригрупповой цене (−7%)',318400000,318400000],
 ['T','B','Доставка бетона миксерами',91200000,89850000],
 ['T','S','Насосы и самосвалы на объекты',27600000,27600000],
 ['B','T','ГСМ с АЗС завода (перевыставление)',18300000,17060000],
 ['S','B','Аренда земли под РБУ',7200000,7200000]
];

/* ---------- экраны: пульт ---------- */
const SC={};
function bars(vals,plan,lbls,h){const W=680,H=h||170,mx=Math.max(...vals,...(plan||[0]))*1.1,bw=W/vals.length;let s=`<svg class="chart" viewBox="0 0 ${W} ${H+22}">`;
 vals.forEach((v,i)=>{const bh=v/mx*H;s+=`<rect x="${i*bw+bw*0.18}" y="${H-bh}" width="${bw*0.64}" height="${bh}" fill="${i===vals.length-1?'#f2b705':'#4d6170'}"/>`;if(plan){const py=H-plan[i]/mx*H;s+=`<line x1="${i*bw+bw*0.1}" x2="${i*bw+bw*0.9}" y1="${py}" y2="${py}" stroke="#1f2326" stroke-width="2" stroke-dasharray="4 3"/>`}s+=`<text x="${i*bw+bw/2}" y="${H+15}" text-anchor="middle">${lbls[i]}</text>`});return s+'</svg>'}
SC.dash=()=>{const today=TRIPS.filter(t=>t.st!=='стоп'&&t.st!=='план');const vToday=today.reduce((s,t)=>s+t.vol,0);const noTtn=TRIPS.filter(t=>t.st==='завершён'&&!t.ttn).length;const over=CLIENTS.reduce((s,c)=>s+c.over,0);const debt=CLIENTS.reduce((s,c)=>s+c.debt,0);
 const bOver=BUD.filter(b=>b[4]>b[2]*1.03);const ot=TAB.filter(r=>r.cl>r.cf+0.4).length;
 return said('Чтобы все бизнес-процессы были в одной программе и она оперативно всю информацию предоставляла.','Пульт собирает три компании группы: что отгружено сегодня, деньги, дебиторка, бюджет и сигналы, требующие решения.')+
 strip([['Отгружено сегодня',fmt(vToday)+' м³',`${today.length} рейсов · сейчас ${hm(NOW)}`],['Декабрь, м³',fmt(VOL[11]),`план месяца ${fmt(VOLPLAN[11])}`],['Выручка янв–ноя',mln(YTD('rev'))+' ₸','консолидировано, без внутригрупповых'],['Деньги на счетах',mln(OPEN_CASH+DDSW[0][2].reduce((s,x)=>s+x[1],0)-DDSW[0][3].reduce((s,x)=>s+x[1],0))+' ₸','на 11.12, все компании'],['Дебиторка',mln(debt)+' ₸',`просрочено ${mln(over)}`,'rd']])+
 `<div class="g31"><div class="box"><h3>Объём бетона по месяцам, м³ <small>столбцы — факт, пунктир — бюджет · декабрь на 11.12</small></h3>${bars(VOL,VOLPLAN,MON)}</div>
 <div class="box"><h3>Требует решения <small>сегодня</small></h3>
 <div class="kv"><span><span class="dot d-bad"></span>Рейсов без фото ТТН</span><b class="mono">${noTtn}</b></div>
 <div class="kv"><span><span class="dot d-bad"></span>Отгрузка остановлена: просрочка «Мега Монолит»</span><b class="mono">18 м³</b></div>
 <div class="kv"><span><span class="dot d-warn"></span>Статей бюджета с перерасходом</span><b class="mono">${bOver.length}</b></div>
 <div class="kv"><span><span class="dot d-warn"></span>Переработки не подтверждены рейсами</span><b class="mono">${ot}</b></div>
 <div class="kv"><span><span class="dot d-warn"></span>Цемент ЦЕМ I: хватит на</span><b class="mono">${RAW[0].days.toFixed(1).replace('.',',')} дн</b></div>
 <div class="kv"><span><span class="dot d-s"></span>Документов ждут вашей подписи</span><b class="mono">${DOCS.filter(d=>d.cur==='Директор').length}</b></div>
 <div class="btns"><button class="bt y s" onclick="go('trips')">Рейсы и ТТН</button><button class="bt o s" onclick="go('budget')">Бюджет</button><button class="bt o s" onclick="go('docs')">На подпись</button></div></div></div>
 <div class="g2"><div class="box"><h3>Маржа по маркам <small>цена − материалы по рецептуре, декабрь</small></h3>${tbl(['Марка','Класс','>Цена, ₸/м³','>Материалы','>Маржа','>%'],MARKS.map(m=>{const c=costM3(m.k);return `<tr><td><b>${m.k}</b></td><td>${m.b}</td><td class="r">${fmt(m.p)}</td><td class="r">${fmt(c)}</td><td class="r">${fmt(m.p-c)}</td><td class="r">${pct(m.p-c,m.p)}</td></tr>`}))}<div class="note">Зимой в себестоимости — противоморозная добавка ${String(ANTIFROST).replace('.',',')} л/м³. Цены сырья подтягиваются из последних закупок.</div></div>
 <div class="box"><h3>Бюджет декабря: топ отклонений <small>прогноз месяца против плана</small></h3>${tbl(['ЦФО','Статья','>План','>Прогноз','>Откл.'],BUD.slice().sort((a,b)=>(b[4]-b[2])-(a[4]-a[2])).slice(0,6).map(b=>`<tr class="${b[4]>b[2]*1.03?'bd':''}"><td>${b[0]}</td><td>${b[1]}</td><td class="r">${mln(b[2])}</td><td class="r">${mln(b[4])}</td><td class="r">${b[4]>=b[2]?'+':''}${mln(b[4]-b[2])}</td></tr>`))}<div class="btns"><button class="bt s" onclick="go('budget')">Весь бюджет</button></div></div></div>
 <div class="box"><h3>Компании группы <small>янв–ноя 2026, по данным портала</small></h3>${tbl(['Компания','Чем занимается','>Выручка','>в т.ч. внутри группы','>EBITDA'],[['B',0.62,318.4],['T',0.21,118.8],['S',0.27,0]].map(([k,sh,ig])=>`<tr><td><b>${CO[k].n}</b></td><td>${CO[k].d}</td><td class="r">${mln(YTD('rev')*sh+ig*1e6*(k==='B'?1:k==='T'?1:0))}</td><td class="r">${ig?mln(ig*1e6):'—'}</td><td class="r">${mln(YTD('ebitda')*sh)}</td></tr>`))}<div class="note">Внутригрупповые обороты в консолидации исключаются — см. «Внутри группы». Сейчас они ведутся номинально; в портале каждая операция попадает в книги обеих сторон.</div></div>`};

let SALEF='все';
SC.sales=()=>{const L=ORD.filter(o=>SALEF==='все'||o.st===SALEF);
 return hint('заявка клиента проходит проверку лимита и просрочки: если клиент должен больше лимита или есть просрочка — отгрузка только по предоплате, без звонков бухгалтеру. Подтверждённая заявка сама встаёт в график отгрузок и в план замесов.')+
 `<div class="fbt">${['все','подтверждена','отгружается','закрыта','стоп: просрочка'].map(f=>`<button class="${SALEF===f?'on':''}" onclick="SALEF='${f}';build()">${f}</button>`).join('')}<button class="bt y s" onclick="newOrder()">+ Новая заявка</button></div>`+
 `<div class="box"><h3>Заявки на сегодня, 11.12 <small>${ORD.length} заявок · ${fmt(ORD.reduce((s,o)=>s+o.v,0))} м³</small></h3>${tbl(['№','Клиент','Объект','Марка','>Объём, м³','Начало','Насос','>Сумма','Статус'],L.map(o=>{const sum=o.v*MARKS[MK[o.m]].p*(o.cl.ig?0.93:1)+o.v*DELIV[o.ob.z].p;return `<tr class="ck ${o.st.startsWith('стоп')?'bd':''}" onclick="orderM('${o.id}')"><td class="mono">${o.id}</td><td>${esc(o.cl.n)}</td><td>${esc(o.ob.n)}</td><td><b>${o.m}</b></td><td class="r">${o.v}</td><td class="mono">${hm(o.t0)}</td><td>${o.pump?'да':'—'}</td><td class="r">${fmt(sum)}</td><td>${tag(o.st,o.st==='закрыта'?'ok':o.st.startsWith('стоп')?'bad':'y')}</td></tr>`}))}</div>`+
 `<div class="box"><h3>Клиенты: лимиты и дебиторка <small>проверка при каждой заявке</small></h3>${tbl(['Клиент','Условия','>Лимит','>Долг','>Просрочено','Отгрузка'],CLIENTS.map(c=>`<tr class="${c.over?'bd':''}"><td><b>${esc(c.n)}</b></td><td>${c.pay}</td><td class="r">${c.lim?fmt(c.lim):'—'}</td><td class="r">${fmt(c.debt)}</td><td class="r">${c.over?fmt(c.over):'—'}</td><td>${c.over||(c.lim&&c.debt>c.lim)?tag('только предоплата','bad'):tag('разрешена','ok')}</td></tr>`))}</div>`};

const CONTR=[
 {n:'Д-БТ-112/26',who:'ТОО «Нурлы Курылыс»',t:'Поставка бетона, ЖК «Самал Парк»',sum:96000000,to:'31.12.2026',st:'действует',k:'клиент'},
 {n:'Д-БТ-118/26',who:'ТОО «Алтын Квартал»',t:'Поставка бетона, очередь 2',sum:64000000,to:'30.06.2027',st:'действует · просрочка',k:'клиент'},
 {n:'Д-БТ-131/26',who:'ТОО «Бастау Девелопмент»',t:'Бетон и насос, школа',sum:38000000,to:'31.03.2027',st:'действует',k:'клиент'},
 {n:'Д-БТ-140/26',who:'ТОО «Мега Монолит»',t:'Бетон, склад-ангар',sum:22000000,to:'28.02.2027',st:'стоп отгрузок',k:'клиент'},
 {n:'Д-ПС-07/26',who:'ТОО «Цемент Альянс»',t:'Поставка цемента ЦЕМ I/II',sum:410000000,to:'31.12.2026',st:'продление на 2027 — согласование',k:'поставщик'},
 {n:'Д-ПС-11/26',who:'ТОО «Тау Тас»',t:'Щебень фр. 5–20, 20–40',sum:180000000,to:'31.12.2026',st:'действует',k:'поставщик'},
 {n:'Д-ВГ-01/26',who:'ТасБетон ↔ ТасСтрой',t:'Бетон по внутригрупповой цене −7%',sum:0,to:'бессрочно',st:'действует',k:'внутри группы'},
 {n:'Д-ВГ-02/26',who:'ТасТранс ↔ ТасБетон',t:'Доставка миксерами, тариф по зонам',sum:0,to:'бессрочно',st:'нет доп. соглашения о тарифах 2026',k:'внутри группы'}
];
SC.contracts=()=>hint('договор — карточка с условиями: цены по маркам, лимит, отсрочка, срок. Заявки и отгрузки проверяются по договору автоматически: истёк срок или кончилась сумма — сигнал юристу и менеджеру. Скан подписанного экземпляра хранится в карточке.')+
 `<div class="box"><h3>Договоры группы <small>${CONTR.length} действующих</small></h3>${tbl(['Номер','Сторона','Предмет','Тип','>Сумма','Срок','Статус'],CONTR.map(c=>`<tr class="ck ${/стоп|нет доп|просрочка/.test(c.st)?'hl':''}" onclick="contrM('${c.n}')"><td class="mono">${c.n}</td><td>${esc(c.who)}</td><td>${esc(c.t)}</td><td>${tag(c.k,c.k==='внутри группы'?'s':'')}</td><td class="r">${c.sum?fmt(c.sum):'—'}</td><td class="mono">${c.to}</td><td>${esc(c.st)}</td></tr>`))}</div>`+
 `<div class="g2"><div class="box"><h3>Цены по маркам в договорах</h3>${tbl(['Марка','>Базовая','>«Нурлы Курылыс»','>ТасСтрой (−7%)'],MARKS.map(m=>`<tr><td><b>${m.k}</b> ${m.b}</td><td class="r">${fmt(m.p)}</td><td class="r">${fmt(m.p*0.97)}</td><td class="r">${fmt(m.p*0.93)}</td></tr>`))}</div><div class="box"><h3>Доставка по зонам</h3>${tbl(['Зона','>₸ за м³'],DELIV.map(d=>`<tr><td>${d.z}</td><td class="r">${fmt(d.p)}</td></tr>`))}<div class="note">Минимальная оплата рейса — 6 м³. Простой миксера на объекте сверх 30 минут — 9 000 ₸/час, считается по отметкам водителя.</div></div></div>`;

/* ---------- логистика ---------- */
SC.sched=()=>{const H0=7*60,H1=21*60,W=H1-H0;const xp=m=>Math.max(0,Math.min(100,(m-H0)/W*100));
 const rows=MIX.map((mx,mi)=>{const L=TRIPS.filter(t=>t.mix===mi);return `<div class="gr"><div><b>${mx.k}</b> · ${esc(mx.d.split(' ')[0])} <small class="mono" style="color:var(--muted)">${mx.cap} м³</small></div><div class="lane">${L.map(t=>{const cls=t.st==='завершён'?(t.ttn?'done':'nottn'):t.st==='план'?'plan':'go';return `<div class="trip ${cls}" style="left:${xp(t.ld)}%;width:${xp(t.ret)-xp(t.ld)}%" onclick="tripM('${t.id}')" title="${t.id}">${t.o.m} · ${esc(t.o.ob.n.split(',')[0])}</div>`}).join('')}<div class="nowl" style="left:${xp(NOW)}%"></div></div></div>`}).join('');
 const hrs=[];for(let h=7;h<21;h++)hrs.push(`<span>${String(h).padStart(2,'0')}:00</span>`);
 return hint('диспетчер видит все 12 миксеров на шкале дня: загрузка → дорога → выгрузка → возврат. Время — из отметок водителя в телефоне. Красный рейс — завершён без фото ТТН, он не засчитан и не оплачивается. Клик по рейсу — подробности.')+
 strip([['Рейсов сегодня',TRIPS.filter(t=>t.st!=='стоп').length,'по 7 заявкам'],['В пути / на объекте',TRIPS.filter(t=>/в пути|выгрузка|загрузка|возврат/.test(t.st)).length,'сейчас'],['Завершено',TRIPS.filter(t=>t.st==='завершён').length,''],['Без фото ТТН',TRIPS.filter(t=>t.st==='завершён'&&!t.ttn).length,'не засчитаны','rd'],['Остановлено',TRIPS.filter(t=>t.st==='стоп').length+' рейса','просрочка клиента']])+
 `<div class="gt"><div class="gtin"><div class="gh"><div>Миксер · водитель</div><div class="hrs">${hrs.join('')}</div></div>${rows}</div></div>
 <div class="note"><span class="dot" style="background:var(--ok)"></span>завершён с ТТН <span class="dot" style="background:var(--bad);margin-left:10px"></span>без ТТН <span class="dot" style="background:var(--y);margin-left:10px"></span>в работе <span class="dot" style="background:#fff;border:1px dashed var(--line2);margin-left:10px"></span>план · красная линия — сейчас ${hm(NOW)}</div>
 <div class="btns"><button class="bt y" onclick="replan()">Пересчитать график</button><button class="bt o" onclick="go('trips')">Рейсы и ТТН</button></div>`};

let TRF='все';
SC.trips=()=>{const L=TRIPS.filter(t=>t.st!=='план'&&t.st!=='стоп'&&(TRF==='все'||(TRF==='без ТТН'&&t.st==='завершён'&&!t.ttn)||(TRF==='в работе'&&t.st!=='завершён')));
 const done=TRIPS.filter(t=>t.st==='завершён'),nt=done.filter(t=>!t.ttn);
 return said('Водители часто ТТН-ки профукивают или не подписывают. Если не приложил фотку — чтобы ему рейс не засчитывался.','Так и сделано: рейс закрывается только с фото подписанной ТТН. Без фото — «не засчитан»: не идёт в оплату водителю и подсвечен диспетчеру и бухгалтерии.')+
 strip([['Завершено рейсов',done.length,fmt(done.reduce((s,t)=>s+t.vol,0))+' м³'],['С фото ТТН',done.length-nt.length,'засчитаны','gd'],['Без фото ТТН',nt.length,'не засчитаны, не оплачиваются','rd'],['К оплате водителям',fmt((done.length-nt.length)*TTN_PAY)+' ₸',`${fmt(TTN_PAY)} ₸ за рейс`]])+
 `<div class="fbt">${['все','без ТТН','в работе'].map(f=>`<button class="${TRF===f?'on':''}" onclick="TRF='${f}';build()">${f}</button>`).join('')}</div>`+
 `<div class="box">${tbl(['Рейс','Миксер · водитель','Объект','Марка','>м³','Загрузка','На объекте','Выгрузка','Возврат','ТТН','Статус'],L.map(t=>{const mx=MIX[t.mix];const nott=t.st==='завершён'&&!t.ttn;return `<tr class="ck ${nott?'bd':''}" onclick="tripM('${t.id}')"><td class="mono">${t.id}</td><td>${mx.k} · ${esc(mx.d)}</td><td>${esc(t.o.ob.n)}</td><td>${t.o.m}</td><td class="r">${t.vol}</td><td class="mono">${hm(t.ld)}</td><td class="mono">${t.arr<=NOW?hm(t.arr):'—'}</td><td class="mono">${t.unl<=NOW?hm(t.unl):'—'}</td><td class="mono">${t.ret<=NOW?hm(t.ret):'—'}</td><td>${t.ttn?tag('фото ✓','ok'):t.st==='завершён'?tag('нет фото','bad'):tag('ждём','')}</td><td>${nott?tag('не засчитан','bad'):t.st==='завершён'?tag('засчитан','ok'):tag(t.st,'y')}</td></tr>`}))}</div>
 <div class="btns"><button class="bt r" onclick="askTtn()">Запросить фото ТТН у ${nt.length} водителей</button><button class="bt o" onclick="act('ttnrep')">Выгрузить реестр ТТН для бухгалтерии</button></div>`};

/* ---------- завод ---------- */
SC.batch=()=>{const B=ORD.filter(o=>!o.st.startsWith('стоп')).map((o,i)=>{const r=MARKS[MK[o.m]].r;const done=TRIPS.filter(t=>t.o===o&&t.st!=='план').reduce((s,t)=>s+t.vol,0);const dev=[0,0.6,-0.4,4.2,0.9,-1.1,1.4][i%7];return {o,r,done,dev,cem:r[0]*done*(1+dev/100)/1000}});
 return hint('мастер РБУ видит план замесов по заявкам. Норма расхода — из рецептуры марки, факт — с весов дозаторов (или вводом мастера). Перерасход цемента больше 3% подсвечивается и попадает в отчёт — это деньги: 1% цемента на 1 000 м³ ≈ 120 000 ₸.')+
 `<div class="box"><h3>Замесы сегодня <small>по заявкам · факт на ${hm(NOW)}</small></h3>${tbl(['Заявка','Марка','Объект','>План, м³','>Замешано','>Цемент норма, т','>Цемент факт, т','>Откл., %'],B.map(x=>{const norm=x.r[0]*x.done/1000;return `<tr class="${x.dev>3?'bd':''}"><td class="mono">${x.o.id}</td><td><b>${x.o.m}</b></td><td>${esc(x.o.ob.n)}</td><td class="r">${x.o.v}</td><td class="r">${x.done}</td><td class="r">${norm.toFixed(2)}</td><td class="r">${x.cem.toFixed(2)}</td><td class="r">${x.dev>0?'+':''}${String(x.dev).replace('.',',')}</td></tr>`}))}</div>`+
 `<div class="box"><h3>Рецептуры на 1 м³ <small>утверждает технолог · версия 2026-12 (зимняя)</small></h3>${tbl(['Марка','Класс','>Цемент, кг','>Песок, т','>Щебень, т','>Добавка, л','>Противомороз., л','>Вода, л','>Материалы, ₸'],MARKS.map(m=>`<tr><td><b>${m.k}</b></td><td>${m.b}</td><td class="r">${m.r[0]}</td><td class="r">${m.r[1].toFixed(2)}</td><td class="r">${m.r[2].toFixed(2)}</td><td class="r">${m.r[3].toFixed(1)}</td><td class="r">${String(ANTIFROST).replace('.',',')}</td><td class="r">${m.r[4]}</td><td class="r">${fmt(costM3(m.k))}</td></tr>`))}<div class="btns"><button class="bt o s" onclick="act('recipe')">Новая версия рецептуры</button><button class="bt o s" onclick="act('lab')">Протокол испытаний кубов</button></div></div>`};

SC.raw=()=>{const sil=RAW.map(r=>{const p=r.q/r.cap*100;const cls=r.days<2?'low':r.days<5?'mid':'';return `<div class="silo ${cls}"><b>${esc(r.n)}</b><div class="tank"><i style="height:${p}%"></i></div><small class="mono">${fmt(r.q)} из ${fmt(r.cap)} ${r.u}</small><small>расход ${fmt(r.day)} ${r.u}/день</small><small><b style="display:inline;color:${r.days<2?'var(--bad)':'inherit'}">хватит на ${r.days.toFixed(1).replace('.',',')} дн</b></small></div>`}).join('');
 return hint('остатки считаются сами: приход по накладной поставщика − расход по замесам. Когда запаса меньше чем на 2 дня — заявка снабженцу создаётся автоматически, с поставщиком и ценой последней закупки.')+
 `<div class="silos">${sil}</div><div class="g2" style="margin-top:16px"><div class="box"><h3>Движение за неделю</h3>${tbl(['Материал','>Приход','>Расход','>Остаток'],RAW.map(r=>`<tr><td>${esc(r.n)}</td><td class="r">${fmt(r.day*5.2)}</td><td class="r">${fmt(r.day*5)}</td><td class="r">${fmt(r.q)} ${r.u}</td></tr>`))}</div>
 <div class="box"><h3>Сигналы</h3><div class="badbox"><b>Цемент ЦЕМ I 42,5Н — хватит на ${RAW[0].days.toFixed(1).replace('.',',')} дня.</b> Создана заявка ЗК-412 на 60 т у «Цемент Альянс» по 36 000 ₸/т. Ждёт согласования финансиста — статья «Цемент» в декабре уже идёт с перерасходом.</div><div class="warnbox">Щебень 5–20 — на ${RAW[3].days.toFixed(1).replace('.',',')} дня. Рекомендуемая партия — 600 т (10 машин).</div><div class="btns"><button class="bt y s" onclick="go('buy')">К закупкам</button><button class="bt o s" onclick="act('inv')">Инвентаризация склада</button></div></div></div>`};

const BUY=[
 {n:'ЗК-412',w:'Цемент ЦЕМ I 42,5Н',q:'60 т',sum:2160000,sup:'ТОО «Цемент Альянс»',st:'согласование финансиста',art:'Цемент',auto:1},
 {n:'ЗК-411',w:'Щебень фр. 5–20',q:'600 т',sum:3720000,sup:'ТОО «Тау Тас»',st:'счёт получен',art:'Инертные (песок, щебень)',auto:1},
 {n:'ЗК-409',w:'Добавка противоморозная',q:'6 000 л',sum:5280000,sup:'ТОО «ХимСтрой»',st:'оплачено · в пути',art:'Добавки, противоморозная'},
 {n:'ЗК-405',w:'Барабан миксера М-09: ремонт',q:'1 работа',sum:1350000,sup:'СТО «Автомикс»',st:'согласовано',art:'Ремонт и запчасти'},
 {n:'ЗК-401',w:'Песок мытый',q:'900 т',sum:3420000,sup:'ТОО «Карьер Сай»',st:'получено',art:'Инертные (песок, щебень)'}
];
SC.buy=()=>{return hint('заявка на закупку проходит маршрут: снабжение → финансист (проверка остатка бюджета статьи) → директор, если сверх лимита. Оплата уходит в план ДДС, приход — в склад сырья, документы — в 1С.')+
 `<div class="box"><h3>Заявки на закупку <small>декабрь</small></h3>${tbl(['№','Что','Кол-во','Поставщик','>Сумма','Статья бюджета','>Остаток статьи','Статус',''],BUY.map(b=>{const bu=BUD.find(x=>x[1]===b.art);const left=bu?bu[2]-bu[3]:0;return `<tr class="${left<b.sum?'hl':''}"><td class="mono">${b.n}${b.auto?' '+tag('авто','s'):''}</td><td>${esc(b.w)}</td><td>${b.q}</td><td>${esc(b.sup)}</td><td class="r">${fmt(b.sum)}</td><td>${esc(b.art)}</td><td class="r">${bu?fmt(left):'—'}</td><td>${tag(b.st,/получено|оплачено/.test(b.st)?'ok':/согласование/.test(b.st)?'y':'')}</td><td>${/согласование|счёт/.test(b.st)?`<button class="bt s" onclick="buyOk('${b.n}')">Согласовать</button>`:''}</td></tr>`}))}</div>
 <div class="box"><h3>Поставщики сырья <small>цены последних закупок</small></h3>${tbl(['Поставщик','Материал','>Цена','Отсрочка','Договор'],RAW.map(r=>`<tr><td>${esc(r.sup)}</td><td>${esc(r.n)}</td><td class="r">${fmt(r.p)} ₸/${r.u==='т'?'т':'л'}</td><td>${r.k.startsWith('cem')?'10 дней':'по факту'}</td><td class="mono">${r.k.startsWith('cem')?'Д-ПС-07/26':r.k.startsWith('g')?'Д-ПС-11/26':'—'}</td></tr>`))}</div>`};

/* ---------- табель и переработки (декабрь, 1–10.12) ---------- */
/* cl — заявлено часов переработки за 10 дней, cf — подтверждено по рейсам/отметкам */
const TAB=MIX.map((m,i)=>{const cl=[6,4,9,2,5,8,3,7,4,10,2,6][i];const cf=[5.5,4,3.5,2,4.8,2.5,3,6.7,4,4,2,5.8][i];return {n:m.d,pos:'Водитель миксера '+m.k,days:i===7?8:10,trips:[44,41,38,36,43,35,40,42,39,33,37,41][i],cl,cf,st:'ждёт'}}).concat([
 {n:'Болат Сагинтаев',pos:'Начальник РБУ',days:10,trips:0,cl:6,cf:6,st:'ждёт',plant:1},
 {n:'Ержан Касымов',pos:'Оператор БСУ',days:10,trips:0,cl:12,cf:7.5,st:'ждёт',plant:1},
 {n:'Мейрам Алиев',pos:'Машинист насоса',days:9,trips:0,cl:5,cf:4.5,st:'ждёт',plant:1}
]);
const OTRATE=3100; /* ₸ за час переработки (×1,5 по ТК РК от средней ставки) */
let TABF='все';
SC.tabel=()=>{const L=TAB.filter(r=>TABF==='все'||(TABF==='расхождения'&&r.cl>r.cf+0.4));const sumCl=TAB.reduce((s,r)=>s+r.cl,0),sumCf=TAB.reduce((s,r)=>s+r.cf,0);
 return said('Есть приписки по переработке: после официального дня, после 18:00, два часа задержался — доплачиваем. Как бы контролировать этот момент?','Переработку не вводят руками: она считается из отметок рейсов (возврат на базу, GPS), смен БСУ и прохода на завод. Заявленное сверх подтверждённого подсвечивается и без согласования руководителя в оплату не идёт.')+
 strip([['Заявлено часов',fmt(sumCl),'1–10 декабря'],['Подтверждено данными',fmt(sumCf),'рейсы, смены, проходная','gd'],['Расхождение',fmt(sumCl-sumCf)+' ч','≈ '+fmt((sumCl-sumCf)*OTRATE)+' ₸','rd'],['Сотрудников с расхождением',TAB.filter(r=>r.cl>r.cf+0.4).length,'из '+TAB.length]])+
 `<div class="fbt">${['все','расхождения'].map(f=>`<button class="${TABF===f?'on':''}" onclick="TABF='${f}';build()">${f}</button>`).join('')}</div>`+
 `<div class="box"><h3>Табель и переработки · 1–10 декабря <small>видят только руководство, финансист и кадры</small></h3>${tbl(['Сотрудник','Должность','>Дней','>Рейсов','>Заявлено, ч','>Подтверждено, ч','>Разница','>К оплате','Решение'],L.map((r,i)=>{const d=r.cl-r.cf;const k=TAB.indexOf(r);return `<tr class="${d>0.4&&r.st==='ждёт'?'bd':''}"><td><b>${esc(r.n)}</b></td><td>${esc(r.pos)}</td><td class="r">${r.days}</td><td class="r">${r.trips||'—'}</td><td class="r">${String(r.cl).replace('.',',')}</td><td class="r">${String(r.cf).replace('.',',')}</td><td class="r">${d>0.4?'+'+String(+d.toFixed(1)).replace('.',','):'—'}</td><td class="r">${fmt((r.st==='принято полностью'?r.cl:r.cf)*OTRATE)}</td><td>${r.st==='ждёт'?(d>0.4?`<button class="bt s" onclick="otM(${k})">Разобрать</button>`:`<button class="bt g s" onclick="otOk(${k},0)">Принять</button>`):tag(r.st,'ok')}</td></tr>`}))}</div>
 <div class="note">Ставка переработки в демо — ${fmt(OTRATE)} ₸/ч (условно, ×1,5 от средней часовой по ТК РК). Табель уходит в 1С для начисления зарплаты.</div>`};

const DOCS=[
 {n:'СЗ-2291',t:'Договор поставки цемента на 2027 (Д-ПС-07/27)',who:'Снабжение',route:['Снабжение','Юрист','Финансист','Директор'],cur:'Директор',sum:460000000,d:'09.12'},
 {n:'СЗ-2290',t:'Доп. соглашение: тарифы доставки 2026 ТасТранс ↔ ТасБетон',who:'Финансист',route:['Финансист','Юрист','Директор ТасТранс','Директор ТасБетон'],cur:'Юрист',sum:0,d:'10.12'},
 {n:'СЗ-2288',t:'Счёт СТО «Автомикс»: ремонт барабана М-09',who:'Механик',route:['Механик','Финансист','Директор'],cur:'Директор',sum:1350000,d:'08.12'},
 {n:'СЗ-2285',t:'Приказ: зимний режим работы РБУ с 15.12',who:'Кадры',route:['Кадры','Директор'],cur:'—',sum:0,d:'05.12',done:1},
 {n:'СЗ-2283',t:'Акт сверки с ТОО «Алтын Квартал» на 30.11',who:'Бухгалтерия',route:['Бухгалтерия','Финансист','Клиент'],cur:'Клиент',sum:13100000,d:'03.12'},
 {n:'СЗ-2280',t:'Претензия ТОО «Мега Монолит»: просрочка оплаты',who:'Юрист',route:['Юрист','Директор','Клиент'],cur:'Директор',sum:1150000,d:'02.12'}
];
SC.docs=()=>hint('каждый документ идёт по своему маршруту: кто согласует и в каком порядке. Видно, у кого он лежит и сколько дней. Подписанный скан хранится в карточке договора или сделки, а не в чате.')+
 strip([['В работе',DOCS.filter(d=>!d.done).length,''],['Ждут директора',DOCS.filter(d=>d.cur==='Директор').length,'','rd'],['Подписано за декабрь',14,''],['Среднее время согласования','2,1 дн','цель — 1 день']])+
 `<div class="box">${DOCS.map((d,i)=>`<div style="padding:10px 0;border-bottom:1px solid var(--line)"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><span class="mono">${d.n}</span> · <b>${esc(d.t)}</b>${d.sum?` · <span class="mono">${fmt(d.sum)} ₸</span>`:''}<div class="note" style="margin-top:2px">от ${d.d} · инициатор: ${d.who}</div></div><div>${d.done?tag('подписан','ok'):d.cur==='Директор'?`<button class="bt y s" onclick="docOk(${i})">Согласовать</button> <button class="bt o s" onclick="docNo(${i})">Вернуть</button>`:tag('у: '+d.cur,'y')}</div></div><div class="route">${d.route.map((r,j)=>{const ci=d.route.indexOf(d.cur);const cls=d.done||(ci>j)?'ok':ci===j?'cur':'';return `<span class="${cls}">${j+1}. ${r}</span>`}).join('')}</div></div>`).join('')}</div>`;

/* ---------- финансы ---------- */
let BUDV='ЦФО';
SC.budget=()=>{const sp=BUD.reduce((s,b)=>s+b[2],0),sf=BUD.reduce((s,b)=>s+b[3],0),sx=BUD.reduce((s,b)=>s+b[4],0);const ip=INCBUD.reduce((s,b)=>s+b[1],0),ix=INCBUD.reduce((s,b)=>s+b[3],0);
 const cfos=[...new Set(BUD.map(b=>b[0]))];
 return said('Бюджетирование хотел бы внедрить. Пока компания не планирует свои расходы и доходы — идёт вслепую, живёт своей операционкой и не развивается.','Бюджет по ЦФО и статьям: план на месяц, факт подтягивается из оплат, закупок и табеля, прогноз до конца месяца. Заявка на закупку проверяет остаток статьи до согласования. Резервы — отдельной строкой.')+
 strip([['Доходы: план декабря',mln(ip)+' ₸','прогноз '+mln(ix)],['Расходы: план',mln(sp)+' ₸','факт на 11.12 — '+mln(sf)],['Расходы: прогноз',mln(sx)+' ₸',(sx>sp?'+':'')+mln(sx-sp)+' к плану',sx>sp?'rd':'gd'],['Результат месяца, прогноз',mln(ix-sx)+' ₸','план '+mln(ip-sp)]])+
 `<div class="fbt">${['ЦФО','Год 2026'].map(f=>`<button class="${BUDV===f?'on':''}" onclick="BUDV='${f}';build()">${f==='ЦФО'?'Декабрь по ЦФО и статьям':'Год: план-факт по месяцам'}</button>`).join('')}</div>`+
 (BUDV==='ЦФО'?`<div class="box"><h3>Расходы декабря <small>план · факт на 11.12 · прогноз месяца · освоение</small></h3>${tbl(['ЦФО / статья','>План','>Факт','>Освоено','>Прогноз','>Откл.',''],cfos.flatMap(c=>{const L=BUD.filter(b=>b[0]===c);const p=L.reduce((s,b)=>s+b[2],0),f=L.reduce((s,b)=>s+b[3],0),x=L.reduce((s,b)=>s+b[4],0);return [`<tr class="grp"><td>${c}</td><td class="r">${fmt(p)}</td><td class="r">${fmt(f)}</td><td></td><td class="r">${fmt(x)}</td><td class="r">${x>=p?'+':''}${fmt(x-p)}</td><td></td></tr>`].concat(L.map(b=>{const k=BUD.indexOf(b);return `<tr class="${b[4]>b[2]*1.03?'bd':''}"><td style="padding-left:20px">${esc(b[1])}</td><td class="r">${fmt(b[2])}</td><td class="r">${fmt(b[3])}</td><td style="min-width:90px">${bar(pct(b[3],b[2]),b[3]>b[2]?'r':'')}</td><td class="r">${fmt(b[4])}</td><td class="r">${b[4]>=b[2]?'+':''}${fmt(b[4]-b[2])}</td><td><button class="bt o s" onclick="budM(${k})">Расшифровка</button></td></tr>`}))}).concat([`<tr class="sum"><td>Итого расходы</td><td class="r">${fmt(sp)}</td><td class="r">${fmt(sf)}</td><td></td><td class="r">${fmt(sx)}</td><td class="r">${sx>=sp?'+':''}${fmt(sx-sp)}</td><td></td></tr>`]))}</div>
 <div class="g2"><div class="box"><h3>Доходы декабря</h3>${tbl(['Статья','>План','>Факт','>Прогноз'],INCBUD.map(b=>`<tr><td>${b[0]}</td><td class="r">${fmt(b[1])}</td><td class="r">${fmt(b[2])}</td><td class="r">${fmt(b[3])}</td></tr>`))}</div><div class="box"><h3>Почему перерасход</h3><div class="kv"><span>Добавки: противоморозная с 01.12</span><span class="mono">+2,0 млн</span></div><div class="kv"><span>Ремонт: барабан М-09 вне плана</span><span class="mono">+1,7 млн</span></div><div class="kv"><span>Цемент: цена +6% с 01.12</span><span class="mono">+3,1 млн</span></div><div class="kv"><span>Переработки водителей</span><span class="mono">+0,75 млн</span></div><div class="btns"><button class="bt y s" onclick="act('budfix')">Перераспределить из резерва</button><button class="bt o s" onclick="act('budplan')">План на январь</button></div></div></div>`
 :`<div class="box"><h3>Год 2026: объём и EBITDA, план-факт</h3>${tbl(['Месяц','>Объём план, м³','>Объём факт','>Откл.','>Выручка факт','>EBITDA факт'],MON.map((m,i)=>`<tr class="${i===11?'hl':''}"><td>${m}${i===11?' (на 11.12)':''}</td><td class="r">${fmt(VOLPLAN[i])}</td><td class="r">${fmt(VOL[i])}</td><td class="r">${i<11?(VOL[i]>=VOLPLAN[i]?'+':'')+fmt(VOL[i]-VOLPLAN[i]):'—'}</td><td class="r">${fmt(PL[i].rev)}</td><td class="r">${fmt(PL[i].ebitda)}</td></tr>`))}</div>`)};

SC.dds=()=>{let bal=OPEN_CASH;const rows=DDSW.map(w=>{const i=w[2].reduce((s,x)=>s+x[1],0),o=w[3].reduce((s,x)=>s+x[1],0);const b0=bal;bal+=i-o;return {w,i,o,b0,b1:bal}});const gap=rows.find(r=>r.b1<0);
 return hint('ДДС собирается из оплат по банку (выписка из 1С), счетов на оплату и графика платежей по договорам. Будущие недели — прогноз: ожидаемые оплаты клиентов по срокам отсрочки и плановые платежи. Кассовый разрыв виден заранее.')+
 strip([['Остаток на 01.12',mln(OPEN_CASH)+' ₸','все счета группы'],['Поступления декабря',mln(rows.reduce((s,r)=>s+r.i,0))+' ₸','факт + прогноз'],['Выплаты декабря',mln(rows.reduce((s,r)=>s+r.o,0))+' ₸','факт + план'],gap?['Кассовый разрыв',mln(gap.b1)+' ₸','неделя '+gap.w[0],'rd']:['Разрыва нет','—','']])+
 `<div class="box"><h3>Платёжный календарь декабря <small>по неделям</small></h3>${tbl(['Неделя','Тип','>На начало','>Поступления','>Выплаты','>На конец'],rows.map(r=>`<tr class="ck ${r.b1<0?'bd':''}" onclick="ddsM(${rows.indexOf(r)})"><td class="mono">${r.w[0]}</td><td>${r.w[1]}</td><td class="r">${fmt(r.b0)}</td><td class="r">${fmt(r.i)}</td><td class="r">${fmt(r.o)}</td><td class="r"><b>${fmt(r.b1)}</b></td></tr>`))}</div>`+
 (gap?`<div class="badbox"><b>Неделя ${gap.w[0]}: не хватает ${mln(-gap.b1)} ₸.</b> 25.12 — ФОТ и налоги. Варианты: взыскать просрочку «Алтын Квартал» (2,3 млн) и «Мега Монолит» (1,15 млн), перенести оплату цемента (9,4 млн) на 05.01 — поставщик даёт отсрочку 10 дней, получить оплату ТасСтрой за ноябрь раньше срока.</div>`:'')+
 `<div class="btns"><button class="bt y" onclick="ddsFix()">Применить: взыскать просрочку + перенести цемент</button><button class="bt o" onclick="act('bank')">Загрузить выписку банка</button></div>`};

let PLCO='все';
SC.pnl=()=>{const rev=YTD('rev'),mat=YTD('mat'),fuel=YTD('fuel'),sal=YTD('sal'),rep=YTD('rep'),adm=YTD('adm'),am=YTD('am');const eb=rev-mat-fuel-sal-rep-adm;const sh={все:1,ТасБетон:0.62,ТасТранс:0.21,ТасСтрой:0.27}[PLCO];
 const L=[['Выручка (без внутригрупповых)',rev],['Материалы по рецептурам',-mat],['ГСМ',-fuel],['ФОТ',-sal],['Ремонт техники',-rep],['Административные',-adm],['EBITDA',eb,1],['Амортизация',-am],['КПН (20%)',-(eb-am)*0.2],['Чистая прибыль',(eb-am)*0.8,1]];
 return hint('P&L по начислению: выручка — по отгрузкам (рейсы с ТТН), себестоимость — по рецептурам и фактическому расходу, ФОТ — из табеля. Внутригрупповые обороты в консолидации исключены. Можно смотреть по каждой компании.')+
 `<div class="fbt">${['все','ТасБетон','ТасТранс','ТасСтрой'].map(f=>`<button class="${PLCO===f?'on':''}" onclick="PLCO='${f}';build()">${f==='все'?'Группа (консолидация)':f}</button>`).join('')}</div>`+
 `<div class="g31"><div class="box"><h3>Отчёт о прибылях и убытках · янв–ноя 2026 <small>${PLCO==='все'?'группа':CO[{ТасБетон:'B',ТасТранс:'T',ТасСтрой:'S'}[PLCO]].n}</small></h3>${tbl(['Статья','>Сумма, ₸','>% выручки'],L.map(x=>`<tr class="${x[2]?'sum':''}"><td>${x[0]}</td><td class="r">${fmt(x[1]*sh)}</td><td class="r">${pct(Math.abs(x[1]),rev)}</td></tr>`))}</div>
 <div class="box"><h3>Баланс упрощённый · на 30.11 <small>группа</small></h3><div class="kv"><span>Денежные средства</span><span class="mono">${fmt(OPEN_CASH)}</span></div><div class="kv"><span>Дебиторская задолженность</span><span class="mono">${fmt(CLIENTS.filter(c=>!c.ig).reduce((s,c)=>s+c.debt,0))}</span></div><div class="kv"><span>Запасы сырья</span><span class="mono">${fmt(RAW.reduce((s,r)=>s+r.q*(r.u==='т'?r.p:r.p),0))}</span></div><div class="kv"><span>Основные средства (РБУ, 12 миксеров, 3 насоса)</span><span class="mono">${fmt(612000000)}</span></div><div class="kv"><span><b>Активы</b></span><b class="mono">${fmt(OPEN_CASH+28400000+38000000+612000000)}</b></div><div class="kv"><span>Кредиторская задолженность</span><span class="mono">${fmt(46200000)}</span></div><div class="kv"><span>Кредиты и лизинг техники</span><span class="mono">${fmt(188000000)}</span></div><div class="kv"><span>Собственный капитал</span><span class="mono">${fmt(OPEN_CASH+28400000+38000000+612000000-46200000-188000000)}</span></div><div class="note">Баланс собирается из портала и 1С. Пока учёт в 1С не приведён в порядок, строки помечаются «предварительно».</div></div></div>`};

SC.ig=()=>{return said('Внутригрупповые обороты есть, учёт номинально ведётся, но в 1С информация не очень достоверная — банк с кассой не сходятся.','Каждая операция внутри группы создаётся один раз и попадает в книги обеих компаний. Сверка — автоматически по парам: расхождение видно сразу, с документом, которого не хватает.')+
 `<div class="box"><h3>Внутригрупповые обороты · янв–ноя 2026 <small>по книгам продавца и покупателя</small></h3>${tbl(['Продавец → покупатель','Что','>У продавца','>У покупателя','>Расхождение','Сверка'],IG.map((x,i)=>{const d=x[3]-x[4];return `<tr class="${d?'bd':''}"><td><b>${CO[x[0]].s}</b> → <b>${CO[x[1]].s}</b></td><td>${esc(x[2])}</td><td class="r">${fmt(x[3])}</td><td class="r">${fmt(x[4])}</td><td class="r">${d?fmt(d):'—'}</td><td>${d?`<button class="bt s" onclick="igM(${i})">Разобрать</button>`:tag('сходится','ok')}</td></tr>`}))}</div>
 <div class="g2"><div class="box"><h3>Сальдо между компаниями · на 30.11</h3><div class="kv"><span>ТасСтрой должна ТасБетон</span><span class="mono">${fmt(21600000)}</span></div><div class="kv"><span>ТасБетон должна ТасТранс</span><span class="mono">${fmt(7400000)}</span></div><div class="kv"><span>ТасСтрой должна ТасТранс</span><span class="mono">${fmt(3100000)}</span></div><div class="note">В консолидированном P&amp;L и ДДС эти суммы исключаются — группа не «зарабатывает» сама на себе.</div></div>
 <div class="box"><h3>Активы, которые работают на всю группу</h3>${tbl(['Актив','Владелец','Кто пользуется','>Аренда в мес'],[['12 миксеров','ТасТранс','ТасБетон, ТасСтрой','по тарифу рейсов'],['3 автобетононасоса','ТасТранс','ТасСтрой, внешние','по часам'],['Земля под РБУ','ТасСтрой','ТасБетон','600 000 ₸'],['АЗС завода','ТасБетон','ТасТранс','перевыставление ГСМ']].map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td class="r">${r[3]}</td></tr>`))}</div></div>`};

let FMS='база',FMQ=0;
const FMSC={база:{v:118000,p:33200,cem:44000,ext:0.66},рост:{v:136000,p:34100,cem:44000,ext:0.70},спад:{v:98000,p:32000,cem:47000,ext:0.60}};
function fmCalc(s,q){const x=FMSC[s];const rev=x.v*x.p*(x.ext+(1-x.ext)*0.93)+x.v*DLV;const cem=x.v*0.31*x.cem;const iner=x.v*(0.78*RAWP.sand+1.07*RAWP.gravel)*(q?0.72:1);const oth=x.v*4200;const fot=232000000;const fuel=x.v*1650+14000000;const capex=q?145000000:0;const eb=rev-cem-iner-oth-fot-fuel-48000000-26000000;return {x,rev,cem,iner,oth,fot,fuel,eb,capex,cash:eb-capex-38000000}}
SC.fm=()=>{const r=fmCalc(FMS,FMQ);const all=['база','рост','спад'].map(s=>[s,fmCalc(s,FMQ)]);
 return hint('финмодель сезона 2027 привязана к фактам 2026: объёмы, цены, рецептуры, ФОТ. Меняете допущения — пересчитываются P&L, EBITDA и деньги. Сценарий «свой карьер» — добыча инертных с III квартала: вложения против экономии на щебне и песке.')+
 `<div class="fbt">${Object.keys(FMSC).map(s=>`<button class="${FMS===s?'on':''}" onclick="FMS='${s}';build()">Сценарий: ${s}</button>`).join('')}<button class="${FMQ?'on':''}" onclick="FMQ=FMQ?0:1;build()">${FMQ?'✓ ':''}Свой карьер инертных с III кв.</button></div>`+
 strip([['Объём 2027',fmt(r.x.v)+' м³','2026 — '+fmt(VOL.reduce((s,v)=>s+v,0)+2600)],['Средняя цена',fmt(r.x.p)+' ₸/м³',''],['EBITDA 2027',mln(r.eb)+' ₸',pct(r.eb,r.rev)+'% выручки',r.eb>0?'gd':'rd'],['Свободные деньги',mln(r.cash)+' ₸',FMQ?'с вложением в карьер '+mln(r.capex):'после лизинга и процентов',r.cash>0?'':'rd']])+
 `<div class="g2"><div class="box"><h3>P&amp;L 2027 · сценарий «${FMS}»</h3>${tbl(['Статья','>Сумма'],[['Выручка',r.rev],['Цемент',-r.cem],['Инертные'+(FMQ?' (свой карьер с III кв.)':''),-r.iner],['Добавки, энергия, прочее',-r.oth],['ФОТ',-r.fot],['ГСМ',-r.fuel],['Ремонт и админ.',-74000000],['EBITDA',r.eb]].map((x,i)=>`<tr class="${i===7?'sum':''}"><td>${x[0]}</td><td class="r">${fmt(x[1])}</td></tr>`))}</div>
 <div class="box"><h3>Сравнение сценариев</h3>${tbl(['','>Объём, м³','>Цена','>Цемент ₸/т','>EBITDA','>Деньги'],all.map(([s,x])=>`<tr class="${s===FMS?'hl':''}"><td><b>${s}</b></td><td class="r">${fmt(x.x.v)}</td><td class="r">${fmt(x.x.p)}</td><td class="r">${fmt(x.x.cem)}</td><td class="r">${mln(x.eb)}</td><td class="r">${mln(x.cash)}</td></tr>`))}<div class="note">Риски сценария «спад»: цена цемента +7%, доля внешних клиентов 60%. Резерв на зиму 2027/28 закладывается из EBITDA сезона.</div><div class="btns"><button class="bt o s" onclick="act('fmxl')">Выгрузить в Excel</button><button class="bt o s" onclick="act('fmver')">Сохранить версию для руководства</button></div></div></div>`};

/* ---------- телефон водителя ---------- */
let HERO=TRIPS.find(t=>t.hero);if(!HERO){HERO=TRIPS.filter(t=>t.mix===ME_MIX).pop();HERO.st='выгрузка';HERO.ttn='';HERO.hero=1}
const STEPS=['Загружен на РБУ','Выехал','На объекте','Выгрузка завершена','Вернулся на базу'];
const DRV={done:{'загрузка':1,'в пути':2,'выгрузка':3,'возврат':4,'завершён':5}[HERO.st]||3,ttn:HERO.ttn?1:0,times:[HERO.ld,HERO.dep,HERO.arr,HERO.unl,HERO.ret],ot:0};
function phone(tab,body){return `<div class="phone"><div class="pbar"><span>${hm(NOW)}</span><span>ТасБетон · ${MIX[ME_MIX].k}</span><span>4G</span></div><div class="pbody">${body}</div><div class="ptabs"><a class="${tab==='drv'?'on':''}" onclick="go('drv')">Рейс</a><a class="${tab==='drvt'?'on':''}" onclick="go('drvt')">Мои рейсы и часы</a></div></div>`}
SC.drv=()=>{const t=HERO,mx=MIX[ME_MIX];const closed=DRV.done>=5&&DRV.ttn;
 const body=`<div class="pc now"><div><b>${t.id} · ${t.o.m} · ${t.vol} м³</b><small>${esc(t.o.ob.n)}</small><small>${esc(t.o.cl.n)} · заявка ${t.o.id}</small></div><div class="mono" style="font-size:12px">${mx.plate}</div></div>
 <div class="steps">${STEPS.map((s,i)=>`<div class="pc ${i<DRV.done?'done':i===DRV.done?'now':''}" onclick="${i===DRV.done?'drvStep()':''}"><div><b>${i+1}. ${s}</b><small>${i<DRV.done?'отмечено '+hm(DRV.times[i])+' · GPS ✓':i===DRV.done?'нажмите, когда будет':'—'}</small></div><div>${i<DRV.done?'✓':''}</div></div>`).join('')}</div>
 <div class="ttnph ${DRV.ttn?'ok':''}">${DRV.ttn?'✓ Фото подписанной ТТН приложено · '+hm(NOW)+'<br><small>подпись прораба объекта видна</small>':'Фото подписанной ТТН ещё нет.<br><b>Без него рейс не засчитывается и не оплачивается.</b>'}</div>
 ${DRV.ttn?'':`<button class="bt y bigb" onclick="drvTtn()">📷 Сфотографировать ТТН</button>`}
 <button class="bt ${closed?'g':''} bigb" onclick="drvClose()" ${closed?'disabled':''}>${closed?'Рейс закрыт и засчитан':'Закрыть рейс'}</button>`;
 return `<div class="phwrap">${phone('drv',body)}<div>${said('Если он не приложил фотку хотя бы — чтобы ему рейс не засчитывался.','В телефоне водителя пять отметок рейса с временем и GPS. Закрыть рейс без фото подписанной ТТН нельзя: такой рейс красный у диспетчера и не идёт в оплату.')}
 ${hint('водитель работает с телефона, интернет нужен только чтобы отправить отметку — если связи нет, отметка сохранится и уйдёт позже с исходным временем и координатами. Подменить время задним числом нельзя.')}
 <div class="box"><h3>Что видят другие</h3><div class="kv"><span>Диспетчер</span><span>рейс на шкале, статус в реальном времени</span></div><div class="kv"><span>Прораб клиента</span><span>SMS/WhatsApp: «миксер выехал, будет в ${hm(t.arr)}»</span></div><div class="kv"><span>Бухгалтерия</span><span>реестр ТТН → реализация в 1С</span></div><div class="kv"><span>Кадры</span><span>время возврата → табель и переработка</span></div></div></div></div>`};
SC.drvt=()=>{const my=TRIPS.filter(t=>t.mix===ME_MIX&&t.st!=='план');const ok=my.filter(t=>t.st==='завершён'&&t.ttn).length+(DRV.done>=5&&DRV.ttn&&HERO.st!=='завершён'?1:0);const last=Math.max(...TRIPS.filter(t=>t.mix===ME_MIX).map(t=>t.ret));const ot=Math.max(0,(last-18*60)/60);
 const body=`<div class="pc"><div><b>Сегодня: ${my.length} рейсов</b><small>засчитано ${ok} · ${fmt(ok*TTN_PAY)} ₸</small></div></div>
 ${my.map(t=>`<div class="pc ${t.st==='завершён'?(t.ttn?'done':'miss'):'now'}"><div><b>${t.id} · ${t.o.m} · ${t.vol} м³</b><small>${esc(t.o.ob.n.split(',')[0])} · ${hm(t.ld)}–${t.ret<=NOW?hm(t.ret):'…'}</small></div><div class="mono" style="font-size:11px">${t.st==='завершён'?(t.ttn?'ТТН ✓':'нет ТТН'):t.st}</div></div>`).join('')}
 <div class="pc"><div><b>Декабрь, 1–10</b><small>рейсов ${TAB[ME_MIX].trips} · переработка подтверждена ${String(TAB[ME_MIX].cf).replace('.',',')} ч</small></div></div>
 <div class="pc ${DRV.ot?'done':''}"><div><b>Переработка сегодня</b><small>по плану рейсов: последний возврат ${hm(last)} → ${ot.toFixed(1).replace('.',',')} ч после 18:00</small></div></div>
 <button class="bt ${DRV.ot?'g':'y'} bigb" onclick="drvOt(${ot.toFixed(1)})" ${DRV.ot?'disabled':''}>${DRV.ot?'Запрос отправлен мастеру':'Запросить переработку '+ot.toFixed(1).replace('.',',')+' ч'}</button>`;
 return `<div class="phwrap">${phone('drvt',body)}<div>${hint('водитель видит свои рейсы и деньги за них сразу. Переработку он не вписывает руками — система предлагает часы по времени возврата последнего рейса. Больше можно запросить только с причиной, и это увидит мастер.')}
 <div class="box"><h3>Правила оплаты водителя <small>настраиваются</small></h3><div class="kv"><span>Засчитанный рейс (с фото ТТН)</span><span class="mono">${fmt(TTN_PAY)} ₸</span></div><div class="kv"><span>Рейс без фото ТТН</span><span class="mono">0 ₸, пока фото не приложено</span></div><div class="kv"><span>Переработка после 18:00</span><span class="mono">по времени возврата, ×1,5</span></div><div class="kv"><span>Простой на объекте сверх 30 мин</span><span class="mono">выставляется клиенту</span></div></div></div></div>`};

/* ---------- система ---------- */
const ONEC=[['14:30','o','Реализация ТБ-08841 · «Нурлы Курылыс» · М300 · 9 м³ → 1С ТасБетон'],['14:30','o','ЭСФ сформирован в 1С по реализации ТБ-08841'],['14:22','o','Выписка банка Halyk · 6 операций → ДДС'],['14:10','w','Реализация ТБ-08837: рейс без фото ТТН — выгрузка в 1С отложена'],['13:55','o','Табель 1–10.12 (подтверждённые часы) → 1С Зарплата'],['13:40','o','Приход ЗК-401: песок 900 т → 1С ТасБетон, склад РБУ'],['13:12','e','Касса ТасТранс: ПКО-118 нет в портале — расхождение 180 000 ₸, создана задача бухгалтеру'],['12:58','o','Внутригрупповая реализация ТасБетон → ТасСтрой · М250 · 72 м³ → 1С обеих компаний'],['12:30','o','Справочник номенклатуры: 7 марок, 6 материалов — сопоставлено с 1С']];
SC.onec=()=>said('Как в Казахмысе — там 1С не пользуются, полноценная ERP, ЭСФ оттуда. Будет так, или 1С будет использоваться?','Предлагаем так: вся первичка и операционка — в портале (заявки, рейсы, замесы, закупки, табель, бюджет). 1С остаётся у бухгалтерии для отчётности и ЭСФ, обмен в реальном времени. Отказаться от 1С позже можно, но плавно — когда учёт наведён.')+
 strip([['Обмен','каждые 5 мин','и по кнопке'],['Отправлено сегодня',fmt(142),'документов'],['Отложено','1','рейс без ТТН','rd'],['Расхождения банк/касса','1','задача бухгалтеру','rd']])+
 `<div class="g2"><div class="box"><h3>Что куда идёт</h3>${tbl(['Портал → 1С','1С → портал'],[['Реализации по рейсам с ТТН (→ ЭСФ в 1С)','Выписки банка → ДДС'],['Внутригрупповые реализации в обе базы','Кассовые ордера → сверка'],['Приходы сырья по накладным','Справочник контрагентов'],['Подтверждённый табель → зарплата','Оплаты клиентов → дебиторка'],['Номенклатура и статьи — наведённые в портале','Остатки на 01.01 для старта']].map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`))}<div class="note">Сейчас в 1С банк и касса не сходятся. На старте: копия базы → сверка остатков → новые справочники статей и номенклатуры → переносим порядок обратно в 1С. Срок зависит от того, как быстро дадут копию базы.</div></div>
 <div class="box"><h3>Журнал обмена · 11.12</h3><div class="log">${ONEC.map(l=>`<div class="${l[1]}">${l[0]}  ${esc(l[2])}</div>`).join('')}</div><div class="btns"><button class="bt y s" onclick="act('sync')">Обменяться сейчас</button><button class="bt o s" onclick="act('recon')">Сверка банк/касса</button></div></div></div>`;
const PERM=[['Продажи и заявки',2,1,2,0,0,0,0],['Рейсы, ТТН',2,1,2,1,0,0,1],['Замесы, склад сырья',2,1,1,2,2,0,0],['Закупки',2,2,0,1,2,0,0],['Табель и переработки',2,2,0,0,0,2,0],['Зарплаты и ставки',2,1,0,0,0,1,0],['Бюджет, ДДС, P&L',2,2,0,0,0,0,0],['Внутригрупповые, финмодель',2,2,0,0,0,0,0],['Документооборот',2,1,0,0,1,2,0]];
SC.access=()=>said('Насколько сильно вы придерживаетесь NDA? Есть такие моменты в учёте, которые не должны светиться.','NDA подписываем до начала работ. Система — на вашем сервере, доступ только по логину и паролю, права по ролям. Чувствительные разделы (зарплаты, переработки, финмодель) видят только те, кому вы разрешили. Каждое действие — в журнале.')+
 `<div class="box"><h3>Матрица прав <small>2 — полный доступ · 1 — просмотр · — нет доступа</small></h3><div class="tw"><table class="t mx"><thead><tr><th>Раздел</th>${Object.keys(ROLES).map(r=>`<th>${r}</th>`).join('')}</tr></thead><tbody>${PERM.map(p=>`<tr><td>${p[0]}</td>${p.slice(1).map(v=>`<td class="c ${v===2?'y1':v===1?'y2':'n0'}">${v===2?'2':v===1?'1':'—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
 <div class="g3"><div class="box"><h3>Сервер</h3><div class="kv"><span>Где</span><span>ваш сервер или облако в РК на вашем имени</span></div><div class="kv"><span>Бэкап</span><span>ежедневно, хранение 30 дней</span></div><div class="kv"><span>Код и база</span><span>передаются вам</span></div></div>
 <div class="box"><h3>Журнал действий</h3><div class="log"><div>14:31 Финансист · открыл «Финмодель 2027»</div><div>14:20 Кадры · изменил переработку Ержан К.: 12 → 7,5 ч</div><div class="w">14:05 Диспетчер · попытка открыть «Зарплаты» — нет прав</div><div>13:50 Руководство · согласовал ЗК-405</div></div></div>
 <div class="box"><h3>Договор</h3><div class="kv"><span>NDA</span><span>до начала работ</span></div><div class="kv"><span>Доступ Pllato</span><span>только на время разработки и гарантии, по вашему решению</span></div><div class="kv"><span>Тестовые данные</span><span>обезличенные</span></div></div></div>`;
SC.launch=()=>`<div class="box"><h3>Стоимость <small>фиксированная, без абонплаты</small></h3>${tbl(['Что','Состав','>Стоимость'],[['Стандартный пакет','Все разделы этого демо: продажи, договоры, логистика и рейсы с ТТН, завод и рецептуры, склад сырья, закупки, табель и переработки, документооборот, бюджетирование, ДДС, P&L, внутригрупповые, финмодель, права и журнал, WhatsApp, IP-телефония, телефон водителя','2 500 000 ₸'],['Интеграция с 1С','Двусторонний обмен с базами трёх компаний: реализации и ЭСФ, банк и касса, приходы, табель, справочники','800 000 ₸'],['Итого','','3 300 000 ₸']].map((r,i)=>`<tr class="${i===2?'sum':''}"><td><b>${r[0]}</b></td><td>${r[1]}</td><td class="r">${r[2]}</td></tr>`))}<div class="note">Запас 10% объёма на то, что всплывёт по ходу, — без доплаты. Расходы клиента: сервер ≈ 5–15 тыс. ₸/мес, WhatsApp-подключение от 5 000 ₸/мес.</div></div>
 <div class="plan"><div><h4>Этап 1 · старт · 10%</h4><b class="mono">330 000 ₸</b><p class="note">NDA, договор, ТЗ-скелет за 3–5 дней, копия базы 1С.</p></div><div class="cur"><h4>Этап 2 · ядро · 45%</h4><b class="mono">1 485 000 ₸</b><p class="note">Через 10–15 дней система работает на вашем сервере на ваших данных.</p></div><div><h4>Этап 3 · сдача · 45%</h4><b class="mono">1 485 000 ₸</b><p class="note">2–3 недели полировки: 3–7 версий, 1–2 раздела в неделю, обучение.</p></div></div>
 <div class="box" style="margin-top:16px"><h3>К сезону — до марта 2027</h3>${tbl(['Когда','Что'],[['до 18.12','Выбор подрядчика, NDA и договор'],['до 10.01','ТЗ-скелет утверждён, копия базы 1С, предоплата'],['до 25.01','Ядро на сервере: заявки, рейсы и ТТН, замесы, склад'],['до 15.02','Финансы, бюджет, внутригрупповые, 1С; обучение'],['до 01.03','Запуск в сезон; 3 месяца гарантии и правок по ходу']].map(r=>`<tr><td class="mono">${r[0]}</td><td>${r[1]}</td></tr>`))}<div class="note">После 3 месяцев гарантии — по запросу, 20 $/ч по факту. Ошибки по нашей вине исправляем бесплатно и после гарантии.</div></div>`;

/* ---------- действия ---------- */
const ACT={ttnrep:'Реестр ТТН за 11.12 выгружен: 3 листа, засчитанные и незасчитанные рейсы отдельно.',recipe:'Новая версия рецептуры создана черновиком — уйдёт технологу на утверждение.',lab:'Протокол испытаний кубов: М300, партия 11.12 — 7 и 28 суток, загрузка из лаборатории.',inv:'Инвентаризация склада сырья открыта: мастер вводит замеры силосов и штабелей с телефона.',budfix:'Из резерва «Зимний ремонт» перераспределено 1,7 млн на «Ремонт и запчасти». Директор получил уведомление.',budplan:'Черновик бюджета на январь создан из факта декабря и сезонности 2026.',bank:'Выписка загружена: 6 новых операций разнесены по статьям ДДС, 1 — без статьи, ждёт финансиста.',fmxl:'Финмодель выгружена в Excel со всеми допущениями и тремя сценариями.',fmver:'Версия «Сезон 2027 · база» сохранена и доступна руководству.',sync:'Обмен с 1С выполнен: 12 документов отправлено, 6 операций банка получено.',recon:'Сверка банк/касса по трём компаниям: 1 расхождение (ТасТранс, ПКО-118, 180 000 ₸).'};
function act(k){toast(ACT[k]||'Готово.')}
function newOrder(){openM('Новая заявка на бетон','менеджер или клиент в кабинете',`<label class="lbl">Клиент</label><select class="inp" id="noc">${CLIENTS.map((c,i)=>`<option value="${i}">${esc(c.n)}</option>`).join('')}</select><label class="lbl">Марка</label><select class="inp">${MARKS.map(m=>`<option>${m.k} ${m.b}</option>`).join('')}</select><label class="lbl">Объём, м³</label><input class="inp" value="24"><div class="btns"><button class="bt y" onclick="orderCheck()">Проверить и поставить в график</button></div>`)}
function orderCheck(){const c=CLIENTS[+document.getElementById('noc').value];closeM();if(c.over||(c.lim&&c.debt>c.lim))toast(`<b>${esc(c.n)}</b>: есть просрочка ${fmt(c.over)} ₸ или превышен лимит — заявка принята только по предоплате. Менеджеру ушла задача выставить счёт.`);else toast(`Заявка для <b>${esc(c.n)}</b> подтверждена: лимит в порядке, встала в график на 12.12, 08:00. Мастеру РБУ — план замеса.`)}
function orderM(id){const o=ORD.find(x=>x.id===id);const L=TRIPS.filter(t=>t.o===o);openM(o.id+' · '+esc(o.cl.n),esc(o.ob.n)+' · '+o.m+' · '+o.v+' м³',tbl(['Рейс','Миксер','>м³','Загрузка','Статус','ТТН'],L.map(t=>`<tr><td class="mono">${t.id}</td><td>${t.mix>=0?MIX[t.mix].k:'—'}</td><td class="r">${t.vol}</td><td class="mono">${hm(t.ld)}</td><td>${t.st}</td><td>${t.ttn?'✓':'—'}</td></tr>`))+(o.st.startsWith('стоп')?`<div class="badbox" style="margin-top:10px">Отгрузка остановлена: просрочка ${fmt(o.cl.over)} ₸. Разблокировать может финансист или директор.</div><div class="btns"><button class="bt y" onclick="unblock('${o.id}')">Разблокировать под гарантию оплаты</button></div>`:''))}
function unblock(id){const o=ORD.find(x=>x.id===id);o.st='отгружается';closeM();build();toast('Заявка '+id+' разблокирована. Решение и основание записаны в журнал, клиенту ушло напоминание об оплате.')}
function contrM(n){const c=CONTR.find(x=>x.n===n);openM(c.n+' · '+esc(c.who),esc(c.t),`<div class="kv"><span>Тип</span><span>${c.k}</span></div><div class="kv"><span>Сумма</span><span class="mono">${c.sum?fmt(c.sum)+' ₸':'по факту'}</span></div><div class="kv"><span>Срок</span><span>${c.to}</span></div><div class="kv"><span>Статус</span><span>${esc(c.st)}</span></div><div class="kv"><span>Скан подписанного</span><span>PDF · 6 стр.</span></div><div class="kv"><span>Связано</span><span>заявки, реализации, акты сверки</span></div>`)}
function tripM(id){const t=TRIPS.find(x=>x.id===id);const mx=t.mix>=0?MIX[t.mix]:null;openM(t.id+' · '+t.o.m+' · '+t.vol+' м³',esc(t.o.ob.n)+(mx?' · '+mx.k+' · '+esc(mx.d):''),`${STEPS.map((s,i)=>{const tm=[t.ld,t.dep,t.arr,t.unl,t.ret][i];return `<div class="kv"><span>${s}</span><span class="mono">${tm&&tm<=NOW?hm(tm)+' · GPS ✓':'—'}</span></div>`}).join('')}<div class="kv"><span>ТТН</span><span>${t.ttn?'фото приложено ✓':'нет фото — рейс не засчитан'}</span></div>${!t.ttn&&t.st==='завершён'?`<div class="btns"><button class="bt y" onclick="ttnOne('${t.id}')">Напомнить водителю</button></div>`:''}`)}
function ttnOne(id){closeM();toast('Водителю ушло push-уведомление: «Приложите фото подписанной ТТН по рейсу '+id+'». Пока фото нет — рейс не засчитан.')}
function askTtn(){const n=TRIPS.filter(t=>t.st==='завершён'&&!t.ttn).length;toast(`Напоминание ушло ${n} водителям. Через 2 часа без фото — сигнал начальнику транспорта.`)}
function replan(){toast('График пересчитан: заявка З-1846 стоит до оплаты, освободившиеся миксеры М-07 и М-11 подставлены под З-1847 — паркинг закончим на 40 минут раньше.')}
function buyOk(n){const b=BUY.find(x=>x.n===n);b.st='согласовано';build();toast(`${n} согласовано. Оплата ${fmt(b.sum)} ₸ поставлена в платёжный календарь, статья «${esc(b.art)}» уменьшена на эту сумму.`)}
function otM(k){const r=TAB[k];openM('Переработка: '+esc(r.n),esc(r.pos)+' · 1–10 декабря',`<div class="kv"><span>Заявлено</span><span class="mono">${String(r.cl).replace('.',',')} ч</span></div><div class="kv"><span>Подтверждено отметками рейсов и проходной</span><span class="mono">${String(r.cf).replace('.',',')} ч</span></div><div class="kv"><span>Разница</span><span class="mono">${String(+(r.cl-r.cf).toFixed(1)).replace('.',',')} ч ≈ ${fmt((r.cl-r.cf)*OTRATE)} ₸</span></div>${tbl(['Дата','Последний возврат / выход','>Подтверждено','>Заявлено'],['03.12','05.12','08.12','09.12'].map((d,i)=>`<tr class="${i===1||i===3?'bd':''}"><td>${d}</td><td class="mono">${['19:40','18:05','19:10','17:55'][i]}</td><td class="r">${['1,7','0,1','1,2','0'][i]}</td><td class="r">${['2','2','1,5','2'][i]}</td></tr>`))}<div class="btns"><button class="bt g" onclick="otOk(${k},0)">Принять подтверждённые часы</button><button class="bt o" onclick="otOk(${k},1)">Принять всё (с комментарием)</button></div>`)}
function otOk(k,full){TAB[k].st=full?'принято полностью':'принято по данным';closeM();build();toast(full?'Принято полностью — с комментарием руководителя в журнале.':'Принято '+String(TAB[k].cf).replace('.',',')+' ч — по данным рейсов. Разница не оплачивается, сотруднику видна причина.')}
function docOk(i){const d=DOCS[i];const ci=d.route.indexOf(d.cur);d.cur=d.route[ci+1]||'—';if(d.cur==='—'||d.cur==='Клиент')d.done=d.cur==='—'?1:0;build();toast(`${d.n} согласован директором с ЭЦП. ${d.cur==='—'?'Документ подписан.':'Следующий: '+d.cur+'.'}`)}
function docNo(i){const d=DOCS[i];toast(`${d.n} возвращён инициатору (${d.who}) с комментарием. Срок исправления — 1 день.`)}
function budM(k){const b=BUD[k];openM(esc(b[1]),b[0]+' · декабрь',tbl(['Дата','Документ','>Сумма'],[['02.12','Оплата по счёту',b[3]*0.42],['05.12','Оплата по счёту',b[3]*0.31],['09.12','Оплата / начисление',b[3]*0.27]].map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td class="r">${fmt(r[2])}</td></tr>`))+`<div class="kv"><span>План месяца</span><span class="mono">${fmt(b[2])}</span></div><div class="kv"><span>Ещё запланировано (заявки, график)</span><span class="mono">${fmt(b[4]-b[3])}</span></div>`)}
function ddsM(i){const w=DDSW[i];openM('ДДС · '+w[0],w[1],`<div class="g2"><div>${tbl(['Поступления','>₸'],w[2].map(x=>`<tr><td>${x[0]}</td><td class="r">${fmt(x[1])}</td></tr>`))}</div><div>${tbl(['Выплаты','>₸'],w[3].map(x=>`<tr><td>${x[0]}</td><td class="r">${fmt(x[1])}</td></tr>`))}</div></div>`)}
function ddsFix(){if(DDSW[3][2].length<3){DDSW[3][2].push(['Взыскание просрочки (Алтын Квартал, Мега Монолит)',3450000]);DDSW[3][3]=DDSW[3][3].map(x=>x[0]==='Цемент'?['Цемент (перенесён на 05.01)',0]:x)}build();toast('Применено: претензии клиентам отправлены, оплата цемента перенесена на 05.01 по согласованию с поставщиком. Разрыв 25.12 закрыт — смотрите остаток по неделям.')}
function igM(i){const x=IG[i];openM('Сверка: '+CO[x[0]].s+' → '+CO[x[1]].s,esc(x[2]),`<div class="kv"><span>У продавца</span><span class="mono">${fmt(x[3])}</span></div><div class="kv"><span>У покупателя</span><span class="mono">${fmt(x[4])}</span></div>${tbl(['Документ','Дата','>Сумма','Где нет'],[['Реализация ТТ-2214','28.11',x[3]-x[4]>1e6?640000:1240000,CO[x[1]].s],['Реализация ТТ-2231','30.11',x[3]-x[4]-(x[3]-x[4]>1e6?640000:1240000),CO[x[1]].s]].map(r=>`<tr class="bd"><td>${r[0]}</td><td>${r[1]}</td><td class="r">${fmt(r[2])}</td><td>${r[3]}</td></tr>`))}<div class="btns"><button class="bt y" onclick="igFix(${i})">Провести у покупателя</button></div>`)}
function igFix(i){IG[i][4]=IG[i][3];closeM();build();toast('Документы проведены у покупателя (портал и 1С). Сверка сходится.')}
function drvStep(){if(DRV.done>=5)return;DRV.times[DRV.done]=NOW+DRV.done*3;DRV.done++;if(DRV.done>=4)HERO.st=DRV.done>=5?'завершён':'возврат';build();toast('Отмечено: '+STEPS[DRV.done-1]+' · '+hm(NOW)+' · GPS ✓. Диспетчер видит это сразу.')}
function drvTtn(){DRV.ttn=1;HERO.ttn='фото';build();toast('Фото ТТН приложено. Подпись прораба распознана, рейс можно закрыть.')}
function drvClose(){if(!DRV.ttn){toast('<b>Без фото подписанной ТТН рейс не засчитывается.</b> Сфотографируйте ТТН — тогда рейс закроется и пойдёт в оплату.');return}while(DRV.done<5){DRV.times[DRV.done]=NOW+DRV.done*3;DRV.done++}HERO.st='завершён';build();toast('Рейс '+HERO.id+' закрыт и засчитан: '+fmt(TTN_PAY)+' ₸. Реализация уйдёт в 1С при следующем обмене.')}
function drvOt(h){DRV.ot=1;build();toast('Запрос переработки '+String(h).replace('.',',')+' ч ушёл мастеру. Часы посчитаны по времени возврата — вписывать руками не нужно.')}

/* ---------- каркас ---------- */
function updLive(){const nt=TRIPS.filter(t=>t.st==='завершён'&&!t.ttn).length;const ing=TRIPS.filter(t=>/в пути|выгрузка|загрузка|возврат/.test(t.st)).length;document.getElementById('live').innerHTML=`<span><i></i>Смена 11.12 · <b>${hm(NOW)}</b></span><span>Миксеров в рейсе: <b>${ing}</b> из 12</span><span>Отгружено: <b>${fmt(TRIPS.filter(t=>t.st!=='план'&&t.st!=='стоп').reduce((s,t)=>s+t.vol,0))} м³</b></span><span>Без ТТН: <b style="color:var(--bad)">${nt}</b></span><span>1С: <b>14:30</b></span>`}
function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${esc(k)}')"><div class="rav">${v.av}</div><div><b>${esc(k)}</b><span>${esc(v.n)} · ${esc(v.note)}</span></div></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option>${esc(k)}</option>`).join('')}
function enter(k){role=ROLES[k]?k:'Руководство';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');document.getElementById('rsel').value=role;document.getElementById('me').textContent=ROLES[role].av;if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role;if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`Роль <b>${esc(role)}</b>: ${esc(ROLES[role].note)}.`)}
function buildNav(){const nt=TRIPS.filter(t=>t.st==='завершён'&&!t.ttn).length;
 document.getElementById('nav').innerHTML=SEC.filter(s=>s.sub.some(x=>allowed(x[0]))).map(s=>{const first=s.sub.find(x=>allowed(x[0]))[0];return `<a class="ri ${s.k===SECOF[cur]?'on':''}" onclick="go('${first}')"><b>${s.no}</b><span>${s.n}</span>${s.k==='log'&&nt?`<em>${nt}</em>`:''}</a>`}).join('');
 const S=SEC.find(x=>x.k===SECOF[cur]);document.getElementById('ribbon').innerHTML=`<span class="rt">${S.no} · ${S.n}</span>`+S.sub.map(x=>`<a class="${x[0]===cur?'on':''} ${allowed(x[0])?'':'lk'}" onclick="go('${x[0]}')">${esc(x[1])}</a>`).join('');
 document.getElementById('crumb').innerHTML=`${esc(role)} · ${esc(ROLES[role].n)} · данные группы на 11.12.2026`}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];buildNav();updLive();document.getElementById('ttl').textContent=SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();try{history.replaceState(null,'','?s='+cur)}catch(e){}}
function go(k){if(!allowed(k)){toast('Этой роли раздел недоступен — так работают права. Переключите роль.');return}cur=k;build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(m){const t=document.getElementById('toast');t.innerHTML=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6500)}
const TOUR=[
 ['dash','Руководство','1 · Пульт группы: что отгружено сегодня, деньги, дебиторка, бюджет и что требует решения.'],
 ['sales','Диспетчер','2 · Заявка клиента проверяется по лимиту: «Мега Монолит» с просрочкой — отгрузка стоит.'],
 ['sched','Диспетчер','3 · График: 12 миксеров на шкале дня. Красные рейсы — без фото ТТН.'],
 ['batch','Мастер завода','4 · Замесы по рецептурам: перерасход цемента больше 3% подсвечен.'],
 ['drv','Водитель','5 · Водитель отмечает рейс в телефоне. Закрыть без фото ТТН нельзя.',()=>drvClose()],
 ['drv','Водитель','6 · Фото ТТН приложено — рейс засчитан и пойдёт в оплату.',()=>{drvTtn();drvClose()}],
 ['trips','Диспетчер','7 · Реестр рейсов: засчитано / не засчитано, напоминание водителям одной кнопкой.'],
 ['tabel','Кадры и документы','8 · Переработки: заявлено против подтверждённого рейсами — приписки видны.'],
 ['onec','Финансист','9 · В 1С уходят только рейсы с ТТН, там же ЭСФ. Банк и касса сверяются.'],
 ['budget','Финансист','10 · Бюджет декабря по ЦФО: перерасход и почему.'],
 ['dds','Финансист','11 · Платёжный календарь: кассовый разрыв 25.12 виден заранее.'],
 ['fm','Руководство','12 · Финмодель сезона 2027: сценарии и свой карьер.']
];
let ti=-1,tRun=false,tTo=null;function tour(){if(tRun){tRun=false;clearTimeout(tTo);return}tRun=true;ti=-1;step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast('Сценарий закончен — всё можно нажимать самому.');return}const [k,r,m,f]=TOUR[ti];if(role!==r){role=r;document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role}cur=k;build();window.scrollTo(0,0);if(f){try{f()}catch(e){}}setTimeout(()=>toast('<b>'+m+'</b>'),40);tTo=setTimeout(step,6000)}
function stopTour(){tRun=false;clearTimeout(tTo)}
(function(){renderRoles();document.getElementById('rsel').addEventListener('change',e=>switchRole(e.target.value));document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeM();stopTour()}});
 let q='';try{q=new URLSearchParams(location.search).get('s')||''}catch(e){}
 if(q&&SECOF[q]){const pref={drv:'Водитель',drvt:'Водитель'};const r=pref[q]||'Руководство';cur=q;enter(r)}})();
