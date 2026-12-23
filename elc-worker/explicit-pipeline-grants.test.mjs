import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('./worker.js', import.meta.url), 'utf8');
function part(start, end) {
  const i=src.indexOf(start), j=src.indexOf(end,i);
  assert.ok(i>=0 && j>i, start);
  return src.slice(i,j);
}
function fixture(t) {
  const db = new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec(`
    CREATE TABLE kv(k TEXT PRIMARY KEY, v TEXT);
    CREATE TABLE users(uid,email,name,last_name,position,photo,active,phone,phones);
    CREATE TABLE user_roles(uid,role,department);
    INSERT INTO users(uid,email,active) VALUES('branch','branch@test',1);
    INSERT INTO user_roles VALUES('branch','admin','sales');
    CREATE TABLE pipelines(id,name,is_active);
    INSERT INTO pipelines VALUES ('start','Pllato Старт',1),('prod','Pllato Производство',1),('books','Uniqbook',1),('other','Other',0);
    CREATE TABLE deals(id,title,pipeline_id,stage_id,mirrored_in,archived,bitrix_date_create,responsible_uid,created_by_uid,modify_by_uid);
    INSERT INTO deals VALUES ('a','Allowed','start','NEW','{"books":"SECRET","prod":"stage"}',0,'2026','branch','','');
    INSERT INTO deals VALUES ('b','Hidden','books','NEW',NULL,0,'2026','branch','','');
    ALTER TABLE deals ADD COLUMN bitrix_date_modify;
  `);
  function save(key,data) {
    db.prepare('INSERT OR REPLACE INTO kv VALUES(?,?)').run(key,JSON.stringify(data));
  }
  const structure = {director:{uid:'director'},branches:[
    {id:'root',memberUids:['general'],permissions:{pipelineAccess:'all',pipelineIds:[],dealScope:'all'},departments:[
      {id:'sales',memberUids:['branch'],permissions:{pipelineAccess:'specific',pipelineIds:['start','books']}},
      {id:'factory',headUid:'manager',permissions:{pipelineAccess:'all',pipelineIds:['prod']}},
    ]},
    {id:'explicit',departments:[{id:'child',memberUids:['subordinate']}]}
  ]};
  const config={books:{accessMode:'restricted',accessMemberUids:['member'],accessNodeIds:['explicit'],viewAllMemberUids:['member']},
    start:{accessMode:'inherit',hidden:[]},other:{accessMode:'inherit',viewAllMemberUids:['viewer']}};
  save('org:structure',structure);
  save('org:fieldConfig',config);
  const env={DB:{
    prepare(sql) {
      const stmt=db.prepare(sql);
      let args=[];
      return {bind(...values){args=values;return this;},first:async()=>stmt.get(...args),
        all:async()=>({results:stmt.all(...args)}),run:async()=>stmt.run(...args)};
    },
    batch:async list=>Promise.all(list.map(stmt=>stmt.run())),
  }};
  const claims={sub:'fb',email:'branch@test'};
  const ctx=vm.createContext({URL,Response,Request,JSON,Set,Map,console,auth:{claims},
    requireAuthFlexible:async()=>({claims}),corsHeaders:()=>({}),auditLog:async()=>{},
    json:(data,status=200)=>Response.json(data,{status})});
  vm.runInContext([
    part('async function resolveCanonicalUser(', '// ── Audit log helper'),
    part('const CAMEL_OVERRIDES =', 'async function fetchAllRows'),
    part('async function respondPipelinesForUser(', 'async function handleMetaAdsList'),
    part('const LIST_CONFIG =', 'async function handleFileDownload'),
    part('async function requireAdmin(', '// ── Deal-card handlers'),
    part('async function handleFieldConfigGet(', '// ── User channels'),
  ].join('\n'),ctx);
  return {db,env,ctx,config,structure,claims,save,forUser:uid=>ctx.resolveOrgPermissions(env,uid)};
}

test('only direct org selections, personal grants and specifically invited departments add pipelines',async t=>{
  const f=fixture(t);
  for (const [uid,expected] of Object.entries({general:[],unknown:[],manager:['prod'],branch:['start'],
    viewer:['other'],member:['books'],subordinate:['books']})) {
    assert.deepEqual([...(await f.forUser(uid)).pipelineIds],expected,uid);
  }
  assert.equal((await f.forUser('director')).pipelineIds,null);
  assert.deepEqual([...(await f.forUser('member')).viewAllPipelineIds],['books']);
  assert.deepEqual([...(await f.ctx.resolveOrgPermissions(f.env,'alt',new Set(['alt','member']))).pipelineIds],['books']);
  f.config.books.accessMemberUids=[];
  f.save('org:fieldConfig',f.config);
  assert.deepEqual([...(await f.forUser('member')).pipelineIds],[]);
  f.db.exec("DELETE FROM kv WHERE k='org:fieldConfig'");
  assert.deepEqual([...(await f.forUser('branch')).pipelineIds],[]);
  f.db.exec('DELETE FROM kv');
  assert.deepEqual([...(await f.forUser('director')).pipelineIds],[]);
});

test('no implicit Pllato grant from a portal login or trainer, even with administrator role',async t=>{
  const {ctx,env,claims}=fixture(t);
  const ids=async extra=>[...(await ctx.resolveCanonicalUser(env,{...claims,app_session:true,...extra})).orgPerms.pipelineIds];
  assert.deepEqual(await ids({app_is_admin:true}),[]);
  const crm_access={pipelines:['start','production'],dealScope:'all'};
  assert.deepEqual(await ids({crm_access,app_apps:{sdr_training:true}}),[]);
  assert.deepEqual(await ids({crm_access,app_apps:{pllato_sales_crm:true}}),['start']);
});

test('list, stage counts, mirrors and deep links cannot reveal a restricted pipeline to its old owner',async t=>{
  const {ctx,env,claims}=fixture(t);
  const me=await ctx.resolveCanonicalUser(env,claims);
  assert.equal(me.role,'admin');
  const list=async query=>(await ctx.handleList(new Request('https://test/api/list/deals?'+query),env,'deals')).json();
  assert.equal((await list('pipeline=books&allEvents=1')).total,0);
  assert.deepEqual((await list('pipeline=books&countsOnly=1')).counts,{});
  assert.equal((await list('pipeline=start')).total,1);
  assert.equal((await list('pipeline=all')).items[0].mirroredIn,null);
  assert.equal(await (await ctx.respondDealForUser(env,{},'b',me)).json(),null);
  assert.equal(await ctx.canReadDeal(env,me,'b'),false);
  assert.equal((await ctx.respondPipelinesForUser(env,{}, {},me,'books')).status,404);
  assert.deepEqual(Object.keys(await (await ctx.respondPipelinesForUser(env,{}, {},me)).json()),['start']);
});

test('editing one pipeline preserves hidden settings, and a hidden pipeline cannot be edited',async t=>{
  const {ctx,env,db,config}=fixture(t);
  const put=body=>ctx.handleFieldConfigPut(new Request('https://test/',{method:'PUT',body:JSON.stringify({config:body})}),env);
  const result=await (await put({start:{accessMode:'inherit',hidden:['x']}})).json();
  assert.equal(result.partialUpdates,true);
  assert.deepEqual(Object.keys(result.config),['start']);
  assert.deepEqual(result.config.start.hidden,['x']);
  assert.equal((await put({books:{accessMode:'inherit'}})).status,403);
  const after=JSON.parse(db.prepare("SELECT v FROM kv WHERE k='org:fieldConfig'").get().v);
  assert.deepEqual(after.books,config.books);
  assert.deepEqual(after.other,config.other);
});
