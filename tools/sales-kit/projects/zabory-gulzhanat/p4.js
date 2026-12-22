
/* ---------- 07 AI-контроль ---------- */
const AIT=['Неверный размер','Неверная цена','Грубость','Отклонение от скрипта','Не предложил доп. товар','Долгий ответ'];
let AF='open';
SC.ai=()=>{const L=D.ai.filter(a=>AF==='all'||(AF==='open'?!a.st:a.type===AF));
 return head('AI-контроль: звонки и чаты','AI слушает записи звонков и читает переписки WhatsApp. Ловит то, что руководитель раньше узнавал только от недовольного клиента: не та цена, не тот размер, грубость, отход от скрипта.')+
 kpi([['Проверено за неделю','412','звонков и чатов'],['Нарушений',D.ai.length,D.ai.filter(a=>!a.st).length+' не разобрано','wr'],['Сэкономлено',tg(sum(D.ai,a=>a.loss)),'ошибки пойманы до отгрузки','ok'],['Критичных',D.ai.filter(a=>a.sev===3&&!a.st).length,'цена или размер','bad']])+
 `<div class="seg">${[['open','Не разобраны'],['all','Все']].concat(AIT.map(t=>[t,t])).map(f=>`<button class="${AF===f[0]?'on':''}" onclick="AF='${esc(f[0])}';build()">${esc(f[1])}</button>`).join('')}</div>`+
 tbl(['Когда','Менеджер','Канал','Клиент','Нарушение','Что сказано','Риск',''],L.map(a=>`<tr class="cl ${a.sev===3&&!a.st?'hl':''}" onclick="openAI('${a.id}')"><td class="num small">${a.d.slice(8,10)}.12 ${a.d.slice(11)}</td><td>${esc(a.mgr)}</td><td>${srcIc(a.ch==='Звонок'?'Звонок':'WhatsApp')}</td><td>${esc(a.cl)}</td><td><b>${esc(a.type)}</b></td><td class="small" style="max-width:340px">${esc(a.q)}</td><td><span class="sev s${a.sev}">${'●'.repeat(a.sev)}${'○'.repeat(3-a.sev)}</span>${a.loss?`<br><small class="neg">${tg(a.loss)}</small>`:''}</td><td>${a.st?dot('ok','разобрано'):`<button class="bt s y" onclick="event.stopPropagation();aiDone('${a.id}')">Разобрано</button>`}</td></tr>`))+
 `<div class="grid2">`+blk('Что проверяет AI',`<ol class="steps"><li><b>Цена</b> — совпадает ли названная цена с прайсом для этого типа клиента.</li><li><b>Размер</b> — длина, высота, количество в расчёте против того, что говорил клиент.</li><li><b>Скрипт</b> — уточнил ли длину, высоту, цвет; назвал ли срок брони и доставку.</li><li><b>Тон</b> — грубость, раздражение, перебивание.</li><li><b>Доп. продажа</b> — предложил ли колпаки, смесь, калитку.</li><li><b>Скорость</b> — сколько клиент ждал первого ответа.</li></ol>`)+
 blk('Стоимость AI',`<p class="small">Расшифровка звонков и анализ переписок оплачиваются по факту — токены языковой модели. Для 3 менеджеров ориентир <b>20 000–50 000 ₸ в месяц</b> сверх сервера, зависит от числа звонков. Оплачивается напрямую, без нашей наценки.</p>`)+`</div>`;
};
function aiDone(id){const a=D.ai.find(x=>x.id===id);a.st=1;save();closeM();build();toast(`${id} разобрано с менеджером — попадёт в KPI.`)}
function openAI(id){D.sc.ai=id;closeM();go('aicall')}
SC.aicall=()=>{const a=D.ai.find(x=>x.id===D.sc.ai)||D.ai[0];
 const TR={
  'Неверный размер':[['К','Алло, здравствуйте, мне забор нужен, 3D, высота два метра.'],['М','Здравствуйте! Да, есть 2,03. Какая длина?'],['К','У меня 30 метров по фасаду, плюс калитка.'],['М','Хорошо… записал, пятьдесят метров. Цвет?','err'],['К','Зелёный. И доставка в Каскелен.'],['М','Отправлю счёт в WhatsApp.']],
  'Неверная цена':[['К','Сколько панель 1,7 зелёная?'],['М','Панель 1,73 — 7 600 тенге за штуку.','err'],['К','О, дешевле, чем у других. Беру 14 штук.']],
  'Грубость':[['К','А почему так дорого? На рынке рабица дешевле.'],['М','Ну я же вам уже сказал, читайте прайс.','err'],['К','Понятно. Всего доброго.']]
 };
 const T=TR[a.type]||[['К',a.cl+': '+a.q.split('.')[0]],['М',a.q.split('.').slice(1).join('.')||'—','err']];
 return head('Разбор разговора',`${esc(a.id)} · ${esc(a.ch)} · ${esc(a.mgr)} — ${esc(a.cl)} · ${a.d.slice(8,10)}.12 ${a.d.slice(11)}`)+
 `<div class="seg">${D.ai.slice(0,6).map(x=>`<button class="${x.id===a.id?'on':''}" onclick="D.sc.ai='${x.id}';build()">${x.id} · ${esc(x.type)}</button>`).join('')}</div>`+
 `<div class="g64"><div>`+blk('Расшифровка',`<div class="tr">${T.map(t=>`<div class="tl ${t[0]==='К'?'c':'m'} ${t[2]||''}"><b>${t[0]==='К'?'Клиент':'Менеджер'}</b><p>${esc(t[1])}</p>${t[2]?'<em>AI: ошибка здесь</em>':''}</div>`).join('')}</div>`,a.ch==='Звонок'?'запись 2:14, расшифровано автоматически':'переписка WhatsApp')+`</div><div>`+
 blk('Вывод AI',`<div class="aibox"><span class="sev s${a.sev}">${'●'.repeat(a.sev)}${'○'.repeat(3-a.sev)}</span><b>${esc(a.type)}</b><p>${esc(a.q)}</p>${a.loss?`<p class="neg">Возможный ущерб: ${tg(a.loss)}</p>`:''}<p><b>Как исправить:</b> ${esc(a.fix)}</p></div><div class="acts">${a.st?dot('ok','разобрано'):`<button class="bt y" onclick="aiDone('${a.id}')">Разобрано с менеджером</button>`}<button class="bt" onclick="D.tasks.unshift({id:'Т-'+(D.seq.t++),t:'Повторить скрипт: ${esc(a.type)} (${a.id})',who:'${esc(a.mgr)}',due:'${addD(2)}',st:0,from:'AI-контроль'});save();toast('Задача на обучение поставлена ${esc(a.mgr)}.')">Задача на обучение</button></div>`)+
 blk('Скрипт-чек',`${['Поздоровался и представился','Уточнил длину, высоту, цвет','Повторил размеры клиенту','Назвал цену по нужному прайсу','Предложил доп. товар','Назвал срок брони и доставку'].map((s,i)=>`<div class="chk ${i===2&&a.type==='Неверный размер'||i===3&&a.type==='Неверная цена'||i===4&&a.type==='Не предложил доп. товар'||i===0&&a.type==='Грубость'?'':'on'}"><span class="bx"></span><span>${s}</span></div>`).join('')}`)+`</div></div>`;
};
SC.mkpi=()=>{const rows=MG.map(m=>{const O=D.ord.filter(o=>o.mgr===m&&mon(o));const L=D.leads.filter(l=>l.mgr===m);const A=D.ai.filter(a=>a.mgr===m);return {m,rev:sum(O,o=>o.sum),n:O.length,l:L.length,conv:pct(L.filter(l=>l.st>=4&&l.st<6).length,L.length),ans:Math.round(sum(L,l=>l.ans||0)/Math.max(1,L.filter(l=>l.ans).length)),ai:A.length,crit:A.filter(a=>a.sev===3).length,pl:D.plan.byM[m]}});
 return head('KPI менеджеров',`${D.plan.m}: выручка к плану, конверсия заявок, скорость ответа и качество по AI-контролю. Бонус считается из оплаченных заказов.`)+
 `<div class="mk3">${rows.map(r=>`<div class="mk"><div class="mkh"><span class="rav">${MGS[r.m]}</span><div><b>${esc(r.m)}</b><small>${r.m==='Тимур Абдрахманов'?'опт':'розница, WhatsApp'}</small></div></div>
 <div class="mkv"><small>Выручка / план</small><b>${tg(r.rev)}</b>${bar(pct(r.rev,r.pl),pct(r.rev,r.pl)<50?'r':'g')}<small>${pct(r.rev,r.pl)}% от ${mln(r.pl)}</small></div>
 <dl class="dl2"><dt>Заказов</dt><dd>${r.n}</dd><dt>Заявок / конверсия</dt><dd>${r.l} / ${r.conv}%</dd><dt>Среднее время ответа</dt><dd class="${r.ans>15?'neg':''}">${r.ans} мин</dd><dt>Замечаний AI</dt><dd class="${r.crit?'neg':''}">${r.ai}${r.crit?' · критичных '+r.crit:''}</dd><dt>Бонус (оценка)</dt><dd>${tg(sum(D.ord.filter(o=>o.mgr===r.m&&mon(o)),o=>o.paid)*(r.m==='Тимур Абдрахманов'?0.01:0.015))}</dd></dl></div>`).join('')}</div>`+
 hint('KPI считаются сами: выручка — из заказов, конверсия — из заявок, скорость — из чатов, качество — из AI-контроля. Менеджер видит свой результат, руководитель — всех.');
};

/* ---------- 08 Маркетинг ---------- */
SC.mkt=()=>{const M=D.mkt;
 return head('Источники и цена заявки','Сколько стоит заявка и продажа из каждого канала — Instagram, Meta-формы, 2ГИС, WhatsApp, звонки. Видно, куда вкладывать рекламный бюджет.')+
 kpi([['Заявок за 30 дней',sum(M,m=>m.l)],['Рекламный бюджет',tg(sum(M,m=>m.sp))],['Средняя цена заявки',tg(sum(M,m=>m.sp)/sum(M.filter(m=>m.sp),m=>m.l))],['Выручка с рекламы',mln(sum(M.filter(m=>m.sp),m=>m.rev)),'ROMI '+pct(sum(M.filter(m=>m.sp),m=>m.rev)-sum(M,m=>m.sp),sum(M,m=>m.sp))+'%','ok']])+
 tbl(['Источник','>Расход','>Заявок','>Цена заявки','>Продаж','Конверсия','>Цена продажи','>Выручка'],M.map(m=>`<tr><td><b>${esc(m.s)}</b></td><td class="r">${m.sp?tg(m.sp):'—'}</td><td class="r">${m.l}</td><td class="r">${m.sp?tg(m.sp/m.l):'—'}</td><td class="r">${m.dl}</td><td style="width:150px">${bar(pct(m.dl,m.l)*2,'g')}<small class="muted">${pct(m.dl,m.l)}%</small></td><td class="r">${m.sp?tg(m.sp/m.dl):'—'}</td><td class="r">${tg(m.rev)}</td></tr>`))+
 `<div class="grid2">`+blk('Выводы',`<ol class="steps"><li>Звонки и сарафан дают самые крупные чеки — это опт и повторные клиенты.</li><li>Meta-формы дают дешёвые заявки, но конверсия ${pct(M[1].dl,M[1].l)}% — много «просто узнать цену».</li><li>Instagram окупается в ${Math.round(M[0].rev/M[0].sp)} раз — можно поднять бюджет.</li></ol>`)+blk('Откуда берётся источник',`<p class="small">Заявки из Meta и Instagram приходят с меткой кампании, WhatsApp — с номером, звонки — через телефонию. Менеджер ничего не отмечает вручную, поэтому цифрам можно верить.</p>`)+`</div>`;
};

/* ---------- 09 Команда ---------- */
SC.hr=()=>head('Сотрудники и график','12 человек: партнёры, менеджеры, склад, водители, офис. График, система оплаты, отпуска и больничные — в одном списке, без отдельного Excel.')+
 kpi([['Сотрудников',D.hr.length],['Сегодня на работе',D.hr.filter(h=>h[5]==='—'||!/до 23/.test(h[5])).length-1],['Больничный',D.hr.filter(h=>/больнич/.test(h[5])).length,'','wr'],['ФОТ месяц (план)',tg(D.bud[1].pl)]])+
 tbl(['Сотрудник','Должность','Где','График','Оплата','Отпуск / больничный'],D.hr.map(h=>`<tr><td><b>${esc(h[0])}</b></td><td>${esc(h[1])}</td><td>${esc(h[2])}</td><td class="num small">${esc(h[3])}</td><td class="small">${esc(h[4])}</td><td class="${/больнич/.test(h[5])?'neg':''}">${esc(h[5])}</td></tr>`))+
 blk('Табель на неделю',`<div class="heat" style="grid-template-columns:180px repeat(7,1fr)"><div class="h"></div>${['пн 21','вт 22','ср 23','чт 24','пт 25','сб 26','вс 27'].map(d=>`<div class="h">${d}</div>`).join('')}${D.hr.slice(3).map((h,i)=>`<div class="h">${esc(h[0])}</div>${[0,1,2,3,4,5,6].map(d=>{const off=/вт–вс/.test(h[3])?d===0:d===6;const sick=/больнич/.test(h[5])&&d<2;return `<div class="${sick?'l4':off?'l0':'l1'}">${sick?'Б':off?'вых':'8'}</div>`}).join('')}`).join('')}</div>`)+
 hint('простой HR без лишнего: кто работает, кто в отпуске, кто на больничном. Табель для зарплаты собирается из графика, бонусы менеджеров — из KPI.');
SC.tasks=()=>{const me=ROLES[role].n.split(', ')[0];const L=D.tasks.filter(t=>role==='Руководитель'||t.who===me||t.who===role);
 return head('Задачи','Задачи ставятся из заявки, заказа, склада, ЭСФ или AI-контроля — с ответственным и сроком. Просроченные видит руководитель.')+
 kpi([['Открытых',L.filter(t=>!t.st).length],['Просрочено',L.filter(t=>!t.st&&days(t.due)<0).length,'','bad'],['На сегодня',L.filter(t=>!t.st&&days(t.due)===0).length,'','wr'],['Сделано за неделю',L.filter(t=>t.st).length+3,'','ok']])+
 `<div class="kan" style="--n:3">${[['Просрочено',t=>!t.st&&days(t.due)<0],['В работе',t=>!t.st&&days(t.due)>=0],['Сделано',t=>t.st]].map(([n,f])=>`<div class="kc"><h4>${n}<span>${L.filter(f).length}</span></h4>${L.filter(f).map(t=>`<div class="ki"><b>${esc(t.t)}</b><small>${esc(t.who)} · до ${dt(t.due)} · ${esc(t.from)}</small>${t.st?'':`<button class="bt s" onclick="D.tasks.find(x=>x.id==='${t.id}').st=1;save();build();toast('Задача ${t.id} выполнена.')">Готово</button>`}</div>`).join('')||'<div class="ki muted">—</div>'}</div>`).join('')}</div>`+
 blk('Новая задача',`<div class="fm"><label>Что сделать<input id="tkt" value="Позвонить клиенту по брони"></label><label>Кому<select id="tkw">${D.hr.map(h=>`<option>${esc(h[0])}</option>`).join('')}</select></label><label>Срок<input id="tkd" type="date" value="${addD(1)}"></label></div><button class="bt y" onclick="D.tasks.unshift({id:'Т-'+(D.seq.t++),t:document.getElementById('tkt').value,who:document.getElementById('tkw').value,due:document.getElementById('tkd').value,st:0,from:'Вручную'});save();build();toast('Задача поставлена, исполнитель получит уведомление.')">Поставить</button>`);
};

/* ---------- 10 Доставка ---------- */
SC.route=()=>head('Доставки на сегодня','Маршрут по заказам с доставкой: адрес, что везём, кто везёт, нужно ли взять оплату. Водитель отмечает доставку с фото — менеджер видит сразу.')+
 kpi([['Рейсов сегодня',D.route.length],['Доставлено',D.route.filter(r=>r.st===2).length,'','ok'],['Взять оплату на месте',tg(sum(D.route,r=>{const o=ORD(r.ord);return o?debt(o):0}))],['Пробег план',sum(D.route,r=>r.km)+' км']])+
 tbl(['Время','Заказ','Клиент','Адрес','Машина','Груз','>Оплата на месте','Статус'],D.route.map(r=>{const o=ORD(r.ord);return `<tr><td class="num">${r.t}</td><td>${o?ordLink(o.id):r.ord}</td><td>${o?esc(CLI(o.cl).n):''}</td><td>${esc(r.addr)}</td><td class="small">${esc(r.car)}<br><span class="muted">${esc(r.drv)}</span></td><td class="small">${o?o.lines.length+' поз., '+fmt(sum(o.lines,l=>l[1]))+' ед.':''}</td><td class="r">${o&&debt(o)?tg(debt(o)):'—'}</td><td>${dot(r.st===2?'ok':r.st===1?'bl':'mu',['ждёт','в пути','доставлено'][r.st])}</td></tr>`}))+
 hint('стоимость доставки считается в калькуляторе по зоне. Если клиент платит на месте — водитель принимает Kaspi QR, оплата сразу видна в заказе и ДДС.');
SC.drv=()=>{const R=D.route.filter(r=>r.drv==='Серик Касымов');const r=R.find(x=>x.st<2)||R[R.length-1];const o=r&&ORD(r.ord);
 return head('Водитель — телефон','Серик видит маршрут на день, что везти, куда и надо ли взять оплату. Фото выгрузки и подпись клиента — с телефона.')+
 `<div class="mwrap"><div class="phone"><div class="ph-top"><small>Газель 3 т · Серик Касымов</small><b>Маршрут на 22.12</b></div><div class="ph-b">${R.map(x=>{const oo=ORD(x.ord);return `<div class="ph-card ${x===r?'cur':''}"><h5>${x.t} · ${x.ord}<span>${['ждёт','в пути','доставлено'][x.st]}</span></h5><small>${esc(x.addr)}</small>${oo?`<small class="muted">${esc(CLI(oo.cl).n)} · ${esc(CLI(oo.cl).ph)}</small>`:''}${x===r&&oo?`<div style="margin-top:6px">${oo.lines.map(([c,q])=>`<div class="small">${fmt(q)} ${PR(c).u} — ${esc(PR(c).n.split(', ')[0])}</div>`).join('')}</div>${debt(oo)?`<div class="warnb">Взять оплату: <b>${tg(debt(oo))}</b></div>`:''}<div class="photos">${x.photo?'<span>выгрузка</span><span>подпись</span>':''}</div>${x.st===0?`<button class="bigb" onclick="drvGo('${x.id}')">Выехал</button>`:`<button class="bigb o" onclick="drvPhoto('${x.id}')">Фото выгрузки</button>${debt(oo)?`<button class="bigb o" onclick="payOrd('${oo.id}')">Оплата Kaspi QR получена</button>`:''}<button class="bigb k" onclick="drvDone('${x.id}')">Доставлено</button>`}`:''}</div>`}).join('')}</div></div>
 <div class="side2">${blk('Как это работает',`<ol class="steps"><li>Маршрут собирается из заказов с доставкой на сегодня.</li><li>«Выехал» — клиент получает сообщение в WhatsApp: «машина в пути».</li><li>Фото выгрузки и подпись — в карточку заказа, споры «привезли не то» закрываются фотографией.</li><li>Оплата на месте Kaspi QR — сразу в заказе и ДДС.</li></ol>`)}</div></div>`;
};
function drvGo(id){const r=D.route.find(x=>x.id===id);r.st=1;save();build();toast('Клиенту ушло сообщение в WhatsApp: «Машина выехала, будет через ~40 минут».')}
function drvPhoto(id){const r=D.route.find(x=>x.id===id);r.photo=1;save();build();toast('Фото выгрузки прикреплено к заказу.')}
function drvDone(id){const r=D.route.find(x=>x.id===id);r.st=2;r.photo=1;const o=ORD(r.ord);if(o&&o.st<3)shipOrd(o.id);save();build();toast(`Доставка ${r.ord} закрыта, менеджер и клиент получили уведомление.`)}

/* ---------- 11 Настройки ---------- */
const PALS={'6005':['Зелёный RAL 6005','#1f5a3e','#174630','#e3eee7'],'7016':['Графит RAL 7016','#383e42','#26292c','#e7e9ea'],'8017':['Шоколад RAL 8017','#5a3a2c','#432a1f','#f0e7e2'],'5005':['Синий RAL 5005','#1e4f86','#153a63','#e2ebf5'],'3005':['Вишня RAL 3005','#6b1f2a','#511620','#f3e3e5']};
function applyBrand(){const b=D.brand;const p=PALS[b.pal]||PALS['6005'];const c=b.custom||p[1];const r=document.documentElement.style;r.setProperty('--br',c);r.setProperty('--brd',b.custom?shade(c,-.25):p[2]);r.setProperty('--brl',b.custom?shade(c,.85):p[3]);
 document.querySelectorAll('.blogo').forEach(e=>e.textContent=b.logo);document.querySelectorAll('.bsub').forEach(e=>e.textContent=b.sub)}
function shade(h,k){const n=parseInt(h.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const f=x=>Math.round(k<0?x*(1+k):x+(255-x)*k);return '#'+[f(r),f(g),f(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
SC.brand=()=>head('Ваши цвета и логотип','Система оформляется в цвета компании: логотип, фирменный цвет, документы и сообщения клиентам. Попробуйте — переключите цвет ниже, интерфейс сменится сразу.')+
 `<div class="pals">${Object.entries(PALS).map(([k,p])=>`<button class="pal ${D.brand.pal===k&&!D.brand.custom?'on':''}" onclick="D.brand.pal='${k}';D.brand.custom='';save();applyBrand();build()"><i style="background:${p[1]}"></i><b>${p[0]}</b><small>${p[1]}</small></button>`).join('')}</div>`+
 `<div class="grid2">`+blk('Логотип и название',`<div class="fm"><label>Название<input value="${esc(D.brand.logo)}" onchange="D.brand.logo=this.value;save();applyBrand()"></label><label>Подпись<input value="${esc(D.brand.sub)}" onchange="D.brand.sub=this.value;save();applyBrand()"></label><label>Свой цвет (HEX)<input type="color" value="${D.brand.custom||PALS[D.brand.pal][1]}" onchange="D.brand.custom=this.value;save();applyBrand();build()"></label></div><p class="small muted">На старте загружаем ваш логотип (SVG/PNG) — он встаёт в шапку, счета, накладные, КП и прайс-листы.</p>`)+
 blk('Где применяется',`<ol class="steps"><li>Шапка и кнопки системы для всех сотрудников.</li><li>Счета, накладные, АВР, акты сверки — логотип и реквизиты.</li><li>Расчёты и прайс-листы, которые уходят клиентам в WhatsApp.</li><li>Мобильные экраны склада и водителя.</li></ol>`)+`</div>`;
SC.cost=()=>head('Стоимость и этапы','Стандартный пакет Pllato под вашу компанию: CRM с WhatsApp и Instagram, калькулятор и два прайса, склад, упрощённый учёт с ЭСФ, деньги и бюджет, AI-контроль, роли и мобильные экраны.')+
 `<div class="g64"><div><div class="price"><div class="pr"><span>Стандартный пакет: всё из этого демо, настройка под ваши 104 позиции и процессы, обучение команды</span><b>2 500 000 ₸</b></div><div class="pr"><span>Перенос данных: товары, остатки, клиенты из Google Drive и Excel</span><b>включено</b></div><div class="pr"><span>Сопровождение 3 месяца после запуска</span><b>включено</b></div><div class="pr tot"><span>Итого</span><b>2 500 000 ₸</b></div></div>
 <div class="pay"><div><small>Предоплата 10%</small><b>250 000</b></div><div><small>45% — после приёмки этапа 1</small><b>1 125 000</b></div><div><small>45% — после запуска</small><b>1 125 000</b></div></div>
 ${blk('Этапы, 4–6 недель',`<ol class="steps"><li><b>Неделя 1.</b> Каталог, прайсы, остатки, роли. Подключение WhatsApp Business API и Instagram.</li><li><b>Недели 2–3.</b> Заявки, чаты, калькулятор, заказы и бронь, склад, документы и ЭСФ. Приёмка этапа 1.</li><li><b>Недели 4–5.</b> Деньги и бюджет, AI-контроль звонков и чатов, маркетинг, доставка, мобильные экраны.</li><li><b>Неделя 6.</b> Обучение, перенос данных, запуск, правки по ходу работы.</li></ol>`)}</div><div>`+
 blk('Ежемесячно, по факту',tbl(['Что','>Сколько'],[['Сервер','5–10 $ / мес'],['WhatsApp Business API','≈ 5 000 ₸ / мес'],['AI-контроль (токены)','20 000–50 000 ₸ / мес'],['Абонентская плата Pllato','нет']].map(r=>`<tr><td>${r[0]}</td><td class="r">${r[1]}</td></tr>`)))+
 blk('По желанию, позже',tbl(['Опция','>Стоимость'],[['Интеграция с 1С (когда понадобится)','800 000 ₸'],['ЭДО / ЭЦП: подпись документов онлайн','150 000 ₸'],['Доработки после 3 месяцев','20 $ / час']].map(r=>`<tr><td>${r[0]}</td><td class="r">${r[1]}</td></tr>`)))+
 `<p class="note small">Система остаётся вашей: код и данные передаются компании, без привязки к подписке.</p></div></div>`;

/* ================= движок ================= */
function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${esc(k)}')"><div class="rav">${v.av}</div><div><b>${esc(k)}</b><span>${esc(v.n)} — ${esc(v.note)}</span></div><i>›</i></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option>${esc(k)}</option>`).join('')}
function setMe(){document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role}
function enter(k){role=ROLES[k]?k:'Руководитель';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');setMe();if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;setMe();if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`Роль <b>${esc(role)}</b>: ${esc(ROLES[role].note)}.`)}
function buildNav(){
 document.getElementById('railnav').innerHTML=SEC.filter(s=>s.sub.some(x=>allowed(x[0]))).map(s=>{const first=s.sub.find(x=>allowed(x[0]))[0];return `<a class="ri ${SECOF[cur]===s.k?'on':''}" onclick="go('${first}')" title="${esc(s.n)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${s.ic}"/></svg><span>${esc(s.n)}</span></a>`}).join('');
 const S=SEC.find(x=>x.k===SECOF[cur]);
 document.getElementById('tabs').innerHTML=S.sub.filter(x=>allowed(x[0])).map(x=>`<a class="tab ${x[0]===cur?'on':''}" onclick="go('${x[0]}')">${esc(x[1])}</a>`).join('');
 document.getElementById('crumb').innerHTML=`<span>${S.c}</span> ${esc(S.n)}`;
 const on=document.querySelector('.ri.on');if(on&&window.innerWidth<860){const m=on.parentNode;m.scrollLeft=Math.max(0,on.offsetLeft-m.clientWidth/2+on.clientWidth/2)}
}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];buildNav();document.getElementById('ttl').textContent=SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();const ms=document.getElementById('msgs');if(ms)ms.scrollTop=ms.scrollHeight;try{history.replaceState(null,'','?s='+cur+(location.search.match(/[?&]k=[^&]*/)||[''])[0].replace('?','&'))}catch(e){}}
function go(k){if(!allowed(k)){toast('Этой роли раздел недоступен — так работают права. Переключите роль.');return}cur=k;build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(m){const t=document.getElementById('toast');t.innerHTML=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6500)}

/* сценарий: заявка в WhatsApp → расчёт → бронь → счёт → оплата → отгрузка → ЭСФ → AI */
const TOUR=[
 ['dash','Руководитель','1 · Пульт Гульжанат: продажи к плану, маржа, заявки без ответа, долги, горящие ЭСФ и замечания AI — одним экраном.'],
 ['leads','Менеджер розницы','2 · Утро. В WhatsApp написала Жанар: «забор 3D зелёный, 35 м, 1,7, доставка в Каскелен». Заявка уже в ленте.',()=>{LF='all'}],
 ['chat','Менеджер розницы','3 · Айдана берёт заявку — переписка идёт в CRM, AI подсказывает ответ.',()=>{const l=D.leads.find(x=>x.id==='Л-418');if(l.st===0){l.st=1;l.ans=4}D.sc.lead='Л-418'}],
 ['calc','Менеджер розницы','4 · Калькулятор: 35 м → 14 панелей, 15 столбов, 45 хомутов, пескобетон, калитка, доставка — по розничному прайсу, с проверкой остатка.',()=>{leadCalc('Л-418');D.calc.cl='Бекова Жанар';D.calc.zone='Каскелен';D.calc.pl='Розница'}],
 ['orders','Менеджер розницы','5 · Клиент согласна: «Забронировать» — товар закреплён на 3 дня, счёт ушёл в WhatsApp одной кнопкой.',()=>{if(!D.ord.find(o=>CLI(o.cl).n==='Бекова Жанар'))calcOrder(1);closeM();OF='act'}],
 ['orders','Бухгалтер','6 · Оплата Kaspi пришла — заказ «Оплачен», деньги в ДДС.',()=>{const o=D.ord.find(o=>CLI(o.cl).n==='Бекова Жанар');if(o&&o.paid<o.sum)payOrd(o.id)}],
 ['wmob','Кладовщик','7 · Кладовщик на базе видит заказ на телефоне, собирает и жмёт «Отгрузить» — остатки списаны, накладная готова.',()=>{WM='ship'}],
 ['esf','Бухгалтер','8 · При отгрузке сам создан черновик ЭСФ со сроком 15 дней. Асемай отправляет те, что горят.',()=>{const o=D.ord.find(o=>CLI(o.cl).n==='Бекова Жанар');if(o&&o.st<3)shipOrd(o.id)}],
 ['drv','Водитель','9 · Водитель: маршрут, фото выгрузки, «Доставлено» — клиент получил уведомление.'],
 ['ai','Руководитель','10 · AI-контроль: Ерасыл записал 50 м вместо 30 — ошибка поймана до отгрузки, ущерб 154 000 ₸ не случился.',()=>{AF='open'}],
 ['aicall','Руководитель','11 · Разбор: расшифровка звонка, место ошибки, как исправить, задача на обучение.',()=>{D.sc.ai='AI-27'}],
 ['inv','Закуп и склад','12 · Инвентаризация зоны «3D-сетка»: факт с телефона, расхождения в деньгах.',()=>{D.inv.zone='3D-сетка';invAuto()}],
 ['budget','Руководитель','13 · Бюджет отделов: план и факт из ДДС, перерасход видно до конца месяца.'],
 ['brand','Руководитель','14 · Система в ваших цветах: логотип и фирменный цвет на экранах и в документах.',()=>{D.brand.pal='7016';D.brand.custom='';applyBrand()}],
 ['cost','Руководитель','15 · Всё это — 2 500 000 ₸, 4–6 недель, оплата 10/45/45, без абонплаты. 1С — позже, когда понадобится.',()=>{D.brand.pal='6005';applyBrand()}]
];
let ti=-1,tRun=false,tTo=null;function stopTour(){tRun=false;clearTimeout(tTo)}
function tour(){if(tRun){stopTour();toast('Сценарий остановлен.');return}D=seed();applyBrand();tRun=true;ti=-1;step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast('Сценарий закончен — всё можно нажимать самому. Кнопка «Сброс» вернёт исходные данные.');return}
 const [k,r,m,f]=TOUR[ti];role=r;setMe();cur=k;if(f){try{f()}catch(e){console.warn(e)}}role=r;setMe();cur=k;build();window.scrollTo(0,0);setTimeout(()=>toast('<b>'+m+'</b>'),60);tTo=setTimeout(step,7000)}
(function(){renderRoles();applyBrand();document.getElementById('nsc').textContent=ALL.length;document.getElementById('nro').textContent=Object.keys(ROLES).length;document.getElementById('nsku').textContent=D.P.length;
 document.getElementById('rsel').addEventListener('change',e=>switchRole(e.target.value));document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeM();stopTour()}});
 let q='';try{q=new URLSearchParams(location.search).get('s')||''}catch(e){}
 if(q&&SECOF[q]){const pref={wmob:'Кладовщик',drv:'Водитель'};cur=q;enter(pref[q]||'Руководитель')}})();
