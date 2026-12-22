
/* ================= навигация, сценарий, запуск ================= */
function renderRoles(){document.getElementById('roles').innerHTML=Object.entries(ROLES).map(([k,v])=>`<div class="role" onclick="enter('${esc(k)}')"><div class="rav">${v.av}</div><div><b>${esc(k)}</b><span>${esc(v.n)} · ${esc(v.note)}</span></div></div>`).join('');document.getElementById('rsel').innerHTML=Object.keys(ROLES).map(k=>`<option>${esc(k)}</option>`).join('')}
function setMe(){document.getElementById('me').textContent=ROLES[role].av;document.getElementById('rsel').value=role}
function enter(k){role=ROLES[k]?k:'Собственник';document.getElementById('gate').classList.add('hidden');document.getElementById('app').classList.remove('hidden');setMe();if(!allowed(cur))cur=ROLES[role].s[0];build()}
function switchRole(k){role=k;setMe();if(!allowed(cur))cur=ROLES[role].s[0];build();toast(`Роль <b>${esc(role)}</b>: ${esc(ROLES[role].note)}.`)}
function buildNav(){
 document.getElementById('railnav').innerHTML=SEC.filter(s=>s.sub.some(x=>allowed(x[0]))).map(s=>{const first=s.sub.find(x=>allowed(x[0]))[0];return `<a class="ri ${SECOF[cur]===s.k?'on':''}" onclick="go('${first}')"><b>${s.c}</b>${s.n}</a>`}).join('');
 const S=SEC.find(x=>x.k===SECOF[cur]);
 document.getElementById('tabs').innerHTML=S.sub.map((x,i)=>[x,i]).filter(([x])=>allowed(x[0])).map(([x,i])=>`<a class="tab ${x[0]===cur?'on':''}" onclick="go('${x[0]}')"><i>${S.c}.${i+1}</i>${esc(x[1])}</a>`).join('');
 document.getElementById('sect').innerHTML=`<small>${S.c} · ${esc(S.n.toUpperCase())}</small><b>${esc(ROLES[role].n)}</b>`;
 document.getElementById('srole').textContent=role;document.getElementById('sobj').textContent=D.obj.filter(o=>o.st<9).length;document.getElementById('schg').textContent=D.chg||0;
 document.getElementById('ttlsm').textContent=SUBN[cur];
 const on=document.querySelector('.ri.on');if(on&&window.innerWidth<860){const m=on.parentNode.parentNode;m.scrollLeft=Math.max(0,on.offsetLeft-m.clientWidth/2+on.clientWidth/2)}
}
function build(){if(!allowed(cur))cur=ROLES[role].s[0];buildNav();document.getElementById('ttl').textContent=SUBN[cur];document.getElementById('content').innerHTML=SC[cur]();try{history.replaceState(null,'','?s='+cur+(location.search.match(/[?&]k=[^&]*/)||[''])[0].replace('?','&'))}catch(e){}}
function go(k){if(!allowed(k)){toast('Этой роли раздел недоступен — так работают права. Переключите роль.');return}cur=k;build();window.scrollTo(0,0)}
function openM(t,s,b){document.getElementById('mt').innerHTML=t;document.getElementById('ms').innerHTML=s;document.getElementById('mbody').innerHTML=b;document.getElementById('mbg').classList.add('show')}
function closeM(){document.getElementById('mbg').classList.remove('show')}
let tt=null;function toast(m){const t=document.getElementById('toast');t.innerHTML=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),6500)}

/* сценарий: частник от заявки до оплаты + тендер от лота до объекта */
const TOB=()=>D.sc.tobj||'О-101';
const TOUR=[
 ['dash','Собственник','1 · Пульт: портфель по 10 этапам, маржа, дебиторка, тендеры, загрузка людей и проблемы — из одной базы.'],
 ['leads','Менеджер продаж','2 · Частник из Каскелена написал в WhatsApp: дом 160 м², котёл и плита. Лид сам попал в ленту к менеджеру.',()=>{LF='all'}],
 ['calc','Менеджер продаж','3 · Калькулятор: 40 м трассы, ввод, счётчик G4, проект, ТУ — КП по расценкам за секунду, маржа видна РОПу.',()=>{D.calc={len:40,st:3,vvod:1,cnt:1,dev:2,grp:0,proj:1,tu:1,cl:'Жумабеков Руслан'};const l=D.leads.find(x=>x.id==='Л-381');l.st=2;l.est=sum(calcItems(),x=>x[1]*x[3])}],
 ['obj','Менеджер продаж','4 · Клиент согласился: договор → одна кнопка создаёт объект и задачу «получить ТУ в QazaqGaz Аймақ».',()=>{const l=D.leads.find(x=>x.id==='Л-381');l.st=4;if(!l.obj)leadToObj('Л-381');D.sc.tobj=l.obj;D.sc.obj=l.obj}],
 ['obj','Собственник','5 · ТУ получены, договор подписан, изыскания (топосъёмка) сделаны — объект идёт по трассе этапов.',()=>{D.sc.obj=TOB();const o=OB(TOB());while(o.st<4)advance(o.id)}],
 ['design','ГИП','6 · Проект: стадия РП, разделы ГСН и ГСВ, версия чертежа v1 — у ГИПа под контролем.',()=>{if(!D.prj.find(p=>p.obj===TOB()))D.prj.unshift({obj:TOB(),stg:'РП',sec:{'ГСН':100,'ГСВ':100,'ЭХЗ':100,'ПОС':100,'Сметы':100},ver:'v1',exp:'подан в ГРО',dl:addD(10),team:['Әсел Мұқанова']});const o=OB(TOB());if(o.st<5)advance(o.id)}],
 ['remarks','ГИП','7 · Проект на согласовании в ГРО. Замечаний нет — «Согласование получено», объект уходит в СМР.'],
 ['wmob','Кладовщик','8 · Кладовщик с телефона выдаёт на объект ПЭ-трубу Ø63 — остаток на складе и на объекте меняется сразу.',()=>{const o=OB(TOB());if(o.st<6)approve(o.id);D.sc.wmob={c:'ПЭ63',q:40,to:TOB()};issue()}],
 ['fore','Прораб','9 · Прораб на объекте: наряд, фото с геометкой, акт скрытых работ в ПТО, списание трубы, табель — с телефона.',()=>{D.sc.fobj=TOB();D.sc.fore={n:'Бр-4',done:[1,1,1,1],photos:4,act:1,used:['ПЭ63 40 м'],tab:FPPL.map(()=>1)};const o=OB(TOB());o.ph+=4;o.doc[0]=1;o.prog=100;const x=SK('ПЭ63');x.site[o.id]=0;o.cf+=40*x.pr}],
 ['pto','ПТО','10 · ПТО закрывает комплект исполнительной документации 8/8 — без него ГРО не примет объект.',()=>{D.sc.obj=TOB();ptoAll(TOB())}],
 ['obj','Собственник','11 · Приёмка с ГРО, пуск газа. Окончательный акт Р-1 выставлен и ушёл в 1С.',()=>{D.sc.obj=TOB();const o=OB(TOB());while(o.st<9)advance(o.id)}],
 ['money','Бухгалтер','12 · Оплата пришла в 1С и разнесена на объект — частник закрыт по деньгам.',()=>{const a=D.r1.filter(x=>x.obj===TOB()&&x.st!=='Оплачен').pop();if(a)paid(a.id)}],
 ['tenders','Тендерный отдел','13 · Второй путь — тендер. Лот на goszakup.gov.kz: газовые сети с. Шамалган, 268 млн ₸, подача через 7 дней.'],
 ['lot','Тендерный отдел','14 · Документы подтянуты из базы, ИТР и сварщики с действующими допусками, гарантия оформлена — заявка подана.',()=>{D.sc.lot='Т-48';lotAll('Т-48');lotSubmit('Т-48')}],
 ['lot','Тендерный отдел','15 · Итоги: победа. Договор — и объект сам появился в портфеле с авансом 30%.',()=>{const t=D.tnd.find(x=>x.id==='Т-48');if(t.st==='Подано')lotWin('Т-48');if(t.st==='Победа')lotToObj('Т-48');cur='obj'}],
 ['perm','HR','16 · HR: у сварщика истекает аттестация, у другого просрочена — их не поставят в наряд и в тендерную заявку.'],
 ['anl','Собственник','17 · Аналитика: маржа по направлениям, win-rate, цикл ТУ → пуск газа, дебиторка по возрасту, загрузка на 8 недель.'],
 ['price','Собственник','18 · Всё это — стандартный пакет 2,8 млн ₸ + 1С 0,8 млн ₸ = 3,6 млн ₸, 4–6 недель, оплата 10/45/45, без абонплаты.']
];
let ti=-1,tRun=false,tTo=null;function stopTour(){tRun=false;clearTimeout(tTo)}
function tour(){if(tRun){stopTour();toast('Сценарий остановлен.');return}D=seed();tRun=true;ti=-1;step()}
function step(){if(!tRun)return;ti++;if(ti>=TOUR.length){tRun=false;toast('Сценарий закончен — всё можно нажимать самому. Кнопка «Сброс» вернёт исходные данные.');return}
 const [k,r,m,f]=TOUR[ti];role=r;setMe();cur=k;if(f){try{f()}catch(e){console.warn(e)}}build();window.scrollTo(0,0);setTimeout(()=>toast('<b>'+m+'</b>'),60);tTo=setTimeout(step,7000)}
(function(){renderRoles();document.getElementById('nsc').textContent=ALL.length;document.getElementById('nro').textContent=Object.keys(ROLES).length;document.getElementById('nob').textContent=D.obj.filter(o=>o.st<9).length;
 document.getElementById('rsel').addEventListener('change',e=>switchRole(e.target.value));document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeM();stopTour()}});
 let q='';try{q=new URLSearchParams(location.search).get('s')||''}catch(e){}
 if(q&&SECOF[q]){const pref={fore:'Прораб',wmob:'Кладовщик'};cur=q;enter(pref[q]||'Собственник')}})();
