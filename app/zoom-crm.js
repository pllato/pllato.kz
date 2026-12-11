import {storeMeetStaffAccess} from '../meet-staff-access.js';
import {meetingProgress} from './meeting-progress.js?v=20261027-progress';
export function materialStatus(f){
 if(f.status==='stored')return 'Готово';
 if(f.status==='processing')return f.kind==='transcript'?'Расшифровка в обработке':'Видео записывается / загружается';
 if(f.status==='interrupted')return 'Загрузка прервана — требуется восстановление';
 if(f.status==='failed')return 'Ошибка обработки';
 return f.status==='deleted'?'Файл удалён':'Ожидает переноса';
}
export function groupMeetingFiles(rows=[]){
  const groups=new Map();
  for(const f of rows){
    const key=f.meeting_uuid||f.id;
    if(!groups.has(key))groups.set(key,{id:key,title:f.topic||'Видеовстреча',date:f.recording_start,files:[],hasTranscript:false});
    const group=groups.get(key);group.files.push(f);
    if(f.recording_start && (!group.date || f.recording_start<group.date))group.date=f.recording_start;
    if(f.status==='stored' && !f.deleted_at && /^(VTT|TXT)$/i.test(f.extension))group.hasTranscript=true;
  }
  return [...groups.values()].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
}
export function meetingUrl(value) {
  try { const u=new URL(value); return u.protocol==='https:' && !u.username && !u.password &&
    ((/(^|\.)zoom\.(us|com)$/.test(u.hostname)) || (u.hostname==='pllato.kz' && ((u.pathname==='/meet.html' && /^crm-[a-f0-9-]{36}$/.test(u.searchParams.get('room')||'')) || /^\/m\/d[a-f0-9]{12,32}$/.test(u.pathname)))) ? u.href : ''; } catch { return ''; }
}
const isMeet = meeting => String(meeting?.meeting_id||'').startsWith('crm-');
export function transcriptText(raw) {
  if(!/^\uFEFF?WEBVTT\b/.test(raw))return raw;
  return raw.replace(/^\uFEFF/,'').split(/\r?\n\s*\r?\n/).flatMap(block=>{
    const lines=block.split(/\r?\n/);const cue=lines.findIndex(line=>line.includes('-->'));
    if(cue<0)return [];
    return [lines.slice(cue+1).join('\n').replace(/<[^>]*>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&')];
  }).join('\n\n');
}
export function zoomInvitation(meeting) {
  const start=new Date(meeting.start_time);
  const time=meeting.start_time && !isNaN(start) ? new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Almaty',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(start) : '';
  return [(isMeet(meeting)?'Pllato приглашает вас на видеовстречу Pllato Meet.':'Pllato приглашает вас на встречу в Zoom.'),meeting.topic ? 'Тема: '+meeting.topic : '',time ? 'Дата и время: '+time+' (Алматы, UTC+5)' : '', 'Подключиться к встрече:',meeting.join_url].filter(Boolean).join('\n');
}
// Внутренний просмотр требует входа в CRM. Для видео можно создать отдельную ссылку.
export function zoomClient({ base, getToken, compact = false }) {
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  async function api(path, options = {}) {
    const r = await fetch(base + '/api/zoom' + path, { ...options, headers: { 'Content-Type':'application/json', Authorization:'Bearer '+await getToken(), ...options.headers } });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || 'Ошибка Zoom');
    return data;
  }
  let badgeBusy=false,badgeChecked=0,badgeSignature='';
  async function refreshBadges() {
    if(document.hidden || badgeBusy)return;
    const nodes=[...document.querySelectorAll('[data-zoom-deal]')];
    if(!nodes.length)return;
    const ids=[...new Set(nodes.map(n=>n.dataset.zoomDeal).filter(Boolean))];
    const signature=ids.join(',');
    if(signature===badgeSignature && Date.now()-badgeChecked<45000 && nodes.every(n=>n.dataset.zoomChecked))return;
    badgeBusy=true;
    try {
      const statuses=new Map();
      for(let i=0;i<ids.length;i+=100){const data=await api('/deal-status',{method:'POST',body:JSON.stringify({ids:ids.slice(i,i+100)})});for(const row of data.deals)statuses.set(row.deal_id,row);}
      for(const node of nodes){const row=statuses.get(node.dataset.zoomDeal);node.dataset.zoomChecked='1';
        node.style.display=row?'block':'none';
        node.textContent=row ? 'Встречи: '+[row.videos?'запись готова':'',row.transcripts?'транскрипт готов':'',row.processing?'в обработке':!row.videos&&!row.transcripts?'материалы готовы':''].filter(Boolean).join(' · ') : '';
      }
      badgeSignature=signature;badgeChecked=Date.now();
    }catch{}finally{badgeBusy=false;}
  }
  setInterval(refreshBadges,10000);
  async function event(container, taskId, path = '/tasks/'+encodeURIComponent(taskId), suppliedMeeting) {
    if (!container) return;
    container.textContent = 'Проверяем ссылку встречи…';
    try {
      const {meeting} = suppliedMeeting ? {meeting:suppliedMeeting} : await api(path);
      if (!container.isConnected) return;
      if(meeting?.status==='cancelled'){container.textContent='Встреча отменена';return;}
      if (meetingUrl(meeting?.join_url)) {
        if(compact){
          const copy=document.createElement('button');copy.type='button';copy.className='tbtn';copy.textContent=isMeet(meeting)?'Копировать ссылку Pllato Meet':'Копировать ссылку Zoom';
          copy.onclick=async e=>{
            e.stopPropagation();
            try{await navigator.clipboard.writeText(meeting.join_url);copy.textContent='Скопировано ✓';}
            catch{window.prompt('Скопируйте ссылку встречи',meeting.join_url);}
          };
          container.replaceChildren(copy);
          return;
        }
        container.innerHTML = ` ${isMeet(meeting)?'':`<a class="tbtn tbtn-a" href="${esc(meeting.join_url)}" target="_blank" rel="noopener noreferrer">Открыть Zoom</a>`}
          <button type="button" class="tbtn" data-invite>Копировать приглашение</button>
          <button type="button" class="tbtn" data-copy>Копировать ссылку ${isMeet(meeting)?'Pllato Meet':'Zoom'}</button>
          <button type="button" class="tbtn tbtn-a" data-host>Войти как организатор</button><div data-host-status role="status"></div>
          <div style="font-size:12px;overflow-wrap:anywhere;margin-top:8px">Ссылка встречи: <span data-client-link>${esc(meeting.join_url)}</span></div>`;
        const invitation=zoomInvitation(meeting);
        const preview=document.createElement('details');preview.style.cssText='font-size:13px;margin:12px 0';
        const summary=document.createElement('summary');summary.textContent='Текст приглашения';
        const inviteText=document.createElement('div');inviteText.style.cssText='white-space:pre-wrap;margin-top:8px';inviteText.textContent=invitation;preview.append(summary,inviteText);container.append(preview);
        container.querySelector('[data-invite]').onclick=async e=>{try{await navigator.clipboard.writeText(invitation);e.target.textContent='Приглашение скопировано';}catch{preview.open=true;e.target.textContent='Скопируйте приглашение ниже';}};
        container.querySelector('[data-copy]').onclick = async e => { try { await navigator.clipboard.writeText(meeting.join_url); e.target.textContent='Скопировано'; } catch { e.target.textContent='Скопируйте ссылку ниже'; } };
        container.querySelector('[data-host]').onclick=async e=>{
          const b=e.currentTarget,box=container.querySelector('[data-host-status]');b.disabled=true;
          const popup=isMeet(meeting)?window.open('about:blank','_blank'):null;
          try {
            const authToken=await getToken();
            const {hostKey,hostUrl,provider}=await api('/meetings/'+encodeURIComponent(meeting.meeting_id)+'/host-access',{method:'POST'});
            if(provider==='zoom' && hostUrl && meetingUrl(hostUrl)){
              const a=document.createElement('a');a.href=hostUrl;a.target='_blank';a.rel='noopener noreferrer';a.className='tbtn tbtn-a';a.textContent='Открыть Zoom ведущим';box.replaceChildren(a);return;
            }
            if(hostUrl && meetingUrl(hostUrl)){ if(popup){storeMeetStaffAccess(popup.sessionStorage,meeting.meeting_id,{hostKey,hostUrl,authToken});popup.opener=null;popup.location.replace(hostUrl);}else{storeMeetStaffAccess(sessionStorage,meeting.meeting_id,{hostKey,hostUrl,authToken});const a=document.createElement('a');a.href=hostUrl;a.textContent='Войти ведущим';box.replaceChildren(a);} return; }
            box.textContent='Код организатора: '+hostKey+'. В Zoom: Участники → Принять права организатора → введите код. Не отправляйте его клиентам.';
            const copy=document.createElement('button');copy.type='button';copy.className='tbtn';copy.textContent='Копировать код';
            copy.onclick=async()=>{try{await navigator.clipboard.writeText(hostKey);copy.textContent='Код скопирован';}catch{copy.textContent='Скопируйте код вручную';}};box.append(copy);
          }catch(error){popup?.close();box.textContent=error.message;}finally{b.disabled=false;}
        };
      } else {
        container.innerHTML = `<div>${esc(meeting?.error || 'Ссылка встречи ещё не создана.')}</div><button type="button" class="tbtn" data-create>Создать ссылку Zoom</button>`;
        container.querySelector('[data-create]').onclick = async e => {
          e.target.disabled=true;
          try { await api(path,{method:'POST'}); await event(container,taskId,path); }
          catch(error) { container.textContent=error.message; }
        };
      }
    } catch(e) { container.textContent=e.message; }
  }
  async function dealMeetings(container,dealId) {
    if(!container)return;
    try {const data=await api('/deals/'+encodeURIComponent(dealId)+'/meetings');
      for(const m of data.meetings){const row=document.createElement('div');row.style.cssText='padding:12px 0;border-bottom:1px solid var(--b1)';container.append(row);await event(row,m.task_id);}
    }catch(e){container.textContent=e.message;}
  }
  async function syncFirst(dealId){await api('/deals/'+encodeURIComponent(dealId)+'/first-meeting',{method:'POST'});}
  async function dealRoom(container,dealId){
    if(!container)return;
    const path='/deals/'+encodeURIComponent(dealId)+'/room';
    container.textContent='Загружаем постоянную ссылку…';
    try{
      let {meeting}=await api(path);
      if(!meeting)({meeting}=await api(path,{method:'POST'}));
      await event(container,null,path,meeting);
    }catch(e){container.textContent=e.message;}
  }
  async function firstMeeting(container, dealId, date, sync = false) {
    if(sync && date){try{await syncFirst(dealId);}catch(e){if(container)container.textContent=e.message;return;}}
    return dealRoom(container,dealId);
  }
  function created(taskId, error) {
    const dialog=document.createElement('dialog');
    dialog.style.cssText='max-width:560px;width:90%;padding:20px;background:var(--bg2,#fff);color:var(--t1,#111);border:1px solid var(--b1,#ccc);border-radius:12px';
    dialog.innerHTML='<h3>Встреча сохранена в календаре</h3><div data-result></div><button class="tbtn" data-close style="margin-top:18px">Закрыть</button>';
    document.body.append(dialog); dialog.showModal();
    dialog.querySelector('[data-close]').onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();
    api('/tasks/'+encodeURIComponent(taskId),{method:'POST'}).then(()=>event(dialog.querySelector('[data-result]'),taskId)).catch(e=>{dialog.querySelector('[data-result]').textContent=e.message;});
  }
  async function files(container, dealId, canDelete = false) {
    if(!container) return;
    clearTimeout(container._meetRefresh);
    container.textContent='Загружаем материалы встреч…';
    try {
      const {files:loadedRows,canShareVideo}=await api('/files'+(dealId?'?deal='+encodeURIComponent(dealId):''));
      if(!container.isConnected)return;
      const groups=groupMeetingFiles(loadedRows);
      const rows=groups.flatMap(g=>g.files);
      const dateLabel=value=>{const d=new Date(value);return isNaN(d)?'Дата не указана':new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Almaty',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d)+' · Алматы';};
      const isText=f=>/^(VTT|TXT)$/i.test(f.extension||'');
      const isVideo=f=>/^(MP4|WEBM)$/i.test(f.extension||'');
      const fileLabel=f=>isText(f)?'Расшифровка':isVideo(f)?'Видеозапись':f.extension==='JSON'?'Чат и сведения':'Аудио / файл';
      const actions=(f,primary=false)=>`<button type="button" class="tbtn" data-open="${esc(f.id)}">${isText(f)?'Читать расшифровку':isVideo(f)?'Смотреть видео':fileLabel(f)}</button>${isText(f)?` <button type="button" class="tbtn" data-copy-text="${esc(f.id)}">Копировать текст</button>`:''}${primary&&canShareVideo&&isVideo(f)?` <button type="button" class="tbtn" data-share-video="${esc(f.id)}">Ссылка на видео</button>`:''}`;
      container.innerHTML=groups.length?`<h3 style="margin:24px 0 8px">История встреч · ${groups.length}</h3><p style="font-size:13px;color:var(--t3)">Статусы обновляются автоматически. Записи и расшифровки каждой встречи сохраняются отдельно.</p>`+groups.map((g,i)=>{
        const active=g.files.filter(f=>!f.deleted_at&&f.status!=='deleted');
        const transcript=active.find(f=>isText(f)&&f.status==='stored');
        const primary=active.filter(f=>f.status==='stored'&&(isText(f)||isVideo(f)));
        return `<section aria-label="Встреча ${esc(dateLabel(g.date))}" style="margin:16px 0;padding:18px;border:1px solid var(--b1,#ddd);border-radius:14px;background:var(--bg2,#fff)">
          <h4 style="margin:0 0 12px;font-size:16px">${esc(dateLabel(g.date))}</h4>
          ${!dealId?`<p>${esc(g.title)}</p>`:''}
          <div role="status" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px">${meetingProgress(active).split(' · ').map(t=>`<span style="padding:7px 10px;border-radius:8px;background:var(--bg3,#f1f3f7);font-weight:600">${esc(t)}</span>`).join('')}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">${primary.sort((a,b)=>Number(isText(b))-Number(isText(a))).map(f=>actions(f,true)).join('')}</div>
          ${active.filter(f=>f.error).map(f=>`<p role="status" style="color:var(--rd,#a32)">${esc(fileLabel(f))}: ${esc(f.error)}</p>`).join('')}
          ${transcript?`<details ${i===0?'open':''} style="margin-top:16px" data-transcript="${esc(transcript.id)}"><summary style="cursor:pointer;font-weight:600">Текст расшифровки</summary><div data-transcript-content style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:320px;overflow:auto;line-height:1.65;padding-top:12px" role="status">Загружаем текст…</div></details>`:''}
          <details style="margin-top:16px"><summary style="cursor:pointer;color:var(--t3)">Чат, файлы и управление</summary>${active.map(f=>`<div style="padding:10px 0;display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span>${fileLabel(f)}${f.size>1048576?' · '+(f.size/1048576).toFixed(1)+' МБ':''}</span>${f.status==='stored'?actions(f):`<span>${esc(materialStatus(f))}</span>`}${canDelete&&f.status==='stored'?`<button type="button" class="tbtn" data-del="${esc(f.id)}">Удалить файл</button>`:''}${!dealId?`<button type="button" class="tbtn" data-link="${esc(f.id)}">Прикрепить к сделке</button>`:''}</div>`).join('')}</details>
        </section>`;
      }).join(''):'<p style="padding:20px 0">Встреч пока нет. После начала встречи здесь появятся статусы записи и расшифровки.</p>';
      for(const detail of container.querySelectorAll('[data-transcript]')){
        let loaded=false,busy=false;
        const read=async()=>{
          if(!detail.open||loaded||busy)return;busy=true;
          const box=detail.querySelector('[data-transcript-content]');
          try{
            const r=await fetch(base+'/api/zoom/files/'+encodeURIComponent(detail.dataset.transcript),{headers:{Authorization:'Bearer '+await getToken()}});
            if(!r.ok)throw new Error('Не удалось загрузить текст. Закройте и раскройте этот блок для повторной попытки.');
            const text=transcriptText(await r.text());box.textContent=text.trim()||'Файл расшифровки пуст. Текст речи пока не получен.';loaded=true;
          }catch(e){box.textContent=e.message;}finally{busy=false;}
        };
        detail.addEventListener('toggle',read);if(detail.open)void read();
      }
      if(dealId){
        const signature=JSON.stringify(loadedRows);
        const poll=async()=>{
          if(!container.isConnected)return;
          if(document.hidden){container._meetRefresh=setTimeout(poll,rows.some(f=>f.status==='processing')?15000:30000);return;}
          try{
            const next=await api('/files'+(dealId?'?deal='+encodeURIComponent(dealId):''));
            if(JSON.stringify(next.files)!==signature){
              const playing=[...container.querySelectorAll('video,audio')].some(v=>!v.paused);
              if(!playing){await files(container,dealId,canDelete);return;}
            }
          }catch{}
          container._meetRefresh=setTimeout(poll,rows.some(f=>f.status==='processing')?15000:30000);
        };
        container._meetRefresh=setTimeout(poll,rows.some(f=>f.status==='processing')?15000:30000);
      }
      async function preview(f, copyOnly=false) {
        const ext=String(f.extension || '').toUpperCase();
        const dialog=document.createElement('dialog');
        dialog.style.cssText='width:min(900px,92vw);max-height:90vh;overflow:auto;padding:20px;background:var(--bg2,#fff);color:var(--t1,#111);border:1px solid var(--b1,#ccc);border-radius:12px';
        dialog.innerHTML='<h3></h3><div data-content>Загрузка…</div><p data-status role="status"></p><button type="button" class="tbtn" data-close>Закрыть</button>';
        dialog.querySelector('h3').textContent=f.topic || 'Видеовстреча';
        const box=dialog.querySelector('[data-content]'),status=dialog.querySelector('[data-status]');
        document.body.append(dialog);dialog.showModal();
        dialog.querySelector('[data-close]').onclick=()=>dialog.close();
        dialog.onclose=()=>{const media=dialog.querySelector('video,audio');if(media){media.pause();media.removeAttribute('src');media.load();}dialog.remove();};
        try {
          const token=await getToken(),path=base+'/api/zoom/files/'+encodeURIComponent(f.id);
          if(!dialog.open)return;
          const tag=/^(MP4|WEBM)$/.test(ext)?'video':/^(M4A|MP3|WAV)$/.test(ext)?'audio':null;
          if(tag){
            const player=document.createElement(tag);player.controls=true;player.preload='metadata';player.setAttribute('playsinline','');
            player.style.cssText='display:block;width:100%;max-height:65vh;object-fit:contain;background:#111;margin:12px 0';
            player.onerror=()=>{status.textContent='Не удалось воспроизвести запись. Закройте окно и откройте снова, чтобы обновить доступ.';};
            player.src=path+'?auth='+encodeURIComponent(token);box.replaceChildren(player);
          }else if(/^(VTT|TXT|JSON)$/.test(ext)) {
            const r=await fetch(path,{headers:{Authorization:'Bearer '+token}});if(!r.ok)throw new Error('Не удалось прочитать транскрипт');
            const raw=await r.text();if(!dialog.open)return;
            const metadata=ext==='JSON'?JSON.parse(raw):null;
            const text=metadata ? ['Участники: '+(metadata.participants||[]).join(', '), 'Расшифровка: '+(metadata.transcriptStatus==='available'?'сохранена отдельным файлом':metadata.transcriptStatus==='no_speech'?'речь в аудиодорожке не обнаружена':metadata.transcriptStatus==='processing'?'в обработке':'не получена'), '', 'Чат:', ...(metadata.chat||[]).map(m=>m.name+': '+m.text)].join('\n') : ext==='VTT'?transcriptText(raw):raw;
            const pre=document.createElement('pre');pre.style.cssText='max-height:55vh;overflow:auto;white-space:pre-wrap;user-select:text';pre.textContent=text;
            const copy=document.createElement('button');copy.type='button';copy.className='tbtn';copy.textContent='Копировать текст';
            copy.onclick=async()=>{try{await navigator.clipboard.writeText(text);status.textContent='Текст скопирован';}catch{status.textContent='Выделите текст ниже и скопируйте вручную.';const range=document.createRange();range.selectNodeContents(pre);const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);}};
            box.replaceChildren(copy,pre);if(copyOnly)await copy.onclick();
          }else{const a=document.createElement('a');a.href=path+'?auth='+encodeURIComponent(token);a.textContent='Скачать файл';a.target='_blank';a.rel='noopener noreferrer';box.replaceChildren(a);}
        }catch(e){box.textContent=e.message;}
      }
      container.querySelectorAll('[data-open]').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();preview(rows.find(x=>x.id===b.dataset.open));});
      container.querySelectorAll('[data-share-video]').forEach(button=>{
        button.onclick=event=>{
          event.preventDefault();
          event.stopPropagation();
          const dialog=document.createElement('dialog');
          dialog.style.cssText='box-sizing:border-box;width:min(520px,92vw);padding:20px;background:var(--bg2,#fff);color:var(--t1,#111);border:1px solid var(--b1,#ccc);border-radius:12px';
          dialog.innerHTML=`<h3 style="margin-top:0">Ссылка на видеозапись</h3>
            <p>Видео сможет открыть любой получатель ссылки без входа в CRM.</p>
            <div data-share-options hidden>
              <input aria-label="Ссылка на видеозапись" readonly style="box-sizing:border-box;width:100%;padding:8px;margin-bottom:12px">
              <button type="button" class="tbtn" data-copy-link>Копировать ссылку</button>
              <a class="tbtn tbtn-a" target="_blank" rel="noopener noreferrer">Открыть видео ↗</a>
            </div>
            <p data-share-status role="status">Создаём ссылку…</p>
            <button type="button" class="tbtn" data-close-share>Закрыть</button>`;
          const status=dialog.querySelector('[data-share-status]');
          const input=dialog.querySelector('input');
          dialog.querySelector('[data-close-share]').onclick=()=>dialog.close();
          dialog.onclose=()=>dialog.remove();
          document.body.append(dialog);
          dialog.showModal();
          api('/files/'+encodeURIComponent(button.dataset.shareVideo)+'/share',{method:'POST'}).then(({url,expiresAt})=>{
            if(!dialog.open)return;
            const expires=new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Almaty',dateStyle:'long',timeStyle:'short'}).format(expiresAt);
            input.value=url;
            dialog.querySelector('a').href=url;
            dialog.querySelector('[data-share-options]').hidden=false;
            status.textContent='Действует до '+expires+' по Алматы.';
            dialog.querySelector('[data-copy-link]').onclick=async()=>{
              try{await navigator.clipboard.writeText(url);status.textContent='Ссылка скопирована. Действует до '+expires+' по Алматы.';}
              catch{input.focus();input.select();status.textContent='Скопируйте выделенную ссылку. Действует до '+expires+' по Алматы.';}
            };
          }).catch(error=>{status.textContent=error.message;});
        };
      });
      container.querySelectorAll('[data-copy-text]').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();preview(rows.find(x=>x.id===b.dataset.copyText),true);});
      container.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{
        if(!confirm('Удалить этот файл из CRM? Восстановить его здесь будет нельзя.'))return;
        b.disabled=true;
        try{await api('/files/'+encodeURIComponent(b.dataset.del),{method:'DELETE'});await files(container,dealId,canDelete);}catch(e){alert(e.message);b.disabled=false;}
      });
      container.querySelectorAll('[data-link]').forEach(b=>b.onclick=async()=>{
        const chooser=document.createElement('div');
        chooser.innerHTML='<input type="search" placeholder="Название сделки" aria-label="Поиск сделки"><button class="tbtn">Найти</button><div data-results></div>';
        b.after(chooser); b.disabled=true;
        chooser.querySelector('button').onclick=async()=>{
          const results=chooser.querySelector('[data-results]');
          try{
            const q=chooser.querySelector('input').value.trim();if(q.length<2){results.textContent='Введите хотя бы два символа';return;}
            const response=await fetch(base+'/api/list/deals?'+new URLSearchParams({q,pageSize:'20'}),{headers:{Authorization:'Bearer '+await getToken()}});
            if(!response.ok)throw new Error('Не удалось найти сделки');
            const data=await response.json();results.replaceChildren();
            for(const deal of data.items || []){
              const button=document.createElement('button');button.className='tbtn';button.textContent=deal.title || 'Без названия';results.append(button);
              button.onclick=async()=>{try{await api('/files/'+encodeURIComponent(b.dataset.link)+'/link',{method:'POST',body:JSON.stringify({dealId:deal.id || deal.bitrixKey})});await files(container,dealId,canDelete);}catch(e){results.textContent=e.message;}};
            }
            if(!results.children.length)results.textContent='Сделки не найдены';
          }catch(e){results.textContent=e.message;}
        };
      });
    }catch(e){container.textContent=e.message;}
  }
  async function settings() {
    const dialog=document.createElement('dialog');dialog.style.cssText='max-width:720px;width:90%;background:var(--bg2,#fff);color:var(--t1,#111);padding:20px;border:1px solid var(--b1,#ccc);border-radius:12px';
    dialog.innerHTML='<h3>Zoom</h3><div data-status>Проверяем подключение…</div><div data-archive></div><button class="tbtn" data-close>Закрыть</button>';
    document.body.append(dialog);dialog.showModal();dialog.querySelector('[data-close]').onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();
    const box=dialog.querySelector('[data-status]');
    try {
      const s=await api('/status');
      box.innerHTML=`<p>${s.connected?'Аккаунт подключён.':'Аккаунт ещё не подключён.'}</p>${s.admin?`<button class="tbtn" data-connect ${s.configured?'':'disabled'}>${s.connected?'Переподключить':'Подключить Zoom'}</button>`:''}${!s.configured?'<p>Ожидается настройка ключей приложения администратором.</p>':''}
        <p>После проверенного переноса: ${s.trashAfterCopy?'оригиналы перемещаются в корзину Zoom':'очистка Zoom ещё не включена'}.</p>
        <p>Видео, транскрипты и другие материалы хранятся в архиве CRM бессрочно, независимо от этапа сделки. Удаление — только вручную из карточки.</p>`;
      const connect=box.querySelector('[data-connect]');if(connect)connect.onclick=async()=>{connect.disabled=true;try{const r=await api('/connect',{method:'POST'});location.assign(r.url);}catch(e){box.textContent=e.message;}};
      if(s.admin){
        const audit=document.createElement('div');audit.innerHTML='<h4>Проверка переноса</h4><button class="tbtn" data-audit>Проверить все встречи</button> <button class="tbtn" data-retry>Повторить незавершённый перенос</button><div data-result role="status"></div>';box.append(audit);
        const check=async retry=>{const result=audit.querySelector('[data-result]');result.textContent='Проверяем…';for(const b of audit.querySelectorAll('button'))b.disabled=true;
          try{const data=await api('/transfer-audit',{method:retry?'POST':'GET'});result.innerHTML=(retry?'<p>Очередь обновлена. Транскрипты переносятся первыми; недоступные файлы восстанавливаются из корзины.</p>':'')+`<p>Встреч, требующих проверки: ${data.meetings.length}</p>`+data.meetings.map(m=>`<div style="padding:8px 0;border-bottom:1px solid var(--b1)">${esc(m.topic)} · ${esc(m.meeting_id)}<br>${m.transcripts?'Транскрипт сохранён':'Транскрипт ещё не сохранён'} · ожидает файлов: ${m.pending}${m.error?'<br>'+esc(m.error):''}${m.deal_id?`<br><a href="/team.html#deal/${encodeURIComponent(m.deal_id.replace(/^deal_/,''))}">Карточка сделки</a>`:''}</div>`).join('');}catch(e){result.textContent=e.message;}finally{for(const b of audit.querySelectorAll('button'))b.disabled=false;}};
        audit.querySelector('[data-audit]').onclick=()=>check(false);audit.querySelector('[data-retry]').onclick=()=>check(true);
        const host=document.createElement('div');host.innerHTML='<h4>Код организатора для сотрудников</h4><p>Скопируйте действующий шестизначный код из профиля Zoom. Здесь сохраняется существующий код, а не создаётся новый. Он будет доступен сотрудникам с правом изменения сделки или встречи.</p><input type="password" inputmode="numeric" maxlength="6" autocomplete="off" aria-label="Код организатора Zoom"><button type="button" class="tbtn" data-save-host>Сохранить код</button><p data-host-result role="status"></p>';
        box.append(host);host.querySelector('[data-save-host]').onclick=async e=>{const b=e.currentTarget;b.disabled=true;try{await api('/host-key',{method:'POST',body:JSON.stringify({hostKey:host.querySelector('input').value.trim()})});host.querySelector('input').value='';host.querySelector('[data-host-result]').textContent='Код сохранён в зашифрованном виде.';}catch(error){host.querySelector('[data-host-result]').textContent=error.message;}finally{b.disabled=false;}};
      }
      if(s.admin){const archive=dialog.querySelector('[data-archive]');archive.innerHTML='<h4>Записи без привязки к сделке</h4><div data-files></div>';await files(archive.querySelector('[data-files]'),null,true);}
    }catch(e){box.textContent=e.message;}
  }
  return {event,firstMeeting,dealRoom,syncFirst,dealMeetings,created,files,settings};
}
