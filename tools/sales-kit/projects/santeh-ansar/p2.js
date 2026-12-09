
/* ================= ЭКРАНЫ: руководство и заявки ================= */
const SC={};
const stTag=r=>{if(r.st===6){const bad=r.acc&&r.acc.some(x=>!x);return bad?tag('закрыто · расхождение','bad'):tag('закрыто · принято','ok')}
 return tag(STAGES[r.st],['br','pt','vi','pt','pt','wr'][r.st])};
const typeTag=r=>r.t==='tool'?tag('инструмент','vi'):tag('материалы','pt');

SC.dash=()=>{
 const open=REQ.filter(r=>r.st<6),late=REQ.filter(r=>r.late&&r.st<6),closed=REQ.filter(r=>r.st===6),disc=closed.filter(r=>r.acc&&r.acc.some(x=>!x));
 const low=ITEMS.filter(it=>stockAll(it)<it.mn);
 const consT=CONS.reduce((a,b)=>a+b,0);
 const toolsOut=TOOLS.filter(t=>t.st!=='возвращён');
 const byStage=STAGES.slice(0,6).map((s,k)=>[s,REQ.filter(r=>r.st===k).length]);
 const mx=Math.max(...byStage.map(x=>x[1]),1);
 return head('Пульт группы','Одним экраном: что заказывают объекты, где заявка встала, какие косяки и на ком, сколько магазин продал стройке, что заканчивается на складе.')+
 said('Мне нужно, чтобы мы как руководство видели, что отгружается, какой статус, где косяки.','Каждая заявка — со статусом, временем на каждом шаге и ответственным. Косяк привязан к человеку.')+
 strip([['Заявок в работе',open.length,'из них инструмент: '+open.filter(r=>r.t==='tool').length],['Просрочено по регламенту',late.length,'сборка дольше 3 ч','bd'],['Среднее «заявка → отгружено»','4 ч 10 мин','норматив 6 ч','gd'],['Принято без расхождений',pct(closed.length-disc.length,closed.length)+'%',disc.length+' с расхождением','wr'],['Магазин → стройка, сезон',mln(consT),'по цене себест. + 5 %'],['Инструмент на объектах',toolsOut.length+' ед.',tg(toolsOut.reduce((s,t)=>s+t.cost,0))]])+
 `<div class="g21"><div class="box"><h3>Где сейчас заявки <small>нажмите — откроется канбан</small></h3>${byStage.map(x=>`<div style="display:grid;grid-template-columns:130px 1fr 34px;gap:10px;align-items:center;margin:6px 0;cursor:pointer" onclick="go('kanban')"><span>${x[0]}</span>${bar(x[1]/mx*100,x[0]==='Сборка'?'br':'')}<b class="num rt">${x[1]}</b></div>`).join('')}
 <div class="hint" style="margin:10px 0 0"><b>Где встаёт:</b> З-1278 (ЖК «Таумен») 4 ч на сборке — ответственный Санжар. Система сама подсветила просрочку и записала её в KPI.</div></div>
 <div class="box"><h3>Косяки за декабрь <small>на ком</small></h3>${tbl(['Сотрудник','>Пересорт','>Недовл.','>Просроч.'],STAFF.map(s=>`<tr onclick="go('kpi')"><td>${esc(s.n)}<div class="small muted">${esc(s.r)}</div></td><td class="r">${s.mis}</td><td class="r">${s.short}</td><td class="r">${s.late}</td></tr>`))}</div></div>
 <div class="g2"><div class="box"><h3>Топ объектов по потреблению <small>с начала сезона</small></h3>${OBJ.map(o=>[o,CONS[o.i]]).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([o,v])=>`<div style="display:grid;grid-template-columns:1fr 110px;gap:8px;margin:5px 0;cursor:pointer" onclick="go('objs')"><div>${esc(o.n)}${bar(v/CONS[0]*100,'br')}</div><b class="num rt">${mln(v)}</b></div>`).join('')}</div>
 <div class="box"><h3>Склад: ниже минимума <small>${low.length} позиций из среза</small></h3>${tbl(['Позиция','>Остаток','>Мин.'],low.map(it=>`<tr onclick="SELI=${it.i};go('item')"><td>${esc(it.n)}<div class="small muted mono">${it.art} · ${it.cell}</div></td><td class="r">${fmt(stockAll(it))} ${it.u}</td><td class="r">${fmt(it.mn)}</td></tr>`))}</div></div>`;
};

SC.kpi=()=>{
 const tot=STAFF.reduce((a,s)=>[a[0]+bonusOf(s),a[1]+fineOf(s)],[0,0]);
 return head('KPI: премии и штрафы','Считается само из заявок: кто собирал, кто вёз, кто оформлял. Начальник участка при приёмке отмечает расхождение — оно падает на того, кто собирал.')+
 said('Если у них косяков нету — чтоб они бонусы получали, есть косяки — будут штрафовать. Кто накосячил — отвечает, кто хорошо проявил — премировать.','Правила задаёте вы. В конце месяца — готовая ведомость премий и удержаний.')+
 strip([['Премии за декабрь',tg(tot[0]),'',''],['Удержания',tg(tot[1]),'','bd'],['Заявок по регламенту',pct(STAFF.reduce((a,s)=>a+s.ontime,0),STAFF.reduce((a,s)=>a+s.jobs,0))+'%','цель 99 из 100','gd']])+
 `<div class="box"><h3>Ведомость за декабрь <small>нажмите строку — разбор по заявкам</small></h3>${tbl(['Сотрудник','Роль','>Заявок','>В срок','>Пересорт','>Недовл.','>Просрочки','>Премия','>Удержание'],STAFF.map((s,k)=>`<tr onclick="kpiOpen(${k})"><td><b>${esc(s.n)}</b></td><td>${esc(s.r)}</td><td class="r">${s.jobs}</td><td class="r">${pct(s.ontime,s.jobs)}%</td><td class="r">${s.mis}</td><td class="r">${s.short}</td><td class="r">${s.late}</td><td class="r" style="color:var(--ok)">${bonusOf(s)?tg(bonusOf(s)):'—'}</td><td class="r" style="color:var(--bad)">${fineOf(s)?tg(fineOf(s)):'—'}</td></tr>`))}</div>
 <div class="box"><h3>Правила <small>меняет руководство, без программиста</small></h3>
 <div class="kv"><span>Премия</span><div><b class="num">${tg(RULES.bonus)}</b> — если косяков не больше ${RULES.maxErr} и в срок не меньше ${RULES.okPct}% <button class="bt s" onclick="ruleBonus()">+5 000</button></div>
 <span>Удержание</span><div><b class="num">${tg(RULES.fine)}</b> — за каждый подтверждённый пересорт или недовложение, и ещё раз — если в срок меньше ${RULES.okPct}% <button class="bt s" onclick="ruleFine()">+1 000</button></div>
 <span>Кто виноват</span><div>Расхождение при приёмке → кладовщик, собиравший заявку. Просрочка сборки → кладовщик. Просрочка доставки → водитель. Заявка не взята в работу 30 мин → менеджер.</div>
 <span>Спор</span><div>Сотрудник может оспорить в течение 24 ч, решение — за руководителем; фото с объекта уже в заявке.</div></div></div>`;
};

SC.ic=()=>{
 const tot=CONS.reduce((a,b)=>a+b,0);
 return head('Магазин → стройка: межфирменные продажи','Два юрлица, отношения коммерческие: «Аквалиния Маркет» продаёт «Аквалиния Строй» по себестоимости + 5 %. Каждая заявка = реализация в 1С, сумма по объектам считается сама.')+
 said('Магазин снабжает строительство, но это два разных юрлица, взаимоотношения строго коммерческие — продаём сами себе с маржой условно 5 %.','Наценка задаётся в настройках. Видно, во что обошёлся каждый объект, и есть готовый акт сверки между юрлицами.')+
 strip([['Продано стройке за сезон',mln(tot),'16 объектов'],['Маржа магазина 5 %',mln(tot-tot/1.05),'',''],['Реализаций в 1С','1 284','за сезон'],['Не принято объектами',tg(186400),'расхождения, на сверке','wr']])+
 `<div class="box"><h3>По объектам <small>нажмите — карточка объекта</small></h3>${tbl(['Объект','Начальник участка','>Отгружено, ₸','>Маржа 5 %','>Расхождений','>Готовность'],OBJ.map(o=>`<tr onclick="SELO=${o.i};go('objs')"><td>${esc(o.n)}</td><td>${esc(o.ch)}</td><td class="r">${fmt(CONS[o.i])}</td><td class="r">${fmt(CONS[o.i]-CONS[o.i]/1.05)}</td><td class="r">${DISC[o.i]||'—'}</td><td class="r">${o.ready}%</td></tr>`))}</div>
 <div class="btns"><button class="bt p" onclick="actSverki()">Акт сверки «Маркет» ↔ «Строй» за ноябрь</button><button class="bt" onclick="toast('Выгрузка в Excel: объект, заявка, реализация 1С, позиция, кол-во, цена, сумма.')">Выгрузить в Excel</button></div>`;
};

SC.kanban=()=>{
 const cols=STAGES.map((s,k)=>{const rs=REQ.filter(r=>r.st===k);return `<div class="kcol"><h4>${s}<span class="num">${rs.length}</span></h4>${rs.map(r=>`<div class="kc ${r.t==='tool'?'tool':''} ${r.late?'late':''} ${r.st>=1&&r.st<6?'lock':''}" onclick="SELR='${r.id}';go('card')"><b>${r.id}</b><span>${esc(OBJ[r.o].n)}</span><span>${r.t==='tool'?'инструмент: '+r.tools.length+' ед.':r.lines.length+' поз. · '+tg(reqSum(r))}</span><span>${r.st===6?stTag(r):'к '+r.need+(r.mgr?' · '+r.mgr:'')}</span></div>`).join('')||'<span class="small muted">пусто</span>'}</div>`}).join('');
 return head('Канбан заявок','Все заявки 16 объектов — в одной доске вместо общего чата. Синяя полоса — материалы, фиолетовая — инструмент, красная — просрочка по регламенту. 🔒 — заявка в работе, объект её уже не меняет.')+
 said('Заявки присылаются в чат — бардак: 16 начальников участков, что-то забыл — докидывает, кто-то не увидел, не дособрали.','Заявка одна, с позициями списком. Дописать можно только в неё же и только пока её не взяли в работу.')+
 hint('менеджер открывает новую заявку → «Взять в работу» (объект больше не правит) → выписывает реализацию в 1С, PDF накладной прикрепляется сам → склад собирает по ячейкам → водитель отгружает → начальник участка принимает построчно.')+
 `<div class="kan">${cols}</div>`;
};

function cardActions(r){
 if(r.st===0)return `<button class="bt b" onclick="take('${r.id}')">Взять в работу — заблокировать правки</button>`;
 if(r.st===1)return r.t==='tool'?`<button class="bt b" onclick="toolIssue('${r.id}')">Выдать инструмент под отчёт</button>`:`<button class="bt b" onclick="inv1c('${r.id}')">Выписать реализацию в 1С</button>`;
 if(r.st===2)return `<button class="bt b" onclick="toPick('${r.id}')">Передать на сборку: Бекзат</button><button class="bt" onclick="showInv('${r.id}')">Накладная PDF</button>`;
 if(r.st===3)return `<button class="bt b" onclick="picked('${r.id}')">Отметить «собрано»</button><button class="bt" onclick="showInv('${r.id}')">Накладная PDF</button>`;
 if(r.st===4)return `<button class="bt b" onclick="ship('${r.id}')">Отгружено — водитель Нурбол</button><button class="bt" onclick="showInv('${r.id}')">Накладная PDF</button>`;
 if(r.st===5)return `<button class="bt" onclick="showInv('${r.id}')">Накладная PDF</button><span class="small muted">ждём приёмку начальником участка на объекте</span>`;
 return `<button class="bt" onclick="${r.inv?`showInv('${r.id}')`:"toast('По инструменту накладной нет — выдача под отчёт с подписью.')"}">${r.inv?'Накладная PDF':'Акт выдачи'}</button>`;
}
SC.card=()=>{
 const r=reqById(SELR)||REQ[0];const o=OBJ[r.o];
 const own=role==='Начальник участка';
 const path=STAGES.map((s,k)=>`<div class="${k<r.st?'dn':k===r.st?(r.st===6&&r.acc&&r.acc.some(x=>!x)?'er':'nw'):''}"><b>${s}</b>${k===0?r.cr:k===1&&r.mgr?r.mgr:k===2&&r.inv?r.inv:k===3&&r.pk?r.pk:k===5&&r.dr?r.dr:''}</div>`).join('');
 const lines=r.t==='tool'?tbl(['Инструмент','Статус'],r.tools.map(t=>`<tr><td>${esc(t)}</td><td>${r.st===6?tag('выдан под отчёт','vi'):tag('запрошен')}</td></tr>`)):
  tbl(['Позиция','Ячейка','>Кол-во','>Цена (себ. + 5 %)','>Сумма','Приёмка'],r.lines.map((l,k)=>{const it=ITEMS[l[0]];const a=r.acc?(r.acc[k]?tag('принято','ok'):tag('расхождение','bad')+`<div class="small" style="color:var(--bad)">${esc((r.why||[])[k]||'')}</div>`):'<span class="muted small">—</span>';return `<tr><td>${esc(it.n)}<div class="small muted mono">${it.art}</div></td><td class="mono">${it.cell}</td><td class="r">${fmt(l[1])} ${it.u}</td><td class="r">${fmt(icp(it))}</td><td class="r">${fmt(icp(it)*l[1])}</td><td>${a}</td></tr>`}))+`<div class="rt" style="margin-top:6px"><b class="num">Итого ${tg(reqSum(r))}</b></div>`;
 const pick=REQ.filter(x=>x.o===r.o).map(x=>`<option value="${x.id}" ${x.id===r.id?'selected':''}>${x.id} · ${STAGES[x.st]}</option>`).join('');
 return head(`Заявка ${r.id}`,`${esc(o.n)} · начальник участка ${esc(o.ch)} · нужно к ${r.need}`)+
 `<div class="btns" style="margin:0 0 10px">${typeTag(r)} ${stTag(r)} ${r.st>=1&&r.st<6?tag('🔒 правки объекта закрыты','br'):r.st===0?tag('объект ещё может править','ok'):''} <select class="bt s" onchange="SELR=this.value;build()" aria-label="Другая заявка">${REQ.map(x=>`<option value="${x.id}" ${x.id===r.id?'selected':''}>${x.id} · ${esc(OBJ[x.o].n.split(' · ')[0])}</option>`).join('')}</select></div>`+
 `<div class="path">${path}</div>`+
 `<div class="g21"><div class="box"><h3>${r.t==='tool'?'Инструмент':'Позиции'} <small>${r.t==='tool'?'выдаётся под отчёт на объект':r.lines.length+' строк'}</small></h3>${lines}${own?'':`<div class="btns">${cardActions(r)}</div>`}</div>
 <div class="box"><h3>История <small>кто и когда</small></h3>${r.hist.map(h=>`<div style="padding:5px 0;border-bottom:1px solid var(--line);font-size:12.5px"><span class="mono muted">${esc(h[0])}</span> · <b>${esc(h[1])}</b><div>${esc(h[2])}</div></div>`).join('')}
 ${r.inv?`<div class="pc" style="margin-top:10px" onclick="showInv('${r.id}')"><b>📄 ${r.inv}.pdf</b><span>реализация из 1С · видят склад, водитель, начальник участка</span></div>`:''}</div></div>`;
};

let SELO=0;
SC.objs=()=>{
 const o=OBJ[SELO];const rs=REQ.filter(r=>r.o===o.i);const ts=TOOLS.filter(t=>t.o===o.i&&t.st!=='возвращён');
 return head('16 объектов','У каждого объекта — свой начальник участка, свои заявки, своё потребление и свой инструмент. В конце года видно, что объект взял и что вернул.')+
 `<div class="g12"><div class="box"><h3>Объекты <small>сезон 2026</small></h3>${tbl(['Объект','>₸ за сезон'],OBJ.map(x=>`<tr class="${x.i===SELO?'sel':''}" onclick="SELO=${x.i};build()"><td>${esc(x.n)}<div class="small muted">${esc(x.ch)} · ${x.code}</div></td><td class="r">${mln(CONS[x.i])}</td></tr>`))}</div>
 <div><div class="box"><h3>${esc(o.n)} <small>${o.code}</small></h3><div class="kv"><span>Начальник участка</span><b>${esc(o.ch)}</b><span>Готовность работ</span><div>${bar(o.ready,'br')}<span class="small">${o.ready}%</span></div><span>Потреблено с начала сезона</span><b class="num">${tg(CONS[o.i])}</b><span>Расхождений при приёмке</span><b class="num">${DISC[o.i]}</b><span>Инструмент на объекте</span><b class="num">${ts.length} ед. · ${tg(ts.reduce((s,t)=>s+t.cost,0))}</b></div></div>
 <div class="box"><h3>Заявки объекта</h3>${rs.length?tbl(['Заявка','Тип','Статус','>Сумма'],rs.map(r=>`<tr onclick="SELR='${r.id}';go('card')"><td class="mono">${r.id}</td><td>${typeTag(r)}</td><td>${stTag(r)}</td><td class="r">${r.t==='tool'?'—':fmt(reqSum(r))}</td></tr>`)):'<span class="muted small">в демо заявок по этому объекту нет — в системе будет вся история</span>'}</div>
 <div class="box"><h3>Инструмент под отчётом</h3>${ts.length?tbl(['Инв. №','Инструмент','Выдан','Статус'],ts.map(t=>`<tr onclick="go('tools')"><td class="mono">${t.inv}</td><td>${esc(t.n)}</td><td>${t.iss}</td><td>${toolTag(t)}</td></tr>`)):'<span class="muted small">инструмента под отчётом нет</span>'}</div></div></div>`;
};

const toolTag=t=>t.st==='на объекте'?tag(t.st,'pt'):t.st==='возвращён'?tag(t.st,'ok'):t.st==='просрочен возврат'?tag(t.st,'wr'):tag(t.st,'bad');
let TFILT='все';
SC.tools=()=>{
 const sts=['все','на объекте','просрочен возврат','утерян — удержание','возвращён'];
 const list=TOOLS.filter(t=>TFILT==='все'||t.st===TFILT);
 return head('Инструмент под отчёт','Инструмент — отдельной заявкой, не вместе с трубами. Каждая единица с инвентарным номером числится за объектом и начальником участка, пока её не вернули на склад.')+
 said('Инструмент у нас выдаётся под отчёт — лопаты, шуруповёрты, станции. В 1С отписали, а обратно он не возвращается, и просто вешают на начальника участка.','Выдача и возврат — по скану инвентарного номера. Не вернул в срок — напоминание; утерян — удержание по правилам.')+
 strip([['На объектах',TOOLS.filter(t=>t.st==='на объекте').length+' ед.',tg(TOOLS.filter(t=>t.st==='на объекте').reduce((s,t)=>s+t.cost,0))],['Просрочен возврат',TOOLS.filter(t=>t.st==='просрочен возврат').length,'напоминание ушло','wr'],['Утеряно за сезон',TOOLS.filter(t=>t.st.startsWith('утерян')).length,'удержание оформлено','bd'],['Возвращено',TOOLS.filter(t=>t.st==='возвращён').length,'']])+
 `<div class="chips">${sts.map(s=>`<span class="chip ${s===TFILT?'on':''}" onclick="TFILT='${s}';build()">${s}</span>`).join('')}</div>
 <div class="box">${tbl(['Инв. №','Инструмент','>Стоимость','Объект · за кем','Выдан','Статус',''],list.map(t=>{const k=TOOLS.indexOf(t);return `<tr><td class="mono">${t.inv}</td><td>${esc(t.n)}</td><td class="r">${fmt(t.cost)}</td><td>${esc(OBJ[t.o].n.split(' · ')[0])}<div class="small muted">${esc(OBJ[t.o].ch)}</div></td><td>${t.iss}</td><td>${toolTag(t)}</td><td>${t.st==='возвращён'||t.st.startsWith('утерян')?'':`<button class="bt s" onclick="toolRet(${k})">Вернуть</button> <button class="bt s d" onclick="toolLost(${k})">Утерян</button>`}</td></tr>`}))}</div>
 <div class="btns"><button class="bt p" onclick="toolYear()">Годовой отчёт по объектам: взял / вернул / утерял</button></div>`;
};
