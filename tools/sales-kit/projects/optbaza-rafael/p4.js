
/* ---------- 06 · соки ---------- */
const RAW=id=>D.raw.find(r=>r.id===id);
function canMake(s,n){return D.rec[s].every(([r,k])=>RAW(r).q>=k*n)}
function makeBatch(id){const b=D.prod.find(x=>x.id===id);if(!canMake(b.s,b.plan)){toast('Не хватает сырья или тары — смотрите «Рецептуры и сырьё».');return}
 D.rec[b.s].forEach(([r,k])=>{RAW(r).q=Math.round(RAW(r).q-k*b.plan)});b.fact=b.plan-Math.round(b.plan*0.01);b.def=b.plan-b.fact;b.st='на складе';const p=P(b.s);
 D.bat.push({id:'Б-'+(2800+D.bat.length),s:b.s,cell:'H-0'+(2+D.prod.indexOf(b)%5)+'-1',q:Math.floor(b.fact/p.pk),prd:TODAY,exp:addD(TODAY,p.life),price:p.buy,arr:TODAY});
 logA('Гульнара Бекова',`Выпуск ${b.id}: ${fmt(b.fact)} бут. «${p.n}», брак ${b.def}`,'Соки');save();build();toast(`Партия ${b.id} выпущена: ${fmt(Math.floor(b.fact/p.pk))} кор на склад, срок до ${dt(addD(TODAY,p.life))}. Сырьё списано по рецептуре.`)}
SC.prod=()=>head('Соки «Шырын» · выпуск партий','Своё производство: план выпуска, факт и брак по каждой партии. Выпуск сам списывает концентрат, сахар, бутылки, крышки, этикетки и короба по рецептуре и ставит партию на склад с датой и сроком.',btn('Новая партия',"card('newprod')"))+
 said('Раз и два — производим соки.')+
 kpi([['Выпущено в декабре',fmt(D.prod.reduce((a,b)=>a+b.fact,0)+48200)+' бут.'],['Брак',pct((D.prod.reduce((a,b)=>a+(b.def||0),0)+520)/(D.prod.reduce((a,b)=>a+b.fact,0)+48200)*100),'норма до 1,5%','ok'],['Соки на складе',fmt(PR.filter(p=>p.cat.includes('Шырын')).reduce((a,p)=>a+stockQ(p.id),0))+' кор','','ju'],['Хиты продаж','яблочный','420 кор / мес','ok']])+
 blk0('Партии',tbl(['Партия','Продукт','Дата','>План, бут.','>Факт','>Брак','Сырьё хватает','Статус',''],D.prod.map(b=>{const p=P(b.s);const ok=canMake(b.s,b.plan);return `<tr><td class="num">${b.id}</td><td>${p.n}</td><td class="num">${b.d}</td><td class="r">${fmt(b.plan)}</td><td class="r">${fmt(b.fact)}</td><td class="r">${b.def||'—'}</td><td>${b.st==='на складе'?'—':dot(ok?'ok':'bad',ok?'да':'нет')}</td><td>${dot(b.st==='на складе'?'ok':b.st==='в работе'?'ju':'nu',b.st)}</td><td>${b.st!=='на складе'?sbtn('Выпустить',`makeBatch('${b.id}')`,'o'):''}</td></tr>`})))+
 `<div class="note">Партия сока получает свой срок (12 месяцев) и попадает в контроль сроков вместе со всем складом. Акции на сок с подходящим сроком запускаются так же, как на покупной товар.</div>`;
SC.recipe=()=>head('Рецептуры и сырьё','Норма на 1 бутылку по каждому соку и остатки сырья и тары. Видно, на сколько партий хватит и что пора заказать.',btn('Заказать сырьё',"toast('Заявка поставщику концентрата сформирована: апельсиновый 1 000 кг.')",'o'))+
 `<div class="g2">`+blk0('Сырьё и тара',tbl(['Позиция','>Остаток','>Мин. запас','>Цена','Статус'],D.raw.map(r=>`<tr class="${r.q<r.min?'hl':''}"><td>${r.n}</td><td class="r">${fmt(r.q)} ${r.u}</td><td class="r">${fmt(r.min)}</td><td class="r">${tg(r.pr)}</td><td>${dot(r.q<r.min?'bad':r.q<r.min*1.5?'wr':'ok',r.q<r.min?'заказать':'в норме')}</td></tr>`)))+
 blk0('Рецептуры на 1 бутылку',tbl(['Сок','Состав','>Себестоимость бут.'],Object.entries(D.rec).map(([s,R])=>`<tr><td><b>${P(s).n}</b></td><td class="small">${R.map(([r,k])=>RAW(r).n.split(' ')[0]+' '+(k<1?k.toFixed(3).replace(/0+$/,''):k)+' '+RAW(r).u).join(' · ')}</td><td class="r">${tg(R.reduce((a,[r,k])=>a+k*RAW(r).pr,0))}</td></tr>`)))+`</div>`;

/* ---------- 07 · аналитика ---------- */
function abcRows(){const L=PR.map(p=>({p,rev:D.sold[p.id]*p.sell,q:stockQ(p.id),s:D.sold[p.id]})).sort((a,b)=>b.rev-a.rev);const tot=L.reduce((a,x)=>a+x.rev,0);let acc=0;
 return L.map((x,i)=>{acc+=x.rev;x.abc=acc/tot<=0.8?'A':acc/tot<=0.95?'B':'C';x.xyz=['X','Y','Z'][(i*7+x.p.id.charCodeAt(2))%3];x.turn=x.s?Math.round(x.q/x.s*30):999;return x})}
SC.abc=()=>{const L=abcRows();const cnt=k=>L.filter(x=>x.abc===k).length;
 return head('ABC и оборачиваемость','Что приносит деньги (A — 80% выручки), что стабильно продаётся (X) и что лежит. Помогает решить, что держать всегда, что заказывать под заявку, а что убрать из ассортимента.',btn('Выгрузить в Excel',"toast('ABC-XYZ за 30 дней выгружен в Excel.')"))+
 said('Кто продаётся хорошо, следующий заказ в смысле какие делать.')+
 kpi([['Группа A',cnt('A'),'80% выручки','ok'],['Группа B',cnt('B'),'15%'],['Группа C',cnt('C'),'5% — кандидаты на вывод','wr'],['Лежит > 60 дней',L.filter(x=>x.turn>60).length,'позиций','bad']])+
 `<div class="g64"><div>`+blk0('Товары',tbl(['Товар','ABC','XYZ','>Продано, кор','>Выручка','>Остаток','Оборачиваемость'],L.map(x=>`<tr class="cl" onclick="card('sku','${x.p.id}')"><td>${x.p.n}</td><td><span class="lbl ${x.abc==='A'?'g':x.abc==='C'?'r':''}">${x.abc}</span></td><td><span class="lbl">${x.xyz}</span></td><td class="r">${fmt(x.s)}</td><td class="r">${tg(x.rev)}</td><td class="r">${fmt(x.q)}</td><td>${dot(x.turn>60?'bad':x.turn>30?'wr':'ok',x.turn+' дн.')}</td></tr>`)))+`</div><div>`+
 blk('Матрица ABC × XYZ',`<table class="t"><tr><th></th><th>X · стабильно</th><th>Y · колеблется</th><th>Z · редко</th></tr>${['A','B','C'].map(a=>`<tr><th>${a}</th>${['X','Y','Z'].map(z=>`<td class="r" style="background:${a==='A'&&z==='X'?'var(--leafL)':a==='C'&&z==='Z'?'var(--tomL)':''}"><b>${L.filter(x=>x.abc===a&&x.xyz===z).length}</b></td>`).join('')}</tr>`).join('')}</table><div class="small" style="margin-top:8px">AX — держать всегда, автозаказ. CZ — заказывать только под заявку или убрать.</div>`)+`</div></div>`};
SC.reorder=()=>{const L=PR.filter(p=>!p.cat.includes('Шырын')).map(p=>{const q=stockQ(p.id),day=D.sold[p.id]/30,lead=p.sup.includes('Рахат')||p.sup.includes('Алматин')?3:7,need=Math.max(0,Math.ceil(day*(lead+14)-q));return {p,q,day,lead,need,dl:day?Math.round(q/day):999}}).filter(x=>x.need>0||x.dl<20).sort((a,b)=>a.dl-b.dl);
 const by={};L.filter(x=>x.need).forEach(x=>{by[x.p.sup]=by[x.p.sup]||[];by[x.p.sup].push(x)});
 return head('Автозаказ поставщикам','Система считает: продажи в день × (срок поставки + 14 дней запаса) − остаток. Получается готовый заказ по каждому поставщику — остаётся проверить и отправить.',btn('Отправить все заказы',"toast('Заказы отправлены поставщикам в WhatsApp и на почту, копия — в журнале.')",'o'))+
 kpi([['Позиций к заказу',L.filter(x=>x.need).length],['Поставщиков',Object.keys(by).length],['Сумма заказа',tg(L.reduce((a,x)=>a+x.need*x.p.buy,0)),'','ju'],['Закончится < 7 дней',L.filter(x=>x.dl<7).length,'','bad']])+
 Object.entries(by).map(([s,X])=>blk0(s,tbl(['Товар','>Остаток','>Продажи в день','Хватит на','>Срок поставки','>Заказать','>Сумма'],X.map(x=>`<tr><td>${x.p.n}</td><td class="r">${fmt(x.q)} кор</td><td class="r">${x.day.toFixed(1)}</td><td>${dot(x.dl<7?'bad':x.dl<14?'wr':'ok',x.dl+' дн.')}</td><td class="r">${x.lead} дн.</td><td class="r"><b>${x.need} кор</b></td><td class="r">${tg(x.need*x.p.buy)}</td></tr>`)),tg(X.reduce((a,x)=>a+x.need*x.p.buy,0)),sbtn('Отправить',`toast('Заказ «${s.replace(/[«»"]/g,'')}» отправлен.')`))).join('')};
SC.sales=()=>{const M=['Июл','Авг','Сен','Окт','Ноя','Дек'],V=[118,124,131,142,149,salesMonth()/1e6];
 return head('Продажи','Выручка по месяцам, категориям и районам. Собственник видит это из любой страны — без звонков и бумажных отчётов.')+
 kpi([['Декабрь',mln(salesMonth())],['Рост к ноябрю',pct((V[5]/V[4]-1)*100),'','ok'],['Доля своих соков',pct(PR.filter(p=>p.cat.includes('Шырын')).reduce((a,p)=>a+D.sold[p.id]*p.sell,0)/salesMonth()*100),'','ju'],['Средний чек магазина',tg(D.ord.reduce((a,o)=>a+ordSum(o),0)/D.ord.length)]])+
 `<div class="g2">`+blk('Выручка по месяцам, млн ₸',`<div class="chart">${V.map((v,i)=>`<div class="${i===5?'j':''}" style="height:${Math.round(v/Math.max(...V)*100)}%" title="${v.toFixed(1)}"><span>${M[i]}</span></div>`).join('')}</div><div style="height:16px"></div>`)+
 blk0('По районам',tbl(['Район','>Магазинов','>Долг'],AREAS.map(a=>{const S=D.shops.filter(s=>s.area===a);return `<tr><td>${a}</td><td class="r">${S.length}</td><td class="r">${tg(S.reduce((x,s)=>x+s.debt,0))}</td></tr>`})))+`</div>`};

/* ---------- 08 · система ---------- */
SC.onec=()=>head('Обмен с 1С · опция','В стандартном пакете склад, заявки и торговые работают в этой системе — 1С для склада больше не нужна. Если бухгалтерию оставляете в 1С, подключаем обмен отдельным модулем.')+
 said('Торговая программа — она вся на 1С завязана.')+
 `<div class="cmp"><div><h3 style="margin-top:0">Без обмена (в пакете)</h3><ul class="steps"><li>Номенклатура, остатки, партии, сроки — здесь.</li><li>Заявки торговых, сборка, отгрузка — здесь.</li><li>Накладные печатаются отсюда.</li><li>Бухгалтер выгружает реестр в Excel для 1С.</li></ul></div><div><h3 style="margin-top:0">С обменом · +800 000 ₸</h3><ul class="steps"><li>Номенклатура и контрагенты — синхронно с 1С.</li><li>Реализации, возвраты, поступления — в 1С автоматически.</li><li>Оплаты из 1С — в долги магазинов.</li><li>~4 недели, сначала на копии базы.</li></ul></div></div><div style="height:16px"></div>`+
 blk0('Пример журнала обмена (после подключения)',tbl(['Время','Направление','Что','Статус'],[['28.12 09:00','1С → система','Номенклатура: 3 новые позиции','ok'],['28.12 09:00','система → 1С','Реализации за 27.12: 41 документ','ok'],['28.12 09:05','1С → система','Оплаты: 17 поступлений','ok'],['28.12 09:05','система → 1С','Поступление ПР-340','ok']].map(r=>`<tr><td class="num">${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${dot('ok','обменено')}</td></tr>`)));
SC.rights=()=>head('Роли и права','Каждый видит только своё: сборщик — свои строки, торговый — свои магазины, собственник — всё в цифрах. Права меняет директор, без программиста.')+
 blk0('Кто что видит',tbl(['Роль','Кто','Разделы'],Object.entries(ROLES).map(([k,v])=>`<tr class="cl" onclick="switchRole('${k}')"><td><b>${k}</b></td><td class="small">${v.n}</td><td class="small">${v.s.map(s=>SUBN[s]).join(' · ')}</td></tr>`)),'нажмите — войти под ролью')+
 `<div class="note">Сколько пользователей: директор, офис, 3–5 кладовщиков и сборщиков, контролёр, 34 торговых, водители, производство, бухгалтерия — без ограничения и без платы за каждого.</div>`;
SC.log=()=>head('Журнал действий','Кто, когда и что сделал: приёмка, сборка, погрузка, акции, оплаты, выпуск соков. Записи не удаляются.')+blk0('Последние действия',tbl(['Время','Кто','Раздел','Действие'],D.log.slice(0,40).map(l=>`<tr><td class="num">${l.t}</td><td>${esc(l.w)}</td><td><span class="lbl">${l.sec}</span></td><td>${esc(l.a)}</td></tr>`)));
const MEET=[
 ['Сроки годности проверяем вручную каждые две недели, проходим по рядам','Сроки и пороги: каждая партия со сроком, пересчёт каждую ночь','exp'],
 ['Поставить порог 50% или 30% срока — чтобы давало команду на акцию','Пороги задаёте сами, акции одной кнопкой','promo'],
 ['Свежий наверх, старый внизу — первым уходит на заявку','FEFO: система говорит, из какой ячейки брать','stock'],
 ['Склад 1 000 м², второй 1 000 м², третий строится','Карта трёх складов, ряды и ячейки, склад 3 заложен','map'],
 ['Девочки печатают, склад собирает по бумажным накладным','Сводная заявка и лист сборки по ячейкам','wave'],
 ['10 магазинов по одной банке — 10 банок общее','Сводная заявка сама суммирует штуки и коробки','wave'],
 ['Написано 20 — положил 30; водитель не увидел — ревизия','Сборка по штрихкоду: излишек краснеет, сборку не закрыть','pick'],
 ['На паллете 48 коробок — стандартное количество','Скан паллеты = 48 коробок, скан коробки = 24 шт','pick'],
 ['Отгружали в Астану — лишнее положили; по камере не пересчитаешь','Контроль погрузки по каждой накладной','check'],
 ['Водитель забирает 1–2 млн, регионы — фурами','Рейсы и фуры, сумма в машине, водитель на телефоне','trips'],
 ['34 торговых, своя программа на 1С','Приложение торгового внутри системы','tpapp'],
 ['Аналитика: кто продаётся, какой следующий заказ','ABC-XYZ, оборачиваемость, автозаказ','reorder'],
 ['Пришло по такой цене — и как выходит','Деньги на складе: приход → продажа → маржа','money'],
 ['Производим соки','Выпуск партий «Шырын», рецептуры, сырьё','prod'],
 ['Объяснить собственнику, который за границей и привык к бумаге','Пульт собственника: крупно, без таблиц','dash']];
SC.meet=()=>head('Со встречи → в демо','Что вы рассказали 28.12 и где это в демо. Нажмите строку — откроется экран.')+
 blk0('Ваши слова и экраны',tbl(['Вы сказали','Что сделано','Экран'],MEET.map(r=>`<tr class="cl" onclick="go('${r[2]}')"><td>«${r[0]}»</td><td class="small">${r[1]}</td><td>${SUBN[r[2]]}</td></tr>`)));
SC.cost=()=>head('Стоимость и этапы','Разовая разработка под вас. Без абонентской платы: код и сервер передаются компании.')+
 `<div class="g64"><div>`+blk('Стандартный пакет',`<div class="price">${[['Склады: карта трёх складов, адресное хранение, партии и сроки, пороги и акции, приёмка, инвентаризация','входит'],['Сборка по штрихкоду, сводная заявка, контроль погрузки, рейсы, фуры, водитель, расхождения','входит'],['Торговая часть: приложение 34 торговых, магазины, долги, прайсы, акции','входит'],['Производство соков: партии, рецептуры, сырьё и тара','входит'],['Аналитика: пульт собственника, деньги на складе, ABC-XYZ, автозаказ, продажи','входит'],['WhatsApp, телефония, роли, журнал, обучение, перенос номенклатуры','входит']].map(r=>`<div class="pr"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}<div class="pr tot"><span>Итого</span><b>2 500 000 ₸</b></div></div><div class="pay"><div><small>10% · старт и демо</small><b>250 000</b></div><div><small>45% · система на сервере</small><b>1 125 000</b></div><div><small>45% · полировка и сдача</small><b>1 125 000</b></div></div>`)+
 blk('Почему сразу весь пакет',`<div class="cmp"><div><b>Только склад</b><div class="small">склад ~1 500 000 ₸ + обязательный обмен с 1С 800 000 ₸ (торговые остаются на 1С) = <b>2 300 000 ₸</b>, а торговую часть потом всё равно делать отдельно</div></div><div><b>Стандартный пакет</b><div class="small">склад + торговые + логистика + соки + аналитика в одной системе = <b>2 500 000 ₸</b>; 1С для склада не нужна</div></div></div>`)+`</div><div>`+
 blk0('Опции',tbl(['Что','>Стоимость'],[['Обмен с 1С (бухгалтерия, номенклатура, документы)','800 000 ₸'],['ЭДО / ЭЦП: подпись накладных онлайн','≈ 150 000 ₸'],['ТСД-сканеры, принтеры этикеток','оборудование ваше']].map(r=>`<tr><td>${r[0]}</td><td class="r">${r[1]}</td></tr>`)))+
 blk0('Ежемесячно — напрямую поставщикам',tbl(['Что','>Сколько'],[['Сервер','5–10 $'],['WhatsApp','≈ 5 000 ₸'],['Телефония','по тарифу'],['ИИ-функции','по факту'],['Абонплата Pllato','нет']].map(r=>`<tr><td>${r[0]}</td><td class="r">${r[1]}</td></tr>`)))+
 blk('Сроки',`<ol class="steps"><li>Демо под вас — показ с собственником после 08.01.</li><li>2–3 недели: склад, сборка, заявки на сервере на ваших данных.</li><li>Ещё 2–3 недели: полировка с вашей командой, обучение, сдача.</li><li>3 месяца поддержки обязательно, затем 20 $/час.</li></ol>`)+`</div></div>`;

/* ---------- карточки ---------- */
function card(k,a){const C=CARD[k];if(C)C(a)}
CARD.cell=id=>{const B=cellBat(id);openM('Ячейка '+id,B.length?B.length+' партий · стеллаж '+id+', ярусы 1–3':'свободна',B.length?tbl(['Ярус','Товар','Партия','Годен до','Срок','>Остаток'],B.map(b=>`<tr><td class="num">${b.cell.slice(-1)}</td><td>${P(b.s).n}</td><td class="num">${b.id}</td><td class="num">${dt(b.exp)}</td><td>${zdot(b)}</td><td class="r">${b.q} кор</td></tr>`)):'<p>Ячейка свободна — система предложит её при приёмке товара этой зоны.</p>')};
CARD.sku=id=>{const p=P(id),F=fefo(id);openM(p.n,`${p.id} · ${p.cat} · ${p.pk} шт в кор · ${p.pal} кор на паллете · срок ${p.life} дн. · ${esc(p.sup)}`,kpi([['Остаток',fmt(stockQ(id))+' кор'],['Продажи / мес',D.sold[id]+' кор'],['Закуп',tg(p.buy)],['Продажа',tg(p.sell)]])+tbl(['Очередь FEFO','Партия','Ячейка','Произведён','Годен до','Срок','>Остаток'],F.map((b,i)=>`<tr class="${i===0?'ok':''}"><td>${i===0?'<b>брать первой</b>':i+1}</td><td class="num">${b.id}</td><td class="num">${b.cell}</td><td class="num">${dt(b.prd)}</td><td class="num">${dt(b.exp)}</td><td>${zdot(b)}</td><td class="r">${b.q} кор</td></tr>`)))};
CARD.ord=id=>{const o=ORD(id),sh=SH(o.shop);openM('Заявка '+o.id,`${sh.n} · ${sh.area} · торговый ${TPx(o.tp).n} · на ${dt(o.date)}`,tbl(['Товар','>Кол-во','В коробках','>Сумма'],o.items.map(x=>`<tr><td>${P(x.s).n}</td><td class="r">${x.q} шт</td><td>${kb(x.q,P(x.s).pk)}</td><td class="r">${tg(x.q/P(x.s).pk*P(x.s).sell)}</td></tr>`))+`<p class="small">Итого ${tg(ordSum(o))}. Рейс: ${o.trip||'не назначен'}. ${o.cm?'Комментарий: '+esc(o.cm):''}</p>`)};
CARD.claim=id=>{const c=D.cl.find(x=>x.id===id);openM('Претензия '+c.id,c.shop+' · '+c.trip,`<p><b>${c.what}</b></p><table class="t"><tr><td>Кто собирал / вёз</td><td>${c.who}</td></tr><tr><td>Причина</td><td>${c.cause}</td></tr><tr><td>Сумма</td><td>${c.sum?tg(c.sum):'—'}</td></tr><tr><td>Решение</td><td>${c.st}</td></tr></table><p class="small">После запуска сканирования у каждой претензии будет лог: какая коробка, кем и во сколько отсканирована.</p><div class="btns">${btn('Закрыть претензию',`closeCl('${c.id}')`,'o')}</div>`)};
function closeCl(id){const c=D.cl.find(x=>x.id===id);c.st='списано, акт';logA(ROLES[role].n,`Претензия ${id} закрыта`,'Отгрузка');save();closeM();build();toast('Претензия закрыта, акт в журнале.')}
CARD.newcl=()=>openM('Новая претензия','от магазина или с рейса',`<div class="frm"><label class="fld">Клиент<select id="ncs">${D.shops.slice(0,20).map(s=>`<option>${esc(s.n)}</option>`).join('')}</select></label><label class="fld">Что<input id="ncw" value="Не хватает 1 кор"></label><label class="fld">Сумма<input id="ncm" value="6480"></label></div>${btn('Создать',"mkClaim()",'o')}`);
function mkClaim(){const g=i=>document.getElementById(i).value;D.cl.unshift({id:'Р-'+(122+D.cl.length),d:'28.12',shop:g('ncs'),trip:'—',what:g('ncw'),sum:+g('ncm')||0,who:'—',st:'на разборе',cause:'выясняется'});save();closeM();build();toast('Претензия создана.')}
CARD.newrcv=()=>openM('Новая поставка','кладовщик видит её в приёмке',`<div class="frm"><label class="fld">Поставщик<select id="nrs">${[...new Set(PR.map(p=>p.sup))].filter(s=>!s.includes('собств')).map(s=>`<option>${esc(s)}</option>`).join('')}</select></label><label class="fld">Документ<input id="nrd" value="Накл. № 512 от 28.12"></label></div>${btn('Создать',"mkRcv()",'o')}`);
function mkRcv(){const g=i=>document.getElementById(i).value;const s=g('nrs');const L=PR.filter(p=>p.sup===s).slice(0,3).map(p=>[p.id,p.pal,addD(TODAY,-5)]);const id='ПР-'+(343+D.rcv.length);D.rcv.unshift({id,sup:s,doc:g('nrd'),st:'в пути',lines:L,done:{}});D.sc.rcv=id;save();closeM();build();toast('Поставка создана — кладовщик примет её по штрихкоду.')}
CARD.pay=()=>openM('Оплата от магазина','наличные, Kaspi или перечисление',`<div class="frm"><label class="fld">Магазин<select id="pys">${D.shops.filter(s=>s.debt).slice(0,30).map(s=>`<option value="${s.id}">${esc(s.n)} · долг ${tg(s.debt)}</option>`).join('')}</select></label><label class="fld">Сумма<input id="pyv" value="100000"></label></div>${btn('Провести',"doPay()",'o')}`);
function doPay(){const s=SH(document.getElementById('pys').value),v=+document.getElementById('pyv').value||0;s.debt=Math.max(0,s.debt-v);logA(ROLES[role].n,`Оплата ${tg(v)} от ${s.n}`,'Деньги');save();closeM();build();toast('Оплата проведена, долг пересчитан.')}
CARD.newprod=()=>openM('Новая партия сока','план выпуска',`<div class="frm"><label class="fld">Сок<select id="nps">${PR.filter(p=>p.cat.includes('Шырын')).map(p=>`<option value="${p.id}">${p.n}</option>`).join('')}</select></label><label class="fld">Бутылок<input id="npq" value="4800"></label></div>${btn('Запланировать',"mkProd()",'o')}`);
function mkProd(){const s=document.getElementById('nps').value,q=+document.getElementById('npq').value||1200;D.prod.push({id:'ВП-'+(512+D.prod.length),s,plan:q,fact:0,d:'30.12',st:'план'});save();closeM();build();toast('Партия запланирована. Проверка сырья — в таблице.')}

/* ---------- движок ---------- */
function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${k}')"><div class="rav">${v.av}</div><div><b>${esc(k)}</b><span>${esc(v.n)} — ${esc(v.note)}</span></div><i>›</i></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option>${esc(k)}</option>`).join('')}
function setMe(){document.getElementById('me').textContent=ROLES[role].av.slice(0,2);document.getElementById('rsel').value=role}
function enter(k){role=ROLES[k]?k:'Директор базы';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');setMe();if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;setMe();if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`Роль <b>${esc(role)}</b>: ${esc(ROLES[role].note)}.`)}
function buildNav(){
 document.getElementById('railnav').innerHTML=SEC.filter(s=>s.sub.some(x=>allowed(x[0]))).map(s=>{const first=s.sub.find(x=>allowed(x[0]))[0];const on=SECOF[cur]===s.k;return `<a class="ri ${on?'on':''}" onclick="go('${first}')"><em>${s.c}</em>${esc(s.n)}</a>${on?`<div class="subs">${s.sub.filter(x=>allowed(x[0])).map(x=>`<a class="${x[0]===cur?'on':''}" onclick="go('${x[0]}')">${esc(x[1])}</a>`).join('')}</div>`:''}`}).join('');
 const S=SEC.find(x=>x.k===SECOF[cur]);
 document.getElementById('tabs').innerHTML=S.sub.filter(x=>allowed(x[0])).map(x=>`<a class="${x[0]===cur?'on':''}" onclick="go('${x[0]}')">${esc(x[1])}</a>`).join('');
 document.getElementById('crumb').innerHTML=`${esc(S.n)}<b>${esc(SUBN[cur])}</b>`;
 const e=D.bat.filter(b=>zone(b)==='e').length,w=D.bat.filter(b=>zone(b)==='w').length,over=pkLines().filter(l=>l.sc>l.q).length;
 const T=[['r','Критично по сроку',e+' партий','exp'],['a','Внимание по сроку',w+' партий','exp'],[over?'r':'g','Излишек в сборке',over,'pick'],['a','Рейсов на погрузке',D.trips.filter(t=>t.st!=='в пути').length,'trips'],['g','Акций идёт',D.promo.length,'promo']].filter(x=>allowed(x[3]));
 document.getElementById('tick').innerHTML=T.length?`<a class="tl">СЕГОДНЯ</a>`+T.map(x=>`<a class="${x[0]}" onclick="go('${x[3]}')">${x[1]}<b>${x[2]}</b></a>`).join(''):'';
}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];buildNav();document.getElementById('ttl').textContent=SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();try{history.replaceState(null,'','?s='+cur+(location.search.match(/[?&]k=[^&]*/)||[''])[0].replace('?','&'))}catch(e){}}
function go(k){if(!allowed(k)){toast('Этой роли раздел недоступен — так работают права. Переключите роль.');return}cur=k;build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(m){const t=document.getElementById('toast');t.innerHTML=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6500)}

/* ---------- сценарий ▶ ---------- */
const TOUR=[
 ['dash','Собственник','Пульт собственника: деньги на складе, продажи, риск по срокам, ошибки отгрузки, долги — крупно, из любой страны.'],
 ['exp','Директор базы','Сроки годности: каждая партия со сроком, система сама считает процент — обходить ряды с бумагой не нужно.'],
 ['exp','Директор базы','Порог «внимание» 50%, «критично» 30% — задаёте сами, на категорию или товар.'],
 ['promo','Директор базы','Одна кнопка — акции на все красные партии: торговые видят их первой строкой.',()=>autoPromo()],
 ['map','Кладовщик','Карта трёх складов: ряд, стеллаж, ярус. Цвет — самая «старая» партия на ярусе. Склад 3 уже заложен.'],
 ['recv','Кладовщик','Приёмка по штрихкоду: дата производства, срок, ячейку система предлагает сама.'],
 ['tpapp','Торговый представитель','Торговый в магазине: долг, остатки склада, цены и акции — заказ уходит сразу в систему.',()=>{D.cart={P101:48,S701:24,P403:24}}],
 ['orders','Оператор офиса','Заявки 34 торговых уже в системе — ничего не печатаем.'],
 ['wave','Оператор офиса','Сводная заявка: «10 магазинов по банке» = одна строка, порядок по ячейкам — короткий путь сборщика.'],
 ['pick','Сборщик','Сборка по штрихкоду: положил 30 вместо 20 — строка красная, сборку не закрыть.'],
 ['pick','Сборщик','Лишнее убрано — все строки совпали, сборка закрыта.',()=>{pkLines().forEach(l=>D.pk.scan[l.s]=l.q);pkDone()}],
 ['check','Контролёр погрузки','Контроль погрузки: каждая накладная по коробкам. Не совпало — машина не выезжает.',()=>{TRIP('Р-01').ords.forEach(id=>D.chk.scan[id]=chkPlan(ORD(id)))}],
 ['trips','Оператор офиса','Рейсы: город, область, фуры в регионы — что в машине и на какую сумму.',()=>{chkGo('Р-01')}],
 ['drv','Водитель','Водитель: точки по порядку, выгрузка с фото, возвраты — офис видит сразу.'],
 ['prod','Производство соков','Соки «Шырын»: выпуск партии списывает сырьё и ставит сок на склад со сроком.'],
 ['cost','Директор базы','Всё это — стандартный пакет 2 500 000 ₸, оплата 10/45/45, без абонплаты.']
];
let ti=-1,tRun=false,tTo=null;function stopTour(){tRun=false;clearTimeout(tTo)}
function tour(){if(tRun){stopTour();toast('Сценарий остановлен.');return}D=seed();tRun=true;ti=-1;document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast('Сценарий закончен — всё можно нажимать самому. «Сброс» вернёт исходные данные.');return}
 const [k,r,m,f]=TOUR[ti];role=r;setMe();cur=k;if(f){try{f()}catch(e){console.warn(e)}}role=r;setMe();cur=k;build();window.scrollTo(0,0);setTimeout(()=>toast(`<b>${ti+1} из ${TOUR.length} · ${m}</b>`),60);tTo=setTimeout(step,7500)}
D=load();
(function(){renderRoles();document.getElementById('nsc').textContent=ALL.length;document.getElementById('nro').textContent=Object.keys(ROLES).length;
 document.getElementById('rsel').addEventListener('change',e=>switchRole(e.target.value));document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeM();stopTour()}});
 let q='';try{q=new URLSearchParams(location.search).get('s')||''}catch(e){}
 if(q&&SECOF[q]){const pref={pick:'Сборщик',drv:'Водитель',tpapp:'Торговый представитель',check:'Контролёр погрузки'};cur=q;enter(pref[q]&&ROLES[pref[q]].s.includes(q)?'Директор базы':'Директор базы')}})();
