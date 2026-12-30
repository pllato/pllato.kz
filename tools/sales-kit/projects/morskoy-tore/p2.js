
/* ---------- элементы интерфейса ---------- */
const head=(t,p,b='')=>`<div class="hd"><div><h2>${T(t)}</h2>${p?`<p>${p}</p>`:''}</div>${b?`<div class="btns">${b}</div>`:''}</div>`;
const kpi=a=>`<div class="kpis">${a.map(x=>`<div class="k ${x[3]||''}"><small>${x[0]}</small><b>${x[1]}</b>${x[2]?`<i>${x[2]}</i>`:''}</div>`).join('')}</div>`;
const blk=(t,b,s='',bt='',cls='')=>`<div class="blk"><div class="bh"><h3>${t}</h3>${s||bt?`<div class="btns" style="align-items:center">${s?`<small>${s}</small>`:''}${bt}</div>`:''}</div><div class="bb ${cls}">${b}</div></div>`;
const tbl=(h,rows)=>`<div class="tw"><table class="t"><thead><tr>${h.map(x=>x[0]==='>'?`<th class="r">${x.slice(1)}</th>`:`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.join('')||`<tr><td colspan="${h.length}" class="small">Пусто</td></tr>`}</tbody></table></div>`;
const dot=(c,t)=>`<span class="dt ${c}">${t}</span>`;
const bar=(v,c='')=>`<div class="bar ${c}"><i style="width:${Math.max(0,Math.min(100,v))}%"></i></div>`;
const said=(t,w='Торе Курбан')=>`<div class="said"><b>СО ВСТРЕЧИ 29.12 · ${esc(w).toUpperCase()}</b>«${t}»</div>`;
const btn=(t,f,c='g')=>`<button class="btn ${c}" onclick="${f}">${t}</button>`;
const sbtn=(t,f,c='g')=>`<button class="btn sm ${c}" onclick="${f}">${t}</button>`;
const stDot=s=>({'обучение':'s','практика':'o','выпускник':'ok','оплата':'a'}[s]||'');
const docDot=d=>{const n=days(TODAY,d);return n<0?dot('r','просрочен '+dt(d)):n<60?dot('a','до '+dt(d)+' · '+n+' дн.'):dot('ok','до '+dt(d))};
const certDot=c=>{if(!c.till)return dot('ok','бессрочно');const n=certLeft(c);return n<0?dot('r','истёк '+dt(c.till)):n<120?dot('a','до '+dt(c.till)+' · '+n+' дн.'):dot('ok','до '+dt(c.till))};
const tcStud=()=>D.st;
const debt=s=>Math.max(0,s.price-s.paid);

/* ---------- 01 · пульт ---------- */
function setCo(c){CO=c;try{localStorage.setItem('akzh_co',c)}catch(e){}build()}
SC.dash=()=>{
 const S=D.st,act=S.filter(s=>s.status==='обучение'||s.status==='практика').length,newL=D.leads.filter(l=>l.st==='Новая заявка').length;
 const decPay=D.pays.reduce((a,p)=>a+p[3],0),tcPay=D.pays.filter(p=>p[2]!=='—').reduce((a,p)=>a+p[3],0);
 const exp=D.certs.filter(c=>c.till&&certLeft(c)<120).length,ncOpen=D.nc.filter(n=>n.st!=='закрыто'&&inCo(n.co)).length;
 const repSum=D.rep.reduce((a,r)=>a+r.sm,0),repPaid=D.rep.reduce((a,r)=>a+r.paid,0),fleetSoon=D.fleet.filter(f=>days(TODAY,f.cd)<45).length;
 const K={all:[['Поступления за декабрь',tg(decPay),'все компании группы'],['Слушателей в обучении',act,'теория и практика'],['Новые заявки',newL,'ответить сегодня','o'],['Открытых несоответствий',ncOpen,'СМК по группе',ncOpen?'r':'ok']],
  tc:[['Оплаты учебного центра',tg(tcPay),'декабрь'],['В обучении / на практике',act,'из '+S.length+' слушателей'],['Сертификаты к продлению',exp,'≤ 120 дней','o'],['Долги слушателей',tg(S.reduce((a,s)=>a+debt(s),0)),'по договорам','r']],
  sr:[['Заказов в работе',D.rep.filter(r=>r.st!=='акт подписан').length,'судоремонт'],['Сумма смет',tg(repSum),'по 4 судам'],['Оплачено',tg(repPaid),Math.round(repPaid/repSum*100)+'% от смет'],['Срыв сроков',0,'всё в графике','ok']],
  tm:[['Судов под управлением',D.fleet.length,'Каспий'],['Свидетельства ≤ 45 дней',fleetSoon,'нужна заявка','o'],['Открытые замечания',D.fleet.reduce((a,f)=>a+f.open,0),'инспекции и аудиты','r'],['Отчёты судовладельцам',4,'ноябрь сдан','ok']]}[CO];
 const urgent=[];
 D.leads.filter(l=>l.late).forEach(l=>urgent.push(['r','Заявка без ответа больше часа: '+esc(l.n)+' ('+l.src+')','leads','tc']));
 D.st.filter(s=>days(TODAY,s.med)<30).forEach(s=>urgent.push(['a','Медосмотр истекает: '+esc(s.n)+' — '+dt(s.med),'students','tc']));
 D.st.filter(s=>days(TODAY,s.pass)<60).forEach(s=>urgent.push(['a','Паспорт моряка истекает: '+esc(s.n)+' — '+dt(s.pass),'students','tc']));
 D.ctr.filter(c=>c.st==='отправлен').forEach(c=>urgent.push(['a','Договор не подписан: '+esc(c.who)+' · '+c.id,'contracts','tc']));
 D.fleet.filter(f=>days(TODAY,f.cd)<45).forEach(f=>urgent.push(['r','Свидетельство судна '+esc(f.ves)+': '+esc(f.cert),'fleet','tm']));
 D.rep.filter(r=>r.st==='смета на согласовании').forEach(r=>urgent.push(['a','Смета ждёт согласования: '+esc(r.ves)+' · '+tg(r.sm),'repair','sr']));
 D.nc.filter(n=>n.st!=='закрыто').forEach(n=>urgent.push([days(TODAY,n.due)<2?'r':'a','Несоответствие '+n.id+': '+esc(n.t),'qms',n.co]));
 const U=urgent.filter(u=>inCo(u[3]));
 const fun=STAGES.map(s=>[s,D.leads.filter(l=>l.st===s).length]);const mx=Math.max(...fun.map(f=>f[1]),1);
 return head('Пульт группы',`${CO==='all'?'Вся группа: учебный центр, судоремонт и техменеджмент — одним экраном.':'Компания: '+CON[CO]+'. Переключатель компаний — вверху.'} Цифры считаются сами из заявок, договоров, оплат, заказов и СМК.`,btn('Отчёт учредителю в WhatsApp',"daySend()",'o'))+
 kpi(K)+
 `<div class="g64">`+blk('Что требует решения сегодня',U.length?U.slice(0,9).map(u=>`<div style="display:flex;gap:10px;justify-content:space-between;align-items:center;padding:7px 0;border-bottom:1px solid var(--line)"><span>${coTag(u[3])} ${dot(u[0],'')} ${u[1]}</span>${sbtn('Открыть',`go('${u[2]}')`)}</div>`).join(''):'<p class="small">Всё под контролем.</p>',U.length+' пунктов')+
 blk('Воронка учебного центра',fun.map(f=>`<div style="display:grid;grid-template-columns:150px 1fr 30px;gap:8px;align-items:center;margin:5px 0;font-size:13px"><span>${f[0]}</span>${bar(f[1]/mx*100,f[0]==='Сертификат выдан'?'ok':'')}<b class="mono" style="text-align:right">${f[1]}</b></div>`).join('')+`<p class="small" style="margin:8px 0 0">Конверсия заявка → оплата за декабрь: <b>38%</b>. Источники: Instagram 41%, сарафан 27%, WhatsApp 18%, судоходные компании 14%.</p>`)+`</div>`+
 `<div class="g3">`+blk('Учебный центр',`<dl class="kv"><dt>Слушателей</dt><dd>${D.st.length} · иностранцев ${D.st.filter(s=>s.ctz!=='Казахстан').length}</dd><dt>Сертификатов выдано</dt><dd>${D.certs.length} за период</dd><dt>Средний балл теста</dt><dd>86%</dd><dt>Отзыв капитанов</dt><dd>4,7 из 5</dd></dl>`,'',sbtn('Открыть',"setCo('tc')"))+
 blk('Судоремонт',`<dl class="kv"><dt>Заказов</dt><dd>${D.rep.length}, в работе ${D.rep.filter(r=>r.st==='в работе').length}</dd><dt>Сметы</dt><dd>${tg(repSum)}</dd><dt>Оплачено</dt><dd>${tg(repPaid)}</dd><dt>Сроки</dt><dd>${dot('ok','в графике')}</dd></dl>`,'',sbtn('Открыть',"setCo('sr')"))+
 blk('Техменеджмент',`<dl class="kv"><dt>Судов</dt><dd>${D.fleet.length}</dd><dt>Свидетельства ≤ 45 дн.</dt><dd>${fleetSoon}</dd><dt>Замечания</dt><dd>${D.fleet.reduce((a,f)=>a+f.open,0)} открыто</dd><dt>Отчёты</dt><dd>${dot('ok','сданы в срок')}</dd></dl>`,'',sbtn('Открыть',"setCo('tm')"))+`</div>`;
};
function daySend(){logA(ROLES[role].n,'Отправлен отчёт учредителю','Пульт');toast('Сводка группы за день ушла учредителю в WhatsApp: оплаты, заявки, сроки, несоответствия.')}
SC.meet=()=>head('Со встречи → в демо','Что вы рассказали 29.12 и где это в системе.')+tbl(['Вы сказали','Что сделано','Где'],[
 ['«Основная деятельность — обучение моряков, иностранцы тоже проходят, международная аккредитация»','Карточка слушателя с гражданством и языком RU/EN, кабинет обучения на английском','students'],
 ['«3,5 месяца: месяц теории, два месяца практики на судне»','Программы «Матрос» и «Моторист»: теория → практика на судне с отзывом капитана → документы','practice'],
 ['«Паспорт моряка, мореходная книжка, удостоверение, международный медосмотр»','Сроки документов моряка с подсветкой и напоминаниями','students'],
 ['«Приоритет — качество, второе — вовремя оказать услугу»','СМК: процедуры, чек-листы, несоответствия и корректирующие действия, аудиты, KPI','qms'],
 ['«Хотели анализировать работу: не забываем ли некоторые моменты, чтобы фиксировалось»','Журнал действий, сроки по каждому процессу, жалобы и отзывы в одном реестре','audit'],
 ['«Чтобы онлайн заявку подавали и онлайн подписали наш договор»','Онлайн-договор по ссылке: подписание кодом из SMS или ЭЦП, журнал «кто, когда, чем»','contracts'],
 ['«Сейчас оплачивают через кассу; хотели — заявка, оплата и сразу обучение»','Онлайн-оплата Kaspi или картой — доступ к курсу открывается автоматически','pay'],
 ['«iSpring — российская платформа»','Своя платформа: курс, видео, тест с автопроверкой, сертификат с QR','lms'],
 ['«Ещё есть судоремонтная компания и технический менеджмент»','Переключатель компаний группы, заказы по судам, сметы и акты, суда под управлением','repair'],
 ['«Instagram и сарафанное радио»','Источник каждой заявки и конверсия по каналам на пульте','leads']
].map(r=>`<tr class="pc" onclick="go('${r[2]}')"><td style="font-family:'PT Serif',serif;font-style:italic">${r[0]}</td><td>${r[1]}</td><td>${esc(T(SUBN[r[2]]))}</td></tr>`));

/* ---------- 02 · учебный центр ---------- */
let LDRAG=null;
function ldDrop(st){if(!LDRAG)return;const l=LD(LDRAG);if(!l)return;l.st=st;l.late=false;logA(ROLES[role].n,`Заявка ${l.id} → «${st}»`,'Воронка');save();LDRAG=null;build()}
function ldNext(id){const l=LD(id);const i=STAGES.indexOf(l.st);if(i<STAGES.length-1){l.st=STAGES[i+1];l.late=false;logA(ROLES[role].n,`Заявка ${l.id} → «${l.st}»`,'Воронка');save();build();toast(`${esc(l.n)}: этап «${l.st}».`)}}
SC.leads=()=>{const L=D.leads;
 return head('Заявки и воронка','Instagram, WhatsApp, сайт, сарафан и судоходные компании — в одной воронке. Перетащите карточку на следующий этап или нажмите «›».',btn('Новая заявка','card(\'newlead\')','o')+btn('Форма заявки на сайт','card(\'siteform\')'))+
 said('Как приходит заявление — пишет, потом оплата, и начинает курсы. Хотели, чтобы онлайн заявку подавали и онлайн подписали договор')+
 kpi([['В воронке',L.filter(l=>l.st!=='Сертификат выдан').length,'активных'],['Новые',L.filter(l=>l.st==='Новая заявка').length,'ответить за 30 мин','o'],['Без ответа > 1 ч',L.filter(l=>l.late).length,'нарушение П-01',L.some(l=>l.late)?'r':'ok'],['Иностранцы',L.filter(l=>l.ctz!=='Казахстан').length,'обучение на EN']])+
 `<div class="kb">${STAGES.map(s=>{const C=L.filter(l=>l.st===s);return `<div class="kc" ondragover="event.preventDefault();this.classList.add('drop')" ondragleave="this.classList.remove('drop')" ondrop="ldDrop('${s}')"><h4>${s}<span>${C.length}</span></h4>${C.map(l=>`<div class="kcard" draggable="true" ondragstart="LDRAG='${l.id}'" onclick="card('lead','${l.id}')"><b>${esc(l.n)}</b><div class="small">${esc(l.need)}</div><div class="ft"><span class="tag ${l.src==='Instagram'?'o':'s'}">${l.src}</span>${l.late?dot('r','> 1 ч'):`<span class="small">${l.t}</span>`}${s!=='Сертификат выдан'?`<button class="btn sm g" onclick="event.stopPropagation();ldNext('${l.id}')">›</button>`:''}</div></div>`).join('')}</div>`}).join('')}</div>`;
};
let STF='all';
SC.students=()=>{const L=D.st.filter(s=>STF==='all'||(STF==='docs'?(days(TODAY,s.pass)<60||days(TODAY,s.med)<30):STF==='en'?s.lng==='EN':s.status===STF));
 return head('Слушатели и документы','Каждый моряк: программа, статус, оплата и документы — паспорт моряка, мореходная книжка, медосмотр. Сроки подсвечиваются, напоминание уходит само.',btn('Добавить слушателя','card(\'newst\')','o')+btn('Напомнить о документах','remindDocs()'))+
 said('Во время обучения получают паспорт моряка, мореходную книжку, удостоверение личности моряка, проходят международный медосмотр')+
 `<div class="steps">${[['all','Все'],['обучение','Обучение'],['практика','Практика'],['выпускник','Выпускники'],['оплата','Ждут оплаты'],['docs','Документы истекают'],['en','Обучение на EN']].map(x=>`<span class="${STF===x[0]?'on':''}" style="cursor:pointer" onclick="STF='${x[0]}';build()">${x[1]}</span>`).join('')}</div>`+
 blk('Слушатели · '+L.length,tbl(['Слушатель','Гражданство','Программа','Статус','Паспорт моряка','Медосмотр','>Долг'],L.map(s=>`<tr class="pc" onclick="card('st','${s.id}')"><td><b>${esc(s.n)}</b><div class="small">${s.ph} · ${s.src}</div></td><td>${s.ctz} <span class="tag">${s.lng}</span></td><td>${esc(CR(s.crs).n)}</td><td>${dot(stDot(s.status),s.status)}</td><td>${docDot(s.pass)}</td><td>${docDot(s.med)}</td><td class="r">${debt(s)?`<b style="color:var(--red)">${tg(debt(s))}</b>`:'—'}</td></tr>`)),'','','p0');
};
function remindDocs(){const n=D.st.filter(s=>days(TODAY,s.pass)<60||days(TODAY,s.med)<30).length;logA(ROLES[role].n,`Напоминание о документах: ${n} чел.`,'Слушатели');toast(`WhatsApp-напоминание ушло ${n} слушателям: продлить паспорт моряка или медосмотр.`)}
SC.courses=()=>head('Курсы и программы','Каталог курсов центра: часы, формат, цена, срок действия сертификата. Названия — условные, по образцу ПДНВ.',btn('Новый курс','card(\'newcrs\')','o'))+
 blk('Каталог · '+CRS.length+' курсов',tbl(['Курс','Тип','>Часов','Формат','>Цена','Срок сертификата','>Слушателей'],CRS.map(c=>`<tr class="pc" onclick="card('crs','${c.id}')"><td><b>${esc(c.n)}</b><div class="small">${c.id}</div></td><td><span class="tag ${c.t==='Программа'?'o':c.t==='Специальный'?'s':''}">${c.t}</span></td><td class="r">${c.h}</td><td>${c.f}</td><td class="r">${tg(c.pr)}</td><td>${c.v?c.v+' лет':'бессрочно'}</td><td class="r">${D.st.filter(s=>s.crs===c.id).length}</td></tr>`)),'','','p0')+
 `<div class="note">Каждый курс связан с онлайн-модулями и тестом в «Обучении онлайн», шаблоном договора и шаблоном сертификата. Цена из каталога подставляется в договор и счёт автоматически.</div>`;
SC.sched=()=>{const W=['Пн 05.01','Вт 06.01','Ср 07.01','Чт 08.01','Пт 09.01'];const G=[['Матрос-01/27','K06','Капитан Ержан Тулегенов',[['09:00','Устройство судна'],['11:00','Морская практика'],['14:00','Тренажёр: шлюпки']]],['Моторист-01/27','K07','Ст. механик Канат Сеитов',[['09:00','Судовые двигатели'],['11:00','Электрооборудование'],['14:00','Мастерская']]],['БПБ-02/27','K01','Капитан Ержан Тулегенов',[['10:00','Пожаротушение · практика'],['15:00','Индивидуальные спасательные средства']]]];
 return head('Расписание и группы','Очные занятия и тренажёры по группам; индивидуальные онлайн-курсы идут в своём темпе в кабинете слушателя.',btn('Новая группа','card(\'newgrp\')','o'))+
 kpi([['Групп в январе',3,'очно'],['Индивидуально онлайн',D.st.filter(s=>CR(s.crs).f.includes('онлайн')&&s.status==='обучение').length,'в своём темпе'],['Загрузка тренажёра',72+'%','неделя 05.01'],['Инструкторов',2,'капитан и стармех']])+
 `<div class="tw">`+tbl(['Группа',...W],G.map(g=>`<tr><td><b>${g[0]}</b><div class="small">${esc(CR(g[1]).n)}<br>${g[2]}</div></td>${W.map((w,i)=>`<td>${g[3].map(x=>`<div style="border-left:3px solid ${i%2?'var(--sea)':'var(--sig)'};padding:2px 6px;margin-bottom:4px;font-size:12px"><b class="mono">${x[0]}</b> ${x[1]}</div>`).join('')}</td>`).join('')}</tr>`))+`</div>`+
 `<div class="note">Посещаемость отмечает инструктор с телефона; пропуски видны администратору и попадают в KPI группы. Слушатель видит своё расписание в кабинете.</div>`;
};
SC.practice=()=>head('Практика на судне','Два месяца практики: судно, судоходная компания, наставник. Отзыв капитана или старшего механика — в карточке слушателя.',btn('Направить на практику','card(\'newprac\')','o'))+
 said('От судоходных компаний говорят, что хорошие отзывы — от капитанов, от старших механиков, кого мы направляем')+
 kpi([['На практике',D.prac.filter(p=>p.to>=TODAY).length,'сейчас'],['Средняя оценка',(D.prac.filter(p=>p.sc).reduce((a,p)=>a+p.sc,0)/D.prac.filter(p=>p.sc).length).toFixed(1).replace('.',','),'из 5'],['Рекомендованы к найму',2,'за квартал','ok'],['Судоходных компаний',3,'партнёры']])+
 blk('Практиканты',tbl(['Слушатель','Судно','Компания','Период','Наставник','Отзыв'],D.prac.map((p,i)=>`<tr class="pc" onclick="card('prac',${i})"><td><b>${esc(p.who)}</b></td><td>${esc(p.ves)}<div class="small">${p.type}</div></td><td>${esc(p.co)}</td><td class="mono" style="font-size:12px">${dt(p.from)} — ${dt(p.to)}<div>${bar(Math.min(100,Math.max(0,days(p.from,TODAY)/days(p.from,p.to)*100)))}</div></td><td>${esc(p.ment)}</td><td>${p.sc?'<b class="mono">'+p.sc+'/5</b> ':''}<span class="small">${esc(p.rev)}</span></td></tr>`)),'','','p0');

/* ---------- 03 · договоры и оплаты ---------- */
function ctrSend(id){const c=D.ctr.find(x=>x.id===id);c.st='отправлен';c.sent='29.12 '+NOW;c.ev.push(['29.12 '+NOW,'Ссылка на договор отправлена в WhatsApp']);logA(ROLES[role].n,`Договор ${id} отправлен`,'Договоры');save();build();toast('Ссылка на договор ушла клиенту в WhatsApp. Как только он подпишет — статус обновится сам.')}
function ctrSign(id,m){const c=D.ctr.find(x=>x.id===id);c.st='подписан';c.m=m;c.ev.push(['29.12 '+NOW,m==='ЭЦП'?'Подписал ЭЦП (NCALayer)':'Подписал кодом из SMS на +7 7•• ••• •• 41']);logA(c.who,`Подписал договор ${id} (${m})`,'Договоры');save();closeM();build();toast(`Договор ${id} подписан (${m}). Следующий шаг — оплата по ссылке.`)}
SC.contracts=()=>head('Онлайн-договоры','Договор формируется из заявки по шаблону, уходит ссылкой в WhatsApp или SMS, клиент подписывает кодом из SMS или ЭЦП. Видно, кто, когда и чем подписал. ЭДО — бонусом в пакете.',btn('Шаблоны договоров','card(\'tpl\')')+btn('Новый договор','card(\'newctr\')','o'))+
 said('Государство дало возможность дистанционно: чтобы онлайн заявку подавали и онлайн подписали наш договор, и уже могли начинать обучение')+
 kpi([['Подписано в декабре',D.ctr.filter(c=>c.st==='подписан').length,'онлайн'],['Ждут подписи',D.ctr.filter(c=>c.st==='отправлен').length,'напоминание через 24 ч','o'],['Средний срок подписи',"17 мин",'от отправки'],['Бумажных договоров',0,'в декабре','ok']])+
 blk('Договоры',tbl(['№','Клиент','Курс','>Сумма','Отправлен','Статус','Способ',''],D.ctr.map(c=>`<tr class="pc" onclick="card('ctr','${c.id}')"><td class="mono">${c.id}</td><td><b>${esc(c.who)}</b></td><td>${esc(CR(c.crs).n)}</td><td class="r">${tg(c.sum)}</td><td class="small">${c.sent}</td><td>${dot(c.st==='подписан'?'ok':c.st==='отправлен'?'a':'',c.st)}</td><td>${c.m||'—'}</td><td>${c.st==='черновик'?`<button class="btn sm o" onclick="event.stopPropagation();ctrSend('${c.id}')">Отправить</button>`:c.st==='отправлен'?`<button class="btn sm g" onclick="event.stopPropagation();card('sign','${c.id}')">Как видит клиент</button>`:''}</td></tr>`)),'','','p0');
SC.pay=()=>{const debts=D.st.filter(s=>debt(s));const sum=D.pays.reduce((a,p)=>a+p[3],0);
 return head('Оплаты и долги','Онлайн-оплата Kaspi или картой по ссылке из договора — доступ к курсу открывается сам. Банковские платежи компаний — по счёту. Долги видны сразу.',btn('Ссылка на оплату','card(\'paylink\')','o')+btn('Выставить счёт компании','card(\'inv\')'))+
 said('Сейчас они сами оплачивают через кассу. Хотели — заявку подавать, оплатить за обучение и начать это обучение')+
 kpi([['Поступления в декабре',tg(sum),'группа'],['Онлайн-оплаты',D.pays.filter(p=>/Kaspi|Карта/.test(p[4])).length,'без кассы'],['Долги слушателей',tg(debts.reduce((a,s)=>a+debt(s),0)),debts.length+' чел.','r'],['Ждут оплаты',D.st.filter(s=>s.status==='оплата').length,'после договора','o']])+
 `<div class="g64">`+blk('Поступления',tbl(['Дата','Плательщик','Назначение','Способ','>Сумма'],D.pays.map(p=>`<tr><td class="mono">${p[0]}</td><td><b>${esc(p[1])}</b></td><td>${p[2]!=='—'?esc(CR(p[2]).n)+' · ':''}${esc(p[5])}</td><td>${p[4]}</td><td class="r">${tg(p[3])}</td></tr>`)),'','','p0')+
 blk('Долги и рассрочки',tbl(['Слушатель','>Долг',''],debts.map(s=>`<tr><td><b>${esc(s.n)}</b><div class="small">${esc(CR(s.crs).n)}</div></td><td class="r"><b style="color:var(--red)">${tg(debt(s))}</b></td><td><button class="btn sm g" onclick="payRemind('${s.id}')">Напомнить</button></td></tr>`)),'','','p0')+`</div>`;
};
function payRemind(id){const s=ST(id);logA(ROLES[role].n,`Напоминание об оплате: ${s.n}`,'Оплаты');toast(`${esc(s.n)}: ссылка на оплату ${tg(debt(s))} ушла в WhatsApp.`)}
