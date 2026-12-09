import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {META_TEST,ensureMetaTestSchema,validMetaSignature,metaGraph,metaTextPayload,ingestMetaTest,handleMetaTest} from './wa-meta-test.js';
function database(){const db=new DatabaseSync(':memory:');const schema=readFileSync(new URL('./schema.sql',import.meta.url),'utf8');for(const name of ['wa_chats','wa_messages'])db.exec(schema.match(new RegExp(`CREATE TABLE ${name} \\([\\s\\S]*?\\n\\);`))[0]);const wrap=(sql,args=[])=>({bind:(...a)=>wrap(sql,a),first:async()=>db.prepare(sql).get(...args)||null,all:async()=>({results:db.prepare(sql).all(...args)}),run:async()=>db.prepare(sql).run(...args)});return {db,env:{DB:{prepare:wrap,batch:async list=>{db.exec('BEGIN');try{const r=[];for(const s of list)r.push(await s.run());db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}}}}};}
const deps={requireAdmin:async()=>({me:{role:'admin'}}),json:(d,status=200)=>new Response(JSON.stringify(d),{status})};
const event=(messages=[],statuses=[])=>({object:'whatsapp_business_account',entry:[{id:META_TEST.wabaId,changes:[{field:'messages',value:{metadata:{phone_number_id:META_TEST.phoneId},messages,statuses}}]}]});
test('signature verifies original bytes, rejects forged/changed/absent signature',async()=>{const raw='{"a":1}',secret='secret';const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);const sig='sha256='+Buffer.from(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(raw))).toString('hex');assert.equal(await validMetaSignature(raw,sig,secret),true);assert.equal(await validMetaSignature(raw+' ',sig,secret),false);assert.equal(await validMetaSignature(raw,'',secret),false);});
test('test channel cannot send to customers; validates text',()=>{assert.throws(()=>metaTextPayload('77000000000','hi'));assert.throws(()=>metaTextPayload(META_TEST.recipient,' '));assert.throws(()=>metaTextPayload(META_TEST.recipient,'a'.repeat(4097)));assert.equal(metaTextPayload(META_TEST.recipient,' hi ').text.body,'hi');});
test('provider errors do not disclose token or raw upstream message',async()=>{await assert.rejects(metaGraph('id','secret',null,async()=>new Response(JSON.stringify({error:{code:190,message:'secret'}}),{status:400})),e=>e.message.includes('190')&&!e.message.includes('secret'));});
test('webhooks persist only allowed account/phone/recipient, duplicate does not increment unread',async()=>{const {db,env}=database();await ensureMetaTestSchema(env);const m={id:'m1',from:META_TEST.recipient,type:'text',text:{body:'Привет'},timestamp:'1000'};await ingestMetaTest(env,event([m]));await ingestMetaTest(env,event([m]));await ingestMetaTest(env,event([{...m,id:'m2',from:'77000000000'}]));const wrong=event([{...m,id:'m3'}]);wrong.entry[0].id='other';await ingestMetaTest(env,wrong);assert.equal(db.prepare('SELECT count(*) n FROM wa_messages').get().n,1);assert.equal(db.prepare('SELECT unread_count n FROM wa_chats').get().n,1);});
test('older events do not overwrite latest chat preview; delivery statuses never regress',async()=>{const {db,env}=database();await ensureMetaTestSchema(env);for(const [id,ts]of[['new',2000],['old',1000]])await ingestMetaTest(env,event([{id,from:META_TEST.recipient,type:'text',text:{body:id},timestamp:String(ts)}]));assert.equal(db.prepare('SELECT last_message_text t FROM wa_chats').get().t,'new');for(const status of ['read','sent','failed','delivered'])await ingestMetaTest(env,event([],[{id:'out1',recipient_id:META_TEST.recipient,status,timestamp:'2000'}]));assert.equal(db.prepare('SELECT status FROM wa_meta_test_status').get().status,'read');});
test('unauthorized configuration never touches DB',async()=>{const r=await handleMetaTest(new Request('https://x/api/wa/meta-test/config'),{}, {...deps,requireAdmin:async()=>({error:'forbidden',status:403})});assert.equal(r.status,403);});
test('config redacts secrets and webhook rejects invalid requests',async()=>{const {env}=database();await ensureMetaTestSchema(env);await env.DB.prepare('INSERT INTO wa_meta_test_config VALUES(1,?,?,?,?)').bind('super-secret-token','super-secret-app','verify','now').run();const r=await handleMetaTest(new Request('https://x/api/wa/meta-test/config'),env,deps);const text=await r.text();assert.ok(!text.includes('super-secret'));assert.ok(text.includes('verify'));const invalid=await handleMetaTest(new Request('https://x/api/wa/meta-test/webhook',{method:'POST',body:'{}'}),env,deps);assert.equal(invalid.status,401);const challenge=await handleMetaTest(new Request('https://x/api/wa/meta-test/webhook?hub.mode=subscribe&hub.verify_token=verify&hub.challenge=123'),env,deps);assert.equal(await challenge.text(),'123');});
test('sending uses fixed recipient and persists accepted message without leaking token',async()=>{const {db,env}=database();await ensureMetaTestSchema(env);await env.DB.prepare('INSERT INTO wa_meta_test_config VALUES(1,?,?,?,?)').bind('secret-token','secret-app','verify','now').run();const old=globalThis.fetch;let sent;globalThis.fetch=async(u,opts)=>{assert.equal(u,`https://graph.facebook.com/v26.0/${META_TEST.phoneId}/messages`);sent=JSON.parse(opts.body);return new Response(JSON.stringify({messages:[{id:'accepted'}]}));};try{const r=await handleMetaTest(new Request('https://x/api/wa/meta-test/send',{method:'POST',body:JSON.stringify({text:'Из CRM'})}),env,deps);assert.equal(r.status,200);assert.equal(sent.to,META_TEST.recipient);assert.equal(db.prepare('SELECT text FROM wa_messages').get().text,'Из CRM');assert.ok(!(await r.text()).includes('secret-token'));}finally{globalThis.fetch=old;}});
test('shared chat mutations reject non-admin Meta access before storage', async()=>{
  const source=readFileSync(new URL('./worker.js',import.meta.url),'utf8');
  for(const name of ['handleWaChatAvatarUpload','handleWaArchiveChat','handleWaMarkRead']){
    const start=source.indexOf('async function '+name+'('),end=source.indexOf('\n}',start)+2;
    const fn=Function('requireAuthFlexible','requireAdmin','json','isMetaTestChat','waChatAllowed',source.slice(start,end)+';return '+name)(async()=>({claims:{}}),async()=>({error:'forbidden',status:403}),deps.json,v=>String(v).includes(META_TEST.instance),()=>true);
    const chatId=`wa:${META_TEST.instance}:${META_TEST.recipient}@c.us`;
    const r=await fn(new Request('https://x/api?chatId='+encodeURIComponent(chatId),{method:'POST',body:JSON.stringify({chatId})}),{FILES:{}});
    assert.equal(r.status,403,name);
  }
});

test('second approved recipient has separate inbound chat and message history',async()=>{
 const {db,env}=database();await ensureMetaTestSchema(env);
 for(const [from,id] of [[META_TEST.recipient,'first'],['77011239999','second']])await ingestMetaTest(env,event([{from,id,type:'text',text:{body:id},timestamp:'1000'}]));
 assert.equal(db.prepare('SELECT count(*) n FROM wa_chats').get().n,2);
 const r=await handleMetaTest(new Request('https://x/api/wa/meta-test/messages?recipient=77011239999'),env,deps);
 assert.deepEqual((await r.json()).items.map(m=>m.text),['second']);
 assert.equal(metaTextPayload('77011239999','Тест').to,'77011239999');
 const invalid=await handleMetaTest(new Request('https://x/api/wa/meta-test/messages?recipient=787011239999'),env,deps);
 assert.equal(invalid.status,400);
});
test('selected second recipient is sent unchanged and saved in its own chat',async()=>{
 const {db,env}=database();await ensureMetaTestSchema(env);
 await env.DB.prepare('INSERT INTO wa_meta_test_config VALUES(1,?,?,?,?)').bind('token','app','verify','now').run();
 const old=globalThis.fetch;globalThis.fetch=async(u,o)=>{assert.equal(JSON.parse(o.body).to,'77011239999');return new Response(JSON.stringify({messages:[{id:'second-out'}]}));};
 try {const r=await handleMetaTest(new Request('https://x/api/wa/meta-test/send',{method:'POST',body:JSON.stringify({recipient:'77011239999',text:'Ответ'})}),env,deps);assert.equal(r.status,200);assert.match(db.prepare('SELECT chat_id FROM wa_messages').get().chat_id,/77011239999@c.us$/);}finally{globalThis.fetch=old;}
});

test('send rejects recipient outside allowlist before contacting Meta',async()=>{const {env}=database();const r=await handleMetaTest(new Request('https://x/api/wa/meta-test/send',{method:'POST',body:JSON.stringify({recipient:'787011239999',text:'no'})}),env,deps);assert.equal(r.status,400);});
