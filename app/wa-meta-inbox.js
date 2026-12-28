const STATUS = {sent:'Отправлено',delivered:'Доставлено',read:'Прочитано',failed:'Ошибка доставки',missed:'Пропущен',no_answer:'Нет ответа',busy:'Занято',cancelled:'Отменён',rejected:'Отклонён',ringing:'Вызов',unresolved:'Исход звонка не зафиксирован',answered_elsewhere:'Принят на другом устройстве',connected:'Разговор',ended:'Завершён',attempted:'Попытка звонка'};
const date = new Intl.DateTimeFormat('ru',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Almaty'});
const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const validUrl = value => /^https?:\/\//i.test(value || '') ? esc(value) : '';
const title = item => item?.name || '+' + item?.phone;
const missed = item => item.kind==='call' && ['missed','no_answer','busy','cancelled','rejected','unresolved'].includes(item.status);
const time = ts => ts ? date.format(Number(ts)) : '';
const eventStatus = item => item.kind==='call' && item.status==='failed' ? 'Ошибка вызова' : STATUS[item.status]||item.status||'';

export function mountMetaInbox({list,thread,baseUrl,getToken,onClose,onDeal,onCall,initialPhone}) {
  const parent=list.parentElement;
  parent.classList.add('pllato-inbox');
  const style=document.createElement('style');
  style.textContent=`.pllato-inbox #chats-list{flex:0 0 min(360px,40%)!important}.pllato-inbox #chat-thread{min-width:0!important}.pi-bar{padding:12px;border-bottom:1px solid var(--b1);display:grid;gap:8px}.pi-bar input,.pi-bar select,.pi-compose textarea,.pi-compose select{width:100%;box-sizing:border-box;padding:9px;border:1px solid var(--b1);border-radius:6px;color:var(--t1);background:var(--bg2);font:inherit}.pi-list{overflow:auto;flex:1;min-height:0}.pi-item{display:block;text-align:left;width:100%;border:0;border-bottom:1px solid var(--b1);padding:12px;color:var(--t1);background:transparent;cursor:pointer;font:inherit}.pi-item.pi-unread .pi-preview{font-weight:600;color:var(--t1)}.pi-item.pi-unread .pi-time{color:#15803d;font-weight:600}.pi-unread-badge{display:inline-flex;align-items:center;justify-content:center;background:#16834d;color:#fff;font-weight:700;font-size:11px;min-width:20px;height:20px;border-radius:12px;padding:0 5px;flex:0 0 auto}.pi-new-updates{display:block;width:100%;border:0;border-bottom:1px solid var(--b1);padding:7px;background:var(--acbg);color:var(--ac);font-weight:600;cursor:pointer}.pi-new-updates[hidden]{display:none}.pi-item:hover,.pi-item[aria-selected=true]{background:var(--acbg)}.pi-row{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.pi-muted{color:var(--t3);font-size:11px}.pi-preview{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px;margin-top:5px}.pi-tag{font-size:11px;color:#b45309;font-weight:600}.pi-head{padding:12px 16px;border-bottom:1px solid var(--b1);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}.pi-actions{display:flex;flex-wrap:wrap;gap:5px}.pi-history{flex:1;min-height:0;overflow:auto;padding:12px;background:var(--bg1)}.pi-event{width:fit-content;max-width:88%;margin:7px 0;padding:8px 12px;border-radius:8px;background:var(--bg2);border:1px solid var(--b1);overflow-wrap:anywhere}.pi-event.out{margin-left:auto;background:var(--acbg)}.pi-event.call{margin-inline:auto;text-align:center;background:var(--bg2);border:1px solid var(--b1)}.pi-event.missed{border-color:#d97706;color:#b45309}.pi-text{white-space:pre-wrap;margin:5px 0}.pi-compose{padding:9px 12px;border-top:1px solid var(--b1);display:grid;gap:7px}.pi-compose form{display:flex;align-items:end;gap:8px}.pi-compose textarea{resize:vertical;min-height:44px;max-height:140px}.pi-notice{font-size:12px;color:var(--t3);padding:0 12px}.pi-back{display:none}.pi-empty{margin:auto;text-align:center;color:var(--t3);padding:20px}.pi-history audio{max-width:100%}@media(max-width:760px){.pllato-inbox{height:calc(100dvh - 200px)!important;min-height:350px!important;gap:0!important}.pllato-inbox #chats-list{flex:1!important;width:100%}.pllato-inbox #chat-thread{display:none!important}.pllato-inbox.pi-open #chats-list{display:none!important}.pllato-inbox.pi-open #chat-thread{display:flex!important;width:100%}.pllato-inbox .pi-back{display:inline-block}}`;
  style.textContent+='.pi-attachment{display:block;max-width:100%;margin:5px 0;white-space:normal;text-align:left;overflow-wrap:anywhere}.pi-attachment span{font-weight:400}';
  document.head.append(style);
  list.innerHTML=`<div class="pi-bar"><div class="pi-row"><strong>WhatsApp Pllato · 0317</strong><button class="btn btn-sm" data-switch>Другие линии</button></div><input data-search type="search" placeholder="Имя или телефон" aria-label="Поиск клиента"><select data-filter aria-label="Фильтр"><option value="all">Все клиенты</option><option value="withoutDeal">Исходящие без сделки</option><option value="unread">Непрочитанные</option><option value="unanswered">Ждут ответа</option><option value="missedPending">Пропущенные / без статуса</option><option value="failed">Ошибки доставки</option></select><div class="pi-row"><span class="pi-muted" data-count></span><button class="btn btn-sm" data-refresh>Обновить</button></div></div><button class="pi-new-updates" data-new hidden>↑ Новые события</button><div class="pi-list" data-list></div><div class="pi-bar pi-row" style="display:flex;border-top:1px solid var(--b1)"><button class="btn btn-sm" data-prev aria-label="Предыдущая страница">←</button><span class="pi-muted" data-page></span><button class="btn btn-sm" data-next aria-label="Следующая страница">→</button></div><div class="pi-notice" data-list-error role="status"></div>`;
  thread.innerHTML='<div class="pi-empty">Выберите клиента, чтобы увидеть историю общения.</div>';
  const $=selector=>list.querySelector(selector);
  let active=true, items=[], selected='', events=[], older=false, loadingList=false, loadingThread=false, sending=false, queryTimer, listVersion=0, threadVersion=0;
  let selectedName='', templateList=null, page=0,total=0,attention=0,unread=0,listSignature='',revision='',checkingRevision=false;
  const seen=new Map(), seenInFlight=new Set();
  const drafts=new Map();
  function attached(){return active&&list.isConnected&&thread.isConnected;}
  async function api(path,body){
    const r=await fetch(`${baseUrl}/api/wa/meta-inbox/${path}`,{method:body?'POST':'GET',headers:{Authorization:`Bearer ${await getToken()}`,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
    const data=await r.json(); if(!r.ok)throw Error(data.error||`HTTP ${r.status}`);return data;
  }
  async function downloadAttachment(button, phone){
    const notice=thread.querySelector('[data-error]');
    button.disabled=true;
    notice.textContent='Скачиваем файл…';
    try{
      const params=new URLSearchParams({phone,message:button.dataset.attachment});
      const response=await fetch(`${baseUrl}/api/wa/meta-inbox/attachment?${params}`,{
        headers:{Authorization:`Bearer ${await getToken()}`},
      });
      if(!response.ok){
        const data=await response.json().catch(()=>null);
        throw Error(data?.error||'Не удалось скачать файл.');
      }
      const url=URL.createObjectURL(await response.blob());
      const link=document.createElement('a');
      link.href=url;
      link.download=button.dataset.filename;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
      notice.textContent='';
    }catch(error){notice.textContent=error.message;}
    finally{button.disabled=false;}
  }
  function drawList(){
    const view=items;
    $('[data-count]').textContent=`${total} клиентов · ${unread} непрочитанных · ${attention} требуют внимания`;
    $('[data-page]').textContent=total?`${page*200+1}–${Math.min(total,(page+1)*200)} из ${total}`:'0 клиентов';
    $('[data-prev]').disabled=page===0; $('[data-next]').disabled=(page+1)*200>=total;
    const el=$('[data-list]'), scroll=el.scrollTop;
    const signature=JSON.stringify([view,selected]);
    if(signature===listSignature)return;listSignature=signature;
    el.innerHTML=view.map(i=>`<button class="pi-item ${i.unreadCount>0?'pi-unread':''}" data-phone="${esc(i.phone)}" aria-selected="${selected===i.phone}"><div class="pi-row"><strong>${esc(title(i))}</strong><span class="pi-muted pi-time">${esc(time(i.ts))}</span></div><div class="pi-preview">${esc(i.kind==='call'?`${i.direction==='out'?'Исходящий звонок':'Входящий звонок'}: ${eventStatus(i)}`:(i.direction==='out'?'Вы: ':'')+(i.preview||'Вложение'))}</div><div class="pi-row"><span class="pi-muted">${esc(i.channel)}${i.name?' · +'+esc(i.phone):''}</span><span class="pi-tag">${i.missedPending?(i.status==='unresolved'?'Проверить звонок ':'Пропущен '):''}${i.unanswered?'Ждёт ответа':''}${i.failedPending?' Не доставлено':''}${i.status==='unsynced'?' Архив не синхронизирован':''}${i.withoutDeal?' · Без сделки':''}</span>${i.unreadCount>0?`<span class="pi-unread-badge" aria-label="Непрочитанных: ${i.unreadCount}">${i.unreadCount>99?'99+':i.unreadCount}</span>`:''}</div></button>`).join('')||'<div class="pi-empty">Ничего не найдено</div>';
    el.scrollTop=scroll;
  }
  async function refreshList(){
    if(!attached()||document.hidden||loadingList)return;
    const version=++listVersion,q=$('[data-search]').value.trim(),filter=$('[data-filter]').value,requestedPage=page;loadingList=true;
    try{const data=await api('communication?q='+encodeURIComponent(q)+'&filter='+encodeURIComponent(filter)+'&page='+requestedPage);if(!attached()||version!==listVersion||page!==requestedPage||filter!==$('[data-filter]').value||q!==$('[data-search]').value.trim())return;const next=data.items||[];const oldTop=items[0];const newTop=next[0];if(oldTop&&newTop&&(newTop.phone!==oldTop.phone||newTop.ts>oldTop.ts)&&page===0&&$('[data-list]').scrollTop>60)$('[data-new]').hidden=false;items=next;total=data.total||0;attention=data.attention||0;unread=data.unread||0;if(!items.length&&page>0){page--;return;}drawList();$('[data-list-error]').textContent='';}
    catch(e){if(attached())$('[data-list-error]').textContent=e.message;}
    finally{loadingList=false;if(attached()&&(q!==$('[data-search]').value.trim()||filter!==$('[data-filter]').value||requestedPage!==page))void refreshList();}
  }
  async function markVisibleRead(){
    const history=thread.querySelector('[data-history]');
    if(!attached()||document.hidden||!selected||!parent.classList.contains('pi-open')||!history?.getClientRects().length||history.scrollHeight-history.scrollTop-history.clientHeight>75||!events.length)return;
    const phone=selected,ts=Math.max(...events.map(e=>Number(e.ts)||0));
    if(ts<=Math.max(seen.get(phone)||0,0)||seenInFlight.has(phone))return;
    const row=items.find(i=>i.phone===phone);
    // The initial read is persisted even if the current filter hides this row.
    if(row&&row.unreadCount===0&&ts<=row.ts)return;
    seenInFlight.add(phone);
    try{await api('seen?phone='+encodeURIComponent(phone),{ts});seen.set(phone,ts);if(attached())void refreshList();}
    catch(e){if(attached()&&phone===selected){const notice=thread.querySelector('[data-error]');if(notice)notice.textContent=e.message;}}
    finally{seenInFlight.delete(phone);}
  }
  async function refreshRevision(){
    if(!attached()||document.hidden||checkingRevision)return;
    checkingRevision=true;
    try{const data=await api('revision');if(!attached())return;if(data.revision!==revision){const first=!revision;revision=data.revision;if(!first&&(page>0||$('[data-list]').scrollTop>60))$('[data-new]').hidden=false;void refreshList();if(selected)void refreshThread();}}
    catch{/* Full refresh remains available and retries automatically. */}
    finally{checkingRevision=false;}
  }
  function drawEvents(scrollMode){
    const el=thread.querySelector('[data-history]');if(!el)return;
    const atEnd=el.scrollHeight-el.scrollTop-el.clientHeight<70,oldHeight=el.scrollHeight,oldTop=el.scrollTop;
    let day=''; const html=[];
    for(const i of events){
      const d=time(i.ts).split(',')[0];if(d!==day){day=d;html.push(`<div class="pi-muted" style="text-align:center;margin:12px">${esc(day)}</div>`);}
      const call=i.kind==='call';const author=i.author||(i.direction==='in'?(selectedName||'Клиент'):'Pllato · автор не указан');
      const text=call?`${i.direction==='in'?'Входящий':'Исходящий'} звонок · ${eventStatus(i)||'Статус неизвестен'}${i.duration?' · '+i.duration+' сек.':''}`:i.text||'Вложение';
      const attachment=i.attachment_name
        ? `<button type="button" class="btn btn-sm pi-attachment" data-attachment="${esc(i.id.slice(5))}" data-filename="${esc(i.attachment_name)}">Скачать <span>${esc(i.attachment_name)}</span></button>`
        : validUrl(i.media)?`<a href="${validUrl(i.media)}" target="_blank" rel="noopener">Открыть вложение</a>`:'';
      html.push(`<article class="pi-event ${call?'call':''} ${missed(i)?'missed':''} ${i.direction==='out'?'out':''}"><small class="pi-muted">${esc(i.channel)} · ${esc(author)}</small>${text!==i.attachment_name?`<div class="pi-text">${esc(text)}</div>`:''}${validUrl(i.recording)?`<audio controls preload="none" src="${validUrl(i.recording)}"></audio>`:''}${attachment}<div class="pi-muted">${esc(time(i.ts))}${!call&&i.status?' · '+esc(STATUS[i.status]||i.status):''}</div></article>`);
    }
    if(el.querySelector('audio:not([paused])')&&Array.from(el.querySelectorAll('audio')).some(a=>!a.paused)&&scrollMode!=='older')return false;
    const content=(older?'<button class="btn btn-sm" data-older>Загрузить предыдущие события</button>':'')+html.join('');
    if(el.dataset.signature===content)return true;el.dataset.signature=content;el.innerHTML=content||'<div class="pi-empty">История пока пуста</div>';
    el.querySelector('[data-older]')?.addEventListener('click',()=>refreshThread('older'));
    if(scrollMode==='older')el.scrollTop=oldTop+el.scrollHeight-oldHeight;else if(scrollMode==='initial'||atEnd)el.scrollTop=el.scrollHeight;
    return true;
  }
  async function refreshThread(mode='poll'){
    if(!attached()||!selected||loadingThread||sending||document.hidden)return;
    const phone=selected,version=++threadVersion;loadingThread=true;
    try{
      const before=mode==='older'?`&before=${events[0]?.ts||''}&beforeId=${encodeURIComponent(events[0]?.id||'')}`:'';
      const r=await api(`timeline?phone=${encodeURIComponent(phone)}${before}`);
      if(!attached()||phone!==selected||version!==threadVersion)return;
      const merged=new Map((mode==='initial'?[]:events).map(e=>[e.id,e]));for(const i of r.items||[])merged.set(i.id,i);
      events=[...merged.values()].sort((a,b)=>a.ts-b.ts||a.id.localeCompare(b.id));
      if(mode!=='poll'||events.length<=200)older=!!r.hasMore;const rendered=drawEvents(mode);
      if(rendered&&mode!=='older')void markVisibleRead();
      const latest=events.filter(i=>i.kind==='message'&&i.channel==='WhatsApp · 0317'&&i.direction==='in').at(-1);
      const open=latest&&Date.now()-latest.ts<86400000;
      const state=thread.querySelector('[data-window]');if(state)state.textContent=open?'Можно ответить обычным сообщением':'Окно WhatsApp закрыто. Выберите одобренный шаблон.';
      thread.querySelector('[data-text]').disabled=!open;thread.querySelector('[data-send]').disabled=!open;
    }catch(e){const notice=thread.querySelector('[data-error]');if(notice&&phone===selected)notice.textContent=e.message;}
    finally{loadingThread=false;if(attached()&&selected!==phone)void refreshThread('initial');}
  }
  async function sendMessage(body){
    if(sending||!selected)return;const phone=selected; sending=true;
    const notice=thread.querySelector('[data-error]');notice.textContent='Отправляем…';
    try{await api('send',{phone,...body});drafts.delete(phone);if(selected===phone){thread.querySelector('[data-text]').value='';notice.textContent='Принято WhatsApp';}}
    catch(e){notice.textContent=e.message;}
    finally{sending=false;void refreshThread();void refreshList();}
  }
  function select(phone,fallback){
    if(sending)return;if(phone===selected){parent.classList.add('pi-open');void refreshThread();void markVisibleRead();return;}const previous=thread.querySelector('[data-text]');if(selected&&previous)drafts.set(selected,previous.value);
    const item=items.find(i=>i.phone===phone)||fallback;if(!item)return;
    selected=phone;events=[];older=false;selectedName=item.name||'';parent.classList.add('pi-open');drawList();
    thread.innerHTML=`<div class="pi-head"><div><button class="btn btn-sm pi-back" data-back>← Клиенты</button><strong>${esc(title(item))}</strong><div class="pi-muted">+${esc(phone)} · Алматы</div></div><div class="pi-actions">${item.deal_id?'<button class="btn btn-sm" data-deal>Сделка</button>':item.withoutDeal?'<button class="btn btn-sm btn-primary" data-deal>Создать сделку</button>':''}<button class="btn btn-sm" data-call>Позвонить</button><button class="btn btn-sm" data-handled>Обработано</button></div></div><div class="pi-history" data-history><div class="pi-empty">Загрузка истории…</div></div><div class="pi-compose"><div class="pi-muted" data-window></div><form data-form><textarea data-text rows="2" placeholder="Сообщение в WhatsApp · 0317" maxlength="4096" disabled></textarea><button class="btn btn-primary" data-send disabled>Отправить</button></form><div class="pi-actions"><button class="btn btn-sm" data-templates>Шаблоны WhatsApp</button></div><div data-template-box></div><div class="pi-notice" data-error role="status"></div></div>`;
    const find=s=>thread.querySelector(s);find('[data-history]').addEventListener('scroll',()=>void markVisibleRead());find('[data-text]').value=drafts.get(phone)||'';
    find('[data-history]').addEventListener('click',event=>{
      const button=event.target.closest('[data-attachment]');
      if(button)void downloadAttachment(button,phone);
    });
    find('[data-back]')?.addEventListener('click',()=>parent.classList.remove('pi-open'));
    find('[data-deal]')?.addEventListener('click',async e=>{
      const button=e.currentTarget;
      const current=items.find(i=>i.phone===phone)||item;
      if(current.deal_id||item.deal_id){onDeal(current.deal_id||item.deal_id);return;}
      button.disabled=true;
      try{
        const result=await api('create-deal?phone='+encodeURIComponent(phone),{name:current.name||''});
        item.deal_id=result.dealId;current.deal_id=result.dealId;item.withoutDeal=false;current.withoutDeal=false;
        if(selected===phone&&attached()){button.textContent='Сделка';button.classList.remove('btn-primary');find('[data-error]').textContent='Сделка создана в Pllato Старт';}
        void refreshList();
      }catch(error){if(selected===phone&&attached())find('[data-error]').textContent=error.message;}
      finally{button.disabled=false;}
    });
    find('[data-call]').onclick=()=>onCall({phone:'+'+phone,dealId:items.find(i=>i.phone===phone)?.deal_id||item.deal_id,contactName:item.name});
    find('[data-handled]').onclick=async()=>{try{await api('handled?phone='+encodeURIComponent(phone),{ts:Math.max(item.ts,...events.map(e=>e.ts))});find('[data-error]').textContent='Отмечено как обработанное';void refreshList();}catch(e){find('[data-error]').textContent=e.message;}};
    find('[data-form]').onsubmit=e=>{e.preventDefault();const text=find('[data-text]').value.trim();if(text&&!find('[data-text]').disabled)void sendMessage({text});};
    find('[data-templates]').onclick=async()=>{
      const box=find('[data-template-box]');if(box.childNodes.length){box.replaceChildren();return;}
      try{templateList=templateList||((await api('templates')).templates||[]).filter(t=>t.approved);if(phone!==selected)return;
        box.innerHTML=templateList.map((t,i)=>`<button class="btn btn-sm" data-template="${i}" title="${esc(t.text)}">${esc(t.label)}</button>`).join(' ')||'Нет одобренных шаблонов';
        box.querySelectorAll('[data-template]').forEach(btn=>btn.onclick=()=>{const t=templateList[Number(btn.dataset.template)];if(confirm('Отправить клиенту шаблон?\n\n'+t.text))void sendMessage({template:t.name,text:t.text});});
      }catch(e){find('[data-error]').textContent=e.message;}
    };
    void refreshThread('initial');
  }
  $('[data-list]').addEventListener('click',e=>{const button=e.target.closest('[data-phone]');if(button)select(button.dataset.phone);});
  function resetList(){page=0;$('[data-new]').hidden=true;$('[data-list]').scrollTop=0;void refreshList();}
  $('[data-new]').onclick=()=>{ $('[data-filter]').value='all';$('[data-search]').value='';resetList(); };
  $('[data-filter]').onchange=resetList;$('[data-search]').oninput=()=>{clearTimeout(queryTimer);queryTimer=setTimeout(resetList,300);};
  $('[data-prev]').onclick=()=>{if(page>0){page--;$('[data-list]').scrollTop=0;void refreshList();}};
  $('[data-next]').onclick=()=>{if((page+1)*200<total){page++;$('[data-list]').scrollTop=0;void refreshList();}};
  $('[data-refresh]').onclick=()=>{void refreshList();void refreshThread();};$('[data-switch]').onclick=onClose;
  const listTimer=setInterval(()=>{if(attached())void refreshList();else dispose();},60000);
  const revisionTimer=setInterval(()=>{if(attached())void refreshRevision();else dispose();},5000);
  const onVisibility=()=>{if(!document.hidden){void refreshList();void refreshRevision();void refreshThread();}};
  document.addEventListener('visibilitychange',onVisibility);
  const threadTimer=setInterval(()=>{if(attached())void refreshThread();else dispose();},10000);
  function dispose(){active=false;clearInterval(listTimer);clearInterval(threadTimer);clearInterval(revisionTimer);document.removeEventListener('visibilitychange',onVisibility);clearTimeout(queryTimer);style.remove();parent.classList.remove('pllato-inbox','pi-open');}
  if (/^[1-9]\d{6,14}$/.test(initialPhone||'')) {
    $('[data-search]').value=initialPhone;
    void refreshList().then(()=>{
      if(attached()&&!selected&&$('[data-search]').value===initialPhone) select(initialPhone,{phone:initialPhone,ts:0});
      if(attached()) void refreshRevision();
    });
  }else{
    void refreshList();void refreshRevision();
  }
  return dispose;
}
