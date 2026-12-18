import test from 'node:test';
import assert from 'node:assert/strict';
import { advertiserHourUtc, sumAdSpend, importedPllatoSpend } from './pllato-ad-spend.js';

const row = (date, hour, spend) => ({
  date_start: date,
  hourly_stats_aggregated_by_advertiser_time_zone: hour + ':00:00 - ' + hour + ':59:59',
  spend: String(spend),
});

test('spend is split at Thursday 14:00 Almaty in the advertiser timezone', () => {
  const boundary = Date.parse('2026-12-17T09:00:00Z');
  const buckets = [{startMs:boundary-86400000,endMs:boundary},{startMs:boundary,endMs:boundary+86400000}];
  assert.equal(advertiserHourUtc('2026-12-17', 14, 'Asia/Almaty'), boundary);
  assert.deepEqual(sumAdSpend([
    row('2026-12-17','13',12.49),row('2026-12-17','14',7.25),row('2026-12-17','15',3.5),
  ], buckets, 'Asia/Almaty', boundary+3600000),[12.49,7.25]);
  assert.equal(advertiserHourUtc('2026-12-17', 1, 'America/Los_Angeles'), boundary);
});

test('malformed insights cannot turn into a zero spend report', () => {
  assert.throws(() => sumAdSpend([{spend:'12'}], [], 'Asia/Almaty', Date.now()), /invalid hourly spend/);
});


test('historical exports show only covered intervals and preserve zero spend',()=>{
 const t=Date.parse('2026-12-17T09:00:00Z'), hour=3600000;
 const snapshot={coverageStartMs:t,asOfMs:t+3*hour,accounts:[
   {id:'861391267052436',currency:'USD',hourly:[[t,1234],[t+hour,567],[t+2*hour,100]]},
   {id:'1557140509184902',currency:'USD',hourly:[]},
 ]};
 const buckets=[
   {startMs:t-hour,endMs:t},
   {startMs:t,endMs:t+2*hour},
   {startMs:t+2*hour,endMs:t+4*hour,partial:true},
   {startMs:t+4*hour,endMs:t+5*hour},
 ];
 const result=importedPllatoSpend(snapshot,buckets);
 assert.equal(result.source,'meta-export');
 assert.equal(result.fetchedAt,t+3*hour);
 assert.deepEqual(result.accounts[0].spend,[null,18.01,1,null]);
 assert.deepEqual(result.accounts[1].spend,[null,0,0,null]);
 buckets[2].partial=false;
 assert.equal(importedPllatoSpend(snapshot,buckets).accounts[0].spend[2],null);
});
