const ACCOUNTS = [
  { id: '861391267052436', name: 'Platto' },
  { id: '1557140509184902', name: 'Pllato 2' },
];
const HOUR = 3600000;
const DAY = 24 * HOUR;
const HOUR_FIELD = 'hourly_stats_aggregated_by_advertiser_time_zone';

function localParts(timestamp, timezone) {
  return Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(timestamp).filter(part => part.type !== 'literal').map(part => [part.type, part.value]));
}
function localDay(timestamp, timezone) {
  const p = localParts(timestamp, timezone);
  return p.year + '-' + p.month + '-' + p.day;
}

export function advertiserHourUtc(date, hour, timezone) {
  const local = Date.parse(date + 'T' + String(hour).padStart(2, '0') + ':00:00Z');
  if (!Number.isFinite(local)) return NaN;
  let utc = local;
  // Convert an advertiser-local hour to the corresponding instant. The offset
  // may change across daylight-saving transitions.
  for (let attempt = 0; attempt < 3; attempt++) {
    const p = localParts(utc, timezone);
    const actual = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
    if (actual === local) return utc;
    utc += local - actual;
  }
  return NaN;
}

export function sumAdSpend(rows, buckets, timezone, now) {
  const sums = buckets.map(() => 0);
  for (const row of rows) {
    const hour = /^([01]\d|2[0-3]):00:00/.exec(String(row[HOUR_FIELD] || ''));
    const amount = Number(row.spend);
    if (!hour || !Number.isFinite(amount) || amount < 0) throw Error('invalid hourly spend');
    const timestamp = advertiserHourUtc(row.date_start, Number(hour[1]), timezone);
    if (!Number.isFinite(timestamp)) throw Error('invalid advertiser hour');
    const index = buckets.findIndex(b => timestamp >= b.startMs && timestamp < Math.min(now, b.endMs));
    if (index >= 0) sums[index] += amount;
  }
  return sums.map(value => Math.round(value * 100) / 100);
}

async function graph(env, path, params, token) {
  const url = new URL('https://graph.facebook.com/' + (env.META_GRAPH_API_VERSION || 'v25.0') + '/' + path);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  const response = await fetch(url, { headers: { Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(12000) });
  const payload = await response.json();
  if (!response.ok || payload.error) throw Object.assign(Error('Meta Ads insights unavailable'), { code: payload?.error?.code });
  return payload;
}

async function accountSpend(env, account, buckets, now) {
  const tokens = [...new Set([env.META_ADS_READ_TOKEN, env.META_PLLATO_ACCESS_TOKEN, env.META_PAGE_ACCESS_TOKEN].map(v => String(v || '').trim()).filter(Boolean))];
  for (const token of tokens) {
    try {
      const path = 'act_' + account.id;
      const metadata = await graph(env, path, { fields: 'currency,timezone_name' }, token);
      if (!metadata.currency || !metadata.timezone_name) throw Error('missing account metadata');
      const timezone = metadata.timezone_name;
      const range = {
        since: localDay(buckets[0].startMs, timezone),
        until: localDay(Math.min(now, buckets.at(-1).endMs), timezone),
      };
      const params = {
        fields: 'spend,date_start,date_stop',
        level: 'account',
        time_range: JSON.stringify(range),
        time_increment: '1',
        breakdowns: HOUR_FIELD,
        limit: '500',
      };
      const rows = [];
      let after = '';
      for (let page = 0; page < 16; page++) {
        const payload = await graph(env, path + '/insights', { ...params, ...(after ? { after } : {}) }, token);
        if (!Array.isArray(payload.data)) throw Error('invalid insights');
        rows.push(...payload.data);
        if (!payload.paging?.next) return { ...account, currency: metadata.currency, spend: sumAdSpend(rows, buckets, timezone, now) };
        after = payload.paging.cursors?.after;
        if (!after) throw Error('incomplete insights');
      }
      throw Error('incomplete insights');
    } catch (error) {
      // Do not log tokens or raw Graph responses. A denied account is never counted as zero.
      console.warn('pllato ad spend', account.id, error.code || error.message);
    }
  }
  return { ...account, unavailable: true };
}

export async function loadPllatoAdSpend(env, buckets, period, now = Date.now()) {
  const key = 'pllato:ad-spend:v1:' + period + ':' + buckets[0].startMs;
  let cached;
  try {
    const row = await env.DB.prepare('SELECT v FROM kv WHERE k=?').bind(key).first();
    if (row?.v) cached = JSON.parse(row.v);
    if (cached && now - cached.fetchedAt < (cached.complete ? 15 : 5) * 60000) return cached;
  } catch {}
  const accounts = await Promise.all(ACCOUNTS.map(account => accountSpend(env, account, buckets, now)));
  const result = { fetchedAt: now, complete: accounts.every(account => !account.unavailable), accounts };
  if (!result.complete && cached?.complete) return { ...cached, stale: true };
  try {
    await env.DB.prepare('INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v')
      .bind(key, JSON.stringify(result)).run();
  } catch {}
  return result;
}
