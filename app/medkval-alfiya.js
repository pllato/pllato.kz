/* КВАЛИФИКАЦИЯ — центр повышения квалификации медработников, филиал (Альфия). Демо на вымышленных данных. */
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const fmt=n=>new Intl.NumberFormat('ru-RU').format(Math.round(n));
const tg=n=>fmt(n)+' ₸';
const pct=(a,b)=>b?Math.round(a/b*100):0;
const bar=w=>`<div class="bar"><i style="width:${Math.max(2,Math.min(100,w))}%"></i></div>`;
const said=(q,a)=>`<div class="said"><b>АЛЬФИЯ, 28.11</b><i>«${q}»</i>${a?`<div class="sa">${a}</div>`:''}</div>`;
const tbl=(h,rows)=>`<div class="tw"><table class="t"><thead><tr>${h.map(x=>`<th${x[0]==='>'?' class="r"':''}>${x.replace(/^>/,'')}</th>`).join('')}</tr></thead><tbody>${rows.join('')||'<tr><td colspan="9" class="note">Нет записей по фильтру.</td></tr>'}</tbody></table></div>`;
const kpi=a=>`<div class="kpi">${a.map(x=>`<div><small>${x[0]}</small><b>${x[1]}</b>${x[2]?`<i>${x[2]}</i>`:''}</div>`).join('')}</div>`;

const TODAY=new Date(2026,11,1);
const MON=['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
const dstr=d=>String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+d.getFullYear();
const addY=(d,y)=>new Date(d.getFullYear()+y,d.getMonth(),d.getDate());
const monthsTo=d=>(d.getFullYear()-TODAY.getFullYear())*12+(d.getMonth()-TODAY.getMonth())+(d.getDate()<TODAY.getDate()?-1:0);

const SEC=[
 {k:'own',n:'Руководителю',sub:[['dash','Пульт филиала'],['anal','Охват и аналитика'],['net','Сеть филиалов']]},
 {k:'exp',n:'Возврат слушателей',sub:[['expiring','Истекает срок'],['calls','Обзвон на сегодня'],['orgs','Больницы и поликлиники']]},
 {k:'base',n:'База',sub:[['people','Слушатели'],['person','Карточка слушателя'],['archive','Импорт: Эрма и архив']]},
 {k:'sale',n:'Заявки',sub:[['funnel','Воронка'],['wa','WhatsApp'],['mail','Рассылки и роботы']]},
 {k:'edu',n:'Обучение',sub:[['cycles','Циклы и обучающиеся'],['conf','Конференции Академии'],['certs','Сертификаты из Эрмы']]},
 {k:'money',n:'Деньги',sub:[['pay','Оплаты и договоры']]},
 {k:'sys',n:'О системе',sub:[['rights','Роли и права'],['costs','Стоимость и расходы']]}
];
const SECOF={},SUBN={},ALL=[];SEC.forEach(s=>s.sub.forEach(x=>{SECOF[x[0]]=s.k;SUBN[x[0]]=x[1];ALL.push(x[0])}));
const ROLES={
 'Руководитель филиала':{av:'РФ',n:'Альфия',note:'всё: охват, деньги, сеть, права',s:ALL.slice()},
 'Менеджер':{av:'МН',n:'Динара',note:'обзвон, база, заявки, WhatsApp, циклы, конференции',s:['expiring','calls','orgs','people','person','archive','funnel','wa','mail','cycles','conf','certs','pay']},
 'Преподаватель':{av:'ПР',n:'Гульнар Ахметовна',note:'свои обучающиеся, прогресс, аттестация',s:['cycles','conf','certs']},
 'Администратор':{av:'АД',n:'Жанна',note:'база, импорт из Эрмы, конференции, права',s:['people','person','archive','cycles','conf','mail','rights']},
 'Бухгалтер':{av:'БХ',n:'Сауле',note:'оплаты, договоры, сертификаты',s:['pay','certs','person']}
};
let role='Руководитель филиала',cur='dash';

/* справочники */
const SPEC=[['Медсестра','Сестринское дело',72,58000],['Акушерка','Акушерское дело',72,58000],['Фельдшер','Лечебное дело',72,62000],['Лаборант','Лабораторная диагностика',72,60000],['Фармацевт','Фармация',72,56000],['Рентгенлаборант','Рентгенология',108,74000],['Мед. сестра ОРИТ','Анестезиология и реанимация',108,78000],['Зубной врач','Стоматология',72,64000]];
const ORG=[['ОКБ (областная больница)','Уральск','Сейтказина Р. М.',84],['Городская поликлиника № 1','Уральск','Жумабаева А. К.',46],['Городская поликлиника № 3','Уральск','Ким Е. В.',39],['Перинатальный центр','Уральск','Нургалиева С. Б.',52],['Станция скорой помощи','Уральск','Абилов Т. С.',61],['ЦРБ Бурлинского района','Аксай','Утегенова Г. Ж.',44],['ЦРБ Теректинского района','Федоровка','Исмагулова Л. Т.',28],['Частная клиника «Шипагер-Мед»','Уральск','Ли О. А.',19],['Сеть аптек «Дәрі-Сауда»','Уральск','Бекова Н. Р.',23],['Стоматология «Ақ Тіс»','Уральск','Сагинов Д. М.',12]];
const DIST=['Уральск','Аксай','Федоровка','Уральск','Уральск'];
const FN=['Айгуль','Гульнара','Светлана','Динара','Жанар','Елена','Сауле','Мадина','Ольга','Асель','Назира','Татьяна','Айжан','Роза','Камила','Людмила','Индира','Алия','Наталья','Гаухар','Ерлан','Марат','Нурлан','Сергей','Бауыржан'];
const LN=['Ахметова','Сериккызы','Петрова','Жунусова','Ким','Абдрахманова','Иванова','Сагинтаева','Кузнецова','Нурланова','Тулегенова','Смирнова','Каримова','Байжанова','Ермекова','Волкова','Мусина','Оспанова','Белова','Жакупова','Утегенов','Мухамбетов','Сарсенов','Павлов','Касымов'];
/* слушатели: детерминированно */
const PEOPLE=[];(function(){let s=7;const r=n=>{s=(s*9301+49297)%233280;return Math.floor(s/233280*n)};
 for(let i=0;i<84;i++){const fi=r(FN.length);const male=fi>=20;const ln=LN[r(20)+(male?0:0)].replace(/а$/,male?'':'а');
  const last=new Date(2021+r(5)-(i%5===0?1:0),r(12),1+r(27));const sp=r(SPEC.length);const og=r(ORG.length);
  const iin=String(700000000000+((i*7919+r(99999))%300000000000)).slice(0,12);
  PEOPLE.push({id:i,fio:(male?LN[r(20)].replace(/а$/,''):LN[r(20)])+' '+FN[male?fi:fi%20]+' '+(male?'Серикович':['Маратовна','Ахметовна','Петровна','Ерлановна','Болатовна'][r(5)]),iin,sp,org:og,phone:i%6===3?'':'+7 7'+(10+r(80))+' '+(100+r(899))+' '+(10+r(89))+' '+(10+r(89)),cat:['вторая','первая','высшая','без категории'][r(4)],last,bd:new Date(1970+r(30),r(12),1+r(27)),hist:[[addY(last,-5),'Цикл '+SPEC[sp][1]+' · 72 ч'],[last,'Цикл '+SPEC[sp][1]+' · '+SPEC[sp][2]+' ч']],st:''})}})();
/* три «живых» героя */
PEOPLE[0].fio='Ахметова Айгуль Маратовна';PEOPLE[0].last=new Date(2021,11,14);PEOPLE[0].sp=0;PEOPLE[0].org=0;PEOPLE[0].phone='+7 701 482 15 37';
PEOPLE[1].fio='Петрова Светлана Ивановна';PEOPLE[1].last=new Date(2021,8,3);PEOPLE[1].sp=1;PEOPLE[1].org=3;PEOPLE[1].phone='+7 705 117 64 20';
PEOPLE[2].fio='Утегенов Ерлан Серикович';PEOPLE[2].last=new Date(2022,1,22);PEOPLE[2].sp=2;PEOPLE[2].org=4;PEOPLE[2].phone='+7 777 309 88 41';
PEOPLE.forEach(p=>{p.hist=[[addY(p.last,-5),'Цикл «'+SPEC[p.sp][1]+'» · 72 ч'],[p.last,'Цикл «'+SPEC[p.sp][1]+'» · '+SPEC[p.sp][2]+' ч']]});
const exp=p=>addY(p.last,5);
const mleft=p=>monthsTo(exp(p));
const light=p=>{const m=mleft(p);return m<0?'l0':m<=3?'l3':m<=6?'l6':m<=12?'l12':'lok'};
const LTXT={l0:'просрочено',l3:'≤ 3 мес',l6:'≤ 6 мес',l12:'≤ 12 мес',lok:'больше года'};
const byL=l=>PEOPLE.filter(p=>light(p)===l);
const price=p=>SPEC[p.sp][3];

let F={l:'l3',sp:-1,org:-1,dist:''};let SEL={};let selP=0;let TASKS=[];let SENT=[];
const POT=5700; /* потенциальных медработников в зоне филиала (оценка) */

function setF(k,v){F[k]=(k==='sp'||k==='org')?parseInt(v):v;SEL={};build()}
function flt(){return PEOPLE.filter(p=>(F.l==='all'||light(p)===F.l)&&(F.sp<0||p.sp===F.sp)&&(F.org<0||p.org===F.org)&&(!F.dist||ORG[p.org][1]===F.dist)).sort((a,b)=>exp(a)-exp(b))}
function tgSel(i){SEL[i]=!SEL[i];build()}
function selAll(){const L=flt();const all=L.every(p=>SEL[p.id]);L.forEach(p=>SEL[p.id]=!all);build()}
const selList=()=>PEOPLE.filter(p=>SEL[p.id]);
function massWA(){const L=selList();if(!L.length){toast('Отметьте слушателей галочками — или нажмите «выбрать всех».');return}
 const noP=L.filter(p=>!p.phone).length;L.filter(p=>p.phone).forEach(p=>{p.st='напомнили';SENT.unshift([dstr(TODAY),p.fio,'Напоминание о сроке · шаблон','доставлено'])});SEL={};build();
 toast(`WhatsApp-напоминание отправлено <b>${L.length-noP}</b> слушателям шаблоном «Ваш срок повышения квалификации истекает…».${noP?` У ${noP} нет телефона — поставлены в задачу «найти контакт».`:''}`)}
function massCall(){const L=selList();if(!L.length){toast('Отметьте слушателей, кому звонить.');return}L.forEach(p=>{if(!TASKS.find(t=>t.id===p.id))TASKS.push({id:p.id,done:false,res:''});p.st='в обзвоне'});SEL={};build();toast(`<b>${L.length}</b> задач на звонок поставлено менеджеру на сегодня — список в «Обзвон на сегодня».`)}
function massOrg(){const L=selList();if(!L.length){toast('Отметьте слушателей — система сгруппирует их по местам работы.');return}const g={};L.forEach(p=>{g[p.org]=(g[p.org]||0)+1});SEL={};build();
 openM('Пакет для организации','Корпоративные заявки по местам работы',tbl(['Организация','Контакт','>Сотрудников','>Сумма'],Object.keys(g).map(k=>`<tr><td>${esc(ORG[k][0])}</td><td>${esc(ORG[k][2])}</td><td class="r num">${g[k]}</td><td class="r num">${fmt(g[k]*52000)}</td></tr>`))+'<div class="note">Письмо и коммерческое предложение главной медсестре уходят из карточки организации. Цена — корпоративная, −10% от 5 человек.</div>')}
function callRes(i,r){const t=TASKS[i];t.done=true;t.res=r;const p=PEOPLE[t.id];p.st=r==='записан'?'зачислен на цикл':r;if(r==='записан'){if(!DEALS[2].find(x=>x[0]===p.fio))DEALS[2].push([p.fio,SPEC[p.sp][0]+' · '+ORG[p.org][0],0])}build();toast(r==='записан'?`<b>${esc(p.fio)}</b> зачислен(а) на цикл по заявлению — карточка в воронке на этапе «Зачисление на цикл».`:`Результат звонка сохранён: «${r}». Следующее касание поставлено автоматически.`)}
function openP(i){selP=i;go('person')}

/* воронка */
const STG=['Заявка','Консультация','Зачисление на цикл','Оплата','Обучение','Аттестация','Сертификат'];
let DEALS=[
 [['Жунусова Динара','Медсестра · сайт',1],['Ким Елена','Лаборант · звонок',0],['ГП № 3 · 6 человек','корпоративная',1]],
 [['Оспанова Асель','Фармацевт · WhatsApp',0],['Белова Наталья','Акушерка · напоминание',1]],
 [['Сагинтаева Мадина','Медсестра · заявление',0],['Скорая помощь · 8 человек','пакет для организации',1]],
 [['Каримова Индира','Зубной врач · счёт выставлен',1],['Ермекова Камила','Медсестра ОРИТ',0]],
 [['Ахметова Айгуль','СД-72 · прогресс 41%',0],['Ким Елена','ЛБ-72 · вечерами',0]],
 [['Белова Наталья','АД-72 · аттестация 03.12',0]],
 [['Абдрахманова Жанар','сертификат в Эрме Э-26/1031',0]]];
function mv(c,i){if(c>=STG.length-1){toast('Сертификат выдан — через 5 лет слушатель сам вернётся в «Истекает срок».');return}const d=DEALS[c].splice(i,1)[0];DEALS[c+1].push(d);build();toast(`«${esc(d[0])}» → <b>${STG[c+1]}</b>.${c+1===3?' Счёт и договор сформированы автоматически.':''}`)}

/* архив */
let ARC={done:1840,total:4200,form:{fio:'',iin:'',spec:0,date:'2022-03-15',phone:''}};
function setA(k,v){ARC.form[k]=v}
function addArc(){const f=ARC.form;if(!f.fio||!f.iin){toast('Заполните ФИО и ИИН с анкеты.');return}
 const dup=PEOPLE.find(p=>p.iin===f.iin||p.fio.toLowerCase()===f.fio.toLowerCase());
 if(dup){openM('Найден дубль','Такой слушатель уже есть в базе',`<div class="kv"><span>В базе</span><b>${esc(dup.fio)}</b></div><div class="kv"><span>ИИН</span><b class="num">${dup.iin}</b></div><div class="kv"><span>Последнее обучение</span><b>${dstr(dup.last)}</b></div><div class="note">Анкета добавится в историю обучений этой карточки — второй человек не создаётся.</div>`);return}
 const d=new Date(f.date);PEOPLE.push({id:PEOPLE.length,fio:f.fio,iin:f.iin,sp:parseInt(f.spec)||0,org:0,phone:f.phone,cat:'—',last:isNaN(d)?new Date(2022,2,15):d,bd:new Date(1985,0,1),hist:[],st:'из архива'});
 const np=PEOPLE[PEOPLE.length-1];np.hist=[[np.last,'Цикл «'+SPEC[np.sp][1]+'» · из бумажного архива']];ARC.done++;ARC.form={fio:'',iin:'',spec:0,date:'2022-03-15',phone:''};build();
 toast(`Анкета внесена. Срок следующего обучения — <b>${dstr(exp(np))}</b>, слушатель сразу попал в напоминания.`)}
function impXls(){ARC.done=Math.min(ARC.total,ARC.done+620);build();toast('Загружен файл «Архив 2019–2021.xlsx»: 620 строк, 34 дубля склеены с существующими карточками, 51 без телефона — в задачу «найти контакт».')}

/* циклы: индивидуальное обучение (групп нет) */
const said2=(q,a)=>`<div class="said"><b>АЛЬФИЯ, 01.12</b><i>«${q}»</i>${a?`<div class="sa">${a}</div>`:''}</div>`;
const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const dd=(a,b)=>Math.round((a-b)/864e5);
const CYC=[['СД-72','Сестринское дело',0,72,3],['АД-72','Акушерское дело',1,72,3],['ЛД-72','Лечебное дело',2,72,3],['ЛБ-72','Лабораторная диагностика',3,72,3],['ФМ-72','Фармация',4,72,3],['РН-108','Рентгенология',5,108,4],['АР-108','Анестезиология и реанимация',6,108,4],['СТ-72','Стоматология',7,72,3]];
let ENR=[];(function(){let s=11;const r=n=>{s=(s*9301+49297)%233280;return Math.floor(s/233280*n)};
 for(let i=0;i<34;i++){const p=PEOPLE[(i*2+3)%PEOPLE.length];const c=CYC.findIndex(x=>x[2]===p.sp);const st=addD(TODAY,-r(24));const en=addD(st,CYC[c][4]*7);
  const exp_=Math.min(100,Math.max(0,dd(TODAY,st)/dd(en,st)*100));ENR.push({p:p.id,c,st,en,prog:Math.max(0,Math.min(100,Math.round(exp_+(r(40)-24)))),done:false})}})();
ENR.unshift({p:0,c:0,st:new Date(2026,10,24),en:new Date(2026,11,15),prog:41,done:false});
let ECF=-1;let EF={p:5,c:0,st:'2026-12-01'};
function enStat(e){if(e.done)return['аттестация пройдена','ok'];const left=dd(e.en,TODAY);const need=Math.min(100,dd(TODAY,e.st)/dd(e.en,e.st)*100);if(left<0)return['срок вышел','bad'];if(e.prog<need-20)return['отстаёт от графика','bad'];if(left<=3)return['финиш, аттестация','warn'];return['идёт по графику','']}
function setEF(k,v){EF[k]=k==='st'?v:parseInt(v)}
function openEnroll(pi){if(pi!==undefined){EF.p=pi;EF.c=Math.max(0,CYC.findIndex(x=>x[2]===PEOPLE[pi].sp))}
 const cand=PEOPLE.filter(p=>!ENR.find(e=>e.p===p.id&&!e.done)).sort((a,b)=>exp(a)-exp(b)).slice(0,40);if(!cand.find(p=>p.id===EF.p))cand.unshift(PEOPLE[EF.p]);
 openM('Зачисление по заявлению','Обучение индивидуальное: даты считаются от дня зачисления',`<label class="note">Слушатель</label><select class="inp" onchange="setEF('p',this.value)">${cand.map(p=>`<option value="${p.id}" ${p.id===EF.p?'selected':''}>${esc(p.fio)} · ${SPEC[p.sp][0]}</option>`).join('')}</select>
 <label class="note">Цикл</label><select class="inp" onchange="setEF('c',this.value)">${CYC.map((c,i)=>`<option value="${i}" ${i===EF.c?'selected':''}>${c[0]} · ${c[1]} · ${c[3]} ч</option>`).join('')}</select>
 <label class="note">Дата начала</label><input class="inp" type="date" value="${EF.st}" onchange="setEF('st',this.value)">
 <div class="note">Формат: очно-дистанционно, гибкий график — можно заниматься вечером после смены. Окончание = начало + период цикла.</div><div class="btns"><button class="bt a" onclick="doEnroll()">Зачислить</button></div>`)}
function doEnroll(){const c=CYC[EF.c];const st=new Date(EF.st);const s0=isNaN(st)?TODAY:st;const e={p:EF.p,c:EF.c,st:s0,en:addD(s0,c[4]*7),prog:0,done:false};ENR.unshift(e);const p=PEOPLE[EF.p];p.st='зачислен на цикл';
 SENT.unshift([dstr(TODAY),p.fio,'Робот: «Вы зачислены на цикл «'+c[1]+'», '+c[3]+' ч, до '+dstr(e.en)+'. Доступ к обучению…»','доставлено']);closeM();ECF=-1;go('cycles');
 toast(`<b>${esc(p.fio)}</b> зачислен(а) на цикл <b>${c[0]}</b> с ${dstr(e.st)} по ${dstr(e.en)}. Ушло сообщение о зачислении; напоминания «середина», «осталось 3 дня» и «аттестация» уже стоят.`)}
function eRemind(i){const e=ENR[i];const p=PEOPLE[e.p];SENT.unshift([dstr(TODAY),p.fio,'Напоминание по циклу: «Пройдено '+e.prog+'%, до окончания '+dd(e.en,TODAY)+' дн.»','доставлено']);toast(`Напоминание ушло: «${esc(p.fio.split(' ')[1])}, вы прошли ${e.prog}% цикла, до окончания ${dd(e.en,TODAY)} дн. Заходите в удобное время, можно вечером».`)}
function eDone(i){const e=ENR[i];e.done=true;e.prog=100;const p=PEOPLE[e.p];p.last=new Date(TODAY);p.hist.push([new Date(TODAY),'Цикл «'+CYC[e.c][1]+'» · '+CYC[e.c][3]+' ч']);
 CERTS.unshift({fio:p.fio,cyc:CYC[e.c][0],no:'',dt:dstr(TODAY),st:'ждёт номер из Эрмы'});build();toast(`Аттестация отмечена. Следующий срок — <b>${dstr(exp(p))}</b>. Сертификат выпускает «Эрма» — номер и файл подтянутся в карточку (раздел «Сертификаты из Эрмы»).`)}

/* сертификаты — выпускает «Эрма», портал хранит номер и файл */
let CERTS=[{fio:'Абдрахманова Жанар Сериковна',cyc:'ФМ-72',no:'Э-26/1031',dt:'21.11.2026',st:'привязан'},{fio:'Тулегенова Назира Ахметовна',cyc:'ФМ-72',no:'Э-26/1032',dt:'21.11.2026',st:'привязан'},{fio:'Смирнова Татьяна Петровна',cyc:'ЛБ-72',no:'Э-26/1027',dt:'14.11.2026',st:'привязан'},{fio:'Байжанова Роза Маратовна',cyc:'СД-72',no:'',dt:'28.11.2026',st:'ждёт номер из Эрмы'}];
function pullCerts(){let n=0;CERTS.forEach((c,i)=>{if(!c.no){c.no='Э-26/'+(1050+i);c.st='привязан';n++}});build();toast(n?`Из «Эрмы» подтянуто сертификатов: <b>${n}</b> — номер и PDF лежат в карточках слушателей, следующий срок посчитан.`:'Новых сертификатов в «Эрме» нет — всё уже привязано.')}

/* конференции Академии */
const BR=['Уральский','Актюбинский','Атырауский','Карагандинский','Жамбылский','Шымкентский','Алматинский','Астанинский','Костанайский','Павлодарский','Кызылординский','Туркестанский','Семейский','Усть-Каменогорский','Петропавловский','Кокшетауский','Талдыкорганский','Актауский','Жезказганский','Экибастузский','Бишкекский','Ошский','Самаркандский','Ташкентский'];
const DIR=[['Психиатрия',[0,6],['Тревожные расстройства у подростков','Выгорание медработников: скрининг и помощь','Психофармакотерапия: роль медсестры']],['Школьная медицина',[0,2],['Профилактические осмотры школьников','Неотложная помощь в школе','Вакцинация: работа с родителями']],['Акушерство',[1],['Ведение физиологических родов','Послеродовые кровотечения: алгоритм','Грудное вскармливание: консультирование']],['Лабораторная диагностика',[3],['Преаналитический этап: ошибки','Контроль качества в КДЛ','Экспресс-тесты: где граница точности']],['Фармация',[4],['Фармаконадзор в аптеке','Рецептурный отпуск по новым правилам','Взаимодействие лекарств у пожилых']],['Реанимация',[6,2],['Сердечно-лёгочная реанимация 2026','Сепсис: первые 60 минут','Безопасность ИВЛ']],['Сестринское дело',[0],['Сестринский процесс в стационаре','Профилактика пролежней','Инфекционный контроль: руки и поверхности']],['Стоматология',[7],['Детская стоматология: профилактика','Стерилизация инструментов','Местная анестезия: осложнения']],['Рентгенология',[5],['Радиационная безопасность персонала','Цифровая рентгенография: качество снимка']]];
const TIMES=['10:00','11:30','14:00','15:30','17:00'];
let CONF=[];function genConf(from,to,startN,fl){let n=startN,d=new Date(from),day=0;while(d<=to&&CONF.length<startN+(fl?60:143)){if(d.getDay()>0&&d.getDay()<6){for(let k=0;k<5;k++){const di=(n*7+k*3)%DIR.length;const D=DIR[di];CONF.push({id:CONF.length,d:new Date(d),t:TIMES[k],dir:di,topic:D[2][n%D[2].length],br:BR[(day*5+k)%BR.length],reg:[],came:null,nw:!!fl});n++}day++}d=addD(d,1)}}
genConf(new Date(2026,10,24),new Date(2027,0,9),0,false);CONF.length=143;
CONF.forEach(c=>{if(c.d>=TODAY&&c.d<addD(TODAY,14)){const k=(c.id*13)%7;for(let i=0;i<k;i++)c.reg.push((c.id*3+i*7)%PEOPLE.length)}});
CONF.forEach(c=>{if(c.d<TODAY){const k=(c.id*37)%9+3;for(let i=0;i<k;i++)c.reg.push((c.id+i*5)%PEOPLE.length);c.came=Math.round(k*(0.6+(c.id%4)/10))}});
[0,1,2].forEach((p,i)=>{const c=CONF.find(x=>x.d>=TODAY&&DIR[x.dir][1].indexOf(PEOPLE[p].sp)>=0);if(c&&c.reg.indexOf(p)<0)c.reg.push(p)});
let CF={br:'all',dir:-1,when:'week'};let JANLOADED=false;
function setCF(k,v){CF[k]=k==='dir'?parseInt(v):v;build()}
function cflt(){const end=CF.when==='today'?addD(TODAY,1):CF.when==='week'?addD(TODAY,7):new Date(2099,0,1);const from=CF.when==='past'?new Date(2000,0,1):TODAY;const to=CF.when==='past'?TODAY:end;
 return CONF.filter(c=>c.d>=from&&c.d<to&&(CF.br==='all'||c.br===CF.br)&&(CF.dir<0||c.dir===CF.dir))}
const relev=c=>PEOPLE.filter(p=>p.phone&&DIR[c.dir][1].indexOf(p.sp)>=0);
function confReg(id){const c=CONF[id];const cand=PEOPLE.filter(p=>c.reg.indexOf(p.id)<0&&DIR[c.dir][1].indexOf(p.sp)>=0).slice(0,1)[0]||PEOPLE.find(p=>c.reg.indexOf(p.id)<0);
 openM('Запись на конференцию',`${dstr(c.d)}, ${c.t} · ${esc(c.topic)}`,`<div class="phone" style="max-width:none"><div class="ph">WhatsApp · ${esc(cand.fio)}</div><div class="bub">Здравствуйте! Хочу на конференцию «${esc(c.topic)}» ${dstr(c.d).slice(0,5)}. Можно записаться?</div></div>
 <div class="kv"><span>Направление</span><b>${DIR[c.dir][0]}</b></div><div class="kv"><span>Докладчик — филиал</span><b>${c.br}</b></div><div class="kv"><span>Трансляция</span><b>платформа Академии, ссылка уйдёт в напоминании</b></div>
 <div class="btns"><button class="bt a" onclick="doReg(${id},${cand.id})">Записать из чата одной кнопкой</button></div><div class="note">В карточке слушателя появится «записан на конференцию …», за день и за час уйдут напоминания со ссылкой.</div>`)}
function doReg(id,pid){const c=CONF[id];if(c.reg.indexOf(pid)<0)c.reg.push(pid);const p=PEOPLE[pid];SENT.unshift([dstr(TODAY),p.fio,'Подтверждение: записаны на конференцию «'+c.topic+'» '+dstr(c.d)+', '+c.t,'доставлено']);closeM();build();toast(`<b>${esc(p.fio)}</b> записан(а) на конференцию ${dstr(c.d)}, ${c.t}. Ответ с подтверждением ушёл в тот же чат.`)}
function confAnn(id){const c=CONF[id];const L=relev(c);SENT.unshift([dstr(TODAY),L.length*17+' слушателей · '+DIR[c.dir][0],'Анонс: «'+dstr(c.d).slice(0,5)+' в '+c.t+' конференция «'+c.topic+'» по вашей специальности…»','в очереди']);build();toast(`Анонс поставлен: <b>${L.length*17}</b> слушателей со специальностями направления «${DIR[c.dir][0]}» получат приглашение и ссылку на запись.`)}
function annTomorrow(){const t=addD(TODAY,1);const L=CONF.filter(c=>dstr(c.d)===dstr(t)&&(CF.br==='all'||c.br===CF.br));let n=0;L.forEach(c=>n+=relev(c).length*17);SENT.unshift([dstr(TODAY),fmt(n)+' адресатов','Анонс завтрашних конференций по специальностям ('+L.length+' тем)','в очереди']);build();toast(`Завтра ${L.length} конференций. Каждый слушатель получит анонс только по своей специальности: всего <b>${fmt(n)}</b> сообщений, отправка сегодня в 18:00.`)}
function remindReg(h){const L=CONF.filter(c=>c.d>=TODAY&&c.d<addD(TODAY,h==='day'?2:1));let n=0;L.forEach(c=>n+=c.reg.length);SENT.unshift([dstr(TODAY),n+' записанных','Напоминание '+(h==='day'?'за день':'за час')+' + ссылка на трансляцию','доставлено']);build();toast(`Напоминание ${h==='day'?'за день':'за час'} со ссылкой на трансляцию отправлено <b>${n}</b> записанным слушателям.`)}
function loadJan(){if(JANLOADED){toast('Расписание на январь уже загружено.');return}JANLOADED=true;const st=CONF.length;genConf(new Date(2027,0,11),new Date(2027,1,19),CONF.length,true);build();toast(`Загружена таблица «Расписание конференций январь–февраль 2027.xlsx»: <b>${CONF.length-st}</b> тем, по 5 филиалов в день. Анонсы встанут автоматически.`)}
function markCame(id){const c=CONF[id];c.came=Math.min(c.reg.length,(c.came||0)+1);build()}

/* роботы */
const CHN=['WhatsApp · Green API','WhatsApp · официальный','SMS','Telegram'];
let RB=[
 ['Оплата получена','событие воронки: оплата','«Спасибо, оплата получена. Вы допущены к обучению…»',0,'сразу',1],
 ['Зачислен на цикл','событие: зачисление по заявлению','«Вы зачислены на цикл «…», доступ к обучению — по ссылке, график гибкий»',0,'сразу',1],
 ['Середина цикла','половина периода цикла','«Вы прошли половину срока — проверьте прогресс, можно заниматься вечером»',0,'10:00',1],
 ['Осталось 3 дня','3 дня до окончания цикла','«До окончания цикла 3 дня, не забудьте итоговую аттестацию»',0,'10:00',1],
 ['Итоговая аттестация','за 1 день до аттестации','«Завтра итоговая аттестация в …»',0,'18:00',1],
 ['Срок 5 лет: за 12 мес','до истечения 12 мес','«Через год истекает срок вашего повышения квалификации…»',0,'11:00',1],
 ['Срок 5 лет: за 6 / 3 / 1 мес','до истечения 6, 3, 1 мес','«Срок истекает через … — зачислим в день заявления»',0,'11:00',1],
 ['Анонс конференции','завтра конференция по специальности слушателя','«Завтра в … конференция «…» по вашей специальности»',0,'18:00 накануне',1],
 ['Напоминание записанным','за день и за 1 час до конференции','«Через час начинается конференция — ссылка на трансляцию …»',0,'−1 день / −1 час',1],
 ['День рождения','дата рождения в карточке','«С днём рождения! Коллектив филиала поздравляет…»',0,'09:00',1],
 ['Праздники','Новый год, 8 Марта, День медработника','«Поздравляем с праздником…»',1,'по дате',0]];
let RBE=0;
function tgRb(i){RB[i][5]=RB[i][5]?0:1;build();toast(`Робот «${esc(RB[i][0])}» ${RB[i][5]?'включён':'выключен'}.`)}
function editRb(i){RBE=i;const r=RB[i];openM('Настройка робота',esc(r[0]),`<div class="kv"><span>Когда срабатывает</span><b>${esc(r[1])}</b></div><label class="note">Шаблон сообщения</label><textarea class="inp" rows="3" id="rbt">${esc(r[2].replace(/[«»]/g,''))}</textarea>
 <label class="note">Канал</label><select class="inp" id="rbc">${CHN.map((c,k)=>`<option value="${k}" ${k===r[3]?'selected':''}>${c}</option>`).join('')}</select>
 <label class="note">Время отправки</label><input class="inp" id="rbtime" value="${esc(r[4])}"><div class="btns"><button class="bt a" onclick="saveRb()">Сохранить</button></div>`)}
function saveRb(){const r=RB[RBE];r[2]='«'+document.getElementById('rbt').value+'»';r[3]=parseInt(document.getElementById('rbc').value);r[4]=document.getElementById('rbtime').value;closeM();build();toast(`Робот «${esc(r[0])}» сохранён: ${CHN[r[3]]}, ${esc(r[4])}.`)}
const BDAY=PEOPLE.filter(p=>p.phone).slice(4,14);let BDSENT=false;
function bdAll(){if(BDSENT){toast('Сегодняшние поздравления уже отправлены.');return}BDSENT=true;BDAY.forEach(p=>SENT.unshift([dstr(TODAY),p.fio,'С днём рождения! (шаблон филиала)','доставлено']));build();toast(`Поздравления отправлены удалённо <b>${BDAY.length}</b> слушателям — каждому по имени, из рабочего номера филиала.`)}
let CH='green';let MC={n:0,kind:'service'};
function setCh(v){CH=v;build()}function setMK(v){MC.kind=v;build()}
function mailCost(n){if(CH==='green')return 5000;const per=MC.kind==='marketing'?75:15;return Math.max(0,n-1500)*per}
function sendNY(){const n=PEOPLE.filter(p=>p.phone).length*17;const c=mailCost(n);SENT.unshift([dstr(TODAY),'Вся база · '+fmt(n)+' контактов','Новогоднее поздравление','в очереди']);build();toast(`Рассылка поставлена в очередь на 31.12, 10:00: <b>${fmt(n)}</b> контактов, канал ${CH==='green'?'Green API':'официальный WhatsApp'} · расход ≈ <b>${tg(c)}</b>.`)}

/* импорт из «Эрмы» */
let ERMA={st:0,n:0};
function pullErma(way){if(ERMA.st===2){toast('Данные из «Эрмы» уже загружены.');return}ERMA.st=2;ERMA.n=1268;ERMA.way=way;ARC.done=Math.min(ARC.total,ARC.done+1268);build();toast(`${way==='api'?'Через доступ от автора программы':'Считыванием с экрана (робот прошёл все страницы)'} забрано из «Эрмы» <b>1 268</b> записей за 2025–2026: ФИО, телефоны, циклы и даты. 112 дублей склеены, у 97 нет телефона — в задачу «найти контакт».`)}

/* оплаты */
let PAYS=[['Сагинтаева М. Е.','физлицо','СД-72',58000,58000,'Kaspi'],['Жунусова Д. Б.','физлицо','СД-72',58000,0,'—'],['Каримова И. А.','физлицо','СТ-72',64000,32000,'наличные'],['ГП № 3 (6 чел.)','организация','ЛБ-72',313200,0,'—'],['Станция скорой помощи (8 чел.)','организация','пакет · СД-72',446400,223200,'безнал'],['Ким Е. В.','физлицо','ЛБ-72',60000,60000,'Kaspi']];
function payIt(i){const p=PAYS[i];if(p[4]>=p[3]){toast('Оплачено полностью.');return}p[4]=p[3];p[5]=p[1]==='организация'?'безнал':'Kaspi';build();toast(`Оплата от «${esc(p[0])}» отмечена — слушатель допущен к обучению, акт сформирован.`)}

const SC={};
SC.dash=()=>{const ok=PEOPLE.filter(p=>mleft(p)>12).length;const soon=PEOPLE.filter(p=>mleft(p)>=0&&mleft(p)<=12).length;const over=byL('l0').length;
 const months=[];for(let m=0;m<12;m++){const n=PEOPLE.filter(p=>mleft(p)===m).length;months.push(n)}const mx=Math.max(...months,1);
 return said('Нам нужно аналитическое, которое будет подсказывать, у кого заканчивается… такой сортировщик, который будет подводить тех, кому обзванивать.','Пульт собирает охват, истекающие сроки и деньги, которые придут, если не упустить людей.')+
 kpi([['в базе','<span class="num">'+fmt(PEOPLE.length*17)+'</span>','из них с телефоном 83%'],['охват зоны',pct(PEOPLE.length*17,POT)+'%','из ≈ '+fmt(POT)+' медработников зоны'],['истекает ≤ 12 мес',fmt(soon*17),'ожидаемо '+String(Math.round(soon*17*58000/1e5)/10).replace('.',',')+' млн ₸'],['просрочено',fmt(over*17),'вернуть в первую очередь'],['слушателей в ноябре','58','план 60']])+
 `<div class="g31"><div class="box"><h3>Истекает по месяцам <small>человек · ожидаемая выручка при записи</small></h3><div class="mbar">${months.map(n=>`<div style="height:${Math.max(4,n/mx*100)}%"><span>${n*17}</span></div>`).join('')}</div><div class="mlab">${months.map((n,m)=>{const d=new Date(2026,TODAY.getMonth()+m,1);return`<span>${MON[d.getMonth()]}</span>`}).join('')}</div>
 <div class="note">Декабрь — январь: ${fmt((months[0]+months[1])*17)} человек ≈ ${tg((months[0]+months[1])*17*58000)}. <a onclick="setF('l','l3');go('expiring')" style="cursor:pointer;color:var(--acc)">Открыть список →</a></div></div>
 <div class="box"><h3>Сегодня</h3><div class="kv"><span>Позвонить</span><b>${TASKS.filter(t=>!t.done).length||12}</b></div><div class="kv"><span>Напоминаний уйдёт роботом</span><b>47</b></div><div class="kv"><span>Не оплатили после записи</span><b>${PAYS.filter(p=>p[4]<p[3]).length}</b></div><div class="kv"><span>Конференций сегодня</span><b>${CONF.filter(c=>dstr(c.d)===dstr(TODAY)).length}</b></div><div class="kv"><span>Без телефона в базе</span><b>${PEOPLE.filter(p=>!p.phone).length*17}</b></div>
 <div class="btns"><button class="bt" onclick="go('calls')">К обзвону</button><button class="bt o" onclick="go('orgs')">Больницы</button></div></div></div>
 <div class="g3"><div class="box"><h3>Охват</h3>${bar(pct(ok+soon,PEOPLE.length))}<div class="note">${pct(ok,PEOPLE.length)}% базы — в сроке, ${pct(soon,PEOPLE.length)}% — подходят, ${pct(over,PEOPLE.length)}% — просрочены.</div></div>
 <div class="box"><h3>Напоминание → запись</h3><b class="num" style="font-size:22px">31%</b><div class="note">из 412 напоминаний за октябрь записались 128.</div></div>
 <div class="box"><h3>Выручка ноябрь</h3><b class="num" style="font-size:22px">3,42 млн ₸</b><div class="note">физлица 61% · организации 39%.</div></div></div>`};

SC.expiring=()=>{const L=flt();const ns=selList().length;
 return said('Медицинские работники забывают о том, что им нужно сертификат, обучение пройти. Это бы классно, если бы это всё можно было одним движением отправить.','Светофор по сроку → фильтр → галочки → одно действие на всех.')+
 `<div class="lights">${['l0','l3','l6','l12','all'].map(l=>`<div class="${F.l===l?'on':''}" style="border-top-color:${{l0:'var(--bad)',l3:'#e0712e',l6:'var(--y2)',l12:'var(--teal)',all:'var(--ink)'}[l]}" onclick="setF('l','${l}')"><small>${l==='all'?'вся база':LTXT[l]}</small><b>${(l==='all'?PEOPLE.length:byL(l).length)*17}</b></div>`).join('')}</div>
 <div class="flt"><select class="inp" onchange="setF('sp',this.value)"><option value="-1">Все специальности</option>${SPEC.map((s,i)=>`<option value="${i}" ${F.sp===i?'selected':''}>${s[0]}</option>`).join('')}</select>
 <select class="inp" onchange="setF('org',this.value)"><option value="-1">Все организации</option>${ORG.map((o,i)=>`<option value="${i}" ${F.org===i?'selected':''}>${esc(o[0])}</option>`).join('')}</select>
 <select class="inp" onchange="setF('dist',this.value)"><option value="">Все районы</option>${['Уральск','Аксай','Федоровка'].map(d=>`<option ${F.dist===d?'selected':''}>${d}</option>`).join('')}</select></div>
 <div class="box"><h3>Кого возвращать <small>показано ${L.length} из ${L.length*17} · выбрано ${ns}</small></h3>
 <div class="btns" style="margin:0 0 10px"><button class="bt o s" onclick="selAll()">Выбрать всех</button><button class="bt a s" onclick="massWA()">WhatsApp-напоминание</button><button class="bt s" onclick="massCall()">Задача на звонок</button><button class="bt o s" onclick="massOrg()">Группой в организацию</button></div>
 ${tbl(['','Срок','Слушатель','Специальность','Место работы','Телефон','>Истекает','Статус'],L.slice(0,30).map(p=>`<tr class="${SEL[p.id]?'hl':''}"><td><input type="checkbox" ${SEL[p.id]?'checked':''} onclick="tgSel(${p.id})" aria-label="выбрать"></td><td><span class="lt ${light(p)}"></span>${LTXT[light(p)]}</td><td><a onclick="openP(${p.id})" style="cursor:pointer"><b>${esc(p.fio)}</b></a></td><td>${SPEC[p.sp][0]}</td><td>${esc(ORG[p.org][0])}</td><td class="num">${p.phone||'<span class="tag bad">нет</span>'}</td><td class="r num">${dstr(exp(p))}</td><td>${p.st?`<span class="tag tl">${esc(p.st)}</span>`:''}</td></tr>`))}
 <div class="note">В демо показана выборка; на настоящих данных — вся база филиала. Сортировка — по ближайшему сроку.</div></div>`};

SC.calls=()=>{if(!TASKS.length)[0,1,2,5,7,9].forEach(i=>TASKS.push({id:i,done:false,res:''}));
 return said('Чтобы мы им обзванивали, а не за сообщение написали «Здравствуйте, как ваши дела».','Менеджер видит список «кому звонить сегодня» с причиной и сценарием разговора; результат — одной кнопкой.')+
 `<div class="g31"><div class="box"><h3>Обзвон на ${dstr(TODAY)} <small>${TASKS.filter(t=>t.done).length} из ${TASKS.length} выполнено</small></h3>${tbl(['Слушатель','Телефон','Почему звоним','Результат'],TASKS.map((t,i)=>{const p=PEOPLE[t.id];return`<tr><td><b>${esc(p.fio)}</b><br><small class="note">${SPEC[p.sp][0]} · ${esc(ORG[p.org][0])}</small></td><td class="num">${p.phone||'найти контакт'}</td><td>срок до ${dstr(exp(p))}<br><span class="lt ${light(p)}"></span>${LTXT[light(p)]}</td><td>${t.done?`<span class="tag ok">${esc(t.res)}</span>`:`<button class="bt s" onclick="callRes(${i},'записан')">Записан</button> <button class="bt o s" onclick="callRes(${i},'перезвонить')">Перезвонить</button> <button class="bt o s" onclick="callRes(${i},'не дозвонились')">Нет ответа</button>`}</td></tr>`}))}</div>
 <div class="box"><h3>Сценарий звонка</h3><div class="note" style="margin-top:0">1. Представиться, назвать центр.<br>2. «У вас срок повышения квалификации по специальности … истекает …».<br>3. Зачислить на цикл в день заявления: очно-дистанционно, график гибкий.<br>4. Если работодатель оплачивает — взять контакт главной медсестры.<br>5. Записать — подтверждение уйдёт в WhatsApp само.</div>
 <div class="kv" style="margin-top:10px"><span>Звонок из системы с записью</span><b>опция, IP-телефония</b></div><div class="kv"><span>Со своего телефона</span><b>отметка результата вручную</b></div></div></div>`};

SC.orgs=()=>{const rows=ORG.map((o,i)=>{const L=PEOPLE.filter(p=>p.org===i);const soon=L.filter(p=>mleft(p)<=6).length;return{o,i,n:o[3],soon:soon*3+1}}).sort((a,b)=>b.soon-a.soon);
 return said('Мы же знаем, где они работают — можно и прийти к ним.','По месту работы видно, где истекает у многих сразу: выездной цикл или корпоративная заявка вместо десятков звонков.')+
 `<div class="box"><h3>Больницы и поликлиники зоны филиала <small>сотрудников в базе и у кого истекает ≤ 6 мес</small></h3>${tbl(['Организация','Город','Контакт (гл. медсестра / HR)','>В базе','>Истекает ≤ 6 мес','Предложение',''],rows.map(r=>`<tr${r.soon>=8?' class="hl"':''}><td><b>${esc(r.o[0])}</b></td><td>${r.o[1]}</td><td>${esc(r.o[2])}</td><td class="r num">${r.n}</td><td class="r num">${r.soon}</td><td>${r.soon>=8?'<span class="tag warn">выездной цикл</span>':'<span class="tag">корп. заявка</span>'}</td><td><button class="bt s" onclick="orgOffer(${r.i},${r.soon})">КП в WhatsApp</button></td></tr>`))}
 <div class="note">Пакет для организации: каждого сотрудника зачисляем индивидуально, договор и счёт — один на организацию. Скидка 10% от 5 человек.</div></div>`};
function orgOffer(i,n){toast(`Коммерческое предложение на <b>${n}</b> сотрудников отправлено контакту «${esc(ORG[i][2])}» (${esc(ORG[i][0])}): список с датами истечения, ближайшие даты, цена со скидкой.`)}

SC.people=()=>`<div class="box"><h3>Слушатели <small>${PEOPLE.length*17} в базе · показаны первые 30</small></h3>${tbl(['ФИО','ИИН','Специальность','Категория','Место работы','Последнее обучение','>Следующий срок'],PEOPLE.slice(0,30).map(p=>`<tr class="lk" onclick="openP(${p.id})"><td><b>${esc(p.fio)}</b></td><td class="num">${p.iin}</td><td>${SPEC[p.sp][0]}</td><td>${p.cat}</td><td>${esc(ORG[p.org][0])}</td><td class="num">${dstr(p.last)}</td><td class="r num"><span class="lt ${light(p)}"></span>${dstr(exp(p))}</td></tr>`))}
 <div class="btns"><button class="bt" onclick="go('archive')">+ Внести из анкеты</button><button class="bt o" onclick="impXls()">Импорт Excel</button></div></div>`;

SC.person=()=>{const p=PEOPLE[selP]||PEOPLE[0];const o=ORG[p.org];
 return `<div class="g31"><div><div class="box"><h3>${esc(p.fio)} <small>${SPEC[p.sp][0]} · ${p.cat} категория</small></h3>
 <div class="g2"><div><div class="kv"><span>ИИН</span><b class="num">${p.iin}</b></div><div class="kv"><span>Телефон</span><b class="num">${p.phone||'—'}</b></div><div class="kv"><span>Дата рождения</span><b class="num">${dstr(p.bd)}</b></div></div>
 <div><div class="kv"><span>Место работы</span><b>${esc(o[0])}</b></div><div class="kv"><span>Город</span><b>${o[1]}</b></div><div class="kv"><span>Кто оплачивает</span><b>${p.id%3?'сам':'работодатель'}</b></div></div></div></div>
 <div class="box"><h3>История обучений</h3>${tbl(['Дата','Цикл','Сертификат'],p.hist.map((h,i)=>`<tr><td class="num">${dstr(h[0])}</td><td>${esc(h[1])}</td><td class="num">№ ${21+i}-${400+p.id}</td></tr>`))}</div>
 <div class="box"><h3>Обучение и конференции</h3>${(()=>{const e=ENR.find(x=>x.p===p.id&&!x.done);const cs=CONF.filter(c=>c.reg.indexOf(p.id)>=0&&c.d>=TODAY);const ce=CERTS.find(c=>c.fio===p.fio);return `<div class="kv"><span>Текущий цикл</span><b>${e?CYC[e.c][0]+' · '+dstr(e.st)+' – '+dstr(e.en)+' · '+e.prog+'%':'—'}</b></div>`+(cs.length?cs.map(c=>`<div class="kv"><span>Записан на конференцию</span><b>${dstr(c.d).slice(0,5)} ${c.t} · ${esc(c.topic)}</b></div>`).join(''):'<div class="kv"><span>Конференции</span><b>не записан</b></div>')+`<div class="kv"><span>Сертификат из «Эрмы»</span><b>${ce?(ce.no||'ждёт номер'):'№ из истории обучений'}</b></div>`})()}</div>
 <div class="box"><h3>Лента касаний</h3><div class="kv"><span>${dstr(addY(exp(p),-1))}</span><b>Робот: напоминание за 12 мес · доставлено</b></div><div class="kv"><span>${dstr(new Date(2026,9,2))}</span><b>Звонок менеджера · «перезвонить после отпуска»</b></div><div class="kv"><span>${dstr(new Date(2026,10,20))}</span><b>WhatsApp: «Пришлите расписание на декабрь»</b></div></div></div>
 <div><div class="cert"><h4>Следующий срок</h4><b class="num" style="font-size:24px">${dstr(exp(p))}</b><div style="margin-top:6px"><span class="lt ${light(p)}"></span>${LTXT[light(p)]}</div><div class="note">Рассчитан от последнего обучения + 5 лет. Напоминания встают автоматически.</div></div>
 <div class="box" style="margin-top:16px"><h3>Действия</h3><div class="btns" style="margin-top:0"><button class="bt a" onclick="pWA(${p.id})">Напомнить в WhatsApp</button><button class="bt" onclick="pEnroll(${p.id})">Зачислить на цикл</button><button class="bt o" onclick="pCall(${p.id})">Задача на звонок</button></div></div>
 <div class="box"><h3>Другие слушатели</h3>${[0,1,2].filter(i=>i!==p.id).map(i=>`<div class="kv"><a onclick="openP(${i})" style="cursor:pointer">${esc(PEOPLE[i].fio)}</a><span class="num">${dstr(exp(PEOPLE[i]))}</span></div>`).join('')}</div></div></div>`};
function pWA(i){const p=PEOPLE[i];if(!p.phone){toast('Телефона нет — задача «найти контакт» поставлена менеджеру.');return}p.st='напомнили';SENT.unshift([dstr(TODAY),p.fio,'Напоминание о сроке','доставлено']);toast(`Напоминание отправлено: «${esc(p.fio.split(' ')[1])}, срок вашего повышения квалификации — ${dstr(exp(p))}. Зачислим на цикл в день заявления, график гибкий. Записать вас?»`)}
function pEnroll(i){openEnroll(i)}
function pCall(i){if(!TASKS.find(t=>t.id===i))TASKS.push({id:i,done:false,res:''});PEOPLE[i].st='в обзвоне';toast('Задача на звонок поставлена на сегодня.')}

SC.archive=()=>{const f=ARC.form;return said('У нас в архиве… на листочке всё, заявление подшито, а электронно есть просто фамилии, дата обучения.','Оцифровываем архив: Excel из «Эрмы» грузится сразу, бумажные анкеты вносятся формой с проверкой дублей.')+
 said2('У нас есть база данных 2025–2026, своя программа «Эрма»… посмотрите, можем ли мы оттуда забрать информацию, телефон и так далее.','Два пути: доступ от автора программы или считывание с экрана роботом. Примерно сутки, данные не теряются.')+
 `<div class="g3"><div class="box"><h3>1 · «Эрма» <small>2025–2026</small></h3><div class="kv"><span>Что забираем</span><b>ФИО, ИИН, телефоны, циклы, даты</b></div><div class="kv"><span>Срок</span><b>≈ сутки</b></div><div class="kv"><span>Статус</span><b>${ERMA.st===2?'загружено '+fmt(ERMA.n)+' записей':'ожидает логин'}</b></div>
 <div class="btns"><button class="bt a" onclick="pullErma('api')">Через доступ</button><button class="bt o" onclick="pullErma('screen')">Считыванием с экрана</button></div></div>
 <div class="box"><h3>2 · Excel-файлы</h3><div class="note" style="margin-top:0">Любые таблицы со списками прошлых лет. Дубли склеиваются по ИИН и ФИО.</div><div class="btns"><button class="bt" onclick="impXls()">Загрузить «Архив 2019–2021.xlsx»</button></div></div>
 <div class="box"><h3>3 · Бумажный архив</h3><div class="note" style="margin-top:0">Анкеты и заявления вносятся формой ниже — с проверкой дублей и сразу попадают в напоминания.</div></div></div>`+
 `<div class="box"><h3>Прогресс оцифровки <small>${fmt(ARC.done)} из ${fmt(ARC.total)} анкет</small></h3><div class="prog"><i style="width:${pct(ARC.done,ARC.total)}%"></i></div><div class="note">${pct(ARC.done,ARC.total)}% · при 60 анкетах в день архив будет внесён за ${Math.ceil((ARC.total-ARC.done)/60)} рабочих дней.</div></div>
 <div class="g2"><div class="box"><h3>Внести анкету</h3>
 <label class="note">ФИО</label><input class="inp" value="${esc(f.fio)}" oninput="setA('fio',this.value)" placeholder="Фамилия Имя Отчество">
 <label class="note">ИИН</label><input class="inp" value="${esc(f.iin)}" oninput="setA('iin',this.value)" placeholder="12 цифр">
 <label class="note">Специальность</label><select class="inp" onchange="setA('spec',this.value)">${SPEC.map((s,i)=>`<option value="${i}">${s[0]}</option>`).join('')}</select>
 <label class="note">Дата последнего обучения</label><input class="inp" type="date" value="${f.date}" onchange="setA('date',this.value)">
 <label class="note">Телефон</label><input class="inp" value="${esc(f.phone)}" oninput="setA('phone',this.value)" placeholder="+7 7…">
 <div class="btns"><button class="bt" onclick="addArc()">Сохранить</button><button class="bt o" onclick="ARC.form={fio:'Ахметова Айгуль Маратовна',iin:'${PEOPLE[0].iin}',spec:0,date:'2021-12-14',phone:''};addArc()">Проверить дубль на примере</button></div></div>
 <div class="box"><h3>Загрузка файлов</h3><div class="kv"><span>Выгрузка из базы «Эрма» (ФИО, даты)</span><b>Excel / CSV</b></div><div class="kv"><span>Скан анкеты</span><b>фото в карточку</b></div><div class="kv"><span>Склейка дублей</span><b>по ИИН и ФИО</b></div><div class="kv"><span>Без телефона</span><b>в задачу «найти контакт»</b></div>
 <div class="btns"><button class="bt" onclick="impXls()">Загрузить «Архив 2019–2021.xlsx»</button></div></div></div>`};

SC.funnel=()=>said('Раньше сами приходили своими ножками, сейчас всё удалённо, не хотят ходить — хотят быстро.','Заявки с сайта, WhatsApp и звонков — в одной воронке; карточка двигается кнопкой.')+
 `<div class="kan">${STG.map((s,c)=>`<div class="col"><h4>${s}<span>${DEALS[c].length}</span></h4>${DEALS[c].map((d,i)=>`<div class="dl ${d[2]?'hot':''}" onclick="mv(${c},${i})"><b>${esc(d[0])}</b>${esc(d[1])}<div class="note" style="margin-top:4px">→ дальше</div></div>`).join('')}</div>`).join('')}</div>
 <div class="note">Клик по карточке — следующий этап. После «Сертификата» человек через 5 лет сам попадает в «Истекает срок».</div>
 <div class="box" style="margin-top:16px"><h3>Откуда заявки за ноябрь</h3>${tbl(['Источник','>Заявок','>Записались','>Конверсия'],[['Напоминание роботом',96,34],['Обзвон по сроку',61,22],['WhatsApp сами',38,15],['Сайт',21,6],['Корпоративные (организации)',9,7]].map(r=>`<tr><td>${r[0]}</td><td class="r num">${r[1]}</td><td class="r num">${r[2]}</td><td class="r num">${pct(r[2],r[1])}%</td></tr>`))}</div>`;

SC.wa=()=>`<div class="g2"><div class="phone"><div class="ph">WhatsApp · Петрова Светлана</div>
 <div class="bub me">Светлана Ивановна, здравствуйте! Срок вашего повышения квалификации по акушерскому делу — ${dstr(exp(PEOPLE[1]))}. Зачислим на цикл в день заявления — учитесь по гибкому графику, можно вечером. Записать вас?</div>
 <div class="bub">Здравствуйте! А онлайн можно? Я на смене через сутки</div>
 <div class="bub me">Да, есть очно-онлайн формат: лекции онлайн, практика 2 дня. Стоимость 58 000 ₸, можно Kaspi.</div>
 <div class="bub">Записывайте, спасибо</div>
 <div class="bub me">Готово: вы зачислены на цикл «Акушерское дело», 72 ч, до 22.12. Пришлю ссылку на оплату и доступ.</div></div>
 <div><div class="box"><h3>Как работает WhatsApp в системе</h3><div class="kv"><span>Переписка</span><b>в карточке слушателя</b></div><div class="kv"><span>Новый номер написал</span><b>создаётся заявка</b></div><div class="kv"><span>Шаблоны</span><b>напоминание, зачисление, оплата, конференция</b></div><div class="kv"><span>Массовые рассылки</span><b>раздел «Рассылки и роботы»</b></div>
 <div class="btns"><button class="bt" onclick="pWA(1)">Отправить шаблон</button><button class="bt o" onclick="pEnroll(1)">Зачислить на цикл</button></div></div>
 ${said('Говорят, что WhatsApp блокируют, что нельзя много сообщений одновременно отправлять.','Ожидаемые сообщения (напоминание о сроке, подтверждение записи) — через Green API, 5 000 ₸/мес. Массовые и маркетинговые — через официальный WhatsApp, там блокировок нет.')}</div></div>`;

SC.cycles=()=>{const act=ENR.filter(e=>!e.done);const L=act.filter(e=>ECF<0||e.c===ECF).sort((a,b)=>a.en-b.en);
 return said2('У нас группы нет, у нас индивидуальное обучение: человек заявление пишет — автоматически зачисляется на цикл… может и вечером заходить после рабочего дня.','Циклы без жёсткого расписания: у каждого слушателя свои даты начала и окончания, прогресс и напоминания.')+
 kpi([['обучаются сейчас',act.length*6,'индивидуально, гибкий график'],['заканчивают за 7 дней',act.filter(e=>dd(e.en,TODAY)>=0&&dd(e.en,TODAY)<=7).length*6,'аттестация'],['отстают от графика',act.filter(e=>enStat(e)[0]==='отстаёт от графика').length*6,'напомнить'],['зачислено в ноябре','58',''],['циклов в справочнике',CYC.length,'']])+
 `<div class="box"><h3>Справочник циклов <small>очно-дистанционно, без расписания групп</small></h3>${tbl(['Цикл','Специальность','>Часы','Формат','>Срок на прохождение','>Обучаются сейчас',''],CYC.map((c,i)=>`<tr><td class="num"><b>${c[0]}</b></td><td>${c[1]}</td><td class="r num">${c[3]}</td><td><span class="tag tl">очно-дистанционно</span></td><td class="r num">${c[4]} нед.</td><td class="r num"><a style="cursor:pointer;color:var(--acc)" onclick="ECF=${i};build()">${act.filter(e=>e.c===i).length*6}</a></td><td><button class="bt s" onclick="EF.c=${i};openEnroll()">Зачислить</button></td></tr>`))}
 <div class="btns"><button class="bt a" onclick="openEnroll()">+ Зачислить по заявлению</button></div></div>
 <div class="box"><h3>Обучающиеся ${ECF<0?'<small>все циклы</small>':`<small>${CYC[ECF][0]} · <a style="cursor:pointer" onclick="ECF=-1;build()">показать все</a></small>`}</h3>
 ${tbl(['Слушатель','Цикл','Начало','Окончание','Прогресс','>Осталось','Статус',''],L.slice(0,16).map(e=>{const i=ENR.indexOf(e);const p=PEOPLE[e.p];const s=enStat(e);const left=dd(e.en,TODAY);return`<tr><td><a style="cursor:pointer" onclick="openP(${p.id})"><b>${esc(p.fio)}</b></a></td><td class="num">${CYC[e.c][0]}</td><td class="num">${dstr(e.st)}</td><td class="num">${dstr(e.en)}</td><td style="min-width:110px">${e.prog}%${bar(e.prog)}</td><td class="r num">${left<0?'—':left+' дн.'}</td><td><span class="tag ${s[1]}">${s[0]}</span></td><td style="white-space:nowrap"><button class="bt s o" onclick="eRemind(${i})">Напомнить</button> <button class="bt s" onclick="eDone(${i})">Аттестация ✓</button></td></tr>`}))}
 <div class="note">Показаны ближайшие к окончанию. Прогресс приходит с учебной платформы или отмечается преподавателем.</div></div>
 <div class="g3"><div class="box"><h3>Напоминания по циклу</h3><div class="kv"><span>Зачислен</span><b>сразу: доступ и памятка</b></div><div class="kv"><span>Середина срока</span><b>«вы прошли половину»</b></div><div class="kv"><span>Осталось 3 дня</span><b>«не забудьте аттестацию»</b></div><div class="kv"><span>Накануне аттестации</span><b>18:00</b></div><div class="btns"><button class="bt o" onclick="go('mail')">Настроить роботов</button></div></div>
 <div class="box"><h3>Гибкий график</h3><div class="note" style="margin-top:0">Медработник на смене или операции — занимается вечером. Система смотрит не на расписание, а на дедлайн и прогресс: кто отстаёт, тот вверху списка.</div></div>
 <div class="box"><h3>Пакет для организации</h3><div class="note" style="margin-top:0">Больница присылает список сотрудников — каждого зачисляем индивидуально, счёт и договор один на организацию.</div><div class="btns"><button class="bt o" onclick="go('orgs')">Больницы и поликлиники</button></div></div></div>`};

SC.conf=()=>{const L=cflt();const tod=CONF.filter(c=>dstr(c.d)===dstr(TODAY));const regN=CONF.filter(c=>c.d>=TODAY).reduce((a,c)=>a+c.reg.length,0);const past=CONF.filter(c=>c.d<TODAY);
 return said2('У нас 143 темы на все филиалы, по пять филиалов в день выступает… полтора месяца расписание… чтобы я уведомляла своих слушателей: сегодня, например, психиатрия, школьная медицина.','Расписание конференций Академии в портале: запись из WhatsApp, анонс по специальности и напоминания со ссылкой. Сама трансляция — на платформе Академии.')+
 kpi([['тем в расписании',CONF.filter(c=>!c.nw).length+(JANLOADED?' + '+CONF.filter(c=>c.nw).length:''),'24.11 – 09.01'+(JANLOADED?' · январь загружен':'')],['сегодня',tod.length,'5 филиалов выступают'],['записано на будущие',regN,'из WhatsApp и звонков'],['пришли на прошедшие',pct(past.reduce((a,c)=>a+(c.came||0),0),past.reduce((a,c)=>a+c.reg.length,0))+'%','по отметкам'],['следующее расписание','≈ 20.12','на январь']])+
 `<div class="box"><h3>Фильтр</h3><div class="flt"><select class="inp" onchange="setCF('when',this.value)">${[['today','Сегодня'],['week','7 дней'],['all','Всё будущее'],['past','Прошедшие']].map(x=>`<option value="${x[0]}" ${CF.when===x[0]?'selected':''}>${x[1]}</option>`).join('')}</select>
 <select class="inp" onchange="setCF('br',this.value)"><option value="all">Все филиалы-докладчики</option>${BR.map(b=>`<option ${CF.br===b?'selected':''}>${b}</option>`).join('')}</select>
 <select class="inp" onchange="setCF('dir',this.value)"><option value="-1">Все направления</option>${DIR.map((d,i)=>`<option value="${i}" ${CF.dir===i?'selected':''}>${d[0]}</option>`).join('')}</select></div>
 <div class="btns"><button class="bt a" onclick="annTomorrow()">Анонс завтрашних — по специальностям</button><button class="bt" onclick="remindReg('day')">Напомнить записанным за день</button><button class="bt" onclick="remindReg('hour')">…за 1 час со ссылкой</button><button class="bt o" onclick="loadJan()">Загрузить расписание на январь (Excel)</button></div></div>
 <div class="box"><h3>Расписание конференций <small>${L.length} тем</small></h3>${tbl(['Дата','Время','Тема','Направление','Выступает филиал','>Записано','',''],L.slice(0,30).map(c=>`<tr${dstr(c.d)===dstr(TODAY)?' style="background:var(--accL,#eef6f4)"':''}><td class="num">${dstr(c.d)}</td><td class="num">${c.t}</td><td><b>${esc(c.topic)}</b>${c.nw?' <span class="tag tl">новое</span>':''}</td><td><span class="tag">${DIR[c.dir][0]}</span></td><td>${c.br}</td><td class="r num">${c.reg.length}${c.came!==null?` <small class="note">пришли ${c.came}</small>`:''}</td><td>${c.d>=TODAY?`<button class="bt s" onclick="confReg(${c.id})">Записать</button>`:`<button class="bt s o" onclick="markCame(${c.id})">+ пришёл</button>`}</td><td>${c.d>=TODAY?`<button class="bt s o" onclick="confAnn(${c.id})">Анонс</button>`:''}</td></tr>`))}
 <div class="note">Видеоконференция идёт на платформе Академии. Портал хранит расписание, записи слушателей и рассылает анонсы и ссылки. Филиал-докладчик и направление — фильтр для контроля других филиалов.</div></div>
 <div class="g2"><div class="box"><h3>Записаны мои слушатели</h3>${CONF.filter(c=>c.d>=TODAY&&c.reg.length).slice(0,6).map(c=>`<div class="kv"><span>${dstr(c.d).slice(0,5)} ${c.t} · ${esc(c.topic)}</span><b>${c.reg.slice(0,2).map(i=>esc(PEOPLE[i].fio.split(' ').slice(0,2).join(' '))).join(', ')}${c.reg.length>2?' +'+(c.reg.length-2):''}</b></div>`).join('')}</div>
 <div class="box"><h3>Отчёт по прошедшим</h3>${tbl(['Дата','Тема','>Записано','>Пришли'],past.slice(-6).reverse().map(c=>`<tr><td class="num">${dstr(c.d).slice(0,5)}</td><td>${esc(c.topic)}</td><td class="r num">${c.reg.length}</td><td class="r num">${c.came||0}</td></tr>`))}</div></div>`};

SC.mail=()=>{const n=PEOPLE.filter(p=>mleft(p)>=0&&mleft(p)<=3).length*17;const c=mailCost(n);
 return said2('Если день рождения у десятерых наших слушателей — можем удалённо сами отправить им?','Да: одной кнопкой, каждому по имени. Остальное делают роботы — по событиям воронки, срокам и расписанию конференций.')+
 `<div class="box"><h3>Роботы <small>условие → шаблон → канал → время</small></h3>${tbl(['Робот','Когда срабатывает','Шаблон','Канал','Время',''],RB.map((r,i)=>`<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td><td class="note" style="margin:0">${esc(r[2])}</td><td>${CHN[r[3]]}</td><td class="num">${esc(r[4])}</td><td style="white-space:nowrap"><button class="bt s ${r[5]?'':'o'}" onclick="tgRb(${i})">${r[5]?'включён':'выключен'}</button> <button class="bt s o" onclick="editRb(${i})">Настроить</button></td></tr>`))}</div>
 <div class="g2"><div class="box"><h3>Сегодня день рождения · ${BDAY.length} слушателей</h3>${BDAY.map(p=>`<div class="kv"><span>${esc(p.fio)}</span><b>${SPEC[p.sp][0]}</b></div>`).join('')}<div class="btns"><button class="bt a" onclick="bdAll()">${BDSENT?'Отправлено ✓':'Поздравить всех ('+BDAY.length+')'}</button></div></div>
 <div class="box"><h3>Канал и стоимость рассылки</h3>
 <label class="note">Канал</label><select class="inp" onchange="setCh(this.value)"><option value="green" ${CH==='green'?'selected':''}>Green API — 5 000 ₸/мес, без лимита (ожидаемые сообщения)</option><option value="waba" ${CH==='waba'?'selected':''}>Официальный WhatsApp — 1 500 бесплатно, далее за сообщение</option></select>
 <label class="note">Тип сообщения</label><select class="inp" onchange="setMK(this.value)"><option value="service" ${MC.kind==='service'?'selected':''}>Сервисное: напоминание, запись (≈15 ₸)</option><option value="marketing" ${MC.kind==='marketing'?'selected':''}>Маркетинговое: акция, поздравление (≈75 ₸)</option></select>
 <div class="kv" style="margin-top:10px"><span>Напоминание «≤ 3 мес»</span><b class="num">${fmt(n)} контактов</b></div><div class="kv"><span>Расход в месяц</span><b class="num">${tg(c)}</b></div>
 <div class="note">${CH==='green'?'Риск: при жалобах «спам» номер могут заблокировать — для массовых акций переключаемся на официальный канал.':'Без блокировок. Первые 1 500 сервисных сообщений в месяц — бесплатно.'}</div>
 <div class="btns"><button class="bt o" onclick="sendNY()">Поставить новогоднюю рассылку</button></div></div></div>
 <div class="box"><h3>Журнал отправки</h3>${tbl(['Дата','Кому','Сообщение','Статус'],SENT.concat([['30.11.2026','Ким Елена Викторовна','Напоминание за 3 мес','прочитано'],['30.11.2026','Ермекова Камила','Робот: зачислена на цикл СД-72','доставлено'],['29.11.2026','212 слушателей · Психиатрия','Анонс конференции 01.12','доставлено'],['28.11.2026','+7 701 … 44','Напоминание за 1 мес','не доставлено — номер не в WhatsApp']]).slice(0,12).map(r=>`<tr><td class="num">${r[0]}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${r[3].indexOf('не ')===0?`<span class="tag bad">${r[3]}</span>`:`<span class="tag ok">${r[3]}</span>`}</td></tr>`))}</div>`};

SC.certs=()=>`${said2('Сертификаты у нас в базе уже выпускаются… это собственность Академии.','Портал сертификаты не выпускает: номер и PDF подтягиваются из «Эрмы» и лежат в карточке, от даты считается следующий срок.')}
 <div class="g31"><div class="box"><h3>Сертификаты из «Эрмы» <small>${CERTS.length}</small></h3>${tbl(['Слушатель','Цикл','Номер в Эрме','Дата','>Следующий срок','Статус'],CERTS.map(c=>{const d=c.dt.split('.');const nx=d[0]+'.'+d[1]+'.'+(parseInt(d[2])+5);return`<tr><td><b>${esc(c.fio)}</b></td><td class="num">${c.cyc}</td><td class="num">${c.no||'—'}</td><td class="num">${c.dt}</td><td class="r num">${nx}</td><td><span class="tag ${c.no?'ok':'warn'}">${c.st}</span></td></tr>`}))}
 <div class="btns"><button class="bt a" onclick="pullCerts()">Подтянуть из «Эрмы»</button><button class="bt o" onclick="go('cycles')">К обучающимся</button></div></div>
 <div class="cert"><h4>Сертификат привязан к карточке</h4><div class="note">Выпущен в «Эрме» · № Э-26/1031</div><div style="margin:10px 0"><b>Абдрахманова Жанар Сериковна</b><br>«Фармация» · 72 ч</div><div class="kv"><span>Выдан</span><b>21.11.2026</b></div><div class="kv"><span>Следующий срок</span><b>21.11.2031</b></div><div class="note">Файл — копия из «Эрмы». Напоминания на 12/6/3/1 мес встают сами.</div></div></div>`;

SC.pay=()=>{const due=PAYS.reduce((a,p)=>a+p[3]-p[4],0);
 return kpi([['выставлено','<span class="num">'+fmt(PAYS.reduce((a,p)=>a+p[3],0))+'</span>','₸ за декабрь'],['оплачено','<span class="num">'+fmt(PAYS.reduce((a,p)=>a+p[4],0))+'</span>','₸'],['долг','<span class="num">'+fmt(due)+'</span>','₸'],['физлица','4',''],['организации','2','договоры, безнал']])+
 `<div class="box"><h3>Оплаты и договоры</h3>${tbl(['Плательщик','Тип','Группа','>Сумма','>Оплачено','Способ',''],PAYS.map((p,i)=>`<tr${p[4]<p[3]?' class="hl"':''}><td><b>${esc(p[0])}</b></td><td>${p[1]}</td><td class="num">${p[2]}</td><td class="r num">${fmt(p[3])}</td><td class="r num">${fmt(p[4])}</td><td>${p[5]}</td><td>${p[4]<p[3]?`<button class="bt s" onclick="payIt(${i})">Отметить оплату</button>`:'<span class="tag ok">оплачено</span>'}</td></tr>`))}
 <div class="note">Для организации — договор, счёт и акт из шаблона; для физлица — договор-оферта и ссылка на оплату Kaspi.</div></div>`};

SC.anal=()=>{const bySp=SPEC.map((s,i)=>{const L=PEOPLE.filter(p=>p.sp===i);return[s[0],L.length*17,L.filter(p=>mleft(p)<=12&&mleft(p)>=0).length*17,L.filter(p=>mleft(p)<0).length*17]});
 return said('Не охвачены 75 процентов.','Охват считаем от числа медработников зоны филиала: кто в сроке, кто подходит, кто ушёл к другим или просрочил.')+
 kpi([['охват зоны','25% → 41%','цель на 2027'],['напоминание → запись','31%','октябрь'],['повторно вернулись','58%','из тех, у кого истёк срок в 2026'],['средний чек','59 200 ₸',''],['доля корпоративных','39%','выручки']])+
 `<div class="g2"><div class="box"><h3>По специальностям</h3>${tbl(['Специальность','>В базе','>Истекает ≤ 12 мес','>Просрочено'],bySp.map(r=>`<tr><td>${r[0]}</td><td class="r num">${r[1]}</td><td class="r num">${r[2]}</td><td class="r num">${r[3]}</td></tr>`))}</div>
 <div class="box"><h3>По организациям <small>доля сотрудников, прошедших у нас</small></h3>${ORG.slice(0,7).map((o,i)=>{const v=[62,48,35,71,22,18,40][i];return`<div class="kv"><span>${esc(o[0])}</span><b class="num">${v}%</b></div>${bar(v)}`}).join('')}<div class="note">Низкая доля — повод для выездного цикла или переговоров с главной медсестрой.</div></div></div>`};

SC.net=()=>`<div class="box"><h3>Сеть филиалов <small>задел на будущее</small></h3>${tbl(['Филиал','Страна','Статус','Подключение'],[['Уральский','Казахстан','<span class="tag ok">в работе</span>','стандартный пакет'],['Атырауский','Казахстан','<span class="tag">не подключён</span>','50% стоимости пакета'],['Актюбинский','Казахстан','<span class="tag">не подключён</span>','50% стоимости пакета'],['Алматинский','Казахстан','<span class="tag">не подключён</span>','50% стоимости пакета'],['Бишкекский','Кыргызстан','<span class="tag">не подключён</span>','50% стоимости пакета'],['Самаркандский','Узбекистан','<span class="tag">не подключён</span>','50% стоимости пакета']].map(r=>`<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`))}
 <div class="note">Каждый филиал — своя копия системы на отдельном сервере: свои данные, свои права. Если два филиала заходят вместе — стоимость пакета делится пополам.</div></div>
 ${said('Если всё будет хорошо, то не только я — другие филиалы тоже могут потянуться.','Показываем результат Уральска на цифрах охвата — и подключаем следующих.')}`;

SC.rights=()=>`<div class="box"><h3>Кто что видит</h3>${tbl(['Раздел','Руководитель','Менеджер','Преподаватель','Администратор','Бухгалтер'],[['Пульт, охват, сеть филиалов','✓','—','—','—','—'],['Истекает срок, обзвон, больницы','✓','✓','—','—','—'],['Слушатели, импорт из Эрмы','✓','✓','только свои','✓','карточка'],['Воронка, WhatsApp','✓','✓','—','—','—'],['Рассылки и роботы','✓','✓','—','✓','—'],['Циклы и обучающиеся','✓','✓','свои','✓','—'],['Конференции Академии','✓','✓','✓','✓','—'],['Сертификаты из Эрмы','✓','✓','✓','—','✓'],['Оплаты и договоры','✓','✓','—','—','✓'],['Роли и права','✓','—','—','✓','—']].map(r=>`<tr>${r.map((c,i)=>`<td>${i?c:'<b>'+c+'</b>'}</td>`).join('')}</tr>`))}
 <div class="note">Набор прав настраивается под каждую роль. Каждый работает под своим логином; журнал фиксирует, кто что изменил. Персональные данные — только на вашем сервере.</div></div>`;

SC.costs=()=>`<div class="g2"><div class="box"><h3>Стоимость разработки <small>подробно — в КП</small></h3><div class="kv"><span>Стандартный пакет для одного филиала (всё, что в демо)</span><b class="num">2 000 000 ₸</b></div><div class="kv"><span>Срок</span><b>4–6 недель</b></div><div class="kv"><span>Оплата</span><b class="num">10 / 45 / 45</b></div><div class="kv"><span>Подписка</span><b class="num">0 ₸</b></div><div class="kv"><span>Сопровождение</span><b>3 мес включено</b></div><div class="kv"><span>Следующий филиал</span><b>50% пакета</b></div><div class="kv"><span>Доработки после запуска</span><b>по часам, 20 $/ч</b></div></div>
 <div class="box"><h3>Расходы провайдерам в месяц</h3><div class="kv"><span>WhatsApp через Green API</span><b class="num">5 000 ₸</b></div><div class="kv"><span>или официальный WhatsApp</span><b>1 500 бесплатно, далее 15–75 ₸</b></div><div class="kv"><span>Сервер</span><b>0 ₸ до 10 ГБ, далее ≈ 5 $</b></div><div class="kv"><span>Домен</span><b>5–10 тыс. ₸ в год</b></div><div class="kv"><span>IP-телефония (опция)</span><b>от 25 000 ₸</b></div></div></div>`;

function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${esc(k)}')"><div class="rav">${v.av}</div><div><b>${esc(k)}</b><span>${esc(v.n)} · ${esc(v.note)}</span></div></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option>${esc(k)}</option>`).join('')}
const allowed=k=>ROLES[role].s.indexOf(k)>=0;
function enter(k){role=ROLES[k]?k:'Руководитель филиала';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');document.getElementById('rsel').value=role;document.getElementById('me').textContent=ROLES[role].av;if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role;if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`Роль <b>${esc(role)}</b>: ${esc(ROLES[role].note)}.`)}
function goSec(k){const S=SEC.find(x=>x.k===k);const f=S.sub.find(x=>allowed(x[0]));if(f)go(f[0])}
function buildRail(){const vis=SEC.filter(s=>s.sub.some(x=>allowed(x[0])));const badge={expiring:byL('l0').length*17,calls:TASKS.filter(t=>!t.done).length||''};
 document.getElementById('rail').innerHTML=vis.map(s=>`<div class="ri ${s.k===SECOF[cur]?'on':''}" onclick="goSec('${s.k}')">${s.n}</div>`+s.sub.filter(x=>allowed(x[0])).map(x=>`<a class="sx ${x[0]===cur?'on':''}" onclick="go('${x[0]}')">${esc(x[1])}${badge[x[0]]?`<i>${badge[x[0]]}</i>`:''}</a>`).join('')).join('');
 document.getElementById('today').innerHTML=`${dstr(TODAY)} · Уральский филиал · истекает ≤ 3 мес: <b>${byL('l3').length*17}</b> · просрочено: <b>${byL('l0').length*17}</b>`;
 document.getElementById('crumb').innerHTML=`${esc(SEC.find(x=>x.k===SECOF[cur]).n)} / <b>${esc(SUBN[cur])}</b> · ${esc(role)}, ${esc(ROLES[role].n)}`}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];buildRail();document.getElementById('ttl').textContent=SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();try{history.replaceState(null,'','?s='+cur)}catch(e){}}
function go(k){if(!allowed(k)){toast('Этой роли раздел недоступен — так работают права. Переключите роль.');return}cur=k;document.getElementById('side').classList.remove('open');build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(m){const t=document.getElementById('toast');t.innerHTML=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6000)}
const TOUR=[['dash','1 · Пульт: охват и сколько истекает по месяцам.'],['expiring','2 · Истекает срок: светофор, фильтр, одно действие на всех.'],['calls','3 · Обзвон на сегодня с результатом в один клик.'],['archive','4 · Импорт из «Эрмы» и оцифровка бумажного архива.'],['cycles','5 · Индивидуальное обучение: зачисление, прогресс, дедлайны.'],['conf','6 · Конференции Академии: запись из WhatsApp, анонсы, напоминания.'],['mail','7 · Роботы, поздравления одной кнопкой, журнал отправки.'],['certs','8 · Сертификаты из «Эрмы» в карточке.'],['funnel','9 · Воронка от заявки до сертификата.'],['anal','10 · Охват по специальностям и организациям.'],['net','11 · Подключение других филиалов.']];
let ti=-1,tRun=false;function tour(){if(tRun){tRun=false;return}tRun=true;ti=-1;step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast('Сценарий закончен — всё кликается.');return}const [k,m]=TOUR[ti];if(!allowed(k))switchRole('Руководитель филиала');cur=k;build();toast('<b>'+m+'</b>');setTimeout(step,5200)}
function stopTour(){tRun=false}
(function(){renderRoles();document.getElementById('rsel').addEventListener('change',e=>switchRole(e.target.value));document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeM();tRun=false}});
 let q='';try{q=new URLSearchParams(location.search).get('s')||''}catch(e){}
 if(q&&SECOF[q]){const r=Object.keys(ROLES).find(k=>ROLES[k].s.indexOf(q)>=0);if(r){cur=q;enter(r)}}})();
