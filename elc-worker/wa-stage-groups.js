import { pllatoOnlyWhatsApp, PLLATO_GREEN_CHANNEL, waInstanceAllowed } from './wa-user-scope.js';
import { greenApiHost } from './green-api-host.js';
import { requiredGroupAdmins, groupParticipantAllowed } from './wa-channel-policy.js';
import {clientGroupSchema,clientGroupPhones,readClientGroups,requestClientGroupRefresh} from './wa-client-groups.js';
export const groupWelcome = 'Добро пожаловать в Pllato! 👋\nМы — студия разработки программного обеспечения. Создаём CRM-системы, сайты и приложения для бизнеса.\n\nВ этом чате будем обсуждать ваш проект, согласовывать задачи и материалы, делиться результатами и решать рабочие вопросы.\n\nРады сотрудничеству!';
const parse=(s,fallback)=>{try{return JSON.parse(s)||fallback;}catch{return fallback;}};
const changed=r=>Number(r.meta?.changes ?? r.changes ?? 0)>0;
const inviteUrl=s=>/^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+$/.test(s||'')?s:'';
export function groupPhone(value){let p=String(value||'').replace(/\D/g,'');if(p.length===11&&p[0]==='8')p='7'+p.slice(1);return /^\d{10,15}$/.test(p)?p:null;}
export function groupName(name,date=new Date()){
 const day=new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Almaty',day:'2-digit',month:'2-digit',year:'numeric'}).format(date);
 const suffix=' - Pllato IT разработка - CRM - '+day;
 return (String(name||'').trim()||'Клиент').slice(0,100-suffix.length)+suffix;
}
export async function groupSchema(env){
 await env.DB.batch([
  env.DB.prepare('CREATE TABLE IF NOT EXISTS wa_group_create_checks (channel_id TEXT NOT NULL,chat_id TEXT NOT NULL,exists_whatsapp INTEGER NOT NULL,lid TEXT,checked_at INTEGER NOT NULL,PRIMARY KEY(channel_id,chat_id))'),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS wa_group_admin_options (id TEXT PRIMARY KEY,enabled INTEGER NOT NULL DEFAULT 0)'),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS wa_group_admin_policy (deal_id TEXT PRIMARY KEY,checked_at INTEGER NOT NULL DEFAULT 0,status TEXT NOT NULL DEFAULT 'pending',error TEXT)"),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS deal_stage_events (id INTEGER PRIMARY KEY AUTOINCREMENT,deal_id TEXT,pipeline_id TEXT,stage_id TEXT,entered_at TEXT)'),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS wa_stage_group_rules (pipeline_id TEXT NOT NULL, stage_id TEXT NOT NULL, channel_id TEXT NOT NULL, employee_uids TEXT NOT NULL, since_event INTEGER NOT NULL, PRIMARY KEY(pipeline_id,stage_id))'),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS wa_stage_group_jobs (event_id INTEGER PRIMARY KEY,deal_id TEXT NOT NULL,pipeline_id TEXT NOT NULL,stage_id TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',error TEXT,created_at INTEGER NOT NULL)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS wa_deal_groups (deal_id TEXT PRIMARY KEY,channel_id TEXT NOT NULL,group_id TEXT,invite_link TEXT,name TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at INTEGER NOT NULL)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS wa_group_people (deal_id TEXT NOT NULL,chat_id TEXT NOT NULL,label TEXT,status TEXT NOT NULL,error TEXT,PRIMARY KEY(deal_id,chat_id))"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS wa_manual_group_jobs (deal_id TEXT PRIMARY KEY,channel_id TEXT NOT NULL,employee_uids TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',error TEXT,created_at INTEGER NOT NULL)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS wa_group_welcome (deal_id TEXT PRIMARY KEY,status TEXT NOT NULL DEFAULT 'pending',message_id TEXT)"),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS wa_group_locks (id TEXT PRIMARY KEY,until_at INTEGER NOT NULL,owner TEXT)'),
  env.DB.prepare("INSERT OR IGNORE INTO wa_group_locks VALUES('runner',0,'')"),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS wa_stage_group_scan (id INTEGER PRIMARY KEY CHECK(id=1), event_id INTEGER NOT NULL)'),
  env.DB.prepare('INSERT OR IGNORE INTO wa_stage_group_scan VALUES(1,0)')
 ]);
}
async function provider(channel,method,body){
 const base=greenApiHost(channel.api_url);
 let r;try{r=await fetch(`${base}/waInstance${channel.id_instance}/${method}/${channel.api_token_instance}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});}catch{throw new Error(method+': ответ не получен');}
 if(!r.ok)throw new Error(method+': HTTP '+r.status);
 try{return await r.json();}catch{throw new Error(method+': некорректный ответ');}
}
async function participants(env,deal,uids){
 const contact=await env.DB.prepare('SELECT name,last_name,phones FROM contacts WHERE id=?').bind(deal.contact_id||'').first();
 const phones=parse(contact?.phones,[]),phone=groupPhone(phones[0]?.value||phones[0]?.VALUE||phones[0]);
 if(!phone)throw new Error('У клиента в контакте нет корректного номера WhatsApp');
 if(!deal.responsible_uid)throw new Error('У сделки не назначен ответственный менеджер');
 const people=[{chatId:phone+'@c.us',label:[contact.name,contact.last_name].filter(Boolean).join(' ')||'Клиент'}];
 for(const uid of new Set([deal.responsible_uid,...uids])){
  const u=await env.DB.prepare('SELECT name,last_name,phone,active FROM users WHERE uid=?').bind(uid).first();
  if(!u||!u.active)throw new Error('Участник не найден или отключён: '+uid);
  const p=groupPhone(u.phone);if(!p)throw new Error('У сотрудника '+(u.name||uid)+' не указан телефон');
  if(!people.some(x=>x.chatId===p+'@c.us'))people.push({chatId:p+'@c.us',label:[u.name,u.last_name].filter(Boolean).join(' ')});
 }
 return people;
}
const CONTACT_CHECK_TTL=24*60*60*1000;
const groupCheck=(env,channel,chatId)=>env.DB.prepare('SELECT exists_whatsapp,lid FROM wa_group_create_checks WHERE channel_id=? AND chat_id=? AND checked_at>=?').bind(channel.id,chatId,Date.now()-CONTACT_CHECK_TTL).first();

async function checkNewGroupPerson(env,channel,person){
 const cached=await groupCheck(env,channel,person.chatId);
 if(cached)return cached;
 const result=await provider(channel,'checkWhatsapp',{chatId:person.chatId});
 if(typeof result.existsWhatsapp!=='boolean')throw new Error('WhatsApp не подтвердил проверку номера');
 const check={exists_whatsapp:Number(result.existsWhatsapp),lid:result.existsWhatsapp&&typeof result.chatId==='string'&&result.chatId.endsWith('@lid')?result.chatId:null};
 await env.DB.prepare('INSERT INTO wa_group_create_checks VALUES(?,?,?,?,?) ON CONFLICT(channel_id,chat_id) DO UPDATE SET exists_whatsapp=excluded.exists_whatsapp,lid=excluded.lid,checked_at=excluded.checked_at').bind(channel.id,person.chatId,check.exists_whatsapp,check.lid,Date.now()).run();
 return check;
}

const adminOptionKey=(pipeline,stage)=>JSON.stringify(['stage',pipeline,stage]);
async function processJob(env,job,rule){
 const deal=await env.DB.prepare('SELECT * FROM deals WHERE id=?').bind(job.deal_id).first();
 if(!deal)throw new Error('Сделка не найдена');
 let people=await participants(env,deal,parse(rule.employee_uids,[]));
 let group=await env.DB.prepare('SELECT * FROM wa_deal_groups WHERE deal_id=?').bind(deal.id).first();
 const channelId=group?.channel_id||rule.channel_id;
 const channel=await env.DB.prepare('SELECT * FROM wa_channels WHERE id=? AND active=1').bind(channelId).first();
 if(!channel||channel.conn_state==='down')throw new Error('Рабочий WhatsApp-номер отключён');
 if(!groupParticipantAllowed(channel,people[0].chatId))throw new Error('Для этого номера автоматическое создание клиентской группы отключено');
 people=people.filter(person=>groupParticipantAllowed(channel,person.chatId));
 const requiredAdmins=requiredGroupAdmins(channel);
 for(const person of requiredAdmins)if(!people.some(p=>p.chatId===person.chatId))people.push({...person});
 if(group?.group_id){
  for(const person of people)person.lid=(await groupCheck(env,channel,person.chatId))?.lid;
 }
 if(!group?.group_id){
  if(group?.status==='creating')throw new Error('Создание группы не подтверждено. Проверьте WhatsApp и привяжите созданную группу по ID, чтобы не создать дубль.');
  const lockId='create:'+channel.id_instance;
  await env.DB.prepare('INSERT OR IGNORE INTO wa_group_locks VALUES(?,0,?)').bind(lockId,'').run();
  const slot=await env.DB.prepare('UPDATE wa_group_locks SET until_at=? WHERE id=? AND until_at<=?').bind(Date.now()+300000,lockId,Date.now()).run();
  if(!changed(slot))return false;
  for(const person of people){
   const found=await checkNewGroupPerson(env,channel,person);
   if(!found.exists_whatsapp)throw new Error(person.label+': номер не найден в WhatsApp');
   person.lid=found.lid;
  }
  if(!group){
   await env.DB.prepare('INSERT OR IGNORE INTO wa_deal_groups(deal_id,channel_id,name,created_at) VALUES(?,?,?,?)').bind(deal.id,channel.id,groupName(people[0].label),Date.now()).run();
   group=await env.DB.prepare('SELECT * FROM wa_deal_groups WHERE deal_id=?').bind(deal.id).first();
  }
  // Save intent before external POST; an ambiguous response must never repeat it.
  group.name=groupName(people[0].label);
  await env.DB.prepare("UPDATE wa_deal_groups SET status='creating',name=?,created_at=? WHERE deal_id=?").bind(group.name,Date.now(),deal.id).run();
  const optionId=job.event_id?adminOptionKey(job.pipeline_id,job.stage_id):JSON.stringify(['manual',deal.id]);
  const adminOption=await env.DB.prepare('SELECT enabled FROM wa_group_admin_options WHERE id=?').bind(optionId).first();
  if(requiredAdmins.length||!adminOption||adminOption.enabled)await env.DB.prepare('INSERT OR IGNORE INTO wa_group_admin_policy(deal_id) VALUES(?)').bind(deal.id).run();
  const result=await provider(channel,'createGroup',{groupName:group.name,chatIds:people.map(x=>x.chatId)});
  if(!result.created||!/^\d[\d-]*@g\.us$/.test(result.chatId||''))throw new Error('WhatsApp не подтвердил создание. Проверьте группу перед повторной попыткой.');
  group.group_id=result.chatId;group.invite_link=inviteUrl(result.groupInviteLink);
  await env.DB.batch([
   env.DB.prepare("UPDATE wa_deal_groups SET group_id=?,invite_link=?,status='active' WHERE deal_id=?").bind(group.group_id,group.invite_link,deal.id),
   env.DB.prepare('INSERT OR IGNORE INTO wa_group_welcome(deal_id) VALUES(?)').bind(deal.id)
  ]);
 }
 // Only newly created groups have a welcome row; never post into old groups on rollout.
 const welcome=await env.DB.prepare('SELECT status FROM wa_group_welcome WHERE deal_id=?').bind(deal.id).first();
 if(welcome?.status==='sending')throw new Error('Отправка приветствия не подтверждена. Проверьте сообщения группы; повторная отправка остановлена, чтобы не создать дубль.');
 if(welcome?.status==='pending'){
  const claimed=await env.DB.prepare("UPDATE wa_group_welcome SET status='sending' WHERE deal_id=? AND status='pending'").bind(deal.id).run();
  if(!changed(claimed))throw new Error('Приветствие уже обрабатывается');
  const sent=await provider(channel,'sendMessage',{chatId:group.group_id,message:groupWelcome});
  if(!sent.idMessage)throw new Error('Отправка приветствия не подтверждена. Проверьте сообщения группы.');
  await env.DB.prepare("UPDATE wa_group_welcome SET status='sent',message_id=? WHERE deal_id=?").bind(sent.idMessage,deal.id).run();
 }
 const data=await provider(channel,'getGroupData',{groupId:group.group_id});
 if(!Array.isArray(data.participants))throw new Error('Не удалось проверить участников группы');
 const members=new Set(data.participants.flatMap(p=>[p.id,p.phoneNumber,p.lid]).filter(Boolean));
 const link=inviteUrl(data.groupInviteLink)||group.invite_link;
 if(link)await env.DB.prepare('UPDATE wa_deal_groups SET invite_link=? WHERE deal_id=?').bind(link,deal.id).run();
 await env.DB.prepare(`INSERT INTO wa_chats(id,instance_id,chat_id,is_group,name,deal_id,last_message_text,last_message_at,updated_at) VALUES(?,?,?,1,?,?,'',?,datetime('now')) ON CONFLICT(id) DO UPDATE SET deal_id=excluded.deal_id,name=excluded.name`).bind('wa:'+channel.id_instance+':'+group.group_id,channel.id_instance,group.group_id,group.name,deal.id,Date.now()).run();
 let issues=[];
 // Bounded rule size keeps a job below its lease even when provider requests time out.
 for(const person of people){
  const old=await env.DB.prepare('SELECT status FROM wa_group_people WHERE deal_id=? AND chat_id=?').bind(deal.id,person.chatId).first();
  const set=async(status,error=null)=>env.DB.prepare('INSERT INTO wa_group_people VALUES(?,?,?,?,?) ON CONFLICT(deal_id,chat_id) DO UPDATE SET status=excluded.status,error=excluded.error,label=excluded.label').bind(deal.id,person.chatId,person.label,status,error).run();
  if(members.has(person.chatId)||(person.lid&&members.has(person.lid))){await set('member');continue;}
  if(old?.status==='invited')continue;
  if(old?.status==='adding'){issues.push(person.label+': добавление не подтверждено. Проверьте состав группы.');continue;}
  if(old?.status==='sending'){issues.push(person.label+': отправка приглашения не подтверждена');continue;}
  let added=false;
  await set('adding');
  try{const r=await provider(channel,'addGroupParticipant',{groupId:group.group_id,participantChatId:person.chatId});if(typeof r.addParticipant!=='boolean')throw new Error('Добавление не подтверждено');added=r.addParticipant;}
  catch(error){
   if(!/^addGroupParticipant: HTTP (400|401|403|404|422)$/.test(error.message)){
    issues.push(person.label+': добавление не подтверждено. Проверьте состав группы.');
    continue;
   }
  }
  if(added){await set('member');continue;}
  const check=await provider(channel,'getGroupData',{groupId:group.group_id});
  if(!Array.isArray(check.participants))throw new Error('Не удалось проверить результат добавления');
  if(check.participants.some(p=>[p.id,p.phoneNumber,p.lid].filter(Boolean).some(id=>id===person.chatId||id===person.lid))){await set('member');continue;}
  if(!link){await set('error','WhatsApp не вернул ссылку приглашения');issues.push(person.label+': нет ссылки приглашения');continue;}
  await set('sending');
  try{
   const r=await provider(channel,'sendMessage',{chatId:person.chatId,message:`Приглашаем вас в рабочую группу «${group.name}».\nПрисоединиться: ${link}`});
   if(!r.idMessage)throw new Error('Отправка приглашения не подтверждена');
   await set('invited');
  }catch(e){await set('sending',e.message);issues.push(person.label+': отправка приглашения не подтверждена');}
 }
 if(issues.length)throw new Error(issues.join('; '));
 return true;
}
// Scan each event only once. The queue and cursor commit together in D1's
// transactional batch; a failure retries the same range without losing jobs.
// A bounded primary-key range also caps the first scan of an existing account.
export async function discoverStageGroupJobs(env, now = Date.now()) {
 const cursor = await env.DB.prepare('SELECT event_id FROM wa_stage_group_scan WHERE id=1').first();
 const after = Number(cursor?.event_id || 0);
 const end = await env.DB.prepare('SELECT MAX(id) AS id FROM (SELECT id FROM deal_stage_events WHERE id>? ORDER BY id LIMIT 10000)').bind(after).first();
 if (end?.id == null) return;
 await env.DB.batch([
  env.DB.prepare(`INSERT OR IGNORE INTO wa_stage_group_jobs(event_id,deal_id,pipeline_id,stage_id,created_at)
    SELECT e.id,e.deal_id,e.pipeline_id,e.stage_id,? FROM deal_stage_events e
    JOIN wa_stage_group_rules r ON r.pipeline_id=e.pipeline_id AND r.stage_id=e.stage_id
    WHERE e.id>? AND e.id<=? AND e.id>r.since_event`).bind(now,after,end.id),
  env.DB.prepare('UPDATE wa_stage_group_scan SET event_id=MAX(event_id,?) WHERE id=1').bind(end.id)
 ]);
}
export async function processStageGroups(env){
 await groupSchema(env);
 const owner=crypto.randomUUID(),now=Date.now();
 const lease=await env.DB.prepare("UPDATE wa_group_locks SET owner=?,until_at=? WHERE id='runner' AND until_at<=?").bind(owner,now+1200000,now).run();
 if(!changed(lease))return;
 try{
  const manual=await env.DB.prepare("SELECT * FROM wa_manual_group_jobs WHERE status='pending' ORDER BY created_at LIMIT 1").first();
  if(manual){
   try{if(await processJob(env,manual,manual))await env.DB.prepare("UPDATE wa_manual_group_jobs SET status='done',error=NULL WHERE deal_id=?").bind(manual.deal_id).run();}
   catch(e){await env.DB.prepare("UPDATE wa_manual_group_jobs SET status='error',error=? WHERE deal_id=?").bind(e.message,manual.deal_id).run();}
   return;
  }
  await discoverStageGroupJobs(env, now);
  const {results}=await env.DB.prepare("SELECT * FROM wa_stage_group_jobs WHERE status='pending' ORDER BY event_id LIMIT 5").all();
  for(const job of results){
   const rule=await env.DB.prepare('SELECT * FROM wa_stage_group_rules WHERE pipeline_id=? AND stage_id=?').bind(job.pipeline_id,job.stage_id).first();
   if(!rule){await env.DB.prepare("UPDATE wa_stage_group_jobs SET status='cancelled' WHERE event_id=?").bind(job.event_id).run();continue;}
   try{if(await processJob(env,job,rule))await env.DB.prepare("UPDATE wa_stage_group_jobs SET status='done',error=NULL WHERE event_id=?").bind(job.event_id).run();}
   catch(e){await env.DB.prepare("UPDATE wa_stage_group_jobs SET status='error',error=? WHERE event_id=?").bind(e.message,job.event_id).run();}
   break;
  }
 }finally{try{await reconcileGroupAdmins(env);}finally{await env.DB.prepare("UPDATE wa_group_locks SET until_at=0 WHERE id='runner' AND owner=?").bind(owner).run();}}
}
export async function handleStageGroups(request,env,deps){
 const {json,requireAuthFlexible,resolveCanonicalUser,dealAccessSql}=deps;
 try{
  const auth=await requireAuthFlexible(request,env);if(auth.error)return json({error:auth.error},auth.status,request);
  const me=await resolveCanonicalUser(env,auth.claims),url=new URL(request.url);
  await groupSchema(env);
  const dealMatch=url.pathname.match(/\/deals\/([^/]+)$/);
  if(dealMatch){
   const dealId=decodeURIComponent(dealMatch[1]),access=dealAccessSql(me);
   const dealRecord=await env.DB.prepare('SELECT * FROM deals WHERE id=?'+access.where).bind(dealId,...access.params).first();
   if(!dealRecord)return json({error:'Нет доступа к сделке'},403,request);
   if(request.method==='GET'){
    await clientGroupSchema(env);
    const phones=await clientGroupPhones(env,dealRecord.contact_id);
    const found=await readClientGroups(env,phones);
    await requestClientGroupRefresh(env,phones,url.searchParams.get('refreshGroups')==='1');
    const group=await env.DB.prepare('SELECT name,group_id,invite_link,status,channel_id FROM wa_deal_groups WHERE deal_id=?').bind(dealId).first();
    const {results:jobs}=await env.DB.prepare('SELECT event_id,status,error FROM wa_stage_group_jobs WHERE deal_id=? ORDER BY event_id DESC LIMIT 10').bind(dealId).all();
    const {results:people}=await env.DB.prepare('SELECT label,status,error FROM wa_group_people WHERE deal_id=?').bind(dealId).all();
    const {results:linkedChats}=await env.DB.prepare('SELECT id,chat_id,instance_id,name FROM wa_chats WHERE deal_id=? AND is_group=1 ORDER BY name').bind(dealId).all();
    const chats=linkedChats.filter(chat=>waInstanceAllowed(me,chat.instance_id));
    for(const chat of found.chats)if(waInstanceAllowed(me,chat.instance_id)&&!chats.some(c=>c.id===chat.id))chats.push(chat);
    const adminPolicy=await env.DB.prepare('SELECT status,error FROM wa_group_admin_policy WHERE deal_id=?').bind(dealId).first();
    const manual=await env.DB.prepare('SELECT status,error FROM wa_manual_group_jobs WHERE deal_id=?').bind(dealId).first();
    let options;
    if(url.searchParams.get('options')==='1'){
     const {results:users}=await env.DB.prepare('SELECT uid,name,last_name,phone FROM users WHERE active=1 ORDER BY name').all();
     const {results:channels}=await env.DB.prepare('SELECT id,display_name,id_instance FROM wa_channels WHERE active=1').all();
     options={users,channels:channels.filter(channel=>waInstanceAllowed(me,channel.id_instance))};
    }
    const pipeline=await env.DB.prepare('SELECT id,name,stages FROM pipelines WHERE id=?').bind(dealRecord.pipeline_id||'').first();
    const {results:rules}=await env.DB.prepare('SELECT stage_id,employee_uids FROM wa_stage_group_rules WHERE pipeline_id=?').bind(dealRecord.pipeline_id||'').all();
    const stages=parse(pipeline?.stages,{}),stageRules=[];
    for(const rule of rules){
     const employees=[];
     for(const uid of parse(rule.employee_uids,[])){
      const u=await env.DB.prepare('SELECT name,last_name FROM users WHERE uid=?').bind(uid).first();
      employees.push([u?.name,u?.last_name].filter(Boolean).join(' ')||'Сотрудник');
     }
     stageRules.push({stage:stages[rule.stage_id]?.name||rule.stage_id,sort:stages[rule.stage_id]?.sort||0,employees});
    }
    stageRules.sort((a,b)=>a.sort-b.sort);
    const groupVisible=!pllatoOnlyWhatsApp(me)||!group||group.channel_id===PLLATO_GREEN_CHANNEL;
    return json({adminPolicy:groupVisible?adminPolicy:null,group:groupVisible?group:null,jobs:groupVisible?(manual?[manual,...jobs]:jobs):[],people:groupVisible?people:[],chats,discovery:found.discovery,options,pipeline:pipeline?{id:pipeline.id,name:pipeline.name}:null,stageRules,admin:me.role==='admin'},200,request);
   }
   if(request.method!=='POST')return json({error:'Method not allowed'},405,request);
   const body=await request.json(),group=await env.DB.prepare('SELECT * FROM wa_deal_groups WHERE deal_id=?').bind(dealId).first();
   if(pllatoOnlyWhatsApp(me) && ((body.channel_id && body.channel_id!==PLLATO_GREEN_CHANNEL) || (group && group.channel_id!==PLLATO_GREEN_CHANNEL)))return json({error:'Доступ только к WhatsApp Pllato'},403,request);
   if(body.action==='create'){
    if(group)return json({error:'Группа уже создана или создаётся. Используйте существующую группу.'},409,request);
    if(!Array.isArray(body.employee_uids)||body.employee_uids.length>8)return json({error:'Выберите не больше 8 дополнительных сотрудников'},400,request);
    if(!await env.DB.prepare('SELECT id FROM wa_channels WHERE id=? AND active=1').bind(body.channel_id||'').first())return json({error:'Выберите активный WhatsApp-номер'},400,request);
    const deal=await env.DB.prepare('SELECT * FROM deals WHERE id=?').bind(dealId).first();
    try{await participants(env,deal,body.employee_uids);}catch(e){return json({error:e.message},400,request);}
    if(body.all_admins!==undefined&&typeof body.all_admins!=='boolean')return json({error:'Проверьте настройку администраторов'},400,request);
    const [inserted]=await env.DB.batch([env.DB.prepare('INSERT OR IGNORE INTO wa_manual_group_jobs(deal_id,channel_id,employee_uids,created_at) VALUES(?,?,?,?)').bind(dealId,body.channel_id,JSON.stringify([...new Set(body.employee_uids)]),Date.now()),env.DB.prepare('INSERT OR IGNORE INTO wa_group_admin_options(id,enabled) VALUES(?,?)').bind(JSON.stringify(['manual',dealId]),body.all_admins!==false?1:0)]);
    if(!changed(inserted))return json({error:'Запрос на создание уже существует. Проверьте статус группы.'},409,request);
    return json({ok:true,status:'pending'},202,request);
   }
   if(me.role!=='admin')return json({error:'Только администратор'},403,request);
   // Manual recovery validates the supplied group through the configured account.
   if(body.groupId){
    if(!group||!/^\d[\d-]*@g\.us$/.test(body.groupId))return json({error:'Нужен корректный ID группы WhatsApp'},400,request);
    const channel=await env.DB.prepare('SELECT * FROM wa_channels WHERE id=? AND active=1').bind(group.channel_id).first();
    if(!channel)return json({error:'WhatsApp-номер отключён'},400,request);
    const data=await provider(channel,'getGroupData',{groupId:body.groupId});
    if(!Array.isArray(data.participants)||!inviteUrl(data.groupInviteLink))return json({error:'Нет прав администратора группы или недоступна ссылка приглашения'},400,request);
    await env.DB.prepare("UPDATE wa_deal_groups SET group_id=?,invite_link=?,status='active' WHERE deal_id=?").bind(body.groupId,inviteUrl(data.groupInviteLink),dealId).run();
   }else if(group?.status==='creating')return json({error:'Сначала проверьте созданную группу в WhatsApp и укажите её ID'},409,request);
   await env.DB.prepare("UPDATE wa_stage_group_jobs SET status='pending',error=NULL WHERE deal_id=? AND status='error'").bind(dealId).run();
   await env.DB.prepare("UPDATE wa_manual_group_jobs SET status='pending',error=NULL WHERE deal_id=? AND status='error'").bind(dealId).run();
   await env.DB.prepare("UPDATE wa_group_admin_policy SET status='pending',error=NULL,checked_at=0 WHERE deal_id=? AND status='error'").bind(dealId).run();
   return json({ok:true},200,request);
  }
  if(me.role!=='admin'||pllatoOnlyWhatsApp(me))return json({error:'Настройки доступны администратору'},403,request);
  const pipelineId=url.searchParams.get('pipeline');
  const ids=me.orgPerms?.pipelineIds;
  if(!(ids===null && me.orgPerms.isDirector) && !(Array.isArray(ids) && ids.includes(pipelineId))) {
   return json({error:'Нет доступа к этой воронке'},403,request);
  }
  const pipeline=await env.DB.prepare('SELECT id,name,stages FROM pipelines WHERE id=?').bind(pipelineId||'').first();
  if(!pipeline)return json({error:'Воронка не найдена'},404,request);
  if(request.method==='GET'){
   const {results:rules}=await env.DB.prepare('SELECT stage_id,channel_id,employee_uids FROM wa_stage_group_rules WHERE pipeline_id=?').bind(pipelineId).all();
   const {results:users}=await env.DB.prepare('SELECT uid,name,last_name,phone FROM users WHERE active=1 ORDER BY name').all();
   const {results:channels}=await env.DB.prepare('SELECT id,display_name,id_instance FROM wa_channels WHERE active=1').all();
   const {results:jobs}=await env.DB.prepare("SELECT j.deal_id,j.status,j.error,d.title FROM wa_stage_group_jobs j JOIN deals d ON d.id=j.deal_id WHERE j.pipeline_id=? AND j.status IN ('error','pending') ORDER BY j.event_id DESC LIMIT 20").bind(pipelineId).all();
   for(const r of rules){const option=await env.DB.prepare('SELECT enabled FROM wa_group_admin_options WHERE id=?').bind(adminOptionKey(pipelineId,r.stage_id)).first();r.all_admins=option?!!option.enabled:true;}
   return json({pipeline:{...pipeline,stages:parse(pipeline.stages,{})},rules:rules.map(r=>({...r,employee_uids:parse(r.employee_uids,[])})),users,channels,jobs},200,request);
  }
  if(request.method!=='PUT')return json({error:'Method not allowed'},405,request);
  const body=await request.json(),stages=parse(pipeline.stages,{});
  if(!Array.isArray(body.rules)||body.rules.length>100)return json({error:'Некорректные правила'},400,request);
  const rules=[],seen=new Set();
  for(const r of body.rules){
   if(r.all_admins!==undefined&&typeof r.all_admins!=='boolean')return json({error:'Проверьте настройку администраторов'},400,request);
   if(!stages[r.stage_id]||seen.has(r.stage_id)||!Array.isArray(r.employee_uids)||r.employee_uids.length>8)return json({error:'Проверьте этапы и сотрудников (до 8 дополнительных на этап)'},400,request);
   seen.add(r.stage_id);
   if(!await env.DB.prepare('SELECT id FROM wa_channels WHERE id=? AND active=1').bind(r.channel_id||'').first())return json({error:'Выберите активный WhatsApp-номер'},400,request);
   const ids=[...new Set(r.employee_uids)];
   for(const uid of ids){const u=await env.DB.prepare('SELECT phone FROM users WHERE uid=? AND active=1').bind(uid).first();if(!groupPhone(u?.phone))return json({error:'У выбранного сотрудника нет корректного телефона'},400,request);}
   rules.push({...r,employee_uids:JSON.stringify(ids)});
  }
  const max=await env.DB.prepare('SELECT COALESCE(MAX(id),0) AS id FROM deal_stage_events').first();
  await env.DB.batch([
   env.DB.prepare('DELETE FROM wa_stage_group_rules WHERE pipeline_id=?').bind(pipelineId),
   // Cancel pending work when rules are changed; new transitions use new settings.
   env.DB.prepare("UPDATE wa_stage_group_jobs SET status='cancelled' WHERE pipeline_id=? AND status='pending'").bind(pipelineId),
   ...rules.map(r=>env.DB.prepare('INSERT OR REPLACE INTO wa_group_admin_options(id,enabled) VALUES(?,?)').bind(adminOptionKey(pipelineId,r.stage_id),r.all_admins!==false?1:0)),
   ...rules.map(r=>env.DB.prepare('INSERT INTO wa_stage_group_rules VALUES(?,?,?,?,?)').bind(pipelineId,r.stage_id,r.channel_id,r.employee_uids,max.id))
  ]);
  return json({ok:true},200,request);
 }catch(e){return json({error:e.message||'Ошибка настройки WhatsApp-групп'},500,request);}
}

// One opted-in group per run, capped work; new invitees are picked up on subsequent checks.
export async function reconcileGroupAdmins(env){
 const group=await env.DB.prepare("SELECT g.*,p.checked_at FROM wa_group_admin_policy p JOIN wa_deal_groups g ON g.deal_id=p.deal_id WHERE g.group_id IS NOT NULL AND g.status='active' AND p.status!='error' AND p.checked_at<=? ORDER BY p.checked_at LIMIT 1").bind(Date.now()-60000).first();
 if(!group)return;
 try{
  const channel=await env.DB.prepare('SELECT * FROM wa_channels WHERE id=? AND active=1').bind(group.channel_id).first();
  if(!channel)throw Error('Рабочий WhatsApp-номер отключён');
  if(channel.conn_state==='down'){
   await env.DB.prepare('UPDATE wa_group_admin_policy SET checked_at=? WHERE deal_id=?').bind(Date.now(),group.deal_id).run();
   return;
  }
  const data=await provider(channel,'getGroupData',{groupId:group.group_id});
  if(!Array.isArray(data.participants))throw Error('Не удалось проверить администраторов');
  const required=requiredGroupAdmins(channel).map(a=>({...a,ids:[a.chatId]}));
  const matches=(p,a)=>[p.id,p.chatId,p.phoneNumber,p.lid].filter(Boolean).some(id=>a.ids.includes(id)||(!String(id).endsWith('@lid')&&groupPhone(String(id).split('@')[0])===groupPhone(a.chatId.split('@')[0])));
  // WhatsApp иногда возвращает только LID: сопоставляем его с обязательным номером.
  for(const admin of required)if(!data.participants.some(p=>matches(p,admin))){
   const cached=await groupCheck(env,channel,admin.chatId);
   if(cached?.lid)admin.ids.push(cached.lid);
  }
  const optionId=JSON.stringify(['manual',group.deal_id]);
  // Отключение «все администраторы» не отменяет обязательных администраторов номера.
  let promoteAll=true;
  if(required.length){
   const manual=await env.DB.prepare('SELECT enabled FROM wa_group_admin_options WHERE id=?').bind(optionId).first();
   const stage=manual?null:await env.DB.prepare('SELECT pipeline_id,stage_id FROM wa_stage_group_jobs WHERE deal_id=? ORDER BY event_id DESC LIMIT 1').bind(group.deal_id).first();
   const option=manual||(stage?await env.DB.prepare('SELECT enabled FROM wa_group_admin_options WHERE id=?').bind(adminOptionKey(stage.pipeline_id,stage.stage_id)).first():null);
   promoteAll=option?.enabled!==0;
  }
  const pending=data.participants.filter(p=>!p.isAdmin&&!p.isSuperAdmin&&(promoteAll||required.some(a=>matches(p,a))));
  const issues=required.filter(a=>!data.participants.some(p=>matches(p,a))).map(a=>a.label+': ожидаем вступления в группу');
  let providerFailure=false;
  for(const person of pending.slice(0,10)){
   const id=person.id||person.chatId||person.phoneNumber||person.lid;
   if(!id){issues.push('Не получен ID участника');providerFailure=true;continue;}
   try{const result=await provider(channel,'setGroupAdmin',{groupId:group.group_id,participantChatId:id});
    if(result.setGroupAdmin!==true){const check=await provider(channel,'getGroupData',{groupId:group.group_id});if(!check.participants?.some(p=>(p.id===id||p.chatId===id||p.phoneNumber===id||p.lid===id)&&(p.isAdmin||p.isSuperAdmin)))throw Error('WhatsApp не подтвердил назначение');}
   }catch(e){issues.push(e.message);providerFailure=true;break;}
  }
  await env.DB.prepare('UPDATE wa_group_admin_policy SET checked_at=?,status=?,error=? WHERE deal_id=?').bind(Date.now(),providerFailure?'error':issues.length||pending.length>10?'pending':'active',issues.length?issues.join('; ').slice(0,1000):null,group.deal_id).run();
 }catch(e){await env.DB.prepare("UPDATE wa_group_admin_policy SET checked_at=?,status='error',error=? WHERE deal_id=?").bind(Date.now(),e.message,group.deal_id).run();}
}
