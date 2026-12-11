
/* ---------- финансы: помесячно 2026 ---------- */
const MON=['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
const VOL=[1800,2100,4800,9200,12600,14100,15200,14800,13900,11200,6200,1350]; /* дек — на 11.12 */
const VOLPLAN=[2000,2000,5500,10000,13000,14500,15000,15000,14000,11000,7000,4000];
const AVGP=31400,DLV=3900,IGSHARE=0.34;
const PL=VOL.map((v,i)=>{const rev=v*AVGP*(1-IGSHARE*0.07)+v*DLV;const mat=v*21800;const fuel=v*1650+(i<3||i>9?900000:1400000);const sal=i<3||i>9?14800000:21500000;const rep=i<3?2600000:1900000;const am=3150000;const adm=4200000;const ebitda=rev-mat-fuel-sal-rep-adm;return {v,rev,mat,fuel,sal,rep,am,adm,ebitda,np:(ebitda-am)*0.8}});
const YTD=k=>PL.slice(0,11).reduce((s,x)=>s+x[k],0);

/* бюджет декабря по ЦФО и статьям: [ЦФО, статья, план, факт на 11.12, прогноз месяца] */
const BUD=[
 ['Завод РБУ','Цемент',38500000,14900000,41600000],
 ['Завод РБУ','Инертные (песок, щебень)',21000000,7300000,19800000],
 ['Завод РБУ','Добавки, противоморозная',4100000,2350000,6100000],
 ['Завод РБУ','Электроэнергия, прогрев',2600000,1200000,3300000],
 ['Транспорт','ГСМ',9800000,4100000,10400000],
 ['Транспорт','Ремонт и запчасти',3200000,2750000,4900000],
 ['Транспорт','Переработки водителей',900000,620000,1650000],
 ['Стройка','Субподряд',12000000,3100000,11200000],
 ['Администрация','ФОТ (все компании)',15200000,0,15200000],
 ['Администрация','Налоги и отчисления',7900000,0,7900000],
 ['Администрация','Аренда, связь, прочее',1800000,640000,1750000],
 ['Резерв','Резерв на зимний ремонт техники',4000000,0,4000000]
];
const INCBUD=[['Бетон внешним клиентам',76000000,27200000,73400000],['Бетон ТасСтрой (группа)',34000000,12100000,33200000],['Доставка и насосы',18500000,6600000,17600000]];
/* ДДС по неделям декабря: [неделя, вход, выход, остаток на начало] — с прогнозом */
const DDSW=[
 ['01–06.12','факт',[['Оплаты клиентов',24600000],['ТасСтрой (группа)',9000000]],[['Цемент',12400000],['Инертные',6100000],['ГСМ',3200000],['Ремонт',1900000],['Прочее',1300000]]],
 ['07–13.12','факт + план',[['Оплаты клиентов',19800000],['ТасСтрой (группа)',6000000]],[['Цемент',9800000],['Инертные',4300000],['ГСМ',2600000],['Ремонт',2400000],['Прочее',900000]]],
 ['14–20.12','план',[['Оплаты клиентов',14200000],['ТасСтрой (группа)',5000000]],[['Цемент',8600000],['Инертные',3900000],['ГСМ',2500000],['Прочее',1100000]]],
 ['21–27.12','план',[['Оплаты клиентов',11900000],['ТасСтрой (группа)',4000000]],[['ФОТ за декабрь',15200000],['Налоги (25.12)',7900000],['Цемент',9400000],['Лизинг миксеров',6200000],['ГСМ',2100000],['Прочее',900000]]],
 ['28–31.12','план',[['Оплаты клиентов',9400000]],[['Резерв на ремонт',4000000],['Инертные',2800000],['Прочее',700000]]]
];
const OPEN_CASH=2400000;
/* внутригрупповые обороты янв–ноя: [продавец, покупатель, что, по книгам продавца, по книгам покупателя] */
const IG=[
 ['B','S','Бетон по внутригрупповой цене (−7%)',318400000,318400000],
 ['T','B','Доставка бетона миксерами',91200000,89850000],
 ['T','S','Насосы и самосвалы на объекты',27600000,27600000],
 ['B','T','ГСМ с АЗС завода (перевыставление)',18300000,17060000],
 ['S','B','Аренда земли под РБУ',7200000,7200000]
];

/* ---------- экраны: пульт ---------- */
const SC={};
function bars(vals,plan,lbls,h){const W=680,H=h||170,mx=Math.max(...vals,...(plan||[0]))*1.1,bw=W/vals.length;let s=`<svg class="chart" viewBox="0 0 ${W} ${H+22}">`;
 vals.forEach((v,i)=>{const bh=v/mx*H;s+=`<rect x="${i*bw+bw*0.18}" y="${H-bh}" width="${bw*0.64}" height="${bh}" fill="${i===vals.length-1?'#f2b705':'#4d6170'}"/>`;if(plan){const py=H-plan[i]/mx*H;s+=`<line x1="${i*bw+bw*0.1}" x2="${i*bw+bw*0.9}" y1="${py}" y2="${py}" stroke="#1f2326" stroke-width="2" stroke-dasharray="4 3"/>`}s+=`<text x="${i*bw+bw/2}" y="${H+15}" text-anchor="middle">${lbls[i]}</text>`});return s+'</svg>'}
SC.dash=()=>{const today=TRIPS.filter(t=>t.st!=='стоп'&&t.st!=='план');const vToday=today.reduce((s,t)=>s+t.vol,0);const noTtn=TRIPS.filter(t=>t.st==='завершён'&&!t.ttn).length;const over=CLIENTS.reduce((s,c)=>s+c.over,0);const debt=CLIENTS.reduce((s,c)=>s+c.debt,0);
 const bOver=BUD.filter(b=>b[4]>b[2]*1.03);const ot=TAB.filter(r=>r.cl>r.cf+0.4).length;
 return said('Чтобы все бизнес-процессы были в одной программе и она оперативно всю информацию предоставляла.','Пульт собирает три компании группы: что отгружено сегодня, деньги, дебиторка, бюджет и сигналы, требующие решения.')+
 strip([['Отгружено сегодня',fmt(vToday)+' м³',`${today.length} рейсов · сейчас ${hm(NOW)}`],['Декабрь, м³',fmt(VOL[11]),`план месяца ${fmt(VOLPLAN[11])}`],['Выручка янв–ноя',mln(YTD('rev'))+' ₸','консолидировано, без внутригрупповых'],['Деньги на счетах',mln(OPEN_CASH+DDSW[0][2].reduce((s,x)=>s+x[1],0)-DDSW[0][3].reduce((s,x)=>s+x[1],0))+' ₸','на 11.12, все компании'],['Дебиторка',mln(debt)+' ₸',`просрочено ${mln(over)}`,'rd']])+
 `<div class="g31"><div class="box"><h3>Объём бетона по месяцам, м³ <small>столбцы — факт, пунктир — бюджет · декабрь на 11.12</small></h3>${bars(VOL,VOLPLAN,MON)}</div>
 <div class="box"><h3>Требует решения <small>сегодня</small></h3>
 <div class="kv"><span><span class="dot d-bad"></span>Рейсов без фото ТТН</span><b class="mono">${noTtn}</b></div>
 <div class="kv"><span><span class="dot d-bad"></span>Отгрузка остановлена: просрочка «Мега Монолит»</span><b class="mono">18 м³</b></div>
 <div class="kv"><span><span class="dot d-warn"></span>Статей бюджета с перерасходом</span><b class="mono">${bOver.length}</b></div>
 <div class="kv"><span><span class="dot d-warn"></span>Переработки не подтверждены рейсами</span><b class="mono">${ot}</b></div>
 <div class="kv"><span><span class="dot d-warn"></span>Цемент ЦЕМ I: хватит на</span><b class="mono">${RAW[0].days.toFixed(1).replace('.',',')} дн</b></div>
 <div class="kv"><span><span class="dot d-s"></span>Документов ждут вашей подписи</span><b class="mono">${DOCS.filter(d=>d.cur==='Директор').length}</b></div>
 <div class="btns"><button class="bt y s" onclick="go('trips')">Рейсы и ТТН</button><button class="bt o s" onclick="go('budget')">Бюджет</button><button class="bt o s" onclick="go('docs')">На подпись</button></div></div></div>
 <div class="g2"><div class="box"><h3>Маржа по маркам <small>цена − материалы по рецептуре, декабрь</small></h3>${tbl(['Марка','Класс','>Цена, ₸/м³','>Материалы','>Маржа','>%'],MARKS.map(m=>{const c=costM3(m.k);return `<tr><td><b>${m.k}</b></td><td>${m.b}</td><td class="r">${fmt(m.p)}</td><td class="r">${fmt(c)}</td><td class="r">${fmt(m.p-c)}</td><td class="r">${pct(m.p-c,m.p)}</td></tr>`}))}<div class="note">Зимой в себестоимости — противоморозная добавка ${String(ANTIFROST).replace('.',',')} л/м³. Цены сырья подтягиваются из последних закупок.</div></div>
 <div class="box"><h3>Бюджет декабря: топ отклонений <small>прогноз месяца против плана</small></h3>${tbl(['ЦФО','Статья','>План','>Прогноз','>Откл.'],BUD.slice().sort((a,b)=>(b[4]-b[2])-(a[4]-a[2])).slice(0,6).map(b=>`<tr class="${b[4]>b[2]*1.03?'bd':''}"><td>${b[0]}</td><td>${b[1]}</td><td class="r">${mln(b[2])}</td><td class="r">${mln(b[4])}</td><td class="r">${b[4]>=b[2]?'+':''}${mln(b[4]-b[2])}</td></tr>`))}<div class="btns"><button class="bt s" onclick="go('budget')">Весь бюджет</button></div></div></div>
 <div class="box"><h3>Компании группы <small>янв–ноя 2026, по данным портала</small></h3>${tbl(['Компания','Чем занимается','>Выручка','>в т.ч. внутри группы','>EBITDA'],[['B',0.62,318.4],['T',0.21,118.8],['S',0.27,0]].map(([k,sh,ig])=>`<tr><td><b>${CO[k].n}</b></td><td>${CO[k].d}</td><td class="r">${mln(YTD('rev')*sh+ig*1e6*(k==='B'?1:k==='T'?1:0))}</td><td class="r">${ig?mln(ig*1e6):'—'}</td><td class="r">${mln(YTD('ebitda')*sh)}</td></tr>`))}<div class="note">Внутригрупповые обороты в консолидации исключаются — см. «Внутри группы». Сейчас они ведутся номинально; в портале каждая операция попадает в книги обеих сторон.</div></div>`};

let SALEF='все';
SC.sales=()=>{const L=ORD.filter(o=>SALEF==='все'||o.st===SALEF);
 return hint('заявка клиента проходит проверку лимита и просрочки: если клиент должен больше лимита или есть просрочка — отгрузка только по предоплате, без звонков бухгалтеру. Подтверждённая заявка сама встаёт в график отгрузок и в план замесов.')+
 `<div class="fbt">${['все','подтверждена','отгружается','закрыта','стоп: просрочка'].map(f=>`<button class="${SALEF===f?'on':''}" onclick="SALEF='${f}';build()">${f}</button>`).join('')}<button class="bt y s" onclick="newOrder()">+ Новая заявка</button></div>`+
 `<div class="box"><h3>Заявки на сегодня, 11.12 <small>${ORD.length} заявок · ${fmt(ORD.reduce((s,o)=>s+o.v,0))} м³</small></h3>${tbl(['№','Клиент','Объект','Марка','>Объём, м³','Начало','Насос','>Сумма','Статус'],L.map(o=>{const sum=o.v*MARKS[MK[o.m]].p*(o.cl.ig?0.93:1)+o.v*DELIV[o.ob.z].p;return `<tr class="ck ${o.st.startsWith('стоп')?'bd':''}" onclick="orderM('${o.id}')"><td class="mono">${o.id}</td><td>${esc(o.cl.n)}</td><td>${esc(o.ob.n)}</td><td><b>${o.m}</b></td><td class="r">${o.v}</td><td class="mono">${hm(o.t0)}</td><td>${o.pump?'да':'—'}</td><td class="r">${fmt(sum)}</td><td>${tag(o.st,o.st==='закрыта'?'ok':o.st.startsWith('стоп')?'bad':'y')}</td></tr>`}))}</div>`+
 `<div class="box"><h3>Клиенты: лимиты и дебиторка <small>проверка при каждой заявке</small></h3>${tbl(['Клиент','Условия','>Лимит','>Долг','>Просрочено','Отгрузка'],CLIENTS.map(c=>`<tr class="${c.over?'bd':''}"><td><b>${esc(c.n)}</b></td><td>${c.pay}</td><td class="r">${c.lim?fmt(c.lim):'—'}</td><td class="r">${fmt(c.debt)}</td><td class="r">${c.over?fmt(c.over):'—'}</td><td>${c.over||(c.lim&&c.debt>c.lim)?tag('только предоплата','bad'):tag('разрешена','ok')}</td></tr>`))}</div>`};

const CONTR=[
 {n:'Д-БТ-112/26',who:'ТОО «Нурлы Курылыс»',t:'Поставка бетона, ЖК «Самал Парк»',sum:96000000,to:'31.12.2026',st:'действует',k:'клиент'},
 {n:'Д-БТ-118/26',who:'ТОО «Алтын Квартал»',t:'Поставка бетона, очередь 2',sum:64000000,to:'30.06.2027',st:'действует · просрочка',k:'клиент'},
 {n:'Д-БТ-131/26',who:'ТОО «Бастау Девелопмент»',t:'Бетон и насос, школа',sum:38000000,to:'31.03.2027',st:'действует',k:'клиент'},
 {n:'Д-БТ-140/26',who:'ТОО «Мега Монолит»',t:'Бетон, склад-ангар',sum:22000000,to:'28.02.2027',st:'стоп отгрузок',k:'клиент'},
 {n:'Д-ПС-07/26',who:'ТОО «Цемент Альянс»',t:'Поставка цемента ЦЕМ I/II',sum:410000000,to:'31.12.2026',st:'продление на 2027 — согласование',k:'поставщик'},
 {n:'Д-ПС-11/26',who:'ТОО «Тау Тас»',t:'Щебень фр. 5–20, 20–40',sum:180000000,to:'31.12.2026',st:'действует',k:'поставщик'},
 {n:'Д-ВГ-01/26',who:'ТасБетон ↔ ТасСтрой',t:'Бетон по внутригрупповой цене −7%',sum:0,to:'бессрочно',st:'действует',k:'внутри группы'},
 {n:'Д-ВГ-02/26',who:'ТасТранс ↔ ТасБетон',t:'Доставка миксерами, тариф по зонам',sum:0,to:'бессрочно',st:'нет доп. соглашения о тарифах 2026',k:'внутри группы'}
];
SC.contracts=()=>hint('договор — карточка с условиями: цены по маркам, лимит, отсрочка, срок. Заявки и отгрузки проверяются по договору автоматически: истёк срок или кончилась сумма — сигнал юристу и менеджеру. Скан подписанного экземпляра хранится в карточке.')+
 `<div class="box"><h3>Договоры группы <small>${CONTR.length} действующих</small></h3>${tbl(['Номер','Сторона','Предмет','Тип','>Сумма','Срок','Статус'],CONTR.map(c=>`<tr class="ck ${/стоп|нет доп|просрочка/.test(c.st)?'hl':''}" onclick="contrM('${c.n}')"><td class="mono">${c.n}</td><td>${esc(c.who)}</td><td>${esc(c.t)}</td><td>${tag(c.k,c.k==='внутри группы'?'s':'')}</td><td class="r">${c.sum?fmt(c.sum):'—'}</td><td class="mono">${c.to}</td><td>${esc(c.st)}</td></tr>`))}</div>`+
 `<div class="g2"><div class="box"><h3>Цены по маркам в договорах</h3>${tbl(['Марка','>Базовая','>«Нурлы Курылыс»','>ТасСтрой (−7%)'],MARKS.map(m=>`<tr><td><b>${m.k}</b> ${m.b}</td><td class="r">${fmt(m.p)}</td><td class="r">${fmt(m.p*0.97)}</td><td class="r">${fmt(m.p*0.93)}</td></tr>`))}</div><div class="box"><h3>Доставка по зонам</h3>${tbl(['Зона','>₸ за м³'],DELIV.map(d=>`<tr><td>${d.z}</td><td class="r">${fmt(d.p)}</td></tr>`))}<div class="note">Минимальная оплата рейса — 6 м³. Простой миксера на объекте сверх 30 минут — 9 000 ₸/час, считается по отметкам водителя.</div></div></div>`;

/* ---------- логистика ---------- */
SC.sched=()=>{const H0=7*60,H1=21*60,W=H1-H0;const xp=m=>Math.max(0,Math.min(100,(m-H0)/W*100));
 const rows=MIX.map((mx,mi)=>{const L=TRIPS.filter(t=>t.mix===mi);return `<div class="gr"><div><b>${mx.k}</b> · ${esc(mx.d.split(' ')[0])} <small class="mono" style="color:var(--muted)">${mx.cap} м³</small></div><div class="lane">${L.map(t=>{const cls=t.st==='завершён'?(t.ttn?'done':'nottn'):t.st==='план'?'plan':'go';return `<div class="trip ${cls}" style="left:${xp(t.ld)}%;width:${xp(t.ret)-xp(t.ld)}%" onclick="tripM('${t.id}')" title="${t.id}">${t.o.m} · ${esc(t.o.ob.n.split(',')[0])}</div>`}).join('')}<div class="nowl" style="left:${xp(NOW)}%"></div></div></div>`}).join('');
 const hrs=[];for(let h=7;h<21;h++)hrs.push(`<span>${String(h).padStart(2,'0')}:00</span>`);
 return hint('диспетчер видит все 12 миксеров на шкале дня: загрузка → дорога → выгрузка → возврат. Время — из отметок водителя в телефоне. Красный рейс — завершён без фото ТТН, он не засчитан и не оплачивается. Клик по рейсу — подробности.')+
 strip([['Рейсов сегодня',TRIPS.filter(t=>t.st!=='стоп').length,'по 7 заявкам'],['В пути / на объекте',TRIPS.filter(t=>/в пути|выгрузка|загрузка|возврат/.test(t.st)).length,'сейчас'],['Завершено',TRIPS.filter(t=>t.st==='завершён').length,''],['Без фото ТТН',TRIPS.filter(t=>t.st==='завершён'&&!t.ttn).length,'не засчитаны','rd'],['Остановлено',TRIPS.filter(t=>t.st==='стоп').length+' рейса','просрочка клиента']])+
 `<div class="gt"><div class="gtin"><div class="gh"><div>Миксер · водитель</div><div class="hrs">${hrs.join('')}</div></div>${rows}</div></div>
 <div class="note"><span class="dot" style="background:var(--ok)"></span>завершён с ТТН <span class="dot" style="background:var(--bad);margin-left:10px"></span>без ТТН <span class="dot" style="background:var(--y);margin-left:10px"></span>в работе <span class="dot" style="background:#fff;border:1px dashed var(--line2);margin-left:10px"></span>план · красная линия — сейчас ${hm(NOW)}</div>
 <div class="btns"><button class="bt y" onclick="replan()">Пересчитать график</button><button class="bt o" onclick="go('trips')">Рейсы и ТТН</button></div>`};

let TRF='все';
SC.trips=()=>{const L=TRIPS.filter(t=>t.st!=='план'&&t.st!=='стоп'&&(TRF==='все'||(TRF==='без ТТН'&&t.st==='завершён'&&!t.ttn)||(TRF==='в работе'&&t.st!=='завершён')));
 const done=TRIPS.filter(t=>t.st==='завершён'),nt=done.filter(t=>!t.ttn);
 return said('Водители часто ТТН-ки профукивают или не подписывают. Если не приложил фотку — чтобы ему рейс не засчитывался.','Так и сделано: рейс закрывается только с фото подписанной ТТН. Без фото — «не засчитан»: не идёт в оплату водителю и подсвечен диспетчеру и бухгалтерии.')+
 strip([['Завершено рейсов',done.length,fmt(done.reduce((s,t)=>s+t.vol,0))+' м³'],['С фото ТТН',done.length-nt.length,'засчитаны','gd'],['Без фото ТТН',nt.length,'не засчитаны, не оплачиваются','rd'],['К оплате водителям',fmt((done.length-nt.length)*TTN_PAY)+' ₸',`${fmt(TTN_PAY)} ₸ за рейс`]])+
 `<div class="fbt">${['все','без ТТН','в работе'].map(f=>`<button class="${TRF===f?'on':''}" onclick="TRF='${f}';build()">${f}</button>`).join('')}</div>`+
 `<div class="box">${tbl(['Рейс','Миксер · водитель','Объект','Марка','>м³','Загрузка','На объекте','Выгрузка','Возврат','ТТН','Статус'],L.map(t=>{const mx=MIX[t.mix];const nott=t.st==='завершён'&&!t.ttn;return `<tr class="ck ${nott?'bd':''}" onclick="tripM('${t.id}')"><td class="mono">${t.id}</td><td>${mx.k} · ${esc(mx.d)}</td><td>${esc(t.o.ob.n)}</td><td>${t.o.m}</td><td class="r">${t.vol}</td><td class="mono">${hm(t.ld)}</td><td class="mono">${t.arr<=NOW?hm(t.arr):'—'}</td><td class="mono">${t.unl<=NOW?hm(t.unl):'—'}</td><td class="mono">${t.ret<=NOW?hm(t.ret):'—'}</td><td>${t.ttn?tag('фото ✓','ok'):t.st==='завершён'?tag('нет фото','bad'):tag('ждём','')}</td><td>${nott?tag('не засчитан','bad'):t.st==='завершён'?tag('засчитан','ok'):tag(t.st,'y')}</td></tr>`}))}</div>
 <div class="btns"><button class="bt r" onclick="askTtn()">Запросить фото ТТН у ${nt.length} водителей</button><button class="bt o" onclick="act('ttnrep')">Выгрузить реестр ТТН для бухгалтерии</button></div>`};

/* ---------- завод ---------- */
SC.batch=()=>{const B=ORD.filter(o=>!o.st.startsWith('стоп')).map((o,i)=>{const r=MARKS[MK[o.m]].r;const done=TRIPS.filter(t=>t.o===o&&t.st!=='план').reduce((s,t)=>s+t.vol,0);const dev=[0,0.6,-0.4,4.2,0.9,-1.1,1.4][i%7];return {o,r,done,dev,cem:r[0]*done*(1+dev/100)/1000}});
 return hint('мастер РБУ видит план замесов по заявкам. Норма расхода — из рецептуры марки, факт — с весов дозаторов (или вводом мастера). Перерасход цемента больше 3% подсвечивается и попадает в отчёт — это деньги: 1% цемента на 1 000 м³ ≈ 120 000 ₸.')+
 `<div class="box"><h3>Замесы сегодня <small>по заявкам · факт на ${hm(NOW)}</small></h3>${tbl(['Заявка','Марка','Объект','>План, м³','>Замешано','>Цемент норма, т','>Цемент факт, т','>Откл., %'],B.map(x=>{const norm=x.r[0]*x.done/1000;return `<tr class="${x.dev>3?'bd':''}"><td class="mono">${x.o.id}</td><td><b>${x.o.m}</b></td><td>${esc(x.o.ob.n)}</td><td class="r">${x.o.v}</td><td class="r">${x.done}</td><td class="r">${norm.toFixed(2)}</td><td class="r">${x.cem.toFixed(2)}</td><td class="r">${x.dev>0?'+':''}${String(x.dev).replace('.',',')}</td></tr>`}))}</div>`+
 `<div class="box"><h3>Рецептуры на 1 м³ <small>утверждает технолог · версия 2026-12 (зимняя)</small></h3>${tbl(['Марка','Класс','>Цемент, кг','>Песок, т','>Щебень, т','>Добавка, л','>Противомороз., л','>Вода, л','>Материалы, ₸'],MARKS.map(m=>`<tr><td><b>${m.k}</b></td><td>${m.b}</td><td class="r">${m.r[0]}</td><td class="r">${m.r[1].toFixed(2)}</td><td class="r">${m.r[2].toFixed(2)}</td><td class="r">${m.r[3].toFixed(1)}</td><td class="r">${String(ANTIFROST).replace('.',',')}</td><td class="r">${m.r[4]}</td><td class="r">${fmt(costM3(m.k))}</td></tr>`))}<div class="btns"><button class="bt o s" onclick="act('recipe')">Новая версия рецептуры</button><button class="bt o s" onclick="act('lab')">Протокол испытаний кубов</button></div></div>`};

SC.raw=()=>{const sil=RAW.map(r=>{const p=r.q/r.cap*100;const cls=r.days<2?'low':r.days<5?'mid':'';return `<div class="silo ${cls}"><b>${esc(r.n)}</b><div class="tank"><i style="height:${p}%"></i></div><small class="mono">${fmt(r.q)} из ${fmt(r.cap)} ${r.u}</small><small>расход ${fmt(r.day)} ${r.u}/день</small><small><b style="display:inline;color:${r.days<2?'var(--bad)':'inherit'}">хватит на ${r.days.toFixed(1).replace('.',',')} дн</b></small></div>`}).join('');
 return hint('остатки считаются сами: приход по накладной поставщика − расход по замесам. Когда запаса меньше чем на 2 дня — заявка снабженцу создаётся автоматически, с поставщиком и ценой последней закупки.')+
 `<div class="silos">${sil}</div><div class="g2" style="margin-top:16px"><div class="box"><h3>Движение за неделю</h3>${tbl(['Материал','>Приход','>Расход','>Остаток'],RAW.map(r=>`<tr><td>${esc(r.n)}</td><td class="r">${fmt(r.day*5.2)}</td><td class="r">${fmt(r.day*5)}</td><td class="r">${fmt(r.q)} ${r.u}</td></tr>`))}</div>
 <div class="box"><h3>Сигналы</h3><div class="badbox"><b>Цемент ЦЕМ I 42,5Н — хватит на ${RAW[0].days.toFixed(1).replace('.',',')} дня.</b> Создана заявка ЗК-412 на 60 т у «Цемент Альянс» по 36 000 ₸/т. Ждёт согласования финансиста — статья «Цемент» в декабре уже идёт с перерасходом.</div><div class="warnbox">Щебень 5–20 — на ${RAW[3].days.toFixed(1).replace('.',',')} дня. Рекомендуемая партия — 600 т (10 машин).</div><div class="btns"><button class="bt y s" onclick="go('buy')">К закупкам</button><button class="bt o s" onclick="act('inv')">Инвентаризация склада</button></div></div></div>`};

const BUY=[
 {n:'ЗК-412',w:'Цемент ЦЕМ I 42,5Н',q:'60 т',sum:2160000,sup:'ТОО «Цемент Альянс»',st:'согласование финансиста',art:'Цемент',auto:1},
 {n:'ЗК-411',w:'Щебень фр. 5–20',q:'600 т',sum:3720000,sup:'ТОО «Тау Тас»',st:'счёт получен',art:'Инертные (песок, щебень)',auto:1},
 {n:'ЗК-409',w:'Добавка противоморозная',q:'6 000 л',sum:5280000,sup:'ТОО «ХимСтрой»',st:'оплачено · в пути',art:'Добавки, противоморозная'},
 {n:'ЗК-405',w:'Барабан миксера М-09: ремонт',q:'1 работа',sum:1350000,sup:'СТО «Автомикс»',st:'согласовано',art:'Ремонт и запчасти'},
 {n:'ЗК-401',w:'Песок мытый',q:'900 т',sum:3420000,sup:'ТОО «Карьер Сай»',st:'получено',art:'Инертные (песок, щебень)'}
];
SC.buy=()=>{return hint('заявка на закупку проходит маршрут: снабжение → финансист (проверка остатка бюджета статьи) → директор, если сверх лимита. Оплата уходит в план ДДС, приход — в склад сырья, документы — в 1С.')+
 `<div class="box"><h3>Заявки на закупку <small>декабрь</small></h3>${tbl(['№','Что','Кол-во','Поставщик','>Сумма','Статья бюджета','>Остаток статьи','Статус',''],BUY.map(b=>{const bu=BUD.find(x=>x[1]===b.art);const left=bu?bu[2]-bu[3]:0;return `<tr class="${left<b.sum?'hl':''}"><td class="mono">${b.n}${b.auto?' '+tag('авто','s'):''}</td><td>${esc(b.w)}</td><td>${b.q}</td><td>${esc(b.sup)}</td><td class="r">${fmt(b.sum)}</td><td>${esc(b.art)}</td><td class="r">${bu?fmt(left):'—'}</td><td>${tag(b.st,/получено|оплачено/.test(b.st)?'ok':/согласование/.test(b.st)?'y':'')}</td><td>${/согласование|счёт/.test(b.st)?`<button class="bt s" onclick="buyOk('${b.n}')">Согласовать</button>`:''}</td></tr>`}))}</div>
 <div class="box"><h3>Поставщики сырья <small>цены последних закупок</small></h3>${tbl(['Поставщик','Материал','>Цена','Отсрочка','Договор'],RAW.map(r=>`<tr><td>${esc(r.sup)}</td><td>${esc(r.n)}</td><td class="r">${fmt(r.p)} ₸/${r.u==='т'?'т':'л'}</td><td>${r.k.startsWith('cem')?'10 дней':'по факту'}</td><td class="mono">${r.k.startsWith('cem')?'Д-ПС-07/26':r.k.startsWith('g')?'Д-ПС-11/26':'—'}</td></tr>`))}</div>`};
