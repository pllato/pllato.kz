import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {managerActivity} from './manager-activity.js';

test('activity counts only outbound IP calls and accepted CRM sends, preserves manager visibility', async () => {
  const sql = new DatabaseSync(':memory:');
  sql.exec(`
    CREATE TABLE users(uid,email,name,last_name,active);
    INSERT INTO users VALUES ('i','irina@example.test','Irina','',1),('p','platon@example.test','Платон','',1),('x','other@example.test','Другой','',1);
    CREATE TABLE deals(pipeline_id,responsible_uid,custom_fields);
    INSERT INTO deals VALUES ('pipeline_r22lrm','i','invalid'),('pipeline_r22lrm',NULL,'{"kepManagerUid":"p"}'),('other','x','{}');
    CREATE TABLE call_log(caller_uid,direction,provider,started_at);
    INSERT INTO call_log VALUES ('i','out','sip-webrtc','2026-12-08T10:00:00.000Z'),('i','in','sip-webrtc','2026-12-08T10:01:00.000Z'),
      ('i','out','tel-link','2026-12-08T10:02:00.000Z'),('x','out','sip-webrtc','2026-12-08T10:03:00.000Z'),
      ('p','out','sip-webrtc','2026-12-09T00:00:00.000Z');
    CREATE TABLE wa_channels(id,id_instance);
    INSERT INTO wa_channels VALUES ('one','1');
    CREATE TABLE wa_scheduled_messages(created_by,sent_at,sent_message_id,chat_id,channel_id,status);
    INSERT INTO wa_scheduled_messages VALUES ('p',unixepoch('2026-12-09T10:00:00Z')*1000,'scheduled','chat','one','sent'),
      ('p',unixepoch('2026-12-09T11:00:00Z')*1000,NULL,'chat','one','pending');
    CREATE TABLE audit_log(id,actor_uid,action,created_at,meta,target_id);
    INSERT INTO audit_log VALUES (1,'i','wa_send','2026-12-08 10:04:00','invalid','chat'),
      (2,'i','wa_send','2026-12-08 10:04:01','{"messageId":"m"}','chat'),
      (3,'i','wa_send','2026-12-08 10:04:02','{"messageId":"m"}','chat'),
      (4,'i','wa_edit','2026-12-08 10:04:03',NULL,'chat'),
      (5,'x','wa_send','2026-12-08 10:04:04',NULL,'chat');
  `);
  const db={prepare(query){return {bind(...args){return {all:async()=>({results:sql.prepare(query).all(...args)})};}};}};
  const bucket=day=>({label:String(day),startMs:Date.UTC(2026,11,day),endMs:Date.UTC(2026,11,day+1),partial:day===9});
  const buckets=[bucket(8),bucket(9)];
  const root=await managerActivity(db,buckets,{role:'admin'});
  assert.equal(root.showTotal,true);
  assert.deepEqual(root.charts.callsOut.map(p=>p.value),[1,1]);
  assert.deepEqual(root.charts.waOut.map(p=>p.value),[2,1]);
  assert.deepEqual(root.managers.waOut.map(p=>p.name),['Irina','Платон']);
  const irina=await managerActivity(db,buckets,{role:'agent',canonicalUid:'i',userRecord:{active:1}});
  assert.equal(irina.showTotal,false);
  assert.deepEqual(irina.charts.callsOut.map(p=>p.value),[null,null]);
  assert.deepEqual(irina.managers.waOut.map(p=>p.name),['Irina']);
  assert.equal(await managerActivity(db,buckets,{role:'admin',orgPerms:{pipelineIds:['other']}}),null);
  sql.close();
});
