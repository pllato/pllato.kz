
/* ================= ДЕЙСТВИЯ ================= */
const ACT={debt:'Напоминание о долге 412 000 ₸ ушло в WhatsApp бухгалтеру клиента, задача менеджеру на завтра.',xls:'Файл Excel сформирован — в демо скачивание не запускается.',analog:'Аналог есть: Астана 6 шт, ячейка B-02-3-06. Можно предложить клиенту вместо оригинала.',print1:'Этикетки отправлены на принтер склада Xprinter XP-365B.',printRack:'20 ярлыков ячеек стеллажа отправлены на печать.',wa:'Счёт и состав заказа отправлены клиенту в WhatsApp с номера компании.',scanpos:'Скан: втулка стабилизатора MG-03222 — добавлена в чек.',pdf:'PDF открывается в кабинете клиента — в демо файл не скачивается.'};
function act(k){toast(ACT[k]||'Готово.')}
function reoMake(){REO.made=1;C1.unshift(['сейчас','→ 1С','Заказ поставщику ЗП-2026-0312: '+ITEMS.filter(x=>x.qa+x.qk<=x.mn*1.2&&x.s90>0).length+' позиций, 4 поставщика','ok']);build();toast('Заказ поставщикам собран по брендам и ушёл в 1С как ЗП-2026-0312.')}
function staleAct(i){const x=ITEMS[i];toast(x.d>=180?`«${esc(x.n)}»: на сайте −20%, в карточке метка «распродажа». Через 30 дней — отчёт, продалось ли.`:`Предложение по «${esc(x.n)}» отправлено автопаркам, у которых эта модель автобуса.`)}
function incAcc(){INC.acc=1;build();toast('Приход принят по ГТД: количество сверено, ТН ВЭД и страна записаны в карточки.')}
function incPrint(){if(!INC.acc)return;INC.printed=1;build();toast('41 этикетка ушла на принтер. Дальше — размещение с телефона.')}
function movAcc(k){const m=MOV[k];m.st='принято';m.diff='сошлось по всем позициям';m.lines.forEach(l=>{ITEMS[l[0]].qk+=l[1];ITEMS[l[0]].qa=Math.max(0,ITEMS[l[0]].qa-l[1])});C1.unshift(['сейчас','→ 1С','Перемещение '+m.id+' Астана → Актобе принято','ok']);build();toast(m.id+' принято в Актобе по скану. Остатки филиала обновились.')}
function movReq(){MREQ.sent=1;build();toast('Заявка Актобе пришла в Астану — кладовщик соберёт её по ячейкам как обычный заказ.')}
function zoneGo(k){const z=ZONES[k];z.done=Math.min(z.sku,z.done+120);build();toast(`Зона ${z.z}: ещё 120 позиций с адресом и этикеткой. Всего оцифровано ${fmt(zdone())}.`)}
function dealNext(){const r=REQ[SELR];const i=STAGES.indexOf(r.st);if(i>=STAGES.length-1)return;r.st=STAGES[i+1];
 if(r.st==='резерв')r.lines.forEach(l=>ITEMS[l[0]].res+=l[1]);
 if(r.st==='счёт'){r.inv=r.inv||'СЧ-2026-4415';C1.unshift(['сейчас','→ 1С','Счёт '+r.inv+' для '+CL[r.c].n,'ok'])}
 if(r.st==='оплачен')C1.unshift(['сейчас','← 1С','Оплата по '+r.inv+' из выписки','ok']);
 if(r.st==='собран')PICK={req:SELR,done:r.lines.map(l=>l[0]),err:0,shipped:0};
 if(r.st==='отгружен'){r.lines.forEach(l=>{const x=ITEMS[l[0]];x.qa=Math.max(0,x.qa-l[1]);x.res=Math.max(0,x.res-l[1])});C1.unshift(['сейчас','→ 1С','Реализация по '+r.inv+', ЭСФ в очереди','ok'])}
 build();toast({'резерв':'Товар зарезервирован — другой клиент его не купит.','счёт':'Счёт создан в 1С и отправлен клиенту — PDF ниже.','оплачен':'Оплата пришла из выписки и сама привязалась к счёту.','собран':'Кладовщик собрал заказ по ячейкам со сканом.','отгружен':'Отгружено по скану. Реализация ушла в 1С, остатки списаны.'}[r.st])}
function posPay(){if(POS.paid)return;POS.paid=1;POS.lines.forEach(l=>ITEMS[l[0]].qa=Math.max(0,ITEMS[l[0]].qa-l[1]));build();toast('Чек пробит через ОФД, оплата: '+POS.pay+'. Остатки списаны с ячеек.')}
function shopAdd(i){SHOP.cart[i]=(SHOP.cart[i]||0)+1;SHOP.sent=0;build();toast(`«${esc(ITEMS[i].n)}» в корзине.`)}
function shopOrder(){const ks=Object.keys(SHOP.cart);if(!ks.length)return;const id='З-'+(1842+REQ.length-6);const sh=(document.getElementById('shipSel')||{}).value||'Самовывоз, Астана';
 REQ.unshift({id,c:SHOP.client,src:'сайт',t:'сейчас',lines:ks.map(i=>[+i,SHOP.cart[i]]),st:'новая',inv:'',ship:sh});SELR=0;SHOP.sent=1;SHOP.order=id;SHOP.cart={};build();toast(`Заказ ${id} отправлен. У менеджера он уже в «Заявках юрлиц», клиент видит его в кабинете.`)}
function repeatOrd(id){const r=REQ.find(q=>q.id===id);r.lines.forEach(l=>SHOP.cart[l[0]]=(SHOP.cart[l[0]]||0)+l[1]);SHOP.sent=0;go('shop');toast('Заказ '+id+' скопирован в корзину — можно поправить количество.')}
function scanStep(){const L=INC.lines;if(SCN.step>=L.length)return;const l=L[SCN.step],x=ITEMS[l[0]];
 if(!SCN.half){SCN.half=1;build();toast('Деталь опознана: '+esc(x.n)+'. Теперь — ячейка.');return}
 SCN.half=0;SCN.step++;SCN.log.push([x.n,'→ '+INC_CELL[l[0]]+' · '+l[1]+' '+x.u,0]);x.cell=x.cell||INC_CELL[l[0]];if(SCN.step>=L.length){INC.placed=1;C1.unshift(['сейчас','→ 1С','Поступление по ГТД '+INC.gtd+' размещено, остатки','ok'])}build()}
function scanWrong(){const l=INC.lines[SCN.step];if(!l)return;SCN.log.push(['Ячейка B-02-3-09 вместо '+INC_CELL[l[0]],'система спросила причину: «место занято» — новый адрес запомнен',1]);build();toast('Кладовщик положил в другую ячейку — система запомнила новый адрес и причину.')}
function pickNext(){const r=REQ[PICK.req];const L=r.lines.map(l=>ITEMS[l[0]]).sort((a,b)=>(a.cell||'Z').localeCompare(b.cell||'Z'));const n=L.find(x=>PICK.done.indexOf(x.i)<0);if(n){PICK.done.push(n.i);PICK.err=0}build()}
function pickErr(){PICK.err=1;build();toast('Не та деталь — система не дала положить её в заказ.')}
function pickShip(){PICK.shipped=1;const r=REQ[PICK.req];if(STAGES.indexOf(r.st)<4)r.st='собран';build();toast('Заказ '+r.id+' собран и лежит в зоне отгрузки. Менеджер видит статус «собран».')}
function rcStep(){const k=RC.list.findIndex((o,j)=>RC.done.indexOf(j)<0);if(k>=0)RC.done.push(k);build()}
function rcFix(){RC.fixed=1;ZONES[1].done=Math.min(ZONES[1].sku,ZONES[1].done+22);build();toast('Акт ИНВ-042: картридж осушителя −1. Стеллаж B-05 закрыт, зона B оцифрована дальше.')}
function c1Sync(){C1.unshift(['сейчас','↔ 1С','Обмен: остатки 2 склада, 3 новых контрагента, прайс без изменений','ok']);build();toast('Обмен с 1С выполнен.')}

/* ================= КАРКАС ================= */
function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${esc(k)}')"><div class="rav">${v.av}</div><div><b>${esc(k)}</b><span>${esc(v.n)} · ${esc(v.note)}</span></div></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option>${esc(k)}</option>`).join('');
 const g=document.getElementById('glbar');if(g)g.innerHTML=bars('A-03-2-04').replace(/^<svg[^>]*>|<\/svg>$/g,'');if(g)g.setAttribute('viewBox','0 0 120 54'),g.setAttribute('preserveAspectRatio','none')}
function enter(k){role=ROLES[k]?k:'Владелец';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');document.getElementById('rsel').value=role;document.getElementById('me').textContent=ROLES[role].av;if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role;if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`Роль <b>${esc(role)}</b>: ${esc(ROLES[role].note)}.`)}
function buildRail(){const secs=SEC.filter(s=>s.sub.some(x=>allowed(x[0])));
 document.getElementById('rail').innerHTML=secs.map(s=>`<a class="ri ${s.k===SECOF[cur]?'on':''}" onclick="go('${s.sub.find(x=>allowed(x[0]))[0]}')">${s.n}</a>`).join('');
 const S=SEC.find(x=>x.k===SECOF[cur]);
 document.getElementById('stops').innerHTML=`<div class="ln">${S.sub.filter(x=>allowed(x[0])).map(x=>`<div class="stp ${x[0]===cur?'on':''}" onclick="go('${x[0]}')"><i></i><span>${esc(x[1])}</span></div>`).join('')}</div>`;
 document.getElementById('crumb').innerHTML=`${esc(S.n)} / <b>${esc(SUBN[cur])}</b> · ${esc(role)}, ${esc(ROLES[role].n)}`}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];buildRail();document.getElementById('ttl').textContent=SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();try{history.replaceState(null,'','?s='+cur)}catch(e){}}
function go(k){if(!allowed(k)){toast('Этой роли раздел недоступен — так работают права. Переключите роль.');return}cur=k;build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(m){const t=document.getElementById('toast');t.innerHTML=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6500)}
const TOUR=[
 ['dash','Владелец','1 · Пульт: деньги на складе, что заканчивается, что лежит мёртвым грузом, сколько склада уже в порядке.'],
 ['shop','Клиент · юрлицо','2 · Снабженец автопарка ищет по OEM, видит свой оптовый прайс и остаток в Астане и Актобе.',()=>{SHOP.q='';shopAdd(18);shopAdd(19);shopAdd(0)}],
 ['shop','Клиент · юрлицо','3 · Оформляет заказ сам — без звонка.',()=>shopOrder()],
 ['reqs','Менеджер по продажам','4 · Заказ уже в заявках у менеджера — с ценами клиента и остатками.'],
 ['deal','Менеджер по продажам','5 · Резерв → счёт в 1С одной кнопкой.',()=>{SELR=0;dealNext();dealNext()}],
 ['deal','Менеджер по продажам','6 · Оплата пришла из выписки и сама привязалась к счёту.',()=>dealNext()],
 ['pick','Кладовщик','7 · Кладовщик собирает по маршруту ячеек и сканирует каждую деталь.',()=>{PICK={req:0,done:[],err:0,shipped:0};pickNext();pickNext()}],
 ['pick','Кладовщик','8 · Не та деталь — телефон не даст положить её в заказ.',()=>pickErr()],
 ['c1','Менеджер по продажам','9 · В 1С ушли счёт, оплата, реализация — без двойного ввода.'],
 ['income','Владелец','10 · Приход по ГТД: ТН ВЭД и страна происхождения — в карточку и в 1С.',()=>{incAcc();incPrint()}],
 ['map','Владелец','11 · Карта склада 2 400 м²: что уже размечено, что в работе.'],
 ['order','Владелец','12 · План на 3 недели: стажёр, зоны, оборудование — магазин не закрываем.']
];
let ti=-1,tRun=false,tTo=null;function tour(){if(tRun){tRun=false;clearTimeout(tTo);return}tRun=true;ti=-1;step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast('Сценарий закончен — всё можно нажимать самому.');return}const [k,r,m,f]=TOUR[ti];if(role!==r){role=r;document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role}cur=k;build();window.scrollTo(0,0);if(f){try{f()}catch(e){}}setTimeout(()=>toast('<b>'+m+'</b>'),40);tTo=setTimeout(step,6000)}
function stopTour(){tRun=false;clearTimeout(tTo)}
(function(){renderRoles();document.getElementById('rsel').addEventListener('change',e=>switchRole(e.target.value));document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeM();stopTour()}});
 let q='';try{q=new URLSearchParams(location.search).get('s')||''}catch(e){}
 if(q&&SECOF[q]){const pref={scan:'Кладовщик',pick:'Кладовщик',recount:'Кладовщик',shop:'Клиент · юрлицо',cab:'Клиент · юрлицо',branch:'Филиал Актобе'};const r=pref[q]||'Владелец';cur=q;enter(r)}})();
