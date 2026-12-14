const dayMs = 86400000;
const localDay = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Almaty', year:'numeric', month:'2-digit', day:'2-digit'});
const pageSize = 50;

function validDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const stamp = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0,10) === value;
}

function nextDay(value) {
  return new Date(Date.parse(value + 'T00:00:00Z') + dayMs).toISOString().slice(0,10);
}

// Find the beginning of a civil day using the same timezone that groups the counts.
function startOfDay(value) {
  const stamp = Date.parse(value + 'T00:00:00Z');
  let low = stamp - dayMs;
  let high = stamp + dayMs;
  while (high - low > 1000) {
    const middle = Math.floor((low + high) / 2000) * 1000;
    if (localDay.format(middle) < value) low = middle;
    else high = middle;
  }
  return new Date(high).toISOString();
}

function asObject(value) {
  try { return JSON.parse(value) || {}; } catch { return {}; }
}

export async function astanaArrivals(request, env, json, pipelineId) {
  const params = new URL(request.url).searchParams;
  const from = params.get('from'), to = params.get('to'), day = params.get('day');
  const offset = Number(params.get('offset') ?? 0);
  const summary = params.get('summary') !== '0';
  function reply(body, status) {
    const response = json(body, status, request);
    response.headers.set('Cache-Control','private, no-store');
    return response;
  }
  if (!validDay(from) || !validDay(to) || from > to || from < '1900-01-01' || to >= '9999-12-31' ||
      (day !== null && (!validDay(day) || day < from || day > to)) || !Number.isSafeInteger(offset) || offset < 0) {
    return reply({error:'Укажите корректный период поступления'},400);
  }
  const where = "d.pipeline_id=? AND d.archived=0 AND COALESCE(d.stage_id,'')<>'__ARCHIVED__' AND julianday(d.bitrix_date_create)>=julianday(?) AND julianday(d.bitrix_date_create)<julianday(?)";
  const range = (first, last) => [pipelineId, startOfDay(first), startOfDay(nextDay(last))];
  const dayRange = range(day || from, day || to);
  const list = env.DB.prepare(`
    SELECT d.id, d.title, d.stage_id, d.custom_fields, d.comments, d.source_id,
      d.source_description, strftime('%Y-%m-%dT%H:%M:%fZ',d.bitrix_date_create) AS created_at, c.name, c.last_name, c.phones,
      u.name AS owner_name, u.last_name AS owner_last_name
    FROM deals d
    LEFT JOIN contacts c ON c.id=d.contact_id
    LEFT JOIN users u ON u.uid=d.responsible_uid
    WHERE ${where}
    ORDER BY julianday(d.bitrix_date_create) DESC, d.id DESC LIMIT ? OFFSET ?
  `).bind(...dayRange, pageSize + 1, offset);
  const queries = [list];
  if (summary) {
    // Group UTC hours in SQL, then use IANA rules for the civil date, including historical offsets.
    queries.push(env.DB.prepare(`
      SELECT strftime('%Y-%m-%dT%H:00:00Z',d.bitrix_date_create) AS hour, COUNT(*) AS n
      FROM deals d WHERE ${where} GROUP BY hour
    `).bind(...range(from, to)));
  }
  let rows, grouped;
  try { [rows, grouped] = await env.DB.batch(queries); }
  catch (error) {
    console.error('Astana arrivals query failed',error.message);
    return reply({error:'Не удалось загрузить заявки. Попробуйте ещё раз.'},503);
  }
  const items = rows.results.slice(0,pageSize).map(row => {
    const fields = asObject(row.custom_fields);
    const phones = asObject(row.phones);
    return {
      id:row.id,
      name:fields.astanaName || [row.name,row.last_name].filter(Boolean).join(' ') || row.title,
      createdAt:row.created_at,
      stageId:row.stage_id,
      trialLessonAt:fields.trialLessonAt || '',
      phone:fields.astanaPhone || phones[0]?.value || '',
      source:(!fields.astanaSourceManual && row.source_id==='META_AD') ? 'Instagram' : fields.astanaSource || row.source_description || '',
      responsible:[row.owner_name,row.owner_last_name].filter(Boolean).join(' '),
      level:fields.astanaLevel || '',
      note:fields.astanaNote ?? row.comments ?? '',
    };
  });
  const days = {};
  for (const row of grouped?.results || []) {
    const key = localDay.format(new Date(row.hour));
    days[key] = (days[key] || 0) + row.n;
  }
  return reply({
    items,
    nextOffset:rows.results.length > pageSize ? offset + pageSize : null,
    ...(summary ? {days, total:Object.values(days).reduce((total,n) => total + n,0)} : {}),
  },200);
}
