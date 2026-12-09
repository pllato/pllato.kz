
/* ================= ДЕЙСТВИЯ ================= */
let RN=4813,QN=1292;
const now=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
function hist(r,who,t){r.hist.push([now(),who,t])}
function take(id){const r=reqById(id);if(!r||r.st!==0)return;r.st=1;r.mgr='Айдос';hist(r,'Айдос (магазин)','взял в работу — заявка заблокирована для правок');build();toast(`Заявка <b>${id}</b> в работе. Прораб больше не может её менять — магазин собирает ровно то, что видит.`)}
function inv1c(id){const r=reqById(id);if(!r||r.st!==1)return;r.st=2;r.inv='РН-00'+(RN++);hist(r,'Айдос (магазин)',`реализация ${r.inv} из 1С прикреплена`);C1.unshift([now(),'портал ↔ 1С',`Реализация ${r.inv} «Аквалиния Маркет» → «Аквалиния Строй» · ${r.id} · PDF в заявке`,'ok']);build();toast(`В 1С выписана реализация <b>${r.inv}</b> на ${tg(reqSum(r))}. PDF уже в заявке — его видят склад, водитель и прораб.`)}
function toPick(id){const r=reqById(id);if(!r||r.st!==2)return;r.st=3;r.pk='Бекзат';hist(r,'Айдос (магазин)','передал на сборку: Бекзат');build();toast('Заявка у кладовщика в телефоне — маршрут по ячейкам готов.')}
function picked(id){const r=reqById(id);if(!r||r.st!==3)return;r.st=4;r.late=0;hist(r,(r.pk||'Бекзат')+' (склад)','собрал со сканом, ошибок: '+(PICK.err||0));build();toast(`Заявка <b>${id}</b> собрана и стоит в зоне отгрузки.`)}
function ship(id){const r=reqById(id);if(!r||r.st!==4)return;r.st=5;r.dr='Нурбол';hist(r,'Нурбол (водитель)','загрузил и выехал на объект');build();toast(`Отгружено. Прораб видит «машина в пути» и примет по накладной <b>${r.inv}</b>.`)}
function toolIssue(id){const r=reqById(id);if(!r)return;r.st=6;r.acc=[];hist(r,'Айдос (магазин)','инструмент выдан под отчёт: '+r.tools.join(', '));r.tools.forEach((n,k)=>TOOLS.push({inv:'И-03'+(10+k+TOOLS.length),n,cost:45000,o:r.o,iss:'09.12',st:'на объекте'}));build();toast('Инструмент выдан по скану инвентарных номеров и числится за объектом «'+esc(OBJ[r.o].n.split(' · ')[0])+'».')}
function showInv(id){const r=reqById(id);if(!r)return;if(!r.inv){toast('Накладная появится после выписки реализации в 1С.');return}
 openM(`Расходная накладная ${r.inv}`,'PDF из 1С · прикреплён к заявке '+r.id,`<div class="pdf"><h4>Реализация товаров № ${r.inv} от 09.12.2026</h4><div class="small">Поставщик: ТОО «Аквалиния Маркет» · Покупатель: ТОО «Аквалиния Строй» · Объект: ${esc(OBJ[r.o].n)}</div><table style="margin-top:8px"><tr><th>№</th><th>Товар</th><th>Кол-во</th><th>Цена</th><th>Сумма</th></tr>${r.lines.map((l,k)=>{const it=ITEMS[l[0]];return `<tr><td>${k+1}</td><td>${esc(it.n)}</td><td>${fmt(l[1])} ${it.u}</td><td>${fmt(icp(it))}</td><td>${fmt(icp(it)*l[1])}</td></tr>`}).join('')}<tr><td colspan="4"><b>Итого</b></td><td><b>${fmt(reqSum(r))}</b></td></tr></table><div class="small" style="margin-top:8px">Отпустил: ${esc(r.pk||'—')} · Доставил: ${esc(r.dr||'—')} · Принял: ${esc(OBJ[r.o].ch)}</div></div>`)}
function kpiOpen(k){const s=STAFF[k];openM(esc(s.n)+' · '+esc(s.r),'разбор за декабрь',`<div class="kv"><span>Заявок</span><b>${s.jobs}</b><span>В срок</span><b>${pct(s.ontime,s.jobs)}%</b><span>Пересорт</span><b>${s.mis}</b><span>Недовложение</span><b>${s.short}</b><span>Просрочки</span><b>${s.late}</b><span>Премия</span><b>${bonusOf(s)?tg(bonusOf(s)):'нет'}</b><span>Удержание</span><b>${fineOf(s)?tg(fineOf(s)):'нет'}</b></div><div class="hint" style="margin-top:10px">${s.r==='Кладовщик'?'Пример: З-1282 «Самал» — недовложение «Муфта PPR Ø20» 160 из 200, фото прораба; З-1280 — радиаторы не того размера.':'Каждая просрочка — ссылка на заявку и время на каждом шаге.'}</div>`)}
function ruleBonus(){RULES.bonus+=5000;build();toast('Премия теперь '+tg(RULES.bonus)+'. Ведомость пересчитана.')}
function ruleFine(){RULES.fine+=1000;build();toast('Удержание за косяк теперь '+tg(RULES.fine)+'.')}
function actSverki(){openM('Акт сверки за ноябрь 2026','ТОО «Аквалиния Маркет» ↔ ТОО «Аквалиния Строй»',tbl(['Документ','>Дебет','>Кредит'],[['Сальдо на 01.11','—','4 812 300'],['Реализации за ноябрь, 312 шт.','28 406 900','—'],['Оплаты за ноябрь','—','25 000 000'],['Корректировки по расхождениям приёмки','—','186 400'],['<b>Сальдо на 30.11</b>','','<b>8 032 800</b>']].map(x=>`<tr><td>${x[0]}</td><td class="r">${x[1]}</td><td class="r">${x[2]}</td></tr>`))+'<div class="small muted" style="margin-top:8px">Цифры условные. Формируется из реализаций 1С и приёмок объектов.</div>')}
function toolRet(k){const t=TOOLS[k];t.st='возвращён';build();toast(`<b>${t.inv}</b> «${esc(t.n)}» сдан: кладовщик отсканировал номер, с прораба списано.`)}
function toolLost(k){const t=TOOLS[k];t.st='утерян — удержание';build();toast(`<b>${t.inv}</b> отмечен утерянным — удержание ${tg(t.cost)} по правилам, решение за руководителем.`)}
function toolYear(){openM('Инструмент за сезон по объектам','взял · вернул · утерял',tbl(['Объект','>Выдано','>Вернули','>На объекте','>Утеряно, ₸'],OBJ.map(o=>{const ts=TOOLS.filter(t=>t.o===o.i);const lost=ts.filter(t=>t.st.startsWith('утерян'));return `<tr><td>${esc(o.n.split(' · ')[0])}<div class="small muted">${esc(o.ch)}</div></td><td class="r">${ts.length+((o.i*3)%5)}</td><td class="r">${ts.filter(t=>t.st==='возвращён').length+((o.i*3)%5)}</td><td class="r">${ts.filter(t=>t.st==='на объекте'||t.st==='просрочен возврат').length}</td><td class="r">${lost.length?fmt(lost.reduce((s,t)=>s+t.cost,0)):'—'}</td></tr>`})))}
function nq(i,d){const v=Math.max(0,(NEWQ.lines[i]||0)+d*(ITEMS[i].u==='м'?50:ITEMS[i].p>20000?1:10));if(v)NEWQ.lines[i]=v;else delete NEWQ.lines[i];build()}
function ntool(k){if(NEWQ.tools[k])delete NEWQ.tools[k];else NEWQ.tools[k]=1;build()}
function sendReq(){
 if(NEWQ.t==='mat'){const ls=Object.keys(NEWQ.lines).map(i=>[+i,NEWQ.lines[i]]);if(!ls.length){toast('Добавьте хотя бы одну позицию.');return}
  if(NEWQ.edit){const r=reqById(NEWQ.edit);if(r&&r.st===0){r.lines=ls;r.need=NEWQ.need;hist(r,'Ерлан (объект)','изменил заявку: теперь '+ls.length+' поз.');MYSEL=r.id;NEWQ={t:'mat',g:'Автополив',lines:{},need:'11.12',edit:null,tools:{}};go('mmy');toast('Изменения сохранены — менеджер видит новую версию и историю правок.');return}
   toast('Заявку уже взяли в работу — правки закрыты. Создайте новую.');NEWQ.edit=null;build();return}
  const r={id:'З-'+(QN++),o:MYO,t:'mat',st:0,cr:'09.12 '+now(),need:NEWQ.need,lines:ls,hist:[[now(),'Ерлан (объект)','создал заявку: '+ls.length+' поз.']]};REQ.unshift(r);MYSEL=r.id}
 else{const ts=Object.keys(NEWQ.tools).map(k=>TOOLKINDS[k]);if(!ts.length){toast('Выберите инструмент.');return}
  const r={id:'З-'+(QN++),o:MYO,t:'tool',st:0,cr:'09.12 '+now(),need:NEWQ.need,tools:ts,lines:[],hist:[[now(),'Ерлан (объект)','заявка на инструмент: '+ts.join(', ')]]};REQ.unshift(r);MYSEL=r.id}
 NEWQ={t:'mat',g:'Автополив',lines:{},need:'11.12',edit:null,tools:{}};go('mmy');toast('Заявка отправлена. Менеджер магазина видит её в канбане, вы — статус здесь.')}
function editReq(id){const r=reqById(id);if(!r||r.st!==0){toast('Заявку уже взяли в работу — изменить нельзя.');return}NEWQ={t:r.t,g:ITEMS[(r.lines[0]||[19])[0]].g,lines:{},need:r.need,edit:id,tools:{}};r.lines.forEach(l=>NEWQ.lines[l[0]]=l[1]);(r.tools||[]).forEach(n=>{const k=TOOLKINDS.indexOf(n);if(k>=0)NEWQ.tools[k]=1});go('mnew')}
function accSet(k,ok){ACC[k]=ok?{ok:true}:{ok:false,why:'Недовложение'};build()}
function accWhy(k,w){if(ACC[k])ACC[k].why=w;build()}
function accDone(id){const r=reqById(id);if(!r||r.st!==5)return;const n=r.lines.length;for(let k=0;k<n;k++)if(!ACC[k]){toast('Отметьте каждую строку: «сходится» или «расхождение».');return}
 r.acc=r.lines.map((l,k)=>ACC[k].ok?1:0);r.why=r.lines.map((l,k)=>ACC[k].ok?'':ACC[k].why);r.st=6;const bad=r.acc.filter(x=>!x).length;
 hist(r,'Ерлан (объект)',bad?`принял с расхождением: ${bad} поз., фото`:'принял полностью по накладной');
 if(bad){const s=STAFF.find(x=>x.n===r.pk);if(s){r.why.forEach(w=>{if(w==='Недовложение')s.short++;else if(w)s.mis++})}DISC[r.o]++}
 ACC={};build();toast(bad?`Расхождение зафиксировано с фото. Магазин видит разбор, кладовщику <b>${esc(r.pk||'')}</b> начислен косяк в KPI.`:'Принято полностью. Заявка закрыта.')}
function incDo(){INC.lines.forEach(l=>ITEMS[l[0]].st[0]+=l[1]);INC.done=1;C1.unshift([now(),'портал → 1С','Поступление ПН-0321 ТОО «ТехПолимер» · 5 позиций','ok']);build();toast('Приход размещён по ячейкам, этикетки в очереди печати, документ ушёл в 1С.')}
function moveDo(){ITEMS[23].st[0]-=6;ITEMS[23].st[1]+=6;ITEMS[22].st[0]-=60;ITEMS[22].st[1]+=60;MOVES.unshift(['ПМ-0223','09.12','Центр → Магазин на Абая','Клапан электромагнитный 1" × 6, Форсунка 12A × 60','в пути']);build();toast('Перемещение ПМ-0223 создано. Магазин на Абая примет по скану — остатки и 1С обновятся.')}
function invStep(k){const z=ZINV[k];z.done=Math.min(z.cells,z.done+10);if(k===3&&z.done>=98)z.diff=3;build()}
function invAct(){const d=ZINV.reduce((a,z)=>a+z.diff,0);C1.unshift([now(),'портал → 1С',`Инвентаризация ИНВ-018: ${d} расхождений по зонам`,'ok']);build();toast(`Акт ИНВ-018 проведён: ${d} расхождений, корректировка ушла в 1С.`)}
function pickScan(){const r=pickReq();if(!r)return;const route=r.lines.map((l,k)=>({k,it:ITEMS[l[0]]})).sort((a,b)=>a.it.cell.localeCompare(b.it.cell));const n=route.find(x=>PICK.done.indexOf(x.k)<0);if(n)PICK.done.push(n.k);build()}
function pickErr(){PICK.err++;build()}
function c1Sync(){C1.unshift([now(),'1С ↔ портал','Обмен: остатки 3 склада, цены, 2 новых реализации','ok']);build();toast('Обмен с 1С выполнен.')}
function posAdd(i){POS.lines[i]=(POS.lines[i]||0)+1;build()}
function posPay(){if(!Object.keys(POS.lines).length){toast('Чек пустой.');return}POS.lines={};build();toast('Чек пробит ('+POS.pay+'), остаток магазина уменьшен, продажа ушла в 1С.')}

/* ================= КАРКАС ================= */
function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${esc(k)}')"><div class="rav">${v.av}</div><div><b>${esc(k)}</b><span>${esc(v.n)} · ${esc(v.note)}</span></div></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option>${esc(k)}</option>`).join('')}
function enter(k){role=ROLES[k]?k:'Руководство';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');document.getElementById('rsel').value=role;document.getElementById('me').textContent=ROLES[role].av;if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role;if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`Роль <b>${esc(role)}</b>: ${esc(ROLES[role].note)}.`)}
function buildTree(){let n=0;document.getElementById('tree').innerHTML=SEC.filter(s=>s.sub.some(x=>allowed(x[0]))).map(s=>`<div class="tsec"><i>${String(++n).padStart(2,'0')}</i>${s.n}</div>${s.sub.filter(x=>allowed(x[0])).map(x=>`<a class="tit ${x[0]===cur?'on':''}" onclick="go('${x[0]}')">${esc(x[1])}</a>`).join('')}`).join('');
 const S=SEC.find(x=>x.k===SECOF[cur]);document.getElementById('crumb').innerHTML=`${esc(S.n)} / <b>${esc(SUBN[cur])}</b> · ${esc(role)}, ${esc(ROLES[role].n)}`}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];buildTree();document.getElementById('ttl').textContent=SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();try{history.replaceState(null,'','?s='+cur)}catch(e){}}
function go(k){if(!allowed(k)){toast('Этой роли раздел недоступен — так работают права. Переключите роль.');return}cur=k;document.getElementById('treebox').classList.remove('open');build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(m){const t=document.getElementById('toast');t.innerHTML=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6500)}
const TOUR=[
 ['dash','Руководство','1 · Пульт: где сейчас заявки 16 объектов, где встали, косяки на ком, что заканчивается на складе.'],
 ['mnew','Начальник участка','2 · Прораб с телефона собирает заявку: группа → количество. Без чата.',()=>{NEWQ.g='Автополив';nq(19,1);nq(19,1);nq(22,1);nq(21,1)}],
 ['mmy','Начальник участка','3 · Отправил — видит статус. Пока не взяли в работу, может дописать.',()=>sendReq()],
 ['kanban','Менеджер магазина','4 · У менеджера она в канбане первой колонкой.'],
 ['card','Менеджер магазина','5 · «Взять в работу» — правки прораба закрыты. Реализация из 1С — PDF сразу в заявке.',()=>{SELR=REQ[0].id;take(REQ[0].id);inv1c(REQ[0].id)}],
 ['pick','Кладовщик','6 · Кладовщик собирает по маршруту ячеек со сканом. Не тот товар — телефон не пустит.',()=>{pickScan();pickErr()}],
 ['drv','Водитель','7 · Водитель видит рейс и накладную, жмёт «выехал».'],
 ['mmy','Начальник участка','8 · На объекте прораб принимает построчно: одна строка не сошлась — расхождение с фото.',()=>{MYSEL='З-1284';ACC={0:{ok:true},1:{ok:true},2:{ok:false,why:'Не тот размер'},3:{ok:true},4:{ok:true}}}],
 ['kpi','Руководство','9 · Косяк сам упал на кладовщика — в ведомость премий и удержаний.',()=>accDone('З-1284')],
 ['tools','Руководство','10 · Инструмент под отчёт: за кем, на каком объекте, что не вернули.'],
 ['map','Руководство','11 · Склад магазинов по зонам и ячейкам, штрихкоды, инвентаризация по зонам.'],
 ['launch','Руководство','12 · Всё одной системой: 3,3 млн ₸ с 1С, 4–6 недель, без абонплаты.']
];
let ti=-1,tRun=false,tTo=null;function tour(){if(tRun){tRun=false;clearTimeout(tTo);return}tRun=true;ti=-1;step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast('Сценарий закончен — всё можно нажимать самому.');return}const [k,r,m,f]=TOUR[ti];if(role!==r){role=r;document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role}cur=k;build();window.scrollTo(0,0);if(f){try{f()}catch(e){}}setTimeout(()=>toast('<b>'+m+'</b>'),40);tTo=setTimeout(step,6500)}
function stopTour(){tRun=false;clearTimeout(tTo)}
(function(){renderRoles();document.getElementById('rsel').addEventListener('change',e=>switchRole(e.target.value));document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeM();stopTour()}});
 let q='';try{q=new URLSearchParams(location.search).get('s')||''}catch(e){}
 if(q&&SECOF[q]){const pref={mnew:'Начальник участка',mmy:'Начальник участка',mtool:'Начальник участка',pick:'Кладовщик',drv:'Водитель'};const r=pref[q]||'Руководство';cur=q;enter(r)}})();
