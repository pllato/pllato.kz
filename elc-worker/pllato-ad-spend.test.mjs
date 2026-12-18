import test from 'node:test';
import assert from 'node:assert/strict';
import { advertiserHourUtc, sumAdSpend } from './pllato-ad-spend.js';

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
