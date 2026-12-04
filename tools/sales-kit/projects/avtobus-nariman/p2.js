
/* ================= ЭКРАНЫ: ВЛАДЕЛЬЦУ ================= */
const SC={};
const low=()=>ITEMS.filter(x=>x.qa+x.qk-x.res<=x.mn);
const deadI=()=>ITEMS.filter(x=>x.d>=180);
const stockVal=x=>(x.qa+x.qk)*x.c;
function needQty(x){const perDay=x.s90/90;const lead=x.cn==='Китай'?45:30;return Math.max(x.mn,Math.ceil(perDay*(lead+30))-(x.qa+x.qk))}

SC.dash=()=>{
 const L=low(),D=deadI(),dz=zdone(),tot=zsku();
 const open=REQ.filter(r=>r.st!=='отгружен');
 return said('Хочу, чтобы склад показывал остатки, показывал, что товар заканчивается — пора заказать ещё.','Пульт собран под это: деньги на складе, что заказать, что стоит без движения и сколько склада уже приведено в порядок.')+
 strip([['Выручка ноябрь','124,6 млн','план 1,5 млрд в год → 125 млн/мес'],['Склад по себестоимости','386,2 млн','Астана 341,8 · Актобе 44,4'],['Пора заказать',String(L.length+19),'позиций ниже минимума','al'],['Без движения >180 дн.','41,2 млн','10,7% склада заморожено','al'],['Склад оцифрован',pct(dz,tot)+'%',fmt(dz)+' из '+fmt(tot)+' наименований'],['Заявки в работе',String(open.length),'из них новые: '+REQ.filter(r=>r.st==='новая').length]])+
 `<div class="g31"><div>
 <div class="box"><h3>Что требует решения сегодня <small>обновляется само</small></h3>
 ${tbl(['Сигнал','Деталь','>Сумма','Действие'],[
  `<tr class="bd"><td><span class="dot d-bad"></span>Заканчивается</td><td>Фильтр масляный LF9009 — 60 шт на 2 склада, уходит 2 шт в день</td><td class="r">${tg(needQty(ITEMS[18])*ITEMS[18].c)}</td><td><button class="bt s v" onclick="go('reorder')">Заказать</button></td></tr>`,
  `<tr class="bd"><td><span class="dot d-bad"></span>Уйдёт под резерв</td><td>Камера тормозная 24/30 — свободно 3, в заявке З-1838 ещё 2, минимум 6</td><td class="r">${tg(136800)}</td><td><button class="bt s o" onclick="go('reqs')">Заявки</button></td></tr>`,
  `<tr class="hl"><td><span class="dot d-warn"></span>Мёртвый сток</td><td>Компрессор кондиционера Bitzer — 212 дней без продаж</td><td class="r">${tg(276000)}</td><td><button class="bt s o" onclick="go('stale')">Решить</button></td></tr>`,
  `<tr class="hl"><td><span class="dot d-warn"></span>Расхождение</td><td>ПМ-117 в Актобе: сальник — отправили 10, приняли 9</td><td class="r">${tg(3900)}</td><td><button class="bt s o" onclick="go('move')">Акт</button></td></tr>`,
  `<tr><td><span class="dot d-b"></span>Долг клиента</td><td>ТОО «Столичный автопарк № 7» — 412 000 ₸, просрочка 9 дней</td><td class="r">${tg(412000)}</td><td><button class="bt s o" onclick="act('debt')">Напомнить</button></td></tr>`
 ])}</div>
 <div class="box"><h3>Продажи по неделям, млн ₸ <small>Астана + Актобе, без НДС</small></h3>${weeks()}</div>
 </div><div>
 <div class="box"><h3>Порядок на складе <small>${fmt(dz)} / ${fmt(tot)}</small></h3>${ZONES.map(z=>`<div class="prog"><span>${z.z==='N'?'Новые приходы':'Зона '+z.z+' · '+esc(z.n)}</span><b>${pct(z.done,z.sku)}%</b></div>${bar(pct(z.done,z.sku),z.done>=z.sku?'g':'v')}<div style="height:8px"></div>`).join('')}<button class="bt s o" onclick="go('order')">План наведения порядка →</button></div>
 <div class="box"><h3>Каналы заявок <small>ноябрь</small></h3>
 <div class="kv"><span>Сайт (сами заказывают)</span><b class="num">38%</b></div><div class="kv"><span>WhatsApp</span><b class="num">31%</b></div><div class="kv"><span>Звонки</span><b class="num">22%</b></div><div class="kv"><span>Касса, розница</span><b class="num">9%</b></div>
 <div class="note">Цель после запуска магазина — 60% заявок без звонков: клиент сам видит остаток и цену.</div></div>
 </div></div>`};
function weeks(){const w=[[27.1,3.2],[29.4,3.9],[26.8,4.4],[30.2,5.1],[24.9,4.8]];const mx=36;return `<svg viewBox="0 0 520 170" style="max-width:620px" role="img" aria-label="Продажи по неделям">${w.map((v,i)=>{const x=30+i*98,ha=v[0]/mx*130,hk=v[1]/mx*130;return `<rect x="${x}" y="${150-ha-hk}" width="54" height="${ha}" fill="#22262b"/><rect x="${x}" y="${150-hk}" width="54" height="${hk}" fill="#e66a1f"/><text x="${x+27}" y="${144-ha-hk}" font-size="11" text-anchor="middle" font-family="JetBrains Mono">${(v[0]+v[1]).toFixed(1)}</text><text x="${x+27}" y="165" font-size="10.5" text-anchor="middle" fill="#5d646b">${['02.11','09.11','16.11','23.11','30.11'][i]}</text>`}).join('')}<line x1="20" y1="150" x2="510" y2="150" stroke="#c6c2b8"/></svg><div class="legend"><span><i style="background:#22262b"></i>Астана</span><span><i style="background:#e66a1f"></i>Актобе</span></div>`}

SC.reorder=()=>{const L=ITEMS.filter(x=>x.qa+x.qk<=x.mn*1.2&&x.s90>0).sort((a,b)=>(a.qa+a.qk)/a.mn-(b.qa+b.qk)/b.mn);
 const sum=L.reduce((s,x)=>s+needQty(x)*x.c,0);
 return said('Чтобы показывал, что товары заканчиваются — пора заказать ещё что-то.')+
 hint('минимум считается по продажам за 90 дней и сроку поставки: Китай — 45 дней, Европа — 30. Если на складе меньше минимума — позиция здесь. Кнопка собирает заказ поставщику по брендам и отправляет в 1С как «Заказ поставщику».')+
 strip([['В списке сейчас',String(L.length),'из среза; по всей базе — '+(L.length+19)],['Сумма заказа',mln(sum)+' ₸','по себестоимости'],['Поставщиков','4','Xiamen GBP, Knorr, Fleetguard, SKF'],['Заказ отправлен',REO.made?'да':'нет',REO.made?'ЗП-2026-0312 в 1С':'']])+
 `<div class="box">${tbl(['Деталь','OEM','Страна','>Астана','>Актобе','>Мин.','>Продано 90 дн.','>Заказать','>Сумма'],L.map(x=>`<tr class="ck ${x.qa+x.qk<x.mn?'bd':''}" onclick="openItem(${x.i})"><td><b>${esc(x.n)}</b><br><small class="mono">${x.art} · ${esc(x.br)}</small></td><td class="mono">${esc(x.oem)}</td><td>${x.cn}</td><td class="r">${x.qa}</td><td class="r">${x.qk}</td><td class="r">${x.mn}</td><td class="r">${x.s90}</td><td class="r"><b>${needQty(x)}</b></td><td class="r">${tg(needQty(x)*x.c)}</td></tr>`))}
 <div class="btns"><button class="bt v" onclick="reoMake()">${REO.made?'Заказ ЗП-2026-0312 отправлен ✓':'Сформировать заказ поставщикам'}</button><button class="bt o" onclick="act('xls')">Выгрузить в Excel</button></div></div>`};

SC.stale=()=>{const D=ITEMS.filter(x=>x.d>=90).sort((a,b)=>b.d-a.d);
 const tv=D.reduce((s,x)=>s+stockVal(x),0);
 return said('Закуп и там, что долго стоит, что недолго стоит — это всё прописывается.','Это слова Платона на встрече: оборачиваемость считается по каждой позиции и каждому складу.')+
 strip([['Без движения 90+ дней',String(D.length)+' поз.','в срезе'],['Заморожено (срез)',tg(tv),'по себестоимости'],['По всей базе >180 дн.','41,2 млн ₸','612 позиций','al'],['Оборачиваемость склада','94 дня','цель — 60']])+
 `<div class="g31"><div class="box"><h3>Что лежит без продаж <small>от старых к новым</small></h3>${tbl(['Деталь','>Дней без продаж','>Остаток','>Деньги','Где','Решение'],D.map(x=>`<tr class="${x.d>=180?'bd':'hl'}"><td><b>${esc(x.n)}</b><br><small>${esc(x.fit)}</small></td><td class="r">${x.d}</td><td class="r">${x.qa+x.qk}</td><td class="r">${tg(stockVal(x))}</td><td>${adr(x.cell)}</td><td><button class="bt s o" onclick="staleAct(${x.i})">${x.d>=180?'Скидка −20% на сайте':'Предложить автопаркам'}</button></td></tr>`))}</div>
 <div><div class="box"><h3>Оборачиваемость по группам</h3>${[['Фильтры и расходники',21],['Тормоза и пневматика',48],['Ходовая',63],['Электрика',118],['Кузов и стёкла',241]].map(g=>`<div class="prog"><span>${g[0]}</span><b class="num">${g[1]} дн.</b></div>${bar(g[1]/2.5,g[1]>100?'r':'g')}<div style="height:8px"></div>`).join('')}</div>
 <div class="box"><h3>Подсказка закупщику</h3><div class="note" style="margin:0">Кузов и стёкла крутятся медленнее всего: возить под заказ клиента, а не впрок. Фильтры — наоборот, держать запас на 45 дней пути из Китая.</div></div></div></div>`};

/* ================= СКЛАД ================= */
SC.map=()=>{const dz=zdone(),tot=zsku();
 return said('Физически просто не знаешь, где что лежит. Никакого товарного кода нету.','На карте — каждый стеллаж. Цвет показывает, размечен он уже или нет. Нажмите на стеллаж — увидите ячейки и что в них.')+
 strip([['Площадь','2 400 м²','60 × 40 м'],['Стеллажей',String(RACKS.length),'+ напольное хранение E'],['Ячеек с адресом','1 600','формат A-03-2-04'],['Оцифровано',pct(dz,tot)+'%',fmt(dz)+' наименований']])+
 `<div class="box" style="padding:0"><div class="wmap">${mapSvg()}</div><div class="legend"><span><i style="background:#2b7a4b"></i>размечено, всё по адресам</span><span><i style="background:#e66a1f"></i>сейчас размечают</span><span><i style="background:#d6d3cb"></i>ещё не размечено</span><span>Адрес ячейки: <b class="mono">зона-стеллаж-полка-место</b> → <span class="addr">B-02-3-04</span></span></div></div>
 ${hint('кладовщик кладёт деталь только в ячейку с наклейкой и сканирует обе: деталь и ячейку. Без скана ячейки приход не закрывается — так «лежит где-то» больше не бывает.')}`};
function mapSvg(){let s=`<svg viewBox="0 0 600 400" style="max-width:900px;margin:0 auto" role="img" aria-label="Карта склада"><rect x="10" y="10" width="580" height="380" fill="#fbfaf7" stroke="#22262b" stroke-width="2"/>`;
 [['A','Ходовая',40],['B','Тормоза',230],['C','Двигатель',400]].forEach(z=>s+=`<text x="${z[2]}" y="30" font-size="12" font-weight="700" fill="#22262b">${z[0]} · ${z[1]}</text>`);
 s+=`<text x="40" y="272" font-size="12" font-weight="700" fill="#22262b">D · Электрика</text><text x="360" y="272" font-size="12" font-weight="700" fill="#22262b">E · Кузов</text>`;
 RACKS.forEach(r=>{const st=rackSt(r);const f=st==='ok'?'#2b7a4b':st==='wip'?'#e66a1f':'#d6d3cb';const tc=st==='no'?'#22262b':'#fff';
  s+=`<g class="rk" onclick="openRack('${r.id}')"><rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${f}" stroke="#22262b" stroke-width="1"/><text x="${r.x+r.w/2}" y="${r.y+r.h/2+4}" font-size="${r.w<30?9:11}" text-anchor="middle" fill="${tc}" font-family="JetBrains Mono" ${r.w<30?`transform="rotate(-90 ${r.x+r.w/2} ${r.y+r.h/2})"`:''}>${r.id}</text></g>`});
 s+=`<rect x="510" y="280" width="70" height="44" fill="#dcecee" stroke="#1d6b73"/><text x="545" y="306" font-size="10.5" text-anchor="middle" fill="#1d6b73">Приёмка</text><rect x="510" y="330" width="70" height="44" fill="#fbe6d8" stroke="#e66a1f"/><text x="545" y="356" font-size="10.5" text-anchor="middle" fill="#a0480f">Отгрузка</text><rect x="550" y="40" width="30" height="120" fill="#fff" stroke="#c6c2b8"/><text x="565" y="104" font-size="9.5" text-anchor="middle" fill="#5d646b" transform="rotate(-90 565 100)">офис · касса</text><path d="M290 395 v-8 h40 v8" fill="none" stroke="#22262b" stroke-width="2"/><text x="310" y="384" font-size="9" text-anchor="middle" fill="#5d646b">ворота</text></svg>`;return s}
function openRack(id){const r=RACKS.find(x=>x.id===id);const st=rackSt(r);const Z=ZONES.find(z=>z.z===r.z);
 const its=ITEMS.filter(x=>x.cell&&x.cell.startsWith(id));let cells='';
 for(let lv=4;lv>=1;lv--)for(let m=1;m<=5;m++){const a=`${id}-${lv}-${String(m).padStart(2,'0')}`;const it=its.find(x=>x.cell===a);
  const fake=st!=='no'&&!it&&((lv*7+m*3+id.charCodeAt(2))%4!==0);
  cells+=it?`<div class="cl hit" onclick="closeM();openItem(${it.i})"><b>${a}</b>${esc(it.n.split(',')[0])} · ${it.qa} ${it.u}</div>`:fake?`<div class="cl"><b>${a}</b>${['фильтр','втулка','шланг','датчик','лампа','болт ступицы','сайлентблок'][(lv+m)%7]} · ${(lv*m)%9+2} шт</div>`:`<div class="cl e"><b>${a}</b>${st==='no'?'не размечено':'пусто'}</div>`}
 openM(`Стеллаж ${id}`,`Зона ${r.z} · ${esc(Z.n)} · ${st==='ok'?'размечен, все детали с адресом':st==='wip'?'размечают сейчас ('+esc(Z.who)+')':'ещё не размечен — в плане на '+esc(Z.wk)}`,`<div class="cells">${cells}</div><div class="note">Полки снизу вверх 1–4, места слева направо. Нажмите на подсвеченную ячейку — откроется карточка товара.</div>`)}

SC.item=()=>{const x=ITEMS[SELI];const an=ANALOG[x.i]||['аналоги ещё не заведены — добавляются из карточки'];
 return `<div class="box" style="padding:10px 14px"><label class="lbl" style="margin-top:0">Найти по артикулу, OEM или названию</label><select class="inp" onchange="SELI=+this.value;build()">${ITEMS.map(y=>`<option value="${y.i}" ${y.i===SELI?'selected':''}>${y.art} · ${esc(y.n)} · ${esc(y.oem)}</option>`).join('')}</select></div>
 <div class="g31"><div>
 <div class="box"><h3>${esc(x.n)} <small class="mono">${x.art}</small></h3>
 <div class="g2"><div>
 <div class="kv"><span>Бренд</span><b>${esc(x.br)}</b></div><div class="kv"><span>OEM-номер</span><b class="mono">${esc(x.oem)}</b></div><div class="kv"><span>Применимость</span><span>${esc(x.fit)}</span></div><div class="kv"><span>Код ТН ВЭД</span><b class="mono">${x.tn}</b></div><div class="kv"><span>Страна происхождения</span><b>${x.cn}</b></div>
 </div><div>
 <div class="kv"><span>Цена розница</span><b class="num">${tg(x.p)}</b></div><div class="kv"><span>Опт −10%</span><span class="num">${tg(x.p*.9)}</span></div><div class="kv"><span>Себестоимость (средняя)</span><span class="num">${tg(x.c)}</span></div><div class="kv"><span>Наценка</span><span class="num">${pct(x.p-x.c,x.c)}%</span></div><div class="kv"><span>Мин. остаток</span><span class="num">${x.mn} ${x.u}</span></div>
 </div></div></div>
 <div class="box"><h3>Остатки и адреса</h3>${tbl(['Склад','Ячейка','>Остаток','>Резерв','>Свободно'],[`<tr><td>Астана, основной</td><td>${adr(x.cell)}</td><td class="r">${x.qa}</td><td class="r">${x.res}</td><td class="r"><b>${x.qa-x.res}</b></td></tr>`,`<tr><td>Актобе, филиал</td><td>${x.qk?'<span class="addr">AK-'+x.z+'-01-'+(x.i%4+1)+'</span>':'—'}</td><td class="r">${x.qk}</td><td class="r">0</td><td class="r">${x.qk}</td></tr>`])}
 ${x.cell?'':`<div class="note" style="color:var(--bad)">Зона ${x.z} ещё не размечена — деталь лежит без адреса. После разметки зоны здесь появится ячейка.</div>`}</div>
 <div class="box"><h3>Аналоги и кроссы</h3>${an.map(a=>`<div class="kv"><span>${esc(a)}</span><button class="bt s o" onclick="act('analog')">Показать остаток</button></div>`).join('')}</div>
 </div><div>
 <div class="box"><h3>Этикетка</h3>${label(x)}<div class="btns"><button class="bt s v" onclick="act('print1')">Печать этикетки</button></div></div>
 <div class="box"><h3>История движения</h3><div class="feed">
 <div class="fi o">Приход по ГТД 50408/031226/0102318 · +${Math.max(2,x.mn)} ${x.u}<small>03.12 · Xiamen GBP · ТН ВЭД и страна взяты из ГТД</small></div>
 <div class="fi">Продажа З-1838 · −2 ${x.u}<small>02.12 · ТОО «Сарыарқа Транзит» · скан при отгрузке</small></div>
 <div class="fi">Перемещение ПМ-117 в Актобе · −${Math.min(4,x.qa)} ${x.u}<small>01.12 · принято филиалом</small></div>
 <div class="fi">Инвентаризация зоны ${x.z}<small>${x.cell?'28.11 · расхождений нет':'запланирована — '+esc(ZONES.find(z=>z.z===x.z).wk)}</small></div>
 </div></div></div></div>`};
function openItem(i){SELI=i;if(allowed('item'))go('item');else{const x=ITEMS[i];openM(esc(x.n),`${x.art} · ${esc(x.br)} · OEM ${esc(x.oem)}`,`<div class="kv"><span>Остаток Астана</span><b>${x.qa}</b></div><div class="kv"><span>Ячейка</span>${adr(x.cell)}</div><div class="kv"><span>Цена</span><b>${tg(x.p)}</b></div>`)}}

function bars(code){let h=7;for(const ch of code)h=(h*31+ch.charCodeAt(0))>>>0;let x=4,s='';for(let k=0;k<44;k++){h=(h*1103515245+12345)>>>0;const w=1+(h>>>28)%3;if(k%2===0)s+=`<rect x="${x}" y="0" width="${w}" height="54" fill="#000"/>`;x+=w+((h>>>24)%2)}return `<svg viewBox="0 0 ${x+4} 54" preserveAspectRatio="none" aria-hidden="true">${s}</svg>`}
function label(x){return `<div class="lab"><div class="lt">${esc(x.n)}</div><div class="ls"><span>${esc(x.br)} · OEM ${esc(x.oem)}</span></div>${bars(x.art)}<div class="lc">${x.art}</div><div class="ls"><span>${x.cell||'адрес: после разметки'}</span><span>${x.cn} · ${x.tn}</span></div></div>`}
function cellLabel(a){return `<div class="lab cell"><div class="lt">ЯЧЕЙКА ${a}</div><div class="ls"><span>зона ${a[0]} · стеллаж ${a.slice(2,4)} · полка ${a[5]} · место ${a.slice(7)}</span></div>${bars('CELL'+a)}<div class="lc">${a}</div></div>`}

SC.income=()=>{const L=INC.lines;const sum=L.reduce((s,l)=>s+ITEMS[l[0]].c*l[1],0);
 return said('Последние пару лет всё официально завозим — чтобы код назначения, код происхождения товаров, чтоб всё это было.','Поэтому приход идёт по ГТД: код ТН ВЭД и страна попадают в карточку товара, в 1С и в этикетку.')+
 `<div class="flow"><div class="${INC.acc?'dn':'nw'}"><b>1 · Принять по ГТД</b>сверка количества</div><div class="${INC.printed?'dn':INC.acc?'nw':''}"><b>2 · Печать этикеток</b>на каждую деталь</div><div class="${INC.placed?'dn':INC.printed?'nw':''}"><b>3 · Разместить</b>скан детали + ячейки</div><div class="${INC.placed?'dn':''}"><b>4 · В 1С</b>поступление и остатки</div></div>
 <div class="g31"><div class="box"><h3>Поступление по ГТД <small class="mono">${INC.gtd}</small></h3>
 ${tbl(['Деталь','OEM','ТН ВЭД','Страна','>Кол-во','>Себест.','Ячейка'],L.map(l=>{const x=ITEMS[l[0]];return `<tr class="ck" onclick="openItem(${x.i})"><td><b>${esc(x.n)}</b><br><small class="mono">${x.art}</small></td><td class="mono">${esc(x.oem)}</td><td class="mono">${x.tn}</td><td>${x.cn}</td><td class="r">${l[1]}</td><td class="r">${tg(x.c)}</td><td>${INC.placed?adr(INC_CELL[l[0]]):'<span class="tg">после размещения</span>'}</td></tr>`}))}
 <div class="btns"><button class="bt ${INC.acc?'g':'v'}" onclick="incAcc()">${INC.acc?'Принято ✓':'Принять по ГТД'}</button><button class="bt ${INC.printed?'g':'o'}" onclick="incPrint()" ${INC.acc?'':'disabled'}>${INC.printed?'Этикетки напечатаны ✓':'Печать '+L.reduce((s,l)=>s+l[1],0)+' этикеток'}</button><button class="bt o" onclick="go('scan')">Разместить с телефона →</button></div></div>
 <div class="box"><h3>Документ</h3><div class="kv"><span>Поставщик</span><span>${INC.sup}</span></div><div class="kv"><span>Инвойс</span><span class="mono">${INC.inv}</span></div><div class="kv"><span>Дата</span><span>${INC.date}</span></div><div class="kv"><span>Сумма инвойса</span><span class="mono">${INC.cur}</span></div><div class="kv"><span>Себестоимость с доставкой и пошлиной</span><b class="num">${tg(sum)}</b></div>
 <div class="note">Пошлина, НДС на импорт и доставка распределяются на себестоимость позиций пропорционально стоимости.</div></div></div>`};

SC.labels=()=>{const x=ITEMS[SELI];
 return said('Мне надо, это всё наклейки приклеить — коды нет.','Этикетки печатаются из системы на термопринтере: на деталь — штрихкод артикула, на полку — штрихкод ячейки.')+
 `<div class="g2"><div class="box"><h3>Этикетка на деталь <small>58 × 40 мм</small></h3><div class="labs">${label(ITEMS[0])}${label(ITEMS[18])}</div>
 <label class="lbl">Печатать для</label><select class="inp" onchange="SELI=+this.value;build()">${ITEMS.map(y=>`<option value="${y.i}" ${y.i===SELI?'selected':''}>${y.art} · ${esc(y.n)}</option>`).join('')}</select>
 <div class="btns"><button class="bt v" onclick="act('print1')">Печать: ${esc(x.n.split(',')[0])} × ${x.qa}</button></div></div>
 <div class="box"><h3>Этикетки на ячейки <small>ламинированные, на полку</small></h3><div class="labs">${cellLabel('B-02-3-04')}${cellLabel('C-01-2-06')}</div>
 <label class="lbl">Пакет на стеллаж</label><select class="inp" id="rkSel">${RACKS.map(r=>`<option>${r.id}</option>`).join('')}</select>
 <div class="btns"><button class="bt v" onclick="act('printRack')">Печать 20 ячеек стеллажа</button></div></div></div>
 <div class="box"><h3>Очередь печати</h3>${tbl(['Что','>Штук','Принтер','Статус'],[`<tr><td>Приход ГТД ${INC.gtd.slice(-7)}</td><td class="r">41</td><td>Xprinter XP-365B · склад</td><td>${INC.printed?tag('напечатано','ok'):tag('ждёт приёмки','warn')}</td></tr>`,`<tr><td>Зона B, стеллажи B-03…B-05</td><td class="r">60</td><td>Xprinter XP-365B · склад</td><td>${tag('напечатано','ok')}</td></tr>`,`<tr><td>Перемещение ПМ-118 → Актобе</td><td class="r">72</td><td>Актобе, филиал</td><td>${tag('в очереди','b')}</td></tr>`])}</div>`};

SC.move=()=>{
 return said('Пару месяцев назад филиал в Актобе открывали… около семидесяти позиций отправили, всё прочиповали, но как-то дальше не пошло.','Здесь перемещение — часть одной системы: отправили по скану, филиал принимает по скану, расхождение видно сразу.')+
 `<div class="box">${tbl(['№','Маршрут','Когда','>Позиций','>Штук','Перевозка','Статус',''],MOV.map((m,k)=>`<tr><td class="mono">${m.id}</td><td>${m.from} → ${m.to}</td><td>${m.t}</td><td class="r">${m.lines.length}</td><td class="r">${m.lines.reduce((s,l)=>s+l[1],0)}</td><td>${esc(m.car)}</td><td>${m.st==='в пути'?tag('в пути','warn'):tag('принято','ok')}${m.diff?'<br><small style="color:var(--bad)">'+esc(m.diff)+'</small>':''}</td><td>${m.st==='в пути'?`<button class="bt s v" onclick="movAcc(${k})">Принять в Актобе</button>`:''}</td></tr>`))}</div>
 <div class="g2"><div class="box"><h3>Заявка филиала на перемещение</h3>${tbl(['Деталь','>Актобе','>Мин.','>Просят'],[18,19,28,0].map(i=>{const x=ITEMS[i];return `<tr><td>${esc(x.n)}</td><td class="r">${x.qk}</td><td class="r">${Math.ceil(x.mn/3)}</td><td class="r"><b>${Math.max(4,Math.ceil(x.mn/3)*2-x.qk)}</b></td></tr>`}))}
 <div class="btns"><button class="bt ${MREQ.sent?'g':'v'}" onclick="movReq()">${MREQ.sent?'Собирается в Астане ✓':'Отправить заявку в Астану'}</button></div></div>
 <div class="box"><h3>Как это устроено</h3><div class="rule"><b class="n">1</b><span>Филиал видит остатки Астаны и просит, что нужно. Минимумы для Актобе свои.</span></div><div class="rule"><b class="n">2</b><span>Астана собирает по ячейкам со сканом — отправить можно только то, что отсканировано.</span></div><div class="rule"><b class="n">3</b><span>Актобе принимает по скану. Не сошлось — акт расхождения, деньги не теряются.</span></div><div class="rule"><b class="n">4</b><span>В 1С уходит документ «Перемещение» между складами одной организации или реализация, если филиал — отдельное ТОО.</span></div></div></div>`};

SC.inv=()=>{const dz=zdone(),tot=zsku();
 return strip([['Оцифровано',fmt(dz)+' из '+fmt(tot),pct(dz,tot)+'% наименований'],['Зон закрыто',String(ZONES.filter(z=>z.done>=z.sku).length)+' из 6',''],['Расхождений найдено','37','на 214 000 ₸'],['Следующая зона','C','Двигатель и фильтры']])+
 hint('инвентаризация идёт по зонам, магазин не закрывается. Зона, которую считают, на 1–2 часа блокируется для отгрузки — заказы собираются из других. Пересчёт делается телефоном: скан ячейки → скан деталей → количество.')+
 `<div class="box">${tbl(['Зона','Что хранится','>Наименований','>Оцифровано','','Кто','Когда',''],ZONES.map((z,k)=>`<tr><td><b>${z.z}</b></td><td>${esc(z.n)}</td><td class="r">${fmt(z.sku)}</td><td class="r">${fmt(z.done)}</td><td style="min-width:120px">${bar(pct(z.done,z.sku),z.done>=z.sku?'g':'v')}</td><td>${esc(z.who)}</td><td>${z.wk}</td><td>${z.done<z.sku?`<button class="bt s o" onclick="zoneGo(${k})">+ партия</button>`:tag('готово','ok')}</td></tr>`))}</div>
 <div class="box"><h3>Последние расхождения</h3>${tbl(['Ячейка','Деталь','>Учёт','>Факт','Решение'],[`<tr><td>${adr('A-01-2-02')}</td><td>Сальник ступицы</td><td class="r">40</td><td class="r">38</td><td>${tag('списано, акт ИНВ-041','ok')}</td></tr>`,`<tr><td>${adr('B-05-3-01')}</td><td>Картридж осушителя</td><td class="r">15</td><td class="r">16</td><td>${tag('оприходован излишек','ok')}</td></tr>`,`<tr><td>${adr('A-04-1-02')}</td><td>Пневмоподушка передняя</td><td class="r">3</td><td class="r">2</td><td>${tag('ищут в зоне E','warn')}</td></tr>`])}</div>`};

SC.branch=()=>{const B=ITEMS.filter(x=>x.qk>0);const v=B.reduce((s,x)=>s+x.qk*x.c,0);
 return strip([['Склад Актобе',mln(v)+' ₸','по себестоимости, срез'],['Продажи ноябрь','21,4 млн','+18% к октябрю'],['В пути из Астаны','ПМ-118','72 шт'],['Ниже минимума',String(B.filter(x=>x.qk<Math.ceil(x.mn/3)).length),'позиций']])+
 `<div class="box"><h3>Остатки филиала <small>видны и в Астане</small></h3>${tbl(['Деталь','OEM','>Актобе','>Астана','Ячейка','>Цена'],B.map(x=>`<tr class="ck ${x.qk<Math.ceil(x.mn/3)?'bd':''}" onclick="openItem(${x.i})"><td>${esc(x.n)}</td><td class="mono">${esc(x.oem)}</td><td class="r"><b>${x.qk}</b></td><td class="r">${x.qa}</td><td><span class="addr">AK-${x.z}-01-${x.i%4+1}</span></td><td class="r">${tg(x.p)}</td></tr>`))}
 <div class="btns"><button class="bt v" onclick="go('move')">Заявка на перемещение</button><button class="bt o" onclick="go('pos')">Касса филиала</button></div></div>`};
