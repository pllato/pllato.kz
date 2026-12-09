
/* ================= ЭКРАНЫ: телефон начальника участка ================= */
const MYO=0; // в демо телефон — у Ерлана, ЖК «Есиль Парк»
let NEWQ={t:'mat',g:'Автополив',lines:{},need:'11.12',edit:null,tools:{}};
let MYSEL='З-1284',ACC={};
const TOOLKINDS=['Паяльник PPR 2 кВт','Шуруповёрт аккумуляторный','Перфоратор','Аппарат стыковой сварки ПНД','Мотопомпа 3"','Генератор 3 кВт','Опрессовщик ручной','Лопата штыковая (10 шт.)','Тачка строительная','Труборез для ПНД до 110'];
const phone=(title,sub,body,tab)=>`<div class="phone"><div class="pst"><span>14:${String(20+ALL.indexOf(cur)).slice(-2)}</span><span>4G ▮▮▮ 82%</span></div><div class="phd"><small>Аквалиния · ${esc(OBJ[MYO].n.split(' · ')[0])}</small><b>${title}</b><small>${sub}</small></div><div class="pbody">${body}</div><div class="ptabs"><a class="${tab==='mnew'?'on':''}" onclick="go('mnew')">＋ Заявка</a><a class="${tab==='mmy'?'on':''}" onclick="go('mmy')">Мои заявки</a><a class="${tab==='mtool'?'on':''}" onclick="go('mtool')">Инструмент</a></div></div>`;
const phoneNote=(h,items,q)=>`<div><div class="box"><h3>${h}</h3>${items.map(x=>`<div style="padding:6px 0;border-bottom:1px solid var(--line);font-size:13px">${x}</div>`).join('')}</div>${q===0?'':said('С телефона, на объектах компьютеров нет. Система должна быть максимально простой — может, даже проще, чем WhatsApp.','Три кнопки снизу: заявка, мои заявки, инструмент. Больше ничего.')}</div>`;

SC.mnew=()=>{
 let body=`<div class="chips"><span class="chip ${NEWQ.t==='mat'?'on':''}" onclick="NEWQ.t='mat';build()">Материалы</span><span class="chip ${NEWQ.t==='tool'?'on':''}" onclick="NEWQ.t='tool';build()">Инструмент под отчёт</span></div>`;
 if(NEWQ.edit)body+=`<div class="wrmsg">Правите заявку <b>${NEWQ.edit}</b> — её ещё не взяли в работу.</div>`;
 if(NEWQ.t==='mat'){
  const sel=Object.keys(NEWQ.lines).map(Number);
  body+=`<div class="small muted">Группа</div><div class="chips">${GROUPS.map(g=>`<span class="chip ${g===NEWQ.g?'on':''}" onclick="NEWQ.g='${g}';build()">${g}</span>`).join('')}</div>`+
  ITEMS.filter(it=>it.g===NEWQ.g).map(it=>`<div class="line"><div>${esc(it.n)}<div class="small muted">${it.u} · на складе ${fmt(stockAll(it))}</div></div><div class="q"><button onclick="nq(${it.i},-1)" aria-label="меньше">−</button><b>${NEWQ.lines[it.i]||0}</b><button onclick="nq(${it.i},1)" aria-label="больше">＋</button></div></div>`).join('')+
  `<div style="margin-top:12px" class="small muted">В заявке: ${sel.length} поз.</div>${sel.map(i=>`<div class="small">· ${esc(ITEMS[i].n)} — <b>${NEWQ.lines[i]} ${ITEMS[i].u}</b></div>`).join('')}`;
 }else{
  body+=TOOLKINDS.map((t,k)=>`<div class="line"><div>${esc(t)}<div class="small muted">выдаётся под отчёт, вернуть на склад</div></div><div class="q"><button onclick="ntool(${k})" style="width:auto;padding:0 10px">${NEWQ.tools[k]?'✓ в заявке':'Добавить'}</button></div></div>`).join('');
 }
 body+=`<div class="small muted" style="margin-top:10px">Нужно на объекте</div><div class="chips">${['10.12','11.12','12.12'].map(d=>`<span class="chip ${d===NEWQ.need?'on':''}" onclick="NEWQ.need='${d}';build()">${d}</span>`).join('')}</div>
 <button class="bigb" onclick="sendReq()">${NEWQ.edit?'Сохранить изменения':'Отправить заявку'}</button>`;
 return head('Новая заявка с объекта','Начальник участка выбирает группу и ставит количество — без переписки. Материалы и инструмент — разные заявки: инструмент потом числится за объектом.')+
 `<div class="phwrap">${phone(NEWQ.t==='mat'?'Заявка на материалы':'Заявка на инструмент','Ерлан Сарсенов · начальник участка',body,'mnew')}${phoneNote('Что меняется для прораба',['Не нужно писать в общий чат и вспоминать, что уже отправил: вся заявка — одним списком.','Забыл позицию — открывает ту же заявку и дописывает, <b>пока её не взяли в работу</b>.','После «взято в работу» заявка закрыта для правок — магазин собирает ровно то, что видит.','Видит остаток на складе: если трубы нет — знает сразу, а не на объекте.','Инструмент — отдельной заявкой: он выдаётся под отчёт и потом числится за объектом.'])}</div>`;
};

SC.mmy=()=>{
 const mine=REQ.filter(r=>r.o===MYO);
 const r=reqById(MYSEL)||mine[0];
 let det='';
 if(r){
  det=`<div class="small muted" style="margin:10px 0 4px">Заявка <b class="mono">${r.id}</b>${r.inv?' · накладная '+r.inv:''}</div>`;
  if(r.st===0)det+=`<div class="okmsg">Ещё не взята в работу — можно править.</div><button class="bigb p" onclick="editReq('${r.id}')">Изменить заявку</button>`;
  else if(r.st<5)det+=`<div class="wrmsg">🔒 Взята в работу${r.mgr?' — '+esc(r.mgr):''}. Изменить нельзя: нужна ещё позиция — новая заявка.</div>`+(r.inv?`<div class="pc" onclick="showInv('${r.id}')"><b>📄 ${r.inv}.pdf</b><span>накладная уже здесь — бумажку искать не нужно</span></div>`:'');
  else if(r.st===5){
   det+=`<div class="okmsg">Машина выехала (${esc(r.dr)}). Примите по накладной <b>${r.inv}</b> построчно.</div>`+r.lines.map((l,k)=>{const it=ITEMS[l[0]];const a=ACC[k];return `<div class="pc" style="cursor:default"><b>${esc(it.n)}</b><span>по накладной: ${fmt(l[1])} ${it.u} · ячейка ${it.cell}</span><div class="btns" style="margin-top:6px"><button class="bt s ${a&&a.ok?'p':''}" onclick="accSet(${k},1)">✓ Сходится</button><button class="bt s ${a&&!a.ok?'d':''}" onclick="accSet(${k},0)">✗ Расхождение</button></div>${a&&!a.ok?`<div class="chips">${['Недовложение','Не тот размер','Брак','Лишнее'].map(w=>`<span class="chip ${a.why===w?'on':''}" onclick="accWhy(${k},'${w}')">${w}</span>`).join('')}</div><span class="photo">📷 фото</span><span class="small muted">фото обязательно</span>`:''}</div>`}).join('')+
   `<button class="bigb" onclick="accDone('${r.id}')">Принять по накладной</button>`;
  }else det+=r.acc&&r.acc.some(x=>!x)?`<div class="errmsg">Принято с расхождением — разбор у магазина, кладовщику начислен косяк.</div>`:`<div class="okmsg">Принято полностью. Заявка закрыта.</div>`;
 }
 const body=mine.map(x=>`<div class="pc" onclick="MYSEL='${x.id}';ACC={};build()" style="${x.id===MYSEL?'border-color:var(--br)':''}"><b><span class="mono">${x.id}</span> · ${STAGES[x.st]}${x.st>=1&&x.st<6?' 🔒':''}</b><span>${x.t==='tool'?'инструмент':x.lines.length+' поз.'} · к ${x.need}</span></div>`).join('')+det;
 return head('Мои заявки и приёмка','Прораб видит статус каждой своей заявки. Когда машина приехала — принимает по накладной построчно: что не сошлось, отмечает с фото, и это сразу видно магазину.')+
 said('Принимают не по накладной: выгрузили — а потом выясняется, не тот размер, недоложили, и начинаем разбираться.','Приёмка — по строкам той же накладной из 1С. Расхождение с фото падает на того, кто собирал.')+
 `<div class="phwrap">${phone('Мои заявки','статусы и приёмка',body,'mmy')}${phoneNote('Статусы, которые видит прораб',['<b>Новая</b> — можно править и дописывать.','<b>В работе 🔒</b> — менеджер взял, правки закрыты.','<b>Накладная 1С</b> — реализация выписана, PDF уже в заявке.','<b>Сборка → Собрано</b> — склад собирает по ячейкам со сканом.','<b>Отгружено</b> — водитель выехал; на объекте нажать «Принять по накладной».'])}</div>`;
};

SC.mtool=()=>{
 const mine=TOOLS.filter(t=>t.o===MYO);
 const body=`<div class="small muted">За вами числится ${mine.filter(t=>t.st==='на объекте').length} ед. на ${tg(mine.filter(t=>t.st==='на объекте').reduce((s,t)=>s+t.cost,0))}</div>`+
 mine.map(t=>{const k=TOOLS.indexOf(t);return `<div class="pc" style="cursor:default"><b>${esc(t.n)}</b><span class="mono">${t.inv}</span> <span>· выдан ${t.iss}</span><div style="margin-top:6px">${toolTag(t)} ${t.st==='на объекте'?`<button class="bt s" onclick="toolRet(${k})">Сдать на склад</button>`:''}</div></div>`}).join('')+
 `<button class="bigb p" onclick="NEWQ.t='tool';go('mnew')">＋ Заявка на инструмент</button>`;
 return head('Мой инструмент','Всё, что выдано на объект под отчёт. Сдал — кладовщик сканирует инвентарный номер, и инструмент списывается с прораба.')+
 `<div class="phwrap">${phone('Инструмент под отчётом','что за мной числится',body,'mtool')}${phoneNote('Почему это работает против потерь',['Каждая единица — с инвентарным номером и наклейкой со штрихкодом.','Выдача и возврат — по скану, не по тетради.','Срок возврата задаёт менеджер; просрочил — напоминание прорабу и руководству.','В конце года — отчёт по объекту: что взял, что вернул, что утерял и на ком.'])}</div>`;
};

/* ================= ЭКРАНЫ: склад ================= */
const ZN={A:'Трубы · длинномер',B:'Фитинги',C:'Запорная арматура',D:'Автополив',E:'Насосы и отопление',F:'Расходники и СИЗ',T:'Инструментальная кладовая'};
const ZS={A:'Трубы',B:'Фитинги',C:'Арматура',D:'Автополив',E:'Насосы',F:'Расходники',T:'Инструмент'};
let SELZ='D',SELI=19;
function zoneCells(z){
 if(z==='T')return TOOLS.map(t=>({c:'T-'+t.inv.slice(2),it:null,tool:t}));
 const out=[];for(let r=1;r<=4;r++)for(let y=1;y<=3;y++){const c=`${z}-0${r}-${y}`;const it=ITEMS.find(x=>x.cell===c);out.push({c,it})}return out;
}
SC.map=()=>{
 const zs=[['A',20,20,250,120],['B',290,20,170,120],['C',480,20,150,120],['D',20,160,250,110],['E',290,160,170,110],['F',480,160,150,110],['T',650,20,110,250]];
 const svg=`<svg viewBox="0 0 780 300" width="100%" role="img" aria-label="Схема центрального склада">${zs.map(([z,x,y,w,h])=>{const its=ITEMS.filter(it=>it.cell[0]===z);const low=its.filter(it=>stockAll(it)<it.mn).length;return `<g class="zone" onclick="SELZ='${z}';build()"><rect class="zr" x="${x}" y="${y}" width="${w}" height="${h}" fill="${z===SELZ?'#f6e8d6':'#e1edf0'}" stroke="#14505f" stroke-width="1.5"/>${Array.from({length:Math.floor(w/42)},(_,k)=>`<rect x="${x+10+k*42}" y="${y+34}" width="30" height="${h-50}" fill="none" stroke="#93a1a6"/>`).join('')}<text x="${x+10}" y="${y+22}" font-size="13" font-weight="700" fill="#0e3a48">${z} · ${ZS[z]}</text>${low?`<text x="${x+w-8}" y="${y+h-6}" text-anchor="end" font-size="11" fill="#b23b2e">ниже мин.: ${low}</text>`:''}</g>`}).join('')}<rect x="20" y="282" width="610" height="14" fill="#c9822f"/><text x="24" y="293" font-size="10" fill="#fff">ЗОНА ОТГРУЗКИ · ворота 1–2 · сборка заявок объектов</text></svg>`;
 const cells=zoneCells(SELZ);
 return head('Карта зон и ячеек · центральный склад','Склад делится на зоны по группам товара, внутри — стеллаж, ярус, ячейка (A-02-3). Нажмите зону — видно, что лежит в каждой ячейке.')+
 said('Мне нужно разделить склады, правильно зонировать, дать ячейки, места, оштриховать.','Схему зон и адреса задаём вместе с вами; разметку на месте делают ваши люди по нашему регламенту.')+
 `<div class="wmap box">${svg}</div><div class="box"><h3>Зона ${SELZ} · ${ZN[SELZ]} <small>${cells.length} ячеек</small></h3><div class="cells">${cells.map(x=>x.tool?`<div class="cell" onclick="go('tools')"><b>${x.c}</b>${esc(x.tool.n)}<div class="small muted">${x.tool.st}</div></div>`:x.it?`<div class="cell ${stockAll(x.it)<x.it.mn?'lo':''}" onclick="SELI=${x.it.i};go('item')"><b>${x.c}</b>${esc(x.it.n)}<div class="small muted">${fmt(x.it.st[0])} ${x.it.u}</div></div>`:`<div class="cell em"><b>${x.c}</b>свободно</div>`).join('')}</div></div>`;
};

let NG='все';
SC.nom=()=>{
 const list=ITEMS.filter(it=>NG==='все'||it.g===NG);
 return head('Номенклатура','В системе — все 6 400 позиций из 1С: артикул, группа, цены, остатки по трём складам, ячейка, штрихкод. В демо — срез из 36 позиций.')+
 strip([['Позиций в 1С','6 412','синхронизация каждые 15 мин'],['С адресом ячейки','4 180','65 % — разметка идёт','wr'],['Ниже минимума',ITEMS.filter(it=>stockAll(it)<it.mn).length+' в срезе','заказать поставщику','bd'],['Складов','3',WH.join(' · ')]])+
 `<div class="chips">${['все'].concat(GROUPS).map(g=>`<span class="chip ${g===NG?'on':''}" onclick="NG='${g}';build()">${g}</span>`).join('')}</div>
 <div class="box">${tbl(['Артикул','Наименование','Ячейка','>Центр','>Абая','>Левый б.','>Розница','>Стройке'],list.map(it=>`<tr onclick="SELI=${it.i};go('item')"><td class="mono">${it.art}</td><td>${esc(it.n)}${stockAll(it)<it.mn?' '+tag('ниже мин.','bad'):''}</td><td class="mono">${it.cell}</td><td class="r">${fmt(it.st[0])}</td><td class="r">${fmt(it.st[1])}</td><td class="r">${fmt(it.st[2])}</td><td class="r">${fmt(it.p)}</td><td class="r">${fmt(icp(it))}</td></tr>`))}</div>`;
};

const bars=code=>{let x=0,s='';const d=String(code).split('').map(Number);d.forEach((v,k)=>{const w1=1+(v%3),w2=1+((v+k)%2);s+=`<rect x="${x}" y="0" width="${w1}" height="40" fill="#000"/>`;x+=w1+w2+1});return `<svg viewBox="0 0 ${x} 40" width="100%" height="40" preserveAspectRatio="none" aria-hidden="true">${s}</svg>`};
const label=it=>`<div class="label"><div class="ln1">${esc(it.n)}</div><div class="small">${esc(it.g)} · ${it.u}</div>${bars(it.bc)}<div class="cd"><span>${it.bc}</span><b>${it.cell}</b></div><div class="cd"><span>${it.art}</span><span>${fmt(it.p)} ₸</span></div></div>`;
SC.item=()=>{
 const it=ITEMS[SELI]||ITEMS[0];
 const used=REQ.filter(r=>r.lines.some(l=>l[0]===it.i));
 return head(esc(it.n),`${it.art} · ${esc(it.g)} · ячейка ${it.cell}`)+
 `<div class="g21"><div><div class="box"><h3>Остатки по складам</h3>${tbl(['Склад','>Остаток','>Мин.'],WH.map((w,k)=>`<tr><td>${w}</td><td class="r">${fmt(it.st[k])} ${it.u}</td><td class="r">${k===0?fmt(it.mn):'—'}</td></tr>`))}<div class="kv" style="margin-top:10px"><span>Розничная цена</span><b class="num">${tg(it.p)}</b><span>Себестоимость</span><b class="num">${tg(it.c)}</b><span>Цена стройке (+5 %)</span><b class="num">${tg(icp(it))}</b><span>Ячейка</span><b class="mono">${it.cell}</b></div></div>
 <div class="box"><h3>В заявках объектов</h3>${used.length?tbl(['Заявка','Объект','>Кол-во','Статус'],used.map(r=>`<tr onclick="SELR='${r.id}';go('card')"><td class="mono">${r.id}</td><td>${esc(OBJ[r.o].n.split(' · ')[0])}</td><td class="r">${fmt(r.lines.find(l=>l[0]===it.i)[1])}</td><td>${stTag(r)}</td></tr>`)):'<span class="muted small">в текущих заявках нет</span>'}</div></div>
 <div><div class="box"><h3>Этикетка</h3>${label(it)}<div class="btns"><button class="bt p" onclick="toast('Этикетка 58×40 отправлена на принтер склада.')">Печать</button><button class="bt" onclick="go('labels')">Пакетная печать</button></div></div>
 <div class="box"><h3>Движение</h3>${[['09.12','Отгрузка','З-1287 · Жасыл аллея','−'],['08.12','Приход','ПН-0318 · поставщик','+'],['06.12','Перемещение','центр → Абая','±']].map(m=>`<div class="small" style="padding:4px 0;border-bottom:1px solid var(--line)"><span class="mono muted">${m[0]}</span> · <b>${m[1]}</b> ${m[3]} · ${m[2]}</div>`).join('')}</div></div></div>`;
};

let INC={done:0,lines:[[19,3000],[21,120],[23,10],[30,600],[11,40]]};
SC.inc=()=>head('Приход и размещение','Приход по документу поставщика: позиции сверяются, каждой назначается ячейка, печатаются этикетки, остаток уходит в 1С.')+
 strip([['Документ','ПН-0321','ТОО «ТехПолимер» · 09.12'],['Позиций',INC.lines.length,''],['Статус',INC.done?'размещено':'ждёт приёмки',INC.done?'в 1С отправлено':'',INC.done?'gd':'wr']])+
 `<div class="box">${tbl(['Позиция','>Кол-во','Ячейка','Этикеток'],INC.lines.map(l=>{const it=ITEMS[l[0]];return `<tr><td>${esc(it.n)}<div class="small muted mono">${it.art}</div></td><td class="r">${fmt(l[1])} ${it.u}</td><td class="mono">${it.cell}</td><td>${it.u==='м'?'1 на бухту':fmt(Math.min(l[1],60))}</td></tr>`}))}
 <div class="btns">${INC.done?'<span class="okmsg">Принято и размещено. Остатки обновлены, документ ушёл в 1С.</span>':`<button class="bt b" onclick="incDo()">Принять и разместить по ячейкам</button>`}<button class="bt" onclick="go('labels')">Этикетки</button></div></div>`;

let MOVES=[['ПМ-0221','08.12','Центр → Магазин на Абая','Кран шаровый 1/2" × 30, Лента ФУМ × 200','принято'],['ПМ-0222','09.12','Центр → Левый берег','Насос циркуляционный × 2','в пути']];
SC.move=()=>head('Перемещения между складами','Центральный склад пополняет два магазина. Перемещение — документом со сканом при отгрузке и приёмке; остатки и 1С меняются сами.')+
 `<div class="box">${tbl(['№','Дата','Маршрут','Что','Статус'],MOVES.map(m=>`<tr><td class="mono">${m[0]}</td><td>${m[1]}</td><td>${m[2]}</td><td>${esc(m[3])}</td><td>${m[4]==='принято'?tag(m[4],'ok'):tag(m[4],'wr')}</td></tr>`))}</div>
 <div class="box"><h3>Быстрое перемещение <small>пример</small></h3><div class="small">Магазину на Абая не хватает: <b>Клапан электромагнитный 1"</b> (там ${ITEMS[23].st[1]} шт.) и <b>Форсунка веерная 12A</b> (там ${ITEMS[22].st[1]} шт.)</div><div class="btns"><button class="bt b" onclick="moveDo()">Переместить 6 клапанов и 60 форсунок на Абая</button></div></div>`;

let ZINV=[{z:'A',who:'Бекзат',cells:120,done:120,diff:1},{z:'B',who:'Стажёр Ернар',cells:210,done:136,diff:3},{z:'C',who:'Стажёр Ернар',cells:96,done:40,diff:0},{z:'D',who:'Санжар',cells:140,done:88,diff:2},{z:'E',who:'Бекзат',cells:60,done:0,diff:0},{z:'F',who:'Стажёр Алихан',cells:110,done:110,diff:4}];
SC.inv=()=>{
 const t=ZINV.reduce((a,z)=>[a[0]+z.cells,a[1]+z.done],[0,0]);
 return head('Инвентаризация по зонам','Параллельно: каждый считает свою зону с телефона, магазин не закрываем. Расхождения — актом, в 1С уходит корректировка.')+
 said('Может быть, инвентаризация — там тоже огромный пласт работы.','Начинаем с одной зоны и со всех новых приходов; остальное — по графику, по зоне за раз.')+
 strip([['Ячеек пересчитано',fmt(t[1])+' из '+fmt(t[0]),pct(t[1],t[0])+'%'],['Расхождений',ZINV.reduce((a,z)=>a+z.diff,0),'на акт','wr'],['Считают сейчас','4 человека','параллельно']])+
 `<div class="box">${tbl(['Зона','Кто считает','Прогресс','>Расхожд.',''],ZINV.map((z,k)=>`<tr><td><b>${z.z}</b> · ${ZN[z.z]}</td><td>${esc(z.who)}</td><td style="min-width:200px">${bar(pct(z.done,z.cells),z.done===z.cells?'ok':'br')}<span class="small">${z.done} / ${z.cells}</span></td><td class="r">${z.diff}</td><td>${z.done<z.cells?`<button class="bt s" onclick="invStep(${k})">+10 ячеек</button>`:tag('готово','ok')}</td></tr>`))}
 <div class="btns"><button class="bt p" onclick="invAct()">Провести акт расхождений и отправить в 1С</button></div></div>`;
};

SC.labels=()=>head('Этикетки и штрихкоды','У каждой позиции — штрихкод и адрес ячейки. Печать на термопринтере 58×40, пакетом по зоне или по приходу.')+
 `<div class="chips">${Object.keys(ZN).filter(z=>z!=='T').map(z=>`<span class="chip ${z===SELZ?'on':''}" onclick="SELZ='${z}';build()">Зона ${z}</span>`).join('')}</div>
 <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px">${ITEMS.filter(it=>it.cell[0]===SELZ).map(label).join('')}</div>
 <div class="btns"><button class="bt p" onclick="toast('В очередь печати: '+ITEMS.filter(it=>it.cell[0]===SELZ).length+' этикеток зоны '+SELZ+'.')">Печать всей зоны</button></div>`;

/* ================= ЭКРАНЫ: телефон склада и водителя ================= */
let PICK={id:'',done:[],err:0};
function pickReq(){return REQ.find(r=>r.st===3&&r.t==='mat')}
SC.pick=()=>{
 const r=pickReq();
 let body;
 if(!r)body=`<div class="okmsg">Заявок на сборке нет. Новые появятся здесь, когда менеджер передаст их на склад.</div>`;
 else{
  if(PICK.id!==r.id)PICK={id:r.id,done:[],err:0};
  const route=r.lines.map((l,k)=>({k,it:ITEMS[l[0]],q:l[1]})).sort((a,b)=>a.it.cell.localeCompare(b.it.cell));
  const next=route.find(x=>PICK.done.indexOf(x.k)<0);
  body=`<div class="small muted">Заявка <b class="mono">${r.id}</b> · ${esc(OBJ[r.o].n.split(' · ')[0])} · накладная ${r.inv}</div>`+
  (next?`<div class="scanbox"><span class="small">идите к ячейке</span><b>${next.it.cell}</b><span>${esc(next.it.n)} — ${fmt(next.q)} ${next.it.u}</span></div><button class="bigb p" onclick="pickScan()">📷 Скан ячейки и товара</button><button class="bigb g" onclick="pickErr()">Скан не того товара</button>`:`<div class="okmsg">Все позиции собраны. Ошибок скана: ${PICK.err}.</div><button class="bigb" onclick="picked('${r.id}');PICK.id=''">Собрано — в зону отгрузки</button>`)+
  (PICK.err?`<div class="errmsg">Не тот товар: «${esc(ITEMS[2].n)}» вместо нужного. Телефон не дал положить его в заявку.</div>`:'')+
  route.map(x=>`<div class="line"><span><span class="mono">${x.it.cell}</span> · ${esc(x.it.n)}</span><b>${PICK.done.indexOf(x.k)>=0?'✓':fmt(x.q)}</b></div>`).join('');
 }
 return head('Сборка по ячейкам','Кладовщик собирает по маршруту ячеек, каждую позицию — сканом. Не тот размер трубы телефон не пропустит: так пересорт не доезжает до объекта.')+
 `<div class="phwrap"><div class="phone"><div class="pst"><span>14:36</span><span>Wi-Fi склада</span></div><div class="phd"><small>Аквалиния · склад</small><b>Сборка заявки</b><small>Бекзат · кладовщик</small></div><div class="pbody">${body}</div></div>${phoneNote('Что даёт скан',['Маршрут по ячейкам — без беготни по складу.','Скан ячейки + скан товара: пересорт ловится на складе, а не на объекте.','«Собрано» видят менеджер и прораб; время сборки идёт в KPI.','Если позиции не хватает — сразу видно и менеджеру, и прорабу до отгрузки.'],0)}</div>`;
};

SC.drv=()=>{
 const rs=REQ.filter(r=>r.st===4||r.st===5);
 const body=rs.map((r,k)=>`<div class="pc" style="cursor:default"><b>${k+1}. ${esc(OBJ[r.o].n.split(' · ')[0])}</b><span>${r.id} · ${r.lines.length} поз. · ${r.inv}</span><div class="btns" style="margin-top:6px">${r.st===4?`<button class="bt s b" onclick="ship('${r.id}')">Загрузил и выехал</button>`:tag('в пути · ждёт приёмки','wr')}<button class="bt s" onclick="showInv('${r.id}')">Накладная</button></div></div>`).join('')||'<div class="okmsg">Рейсов нет.</div>';
 return head('Маршрут водителя','Водитель видит, что везти и куда, накладная — в телефоне. Отметка «выехал» — прораб сразу видит, что машина в пути.')+
 `<div class="phwrap"><div class="phone"><div class="pst"><span>14:40</span><span>4G ▮▮▮</span></div><div class="phd"><small>Аквалиния · доставка</small><b>Рейсы на сегодня</b><small>Нурбол · водитель</small></div><div class="pbody">${body}</div></div>${phoneNote('Водителю',['Список объектов на рейс и накладная по каждому.','Отметка «загрузил и выехал» — статус «отгружено» у прораба и менеджера.','Приёмку делает прораб по той же накладной — водитель не спорит на словах.','Время доставки идёт в KPI водителя.'],0)}</div>`;
};

/* ================= 1С, касса, запуск ================= */
SC.c1=()=>head('Обмен с 1С','1С остаётся учётной базой: номенклатура, цены, остатки, реализации. Портал — рабочее место людей. Обмен — по расписанию и по кнопке.')+
 said('Наверное, она не будет интегрирована с 1С… Идеально: менеджер выписал накладную в 1С — и она сразу в системе, начальник участка открывает её, когда принимает.','Так и делаем: реализация из 1С прикрепляется к заявке автоматически, PDF видят склад, водитель и прораб.')+
 `<div class="g2"><div class="box"><h3>Что ходит между системами</h3>${tbl(['Данные','Направление','Когда'],[['Номенклатура и штрихкоды','1С → портал','каждые 15 мин'],['Остатки по 3 складам','1С → портал','каждые 15 мин'],['Цены: розница и межфирменная','1С → портал','при изменении'],['Реализация «Маркет» → «Строй» + PDF','1С → заявка','сразу после выписки'],['Приходы, перемещения, инвентаризация','портал → 1С','при проведении'],['Расхождения приёмки','портал → 1С','корректировка после разбора']].map(x=>`<tr><td>${x[0]}</td><td>${x[1]}</td><td>${x[2]}</td></tr>`))}<div class="small muted" style="margin-top:8px">1С — на вашем сервере. Версию и конфигурацию уточняем на старте; доработку на стороне 1С, если понадобится, делает ваш специалист 1С.</div></div>
 <div class="box"><h3>Журнал обмена <small><button class="bt s p" onclick="c1Sync()">Обменяться сейчас</button></small></h3>${C1.map(x=>`<div style="padding:5px 0;border-bottom:1px solid var(--line);font-size:12.5px"><span class="dot ${x[3]==='ok'?'ok':'wr'}"></span><span class="mono muted">${x[0]}</span> · <b>${x[1]}</b><div>${esc(x[2])}</div></div>`).join('')}</div></div>`;

let POS={lines:{},pay:'Kaspi QR'};
SC.pos=()=>{
 const ids=Object.keys(POS.lines).map(Number);const sum=ids.reduce((s,i)=>s+ITEMS[i].p*POS.lines[i],0);
 return head('Касса магазина · опция','Если понадобится: продажа в рознице с того же остатка — Kaspi QR, наличные, на счёт юрлица. Чек фискализируется вашей кассой (ОФД), продажа уходит в 1С.')+
 hint('касса — не обязательная часть пакета; включаем, если магазинам нужно продавать в рознице из той же системы. Решим на показе.')+
 `<div class="g21"><div class="box"><h3>Быстрые товары</h3><div class="cells">${[0,7,14,19,22,30,33,34].map(i=>`<div class="cell" onclick="posAdd(${i})"><b>${ITEMS[i].art}</b>${esc(ITEMS[i].n)}<div class="small">${fmt(ITEMS[i].p)} ₸</div></div>`).join('')}</div></div>
 <div class="box"><h3>Чек</h3>${ids.length?ids.map(i=>`<div class="line"><span>${esc(ITEMS[i].n)} × ${POS.lines[i]}</span><b class="num">${fmt(ITEMS[i].p*POS.lines[i])}</b></div>`).join(''):'<span class="muted small">нажмите товар слева</span>'}<div class="line"><b>Итого</b><b class="num">${tg(sum)}</b></div><div class="chips">${['Kaspi QR','Наличные','На счёт юрлица'].map(p=>`<span class="chip ${p===POS.pay?'on':''}" onclick="POS.pay='${p}';build()">${p}</span>`).join('')}</div><button class="bigb" onclick="posPay()">Пробить чек</button></div></div>`;
};

SC.launch=()=>head('Стоимость и запуск','Одна система на группу: заявки объектов, склад магазинов по ячейкам, инструмент под отчёт, KPI и обмен с 1С. Не по кусочкам.')+
 said('Чтобы мы собрали систему, которая бы подходила полностью под все нужды нашей группы компаний, чем по кусочкам делать.','Склад, заявки и 1С связаны: если склад оторвать, половину работы всё равно придётся делать заново.')+
 `<div class="g2"><div class="box"><h3>Стоимость</h3>${tbl(['Что','>Сумма'],[['Портал: заявки объектов (канбан, телефон прораба, приёмка по накладной), инструмент под отчёт, склад по зонам и ячейкам со штрихкодами, инвентаризация, KPI с премиями и штрафами, пульт руководства','2 500 000 ₸'],['Интеграция с 1С: номенклатура, остатки, цены, реализации с PDF, приходы и перемещения','800 000 ₸'],['<b>Итого</b>','<b>3 300 000 ₸</b>']].map(x=>`<tr><td>${x[0]}</td><td class="r">${x[1]}</td></tr>`))}<div class="small muted" style="margin-top:8px">Без абонплаты. Код и сервер — ваши. Запас 15–20 % на то, что всплывёт по ходу, — в той же цене.</div></div>
 <div class="box"><h3>Оплата и сроки</h3>${tbl(['Этап','>Сумма','Когда'],[['Старт · 10 %','330 000 ₸','при подписании'],['Ядро · 45 %','1 485 000 ₸','портал на вашем сервере, заявки и склад работают'],['Сдача · 45 %','1 485 000 ₸','после полировки и приёмки']].map(x=>`<tr><td>${x[0]}</td><td class="r">${x[1]}</td><td>${x[2]}</td></tr>`))}<div class="small" style="margin-top:8px">4–6 недель: 10–15 дней — развёртывание, 2–3 недели — полировка, 2–3 зума в неделю до приёмки.</div></div></div>`;
