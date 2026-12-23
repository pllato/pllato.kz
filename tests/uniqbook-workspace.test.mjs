import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html=fs.readFileSync(new URL('../app.html',import.meta.url),'utf8');
const block=html.slice(html.indexOf('/* ===== Рабочее пространство Uniqbook'),html.indexOf('// модуль →'));
const periods=html.slice(html.indexOf('const FINANCE_CHART_PERIOD_META ='),html.indexOf('let FINANCE_CHART_PERIOD='));
function setup(search='?ws=uniqbook'){
  const tab=ws=>({dataset:{ws},hidden:ws!=='pllato',classList:{toggle(){}},setAttribute(){}});
  const main=tab('pllato'),book=tab('uniqbook'),charts={innerHTML:'',replaceChildren(){this.innerHTML='';}};
  const elements={'ws-pllato':{hidden:false},'ws-uniqbook':{hidden:true},ubCharts:charts};
  let token='test',status=200;
  const calls=[];
  const document={
    getElementById:id=>elements[id],querySelectorAll:()=>[main,book],
    querySelector:s=>s.startsWith('#wsBar')?book:null,addEventListener(){},
  };
  const c=vm.createContext({
    URL,URLSearchParams,AbortSignal,document,setInterval(){},mEsc:String,
    sessionStorage:{getItem(){},setItem(){}},location:{search,href:'https://pllato.kz/app.html'+search},
    history:{replaceState(){}},getSession:()=>({token}),chartFullscreenButton:()=>'Развернуть',
    fetch:async(url,options)=>{
      assert.equal(options.headers.Authorization,'Bearer test');
      assert.equal(options.cache,'no-store');
      const params=new URL(url).searchParams;
      calls.push(params.toString());
      if(status!==200) return new Response(null,{status});
      if(params.has('access')) return Response.json({ok:true});
      const series=Array.from({length:8},(_,i)=>({
        value:i===7?5:i===6?0:null,views:i===7?13:i===6?0:null,
        label:'date'+i,partial:i===7,startMs:Date.now()-(7-i)*86400000,
      }));
      return Response.json({ok:true,period:params.get('period'),series,trackingSince:series[6].startMs});
    },
  });
  vm.runInContext(periods+block,c);
  return {book,charts,elements,calls,c,status:s=>{status=s;},logout:()=>{token=null;}};
}

test('Uniqbook replaces Pixel and remains hidden until ELC authorizes the user',async()=>{
  assert.match(html,/data-ws="uniqbook"[^>]+ hidden /);
  assert.doesNotMatch(html,/data-ws="pixel"|id="ws-pixel"/);
  const x=setup();
  x.status(403);
  await x.c.restoreWorkspace();
  x.c.switchWorkspace('uniqbook');
  assert.equal(x.book.hidden,true);
  assert.equal(x.elements['ws-uniqbook'].hidden,true);
  assert.deepEqual(x.calls,['access=1']);
});
test('authorized deep link renders the native chart, skips missing dates and retains a measured zero',async()=>{
  const x=setup();
  await x.c.restoreWorkspace();
  assert.equal(x.book.hidden,false);
  assert.equal(x.elements['ws-pllato'].hidden,true);
  assert.deepEqual(x.calls,['access=1','period=day&points=8']);
  assert.match(x.charts.innerHTML,/fc-grid fc-aligned-grid/);
  assert.match(x.charts.innerHTML,/ub-period-value">5</);
  assert.match(x.charts.innerHTML,/Развернуть/);
  assert.equal((x.charts.innerHTML.match(/<title>date/g)||[]).length,2);
  assert.match(x.charts.innerHTML,/<title>date6: 0/);
  x.c.setUniqbookMetric('views');
  assert.match(x.charts.innerHTML,/ub-period-value">13</);
  await x.c.setUniqbookPeriod('week');
  await x.c.setUniqbookPeriod('month');
  assert.deepEqual(x.calls.slice(-2),['period=week&points=8','period=month&points=8']);
  x.status(403);
  await x.c.refreshUniqbook();
  assert.equal(x.book.hidden,true);
  assert.equal(x.elements['ws-pllato'].hidden,false);
  assert.equal(x.charts.innerHTML,'');
});
test('Pllato remains the default and an unavailable source never becomes zero visits',async()=>{
  const x=setup('');
  await x.c.restoreWorkspace();
  assert.deepEqual(x.calls,['access=1']);
  x.status(502);
  await x.c.switchWorkspace('uniqbook');
  assert.match(x.charts.innerHTML,/Не удалось обновить/);
  assert.doesNotMatch(x.charts.innerHTML,/ub-period-value">0</);
  x.logout();
  await x.c.refreshUniqbook();
  assert.equal(x.book.hidden,true);
  assert.equal(x.charts.innerHTML,'');
});
test('a late response cannot override a newer period or the chosen tab',async()=>{
  const x=setup();
  await x.c.restoreWorkspace();
  const original=x.c.fetch;
  let resolve;
  x.c.fetch=(...args)=>new Promise(r=>{resolve=()=>r(original(...args));});
  const late=x.c.setUniqbookPeriod('week');
  x.c.fetch=original;
  await x.c.setUniqbookPeriod('month');
  resolve();
  await late;
  assert.match(x.charts.innerHTML,/Динамика по месяцам/);
  x.c.switchWorkspace('pllato');
  await x.c.restoreWorkspace();
  assert.equal(x.elements['ws-uniqbook'].hidden,true);
});
