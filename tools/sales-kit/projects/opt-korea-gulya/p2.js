
/* ================= СТРУКТУРА ================= */
const SEC=[
 {k:'own',ru:'Директору',ko:'대표',sub:[['dash','Пульт директора','대표 대시보드'],['anal','Аналитика: сроки, залежалые, топ','분석: 유통기한·장기재고·인기상품']]},
 {k:'crm',ru:'Продажи',ko:'영업',sub:[['clients','Клиенты и воронка продаж','거래처·영업 파이프라인'],['ccard','Карточка клиента и WhatsApp','거래처 카드·WhatsApp'],['calc','Калькулятор заказа','주문 계산기'],['docs','Счёт и накладная','청구서·출고 송장'],['pays','Оплаты и долги','결제·미수금']]},
 {k:'wh',ru:'Склад',ko:'창고',sub:[['wfun','Воронка склада','창고 진행 현황'],['recv','Приёмка контейнера · ТСД','컨테이너 입고 · PDA'],['pick','Сборка заказа · ТСД','주문 피킹 · PDA'],['map','Карта склада','창고 배치도'],['lots','Партии и сроки годности','로트·유통기한'],['inv','Инвентаризация','재고 실사'],['move','Перемещения','재고 이동'],['labels','Этикетки и штрихкоды','라벨·바코드']]},
 {k:'log',ru:'Доставка',ko:'배송',sub:[['deliv','Рейсы и логист','배차·물류 담당'],['drv','Телефон водителя','기사용 모바일']]},
 {k:'sys',ru:'1С и запуск',ko:'1С·도입',sub:[['c1','Обмен с 1С','1С 연동'],['launch','Стоимость и сроки','비용·일정']]}
];
const SECOF={},SUBN={},ALL=[];
function rebuildNames(){SEC.forEach(s=>s.sub.forEach(x=>{SECOF[x[0]]=s.k;SUBN[x[0]]=T(x[1],x[2]);if(ALL.indexOf(x[0])<0)ALL.push(x[0])}))}
rebuildNames();
const ROLES={
 'Директор':{ko:'대표',av:'ДР',avk:'대표',n:'Пак Мин Хо',nk:'박민호',note:'всё: пульт, продажи, склад, долги, аналитика, 1С',notek:'전체: 대시보드, 영업, 창고, 미수금, 분석, 1С',s:ALL.slice()},
 'Менеджер по продажам':{ko:'영업 담당',av:'МН',avk:'영업',n:'Айжан',nk:'아이잔',note:'клиенты, WhatsApp, калькулятор заказа, счета, оплаты',notek:'거래처, WhatsApp, 주문 계산기, 청구서, 결제',s:['clients','ccard','calc','docs','pays','lots','wfun','anal']},
 'Кладовщик':{ko:'창고 담당',av:'КЛ',avk:'창고',n:'Бахтияр',nk:'바흐티야르',note:'ТСД: приёмка, сборка, места, партии, инвентаризация',notek:'PDA: 입고, 피킹, 위치, 로트, 재고 실사',s:['pick','recv','wfun','map','lots','inv','move','labels']},
 'Логист · водитель':{ko:'물류·기사',av:'ЛГ',avk:'물류',n:'Нурлан',nk:'누를란',note:'рейсы, накладные, «взять оплату наличными», доставлено',notek:'배차, 송장, «현금 수금», 배송 완료',s:['drv','deliv','docs']},
 'Бухгалтер':{ko:'회계',av:'БХ',avk:'회계',n:'Гульнара',nk:'굴나라',note:'обмен с 1С, накладные и ЭСФ, оплаты и долги',notek:'1С 연동, 송장·전자 세금계산서, 결제·미수금',s:['c1','docs','pays','anal','clients']}
};
const rname=k=>T(k,ROLES[k].ko);
let role='Директор',cur='dash';
function allowed(k){return ROLES[role].s.indexOf(k)>=0}

/* ================= ЭКРАНЫ: директор ================= */
const SC={};
const stTag=o=>tag(stg(o.st),['rd','in','bl','in','in','wr','ok','ok'][o.st]);
const payTag=o=>o.paid?tag(T('оплачен','결제 완료'),'ok'):o.cons||termOf(o)==='cons'?tag(T('реализация','위탁'),'rd'):termOf(o)==='cash'&&o.st<7?tag(T('наличные при доставке','배송 시 현금'),'wr'):o.due?tag(T('ждём до ','입금 예정 ')+dd(o.due),'in'):tag(T('не оплачен','미결제'),'');

SC.dash=()=>{
 const sales=[41.2,38.7,44.9,47.3,52.8,49.6];const mon=['июл','авг','сен','окт','ноя','дек'],monk=['7월','8월','9월','10월','11월','12월'];
 const debt=ORD.reduce((s,o)=>s+debtOf(o),0);
 const stockMoney=ITEMS.reduce((s,it)=>s+stockOf(it.i)*it.c,0);
 const soon=LOTS.filter(l=>l.qty>0&&daysTo(l.exp)<=60);
 const soonMoney=soon.reduce((s,l)=>s+l.qty*ITEMS[l.i].c,0);
 const open=ORD.filter(o=>o.st<7);
 const top=ITEMS.map(it=>({it,v:ORD.reduce((s,o)=>s+o.lines.filter(l=>l[0]===it.i).reduce((a,l)=>a+l[1]*it.p,0),0)})).sort((a,b)=>b.v-a.v).slice(0,6);
 return head(T('Пульт директора','대표 대시보드'),T('Продажи, долги клиентов, деньги на складе и сроки годности — на одном экране. Цифры обновляются из заказов, склада и 1С.','매출, 거래처 미수금, 창고 재고 금액, 유통기한을 한 화면에서 봅니다. 주문·창고·1С 데이터로 자동 갱신됩니다.'))+
 strip([[T('Продажи, декабрь','12월 매출'),mln(sales[5]*1e6),T('план 55 млн','목표 55백만')],[T('Заказов в работе','진행 중 주문'),open.length,T('из них сборка ','피킹 중 ')+ORD.filter(o=>o.st===3).length],[T('Долги клиентов','거래처 미수금'),mln(debt),T('просрочено 1','연체 1건'),'bd'],[T('Деньги на складе','창고 재고 금액'),mln(stockMoney),T('по себестоимости','원가 기준')],[T('Срок ≤ 60 дней','유통기한 60일 이내'),soon.length+T(' парт.',' 로트'),mln(soonMoney),'wr']])+
 `<div class="g21"><div class="box"><h3>${T('Продажи по месяцам','월별 매출')}<small>${T('млн ₸','백만 ₸')}</small></h3>${sales.map((v,k)=>`<div style="display:grid;grid-template-columns:44px 1fr 60px;gap:8px;align-items:center;margin:5px 0"><span class="small">${T(mon[k],monk[k])}</span>${bar(v/60*100,k===5?'rd':'')}<span class="num rt">${v.toFixed(1)}</span></div>`).join('')}</div>
 <div class="box"><h3>${T('Что требует внимания','확인 필요 사항')}</h3>
  <div class="errmsg">${T('Кимчи 1 кг, партия П-2418: до конца срока 18 дней — 26 кор. Предложите сетям со скидкой.','배추김치 1kg, 로트 П-2418: 유통기한 18일 남음 — 26박스. 할인 판매 제안 필요.')}</div>
  <div class="wrmsg">${T('«Ханок»: заказ З-3403 доставлен 09.12, оплата после доставки ещё не пришла.','«하녹»: 주문 З-3403 12월 9일 배송 완료, 배송 후 결제 아직 미입금.')}</div>
  <div class="wrmsg">${T('Сборка З-3411 идёт дольше 3 часов — регламент нарушен.','З-3411 피킹이 3시간 넘게 진행 중 — 기준 초과.')}</div>
  <div class="okmsg">${T('Контейнер KR-2512 пришёл сегодня: 6 позиций, приёмка по ТСД.','컨테이너 KR-2512 오늘 도착: 6개 품목, PDA로 입고 중.')}</div>
 </div></div>
 <div class="g2"><div class="box"><h3>${T('Топ позиций в текущих заказах','현재 주문 인기 품목')}</h3>${tbl([T('Товар','상품'),T('>Сумма','>금액')],top.map(x=>`<tr><td>${iname2(x.it)}</td><td class="r">${fmt(x.v)}</td></tr>`))}</div>
 <div class="box"><h3>${T('Заказы по стадиям','단계별 주문')}</h3>${STG.map((s,k)=>{const n=ORD.filter(o=>o.st===k).length;return `<div style="display:grid;grid-template-columns:190px 1fr 28px;gap:8px;align-items:center;margin:4px 0"><span class="small">${stg(k)}</span>${bar(n/6*100,k===5?'wr':'')}<span class="num rt">${n}</span></div>`}).join('')}
 <div class="btns"><button class="bt p" onclick="go('clients')">${T('Открыть воронку продаж','영업 파이프라인 열기')}</button><button class="bt" onclick="go('pays')">${T('Долги клиентов','거래처 미수금')}</button></div></div></div>`;
};

SC.anal=()=>{
 const soon=LOTS.filter(l=>l.qty>0&&daysTo(l.exp)<=90).sort((a,b)=>a.exp-b.exp);
 const slow=[[7,95],[15,71],[23,64],[40,58],[38,52]];
 const groups=GR.map((g,k)=>({k,m:ITEMS.filter(it=>it.g===k).reduce((s,it)=>s+stockOf(it.i)*it.c,0)}));
 const total=groups.reduce((s,x)=>s+x.m,0);
 return head(T('Аналитика','분석'),T('Что подходит к концу срока, что лежит без движения, сколько денег в каждой группе товара.','유통기한 임박 상품, 장기 미판매 상품, 품목군별 재고 금액을 확인합니다.'))+
 said('Нам надо и хорошо, и просто: чем проще, тем лучше.','좋으면서도 단순해야 합니다. 단순할수록 좋습니다.','Поэтому аналитика — три таблицы, без сложных отчётов.','그래서 분석 화면은 복잡한 보고서 대신 표 세 개로 구성했습니다.')+
 `<div class="box"><h3>${T('Сроки годности: ближайшие 90 дней','유통기한: 90일 이내')}<small>${T('FEFO — первым уходит то, у чего срок раньше','FEFO — 유통기한이 빠른 것부터 출고')}</small></h3>${tbl([T('Товар','상품'),T('Партия','로트'),T('Место','위치'),T('>Кор','>박스'),T('>На сумму','>금액'),T('Срок','기한')],soon.map(l=>{const it=ITEMS[l.i];return `<tr><td>${iname2(it)}</td><td class="mono">${l.id}</td><td class="mono">${l.pal}</td><td class="r">${l.qty}</td><td class="r">${fmt(l.qty*it.c)}</td><td>${expTag(l)}</td></tr>`}))}</div>
 <div class="g2"><div class="box"><h3>${T('Залежалые: без движения','장기 미판매 재고')}<small>${T('дней без отгрузки','미출고 일수')}</small></h3>${tbl([T('Товар','상품'),T('>Дней','>일'),T('>Деньги','>금액')],slow.map(x=>{const it=ITEMS[x[0]];return `<tr><td>${iname2(it)}</td><td class="r">${x[1]}</td><td class="r">${fmt(stockOf(it.i)*it.c)}</td></tr>`}))}</div>
 <div class="box"><h3>${T('Деньги на складе по группам','품목군별 재고 금액')}<small>${mln(total)}</small></h3>${groups.map(x=>`<div style="display:grid;grid-template-columns:150px 1fr 90px;gap:8px;align-items:center;margin:6px 0"><span class="small">${gname(x.k)}</span>${bar(pct(x.m,total)*2.2)}<span class="num rt">${mln(x.m)}</span></div>`).join('')}</div></div>`;
};

/* ================= ЭКРАНЫ: продажи ================= */
SC.clients=()=>{
 const cols=[0,1,2,3,5,6];
 return head(T('Клиенты и воронка продаж','거래처·영업 파이프라인'),T('Каждая заявка из WhatsApp — карточка заказа. Видно, на какой стадии заказ и кто за него отвечает.','WhatsApp으로 들어온 주문마다 주문 카드가 생깁니다. 주문 단계와 담당자를 바로 확인할 수 있습니다.'))+
 `<div class="kan" style="--cols:6">${cols.map(k=>`<div class="kcol"><h4>${stg(k)}<span>${ORD.filter(o=>o.st===k||(k===3&&o.st===4)).length}</span></h4>${ORD.filter(o=>o.st===k||(k===3&&o.st===4)).map(o=>`<div class="kc ${o.late?'late':''} ${termOf(o)==='cash'?'cash':''}" onclick="SELO='${o.id}';SELC=${o.c};go('docs')"><b>${o.id}</b>${esc(CL[o.c].n)}<span>${fmt(ordSum(o))} ₸ · ${ordBoxes(o)} ${T('кор','박스')}</span><span>${termName(termOf(o))}</span></div>`).join('')}</div>`).join('')}</div>
 <div class="box"><h3>${T('Клиенты','거래처')}<small>${CL.length} ${T('из 140 активных','/ 활성 140곳')}</small></h3>${tbl([T('Клиент','거래처'),T('Город','도시'),T('Условия оплаты','결제 조건'),T('>Долг','>미수금'),T('>Лимит','>한도'),''],CL.map(c=>{const d=ORD.filter(o=>o.c===c.i).reduce((s,o)=>s+debtOf(o),0);return `<tr onclick="SELC=${c.i};go('ccard')"><td><b>${esc(c.n)}</b><div class="small muted">${esc(c.who)} · ${c.ph}</div></td><td>${cityName(c.city)}</td><td>${tag(termName(c.term),TERMS[c.term].c)}${c.days?` <span class="small muted">${c.days} ${T('дн.','일')}</span>`:''}</td><td class="r">${d?fmt(d):'—'}</td><td class="r">${c.lim?fmt(c.lim):'—'}</td><td><button class="bt s" onclick="event.stopPropagation();SELC=${c.i};go('ccard')">${T('Карточка','카드')}</button></td></tr>`}))}</div>`;
};

SC.ccard=()=>{
 const c=CL[SELC]||CL[0];const os=ORD.filter(o=>o.c===c.i);const d=os.reduce((s,o)=>s+debtOf(o),0);
 const msgs=(WA[c.i]||[['in','09:00','Здравствуйте! Пришлите, пожалуйста, прайс на январь.','안녕하세요! 1월 가격표 보내 주세요.']]);
 return head(esc(c.n),T('Карточка клиента: условия, долг, история заказов и вся переписка WhatsApp в одном месте.','거래처 카드: 결제 조건, 미수금, 주문 이력, WhatsApp 대화를 한곳에서 봅니다.'))+
 `<div class="btns" style="margin:-6px 0 12px">${CL.map(x=>`<button class="bt s ${x.i===c.i?'p':''}" onclick="SELC=${x.i};build()">${esc(x.n.split(' · ')[0])}</button>`).join('')}</div>
 <div class="g12"><div class="box"><h3>${T('Условия','조건')}</h3><div class="kv"><span>${T('Контакт','담당자')}</span><b>${esc(c.who)} · ${c.ph}</b><span>${T('Город','도시')}</span><b>${cityName(c.city)}</b><span>${T('Оплата','결제')}</span><b>${termName(c.term)}${c.days?' · '+c.days+T(' дн.','일'):''}</b><span>${T('Кредитный лимит','신용 한도')}</span><b>${c.lim?tg(c.lim):'—'}</b><span>${T('Долг сейчас','현재 미수금')}</span><b>${d?tg(d):'—'}</b><span>${T('Клиент с','거래 시작')}</span><b>${c.since}</b></div>
  <div class="btns"><button class="bt r" onclick="newOrderFor(${c.i})">${T('Новый заказ в калькуляторе','계산기에서 새 주문')}</button></div></div>
 <div class="box"><h3>WhatsApp<small>${T('переписка привязана к клиенту','거래처별 대화 자동 연결')}</small></h3><div class="wa">${msgs.map(m=>`<div class="msg ${m[0]==='me'?'me':''}">${esc(T(m[2],m[3]))}<small>${m[1]}</small></div>`).join('')}${os.filter(o=>o.inv).slice(0,1).map(o=>`<div class="msg me doc">${T('Счёт','청구서')} ${o.inv} · PDF · ${tg(ordSum(o))}<small>${T('отправлено из системы','시스템에서 발송')}</small></div>`).join('')}</div>
  <div class="btns"><button class="bt" onclick="waSend(${c.i})">${T('Ответить шаблоном «принято»','«접수 완료» 템플릿으로 답장')}</button></div></div></div>
 <div class="box"><h3>${T('Заказы клиента','거래처 주문')}</h3>${tbl([T('Заказ','주문'),T('Дата','날짜'),T('Стадия','단계'),T('Оплата','결제'),T('>Сумма','>금액')],os.map(o=>`<tr onclick="SELO='${o.id}';go('docs')"><td class="mono">${o.id}</td><td>${o.dt}</td><td>${stTag(o)}</td><td>${payTag(o)}</td><td class="r">${fmt(ordSum(o))}</td></tr>`))}</div>`;
};

let CALC={c:0,g:0,lines:{},q:''};
SC.calc=()=>{
 const c=CL[CALC.c];const list=ITEMS.filter(it=>it.g===CALC.g);
 const ln=Object.entries(CALC.lines).map(([i,q])=>[+i,q]);const sum=ln.reduce((s,l)=>s+ITEMS[l[0]].p*l[1],0);
 return head(T('Калькулятор заказа','주문 계산기'),T('Менеджер выбирает позиции из номенклатуры — сразу видит остаток, партию и срок годности. Одна кнопка: счёт на оплату и расходная накладная, клиенту в WhatsApp.','영업 담당자가 품목을 고르면 재고·로트·유통기한이 바로 보입니다. 버튼 하나로 청구서와 출고 송장이 만들어져 WhatsApp으로 발송됩니다.'))+
 said('Менеджер накликал то, что нужно, нажал одну кнопку — и клиенту полетели документы.','담당자가 필요한 품목을 클릭하고 버튼 하나만 누르면 거래처에 서류가 바로 갑니다.')+
 `<div class="box"><div class="kv"><span>${T('Клиент','거래처')}</span><select class="pin" style="margin:0" onchange="CALC.c=+this.value;build()">${CL.map(x=>`<option value="${x.i}" ${x.i===CALC.c?'selected':''}>${esc(x.n)}</option>`).join('')}</select><span>${T('Условия','조건')}</span><b>${termName(c.term)}${c.lim?' · '+T('лимит ','한도 ')+tg(c.lim):''}</b></div></div>
 <div class="g21 calc"><div class="box"><h3>${T('Номенклатура','품목')}<small>${T('остаток · ближайшая партия по сроку','재고 · 유통기한이 가장 빠른 로트')}</small></h3>
  <div class="btns" style="margin:0 0 8px">${GR.map((g,k)=>`<button class="bt s ${k===CALC.g?'p':''}" onclick="CALC.g=${k};build()">${gname(k)}</button>`).join('')}</div>
  ${tbl([T('Товар','상품'),T('>Цена/кор','>박스 단가'),T('>Остаток','>재고'),T('Ближайший срок','최단 유통기한'),T('Кол-во, кор','수량(박스)')],list.map(it=>{const f=fefo(it.i);const q=CALC.lines[it.i]||0;return `<tr><td>${iname2(it)}<div class="small muted mono">${it.art} · ${it.box} ${T('шт в кор','개입')}</div></td><td class="r">${fmt(it.p)}</td><td class="r">${stockOf(it.i)}</td><td>${f?expTag(f)+' <span class="small muted mono">'+f.id+'</span>':'—'}</td><td><span class="qty"><button onclick="cq(${it.i},-1)">−</button><b>${q}</b><button onclick="cq(${it.i},1)">+</button></span></td></tr>`}))}</div>
 <div class="box"><h3>${T('Заказ','주문')}<small>${esc(c.n)}</small></h3>${ln.length?ln.map(l=>{const it=ITEMS[l[0]];const over=l[1]>stockOf(it.i);return `<div class="line"><span>${esc(iname(it))}${over?`<div class="small" style="color:var(--bad)">${T('больше, чем на складе','재고 초과')}</div>`:''}</span><b class="num">${l[1]} × ${fmt(it.p)}</b></div>`}).join(''):`<div class="muted small">${T('Добавьте позиции слева.','왼쪽에서 품목을 추가하세요.')}</div>`}
  <div class="total"><span>${T('Итого','합계')}</span><span class="num">${tg(sum)}</span></div>
  ${c.lim&&sum>c.lim?`<div class="errmsg">${T('Сумма выше кредитного лимита клиента — нужно согласование директора.','거래처 신용 한도 초과 — 대표 승인 필요.')}</div>`:''}
  <button class="bigb" onclick="calcMake()">${T('Счёт + накладная → WhatsApp','청구서 + 송장 → WhatsApp')}</button>
  <div class="small muted" style="margin-top:8px">${T('Цены — из прайса клиента; партии подбираются по сроку (FEFO); документы уходят в 1С.','단가는 거래처 가격표 기준, 로트는 유통기한 순(FEFO)으로 배정, 서류는 1С로 전송됩니다.')}</div></div></div>`;
};

SC.docs=()=>{
 const o=ordById(SELO)||ORD[3];const c=CL[o.c];
 const rows=o.lines.map((l,k)=>{const it=ITEMS[l[0]];const f=fefo(it.i);return `<tr><td>${k+1}</td><td>${esc(iname(it))}</td><td class="mono">${it.bc}</td><td class="mono">${f?f.id+' · '+dd(f.exp):'—'}</td><td class="r">${l[1]}</td><td class="r">${fmt(it.p)}</td><td class="r">${fmt(it.p*l[1])}</td></tr>`}).join('');
 return head(T('Счёт на оплату и расходная накладная','청구서·출고 송장'),T('Документы собираются из заказа автоматически: позиции, партии со сроками, сумма. Уходят клиенту в WhatsApp или PDF и в 1С для бухгалтерии.','서류는 주문 내용으로 자동 작성됩니다: 품목, 로트·유통기한, 금액. WhatsApp 또는 PDF로 거래처에 보내고, 회계용으로 1С에 전송됩니다.'))+
 `<div class="btns" style="margin:-6px 0 12px">${ORD.filter(x=>x.inv).slice(0,9).map(x=>`<button class="bt s ${x.id===o.id?'p':''}" onclick="SELO='${x.id}';build()">${x.id}</button>`).join('')}</div>
 <div class="path">${STG.map((s,k)=>`<div class="${k<o.st?'dn':k===o.st?'nw':''}"><b>${stg(k)}</b></div>`).join('')}</div>
 <div class="g21"><div class="doc"><h4>${T('Расходная накладная','출고 송장')} РН-${o.inv?o.inv.slice(3):'—'} · ${T('Счёт','청구서')} ${o.inv||'—'}</h4><div class="small">${T('Поставщик: ТОО «Арирам Трейд», Алматы · Покупатель:','공급자: TOO «아리람 트레이드», 알마티 · 구매자:')} ${esc(c.n)}, ${cityName(c.city)}</div>
  <table><thead><tr><th>№</th><th>${T('Товар','상품')}</th><th>${T('Штрихкод','바코드')}</th><th>${T('Партия · срок','로트 · 기한')}</th><th>${T('Кор','박스')}</th><th>${T('Цена','단가')}</th><th>${T('Сумма','금액')}</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="total" style="font-size:14px"><span>${T('Итого без НДС','합계')}</span><span class="num">${tg(ordSum(o))}</span></div><div class="small muted">${T('Условия оплаты: ','결제 조건: ')}${termName(termOf(o))}</div></div>
 <div class="box"><h3>${o.id}<small>${esc(c.n)}</small></h3><div class="kv"><span>${T('Стадия','단계')}</span><b>${stTag(o)}</b><span>${T('Оплата','결제')}</span><b>${payTag(o)}</b><span>${T('Собирает','피킹 담당')}</span><b>${o.pk||'—'}</b><span>${T('Водитель','기사')}</span><b>${o.dr||'—'}</b></div>
  <div class="btns">${orderActions(o)}</div></div></div>`;
};
function orderActions(o){const b=[];
 if(o.st===0)b.push(`<button class="bt r" onclick="mkInv('${o.id}')">${T('Выставить счёт','청구서 발행')}</button>`);
 if(o.st===1)b.push(`<button class="bt r" onclick="approve('${o.id}')">${termOf(o)==='pre'?T('Оплата пришла → к отгрузке','입금 확인 → 출고 승인'):T('Согласовать к отгрузке','출고 승인')}</button>`);
 if(o.st===2)b.push(`<button class="bt r" onclick="toPick('${o.id}')">${T('Передать на сборку','피킹 지시')}</button>`);
 if(o.st===3)b.push(`<button class="bt" onclick="PICK.id='${o.id}';PICK.done=[];PICK.err=0;go('pick')">${T('Открыть сборку на ТСД','PDA 피킹 열기')}</button>`);
 if(o.st===4)b.push(`<button class="bt r" onclick="ship('${o.id}')">${T('Отгрузить водителю','기사에게 출고')}</button>`);
 if(o.st===5)b.push(`<button class="bt r" onclick="deliver('${o.id}')">${T('Отметить «доставлено»','«배송 완료» 처리')}</button>`);
 if(o.st===6&&!o.paid)b.push(`<button class="bt r" onclick="payIn('${o.id}')">${T('Оплата получена','입금 확인')}</button>`);
 b.push(`<button class="bt" onclick="sendDocs('${o.id}')">${T('Отправить в WhatsApp','WhatsApp 발송')}</button>`);
 return b.join('')}

SC.pays=()=>{
 const deb=ORD.filter(o=>debtOf(o)>0);const byT=Object.keys(TERMS).map(k=>({k,s:deb.filter(o=>(o.cons?'cons':termOf(o))===k).reduce((a,o)=>a+debtOf(o),0)}));
 return head(T('Оплаты и долги','결제·미수금'),T('Кто оплатил, кто не доплатил и когда ждём деньги. Пять схем оплаты в одной таблице.','누가 결제했고 누가 미납인지, 언제 입금 예정인지 확인합니다. 결제 방식 5가지를 한 표에서 관리합니다.'))+
 said('Предоплата 100%, оплата после доставки, наличные водителю, безнал с датой, несколько клиентов под реализацию — всё это надо отслеживать.','100% 선불, 배송 후 결제, 기사 현금 수금, 입금일 지정 계좌이체, 일부 위탁 판매까지 모두 관리해야 합니다.')+
 strip(byT.map(x=>[termName(x.k),x.s?mln(x.s):'—','',x.k==='cons'?'wr':'']))+
 `<div class="box"><h3>${T('Ожидаем оплату','입금 대기')}</h3>${tbl([T('Заказ','주문'),T('Клиент','거래처'),T('Схема','방식'),T('Стадия','단계'),T('Ждём','예정일'),T('>Сумма','>금액'),''],deb.map(o=>{const late=o.st>=6&&!o.due&&termOf(o)==='post';return `<tr class="${late?'sel':''}"><td class="mono">${o.id}</td><td>${esc(CL[o.c].n)}</td><td>${tag(termName(o.cons?'cons':termOf(o)),TERMS[o.cons?'cons':termOf(o)].c)}</td><td>${stg(o.st)}</td><td>${o.due?dd(o.due):termOf(o)==='cash'?T('при доставке','배송 시'):o.cons?T('по продаже','판매 후'):late?`<b style="color:var(--bad)">${T('просрочено','연체')}</b>`:T('после доставки','배송 후')}</td><td class="r">${fmt(debtOf(o))}</td><td><button class="bt s" onclick="payIn('${o.id}')">${T('Оплачено','입금')}</button></td></tr>`}))}</div>
 ${hint(T('Менеджер отмечает, кто и как платит; водитель видит «взять наличные»; бухгалтер получает поступления из 1С. Под реализацию — отдельный учёт: сколько продано и сколько вернуть.','영업 담당자는 결제 방식을 표시하고, 기사는 «현금 수금»을 보고, 회계는 1С에서 입금 내역을 받습니다. 위탁 판매는 판매 수량과 반품 수량을 따로 관리합니다.'))}`;
};
