/* Парсер каталога: робот обогащает прайс артикулами брендов, OEM, аналогами (встреча 03.12) */
const PSRC=[
 {k:'A',n:'Сайт-источник A',t:'крупный онлайн-каталог аналогов',on:true,
  rule:[['Что вбить','артикул из прайса (без пробелов и дефисов)'],['Где искать','строка поиска → «Номер детали»'],['Какие поля взять','бренд и номер в таблице «Аналоги», «Оригинальные номера»'],['Куда записать','аналоги · OEM']]},
 {k:'B',n:'Сайт-источник B',t:'интернет-магазин запчастей, открытый каталог',on:true,
  rule:[['Что вбить','OEM-номер'],['Где искать','поиск по номеру → карточка товара'],['Какие поля взять','«Номер производителя», «Кроссы», блок «С этим покупают»'],['Куда записать','артикулы брендов · сопутствующие']]},
 {k:'C',n:'Сайт-источник C',t:'каталог с подбором по авто',on:true,
  rule:[['Что вбить','OEM-номер'],['Где искать','поиск → вкладка «Применяемость»'],['Какие поля взять','марка, модель, кузов, годы'],['Куда записать','применяемость']]},
 {k:'D',n:'Каталоги производителей аналогов',t:'FEBEST, JIKIU, NiBK, MEYLE, ERA…',on:true,
  rule:[['Что вбить','номер аналога, найденный на A/B'],['Где искать','каталог бренда'],['Какие поля взять','размеры, параметры, примечания'],['Куда записать','параметры · проверка']]},
 {k:'E',n:'Сайт-источник E',t:'резервный — включаем, если A–C не нашли',on:false,
  rule:[['Что вбить','название + модель'],['Где искать','общий поиск'],['Какие поля взять','номера и бренды из выдачи'],['Куда записать','аналоги (с флагом «проверить»)']]}
];
const PVER=[['v1','02.12','первые правила по 4 источникам','12 тестовых позиций · аналоги найдены у 12 из 12'],['v2','план','правила по ~100 позициям клиента','разные группы: диски, колодки, радиаторы, прокладки, ШРУСы'],['v3','план','правки по итогам проверки','затем массовый прогон ≈11 000']];
const PRS={ver:'v1',queue:'test',run:false,done:12,total:12,speed:6,sel:0,sent:{},ok:{}};
const PBR=['CTR','Sangsin','555','Mando','Masuma','Kashiyama','GMB','Parts-Mall','FEBEST','JIKIU','NiBK','DMJ'];
const PREL={'Диск':['Колодки передние','Датчик износа колодок','Пыльник суппорта'],'Колодк':['Диск тормозной передний','Пластины противоскрипные','Смазка направляющих'],'Наконечник':['Тяга рулевая','Пыльник рулевой рейки'],'Втулка':['Стойка стабилизатора','Втулка стабилизатора (пара)'],'Генератор':['Ремень приводной','Ролик натяжной'],'Болт':['Гайка развальная','Шайба эксцентрика'],'Гантел':['Опора двигателя передняя','Опора КПП'],'Моторчик':['Резистор печки','Фильтр салона']};
const prel=n=>{const k=Object.keys(PREL).find(k=>n.indexOf(k)>=0);return k?PREL[k]:['—']};
function pRes(){return RC.map((x,i)=>({i,n:x.n,a:x.a,oem:rcSplit(x.oem),an:rcSplit(x.an),brands:rcSplit(x.an).map(t=>t.split(' ')[0]).concat([PBR[i%PBR.length]]),rel:prel(x.n),ap:x.ap,src:x.src,flag:rcFlag(x),log:[['A',rcSplit(x.an).length?'найдены аналоги: '+rcSplit(x.an).length:'нет данных'],['B','OEM и кроссы: '+rcSplit(x.oem).length+'; сопутствующих: '+prel(x.n).length],['C','применяемость: '+(x.ap?'есть':'нет')],['D','параметры и примечания: '+(x.note?'есть':'нет')]],dup:i%3===0?1:0}))}
const pStat=()=>{const R=pRes();const an=R.filter(r=>r.an.length).length;const avg=R.reduce((s,r)=>s+r.an.length+r.oem.length,0)/R.length;const gaps=R.filter(r=>!r.an.length||r.flag).length;return {R,an,avg,gaps}};
let PT=null;
function pRun(){if(PRS.run){PRS.run=false;clearInterval(PT);build();toast('Прогон на паузе. Продолжите в любой момент — робот начнёт с того же места.');return}
 if(PRS.done>=PRS.total){toast('Очередь уже обработана. Загрузите другую очередь или выпустите новую версию правил.');return}
 PRS.run=true;build();toast(`Робот запущен: ${PRS.speed} запросов в минуту на сайт, паузы как у человека, работает круглосуточно.`);
 PT=setInterval(()=>{PRS.done=Math.min(PRS.total,PRS.done+(PRS.total>200?173:7));if(PRS.done>=PRS.total){PRS.run=false;clearInterval(PT);toLog('Парсер','очередь обработана: '+PRS.total+' поз.');toast(`Готово: обработано ${fmt(PRS.total)} позиций. Результат — в таблице ниже, спорное помечено «проверить».`)}if(cur==='parser')build()},900)}
function pQueue(q){if(PRS.run){toast('Сначала поставьте прогон на паузу.');return}PRS.queue=q;if(q==='test'){PRS.total=12;PRS.done=12}else if(q==='hundred'){PRS.total=100;PRS.done=12}else{PRS.total=11240;PRS.done=112}build();toast(q==='test'?'Очередь: 12 тестовых позиций (реальные данные, собраны 02.12).':q==='hundred'?'Очередь: ~100 позиций из разных групп — их пришлёт Дмитрий. Запустите прогон.':'Очередь: весь прайс ≈11 240 позиций — массовый прогон ≈2–3 недели.')}
function pSrc(i){PSRC[i].on=!PSRC[i].on;build();toast(`${esc(PSRC[i].n)}: ${PSRC[i].on?'включён':'выключен'}.`)}
function pRule(i){const s=PSRC[i];openM('Правила: '+esc(s.n),esc(s.t),tbl(['Шаг','Инструкция'],s.rule.map(r=>`<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td></tr>`))+'<p class="note">Под каждый сайт — своя инструкция. Меняем правила → выпускаем новую версию → прогон точнее.</p>')}
function pSpeed(v){PRS.speed=Math.max(1,Math.min(30,parseInt(v)||6));build()}
function pVer(){const n=PVER.findIndex(v=>v[0]===PRS.ver);if(n>=PVER.length-1){toast('Все версии правил выпущены — дальше массовый прогон.');return}PRS.ver=PVER[n+1][0];PVER[n+1][1]='сегодня';toLog('Парсер','правила '+PRS.ver);build();toast(`Выпущена версия правил <b>${PRS.ver}</b>: ${esc(PVER[n+1][2])}.`)}
function pSel(i){PRS.sel=i;build()}
function pOk(i){PRS.ok[i]=!PRS.ok[i];build();toast(PRS.ok[i]?'Позиция отмечена «проверено» — на сайте покажется без пометки.':'Отметка «проверено» снята.')}
function pSend(){const n=pRes().length;RC.forEach((x,i)=>PRS.sent[i]=1);toLog('Парсер','в каталог сайта: '+n+' поз.');build();toast(`${n} обогащённых карточек отправлены в каталог сайта: поиск по номеру бренда теперь их находит.`)}
SC.parser=()=>{const {R,an,avg,gaps}=pStat();const r=R[PRS.sel]||R[0];const pct=Math.round(PRS.done/PRS.total*100);const on=PSRC.filter(s=>s.on).length;
 return `${said('Клиент вбивает свой номер — Brembo, Kashiyama — а у нас нет, и он ушёл к конкуренту. Нам главное — артикулы.','Робот собирает номера брендов и аналоги к каждому артикулу прайса с 3–5 сайтов, которым вы доверяете. Бонус в пакете.')}
 ${kpi([['Очередь',fmt(PRS.total)+' поз.',PRS.queue==='test'?'12 тестовых':PRS.queue==='hundred'?'~100 от клиента':'весь прайс'],['Обработано',pct+'%',fmt(PRS.done)+' из '+fmt(PRS.total)],['Источников',on+' из '+PSRC.length,'вкл/выкл ниже'],['Правила',PRS.ver,'версия'],['Скорость',PRS.speed+' / мин','на сайт, «как человек»']])}
 <div class="box"><h3>Прогон <small>${PRS.run?'идёт · 24/7':'остановлен'}</small></h3>${bar(pct,PRS.run)}
 <div class="btns"><button class="bt y" onclick="pRun()">${PRS.run?'Пауза':'Запустить прогон'}</button><button class="bt o" onclick="pQueue('test')">12 тестовых</button><button class="bt o" onclick="pQueue('hundred')">100 позиций клиента</button><button class="bt o" onclick="pQueue('all')">Весь прайс ≈11 000</button>
 <label class="note" style="display:flex;gap:6px;align-items:center">запросов в минуту <input class="inp sm" style="width:64px" aria-label="Скорость" value="${PRS.speed}" onchange="pSpeed(this.value)"></label></div>
 <p class="note">Робот ходит по сайтам как обычный посетитель: паузы, ограничение скорости, без нагрузки на сайты. Сводит данные разных сайтов, убирает повторы — получается ваш собственный каталог, а не копия конкурента.</p></div>
 <div class="box"><h3>Источники и правила <small>инструкция на каждый сайт</small></h3>${tbl(['Источник','Что это','Статус',''],PSRC.map((s,i)=>`<tr><td><b>${esc(s.n)}</b></td><td>${esc(s.t)}</td><td><span class="tag ${s.on?'ok':''}">${s.on?'включён':'выключен'}</span></td><td><button class="bt s o" onclick="pRule(${i})">Правила</button> <button class="bt s o" onclick="pSrc(${i})">${s.on?'Выкл.':'Вкл.'}</button></td></tr>`))}<p class="note">Какие сайты — выбирает клиент: 3–5 открытых каталогов, которым вы доверяете.</p></div>
 <div class="g2"><div class="box"><h3>Результат обогащения <small>первый прогон, реальные данные 02.12</small></h3>${tbl(['Артикул','Наименование','Аналоги','Статус'],R.map(x=>`<tr style="cursor:pointer" class="${x.i===PRS.sel?'hl':''}" onclick="pSel(${x.i})"><td class="oem">${esc(x.a)}</td><td>${esc(x.n)}</td><td class="r mono">${x.an.length+x.oem.length}</td><td>${PRS.ok[x.i]?'<span class="tag ok">проверено</span>':x.flag?'<span class="tag y">проверить</span>':'<span class="tag b">собрано</span>'}${PRS.sent[x.i]?' <span class="tag ok">на сайте</span>':''}</td></tr>`))}
 <div class="btns"><button class="bt y" onclick="pSend()">Отправить в каталог сайта</button><button class="bt o" onclick="go('scat')">Как это выглядит на сайте →</button></div></div>
 <div class="box"><h3>${esc(r.a)} <small>${esc(r.n)}</small></h3>
 <div class="kv"><span>Артикулы брендов</span><b class="mono" style="white-space:normal;text-align:right">${r.brands.map(esc).join(', ')}</b></div>
 <div class="kv"><span>OEM и кроссы</span><b class="mono" style="white-space:normal;text-align:right">${r.oem.map(esc).join('<br>')}</b></div>
 <div class="kv"><span>Аналоги</span><b class="mono" style="white-space:normal;text-align:right">${r.an.map(esc).join('<br>')}</b></div>
 <div class="kv"><span>Сопутствующие</span><b style="white-space:normal;text-align:right">${r.rel.map(esc).join(', ')}</b></div>
 <div class="kv"><span>Применяемость</span><b style="white-space:normal;text-align:right;font-weight:400">${esc(r.ap)}</b></div>
 <div class="kv"><span>Источники · дата</span><b style="white-space:normal;text-align:right;font-weight:400">${rcSrc(RC[r.i])} · 02.12.2026</b></div>
 <h4 style="margin:10px 0 4px">Лог по позиции</h4>${r.log.map(l=>`<div class="kv"><span>Источник ${l[0]}</span><span>${esc(l[1])}</span></div>`).join('')}<div class="kv"><span>Объединение</span><span>${r.dup?'убран 1 повтор':'повторов нет'}</span></div>
 <div class="btns"><button class="bt ${PRS.ok[r.i]?'o':'y'}" onclick="pOk(${r.i})">${PRS.ok[r.i]?'Снять «проверено»':'Отметить «проверено»'}</button></div></div></div>
 <div class="g2"><div class="box"><h3>Статистика обогащения</h3>
 <div class="kv"><span>Позиций с найденными аналогами</span><b class="mono">${an} из ${R.length}</b></div><div class="kv"><span>В среднем номеров на позицию</span><b class="mono">${avg.toFixed(1).replace('.',',')}</b></div><div class="kv"><span>Пробелы и «проверить»</span><b class="mono">${gaps}</b></div><div class="kv"><span>Проверено менеджером</span><b class="mono">${Object.values(PRS.ok).filter(Boolean).length}</b></div>
 <p class="note">Пробелы — повод добавить источник или поправить правила в следующей версии.</p></div>
 <div class="box"><h3>Версии правил <small>2–3 версии до массового прогона</small></h3>${PVER.map(v=>`<div class="kv"><span><b>${v[0]}</b> · ${esc(v[2])}<br><span class="note">${esc(v[3])}</span></span><span class="tag ${v[0]===PRS.ver?'ok':v[1]==='план'?'':'b'}">${v[0]===PRS.ver?'текущая':v[1]}</span></div>`).join('')}<div class="btns"><button class="bt o" onclick="pVer()">Выпустить следующую версию</button></div></div></div>
 <div class="box"><h3>Как запускаем</h3>${[['1','~100 разных позиций','диски, колодки, радиаторы, прокладки, ШРУСы — и список 3–5 сайтов'],['2','Правила и первый прогон','1–2 суток → первый релиз обогащения, смотрим вместе'],['3','2–3 версии правок','точность растёт'],['4','Весь прайс','≈11 000 позиций, ≈2–3 недели, дальше — новые поступления']].map(x=>`<div class="kv"><span><b>${x[0]} · ${x[1]}</b></span><span style="text-align:right">${x[2]}</span></div>`).join('')}
 <p class="note">Парсер — бонус в пакете (наша оценка 200–300 тыс. ₸). Делаем первым, с предоплаты 310 000 ₸; программа остаётся у вас в любом случае.</p></div>`};
(function(){const si=SEC.findIndex(s=>s.k==='sk');SEC.splice(si+1,0,{k:'prs',m:'portal',n:'Парсер каталога',sub:[['parser','Парсер каталога']]});
 SECOF.parser='prs';SUBN.parser='Парсер каталога';ALL.push('parser');ROLES['Владелец'].s.push('parser');ROLES['Менеджер'].s.push('parser');
 const k=TOUR.findIndex(t=>t[0]==='scat');const st=['parser','Парсер каталога: робот собирает артикулы брендов, OEM и аналоги к каждому артикулу прайса с 3–5 сайтов. Бонус в пакете.'];if(k>=0)TOUR.splice(k,0,st);else TOUR.push(st);
 const _scat=SC.scat;SC.scat=()=>_scat().replace('<h3 style="margin-bottom:6px">Как собирается каталог</h3>','<h3 style="margin-bottom:6px">Как собирается каталог</h3><p><a href="#" onclick="go(\'parser\');return false">Как это собирает парсер →</a></p>');
 const s=new URLSearchParams(location.search).get('s');if(s==='parser'){cur='parser';enter('Владелец')}})();
