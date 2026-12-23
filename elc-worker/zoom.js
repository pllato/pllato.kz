import {meetingClientContext} from './meet-client-context.js';
import {isPllatoMeeting,dealRoom,withShortLink} from './meet-crm.js';
import {transcriptDemoTasks} from './transcript-demo-tasks.js';
// Zoom General App: один подключённый организатор, приватные материалы в R2.
// Секреты — только env; OAuth-токены в отдельной таблице, зашифрованы AES-GCM.
const CALLBACK = 'https://pllato-elc-worker.uurraa.workers.dev/api/zoom/callback';
const DAY = 86400000;
const enc = new TextEncoder();
const parse = (v, fallback = {}) => { try { return JSON.parse(v); } catch { return fallback; } };
const now = () => new Date().toISOString();
const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const uid = () => crypto.randomUUID();
const bytes64 = b => btoa(String.fromCharCode(...new Uint8Array(b)));
const from64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export function zoomMeetingPath(id) {
  const s = String(id);
  return s.startsWith('/') || s.includes('//') ? encodeURIComponent(encodeURIComponent(s)) : encodeURIComponent(s);
}
async function schema(env) {
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS zoom_private (k TEXT PRIMARY KEY, v TEXT NOT NULL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS zoom_meetings (
      task_id TEXT PRIMARY KEY, meeting_id TEXT UNIQUE, deal_id TEXT, join_url TEXT,
      topic TEXT, status TEXT NOT NULL DEFAULT 'pending', error TEXT, created_at TEXT NOT NULL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS zoom_files (
      id TEXT PRIMARY KEY, meeting_uuid TEXT NOT NULL, meeting_id TEXT NOT NULL, deal_id TEXT,
      topic TEXT, recording_start TEXT, kind TEXT, extension TEXT, size INTEGER,
      r2_key TEXT, status TEXT NOT NULL DEFAULT 'pending', imported_at TEXT, deleted_at TEXT,
      zoom_deleted_at TEXT, error TEXT, lease_until TEXT, retry_at TEXT, attempts INTEGER DEFAULT 0)`),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS zoom_files_deal ON zoom_files(deal_id)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS zoom_file_notified (file_id TEXT PRIMARY KEY, notified_at TEXT NOT NULL)'),
  ]);
}
async function get(env, k) { return (await env.DB.prepare('SELECT v FROM zoom_private WHERE k=?').bind(k).first())?.v; }
async function put(env, k, v) { await env.DB.prepare('INSERT INTO zoom_private(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(k, v).run(); }
async function key(env) {
  if (!env.ZOOM_CLIENT_SECRET) throw fail('Zoom ещё не настроен администратором', 503);
  return crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', enc.encode(env.ZOOM_CLIENT_SECRET)), 'AES-GCM', false, ['encrypt', 'decrypt']);
}
async function seal(env, value) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(env), enc.encode(JSON.stringify(value)));
  return JSON.stringify({ iv: bytes64(iv), data: bytes64(ciphertext) });
}
async function unseal(env, value) {
  const v = JSON.parse(value);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: from64(v.iv) }, await key(env), from64(v.data))));
}
async function exchange(env, params) {
  const r = await fetch('https://zoom.us/oauth/token', {
    method: 'POST', headers: { Authorization: 'Basic ' + btoa(env.ZOOM_CLIENT_ID + ':' + env.ZOOM_CLIENT_SECRET), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params), signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw fail('Не удалось авторизовать Zoom. Подключите аккаунт повторно.', 502);
  const data = await r.json();
  await put(env, 'tokens', await seal(env, { ...data, expires_at: Date.now() + data.expires_in * 1000 }));
  return data.access_token;
}
async function token(env) {
  const saved = await get(env, 'tokens');
  if (!saved) throw fail('Подключите аккаунт Zoom в календаре', 503);
  const data = await unseal(env, saved);
  if (data.expires_at > Date.now() + 90000) return data.access_token;
  // Атомарная блокировка: Zoom обновляет refresh token при каждом обмене.
  const lease = String(Date.now() + 60000);
  const lock = await env.DB.prepare(`INSERT INTO zoom_private(k,v) VALUES('refresh_lock',?)
    ON CONFLICT(k) DO UPDATE SET v=excluded.v WHERE CAST(zoom_private.v AS INTEGER) < ? RETURNING v`).bind(lease, Date.now()).first();
  if (!lock) throw fail('Zoom обновляет доступ. Повторите через минуту.', 503);
  try { return await exchange(env, { grant_type: 'refresh_token', refresh_token: data.refresh_token }); }
  finally { await env.DB.prepare("DELETE FROM zoom_private WHERE k='refresh_lock' AND v=?").bind(lease).run(); }
}
async function api(env, path, method = 'GET', body) {
  const r = await fetch('https://api.zoom.us/v2' + path, {
    method, headers: { Authorization: 'Bearer ' + await token(env), 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(25000),
  });
  if (!r.ok) {
    const detail=await r.json().catch(()=>({}));
    const code=Number.isFinite(Number(detail.code)) ? Number(detail.code) : 'unknown';
    // Classify errors without persisting Zoom response bodies or credentials.
    const reason=/scope/i.test(String(detail.message||'')) ? 'Недостаточно прав Zoom API (scope); обновите права приложения и подключите Zoom повторно.' : 'Проверьте права приложения и подключение.';
    throw Object.assign(fail(`Zoom API: HTTP ${r.status}, code ${code}. ${reason}`,502),{zoomStatus:r.status,zoomCode:code});
  }
  return r.status === 204 ? {} : r.json();
}
function taskDeal(task) {
  const links = typeof task.crm_links === 'string' ? parse(task.crm_links, []) : task.crmLinks || [];
  return Array.isArray(links) ? links.find(x => typeof x === 'string' && x.startsWith('deal_')) || null : null;
}
function meetingBody(task) {
  const start = new Date(task.start_date_plan || task.startDatePlan || task.deadline);
  const end = new Date(task.end_date_plan || task.endDatePlan);
  const duration = Math.ceil((end - start) / 60000);
  if (isNaN(start) || !Number.isFinite(duration) || duration < 1 || duration > 1440) throw fail('Укажите дату и длительность встречи (до 24 часов)');
  return { topic: String(task.title).slice(0, 200), type: 2, start_time: start.toISOString(), duration, timezone: 'UTC',
    agenda: 'CRM event: ' + task.id, settings: { auto_recording: 'cloud', use_pmi: false, waiting_room: false, join_before_host: true, jbh_time: 0 } };
}
async function applyStaffAdmission(env, meetingId) {
  const path='/meetings/'+encodeURIComponent(meetingId);
  const meeting=await api(env,path);
  if(meeting.status==='started') return false;
  if(meeting.settings?.waiting_room===false && meeting.settings?.join_before_host && meeting.settings?.auto_recording==='cloud'){await put(env,'staff_admission_v1:'+meetingId,'ready');return true;}
  await api(env,path,'PATCH',{settings:{waiting_room:false,join_before_host:true,jbh_time:0,auto_recording:'cloud'}});
  const checked=await api(env,path);
  if(checked.settings?.waiting_room || !checked.settings?.join_before_host) throw fail('Zoom не разрешил вход без организатора. Проверьте ограничения аккаунта.',409);
  await put(env,'staff_admission_v1:'+meetingId,'ready');
  return true;
}
async function syncStaffAdmission(env) {
  const {results}=await env.DB.prepare(`SELECT meeting_id FROM zoom_meetings m WHERE status='ready' AND meeting_id IS NOT NULL AND meeting_id NOT LIKE 'crm-%'
    AND NOT EXISTS(SELECT 1 FROM zoom_private p WHERE p.k='staff_admission_v1:'||m.meeting_id AND (p.v='ready' OR CAST(p.v AS INTEGER)>?))
    ORDER BY created_at DESC LIMIT 3`).bind(Date.now()).all();
  for(const row of results) {
    try { if(!await applyStaffAdmission(env,row.meeting_id)) await put(env,'staff_admission_v1:'+row.meeting_id,String(Date.now()+3600000)); }
    catch(e) { await put(env,'staff_admission_v1:'+row.meeting_id,e.zoomStatus===404?'ready':String(Date.now()+3600000)); }
  }
}
export async function ensureZoomForTask(env, taskId) {
  await schema(env);
  const task = await env.DB.prepare('SELECT * FROM tasks WHERE id=?').bind(taskId).first();
  if (!task || task.mark !== 'zoom_meeting') return null;
  return ensureZoomMeeting(env, task);
}
async function zoomDealRoom(env, dealId) {
  return env.DB.prepare("SELECT * FROM zoom_meetings WHERE task_id=? AND status='ready'").bind('zoom_room:'+dealId).first();
}
async function ensureZoomRoom(env, dealId, title) {
  return createZoomMeeting(env, {id:'zoom_room:'+dealId,title,crmLinks:[dealId]}, true);
}
async function createZoomMeeting(env, task, permanent=false) {
  const taskId=task.id;
  const existing=await env.DB.prepare('SELECT * FROM zoom_meetings WHERE task_id=?').bind(taskId).first();
  if(existing?.meeting_id && existing.status==='ready') return existing;
  if(existing && existing.status!=='pending') throw fail('Создание Zoom требует проверки; повторная комната не создаётся.',409);
  const body=permanent ? {topic:String(task.title).slice(0,200),type:3,agenda:'CRM deal: '+taskDeal(task),
    settings:{auto_recording:'cloud',use_pmi:false,waiting_room:false,join_before_host:true,jbh_time:0}} : meetingBody(task);
  await token(env);
  const claimed=await env.DB.prepare(`INSERT INTO zoom_meetings(task_id,deal_id,topic,status,created_at)
    VALUES(?,?,?,'creating',?) ON CONFLICT(task_id) DO UPDATE SET status='creating',error=NULL
    WHERE zoom_meetings.status='pending' RETURNING task_id`).bind(taskId,taskDeal(task),task.title,now()).first();
  if(!claimed) throw fail('Комната Zoom уже создаётся. Обновите страницу.',409);
  try {
    const z=await api(env,'/users/me/meetings','POST',body);
    const join=new URL(z.join_url);
    if(!/^\d+$/.test(String(z.id)) || join.protocol!=='https:' || !/(^|\.)zoom\.(us|com)$/.test(join.hostname)) throw fail('Zoom вернул некорректную ссылку',502);
    await env.DB.prepare("UPDATE zoom_meetings SET meeting_id=?,join_url=?,status='ready',error=NULL WHERE task_id=?").bind(String(z.id),z.join_url,taskId).run();
    return env.DB.prepare('SELECT * FROM zoom_meetings WHERE task_id=?').bind(taskId).first();
  } catch(e) {
    await env.DB.prepare('UPDATE zoom_meetings SET status=?,error=? WHERE task_id=?').bind([400,401,403,404,429].includes(e.zoomStatus)?'pending':'uncertain',String(e.message).slice(0,250),taskId).run();
    throw e;
  }
}
async function ensureZoomMeeting(env,task) {
  meetingBody(task);
  if(taskDeal(task)) return ensureZoomRoom(env,taskDeal(task),task.title);
  const old=await env.DB.prepare('SELECT * FROM zoom_meetings WHERE task_id=?').bind(task.id).first();
  return createZoomMeeting(env,isPllatoMeeting(old?.meeting_id)?{...task,id:'zoom_replacement:'+task.id}:task);
}
// Convert existing invitations in bounded batches; keep historical Meet rows/files intact.
async function migrateMeetRooms(env) {
  // Leave half of Zoom's daily create/update allowance for real scheduling.
  const budget=await env.DB.prepare("SELECT COUNT(*) AS n FROM zoom_meetings WHERE (task_id LIKE 'zoom_room:%' OR task_id LIKE 'zoom_replacement:%') AND created_at>=?").bind(now().slice(0,10)).first();
  if(budget.n>=50)return;
  const standalone=await env.DB.prepare(`SELECT m.* FROM zoom_meetings m WHERE m.meeting_id LIKE 'crm-%'
    AND m.status='ready' AND m.deal_id IS NULL AND NOT EXISTS(SELECT 1 FROM zoom_meetings z WHERE z.task_id='zoom_replacement:'||m.task_id)
    ORDER BY m.created_at DESC LIMIT 1`).first();
  if(standalone){
    try{await createZoomMeeting(env,{id:'zoom_replacement:'+standalone.task_id,title:standalone.topic},true);budget.n++;}
    catch(e){await put(env,'zoom_restore_error',String(e.message).slice(0,250));return;}
  }

  const {results}=await env.DB.prepare(`SELECT m.deal_id,MAX(m.topic) AS title FROM zoom_meetings m
    WHERE m.meeting_id LIKE 'crm-%' AND m.status='ready' AND m.deal_id IS NOT NULL
    AND NOT EXISTS(SELECT 1 FROM zoom_meetings z WHERE z.task_id='zoom_room:'||m.deal_id)
    GROUP BY m.deal_id ORDER BY MAX(m.created_at) DESC LIMIT 3`).all();
  for(const row of results.slice(0,Math.max(0,50-budget.n))) {
    try { await ensureZoomRoom(env,row.deal_id,row.title); }
    catch(e) { await put(env,'zoom_restore_error',String(e.message).slice(0,250));break; }
  }
}
export async function syncZoomTask(env, taskId, patch, remove = false) {
  await schema(env);
  const m = await env.DB.prepare("SELECT * FROM zoom_meetings WHERE task_id=? AND status='ready'").bind('zoom_replacement:'+taskId).first() || await env.DB.prepare('SELECT * FROM zoom_meetings WHERE task_id=?').bind(taskId).first();
  if (!m?.meeting_id || m.status === 'cancelled') return;
  if(isPllatoMeeting(m.meeting_id)){
    // Cancelling a calendar event never cancels the permanent deal room.
    if(m.deal_id && (await dealRoom(env,m.deal_id))?.meeting_id===m.meeting_id)return;
    if(remove) await env.DB.prepare("UPDATE zoom_meetings SET status='cancelled' WHERE task_id=?").bind(taskId).run();
    else if(patch.title) await env.DB.prepare('UPDATE zoom_meetings SET topic=? WHERE task_id=?').bind(patch.title,taskId).run();
    return;
  }
  if (remove) {
    await api(env, '/meetings/' + m.meeting_id, 'DELETE');
    await env.DB.prepare("UPDATE zoom_meetings SET status='cancelled' WHERE task_id=?").bind(m.task_id).run();
    if(m.task_id!==taskId)await env.DB.prepare("UPDATE zoom_meetings SET status='cancelled' WHERE task_id=?").bind(taskId).run();
    return;
  }
  if (patch.mark && patch.mark !== 'zoom_meeting') throw fail('Сначала отмените Zoom-встречу; тип уже созданной встречи менять нельзя.');
  if (!['title','startDatePlan','endDatePlan','deadline'].some(k => k in patch)) return;
  const task = await env.DB.prepare('SELECT * FROM tasks WHERE id=?').bind(taskId).first();
  const next = { ...task, title: patch.title || task.title,
    start_date_plan: patch.startDatePlan || task.start_date_plan,
    end_date_plan: patch.endDatePlan || task.end_date_plan };
  await api(env, '/meetings/' + m.meeting_id, 'PATCH', meetingBody(next));
}
async function ingest(env, meeting) {
  const linked = await env.DB.prepare('SELECT deal_id FROM zoom_meetings WHERE meeting_id=?').bind(String(meeting.id)).first();
  for (const f of meeting.recording_files || []) {
    if (!f.id || f.status !== 'completed') continue;
    const seconds=(Date.parse(f.recording_end)-Date.parse(f.recording_start))/1000;
    if(Number.isFinite(seconds)&&seconds>0)await put(env,'duration:'+f.id,String(Math.round(seconds)));
    else if(Number(meeting.duration)>0)await put(env,'duration:'+f.id,String(Math.round(Number(meeting.duration)*60)));
    await env.DB.prepare(`INSERT INTO zoom_files(id,meeting_uuid,meeting_id,deal_id,topic,recording_start,kind,extension,size)
      VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET deal_id=COALESCE(zoom_files.deal_id,excluded.deal_id)`)
      .bind(f.id, meeting.uuid, String(meeting.id), linked?.deal_id || null, meeting.topic || '', f.recording_start || meeting.start_time || '', f.recording_type || f.file_type || '', f.file_extension || f.file_type || '', Number(f.file_size || 0)).run();
  }
}
async function scan(env) {
  // По месяцу за проход, курсор хранится: начальная загрузка проходит архив целиком.
  const saved = parse(await get(env, 'scan') || '{}');
  const end = saved.to || now().slice(0,10);
  const from = new Date(Date.parse(end) - 29 * DAY).toISOString().slice(0,10);
  const q = new URLSearchParams({ from, to: end, page_size: '100' });
  if (saved.page) q.set('next_page_token', saved.page);
  const data = await api(env, '/users/me/recordings?' + q);
  for (const meeting of data.meetings || []) await ingest(env, meeting);
  if (data.next_page_token) await put(env, 'scan', JSON.stringify({ to: end, page: data.next_page_token }));
  else {
    // Архив пролистывается помесячно до настроенной нижней границы (по умолчанию до появления Zoom).
    const next = new Date(Date.parse(from) - DAY).toISOString().slice(0,10);
    await put(env, 'scan', JSON.stringify({ to: next < (env.ZOOM_ARCHIVE_FROM || '2011-01-01') ? now().slice(0,10) : next }));
  }
}
async function download(env, file) {
  let remote;
  try {
    const meeting=await api(env,'/meetings/'+zoomMeetingPath(file.meeting_uuid)+'/recordings');
    remote=meeting.recording_files?.find(f=>f.id===file.id);
  } catch(e) { if(e.zoomStatus!==404) throw e; }
  // Some recurring instances appear in the user archive while their UUID
  // endpoint returns 404. Refresh the download URL from the same day's list,
  // matching the exact recording file ID, never just the recurring meeting ID.
  if(!remote) {
    const day=file.recording_start.slice(0,10);
    let page='';
    for(let i=0;i<10;i++) {
      const q=new URLSearchParams({from:day,to:day,page_size:'100'});
      if(page)q.set('next_page_token',page);
      const data=await api(env,'/users/me/recordings?'+q);
      remote=(data.meetings||[]).flatMap(m=>m.recording_files||[]).find(f=>f.id===file.id);
      if(remote || !data.next_page_token)break;
      page=data.next_page_token;
    }
  }
  if (!remote?.download_url || remote.status !== 'completed') {
    // Recover only the exact pending file; never recreate meetings or recover user-deleted CRM files.
    await api(env, '/meetings/' + zoomMeetingPath(file.meeting_uuid) + '/recordings/' + encodeURIComponent(file.id) + '/status', 'PUT', {action:'recover'});
    const recovered = await api(env, '/meetings/' + zoomMeetingPath(file.meeting_uuid) + '/recordings');
    remote = recovered.recording_files?.find(f=>f.id===file.id);
    if (!remote?.download_url || remote.status !== 'completed') throw fail('Восстановление запрошено; ожидаем доступность файла Zoom', 502);
  }
  const duration=(Date.parse(remote.recording_end)-Date.parse(remote.recording_start))/1000;
  if(Number.isFinite(duration)&&duration>0)await put(env,'duration:'+file.id,String(Math.round(duration)));
  let url = new URL(remote.download_url);
  const allowed = u => u.protocol === 'https:' && (u.hostname === 'zoom.us' || u.hostname.endsWith('.zoom.us') || u.hostname.endsWith('.zoom.com'));
  if (!allowed(url)) throw fail('Неожиданный адрес файла Zoom', 502);
  const auth = await token(env);
  let r;
  for (let i = 0; i < 6; i++) {
    r = await fetch(url, { headers: { Authorization: 'Bearer ' + auth }, redirect: 'manual', signal: AbortSignal.timeout(180000) });
    if (![301,302,303,307,308].includes(r.status)) break;
    await r.body?.cancel();
    url = new URL(r.headers.get('Location'), url);
    if (!allowed(url)) throw fail('Неожиданное перенаправление Zoom', 502);
  }
  if (!r.ok || !r.body || /text\/html/.test(r.headers.get('Content-Type') || '')) throw fail('Не удалось скачать файл Zoom', 502);
  const size = Number(remote.file_size);
  if (!size || size > 5 * 1024 ** 3) { await r.body.cancel(); throw fail('Размер файла требует ручного переноса; оригинал сохранён в Zoom'); }
  const r2Key = 'zoom/' + encodeURIComponent(file.id) + '.' + String(file.extension || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
  const type = file.extension === 'MP4' ? 'video/mp4' : file.extension === 'M4A' ? 'audio/mp4' : /VTT|TXT/.test(file.extension) ? 'text/plain; charset=utf-8' : 'application/octet-stream';
  const stored = await env.FILES.put(r2Key, r.body, { httpMetadata: { contentType: type } });
  if (!stored || stored.size !== size) { await env.FILES.delete(r2Key); throw fail('Размер копии не совпал; оригинал сохранён в Zoom', 502); }
  const verified = await env.FILES.head(r2Key);
  if (!verified || verified.size !== size || verified.etag !== stored.etag) throw fail('Копия не прошла проверку', 502);
  await env.DB.prepare("UPDATE zoom_files SET r2_key=?,size=?,status='stored',imported_at=?,error=NULL,lease_until=NULL WHERE id=? AND deleted_at IS NULL")
    .bind(r2Key, size, now(), file.id).run();
}
async function meetingSafeToTrash(env, file) {
  // Zoom can move a recording container to Trash after its media files are removed.
  // Require a durable transcript and every known file before removing any original.
  const remote = await api(env, '/meetings/' + zoomMeetingPath(file.meeting_uuid) + '/recordings');
  await ingest(env, {...remote, id:file.meeting_id, uuid:file.meeting_uuid});
  if ((remote.recording_files || []).some(f=>f.status && f.status!=='completed')) return false;
  const {results:files}=await env.DB.prepare('SELECT * FROM zoom_files WHERE meeting_uuid=?').bind(file.meeting_uuid).all();
  if (!files.some(f=>/transcript/i.test(f.kind || '') && f.status==='stored' && !f.deleted_at)) return false;
  for (const f of files) {
    if (f.deleted_at || f.status==='deleted') return false;
    if (f.status!=='stored' || !f.r2_key || !f.imported_at || !(f.size>0)) return false;
    const saved=await env.FILES.head(f.r2_key);
    if (!saved || saved.size!==f.size) return false;
  }
  return true;
}
async function trashOriginal(env, file) {
  // Удаляем конкретный файл, а не всю встречу: транскрипт может появиться позже.
  if (file.status !== 'stored' || file.deleted_at || !file.imported_at || !file.r2_key || !(file.size > 0)) throw fail('Перенос не подтверждён: оригинал оставлен в Zoom');
  const object = await env.FILES.head(file.r2_key);
  if (!object || object.size !== file.size) throw fail('Копия отсутствует: оригинал оставлен в Zoom');
  await api(env, '/meetings/' + zoomMeetingPath(file.meeting_uuid) + '/recordings/' + encodeURIComponent(file.id) + '?action=trash', 'DELETE');
  await env.DB.prepare('UPDATE zoom_files SET zoom_deleted_at=?,error=NULL,retry_at=NULL WHERE id=?').bind(now(), file.id).run();
}
export async function notifyZoomFiles(env, notify) {
  if (!notify) return;
  const {results}=await env.DB.prepare(`SELECT f.*, d.title AS deal_title,d.responsible_uid,d.created_by_uid
    FROM zoom_files f JOIN deals d ON d.id=f.deal_id
    WHERE f.status='stored' AND f.kind!='chat_metadata' AND NOT EXISTS (SELECT 1 FROM zoom_file_notified n WHERE n.file_id=f.id)
    ORDER BY f.imported_at LIMIT 30`).all();
  for (const f of results) {
    const recipients=[...new Set([f.responsible_uid,f.created_by_uid].filter(Boolean))];
    if(!recipients.length)continue;
    const kind=/transcript/i.test(f.kind) ? 'transcript' : /MP4|WEBM/i.test(f.extension) ? 'video' : 'files';
    const provider=isPllatoMeeting(f.meeting_id)?'Pllato Meet':'Zoom';
    const title=kind==='transcript'?provider+': транскрипт готов':kind==='video'?provider+': запись готова':provider+': материалы готовы';
    let done=true;
    for(const uid of recipients) {
      const id='zoom_ready:'+encodeURIComponent(f.meeting_uuid)+':'+kind+':'+uid;
      const result=await notify(env,{id,uid,type:'zoom_ready',title,body:f.deal_title || f.topic,
        link:'/team.html#deal/'+encodeURIComponent(f.deal_id.replace(/^deal_/,'')),entityType:'deals',entityId:f.deal_id});
      if(!result)done=false;
    }
    if(done)await env.DB.prepare('INSERT OR IGNORE INTO zoom_file_notified VALUES(?,?)').bind(f.id,now()).run();
  }
}
export async function processZoomJobs(env, notify) {
  await schema(env);
  if (!env.ZOOM_CLIENT_ID || !env.ZOOM_CLIENT_SECRET || !await get(env,'tokens')) { await notifyZoomFiles(env,notify); return; }
  // Общая аренда защищает перенос/удаление от двух параллельных cron.
  const lease = String(Date.now() + 20 * 60000);
  const locked = await env.DB.prepare(`INSERT INTO zoom_private(k,v) VALUES('job_lock',?) ON CONFLICT(k)
    DO UPDATE SET v=excluded.v WHERE CAST(zoom_private.v AS INTEGER) < ? RETURNING v`).bind(lease, Date.now()).first();
  if (!locked) return;
  try {
    if (env.ZOOM_TRASH_AFTER_COPY === 'true') {
      const {results}=await env.DB.prepare("SELECT * FROM zoom_files WHERE status='stored' AND deleted_at IS NULL AND imported_at IS NOT NULL AND r2_key IS NOT NULL AND size>0 AND zoom_deleted_at IS NULL AND meeting_id NOT LIKE 'crm-%' AND (retry_at IS NULL OR retry_at<=?) ORDER BY size DESC,id LIMIT 10").bind(now()).all();
      const verifiedMeetings=new Map();
      for (const f of results) {
        try {
          if(!verifiedMeetings.has(f.meeting_uuid))verifiedMeetings.set(f.meeting_uuid,await meetingSafeToTrash(env,f));
          if(verifiedMeetings.get(f.meeting_uuid))await trashOriginal(env, f);
        }
        catch(e) { await env.DB.prepare('UPDATE zoom_files SET error=?,retry_at=? WHERE id=?').bind(String(e.message).slice(0,250), new Date(Date.now()+3600000).toISOString(),f.id).run(); }
      }
    }
    await migrateMeetRooms(env);
    await syncStaffAdmission(env);
    if (Date.now() - Number(await get(env, 'last_scan') || 0) > 5 * 60000) {
      // Свежие записи проверяем независимо от движения по старому архиву.
      const recent = await api(env, '/users/me/recordings?' + new URLSearchParams({from:new Date(Date.now()-7*DAY).toISOString().slice(0,10),to:now().slice(0,10),page_size:'100'}));
      for (const meeting of recent.meetings || []) await ingest(env,meeting);
      await scan(env); await put(env, 'last_scan', String(Date.now()));
    }
    const f = await env.DB.prepare("SELECT * FROM zoom_files WHERE status='pending' AND (retry_at IS NULL OR retry_at<=?) ORDER BY CASE WHEN kind LIKE '%transcript%' THEN 0 ELSE 1 END, COALESCE(retry_at,'') ASC, recording_start DESC LIMIT 1").bind(now()).first();
    if (f) {
      try { await download(env, f); }
      catch(e) { await env.DB.prepare('UPDATE zoom_files SET error=?,attempts=attempts+1,retry_at=? WHERE id=?').bind(String(e.message).slice(0,250), new Date(Date.now() + Math.min(360, 2 ** Math.min(f.attempts,8)) * 60000).toISOString(),f.id).run(); }
    }
    await notifyZoomFiles(env,notify);


  } finally { await env.DB.prepare("DELETE FROM zoom_private WHERE k='job_lock' AND v=?").bind(lease).run(); }
}
async function webhook(request, env) {
  if (!env.ZOOM_WEBHOOK_SECRET) throw fail('Webhook not configured',503);
  const raw = await request.text();
  if (raw.length > 1000000) throw fail('Payload too large',413);
  const stamp = request.headers.get('x-zm-request-timestamp');
  if (!stamp || Math.abs(Date.now()/1000 - Number(stamp)) > 300) throw fail('Invalid timestamp',401);
  const k = await crypto.subtle.importKey('raw',enc.encode(env.ZOOM_WEBHOOK_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
  const signature = request.headers.get('x-zm-signature') || '';
  const hex = signature.replace(/^v0=/,'');
  if (!/^[a-f0-9]{64}$/i.test(hex) || !await crypto.subtle.verify('HMAC',k,Uint8Array.from(hex.match(/../g),h=>parseInt(h,16)),enc.encode('v0:'+stamp+':'+raw))) throw fail('Invalid signature',401);
  const data = JSON.parse(raw);
  if (data.event === 'endpoint.url_validation') {
    const plainToken = data.payload.plainToken;
    const digest = new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(plainToken)));
    return Response.json({plainToken,encryptedToken:Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')});
  }
  if (['recording.completed','recording.transcript_completed'].includes(data.event)) {
    const obj = data.payload?.object;
    if (obj?.uuid) await ingest(env,obj);
  }
  return Response.json({ok:true});
}
const fileTypes = {
  WEBM:'video/webm', MP4:'video/mp4', M4A:'audio/mp4', MP3:'audio/mpeg', WAV:'audio/wav',
  JSON:'application/json; charset=utf-8', VTT:'text/plain; charset=utf-8', TXT:'text/plain; charset=utf-8',
};
const isStoredVideo = file => file?.status === 'stored' && !file.deleted_at && Boolean(file.r2_key)
  && /^(MP4|WEBM)$/i.test(file.extension);
const hexBytes = bytes => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
async function recordingShareKey(token) {
  return 'video-share:' + hexBytes(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(token))));
}
export async function shareZoomRecording(env, file, expiresAt) {
  if (!isStoredVideo(file) || !await env.FILES.head(file.r2_key)) throw fail('Видеозапись недоступна',404);
  const token = hexBytes(crypto.getRandomValues(new Uint8Array(32)));
  await put(env, await recordingShareKey(token), JSON.stringify({ fileId:file.id, objectKey:file.r2_key, expiresAt }));
  return new URL('/api/zoom/watch/' + token, CALLBACK).href;
}
async function streamRecording(request, env, file, headers) {
  const head = request.method === 'HEAD';
  let object;
  try {
    object = head ? await env.FILES.head(file.r2_key) : await env.FILES.get(file.r2_key, {range:request.headers});
  } catch (error) {
    if (request.headers.has('Range') && /\(10039\)$/.test(error.message)) {
      headers.set('Content-Range', 'bytes */' + file.size);
      return new Response(null, {status:416, headers});
    }
    throw error;
  }
  if (!object) throw fail('Файл отсутствует',404);
  object.writeHttpMetadata(headers);
  headers.set('Cache-Control','private, no-store');
  headers.set('Accept-Ranges','bytes');
  headers.set('ETag', object.httpEtag);
  headers.set('X-Content-Type-Options','nosniff');
  const mime = fileTypes[String(file.extension).toUpperCase()];
  if (mime) headers.set('Content-Type',mime);
  headers.set('Content-Disposition','inline');
  headers.set('Content-Length',String(object.range?.length ?? object.size));
  if (object.range) headers.set('Content-Range', `bytes ${object.range.offset}-${object.range.offset+object.range.length-1}/${object.size}`);
  return new Response(head ? null : object.body,{status:object.range?206:200,headers});
}
async function openSharedRecording(request, env, token, media) {
  const headers = new Headers({
    'Cache-Control':'private, no-store',
    'Referrer-Policy':'no-referrer',
    'X-Robots-Tag':'noindex, nofollow, noarchive',
    'X-Content-Type-Options':'nosniff',
    'Content-Security-Policy':"default-src 'none'; media-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  });
  const share = parse(await get(env, await recordingShareKey(token)), null);
  const file = share?.expiresAt > Date.now() && await env.DB.prepare(
    'SELECT id,r2_key,extension,status,deleted_at,size FROM zoom_files WHERE id=? AND r2_key=?'
  ).bind(share.fileId,share.objectKey).first();
  if (!isStoredVideo(file)) {
    headers.set('Content-Type','text/plain; charset=utf-8');
    return new Response(request.method === 'HEAD' ? null : 'Запись недоступна или срок ссылки истёк.',{status:404,headers});
  }
  if (media) {
    try { return await streamRecording(request,env,file,headers); }
    catch (error) {
      if (error.status !== 404) throw error;
      return new Response(null,{status:404,headers});
    }
  }
  headers.set('Content-Type','text/html; charset=utf-8');
  return new Response(request.method === 'HEAD' ? null : `<!doctype html>
<html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Запись встречи · Pllato</title>
<style>
body{margin:0;background:#f6f5f1;color:#172033;font:16px system-ui,sans-serif}
main{max-width:960px;margin:0 auto;padding:clamp(16px,5vw,44px)}
p{margin:0;color:#646b7b}h1{font-size:clamp(24px,5vw,36px);margin:8px 0 20px}
video{display:block;width:100%;aspect-ratio:16/9;max-height:78dvh;background:#111;border-radius:12px}
</style>
<main><p>Pllato</p><h1>Запись встречи</h1><video controls playsinline preload="metadata"
  aria-label="Запись встречи" src="/api/zoom/watch/${token}/media"></video></main></html>`, {headers});
}
export async function handleZoomRequest(request, env, deps) {
  const { json, requireAuthFlexible, resolveCanonicalUser, dealAccessSql, canEditRecord } = deps;
  const url = new URL(request.url), path = url.pathname.replace('/api/zoom','');
  try {
    const watch = path.match(/^\/watch\/([0-9a-f]{64})(\/media)?$/);
    if (watch && ['GET','HEAD'].includes(request.method)) {
      return await openSharedRecording(request,env,watch[1],Boolean(watch[2]));
    }
    await schema(env);
    const publicRoom=path.match(/^\/public-room\/(d[a-f0-9]{12,32}|crm-[a-f0-9-]{36})$/);
    if(publicRoom && request.method==='GET'){
      const row=publicRoom[1].startsWith('crm-') ? await env.DB.prepare("SELECT meeting_id,deal_id,task_id FROM zoom_meetings WHERE meeting_id=? AND status='ready'").bind(publicRoom[1]).first() : await env.DB.prepare("SELECT m.meeting_id,m.deal_id,m.task_id FROM zoom_private p JOIN zoom_meetings m ON m.meeting_id=p.v WHERE p.k=? AND m.status='ready'").bind('pmeet-link:'+publicRoom[1]).first();
      const zoom=row?.deal_id?await zoomDealRoom(env,row.deal_id):row?await env.DB.prepare("SELECT * FROM zoom_meetings WHERE task_id=? AND status='ready'").bind('zoom_replacement:'+row.task_id).first():null;
      const response=json(row?{room:row.meeting_id,...(zoom?{joinUrl:zoom.join_url,provider:'zoom'}:{})}:{error:'Встреча не найдена'},row?200:404,request);
      response.headers.set('Cache-Control','no-store');return response;
    }
    if (path === '/webhook' && request.method === 'POST') return await webhook(request,env);
    if (path === '/callback') {
      const state = url.searchParams.get('state');
      const row = state && await env.DB.prepare("DELETE FROM zoom_private WHERE k=? RETURNING v").bind('state:'+state).first();
      if (!row || Number(row.v) < Date.now()) throw fail('Ссылка подключения истекла. Начните подключение из CRM.',403);
      if (!url.searchParams.get('code')) throw fail('Подключение Zoom отменено');
      await exchange(env,{grant_type:'authorization_code',code:url.searchParams.get('code'),redirect_uri:CALLBACK});
      return Response.redirect('https://pllato.kz/team.html#calendar',302);
    }
    const auth = await requireAuthFlexible(request,env);
    if (auth.error) return json({error:auth.error},auth.status,request);
    const me = await resolveCanonicalUser(env,auth.claims);
    const admin = me.role === 'admin';
    const allPipelines = admin && me.orgPerms?.isDirector === true && me.orgPerms.pipelineIds === null;
    if(path==='/demo-tasks'){await deps.ensureQualRecordingsTable(env);const result=await transcriptDemoTasks(request,env,{me,dealAccessSql,canEditRecord});return json(await result.json(),result.status,request);}
    if (path === '/status') return json({configured:!!(env.ZOOM_CLIENT_ID && env.ZOOM_CLIENT_SECRET),connected:!!await get(env,'tokens'),admin,trashAfterCopy:env.ZOOM_TRASH_AFTER_COPY==='true',archivePolicy:'indefinite'},200,request);
    if(path==='/transfer-audit' && ['GET','POST'].includes(request.method)) {
      if(!allPipelines)throw fail('Проверка архива доступна администратору',403);
      if(request.method==='POST') {
        await env.DB.prepare("UPDATE zoom_files SET retry_at=NULL WHERE status='pending' AND deleted_at IS NULL").run();
        await put(env,'last_scan','0');
      }
      const {results}=await env.DB.prepare(`SELECT f.meeting_uuid,f.meeting_id,f.deal_id,MAX(f.topic) AS topic,
        SUM(CASE WHEN f.status='pending' THEN 1 ELSE 0 END) AS pending,
        SUM(CASE WHEN f.kind LIKE '%transcript%' AND f.status='stored' AND f.deleted_at IS NULL THEN 1 ELSE 0 END) AS transcripts,
        MAX(CASE WHEN f.status='pending' THEN f.error END) AS error
        FROM zoom_files f WHERE f.deleted_at IS NULL GROUP BY f.meeting_uuid,f.deal_id
        HAVING pending>0 OR transcripts=0 ORDER BY MAX(f.recording_start) DESC LIMIT 500`).all();
      return json({meetings:results,queued:request.method==='POST'},200,request);
    }
    if (path === '/connect' && request.method === 'POST') {
      if (!admin) throw fail('Подключение доступно администратору',403);
      if (!env.ZOOM_CLIENT_ID || !env.ZOOM_CLIENT_SECRET) throw fail('Администратору нужно настроить ключи Zoom',503);
      const state = uid(); await put(env,'state:'+state,String(Date.now()+600000));
      return json({url:'https://zoom.us/oauth/authorize?'+new URLSearchParams({response_type:'code',client_id:env.ZOOM_CLIENT_ID,redirect_uri:CALLBACK,state})},200,request);
    }
    const canReadDeal = async id => {
      const access=dealAccessSql(me);
      return !!await env.DB.prepare('SELECT id FROM deals WHERE id=?'+access.where).bind(id,...access.params).first();
    };
    const clientContext=path.match(/^\/meetings\/(crm-[a-f0-9-]{36})\/client-context$/);
    if(clientContext && request.method==='GET') {
      const client=await meetingClientContext(env,clientContext[1],me,canReadDeal);
      const response=json({client},200,request);
      response.headers.set('Cache-Control','private, no-store');
      return response;
    }
    if(path==='/host-key' && request.method==='POST') {
      if(!admin) throw fail('Только администратор может настроить код организатора',403);
      const body=await request.json();
      if(typeof body.hostKey!=='string' || !/^\d{6}$/.test(body.hostKey)) throw fail('Введите действующий шестизначный код организатора из профиля Zoom');
      await put(env,'host_key',await seal(env,{value:body.hostKey}));
      return json({ok:true},200,request);
    }
    const hostAccess=path.match(/^\/meetings\/([^/]+)\/host-access$/);
    if(hostAccess && request.method==='POST') {
      const meetingId=decodeURIComponent(hostAccess[1]);
      const meeting=await env.DB.prepare("SELECT * FROM zoom_meetings WHERE meeting_id=? AND status='ready'").bind(meetingId).first();
      if(!meeting) throw fail('Встреча не найдена',404);
      const allowed=meeting.deal_id
        ? await canReadDeal(meeting.deal_id) && (isPllatoMeeting(meetingId) ? ['admin','manager','agent'].includes(me.role) : await canEditRecord(env,me,'deals',meeting.deal_id))
        : await canEditRecord(env,me,'tasks',meeting.task_id.replace(/^zoom_replacement:/,''));
      if(!allowed) throw fail('Нет права управления этой встречей',403);
      if(isPllatoMeeting(meetingId)){
        const hostKey=await get(env,'pmeet-host:'+meetingId);
        if(!hostKey) throw fail('Не найден доступ ведущего',409);
        const linked=await withShortLink(env,meeting);
        const response=json({hostUrl:linked.join_url,hostKey},200,request);
        response.headers.set('Cache-Control','private, no-store');return response;
      }
      const saved=await get(env,'host_key');
      const hostKey=saved?(await unseal(env,saved)).value:env.ZOOM_HOST_KEY;
      if(!/^\d{6}$/.test(hostKey||'')) {
        // Zoom issues a short-lived organizer URL. Never store it or return it to guests.
        const remote=await api(env,'/meetings/'+encodeURIComponent(meetingId));
        let start;try{start=new URL(remote.start_url);}catch{}
        if(!start || start.protocol!=='https:' || !/(^|\.)zoom\.(us|com)$/.test(start.hostname) || start.username || start.password) throw fail('Zoom не вернул вход организатора. Войдите в оплаченный аккаунт Zoom.',409);
        const response=json({hostUrl:start.href,provider:'zoom'},200,request);
        response.headers.set('Cache-Control','private, no-store');return response;
      }
      // Guests may already be inside a join-before-host meeting. They still
      // need the key to claim host, but we must not change a live meeting.
      await applyStaffAdmission(env,meetingId);
      const response=json({hostKey},200,request);
      response.headers.set('Cache-Control','private, no-store');
      return response;
    }
    if(path==='/deal-status' && request.method==='POST') {
      const body=await request.json();
      const ids=Array.isArray(body.ids)?[...new Set(body.ids.filter(x=>typeof x==='string'))].slice(0,100):[];
      if(!ids.length)return json({deals:[]},200,request);
      const access=dealAccessSql(me);
      const {results}=await env.DB.prepare(`SELECT deal_id,COUNT(*) AS files,
        SUM(CASE WHEN status='stored' AND extension IN ('MP4','WEBM') THEN 1 ELSE 0 END) AS videos,
        SUM(CASE WHEN status='stored' AND kind LIKE '%transcript%' THEN 1 ELSE 0 END) AS transcripts,
        SUM(CASE WHEN status='processing' THEN 1 ELSE 0 END) AS processing
        FROM zoom_files WHERE status IN ('stored','processing') AND deal_id IN
        (SELECT id FROM deals WHERE id IN (SELECT value FROM json_each(?))${access.where}) GROUP BY deal_id`).bind(JSON.stringify(ids),...access.params).all();
      return json({deals:results},200,request);
    }
    if (path === '/archive' && request.method === 'GET') {
      const access=dealAccessSql(me);
      const q=(url.searchParams.get('q')||'').trim().slice(0,150);
      const page=Math.max(1,Math.min(100000,parseInt(url.searchParams.get('page')||'1',10)||1));
      const params=allPipelines?[]:[...access.params];
      const visible=allPipelines?'1=1':`f.deal_id IN (SELECT id FROM deals WHERE 1=1${access.where})`;
      const search=q?" AND (instr(lower(f.topic),lower(?))>0 OR instr(lower(d.title),lower(?))>0 OR instr(f.meeting_id,?)>0 OR instr(f.recording_start,?)>0)":'';
      if(q)params.push(q,q,q,q);
      const source=`FROM zoom_files f LEFT JOIN deals d ON d.id=f.deal_id WHERE f.deleted_at IS NULL AND ${visible}${search}`;
      const total=await env.DB.prepare(`SELECT COUNT(*) AS total FROM (SELECT f.meeting_uuid,f.deal_id ${source} GROUP BY f.meeting_uuid,f.deal_id)`).bind(...params).first();
      const {results}=await env.DB.prepare(`SELECT f.meeting_uuid,f.meeting_id,f.deal_id,MAX(f.topic) AS topic,MAX(d.title) AS deal_title,MIN(f.recording_start) AS recording_start,
        json_group_array(json_object('id',f.id,'extension',f.extension,'kind',f.kind,'status',f.status,'size',f.size)) AS files
        ${source} GROUP BY f.meeting_uuid,f.deal_id ORDER BY recording_start DESC,f.meeting_uuid DESC LIMIT 25 OFFSET ?`).bind(...params,(page-1)*25).all();
      const response=json({meetings:results.map(row=>({...row,files:parse(row.files,[])})),total:total.total,page,pageSize:25},200,request);
      response.headers.set('Cache-Control','private, no-store');return response;
    }
    if (path === '/files' && request.method === 'GET') {
      const deal = url.searchParams.get('deal');
      if (deal ? !await canReadDeal(deal) : !admin) throw fail('Нет доступа',403);
      const {results}=await env.DB.prepare(`SELECT id,meeting_uuid,meeting_id,topic,recording_start,kind,extension,size,status,imported_at,deleted_at,error FROM zoom_files WHERE ${deal?'deal_id=?':'deal_id IS NULL'} ORDER BY recording_start DESC LIMIT 500`).bind(...(deal?[deal]:[])).all();
      const canShareVideo = admin || Boolean(deal && await canEditRecord(env,me,'deals',deal));
      return json({files:results,canShareVideo},200,request);
    }
    const dealMeetings=path.match(/^\/deals\/([^/]+)\/meetings$/);
    if (dealMeetings && request.method==='GET') {
      const id=decodeURIComponent(dealMeetings[1]);
      if(!await canReadDeal(id)) throw fail('Нет доступа к сделке',403);
      const {results}=await env.DB.prepare("SELECT m.task_id,t.title FROM zoom_meetings m JOIN tasks t ON t.id=m.task_id WHERE m.deal_id=? AND m.status!='cancelled' ORDER BY t.start_date_plan DESC LIMIT 100").bind(id).all();
      return json({meetings:results},200,request);
    }
    const roomMatch=path.match(/^\/deals\/([^/]+)\/room$/);
    if(roomMatch){
      const id=decodeURIComponent(roomMatch[1]);
      if(!['admin','manager','agent'].includes(me.role) || !await canReadDeal(id)) throw fail('Нет доступа к сделке',403);
      if(!['GET','POST'].includes(request.method))throw fail('Method not allowed',405);
      const meeting=request.method==='POST'
        ? await ensureZoomRoom(env,id,(await env.DB.prepare('SELECT title FROM deals WHERE id=?').bind(id).first())?.title||'Встреча по сделке')
        : await zoomDealRoom(env,id);
      const response=json({meeting},200,request);response.headers.set('Cache-Control','private, no-store');return response;
    }
    const firstMatch = path.match(/^\/deals\/([^/]+)\/first-meeting$/);
    if (firstMatch) {
      const dealId = decodeURIComponent(firstMatch[1]);
      if (!await canReadDeal(dealId)) throw fail('Нет доступа к сделке',403);
      const taskId = 'first_zoom:' + dealId;
      const existing = await zoomDealRoom(env,dealId) || await env.DB.prepare('SELECT * FROM zoom_meetings WHERE task_id=?').bind(taskId).first();
      if (request.method === 'GET') {
        const deal=await env.DB.prepare('SELECT title,custom_fields FROM deals WHERE id=?').bind(dealId).first();
        const date=parse(deal.custom_fields).firstZoomAt;
        return json({meeting:existing ? {...existing,topic:'Первая видеовстреча: '+deal.title,start_time:date ? (/(?:Z|[+-]\d{2}:\d{2})$/.test(date)?date:date+'+05:00') : null} : null},200,request);
      }
      if (request.method !== 'POST') throw fail('Method not allowed',405);
      if (!await canEditRecord(env,me,'deals',dealId)) throw fail('Нет права изменения сделки',403);
      const deal = await env.DB.prepare('SELECT title,custom_fields FROM deals WHERE id=?').bind(dealId).first();
      const date = parse(deal.custom_fields).firstZoomAt;
      if (!date) throw fail('Сначала укажите дату первой Zoom-встречи');
      // Legacy CRM date fields use Almaty wall time without an offset.
      const start = new Date(/(?:Z|[+-]\d{2}:\d{2})$/.test(date) ? date : date + '+05:00');
      if (isNaN(start)) throw fail('Некорректная дата встречи');
      const task = {id:taskId,title:'Первая видеовстреча: '+deal.title,mark:'zoom_meeting',crmLinks:[dealId],
        start_date_plan:start.toISOString(),end_date_plan:new Date(+start+3600000).toISOString()};
      return json({meeting:await ensureZoomRoom(env,dealId,task.title)},200,request);
    }
    const fileMatch=path.match(/^\/files\/([^/]+)(?:\/(link|share))?$/);
    if (fileMatch) {
      const f=await env.DB.prepare('SELECT * FROM zoom_files WHERE id=?').bind(decodeURIComponent(fileMatch[1])).first();
      if (!f) throw fail('Файл не найден',404);
      if (f.deal_id ? !await canReadDeal(f.deal_id) : !admin) throw fail('Нет доступа',403);
      if (fileMatch[2] === 'share') {
        if (request.method !== 'POST') throw fail('Method not allowed',405);
        if (!admin && !await canEditRecord(env,me,'deals',f.deal_id)) throw fail('Нет права делиться записью',403);
        const expiresAt = Date.now() + 7 * DAY;
        const shareUrl = await shareZoomRecording(env, f, expiresAt);
        const response = json({url:shareUrl,expiresAt},201,request);
        response.headers.set('Cache-Control','private, no-store');
        return response;
      }
      if (fileMatch[2] === 'link' && request.method==='POST') {
        if (!admin) throw fail('Только администратор может привязывать архив',403);
        const {dealId}=await request.json();
        if (!dealId || !await canReadDeal(dealId)) throw fail('Сделка не найдена',404);
        await env.DB.prepare('UPDATE zoom_files SET deal_id=? WHERE meeting_uuid=? AND deal_id IS NULL').bind(dealId,f.meeting_uuid).run();
        return json({ok:true},200,request);
      }
      if (fileMatch[2]) throw fail('Method not allowed',405);
      if (request.method==='DELETE') {
        if (!admin && !await canEditRecord(env,me,'deals',f.deal_id)) throw fail('Нет права удаления',403);
        if (f.status !== 'stored') throw fail('Удаление доступно после завершения переноса',409);
        await env.FILES.delete(f.r2_key);
        await env.DB.prepare("UPDATE zoom_files SET status='deleted',deleted_at=?,r2_key=NULL WHERE id=?").bind(now(),f.id).run();
        return json({ok:true},200,request);
      }
      if (request.method==='GET') {
        if(f.status!=='stored') throw fail('Файл ещё не перенесён или удалён',410);
        return await streamRecording(request,env,f,new Headers(deps.corsHeaders(request)));
      }
    }
    const taskMatch=path.match(/^\/tasks\/([^/]+)$/);
    if(taskMatch) {
      const id=decodeURIComponent(taskMatch[1]);
      const t=await env.DB.prepare('SELECT * FROM tasks WHERE id=?').bind(id).first();
      if(!t) throw fail('Событие не найдено',404);
      const linkedDeal=taskDeal(t);
      if (linkedDeal && !await canReadDeal(linkedDeal)) throw fail('Нет доступа к связанной сделке',403);
      const editable=await canEditRecord(env,me,'tasks',id);
      if (!editable && !t.event_public) throw fail('Нет доступа к событию',403);
      if(request.method==='POST') {
        if(!editable) throw fail('Нет права изменения',403);
        const deal=taskDeal(t); if(deal && !await canReadDeal(deal)) throw fail('Нет доступа к сделке',403);
        return json({meeting:await ensureZoomForTask(env,id)},200,request);
      }
      const m=(linkedDeal && await zoomDealRoom(env,linkedDeal)) || await env.DB.prepare("SELECT * FROM zoom_meetings WHERE task_id=? AND status='ready'").bind('zoom_replacement:'+id).first() || await env.DB.prepare('SELECT meeting_id,join_url,status,error FROM zoom_meetings WHERE task_id=?').bind(id).first();
      return json({meeting:m ? {...m,topic:t.title,start_time:t.start_date_plan || t.deadline} : null},200,request);
    }
    throw fail('Not found',404);
  }catch(e){return json({error:e.message},e.status||500,request);}
}
