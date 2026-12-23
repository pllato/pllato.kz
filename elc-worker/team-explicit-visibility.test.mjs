import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const html = readFileSync(new URL('../team.html', import.meta.url), 'utf8');
function section(first, after) {
  const start = html.indexOf(first);
  const end = html.indexOf(after, start + first.length);
  assert.ok(start >= 0 && end > start, first);
  return html.slice(start, end);
}

function fixture(ids) {
  const pipelines = {
    private: {id:'private', name:'Uniqbook', isActive:1},
    old: {id:'old', name:'Archive', isActive:0},
    work: {id:'work', name:'ELC', isActive:1},
  };
  const storage = new Map([['elc:activePipelineId', 'private'], ['elc:pipelineOrder', '["private","work","old"]']]);
  const el = {innerHTML:'', querySelectorAll:() => [], querySelector:() => ({})};
  const ctx = vm.createContext({
    window: {currentUser:{canonicalUid:'staff',role:'admin',orgPerms:{pipelineIds:ids}}},
    dealsState: {pipelines,activePipelineId:null,dealsByPipeline:{},view:'list'},
    escapeHtml:String, clearDealsBulkSelection(){}, attachPipelineTabHandlers(){},
    location:{search:'?pipeline=Uniqbook'}, URLSearchParams,
    localStorage:{getItem:key=>storage.get(key),setItem:(key,v)=>storage.set(key,v),removeItem:key=>storage.delete(key)},
    fbAuth:{currentUser:{getIdToken:async()=> 'token'}},
    document:{getElementById:()=>el,querySelector:()=>null}, console,
    WORKER_RTDB_URL:'https://test/api/rtdb', WORKER_BASE_URL:'https://test',
    fetch:async url => ({ok:true,json:async()=>url.includes('pipelines.json') ? pipelines : {}}),
  });
  vm.runInContext(
    section("Object.defineProperty(dealsState, 'pipeline'", 'async function patchPipelineActiveState(')
    + section('const dealsPagedState =', 'window.resetDealsCacheAndReload =')
    + section('async function loadFieldConfig(', 'async function openFieldConfigModal(')
    + section('async function loadDealsMeta(', 'function openPipelineEditModal(')
    + section('function renderPipelineTabs()', 'function pipelineCardFieldFlags(')
    + section('function renderSettingsPipelinesList()', 'async function renderSettingsPermissions('), ctx);
  return {ctx,el,storage};
}

test('only an authenticated director can have global access, even for administrators',()=>{
  const {ctx}=fixture(null);
  for(const user of [null, {role:'admin'}, {role:'admin',orgPerms:{}},ctx.window.currentUser]){
    ctx.window.currentUser=user;
    assert.equal(ctx.renderPipelineTabs(),'');
  }
  ctx.window.currentUser.orgPerms.isDirector = true;
  assert.match(ctx.renderPipelineTabs(),/Uniqbook/);
  ctx.window.currentUser.orgPerms.pipelineIds=['work'];
  assert.doesNotMatch(ctx.renderPipelineTabs(),/Uniqbook|new-pipeline/);
  ctx.window.currentUser.suspended=true;
  assert.equal(ctx.renderPipelineTabs(),'');
});

test('stale tabs, hidden archives, names, IDs and manual switching cannot override the whitelist',async()=>{
  const {ctx,el,storage}=fixture(['work']);
  assert.equal(ctx.resolveRequestedPipelineId(),null);
  ctx.location.search='?pipeline=private';
  assert.equal(ctx.resolveRequestedPipelineId(),null);
  ctx.dealsState.viewArchivedId = 'old';
  ctx.viewArchivedPipeline('old');
  ctx.setActivePipeline('private');
  assert.equal(ctx.dealsState.activePipelineId,null);
  ctx.renderSettingsPipelinesList();
  assert.doesNotMatch(el.innerHTML,/Uniqbook|Archive/);
  assert.match(el.innerHTML,/ELC/);
  assert.equal(ctx.getArchivedPipelines().length,0);
  await ctx.loadDealsMeta();
  assert.deepEqual(Object.keys(ctx.dealsState.pipelines),['work']);
  assert.equal(storage.get('elc:activePipelineId'),'work');
  assert.equal(ctx.dealsState.pipeline.name,'ELC');
  assert.doesNotMatch(ctx.renderPipelineTabs(),/Uniqbook|Archive/);
});

test('no grants means no unfiltered deals, counters or create buttons in either view',async()=>{
  for (const view of ['list','kanban']) {
    const {ctx,el,storage}=fixture([]);
    ctx.dealsState.view=view;
    ctx.dealsState.deals=[{id:'old'}];
    await ctx.renderDeals(el);
    assert.match(el.innerHTML,/Нет доступных воронок/);
    assert.doesNotMatch(el.innerHTML,/new-pipeline|manage-pipelines|deals-count|Uniqbook/);
    assert.equal(storage.has('elc:activePipelineId'),false);
    assert.equal(ctx.dealsState.deals.length,0);
    assert.equal(ctx.dealsState.pipeline,null);
  }
});

test('direct link to an allowed archive works, active tab hides it again', async()=>{
  const {ctx}=fixture(['work','old']);
  ctx.location.search='?pipeline=archive';
  await ctx.loadDealsMeta();
  assert.equal(ctx.dealsState.activePipelineId,'old');
  assert.match(ctx.renderPipelineTabs(),/Archive/);
  ctx.setActivePipeline('work');
  assert.doesNotMatch(ctx.renderPipelineTabs(),/Archive/);
});

test('updating card fields keeps explicit access and cannot replace another pipeline configuration',async()=>{
  const {ctx}=fixture(['work']);
  let sent;
  const config={work:{accessMode:'restricted',accessMemberUids:['a']},private:{hidden:['title']}};
  ctx.fetch=async (url,init)=>{if(init.body)sent=JSON.parse(init.body);return{ok:true,json:async()=>({config,partialUpdates:true})}};
  await assert.rejects(ctx.saveFieldConfig('work',{}));
  await ctx.loadFieldConfig();
  await assert.rejects(ctx.saveFieldConfig('private',{}));
  assert.equal(sent,undefined);
  await ctx.saveFieldConfig('work',{hidden:['email']});
  assert.deepEqual(sent.config,{work:{accessMode:'restricted',accessMemberUids:['a'],hidden:['email']}});
});

test('cached responses are scoped by both identity and current permissions',()=>{
  const {ctx}=fixture(['work']);
  vm.runInContext("const CACHE_VERSION='v6';"+section('  function buildCacheKey(', '  const _origFetch ='),ctx);
  const key=()=>ctx.buildCacheKey('contacts.json','?auth=privateToken');
  const first=key();
  assert.doesNotMatch(first,/privateToken/);
  ctx.window.currentUser.canonicalUid='new';
  assert.notEqual(key(),first);
  ctx.window.currentUser.canonicalUid='staff';
  ctx.window.currentUser.orgPerms.pipelineIds=[];
  assert.notEqual(key(),first);
});

test('returning to CRM refreshes the session when a permission was removed',async()=>{
  const {ctx}=fixture(['private','work']);
  ctx.window.currentUser.isLinked=true;
  ctx.AbortSignal=AbortSignal;
  let reloads=0;
  ctx.location.reload=()=>reloads++;
  ctx.fetch=async()=>({ok:true,json:async()=>({...ctx.window.currentUser,orgPerms:{pipelineIds:['work']}})});
  vm.runInContext(section('let lastPipelineCheck =',"window.addEventListener('elc:visible', refreshPipelineAccess)"),ctx);
  await ctx.refreshPipelineAccess();
  assert.equal(reloads,1);
});

test('branch administrator dashboard uses scoped counters for deals',async()=>{
  const {ctx}=fixture(['work']);
  const requests=[];
  ctx.WORKER_LIST_URL='https://test/api/list';
  ctx.effectiveScope=()=> 'all';
  ctx.fetchShallowKeys=async key=>{requests.push(key);return 1};
  ctx.fetch=async url=>{requests.push(new URL(url).pathname);return{ok:true,json:async()=>({total:1})}};
  vm.runInContext(section('async function loadDashboardStats()', 'async function fetchShallowKeys('),ctx);
  await ctx.loadDashboardStats();
  assert.deepEqual(requests.sort(),['/api/list/contacts','/api/list/deals','/api/list/tasks','users']);
});

test('a revoked deal cannot reopen from an existing board or list cache',async()=>{
  const {ctx} = fixture(['work']);
  const stale = {id:'deal_old', pipelineId:'work', title:'Private'};
  ctx.dealsState.deals=[stale];
  ctx.lastPipelineCheck=10000;
  let requests=0, refreshes=0;
  ctx.refreshPipelineAccess=()=>refreshes++;
  ctx.showToast=()=>{};
  ctx.fetch=async(url,opts)=>{
    requests++;
    assert.match(url,/\/deals\/deal_old\.json$/);
    assert.equal(opts.cache,'no-store');
    return {ok:true,json:async()=>null};
  };
  vm.runInContext(section('function getDealRecordId(', 'function getDealPublicId(')
    +section('async function openDealCard(dealKey)', '  const dealRecordId = getDealRecordId(deal);')
    +"throw new Error('stale card opened');}",ctx);
  await ctx.openDealCard('old');
  assert.equal(requests,1);
  assert.equal(refreshes,1);
});
