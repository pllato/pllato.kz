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
  const insert = db.prepare('INSERT INTO kv VALUES (?,?)');
  insert.run(progress, JSON.stringify({answers:{
    ['t.'+trainee.id+'.p']: {name:'Ученик', token:trainee.token},
    ['t.'+other.id+'.p']: {name:'Другой', token:other.token},
    ['t.'+other.id+'.l.d1']: 'previous-progress',
  }}));
  insert.run(content,JSON.stringify({answers:{'c.d1':'existing-edit'}}));
  const env = {
    DB:{prepare(sql){ return {bind(...args){return {
      async first(){return db.prepare(sql).get(...args);},
      async run(){return {meta:db.prepare(sql).run(...args)};},
    };}};}},
    SALES_COURSE_HR:{async fetch(_url,init){const valid=JSON.parse(init.body).password===admin.password;
      return Response.json({ok:valid},{status:valid?200:401});
    }},
  };
  const call = (auth,action,patch,name) => handleSalesCourse(new Request('https://course.test/api/sales-course',{
    method:'POST',body:JSON.stringify({...auth,action,patch,name}),
  }),env,(value,status)=>Response.json(value,{status}));
  return {call};
}

test('A trainee can only read and update their own progress and cannot edit course content',async t=>{
  const {call}=fixture(t);
  const p = 't.'+trainee.id+'.p', l = 't.'+trainee.id+'.l.d1';
  const existing=await (await call(trainee,'read')).json();
  assert.deepEqual(existing.progress,{[p]:{name:'Ученик'}});
  assert.equal(existing.content['c.d1'],'existing-edit');
  assert.equal((await call({},'read')).status,401);
  assert.equal((await call({...trainee,token:other.token},'read')).status,401);
  assert.equal((await call(trainee,'content',{'c.d1':'modified'})).status,403);
  assert.equal((await call(trainee,'progress',{[p]:null})).status,403);
  assert.equal((await call(trainee,'progress',{['t.'+other.id+'.l.d1']:null,[l]:'spoof'})).status,403);
  assert.equal((await call(trainee,'progress',{[l]:'completed'})).status,200);
  assert.equal((await (await call(trainee,'read')).json()).progress[l],'completed');
});

test('An HR admin can create and revoke invitations and edit original saved content',async t=>{
  const {call}=fixture(t);
  const id='0000000c',token='c'.repeat(32),p='t.'+id+'.p';
  assert.equal((await call({password:'other'},'read')).status,401);
  assert.equal((await call(admin,'progress',{[p]:{name:'Новый',token}})).status,200);
  assert.equal((await call({id,token},'read')).status,200);
  const edits=await Promise.all([
    call(admin,'content',{'c.d1':'updated'}),
    call(admin,'content',{'ct.d2':'title'}),
  ]);
  assert.deepEqual(edits.map(res=>res.status),[200,200]);
  assert.deepEqual((await (await call(admin,'read')).json()).content,{'c.d1':'updated','ct.d2':'title'});
  assert.equal((await call(admin,'progress',{[p]:{name:'Новый',token,removed:'now'}})).status,200);
  assert.equal((await call({id,token},'read')).status,401);
  assert.ok(isSalesCourseRecord(progress.slice(6)));
  assert.ok(isSalesCourseRecord(content.slice(6)));
  assert.ok(!isSalesCourseRecord('ordinary-brief'));
});


test('A blank invitation is registered once and the resulting name and progress are visible to the admin',async t=>{
  const {call}=fixture(t);
  const id='0000000c',token='c'.repeat(32),key='t.'+id+'.p',lesson='t.'+id+'.l.d1';
  const invite={id,token};
  assert.equal((await call(admin,'progress',{[key]:{name:'',role:'both',registrationPending:true,token}})).status,200);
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
