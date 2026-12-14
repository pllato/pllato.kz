import { salesCourse } from './sales-course-data.js';

const records = { progress: 'u941c8b68f8d5', content: 'u8b87871efd43' };
const profileKey = /^t\.[a-f0-9]{8}\.p$/;
const defaultFields = new Map(salesCourse.days.flatMap(day => [
  ['cd.' + day.id, day.title],
  ...day.lessons.flatMap(lesson => [
    ['c.' + lesson.id, lesson.html],
    ['cm.' + lesson.id, lesson.materialsHtml ?? null],
    ['ct.' + lesson.id, lesson.title],
  ]),
]));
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

const auditPrefix = 'sales-course:edit:';
const visible = (item, role) => role === 'both' || !item.role || item.role === role;

function courseFor(role) {
  return {
    ...salesCourse,
    days: salesCourse.days.map(day => ({
      ...day,
      lessons: day.lessons.filter(lesson => visible(lesson, role)),
      tasks: day.tasks.map(task => visible(task, role) ? task : null),
      quiz: day.quiz.map(question => visible(question, role) ? question : null),
    })),
  };
}

function selectedContent(course, answers) {
  const keys = new Set(course.days.flatMap(day => [
    'cd.' + day.id,
    ...day.lessons.flatMap(lesson => ['c.', 'cm.', 'ct.'].map(prefix => prefix + lesson.id)),
  ]));
  return Object.fromEntries(Object.entries(answers).filter(([key]) => keys.has(key)));
}

async function saveRecord(env, record, patch, actor, invitation) {
  const answers = { ...record.value.answers };
  const changes = [];
  for (const [key, value] of Object.entries(patch)) {
    const previous = answers[key] ?? null;
    if (previous === value) continue;
    if (actor) changes.push({ field: key, before: previous ?? defaultFields.get(key), after: value ?? defaultFields.get(key) });
    if (value === null) delete answers[key]; else answers[key] = value;
  }
  if (actor && !changes.length) return 'saved';
  const at = new Date().toISOString();
  const auditKey = actor ? auditPrefix + at + ':' + crypto.randomUUID() : null;
  const out = JSON.stringify({ ...record.value, answers, updatedAt: at, ...(auditKey ? { revision: auditKey } : {}) });
  if (out.length > 900000) return 'too large';

  const stillInvited = invitation ? ' AND EXISTS (SELECT 1 FROM kv WHERE k=? AND v=?)' : '';
  const invitationArgs = invitation ? [invitation.key, invitation.raw] : [];
  const statement = record.raw === null
    ? env.DB.prepare('INSERT OR IGNORE INTO kv (k,v) SELECT ?,? WHERE 1=1' + stillInvited).bind(record.key, out, ...invitationArgs)
    : env.DB.prepare('UPDATE kv SET v=? WHERE k=? AND v=?' + stillInvited).bind(out, record.key, record.raw, ...invitationArgs);
  if (!actor) return (await statement.run()).meta.changes === 1 ? 'saved' : 'retry';

  const entry = JSON.stringify({ at, actor, changes });
  const log = env.DB.prepare('INSERT INTO kv (k,v) SELECT ?,? WHERE EXISTS (SELECT 1 FROM kv WHERE k=? AND v=?)')
    .bind(auditKey, entry, record.key, out);
  const [result] = await env.DB.batch([statement, log]);
  return result.meta.changes === 1 ? 'saved' : 'retry';
}

async function getAudit(env, cursor) {
  const before = typeof cursor === 'string' && cursor.startsWith(auditPrefix) && cursor.length < 120
    ? cursor : 'sales-course:edit;';
  const { results } = await env.DB.prepare('SELECT k,v FROM kv WHERE k>=? AND k<? ORDER BY k DESC LIMIT 21')
    .bind(auditPrefix, before).all();
  const page = results.slice(0,20);
  return { entries: page.map(row => JSON.parse(row.v)), next: results.length > 20 ? page.at(-1).k : null };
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
  if (!body || !['read','register','progress','content','audit'].includes(body.action)) return reply({ error: 'Некорректный запрос' }, 400);

  try {
    const admin = body.password !== undefined;
    if (admin && !await checkAdmin(env, body.password)) return reply({ error: 'Неверный пароль администратора' }, 401);
    if (body.action === 'audit') {
      return admin ? reply({ ok: true, ...await getAudit(env, body.cursor) })
        : reply({ error: 'Журнал доступен супер-администратору' }, 403);
    }
    const { id, token } = body;
    const prefix = 't.' + id + '.';
    const read = body.action === 'read';
    const register = body.action === 'register';
    const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
    if (register && (admin || name.length > 80 || !/\p{L}.*\s.*\p{L}/u.test(name))) {
      return reply({ error: 'Укажите имя и фамилию' }, 400);
    }
    const editContent = body.action === 'content';

    const patch = body.patch;
    if (!read && !register) {
      if (!patch || typeof patch !== 'object' || Array.isArray(patch) || Object.keys(patch).length > 400) {
        return reply({ error: 'Некорректные изменения' }, 400);
      }
      const allowed = key => editContent ? defaultFields.has(key) : admin ? profileKey.test(key)
        : key.startsWith(prefix) && traineeProgressKey.test(key.slice(prefix.length));
      if (!Object.keys(patch).every(allowed) || (editContent && Object.values(patch).some(value => value !== null && typeof value !== 'string'))) return reply({ error: 'Нет доступа к этим изменениям' }, 403);
    }

    for (let attempt = 0; attempt < 4; attempt++) {
      const progress = !editContent || !admin ? await loadRecord(env, 'progress') : null;
      const answers = progress?.value.answers || {};
      const valid = admin || canUseInvitation(answers, id, token);
      const profile = valid ? answers[prefix + 'p'] : null;
      const editor = profile?.role === 'editor';
      const role = profile?.role === 'lead' || profile?.role === 'host' ? profile.role : 'both';
      if (editContent && !(admin || editor)) return reply({ error: 'Редактирование доступно администраторам' }, 403);
      if (!valid) return reply({ error: 'Ссылка недействительна или отозвана' }, 401);
      if (editor && !read && !editContent) return reply({ error: 'Нет доступа к этому действию' }, 403);
      if (register && !profile.registrationPending) {
        return profile.name === name ? reply({ ok: true }) : reply({ error: 'По этой ссылке стажёр уже зарегистрирован' }, 409);
      }
      if (!admin && !register && profile.registrationPending) {
        return read ? reply({ ok: true, registrationPending: true })
          : reply({ error: 'Сначала укажите имя и фамилию' }, 403);
      }
      if (read) {
        const content = (await loadRecord(env, 'content')).value.answers || {};
        const course = courseFor(admin || editor ? 'both' : role);
        if (admin) return reply({ ok: true, mode: 'mentor', course, progress: answers, content });
        if (editor) return reply({ ok: true, mode: 'editor', name: profile.name, course, content, progress: {} });
        const own = Object.fromEntries(Object.entries(answers).filter(([key]) => key.startsWith(prefix)));
        const { token: _token, ...learner } = profile;
        own[prefix + 'p'] = learner;
        return reply({ ok: true, mode: 'trainee', course, progress: own, content: selectedContent(course, content) });
      }
      if (!admin && !editor && !register && Object.keys(patch).some(key => {
        const [kind, lessonId] = key.slice(prefix.length).split('.');
        return kind === 'l' && !salesCourse.days.some(day => day.lessons.some(lesson => lesson.id === lessonId && visible(lesson, role)));
      })) return reply({ error: 'Урок не относится к вашей роли' }, 403);
      const updates = register ? { [prefix + 'p']: {
        ...profile, name, registrationPending: false, registeredAt: new Date().toISOString(),
      } } : patch;
      const actor = editContent ? (admin
        ? { role: 'super-admin', name: 'Супер-администратор (вход HR)' }
        : { role: 'editor', id, name: profile.name }) : null;
      const record = editContent ? await loadRecord(env, 'content') : progress;
      const result = await saveRecord(env, record, updates, actor, editContent && editor ? progress : null);
      if (result === 'saved') return reply({ ok: true });
      if (result === 'too large') return reply({ error: 'Слишком большой объём данных' }, 413);
    }
    return reply({ error: 'Повторите сохранение' }, 409);
  } catch {
    return reply({ error: 'Сервис курса временно недоступен' }, 503);
  }
}
