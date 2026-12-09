
/* ---------- действия ---------- */
const ACT={deal:'Новая сделка: выберите врача, бренд и следующий шаг — без следующего шага сделку не сохранить.',kp:'КП с расчётом ушло клиенту в WhatsApp PDF-файлом с номера менеджера. Копия — в карточке.',task:'Задача создана: срок, ответственный, клиент. Не исчезнет, пока не закроют.',newedu:'Новый семинар: дата, город, бренд, тренер, лимит мест — менеджеры приглашают своих врачей.',eduTasks:'Менеджерам ушли задачи: позвонить непришедшим врачам и предложить следующий семинар.',invite:'Приглашения ушли 16 врачам в WhatsApp с номеров их менеджеров. Напоминание — за день.',mark:'Отмечено 14 пришедших из 16. Двум непришедшим — задача менеджеру.',oneonone:'Разбор 1:1 с Асель поставлен на четверг 10.12, 9:30 — в её плане и в вашем.',remind:'Напоминание о долге ушло клиенту в WhatsApp с номера менеджера.'};
function act(k){toast(ACT[k]||'Готово.')}
function openCl(i){SELC=i;if(!allowed('client')){toast('Этой роли карточка клиента недоступна.');return}go('client')}
function setCity(c){ST.city=c;build()}
function setSeg(s){ST.seg=s;build()}
function selW(i){SELW=i;build()}
function selE(i){SELE=i;build()}
function openMg(k){const m=MG[MK[k]],L=evOf(k),kp=KP[MK[k]];openM(m.n+' · '+m.city,`бренды: ${m.br.map(b=>BR[BK[b]].n).join(', ')} · клиентов: ${mgCl(k).length}`,`${strip([['Встречи недели',L.filter(e=>e.st==='done').length+' / '+L.length],['Просрочено',L.filter(e=>e.st==='ov').length,'','rd'],['План ноября',pct(kp.sales,kp.pl)+'%'],['Ответ в WA',kp.resp+' мин']])}${tbl(['День','Дело','Клиент','Статус'],L.map(e=>`<tr class="${e.st==='ov'?'bd':''}"><td>${WDAYS[e.d]} ${e.t}</td><td>${esc(e.txt)}</td><td>${esc(CL[e.cl].name)}</td><td>${e.st==='done'?'✓ '+esc(e.rep||'сделано'):e.st==='ov'?'нет отчёта':'в плане'}</td></tr>`))}<div class="btns">${APR[k]?'':`<button class="bt" onclick="apr1('${k}')">Утвердить план</button>`}<button class="bt o" onclick="closeM();act('oneonone')">Разбор 1:1</button></div>`)}
function apr1(k){APR[k]=true;closeM();build();toast(MG[MK[k]].n+': план недели утверждён. Менеджер видит отметку у себя.')}
function approveAll(){let n=0;MG.forEach(m=>{if(!APR[m.k]&&m.k!=='as'){APR[m.k]=true;n++}});build();toast(n?`Утверждено планов: ${n}. Асель план не сдала — ей ушло напоминание.`:'Все сданные планы уже утверждены. Асель план не сдала — ей ушло напоминание.')}
function openEv(id){const e=EV.find(x=>x.id===id),c=CL[e.cl];openM(`${esc(e.txt)}`,`${WDAYS[e.d]} ${e.t} · ${MG[MK[e.m]].n} · ${esc(c.name)}`,`<div class="kv"><span>Статус</span><span>${e.st==='done'?'проведена':e.st==='ov'?'просрочена — нет отчёта':'в плане'}</span></div><div class="kv"><span>Итог</span><span>${esc(e.rep||'—')}</span></div><div class="kv"><span>Клиент</span><span>${esc(c.name)}, ${c.city}</span></div><div class="btns">${e.st!=='done'?`<button class="bt r" onclick="closeM();repFor(${e.id})">Заполнить отчёт</button><button class="bt o" onclick="moveEv(${e.id})">Перенести на завтра</button>`:''}<button class="bt o" onclick="closeM();openCl(${c.i})">Карточка клиента</button></div>`)}
function moveEv(id){const e=EV.find(x=>x.id===id);e.d=Math.min(4,Math.max(e.d,TD)+1);e.st='plan';closeM();build();toast('Перенесено на '+WDAYS[e.d]+'. Перенос виден руководителю в истории дела.')}
function newEv(ci){const c=CL[ci!=null?ci:SELC];openM('Новое дело в план',esc(c.name),`<label class="lbl">Тип</label><div class="chips">${Object.values(ETYPE).map((t,i)=>`<button class="${i===0?'on':''}">${t}</button>`).join('')}</div><label class="lbl">Когда</label><div class="chips">${WDAYS.slice(TD).map((d,i)=>`<button class="${i===1?'on':''}">${d}</button>`).join('')}</div><label class="lbl">Что</label><input class="inp" value="Встреча: новые филлеры"><div class="btns"><button class="bt r" onclick="addEv(${c.i})">Добавить</button></div>`)}
function addEv(ci){EV.push({id:EID++,m:CL[ci].m,d:TD+1,t:'12:00',ty:'mt',cl:ci,txt:'Встреча: новые филлеры',st:'plan',rep:''});closeM();build();toast('Дело добавлено в план на '+WDAYS[TD+1]+'. Руководитель видит его в планировщике.')}
function remindOv(){const n=new Set(EV.filter(e=>e.st==='ov').map(e=>e.m)).size;toast(`Напоминание ушло ${n} менеджерам: закрыть встречи отчётом до 18:00.`)}
function openDeal(i){SELD=i;const d=DEALS[i],c=CL[d.cl];openM('Сделка '+d.id+' · '+esc(c.name),`${STG[d.st]} · ${MG[MK[d.m]].n} · ${BR[BK[d.br]].n}`,`<div class="kv"><span>Сумма</span><span class="num">${tg(d.sum)}</span></div><div class="kv"><span>Следующий шаг</span><span>${d.next}</span></div><div class="kv"><span>В стадии</span><span>${d.days} дн</span></div><div class="btns">${d.st<4?`<button class="bt" onclick="dAdv(${i})">→ ${STG[d.st+1]}</button>`:''}<button class="bt o" onclick="closeM();go('calc')">Калькулятор</button><button class="bt o" onclick="closeM();openCl(${c.i})">Карточка</button></div>`)}
function dAdv(i){DEALS[i].st++;closeM();build();toast('Сделка перешла в «'+STG[DEALS[i].st]+'». Следующий шаг — обязателен.')}
function cq(i,d){ST.cart[i][1]+=d;if(ST.cart[i][1]<=0)ST.cart.splice(i,1);if(!ST.cart.length)ST.cart.push([0,1]);build()}
function cadd(i){const x=ST.cart.find(y=>y[0]===i);if(x)x[1]++;else ST.cart.push([i,1]);build()}
function cdsc(p){ST.dsc=p;build()}
function calcOrder(){ST.oc=DEALS[SELD].cl;sendWh(true)}
function toOrder(ci){ST.oc=ci;ST.ordNew=null;if(allowed('morder'))go('morder');else{sendWh(true)}}
function sendWh(fromCalc){const ci=ST.oc!=null?ST.oc:10;const no='ЛМ-'+(2472+ORD.length-10);ORD.unshift({no,src:'Менеджер',cl:ci,m:CL[ci].m,items:ST.cart.map(x=>[x[0],x[1]]),st:1,tm:'09.12 · 14:53',city:CL[ci].city});ST.ordNew=no;LOG.unshift(['14:53','o',`Заказ ${no} → 1С: заказ покупателя создан, склад ${CL[ci].city} получил заявку`]);build();toast(`Заказ ${no} отправлен на склад${CL[ci].debt?' (у клиента долг — руководитель видит предупреждение)':''}. В 1С создан заказ покупателя.`)}
function adv(i){const o=ORD[i];if(o.st<5)o.st++;if(o.st===2)LOG.unshift(['14:54','o',`Реализация по ${o.no} проведена в 1С, накладная PDF в заказе`]);build();toast(`${o.no}: ${OST[o.st]}. Менеджер видит статус, клиенту ушло сообщение в WhatsApp.`)}
function openOrd(i){const o=ORD[i];openM('Заказ '+o.no,`${o.src} · ${esc(CL[o.cl].name)} · ${o.tm}`,`${tbl(['Препарат','>Кол-во','>Цена','>Сумма'],o.items.map(x=>`<tr><td>${SKU[x[0]][1]}</td><td class="r">${x[1]}</td><td class="r">${tg(SKU[x[0]][2])}</td><td class="r">${tg(SKU[x[0]][2]*x[1])}</td></tr>`))}${chainH(o.st)}<div class="kv"><span>Документ 1С</span><span>${o.st>=2?'Реализация 0000-'+(1270+i)+' · PDF':'появится после проведения в 1С'}</span></div>`)}
function shopIn(){const no='ЛМ-'+(2472+ORD.length-10);ORD.unshift({no,src:'Интернет-магазин',cl:88,m:CL[88].m,items:[[6,2],[11,1]],st:1,tm:'09.12 · 14:55',city:CL[88].city});build();toast(`С сайта пришёл заказ ${no}: врач найден по телефону, закреплён за менеджером ${mgOf(CL[88]).n}, отправлен на склад.`)}
function waSend(){const i=document.getElementById('win');const v=(i&&i.value||'').trim()||'Добрый день! Уточню и отвечу в течение 15 минут.';WA[SELW].msgs.push(['m','14:56',v]);WA[SELW].wait=0;build();toast('Ответ ушёл в WhatsApp с номера менеджера и сохранён в карточке клиента.')}
function waTask(){const w=WA[SELW];WA[SELW].msgs.push(['s','14:56','Создана задача: «'+w.msgs[w.msgs.length-1][2].slice(0,50)+'» — до завтра 12:00']);build();toast('Сообщение стало задачей менеджеру — с клиентом, сроком и ссылкой на чат.')}
function waPass(){const w=WA[SELW];const ms=MG.filter(m=>m.city===MG[MK[w.m]].city&&m.k!==w.m);w.m=ms[0].k;w.msgs.push(['s','14:57','Чат передан: '+ms[0].n]);build();toast('Чат передан '+ms[0].n+'. Вся переписка осталась в карточке.')}
function repFor(id){ST.repId=id;ST.rep={stars:0,res:'',next:''};if(allowed('mrep'))go('mrep');else openEv(id)}
function rset(k,v){ST.rep[k]=v;build()}
function repSave(){const e=EV.find(x=>x.id===(ST.repId||AY[3].id));const R=ST.rep;e.st='done';e.rep=(R.res||'Встреча проведена')+(R.stars?', интерес '+R.stars+'/5':'')+(R.next?' · дальше: '+R.next:'');if(R.next)EV.push({id:EID++,m:e.m,d:Math.min(4,e.d+(R.next.includes('недел')?2:1)),t:'11:00',ty:R.next.includes('Звонок')?'cl':R.next.includes('КП')?'ts':R.next.includes('семинар')?'ed':'mt',cl:e.cl,txt:R.next,st:'plan',rep:''});ST.rep={stars:0,res:'',next:''};go('mday');toast('Отчёт сохранён. Встреча закрыта, следующий шаг уже в плане. Руководитель видит итог на пульте.')}
function sync(){LOG.unshift(['14:58','o','Ручное обновление: остатки, оплаты и реализации подтянуты из 1С']);build();toast('Обмен с 1С выполнен.')}

/* ---------- движок ---------- */
function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${esc(k)}')"><div class="rav">${v.av}</div><div><b>${esc(k)}</b><span>${esc(v.n)} · ${esc(v.note)}</span></div></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option>${esc(k)}</option>`).join('')}
function enter(k){role=ROLES[k]?k:'Руководитель продаж';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');document.getElementById('rsel').value=role;document.getElementById('me').textContent=ROLES[role].av;if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role;if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`Роль <b>${esc(role)}</b>: ${esc(ROLES[role].note)}.`)}
function buildNav(){const late=waLate().length,ov=EV.filter(e=>e.st==='ov').length;
 document.getElementById('nav').innerHTML=SEC.filter(s=>s.sub.some(x=>allowed(x[0]))).map(s=>{const first=s.sub.find(x=>allowed(x[0]))[0];const b=s.k==='sale'&&ov?ov:s.k==='cli'&&late?late:0;return `<a class="ri ${SECOF[cur]===s.k?'on':''}" onclick="go('${first}')">${s.n}${b?`<em>${b}</em>`:''}</a>`}).join('');
 const S=SEC.find(x=>x.k===SECOF[cur]);document.getElementById('subs').innerHTML=S.sub.filter(x=>allowed(x[0])).map(x=>`<a class="${x[0]===cur?'on':''}" onclick="go('${x[0]}')">${esc(x[1])}</a>`).join('');
 document.getElementById('crumb').innerHTML=`${esc(S.n)} / <b>${esc(SUBN[cur])}</b> · ${esc(role)}, ${esc(ROLES[role].n)}`}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];buildNav();document.getElementById('ttl').textContent=SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();try{history.replaceState(null,'','?s='+cur+(location.search.match(/[?&]k=[^&]*/)?'&'+location.search.match(/[?&](k=[^&]*)/)[1]:''))}catch(e){}}
function go(k){if(!allowed(k)){toast('Этой роли раздел недоступен — так работают права. Переключите роль.');return}cur=k;build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(m){const t=document.getElementById('toast');t.innerHTML=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6500)}
const TOUR=[
 ['plan','Менеджер','Понедельник: Айгерим ставит неделю — встречи, презентации, мастер-класс, задачи.'],
 ['plan','Руководитель продаж','Диана видит планы всех 15 менеджеров и утверждает одной кнопкой. Просроченное — красным.',()=>approveAll()],
 ['mday','Менеджер','Утро среды: в телефоне день по часам, красным — что требует отчёта.'],
 ['mrep','Менеджер','После встречи — отчёт за 30 секунд: итог, интерес, следующий шаг.',()=>{ST.rep={stars:4,res:'Договорились о заказе',next:'Звонок через 3 дня'}}],
 ['client','Руководитель продаж','Итог встречи, закупки из 1С и переписка WhatsApp — в карточке врача.',()=>{SELC=10}],
 ['morder','Менеджер','Заказ клиента — и одна кнопка «Отправить на склад».',()=>{ST.oc=10;sendWh()}],
 ['wh','Склад','Склад видит заявку, бухгалтер проводит реализацию в 1С, склад отмечает «собрано».'],
 ['orders','Руководитель продаж','Цепочка статусов одинаковая для заказов менеджера, сайта и Kaspi.'],
 ['wa','Руководитель продаж','WhatsApp-центр: чаты, где клиент ждёт ответа больше 3 часов, подсвечены.'],
 ['kpi','Руководитель продаж','KPI считается сам: встречи — из планировщика, продажи — из 1С, ответ — из WhatsApp.'],
 ['brands','Собственник','Собственник видит продажи по брендам и городам без выгрузок из 1С.']
];
let ti=-1,tRun=false,tTo=null;function tour(){if(tRun){tRun=false;clearTimeout(tTo);return}tRun=true;ti=-1;step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast('Сценарий закончен — всё можно нажимать самому.');return}const [k,r,m,f]=TOUR[ti];if(role!==r){role=r;document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role}if(f){try{f()}catch(e){}}cur=k;build();window.scrollTo(0,0);setTimeout(()=>toast('<b>'+m+'</b>'),40);tTo=setTimeout(step,6000)}
function stopTour(){tRun=false;clearTimeout(tTo)}
(function(){renderRoles();document.getElementById('rsel').addEventListener('change',e=>switchRole(e.target.value));document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeM();stopTour()}});
 let q='';try{q=new URLSearchParams(location.search).get('s')||''}catch(e){}
 if(q&&SECOF[q]){const pref={mday:'Менеджер',mrep:'Менеджер',morder:'Менеджер',wh:'Склад',brands:'Собственник',launch:'Собственник'};const r=pref[q]||'Руководитель продаж';cur=q;enter(r)}})();
