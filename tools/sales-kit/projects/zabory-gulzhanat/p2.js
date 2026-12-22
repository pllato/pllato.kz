
/* ================= экраны ================= */
const SC={};
let LF='all',CG='3D-сетка',CQ='',OF='act';

/* ---------- 01 Пульт ---------- */
function decRev(){return sum(D.ord.filter(mon),o=>o.sum)}
function byMgr(m){return sum(D.ord.filter(o=>mon(o)&&o.mgr===m),o=>o.sum)}
SC.dash=()=>{
 const rev=decRev(),mar=sum(D.ord.filter(mon),o=>o.sum-cost(o)-(o.dlv?o.dlv.cost*0.6:0));
 const newL=D.leads.filter(l=>l.st===0),dbt=sum(D.ord.filter(o=>o.ship),debt),overdue=D.ord.filter(o=>debt(o)>0&&o.ship&&days(addD(CLI(o.cl).term||0,o.ship))<0);
 const esfHot=D.esf.filter(e=>e.st==='Черновик'&&days(e.due)<=5),low=D.P.filter(p=>free(p)<p.min),aiN=D.ai.filter(a=>!a.st);
 const att=[];
 newL.forEach(l=>att.push(['bad',`Заявка ${l.id} без ответа: ${esc(l.nm)} (${esc(l.src)})`,`go('leads')`]));
 esfHot.forEach(e=>att.push([days(e.due)<=2?'bad':'wr',`ЭСФ по ${e.ord} — осталось ${days(e.due)} дн. (до ${dt(e.due)})`,`go('esf')`]));
 overdue.forEach(o=>att.push(['bad',`Просрочен долг ${esc(CLI(o.cl).n)}: ${tg(debt(o))} по ${o.id}`,`go('debt')`]));
 aiN.filter(a=>a.sev===3).forEach(a=>att.push(['bad',`AI: «${esc(a.type)}» у ${esc(a.mgr)} — ${esc(a.cl)}`,`openAI('${a.id}')`]));
 if(low.length)att.push(['wr',`${low.length} позиций ниже минимального остатка — пора заказывать`,`go('stock')`]);
 const pl=D.plan;
 return head('Пульт руководителя',`${pl.m}: продажи, деньги, склад и качество работы менеджеров — одним экраном. Всё кликается.`)+
 kpi([['Продажи за декабрь',mln(rev),pct(rev,pl.rev)+'% плана '+mln(pl.rev)],['Валовая маржа',mln(mar),pct(mar,rev)+'% от продаж','ok'],['Заявок без ответа',newL.length,'среднее время ответа 14 мин',newL.length?'bad':''],['Долги клиентов',mln(dbt),overdue.length+' просрочено',overdue.length?'bad':''],['ЭСФ горят',esfHot.length,'срок 15 дней с отгрузки',esfHot.length?'wr':''],['AI: нарушения',aiN.length,'не разобрано','wr']])+
 `<div class="g64"><div>`+
 blk('Требует внимания',`<div class="alist">${att.map(a=>`<div class="ai2" onclick="${a[2]}"><i class="d ${a[0]}"></i><span>${a[1]}</span><b>›</b></div>`).join('')}</div>`,att.length+' пунктов')+
 blk('План продаж по менеджерам',tbl(['Менеджер','Направление','>План','>Факт','Выполнение'],MG.map(m=>{const f=byMgr(m),p=pl.byM[m];return `<tr class="cl" onclick="go('mkpi')"><td>${esc(m)}</td><td class="muted">${m==='Тимур Абдрахманов'?'опт':'розница, WhatsApp'}</td><td class="r">${tg(p)}</td><td class="r">${tg(f)}</td><td style="width:180px">${bar(pct(f,p),pct(f,p)<50?'r':'g')}<small class="muted">${pct(f,p)}%</small></td></tr>`})))+
 blk('Заказы в работе',tbl(['Заказ','Клиент','Прайс','>Сумма','Статус'],D.ord.filter(o=>o.st<3).map(o=>`<tr class="cl" onclick="openOrd('${o.id}')"><td class="code">${o.id}</td><td>${esc(CLI(o.cl).n)}</td><td class="muted">${o.pl}</td><td class="r">${tg(o.sum)}</td><td>${ostTag(o)}</td></tr>`)))+
 `</div><div>`+
 blk('Деньги сегодня',`<div class="money"><div><small>На счетах и Kaspi</small><b>${tg(8460000)}</b></div><div><small>Ожидаем оплат по счетам</small><b>${tg(sum(D.ord.filter(o=>o.st===1),o=>o.sum))}</b></div><div><small>Заплатить поставщикам до 31.12</small><b class="neg">${tg(2480000+1150000)}</b></div></div>`)+
 blk('Склад: заканчивается',tbl(['Позиция','>Свободно','>Мин.'],low.slice(0,7).map(p=>`<tr class="cl" onclick="openP('${esc(p.c)}')"><td><span class="code">${esc(p.c)}</span><br><small class="muted">${esc(p.n.split(', ')[0])}</small></td><td class="r ${free(p)<=0?'neg':''}">${fmt(free(p))}</td><td class="r muted">${fmt(p.min)}</td></tr>`)),low.length+' поз.')+
 blk('Откуда заявки (декабрь)',D.mkt.map(m=>`<div class="hb"><span>${esc(m.s)}</span>${bar(pct(m.l,70),'g')}<b>${m.l}</b></div>`).join(''))+
 `</div></div>`;
};
SC.anl=()=>{
 const h=D.hist.map(x=>x.slice());const dec=h[h.length-1];
 dec[1]=+(sum(D.ord.filter(o=>mon(o)&&o.pl==='Опт'),o=>o.sum)/1e6).toFixed(1);dec[2]=+(sum(D.ord.filter(o=>mon(o)&&o.pl==='Розница'),o=>o.sum)/1e6).toFixed(1);
 dec[3]=+((sum(D.ord.filter(mon),o=>o.sum-cost(o)))/1e6).toFixed(1);
 const mx=Math.max(...h.map(x=>x[1]+x[2]));
 const G={};D.ord.filter(mon).forEach(o=>o.lines.forEach(([c,q,pr])=>{const p=PR(c);if(!p)return;const g=G[p.g]||(G[p.g]={r:0,c:0});g.r+=q*pr;g.c+=q*p.cost}));
 const sk={};D.ord.forEach(o=>o.lines.forEach(([c,q,pr])=>{sk[c]=(sk[c]||0)+q*pr}));const top=Object.entries(sk).sort((a,b)=>b[1]-a[1]);const tot=sum(top,x=>x[1]);let acc=0;
 const avgR=sum(D.ord.filter(o=>o.pl==='Розница'),o=>o.sum)/D.ord.filter(o=>o.pl==='Розница').length,avgO=sum(D.ord.filter(o=>o.pl==='Опт'),o=>o.sum)/D.ord.filter(o=>o.pl==='Опт').length;
 return head('Аналитика продаж','Опт и розница по месяцам, маржа по группам товаров, средний чек, ABC-анализ: что приносит деньги, а что лежит на складе.')+
 kpi([['Средний чек розница',tg(avgR)],['Средний чек опт',tg(avgO)],['Доля опта в декабре',pct(dec[1],dec[1]+dec[2])+'%'],['Конверсия заявка → оплата',pct(sum(D.mkt,m=>m.dl),sum(D.mkt,m=>m.l))+'%','за 30 дней','ok']])+
 `<div class="grid2">`+blk('Продажи по месяцам, млн ₸',`<div class="cols">${h.map(x=>`<div><em>${(x[1]+x[2]).toFixed(1)}</em><i style="height:${pct(x[2],mx)}%" class="y"></i><i style="height:${pct(x[1],mx)}%"></i></div>`).join('')}</div><div class="cl2">${h.map(x=>`<span>${x[0]}</span>`).join('')}</div><p class="small muted" style="margin-top:6px"><i class="d k"></i>опт <i class="d y" style="margin-left:10px"></i>розница · декабрь — по текущим заказам</p>`,'2026')+
 blk('Маржа по группам товаров, декабрь',tbl(['Группа','>Продажи','>Маржа','%'],Object.entries(G).sort((a,b)=>b[1].r-a[1].r).map(([g,v])=>`<tr class="cl" onclick="CG='${esc(g)}';go('cat')"><td>${esc(g)}</td><td class="r">${tg(v.r)}</td><td class="r">${tg(v.r-v.c)}</td><td style="width:120px">${bar(pct(v.r-v.c,v.r)*2.5,'g')}<small class="muted">${pct(v.r-v.c,v.r)}%</small></td></tr>`)))+`</div>`+
 blk('ABC-анализ товаров (по выручке)',tbl(['Код','Товар','>Выручка','>Доля','Класс'],top.slice(0,14).map(([c,v])=>{acc+=v;const k=pct(acc,tot)<=80?'A':pct(acc,tot)<=95?'B':'C';const p=PR(c);return `<tr class="cl" onclick="openP('${esc(c)}')"><td class="code">${esc(c)}</td><td>${esc(p?p.n:c)}</td><td class="r">${tg(v)}</td><td class="r">${pct(v,tot)}%</td><td><b class="abc ${k}">${k}</b></td></tr>`})),'A — 80% выручки')+
 hint('цифры считаются из заказов, оплат и склада — никто не сводит таблицы вручную. Отчёт можно выгрузить в Excel или открыть на телефоне.');
};

/* ---------- 02 Продажи ---------- */
SC.leads=()=>{
 const L=D.leads.filter(l=>LF==='all'?l.st<6:LF==='new'?l.st===0:LF==='lost'?l.st===6:l.src===LF);
 const flt=[['all','В работе'],['new','Без ответа'],['WhatsApp','WhatsApp'],['Instagram','Instagram'],['Meta-форма','Meta-формы'],['Звонок','Звонки'],['lost','Отказы']];
 return head('Входящие заявки','WhatsApp, Instagram, Meta-формы, звонки и 2ГИС падают в одну ленту. Видно, кто ответил и через сколько минут, у кого заявка зависла.')+
 kpi([['Заявок сегодня',D.leads.filter(l=>l.d.startsWith('2026-12-22')).length],['Без ответа',D.leads.filter(l=>l.st===0).length,'ответить до 15 мин','bad'],['Среднее время ответа','14 мин','цель — 10 мин'],['Отказов за неделю',D.leads.filter(l=>l.st===6).length,'причины ниже']])+
 `<div class="seg">${flt.map(f=>`<button class="${LF===f[0]?'on':''}" onclick="LF='${f[0]}';build()">${f[1]}</button>`).join('')}</div>`+
 tbl(['№','Когда','Клиент','Канал','Сообщение','Менеджер','>Сумма','Этап',''],L.map(l=>`<tr class="${l.st===0?'hl':''}"><td class="code">${l.id}</td><td class="num small">${l.d.slice(8,10)}.12 ${l.d.slice(11)}</td><td><b>${esc(l.nm)}</b><br><small class="muted">${esc(l.ph)}</small></td><td>${srcIc(l.src)}</td><td class="small" style="max-width:320px">${esc(l.msg)}${l.why?`<br><span class="neg">Отказ: ${esc(l.why)}</span>`:''}</td><td class="small">${esc(l.mgr)}</td><td class="r">${l.est?tg(l.est):'—'}</td><td>${l.st===0?dot('bad','новая'):dot(l.st===6?'mu':l.st>=4?'ok':'bl',FUN[l.st])}<br><small class="muted">${l.ans?'ответ за '+l.ans+' мин':''}</small></td><td class="nw">${l.st===0?`<button class="bt s y" onclick="takeLead('${l.id}')">Взять</button>`:''} <button class="bt s" onclick="D.sc.lead='${l.id}';go('chat')">Чат</button> <button class="bt s" onclick="leadCalc('${l.id}')">Расчёт</button></td></tr>`))+
 hint('у каждого менеджера свои заявки, руководитель видит все. Если на заявку не ответили 15 минут — она подсвечивается и приходит уведомление Гульжанат. Отказ закрывается только с причиной — потом видно, почему теряем клиентов.');
};
function srcIc(s){const m={WhatsApp:'wa',Instagram:'ig','Meta-форма':'mf','Звонок':'ph','2ГИС':'gs','Сарафан':'sf','Сайт':'st'};return `<span class="src ${m[s]||''}"><i></i>${esc(s)}</span>`}
function takeLead(id){const l=D.leads.find(x=>x.id===id);l.st=1;l.ans=Math.max(1,l.ans||4);if(role.startsWith('Менеджер'))l.mgr=ROLES[role].n.split(', ')[0];save();D.sc.lead=id;go('chat');toast(`Заявка ${id} взята в работу — время ответа зафиксировано.`)}
function leadCalc(id){const l=D.leads.find(x=>x.id===id);D.sc.lead=id;const C=D.calc;C.cl=l.nm;C.lead=id;C.pl=/ТОО|ИП/.test(l.nm)?'Опт':'Розница';const m=l.msg.match(/(\d+)\s*(м|метр)/);if(m)C.len=+m[1];if(/2[,.]0/.test(l.msg))C.h=2.03;else if(/1[,.]7/.test(l.msg))C.h=1.73;else if(/1[,.]5/.test(l.msg))C.h=1.53;if(/графит/i.test(l.msg))C.col='7016';if(/зел/i.test(l.msg))C.col='6005';C.gate=/ворот/i.test(l.msg)?1:0;if(/откатн/i.test(l.msg))C.gtype='ВО-400-203';if(/Каскелен/.test(l.msg))C.zone='Каскелен';if(l.st<1){l.st=1;l.ans=l.ans||5}save();go('calc')}

const TPL=[['Приветствие','Здравствуйте! Меня зовут {m}, компания «Қорған Металл». Подскажите длину забора, высоту и цвет — сразу посчитаю.'],['Расчёт готов','Расчёт во вложении. Цены по прайсу на сегодня, бронирую товар на 3 дня. Оплата Kaspi или счёт на ТОО.'],['Наличие','Есть в наличии на базе в Боралдае, отгрузим сегодня или доставим завтра.'],['Реквизиты для счёта','Пришлите, пожалуйста, БИН и название ТОО — выставлю счёт за 1 минуту.']];
SC.chat=()=>{
 const ids=Object.keys(D.chat);const id=D.sc.lead&&D.chat[D.sc.lead]?D.sc.lead:ids[0];const l=D.leads.find(x=>x.id===id);const M=D.chat[id]||[];
 const me=role.startsWith('Менеджер')?ROLES[role].n.split(', ')[0]:l.mgr;
 const sug=/забор|3D|панел/i.test(l.msg)?'Предложить расчёт: длина, высота 1,73, зелёный RAL 6005 — открыть калькулятор с этими данными.':/штакет/i.test(l.msg)?'Есть: евроштакетник П-образный RAL 8017 — 4 цвета в наличии. Спросить про шаг установки (шахматка?).':/профнаст/i.test(l.msg)?'Вишни нет до 24.12 — предложить коричневый RAL 8017 или бронь из поставки ПР-119.':'Уточнить размеры и цвет, затем расчёт.';
 return head('WhatsApp и Instagram','Все переписки с клиентами — в CRM, а не в личных телефонах. Менеджер ушёл — история осталась у компании. AI подсказывает ответ и проверяет цены.')+
 `<div class="chatw"><div class="clist">${ids.map(k=>{const x=D.leads.find(y=>y.id===k);const last=D.chat[k][D.chat[k].length-1];return `<div class="ci ${k===id?'on':''}" onclick="D.sc.lead='${k}';build()">${srcIc(x.src)}<b>${esc(x.nm)}</b><small>${esc(last[2].slice(0,58))}…</small><em>${last[1]}</em></div>`}).join('')}</div>
 <div class="cwin"><div class="chd"><div><b>${esc(l.nm)}</b><small>${esc(l.ph)} · ${esc(l.src)} · менеджер ${esc(l.mgr)}</small></div><div class="acts" style="margin:0"><button class="bt s" onclick="leadCalc('${id}')">Калькулятор</button>${l.cl?'':`<button class="bt s" onclick="leadToClient('${id}')">В клиенты</button>`}</div></div>
 <div class="msgs" id="msgs">${M.map(m=>`<div class="msg ${m[0]}"><p>${esc(m[2])}</p><small>${m[1]}${m[0]==='m'?' · ✓✓':''}</small></div>`).join('')}</div>
 <div class="aisug"><b>AI-подсказка</b>${esc(sug)}</div>
 <div class="tpls">${TPL.map((t,i)=>`<button class="bt s" onclick="sendTpl('${id}',${i})">${t[0]}</button>`).join('')}</div>
 <div class="cin"><input id="cmsg" placeholder="Сообщение клиенту…" onkeydown="if(event.key==='Enter')sendMsg('${id}')"><button class="bt y" onclick="sendMsg('${id}')">Отправить</button></div></div></div>`+
 hint('сообщения идут через официальный WhatsApp Business API (≈5 000 ₸/мес) и Instagram Direct. Шаблоны ответов, расчёт и счёт отправляются из чата одной кнопкой. AI читает переписку и ловит ошибки: не та цена, не тот размер, грубость.');
};
function nowT(){const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}
function sendTpl(id,i){const l=D.leads.find(x=>x.id===id);const t=TPL[i][1].replace('{m}',l.mgr.split(' ')[0]);D.chat[id].push(['m',nowT(),t]);if(l.st===0){l.st=1;l.ans=3}save();build();toast('Отправлено в '+esc(l.src)+'.')}
function sendMsg(id){const v=(document.getElementById('cmsg')||{}).value;if(!v){toast('Напишите текст сообщения.');return}const l=D.leads.find(x=>x.id===id);D.chat[id].push(['m',nowT(),v]);if(/7\s?600/.test(v)&&!/ТОО|ИП/.test(l.nm))toast('<b>AI:</b> 7 600 ₸ — это опт-цена, клиент розничный. Розница — 8 840 ₸.');else toast('Отправлено.');save();build()}
function leadToClient(id){const l=D.leads.find(x=>x.id===id);const ex=D.cl.find(c=>c.n===l.nm);if(ex){l.cl=ex.id;save();openCl(ex.id);return}const c={id:'К-'+String(D.seq.c++).padStart(2,'0'),n:l.nm,t:/ТОО|ИП/.test(l.nm)?'Опт':'Розница',ph:l.ph,city:'—',mgr:l.mgr,bin:'',lim:0,term:0,src:l.src,since:ISO(TODAY),note:l.msg};D.cl.push(c);l.cl=c.id;save();build();toast(`Клиент ${esc(c.n)} создан, переписка привязана к карточке.`)}

/* калькулятор */
const ZONES={'Самовывоз (Боралдай)':0,'Алматы':8000,'Каскелен':12000,'Талгар':12000,'Есик':12000,'Узынагаш':15000,'Конаев':22000,'Шелек':30000};
function calcLines(){const C=D.calc;const n=Math.ceil(C.len/2.5),posts=n+1;const L=[[c3d(C.h,C.w,C.col),n,'панели: '+C.len+' м ÷ 2,5'],[cpost(POSTL[C.h],C.col),posts,'панелей + 1'],['КР-ХОМ-'+C.col,posts*CLAMPS[C.h],CLAMPS[C.h]+' хомута на столб']];
 if(C.bet)L.push(['СМ-ПБ300',Math.ceil(posts*0.5),'бетонирование: ½ мешка на столб']);
 if(C.gate)L.push([C.gtype,1,'ворота']);
 if(C.wick)L.push(['КЛ-100-'+(C.h>=2.03?'203':C.h>=1.73?'173':'153'),1,'калитка под высоту забора']);
 return L.map(([c,q,why])=>{const p=PR(c);return {c,q,why,p,pr:p?(C.pl==='Опт'?p.op:p.ro):0}})}
SC.calc=()=>{
 const C=D.calc,L=calcLines(),mat=sum(L,x=>x.q*x.pr),dl=C.dlv?ZONES[C.zone]||0:0,tot=mat+dl,cs=sum(L,x=>x.q*(x.p?x.p.cost:0));
 const short=L.filter(x=>x.p&&free(x.p)<x.q);
 const opt=(a,v,f)=>a.map(x=>`<option value="${x[0]}" ${String(v)===String(x[0])?'selected':''}>${x[1]}</option>`).join('');
 return head('Калькулятор забора','Менеджер вводит длину, высоту и цвет — система сама считает панели, столбы, хомуты, смесь, ворота и доставку по нужному прайсу и сразу проверяет остаток на складе.')+
 `<div class="g64"><div>`+blk('Параметры',`<div class="fm">
  <label>Клиент<input value="${esc(C.cl)}" onchange="D.calc.cl=this.value;save()"></label>
  <label>Прайс<select onchange="D.calc.pl=this.value;save();build()">${opt([['Розница','Розница'],['Опт','Опт']],C.pl)}</select></label>
  <label>Длина забора, м<input type="number" min="1" value="${C.len}" onchange="D.calc.len=Math.max(1,+this.value||1);save();build()"></label>
  <label>Высота панели<select onchange="D.calc.h=+this.value;save();build()">${opt(HS.map(h=>[h,String(h).replace('.',',')+' м']),C.h)}</select></label>
  <label>Пруток<select onchange="D.calc.w=+this.value;save();build()">${opt([[4,'Ø4 мм — стандарт'],[5,'Ø5 мм — усиленная']],C.w)}</select></label>
  <label>Цвет<select onchange="D.calc.col=this.value;save();build()">${opt([['6005','зелёный RAL 6005'],['7016','графит RAL 7016'],['ZN','оцинковка']],C.col)}</select></label>
  <label>Ворота<select onchange="D.calc.gate=this.value?1:0;if(this.value)D.calc.gtype=this.value;save();build()"><option value="">без ворот</option>${opt(D.P.filter(p=>p.g==='Ворота и калитки'&&p.c[0]==='В').map(p=>[p.c,p.n.split(', ')[0]+' '+p.c.slice(3)]),C.gate?C.gtype:'')}</select></label>
  <label>Калитка<select onchange="D.calc.wick=+this.value;save();build()">${opt([[0,'нет'],[1,'да, под высоту']],C.wick)}</select></label>
  <label>Бетонирование столбов<select onchange="D.calc.bet=+this.value;save();build()">${opt([[1,'да, пескобетон'],[0,'нет, забивные']],C.bet)}</select></label>
  <label>Доставка<select onchange="D.calc.zone=this.value;D.calc.dlv=1;save();build()">${opt(Object.keys(ZONES).map(z=>[z,z+(ZONES[z]?' — '+fmt(ZONES[z])+' ₸':'')]),C.zone)}</select></label></div>`)+
 blk('Расчёт',tbl(['Код','Позиция','Как посчитано','>Кол-во','>Цена','>Сумма','Склад'],L.map(x=>`<tr class="${x.p&&free(x.p)<x.q?'bad':''}"><td class="code">${esc(x.c)}</td><td>${esc(x.p?x.p.n:x.c)}</td><td class="small muted">${esc(x.why)}</td><td class="r">${fmt(x.q)} ${x.p?x.p.u:''}</td><td class="r">${fmt(x.pr)}</td><td class="r">${fmt(x.q*x.pr)}</td><td>${x.p?(free(x.p)>=x.q?dot('ok','есть '+fmt(free(x.p))):dot('bad','свободно '+fmt(Math.max(0,free(x.p))))):''}</td></tr>`).concat(dl?[`<tr><td class="code">ДОСТ</td><td>Доставка: ${esc(C.zone)}</td><td class="small muted">Газель 3 т</td><td class="r">1</td><td class="r">${fmt(dl)}</td><td class="r">${fmt(dl)}</td><td></td></tr>`]:[]).concat([`<tr class="tot"><td></td><td colspan="4">Итого по прайсу «${C.pl}»</td><td class="r">${fmt(tot)}</td><td></td></tr>`])))+
 `</div><div>`+blk('Итог для клиента',`<div class="sum1"><small>${esc(C.cl)} · ${C.len} м · ${String(C.h).replace('.',',')} м · ${COLS[C.col]}</small><b>${tg(tot)}</b><span>материалы ${tg(mat)}${dl?' + доставка '+tg(dl):''}</span></div>
  ${short.length?`<div class="warnb"><b>Не хватает на складе:</b> ${short.map(x=>esc(x.c)+' — нужно '+x.q+', свободно '+Math.max(0,free(x.p))).join('; ')}. Ближайший приход — ПР-119, 24.12.</div>`:`<div class="okb">Всё есть на складе — можно бронировать.</div>`}
  ${role==='Руководитель'||role==='Менеджер опта'?`<div class="note small">Маржа расчёта (видит только руководитель и опт): <b>${tg(mat-cs)}</b> · ${pct(mat-cs,mat)}%</div>`:''}
  <div class="acts col"><button class="bt y" onclick="calcSend()">Отправить расчёт в WhatsApp</button><button class="bt k" onclick="calcOrder()">Забронировать и создать заказ</button><button class="bt" onclick="calcOrder(1)">Счёт в 1 клик</button></div>`)+
 blk('С этим обычно берут',`<div class="ups">${[['КП-6060-'+(C.col==='ZN'?'6005':C.col==='7016'?'7016':'6005'),'колпаки на столбы ворот'],['СМ-М400','цемент для ворот'],['КР-САМ-100','саморезы']].map(([c,w])=>{const p=PR(c);return p?`<div><b>${esc(p.n.split(', ')[0])}</b><small>${esc(w)} · ${fmt(C.pl==='Опт'?p.op:p.ro)} ₸</small></div>`:''}).join('')}</div>`)+
 hint('цены берутся из прайса по типу клиента: розница или опт — менеджер не может случайно дать оптовую цену частнику. Длину и высоту AI сверяет с перепиской: если клиент писал «30 метров», а в расчёте 50 — предупреждение до отправки счёта.')+`</div></div>`;
};
function calcSend(){const id=D.calc.lead;const L=calcLines();const tot=sum(L,x=>x.q*x.pr)+(D.calc.dlv?ZONES[D.calc.zone]||0:0);
 if(id&&D.chat[id]===undefined)D.chat[id]=[];if(id){D.chat[id].push(['m',nowT(),`Расчёт: ${D.calc.len} м забора 3D ${String(D.calc.h).replace('.',',')} м, ${COLS[D.calc.col]}. ${L.map(x=>x.p.n.split(', ')[0]+' — '+x.q+' '+x.p.u).join('; ')}. Итого ${fmt(tot)} ₸ с доставкой. Бронирую на 3 дня?`]);const l=D.leads.find(x=>x.id===id);if(l&&l.st<2)l.st=2;if(l)l.est=tot}
 save();toast('Расчёт на '+tg(tot)+' отправлен клиенту в WhatsApp, заявка перешла в «КП отправлено».')}
function calcOrder(inv){const C=D.calc;const L=calcLines();
 let cl=D.cl.find(c=>c.n===C.cl);if(!cl){cl={id:'К-'+String(D.seq.c++).padStart(2,'0'),n:C.cl,t:C.pl,ph:'—',city:C.zone,mgr:role.startsWith('Менеджер')?ROLES[role].n.split(', ')[0]:'Айдана Сейтова',bin:'',lim:0,term:0,src:'WhatsApp',since:ISO(TODAY),note:'Создан из калькулятора'};D.cl.push(cl)}
 const o={id:'З-'+(D.seq.o++),cl:cl.id,mgr:cl.mgr,pl:C.pl,d:ISO(TODAY),st:0,lines:L.map(x=>[x.c,x.q,x.pr]),dlv:C.dlv&&ZONES[C.zone]?{addr:C.zone,date:addD(2),cost:ZONES[C.zone]}:null,paid:0,src:'Калькулятор'};
 o.sum=sum(o.lines,l=>l[1]*l[2])+(o.dlv?o.dlv.cost:0);o.lines.forEach(([c,q])=>{const p=PR(c);if(p)p.res+=q});D.ord.unshift(o);D.sc.ord=o.id;D.sc.cl=cl.id;
 const l=D.leads.find(x=>x.id===C.lead);if(l){l.st=Math.max(l.st,3);l.cl=cl.id}
 if(inv)invoice(o.id,1);save();go('orders');openOrd(o.id);toast(`Заказ ${o.id} создан, товар забронирован на 3 дня${inv?', счёт выставлен и отправлен клиенту':''}.`)}

/* воронка */
SC.deals=()=>{const st=[0,1,2,3,4,5];
 return head('Воронка сделок','Каждая заявка движется по этапам: новая → расчёт → КП → счёт → оплата → отгрузка. Видно, где застревают деньги.')+
 kpi(st.map(i=>[FUN[i],D.leads.filter(l=>l.st===i).length,tg(sum(D.leads.filter(l=>l.st===i),l=>l.est))]))+
 `<div class="kan" style="--n:6">${st.map(i=>`<div class="kc"><h4>${FUN[i]}<span>${D.leads.filter(l=>l.st===i).length}</span></h4>${D.leads.filter(l=>l.st===i).map(l=>`<div class="ki" onclick="D.sc.lead='${l.id}';go('chat')"><b>${esc(l.nm)}</b><small>${esc(l.src)} · ${esc(l.mgr.split(' ')[0])}</small><small>${l.est?tg(l.est):'сумма не известна'}</small>${i<5?`<button class="bt s" onclick="event.stopPropagation();moveLead('${l.id}')">→ ${FUN[i+1]}</button>`:''}</div>`).join('')||'<div class="ki muted">—</div>'}</div>`).join('')}</div>`+
 blk('Причины отказов',tbl(['Заявка','Клиент','Менеджер','Причина'],D.leads.filter(l=>l.st===6).map(l=>`<tr><td class="code">${l.id}</td><td>${esc(l.nm)}</td><td>${esc(l.mgr)}</td><td class="neg">${esc(l.why||'—')}</td></tr>`)))+
 hint('перетаскивание этапов вручную не нужно: выставили счёт — сделка сама на «Счёт», пришла оплата Kaspi — на «Оплата», отгрузили — на «Отгрузка».');
};
function moveLead(id){const l=D.leads.find(x=>x.id===id);if(l.st<5)l.st++;save();build();toast(`${esc(l.nm)} → «${FUN[l.st]}».`)}

/* клиент */
SC.client=()=>{const c=CLI(D.sc.cl)||D.cl[0];const O=D.ord.filter(o=>o.cl===c.id);const db=sum(O,debt);const chatL=D.leads.find(l=>l.cl===c.id||l.nm===c.n);
 return head(esc(c.n),`${c.t} · ${esc(c.city)} · клиент с ${dt(c.since)} · менеджер ${esc(c.mgr)}`)+
 `<div class="seg">${D.cl.map(x=>`<button class="${x.id===c.id?'on':''}" onclick="D.sc.cl='${x.id}';build()">${esc(x.n.replace(/ТОО |ИП /,'').replace(/[«»]/g,'').slice(0,18))}</button>`).join('')}</div>`+
 kpi([['Куплено всего',tg(sum(O,o=>o.sum)),O.length+' заказов'],['Долг',tg(db),c.term?'отсрочка '+c.term+' дн.':'предоплата',db?'bad':'ok'],['Кредитный лимит',c.lim?tg(c.lim):'—',c.lim?'свободно '+tg(Math.max(0,c.lim-db)):''],['Прайс',c.t==='Опт'?'Опт':'Розница',c.bin?'БИН '+c.bin:'физлицо']])+
 `<div class="grid2">`+blk('Заказы',tbl(['Заказ','Дата','>Сумма','>Долг','Статус'],O.map(o=>`<tr class="cl" onclick="openOrd('${o.id}')"><td class="code">${o.id}</td><td class="num">${dt(o.d)}</td><td class="r">${tg(o.sum)}</td><td class="r ${debt(o)?'neg':''}">${debt(o)?tg(debt(o)):'—'}</td><td>${ostTag(o)}</td></tr>`)))+
 blk('Карточка',`<dl class="dl2"><dt>Телефон / WhatsApp</dt><dd>${esc(c.ph)}</dd><dt>Источник</dt><dd>${esc(c.src)}</dd><dt>Заметка</dt><dd>${esc(c.note)}</dd><dt>Документы</dt><dd>${D.docs.filter(d=>d.cl===c.id).length} шт. — счета, накладные, АВР</dd><dt>Переписка</dt><dd>${chatL&&D.chat[chatL.id]?`<a class="lk" onclick="D.sc.lead='${chatL.id}';go('chat')">${D.chat[chatL.id].length} сообщений в WhatsApp</a>`:'звонки, записи в разделе AI'}</dd></dl><div class="acts"><button class="bt y" onclick="D.calc.cl='${esc(c.n)}';D.calc.pl='${c.t}';save();go('calc')">Новый расчёт</button>${c.t==='Опт'?`<button class="bt" onclick="D.sc.cl='${c.id}';go('sverka')">Акт сверки</button>`:''}</div>`)+`</div>`+
 hint('вся история клиента в одном месте: заказы, оплаты, долги, документы, переписка и звонки. Повторный клиент звонит — менеджер сразу видит, что он брал в прошлый раз и по какой цене.');
};

/* заказы */
SC.orders=()=>{const O=D.ord.filter(o=>OF==='all'?1:OF==='act'?o.st<3:OF==='debt'?debt(o)>0:o.st>=3);
 return head('Заказы и бронь','Заказ бронирует товар на складе на 3 дня. Счёт, оплата, накладная, доставка и ЭСФ — кнопками из заказа, без перепечатывания в Excel.')+
 kpi([['В брони',D.ord.filter(o=>o.st===0).length,tg(sum(D.ord.filter(o=>o.st===0),o=>o.sum))],['Ждут оплату',D.ord.filter(o=>o.st===1).length,tg(sum(D.ord.filter(o=>o.st===1),o=>o.sum)),'wr'],['Оплачены, к отгрузке',D.ord.filter(o=>o.st===2).length,'','ok'],['Отгружены с долгом',D.ord.filter(o=>o.st===3&&debt(o)).length,tg(sum(D.ord.filter(o=>o.st===3),debt)),'bad']])+
 `<div class="seg">${[['act','В работе'],['debt','С долгом'],['done','Отгружены'],['all','Все']].map(f=>`<button class="${OF===f[0]?'on':''}" onclick="OF='${f[0]}';build()">${f[1]}</button>`).join('')}</div>`+
 tbl(['Заказ','Дата','Клиент','Прайс','Менеджер','>Сумма','>Оплачено','Статус','Следующий шаг'],O.map(o=>`<tr class="cl ${D.sc.ord===o.id?'hl':''}" onclick="openOrd('${o.id}')"><td class="code">${o.id}</td><td class="num">${dt(o.d)}</td><td>${esc(CLI(o.cl).n)}</td><td class="muted">${o.pl}</td><td class="small">${esc(o.mgr)}</td><td class="r">${tg(o.sum)}</td><td class="r">${tg(o.paid)}</td><td>${ostTag(o)}</td><td>${nextBtn(o)}</td></tr>`))+
 hint('бронь снимается автоматически через 3 дня, если нет оплаты, — товар возвращается в свободный остаток. Оптовым клиентам с лимитом отгрузка возможна до оплаты, в пределах лимита и отсрочки.');
};
function nextBtn(o){const b=(f,t,c)=>`<button class="bt s ${c||''}" onclick="event.stopPropagation();${f}('${o.id}')">${t}</button>`;
 if(o.st===0)return b('invoice','Выставить счёт','y');if(o.st===1)return b('payOrd','Отметить оплату','y')+(CLI(o.cl).lim?' '+b('shipOrd','Отгрузить в долг'):'');if(o.st===2)return b('shipOrd','Отгрузить','k');if(o.st===3)return debt(o)?b('payOrd','Оплата долга','y'):b('closeOrd','Закрыть');return '<span class="muted small">закрыт</span>'}
function invoice(id,silent){const o=ORD(id);if(o.st<1)o.st=1;if(!D.docs.find(d=>d.ord===id&&d.t==='Счёт на оплату'))D.docs.unshift({id:'СЧ-'+(D.seq.d++),t:'Счёт на оплату',ord:id,cl:o.cl,sum:o.sum,d:ISO(TODAY),st:'Ожидает'});const l=D.leads.find(x=>x.cl===o.cl);if(l&&l.st<3)l.st=3;if(!silent){save();build();toast(`Счёт по ${id} на ${tg(o.sum)} сформирован и отправлен клиенту в WhatsApp (PDF).`)}}
function payOrd(id){const o=ORD(id);const was=o.paid;o.paid=o.sum;if(o.st<2)o.st=2;if(o.st===3)o.st=4;D.docs.filter(d=>d.ord===id&&d.t==='Счёт на оплату').forEach(d=>d.st='Оплачен');const l=D.leads.find(x=>x.cl===o.cl);if(l&&l.st<4)l.st=4;save();build();toast(`Оплата ${tg(o.sum-was)} по ${id} зачислена (Kaspi), попала в ДДС.`)}
function shipOrd(id){const o=ORD(id);if(o.st<1)invoice(id,1);o.lines.forEach(([c,q])=>{const p=PR(c);if(p){p.q-=q;p.res=Math.max(0,p.res-q)}});o.st=3;o.ship=ISO(TODAY);
 D.docs.unshift({id:'НК-'+(D.seq.d++),t:'Накладная на отпуск',ord:id,cl:o.cl,sum:o.sum-(o.dlv?o.dlv.cost:0),d:o.ship,st:'Подписана'});if(o.dlv){D.docs.unshift({id:'АВР-'+(D.seq.d++),t:'АВР (доставка)',ord:id,cl:o.cl,sum:o.dlv.cost,d:o.ship,st:'Ждёт подписи'});if(!D.route.find(r=>r.ord===id))D.route.push({id:'Д-'+(D.route.length+1),ord:id,car:'Газель 3 т',drv:'Серик Касымов',t:'17:00',addr:o.dlv.addr,st:0,cash:0,photo:0,km:30})}
 D.esf.unshift({id:'ЭСФ-'+(330+D.esf.length),ord:id,cl:o.cl,sum:o.sum,ship:o.ship,due:addD(15,o.ship),st:'Черновик'});if(debt(o)===0)o.st=3;
 const l=D.leads.find(x=>x.cl===o.cl);if(l&&l.st<5)l.st=5;save();build();toast(`${id} отгружен: остатки списаны, накладная${o.dlv?', АВР на доставку':''} и черновик ЭСФ созданы. Срок ЭСФ — ${dt(addD(15,o.ship))}.`)}
function closeOrd(id){const o=ORD(id);o.st=4;save();build();toast(`Заказ ${id} закрыт.`)}
function cancelOrd(id){const o=ORD(id);if(o.st>=3){toast('Отгруженный заказ не отменить — оформите возврат.');return}o.lines.forEach(([c,q])=>{const p=PR(c);if(p)p.res=Math.max(0,p.res-q)});D.ord=D.ord.filter(x=>x.id!==id);closeM();save();build();toast(`Заказ ${id} отменён, бронь снята.`)}
function openOrd(id){const o=ORD(id);if(!o)return;D.sc.ord=id;const c=CLI(o.cl);
 openM(`Заказ ${o.id} · ${esc(c.n)}`,`${o.pl} · ${dt(o.d)} · ${esc(o.mgr)} · ${OST[o.st]}`,
 `<div class="trail">${OST.map((s,i)=>`<span class="${i<o.st?'done':i===o.st?'now':''}"><b>${i+1}</b>${s}</span>`).join('')}</div>`+
 tbl(['Код','Позиция','>Кол-во','>Цена','>Сумма'],o.lines.map(([cc,q,pr])=>{const p=PR(cc);return `<tr><td class="code">${esc(cc)}</td><td>${esc(p?p.n:cc)}</td><td class="r">${fmt(q)}</td><td class="r">${fmt(pr)}</td><td class="r">${fmt(q*pr)}</td></tr>`}).concat(o.dlv?[`<tr><td class="code">ДОСТ</td><td>Доставка: ${esc(o.dlv.addr)}, ${dt(o.dlv.date)}</td><td class="r">1</td><td class="r">${fmt(o.dlv.cost)}</td><td class="r">${fmt(o.dlv.cost)}</td></tr>`]:[]).concat([`<tr class="tot"><td></td><td>Итого · оплачено ${tg(o.paid)}</td><td></td><td></td><td class="r">${fmt(o.sum)}</td></tr>`]))+
 `<p class="small muted" style="margin:8px 0">Документы: ${D.docs.filter(d=>d.ord===id).map(d=>`<a class="lk" onclick="openDoc('${d.id}')">${d.id}</a>`).join(', ')||'ещё нет'}${D.esf.find(e=>e.ord===id)?' · ЭСФ '+D.esf.find(e=>e.ord===id).st.toLowerCase():''}</p>
 <div class="acts">${nextBtn(o).replace(/event\.stopPropagation\(\);/g,'closeM();')}<button class="bt" onclick="closeM();openCl('${o.cl}')">Клиент</button>${o.st<3?`<button class="bt" onclick="cancelOrd('${o.id}')">Отменить и снять бронь</button>`:''}</div>`)}
function openCl(id){D.sc.cl=id;closeM();go('client')}
