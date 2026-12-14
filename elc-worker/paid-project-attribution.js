const CATALOG_URL = 'https://pllato.kz/app.html';
const CATALOG_CACHE_KEY = `${CATALOG_URL}?internal=project-deal-links-v1`;
const SAFE_ID = /^[a-zA-Z0-9_-]{1,100}$/;
// Historical matches verified against the original CRM lead and project card.
const historicalLinks = new Map([
  ['skala_crm', 'deal_wa_mqdzi2p80kqw'],
  ['magister_crm_azat', 'deal_local_28sn4cdv'],
  ['kunduzay_clinic', 'deal_site_af32c141-de8e-486e-8cce-59cb571a1c21'],
  ['fourtech_flow', 'deal_meta_1621733552818793'],
  ['timur_bubnovsky', 'deal_meta_1627052528922923'],
  ['imghub', 'deal_local_c6w46zcw'],
  ['imghub_shop', 'deal_local_c6w46zcw'],
  ['stroy_planfakt', 'deal_local_6odc39xl'],
  ['rl_fondy', 'deal_wa_mq1q65g1zzb9'],
  ['rl_consulting', 'deal_wa_mq1q65g1zzb9'],
  ['pllato_crm', 'deal_wa_mpy4a75lzzj5'],
  ['rustem_tucino', 'deal_site_39f942af-9b73-4a41-95dc-7c0494716a0f'],
  ['kanaly_daulet', 'deal_site_1def7b8b-489b-46d0-89d7-b16c5d1bd243'],
  ['magistral_rail', 'deal_local_kb6oary1'],
  ['azam_zavod', 'deal_local_v2swn1x2'],
]);

// Confirmed answers about acquisition. The CRM may record a later contact channel.
const confirmedSources = new Map([
  ['imghub', 'SEO сайт'],
  ['imghub_shop', 'SEO сайт'],
  ['stroy_planfakt', 'Екатерина · база'],
  ['rl_fondy', 'Екатерина · база'],
  ['rl_consulting', 'Екатерина · база'],
  ['pllato_crm', 'Екатерина · база'],
  ['nedvizhimost_crm', 'Поиск · Google или Яндекс'],
  ['nedvizhimost_tasks', 'Поиск · Google или Яндекс'],
  ['polisterol_beton', 'Знакомство или исходящий контакт'],
  ['kanaly_daulet', 'Знакомство или исходящий контакт'],
]);

const publicChannels = new Map([
  ['facebook_lead_ads', 'Facebook Lead Ads'],
  ['instagram_whatsapp', 'Instagram → WhatsApp'],
  ['instagram_website', 'Instagram → сайт'],
  ['website', 'Сайт Pllato'],
  ['whatsapp', 'WhatsApp'],
  ['youtube', 'YouTube'],
  ['excel', 'Excel-импорт'],
]);

async function getProjectDealLinks() {
  const cache = globalThis.caches?.default;
  const cached = cache ? await cache.match(CATALOG_CACHE_KEY) : null;
  if (cached) return new Map([...historicalLinks, ...await cached.json()]);

  const response = await fetch(CATALOG_URL, { signal: AbortSignal.timeout(8_000) });
  if (!response.ok) throw new Error('project catalog unavailable');
  const links = new Map();
  let cards = 0;
  const rewritten = new HTMLRewriter().on('.tool-card[data-app-id]', {
    element(card) {
      cards++;
      const project = card.getAttribute('data-app-id');
      const deal = card.getAttribute('data-crm-deal-id') || card.getAttribute('data-recordings-deal');
      if (SAFE_ID.test(project || '') && deal?.startsWith('deal_') && SAFE_ID.test(deal)) links.set(project, deal);
    },
  }).transform(response);
  for await (const chunk of rewritten.body) {
    // Drain the streaming parser without keeping the public HTML in memory.
    void chunk;
  }
  if (!cards) throw new Error('project catalog empty');
  if (cache) {
    try {
      await cache.put(CATALOG_CACHE_KEY, Response.json([...links], { headers: { 'Cache-Control': 'public, max-age=600' } }));
    } catch {
      // A cache failure does not invalidate the catalog fetched in this request.
    }
  }
  return new Map([...historicalLinks, ...links]);
}

export async function loadPaidProjectAttribution(env, pipelineId) {
  const [paymentResult, links] = await Promise.all([
    env.PROJECT_FINANCE_DB.prepare(`
      SELECT project.key AS project_id,
        MIN(CASE WHEN CAST(json_extract(pay.value, '$.at') AS INTEGER) > 0
          THEN CAST(json_extract(pay.value, '$.at') AS INTEGER)
          ELSE unixepoch(json_extract(pay.value, '$.d') || 'T12:00:00+05:00') * 1000 END) AS first_paid_at
      FROM store finance, json_each(finance.data, '$.money') project, json_each(project.value, '$.pays') pay
      WHERE finance.team_id = 'pllato' AND finance.collection = '_project_finance_private'
        AND finance.id = 'global' AND CAST(json_extract(pay.value, '$.sum') AS REAL) > 0
      GROUP BY project.key
    `).all(),
    getProjectDealLinks(),
  ]);
  const projects = (paymentResult.results || []).map(row => ({
    id: row.project_id,
    dealId: links.get(row.project_id),
    firstPaidAt: Number(row.first_paid_at) || 0,
  }));
  const dealIds = [...new Set(projects.map(project => project.dealId).filter(Boolean))];
  const deals = new Map();
  for (let i = 0; i < dealIds.length; i += 80) {
    const ids = dealIds.slice(i, i + 80);
    const placeholders = ids.map(() => '?').join(',');
    const result = await env.DB.prepare(`
      SELECT id, company_id, contact_id, source_id, source_description,
             meta_ad_id, meta_ad_attribution, custom_fields
      FROM deals WHERE pipeline_id = ? AND id IN (${placeholders})
    `).bind(pipelineId, ...ids).all();
    for (const row of result.results || []) deals.set(row.id, row);
  }
  return { projects, deals };
}

function attributionGroup(attribution, hasDeal, confirmedSource) {
  if (confirmedSource) return {
    key: `confirmed:${confirmedSource}`, label: confirmedSource, kind: 'channel',
  };
  if (!hasDeal) return { key: 'unlinked', label: 'Без связи со сделкой', kind: 'unlinked' };
  const channelKey = attribution?.channelKey;
  const channel = publicChannels.get(channelKey) || (channelKey?.startsWith('source:') ? 'Другой источник CRM' : '');
  const campaign = attribution?.campaign;
  const campaignId = attribution?.campaignId;
  const account = attribution?.marketingAccount || '';
  const manager = attribution?.targetologist || '';

  if (campaign || campaignId) return {
    key: campaignId ? JSON.stringify(['campaign', account, campaignId])
      : JSON.stringify(['name', account, channelKey, campaign.toLocaleLowerCase('ru')]),
    label: campaign && campaign !== campaignId ? campaign : `Кампания ${campaignId}`, channel, account, manager, kind: 'campaign',
  };
  if (channel || account) return {
    key: JSON.stringify(['channel', channelKey, account]),
    label: 'Кампания не указана', channel, account, manager, kind: 'channel',
  };
  return { key: 'unknown', label: 'Источник не указан', kind: 'unknown' };
}

export function summarizePaidProjects({ projects, deals }, resolveAttribution, start, end) {
  const entries = projects.map(project => {
    const deal = deals.get(project.dealId);
    const customerKey = deal?.company_id ? `company:${deal.company_id}`
      : deal?.contact_id ? `contact:${deal.contact_id}` : '';
    return { ...project, deal, customerKey };
  }).sort((a, b) => (a.firstPaidAt || Infinity) - (b.firstPaidAt || Infinity) || a.id.localeCompare(b.id));

  const firstByCustomer = new Map();
  for (const entry of entries) {
    if (entry.customerKey && !firstByCustomer.has(entry.customerKey)) firstByCustomer.set(entry.customerKey, entry);
  }

  function summarize(inRange) {
    const groups = new Map();
    const creatives = new Map();
    let paidProjects = 0;
    let identifiedClients = 0;
    let linkedProjects = 0;
    let projectsWithCampaign = 0;

    for (const entry of entries) {
      if (!inRange(entry.firstPaidAt)) continue;
      const acquisition = firstByCustomer.get(entry.customerKey) || entry;
      const attribution = acquisition.deal ? resolveAttribution(acquisition.deal) : null;
      const confirmedSource = confirmedSources.get(acquisition.id) || confirmedSources.get(entry.id);
      const { key, ...labels } = attributionGroup(attribution, Boolean(acquisition.deal), confirmedSource);
      if (!groups.has(key)) groups.set(key, { ...labels, projects: 0, clients: 0 });
      const group = groups.get(key);
      if (group.label.startsWith('Кампания ') && attribution?.campaign && attribution.campaign !== attribution.campaignId) {
        group.label = attribution.campaign;
      }
      group.projects++;
      paidProjects++;
      if (entry.customerKey && acquisition === entry) {
        group.clients++;
        identifiedClients++;
      }
      if (entry.deal) linkedProjects++;
      if (group.kind === 'campaign') projectsWithCampaign++;
      if (!confirmedSource && attribution?.adId) {
        const { adId, adName, campaign, marketingAccount } = attribution;
        if (!creatives.has(adId)) creatives.set(adId, {
          adId, label: adName && adName !== adId ? adName : `Объявление ${adId}`,
          campaign: campaign || '', account: marketingAccount || '', projects: 0, clients: 0,
        });
        const creative = creatives.get(adId);
        creative.projects++;
        if (entry.customerKey && acquisition === entry) creative.clients++;
      }
    }

    const rows = [...groups.values()].sort((a, b) => (
      Number(b.kind === 'campaign') - Number(a.kind === 'campaign') ||
      b.clients - a.clients || b.projects - a.projects || a.label.localeCompare(b.label, 'ru')
    ));
    const creativeRows = [...creatives.values()].sort((a, b) => (
      b.clients - a.clients || b.projects - a.projects || a.label.localeCompare(b.label, 'ru')
    ));
    return { paidProjects, identifiedClients, linkedProjects, projectsWithCampaign, rows, creativeRows };
  }

  return {
    all: summarize(() => true),
    period: summarize(firstPaidAt => firstPaidAt >= start && firstPaidAt < end),
  };
}
