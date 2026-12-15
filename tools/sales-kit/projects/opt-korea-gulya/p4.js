
/* ================= ДЕЙСТВИЯ ================= */
const now=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
function newOrderFor(c){CALC={c,g:0,lines:{},q:''};go('calc')}
function cq(i,d){const v=Math.max(0,(CALC.lines[i]||0)+d*(ITEMS[i].p>50000?1:2));if(v)CALC.lines[i]=v;else delete CALC.lines[i];build()}
function calcMake(){const ln=Object.entries(CALC.lines).map(([i,q])=>[+i,q]);if(!ln.length){toast(T('Добавьте хотя бы одну позицию.','품목을 하나 이상 추가하세요.'));return}
 const o={id:'З-'+(ON++),c:CALC.c,st:1,dt:'15.12 '+now(),lines:ln,paid:0,inv:'СЧ-'+(DN++)};ORD.unshift(o);SELO=o.id;CALC.lines={};
 C1.unshift(['15.12 '+now(),'портал → 1С','Счёт на оплату '+o.inv+' · '+CL[o.c].n,'청구서 '+o.inv+' · '+CL[o.c].n,'ok']);
 go('docs');toast(T('Заказ <b>'+o.id+'</b>: счёт '+o.inv+' и накладная сформированы и отправлены клиенту в WhatsApp. Партии подобраны по сроку.','주문 <b>'+o.id+'</b>: 청구서 '+o.inv+'와 송장이 생성되어 WhatsApp으로 발송되었습니다. 로트는 유통기한 순으로 배정되었습니다.'))}
function mkInv(id){const o=ordById(id);if(!o||o.st!==0)return;o.st=1;o.inv='СЧ-'+(DN++);build();toast(T('Счёт '+o.inv+' выставлен и отправлен в WhatsApp.','청구서 '+o.inv+' 발행 및 WhatsApp 발송 완료.'))}
function approve(id){const o=ordById(id);if(!o||o.st!==1)return;if(termOf(o)==='pre')o.paid=1;o.st=2;build();toast(T('Заказ согласован к отгрузке — он появился в воронке склада.','출고 승인 완료 — 창고 진행 현황에 표시됩니다.'))}
function toPick(id){const o=ordById(id);if(!o||o.st!==2)return;o.st=3;o.pk='Бахтияр';PICK={id,done:[],err:0,last:''};build();toast(T('Заказ на ТСД у кладовщика: маршрут по местам готов.','창고 담당자 PDA로 전송: 위치 순 경로 준비 완료.'))}
function pickScan(){const o=pickOrd();if(!o)return;if(PICK.id!==o.id)PICK={id:o.id,done:[],err:0,last:''};const route=o.lines.map((l,k)=>({k,lot:fefo(l[0])})).sort((a,b)=>(a.lot?a.lot.pal:'').localeCompare(b.lot?b.lot.pal:''));const n=route.find(x=>PICK.done.indexOf(x.k)<0);if(n)PICK.done.push(n.k);PICK.last='';build()}
function pickWrong(){PICK.err++;PICK.last=T('Не тот товар: штрихкод не из этого заказа. Положите обратно и возьмите нужный — ошибка записана.','다른 상품입니다: 이 주문의 바코드가 아닙니다. 되돌려 놓고 올바른 상품을 선택하세요 — 오류가 기록되었습니다.');build()}
function picked(id){const o=ordById(id);if(!o||o.st!==3)return;o.lines.forEach(l=>{let q=l[1];lotsOf(l[0]).forEach(lt=>{const t=Math.min(q,lt.qty);lt.qty-=t;q-=t})});o.st=4;o.late=0;build();toast(T('Заказ <b>'+id+'</b> собран, остатки по партиям списаны, ждёт водителя.','주문 <b>'+id+'</b> 피킹 완료, 로트별 재고 차감, 기사 대기 중.'))}
function ship(id){const o=ordById(id);if(!o||o.st!==4)return;o.st=5;o.dr='Нурлан';C1.unshift(['15.12 '+now(),'портал → 1С','Расходная накладная РН-'+o.inv.slice(3)+' · '+CL[o.c].n,'출고 송장 РН-'+o.inv.slice(3)+' · '+CL[o.c].n,'ok']);build();toast(T('Отгружено. Клиент получил в WhatsApp: «заказ в пути». Накладная ушла в 1С.','출고 완료. 거래처에 WhatsApp으로 «배송 중» 알림 발송. 송장이 1С로 전송되었습니다.'))}
function deliver(id){const o=ordById(id);if(!o||o.st!==5)return;o.st=6;if(termOf(o)==='cash'){o.paid=1;o.st=7}build();toast(termOf(o)==='cash'?T('Доставлено, наличные '+tg(ordSum(o))+' получены водителем — заказ закрыт.','배송 완료, 기사가 현금 '+tg(ordSum(o))+' 수령 — 주문 완료.'):T('Доставлено. Ждём оплату по условиям клиента.','배송 완료. 거래처 결제 조건에 따라 입금 대기.'))}
function payIn(id){const o=ordById(id);if(!o)return;o.paid=1;if(o.st===6)o.st=7;build();toast(T('Оплата по <b>'+id+'</b> отмечена, долг клиента уменьшен.','<b>'+id+'</b> 입금 처리, 거래처 미수금 감소.'))}
function sendDocs(id){const o=ordById(id);toast(T('Счёт и накладная по '+id+' отправлены в WhatsApp клиенту «'+esc(CL[o.c].n)+'».','<b>'+id+'</b> 청구서와 송장을 «'+esc(CL[o.c].n)+'»에 WhatsApp으로 발송했습니다.'))}
function waSend(c){WA[c]=(WA[c]||[]).concat([['me',now(),'Принято, спасибо! Счёт пришлём в течение 10 минут.','접수했습니다. 감사합니다! 10분 안에 청구서를 보내 드리겠습니다.']]);build()}
function recvScan(k,short){const l=CONT.lines[k];const inp=document.getElementById('expin');CONT.got[k]=short?l[1]-2:l[1];CONT.exp[k]=inp?inp.value:'';if(short)CONT.err++;build()}
function recvDone(){CONT.lines.forEach((l,k)=>{const it=ITEMS[l[0]];LOTS.push({id:'П-'+String(2400+LN++),i:l[0],exp:addD(it.shelf*30),qty:CONT.got[k]||l[1],pal:'1'+GR[it.g].z+'-'+(30+k),rcv:TODAY})});CONT.done=1;C1.unshift(['15.12 '+now(),'портал → 1С','Поступление по контейнеру '+CONT.id+' · 6 позиций','컨테이너 '+CONT.id+' 입고 · 6개 품목','ok']);build();toast(T('Контейнер принят: партии со сроками созданы, места назначены, документ ушёл в 1С.','컨테이너 입고 완료: 유통기한별 로트 생성, 위치 배정, 문서 1С 전송.'))}
function lotInfo(id){const l=LOTS.find(x=>x.id===id);if(!l)return;const it=ITEMS[l.i];openM(esc(iname(it)),T('Партия ','로트 ')+l.id,`<div class="kv"><span>${T('Штрихкод','바코드')}</span><b class="mono">${it.bc}</b><span>${T('Место','위치')}</span><b class="mono">${l.pal}</b><span>${T('Принята','입고일')}</span><b>${dd(l.rcv)}</b><span>${T('Срок годности','유통기한')}</span><b>${dd(l.exp)} · ${daysTo(l.exp)} ${T('дн.','일')}</b><span>${T('Остаток','재고')}</span><b>${l.qty} ${T('кор','박스')} · ${l.qty*it.box} ${T('шт','개')}</b></div><div class="hint" style="margin-top:10px">${daysTo(l.exp)<=30?T('Срок меньше 30 дней — отгрузка только с согласованием, предложите клиентам со скидкой.','유통기한 30일 미만 — 승인 후 출고, 거래처에 할인 판매 제안.'):T('Партия отгружается по очереди FEFO.','이 로트는 FEFO 순서대로 출고됩니다.')}</div>`)}
function invStep(k){const z=ZINV[k];z.done=Math.min(z.pl,z.done+4);if(k===3&&z.done>=z.pl)z.diff=1;build()}
function invAct(){const d=ZINV.reduce((a,z)=>a+z.diff,0);C1.unshift(['15.12 '+now(),'портал → 1С','Акт инвентаризации ИНВ-031: расхождений '+d,'재고 실사 확인서 ИНВ-031: 차이 '+d+'건','ok']);build();toast(T('Акт ИНВ-031 проведён, корректировка ушла в 1С.','확인서 ИНВ-031 처리, 조정 내역 1С 전송.'))}
function moveDo(){MOVES.unshift(['ПМ-0419','15.12','1B-05 → 1B-04','Кимчи 1 кг · 10 кор (холодная зона)','배추김치 1kg · 10박스 (냉장 구역)','done']);build();toast(T('Перемещение ПМ-0419 проведено по скану мест.','위치 스캔으로 이동 ПМ-0419 처리 완료.'))}
function c1Sync(){C1.unshift(['15.12 '+now(),'1С ↔ портал','Обмен: остатки, цены, 2 накладные, 1 ЭСФ','연동: 재고, 단가, 송장 2건, 전자 세금계산서 1건','ok']);build();toast(T('Обмен с 1С выполнен.','1С 연동 완료.'))}

/* ================= КАРКАС ================= */
function langBtns(){return `<button class="${LANG==='ru'?'on':''}" onclick="setLang('ru')">RU</button><button class="${LANG==='ko'?'on':''}" onclick="setLang('ko')">한국어</button>`}
function setLang(l){LANG=l;try{localStorage.setItem('ariram-lang',l)}catch(e){}document.documentElement.lang=l==='ko'?'ko':'ru';document.body.classList.toggle('ko',l==='ko');rebuildNames();renderGate();renderRoles();if(!document.getElementById('app').classList.contains('hidden'))build()}
function renderGate(){
 const s=(id,h)=>{const e=document.getElementById(id);if(e)e.innerHTML=h};
 s('lang1',langBtns());s('lang2',langBtns());
 s('g-brand',T('АРИРАМ ТРЕЙД','아리람 트레이드'));s('g-brand2',T('опт · корейские продукты, косметика, хозтовары','도매 · 한국 식품, 화장품, 생활용품'));
 s('t-brand',T('АРИРАМ','아리람'));s('t-brand2',T('продажи · склад · 1С','영업 · 창고 · 1С'));
 s('g-tag',T('демо для Зейнегуль и директора · по встрече 15.12.2026','제이네굴 님·대표님용 데모 · 2026년 12월 15일 미팅 기준'));
 s('g-h1',T('Менеджер собирает заказ в два клика, <em>склад отгружает по сканеру</em>, бухгалтерия получает документы в 1С сама.','영업 담당자는 클릭 두 번으로 주문을 만들고, <em>창고는 스캐너로 출고하며</em>, 회계는 1С에서 서류를 자동으로 받습니다.'));
 s('g-p',T('Одна система вместо бумаги: продажи и WhatsApp, склад 2 000 м² по паллетным местам, партии и сроки годности, доставка и оплаты, обмен с 1С. Сделано под оптовую торговлю корейскими товарами.','종이 대신 하나의 시스템: 영업과 WhatsApp, 팔레트 위치별 2,000㎡ 창고, 로트·유통기한, 배송·결제, 1С 연동. 한국 상품 도매에 맞춰 만들었습니다.'));
 s('g-flow',[T('Заявка в WhatsApp','WhatsApp 주문'),T('Счёт и накладная','청구서·송장'),T('Сборка по ТСД','PDA 피킹'),T('Доставка и оплата','배송·결제')].map((x,k)=>`<span>${x}</span>`).join('')+`<span class="r">${T('Документы в 1С','1С로 서류 전송')}</span>`);
 s('g-stat',[[T('экранов','화면'),18],[T('ролей','역할'),5],[T('позиций в срезе','샘플 품목'),45],[T('клиентов','거래처'),10]].map(x=>`<div><small>${x[0]}</small><b>${x[1]}</b></div>`).join(''));
 s('g-in',T('Вход','로그인'));s('g-in2',T('Выберите роль — у каждой свои разделы и права.','역할을 선택하세요. 역할마다 메뉴와 권한이 다릅니다.'));
 s('g-note',`<b>${T('Как смотреть','보는 방법')}</b>${T('Директору — «Пульт» и «Оплаты и долги». Менеджеру — карточка клиента и калькулятор заказа. Кладовщику — ТСД: приёмка контейнера и сборка. Кнопка ▶ проведёт по всему пути заказа. Компания, клиенты и цифры вымышленные.','대표님은 «대시보드»와 «결제·미수금», 영업 담당자는 거래처 카드와 주문 계산기, 창고 담당자는 PDA 화면(컨테이너 입고, 피킹)을 보시면 됩니다. ▶ 버튼으로 주문 전체 흐름을 볼 수 있습니다. 회사·거래처·수치는 가상입니다.')}`);
 const tb=document.getElementById('tourb');if(tb)tb.textContent=T('▶ Сценарий','▶ 시나리오');
 const mc=document.getElementById('mclose');if(mc)mc.textContent=T('Закрыть','닫기');
}
function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${esc(k)}')"><div class="rav">${T(v.av,v.avk)}</div><div><b>${esc(rname(k))}</b><span>${esc(T(v.n,v.nk))} · ${esc(T(v.note,v.notek))}</span></div></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option value="${esc(k)}">${esc(rname(k))}</option>`).join('');document.getElementById('rsel').value=role}
function enter(k){role=ROLES[k]?k:'Директор';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');document.getElementById('rsel').value=role;document.getElementById('me').textContent=T(ROLES[role].av,ROLES[role].avk);if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;document.getElementById('me').textContent=T(ROLES[role].av,ROLES[role].avk);document.getElementById('rsel').value=role;if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`${T('Роль','역할')} <b>${esc(rname(role))}</b>: ${esc(T(ROLES[role].note,ROLES[role].notek))}.`)}
function buildNav(){const secs=SEC.filter(s=>s.sub.some(x=>allowed(x[0])));const S=SEC.find(x=>x.k===SECOF[cur]);
 document.getElementById('secs').innerHTML=secs.map(s=>`<button class="sec ${s.k===S.k?'on':''}" onclick="go('${s.sub.find(x=>allowed(x[0]))[0]}')">${T(s.ru,s.ko)}</button>`).join('');
 document.getElementById('subs').innerHTML=S.sub.filter(x=>allowed(x[0])).map(x=>`<button class="sub ${x[0]===cur?'on':''}" onclick="go('${x[0]}')">${esc(T(x[1],x[2]))}</button>`).join('');
 document.getElementById('crumb').textContent=T(S.ru,S.ko)+' · '+rname(role)+', '+T(ROLES[role].n,ROLES[role].nk)}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];buildNav();document.getElementById('ttl').textContent=SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();try{history.replaceState(null,'','?s='+cur+(LANG==='ko'?'&lang=ko':''))}catch(e){}}
function go(k){if(!allowed(k)){toast(T('Этой роли раздел недоступен — так работают права. Переключите роль.','이 역할은 해당 메뉴에 접근할 수 없습니다. 역할을 바꿔 보세요.'));return}cur=k;build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(m){const t=document.getElementById('toast');t.innerHTML=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6500)}
const TOUR=[
 ['dash','Директор',['1 · Пульт: продажи, долги, деньги на складе, сроки годности.','1 · 대시보드: 매출, 미수금, 재고 금액, 유통기한.']],
 ['ccard','Менеджер по продажам',['2 · Заявка пришла в WhatsApp — она уже в карточке клиента.','2 · WhatsApp 주문이 거래처 카드에 바로 표시됩니다.'],()=>{SELC=0}],
 ['calc','Менеджер по продажам',['3 · Менеджер выбирает позиции: видит остаток и срок партии.','3 · 영업 담당자가 품목을 선택하며 재고와 로트 유통기한을 확인합니다.'],()=>{CALC={c:0,g:0,lines:{},q:''};cq(0,1);cq(0,1);cq(1,1);cq(8,1)}],
 ['docs','Менеджер по продажам',['4 · Одна кнопка — счёт и накладная ушли клиенту и в 1С.','4 · 버튼 하나로 청구서와 송장이 거래처와 1С로 전송됩니다.'],()=>{calcMake();approve(SELO)}],
 ['wfun','Кладовщик',['5 · Заказ в воронке склада.','5 · 주문이 창고 진행 현황에 표시됩니다.'],()=>toPick(SELO)],
 ['pick','Кладовщик',['6 · ТСД ведёт по местам, партия по сроку. Не тот товар — блок.','6 · PDA가 위치와 로트를 안내합니다. 다른 상품이면 차단.'],()=>{pickWrong();pickScan()}],
 ['recv','Кладовщик',['7 · Приёмка контейнера по штрихкодам с вводом срока партии.','7 · 바코드로 컨테이너 입고, 로트 유통기한 입력.']],
 ['drv','Логист · водитель',['8 · Водитель видит адреса и «взять наличные».','8 · 기사는 배송지와 «현금 수금»을 확인합니다.']],
 ['pays','Директор',['9 · Оплаты и долги по пяти схемам оплаты.','9 · 결제 방식 5가지별 결제·미수금 현황.']],
 ['c1','Бухгалтер',['10 · Бухгалтер получает документы в 1С автоматически.','10 · 회계는 1С에서 서류를 자동으로 받습니다.']],
 ['launch','Директор',['11 · 3,3 млн ₸ с 1С, 4–6 недель, сервер и код — ваши.','11 · 1С 포함 3.3백만 ₸, 4–6주, 서버와 코드는 귀사 소유.']]
];
let ti=-1,tRun=false,tTo=null;function tour(){if(tRun){tRun=false;clearTimeout(tTo);return}tRun=true;ti=-1;step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast(T('Сценарий закончен — всё можно нажимать самому.','시나리오가 끝났습니다. 직접 눌러 보세요.'));return}const [k,r,m,f]=TOUR[ti];if(role!==r){role=r;document.getElementById('me').textContent=T(ROLES[role].av,ROLES[role].avk);document.getElementById('rsel').value=role}cur=k;if(f){try{f()}catch(e){}}cur=k;build();window.scrollTo(0,0);setTimeout(()=>toast('<b>'+T(m[0],m[1])+'</b>'),40);tTo=setTimeout(step,6500)}
function stopTour(){tRun=false;clearTimeout(tTo)}
(function(){document.body.classList.toggle('ko',LANG==='ko');document.documentElement.lang=LANG==='ko'?'ko':'ru';renderGate();renderRoles();document.getElementById('rsel').addEventListener('change',e=>switchRole(e.target.value));document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeM();stopTour()}});
 let q='';try{q=new URLSearchParams(location.search).get('s')||''}catch(e){}
 if(q&&SECOF[q]){const pref={pick:'Кладовщик',recv:'Кладовщик',drv:'Логист · водитель',calc:'Менеджер по продажам',ccard:'Менеджер по продажам'};cur=q;enter(pref[q]||'Директор')}})();
