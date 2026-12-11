import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { summarizePaidProjects } from './paid-project-attribution.js';

const first = { company_id: 'company-1', attribution: { campaignId: '123', campaign: 'A', marketingAccount: 'Meta', targetologist: 'T' } };
const repeat = { company_id: 'company-1', attribution: { campaignId: '456', campaign: 'B', marketingAccount: 'Meta' } };
const other = { contact_id: 'person-2', attribution: { channelKey: 'youtube' } };
const noSource = { contact_id: 'person-3', attribution: { channelKey: 'unknown', channelLabel: 'private detail' } };
const deals = new Map([['d1', first], ['d2', repeat], ['d3', other], ['d4', noSource]]);
const projects = [
  { id: 'p2', dealId: 'd2', firstPaidAt: 300 },
  { id: 'p1', dealId: 'd1', firstPaidAt: 100 },
  { id: 'p3', dealId: 'd3', firstPaidAt: 200 },
  { id: 'p4', dealId: 'missing', firstPaidAt: 0 },
  { id: 'p5', dealId: 'd4', firstPaidAt: 250 },
];

test('uses the first order to attribute repeat projects and includes unlinked orders in the total', () => {
  const result = summarizePaidProjects({ projects, deals }, row => row.attribution, 200, 301);
  assert.equal(result.all.paidProjects, 5);
  assert.equal(result.all.linkedProjects, 4);
  assert.equal(result.all.identifiedClients, 3);
  assert.equal(result.all.projectsWithCampaign, 2);
  assert.deepEqual(result.all.rows[0], {
    label:'A', channel:'', account:'Meta', manager:'T', kind:'campaign', projects:2, clients:1,
  });
  assert.ok(result.all.rows.find(row => row.kind === 'unlinked' && row.projects === 1));
  assert.ok(result.all.rows.find(row => row.kind === 'channel' && row.channel === 'YouTube'));
  assert.equal(result.period.paidProjects, 3);
  assert.equal(result.period.identifiedClients, 2);
  assert.equal(result.period.rows[0].clients, 0);
  assert.equal(result.period.rows[0].projects, 1);
  assert.doesNotMatch(JSON.stringify(result), /private detail|company-1|person-2|dealId|firstPaidAt/);
});

test('counts a campaign with an ID and groups its creative or name variants together', () => {
  const projects = ['d1','d2','d3'].map(dealId => ({ id: dealId, dealId, firstPaidAt: 1 }));
  const deals = new Map(projects.map(({ dealId }, i) => [dealId, {
    contact_id: `contact-${i}`, attribution: { campaignId: '99', campaign: i ? 'Renamed' : '', marketingAccount: 'Meta' },
  }]));
  const result = summarizePaidProjects({ projects, deals }, row => row.attribution, 1, 2);
  assert.equal(result.all.rows.length, 1);
  assert.equal(result.all.rows[0].clients, 3);
  assert.equal(result.all.projectsWithCampaign, 3);
});


test('keeps explicit campaign ownership when Pllato and Pllato 2 share the page', () => {
  const worker = readFileSync(new URL('./worker.js', import.meta.url), 'utf8');
  const code = worker.slice(worker.indexOf('const LEAD_ANALYTICS_META_ACCOUNTS'), worker.indexOf('function leadAnalyticsMetaAdCacheKey'));
  const owner = vm.runInNewContext(code + '\nleadAnalyticsMetaOwner');
  const attributed = owner({ sourceId: 'META_LEAD_AD', pageId: '112651580492018', marketingAccount: 'Pllato', targetologist: 'Мира', strictMarketing: true });
  assert.equal(attributed.key, 'pllato');
  assert.equal(attributed.targetologist, 'Мира');
  assert.equal(owner({ sourceId: 'META_LEAD_AD', pageId: '112651580492018', strictMarketing: true }), null);
  assert.equal(owner({ sourceId: 'META_LEAD_AD', pageId: '112651580492018' }).key, 'pllato-2');
});
