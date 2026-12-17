import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { handleSalesCourse, isSalesCourseRecord } from './sales-course.js';

const progress = 'brief:u941c8b68f8d5';
const content = 'brief:u8b87871efd43';
const trainee = { id: '0000000a', token: 'a'.repeat(16) };
const other = { id: '0000000b', token: 'b'.repeat(16) };
const admin = { password:'test-password' };

function fixture(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec('CREATE TABLE kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
  db.exec('CREATE TABLE zoom_private (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
  db.exec('CREATE TABLE zoom_files (id TEXT PRIMARY KEY, status TEXT, deleted_at TEXT, extension TEXT, r2_key TEXT)');
  db.prepare('INSERT INTO zoom_files VALUES (?, ?, ?, ?, ?)').run(
    '47a9f28c-ac31-4e62-9dd9-33d8b7e1e6d1', 'stored', null, 'MP4', 'test/meeting.mp4',
  );
  const insert = db.prepare('INSERT INTO kv VALUES (?,?)');
  insert.run(progress, JSON.stringify({answers:{
    ['t.'+trainee.id+'.p']: {name:'Ученик', token:trainee.token, role:'lead', created:new Date().toISOString()},
    ['t.'+other.id+'.p']: {name:'Другой', token:other.token, created:new Date().toISOString()},
    ['t.'+other.id+'.l.d1-welcome']: 'previous-progress',
  }}));
  insert.run(content,JSON.stringify({answers:{'c.d1-welcome':'existing-edit'}}));
  const env = {
    FILES: { head: async key => key === 'test/meeting.mp4' },
    DB:{prepare(sql){ return {bind(...args){return {
      async first(){return db.prepare(sql).get(...args);},
      async all(){return {results:db.prepare(sql).all(...args)};},
      async run(){return {meta:db.prepare(sql).run(...args)};},
    };}};},async batch(stmts){return Promise.all(stmts.map(stmt=>stmt.run()));}},
    SALES_COURSE_HR:{async fetch(_url,init){const valid=JSON.parse(init.body).password===admin.password;
      return Response.json({ok:valid},{status:valid?200:401});
    }},
  };
  const call = (auth,action,patch,name,cursor) => handleSalesCourse(new Request('https://course.test/api/sales-course',{
    method:'POST',
    headers:auth.appToken ? {Authorization:'Bearer ' + auth.appToken} : {},
    body:JSON.stringify({...auth,action,patch,name,cursor}),
  }),env,(value,status)=>Response.json(value,{status}),async (token,_,app)=>{
    assert.equal(app,'kurs_prodazhi');
    if (token !== 'valid-app-session') throw new Error('Missing course permission');
    return {email:'learner@example.com'};
  });
  return {call,db};
}

test('Lesson recordings follow course access and never disclose archive identifiers', async t => {
  const { call, db } = fixture(t);
  const patch = { lesson: 'd3-zoom', recording: 'first-meeting' };
  assert.equal((await call({}, 'video', patch)).status, 401);
  assert.equal((await call(trainee, 'video', patch)).status, 404);
  const { course } = await (await call(other, 'read')).json();
  const recordings = course.days.flatMap(day => day.lessons).find(lesson => lesson.id === patch.lesson).recordings;
  assert.deepEqual(recordings.map(recording => recording.id), ['first-meeting', 'follow-up']);
  assert.ok(recordings.every(recording => !Object.hasOwn(recording, 'fileId')));
  assert.equal((await call(other, 'video', { ...patch, recording: 'unlisted' })).status, 404);
  const response = await call(other, 'video', patch);
  assert.equal(response.status, 200);
  const { url } = await response.json();
  assert.match(url, /\/api\/zoom\/watch\/[a-f0-9]{64}\/media$/);
  const shares = db.prepare('SELECT v FROM zoom_private').all();
  assert.equal(shares.length, 1);
  assert.ok(JSON.parse(shares[0].v).expiresAt <= Date.now() + 3 * 3600000);
  assert.equal((await call(admin, 'progress', { 'settings.closed': true })).status, 200);
  assert.equal((await call(other, 'video', patch)).status, 403);
});

test('Apprenticeship week checks quotas by role and records the mentor decision', async t => {
  const { call, db } = fixture(t);
  const prefix = 't.' + trainee.id + '.';
  const weekKey = prefix + 'w.d6';
  const resultKey = prefix + 's.d6';
  const finalKey = prefix + 'q.final';
  const today = new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10);
  const result = { leads: 50, booked: 10, meetings: 0, sale: 'Сделка 42' };
  assert.equal((await call(trainee, 'progress', { [weekKey]: { start: today } })).status, 403);
  assert.equal((await call(trainee, 'progress', { [resultKey]: result })).status, 403);
  assert.equal((await call(admin, 'progress', { [weekKey]: { start: '2026-02-31' } })).status, 400);
  assert.equal((await call(admin, 'progress', { [weekKey]: { start: today } })).status, 200);
  assert.equal((await call(admin, 'progress', { [weekKey]: { outcome: 'failed' } })).status, 409);
  assert.equal((await call(trainee, 'progress', { [finalKey]: { passed: true } })).status, 403);
  for (const incomplete of [{ ...result, leads: 49 }, { ...result, booked: 9 }, { ...result, sale: '  ' }]) {
    assert.equal((await call(trainee, 'progress', { [resultKey]: incomplete })).status, 200);
    assert.equal((await call(admin, 'progress', { [weekKey]: { outcome: 'passed' } })).status, 409);
  }
  assert.equal((await call(trainee, 'progress', { [resultKey]: result })).status, 200);
  assert.equal((await call(admin, 'progress', { [weekKey]: { outcome: 'passed' } })).status, 200);
  assert.equal((await (await call(trainee, 'read')).json()).progress[weekKey].outcome, 'passed');
  assert.equal((await call(trainee, 'progress', { [resultKey]: result })).status, 403);
  assert.equal((await call(trainee, 'progress', { [finalKey]: { passed: true } })).status, 200);

  const hostId = '0000000c', token = 'c'.repeat(32);
  const host = { id: hostId, token };
  const hostPrefix = 't.' + hostId + '.';
  const hostWeek = hostPrefix + 'w.d6';
  const hostResult = hostPrefix + 's.d6';
  await call(admin, 'progress', { [hostPrefix + 'p']: { name:'Тест хантера', role:'host', token, created:new Date().toISOString() } });
  assert.equal((await call(admin, 'progress', { [hostWeek]: { start: today } })).status, 200);
  assert.equal((await call(host, 'progress', { [hostResult]: { leads:0, booked:0, meetings:9, sale:'Сделка 21' } })).status, 200);
  assert.equal((await call(admin, 'progress', { [hostWeek]: { outcome:'passed' } })).status, 409);
  const hostReport = { leads:0, booked:0, meetings:10, sale:'Сделка 21' };
  const firstReport = await (await call(host, 'progress', { [hostResult]: hostReport })).json();
  assert.equal(firstReport.practiceResult.metAt, firstReport.practiceResult.at);
  const savedAt = today + 'T00:00:00+05:00';
  db.prepare('UPDATE kv SET v=json_set(v, ?, ?) WHERE k=?').run(
    '$.answers."' + hostResult + '".metAt', savedAt, progress,
  );
  const updatedReport = await (await call(host, 'progress', { [hostResult]: { ...hostReport, meetings:11 } })).json();
  assert.equal(updatedReport.practiceResult.metAt, savedAt);
  const replacedSale = await (await call(host, 'progress', { [hostResult]: { ...hostReport, sale:'Сделка 22' } })).json();
  assert.equal(replacedSale.practiceResult.metAt, replacedSale.practiceResult.at);
  assert.equal((await call(admin, 'progress', { [hostWeek]: { outcome:'passed' } })).status, 200);

  const otherWeek = 't.' + other.id + '.w.d6';
  const past = new Date(Date.now() - 8 * 86400000 + 5 * 3600000).toISOString().slice(0, 10);
  assert.equal((await call(admin, 'progress', { [otherWeek]: { start: past } })).status, 200);
  assert.equal((await call(admin, 'progress', { [otherWeek]: { outcome: 'failed' } })).status, 200);
  assert.equal((await (await call(other, 'read')).json()).progress[otherWeek].outcome, 'failed');
  db.prepare('UPDATE kv SET v=json_set(v, ?, json(?)) WHERE k=?').run(
    '$.answers."t.' + other.id + '.q.final"', JSON.stringify({ passed: true }), progress,
  );
  assert.equal((await call(other, 'progress', { ['t.' + other.id + '.q.final']: { passed: true } })).status, 200);
});

test('A trainee can only read and update their own progress and cannot edit course content',async t=>{
  const {call}=fixture(t);
  const p = 't.'+trainee.id+'.p', l = 't.'+trainee.id+'.l.d1-welcome';
  const existing=await (await call(trainee,'read')).json();
  assert.deepEqual(existing.progress,{[p]:{name:'Ученик', role:'lead', created:existing.progress[p].created}});
  assert.equal(existing.content['c.d1-welcome'],'existing-edit');
  assert.equal((await call({},'read')).status,401);
  assert.equal((await call({...trainee,token:other.token, created:new Date().toISOString()},'read')).status,401);
  assert.equal((await call(trainee,'content',{'c.d1-welcome':'modified'})).status,403);
  assert.equal((await call(trainee,'progress',{[p]:null})).status,403);
  assert.equal((await call(trainee,'progress',{['t.'+other.id+'.l.d1-welcome']:null,[l]:'spoof'})).status,403);
  assert.equal((await call(trainee,'progress',{[l]:'completed'})).status,200);
  assert.equal((await (await call(trainee,'read')).json()).progress[l],'completed');
});

test('An HR admin can create and revoke invitations and edit original saved content',async t=>{
  const {call}=fixture(t);
  const id='0000000c',token='c'.repeat(32),p='t.'+id+'.p';
  assert.equal((await call({password:'other'},'read')).status,401);
  assert.equal((await call(admin,'progress',{[p]:{name:'Новый',token,created:new Date().toISOString()}})).status,200);
  assert.equal((await call({id,token},'read')).status,200);
  const edits=await Promise.all([
    call(admin,'content',{'c.d1-welcome':'updated'}),
    call(admin,'content',{'ct.d2-product':'title'}),
  ]);
  assert.deepEqual(edits.map(res=>res.status),[200,200]);
  assert.deepEqual((await (await call(admin,'read')).json()).content,{'c.d1-welcome':'updated','ct.d2-product':'title'});
  assert.equal((await call(admin,'progress',{[p]:{name:'Новый',token,removed:'now'}})).status,200);
  assert.equal((await call({id,token},'read')).status,401);
  assert.ok(isSalesCourseRecord(progress.slice(6)));
  assert.ok(isSalesCourseRecord(content.slice(6)));
  assert.ok(!isSalesCourseRecord('ordinary-brief'));
});


test('A blank invitation is registered once and the resulting name and progress are visible to the admin',async t=>{
  const {call}=fixture(t);
  const id='0000000c',token='c'.repeat(32),key='t.'+id+'.p',lesson='t.'+id+'.l.d1-welcome';
  const invite={id,token};
  assert.equal((await call(admin,'progress',{[key]:{name:'',role:'both',registrationPending:true,created:new Date().toISOString(),token}})).status,200);
  assert.deepEqual(await (await call(invite,'read')).json(),{ok:true,registrationPending:true});
  assert.equal((await call(invite,'progress',{[lesson]:'completed'})).status,403);
  assert.equal((await call(invite,'register',undefined,'Анна')).status,400);
  const competing=await Promise.all([
    call(invite,'register',undefined,'  Анна   Иванова  '),
    call(invite,'register',undefined,'Другое Имя'),
  ]);
  assert.deepEqual(competing.map(r=>r.status).sort(),[200,409]);
  const registered=(await (await call(invite,'read')).json()).progress[key];
  assert.equal(registered.name,competing[0].status===200?'Анна Иванова':'Другое Имя');
  assert.equal(registered.token,undefined);
  assert.equal((await call(invite,'register',undefined,registered.name)).status,200);
  assert.equal((await call(invite,'progress',{[lesson]:'completed'})).status,200);
  const report=(await (await call(admin,'read')).json()).progress;
  assert.equal(report[key].name,registered.name);
  assert.equal(report[lesson],'completed');
});


test('Roles filter lessons, tasks, quiz questions and edited content while preserving question positions',async t=>{
  const {call}=fixture(t);
  const host={id:'0000000c',token:'c'.repeat(32)}, both={id:'0000000d',token:'d'.repeat(32)};
  await call(admin,'progress',{
    ['t.'+host.id+'.p']:{name:'Host',token:host.token,role:'host',created:new Date().toISOString()},
    ['t.'+both.id+'.p']:{name:'Both',token:both.token,role:'both',created:new Date().toISOString()},
  });
  await call(admin,'content',{'c.d3-zoom':'host edit','c.d3-script':'lead edit'});
  const leadData=await (await call(trainee,'read')).json();
  const hostData=await (await call(host,'read')).json();
  const bothData=await (await call(both,'read')).json();
  const dayThree=data=>data.course.days.find(d=>d.id==='d3');
  assert.equal(dayThree(leadData).quiz[1],null);
  assert.equal(dayThree(hostData).quiz[2],null);
  assert.equal(dayThree(hostData).tasks[0],null);
  const lessonIds=data=>dayThree(data).lessons.map(l=>l.id);
  assert.ok(lessonIds(leadData).includes('d3-script'));
  assert.ok(!lessonIds(leadData).includes('d3-zoom'));
  assert.ok(!lessonIds(hostData).includes('d3-script'));
  assert.ok(lessonIds(hostData).includes('d3-zoom'));
  assert.ok(['d3-zoom','d3-script'].every(id=>lessonIds(bothData).includes(id)));
  assert.equal(leadData.content['c.d3-zoom'],undefined);
  assert.equal(hostData.content['c.d3-zoom'],'host edit');
  assert.equal((await call(trainee,'progress',{['t.'+trainee.id+'.l.d3-zoom']:'now'})).status,403);
});

test('Named editors can edit both roles, lack trainee access, and produce a super-admin-only audit',async t=>{
  const {call}=fixture(t);
  const editor={id:'0000000e',token:'e'.repeat(32)}, key='t.'+editor.id+'.p';
  const profile={name:'Ирина',role:'editor',token:editor.token,created:new Date().toISOString()};
  assert.equal((await call(admin,'progress',{[key]:profile})).status,200);
  const data=await (await call(editor,'read')).json();
  assert.equal(data.mode,'editor');
  assert.deepEqual(data.progress,{});
  assert.ok(data.course.days[2].lessons.some(l=>l.id==='d3-zoom'));
  assert.ok(data.course.days[2].lessons.some(l=>l.id==='d3-script'));
  assert.equal((await call(editor,'audit')).status,403);
  assert.equal((await call(editor,'progress',{[key]:null})).status,403);
  assert.equal((await call(editor,'content',{'c.d1-welcome':'new text'})).status,200);
  assert.equal((await call(editor,'content',{'c.d1-welcome':'new text'})).status,200);
  const audit=await (await call(admin,'audit')).json();
  assert.equal(audit.entries.length,1);
  assert.deepEqual(audit.entries[0].actor,{id:editor.id,name:'Ирина',role:'editor'});
  assert.deepEqual(audit.entries[0].changes,[{field:'c.d1-welcome',before:'existing-edit',after:'new text'}]);
  assert.equal((await call(admin,'progress',{[key]:{...profile,removed:'now'}})).status,200);
  assert.equal((await call(editor,'content',{'c.d1-welcome':'revoked'})).status,403);
});

test('Expired links, manual closure, App permission and global pause guard access without deleting progress',async t=>{
  const {call}=fixture(t);
  const created = new Date(Date.now() - 31 * 86400000).toISOString();
  const key = 't.' + trainee.id + '.p', lesson = 't.' + trainee.id + '.l.d1-welcome';
  const app = {appToken:'valid-app-session'};
  const profile = {name:'Ученик',token:trainee.token,role:'lead',created};
  await call(trainee,'progress',{[lesson]:'done'});
  await call(admin,'progress',{[key]:profile});
  assert.equal((await call(trainee,'read')).status,410);
  assert.equal((await call(trainee,'progress',{[lesson]:null})).status,410);
  assert.equal((await call(app,'read')).status,403);
  await call(admin,'progress',{[key]:{...profile,appEmail:'Learner@example.com'}});
  assert.equal((await call({appToken:'wrong'},'read')).status,403);
  const fromApp=await (await call(app,'read')).json();
  assert.equal(fromApp.id,trainee.id);
  assert.equal(fromApp.progress[lesson],'done');
  assert.equal(fromApp.progress[key].appEmail,undefined);
  assert.ok(!fromApp.course.days.flatMap(day=>day.lessons).some(lesson=>lesson.role==='host'));
  assert.equal((await call(app,'progress',{['t.'+other.id+'.l.d1-welcome']:null})).status,403);
  assert.equal((await call(app,'progress',{[lesson]:'still here'})).status,200);
  assert.equal((await call(admin,'progress',{['t.'+other.id+'.p']:{appEmail:'learner@example.com'}})).status,409);
  await call(admin,'progress',{'settings.closed':true});
  assert.equal((await call(app,'read')).status,403);
  assert.equal((await call(admin,'read')).status,200);
  await call(admin,'progress',{'settings.closed':false,[key]:{...profile,appEmail:'learner@example.com',closed:true}});
  assert.equal((await call(app,'read')).status,403);
  await call(admin,'progress',{[key]:{...profile,appEmail:'learner@example.com',closed:false}});
  assert.equal((await (await call(app,'read')).json()).progress[lesson],'still here');
});
