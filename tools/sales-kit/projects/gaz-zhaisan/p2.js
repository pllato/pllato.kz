
/* ================= экраны: пульт, продажи, тендеры, объекты ================= */
let LF='all',OF='all',TH='Л-381';
const SC={};
const deb=()=>sum(D.r1.filter(a=>a.st==='Подписан заказчиком'),a=>a.sum);
const frozen=()=>sum(D.tnd.filter(t=>t.st==='Подготовка'||t.st==='Подано'),t=>t.sec)+sum(D.obj.filter(o=>o.dir==='tend'&&o.st<9),o=>o.sum*.03);
const permDays=p=>days(p.until);
const lowStock=()=>D.stk.filter(x=>x.q<x.min);
const overdue=()=>D.tasks.filter(t=>t.st<3&&days(t.due)<0);
const active=()=>D.obj.filter(o=>o.st<9);

SC.dash=()=>{
 const A=active(),port=sum(A,o=>o.sum),mar=sum(A,margin),won=D.tnd.filter(t=>t.st==='Договор'||t.st==='Победа').length,sub=D.tnd.filter(t=>t.st!=='Анализ'&&t.st!=='Подготовка').length;
 const bad=D.obj.filter(stuck),exp=D.perm.filter(p=>permDays(p)<30);
 const stg=ST.map((s,i)=>{const L=D.obj.filter(o=>o.st===i);return `<div class="tn ${L.length?'done':''}" style="cursor:pointer" onclick="OF='st${i}';go('objs')"><b>${L.length}</b>${s}<small>${L.length?mln(sum(L,o=>o.sum)):'—'}</small></div>`}).join('');
 const top=D.obj.slice().sort((a,b)=>b.sum-a.sum).slice(0,7).map(o=>`<tr class="cl" onclick="openObj('${o.id}')"><td><span class="code">${o.id}</span> ${esc(o.nm)}</td><td>${stTag(o)}</td><td class="r">${mln(o.sum)}</td><td class="r">${mln(margin(o))}</td><td class="r">${pct(margin(o),o.sum)}%</td></tr>`);
 const dl=sum(D.des,d=>d[2][0]+d[2][1])/(D.des.length*80)*100,bl=sum(D.bload,b=>b[0]+b[1])/(D.bload.length*2);
 const probs=[...bad.map(o=>[`<span class="code">${o.id}</span> ${esc(o.nm)} — стоит на этапе «${ST[o.st]}» ${o.sd} дн. при норме ${STN[o.st]}`,`openObj('${o.id}')`]),
  ...exp.map(p=>[`${esc(p.p)} — ${esc(p.doc)}: ${permDays(p)<0?'просрочено '+(-permDays(p))+' дн.':'истекает через '+permDays(p)+' дн.'}`,`go('perm')`]),
  ...overdue().slice(0,4).map(t=>[`Задача «${esc(t.t)}» — просрочена на ${-days(t.due)} дн. (${esc(t.who)})`,`go('tasks')`]),
  ...lowStock().map(x=>[`Склад: ${esc(x.n)} — ${fmt(x.q)} ${x.u} при минимуме ${fmt(x.min)}`,`go('stock')`])];
 return head('Пульт собственника','Всё, что раньше собиралось звонками и сводными таблицами: портфель по этапам, деньги, тендеры, загрузка людей и проблемы — на 22.12.2026, из одной базы.')+
 kpi([['Объектов в работе',A.length,`по 4 направлениям`],['Портфель договоров',mln(port),'₸, активные объекты'],['Ожидаемая маржа',mln(mar),pct(mar,port)+'% от портфеля','ok'],['Дебиторка',mln(deb()),'акты подписаны, не оплачены','wr'],['Тендеры: подано / выиграно',sub+' / '+won,`win-rate ${pct(won,sub)}%`],['Обеспечение заморожено',mln(frozen()),'гарантии заявок и исполнения','wr'],['Проблемных объектов',bad.length,'превышен норматив этапа',bad.length?'bad':'ok']])+
 blk('Портфель по этапам цикла',`<div class="trace">${stg}</div>`,'нажмите этап — откроется список объектов')+
 `<div class="g64">`+blk('Крупнейшие объекты: выручка и маржа',tbl(['Объект','Этап','>Договор, ₸','>Маржа, ₸','>%'],top))+
 blk('Загрузка людей',`<table class="t"><tr><td>Проектировщики, ближайшие 2 недели</td><td style="width:40%">${bar(dl,dl>95?'r':'y')}</td><td class="r">${Math.round(dl)}%</td></tr><tr><td>Бригады СМР, ближайшие 2 недели</td><td>${bar(bl,bl>95?'r':'y')}</td><td class="r">${Math.round(bl)}%</td></tr><tr><td>Свободных бригад с 4-й недели</td><td colspan="2" class="r">${D.bload.filter(b=>b[3]<60).length} из ${D.bload.length}</td></tr></table><div class="acts"><button class="bt s" onclick="go('load')">Проектировщики</button><button class="bt s" onclick="go('brig')">Бригады</button><button class="bt s" onclick="go('anl')">Вся аналитика</button></div>`)+`</div>`+
 blk('Требует решения сегодня',tbl(['Проблема',''],probs.map(p=>`<tr class="cl" onclick="${p[1]}"><td>${p[0]}</td><td class="r"><span class="small muted">открыть</span></td></tr>`)),probs.length+' пунктов')+
 hint('цифры не вводятся вручную — их собирают продажи, тендерный отдел, ПТО, прорабы со стройки и склад. Акт Р-1 подписан — дебиторка выросла; деньги пришли из 1С — уменьшилась.');
};

SC.anl=()=>{
 const byDir=Object.keys(DIR).map(k=>{const L=D.obj.filter(o=>o.dir===k);const s=sum(L,o=>o.sum),m=sum(L,margin);return `<tr><td>${DIR[k]}</td><td class="r">${L.length}</td><td class="r">${mln(s)}</td><td class="r">${mln(m)}</td><td style="width:26%">${bar(pct(m,s)*2.5,'y')}</td><td class="r">${pct(m,s)}%</td></tr>`});
 const om=D.obj.slice().sort((a,b)=>pct(margin(b),b.sum)-pct(margin(a),a.sum));
 const mx=Math.max(...om.map(o=>pct(margin(o),o.sum)));
 const cols=`<div class="cols">${om.map(o=>{const p=pct(margin(o),o.sum);return `<div title="${esc(o.nm)}"><em>${p}%</em><i class="${p<20?'r':p<28?'y':''}" style="height:${p/mx*100}%"></i></div>`}).join('')}</div><div class="cl2">${om.map(o=>`<span>${o.id.slice(2)}</span>`).join('')}</div>`;
 const conv=Object.keys(DIR).map(k=>{const L=D.leads.filter(l=>l.dir===k);const w=L.filter(l=>l.st===4).length;return `<tr><td>${DIR[k]}</td><td class="r">${L.length}</td><td class="r">${L.filter(l=>l.st>=2&&l.st!==5||l.st===4).length}</td><td class="r">${w}</td><td class="r">${pct(w,L.length)}%</td></tr>`});
 const sub=D.tnd.filter(t=>['Подано','Победа','Проигрыш','Договор'].includes(t.st)),won=sub.filter(t=>t.st!=='Проигрыш'&&t.st!=='Подано');
 const ag=[[0,30],[31,60],[61,90],[91,999]].map(([a,b])=>{const L=D.r1.filter(x=>x.st==='Подписан заказчиком'&&-days(x.d)>=a&&-days(x.d)<=b);return [a+(b>900?'+':'–'+b)+' дн.',sum(L,x=>x.sum),L.length]});
 const agm=Math.max(...ag.map(x=>x[1]),1);
 const out=D.brig.filter(b=>b.plan).map(b=>{const f=b.m[2];return `<tr><td>${b.id} · ${esc(b.fr)}</td><td class="r">${b.ppl}</td><td class="r">${fmt(f)} м</td><td class="r">${fmt(f/b.ppl)} м</td><td class="r">${b.rev[2].toLocaleString('ru-RU')} млн</td><td style="width:20%">${bar(pct(f,b.plan),f<b.plan*.8?'r':'g')}</td></tr>`});
 const cyc=[['Частный дом',48,'ТУ 12 · проект 7 · СМР 9 · пуск 6'],['Промышленный',126,'ТУ 21 · проект 34 · согласования 29 · СМР 30'],['Акимат (ИЖС, сёла)',318,'проект 96 · экспертиза 64 · тендер 38 · СМР 120'],['Квазигос (QazaqGaz)',164,'тендер 30 · проект 40 · СМР 70']];
 return head('Аналитика','Где группа зарабатывает, где теряет и где тормозит: маржа, воронки, тендеры, цикл, дебиторка, выработка и загрузка на 8 недель.')+
 kpi([['Средний цикл ТУ → пуск газа','71 дн.','частный сектор, 2026'],['Win-rate тендеров',pct(won.length,sub.length)+'%',won.length+' из '+sub.length+' поданных'],['Маржа портфеля',pct(sum(D.obj,margin),sum(D.obj,o=>o.sum))+'%','по плановой себестоимости','ok'],['Дебиторка > 30 дней',mln(ag[1][1]+ag[2][1]+ag[3][1]),'','wr'],['Просроченные допуски',D.perm.filter(p=>permDays(p)<0).length,'люди не могут выйти на объект','bad']])+
 `<div class="grid2">`+blk('Маржа по направлениям',tbl(['Направление','>Объектов','>Договоры','>Маржа','','>%'],byDir))+blk('Маржа по объектам, %',cols,'красное — ниже 20%')+`</div>`+
 `<div class="grid2">`+blk('Конверсия воронок продаж',tbl(['Направление','>Лидов','>Дошли до КП','>Договор','>Конверсия'],conv),'декабрь')+
 blk('Дебиторка по возрасту',tbl(['Возраст','','>Сумма','>Актов'],ag.map(a=>`<tr><td>${a[0]}</td><td style="width:40%">${bar(a[1]/agm*100,a[0].startsWith('0')?'g':'y')}</td><td class="r">${mln(a[1])}</td><td class="r">${a[2]}</td></tr>`)))+`</div>`+
 `<div class="grid2">`+blk('Средний цикл ТУ → пуск газа по типу заказчика',tbl(['Тип','>Дней','Где время'],cyc.map(c=>`<tr><td>${c[0]}</td><td class="r">${c[1]}</td><td class="small">${c[2]}</td></tr>`)))+
 blk('Выработка на бригаду, декабрь',tbl(['Бригада','>Чел.','>Трасса','>На чел.','>Выручка',''],out))+`</div>`+
 blk('Загрузка на 8 недель',heatMap(D.des.map(d=>[d[0],d[2].map(h=>h/40*100)]).slice(0,5).concat(D.brig.map((b,i)=>[b.id+' · '+b.fr,D.bload[i]])),'%'),'проектировщики (часы к норме 40) и бригады СМР')+
 `<div class="acts"><button class="bt" onclick="go('stuck')">Где застревают объекты</button><button class="bt" onclick="go('twin')">Аналитика тендеров</button><button class="bt" onclick="go('mkpi')">KPI менеджеров</button></div>`;
};
function heatMap(rows,u){const wk=['22.12','29.12','05.01','12.01','19.01','26.01','02.02','09.02'];
 return `<div class="tw"><div class="heat" style="grid-template-columns:minmax(170px,1.6fr) repeat(8,minmax(46px,1fr));min-width:600px"><div class="h">неделя с</div>${wk.map(w=>`<div class="h" style="text-align:center">${w}</div>`).join('')}${rows.map(r=>`<div class="h">${esc(r[0])}</div>`+r[1].map(v=>`<div class="${v>105?'l4':v>90?'l3':v>70?'l2':v>30?'l1':'l0'}">${Math.round(v)}</div>`).join('')).join('')}</div></div><div class="small muted" style="margin-top:6px">значения — ${u} загрузки; красное — перегруз, светлое — простаивает</div>`}

SC.stuck=()=>{
 const rows=ST.map((s,i)=>{const L=D.obj.filter(o=>o.st===i);const av=L.length?Math.round(sum(L,o=>o.sd)/L.length):0;const ov=L.filter(stuck).length;return `<tr class="${ov?'hl':''}"><td>${String(i+1).padStart(2,'0')} ${s}</td><td class="r">${L.length}</td><td class="r">${av}</td><td class="r">${STN[i]}</td><td style="width:26%">${bar(STN[i]?av/STN[i]*50:0,av>STN[i]?'r':'g')}</td><td class="r">${ov?dot('bad',ov):'—'}</td></tr>`});
 const why={'Согласования':'ждём госэкспертизу / ГРО / архитектуру','ТУ от ГРО':'ГРО не выдал ТУ, нужен звонок или жалоба','СМР':'нет материала или бригады','Проектирование':'перегружен проектировщик','Договор':'заказчик не подписал'};
 const L=D.obj.filter(stuck).sort((a,b)=>b.sd/STN[b.st]-a.sd/STN[a.st]);
 return head('Где застревают объекты','Каждый этап имеет норматив в днях. Система сама считает, сколько объект стоит на этапе, и поднимает его наверх, когда норматив превышен.')+
 blk('Этапы: сколько объектов и сколько дней стоят',tbl(['Этап','>Объектов','>Ср. дней','>Норма','','>Сверх нормы'],rows))+
 blk('Объекты сверх норматива',tbl(['Объект','Этап','>Дней / норма','Типичная причина','Ответственный',''],L.map(o=>`<tr><td><span class="code">${o.id}</span> ${esc(o.nm)}<div class="small muted">${esc(o.reg)}</div></td><td>${ST[o.st]}</td><td class="r st bad">${o.sd} / ${STN[o.st]}</td><td class="small">${why[ST[o.st]]||'—'}</td><td class="small">${esc(o.gip!=='—'?o.gip:o.fr)}</td><td class="r"><button class="bt s" onclick="stuckTask('${o.id}')">Поставить задачу</button> <button class="bt s" onclick="openObj('${o.id}')">Открыть</button></td></tr>`)),L.length+' объектов')+
 hint('собственник не спрашивает «как там Шиели?» — он видит, что ПСД 64 дня на экспертизе при норме 30, и одной кнопкой ставит задачу ГИПу со сроком.');
};
function stuckTask(id){const o=OB(id);D.tasks.unshift({id:'З-'+(600+D.tasks.length),t:'Разблокировать: '+o.nm+' (этап «'+ST[o.st]+'»)',dept:o.st>=6?'СМР':'Проект',who:o.gip!=='—'?o.gip:o.fr,obj:id,due:addD(2),st:0});save();toast('Задача поставлена: <b>'+esc(o.gip!=='—'?o.gip:o.fr)+'</b>, срок '+dt(addD(2))+'. Видна в «Задачах» и на пульте.')}

/* ---------- продажи ---------- */
SC.leads=()=>{
 const L=D.leads.filter(l=>LF==='all'||l.dir===LF).filter(l=>role!=='Менеджер продаж'||l.mgr==='Данияр Мухамеджанов');
 const f=[['all','Все'],...Object.entries(DIR)].map(([k,n])=>`<button class="bt s ${LF===k?'k':''}" onclick="LF='${k}';build()">${n}</button>`).join('');
 return head('Лиды и заявки','Все обращения — WhatsApp, звонки, сайт, 2ГИС, письма акиматов — попадают в одну ленту с направлением, менеджером и суммой. Частники и юрлица раздельно.')+
 kpi([['Новых сегодня',D.leads.filter(l=>l.d==='2026-12-22').length],['В работе',D.leads.filter(l=>l.st>0&&l.st<4).length],['КП без ответа > 5 дней',D.leads.filter(l=>l.st===2&&days(l.d)<-5).length,'нужно дожать','wr'],['Договоров в декабре',D.leads.filter(l=>l.st===4).length,mln(sum(D.leads.filter(l=>l.st===4),l=>l.est))+' ₸','ok']])+
 `<div class="acts">${f}<span style="flex:1"></span><button class="bt y" onclick="newLead()">Новый лид</button></div>`+
 tbl(['№','Клиент','Тип','Источник','Направление','Менеджер','Этап','>Сумма'],L.map(l=>`<tr class="cl" onclick="leadCard('${l.id}')"><td class="code">${l.id}</td><td><b>${esc(l.nm)}</b><div class="small muted">${esc(l.reg)} · ${esc(l.note)}</div></td><td class="small">${l.kind}</td><td class="small">${l.src}</td><td class="small">${DIR[l.dir]}</td><td class="small">${esc(l.mgr)}</td><td>${dot(l.st===4?'ok':l.st===5?'bad':l.st===0?'bl':'wr',FUN[l.st])}</td><td class="r">${tg(l.est)}</td></tr>`))+
 hint('нажмите на строку — карточка лида: перевести по этапу, открыть переписку, посчитать КП, а после договора — одной кнопкой создать объект и запросить ТУ.');
};
function newLead(){openM('Новый лид','заявка попадёт в ленту и к менеджеру',`<div class="fm"><label>Клиент<input id="nl-n" value="Ибраева Сауле"></label><label>Телефон<input id="nl-p" value="+7 707 *** 14 52"></label><label>Тип<select id="nl-k">${KIND.map(k=>`<option>${k}</option>`).join('')}</select></label><label>Направление<select id="nl-d">${Object.entries(DIR).map(([k,n])=>`<option value="${k}" ${k==='turn'?'selected':''}>${n}</option>`).join('')}</select></label><label>Населённый пункт<input id="nl-r" value="Талгар"></label><label>Менеджер<select id="nl-m">${MG.map(m=>`<option>${m}</option>`).join('')}</select></label></div><button class="bt y" onclick="addLead()">Добавить</button>`)}
function addLead(){const v=i=>document.getElementById(i).value;D.leads.unshift({id:'Л-'+(382+D.leads.length-16),nm:v('nl-n'),ph:v('nl-p'),kind:v('nl-k'),src:'Звонок',dir:v('nl-d'),reg:v('nl-r'),mgr:v('nl-m'),st:0,est:1e6,d:'2026-12-22',note:'Создан вручную'});save();closeM();build();toast('Лид добавлен и назначен: <b>'+esc(v('nl-m'))+'</b>.')}
function leadCard(id){const l=D.leads.find(x=>x.id===id);openM(esc(l.nm),l.id+' · '+DIR[l.dir]+' · '+esc(l.mgr),
 `<table class="t"><tr><td>Телефон</td><td>${esc(l.ph)}</td></tr><tr><td>Тип / источник</td><td>${l.kind} · ${l.src}</td></tr><tr><td>Где</td><td>${esc(l.reg)}</td></tr><tr><td>Комментарий</td><td>${esc(l.note)}</td></tr><tr><td>Оценка</td><td class="r">${tg(l.est)}</td></tr></table>
 <div class="trace" style="margin-top:12px">${FUN.slice(0,5).map((f,i)=>`<div class="tn ${i<l.st&&l.st!==5?'done':i===l.st?'now':''}"><b>${i+1}</b>${f}</div>`).join('')}</div>
 <div class="acts">${l.st<4?`<button class="bt y" onclick="leadNext('${id}')">Следующий этап: ${FUN[l.st+1]}</button>`:''}${l.st===4&&!l.obj?`<button class="bt y" onclick="leadToObj('${id}')">Создать объект и запросить ТУ</button>`:''}${l.obj?`<button class="bt" onclick="closeM();openObj('${l.obj}')">Объект ${l.obj}</button>`:''}<button class="bt" onclick="D.calc.cl='${esc(l.nm)}';closeM();go('calc')">Калькулятор КП</button><button class="bt" onclick="TH='${id}';closeM();go('comm')">Переписка</button>${l.st<4?`<button class="bt" onclick="leadLost('${id}')">Отказ</button>`:''}</div>`)}
function leadNext(id){const l=D.leads.find(x=>x.id===id);l.st=Math.min(4,l.st+1);save();closeM();build();toast(`${esc(l.nm)}: этап «${FUN[l.st]}».`)}
function leadLost(id){const l=D.leads.find(x=>x.id===id);l.st=5;l.note='Отказ: причина указана менеджером';save();closeM();build();toast('Отказ записан — попадёт в анализ причин потерь.')}
function leadToObj(id){const l=D.leads.find(x=>x.id===id);const oid='О-'+D.seq++;const s=l.est;
 D.obj.push({id:oid,nm:(l.kind==='Частный дом'?'Частный дом, ':'')+l.reg+(l.kind==='Частный дом'?'':' — '+l.nm),cl:l.nm,kind:l.kind,reg:'Алматинская обл., '+l.reg,dir:l.dir,st:1,sd:0,sum:s,cp:Math.round(s*.7),cf:0,paid:Math.round(s*.1),gip:'Айжан Ермекова',fr:'Ринат Галиев',br:'Бр-4',len:l.dir==='turn'?42:500,prog:0,doc:DOCS.map(()=>0),ph:0,hist:[['22.12','Создан из лида '+l.id+', запрос ТУ в QazaqGaz Аймақ']]});
 l.obj=oid;D.sc.obj=oid;D.tasks.unshift({id:'З-'+(600+D.tasks.length),t:'Получить ТУ от ГРО: '+l.nm,dept:'Продажи',who:l.mgr,obj:oid,due:addD(10),st:0});save();closeM();cur='obj';build();toast(`Объект <b>${oid}</b> создан, заявка на ТУ отправлена, задача у ${esc(l.mgr)}.`)}

SC.funnel=()=>{
 return head('Воронки по направлениям','Четыре разные воронки: у частника цикл 2–3 недели, у акимата — месяцы и бюджет следующего года, у тендера — свои этапы, у ТО — годовой договор.')+
 `<div class="grid2">`+Object.entries(DIR).map(([k,n])=>{const L=D.leads.filter(l=>l.dir===k);const mx=Math.max(1,L.length);
  const rows=FUN.map((f,i)=>{const c=L.filter(l=>i===5?l.st===5:l.st>=i&&l.st!==5).length;return `<tr><td>${f}</td><td style="width:45%">${bar(c/mx*100,i===5?'r':i===4?'g':'y')}</td><td class="r">${c}</td><td class="r">${mln(sum(L.filter(l=>l.st===i),l=>l.est))}</td></tr>`});
  return blk(n,tbl(['Этап','','>Лидов','>Сумма'],rows),`конверсия в договор ${pct(L.filter(l=>l.st===4).length,L.length)}%`)}).join('')+`</div>`+
 blk('Почему теряем',tbl(['Причина','>Случаев','Что делаем'],[['Дорого: ушли к частнику без проекта',7,'В КП показывать, что без проекта ГРО не пустит газ'],['Нет ТУ: сеть не построена',4,'Перевод в лиды «Акимат-программа» на 2027'],['Долго ответили (> 1 часа)',3,'Авто-назначение и таймер реакции в WhatsApp'],['Выбрали по тендеру конкурента',2,'Анализ цен победителей — раздел «Тендеры»']].map(r=>`<tr><td>${r[0]}</td><td class="r">${r[1]}</td><td class="small">${r[2]}</td></tr>`)),'за 3 месяца')+
 hint('переход по этапу — кнопкой в карточке лида. РОП видит, на каком этапе «пухнет» воронка у каждого менеджера.');
};

function calcItems(){const c=D.calc;const r=[];
 if(+c.tu)r.push(['Сбор документов и получение ТУ в ГРО',1,'усл.',PRICE.tu]);
 if(+c.proj)r.push(['Проект газоснабжения (ГСН+ГСВ), согласование в ГРО',1,'компл.',PRICE.proj]);
 r.push(['Газопровод ПЭ100 подземный, с землёй и засыпкой',+c.len,'м',PRICE.pe]);
 if(+c.st)r.push(['Газопровод стальной надземный, с окраской',+c.st,'м',PRICE.st]);
 if(+c.vvod)r.push(['Ввод в дом (цокольный ввод, кран, футляр)',+c.vvod,'шт',PRICE.vvod]);
 if(+c.cnt)r.push(['Счётчик газа G4 с установкой и пломбировкой',+c.cnt,'шт',PRICE.cnt]);
 if(+c.dev)r.push(['Подключение котла / плиты',+c.dev,'шт',PRICE.dev]);
 if(+c.grp)r.push(['ГРПШ-400 с монтажом и пусконаладкой',+c.grp,'шт',PRICE.grp]);
 r.push(['Испытания, исполнительная документация, пуск газа',1,'компл.',PRICE.isp]);return r}
SC.calc=()=>{const c=D.calc,it=calcItems(),tot=sum(it,x=>x[1]*x[3]),cost=Math.round(tot*.69);
 const inp=(k,l)=>`<label>${l}<input type="number" min="0" value="${c[k]}" onchange="D.calc.${k}=this.value;save();build()"></label>`;
 return head('Калькулятор КП','Менеджер вводит метры трассы, ввод, ГРПШ, счётчики — КП по утверждённым расценкам собирается сразу, с себестоимостью и маржой для РОПа.')+
 `<div class="g64"><div>`+blk('Параметры',`<div class="fm"><label>Клиент<input value="${esc(c.cl)}" onchange="D.calc.cl=this.value;save()"></label>${inp('len','Трасса ПЭ подземная, м')}${inp('st','Стальной надземный, м')}${inp('vvod','Вводы, шт')}${inp('cnt','Счётчики G4, шт')}${inp('dev','Котёл/плита, шт')}${inp('grp','ГРПШ, шт')}<label>Проект<select onchange="D.calc.proj=this.value;save();build()"><option value="1" ${+c.proj?'selected':''}>да</option><option value="0" ${+c.proj?'':'selected'}>нет, есть свой</option></select></label><label>ТУ<select onchange="D.calc.tu=this.value;save();build()"><option value="1" ${+c.tu?'selected':''}>получаем мы</option><option value="0" ${+c.tu?'':'selected'}>у клиента есть</option></select></label></div>`)+
 blk('Смета КП',tbl(['Работа / материал','>Кол-во','>Цена','>Сумма'],it.map(x=>`<tr><td>${x[0]}</td><td class="r">${fmt(x[1])} ${x[2]}</td><td class="r">${fmt(x[3])}</td><td class="r">${fmt(x[1]*x[3])}</td></tr>`).concat([`<tr class="tot"><td>Итого для клиента</td><td></td><td></td><td class="r">${tg(tot)}</td></tr>`])))+`</div><div>`+
 blk('Для РОПа (клиент не видит)',`<table class="t"><tr><td>Себестоимость по нормам</td><td class="r">${tg(cost)}</td></tr><tr><td>Маржа</td><td class="r st ok">${tg(tot-cost)}</td></tr><tr><td>Маржа, %</td><td class="r">${pct(tot-cost,tot)}%</td></tr><tr><td>Срок «под ключ»</td><td class="r">${+c.grp?'45–60':'25–35'} дн.</td></tr><tr><td>Скидка без согласования РОПа</td><td class="r">до 5%</td></tr></table>`)+
 `<div class="acts"><button class="bt y" onclick="kpPreview()">Сформировать КП</button><button class="bt" onclick="kpSend()">Отправить в WhatsApp</button></div>`+
 `<div class="note">Расценки за метр, ввод, ГРПШ и счётчик задаёт руководитель в справочнике. Менеджер не может поставить цену ниже минимальной — только через согласование РОПа.</div></div></div>`};
function kpPreview(){const it=calcItems(),tot=sum(it,x=>x[1]*x[3]);openM('Коммерческое предложение','ГИС Монтаж → '+esc(D.calc.cl),`<p class="small muted" style="margin-bottom:8px">Газификация «под ключ»: от ТУ до пуска газа. Цены действительны 14 дней.</p>${tbl(['Позиция','>Кол-во','>Сумма, ₸'],it.map(x=>`<tr><td>${x[0]}</td><td class="r">${fmt(x[1])} ${x[2]}</td><td class="r">${fmt(x[1]*x[3])}</td></tr>`).concat([`<tr class="tot"><td>Итого</td><td></td><td class="r">${fmt(tot)}</td></tr>`]))}<p class="small" style="margin-top:8px">Оплата: 50% аванс, 50% после пуска газа. Гарантия на монтаж 24 месяца.</p><div class="acts"><button class="bt y" onclick="kpSend()">Отправить клиенту</button></div>`)}
function kpSend(){const it=calcItems(),tot=sum(it,x=>x[1]*x[3]);let th=D.msg.find(m=>m.id==='Л-381');th.items.push(['out','КП на '+tg(tot)+' во вложении (PDF). Цена держится 14 дней. Когда удобно выехать на замер?','сейчас']);const l=D.leads.find(x=>x.id==='Л-381');if(l&&l.st<2){l.st=2;l.est=tot}save();closeM();build();toast('КП отправлено в WhatsApp клиенту, лид переведён на этап «КП отправлено».')}

SC.comm=()=>{const th=D.msg.find(m=>m.id===TH)||D.msg[0];const l=D.leads.find(x=>x.id===th.id);
 return head('WhatsApp и звонки','Переписка с клиентами и звонки телефонии привязаны к лиду. Руководитель видит всё, пропущенные звонки поднимаются наверх.')+
 `<div class="g64"><div>`+blk('Переписка: '+esc(l?l.nm:th.id),`<div style="background:var(--sheet);border:1px solid var(--line2);padding:12px;max-height:360px;overflow:auto">${th.items.map(m=>`<div style="display:flex;justify-content:${m[0]==='out'?'flex-end':'flex-start'};margin-bottom:8px"><div style="max-width:78%;padding:7px 10px;background:${m[0]==='out'?'var(--gasl)':'#fff'};border:1px solid var(--line)">${esc(m[1])}<div class="small muted" style="text-align:right">${m[2]}</div></div></div>`).join('')}</div>
 <div class="acts"><input id="wa" style="flex:1;min-width:180px;border:1px solid var(--line2);padding:7px" value="Добрый день! Замерщик приедет завтра с 10 до 12."><button class="bt y" onclick="waSend()">Отправить</button></div>
 <div class="acts"><button class="bt s" onclick="document.getElementById('wa').value='Подскажите, есть ли у вас технические условия от газовой службы?'">Шаблон: ТУ</button><button class="bt s" onclick="document.getElementById('wa').value='Направляем КП. Цена держится 14 дней, аванс 50%.'">Шаблон: КП</button><button class="bt s" onclick="document.getElementById('wa').value='Пуск газа назначен. Представитель ГРО будет на объекте.'">Шаблон: пуск</button></div>`,'WhatsApp')+`</div><div>`+
 blk('Диалоги',tbl(['Клиент','Последнее'],D.msg.map(m=>{const ll=D.leads.find(x=>x.id===m.id);const last=m.items[m.items.length-1];return `<tr class="cl ${m.id===TH?'hl':''}" onclick="TH='${m.id}';build()"><td><b>${esc(ll?ll.nm:m.id)}</b></td><td class="small">${last[0]==='in'?dot('wr','ждёт ответа'):dot('ok','отвечено')}</td></tr>`})))+`</div></div>`+
 blk('Звонки сегодня',tbl(['Время','Менеджер','Клиент','Тип','>Длит.','Итог'],D.calls.map(c=>`<tr class="${c[4]==='—'?'hl':''}"><td class="code">${c[0]}</td><td class="small">${c[1]}</td><td>${esc(c[2])}</td><td class="small">${c[3]}</td><td class="r">${c[4]}</td><td class="small">${c[4]==='—'?dot('bad',c[5]):esc(c[5])}</td></tr>`)),'запись разговора в карточке лида');};
function waSend(){const v=document.getElementById('wa').value;if(!v)return;const th=D.msg.find(m=>m.id===TH)||D.msg[0];th.items.push(['out',v,'сейчас']);save();build();toast('Сообщение отправлено из CRM — история сохранится в карточке клиента.')}

SC.mkpi=()=>{const base=[[86,9,6,3,4.1],[74,11,8,3,3.7],[92,8,6,2,61.8],[68,7,5,3,2.9],[71,8,5,2,2.6],[55,5,4,2,7.2],[49,6,3,0,0],[60,5,4,1,14.5],[58,6,4,1,1.05],[52,4,3,1,61]];
 const rows=MG.map((m,i)=>{const b=base[i];const plan=i===0?40:i===2||i===9?50:8;const p=pct(b[4],plan);return `<tr><td>${m}${i===0?' <span class="small muted">(РОП)</span>':''}</td><td class="r">${b[0]}</td><td class="r">${D.leads.filter(l=>l.mgr===m).length+b[1]}</td><td class="r">${b[2]}</td><td class="r">${b[3]}</td><td class="r">${pct(b[3],b[1])}%</td><td class="r">${b[4].toLocaleString('ru-RU')} млн</td><td style="width:15%">${bar(p,p<60?'r':p<90?'y':'g')}</td><td class="r">${p}%</td><td class="r">${[4,6,9,12,7,22,48,11,8,15][i]} мин</td></tr>`});
 return head('KPI менеджеров','10 менеджеров: звонки, лиды, КП, договоры, выручка к плану и скорость реакции на заявку. Всё считается из CRM и телефонии — без отчётов в Excel.')+
 kpi([['План отдела, декабрь','200 млн ₸','с тендерными лотами'],['Факт',sum(base,b=>b[4]).toLocaleString('ru-RU',{maximumFractionDigits:1})+' млн ₸',pct(sum(base,b=>b[4]),200)+'% плана','wr'],['Средняя реакция на лид','16 мин','цель — до 10'],['Пропущенных без перезвона',1,'больше 2 часов','bad']])+
 tbl(['Менеджер','>Звонков','>Лидов','>КП','>Договоров','>Конв.','>Выручка','','>План','>Реакция'],rows)+
 hint('у Нуржана Ибраева 0 договоров и реакция 48 минут — РОП видит это в середине месяца, а не в отчёте после.');
};

/* ---------- тендеры ---------- */
const tst=t=>({Анализ:'bl',Подготовка:'wr',Подано:'wr',Победа:'ok',Договор:'ok',Проигрыш:'bad'}[t.st]);
SC.tenders=()=>{const act=D.tnd.filter(t=>['Анализ','Подготовка','Подано'].includes(t.st));
 return head('Реестр лотов','Лоты с goszakup.gov.kz и zakup.sk.kz (Самрук-Қазына): сроки подачи, обеспечение, готовность документов и итоги — в одном реестре.')+
 kpi([['Лотов в работе',act.length],['Ближайший дедлайн',act.length?Math.min(...act.map(t=>days(t.dl)))+' дн.':'—','','wr'],['Сумма активных лотов',mln(sum(act,t=>t.sum))],['Обеспечение заявок',mln(sum(act,t=>t.sec)),'банковские гарантии'],['Выиграно за год',D.tnd.filter(t=>t.st==='Договор'||t.st==='Победа').length+' лотов',mln(sum(D.tnd.filter(t=>t.st==='Договор'||t.st==='Победа'),t=>t.our))+' ₸','ok']])+
 `<div class="acts"><button class="bt y" onclick="addLot()">Добавить лот по номеру</button></div>`+
 tbl(['№ лота','Площадка','Предмет','Заказчик','>Сумма','Срок подачи','Документы','Статус'],D.tnd.map(t=>{const d=days(t.dl),dc=sum(t.doc);return `<tr class="cl" onclick="openLot('${t.id}')"><td class="code">${t.no}</td><td class="small">${t.pl}</td><td><b>${esc(t.t)}</b>${t.res?`<div class="small muted">${esc(t.res)}</div>`:''}</td><td class="small">${esc(t.cust)}</td><td class="r">${mln(t.sum)}</td><td class="small">${dt(t.dl)}${d>=0&&['Анализ','Подготовка'].includes(t.st)?`<div class="st ${d<4?'bad':'wr'}">осталось ${d} дн.</div>`:''}</td><td style="min-width:90px">${bar(dc/8*100,dc===8?'g':'y')}<span class="small">${dc}/8</span></td><td>${dot(tst(t),t.st)}</td></tr>`}));};
function addLot(){openM('Добавить лот','номер объявления с goszakup.gov.kz',`<div class="fm"><label>Номер объявления<input id="ln" value="14671530-ОК1"></label></div><button class="bt y" onclick="addLot2()">Загрузить данные лота</button><p class="small muted" style="margin-top:8px">В рабочей системе данные подтягиваются по API портала госзакупок: предмет, заказчик, сумма, сроки, размер обеспечения.</p>`)}
function addLot2(){const n=document.getElementById('ln').value;const id='Т-'+(49+D.tnd.length-11);D.tnd.unshift({id,no:n,pl:'goszakup.gov.kz',t:'Газоснабжение с. Кошмамбет, Карасайский р-н',cust:'ГУ «Отдел строительства Карасайского района»',sum:154e6,dl:addD(12),sec:1.54e6,st:'Анализ',doc:[1,1,1,0,0,0,0,0],our:0,res:''});save();closeM();openLot(id);toast('Лот загружен, документы из базы проставлены автоматически.')}
function openLot(id){D.sc.lot=id;cur='lot';build();window.scrollTo(0,0)}
SC.lot=()=>{const t=D.tnd.find(x=>x.id===D.sc.lot)||D.tnd[0];const dc=sum(t.doc),d=days(t.dl);
 const prep=['Анализ','Подготовка'].includes(t.st);
 return head(esc(t.t),`${t.no} · ${t.pl} · ${esc(t.cust)}`)+
 kpi([['Сумма лота',mln(t.sum)+' ₸'],['Обеспечение заявки (1%)',tg(t.sec)],['Срок подачи',dt(t.dl),prep?(d>=0?'осталось '+d+' дн.':'срок прошёл'):'',d<4&&prep?'bad':''],['Документы',dc+' из 8','',dc===8?'ok':'wr'],['Статус',t.st,t.res||'']])+
 `<div class="grid2"><div>`+blk('Чек-лист документов заявки',TDOCS.map((x,i)=>`<div class="chk ${t.doc[i]?'on':''}" onclick="lotDoc('${t.id}',${i})"><div class="bx"></div><span>${x}${i===3?' <span class="small muted">— подтягивается из HR: допуски действующие</span>':''}</span></div>`).join(''),'нажмите, чтобы отметить')+`</div><div>`+
 blk('Действия',`<div class="acts" style="flex-direction:column;align-items:flex-start">${prep?`<button class="bt" onclick="lotAll('${t.id}')">Подтянуть документы из базы</button><button class="bt y" onclick="lotSubmit('${t.id}')">Подать заявку</button>`:''}${t.st==='Подано'?`<button class="bt y" onclick="lotWin('${t.id}')">Итоги: победа</button><button class="bt" onclick="lotLose('${t.id}')">Итоги: проигрыш</button>`:''}${t.st==='Победа'?`<button class="bt y" onclick="lotToObj('${t.id}')">Подписать договор и создать объект</button>`:''}${t.obj?`<button class="bt" onclick="openObj('${t.obj}')">Объект ${t.obj}</button>`:''}</div>`)+
 blk('Деньги лота',`<table class="t"><tr><td>Обеспечение заявки</td><td class="r">${tg(t.sec)}</td></tr><tr><td>Обеспечение исполнения (3%)</td><td class="r">${tg(t.sum*.03)}</td></tr><tr><td>Комиссия банка за гарантии</td><td class="r">${tg(t.sum*.03*.025+t.sec*.02)}</td></tr><tr><td>Наша цена</td><td class="r">${t.our?tg(t.our):'—'}</td></tr></table>`)+`</div></div>`+
 hint('тендерный специалист не собирает справки заново: регистрация, лицензия, опыт, ИТР и сварщики с действующими допусками берутся из базы. Если у сварщика истёк допуск — система предупредит до подачи (лот Т-41 проиграли именно так).');};
function lotDoc(id,i){const t=D.tnd.find(x=>x.id===id);t.doc[i]=t.doc[i]?0:1;if(t.st==='Анализ')t.st='Подготовка';save();build()}
function lotAll(id){const t=D.tnd.find(x=>x.id===id);t.doc=t.doc.map(()=>1);t.st='Подготовка';save();build();toast('Все 8 документов собраны: справки, лицензия, опыт, ИТР, гарантия оформлена.')}
function lotSubmit(id){const t=D.tnd.find(x=>x.id===id);if(sum(t.doc)<8){toast('Нельзя подать: не хватает '+(8-sum(t.doc))+' документов. Заявку бы отклонили.');return}t.st='Подано';t.our=Math.round(t.sum*.952);save();build();toast('Заявка подана на '+esc(t.pl)+', цена '+mln(t.our)+' ₸. Обеспечение заморожено до итогов.')}
function lotWin(id){const t=D.tnd.find(x=>x.id===id);t.st='Победа';t.res='Победа, снижение 4,8%';save();build();toast('Победа! Следующий шаг — договор и объект.')}
function lotLose(id){const t=D.tnd.find(x=>x.id===id);t.st='Проигрыш';t.res='Проигрыш по цене';save();build();toast('Итог записан — попадёт в аналитику тендеров.')}
function lotToObj(id){const t=D.tnd.find(x=>x.id===id);const oid='О-'+D.seq++;
 D.obj.push({id:oid,nm:t.t,cl:t.cust,kind:'Акимат',reg:'Алматинская обл., Карасайский р-н',dir:'tend',st:1,sd:0,sum:t.our,cp:Math.round(t.our*.83),cf:0,paid:Math.round(t.our*.3),gip:'Владимир Ким',fr:'—',br:'—',len:9800,prog:0,doc:DOCS.map(()=>0),ph:0,hist:[['22.12','Создан из тендера '+t.no+'; аванс 30% по договору']]});
 t.st='Договор';t.obj=oid;save();openObj(oid);toast(`Договор подписан, объект <b>${oid}</b> в портфеле, аванс 30% ожидается.`)}

SC.twin=()=>{const sub=D.tnd.filter(t=>['Подано','Победа','Проигрыш','Договор'].includes(t.st)),w=sub.filter(t=>t.st==='Победа'||t.st==='Договор');
 const by=(f,n)=>{const S=sub.filter(f),W=S.filter(t=>t.st==='Победа'||t.st==='Договор');return `<tr><td>${n}</td><td class="r">${S.length}</td><td class="r">${W.length}</td><td style="width:30%">${bar(pct(W.length,S.length),'g')}</td><td class="r">${pct(W.length,S.length)}%</td></tr>`};
 return head('Аналитика тендеров','Сколько подаём, сколько выигрываем, на каких лотах и почему проигрываем — чтобы тендерный отдел шёл туда, где побеждаем.')+
 kpi([['Подано за год',sub.length],['Выиграно',w.length,mln(sum(w,t=>t.our))+' ₸','ok'],['Win-rate',pct(w.length,sub.length)+'%'],['Средн. снижение у победителей','5,2%','наше — 5,1%'],['Обеспечение заморожено',mln(frozen()),'заявки и исполнение','wr']])+
 `<div class="grid2">`+blk('Win-rate по типу лота',tbl(['Тип','>Подано','>Победы','','>%'],[by(t=>/ПСД/.test(t.t),'Проектирование (ПСД)'),by(t=>!/ПСД/.test(t.t)&&/goszakup/.test(t.pl),'СМР, госзакуп'),by(t=>/sk\.kz/.test(t.pl),'Самрук-Қазына / QazaqGaz')]))+
 blk('Win-rate по сумме лота',tbl(['Сумма','>Подано','>Победы','','>%'],[by(t=>t.sum<50e6,'до 50 млн'),by(t=>t.sum>=50e6&&t.sum<200e6,'50–200 млн'),by(t=>t.sum>=200e6,'больше 200 млн')]))+`</div>`+
 blk('Почему проигрываем',tbl(['Лот','Причина','Вывод'],D.tnd.filter(t=>t.st==='Проигрыш').map(t=>`<tr><td>${esc(t.t)}</td><td class="small">${esc(t.res)}</td><td class="small">${/допуск/.test(t.res)?'Контроль допусков в HR связан с тендером — не повторится':'Большие СМР-лоты: конкуренты снижают на 9–10%, наша себестоимость не позволяет'}</td></tr>`)))+
 hint('видно, что ПСД и лоты QazaqGaz выигрываем стабильно, а крупные СМР-лоты больше 200 млн — нет. Это решение собственника, куда вкладывать время тендерного отдела.');};

/* ---------- объекты ---------- */
function openObj(id){D.sc.obj=id;cur='obj';build();window.scrollTo(0,0)}
SC.objs=()=>{const fl=o=>OF==='all'||OF===o.dir||OF==='st'+o.st||(OF==='bad'&&stuck(o));
 const L=D.obj.filter(fl);
 const f=[['all','Все'],...Object.entries(DIR),['bad','Проблемные']].map(([k,n])=>`<button class="bt s ${OF===k?'k':''}" onclick="OF='${k}';build()">${n}</button>`).join('');
 return head('Портфель объектов','Каждый объект — частный дом, ИЖС-массив, промышленный цех или лот акимата — проходит один и тот же цикл от заявки до пуска газа и гарантии.')+
 `<div class="acts">${f}${OF.startsWith('st')?`<span class="small muted" style="align-self:center">этап: ${ST[+OF.slice(2)]}</span>`:''}</div>`+
 tbl(['Объект','Заказчик','Направление','Этап','>Договор','>Оплачено','>Маржа','СМР'],L.map(o=>`<tr class="cl" onclick="openObj('${o.id}')"><td><span class="code">${o.id}</span> <b>${esc(o.nm)}</b><div class="small muted">${esc(o.reg)}</div></td><td class="small">${esc(o.cl)}</td><td class="small">${DIR[o.dir]}</td><td>${stTag(o)}</td><td class="r">${mln(o.sum)}</td><td class="r">${pct(o.paid,o.sum)}%</td><td class="r">${pct(margin(o),o.sum)}%</td><td style="min-width:70px">${o.st>=6?bar(o.prog,'y')+'<span class="small">'+o.prog+'%</span>':'<span class="small muted">—</span>'}</td></tr>`))+
 `<div class="small muted" style="margin-top:8px">Итого: ${L.length} объектов, ${mln(sum(L,o=>o.sum))} ₸ по договорам, ${mln(sum(L,margin))} ₸ плановой маржи.</div>`};
SC.obj=()=>{const o=OB(D.sc.obj)||D.obj[0];const dc=sum(o.doc);const mat=D.stk.filter(x=>x.site[o.id]>0);
 const tr=ST.map((s,i)=>`<div class="tn ${i<o.st?'done':i===o.st?'now':''}"><b>${i+1}</b>${s}${i===o.st?`<small>${o.sd} дн. / ${STN[i]}</small>`:''}</div>`).join('');
 const tk=D.tasks.filter(t=>t.obj===o.id);const acts=D.r1.filter(a=>a.obj===o.id);
 return head(`<span class="code" style="font-size:16px">${o.id}</span> ${esc(o.nm)}`,`${esc(o.cl)} · ${esc(o.reg)} · ${DIR[o.dir]} · ${o.kind}`)+
 `<div class="trace">${tr}</div>`+
 `<div class="acts">${o.st<9?`<button class="bt y" onclick="advance('${o.id}')">Перевести на этап «${ST[o.st+1]}»</button>`:''}<button class="bt" onclick="go('pto')">Исполнительная документация (${dc}/8)</button><button class="bt" onclick="D.sc.obj='${o.id}';go('cost')">Себестоимость</button><button class="bt" onclick="objTask('${o.id}')">Поставить задачу</button></div>`+
 kpi([['Договор',mln(o.sum)+' ₸'],['Себестоимость план / факт',mln(o.cp)+' / '+mln(o.cf)],['Маржа план',pct(margin(o),o.sum)+'%',tg(margin(o)),'ok'],['Оплачено',pct(o.paid,o.sum)+'%',tg(o.paid)],['СМР выполнено',o.prog+'%',fmt(o.len)+' м трассы'],['Фото со стройки',o.ph,'с геометкой и датой']])+
 `<div class="grid3">`+blk('Команда',`<table class="t"><tr><td>ГИП</td><td>${esc(o.gip)}</td></tr><tr><td>Прораб</td><td>${esc(o.fr)}</td></tr><tr><td>Бригада</td><td>${esc(o.br)}</td></tr><tr><td>Менеджер / тендер</td><td>${o.dir==='tend'?'Гульнар Әбдірова':'Данияр Мухамеджанов'}</td></tr></table>`)+
 blk('Материалы на объекте',tbl(['Материал','>Остаток'],mat.map(x=>`<tr><td class="small">${esc(x.n)}</td><td class="r">${fmt(x.site[o.id])} ${x.u}</td></tr>`)))+
 blk('Акты Р-1',tbl(['Акт','>Сумма','Статус'],acts.map(a=>`<tr><td class="small">${a.id} · ${a.per}</td><td class="r">${mln(a.sum)}</td><td class="small">${a.st}</td></tr>`)))+`</div>`+
 `<div class="grid2">`+blk('Задачи по объекту',tbl(['Задача','Кто','Срок'],tk.map(t=>`<tr><td class="small">${esc(t.t)}</td><td class="small">${esc(t.who)}</td><td class="small ${t.st<3&&days(t.due)<0?'st bad':''}">${dt(t.due)}</td></tr>`)))+
 blk('История',tbl(['Дата','Событие'],(o.hist||[]).slice().reverse().map(h=>`<tr><td class="code">${h[0]}</td><td class="small">${esc(h[1])}</td></tr>`).concat([`<tr><td class="code">—</td><td class="small">Объект в системе с этапа «${ST[0]}»; документы, фото и акты привязаны к карточке</td></tr>`])))+`</div>`;};
function objTask(id){const o=OB(id);D.tasks.unshift({id:'З-'+(600+D.tasks.length),t:'По объекту: '+o.nm,dept:'Объекты',who:o.gip!=='—'?o.gip:o.fr,obj:id,due:addD(3),st:0});save();build();toast('Задача поставлена со сроком '+dt(addD(3))+'.')}
function advance(id){const o=OB(id);if(o.st>=9)return;
 if(o.st===6&&o.prog<100){o.prog=100;}
 if(o.st===7&&sum(o.doc)<8){toast('Нельзя на пуск газа: ПТО закрыло '+sum(o.doc)+' из 8 документов. ГРО не примет объект без полного комплекта.');return}
 o.st++;o.sd=0;o.hist=o.hist||[];o.hist.push(['22.12','Переход на этап «'+ST[o.st]+'»']);
 if(o.st===9){const n='Р1-0'+(470+D.r1.length);D.r1.push({id:n,obj:o.id,per:'Окончательный акт',d:'2026-12-22',sum:o.sum-o.paid,st:'Подписан заказчиком'});o.hist.push(['22.12','Газ пущен, акт '+n+' на '+tg(o.sum-o.paid)+' выставлен'])}
 save();build();toast(`<b>${o.id}</b>: этап «${ST[o.st]}». ${o.st===9?'Окончательный акт Р-1 выставлен и ушёл в 1С.':'Ответственные получили уведомление.'}`)}
