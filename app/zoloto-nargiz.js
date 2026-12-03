/* L ZOLOTO · учёт ювелирной сети · демо по мини-ТЗ Наргиз (изделия, продавцы и суммы вымышленные) */
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const fmt=n=>new Intl.NumberFormat('ru-RU').format(Math.round(n));
const tg=n=>fmt(n)+' ₸';
const gr=n=>(Math.round(n*100)/100).toFixed(2).replace('.',',')+' г';
const mln=n=>(n/1e6).toFixed(1).replace('.',',')+' млн ₸';
const bar=w=>`<div class="bar"><i style="width:${Math.max(2,Math.min(100,w))}%"></i></div>`;
const said=(q,a)=>`<div class="said"><b>ИЗ ПИСЬМА НАРГИЗ</b><i>«${q}»</i>${a?`<div class="sa">${a}</div>`:''}</div>`;
const tbl=(h,rows)=>`<div class="tw"><table class="t"><thead><tr>${h.map(x=>`<th${x[0]==='>'?' class="r"':''}>${x.replace(/^>/,'')}</th>`).join('')}</tr></thead><tbody>${rows.join('')||`<tr><td colspan="${h.length}" class="note">Пока пусто</td></tr>`}</tbody></table></div>`;
const kpi=a=>`<div class="kpi">${a.map(x=>`<div><small>${x[0]}</small><b>${x[1]}</b>${x[2]?`<i>${x[2]}</i>`:''}</div>`).join('')}</div>`;
const now=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646};
const pick=a=>a[Math.floor(rnd()*a.length)];

/* ---------- справочники ---------- */
const ST={A1:'Астана · Есиль',A2:'Астана · Сарыарка',K:'Караганда · Центр'};
const PR={
 '585':{n:'Золото 585',pg:46000,cost:32400,scrap:28500,c:'#c9a54c'},
 '750':{n:'Золото 750',pg:61000,cost:43200,scrap:36800,c:'#b8862b'},
 '999':{n:'Золото 999',pg:72000,cost:53500,scrap:46200,c:'#e0b84a'},
 '925':{n:'Серебро 925',pg:950,cost:520,scrap:310,c:'#9aa3a8'}
};
const KIND={ring:'Кольцо',ear:'Серьги',chain:'Цепь',brac:'Браслет',pend:'Подвеска',neck:'Колье'};
const INS=[
 {n:'без вставки',p:0},{n:'фианит',p:3500},{n:'фианиты дорожкой',p:6500},{n:'бриллиант 0,05 ct · 4/5',p:98000},
 {n:'бриллианты 3×0,03 ct · 5/6',p:165000},{n:'бриллиант 0,25 ct · 3/4',p:640000},{n:'изумруд 0,30 ct',p:88000},
 {n:'сапфир 0,40 ct',p:76000},{n:'жемчуг культ. 7 мм',p:18000},{n:'топаз лондон',p:14000}
];
const SUP=['ЮвелирТрейд (Алматы)','Голд Стандарт (Москва)','Istanbul Gold (Стамбул)','Серебряный двор (Астана)'];
const NM={ring:['Классика','Помолвочное','Дорожка','Печатка','Двойное'],ear:['Пусеты','Конго','Английский замок','Подвески','Каффы'],chain:['Бисмарк','Нонна','Якорная','Панцирная','Снейк'],brac:['Бисмарк','Шарм','Жёсткий','Тенис','Ролло'],pend:['Сердце','Крест','Буква','Клевер','Капля'],neck:['Ривьера','Нежность','Чокер']};
const size=k=>k==='ring'?(15+Math.floor(rnd()*11)/2).toFixed(1).replace('.',','):k==='chain'||k==='neck'?(40+Math.floor(rnd()*5)*5)+' см':k==='brac'?(17+Math.floor(rnd()*5))+' см':'—';
const wOf=(k,p)=>{const b={ring:[1.6,6.5],ear:[1.2,5.5],chain:[2.5,18],brac:[2.8,14],pend:[0.8,3.8],neck:[4,16]}[k];return Math.round((b[0]+rnd()*(b[1]-b[0]))*(p==='925'?1.25:1)*100)/100};
const bcOf=n=>'240'+String(5700000000+n*7919).slice(-9)+String(n%10);
let N=0;const IT=[];
function mk(st,o){N++;const k=o&&o.k||pick(Object.keys(KIND));const p=o&&o.p||pick(['585','585','585','585','750','925','925','999']);const w=o&&o.w||wOf(k,p);
 const ins=o&&o.ins!=null?INS[o.ins]:(p==='999'?INS[0]:rnd()<.45?INS[0]:pick(INS.slice(1)));const fixed=ins.p>=150000;
 const price=Math.round((w*PR[p].pg+ins.p*(p==='925'?.2:1))/100)*100;const cost=Math.round((w*PR[p].cost+ins.p*.62*(p==='925'?.2:1))/100)*100;
 const it={id:'LZ-'+String(24000+N),bc:bcOf(N),k,p,w,ins:ins.n,sz:size(k),nm:KIND[k]+' «'+pick(NM[k])+'»',price,cost,fixed,sup:pick(SUP),st,status:'stock',gtin:rnd()<.86?'0'+String(4870000000000+N*131):'',uin:rnd()<.7?'KZ-JW-'+String(830000+N*17):'',printed:rnd()<.92,
  hist:[['Приход от поставщика',ST.A1,'10.'+String(10+Math.floor(rnd()*2)).padStart(2,'0')+'.2026']]};
 if(st!=='A1')it.hist.push(['Перемещение в магазин',ST[st],String(12+Math.floor(rnd()*15))+'.11.2026']);
 IT.push(it);return it}
for(let i=0;i<64;i++)mk('A1');for(let i=0;i<48;i++)mk('A2');for(let i=0;i<40;i++)mk('K');
const HERO=mk('A1',{k:'ring',p:'585',w:3.47,ins:3});HERO.nm='Кольцо «Помолвочное»';HERO.sz='17,0';HERO.gtin='04870000123457';HERO.uin='KZ-JW-831902';HERO.printed=true;
const STAFF=[
 {id:'s1',n:'Айгерим Касымова',r:'Продавец',st:'A1',lim:5,on:true},{id:'s2',n:'Дана Сериккызы',r:'Старший продавец',st:'A1',lim:10,on:true},
 {id:'s3',n:'Мадина Токтарова',r:'Продавец',st:'A2',lim:5,on:true},{id:'s4',n:'Жанар Бекова',r:'Старший продавец',st:'A2',lim:10,on:true},
 {id:'s5',n:'Олжас Нурланов',r:'Продавец',st:'K',lim:5,on:true},{id:'s6',n:'Гульнара Мусина',r:'Управляющий',st:'K',lim:20,on:true}
];
const SF=id=>STAFF.find(s=>s.id===id);
/* продажи за неделю */
const SALES=[];let CHK=4180;
const DAYS=['27.11','28.11','29.11','30.11','01.12','02.12','03.12'];
IT.slice(0,150).forEach((it,i)=>{if(i%3!==0)return;const s=STAFF.filter(x=>x.st===it.st&&x.r!=='Управляющий');const sel=pick(s.length?s:STAFF);
 let d=rnd()<.7?0:pick([3,5,7,10]);if(sel.id==='s3'&&rnd()<.6)d=pick([8,10,12]);
 it.status='sold';const day=pick(DAYS);it.hist.push(['Продажа · чек '+(++CHK),ST[it.st],day]);
 SALES.push({n:CHK,id:it.id,st:it.st,s:sel.id,day,t:String(10+Math.floor(rnd()*10))+':'+String(Math.floor(rnd()*60)).padStart(2,'0'),disc:d,pay:pick(['Kaspi QR','Kaspi QR','Карта','Наличные']),fisc:'ok',appr:d>sel.lim?'Гульнара М.':''})});
const RETS=[{n:SALES[2].n,id:SALES[2].id,s:SALES[2].s,day:SALES[2].day,why:'не подошёл размер',after:'3 дня',ok:true},{n:SALES[7].n,id:SALES[7].id,s:'s3',day:'02.12',why:'передумал',after:'40 минут',ok:false},{n:SALES[11].n,id:SALES[11].id,s:'s3',day:'03.12',why:'не указана',after:'25 минут',ok:false}];
RETS.forEach(r=>{const it=IT.find(x=>x.id===r.id);if(it){it.status='stock';it.hist.push(['Возврат · '+r.why,ST[it.st],r.day])}});
/* скупка */
const SCRAP=[{n:'СК-118',day:'02.12',st:'A1',who:'Ахметова Ж. · ИИН 8705•••••12',p:'585',w:7.84,sum:Math.round(7.84*28500),s:'s2',tr:false},{n:'СК-119',day:'02.12',st:'K',who:'Ли В. · ИИН 9111•••••04',p:'750',w:3.12,sum:Math.round(3.12*36800),s:'s6',tr:true},{n:'СК-120',day:'03.12',st:'A2',who:'Сарсенова А. · ИИН 7402•••••58',p:'585',w:12.4,sum:Math.round(12.4*28500),s:'s4',tr:false}];
/* перемещения */
const MOVES=[{n:'ПМ-031',from:'A1',to:'K',items:IT.filter(x=>x.st==='A1'&&x.status==='stock').slice(0,6).map(x=>x.id),st:'transit',day:'02.12',got:[]},{n:'ПМ-030',from:'A2',to:'A1',items:IT.filter(x=>x.st==='A2'&&x.status==='stock').slice(0,4).map(x=>x.id),st:'done',day:'29.11',got:[]}];
MOVES[0].items.forEach(id=>{const it=IT.find(x=>x.id===id);it.status='transit'});
/* приход */
const INC={sup:'Istanbul Gold (Стамбул)',doc:'INV-2026/1142',lines:[
 {k:'ring',p:'585',nm:'Кольцо «Дорожка»',doc:2.84,w:null,ins:2,sz:'17,5'},{k:'ear',p:'585',nm:'Серьги «Конго»',doc:3.62,w:null,ins:0,sz:'—'},
 {k:'pend',p:'750',nm:'Подвеска «Капля»',doc:1.96,w:null,ins:6,sz:'—'},{k:'chain',p:'585',nm:'Цепь «Бисмарк»',doc:9.41,w:null,ins:0,sz:'50 см'},
 {k:'brac',p:'925',nm:'Браслет «Шарм»',doc:7.20,w:null,ins:0,sz:'18 см'},{k:'ring',p:'585',nm:'Кольцо «Помолвочное»',doc:3.47,w:null,ins:3,sz:'16,5'}
],done:false,printed:false};
let INV={st:'K',scanned:[],extra:[],done:false};
let CART=[],DISC=0,PAY='Kaspi QR',FISC='',APPR=false,POSST='A1';
let BUY={p:'585',w:0,who:'',iin:'',done:false},TRD={old:'scrap',p:'585',w:0,item:''};
let ITEM=HERO.id,CATF={st:'all',p:'all',k:'all',q:''},STF='all',TAGQ=[],NKT={sync:'02.12 18:40',queue:IT.filter(x=>!x.gtin).length};
const RIGHTS=[
 ['Видеть себестоимость и маржу',[1,1,0]],['Скидка выше личного лимита',[1,1,0]],['Возврат без согласования',[1,1,0]],['Скупка лома',[1,1,1]],['Менять цены за грамм',[1,0,0]],
 ['Перемещения между магазинами',[1,1,0]],['Инвентаризация',[1,1,1]],['Отчёты по всем продавцам',[1,1,0]],['Печать бирок',[1,1,1]],['Удалять чеки',[0,0,0]]
];
const store=()=>role==='Продавец'?'A1':null;
const own=()=>role!=='Продавец';
const inStock=st=>IT.filter(x=>x.status==='stock'&&(!st||x.st===st));
const val=(st,c)=>inStock(st).reduce((a,x)=>a+(c?x.cost:x.price),0);
const grams=(st,p)=>inStock(st).filter(x=>x.p===p).reduce((a,x)=>a+x.w,0);
const itm=id=>IT.find(x=>x.id===id);
const saleSum=s=>{const it=itm(s.id);return it?Math.round(it.price*(1-s.disc/100)):0};

/* ---------- бирка и штрихкод ---------- */
function bars(code,h){let x=0,s='';const d=String(code);for(let i=0;i<d.length;i++){const v=+d[i];const ws=[1+v%3,1+(v>>1)%2,2+(v%2),1];ws.forEach((w,j)=>{if(j%2===0)s+=`<rect x="${x}" y="0" width="${w}" height="${h}"/>`;x+=w})}return `<svg viewBox="0 0 ${x} ${h}" width="100%" height="${h}" preserveAspectRatio="none" aria-hidden="true"><g fill="#16140f">${s}</g></svg>`}
function ytag(it){return `<div class="ytag"><div class="hole"><i></i></div><div class="tb"><div class="bn">L ZOLOTO</div><div style="font-size:11px">${esc(it.nm)}</div><div class="kv2"><span>${PR[it.p].n}</span><b>${gr(it.w)}</b></div><div class="kv2"><span>${esc(it.ins)}</span><span>р. ${esc(it.sz)}</span></div>${bars(it.bc,26)}<div class="kv2"><span>${it.bc}</span><span>${it.id}</span></div><div class="pr">${tg(it.price)}</div></div></div>`}
const jewel=(k,c)=>{const s=c||'#8a6c22';const m={ring:`<circle cx="60" cy="68" r="30" fill="none" stroke="${s}" stroke-width="6"/><path d="M50 30l10-14 10 14-10 10z" fill="none" stroke="${s}" stroke-width="3"/>`,ear:`<circle cx="40" cy="40" r="7" fill="none" stroke="${s}" stroke-width="3"/><circle cx="80" cy="40" r="7" fill="none" stroke="${s}" stroke-width="3"/><path d="M40 47v26M80 47v26" stroke="${s}" stroke-width="3"/><circle cx="40" cy="80" r="8" fill="none" stroke="${s}" stroke-width="3"/><circle cx="80" cy="80" r="8" fill="none" stroke="${s}" stroke-width="3"/>`,chain:`<path d="M20 30q40 70 80 0" fill="none" stroke="${s}" stroke-width="4" stroke-dasharray="7 4"/>`,brac:`<ellipse cx="60" cy="60" rx="38" ry="22" fill="none" stroke="${s}" stroke-width="6"/>`,pend:`<path d="M20 26q40 40 80 0" fill="none" stroke="${s}" stroke-width="2"/><path d="M60 46c-10 14-14 22-14 30a14 14 0 0028 0c0-8-4-16-14-30z" fill="none" stroke="${s}" stroke-width="3"/>`,neck:`<path d="M18 26q42 64 84 0" fill="none" stroke="${s}" stroke-width="4"/><path d="M60 58l9 12-9 12-9-12z" fill="none" stroke="${s}" stroke-width="3"/>`}[k];return `<svg viewBox="0 0 120 120" width="70%" aria-hidden="true">${m}</svg>`};

/* ---------- разделы ---------- */
const SEC=[
 {k:'d',n:'Пульт',sub:[['dash','Пульт владельца'],['phone','С телефона']]},
 {k:'it',n:'Изделия',sub:[['catalog','Все изделия'],['item','Карточка изделия']]},
 {k:'inc',n:'Приход и бирки',sub:[['inc','Приход партии'],['tags','Бирки и ценники']]},
 {k:'sk',n:'Склад',sub:[['stock','Остатки по сети'],['move','Перемещения'],['inv','Инвентаризация']]},
 {k:'pos',n:'Касса',sub:[['pos','Продажа'],['ret','Возврат'],['shift','Смена и чеки']]},
 {k:'scr',n:'Скупка и обмен',sub:[['buy','Скупка лома'],['trade','Обмен / трейд-ин'],['rates','Цены за грамм']]},
 {k:'pe',n:'Продавцы',sub:[['sellers','Продажи по продавцам'],['disc','Скидки и возвраты'],['rights','Роли и права']]},
 {k:'nk',n:'Нацкаталог',sub:[['nkt','Национальный каталог'],['mark','Маркировка']]},
 {k:'sys',n:'О системе',sub:[['equip','Оборудование'],['tz','Мини-ТЗ → экраны'],['cost','Стоимость']]}
];
const SECOF={},SUBN={},ALL=[];SEC.forEach(s=>s.sub.forEach(x=>{SECOF[x[0]]=s.k;SUBN[x[0]]=x[1];ALL.push(x[0])}));
const ROLES={
 'Владелец':{av:'ВЛ',n:'Владелец сети',note:'всё: выручка и граммы по магазинам, маржа, скупка, продавцы, цены за грамм',s:ALL.slice()},
 'Управляющий':{av:'НА',n:'Наргиз',note:'приход, бирки, перемещения, инвентаризация, контроль скидок и возвратов, Нацкаталог; без смены цен за грамм',s:ALL.filter(x=>x!=='cost')},
 'Продавец':{av:'АК',n:'Айгерим · Есиль',note:'касса, возврат, скупка и обмен, остатки своего магазина; без себестоимости, скидка до 5%',s:['pos','ret','shift','buy','trade','catalog','item','stock','tags','inv']}
};
let role='Владелец',cur='dash';
const SC={};

SC.dash=()=>{const sales=SALES.filter(s=>s.day==='03.12'||s.day==='02.12');const sum=SALES.reduce((a,s)=>a+saleSum(s),0);const mar=SALES.reduce((a,s)=>{const it=itm(s.id);return a+saleSum(s)-(it?it.cost:0)},0);
 const rows=Object.keys(ST).map(k=>{const a=SALES.filter(s=>s.st===k);const g=a.reduce((x,s)=>x+(itm(s.id)?itm(s.id).w:0),0);return `<tr><td><b>${ST[k]}</b></td><td class="r">${a.length}</td><td class="r mono">${tg(a.reduce((x,s)=>x+saleSum(s),0))}</td><td class="r mono">${gr(g)}</td><td class="r mono">${inStock(k).length} шт</td><td class="r mono">${mln(val(k))}</td></tr>`});
 const pr=Object.keys(PR).map(p=>`<div class="kv"><span><span class="dot" style="background:${PR[p].c}"></span>${PR[p].n}</span><b class="mono">${gr(grams(null,p))}</b></div>`).join('');
 const top=Object.values(SALES.reduce((a,s)=>{const it=itm(s.id);const key=it.nm;a[key]=a[key]||{n:key,c:0,s:0};a[key].c++;a[key].s+=saleSum(s);return a},{})).sort((a,b)=>b.s-a.s).slice(0,6);
 return said('Подбираем программу для учёта в ювелирных магазинах.','Пульт владельца: выручка и граммы по трём магазинам, золото на остатке по пробам, скупка, кто из продавцов как работает и где подозрительные скидки.')+
 kpi([['Выручка за 7 дней',mln(sum),SALES.length+' чеков'],['Маржа',mln(mar),Math.round(mar/Math.max(1,sum)*100)+'%'],['На остатке',inStock().length+' шт',mln(val())+' в рознице'],['Себестоимость остатка',own()?mln(val(null,1)):'скрыто','по закупу'],['Скупка за неделю',gr(SCRAP.reduce((a,s)=>a+s.w,0)),tg(SCRAP.reduce((a,s)=>a+s.sum,0))],['Требуют внимания',RETS.filter(r=>!r.ok).length+SALES.filter(s=>s.appr).length,'скидки и возвраты']])+
 `<div class="g21"><div class="box"><h3>Магазины <small>за 7 дней</small></h3>${tbl(['Магазин','>Чеков','>Выручка','>Продано, г','>Остаток','>Остаток, розница'],rows)}<div class="btns"><button class="bt s" onclick="go('stock')">Остатки по сети</button><button class="bt s o" onclick="go('sellers')">Продавцы</button><button class="bt s o" onclick="go('phone')">Как на телефоне</button></div></div>
 <div class="box"><h3>Металл на остатке</h3>${pr}<p class="note">Граммы считаются по каждому изделию с точностью 0,01 г — с весов при приходе.</p></div></div>
 <div class="g2"><div class="box"><h3>Топ изделий <small>по выручке</small></h3>${tbl(['Изделие','>Шт','>Выручка'],top.map(t=>`<tr><td>${esc(t.n)}</td><td class="r">${t.c}</td><td class="r mono">${tg(t.s)}</td></tr>`))}</div>
 <div class="box"><h3>Сигналы</h3>${RETS.filter(r=>!r.ok).map(r=>`<div class="kv"><span><span class="tag bad">возврат</span> ${esc(SF(r.s).n)} · чек ${r.n} через ${r.after}</span><button class="bt s o" onclick="go('disc')">Разобрать</button></div>`).join('')}${SALES.filter(s=>s.appr).slice(0,3).map(s=>`<div class="kv"><span><span class="tag g">скидка ${s.disc}%</span> ${esc(SF(s.s).n)} · согласовала ${s.appr}</span><button class="bt s o" onclick="go('disc')">Журнал</button></div>`).join('')}<div class="kv"><span><span class="tag b">перемещение</span> ПМ-031 Есиль → Караганда в пути</span><button class="bt s o" onclick="go('move')">Открыть</button></div></div></div>`};

SC.phone=()=>{const sum=SALES.filter(s=>s.day==='03.12').reduce((a,s)=>a+saleSum(s),0);return `<div class="g2"><div class="box"><h3>Что видит владелец с телефона</h3><div style="max-width:340px;margin:0 auto;border:10px solid var(--ink);border-radius:30px;padding:12px;background:var(--paper)">
 <div class="mono" style="font-size:11px;color:var(--muted);text-align:center">L ZOLOTO · сегодня ${now()}</div>
 ${Object.keys(ST).map(k=>{const a=SALES.filter(s=>s.st===k&&s.day==='03.12');return `<div class="box" style="margin:8px 0;padding:10px"><b>${ST[k]}</b><div class="kv"><span>Чеков</span><b>${a.length}</b></div><div class="kv"><span>Выручка</span><b class="mono">${tg(a.reduce((x,s)=>x+saleSum(s),0))}</b></div><div class="kv"><span>Скупка</span><b class="mono">${gr(SCRAP.filter(s=>s.st===k&&s.day==='03.12').reduce((x,s)=>x+s.w,0))}</b></div></div>`}).join('')}
 <div class="box" style="padding:10px;margin:0"><b>Итого сегодня</b><div class="kv"><span>Выручка сети</span><b class="mono">${tg(sum)}</b></div><div class="kv"><span>Подозрительных возвратов</span><b>${RETS.filter(r=>!r.ok&&r.day==='03.12').length}</b></div></div></div></div>
 <div class="box"><h3>Уведомления владельцу</h3><div class="kv"><span>22:00 — итог дня по каждому магазину</span><span class="tag ok">включено</span></div><div class="kv"><span>Скидка выше лимита продавца</span><span class="tag ok">сразу</span></div><div class="kv"><span>Возврат в течение часа после продажи</span><span class="tag ok">сразу</span></div><div class="kv"><span>Расхождение в инвентаризации</span><span class="tag ok">сразу</span></div><div class="kv"><span>Скупка больше 30 г за раз</span><span class="tag ok">сразу</span></div><div class="kv"><span>Касса не закрыта до 23:00</span><span class="tag ok">сразу</span></div><p class="note">Уведомления приходят в WhatsApp или Telegram. Программа работает в браузере — на компьютере в магазине и на телефоне, без установки.</p></div></div>`};

/* изделия */
function setCat(k,v){CATF[k]=v;build()}
SC.catalog=()=>{const st=store()||CATF.st;let a=IT.filter(x=>(st==='all'||x.st===st)&&(CATF.p==='all'||x.p===CATF.p)&&(CATF.k==='all'||x.k===CATF.k));
 if(CATF.q){const q=CATF.q.toLowerCase();a=a.filter(x=>(x.id+x.bc+x.nm+x.ins).toLowerCase().includes(q))}
 const sel=(k,o)=>`<select class="inp" style="width:auto" aria-label="${k}" onchange="setCat('${k}',this.value)">${o.map(x=>`<option value="${x[0]}" ${CATF[k]===x[0]?'selected':''}>${x[1]}</option>`).join('')}</select>`;
 return said('Учёт каждого изделия по пробе, весу (с сотыми долями грамма), вставке и размеру.','Каждое изделие — отдельная карточка со своим штрихкодом: проба, вес 0,01 г, вставка, размер, цена, поставщик и вся история.')+
 `<div class="box"><div class="btns" style="margin-top:0">${store()?`<span class="tag">${ST.A1}</span>`:sel('st',[['all','Все магазины']].concat(Object.entries(ST)))}${sel('p',[['all','Все пробы']].concat(Object.keys(PR).map(p=>[p,PR[p].n])))}${sel('k',[['all','Все виды']].concat(Object.entries(KIND)))}<input class="inp" style="width:220px" placeholder="Поиск: артикул, штрихкод, вставка" value="${esc(CATF.q)}" onchange="setCat('q',this.value)" aria-label="Поиск"><button class="bt s o" onclick="CATF={st:'all',p:'all',k:'all',q:''};build()">Сбросить</button></div>
 <p class="note">Найдено ${a.length} изделий · ${gr(a.reduce((x,i)=>x+i.w,0))} · ${tg(a.reduce((x,i)=>x+i.price,0))}</p>
 ${tbl(['Артикул','Изделие','Проба','>Вес','Вставка','Размер','Магазин','Статус','>Цена'],a.slice(0,60).map(x=>`<tr class="click ${x.id===ITEM?'hl':''}" onclick="openItem('${x.id}')"><td class="mono">${x.id}</td><td>${esc(x.nm)}</td><td>${x.p}</td><td class="r mono">${gr(x.w)}</td><td>${esc(x.ins)}</td><td>${esc(x.sz)}</td><td>${ST[x.st]}</td><td>${stTag(x.status)}</td><td class="r mono">${tg(x.price)}</td></tr>`))}${a.length>60?`<p class="note">Показаны первые 60 из ${a.length}.</p>`:''}</div>`};
const stTag=s=>({stock:'<span class="tag ok">в наличии</span>',sold:'<span class="tag">продано</span>',transit:'<span class="tag b">в пути</span>',reserved:'<span class="tag g">отложено</span>'}[s]);
function openItem(id){ITEM=id;go('item')}
SC.item=()=>{const x=itm(ITEM)||HERO;const pg=PR[x.p].pg;return `<div class="g12"><div class="box"><div class="ph">${jewel(x.k,PR[x.p].c)}</div><p class="note">Фото изделия загружается с телефона при приходе.</p><div style="margin-top:12px">${ytag(x)}</div><div class="btns"><button class="bt s g" onclick="printOne('${x.id}')">Печать бирки</button><button class="bt s o" onclick="toPos('${x.id}')" ${x.status!=='stock'?'disabled':''}>В кассу</button><button class="bt s o" onclick="go('catalog')">Ко всем изделиям</button></div></div>
 <div><div class="box"><h3>${esc(x.nm)} <small class="mono">${x.id}</small></h3>
 <div class="kv"><span>Вид</span><b>${KIND[x.k]}</b></div><div class="kv"><span>Металл и проба</span><b>${PR[x.p].n}</b></div><div class="kv"><span>Вес</span><b class="mono">${gr(x.w)}</b></div><div class="kv"><span>Вставка</span><b>${esc(x.ins)}</b></div><div class="kv"><span>Размер</span><b>${esc(x.sz)}</b></div>
 <div class="kv"><span>Цена</span><b class="mono">${tg(x.price)}</b></div><div class="kv"><span>Как считается</span><span>${x.fixed?'фиксированная цена (изделие с бриллиантами)':`${gr(x.w)} × ${tg(pg)} за грамм${x.ins!=='без вставки'?' + вставка':''}`}</span></div>
 <div class="kv"><span>Себестоимость</span><b class="mono">${own()?tg(x.cost):'скрыто для продавца'}</b></div><div class="kv"><span>Поставщик</span><span>${esc(x.sup)}</span></div><div class="kv"><span>Штрихкод</span><b class="mono">${x.bc}</b></div>
 <div class="kv"><span>GTIN (Нацкаталог)</span><b class="mono">${x.gtin||'<span class="tag bad">нет карточки</span>'}</b></div><div class="kv"><span>УИН / код маркировки</span><b class="mono">${x.uin||'<span class="tag">будет присвоен</span>'}</b></div>
 <div class="kv"><span>Магазин · статус</span><span>${ST[x.st]} · ${stTag(x.status)}</span></div></div>
 <div class="box"><h3>История изделия</h3><div class="hist">${x.hist.map(h=>`<div><b>${esc(h[0])}</b><small>${esc(h[1])} · ${h[2]}</small></div>`).join('')}</div></div></div></div>`};
function printOne(id){const it=itm(id);it.printed=true;toast(`Бирка <b>${it.id}</b> отправлена на принтер этикеток · ${gr(it.w)} · ${tg(it.price)}`)}

/* приход */
function weigh(i){const l=INC.lines[i];const d=(rnd()-.5)*.04;l.w=Math.round((l.doc+(i===1?-.06:d))*100)/100;build();toast(`Весы: <b>${gr(l.w)}</b> · по накладной ${gr(l.doc)}`)}
function weighAll(){INC.lines.forEach((l,i)=>{if(l.w==null){const d=(rnd()-.5)*.04;l.w=Math.round((l.doc+(i===1?-.06:d))*100)/100}});build();toast('Все изделия взвешены — расхождения подсвечены.')}
function postInc(){if(INC.lines.some(l=>l.w==null)){toast('Сначала взвесьте все изделия.');return}if(INC.done){toast('Приход уже проведён.');return}
 TAGQ=[];INC.lines.forEach(l=>{const it=mk('A1',{k:l.k,p:l.p,w:l.w,ins:l.ins});it.nm=l.nm;it.sz=l.sz;it.sup=INC.sup;it.printed=false;it.gtin='';it.hist=[['Приход · '+INC.doc,ST.A1,'03.12.2026']];TAGQ.push(it.id)});
 INC.done=true;NKT.queue=IT.filter(x=>!x.gtin).length;build();toast(`Приход проведён: <b>${INC.lines.length} изделий</b> на склад «${ST.A1}». Бирки ждут печати.`)}
SC.inc=()=>{const diff=l=>l.w==null?'':Math.abs(l.w-l.doc)>=0.05?`<span class="tag bad">${(l.w-l.doc>0?'+':'')+(l.w-l.doc).toFixed(2).replace('.',',')} г</span>`:'<span class="tag ok">сходится</span>';
 const last=INC.lines.filter(l=>l.w!=null).slice(-1)[0];
 return said('Работа со сканером штрихкодов и ювелирными весами.','Весы подключаются к компьютеру: нажали «Снять вес» — вес до сотой грамма попал в карточку. Программа сразу сверяет его с накладной поставщика.')+
 `<div class="steps"><div class="dn">1 · Накладная ${INC.doc}</div><div class="${INC.lines.every(l=>l.w!=null)?'dn':'on'}">2 · Взвешивание</div><div class="${INC.done?'dn':INC.lines.every(l=>l.w!=null)?'on':''}">3 · Проведение</div><div class="${INC.done?'on':''}">4 · Печать бирок</div></div>
 <div class="scale"><div><small>ВЕСЫ · ЮВЕЛИРНЫЕ 0,01 Г · COM/USB</small><b>Подключены</b></div><div class="lcd">${last?last.w.toFixed(2):'0.00'} g</div><button class="bt g" onclick="weighAll()">Снять вес со всех</button></div>
 <div class="box" style="margin-top:16px"><h3>Партия от поставщика <small>${esc(INC.sup)} · ${INC.doc} · в «${ST.A1}»</small></h3>
 ${tbl(['Изделие','Проба','Вставка','Размер','>По накладной','>На весах','Сверка',''],INC.lines.map((l,i)=>`<tr class="${l.w!=null&&Math.abs(l.w-l.doc)>=0.05?'bad':''}"><td>${esc(l.nm)}</td><td>${l.p}</td><td>${esc(INS[l.ins].n)}</td><td>${esc(l.sz)}</td><td class="r mono">${gr(l.doc)}</td><td class="r mono">${l.w==null?'—':gr(l.w)}</td><td>${diff(l)}</td><td><button class="bt s o" onclick="weigh(${i})">Снять вес</button></td></tr>`))}
 <div class="btns"><button class="bt g" onclick="postInc()" ${INC.done?'disabled':''}>Провести приход</button><button class="bt o" onclick="go('tags')">К печати бирок</button><button class="bt o" onclick="actDiff()">Акт расхождения</button></div>
 <p class="note">Расхождение больше 0,05 г подсвечивается — по нему формируется акт для поставщика. Себестоимость считается по цене за грамм поставщика.</p></div>`};
function actDiff(){const b=INC.lines.filter(l=>l.w!=null&&Math.abs(l.w-l.doc)>=0.05);openM('Акт расхождения по весу',INC.doc+' · '+INC.sup,b.length?tbl(['Изделие','>По накладной','>Факт','>Разница'],b.map(l=>`<tr><td>${esc(l.nm)}</td><td class="r mono">${gr(l.doc)}</td><td class="r mono">${gr(l.w)}</td><td class="r mono">${(l.w-l.doc).toFixed(2).replace('.',',')} г</td></tr>`))+'<p class="note">Акт уходит поставщику в PDF, сумма удерживается из оплаты.</p>':'<p>Расхождений нет — сначала взвесьте изделия.</p>')}

/* бирки */
let TPL='Бирка-гантель 25×15 мм',PRN='Термотрансферный принтер · магазин Есиль';
function printTags(){const q=TAGQ.length?TAGQ:IT.filter(x=>!x.printed).map(x=>x.id);q.forEach(id=>{const it=itm(id);if(it)it.printed=true});const n=q.length;TAGQ=[];build();toast(`Отправлено на печать: <b>${n} бирок</b> · шаблон «${TPL}»`)}
SC.tags=()=>{const q=(TAGQ.length?TAGQ.map(itm):IT.filter(x=>!x.printed)).filter(Boolean);const ex=q.slice(0,6).length?q.slice(0,6):[HERO];
 return said('Печать бирок/ценников со штрихкодом прямо из программы.','Бирка печатается из карточки или пачкой после прихода: штрихкод, проба, вес, вставка, размер и цена. Шаблон подгоняем под ваши бирки.')+
 `<div class="g21"><div class="box"><h3>Очередь на печать <small>${q.length} бирок</small></h3><div class="tags">${ex.map(ytag).join('')}</div>${q.length>6?`<p class="note">и ещё ${q.length-6}…</p>`:''}<div class="btns"><button class="bt g" onclick="printTags()">Напечатать все (${q.length})</button><button class="bt o" onclick="go('inc')">Приход партии</button></div></div>
 <div class="box"><h3>Настройки печати</h3><div class="fld"><span>Шаблон</span><select class="inp" aria-label="Шаблон" onchange="TPL=this.value;build()">${['Бирка-гантель 25×15 мм','Бирка-флажок 40×13 мм','Ценник на витрину 58×40 мм'].map(x=>`<option ${x===TPL?'selected':''}>${x}</option>`).join('')}</select></div>
 <div class="fld"><span>Принтер</span><select class="inp" aria-label="Принтер" onchange="PRN=this.value;build()">${['Термотрансферный принтер · магазин Есиль','Термотрансферный принтер · магазин Сарыарка','Термотрансферный принтер · Караганда'].map(x=>`<option ${x===PRN?'selected':''}>${x}</option>`).join('')}</select></div>
 <div class="kv"><span>Поля бирки</span><span>бренд, название, проба, вес, вставка, размер, штрихкод, цена</span></div><div class="kv"><span>Повторная печать</span><span>из карточки изделия, при смене цены</span></div><div class="kv"><span>Ценник на витрину</span><span>крупная цена, без себестоимости</span></div>
 <p class="note">Для ювелирных бирок нужен термотрансферный принтер и бирки-гантели — подберём модель, которая есть в Казахстане.</p></div></div>`};

/* склад */
let SKST='all';
SC.stock=()=>{const ks=store()?['A1']:Object.keys(ST);
 const rows=ks.map(k=>`<tr class="click" onclick="SKST='${k}';build()"><td><b>${ST[k]}</b></td><td class="r">${inStock(k).length}</td>${Object.keys(PR).map(p=>`<td class="r mono">${gr(grams(k,p))}</td>`).join('')}<td class="r mono">${tg(val(k))}</td>${own()?`<td class="r mono">${tg(val(k,1))}</td>`:''}</tr>`);
 if(!store())rows.push(`<tr class="hl"><td><b>Вся сеть</b></td><td class="r"><b>${inStock().length}</b></td>${Object.keys(PR).map(p=>`<td class="r mono"><b>${gr(grams(null,p))}</b></td>`).join('')}<td class="r mono"><b>${tg(val())}</b></td>${own()?`<td class="r mono"><b>${tg(val(null,1))}</b></td>`:''}</tr>`);
 const s=store()||SKST;const list=inStock(s==='all'?null:s);
 const byK=Object.keys(KIND).map(k=>{const a=list.filter(x=>x.k===k);return `<div class="kv"><span>${KIND[k]}</span><span class="mono">${a.length} шт · ${gr(a.reduce((x,i)=>x+i.w,0))}</span></div>`}).join('');
 return said('Складской учёт и остатки по каждому филиалу отдельно и по сети в целом.','Остатки в штуках, граммах по каждой пробе и в деньгах — по магазину и по сети. Клик по магазину — его разбивка.')+
 `<div class="box"><h3>Остатки <small>клик по магазину — подробнее</small></h3>${tbl(['Магазин','>Шт'].concat(Object.keys(PR).map(p=>'>'+p+', г'),['>Розница'],own()?['>Себестоимость']:[]),rows)}</div>
 <div class="g2"><div class="box"><h3>${s==='all'?'Вся сеть':ST[s]} <small>по видам</small></h3>${byK}<div class="btns"><button class="bt s o" onclick="SKST='all';build()">Вся сеть</button><button class="bt s o" onclick="go('catalog')">Список изделий</button></div></div>
 <div class="box"><h3>Подсказки</h3><div class="kv"><span>Караганде не хватает колец 17–18 размера</span><button class="bt s o" onclick="go('move')">Переместить</button></div><div class="kv"><span>В Сарыарке 9 изделий без продаж 60+ дней</span><button class="bt s o" onclick="go('catalog')">Показать</button></div><div class="kv"><span>${IT.filter(x=>!x.printed).length} изделий без бирки</span><button class="bt s o" onclick="go('tags')">Печать</button></div><p class="note">В пути (перемещения): ${IT.filter(x=>x.status==='transit').length} изделий — числятся отдельно, не теряются между магазинами.</p></div></div>`};

let MVNEW=[],MVSCAN=0;
function mvAdd(){const c=inStock('A1').filter(x=>!MVNEW.includes(x.id));if(!c.length)return;MVNEW.push(c[0].id);build()}
function mvSend(){if(!MVNEW.length){toast('Добавьте изделия сканером.');return}const n='ПМ-0'+(32+MOVES.length-2);MOVES.unshift({n,from:'A1',to:'A2',items:MVNEW.slice(),st:'transit',day:'03.12',got:[]});MVNEW.forEach(id=>{itm(id).status='transit';itm(id).hist.push(['Отправлено · '+n,ST.A1+' → '+ST.A2,'03.12.2026'])});MVNEW=[];build();toast(`Перемещение <b>${n}</b> отправлено: изделия «в пути», в Есиле списаны.`)}
function mvScan(i){const m=MOVES[i];const left=m.items.filter(id=>!m.got.includes(id));if(!left.length)return;m.got.push(left[0]);if(m.got.length===m.items.length){m.st='done';m.items.forEach(id=>{const it=itm(id);it.status='stock';it.st=m.to;it.hist.push(['Принято · '+m.n,ST[m.to],'03.12.2026'])});toast(`<b>${m.n}</b> принято полностью — изделия на остатке «${ST[m.to]}».`)}build()}
SC.move=()=>`<div class="g2"><div class="box"><h3>Новое перемещение <small>${ST.A1} → ${ST.A2}</small></h3>${tbl(['Изделие','>Вес','>Цена'],MVNEW.map(id=>{const x=itm(id);return `<tr><td>${x.id} · ${esc(x.nm)}</td><td class="r mono">${gr(x.w)}</td><td class="r mono">${tg(x.price)}</td></tr>`}))}<div class="btns"><button class="bt o" onclick="mvAdd()">Сканировать бирку</button><button class="bt g" onclick="mvSend()">Отправить</button></div><p class="note">Изделие выбывает из остатка отправителя и числится «в пути», пока получатель не отсканирует его.</p></div>
 <div class="box"><h3>Перемещения</h3>${tbl(['№','Откуда → куда','Дата','>Изделий','Статус',''],MOVES.map((m,i)=>`<tr><td class="mono">${m.n}</td><td>${ST[m.from]} → ${ST[m.to]}</td><td>${m.day}</td><td class="r">${m.got.length}/${m.items.length}</td><td>${m.st==='done'?'<span class="tag ok">принято</span>':'<span class="tag b">в пути</span>'}</td><td>${m.st==='done'?'':`<button class="bt s g" onclick="mvScan(${i})">Принять скан</button>`}</td></tr>`))}<p class="note">Приёмка — сканером по одному изделию: если чего-то не хватает, перемещение не закроется и владелец увидит недостачу.</p></div></div>`;

function invScan(){const pool=inStock(INV.st).filter(x=>!INV.scanned.includes(x.id));if(!pool.length){toast('Всё отсканировано.');return}const n=Math.min(5,pool.length);for(let i=0;i<n;i++)INV.scanned.push(pool[i].id);build()}
function invAll(){const pool=inStock(INV.st);pool.slice(0,pool.length-2).forEach(x=>{if(!INV.scanned.includes(x.id))INV.scanned.push(x.id)});if(!INV.extra.length)INV.extra.push('LZ-23871');build();toast('Пересчёт завершён: смотрите недостачу и излишки.')}
function invDone(){INV.done=true;build();toast('Инвентаризация закрыта, акт сохранён — расхождения ушли владельцу.')}
SC.inv=()=>{const all=inStock(INV.st);const miss=all.filter(x=>!INV.scanned.includes(x.id));const p=Math.round(INV.scanned.length/Math.max(1,all.length)*100);
 return `<div class="g21"><div class="box"><h3>Инвентаризация <small>${ST[INV.st]}</small></h3>${kpi([['По учёту',all.length+' шт',gr(all.reduce((a,x)=>a+x.w,0))],['Найдено',INV.scanned.length,p+'%'],['Недостача',INV.scanned.length===0?'—':miss.length,miss.length&&INV.scanned.length?tg(miss.reduce((a,x)=>a+x.price,0)):''],['Излишки',INV.extra.length,'нет в учёте']])}${bar(p)}
 <div class="btns"><button class="bt g" onclick="invScan()">Сканировать 5 бирок</button><button class="bt o" onclick="invAll()">Досканировать витрины</button><button class="bt o" onclick="invDone()" ${INV.done?'disabled':''}>Закрыть и сохранить акт</button></div>
 ${INV.scanned.length?tbl(['Не найдено','Вид','>Вес','>Цена'],miss.slice(0,8).map(x=>`<tr class="bad"><td class="mono">${x.id}</td><td>${esc(x.nm)}</td><td class="r mono">${gr(x.w)}</td><td class="r mono">${tg(x.price)}</td></tr>`)):'<p class="note">Пикайте бирки сканером по витринам — список «не найдено» появится сам.</p>'}</div>
 <div class="box"><h3>Как проходит</h3><div class="kv"><span>1. Выбрать магазин и витрины</span><span>2 минуты</span></div><div class="kv"><span>2. Пикнуть все бирки сканером</span><span>≈ 1 сек на изделие</span></div><div class="kv"><span>3. Не найдено / лишнее</span><span>сразу на экране</span></div><div class="kv"><span>4. Взвесить спорные изделия</span><span>сверка с весом из карточки</span></div><div class="kv"><span>5. Акт и уведомление владельцу</span><span>автоматически</span></div><p class="note">Можно делать выборочно — одну витрину или один вид изделий, не закрывая магазин.</p></div></div>`};

/* касса */
function toPos(id){const it=itm(id);if(!it||it.status!=='stock'){toast('Изделие не в наличии.');return}if(!CART.includes(id))CART.push(id);go('pos')}
function posScan(){const c=inStock(POSST).filter(x=>!CART.includes(x.id));if(c.length){CART.push(c[Math.floor(rnd()*Math.min(10,c.length))].id);FISC='';build()}}
function lim(){return role==='Продавец'?5:role==='Управляющий'?20:100}
function setDisc(v){DISC=Math.max(0,Math.min(50,+v||0));APPR=false;build();if(DISC>lim())toast(`Скидка ${DISC}% выше лимита продавца (${lim()}%) — нужен запрос управляющему.`)}
function askAppr(){APPR=true;build();toast('Запрос отправлен — <b>Гульнара Мусина</b> согласовала скидку в приложении.')}
const cartSum=()=>CART.reduce((a,id)=>a+itm(id).price,0);
function sell(){if(!CART.length){toast('Сначала отсканируйте бирку.');return}if(DISC>lim()&&!APPR){toast('Скидка выше лимита — запросите согласование.');return}
 FISC='send';build();setTimeout(()=>{CHK++;CART.forEach(id=>{const it=itm(id);it.status='sold';it.hist.push(['Продажа · чек '+CHK,ST[POSST],'03.12.2026']);SALES.push({n:CHK,id,st:POSST,s:'s1',day:'03.12',t:now(),disc:DISC,pay:PAY,fisc:'ok',appr:DISC>5?'Гульнара М.':''})});FISC='ok';LASTCHK={n:CHK,items:CART.slice(),disc:DISC,pay:PAY};CART=[];DISC=0;APPR=false;build();toast(`Чек <b>№${CHK}</b> пробит через ОФД (Webkassa) · оплата ${PAY}`)},700)}
let LASTCHK=null;
SC.pos=()=>{const sum=cartSum();const tot=Math.round(sum*(1-DISC/100));const over=DISC>lim();
 return said('Касса: онлайн-фискализация (Webkassa или др.), оплата через Kaspi.','Продавец пикает бирку — изделие в чеке. Скидка в пределах своего лимита, больше — запрос управляющему. Оплата Kaspi QR, картой или наличными, чек уходит в ОФД.')+
 `<div class="pos"><div class="box"><h3>Чек <small>${ST[POSST]} · продавец Айгерим К.</small></h3>${tbl(['Изделие','Проба','>Вес','>Цена',''],CART.map((id,i)=>{const x=itm(id);return `<tr><td>${x.id} · ${esc(x.nm)}<br><small class="note">${esc(x.ins)} · р. ${esc(x.sz)}</small></td><td>${x.p}</td><td class="r mono">${gr(x.w)}</td><td class="r mono">${tg(x.price)}</td><td><button class="bt s o" onclick="CART.splice(${i},1);build()">Убрать</button></td></tr>`}))}
 <div class="btns"><button class="bt g" onclick="posScan()">Сканировать бирку</button><button class="bt o" onclick="toPos('${HERO.id}')">Добавить ${HERO.id}</button><button class="bt o" onclick="go('trade')">Обмен / трейд-ин</button></div></div>
 <div class="box"><h3>Оплата</h3><div class="fld"><span>Скидка, %</span><input class="inp sm" aria-label="Скидка" value="${DISC}" onchange="setDisc(this.value)"></div><div class="kv"><span>Лимит скидки роли «${role}»</span><b>${lim()}%</b></div>
 ${over?`<div class="kv"><span class="tag ${APPR?'ok':'bad'}">${APPR?'согласовано управляющим':'выше лимита'}</span>${APPR?'':'<button class="bt s r" onclick="askAppr()">Запросить согласование</button>'}</div>`:''}
 <div class="chk"><div class="kv"><span>Сумма</span><span>${tg(sum)}</span></div><div class="kv"><span>Скидка ${DISC}%</span><span>−${tg(sum-tot)}</span></div><div class="kv"><b>К оплате</b><b>${tg(tot)}</b></div></div>
 <div class="pay">${['Kaspi QR','Карта','Наличные'].map(p=>`<button class="${PAY===p?'on':''}" onclick="PAY='${p}';build()">${p}</button>`).join('')}</div>
 <div class="btns"><button class="bt g" onclick="sell()" ${!CART.length||(over&&!APPR)?'disabled':''}>Пробить чек</button></div>
 <div class="kv" style="margin-top:8px"><span>ОФД</span><span>${FISC==='send'?'<span class="tag b">отправка в Webkassa…</span>':FISC==='ok'?'<span class="tag ok">чек принят ОФД</span>':'<span class="tag">готово к работе</span>'}</span></div>
 ${LASTCHK?`<p class="note">Последний чек №${LASTCHK.n}: ${LASTCHK.items.length} изд. · ${LASTCHK.pay} · фискальный признак получен.</p>`:''}</div></div>`};

let RETID='',RETWHY='не подошёл размер';
function doRet(){const s=SALES.find(x=>x.id===RETID);if(!s){toast('Выберите чек.');return}const it=itm(RETID);it.status='stock';it.hist.push(['Возврат · '+RETWHY,ST[it.st],'03.12.2026']);RETS.unshift({n:s.n,id:RETID,s:s.s,day:'03.12',why:RETWHY,after:'2 дня',ok:role!=='Продавец'});RETID='';build();toast(`Возврат оформлен, изделие вернулось на остаток, чек возврата ушёл в ОФД.${role==='Продавец'?' Ждёт подтверждения управляющего.':''}`)}
SC.ret=()=>{const rec=SALES.filter(s=>itm(s.id).status==='sold').slice(-8).reverse();return `<div class="g2"><div class="box"><h3>Возврат по чеку</h3>${tbl(['Чек','Изделие','Дата','>Сумма',''],rec.map(s=>`<tr class="${RETID===s.id?'hl':''}"><td class="mono">${s.n}</td><td>${esc(itm(s.id).nm)}</td><td>${s.day} ${s.t}</td><td class="r mono">${tg(saleSum(s))}</td><td><button class="bt s o" onclick="RETID='${s.id}';build()">Выбрать</button></td></tr>`))}
 <div class="fld" style="margin-top:10px"><span>Причина</span><select class="inp" aria-label="Причина" onchange="RETWHY=this.value">${['не подошёл размер','брак','передумал','обмен на другое изделие'].map(x=>`<option ${x===RETWHY?'selected':''}>${x}</option>`).join('')}</select></div><div class="btns"><button class="bt g" onclick="doRet()" ${RETID?'':'disabled'}>Оформить возврат</button></div></div>
 <div class="box"><h3>Контроль возвратов</h3><div class="kv"><span>Причина обязательна</span><span class="tag ok">да</span></div><div class="kv"><span>Возврат продавцом — подтверждает управляющий</span><span class="tag ok">да</span></div><div class="kv"><span>Возврат в течение часа после продажи</span><span class="tag bad">сигнал владельцу</span></div><div class="kv"><span>Изделие возвращается на остаток со своей биркой</span><span class="tag ok">да</span></div><div class="kv"><span>Чек возврата в ОФД</span><span class="tag ok">автоматически</span></div><p class="note">Все возвраты видны в журнале «Скидки и возвраты» с подсветкой подозрительных.</p></div></div>`};

SC.shift=()=>{const my=SALES.filter(s=>s.day==='03.12'&&(role!=='Продавец'||s.s==='s1'));const sum=my.reduce((a,s)=>a+saleSum(s),0);
 return `<div class="g21"><div class="box"><h3>Чеки за смену <small>03.12 · ${role==='Продавец'?'мои':'все магазины'}</small></h3>${tbl(['Чек','Время','Магазин','Изделие','Оплата','>Скидка','>Сумма','ОФД'],my.map(s=>`<tr><td class="mono">${s.n}</td><td>${s.t}</td><td>${ST[s.st]}</td><td>${esc(itm(s.id).nm)}</td><td>${s.pay}</td><td class="r">${s.disc}%</td><td class="r mono">${tg(saleSum(s))}</td><td><span class="tag ok">принят</span></td></tr>`))}</div>
 <div class="box"><h3>Смена</h3><div class="kv"><span>Открыта</span><span>10:00 · Айгерим К.</span></div><div class="kv"><span>Чеков</span><b>${my.length}</b></div><div class="kv"><span>Выручка</span><b class="mono">${tg(sum)}</b></div>${['Kaspi QR','Карта','Наличные'].map(p=>`<div class="kv"><span>${p}</span><span class="mono">${tg(my.filter(s=>s.pay===p).reduce((a,s)=>a+saleSum(s),0))}</span></div>`).join('')}<div class="kv"><span>Скупка из кассы</span><span class="mono">${tg(SCRAP.filter(s=>s.day==='03.12').reduce((a,s)=>a+s.sum,0))}</span></div>
 <div class="btns"><button class="bt g" onclick="toast('Z-отчёт сформирован в Webkassa, смена закрыта. Итог ушёл владельцу.')">Закрыть смену (Z-отчёт)</button></div><p class="note">Если смена не закрыта до 23:00 — уведомление владельцу.</p></div></div>`};

/* скупка */
function bWeigh(){BUY.w=Math.round((5+rnd()*8)*100)/100;build();toast(`Весы: <b>${gr(BUY.w)}</b>`)}
function bDone(){if(!BUY.w){toast('Взвесьте изделие.');return}if(!BUY.iin||BUY.iin.length<12){toast('Укажите ИИН клиента (12 цифр) — без него акт не формируется.');return}const sum=Math.round(BUY.w*PR[BUY.p].scrap);const n='СК-'+(121+SCRAP.length-3);SCRAP.unshift({n,day:'03.12',st:'A1',who:(BUY.who||'Клиент')+' · ИИН '+BUY.iin.slice(0,4)+'•••••'+BUY.iin.slice(-2),p:BUY.p,w:BUY.w,sum,s:'s1',tr:false});BUY={p:'585',w:0,who:'',iin:'',done:true};build();toast(`Акт скупки <b>${n}</b> сформирован · выплата ${tg(sum)} · лом на складе`)}
SC.buy=()=>{const sum=Math.round(BUY.w*PR[BUY.p].scrap);return said('Скупка лома и обмен/трейд-ин старых изделий на новые.','Взвесили, выбрали пробу — сумма по вашему прейскуранту за грамм. Данные клиента и ИИН — в акт. Лом учитывается отдельно, в граммах.')+
 `<div class="g2"><div class="box"><h3>Новая скупка</h3><div class="scale"><div><small>ВЕСЫ</small><b>${BUY.w?'стабильно':'положите изделие'}</b></div><div class="lcd">${BUY.w.toFixed(2)} g</div><button class="bt g" onclick="bWeigh()">Снять вес</button></div>
 <div style="margin-top:12px"><div class="fld"><span>Проба</span><select class="inp" aria-label="Проба" onchange="BUY.p=this.value;build()">${Object.keys(PR).map(p=>`<option value="${p}" ${BUY.p===p?'selected':''}>${PR[p].n} · ${tg(PR[p].scrap)}/г</option>`).join('')}</select></div>
 <div class="fld"><span>Клиент</span><input class="inp" aria-label="Клиент" value="${esc(BUY.who)}" placeholder="ФИО" onchange="BUY.who=this.value"></div><div class="fld"><span>ИИН</span><input class="inp" aria-label="ИИН" value="${esc(BUY.iin)}" placeholder="12 цифр" onchange="BUY.iin=this.value.replace(/\\D/g,'')"></div>
 <div class="chk"><div class="kv"><span>${gr(BUY.w)} × ${tg(PR[BUY.p].scrap)}</span><b>${tg(sum)}</b></div></div><div class="btns"><button class="bt g" onclick="BUY.iin=BUY.iin||'870512300412';BUY.who=BUY.who||'Ахметова Жанна';bDone()">Сформировать акт и выплатить</button><button class="bt o" onclick="go('trade')">Зачесть в покупку</button></div></div></div>
 <div class="box"><h3>Скупка за неделю</h3>${tbl(['Акт','Дата','Магазин','Клиент','Проба','>Вес','>Выплата'],SCRAP.map(s=>`<tr><td class="mono">${s.n}</td><td>${s.day}</td><td>${ST[s.st]}</td><td>${esc(s.who)}${s.tr?' <span class="tag g">обмен</span>':''}</td><td>${s.p}</td><td class="r mono">${gr(s.w)}</td><td class="r mono">${tg(s.sum)}</td></tr>`))}<div class="kv" style="margin-top:8px"><span>Лом на складе</span><b class="mono">${gr(SCRAP.reduce((a,s)=>a+s.w,0))}</b></div><p class="note">Скупка больше 30 г за раз — уведомление владельцу. Акты хранятся с ИИН клиента.</p></div></div>`};

function tWeigh(){TRD.w=Math.round((3+rnd()*6)*100)/100;build()}
function tDone(){if(!TRD.w||!TRD.item){toast('Нужны вес старого изделия и новое изделие.');return}const it=itm(TRD.item);const cr=Math.round(TRD.w*PR[TRD.p].scrap*1.05);const pay=Math.max(0,it.price-cr);CHK++;it.status='sold';it.hist.push(['Обмен · чек '+CHK,ST.A1,'03.12.2026']);SALES.push({n:CHK,id:it.id,st:'A1',s:'s1',day:'03.12',t:now(),disc:0,pay:'Kaspi QR',fisc:'ok',appr:''});SCRAP.unshift({n:'СК-'+(121+SCRAP.length-3),day:'03.12',st:'A1',who:'Клиент · обмен',p:TRD.p,w:TRD.w,sum:cr,s:'s1',tr:true});TRD={old:'scrap',p:'585',w:0,item:''};build();toast(`Обмен оформлен: зачтено ${tg(cr)}, доплата ${tg(pay)} · чек ${CHK} в ОФД`)}
SC.trade=()=>{const it=TRD.item?itm(TRD.item):null;const cr=Math.round(TRD.w*PR[TRD.p].scrap*1.05);const opts=inStock('A1').slice(0,14);
 return `<div class="g2"><div class="box"><h3>1 · Старое изделие или лом в зачёт</h3><div class="scale"><div><small>ВЕСЫ</small><b>старое изделие</b></div><div class="lcd">${TRD.w.toFixed(2)} g</div><button class="bt g" onclick="tWeigh()">Снять вес</button></div>
 <div class="fld" style="margin-top:10px"><span>Проба</span><select class="inp" aria-label="Проба" onchange="TRD.p=this.value;build()">${Object.keys(PR).map(p=>`<option value="${p}" ${TRD.p===p?'selected':''}>${PR[p].n}</option>`).join('')}</select></div>
 <div class="kv"><span>Цена в зачёт (скупка + 5% при обмене)</span><b class="mono">${tg(Math.round(PR[TRD.p].scrap*1.05))}/г</b></div><div class="kv"><span>Зачёт</span><b class="mono">${tg(cr)}</b></div></div>
 <div class="box"><h3>2 · Новое изделие</h3><select class="inp" aria-label="Новое изделие" onchange="TRD.item=this.value;build()"><option value="">— выберите или отсканируйте —</option>${opts.map(x=>`<option value="${x.id}" ${TRD.item===x.id?'selected':''}>${x.id} · ${esc(x.nm)} · ${tg(x.price)}</option>`).join('')}</select>
 <div class="chk" style="margin-top:10px"><div class="kv"><span>Новое изделие</span><span>${it?tg(it.price):'—'}</span></div><div class="kv"><span>Зачёт старого</span><span>−${tg(cr)}</span></div><div class="kv"><b>Доплата клиента</b><b>${it?tg(Math.max(0,it.price-cr)):'—'}</b></div></div>
 <div class="btns"><button class="bt g" onclick="if(!TRD.w)tWeigh();if(!TRD.item)TRD.item='${opts[0]?opts[0].id:''}';tDone()">Оформить обмен</button></div><p class="note">В одном документе: акт приёма старого изделия, продажа нового и чек на доплату. Если зачёт больше цены — разница выплачивается.</p></div></div>`};

function setRate(p,k,v){PR[p][k]=Math.max(0,+String(v).replace(/\s/g,'')||0);build();toast(`${PR[p].n}: ${k==='scrap'?'цена скупки':'цена продажи'} обновлена во всех магазинах.`)}
SC.rates=()=>`<div class="box"><h3>Прейскурант за грамм <small>действует сразу во всех трёх магазинах</small></h3>${tbl(['Металл','>Продажа, ₸/г','>Скупка, ₸/г','>Обмен, ₸/г','>Себестоимость, ₸/г'],Object.keys(PR).map(p=>`<tr><td><span class="dot" style="background:${PR[p].c}"></span>${PR[p].n}</td><td class="r"><input class="inp sm" aria-label="Продажа" value="${PR[p].pg}" onchange="setRate('${p}','pg',this.value)" ${role==='Владелец'?'':'disabled'}></td><td class="r"><input class="inp sm" aria-label="Скупка" value="${PR[p].scrap}" onchange="setRate('${p}','scrap',this.value)" ${role==='Владелец'?'':'disabled'}></td><td class="r mono">${fmt(PR[p].scrap*1.05)}</td><td class="r mono">${own()?fmt(PR[p].cost):'—'}</td></tr>`))}
 <p class="note">Меняет только владелец. Цены изделий «за грамм» пересчитываются, изделия с бриллиантами — с фиксированной ценой. История изменений сохраняется.</p></div>
 <div class="g2"><div class="box"><h3>История цен</h3><div class="kv"><span>01.12 · 585 продажа 45 500 → 46 000</span><span>Владелец</span></div><div class="kv"><span>25.11 · 585 скупка 28 000 → 28 500</span><span>Владелец</span></div><div class="kv"><span>18.11 · 750 продажа 60 000 → 61 000</span><span>Владелец</span></div></div><div class="box"><h3>Курс металла</h3><p>Можно подтягивать ориентир биржевой цены золота и предлагать пересмотр прейскуранта, когда отклонение больше заданного процента.</p><p class="note">Это опция — решение о цене всегда за владельцем.</p></div></div>`;

/* продавцы */
SC.sellers=()=>{const rows=STAFF.filter(s=>role!=='Продавец'||s.id==='s1').map(s=>{const a=SALES.filter(x=>x.s===s.id);const sum=a.reduce((x,y)=>x+saleSum(y),0);const g=a.reduce((x,y)=>x+itm(y.id).w,0);const dd=a.filter(x=>x.disc>0);const r=RETS.filter(x=>x.s===s.id);
  return `<tr class="${s.id==='s3'?'bad':''}"><td><b>${esc(s.n)}</b><br><small class="note">${s.r} · ${ST[s.st]}</small></td><td class="r">${a.length}</td><td class="r mono">${tg(sum)}</td><td class="r mono">${gr(g)}</td><td class="r mono">${tg(a.length?sum/a.length:0)}</td><td class="r">${dd.length} · ср. ${dd.length?Math.round(dd.reduce((x,y)=>x+y.disc,0)/dd.length):0}%</td><td class="r">${r.length}</td></tr>`});
 return said('Контроль продавцов: права доступа, отчёты по продажам каждого сотрудника, контроль скидок и возвратов.','У каждого продавца — свой вход, свой лимит скидки и свой отчёт. Подсвечивается тот, у кого скидок и возвратов больше нормы.')+
 `<div class="box"><h3>Продажи по продавцам <small>за 7 дней</small></h3>${tbl(['Продавец','>Чеков','>Выручка','>Граммы','>Средний чек','>Скидки','>Возвраты'],rows)}<p class="note">Строка подсвечена: у продавца скидки выше среднего и 2 возврата в течение часа после продажи — стоит разобрать в журнале.</p><div class="btns"><button class="bt s" onclick="go('disc')">Журнал скидок и возвратов</button><button class="bt s o" onclick="go('rights')">Роли и права</button></div></div>`};
SC.disc=()=>{const ds=SALES.filter(s=>s.disc>0).slice(-14).reverse();return `<div class="g2"><div class="box"><h3>Скидки</h3>${tbl(['Чек','Дата','Продавец','>Скидка','>Лимит','Согласовал'],ds.map(s=>{const sf=SF(s.s);const sus=s.disc>sf.lim;return `<tr class="${sus&&!s.appr?'bad':sus?'hl':''}"><td class="mono">${s.n}</td><td>${s.day} ${s.t}</td><td>${esc(sf.n)}</td><td class="r">${s.disc}%</td><td class="r">${sf.lim}%</td><td>${s.appr||(sus?'<span class="tag bad">нет</span>':'—')}</td></tr>`}))}</div>
 <div class="box"><h3>Возвраты</h3>${tbl(['Чек','Дата','Продавец','Причина','Через',''],RETS.map((r,i)=>`<tr class="${r.ok?'':'bad'}"><td class="mono">${r.n}</td><td>${r.day}</td><td>${esc(SF(r.s).n)}</td><td>${esc(r.why)}</td><td>${r.after}</td><td>${r.ok?'<span class="tag ok">ок</span>':`<button class="bt s o" onclick="RETS[${i}].ok=true;build();toast('Возврат проверен и подтверждён.')">Проверено</button>`}</td></tr>`))}<p class="note">Красным — возврат меньше чем через час после продажи или без причины, скидка выше лимита без согласования.</p></div></div>`};
function tgR(i,j){if(role!=='Владелец'){toast('Права меняет только владелец.');return}RIGHTS[i][1][j]=RIGHTS[i][1][j]?0:1;build()}
SC.rights=()=>`<div class="g2"><div class="box"><h3>Что может каждая роль <small>клик — изменить</small></h3><div class="tw"><table class="t mtx"><thead><tr><th>Право</th><th>Владелец</th><th>Управляющий</th><th>Продавец</th></tr></thead><tbody>${RIGHTS.map((r,i)=>`<tr><td>${r[0]}</td>${r[1].map((v,j)=>`<td><span class="ck ${v?'on':''}" onclick="tgR(${i},${j})">${v?'✓':''}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
 <div class="box"><h3>Сотрудники</h3>${tbl(['Имя','Роль','Магазин','>Лимит скидки','Доступ'],STAFF.map((s,i)=>`<tr><td>${esc(s.n)}</td><td>${s.r}</td><td>${ST[s.st]}</td><td class="r">${s.lim}%</td><td><button class="bt s ${s.on?'o':'r'}" onclick="STAFF[${i}].on=!STAFF[${i}].on;build()">${s.on?'включён':'отключён'}</button></td></tr>`))}<p class="note">Отключённый сотрудник теряет доступ сразу, его чеки и акты остаются в истории.</p></div></div>`;

/* нацкаталог и маркировка */
function nktSync(){const a=IT.filter(x=>!x.gtin);a.slice(0,Math.ceil(a.length*.7)).forEach((x,i)=>{x.gtin='0'+String(4870000500000+i*97)});NKT.queue=IT.filter(x=>!x.gtin).length;NKT.sync='03.12 '+now();build();toast('Карточки отправлены в Национальный каталог товаров, GTIN получены.')}
SC.nkt=()=>{const has=IT.filter(x=>x.gtin).length;return said('Работа с Национальным каталогом товаров и готовность к маркировке ювелирных изделий в РК.','Карточки изделий выгружаются в Нацкаталог и получают GTIN. Требования по маркировке ювелирных изделий подключаем по API, когда они вступят в силу для вашей категории.')+
 kpi([['Изделий',IT.length,''],['С GTIN',has,Math.round(has/IT.length*100)+'%'],['Ждут карточки',IT.length-has,'в очереди'],['Последняя синхронизация',NKT.sync,''],['Ошибки',IT.length-has>20?2:0,'не заполнена вставка'],['Режим','API','ключ организации']])+
 `<div class="g21"><div class="box"><h3>Без карточки в Нацкаталоге</h3>${tbl(['Артикул','Изделие','Проба','>Вес',''],IT.filter(x=>!x.gtin).slice(0,10).map(x=>`<tr><td class="mono">${x.id}</td><td>${esc(x.nm)}</td><td>${x.p}</td><td class="r mono">${gr(x.w)}</td><td><span class="tag">в очереди</span></td></tr>`))}<div class="btns"><button class="bt g" onclick="nktSync()">Отправить в Нацкаталог</button></div></div>
 <div class="box"><h3>Что передаётся</h3><div class="kv"><span>Вид изделия, металл, проба</span><span class="tag ok">да</span></div><div class="kv"><span>Вес, вставки, размер</span><span class="tag ok">да</span></div><div class="kv"><span>Производитель / страна</span><span class="tag ok">да</span></div><div class="kv"><span>Фото</span><span class="tag ok">да</span></div><p class="note">Нужны: ключ ЭЦП организации и доступ к кабинету Нацкаталога. Если API недоступен, делаем выгрузку файлом в их формате.</p></div></div>`};
SC.mark=()=>`<div class="g2"><div class="box"><h3>Готовность к маркировке</h3><div class="kv"><span>Уникальная карточка на каждое изделие</span><span class="tag ok">уже есть</span></div><div class="kv"><span>Уникальный штрихкод изделия</span><span class="tag ok">уже есть</span></div><div class="kv"><span>Поле для кода маркировки (УИН)</span><span class="tag ok">уже есть</span></div><div class="kv"><span>Печать кода на бирке</span><span class="tag ok">шаблон готов</span></div><div class="kv"><span>Передача событий: приход, продажа, возврат, перемещение</span><span class="tag g">по API при вводе требований</span></div><div class="kv"><span>Вывод из оборота при продаже через ОФД</span><span class="tag g">по API при вводе требований</span></div>
 <p class="note">Честно: обязательные требования к маркировке ювелирных изделий в РК вводятся поэтапно. Учёт уже построен поштучно — когда оператор маркировки откроет API для вашей категории, подключаем без переделки системы.</p></div>
 <div class="box"><h3>Изделия с кодом маркировки</h3>${tbl(['Артикул','Изделие','Код','Магазин'],IT.filter(x=>x.uin).slice(0,10).map(x=>`<tr><td class="mono">${x.id}</td><td>${esc(x.nm)}</td><td class="mono">${x.uin}</td><td>${ST[x.st]}</td></tr>`))}<p class="note">${IT.filter(x=>x.uin).length} из ${IT.length} изделий уже с кодом. Остальным код присвоится при приходе.</p></div></div>`;

/* о системе */
SC.equip=()=>`<div class="box"><h3>Оборудование на магазин <small>ориентир цен, уточняем по наличию в Казахстане</small></h3>${tbl(['Устройство','Зачем','>Ориентир, ₸'],[['Сканер штрихкодов 2D','бирки, приход, касса, инвентаризация','25 000 – 60 000'],['Термотрансферный принтер этикеток','бирки-гантели и ценники','80 000 – 200 000'],['Ювелирные весы 0,01 г с интерфейсом USB/COM','приход, скупка, обмен, спорные изделия','60 000 – 250 000'],['Kaspi QR / терминал','оплата','по договору с банком'],['Онлайн-касса (Webkassa или др.)','фискальные чеки','по тарифу ОФД']].map(r=>`<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td class="r mono">${r[2]}</td></tr>`))}
 <p class="note">Своего комплекта оборудования у нас нет — подбираем совместимые модели под ваши магазины, подключаем и настраиваем. Если у вас уже есть сканер или весы — проверим и используем их.</p></div>
 <div class="g2"><div class="box"><h3>Работает</h3><div class="kv"><span>В браузере на компьютере в магазине</span><span class="tag ok">да</span></div><div class="kv"><span>На телефоне владельца и управляющего</span><span class="tag ok">да</span></div><div class="kv"><span>Сервер</span><span>облако или ваш сервер</span></div></div><div class="box"><h3>Поддержка</h3><div class="kv"><span>3 месяца после запуска</span><span>включено</span></div><div class="kv"><span>Дальше</span><span>по часам, 20 $/час</span></div><div class="kv"><span>Связь</span><span>WhatsApp, команда в Алматы</span></div></div></div>`;
SC.tz=()=>{const m=[['1','Учёт по пробе, весу 0,01 г, вставке, размеру','catalog','item'],['2','Сканер штрихкодов и ювелирные весы','inc','inv'],['3','Печать бирок и ценников со штрихкодом','tags','item'],['4','Остатки по филиалам и сети, перемещения','stock','move'],['5','Скупка лома, обмен / трейд-ин','buy','trade'],['6','Касса: Webkassa, Kaspi','pos','shift'],['7','Контроль продавцов: права, отчёты, скидки, возвраты','sellers','disc'],['8','Национальный каталог и маркировка','nkt','mark']];
 return `<div class="box"><h3>Мини-ТЗ L ZOLOTO → экраны демо</h3>${tbl(['№','Требование','Где смотреть'],m.map(r=>`<tr><td class="mono">${r[0]}</td><td>${r[1]}</td><td><button class="bt s o" onclick="go('${r[2]}')">${SUBN[r[2]]}</button> <button class="bt s o" onclick="go('${r[3]}')">${SUBN[r[3]]}</button></td></tr>`))}<p class="note">Все 8 пунктов делаем под ваши магазины: это своя разработка, а не коробочная программа — без абонентской платы и лицензий за пользователя.</p></div>`};
SC.cost=()=>`<div class="g2"><div class="box"><h3>Стоимость</h3><div class="kv"><span>Учёт изделий, приход, бирки, склад 3 магазинов, касса с ОФД и Kaspi, скупка и обмен, продавцы, Нацкаталог</span><b class="mono">2 500 000 ₸</b></div><div class="kv"><span>Интеграция с 1С (если нужна)</span><b class="mono">+800 000 ₸</b></div><div class="kv"><span>Абонентская плата</span><b>нет</b></div><div class="kv"><span>Срок</span><span>4–6 недель</span></div><div class="kv"><span>Обучение</span><span>в пакете: онлайн и инструкции</span></div></div>
 <div class="box"><h3>Оплата</h3>${[['30%','старт работ',750000],['40%','система развёрнута, начинаете работать',1000000],['30%','после доводки и передачи',750000]].map(x=>`<div class="kv"><span>${x[0]} · ${x[1]}</span><b class="mono">${tg(x[2])}</b></div>`).join('')}<p class="note">Оборудование, ОФД и эквайринг оплачиваются поставщикам напрямую. Сопровождение 3 месяца включено, дальше 20 $/час.</p></div></div>`;

/* ---------- каркас ---------- */
function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${esc(k)}')"><div class="rav">${v.av}</div><div><b>${esc(k)}</b><span>${esc(v.n)} · ${esc(v.note)}</span></div></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option>${esc(k)}</option>`).join('');document.getElementById('gCnt').textContent=inStock().length+' шт';document.getElementById('gGr').textContent=gr(grams(null,'585'))}
const allowed=k=>ROLES[role].s.indexOf(k)>=0;
function enter(k){role=ROLES[k]?k:'Владелец';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');document.getElementById('rsel').value=role;if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;document.getElementById('rsel').value=role;if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`Роль <b>${esc(role)}</b>: ${esc(ROLES[role].note)}.`)}
function goSec(k){const S=SEC.find(x=>x.k===k);const f=S.sub.find(x=>allowed(x[0]));if(f)go(f[0])}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];
 const vis=SEC.filter(s=>s.sub.some(x=>allowed(x[0])));
 document.getElementById('rail').innerHTML=vis.map(s=>`<div class="ri ${s.k===SECOF[cur]?'on':''}" onclick="goSec('${s.k}')">${s.n}</div>`).join('');
 const S=SEC.find(s=>s.k===SECOF[cur]);
 document.getElementById('tabs').innerHTML=S.sub.filter(x=>allowed(x[0])).map(x=>`<a class="${x[0]===cur?'on':''}" onclick="go('${x[0]}')">${x[1]}</a>`).join('')+`<div class="me"><span>${esc(ROLES[role].n)} · ${esc(role)}</span><b>${ROLES[role].av}</b></div>`;
 document.getElementById('ttl').textContent=SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();
 try{history.replaceState(null,'','?s='+cur+location.search.replace(/^\?/,'&').replace(/&s=[^&]*/,''))}catch(e){}}
function go(k){if(!allowed(k)){toast('Этой роли раздел недоступен — так работают права. Переключите роль.');return}cur=k;build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(x){const t=document.getElementById('toast');t.innerHTML=x;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6000)}
const TOUR=[['dash','1 · Пульт: выручка и граммы по трём магазинам, металл на остатке, сигналы.'],['inc','2 · Приход: весы снимают вес до 0,01 г и сверяют с накладной.'],['tags','3 · Бирки со штрихкодом печатаются пачкой после прихода.'],['item','4 · Карточка изделия: проба, вес, вставка, размер, GTIN и вся история.'],['stock','5 · Остатки по магазинам и сети — в штуках, граммах по пробам и деньгах.'],['move','6 · Перемещение между магазинами: «в пути» и приёмка сканером.'],['pos','7 · Касса: скан бирки, скидка в пределах лимита, Kaspi, чек в Webkassa.'],['buy','8 · Скупка лома: вес × цена за грамм, акт с ИИН.'],['trade','9 · Обмен: старое изделие в зачёт, доплата за новое.'],['disc','10 · Контроль: скидки выше лимита и быстрые возвраты подсвечены.'],['nkt','11 · Нацкаталог: карточки и GTIN; маркировка — по API.'],['tz','12 · Все 8 пунктов мини-ТЗ — со ссылками на экраны.']];
let ti=-1,tRun=false;function tour(){if(tRun){tRun=false;return}tRun=true;ti=-1;step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast('Сценарий закончен — всё кликается.');return}const [k,mm]=TOUR[ti];if(!allowed(k))switchRole('Владелец');cur=k;build();toast('<b>'+mm+'</b>');setTimeout(step,5200)}
function stopTour(){tRun=false}
renderRoles();
(function(){const s=new URLSearchParams(location.search).get('s');if(s&&SUBN[s]){cur=s;enter('Владелец')}})();
