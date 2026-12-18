
/* ---------- навигация ---------- */
const MODS=[
 {k:'top',n:'Пульт',sub:[['dash','Пульт собственника'],['board','Сделки по менеджерам'],['load','Проекты: канбан и нагрузка'],['cal','Календарь: звонки, встречи, оплаты']]},
 {k:'sale',n:'Продажи',sub:[['cold','Холодная база и звонки'],['pipe','Воронка сделок'],['deal','Карточка сделки'],['client','Карточка клиента']]},
 {k:'kp',n:'Коммерческие',sub:[['calc','Калькулятор КП'],['kp','КП: превью и отправка'],['nom','Номенклатура и синонимы']]},
 {k:'prj',n:'Проекты и монтаж',sub:[['projs','Проекты и график'],['proj','Карточка проекта'],['mont','Монтаж: журнал бригад и KPI']]},
 {k:'svc',n:'Сервис',sub:[['svc','Заявки, WhatsApp, договоры ТО'],['eng','Выезды инженеров'],['repl','Замены запчастей с фото'],['rep','Отчёт заказчику за месяц'],['prem','Премия сервиса по баллам']]},
 {k:'wh',n:'Склад запчастей',sub:[['wh','Ячейки склада'],['stock','Остатки и движения'],['dead','Неликвид и оборачиваемость'],['inv','Инвентаризация и этикетки']]},
 {k:'an',n:'Аналитика',sub:[['kpi','KPI менеджеров и бонусы'],['act','Активность: звонки → сделки'],['anl','Аналитика продаж']]},
 {k:'fn',n:'Финансы',sub:[['funds','Фонды'],['fp','Финпланирование и финсовет'],['fin','Финмодель: план-факт'],['dds','Деньги и дебиторка'],['charts','Графики']]},
 {k:'sys',n:'Система',sub:[['c1','Обмен с 1С'],['perm','Права и сотрудники'],['set','Настройки: прайс, скидки'],['launch','Стоимость и запуск']]}
];
const MODOF={},SUBN={},ALL=[];MODS.forEach(m=>m.sub.forEach(x=>{MODOF[x[0]]=m.k;SUBN[x[0]]=x[1];ALL.push(x[0])}));
/* сетка прав: раздел × действие; каждый экран принадлежит разделу */
const PSEC=[['top','Пульт, сделки всех менеджеров, нагрузка',['dash','board','load']],['cal','Календарь',['cal']],['sales','Продажи и клиенты',['cold','pipe','deal','client']],['kp','КП и калькулятор',['calc','kp','nom']],['margin','Маржа и себестоимость',[]],['prj','Проекты',['projs','proj']],['mont','Монтаж: журнал и KPI',['mont']],['svc','Сервис: заявки, замены, отчёты',['svc','eng','repl','rep']],['prem','Премия сервиса',['prem']],['wh','Склад',['wh','stock','dead','inv']],['an','Аналитика и KPI',['kpi','act','anl']],['fpreq','Заявки на финплан',['fp']],['fin','Финблок: фонды, финмодель, деньги',['funds','fin','dds','charts']],['sys','1С, настройки, стоимость',['c1','set','launch']],['adm','Права и сотрудники',['perm']]];
const PACT=[['v','видит'],['e','меняет'],['a','утверждает']];
const SECOF={};PSEC.forEach(x=>x[2].forEach(k=>SECOF[k]=x[0]));
const ROLES={
 'Собственник':{av:'ВЭ',n:'Виктор',note:'всё: пульт, продажи, проекты, сервис, склад, финансы, права',h:'dash'},
 'Финдиректор':{av:'ЕЛ',n:'Елена',note:'фонды, финпланирование и финсовет, финмодель, премии, 1С',h:'funds'},
 'Руководитель продаж':{av:'ДН',n:'Данияр',note:'вся воронка и маржа, согласование скидок, KPI отдела',h:'pipe'},
 'Менеджер продаж':{av:'АЙ',n:'Айгерим',note:'холодные звонки, воронка, калькулятор КП без маржи, свой KPI',h:'cold'},
 'Бригадир монтажа':{av:'ОБ',n:'Олжас',note:'проекты, журнал бригады, нормо-часы, заявки на финплан',h:'mont'},
 'Инженер · сервис':{av:'СК',n:'Сергей К.',note:'заявки и выезды, замены с фото, свои баллы премии',h:'svc'},
 'Кладовщик':{av:'БН',n:'Болат',note:'ячейки, приход и списание, инвентаризация, этикетки',h:'wh'},
 'Админ прав':{av:'ДР',n:'Динара',note:'сотрудники, роли и сетка прав',h:'perm'}
};
Object.keys(S.xroles||{}).forEach(k=>{ROLES[k]=S.xroles[k]});
function defS(k){Object.defineProperty(ROLES[k],'s',{get(){const h=homeOf(k);return [h].concat(ALL.filter(x=>x!==h&&allowedFor(k,x)))},enumerable:false,configurable:true})}
Object.keys(ROLES).forEach(defS);
let role='Собственник',cur='dash',SELD='С-214',SELC=0,SELP='П-31',CQ='',CG='',NQ='',WZ='',INVZ='B',INVF={};
function has(r,sec,a){if(r==='Собственник')return true;const p=S.perm[r];return !!(p&&p[sec]&&p[sec].indexOf(a)>=0)}
function allowedFor(r,k){return has(r,SECOF[k],'v')}
function allowed(k){return allowedFor(role,k)}
function homeOf(r){const h=ROLES[r]&&ROLES[r].h;if(h&&allowedFor(r,h))return h;return ALL.find(k=>allowedFor(r,k))||'cal'}
const canM=()=>has(role,'margin','v');
const canApprKP=()=>has(role,'kp','a');
const isOwner=()=>role==='Собственник';

/* ---------- пульт ---------- */
function scDash(){
 const open=S.deals.filter(d=>d.st<6&&!d.lost);const pipeSum=open.reduce((a,d)=>a+dealCalc(d).sum,0);
 const w=open.reduce((a,d)=>a+dealCalc(d).sum*[.05,.1,.2,.35,.5,.8][d.st],0);
 const deb=S.projs.reduce((a,p)=>a+Math.max(0,p.amt-p.paid),0);
 const dead=S.nom.filter(it=>!it.svc&&it.st>0&&it.idle>=180).reduce((a,it)=>a+it.st*it.c,0);
 const fm=S.fin.fact.slice(0,11).reduce((a,b)=>a+b,0),pm=S.fin.plan.slice(0,11).reduce((a,b)=>a+b,0);
 const ap=S.appr.filter(a=>!a.st);
 return head('Пульт собственника','Деньги в воронке, проекты по этапам, сервис, склад и неликвид — на одном экране. Каждая цифра кликается и ведёт в свой раздел.')+
 strip([['Воронка, открытые',mln(pipeSum),open.length+' сделок','',],['Взвешенно по этапам',mln(w),'вероятность × сумма'],['Проекты в работе',S.projs.filter(p=>p.stg<4).length,'монтаж, ПНР, сдача'],['Дебиторка',mln(deb),'по проектам','bd'],['Неликвид на складе',mln(dead),'без движения 180+ дн.','wr'],['Выручка 11 мес.',fmt(fm)+' млн',pct(fm,pm)+'% к плану',fm>=pm?'gd':'wr']])+
 (ap.length&&canApprKP()?`<div class="wrmsg"><b>Ждут вашего решения: ${ap.length}</b> · ${ap.map(a=>`${esc(a.what)} — ${esc(a.who)}, ${esc(a.deal)} <button class="bt s a" onclick="approve('${a.id}',1)">Согласовать</button> <button class="bt s" onclick="approve('${a.id}',0)">Отклонить</button>`).join('<br>')}</div>`:'')+
 deptBox()+`<div class="g21"><div class="box"><h3>Воронка в деньгах <small>клик по этапу — сделки</small></h3>${STG.slice(0,6).map((s,i)=>{const ds=open.filter(d=>d.st===i);const sm=ds.reduce((a,d)=>a+dealCalc(d).sum,0);return `<div style="display:grid;grid-template-columns:150px minmax(0,1fr) 120px;gap:10px;align-items:center;margin:6px 0;cursor:pointer" onclick="go('board')"><span>${s} · ${ds.length}</span>${bar(pct(sm,pipeSum),'am')}<span class="mono rt">${mln(sm)}</span></div>`}).join('')}</div>
 <div class="box"><h3>Сегодня у команды</h3>${S.ev.filter(e=>e.d==='16.12'||e.d==='17.12').map(e=>`<div class="ri" onclick="evGo('${e.ref||''}')"><span class="tm">${e.d} ${e.t}</span> <b>${esc(e.x)}</b><span>${esc(e.who)} · ${e.k}</span></div>`).join('')}</div></div>
 <div class="g2"><div class="box"><h3>Проекты по этапам <small><a onclick="go('projs')" style="cursor:pointer">график →</a></small></h3>${tbl(['Проект','Этап','>Сумма','>Оплачено'],S.projs.map(p=>`<tr onclick="openProj('${p.id}')"><td><b>${p.id}</b> ${esc(p.ttl)}</td><td>${tag(PSTG[p.stg],p.stg>=3?'ok':'am')}</td><td class="r">${mln(p.amt)}</td><td class="r">${pct(p.paid,p.amt)}%</td></tr>`))}</div>
 <div class="box"><h3>Менеджеры за месяц <small><a onclick="go('kpi')" style="cursor:pointer">KPI →</a></small></h3>${tbl(['Менеджер','>Звонки','>Встречи','>КП','>Выиграно'],MGRS.map(m=>{const x=S.stat[m];return `<tr onclick="go('kpi')"><td>${m}</td><td class="r">${x.calls}</td><td class="r">${x.meet}</td><td class="r">${x.kp}</td><td class="r">${mln(x.won)}</td></tr>`}))}</div></div>
 <div class="g2"><div class="box"><h3>Сервис <small><a onclick="go('svc')" style="cursor:pointer">заявки →</a></small></h3>${S.reqs.filter(r=>r.st<3).map(r=>`<div class="ri" onclick="go('svc')"><b>${r.id} · ${esc(CL(r.cl).n)}, ${esc(r.obj)}</b><span>${esc(r.iss)} · ${r.eng?esc(r.eng):'<span style="color:var(--bad)">не назначен</span>'} · ${tag(r.pr,r.pr==='срочно'?'bad':'')}</span></div>`).join('')}</div>
 <div class="box"><h3>Склад: что держать, что продавать <small><a onclick="go('dead')" style="cursor:pointer">неликвид →</a></small></h3>${tbl(['Позиция','>Остаток','>Без движения','>Деньги'],S.nom.filter(it=>!it.svc&&it.st>0).sort((a,b)=>b.idle-a.idle).slice(0,6).map(it=>`<tr onclick="go('dead')"><td>${esc(it.n)}</td><td class="r">${it.st}</td><td class="r">${it.idle} дн.</td><td class="r">${tg(it.st*it.c)}</td></tr>`))}</div></div>`;
}
function approve(id,ok){const a=S.appr.find(x=>x.id===id);if(!a)return;a.st=ok?1:2;save();build();toast(ok?`Согласовано: ${esc(a.what)}. Менеджер увидит это в сделке ${a.deal} и сможет отправить КП.`:`Отклонено — менеджер получит уведомление и пересчитает КП.`)}
function evGo(ref){if(!ref){go('cal');return}if(ref[0]==='С'){SELD=ref;go('deal')}else if(ref[0]==='П'){SELP=ref;go('proj')}else go('cal')}

/* ---------- календарь ---------- */
const DAYS=['14.12','15.12','16.12','17.12','18.12','19.12','20.12','21.12','22.12'];
function scCal(){
 return head('Календарь: звонки, встречи, оплаты, выезды','У каждого свой календарь, у собственника — общий. Звонок, назначенный в сделке, сам появляется здесь, оплата по графику проекта — тоже.')+
 `<div class="btns" style="margin:0 0 12px"><button class="bt a" onclick="newEv()">+ Событие</button><span class="muted small" style="align-self:center">Цвет: звонок · встреча · выезд · оплата</span></div>
 <div class="tw"><div style="display:grid;grid-template-columns:repeat(9,minmax(150px,1fr));gap:6px">${DAYS.map(d=>`<div class="box" style="padding:8px;min-height:220px;margin:0;${d==='16.12'?'border-color:var(--amb)':''}"><h3 style="font-size:13px">${d}${d==='16.12'?' · сегодня':''}</h3>${S.ev.filter(e=>e.d===d).sort((a,b)=>a.t<b.t?-1:1).map((e,i)=>`<div class="ri" onclick="evGo('${e.ref||''}')"><span class="tm">${e.t}</span> <span class="dot ${({'звонок':'bl','встреча':'am','выезд':'ok','оплата':'wr','подписание':'am'})[e.k]||''}"></span><b>${esc(e.x)}</b><span>${esc(e.who)}</span></div>`).join('')||'<span class="muted small">свободно</span>'}</div>`).join('')}</div></div>`;
}
function newEv(){openM('Новое событие','Попадёт в календарь сотрудника и на пульт собственника.',`<label class="fld">День<select id="ed">${DAYS.map(d=>`<option ${d==='17.12'?'selected':''}>${d}</option>`).join('')}</select></label><label class="fld">Время<input id="et" value="12:00"></label><label class="fld">Тип<select id="ek"><option>звонок</option><option>встреча</option><option>выезд</option><option>оплата</option></select></label><label class="fld">Что<input id="ex" value="Звонок клиенту по КП"></label><label class="fld">Кто<select id="ew">${MGRS.concat(ENGS).map(m=>`<option>${m}</option>`).join('')}</select></label><div class="btns"><button class="bt a" onclick="addEv()">Добавить</button></div>`)}
function addEv(){const g=id=>document.getElementById(id);S.ev.push({d:g('ed').value,t:g('et').value,k:g('ek').value,x:g('ex').value||'Событие',who:g('ew').value});save();closeM();go('cal');toast('Событие добавлено в календарь.')}

/* ---------- холодная база ---------- */
const CST={new:['новый',''],noans:['не ответили','wr'],callback:['перезвонить','bl'],interest:['интерес → лид','ok'],refuse:['отказ','bad']};
function scCold(){
 const c=S.cold;const done=c.filter(x=>x.st!=='new').length;
 return head('Холодная база и звонки','Менеджер берёт следующий номер, звонит с IP-телефонии прямо из системы, говорит по скрипту и одним кликом ставит результат. Интерес — сразу лид в воронке. Звонки считаются в KPI сами.')+
 said('Холодных звонков ещё явных нет, но мы пришли к этому — хотелось бы, чтобы это было реализовано.','База, скрипт, результат звонка и запись разговора — в одном окне.')+
 strip([['В базе',c.length],['Обработано',done,pct(done,c.length)+'%'],['Интерес',c.filter(x=>x.st==='interest').length,'лиды','gd'],['Перезвонить',c.filter(x=>x.st==='callback').length,'','wr'],['Звонков сегодня',S.calls.filter(x=>x[0]==='16.12').length]])+
 `<div class="box"><h3>База на обзвон <small>сегмент: АЗС, нефтебазы, автопарки, агро</small></h3>${tbl(['Компания','Город','Тип','Статус','Заметка',''],c.map((x,i)=>`<tr><td><b>${esc(x.n)}</b></td><td>${esc(x.city)}</td><td>${esc(x.t)}</td><td>${tag(CST[x.st][0],CST[x.st][1])}</td><td class="small">${esc(x.note)}</td><td><button class="bt s ${x.st==='new'||x.st==='callback'||x.st==='noans'?'a':''}" onclick="coldCall(${i})">Позвонить</button></td></tr>`))}<div class="btns"><button class="bt" onclick="addCold()">+ Добавить компанию в базу</button></div></div>
 <div class="box"><h3>Журнал звонков</h3>${tbl(['Дата','Менеджер','С кем','Результат','>Мин.'],S.calls.slice().reverse().slice(0,10).map(x=>`<tr><td>${x[0]}</td><td>${x[1]}</td><td>${esc(x[2])}</td><td>${esc(x[3])}</td><td class="r">${x[4]}</td></tr>`))}</div>`;
}
function coldCall(i){const x=S.cold[i];openM('Звонок: '+esc(x.n),'IP-телефония: звонок идёт, разговор записывается. Скрипт подсказывает следующий шаг.',
 `<div class="okmsg">☎ Соединено · ${esc(x.city)} · запись идёт</div><ol style="margin:0 0 10px 18px;font-size:13px"><li>Представиться: «ПетроЛайн, оборудование для АЗС и нефтебаз — поставка, монтаж, сервис».</li><li>Вопрос-квалификация: «Кто у вас отвечает за колонки и резервуары? Планируете ли модернизацию или новые станции в 2027?»</li><li>Боль: простои ТРК, поверка, утечки, учёт топлива.</li><li>Шаг: «Давайте пришлю инженера на бесплатное обследование» или «отправлю каталог в WhatsApp».</li></ol>
 <label class="fld">Заметка по звонку<input id="cn" value="${esc(x.note||'')}"></label>
 <div class="btns"><button class="bt a" onclick="callRes(${i},'interest')">Интерес → создать лид</button><button class="bt" onclick="callRes(${i},'callback')">Перезвонить завтра</button><button class="bt" onclick="callRes(${i},'noans')">Не ответили</button><button class="bt d" onclick="callRes(${i},'refuse')">Отказ</button></div>`)}
function callRes(i,r){const x=S.cold[i];const n=(document.getElementById('cn')||{}).value||'';x.st=r;x.note=n||({interest:'интерес, нужен расчёт',callback:'перезвонить 17.12',noans:'не ответили',refuse:'не актуально'})[r];const m=role==='Менеджер продаж'?'Айгерим':'Ерлан';S.calls.push([TODAY.slice(0,5),m,x.n,CST[r][0],r==='noans'?0:4]);S.stat[m].calls++;actInc(m,0);
 if(r==='callback')S.ev.push({d:'17.12',t:'15:30',k:'звонок',x:'Перезвонить: '+x.n,who:m});
 if(r==='interest'){const id='С-'+(S.seq.deal++);S.cl.push({i:S.cl.length,n:x.n,t:x.t,city:x.city,who:'контакт из холодного звонка',ph:'+7 7** *** ** **',mgr:m});S.deals.unshift({id,cl:S.cl.length-1,ttl:'Интерес после холодного звонка: '+x.t,st:0,mgr:m,next:'17.12 · квалификация',created:TODAY.slice(0,5),lines:[]});SELD=id;save();closeM();build();toast(`Лид <b>${id}</b> создан в воронке, звонок записан в KPI менеджера ${m}.`);return}
 save();closeM();build();toast('Результат звонка сохранён: '+CST[r][0]+'. Звонок учтён в KPI.')}
function addCold(){openM('Компания в базу обзвона','',`<label class="fld">Компания<input id="an" value="ТОО «Новый Клиент»"></label><label class="fld">Город<input id="ac" value="Алматы"></label><label class="fld">Тип<input id="at" value="сеть АЗС"></label><div class="btns"><button class="bt a" onclick="addCold2()">Добавить</button></div>`)}
function addCold2(){const g=id=>document.getElementById(id).value;S.cold.unshift({n:g('an'),city:g('ac'),t:g('at'),st:'new',note:''});save();closeM();build();toast('Компания добавлена в базу обзвона.')}

/* ---------- воронка ---------- */
function scPipe(){
 const ds=S.deals.filter(d=>!d.lost);
 return head('Воронка сделок','Этапы — как вы продаёте оборудование: от лида до договора. Карточку можно двигать кнопками, у каждой сделки следующий шаг и сумма из калькулятора.')+
 `<div class="btns" style="margin:0 0 12px"><button class="bt a" onclick="newLead()">+ Новый лид</button><button class="bt" onclick="go('cold')">Холодная база</button><span class="muted small" style="align-self:center">Проиграно: ${S.deals.filter(d=>d.lost).length}</span></div>
 <div class="pipe">${STG.map((s,i)=>{const col=ds.filter(d=>d.st===i);return `<div class="pcol"><h4>${s}</h4><div class="sum">${col.length} · ${mln(col.reduce((a,d)=>a+dealCalc(d).sum,0))}</div>${col.map(d=>{const c=dealCalc(d);return `<div class="dc ${d.st>=4?'hot':''}" onclick="openDeal('${d.id}')"><b>${d.id} · ${esc(CL(d.cl).n)}</b><span>${esc(d.ttl)}</span><span class="m">${c.sum?tg(c.sum):'сумма не посчитана'}${c.sum&&canM()?' · маржа '+c.mp+'%':''}${d.tender?' · тендер':''}</span><span>→ ${esc(d.next)} · ${d.mgr}</span></div>`}).join('')}</div>`}).join('')}</div>`;
}
function newLead(){openM('Новый лид','Из звонка, WhatsApp, Instagram или сайта — всё попадает сюда.',`<label class="fld">Клиент<select id="lc"><option value="-1">+ новый клиент</option>${S.cl.map(c=>`<option value="${c.i}">${esc(c.n)}</option>`).join('')}</select></label><label class="fld">Название нового клиента<input id="ln" value="Сеть АЗС «Демо Ойл»"></label><label class="fld">Что нужно<input id="lt" value="Замена 2 колонок и уровнемеров на станции"></label><label class="fld">Источник<select id="ls"><option>Входящий звонок</option><option>WhatsApp</option><option>Instagram</option><option>Холодный звонок</option><option>Рекомендация</option></select></label><label class="fld">Менеджер<select id="lm">${MGRS.map(m=>`<option>${m}</option>`).join('')}</select></label><div class="btns"><button class="bt a" onclick="createLead()">Создать лид</button></div>`)}
function createLead(){const g=id=>document.getElementById(id).value;let c=+g('lc');if(c<0){S.cl.push({i:S.cl.length,n:g('ln')||'Новый клиент',t:'новый клиент',city:'—',who:'контакт',ph:'+7 7** *** ** **',mgr:g('lm')});c=S.cl.length-1}const id='С-'+(S.seq.deal++);S.deals.unshift({id,cl:c,ttl:g('lt')||'Новая сделка',st:0,mgr:g('lm'),next:'17.12 · квалификация ('+g('ls')+')',created:TODAY.slice(0,5),lines:[]});SELD=id;save();closeM();go('deal');toast(`Лид <b>${id}</b> создан. Следующий шаг — собрать КП в калькуляторе.`)}
function openDeal(id){SELD=id;go('deal')}

/* ---------- карточка сделки ---------- */
function scDeal(){
 const d=dealOf(SELD)||S.deals[0];SELD=d.id;const c=dealCalc(d),cl=CL(d.cl);
 return head(`${d.id} · ${esc(cl.n)}`,esc(d.ttl)+' · менеджер '+d.mgr+' · создана '+d.created)+
 `<div class="stages">${STG.map((s,i)=>`<div class="${i<d.st?'dn':i===d.st?'nw':''}" onclick="setStage('${d.id}',${i})"><b>${s}</b>${i===d.st?'сейчас':i<d.st?'пройден':''}</div>`).join('')}</div>
 ${d.lost?`<div class="errmsg">Сделка проиграна: ${esc(d.lost)}</div>`:''}
 ${strip([['Сумма КП',c.sum?tg(c.sum):'—'],canM()?['Маржа',c.sum?tg(c.marg):'—',c.mp+'%',c.mp<S.set.floor&&c.sum?'bd':'gd']:['На этапе',(d.sd||0)+' дн.',d.sd>14?'застряла':'',d.sd>14?'bd':''],['Срок поставки',c.lead?c.lead+' дн.':'со склада'],['Следующий шаг',esc(d.next.split('·')[0]),esc((d.next.split('·')[1]||'').trim())]])}
 <div class="btns" style="margin:0 0 14px"><button class="bt" onclick="moveDeal('${d.id}',-1)">← Этап назад</button><button class="bt a" onclick="moveDeal('${d.id}',1)">Этап вперёд →</button><button class="bt p" onclick="SELD='${d.id}';go('calc')">Калькулятор КП</button><button class="bt" onclick="dealCall('${d.id}')">☎ Позвонить</button><button class="bt" onclick="dealWA('${d.id}')">WhatsApp</button><button class="bt" onclick="nextStep('${d.id}')">Следующий шаг</button>${d.st===6&&!d.proj?`<button class="bt a" onclick="toProject('${d.id}')">Создать проект</button>`:''}${d.st<6&&!d.lost?`<button class="bt d" onclick="loseDeal('${d.id}')">Проиграна</button>`:''}</div>
 <div class="g21"><div class="box"><h3>Состав КП <small>${d.kp?'последнее: '+d.kp:'КП ещё не отправлено'}</small></h3>${d.lines.length?tbl(['Позиция','>Кол-во','>Скидка','>Сумма','Наличие'],d.lines.map(l=>{const r=lineCalc(l);return `<tr><td>${esc(r.it.n)}</td><td class="r">${r.q}</td><td class="r">${r.d}%</td><td class="r">${tg(r.sum)}</td><td>${tag(r.avail,r.late?'wr':'ok')}</td></tr>`})):`<div class="wrmsg">Позиции не добавлены. <button class="bt s a" onclick="SELD='${d.id}';go('calc')">Собрать КП</button></div>`}</div>
 <div class="box"><h3>Клиент</h3><div class="kv"><span>Компания</span><b style="cursor:pointer" onclick="openClient(${cl.i})">${esc(cl.n)} →</b><span>Тип</span><div>${esc(cl.t)}</div><span>Город</span><div>${esc(cl.city)}</div><span>Контакт</span><div>${esc(cl.who)}</div><span>Телефон</span><div class="mono">${esc(cl.ph)}</div></div>${chatBox(d.cl,4)}</div></div>`;
}
function setStage(id,i){const d=dealOf(id);if(!d)return;if(i===6&&!d.lines.length){toast('Нельзя выиграть сделку без КП — сначала соберите позиции в калькуляторе.');return}d.st=i;d.sd=0;if(i===6){actInc(d.mgr,4);S.stat[d.mgr].won+=dealCalc(d).sum;S.stat[d.mgr].marg+=dealCalc(d).marg}save();build();toast(`Сделка ${id}: этап «${STG[i]}».`+(i===6?' Теперь можно создать проект — поставка, монтаж, ПНР.':''))}
function moveDeal(id,dir){const d=dealOf(id);if(!d)return;const n=Math.max(0,Math.min(6,d.st+dir));if(n===d.st){toast(dir>0?'Сделка уже выиграна.':'Это первый этап.');return}setStage(id,n)}
function dealCall(id){const d=dealOf(id);S.calls.push([TODAY.slice(0,5),d.mgr,CL(d.cl).n,'разговор по сделке '+id,5]);S.stat[d.mgr].calls++;actInc(d.mgr,0);(S.chat[d.cl]=S.chat[d.cl]||[]).push({me:1,t:'☎ Исходящий звонок, 5 мин, запись сохранена',h:'16.12 '+nowT(),ch:'call'});save();build();toast('Звонок через IP-телефонию записан в историю клиента и в KPI.')}
function dealWA(id,txt){const d=dealOf(id);actInc(d.mgr,1);(S.chat[d.cl]=S.chat[d.cl]||[]).push({me:1,t:txt||'Добрый день! Подготовили расчёт по вашей заявке, отправлю КП сегодня.',h:'16.12 '+nowT(),ch:'WA'});save();build();toast('Сообщение ушло в WhatsApp клиента и сохранилось в карточке.')}
function nextStep(id){const d=dealOf(id);openM('Следующий шаг по '+id,'Шаг попадёт в календарь менеджера.',`<label class="fld">Когда<select id="nd">${DAYS.slice(3).map(x=>`<option>${x}</option>`).join('')}</select></label><label class="fld">Что сделать<input id="nx" value="Звонок по КП, обсудить сроки поставки"></label><div class="btns"><button class="bt a" onclick="nextStep2('${id}')">Сохранить</button></div>`)}
function nextStep2(id){const d=dealOf(id),g=x=>document.getElementById(x).value;d.next=g('nd')+' · '+g('nx');S.ev.push({d:g('nd'),t:'11:00',k:'звонок',x:CL(d.cl).n+': '+g('nx'),who:d.mgr,ref:id});save();closeM();build();toast('Следующий шаг сохранён и стоит в календаре.')}
function loseDeal(id){openM('Почему проиграна '+id,'Причины отказов попадают в аналитику — видно, где теряем.',`<div class="btns">${['Цена выше конкурента','Сроки поставки','Отложили бюджет на 2027','Выбрали другое оборудование'].map(r=>`<button class="bt" onclick="loseDeal2('${id}','${r}')">${r}</button>`).join('')}</div>`)}
function loseDeal2(id,r){const d=dealOf(id);d.lost=r;save();closeM();build();toast('Сделка закрыта как проигранная: '+esc(r)+'.')}
function toProject(id){const d=dealOf(id);if(d.proj){SELP=d.proj;go('proj');return}const c=dealCalc(d);const pid='П-'+(S.seq.proj++);const st=350;const lead=Math.max(c.lead,10);S.projs.unshift({id:pid,cl:d.cl,ttl:CL(d.cl).n+' · '+d.ttl,amt:Math.round(c.total),cost:c.cost,paid:0,stg:0,start:st,plan:[[st,st+lead],[st+lead+1,st+lead+20],[st+lead+21,st+lead+30],[st+lead+31,st+lead+34],[st+lead+35,st+lead+400]],tasks:[['Заказ оборудования у поставщиков',0],['Поставка на объект',0],['Монтаж',0],['ПНР и обучение',0],['Акт сдачи',0]],used:[]});d.proj=pid;save();SELP=pid;go('proj');toast(`Проект <b>${pid}</b> создан из сделки ${id}: график поставки, монтажа и ПНР построен по срокам поставки позиций.`)}

/* ---------- карточка клиента ---------- */
function chatBox(ci,n){const m=(S.chat[ci]||[]).slice(-(n||40));return `<div class="chat" style="margin-top:10px">${m.length?m.map(x=>`<div class="msg ${x.me?'me':''}">${esc(x.t)}<small>${x.h} · ${({WA:'WhatsApp',mail:'почта',call:'звонок',tg:'Telegram',ig:'Instagram'})[x.ch]||x.ch}</small></div>`).join(''):'<div class="msg sys">Переписки пока нет</div>'}</div>`}
function openClient(i){SELC=i;go('client')}
function scClient(){
 const cl=CL(SELC)||S.cl[0];SELC=cl.i;const ds=S.deals.filter(d=>d.cl===cl.i),ps=S.projs.filter(p=>p.cl===cl.i),rs=S.reqs.filter(r=>r.cl===cl.i);
 return head(esc(cl.n),esc(cl.t)+' · '+esc(cl.city)+' · ответственный '+cl.mgr)+
 `<div class="btns" style="margin:0 0 12px"><select class="bt" onchange="openClient(+this.value)">${S.cl.map(c=>`<option value="${c.i}" ${c.i===cl.i?'selected':''}>${esc(c.n)}</option>`).join('')}</select><button class="bt" onclick="cliMsg(${cl.i},'WA')">WhatsApp</button><button class="bt" onclick="cliMsg(${cl.i},'mail')">Письмо</button><button class="bt" onclick="cliMsg(${cl.i},'call')">☎ Звонок</button><button class="bt a" onclick="newLeadFor(${cl.i})">+ Сделка</button></div>
 ${strip([['Сделок',ds.length],['Проектов',ps.length],['Купили всего',mln(ps.reduce((a,p)=>a+p.amt,0))],['Долг',mln(ps.reduce((a,p)=>a+Math.max(0,p.amt-p.paid),0)),'',ps.some(p=>p.amt>p.paid)?'bd':''],['Сервисных заявок',rs.length]])}
 <div class="g2"><div class="box"><h3>Вся переписка: WhatsApp, почта, звонки, Telegram, Instagram</h3>${chatBox(cl.i)}<div class="btns"><input id="cmsg" class="bt" style="flex:1" placeholder="Написать клиенту в WhatsApp…" value="Добрый день! Напоминаю про КП, готов ответить на вопросы."><button class="bt a" onclick="cliSend(${cl.i})">Отправить</button></div></div>
 <div><div class="box"><h3>Сделки</h3>${tbl(['№','Сделка','Этап','>Сумма'],ds.map(d=>`<tr onclick="openDeal('${d.id}')"><td>${d.id}</td><td>${esc(d.ttl)}</td><td>${d.lost?tag('проиграна','bad'):tag(STG[d.st],d.st===6?'ok':'')}</td><td class="r">${tg(dealCalc(d).sum)}</td></tr>`))}</div>
 <div class="box"><h3>Проекты и сервис</h3>${tbl(['№','Что','Статус'],ps.map(p=>`<tr onclick="openProj('${p.id}')"><td>${p.id}</td><td>${esc(p.ttl)}</td><td>${tag(PSTG[p.stg],'am')}</td></tr>`).concat(rs.map(r=>`<tr onclick="go('svc')"><td>${r.id}</td><td>${esc(r.iss)}</td><td>${tag(RST[r.st],r.st===3?'ok':'')}</td></tr>`)))}</div></div></div>`;
}
function cliMsg(i,ch){(S.chat[i]=S.chat[i]||[]).push({me:1,t:({WA:'Добрый день! Высылаю каталог оборудования и прайс.',mail:'Письмо: техническое описание ТРК и уровнемеров во вложении.',call:'☎ Исходящий звонок, 3 мин, запись сохранена'})[ch],h:'16.12 '+nowT(),ch});save();build();toast('Сохранено в истории клиента.')}
function cliSend(i){const v=(document.getElementById('cmsg')||{}).value||'Сообщение';(S.chat[i]=S.chat[i]||[]).push({me:1,t:v,h:'16.12 '+nowT(),ch:'WA'});setTimeout(()=>{(S.chat[i]=S.chat[i]||[]).push({me:0,t:'Спасибо, посмотрим и вернёмся до конца недели.',h:'16.12 '+nowT(),ch:'WA'});save();if(cur==='client')build()},1200);save();build();toast('Отправлено в WhatsApp.')}
function newLeadFor(i){newLead();setTimeout(()=>{const s=document.getElementById('lc');if(s)s.value=i},0)}
