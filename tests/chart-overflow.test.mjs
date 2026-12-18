import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {DatabaseSync} from 'node:sqlite';
const app=fs.readFileSync(new URL('../app.html',import.meta.url),'utf8');
function extract(source,name){const start=source.indexOf('function '+name+'(');return source.slice(start,source.indexOf('\n}',start)+2);}
for(const name of ['financeChartSvg','pxChartSvg'])test(name+' expands for overflow and moves configured guide with its label',()=>{
 const c=vm.createContext({advertisingChart:()=>false,MANAGER_CHARTS:{},CHART_EFFECTIVE_ACCESS:{},financeChartScale:()=>100,pxBinding:()=>({max:100}),FINANCE_CHART_META:{inquiries:{color:'blue',title:'Test'}},mEsc:String,financeValue:(_,v)=>String(v),pxValue:(_,v)=>String(v),financePointComments:()=>[]});
 vm.runInContext(extract(app,name),c);
 const series=[{value:50,label:'one',start:1,end:2},{value:200,label:'two',start:2,end:3,partial:true}];
 const svg=c[name](name==='financeChartSvg'?'inquiries':{key:'inquiries',title:'Test',color:'blue'},series);
 assert.match(svg,/y1="342(?:\.0)?"[^>]*y2="342(?:\.0)?"/);
 assert.match(svg,/y="304(?:\.0)?"[^>]*>Максимум шкалы: 100/);
 assert.match(svg,/cy="480\.0"/);
 assert.match(svg,/cy="66\.0"/);
 assert.match(svg,/y1="618"/);
});
test('inquiries exclude invalid imports but retain legitimate archived deals',async()=>{
 const source=fs.readFileSync(new URL('../elc-worker/worker.js',import.meta.url),'utf8');
 const db=new DatabaseSync(':memory:');db.exec("CREATE TABLE pipelines(id TEXT,name TEXT);INSERT INTO pipelines VALUES('p','Pllato Старт');CREATE TABLE deals(pipeline_id TEXT,bitrix_date_create TEXT,custom_fields TEXT,archived INTEGER);INSERT INTO deals VALUES('p','2026-10-27',NULL,0),('p','2026-10-27','{}',1),('p','2026-10-27','{\"analyticsExcluded\":true}',1);");
 const env={DB:{prepare(sql){return {bind(...args){return {first:async()=>db.prepare(sql).get(...args),all:async()=>({results:db.prepare(sql).all(...args)})};}}}}};
 const c=vm.createContext({URL,buildChartBuckets:()=>[{start:'2026-10-01'}],countIntoBuckets:rows=>[{value:rows.length}],json:x=>x});
 vm.runInContext('async '+extract(source,'handlePublicPllatoInquiries'),c);
 const result=await c.handlePublicPllatoInquiries(new Request('https://test'),env);assert.equal(result.series[0].value,2);db.close();
});
test('automatic scale and configured headroom retain top guide; manager peaks also fit',()=>{
 const c=vm.createContext({advertisingChart:()=>false,MANAGER_CHARTS:{},CHART_EFFECTIVE_ACCESS:{},financeChartScale:()=>0,FINANCE_CHART_META:{inquiries:{color:'blue',title:'Test'}},mEsc:String,financeValue:(_,v)=>String(v),financePointComments:()=>[]});
 vm.runInContext(extract(app,'financeChartSvg'),c);
 const series=[{value:50,label:'one',start:1,end:2}];
 assert.match(c.financeChartSvg('inquiries',series),/y="28"[^>]*>Максимум шкалы: 50/);
 c.financeChartScale=()=>100;
 assert.match(c.financeChartSvg('inquiries',series),/cy="342.0"/);
 c.MANAGER_CHARTS={inquiries:[{email:'a',name:'A',series:[{...series[0],value:200}]}]};c.managerColor=()=> 'red';
 const svg=c.financeChartSvg('inquiries',series);assert.match(svg,/cy="480.0"/);assert.match(svg,/y="304"[^>]*>Максимум шкалы: 100/);
});
test('production activity uses the same overflow guide and zero line',()=>{
 const source=fs.readFileSync(new URL('../app/production-activity.js',import.meta.url),'utf8');
 const start=source.indexOf(' function svg('),end=source.indexOf('\n function connection',start);
 const c=vm.createContext({colors:{total:'blue'},esc:String});vm.runInContext(source.slice(start,end),c);
 const svg=c.svg([{key:'total',name:'Total',points:[{value:50},{value:200}]}],100);
 assert.match(svg,/y1="342" y2="342"/);assert.match(svg,/y="304"[^>]*>Максимум шкалы: 100/);assert.match(svg,/cy="480"/);assert.match(svg,/y1="618" y2="618"/);
});
test('combined KEP chart uses separate activity maxima and keeps the actual values',()=>{
 const kep=[{start:1,end:2,label:'01.12',value:10},{start:2,end:3,label:'02.12',value:5,partial:true}];
 const manager=(first,second)=>[{email:'irina@example.test',name:'Irina',series:kep.map((p,i)=>({...p,value:i?second:first}))}];
 const c=vm.createContext({
  KEP_METRICS:['kep','callsOut','waOut'],KEP_ACTIVITY_MANAGER:null,
  MANAGER_CHARTS:{callsOut:manager(50,20),waOut:manager(5,2)},CHART_EFFECTIVE_ACCESS:{},
  FINANCE_CHART_META:{kep:{title:'КЭП',color:'purple'},callsOut:{title:'IP-звонки',color:'teal',dash:'8 4'},waOut:{title:'WhatsApp',color:'blue',dash:'3 4'}},
  financeChartScale:kind=>({kep:20,callsOut:100,waOut:20})[kind],
  advertisingChart:()=>false,mEsc:String,financeValue:(_,v)=>String(v),financePointComments:()=>[],
 });
 for(const fn of ['financeChartSvg','kepActivitySvgLine','kepActivityModel','kepChartScales'])vm.runInContext(extract(app,fn),c);
 const result=c.kepActivityModel(kep);
 assert.equal(result.selected,'irina@example.test');
 assert.equal(result.options.has(''),false);
 const svg=c.financeChartSvg('kep',kep,result.activityLines);
 assert.match(svg,/points="50,342\.0"/);
 assert.match(svg,/data-kep-line="callsOut" data-chart-series="callsOut"><path class="fc-series-line fc-series-secondary" d="M50,342\.0 "/);
 assert.match(svg,/data-kep-line="waOut" data-chart-series="waOut"><path class="fc-series-line fc-series-secondary" d="M50,480\.0 "/);
 assert.match(svg,/<title>IP-звонки · 01\.12: 50<\/title>/);
 assert.match(svg,/<title>WhatsApp · 02\.12: 2<\/title>/);
 assert.match(c.kepChartScales(kep,result.activityLines),/IP-звонки <small>макс\. 100<\/small>.*WhatsApp <small>макс\. 20<\/small>/);
});
test('combined inquiries chart retains separate monetary scales and gaps',()=>{
 const series=[{start:1,end:2,label:'01.12',value:50},{start:2,end:3,label:'02.12',value:25},{start:3,end:4,label:'03.12',value:40,partial:true}];
 const c=vm.createContext({
  PLLATO_SPEND:{complete:true,currency:'USD',points:series.map((p,i)=>({...p,spend:i===1?null:100,cost:i===1?null:i===0?1:4}))},
  INQUIRY_METRICS:['inquiries','adSpend','leadCost'],MANAGER_CHARTS:{},CHART_EFFECTIVE_ACCESS:{},
  FINANCE_CHART_META:{inquiries:{title:'Обращения',color:'purple'},adSpend:{title:'Расходы',color:'brown',dash:'8 4'},leadCost:{title:'Стоимость',color:'blue',dash:'3 4'}},
  financeChartScale:kind=>({inquiries:100,adSpend:400,leadCost:5})[kind],
  advertisingChart:kind=>['adSpend','leadCost'].includes(kind),mEsc:String,
  financeValue:(kind,v)=>String(v)+(kind==='inquiries'?'':' $'),financePointComments:()=>[],
 });
 for(const fn of ['financeChartSvg','kepActivitySvgLine','inquiryAdvertisingLines','inquiryChartLegend'])vm.runInContext(extract(app,fn),c);
 const lines=c.inquiryAdvertisingLines(),svg=c.financeChartSvg('inquiries',series,lines);
 assert.match(svg,/data-kep-line="adSpend" data-chart-series="adSpend"><path class="fc-series-line fc-series-secondary" d="M50,480\.0  "/);
 assert.match(svg,/data-kep-line="leadCost" data-chart-series="leadCost"><path class="fc-series-line fc-series-secondary" d="M50,176\.4  "/);
 assert.match(svg,/cy="507\.6"/);
 assert.match(svg,/−4 \$/);
 assert.match(svg,/openFinancePointDetails\('leadCost',3,4,4\)/);
 assert.match(svg,/stroke-dasharray="8 4"/);
 assert.match(svg,/stroke-dasharray="3 4"/);
 assert.doesNotMatch(svg,/Расходы · 02\.12/);
 assert.match(c.inquiryChartLegend(series,lines),/макс\. 400 \$/);
 assert.match(c.inquiryChartLegend(series,lines),/0 сверху → −5 \$ снизу/);
 assert.match(svg,/Максимум: 400 \$/);
 assert.match(svg,/0 → −5 \$/);
 const crowded=c.kepActivitySvgLine(lines[0],i=>(i+.5)*100,66,618,[[466],[],[466]]);
 assert.match(crowded,/fc-series-value-highlight[^>]*y="466\.0"[^>]*aria-hidden="true">100 \$/);
});

test('series highlighting includes points and legend and clears within the current chart',()=>{
 const c=vm.createContext({});
 vm.runInContext('function chartSeriesScope(marker){return marker?.scope;}\n'+extract(app,'highlightChartSeries'),c);
 const item=key=>{const classes=new Set();return {dataset:{chartSeries:key},classes,classList:{toggle(name,on){if(on)classes.add(name);else classes.delete(name);}}};};
 const points=[item('inquiries'),item('leadCost'),item('leadCost'),item('adSpend')];
 const scope={querySelectorAll:()=>points};
 points.forEach(point=>point.scope=scope);
 c.highlightChartSeries(points[1]);
 assert.deepEqual(points.map(p=>[...p.classes]),[['fc-series-muted'],['fc-series-active'],['fc-series-active'],['fc-series-muted']]);
 c.highlightChartSeries(null,scope);
 assert.ok(points.every(p=>p.classes.size===0));
 assert.match(app,/class="fc-series-hit"/);
});
