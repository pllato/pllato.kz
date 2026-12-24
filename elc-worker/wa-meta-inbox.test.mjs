import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { handleMetaConversation, handleMetaInbox, inboxEvents, incomingFeed, ingestMetaInbox } from './wa-meta-inbox.js';

const phone = '77012345678';
const envSecrets = {
  WA_META_INBOX_APP_SECRET: 'test-app-secret',
  WA_META_INBOX_VERIFY_TOKEN: 'test-verify-token',
  WA_META_INBOX_ACCESS_TOKEN: 'test-access-token',
};
const allow = {
  requireAdmin: async () => ({ me: { role: 'admin', canonicalUid: 'admin-a' } }),
  json: (body, status) => Response.json(body, { status }),
};

function payload(messages, statuses = [], phoneId = '1456458850891178', wabaId = '4476428785970438') {
  return {
    object: 'whatsapp_business_account',
    entry: [{ id: wabaId, changes: [{ field: 'messages', value: {
      metadata: { phone_number_id: phoneId }, messages, statuses,
    } }] }],
  };
}

function fakeD1() {
  const sqlite = new DatabaseSync(':memory:');
  return {
    prepare(sql) {
      function bind(...args) {
        return {
          run: async () => {const result=sqlite.prepare(sql).run(...args);return {...result,meta:{changes:result.changes}};},
          batchRun: () => /^SELECT/i.test(sql.trim()) ? {results:sqlite.prepare(sql).all(...args)} : sqlite.prepare(sql).run(...args),
          first: async () => sqlite.prepare(sql).get(...args),
          all: async () => ({ results: sqlite.prepare(sql).all(...args) }),
        };
      }
      return { ...bind(), bind };
    },
    async batch(statements) {
      sqlite.exec('BEGIN');
      try {
        const results = await Promise.all(statements.map(statement => statement.batchRun()));
        sqlite.exec('COMMIT');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

async function setupCommunicationTables(DB) {
  for(const sql of [
    'CREATE TABLE deals(id TEXT,pipeline_id TEXT,contact_id TEXT,archived INTEGER,closed INTEGER,bitrix_date_create TEXT)',
    'CREATE INDEX idx_deals_contact ON deals(contact_id)',
    'CREATE INDEX idx_deals_pipeline_stage ON deals(pipeline_id)',
    'CREATE TABLE contacts(id TEXT,name TEXT,last_name TEXT,phones TEXT)',
    'CREATE TABLE wa_chats(id TEXT,instance_id TEXT,phone TEXT,is_group INTEGER,last_message_at INTEGER,last_message_text TEXT,last_message_from TEXT)',
    'CREATE TABLE wa_messages(id TEXT,chat_id TEXT,ts INTEGER,direction TEXT,text TEXT,caption TEXT,sender_name TEXT,media_url TEXT,media_kind TEXT)',
    'CREATE TABLE call_log(id INTEGER,phone TEXT,started_at TEXT,direction TEXT,status TEXT,sip_line_id TEXT,deal_id TEXT,caller_uid TEXT,duration_sec INTEGER,recording_url TEXT,contact_id TEXT)',
    'CREATE TABLE users(uid TEXT,name TEXT,last_name TEXT)'
  ])await DB.prepare(sql).run();
}

function request(route, init) {
  return new Request('https://example.com/api/wa/meta-inbox/' + route, init);
}

function eventRequest(body, secret = envSecrets.WA_META_INBOX_APP_SECRET) {
  const raw = JSON.stringify(body);
  const signature = createHmac('sha256', secret).update(raw).digest('hex');
  return request('webhook', { method: 'POST', body: raw, headers: { 'x-hub-signature-256': 'sha256=' + signature } });
}

test('only production phone and account events are ingested', () => {
  assert.equal(inboxEvents(payload([], [])).length, 1);
  assert.equal(inboxEvents(payload([], [], '1464941916696853')).length, 0);
  assert.equal(inboxEvents(payload([], [], '1456458850891178', '2126758854867530')).length, 0);
});

test('webhook authenticates before writing, deduplicates messages and keeps latest delivery status', async () => {
  const env = { ...envSecrets, DB: fakeD1() };
  const message = { id: 'wamid.in', from: phone, timestamp: '1796630000', type: 'text', text: { body: 'Здравствуйте' } };
  assert.equal((await handleMetaInbox(eventRequest(payload([message]), 'wrong'), env, allow)).status, 401);
  assert.equal((await handleMetaInbox(request('webhook?hub.mode=subscribe&hub.challenge=123&hub.verify_token=wrong'), env, allow)).status, 403);
  const verified = await handleMetaInbox(request('webhook?hub.mode=subscribe&hub.challenge=123&hub.verify_token=test-verify-token'), env, allow);
  assert.equal(await verified.text(), '123');
  for (const status of ['read', 'sent']) {
    assert.equal((await handleMetaInbox(eventRequest(payload([message], [{ id: message.id, status }])), env, allow)).status, 200);
  }
  const result = await handleMetaInbox(request('messages?phone=' + phone), env, allow);
  const { items } = await result.json();
  assert.deepEqual(items.map(m => [m.text, m.status]), [['Здравствуйте', 'read']]);
  const chats = await handleMetaInbox(request('chats'), env, allow);
  assert.equal((await chats.json()).items[0].phone, phone);
});

test('non-admin access is rejected before DB reads', async () => {
  for (const route of ['chats', 'attachment?phone=' + phone + '&message=wamid.file']) {
    const response = await handleMetaInbox(request(route), envSecrets, {
      ...allow, requireAdmin: async () => ({ error: 'forbidden', status: 403 }),
    });
    assert.equal(response.status, 403);
  }
});

test('a signed inbound document is archived and downloadable only through its own chat', async t => {
  const objects = new Map();
  const previous = globalThis.FixedLengthStream;
  globalThis.FixedLengthStream = class extends TransformStream {
    constructor() { super(); }
  };
  t.after(() => {
    if (previous === undefined) delete globalThis.FixedLengthStream;
    else globalThis.FixedLengthStream = previous;
  });
  const env = { ...envSecrets, DB: fakeD1(), FILES: {
    head: async key => objects.has(key),
    put: async (key, body) => objects.set(key, await new Response(body).arrayBuffer()),
    get: async key => ({ body: objects.get(key), size: objects.get(key).byteLength }),
  } };
  await setupCommunicationTables(env.DB);
  const graph = t.mock.method(globalThis, 'fetch', async (value, init) => {
    const url = new URL(value);
    assert.equal(init.headers.Authorization, 'Bearer test-access-token');
    if (url.host === 'graph.facebook.com') {
      assert.match(url.pathname, /\/12345$/);
      assert.equal(url.searchParams.get('phone_number_id'), '1456458850891178');
      return Response.json({url: 'https://lookaside.fbsbx.com/whatsapp_business/attachments/', file_size:5});
    }
    assert.equal(url.host, 'lookaside.fbsbx.com');
    assert.equal(init.redirect, 'error');
    return new Response('bytes');
  });
  const message = { id:'wamid.file', from:phone, timestamp:'1796630000', type:'document',
    document:{id:'12345', filename:'Прайс.pdf', caption:'Наш прайс', mime_type:'application/pdf'} };
  const background = [];
  const options = {...allow, waitUntil:job=>background.push(job)};
  assert.equal((await handleMetaInbox(eventRequest(payload([message])), env, options)).status, 200);
  await Promise.all(background);
  assert.equal(graph.mock.callCount(),2);
  const item = (await (await handleMetaInbox(request('timeline?phone=' + phone),env,allow)).json()).items[0];
  assert.equal(item.attachment_name,'Прайс.pdf');
  assert.equal(item.text,'Наш прайс');
  assert.equal(item.media_id,undefined);
  const route = number => `attachment?phone=${number}&message=wamid.file`;
  assert.equal((await handleMetaInbox(request(route('77010000000')),env,allow)).status,404);
  const downloaded = await handleMetaInbox(request(route(phone)),env,allow);
  assert.match(downloaded.headers.get('content-disposition'), /filename\*=UTF-8''%D0/);
  assert.equal(downloaded.headers.get('cache-control'),'private, no-store');
  assert.equal(await downloaded.text(),'bytes');
  assert.equal(graph.mock.callCount(),2);
});

test('sending is disabled when there is no customer message in the last 24 hours', async () => {
  const env = { ...envSecrets, DB: fakeD1() };
  const response = await handleMetaInbox(request('send', {
    method: 'POST', body: JSON.stringify({ phone, text: 'Здравствуйте' }),
  }), env, allow);
  assert.equal(response.status, 409);
});


test('deal conversation sends to the bound contact through production Meta and reports webhook delivery', async t => {
  const env = { ...envSecrets, DB: fakeD1() };
  const send = (to, text) => handleMetaConversation(request('send', {
    method: 'POST', body: JSON.stringify({ phone: to, text }),
  }), env, { route: 'send', json: allow.json, dealPhone: phone });
  const graph = t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.match(url, /\/1456458850891178\/messages$/);
    const payload = JSON.parse(init.body);
    assert.equal(payload.to, phone);
    assert.equal(payload.text.body, 'Ответ клиенту');
    return Response.json({messages: [{id:'wamid.out'}]});
  });
  assert.equal((await send('77019999999', 'Ответ клиенту')).status, 409);
  assert.equal((await send(phone, 'Ответ клиенту')).status, 409);
  assert.equal(graph.mock.callCount(), 0);

  const incoming = { id:'wamid.in', from:phone, timestamp:String(Math.floor(Date.now()/1000)),
    type:'text', text:{body:'Добрый день'} };
  await handleMetaInbox(eventRequest(payload([incoming])), env, allow);
  assert.equal((await send(phone, 'Ответ клиенту')).status, 200);
  assert.equal(graph.mock.callCount(), 1);
  await handleMetaInbox(eventRequest(payload([], [{id:'wamid.out',status:'delivered'}])), env, allow);
  const result = await handleMetaConversation(request('messages?phone=77019999999'), env,
    {route:'messages',json:allow.json,dealPhone:phone});
  const {items} = await result.json();
  assert.deepEqual(items.map(m => [m.id, m.status]), [['wamid.in', null], ['wamid.out', 'delivered']]);
});

test('deal templates require current approval and matching preview outside the reply window', async t => {
  const env = {...envSecrets, DB:fakeD1()};
  const name = 'pllato_crm_lead_ru_v1';
  const text = 'Сообщение из Meta';
  let status = 'PENDING';
  const sent = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (init.method === 'GET') {
      assert.match(url, /4476428785970438\/message_templates/);
      return Response.json({data:[{name, language:'ru', status, components:[{type:'BODY', text}]}]});
    }
    sent.push(JSON.parse(init.body));
    return Response.json({messages:[{id:'wamid.template'}]});
  });
  const options = {json:allow.json, dealPhone:phone};
  const send = (template, preview=text) => handleMetaConversation(request('send', {
    method:'POST', body:JSON.stringify({phone,template,text:preview})
  }),env,{...options, route:'send'});
  const list = await handleMetaConversation(request('templates'),env,{...options,route:'templates'});
  const {templates} = await list.json();
  assert.equal(templates[0].approved,false);
  assert.equal(templates.find(t => t.name === 'pllato_crm_confirm_ru_v1').approved, false);
  assert.equal((await send(name)).status,409);
  status = 'APPROVED';
  assert.equal((await send('other')).status,400);
  assert.equal((await send(name,'Изменено')).status,409);
  assert.equal((await send(name)).status,200);
  assert.equal(sent.length,1);
  assert.deepEqual(sent[0].template,{name,language:{code:'ru'}});
  assert.equal(sent[0].to,phone);
  assert.equal(sent[0].type,'template');
});

test('Pllato feed scopes messages and phone calls, clears replies and handles late call events',async()=>{
  const DB=fakeD1(), now=Date.now(), timestamp=Math.floor(now/1000);
  for(const sql of [
    'CREATE TABLE deals(id,title,contact_id,pipeline_id,closed,archived,bitrix_date_create,responsible_uid)',
    'CREATE INDEX idx_deals_pipeline_stage ON deals(pipeline_id)',
    'CREATE TABLE contacts(id,phones)',
    'CREATE TABLE call_log(id,direction,phone,started_at,deal_id,status,contact_id)',
    'CREATE TABLE pipelines(id,name,is_active)',
    "INSERT INTO pipelines VALUES('pipeline_r22lrm','Pllato Старт',1),('other','Other',1)",
    'CREATE TABLE wa_channels(id_instance,active,default_pipeline_id)',
    'CREATE TABLE wa_chats(id,phone,last_message_at,last_message_text,deal_id,contact_id,instance_id,last_message_from,is_group)',
    "INSERT INTO deals VALUES('deal_1','Test','c','pipeline_r22lrm',0,0,NULL,'owner')",
    `INSERT INTO contacts VALUES('c','[{"value":"+7 701 234 56 78"}]')`,
    `INSERT INTO call_log VALUES(1,'in','${phone}','${new Date(now).toISOString()}','deal_1','missed','c')`
  ]) await DB.prepare(sql).run();
  const feed=(uid='owner')=>incomingFeed(DB,['pipeline_r22lrm'],{where:' AND responsible_uid=?',params:[uid]},n=>n.replace(/\D/g,''),now);
  const m={id:'in',from:phone,timestamp,type:'text',text:{body:'Тест'}};
  await ingestMetaInbox({DB},payload([m,m]));
  const limited=await feed('other');
  assert.equal(limited.length,2);
  assert.ok(limited.every(e=>!e.preview && !e.phone && !e.dealId));
  const team=ids=>incomingFeed(DB,ids,{where:'',params:[]},n=>String(n||'').replace(/\D/g,''),now);
  assert.deepEqual(await team(['other']),[]);
  await DB.prepare("INSERT INTO wa_channels VALUES('i',1,'other')").run();
  await DB.prepare("INSERT INTO deals VALUES('deal_2','Other','c','other',0,0,NULL,'other')").run();
  await DB.prepare("INSERT INTO wa_chats VALUES('chat',?,?,'Other message','deal_2','c','i','them',0)").bind(phone,now).run();
  await DB.prepare("INSERT INTO call_log VALUES(2,'in',?,?,'deal_2','ringing','c'),(3,'in',?,?,NULL,'missed','c')").bind(phone,new Date(now).toISOString(),phone,new Date(now).toISOString()).run();
  const other=await team(['other']);
  assert.equal(other.length,2);
  assert.ok(other.every(e=>e.pipelineName==='Other' && e.dealId==='deal_2'));
  assert.equal((await team(['other','pipeline_r22lrm'])).length,4);
  assert.deepEqual(await team([]),[]);
  assert.deepEqual((await feed()).map(e=>e.kind).sort(),['message','missed']);
  await DB.prepare("INSERT INTO wa_meta_inbox_messages VALUES('out',?,'out','reply',?)").bind(phone,now+1).run();
  assert.equal((await feed()).length,1);
  for(const event of ['connect','terminate','connect']){
    const body=payload([]), change=body.entry[0].changes[0];
    change.field='calls';
    change.value.calls=[{id:'call',from:phone,direction:'USER_INITIATED',timestamp,event,duration:12}];
    await ingestMetaInbox({DB},body);
  }
  assert.deepEqual((await feed()).map(e=>e.kind).sort(),['connected','missed']);
});

test('communication workspace isolates Pllato, includes missed and archived events and allows handling', async () => {
  const DB=fakeD1(), env={...envSecrets,DB};
  await setupCommunicationTables(DB);
  const now=Date.now()-10000;
  await handleMetaInbox(eventRequest(payload([{id:'inbox-1',from:phone,timestamp:String(Math.floor(now/1000)),type:'text',text:{body:'Входящее'}}])),env,allow);
  await DB.prepare('INSERT INTO contacts VALUES(?,?,?,?)').bind('contact-1','Ирина','Клиент',JSON.stringify([{value:'+'+phone}])).run();
  await DB.prepare("INSERT INTO deals VALUES('deal_1','pipeline_r22lrm','contact-1',0,0,'2026-01-01')").run();
  await DB.prepare("INSERT INTO wa_inbox_calls VALUES('call-1',?,?,'missed')").bind(phone,now+1000).run();
  await DB.prepare("INSERT INTO wa_chats VALUES('green-1','770022696546',?,0,?,'Архив','them'),('other','other-instance',?,0,?,'Чужой','them')").bind(phone,now-1000,'77020000000',now).run();
  await DB.prepare("INSERT INTO wa_messages VALUES('old','green-1',?,'in','Архив',NULL,NULL,NULL,NULL)").bind(now-1000).run();
  await DB.prepare("INSERT INTO call_log VALUES(1,?,?,'in','missed','binotel-1918',NULL,'u',0,NULL,NULL),(2,?,?,'in','missed','another-line',NULL,'u',0,NULL,NULL)").bind(phone,new Date(now+2000).toISOString(),'77020000000',new Date(now).toISOString()).run();
  const list=await (await handleMetaInbox(request('communication'),env,allow)).json();
  assert.equal(list.items.length,1);assert.equal(list.total,1);assert.equal(list.items[0].name,'Ирина Клиент');assert.equal(list.items[0].unanswered,true);assert.equal(list.items[0].missedPending,true);
  const thread=await (await handleMetaInbox(request('timeline?phone='+phone),env,allow)).json();
  assert.deepEqual(thread.items.map(i=>i.id),['green:old','meta:inbox-1','wa-call:call-1','sip:1']);
  await DB.prepare("INSERT INTO call_log VALUES(3,?,?,'in','ringing',NULL,NULL,'u',NULL,NULL,'contact-1')").bind(phone,new Date(now-180000).toISOString()).run();
  const withHistorical=await (await handleMetaInbox(request('timeline?phone='+phone),env,allow)).json();
  assert.equal(withHistorical.items.find(i=>i.id==='sip:3').status,'unresolved');
  await handleMetaInbox(request('handled?phone='+phone,{method:'POST',body:JSON.stringify({ts:now+2000})}),env,allow);
  const after=await (await handleMetaInbox(request('communication'),env,allow)).json();
  assert.equal(after.items[0].missedPending,false);assert.equal(after.items[0].unanswered,false);
  const pending=await (await handleMetaInbox(request('communication?filter=missedPending'),env,allow)).json();
  assert.equal(pending.total,0);
  await DB.prepare("INSERT INTO wa_chats VALUES('placeholder','770022696546','77030000000',0,?,'⚠ Сообщение не синхронизировано','them')").bind(now).run();
  for(let i=0;i<201;i++)await DB.prepare("INSERT INTO wa_meta_inbox_messages VALUES(?,?, 'in','Входящее',?)").bind('m-'+i,'7704'+String(i).padStart(7,'0'),now+i).run();
  const first=await (await handleMetaInbox(request('communication'),env,allow)).json();
  const second=await (await handleMetaInbox(request('communication?page=1'),env,allow)).json();
  assert.equal(first.total,203);assert.equal(first.items.length,200);assert.equal(second.items.length,3);assert.equal(second.items.find(i=>i.phone==='77030000000').unanswered,false);
  const waiting=await (await handleMetaInbox(request('communication?filter=unanswered'),env,allow)).json();assert.equal(waiting.total,201);
  // Unread state is per viewer and independent from the shared handling queue.
  const unreadBefore=await (await handleMetaInbox(request('communication?filter=unread&q='+phone),env,allow)).json();
  assert.equal(unreadBefore.items[0].unreadCount,5);
  await DB.prepare('ALTER TABLE call_log ADD COLUMN ended_at TEXT').run();
  const initialRevision=(await (await handleMetaInbox(request('revision'),env,allow)).json()).revision;
  const seen=await handleMetaInbox(request('seen?phone='+phone,{method:'POST',body:JSON.stringify({ts:now+2000})}),env,allow);
  assert.equal(seen.status,200);
  const read=await (await handleMetaInbox(request('communication?filter=unread&q='+phone),env,allow)).json();assert.equal(read.total,0);
  const otherViewer={...allow,requireAdmin:async()=>({me:{role:'admin',canonicalUid:'admin-b'}})};
  const other=await (await handleMetaInbox(request('communication?filter=unread&q='+phone),env,otherViewer)).json();assert.equal(other.items[0].unreadCount,5);
  assert.notEqual((await (await handleMetaInbox(request('revision'),env,allow)).json()).revision,initialRevision);
  // A replied-to or handled chat still has its own per-user unread marker.
  await DB.prepare("INSERT INTO wa_meta_inbox_messages VALUES('fresh',?,'in','Снова входящее',?)").bind(phone,now+3000).run();
  const fresh=await (await handleMetaInbox(request('communication?filter=unread'),env,allow)).json();
  assert.equal(fresh.items[0].phone,phone);assert.equal(fresh.items[0].unreadCount,1);
  const afterNew=await (await handleMetaInbox(request('communication?filter=unread&q='+phone),env,allow)).json();assert.equal(afterNew.total,1);

});

test('production inbound WhatsApp creates one new deal, preserves existing numbers and appears unread', async () => {
  const {ensureMetaInboundDeal}=await import('./wa-meta-leads.js');
  const DB=fakeD1(), env={...envSecrets,DB};
  const now=Date.now(), timestamp=String(Math.floor(now/1000));
  for (const sql of [
    'CREATE TABLE contacts(id TEXT PRIMARY KEY,name,last_name,phones,source_description,bitrix_date_create,bitrix_date_modify)',
    'CREATE TABLE deals(id TEXT PRIMARY KEY,title,pipeline_id,stage_id,responsible_uid,contact_id,source_description,closed,bitrix_id,bitrix_date_create,bitrix_date_modify,stage_changed_at,custom_fields,archived DEFAULT 0)',
    'CREATE INDEX idx_deals_pipeline_stage ON deals(pipeline_id)',
    'CREATE INDEX idx_deals_contact ON deals(contact_id)',
    'CREATE TABLE pipelines(id,name,is_active)',
    "INSERT INTO pipelines VALUES('pipeline_r22lrm','Pllato Старт',1)",
    'CREATE TABLE call_log(id,phone,direction,started_at,ended_at,status,sip_line_id,deal_id,contact_id)',
    'CREATE TABLE wa_chats(id,phone,last_message_at,last_message_text,last_message_from,instance_id,is_group)',
    `INSERT INTO contacts VALUES('legacy','Старый','Клиент','[{"value":"8 (701) 234-56-78"}]',NULL,NULL,NULL)`,
    "INSERT INTO deals(id,title,pipeline_id,contact_id,closed,bitrix_date_modify) VALUES('existing','Старый клиент','pipeline_r22lrm','legacy',0,'2026-12-01')"
  ]) await DB.prepare(sql).run();
  let notifications=0;
  const deps={getFirstStageId:async()=> 'new',assignLeadManagers:async()=>({leadUid:'manager',kepUid:'closer'}),
    resolveInboundResponsibleUid:async()=>null,ensureStageChangedAtColumn:async()=>{},logStageEvent:async()=>{},
    notifyPllatoStartNewLead:async()=>{notifications++;}};
  const onInbound=(env,message)=>ensureMetaInboundDeal(env,message,deps);
  const other='77019876543';
  const message=(id,from)=>({id,from,timestamp,type:'text',text:{body:'Здравствуйте'}});
  const body=payload([message('existing-message',phone),message('new-message',other)]);
  body.entry[0].changes[0].value.contacts=[{wa_id:other,profile:{name:'Новый Клиент'}}];
  for(let i=0;i<2;i++) assert.equal((await handleMetaInbox(eventRequest(body),env,{...allow,onInbound})).status,200);
  const rows=(await DB.prepare('SELECT id,title,stage_id,responsible_uid,source_description FROM deals ORDER BY id').all()).results;
  assert.equal(rows.length,2); assert.equal(notifications,1);
  assert.equal(rows[0].title,'WhatsApp: Новый Клиент'); assert.equal(rows[0].stage_id,'new'); assert.equal(rows[0].responsible_uid,'manager');
  const listing=await handleMetaInbox(request('communication?filter=unread'),env,allow);
  const {items}=await listing.json();
  assert.equal(items.find(item=>item.phone===other).unreadCount,1);
  assert.equal(items.find(item=>item.phone===other).deal_id,rows[0].id);
  assert.equal((await DB.prepare('SELECT count(*) AS n FROM contacts').first()).n,2);
  const outgoing='77019992222';
  await DB.prepare("INSERT INTO call_log(id,phone,direction,started_at,status,sip_line_id) VALUES(1,?,'out',?,'no_answer','binotel-1918')").bind(outgoing,new Date(now).toISOString()).run();
  const unlinked=await (await handleMetaInbox(request('communication?filter=withoutDeal'),env,allow)).json();
  assert.equal(unlinked.total,1); assert.equal(unlinked.items[0].phone,outgoing);assert.equal(unlinked.items[0].unreadCount,0);
  assert.equal((await DB.prepare('SELECT count(*) AS n FROM deals').first()).n,2);
  const createReq=()=>request('create-deal?phone='+outgoing,{method:'POST',body:JSON.stringify({name:'Клиент по звонку'})});
  let dealId;
  for(let i=0;i<2;i++){
    const result=await handleMetaInbox(createReq(),env,{...allow,onCreateDeal:onInbound});
    assert.equal(result.status,200); const data=await result.json();dealId??=data.dealId;assert.equal(data.dealId,dealId);
  }
  const created=await DB.prepare('SELECT title,source_description FROM deals WHERE id=?').bind(dealId).first();
  assert.equal(created.title,'Звонок: Клиент по звонку');assert.equal(created.source_description,'IP-телефония');
  assert.equal((await DB.prepare('SELECT deal_id FROM call_log WHERE id=1').first()).deal_id,dealId);
  assert.equal((await (await handleMetaInbox(request('communication?filter=withoutDeal'),env,allow)).json()).total,0);
  assert.equal((await DB.prepare('SELECT count(*) AS n FROM deals').first()).n,3);
});
