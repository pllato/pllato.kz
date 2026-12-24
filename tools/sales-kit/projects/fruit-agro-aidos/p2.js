
/* ================= предметная логика ================= */
const CL=id=>D.cl.find(c=>c.id===id)||D.cl[0];
const ORD=id=>D.ord.find(o=>o.id===id);
const PLX=id=>D.pl.find(p=>p.id===id)||D.pl[0];
const BR=o=>CL(o.cl).br[o.br]||CL(o.cl).br[0];
const plValid=(pl,date)=>pl&&pl.on&&!pl.arch&&(!pl.from||pl.from<=date)&&(!pl.to||pl.to>=date);
// ТЗ 3.5: по городу и адресу доставки система сама определяет прайс; если прайс филиала ещё не действует — базовый с пометкой
function resolvePL(clId,brI,date){const c=CL(clId),b=c.br[brI]||c.br[0],pl=PLX(b.pl);if(plValid(pl,date))return {pl,why:`закреплён за точкой «${b.nm}» (${b.city})`};
 const base=PLX('PL1');return {pl:base,why:`прайс «${pl.n}» ${pl.from>date?'действует с '+dty(pl.from):'отключён'} — применён «Базовый опт»`,warn:true}}
const oLine=x=>(x.p||0)*(x.f!=null?x.f:x.q);
const oSum=o=>sum(o.items,oLine);
const oKg=o=>sum(o.items,x=>P(x.s).u==='шт'?(x.f!=null?x.f:x.q)*1.2:(x.f!=null?x.f:x.q));
const oNoPrice=o=>o.items.filter(x=>x.p==null);
const stockOf=s=>sum(D.batches.filter(b=>b.s===s),b=>b.q);
const resOf=(s,except)=>sum(D.ord.filter(o=>o.st>=2&&o.st<=8&&!o.flag&&o.id!==except),o=>sum(o.items.filter(x=>x.s===s),x=>x.f!=null?x.f:x.q));
const freeOf=s=>stockOf(s)-resOf(s);
const oDeficit=o=>o.items.filter(x=>stockOf(x.s)-resOf(x.s,o.id)<x.q);
const isLate=o=>!o.flag&&o.st<11&&ST[o.st][2]&&o.h>ST[o.st][2];
const live=o=>o.flag!=='cancel'&&o.st<11;
const fl=o=>o.flag?` <span class="tag ${FLAGS[o.flag][1]}">${FLAGS[o.flag][0]}</span>`:'';
const stDot=o=>o.flag==='cancel'?dot('bad','Отменён'):o.st===11?dot('ok','Закрыт'):dot(isLate(o)?'bad':o.st>=9?'bl':o.st>=4?'lf':'wr',ST[o.st][0]);
const who=o=>{const s=o.st;if(s===0||s===3||s===11)return o.mgr;if(s===1)return 'Руслан Каримов';if(s===2)return 'Бауыржан Оспанов';if(s===4)return 'Серік Әлиев';if(s===5||s===6)return o.pickers.length?o.team+': '+o.pickers.join(', '):'Склад — не назначено';if(s===7)return 'Алия Касымова';if(s===8)return 'Тимур Ахметов';if(s===9){const t=D.trucks.find(t=>t.id===o.truck);return t?t.drv:'Водитель'}return o.mgr};
const daysAgo=t=>t;
function logA(w,a,k){D.log.unshift({t:dt(TODAY)+' '+NOW,w,a,k:k||'заказ'})}
function notify(to,m,ch){D.inbox.unshift({ch:ch||'sys',who:'Система',t:NOW,m,to,st:'новое'})}
const ROLEP=()=>ROLES[role].n;
// переход заказа по статусам (ТЗ §5, §13.2): одна карточка проходит все отделы
function moveOrd(id,to,note){const o=ORD(id);if(!o)return;const from=o.st;o.st=to;o.h=0;o.hist.push({t:dt(TODAY)+' '+NOW,w:role==='Руководитель'?'Айдос':ROLEP(),a:'→ '+ST[to][0]+(note?': '+note:'')});
 logA(role==='Руководитель'?'Айдос':ROLEP(),`${id}: ${ST[from][0]} → ${ST[to][0]}${note?' ('+note+')':''}`);
 const N={1:['Руслан Каримов','согласовать цены'],2:['Бауыржан Оспанов','подтвердить ассортимент'],4:['Серік Әлиев','распределить сборку'],6:['Тимур Ахметов','заказ собран — готов к отгрузке'],7:['Алия Касымова','подготовить накладную'],8:['Тимур Ахметов','распределить по рейсу'],10:[o.mgr,'доставлен — закрыть заказ']};
 if(N[to])notify(N[to][0],`${id} · ${CL(o.cl).n}: ${N[to][1]}.`);save()}
function nextStep(id){const o=ORD(id);if(!o)return;
 if(o.flag==='cancel'){toast('Заказ отменён — дальше не двигается.');return}
 const s=o.st;
 if(s===0){if(oNoPrice(o).length){moveOrd(id,1,oNoPrice(o).length+' поз. без цены');toast(`<b>${id}</b>: ${oNoPrice(o).length} позиции без цены — заказ не уйдёт дальше без согласования. Запрос ушёл Руслану.`)}else if(oDeficit(o).length){moveOrd(id,2,'дефицит: '+oDeficit(o).map(x=>P(x.s).n).join(', '));toast(`<b>${id}</b>: не хватает остатка — закуп подтверждает ассортимент.`)}else{moveOrd(id,3);toast(`<b>${id}</b> подтверждён — цены заморожены в заказе.`)}}
 else if(s===1){if(oNoPrice(o).length){approveAll(id);return}moveOrd(id,oDeficit(o).length?2:3);toast(`<b>${id}</b>: цены согласованы.`)}
 else if(s===2){moveOrd(id,3,'ассортимент подтверждён закупом');toast(`<b>${id}</b>: закуп подтвердил ассортимент.`)}
 else if(s===3){moveOrd(id,4);toast(`<b>${id}</b> передан на склад — заведующий распределит сборку.`)}
 else if(s===4){if(!o.pickers.length){o.team='Команда Елдоса';o.pickers=['Елдос Нуртаев','Арман Сапаров']}moveOrd(id,5,o.team);toast(`<b>${id}</b>: сборка — ${esc(o.team)}.`)}
 else if(s===5){o.items.forEach(x=>{if(x.f==null)x.f=x.q});moveOrd(id,6,'факт '+fmt1(oKg(o))+' кг');toast(`<b>${id}</b> собран. Логист получил уведомление о готовности.`)}
 else if(s===6){moveOrd(id,7);toast(`<b>${id}</b>: бухгалтерия готовит накладную.`)}
 else if(s===7){if(!o.doc)o.doc='РН-'+(5500+D.ord.indexOf(o));D.docs.unshift({n:o.doc,o:id,d:TODAY});moveOrd(id,8,'накладная '+o.doc);toast(`<b>${id}</b>: накладная ${o.doc} готова, заказ у логиста.`)}
 else if(s===8){if(!o.truck){const t=D.trucks.find(t=>t.st==='на базе')||D.trucks[2];o.truck=t.id;let tr=D.trips.find(x=>x.truck===t.id&&x.st==='план');if(!tr){tr={id:'Р-25-0'+(D.trips.length+1),truck:t.id,ord:[],plan:'12:30',fact:'',st:'план',late:'',done:0,pts:[[50,50],[30,40],[50,50]]};D.trips.push(tr)}tr.ord.push(id);o.trip=tr.id}
  const tr=D.trips.find(x=>x.id===o.trip);if(tr&&tr.st==='план'){tr.st='в пути';tr.fact=NOW}moveOrd(id,9,'рейс '+o.trip);toast(`<b>${id}</b> в пути — рейс ${o.trip}.`)}
 else if(s===9){moveOrd(id,10,'фото выгрузки, подпись');toast(`<b>${id}</b> доставлен — менеджер получил уведомление.`)}
 else if(s===10){moveOrd(id,11);toast(`<b>${id}</b> закрыт. История сохранена.`)}
 else toast('Заказ закрыт — история сохранена.');build()}
function approveAll(id){const o=ORD(id);o.items.forEach(x=>{if(x.p==null){const b=PLX('PL1').items[x.s]||P(x.s).base;x.p=o.cl==='K14'?Math.round(b*0.95/10)*10:b}});logA('Руслан Каримов',`${id}: согласованы цены по ${o.items.length} поз.`,'цены');moveOrd(id,oDeficit(o).length?2:3,'цены согласованы');toast(`<b>${id}</b>: цены согласованы и записаны в заказ.`);build()}
function setFlag(id,f){const o=ORD(id);o.flag=o.flag===f?'':f;o.hist.push({t:dt(TODAY)+' '+NOW,w:ROLEP(),a:o.flag?FLAGS[f][0]:'Флаг снят'});logA(ROLEP(),`${id}: ${o.flag?FLAGS[f][0]:'флаг снят'}`);save();build();toast(o.flag?`<b>${id}</b>: ${FLAGS[f][0].toLowerCase()}. Причина пишется в историю.`:'Флаг снят.')}
const SRC_IC={'Кабинет':'tag lf','WhatsApp':'tag ok','Менеджер':'tag','Касса':'tag wr'};

/* ================= 01 · Пульт ================= */
SC.dash=()=>{const L=D.ord.filter(live),late=L.filter(isLate);const today=D.ord.filter(o=>o.dlv===TODAY&&o.flag!=='cancel');
 const rev=sum(D.ord.filter(o=>o.flag!=='cancel'&&o.st>=3),oSum);const debt=sum(D.cl,c=>c.debt);
 const turnD=sum(today,oSum),turnW=17.6e6,turnM=72.2e6;
 const avg=sum(D.ord.filter(o=>o.flag!=='cancel'),oSum)/D.ord.filter(o=>o.flag!=='cancel').length;
 const dlvd=D.ord.filter(o=>o.st>=10&&o.flag!=='cancel').length;
 return head('Пульт руководителя',`Сегодня ${dty(TODAY)}, ${NOW}. Оборот, где сейчас каждый заказ, что задерживается и у кого — на одном экране. ${tzref('§10, §13.4')}`)+
 kpi([['Оборот сегодня',mln(turnD),today.length+' заказов на доставку'],['Оборот за неделю',mln(turnW),'план 18 млн · '+pct(turnW,18e6)+'%'],['Оборот за месяц',mln(turnM),'декабрь'],['Средний чек',tg(avg),'по всем каналам'],['Задерживаются',late.length,'выше нормы этапа','bad'],['Дебиторка',mln(debt),'просрочено '+tg(1260000+385000),'wr'],['Новых клиентов',3,'за декабрь · 3 заявки с сайта ждут','ok'],['Доставлено вовремя','94%',dlvd+' доставок за 2 дня','ok']])+
 `<div class="g64"><div>`+
 blk0('Где сейчас заказы',`<div class="bb"><div class="kb" style="grid-auto-columns:minmax(150px,1fr)">${[[0,1,2],[3,4],[5,6],[7,8],[9,10]].map(g=>`<div class="kc"><h4><div>${g.map(s=>STS[s]).join(' · ')}<em>${g.map(s=>ST[s][1]).filter((v,i,a)=>a.indexOf(v)===i).join(', ')}</em></div><span>${L.filter(o=>g.includes(o.st)).length}</span></h4>${L.filter(o=>g.includes(o.st)).slice(0,4).map(o=>`<div class="oc ${isLate(o)?'late':''}" onclick="openOrd('${o.id}')"><b>${o.id} · ${esc(CL(o.cl).n.replace(/^(ТОО|ИП|КГУ) /,''))}</b><div class="r2"><span>${STS[o.st]}</span><span class="num">${isLate(o)?'⚠ '+hrs(o.h):hrs(o.h)}</span></div></div>`).join('')}</div>`).join('')}</div></div>`,'клик — карточка заказа')+
 blk('Задержки прямо сейчас — у кого заказ и почему',tbl(['Заказ','Клиент','Этап','У кого','>В этапе','>Норма'],late.map(o=>`<tr class="cl" onclick="openOrd('${o.id}')"><td class="num">${o.id}</td><td>${esc(CL(o.cl).n)}</td><td>${stDot(o)}</td><td>${esc(who(o))}</td><td class="r" style="color:var(--tom)">${hrs(o.h)}</td><td class="r">${ST[o.st][2]} ч</td></tr>`)),'система сама считает время в каждом статусе')+
 `</div><div>`+
 blk('Продажи по менеджерам — декабрь',MGR.map((m,i)=>{const v=[31.4e6,23.6e6,17.2e6][i];return `<div style="margin-bottom:9px"><div style="display:flex;justify-content:space-between;font-size:13px"><span>${m}</span><b class="num">${mln(v)}</b></div>${bar(v/31.4e6*100,i===2?'wr':'')}</div>`}).join('')+`<p class="small muted">План на месяц — по 25 млн на менеджера. Мадина отстаёт на 31%: 3 новых HoReCa на переговорах.</p>`)+
 blk('Склад и логистика сейчас',`<dl class="kv"><dt>В сборке</dt><dd><b>${L.filter(o=>o.st===5).length}</b> заказов · ${fmt(sum(L.filter(o=>o.st===5),oKg))} кг</dd><dt>Готовы, ждут машину</dt><dd><b>${L.filter(o=>o.st>=6&&o.st<=8).length}</b> заказов</dd><dt>Машин в рейсе</dt><dd><b>${D.trucks.filter(t=>/рейс|межгород/.test(t.st)).length}</b> из ${D.trucks.length} · 1 в ремонте</dd><dt>Скоро срок годности</dt><dd><span class="st bad"><i class="d bad"></i>${D.batches.filter(b=>days(b.exp)<=2&&b.q>0).length} партии ≤ 2 дней</span></dd><dt>Дефицит</dt><dd>${PR.filter(p=>freeOf(p.id)<0).map(p=>p.n).join(', ')||'нет'}</dd></dl>`)+
 blk('Закупочные и продажные цены — маржа топ-позиций',tbl(['Товар','>Закуп','>Опт','>Маржа'],['П-01','П-09','П-11','П-33','П-29','П-45'].map(s=>{const p=P(s),o=PLX('PL1').items[s];return `<tr><td>${p.n}</td><td class="r">${fmt(p.cost)}</td><td class="r">${fmt(o)}</td><td class="r">${pct(o-p.cost,o)}%</td></tr>`})))+
 `</div></div>`};

SC.delay=()=>{const L=D.ord.filter(live);const per=ST.map((s,i)=>({i,n:L.filter(o=>o.st===i).length,late:L.filter(o=>o.st===i&&isLate(o)).length,avg:L.filter(o=>o.st===i).length?sum(L.filter(o=>o.st===i),o=>o.h)/L.filter(o=>o.st===i).length:0})).slice(0,11);
 const rs=[['Склад','сборка дольше нормы: 2 заказа, команда Нургуль работает на 3 заказах одновременно'],['Закуп','З-1051: голубики нет у поставщика до 28.12 — ждёт решения клиента о замене'],['Цены','З-1053: новый клиент просит −5%, 4 позиции без цены 5,2 ч'],['Логистика','З-1030: перенос доставки по просьбе клиента — не просрочка']];
 return head('Где застрял заказ',`Контроль ответственности: на каждом этапе есть конкретный исполнитель и норма времени. Руководитель видит, у кого заказ и почему он задерживается. ${tzref('§13.4, §14')}`)+
 said('Не всегда понятно, какие заказы собрали; не хватает контроля готовности','Айжан')+
 blk('Время по этапам — сейчас',tbl(['Этап','Ответственный','>Заказов','>Средн. время','>Норма','>С задержкой',''],per.map(x=>`<tr><td>${ST[x.i][0]}</td><td>${ST[x.i][1]}</td><td class="r">${x.n}</td><td class="r">${x.n?hrs(x.avg):'—'}</td><td class="r">${ST[x.i][2]} ч</td><td class="r" style="color:${x.late?'var(--tom)':'inherit'}">${x.late||'—'}</td><td style="width:140px">${bar(x.n?Math.min(100,x.avg/ST[x.i][2]*100):0,x.late?'bad':'')}</td></tr>`)))+
 `<div class="g2">`+blk('Почему задерживаются — причины пишут ответственные',rs.map(r=>`<div style="display:flex;gap:10px;margin-bottom:9px"><span class="tag wr" style="flex:none">${r[0]}</span><span>${r[1]}</span></div>`).join(''))+
 blk('Среднее время обработки заказа',kpi([['От заказа до отгрузки','5 ч 40 мин','норма 6 ч','ok'],['От отгрузки до доставки','1 ч 55 мин','по городу'],['Переносы за неделю','4','2 — по вине склада','wr']])+`<p class="small muted">Нормы по этапам руководитель задаёт сам в «Системе». Если заказ стоит дольше нормы — уведомление ответственному и в пульт.</p>`)+`</div>`+
 blk('Все заказы в работе — у кого сейчас',tbl(['Заказ','Клиент','Доставка','Этап','У кого','>В этапе'],L.sort((a,b)=>(isLate(b)-isLate(a))||b.h-a.h).map(o=>`<tr class="cl" onclick="openOrd('${o.id}')"><td class="num">${o.id}</td><td>${esc(CL(o.cl).n)}${fl(o)}</td><td class="num">${dt(o.dlv)} ${o.slot}</td><td>${stDot(o)}</td><td>${esc(who(o))}</td><td class="r" ${isLate(o)?'style="color:var(--tom)"':''}>${hrs(o.h)}</td></tr>`)))};

SC.anl=()=>{const byCl=D.cl.map(c=>({c,v:sum(D.ord.filter(o=>o.cl===c.id&&o.flag!=='cancel'),oSum)*6.5})).filter(x=>x.v).sort((a,b)=>b.v-a.v);
 const act=D.cl.filter(c=>c.stage===6).length,inact=D.cl.filter(c=>c.stage===7).length;
 const wk=[14.8,15.9,15.1,16.4,16.0,17.2,17.9,17.6];const avg=sum(D.ord.filter(o=>o.flag!=='cancel'),oSum)/D.ord.filter(o=>o.flag!=='cancel').length;
 return head('Продажи и клиенты',`Оборот по дням и неделям, продажи по менеджерам и клиентам, активные и неактивные клиенты, средний чек. Экспорт в Excel — одной кнопкой. ${tzref('§10')}`)+
 kpi([['Оборот, декабрь',mln(72.2e6),'+12% к ноябрю','ok'],['Заказов',fmt(72.2e6/avg),'за месяц'],['Средний чек',tg(avg),'опт и HoReCa'],['Активных клиентов',act,'заказ за 30 дней','ok'],['Неактивных',inact,'нет заказов > 30 дней','wr'],['Новых клиентов',3,'в декабре']])+
 `<div class="g64">`+blk('Оборот по неделям, млн ₸',`<svg viewBox="0 0 640 210" style="width:100%;height:auto">${wk.map((v,i)=>`<rect x="${30+i*76}" y="${190-v*9}" width="46" height="${v*9}" fill="${i===wk.length-1?'#22583b':'#9fc28c'}"/><text x="${53+i*76}" y="${184-v*9}" text-anchor="middle" font-size="12" font-family="JetBrains Mono">${v}</text><text x="${53+i*76}" y="205" text-anchor="middle" font-size="11" fill="#5f6b62">н${44+i}</text>`).join('')}</svg>`,'<button class="btn g s" onclick="exportX(\'оборот по неделям\')">Excel</button>')+
 blk('По сегментам',[['Сети магазинов',46],['HoReCa',27],['Столовые и школы',14],['Рынок и розница',9],['Касса',4]].map(r=>`<div style="margin-bottom:8px"><div style="display:flex;justify-content:space-between;font-size:13px"><span>${r[0]}</span><b class="num">${r[1]}%</b></div>${bar(r[1]*2,'lf')}</div>`).join(''))+`</div>`+
 blk('Продажи по клиентам — декабрь',tbl(['Клиент','Сегмент','Менеджер','>Оборот','>Доля','>Долг'],byCl.map(x=>`<tr class="cl" onclick="openCl('${x.c.id}')"><td>${esc(x.c.n)}</td><td>${x.c.seg}</td><td>${x.c.mgr}</td><td class="r">${tg(x.v)}</td><td class="r">${pct(x.v,sum(byCl,y=>y.v))}%</td><td class="r">${x.c.debt?tg(x.c.debt):'—'}</td></tr>`)),'<button class="btn g s" onclick="exportX(\'продажи по клиентам\')">Excel</button>')};

SC.asrt=()=>{const rows=PR.map((p,i)=>{const q=sum(D.ord.filter(o=>o.flag!=='cancel'),o=>sum(o.items.filter(x=>x.s===p.id),x=>x.q));const tr=[12,-4,25,0,-18,7,3,-35,41,9][i%10];return {p,q,tr}}).sort((a,b)=>b.q-a.q);
 return head('Спрос и ассортимент',`Какие товары чаще заказывают, какие перестали покупать и как меняется спрос — для закупа и прайсов. ${tzref('§6')}`)+
 `<div class="g3">`+blk('Растёт спрос',tbl(['Товар','>Δ к прошл. мес.'],rows.filter(r=>r.tr>15).slice(0,6).map(r=>`<tr><td>${r.p.n}</td><td class="r" style="color:var(--ok)">+${r.tr}%</td></tr>`)))+
 blk('Падает спрос',tbl(['Товар','>Δ'],rows.filter(r=>r.tr<-10).slice(0,6).map(r=>`<tr><td>${r.p.n}</td><td class="r" style="color:var(--tom)">${r.tr}%</td></tr>`)))+
 blk('Перестали покупать',tbl(['Клиент','Товар','Последний раз'],[['Тамаша Маркет · Шымкент','Голубика','02.11'],['Green Bowl','Манго','19.11'],['Бриз Ресторантс','Арбуз','04.10'],['Арай Фуд','Груша «Конференция»','27.11']].map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td class="num">${r[2]}</td></tr>`)))+`</div>`+
 blk('Все позиции — объём в текущих заказах и динамика',tbl(['Код','Товар','Категория','>В заказах','>Остаток','>Свободно','>Тренд',''],rows.map(r=>{const fr=freeOf(r.p.id);return `<tr><td class="num">${r.p.id}</td><td>${r.p.n}</td><td>${r.p.cat}</td><td class="r">${fmt(r.q)} ${r.p.u}</td><td class="r">${fmt(stockOf(r.p.id))}</td><td class="r" ${fr<0?'style="color:var(--tom)"':''}>${fmt(fr)}</td><td class="r" style="color:${r.tr>0?'var(--ok)':r.tr<0?'var(--tom)':'inherit'}">${r.tr>0?'+':''}${r.tr}%</td><td style="width:110px">${bar(r.q/Math.max(1,rows[0].q)*100,'lf')}</td></tr>`})),'<button class="btn g s" onclick="exportX(\'ассортимент\')">Excel</button>')};
function exportX(w){logA(ROLEP(),'Экспорт в Excel: '+w,'экспорт');toast(`Файл <b>${esc(w)}.xlsx</b> выгружен. Экспорт есть на каждом списке.`)}
