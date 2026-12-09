import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {paymentCardTitle,paymentLabel} from '../crm/worker/payment-card-fields.js';
const worker=fs.readFileSync(new URL('../crm/worker/worker.js',import.meta.url),'utf8');
const start=worker.indexOf('function normalizeProjectFinance('),end=worker.indexOf('\nfunction ',start+1);
const context={normalizeChartAccess:v=>v||{},paymentCardTitle,paymentLabel,isObject:v=>v&&typeof v==='object'&&!Array.isArray(v)};vm.createContext(context);vm.runInContext(worker.slice(start,end),context);
const original={money:{demo:{title:'Новое название',deal:1000,pays:[{sum:100,d:'2026-10-13',at:1791882000000,label:'Аванс'}],paymentPlan:[{id:'second',label:'После согласования',dueAt:1792486800000},{id:'final',label:'Сдача проекта',dueAt:1794906000000}]}}};
const result=context.normalizeProjectFinance(original);const again=context.normalizeProjectFinance(result);
assert.equal(again.money.demo.title,'Новое название');assert.equal(again.money.demo.pays[0].label,'Аванс');assert.equal(again.money.demo.pays[0].sum,100);assert.equal(again.money.demo.paymentPlan[0].label,'После согласования');assert.equal(again.money.demo.paymentPlan[0].percent,45);assert.equal(again.money.demo.paymentPlan[0].dueAt,1792486800000);
const app=fs.readFileSync(new URL('../app.html',import.meta.url),'utf8');
const a=app.indexOf('function ensurePaymentPlan('),b=app.indexOf('function paymentPlanTaskId',a);
Object.assign(context,{MONEY:again.money,PAYMENT_PLAN_STAGES:[{id:'second',label:'Второй платёж',percent:45,weeks:2},{id:'final',label:'Финальный платёж',percent:45,weeks:6}],PRESET_PAYMENT_PLANS:{},firstProjectPaymentAt:()=>1791882000000,mDeal:()=>1000,projectIsAutoComplete:()=>false});
vm.runInContext(app.slice(a,b),context);context.ensurePaymentPlan('demo');assert.equal(context.MONEY.demo.paymentPlan[0].label,'После согласования');assert.equal(context.MONEY.demo.paymentPlan[0].dueAt,1792486800000);
console.log('Payment title, received label/amount/date and auto stage name survive server normalization and reopening.');

const weekEnd=Date.parse('2026-12-10T14:00:00+05:00');
const payment=sum=>({sum});
const customers={
  'Аванс':{deal:100,pays:[payment(10)]},
  'Ядро':{deal:100,pays:[payment(10),payment(45)],paymentPlan:[{id:'final',dueAt:weekEnd+1}]},
  'К выпуску':{deal:100,pays:[payment(10),payment(45)],paymentPlan:[{id:'final',dueAt:weekEnd-1}]},
  'Выпуск вручную':{deal:100,pays:[payment(10),payment(45)]},
  'Оплачен':{deal:100,pays:[payment(10),payment(90)]},
  'Завершён вручную':{deal:100,pays:[payment(10)],completedAt:1},
  'Без оплаты':{deal:100,pays:[payment(0)]},
  'Нет доступа':{deal:100,pays:[payment(10)]},
};
const releaseContext=vm.createContext({
  MONEY:customers,MONEY_LOADED:true,canSeeProjectMoney:()=>true,
  FINANCE_WEEK_TASKS:[{kind:'releases',sourceProjectId:'Выпуск вручную',start:weekEnd-86400000}],
  document:{querySelectorAll:()=>Object.keys(customers).map(appId=>({dataset:{appId}}))},
  cardAllowed:card=>card.dataset.appId!=='Нет доступа',projName:id=>id,
  financeWeekBoundsAt:()=>({start:weekEnd-7*86400000,end:weekEnd}),financeWeekShortDate:()=>'09.12',
});
for(const name of ['mEsc','mDeal','mRecv','projectIsAutoComplete','projectIsComplete','paymentPlanProjectToken','planIsCustom','receivedProjectPayments','almatyAtFromInput','releaseClientAge','releaseClientsMarkup']){
  const start=app.indexOf('function '+name+'(');
  assert.ok(start>=0,name);
  vm.runInContext(app.slice(start,app.indexOf('\nfunction ',start+1)),releaseContext);
}
const board=releaseContext.releaseClientsMarkup();
const lanes=board.split('<section class="release-client-lane">').slice(1);
assert.equal(lanes.length,3);
assert.match(lanes[0],/Старты.*Аванс/);
assert.match(lanes[1],/Вторые оплаты.*Ядро/);
assert.match(lanes[2],/На завершении.*Выпуск вручную.*К выпуску/);
assert.doesNotMatch(board,/Оплачен|Завершён вручную|Без оплаты|Нет доступа/);
customers['Аванс'].pays.push(payment(45));
assert.match(releaseContext.releaseClientsMarkup().split('<section class="release-client-lane">')[2],/Вторые оплаты.*Аванс/);

const now=Date.parse('2026-12-09T10:00:00+05:00');
const age=dueAt=>Array.from(Object.values(releaseContext.releaseClientAge('Ядро',2,dueAt,now)));
customers['Ядро'].pays=[{sum:45,d:'2026-12-01'},{sum:10,at:Date.parse('2026-11-10T23:00:00+05:00')}];
assert.deepEqual(age(0),['29','8']);
assert.deepEqual(age(weekEnd-1),['29','6']);
customers['Ядро'].pays[0].d='2026-12-08';
assert.deepEqual(age(weekEnd-1),['29','1']);
delete customers['Ядро'].pays[0].d;
assert.deepEqual(age(0),['—','—']);
