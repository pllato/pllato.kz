import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import vm from 'node:vm';
import * as waScope from './wa-user-scope.js';
import { PLLATO_TECH_INSTANCE } from './wa-channel-policy.js';

test('Irina sees Pllato in the inbox and cannot open the ELC chat',async()=>{
  const source=readFileSync(new URL('./worker.js',import.meta.url),'utf8');
  const db=new DatabaseSync(':memory:');
  const candidate='wa:'+PLLATO_TECH_INSTANCE+':client@c.us';
  const foreign='wa:elc:client@c.us';
  db.exec(`CREATE TABLE wa_chats(id,instance_id,chat_id,archived,last_message_at);
    CREATE TABLE wa_channels(id_instance,active,conn_state);
    INSERT INTO wa_chats VALUES('${candidate}','${PLLATO_TECH_INSTANCE}','client@c.us',0,1),
      ('${foreign}','elc','client@c.us',0,2);`);
  const env={DB:{prepare(sql){return {bind(...params){return {all:async()=>({results:db.prepare(sql).all(...params)})};}};}}};
  const irina={email:'GabelIrina@gmail.com',role:'admin'};
  let identity=irina;
  const ctx=vm.createContext({
    URL,...waScope,PLLATO_TECH_INSTANCE,
    requireAuthFlexible:async()=>({...identity,claims:identity}),resolveCanonicalUser:async()=>identity,
    ensureWaArchivedColumn:async()=>{},ensureWaAvatarColumn:async()=>{},ensureWaMetaAdColumns:async()=>{},
    normalizeWaPhone:value=>value,json:(data,status)=>({data,status}),
  });
  for (const name of ['handleWaListChats','handleWaListMessages']) {
    const start=source.indexOf('async function '+name+'(');
    vm.runInContext(source.slice(start,source.indexOf('\n}',start)+2),ctx);
  }
  const inbox=()=>ctx.handleWaListChats(new Request('https://crm.test/api/wa/chats?scope=all'),env);
  assert.equal((await inbox()).data.items.map(chat=>chat.id).join(','),candidate);
  const blocked=await ctx.handleWaListMessages(new Request('https://crm.test/api/wa/messages?chatId='+encodeURIComponent(foreign)),env);
  assert.equal(blocked.status,403);
  assert.equal(waScope.scopedGreenRecipient(irina,{chatId:foreign}),null);
  assert.equal(waScope.scopedGreenRecipient(irina,{phone:'7000000000'}).channelId,waScope.PLLATO_GREEN_CHANNEL);
  identity={email:'another@example.test',role:'admin'};
  assert.equal((await inbox()).data.items.map(chat=>chat.id).join(','),foreign+','+candidate);
  db.close();
});
