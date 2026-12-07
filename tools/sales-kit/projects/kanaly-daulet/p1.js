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
