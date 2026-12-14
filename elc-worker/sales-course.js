const records = { progress: 'u941c8b68f8d5', content: 'u8b87871efd43' };
const profileKey = /^t\.[a-f0-9]{8}\.p$/;
const contentKey = /^(?:c|ct|cd)\.[a-z0-9-]{1,50}$/;
const traineeProgressKey = /^(?:[lkq]\.[a-z0-9-]{1,40}|fq)$/;

export function isSalesCourseRecord(id) {
  return id === records.content || id === records.progress;
}

async function loadRecord(env, name) {
  const key = 'brief:' + records[name];
  const row = await env.DB.prepare('SELECT v FROM kv WHERE k=?').bind(key).first();
  return { key, raw: row?.v ?? null, value: row ? JSON.parse(row.v) : { answers: {} } };
}

async function checkAdmin(env, password) {
  if (typeof password !== 'string' || !password || password.length > 256) return false;
  const response = await env.SALES_COURSE_HR.fetch('https://pllato-hr-worker.uurraa.workers.dev/api/hr/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }),
  });
  if (response.status === 401 || response.status === 403) return false;
  if (!response.ok) throw new Error('Course admin authentication unavailable');
  return (await response.json()).ok === true;
}

function canUseInvitation(answers, id, token) {
  if (typeof id !== 'string' || !/^[a-f0-9]{8}$/.test(id) ||
      typeof token !== 'string' || !/^[a-f0-9]{16,32}$/.test(token)) return false;
  const profile = answers['t.' + id + '.p'];
  return Boolean(profile && !profile.removed && profile.token === token);
}

async function saveRecord(env, record, patch) {
  const answers = { ...record.value.answers };
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) delete answers[key]; else answers[key] = value;
  }
  const result = JSON.stringify({ ...record.value, answers, updatedAt: new Date().toISOString() });
  if (result.length > 900000) return 'too large';
  const statement = record.raw === null
    ? env.DB.prepare('INSERT OR IGNORE INTO kv (k,v) VALUES (?,?)').bind(record.key, result)
    : env.DB.prepare('UPDATE kv SET v=? WHERE k=? AND v=?').bind(result, record.key, record.raw);
  return (await statement.run()).meta.changes === 1 ? 'saved' : 'retry';
}

export async function handleSalesCourse(request, env, json) {
  function reply(value, status = 200) {
    const response = json(value, status, request);
    response.headers.set('Cache-Control', 'no-store');
    return response;
  }
  if (request.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  const origin = request.headers.get('Origin');
  if (origin && !['https://pllato.kz', 'https://www.pllato.kz'].includes(origin)) {
    return reply({ error: 'Origin not allowed' }, 403);
  }
  const raw = await request.text();
  if (raw.length > 400000) return reply({ error: 'Слишком большой запрос' }, 413);
  let body;
  try { body = JSON.parse(raw); } catch { return reply({ error: 'Некорректный запрос' }, 400); }
  if (!body || !['read','register','progress','content'].includes(body.action)) return reply({ error: 'Некорректный запрос' }, 400);

  try {
    const admin = body.password !== undefined;
    if (admin && !await checkAdmin(env, body.password)) return reply({ error: 'Неверный пароль администратора' }, 401);
    const { id, token } = body;
    const prefix = 't.' + id + '.';
    const read = body.action === 'read';
    const register = body.action === 'register';
    const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
    if (register && (admin || name.length > 80 || !/\p{L}.*\s.*\p{L}/u.test(name))) {
      return reply({ error: 'Укажите имя и фамилию' }, 400);
    }
    const editContent = body.action === 'content';
    if (editContent && !admin) return reply({ error: 'Редактирование доступно администраторам' }, 403);

    const patch = body.patch;
    if (!read && !register) {
      if (!patch || typeof patch !== 'object' || Array.isArray(patch) || Object.keys(patch).length > 400) {
        return reply({ error: 'Некорректные изменения' }, 400);
      }
      const allowed = key => editContent ? contentKey.test(key) : admin ? profileKey.test(key)
        : key.startsWith(prefix) && traineeProgressKey.test(key.slice(prefix.length));
      if (!Object.keys(patch).every(allowed)) return reply({ error: 'Нет доступа к этим изменениям' }, 403);
    }

    for (let attempt = 0; attempt < 4; attempt++) {
      const record = await loadRecord(env, editContent ? 'content' : 'progress');
      const answers = record.value.answers || {};
      if (!admin && !canUseInvitation(answers, id, token)) return reply({ error: 'Ссылка стажёра недействительна' }, 401);
      const profile = answers[prefix + 'p'];
      if (register && !profile.registrationPending) {
        return profile.name === name ? reply({ ok: true }) : reply({ error: 'По этой ссылке стажёр уже зарегистрирован' }, 409);
      }
      if (!admin && !register && profile.registrationPending) {
        return read ? reply({ ok: true, registrationPending: true })
          : reply({ error: 'Сначала укажите имя и фамилию' }, 403);
      }
      if (read) {
        const content = (await loadRecord(env, 'content')).value.answers || {};
        if (admin) return reply({ ok: true, progress: answers, content });
        const own = Object.fromEntries(Object.entries(answers).filter(([key]) => key.startsWith(prefix)));
        const { token: _token, ...profile } = own[prefix + 'p'];
        own[prefix + 'p'] = profile;
        return reply({ ok: true, progress: own, content });
      }
      const updates = register ? { [prefix + 'p']: {
        ...profile, name, registrationPending: false, registeredAt: new Date().toISOString(),
      } } : patch;
      const result = await saveRecord(env, record, updates);
      if (result === 'saved') return reply({ ok: true });
      if (result === 'too large') return reply({ error: 'Слишком большой объём данных' }, 413);
    }
    return reply({ error: 'Повторите сохранение' }, 409);
  } catch {
    return reply({ error: 'Сервис курса временно недоступен' }, 503);
  }
}
