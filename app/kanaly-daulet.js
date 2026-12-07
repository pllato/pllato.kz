// Ракурс Медиа — демо: 240 YouTube-каналов в одном окне (Даулет). Компания, каналы, фильмы, люди и суммы вымышленные.
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const fmt=n=>new Intl.NumberFormat('ru-RU').format(Math.round(n));
const usd=n=>'$ '+fmt(n);
const pct=(a,b)=>b?Math.round(a/b*100):0;
const bar=(w,c)=>`<div class="bar ${c||''}"><i style="width:${Math.max(2,Math.min(100,w))}%"></i></div>`;
const said=(q,a,who)=>`<div class="said"><b>${who||'ДАУЛЕТ'}, ВСТРЕЧА 07.12</b><i>«${q}»</i>${a?`<div class="sa">${a}</div>`:''}</div>`;
const tbl=(h,rows)=>`<div class="tw"><table class="t"><thead><tr>${h.map(x=>`<th${x[0]==='>'?' class="r"':''}>${x.replace(/^>/,'')}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
const strip=a=>`<div class="strip">${a.map(x=>`<div class="${x[3]||''}"><small>${x[0]}</small><b>${x[1]}</b>${x[2]?`<i>${x[2]}</i>`:''}</div>`).join('')}</div>`;
const hint=t=>`<div class="hint"><b>Как это работает:</b> ${t}</div>`;
const tag=(t,c)=>`<span class="tg ${c||''}">${t}</span>`;

const SEC=[
 {k:'own',n:'Обзор',sub:[['dash','Пульт'],['chans','Все каналы'],['chan','Карточка канала']]},
 {k:'pub',n:'Контроль',sub:[['grid','Сетка публикаций'],['alerts','Заявки и страйки'],['tg','Telegram-бот']]},
 {k:'team',n:'Команда и деньги',sub:[['staff','Сотрудники и проценты'],['fin','Финансы и выплаты'],['chat','Чат команды']]},
 {k:'emp',n:'Телефон сотрудника',sub:[['my','Мои каналы'],['mypub','Отметить публикацию'],['myinc','Мой доход']]},
 {k:'sys',n:'Система',sub:[['collect','Сборщик данных'],['settings','Почты и правила'],['launch','Стоимость и запуск']]}
];
const SECOF={},SUBN={},ALL=[];SEC.forEach(s=>s.sub.forEach(x=>{SECOF[x[0]]=s.k;SUBN[x[0]]=x[1];ALL.push(x[0])}));
const ROLES={
 'Владелец':{av:'АР',n:'Арман',note:'всё: доход, каналы, страйки, сотрудники, выплаты',s:ALL.slice()},
 'Менеджер каналов':{av:'МК',n:'Максат',note:'сетка публикаций, заявки и страйки, бот, сборщик, чат',s:['alerts','grid','dash','chans','chan','tg','staff','chat','collect','settings']},
 'Сотрудник':{av:'АЙ',n:'Айдана, ведёт 35 каналов',note:'телефон: мои каналы, публикация, доход и процент',s:['my','mypub','myinc','chat']},
 'Финансы':{av:'БХ',n:'Гульнара, бухгалтер',note:'доход по каналам, проценты, выплаты',s:['fin','staff','dash','chans','chan','launch']}
};
let role='Владелец',cur='dash';
function allowed(k){return ROLES[role].s.indexOf(k)>=0}

/* ---------- генератор: детерминированный ---------- */
let SEED=20261207;function rnd(){SEED|=0;SEED=SEED+0x6D2B79F5|0;let t=Math.imul(SEED^SEED>>>15,1|SEED);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const pick=a=>a[Math.floor(rnd()*a.length)];

/* дни: 30 дней дохода (08.11–07.12), «сегодня» = 07.12 */
const D0=new Date(2026,10,8);const DAYS=[];for(let i=0;i<30;i++){const d=new Date(D0);d.setDate(D0.getDate()+i);DAYS.push(d)}
const dd=d=>String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0');
const WD=['вс','пн','вт','ср','чт','пт','сб'];
const TODAY=29; /* 07.12 — день не закрыт; 06.12 предварительно; 05.12 окончательно */

const MAILS=[
 {k:'A',addr:'rakurs.kino.a@gmail.com',n:50,note:'боевики, триллеры',st:'ok'},
 {k:'B',addr:'rakurs.kino.b@gmail.com',n:49,note:'драмы, мелодрамы, сериалы',st:'ok'},
 {k:'C',addr:'rakurs.kino.c@gmail.com',n:48,note:'индийское кино, комедии',st:'2fa'},
 {k:'D',addr:'rakurs.kids@gmail.com',n:47,note:'мультфильмы, семейное',st:'ok'},
 {k:'E',addr:'rakurs.sound@gmail.com',n:46,note:'музыка, сборники, классика кино',st:'ok'}
];
const STAFF=[
 {k:'ay',n:'Айдана',av:'АЙ',pc:12,ph:'+7 7•• ••• 14 20'},
 {k:'er',n:'Ерлан',av:'ЕР',pc:12,ph:'+7 7•• ••• 38 05'},
 {k:'md',n:'Мадина',av:'МД',pc:10,ph:'+7 7•• ••• 77 41'},
 {k:'tm',n:'Тимур',av:'ТМ',pc:10,ph:'+7 7•• ••• 02 93'},
 {k:'km',n:'Камила',av:'КМ',pc:12,ph:'+7 7•• ••• 51 16'},
 {k:'nr',n:'Нурлан',av:'НР',pc:10,ph:'+7 7•• ••• 63 70'},
 {k:'al',n:'Алина',av:'АЛ',pc:10,ph:'+7 7•• ••• 29 88'},
 {k:'sn',n:'Санжар',av:'СН',pc:8,ph:'+7 7•• ••• 90 12'}
];
const SK={};STAFF.forEach((s,i)=>SK[s.k]=i);
const GEN={
 A:[['Боевики',['Боевик','Удар','Погоня','Спецназ','Перестрелка','Экшн']],['Триллеры',['Триллер','Тёмный','Ночной','Напряжение','Загадка']]],
 B:[['Драмы',['Драма','Судьба','Жизнь','Истории','Сердце']],['Мелодрамы',['Мелодрама','Любовь','Нежность','Роман']],['Сериалы',['Сериалы','Восточные сериалы','Сезоны','Серия']]],
 C:[['Индийское кино',['Болливуд','Индийское кино','Махарани','Танец']],['Комедии',['Комедия','Смех','Весёлое кино','Улыбка']]],
 D:[['Мультфильмы',['Мульт','Мультики','Сказки','Детский экран','Мультмир']],['Семейное',['Семейное кино','Вечер с семьёй','Добрые фильмы']]],
 E:[['Музыка',['Хиты','Музыка','Радио','Мелодии','Плейлист']],['Классика кино',['Классика','Ретро-кино','Золотой фонд']]]
};
const TAIL=['HD','24','ТВ','Онлайн','Плюс','Премьер','Full','Kino','Zal','Best','Экран','Мир','Клуб','Time','Gold','Max'];
const FILMS=['Последний рейс','Тень над степью','Код доступа','Дорога домой','Сердце Анкары','Северный перевал','Ночной патруль','Чужой берег','Время чести','Бег по кругу','Белый мираж','Кровь и мёд','Песня ветра','Девять жизней','Тихий город','Граница','Ловушка','Свидетель','Огни Мумбаи','Маленький принц пустыни','Медвежонок Ақ','Звёздный кот','Пять дней в июле','Старый мост','Последний танец','Тайна маяка','Верный друг','Шёпот гор','Улица надежды','Дочь капитана'];
const TRACKS=[['Night Drive','L. Moreno','Sonora Rights'],['Silent River','Avalon Strings','Atlas Music Group'],['Golden Hour','K. Nair','Saregam Digital'],['Run Away','Mira Vox','Northline Publishing'],['Old Waltz','Studio Orchestra','Vela Library'],['Desert Wind','Aru Beats','Atlas Music Group']];

const CH=[];let cid=0;
MAILS.forEach(m=>{const g=GEN[m.k];for(let i=0;i<m.n;i++){const gg=g[i%g.length];let nm=pick(gg[1])+' '+pick(TAIL);while(CH.some(c=>c.n===nm))nm=pick(gg[1])+' '+pick(TAIL)+' '+(2+Math.floor(rnd()*8));
 const big=rnd();const base=+(0.6+Math.pow(big,3.2)*50).toFixed(2);
 CH.push({i:cid,id:'CH-'+String(cid+1).padStart(3,'0'),n:nm,g:gg[0],m:m.k,own:STAFF[(cid*5+Math.floor(cid/7))%8].k,subs:Math.round(4+Math.pow(big,2.4)*880)*1000,base,rev:[],pub:[],st:'монетизирован',claims:0,strikes:0,cat:m.k==='E'?'Музыка':m.k==='D'?'Мультфильмы':'Фильмы'});cid++}});
CH.forEach(c=>{
 const lazy=c.own==='sn'||c.own==='nr';const pp=c.cat==='Фильмы'?(lazy?0.8:0.93):c.cat==='Мультфильмы'?0.86:0.78;
 for(let d=0;d<30;d++){const wd=DAYS[d].getDay();const wk=(wd===0||wd===6)?1.14:1;let v=c.base*(0.78+rnd()*0.44)*wk*(1+d*0.004);c.rev.push(+v.toFixed(2))}
 for(let d=16;d<30;d++){let y=rnd()<pp;let who=y?(rnd()<0.92?c.own:pick(STAFF).k):'';if(d===TODAY)y=y&&rnd()<0.62,who=y?who:'';c.pub[d]=who}
});
/* сюжетные каналы: страйк, ограничение, пропуски, падение */
const S_STRIKE=7,S_CLAIM1=58,S_CLAIM2=113,S_CLAIM3=203,S_NOPUB=171,S_DROP=31,S_CLAIM4=140;
CH[S_STRIKE].strikes=1;CH[S_STRIKE].st='страйк 1 из 3';CH[S_STRIKE].base=Math.max(CH[S_STRIKE].base,38);
[S_CLAIM1,S_CLAIM2,S_CLAIM3,S_CLAIM4].forEach(k=>{CH[k].claims=1+(k%2);CH[k].st='заявка Content ID'});
CH[S_NOPUB].own='sn';for(let d=26;d<30;d++)CH[S_NOPUB].pub[d]='';
CH[S_DROP].base=Math.max(CH[S_DROP].base,52);for(let d=0;d<30;d++)CH[S_DROP].rev[d]=+(CH[S_DROP].base*(0.9+rnd()*0.2)).toFixed(2);CH[S_DROP].rev[28]=+(CH[S_DROP].rev[28]*0.52).toFixed(2);CH[S_DROP].rev[29]=+(CH[S_DROP].rev[29]*0.5).toFixed(2);
CH[S_STRIKE].rev[29]=+(CH[S_STRIKE].rev[29]*0.7).toFixed(2);
[12,88,201].forEach(k=>{CH[k].st='монетизация ограничена'});CH[96].st='монетизация отключена';CH[96].rev=CH[96].rev.map((v,d)=>d>20?0:v);

const sumDay=(list,d)=>list.reduce((s,c)=>s+(c.rev[d]||0),0);
const sumRange=(c,a,b)=>{let s=0;for(let d=a;d<=b;d++)s+=c.rev[d]||0;return s};
const tot=(list,a,b)=>list.reduce((s,c)=>s+sumRange(c,a,b),0);
const pubCount=(c,a,b)=>{let n=0;for(let d=a;d<=b;d++)if(c.pub[d])n++;return n};
const missStreak=c=>{let n=0;for(let d=TODAY-1;d>=16;d--){if(c.pub[d])break;n++}return n};
function mailCh(k){return CH.filter(c=>c.m===k)}
function staffCh(k){return CH.filter(c=>c.own===k)}

/* ---------- алерты: источник, время, тип ---------- */
let ALERTS=[
 {id:1,t:'strike',c:S_STRIKE,tm:'07.12 · 12:41',src:'письмо YouTube на почту A + обход Студии 12:50',h:'Страйк за нарушение авторских прав',d:'Видео «Северный перевал (2019) полный фильм» удалено по жалобе правообладателя Vela Films. Страйк 1 из 3, истекает через 90 дней. Пока страйк активен — новые прямые эфиры недоступны.',who:'',st:'новый'},
 {id:2,t:'claim',c:S_CLAIM1,tm:'07.12 · 11:58',src:'обход Студии 12:00',h:'Content ID: найден трек «Night Drive» — L. Moreno',d:'Ролик «Ночной патруль» · 00:41:12–00:43:30. Правообладатель Sonora Rights. Доход передан правообладателю. Варианты: вырезать фрагмент в редакторе Студии, заменить трек, оспорить.',who:'er',st:'в работе'},
 {id:3,t:'claim',c:S_CLAIM2,tm:'07.12 · 10:20',src:'письмо YouTube на почту C',h:'Content ID: найден трек «Golden Hour» — K. Nair',d:'Ролик «Огни Мумбаи» · 01:12:05–01:15:40. Правообладатель Saregam Digital. Видео заблокировано в 3 странах.',who:'',st:'новый'},
 {id:4,t:'nopub',c:S_NOPUB,tm:'07.12 · 09:00',src:'правило: нет публикации 3 дня',h:'Канал без публикаций 3 дня',d:'Последний ролик — 03.12. Норма канала — 1 фильм в день. Ответственный — Санжар.',who:'sn',st:'новый'},
 {id:5,t:'drop',c:S_DROP,tm:'07.12 · 08:30',src:'YouTube Analytics API · ежедневная выгрузка',h:'Доход упал на 48% к среднему за 7 дней',d:'05.12 и 06.12 — около половины обычного дохода. Возможные причины: ограничение монетизации ролика-лидера, падение рекомендаций. Проверить вкладку «Монетизация» в Студии.',who:'',st:'новый'},
 {id:6,t:'login',c:-1,tm:'07.12 · 07:10',src:'агент обхода Студии',h:'Почта C: нужен вход с подтверждением',d:'Google попросил подтвердить вход на телефоне владельца почты. Пока не подтверждено — 48 каналов почты C агент не обходит; письма-уведомления и данные API продолжают приходить.',who:'',st:'новый'},
 {id:7,t:'claim',c:S_CLAIM3,tm:'06.12 · 22:14',src:'письмо YouTube на почту E',h:'Content ID: найден трек «Old Waltz» — Studio Orchestra',d:'Сборник «Ретро-вальсы, часть 3». Правообладатель Vela Library. Монетизация ролика ограничена.',who:'al',st:'решён',res:'Трек заменён на свободный, заявка снята 07.12 · 10:05'},
 {id:8,t:'claim',c:S_CLAIM4,tm:'06.12 · 18:03',src:'обход Студии 18:10',h:'Content ID: найден трек «Silent River» — Avalon Strings',d:'Мультфильм «Звёздный кот», финальные титры. Правообладатель Atlas Music Group.',who:'km',st:'решён',res:'Фрагмент вырезан в редакторе Студии 06.12 · 21:40'}
];
const AT={strike:['Страйк','bad'],claim:['Заявка Content ID','warn'],nopub:['Нет публикаций','s'],drop:['Падение дохода',''],login:['Сбор данных','']};
let ALF='все';

/* ---------- чат ---------- */
let CHATS={
 'общий':[['Максат','09:02','Доброе утро! По сетке: вчера 229 каналов из 240 с публикацией. Санжар, у тебя 4 канала пустые — посмотри до обеда.'],['Санжар','09:15','Принял, сегодня догружу.'],['Ракурс-бот','11:58','Content ID: «Ночной патруль» на канале '+CH[S_CLAIM1].n+' — трек Night Drive. Назначено: Ерлан.',1],['Ерлан','12:20','Вырезаю фрагмент, через час отпишусь.']],
 'страйки':[['Ракурс-бот','12:41','СТРАЙК: '+CH[S_STRIKE].n+' — «Северный перевал» удалён по жалобе Vela Films. Страйк 1 из 3.',1],['Арман','12:47','Максат, кто заливал? Проверьте права на этот фильм по договору с поставщиком.']],
 'Айдана':[['Айдана','10:31','Мадина попросила поменять мне канал «Мелодрама Gold» на «Сердце Клуб» — можно?'],['Максат','10:40','Можно, переназначу в системе — процент пересчитается с завтрашнего дня.']],
 'Санжар':[['Максат','09:16','Санжар, по '+CH[S_NOPUB].n+' 3 дня тишина. Что случилось?']]
};
let CHAT='общий';

/* ---------- состояния ---------- */
let SELC=S_STRIKE,CHF={m:'все',o:'все',s:'все',q:''},GRF={m:'все',o:'все',miss:0},PAID={},RUN={n:0,on:0},MYP={done:{},f:''},RULES={nopub:3,drop:40,every:10,claimTg:1,strikeTg:1,nopubTg:1,dropTg:0,dayRep:1};

/* ================= ГРАФИК ================= */
function chart(vals,opt){opt=opt||{};const W=760,H=opt.h||190,P=34,n=vals.length,mx=Math.max(...vals)*1.12||1;
 const bw=(W-P-8)/n;let s=`<svg class="chart" viewBox="0 0 ${W} ${H+22}" role="img" aria-label="${esc(opt.label||'график')}">`;
 for(let k=0;k<=3;k++){const y=8+(H-8)*k/3;s+=`<line x1="${P}" x2="${W}" y1="${y}" y2="${y}" stroke="#e6e4df"/><text x="${P-4}" y="${y+3}" text-anchor="end">${fmt(mx*(1-k/3))}</text>`}
 vals.forEach((v,i)=>{const h=(H-8)*v/mx,x=P+i*bw+1;const last=i>=n-2;const col=opt.mark&&opt.mark.indexOf(i)>=0?'#e2492f':last?'#9fc6c2':'#1d6a66';
  s+=`<rect x="${x.toFixed(1)}" y="${(H-h).toFixed(1)}" width="${(bw-2).toFixed(1)}" height="${h.toFixed(1)}" fill="${col}"><title>${dd(DAYS[i])}: ${usd(v)}</title></rect>`;
  if((n-1-i)%3===0)s+=`<text x="${(x+bw/2).toFixed(1)}" y="${H+14}" text-anchor="middle">${dd(DAYS[i])}</text>`});
 return s+'</svg>'}

/* ================= ЭКРАНЫ ================= */
const SC={};
SC.dash=()=>{const y=TODAY-1,y2=TODAY-2;const dy=sumDay(CH,y),dy2=sumDay(CH,y2),d7=tot(CH,y-6,y),d30=tot(CH,0,y);
 const open=ALERTS.filter(a=>a.st!=='решён');const pubY=CH.filter(c=>c.pub[y]).length,pubT=CH.filter(c=>c.pub[TODAY]).length;
 const rank=CH.map(c=>({c,v:sumRange(c,y-6,y)})).sort((a,b)=>b.v-a.v);
 const days=[];for(let d=0;d<TODAY;d++)days.push(sumDay(CH,d));
 return said('Двести каналов одному человеку проверять каждый день физически невозможно. Нужен дэшборд: все каналы в одном месте, и за сутки видно, сколько заработали и какие были проблемы.')+
 strip([['Доход 06.12',usd(dy),'предварительно · YouTube уточняет до 2 суток'],['Доход 05.12',usd(dy2),'окончательно'],['7 дней',usd(d7),'29.11–06.12'],['30 дней',usd(d30),'≈ '+fmt(d30*505/1e6)+' млн ₸ по курсу 505'],['Открытых сигналов',open.length,open.filter(a=>a.t==='strike').length+' страйк · '+open.filter(a=>a.t==='claim').length+' заявки','rd']])+
 `<div class="g31"><div class="box"><h3>Доход всех 240 каналов по дням <small>USD · бледные столбики — данные ещё уточняются</small></h3>${chart(days,{label:'доход по дням'})}</div>
 <div class="box"><h3>Публикации <small>норма — 1 ролик в день</small></h3><div class="kv"><span>Вчера, 06.12</span><b class="mono">${pubY} из 240</b></div>${bar(pubY/2.4)}<div class="kv" style="margin-top:8px"><span>Сегодня до 15:00</span><b class="mono">${pubT} из 240</b></div>${bar(pubT/2.4,'r')}
 <div class="kv" style="margin-top:8px"><span>Каналов без публикации 3+ дня</span><b class="mono">${CH.filter(c=>missStreak(c)>=3).length}</b></div><div class="btns"><button class="bt s" onclick="go('grid')">Открыть сетку</button></div></div></div>
 <div class="g2"><div class="box"><h3>Последние сигналы <small>из писем YouTube и обхода Студии</small></h3>${open.slice(0,4).map(alRow).join('')}<div class="btns"><button class="bt s r" onclick="go('alerts')">Все заявки и страйки</button></div></div>
 <div class="box"><h3>Топ и антитоп за 7 дней</h3>${tbl(['Канал','Почта','>7 дней','>к прошлым 7'],rank.slice(0,5).concat(rank.slice(-3)).map((r,j)=>{const prev=sumRange(r.c,y-13,y-7);const ch=prev?Math.round((r.v/prev-1)*100):0;return `<tr class="ck${j>=5?' hl':''}" onclick="openCh(${r.c.i})"><td>${esc(r.c.n)}<br><small class="mono">${r.c.g}</small></td><td>${r.c.m}</td><td class="r">${usd(r.v)}</td><td class="r">${ch>0?'+':''}${ch}%</td></tr>`}))}</div></div>
 <div class="box"><h3>По почтам <small>5 главных Google-аккаунтов · бренд-каналы внутри</small></h3>${tbl(['Почта','Каналы','Тематика','>Доход 7 дн','>Публикаций вчера','Сбор'],MAILS.map(m=>{const L=mailCh(m.k);return `<tr><td class="mono">${m.k} · ${esc(m.addr)}</td><td>${L.length}</td><td>${m.note}</td><td class="r">${usd(tot(L,y-6,y))}</td><td class="r">${L.filter(c=>c.pub[y]).length} / ${L.length}</td><td>${m.st==='ok'?tag('работает','ok'):tag('нужен вход','bad')}</td></tr>`}))}</div>`};

function alRow(a){const c=a.c>=0?CH[a.c]:null;return `<div class="al ${a.t} ${a.st==='решён'?'done':''}"><div class="st"></div><div class="bd"><b>${esc(a.h)}</b><small>${c?esc(c.n)+' · почта '+c.m:'Почта C · 48 каналов'} · ${a.tm}</small></div><div class="ac">${tag(AT[a.t][0],AT[a.t][1])}${tag(a.st,a.st==='решён'?'ok':a.st==='в работе'?'s':'bad')}</div></div>`}

SC.chans=()=>{let L=CH.slice();if(CHF.m!=='все')L=L.filter(c=>c.m===CHF.m);if(CHF.o!=='все')L=L.filter(c=>c.own===CHF.o);if(CHF.s==='проблемы')L=L.filter(c=>c.st!=='монетизирован'||missStreak(c)>=3);if(CHF.q)L=L.filter(c=>c.n.toLowerCase().indexOf(CHF.q.toLowerCase())>=0);
 const y=TODAY-1;L.sort((a,b)=>sumRange(b,y-6,y)-sumRange(a,y-6,y));
 return hint('каналы всех пяти почт в одной таблице. Фильтр по почте, сотруднику и проблемам; клик по строке — карточка канала. Сортировка — по доходу за 7 дней.')+
 `<div class="box"><div class="fbt"><b style="align-self:center;font-size:12px;margin-right:4px">Почта</b>${['все'].concat(MAILS.map(m=>m.k)).map(k=>`<button class="${CHF.m===k?'on':''}" onclick="CHF.m='${k}';build()">${k}</button>`).join('')}</div>
 <div class="fbt"><b style="align-self:center;font-size:12px;margin-right:4px">Сотрудник</b>${[['все','все']].concat(STAFF.map(s=>[s.k,s.n])).map(s=>`<button class="${CHF.o===s[0]?'on':''}" onclick="CHF.o='${s[0]}';build()">${s[1]}</button>`).join('')}</div>
 <div class="fbt"><button class="${CHF.s==='все'?'on':''}" onclick="CHF.s='все';build()">Все статусы</button><button class="${CHF.s==='проблемы'?'on':''}" onclick="CHF.s='проблемы';build()">Только проблемные</button><input class="inp" style="max-width:260px" placeholder="Поиск по названию" value="${esc(CHF.q)}" onchange="CHF.q=this.value;build()"></div>
 <p class="note" style="margin:0 0 8px">Показано ${L.length} из 240 · доход за 7 дней по показанным: <b class="mono">${usd(tot(L,y-6,y))}</b></p>
 ${tbl(['Канал','Почта','Жанр','Ответственный','>Подписчики','>Доход 06.12','>7 дней','Публикации 7 дн','Монетизация'],L.slice(0,40).map(c=>{const ms=missStreak(c);return `<tr class="ck ${c.st.indexOf('страйк')>=0||c.st.indexOf('отключ')>=0?'bd':ms>=3?'hl':''}" onclick="openCh(${c.i})"><td><b>${esc(c.n)}</b><br><small class="mono">${c.id}</small></td><td>${c.m}</td><td>${c.g}</td><td>${STAFF[SK[c.own]].n}</td><td class="r">${fmt(c.subs/1000)} тыс</td><td class="r">${usd(c.rev[y])}</td><td class="r">${usd(sumRange(c,y-6,y))}</td><td>${pubCount(c,y-6,y)} / 7 ${ms>=3?tag(ms+' дн без','bad'):''}</td><td>${c.st==='монетизирован'?tag('монетизирован','ok'):tag(c.st,c.st.indexOf('огранич')>=0||c.st.indexOf('Content')>=0?'warn':'bad')}</td></tr>`}))}
 ${L.length>40?`<p class="note">И ещё ${L.length-40} каналов — в системе таблица листается и выгружается в Excel.</p>`:''}</div>`};

SC.chan=()=>{const c=CH[SELC],y=TODAY-1;const al=ALERTS.filter(a=>a.c===c.i);const vids=[];for(let d=TODAY;d>=16&&vids.length<8;d--)if(c.pub[d])vids.push([d,FILMS[(c.i*3+d)%FILMS.length],c.pub[d]]);
 return `<div class="fbt">${[S_STRIKE,S_CLAIM1,S_NOPUB,S_DROP,0].map(k=>`<button class="${SELC===k?'on':''}" onclick="SELC=${k};build()">${esc(CH[k].n)}</button>`).join('')}</div>`+
 strip([['Канал',esc(c.n),c.id+' · почта '+c.m+' · '+c.g],['Подписчики',fmt(c.subs/1000)+' тыс',''],['Доход 30 дней',usd(sumRange(c,0,y)),'06.12: '+usd(c.rev[y])],['Ответственный',STAFF[SK[c.own]].n,STAFF[SK[c.own]].pc+'% от дохода канала'],['Монетизация',esc(c.st),c.strikes?'страйков: '+c.strikes:'',c.st==='монетизирован'?'gd':'rd']])+
 `<div class="g31"><div class="box"><h3>Доход по дням <small>USD</small></h3>${chart(c.rev.slice(0,TODAY),{h:150,label:'доход канала'})}</div>
 <div class="box"><h3>Сигналы по каналу</h3>${al.length?al.map(alRow).join(''):'<p class="note">Заявок и страйков нет. Последний обход Студии — 14:50, без замечаний.</p>'}<div class="btns"><button class="bt s" onclick="reassign(${c.i})">Сменить ответственного</button><button class="bt s o" onclick="act('studio')">Открыть в YouTube Студии</button></div></div></div>
 <div class="box"><h3>Последние публикации <small>кто загрузил — из отметки сотрудника и данных API</small></h3>${tbl(['Дата','Ролик','Опубликовал','Статус'],vids.map(v=>`<tr><td class="mono">${dd(DAYS[v[0]])} ${WD[DAYS[v[0]].getDay()]}</td><td>${esc(v[1])}${c.cat==='Фильмы'?' (полный фильм)':''}</td><td>${STAFF[SK[v[2]]].n}</td><td>${c.i===S_STRIKE&&v[0]===TODAY-3?tag('удалён · страйк','bad'):c.claims&&v[0]===TODAY-1?tag('заявка Content ID','warn'):tag('опубликован','ok')}</td></tr>`))}</div>`};

SC.grid=()=>{let L=CH.slice();if(GRF.m!=='все')L=L.filter(c=>c.m===GRF.m);if(GRF.o!=='все')L=L.filter(c=>c.own===GRF.o);if(GRF.miss)L=L.filter(c=>missStreak(c)>=2);
 L.sort((a,b)=>missStreak(b)-missStreak(a));const show=L.slice(0,32);const ds=[];for(let d=16;d<=TODAY;d++)ds.push(d);
 return said('Мы не знаем, на каких каналах публикуются фильмы и опубликовал ли вообще этот сотрудник.','Здесь каждая клетка — канал и день: кто опубликовал, где пропуск. Пустые клетки подряд всплывают наверх.')+
 `<div class="box"><div class="fbt"><b style="align-self:center;font-size:12px;margin-right:4px">Почта</b>${['все'].concat(MAILS.map(m=>m.k)).map(k=>`<button class="${GRF.m===k?'on':''}" onclick="GRF.m='${k}';build()">${k}</button>`).join('')}<b style="align-self:center;font-size:12px;margin:0 4px 0 10px">Сотрудник</b>${[['все','все']].concat(STAFF.map(s=>[s.k,s.n])).map(s=>`<button class="${GRF.o===s[0]?'on':''}" onclick="GRF.o='${s[0]}';build()">${s[1]}</button>`).join('')}<button class="${GRF.miss?'on':''}" onclick="GRF.miss=GRF.miss?0:1;build()">Только с пропусками 2+ дня</button></div>
 <p class="note" style="margin:0 0 8px">Каналов в выборке: ${L.length}. Показаны первые ${show.length}, сначала — с самыми длинными пропусками.</p>
 <div class="tw"><table class="pg"><thead><tr><th class="cn">Канал</th>${ds.map(d=>`<th>${dd(DAYS[d])}<br>${WD[DAYS[d].getDay()]}</th>`).join('')}<th>14 дн</th></tr></thead><tbody>
 ${show.map(c=>`<tr class="${missStreak(c)>=3?'miss':''}"><td class="cn" onclick="openCh(${c.i})" title="${esc(c.n)}">${esc(c.n)} <small class="mono">${c.m}</small></td>${ds.map(d=>c.pub[d]?`<td class="c y" title="${dd(DAYS[d])}: ${STAFF[SK[c.pub[d]]].n}">${STAFF[SK[c.pub[d]]].av}</td>`:d===TODAY?'<td class="c f" title="ещё не опубликовано сегодня">·</td>':`<td class="c n" title="${dd(DAYS[d])}: нет публикации">—</td>`).join('')}<td class="mono" style="padding-left:8px">${pubCount(c,16,TODAY)}</td></tr>`).join('')}
 </tbody></table></div>
 <div class="lgd"><span><i style="background:var(--sea)"></i>опубликовано (инициалы сотрудника)</span><span><i style="background:var(--badl);border:1px solid var(--bad)"></i>пропуск</span><span><i style="border:2px dashed var(--line2)"></i>сегодня ещё нет</span></div>
 <div class="btns"><button class="bt s r" onclick="remindMiss()">Напомнить всем, у кого сегодня пусто</button><button class="bt s o" onclick="act('xls')">Выгрузить в Excel</button></div></div>
 <div class="box"><h3>Пропуски по сотрудникам <small>последние 7 дней</small></h3>${tbl(['Сотрудник','Каналов','>План публикаций','>Факт','>Выполнение'],STAFF.map(s=>{const L2=staffCh(s.k);const plan=L2.length*7;const f=L2.reduce((n,c)=>n+pubCount(c,TODAY-7,TODAY-1),0);const p=pct(f,plan);return `<tr class="${p<75?'bd':''}"><td>${s.n}</td><td>${L2.length}</td><td class="r">${plan}</td><td class="r">${f}</td><td class="r">${p}%</td></tr>`}))}</div>`};

SC.alerts=()=>{const L=ALERTS.filter(a=>ALF==='все'||(ALF==='открытые'?a.st!=='решён':a.t===ALF));
 return said('Если пришёл трек или страйк — сразу должны получать уведомление в приложении, чтобы это сразу видели.','','ДЕНИС')+
 hint('сигнал появляется из трёх источников: письмо YouTube на одну из пяти главных почт, обход Студии агентом (каждые 10 минут), ежедневная выгрузка YouTube API. Одновременно уходит сообщение в Telegram-бот ответственному и менеджеру.')+
 `<div class="fbt">${[['все','Все'],['открытые','Открытые'],['strike','Страйки'],['claim','Заявки Content ID'],['nopub','Нет публикаций'],['drop','Падение дохода'],['login','Сбор данных']].map(f=>`<button class="${ALF===f[0]?'on':''}" onclick="ALF='${f[0]}';build()">${f[1]}</button>`).join('')}</div>`+
 L.map(a=>{const c=a.c>=0?CH[a.c]:null;return `<div class="al ${a.t} ${a.st==='решён'?'done':''}"><div class="st"></div><div class="bd">${tag(AT[a.t][0],AT[a.t][1])} <b style="display:inline">${esc(a.h)}</b><small>${c?`<a style="color:var(--sea);cursor:pointer" onclick="openCh(${c.i})">${esc(c.n)}</a> · почта ${c.m} · ${c.g}`:'Почта C · 48 каналов'}</small><p style="margin:6px 0;font-size:13px">${esc(a.d)}</p><span class="src">${a.tm} · источник: ${esc(a.src)}</span>${a.res?`<p style="margin-top:4px;color:var(--ok);font-size:13px">✓ ${esc(a.res)}</p>`:''}</div>
 <div class="ac">${tag(a.st,a.st==='решён'?'ok':a.st==='в работе'?'s':'bad')}<small>${a.who?'Ответственный: '+STAFF[SK[a.who]].n:'Не назначен'}</small>${a.st!=='решён'?`<button class="bt s" onclick="alAssign(${a.id})">${a.who?'Переназначить':'Назначить'}</button>${a.t==='claim'?`<button class="bt s sea" onclick="alSolve(${a.id},'cut')">Трек вырезан — готово</button><button class="bt s o" onclick="alSolve(${a.id},'dispute')">Оспорено</button>`:a.t==='strike'?`<button class="bt s o" onclick="alSolve(${a.id},'strike')">Права подтверждены, подано опровержение</button>`:a.t==='login'?`<button class="bt s o" onclick="alSolve(${a.id},'login')">Вход подтверждён</button>`:`<button class="bt s o" onclick="alSolve(${a.id},'ok')">Разобрались</button>`}`:''}</div></div>`}).join('')};

SC.tg=()=>{const a=ALERTS[0],b=ALERTS[1];return said('Самый дешёвый вариант, который сейчас делают, — через Телеграм-боты.','Бот — второй канал уведомлений. Основное — в самой системе, бот дублирует то, что важно сразу.')+
 `<div class="g2"><div><div class="tgh"><i>Р</i><div><b>Ракурс · сигналы</b><br><small style="color:#aeb4bc">бот · 3 получателя</small></div></div><div class="tgc">
 <div class="tgm" style="border-left:4px solid var(--bad)"><b>СТРАЙК · почта A</b>${esc(CH[a.c].n)}<br>«Северный перевал (2019)» удалён по жалобе Vela Films. Страйк 1 из 3.<div class="kb"><span>Открыть</span><span>Назначить</span></div><small>12:51</small></div>
 <div class="tgm" style="border-left:4px solid #cf8a19"><b>Content ID · почта B</b>${esc(CH[b.c].n)}<br>«Ночной патруль»: трек Night Drive (00:41–00:43). Доход у правообладателя.<div class="kb"><span>Открыть</span><span>Вырезано</span></div><small>12:00</small></div>
 <div class="tgm"><b>Итоги дня · 06.12</b>Доход: ${usd(sumDay(CH,TODAY-1))} (предв.)<br>Публикации: ${CH.filter(c=>c.pub[TODAY-1]).length} из 240<br>Открытых сигналов: ${ALERTS.filter(x=>x.st!=='решён').length}<small>09:00</small></div>
 <div class="tgm" style="border-left:4px solid var(--sea)"><b>Нет публикаций 3 дня</b>${esc(CH[S_NOPUB].n)} · Санжар<small>09:00</small></div></div></div>
 <div class="box"><h3>Кому и что приходит</h3>${tbl(['Сигнал','Владелец','Менеджер','Ответственный'],[['Страйк',1,1,1],['Заявка Content ID',0,1,1],['Нет публикаций N дней',0,1,1],['Падение дохода',1,1,0],['Сбор данных: нужен вход',0,1,0],['Итоги дня в 09:00',1,1,0]].map(r=>`<tr><td>${r[0]}</td>${[1,2,3].map(j=>`<td>${r[j]?tag('да','ok'):'—'}</td>`).join('')}</tr>`))}
 <p class="note">Сотрудник получает сигналы только по своим каналам. Кнопки в сообщении открывают сигнал в системе. Бот бесплатный; если нужен WhatsApp вместо Telegram — подключается через провайдера, это платно.</p>
 <div class="btns"><button class="bt s r" onclick="act('tgtest')">Отправить тестовое сообщение</button></div></div></div>`};

/* ---------- команда и деньги ---------- */
const MON=[0,22]; /* ноябрь в данных: 08.11–30.11 */
function staffRow(s){const L=staffCh(s.k),y=TODAY-1;const r30=tot(L,0,y);const m=tot(L,MON[0],MON[1]);return {s,L,r30,m,pay:m*s.pc/100,pub7:L.reduce((n,c)=>n+pubCount(c,TODAY-7,TODAY-1),0)}}
SC.staff=()=>{const R=STAFF.map(staffRow);return said('Сотрудники получают процент. Хорошо бы, чтобы он сразу видел, сколько его каналы заработали и какой процент он получает.')+
 hint('каналы закреплены за сотрудником; его доход = доход его каналов × его процент. Переназначили канал — процент считается новому сотруднику со следующего дня. Сотрудник видит только своё.')+
 `<div class="box">${tbl(['Сотрудник','Каналов','>Публикаций за 7 дн','>Доход каналов 30 дн','>%','>Начислено за ноябрь*',''],R.map(r=>`<tr class="ck" onclick="staffM('${r.s.k}')"><td><b>${r.s.n}</b><br><small class="mono">${r.s.ph}</small></td><td>${r.L.length}</td><td class="r">${r.pub7} / ${r.L.length*7}</td><td class="r">${usd(r.r30)}</td><td class="r">${r.s.pc}%</td><td class="r">${usd(r.pay)}</td><td><button class="bt s o" onclick="event.stopPropagation();staffM('${r.s.k}')">Каналы</button></td></tr>`).concat([`<tr><td><b>Итого</b></td><td>240</td><td></td><td class="r"><b>${usd(R.reduce((a,r)=>a+r.r30,0))}</b></td><td></td><td class="r"><b>${usd(R.reduce((a,r)=>a+r.pay,0))}</b></td><td></td></tr>`]))}
 <p class="note">* В демо ноябрь неполный (данные с 08.11). Процент и правило расчёта — настраиваются: от дохода канала, от чистого после заявок, фикс + процент.</p></div>`};
SC.fin=()=>{const R=STAFF.map(staffRow);const gross=tot(CH,MON[0],MON[1]);const payroll=R.reduce((a,r)=>a+r.pay,0);const net=gross-payroll;
 return strip([['Доход каналов, ноябрь*',usd(gross),'08.11–30.11 · YouTube API'],['Проценты сотрудников',usd(payroll),Math.round(payroll/gross*100)+'% от дохода'],['Чистый доход',usd(net),'до прочих расходов','gd'],['Выплачено',Object.keys(PAID).length+' из '+STAFF.length,'сотрудникам за ноябрь']])+
 `<div class="g2"><div class="box"><h3>По почтам <small>ноябрь*</small></h3>${tbl(['Почта','Каналов','>Доход','>Доля'],MAILS.map(m=>{const v=tot(mailCh(m.k),MON[0],MON[1]);return `<tr><td>${m.k} · ${m.note}</td><td>${m.n}</td><td class="r">${usd(v)}</td><td class="r">${pct(v,gross)}%</td></tr>`}))}</div>
 <div class="box"><h3>По категориям</h3>${tbl(['Категория','Каналов','>Доход','>На канал'],['Фильмы','Мультфильмы','Музыка'].map(k=>{const L=CH.filter(c=>c.cat===k);const v=tot(L,MON[0],MON[1]);return `<tr><td>${k}</td><td>${L.length}</td><td class="r">${usd(v)}</td><td class="r">${usd(v/L.length)}</td></tr>`}))}<p class="note">Доход YouTube приходит в долларах. Пересчёт в тенге — по курсу на дату выплаты, курс вводится вручную или берётся с сайта Нацбанка.</p></div></div>
 <div class="box"><h3>Выплаты сотрудникам за ноябрь</h3>${tbl(['Сотрудник','>Доход каналов','>%','>К выплате','>≈ ₸ по 505','Статус',''],R.map(r=>`<tr><td>${r.s.n}</td><td class="r">${usd(r.m)}</td><td class="r">${r.s.pc}%</td><td class="r">${usd(r.pay)}</td><td class="r">${fmt(r.pay*505)} ₸</td><td>${PAID[r.s.k]?tag('выплачено '+PAID[r.s.k],'ok'):tag('начислено','warn')}</td><td>${PAID[r.s.k]?'':`<button class="bt s" onclick="payOne('${r.s.k}')">Отметить выплату</button>`}</td></tr>`))}
 <div class="btns"><button class="bt s r" onclick="payAll()">Выплатить всем</button><button class="bt s o" onclick="act('xls')">Ведомость в Excel</button></div></div>`};
SC.chat=()=>{const L=CHATS[CHAT];return said('Можно в это приложение сделать отдельный чат с сотрудниками? Сейчас общаемся через WhatsApp, отчёты тоже туда.')+
 `<div class="chat"><div class="chl">${Object.keys(CHATS).map(k=>`<a class="${k===CHAT?'on':''}" onclick="CHAT='${k}';build()"># ${k}<small>${CHATS[k].length} сообщ. · ${esc(CHATS[k][CHATS[k].length-1][1])}</small></a>`).join('')}</div>
 <div class="chm"><div class="msgs">${L.map(m=>`<div class="msg ${m[3]?'sys':''} ${m[0]===ROLES[role].n.split(',')[0]?'me':''}"><b>${esc(m[0])}</b><small>${m[1]}</small><p>${esc(m[2])}</p></div>`).join('')}</div>
 <div class="chi"><input class="inp" id="chin" placeholder="Сообщение в #${esc(CHAT)}" onkeydown="if(event.key==='Enter')chatSend()"><button class="bt" onclick="chatSend()">Отправить</button></div></div></div>
 <p class="note">Бот пишет в каналы #общий и #страйки сам. Сообщения хранятся в системе, на вашем сервере — история не теряется при смене телефона.</p>`};

/* ---------- телефон сотрудника (Айдана) ---------- */
const ME='ay';
function phone(tab,body){return `<div class="phone"><div class="pbar"><span>15:02</span><span>Ракурс · Айдана</span><span>4G</span></div><div class="pbody">${body}</div><div class="ptabs"><a class="${tab==='my'?'on':''}" onclick="go('my')">Каналы</a><a class="${tab==='mypub'?'on':''}" onclick="go('mypub')">Публикация</a><a class="${tab==='myinc'?'on':''}" onclick="go('myinc')">Доход</a></div></div>`}
function myDone(c){return c.pub[TODAY]||MYP.done[c.i]}
SC.my=()=>{const L=staffCh(ME);const done=L.filter(myDone).length;const al=ALERTS.filter(a=>a.c>=0&&CH[a.c].own===ME&&a.st!=='решён');
 return `<div class="phwrap">${phone('my',`<div class="prog" style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted)"><span>Сегодня опубликовано</span><b class="mono">${done} из ${L.length}</b></div>${bar(done/L.length*100,'r')}
 ${al.length?al.map(a=>`<div class="pc miss"><div><b>${AT[a.t][0]}</b><small>${esc(CH[a.c].n)}</small></div></div>`).join(''):''}
 <p style="font-size:12px;color:var(--muted);margin:10px 0 6px">Сначала — где сегодня пусто</p>
 ${L.slice().sort((a,b)=>(myDone(a)?1:0)-(myDone(b)?1:0)).slice(0,9).map(c=>`<div class="pc ${myDone(c)?'done':missStreak(c)>=2?'miss':''}"><div><b>${esc(c.n)}</b><small>${c.g} · почта ${c.m}${missStreak(c)>=2?' · '+missStreak(c)+' дн без публикации':''}</small></div>${myDone(c)?tag('есть','ok'):`<button class="bt s r" onclick="MYP.f=${c.i};go('mypub')">Отметить</button>`}</div>`).join('')}
 <p class="note">Ещё ${Math.max(0,L.length-9)} каналов — листается ниже.</p>`)}
 <div>${said('Условно Денис сегодня опубликовал фильм на такой-то канал — это тоже должно быть видно.','','ДАУЛЕТ')}${hint('сотрудник открывает ссылку с телефона, видит только свои каналы. Отметка публикации сверяется с данными YouTube: если ролик на канале не появился, отметка подсвечивается.')}
 <div class="box"><h3>Что видит сотрудник</h3><div class="kv"><span>Мои каналы</span><b>${L.length}</b></div><div class="kv"><span>Мой процент</span><b>${STAFF[SK[ME]].pc}%</b></div><div class="kv"><span>Сигналы по моим каналам</span><b>${al.length}</b></div><div class="kv"><span>Чужие каналы и общий доход</span><b>не видит</b></div></div></div></div>`};
SC.mypub=()=>{const L=staffCh(ME);const f=MYP.f!==''?MYP.f:(L.find(c=>!myDone(c))||L[0]).i;const c=CH[f];
 return `<div class="phwrap">${phone('mypub',`<label class="lbl">Канал</label><select class="inp" id="mpc" onchange="MYP.f=+this.value;build()">${L.map(x=>`<option value="${x.i}" ${x.i===f?'selected':''}>${esc(x.n)}${myDone(x)?' — есть':''}</option>`).join('')}</select>
 <label class="lbl">Фильм</label><input class="inp" id="mpt" value="${esc(FILMS[(f*7)%FILMS.length])}">
 <label class="lbl">Ссылка на ролик</label><input class="inp" value="youtu.be/${'k'+(f*7919%100000).toString(36)}Qz">
 <label class="lbl">Время публикации</label><input class="inp" value="07.12 · 15:00">
 ${myDone(c)?`<div class="pc done" style="margin-top:10px"><div><b>Отмечено</b><small>Сверено с YouTube при следующем обходе</small></div></div>`:`<button class="bt r bigb" onclick="myPub(${f})">Опубликовал</button>`}
 <p class="note">Можно не отмечать вручную: если ролик появился на канале, система сама поставит отметку при обходе. Ручная отметка нужна, чтобы было видно, кто именно загрузил.</p>`)}
 <div><div class="box"><h3>Что происходит после отметки</h3><div class="kv"><span>Клетка в сетке публикаций</span><b>становится зелёной</b></div><div class="kv"><span>Сверка с YouTube API</span><b>в ближайший обход</b></div><div class="kv"><span>Если ролика нет на канале</span><b>сигнал менеджеру</b></div><div class="kv"><span>План на сегодня</span><b>${L.filter(myDone).length} из ${L.length}</b></div></div></div></div>`};
SC.myinc=()=>{const L=staffCh(ME),y=TODAY-1;const r=staffRow(STAFF[SK[ME]]);const days=[];for(let d=0;d<TODAY;d++)days.push(sumDay(L,d)*STAFF[SK[ME]].pc/100);
 return `<div class="phwrap">${phone('myinc',`<div class="strip" style="margin-bottom:10px"><div><small>Мой доход вчера</small><b>${usd(sumDay(L,y)*r.s.pc/100)}</b><i>${r.s.pc}% от ${usd(sumDay(L,y))}</i></div></div>
 <div class="strip"><div><small>За ноябрь начислено</small><b>${usd(r.pay)}</b><i>≈ ${fmt(r.pay*505)} ₸ · ${PAID[ME]?'выплачено '+PAID[ME]:'к выплате до 10.12'}</i></div></div>
 ${chart(days,{h:110,label:'мой доход по дням'})}
 <p style="font-size:12px;color:var(--muted);margin:8px 0 4px">Мои лучшие каналы за 7 дней</p>
 ${L.map(c=>({c,v:sumRange(c,y-6,y)})).sort((a,b)=>b.v-a.v).slice(0,5).map(x=>`<div class="pc"><div><b>${esc(x.c.n)}</b><small>доход канала ${usd(x.v)}</small></div><b class="mono">${usd(x.v*r.s.pc/100)}</b></div>`).join('')}`)}
 <div>${said('Канал заработал — и он сразу видит, какой процент он получает.')}<div class="box"><h3>Правило расчёта для Айданы</h3><div class="kv"><span>Каналов</span><b>${L.length}</b></div><div class="kv"><span>Процент</span><b>${r.s.pc}% от дохода своих каналов</b></div><div class="kv"><span>Каналы со страйком</span><b>доход по факту, без штрафа</b></div><div class="kv"><span>Выплата</span><b>до 10 числа за прошлый месяц</b></div><p class="note">Правило — пример. Ваши условия (фикс, процент, бонус за план публикаций) вносятся в настройках.</p></div></div></div>`};

/* ---------- система ---------- */
SC.collect=()=>{return said('Обычное API не даёт полного списка активных санкций канала — официально на сто процентов это не закрыть. Поэтому сборщик: агент на сервере ходит по кабинетам, как живой человек.','Это слова Платона на встрече. Ниже — как это устроено и где ограничения.','ПЛАТОН')+
 `<div class="src3"><div><h4>1 · YouTube API</h4><p class="note" style="margin:0 0 6px">Официально, через вход владельца каждой из 5 почт (OAuth). Доход, просмотры, список роликов и даты публикаций по каждому каналу.</p><div class="kv"><span>Частота</span><b>раз в сутки + каждый час публикации</b></div><div class="kv"><span>Задержка дохода</span><b>до 2 суток (так у YouTube)</b></div><div class="kv"><span>Статус</span>${tag('5 из 5 почт','ok')}</div></div>
 <div class="ml"><h4>2 · Письма YouTube</h4><p class="note" style="margin:0 0 6px">Заявки Content ID и страйки YouTube присылает на почту владельца. Система читает только письма от YouTube (Gmail API, доступ «только чтение»).</p><div class="kv"><span>Частота</span><b>каждые 2 минуты</b></div><div class="kv"><span>Что ловит</span><b>страйки, заявки, предупреждения</b></div><div class="kv"><span>Статус</span>${tag('5 из 5 почт','ok')}</div></div>
 <div class="ag"><h4>3 · Агент обхода Студии</h4><p class="note" style="margin:0 0 6px">Браузер на сервере заходит в Студию каждого канала и снимает то, чего нет в API: активные заявки, ограничения монетизации, статусы роликов.</p><div class="kv"><span>Частота</span><b>каждые ${RULES.every} минут</b></div><div class="kv"><span>Последний обход</span><b>${RUN.n?'только что':'14:50 · 192 канала за 9 мин'}</b></div><div class="kv"><span>Статус</span>${tag('почта C — нужен вход','bad')}</div></div></div>
 <div class="g2"><div class="box"><h3>Журнал последнего обхода <small>агент</small></h3><div class="log">${LOG.concat(RUN.n?['15:0'+RUN.n+' обход по запросу: 192 канала (почты A, B, D, E) · 8 мин 41 с · новых сигналов 0']:[]).map(l=>`<div class="${/ошиб|нужен|требует/i.test(l)?'e':/готово|0 новых|сигнал/i.test(l)?'o':''}">${esc(l)}</div>`).join('')}</div><div class="btns"><button class="bt s r" onclick="runNow()">Запустить обход сейчас</button></div></div>
 <div class="box"><h3>Честно об ограничениях</h3><div class="warnbox"><b>Агент — рабочий, но не «железный».</b> Google может попросить подтвердить вход (2FA), временно ограничить автоматизированный вход или поменять вид Студии — тогда обход по части каналов останавливается, и система сразу присылает сигнал «Сбор данных».</div>
 <div class="kv"><span>Главный источник страйков и заявок</span><b>письма YouTube — они приходят всегда</b></div><div class="kv"><span>Деньги и публикации</span><b>официальный API</b></div><div class="kv"><span>Агент</span><b>дополнение: детали и то, чего нет в письмах</b></div><div class="kv"><span>Доступы</span><b>хранятся зашифрованно на вашем сервере</b></div><div class="kv"><span>Первые ~2 недели</span><b>настройка на ваших реальных аккаунтах</b></div>
 <p class="note">Точный набор данных, который отдаёт каждый источник, фиксируем после первой недели на ваших аккаунтах — и только потом утверждаем экраны.</p></div></div>`};
const LOG=['14:50:02 старт обхода · 240 каналов в очереди','14:50:05 почта A: вход по сохранённой сессии — готово','14:51:58 почта A: 50 каналов, новых заявок 0','14:52:01 почта B: 49 каналов — 1 заявка (уже в системе)','14:53:40 почта C: Google требует подтвердить вход — пропуск 48 каналов, сигнал менеджеру','14:53:42 почта D: 47 каналов, новых сигналов 0','14:57:30 почта E: 46 каналов, новых сигналов 0','14:59:11 готово: 192 из 240 каналов за 9 мин 09 с'];
SC.settings=()=>`<div class="g2"><div class="box"><h3>Пять главных почт <small>каналы подтягиваются сами</small></h3>${tbl(['Почта','Каналов','API','Письма','Агент'],MAILS.map(m=>`<tr><td class="mono">${m.k} · ${esc(m.addr)}</td><td>${m.n}</td><td>${tag('подключено','ok')}</td><td>${tag('подключено','ok')}</td><td>${m.st==='ok'?tag('сессия активна','ok'):`<button class="bt s r" onclick="alSolve(6,'login')">Подтвердить вход</button>`}</td></tr>`))}
 <p class="note">Новый канал на любой из почт появляется в системе при следующем обходе — его нужно только закрепить за сотрудником.</p><div class="btns"><button class="bt s o" onclick="act('addmail')">Добавить почту</button></div></div>
 <div class="box"><h3>Правила сигналов</h3>
 <div class="tgl"><span>Нет публикаций на канале</span><span><input class="inp" style="width:60px" type="number" value="${RULES.nopub}" onchange="RULES.nopub=+this.value"> дня</span></div>
 <div class="tgl"><span>Падение дохода к среднему за 7 дней</span><span><input class="inp" style="width:60px" type="number" value="${RULES.drop}" onchange="RULES.drop=+this.value"> %</span></div>
 <div class="tgl"><span>Обход Студии агентом, каждые</span><span><input class="inp" style="width:60px" type="number" value="${RULES.every}" onchange="RULES.every=+this.value;build()"> мин</span></div>
 ${[['strikeTg','Страйк → Telegram'],['claimTg','Заявка Content ID → Telegram'],['nopubTg','Нет публикаций → Telegram'],['dropTg','Падение дохода → Telegram'],['dayRep','Итоги дня в 09:00 → Telegram']].map(r=>`<div class="tgl"><span>${r[1]}</span><button class="sw ${RULES[r[0]]?'on':''}" aria-label="${r[1]}" onclick="RULES.${r[0]}=RULES.${r[0]}?0:1;build()"></button></div>`).join('')}
 <p class="note">Норма публикаций задаётся по каналу: фильмы — 1 в день, музыка — 3 в неделю и т. п.</p></div></div>`;
SC.launch=()=>`${strip([['Стоимость','2 800 000 ₸','стандартный пакет, без абонплаты'],['Срок','4–6 недель','~2 недели — настройка сборщика'],['Запас','до 20%','на то, что всплывёт по ходу'],['Оплата','100% до старта','одним платежом · без промежуточных счетов']])}
 <div class="plan"><div class="cur"><h4>Недели 1–2 · доступы и сборщик</h4><p class="note">Подключаем 5 почт к API и письмам, запускаем агента, сверяем данные по 240 каналам с тем, что вы видите в Студии. Итог недели 1 — список того, что реально отдаёт каждый источник.</p></div><div><h4>Недели 3–4 · портал</h4><p class="note">Пульт, каналы, сетка публикаций, заявки и страйки, Telegram-бот, сотрудники и проценты, чат. Показываем ядро на ваших данных — вы проверяете и даёте правки.</p></div><div><h4>Недели 5–6 · полировка</h4><p class="note">Правки «до победного», финансы и выплаты, телефон сотрудника, обучение команды. Приёмка по акту, передаём код и сервер; дальше 3 месяца сопровождения.</p></div></div>
 <div class="hint" style="margin-top:16px"><b>Оплата одним платежом — 2 800 000 ₸ до старта.</b> Стартуем сразу, без промежуточных счетов: пока вы в отъезде, работа не ждёт оплаты этапов. Контроль у вас: те же этапы и сроки, показ версий на ваших данных, правки «до победного», приёмка по акту, 3 месяца сопровождения. Наличными через Актуре или безналично — с распиской и актом.</div>
 <div class="box" style="margin-top:16px"><h3>Что нужно от вас</h3><div class="kv"><span>Доступ к 5 главным почтам</span><b>вход владельца для API и писем</b></div><div class="kv"><span>Список каналов и сотрудников</span><b>кто за что отвечает</b></div><div class="kv"><span>Проценты сотрудников</span><b>правило расчёта</b></div><div class="kv"><span>Telegram</span><b>кому слать сигналы</b></div><div class="kv"><span>Сервер</span><b>≈ 5–20 $/мес, оплачиваете напрямую</b></div></div>`;

/* ================= ДЕЙСТВИЯ ================= */
const ACT={studio:'Откроется YouTube Студия этого канала — в демо переход не выполняется.',xls:'Файл Excel сформирован — в демо скачивание не запускается.',tgtest:'Тестовое сообщение ушло в бот «Ракурс · сигналы» трём получателям.',addmail:'Откроется вход Google для новой почты — каналы появятся при следующем обходе.'};
function act(k){toast(ACT[k]||'Готово.')}
function openCh(i){SELC=i;if(!allowed('chan')){toast('Этой роли карточка канала недоступна.');return}go('chan')}
function reassign(i){const c=CH[i];const k=(SK[c.own]+1)%STAFF.length;c.own=STAFF[k].k;build();toast(`Канал «${esc(c.n)}» закреплён за ${STAFF[k].n}. Процент считается ей с завтрашнего дня.`)}
function alAssign(id){const a=ALERTS.find(x=>x.id===id);const k=a.who?(SK[a.who]+1)%STAFF.length:(a.c>=0?SK[CH[a.c].own]:0);a.who=STAFF[k].k;if(a.st==='новый')a.st='в работе';CHATS['страйки'].push(['Ракурс-бот','15:03',`Назначено: ${STAFF[k].n} — ${a.h}`,1]);build();toast(`Назначено: ${STAFF[k].n}. Ему ушло сообщение в Telegram.`)}
function alSolve(id,how){const a=ALERTS.find(x=>x.id===id);a.st='решён';a.res={cut:'Фрагмент вырезан в редакторе Студии — 07.12 · 15:04. При следующем обходе проверим, что заявка снята.',dispute:'Подан спор по заявке — 07.12 · 15:04. Срок ответа правообладателя — 30 дней, следим автоматически.',strike:'Права подтверждены договором с поставщиком, подано опровержение — 07.12 · 15:04.',login:'Вход в почту C подтверждён — агент обходит все 240 каналов.',ok:'Отмечено как разобранное — 07.12 · 15:04.'}[how];
 if(how==='login'){MAILS[2].st='ok'}build();toast(a.res)}
function remindMiss(){const n=STAFF.filter(s=>staffCh(s.k).some(c=>!c.pub[TODAY])).length;CHATS['общий'].push(['Ракурс-бот','15:05','Напоминание: на части каналов сегодня ещё нет публикации — список у каждого в телефоне.',1]);build();toast(`Напоминание ушло ${n} сотрудникам — каждому со списком его пустых каналов.`)}
function staffM(k){const s=STAFF[SK[k]],L=staffCh(k),y=TODAY-1;openM(s.n+' · '+L.length+' каналов',s.pc+'% от дохода своих каналов',tbl(['Канал','Почта','>7 дней','Публикаций 7 дн'],L.map(c=>`<tr><td>${esc(c.n)}</td><td>${c.m}</td><td class="r">${usd(sumRange(c,y-6,y))}</td><td>${pubCount(c,y-6,y)} / 7</td></tr>`)))}
function payOne(k){PAID[k]='07.12';build();toast(STAFF[SK[k]].n+': выплата отмечена. Сотрудник видит её у себя в телефоне.')}
function payAll(){STAFF.forEach(s=>PAID[s.k]=PAID[s.k]||'07.12');build();toast('Выплаты за ноябрь отмечены всем 8 сотрудникам.')}
function chatSend(){const i=document.getElementById('chin');const v=(i&&i.value||'').trim()||'Принято, работаю.';CHATS[CHAT].push([ROLES[role].n.split(',')[0],'15:06',v]);build()}
function myPub(i){MYP.done[i]=1;CH[i].pub[TODAY]=ME;build();toast(`Публикация на «${esc(CH[i].n)}» отмечена. В сетке у менеджера клетка стала зелёной.`)}
function runNow(){RUN.n=Math.min(9,RUN.n+1);build();toast('Обход запущен: 192 канала за ~9 минут. Почта C ждёт подтверждения входа.')}
function updLive(){const open=ALERTS.filter(a=>a.st!=='решён').length;document.getElementById('live').innerHTML=`<i></i><span>Обход Студии: <b>${MAILS[2].st==='ok'?'240':'192'} из 240</b> · 14:59 · письма YouTube: 2 мин назад · открытых сигналов: <b>${open}</b></span>`}

/* ================= КАРКАС ================= */
function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${esc(k)}')"><div class="rav">${v.av}</div><div><b>${esc(k)}</b><span>${esc(v.n)} · ${esc(v.note)}</span></div></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option>${esc(k)}</option>`).join('')}
function enter(k){role=ROLES[k]?k:'Владелец';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');document.getElementById('rsel').value=role;document.getElementById('me').textContent=ROLES[role].av;if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role;if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`Роль <b>${esc(role)}</b>: ${esc(ROLES[role].note)}.`)}
function buildNav(){const open=ALERTS.filter(a=>a.st!=='решён').length;
 document.getElementById('nav').innerHTML=SEC.filter(s=>s.sub.some(x=>allowed(x[0]))).map(s=>`<div class="ng">${s.n}</div>`+s.sub.filter(x=>allowed(x[0])).map(x=>`<a class="ni ${x[0]===cur?'on':''}" onclick="go('${x[0]}')"><span>${esc(x[1])}</span>${x[0]==='alerts'&&open?`<em>${open}</em>`:''}</a>`).join('')).join('');
 const S=SEC.find(x=>x.k===SECOF[cur]);document.getElementById('crumb').innerHTML=`${esc(S.n)} / <b>${esc(SUBN[cur])}</b> · ${esc(role)}, ${esc(ROLES[role].n)}`}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];buildNav();updLive();document.getElementById('ttl').textContent=SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();try{history.replaceState(null,'','?s='+cur)}catch(e){}}
function go(k){if(!allowed(k)){toast('Этой роли раздел недоступен — так работают права. Переключите роль.');return}cur=k;build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(m){const t=document.getElementById('toast');t.innerHTML=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6500)}
const TOUR=[
 ['dash','Владелец','1 · Пульт: доход всех 240 каналов за сутки, публикации, открытые сигналы.'],
 ['alerts','Менеджер каналов','2 · Пришло письмо YouTube: страйк на канале почты A. Сигнал уже здесь и в Telegram.'],
 ['tg','Менеджер каналов','3 · Так это выглядит в Telegram-боте — с кнопками.'],
 ['alerts','Менеджер каналов','4 · Назначаем ответственного — ему тоже приходит сообщение.',()=>alAssign(1)],
 ['alerts','Менеджер каналов','5 · Заявка Content ID: фрагмент вырезан — отмечаем, при следующем обходе проверим.',()=>alSolve(2,'cut')],
 ['grid','Менеджер каналов','6 · Сетка «канал × день»: где пусто, кто публиковал.'],
 ['my','Сотрудник','7 · Сотрудник в телефоне видит только свои каналы и где сегодня пусто.'],
 ['mypub','Сотрудник','8 · Отмечает публикацию — клетка в сетке становится зелёной.',()=>{const c=staffCh(ME).find(x=>!myDone(x));if(c){MYP.f=c.i;myPub(c.i)}}],
 ['myinc','Сотрудник','9 · И сразу видит свой процент от дохода своих каналов.'],
 ['fin','Финансы','10 · Финансы: доход → проценты сотрудников → чистый доход, выплаты.'],
 ['collect','Владелец','11 · Откуда данные: API, письма YouTube, агент обхода. И честно — где ограничения.']
];
let ti=-1,tRun=false,tTo=null;function tour(){if(tRun){tRun=false;clearTimeout(tTo);return}tRun=true;ti=-1;step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast('Сценарий закончен — всё можно нажимать самому.');return}const [k,r,m,f]=TOUR[ti];if(role!==r){role=r;document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role}cur=k;build();window.scrollTo(0,0);if(f){try{f()}catch(e){}}setTimeout(()=>toast('<b>'+m+'</b>'),40);tTo=setTimeout(step,6000)}
function stopTour(){tRun=false;clearTimeout(tTo)}
(function(){renderRoles();document.getElementById('rsel').addEventListener('change',e=>switchRole(e.target.value));document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeM();stopTour()}});
 let q='';try{q=new URLSearchParams(location.search).get('s')||''}catch(e){}
 if(q&&SECOF[q]){const pref={my:'Сотрудник',mypub:'Сотрудник',myinc:'Сотрудник',fin:'Финансы'};const r=pref[q]||'Владелец';cur=q;enter(r)}})();
