const labels = {message:'Новое сообщение', ringing:'Входящий звонок', missed:'Пропущенный звонок',
  connected:'Принятый звонок', ended:'Входящий звонок завершён'};

export function watchIncoming(user, base, openDeal) {
  const host = document.createElement('div');
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `<style>
    :host{position:fixed;top:12px;right:74px;z-index:99999;font:14px/1.4 system-ui;color:#172441;max-width:calc(100vw - 24px)}
    :host([hidden]),[hidden]{display:none!important}
    button,a{font:inherit;cursor:pointer;color:inherit;border:none;background:transparent;padding:7px 10px;border-radius:9px;font-weight:600;text-decoration:none}
    button:hover,a:hover{background:#edf1f7}
    #count{display:block;margin-left:auto;background:#17365b;color:white;box-shadow:0 3px 12px #10244533;padding:9px 14px;border-radius:20px}
    #count.hot{background:#ad381d}
    section{background:white;margin-top:6px;width:min(365px,calc(100vw - 24px));border-radius:16px;box-shadow:0 8px 40px #14213935;border:1px solid #dde4ed;box-sizing:border-box;max-height:65dvh;overflow:auto;overscroll-behavior:contain}
    header,article>div{display:flex;align-items:center;justify-content:space-between;gap:4px}
    header{padding:6px 14px;position:sticky;top:0;background:white;border-bottom:1px solid #edf1f7}
    article{padding:12px 14px;border-bottom:1px solid #edf1f7;overflow-wrap:anywhere}
    .pipeline{display:block;color:#44588d;font-size:12px;font-weight:650;margin-bottom:5px}
    b{color:#007859} .hot b{color:#b63717}
    small,time{font-size:12px;color:#53647a}
    p{margin:5px 0;white-space:pre-line}
    article>div:last-child{margin-top:8px;justify-content:flex-start;font-size:13px}
    article button:first-child{background:#e8f1ff;color:#184e92}
    article button:last-child{margin-left:auto;background:none;color:#53647a}
    @media(max-width:760px){:host{top:auto;bottom:calc(78px + env(safe-area-inset-bottom));right:12px;display:flex;flex-direction:column-reverse}section{margin:0 0 6px;max-height:55dvh}}
  </style>
  <button id="count" aria-expanded="false" aria-live="polite"></button>
  <section hidden aria-label="Входящие по воронкам"><header><strong>Входящие · за сутки</strong><button aria-label="Свернуть">✕</button></header><main></main></section>`;
  host.hidden = true;
  document.body.append(host);
  const count = root.querySelector('#count'), panel = root.querySelector('section'), main = root.querySelector('main');
  const storage = 'pllato:incoming:'+user.uid;
  let seen = {}, items = [], previous = '', timer, stopped = false, loading = false;
  try { seen = JSON.parse(localStorage.getItem(storage)) || {}; } catch {}
  function expand(show) {
    clearTimeout(timer);
    panel.hidden = !show;
    count.setAttribute('aria-expanded',String(show));
  }
  count.onclick = () => expand(panel.hidden);
  root.querySelector('header button').onclick = () => expand(false);
  root.onkeydown = e => { if (e.key==='Escape') { e.stopPropagation(); expand(false); count.focus(); } };
  panel.onpointerenter = panel.onfocusin = () => clearTimeout(timer);
  function draw() {
    const groups = new Map();
    for (const e of items) {
      if (seen[e.key]) continue;
      const id = e.kind==='message' && e.phone ? JSON.stringify([e.pipelineId,e.phone,e.dealId]) : e.key;
      if (!groups.has(id)) groups.set(id,[]);
      groups.get(id).push(e);
    }
    const rows = [...groups.values()].sort(([a],[b])=>Number(b.kind==='ringing')-Number(a.kind==='ringing'));
    host.hidden = !rows.length;
    if (!rows.length) { expand(false); previous=''; return; }
    const [first] = rows[0];
    const hot = e => ['missed','ringing'].includes(e.kind);
    count.classList.toggle('hot',rows.some(([e])=>hot(e)));
    count.textContent = first.kind==='ringing' ? '☎ Входящий звонок' : 'Входящие · '+rows.length;
    count.title = [...new Set(rows.map(([e])=>e.pipelineName))].join(', ');
    const signature = JSON.stringify(rows);
    if (previous === signature) return;
    previous = signature;
    main.replaceChildren();
    for (const group of rows) {
      const e = group[0], card = document.createElement('article');
      card.classList.toggle('hot',hot(e));
      card.innerHTML = '<span class="pipeline"></span><div><b></b><time></time></div><p></p><small></small><div><button>Открыть сделку</button><a>Позвонить</a><button title="Скрыть у меня на этом устройстве">Просмотрено</button></div>';
      card.querySelector('.pipeline').textContent = e.pipelineName || '';
      card.querySelector('b').textContent = labels[e.kind]+(group.length>1?' · '+group.length:'');
      card.querySelector('time').textContent = new Date(e.ts).toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'});
      card.querySelector('p').textContent = [e.title,e.preview].filter(Boolean).join('\n');
      card.querySelector('small').textContent = [e.channel,e.phone && '+'+e.phone].filter(Boolean).join(' · ');
      const [open,ack] = card.querySelectorAll('button');
      open.hidden = !e.dealId;
      open.onclick = () => { expand(false); openDeal(e.dealId); };
      const link = card.querySelector('a');
      link.href = 'tel:+'+e.phone;
      link.hidden = !e.phone || e.kind==='ringing'||e.kind==='message' && !!e.dealId;
      ack.onclick = () => {
        for (const row of group) seen[row.key]=row.ts;
        for (const key in seen) if (seen[key]<Date.now()-86400000) delete seen[key];
        try { localStorage.setItem(storage,JSON.stringify(seen)); } catch {}
        draw();
      };
      main.append(card);
    }
  }
  async function poll() {
    if (stopped || loading || document.hidden) return;
    loading=true;
    try {
      const token = await user.getIdToken();
      const response = await fetch(base+'/api/wa/incoming',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(12000)});
      if (!response.ok) { if ([401,403].includes(response.status)) { items=[]; draw(); main.replaceChildren(); } return; }
      const data = await response.json();
      if (stopped) return;
      const known = new Set(items.map(e=>e.key));
      items = data.items;
      const notify = items.some(e=>!known.has(e.key) && !seen[e.key] && Date.now()-e.ts<90000);
      draw();
      if (notify && panel.hidden && !document.hidden) {
        expand(true);
        timer=setTimeout(()=>expand(false),10000);
      }
    } catch { /* Retry on the next poll. */ }
    finally { loading=false; }
  }
  const interval=setInterval(poll,15000);
  document.addEventListener('visibilitychange',poll);
  poll();
  return () => {
    stopped=true;clearInterval(interval);clearTimeout(timer);
    document.removeEventListener('visibilitychange',poll);
    host.remove();
  };
}
