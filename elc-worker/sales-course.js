import { salesCourse } from './sales-course-data.js';
import { shareZoomRecording } from './zoom.js';

const records = { progress: 'u941c8b68f8d5', content: 'u8b87871efd43' };
const accessKey = 'settings.closed';
const invitationDuration = 30 * 86400000;
const profileKey = /^t\.[a-f0-9]{8}\.p$/;
const practiceWeekKey = /^t\.[a-f0-9]{8}\.w\.d6$/;
const practiceDay = salesCourse.days.find(day => day.id === 'd6');
const practiceTaskCount = practiceDay.tasks.length;
const practiceWeekDays = practiceDay.salesWeek.days;
const defaultFields = new Map(salesCourse.days.flatMap(day => [
  ['cd.' + day.id, day.title],
  ...day.lessons.flatMap(lesson => [
    ['c.' + lesson.id, lesson.html],
    ['cm.' + lesson.id, lesson.materialsHtml ?? null],
    ['ct.' + lesson.id, lesson.title],
  ]),
]));
const traineeProgressKey = /^(?:[lkq]\.[a-z0-9-]{1,40}|fq|s\.d6)$/;

function practiceWeekStart(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
  const utc = Date.parse(date + 'T00:00:00Z');
  return Number.isFinite(utc) && new Date(utc).toISOString().slice(0, 10) === date
    ? utc - 5 * 3600000 : NaN;
}

function meetsPracticeQuota(result, role) {
  const { leads, meetings } = practiceDay.salesWeek;
  return Boolean(result?.sale) &&
    (role === 'host' || (result.leads >= leads && result.booked >= meetings)) &&
    (role === 'lead' || result.meetings >= meetings);
}

function prepareWeekUpdate(answers, key, value, now) {
  const prefix = key.slice(0, -4);
  const learner = answers[prefix + 'p'];
  const current = answers[key];
  if (!learner || learner.removed || learner.role === 'editor') return { status: 404, error: 'Стажёр не найден' };
  if (value?.start && Object.keys(value).length === 1) {
    const start = practiceWeekStart(value.start);
    if (!Number.isFinite(start)) return { status: 400, error: 'Укажите дату начала зачётной недели' };
    if (current?.start === value.start) return { value: current };
    if (current?.outcome || answers[prefix + 's.d6']) return { status: 409, error: 'По зачётной неделе уже есть результаты' };
    return { value: { start: value.start, endsAt: start + practiceWeekDays * 86400000 } };
  }
  if (!['passed', 'failed'].includes(value?.outcome) || !current) return { status: 400, error: 'Сначала назначьте зачётную неделю' };
  if (current.outcome === value.outcome) return { value: current };
  if (current.outcome) return { status: 409, error: 'Решение по стажировке уже зафиксировано' };
  const result = answers[prefix + 's.d6'];
  if (value.outcome === 'passed' && (now < practiceWeekStart(current.start) || !meetsPracticeQuota(result, learner.role))) {
    return { status: 409, error: 'Для зачёта проверьте недельную норму по роли и одну оплаченную продажу' };
  }
  if (value.outcome === 'failed' && now < current.endsAt) return { status: 409, error: 'Зачётная неделя ещё идёт' };
  return { value: { ...current, outcome: value.outcome, at: new Date(now).toISOString() } };
}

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

function emailKey(value) {
  return String(value || '').trim().toLowerCase();
}

function invitationDeadline(profile) {
  const issued = Date.parse(profile.created || profile.registeredAt || profile.start || '');
  return Number.isFinite(issued) ? issued + invitationDuration : 0;
}

const auditPrefix = 'sales-course:edit:';
const visible = (item, role) => role === 'both' || !item.role || item.role === role;
const lessonRecordings = new Map([
  ['d3-zoom', [
    { id: 'first-meeting', fileId: '47a9f28c-ac31-4e62-9dd9-33d8b7e1e6d1', title: 'Первая встреча с сетью техосмотров', date: '9 ноября 2026 · 17:16', prompt: 'Проследите, как ведущий выясняет, кто отвечает за разные участки работы и где между ними теряется информация.' },
    { id: 'follow-up', fileId: '2ffaadc5-15be-4baf-baf0-0918de0adc15', title: 'Продолжение встречи с тем же клиентом', date: '10 ноября 2026 · 16:51', prompt: 'Сопоставьте, что команда выяснила на первой встрече и с чем вернулась к клиенту.' },
  ]],
]);

function courseFor(role) {
  return {
    ...salesCourse,
    days: salesCourse.days.map(day => ({
      ...day,
      lessons: day.lessons.filter(lesson => visible(lesson, role)).map(lesson => {
        const recordings = lessonRecordings.get(lesson.id);
        return recordings ? { ...lesson, recordings: recordings.map(({ id, title, date, prompt }) => ({ id, title, date, prompt })) } : lesson;
      }),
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

export async function handleSalesCourse(request, env, json, verifyApp) {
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
  if (!body || !['read','register','progress','content','audit','video'].includes(body.action)) return reply({ error: 'Некорректный запрос' }, 400);

  try {
    const admin = body.password !== undefined;
    if (admin && !await checkAdmin(env, body.password)) return reply({ error: 'Неверный пароль администратора' }, 401);
    if (body.action === 'audit') {
      return admin ? reply({ ok: true, ...await getAudit(env, body.cursor) })
        : reply({ error: 'Журнал доступен супер-администратору' }, 403);
    }
    const { token } = body;
    const appToken = !admin && request.headers.get('Authorization')?.match(/^Bearer (.+)$/)?.[1];
    let appEmail = '';
    if (appToken) {
      try { appEmail = emailKey((await verifyApp(appToken, env, 'kurs_prodazhi')).email); }
      catch { return reply({ error: 'Войдите в App с доступом к курсу Pllato' }, 403); }
      if (!appEmail) return reply({ error: 'Не удалось подтвердить аккаунт App' }, 403);
    }
    const read = body.action === 'read';
    const video = body.action === 'video';
    const viewing = read || video;
    const register = body.action === 'register';
    const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
    if (register && (admin || name.length > 80 || !/\p{L}.*\s.*\p{L}/u.test(name))) {
      return reply({ error: 'Укажите имя и фамилию' }, 400);
    }
    const editContent = body.action === 'content';

    const patch = body.patch;
    if (!viewing && !register) {
      if (!patch || typeof patch !== 'object' || Array.isArray(patch) || Object.keys(patch).length > 400) {
        return reply({ error: 'Некорректные изменения' }, 400);
      }
      const allowed = key => editContent ? defaultFields.has(key) : admin ? profileKey.test(key) || key === accessKey || practiceWeekKey.test(key)
        : /^t\.[a-f0-9]{8}\./.test(key) && traineeProgressKey.test(key.slice(11));
      if (!Object.keys(patch).every(allowed) || (editContent && Object.values(patch).some(value => value !== null && typeof value !== 'string'))) return reply({ error: 'Нет доступа к этим изменениям' }, 403);
    }

    for (let attempt = 0; attempt < 4; attempt++) {
      const progress = !editContent || !admin ? await loadRecord(env, 'progress') : null;
      const answers = progress?.value.answers || {};
      const updates = { ...patch };
      const appKey = appEmail ? Object.keys(answers).find(key => profileKey.test(key) &&
        !answers[key]?.removed && emailKey(answers[key]?.appEmail) === appEmail) : null;
      const id = appEmail ? appKey?.split('.')[1] : body.id;
      const prefix = 't.' + id + '.';
      const valid = admin || (appEmail ? Boolean(appKey) : canUseInvitation(answers, id, token));
      const profile = valid && !admin ? answers[prefix + 'p'] : null;
      const editor = profile?.role === 'editor';
      if (!valid && appEmail) return reply({ error: 'Для вашей почты ещё не настроен постоянный доступ к курсу' }, 403);
      if (profile && (profile.closed || (answers[accessKey] && !editor))) {
        return reply({ error: 'Доступ к курсу закрыт' }, 403);
      }
      if (profile && !appEmail && Date.now() >= invitationDeadline(profile)) {
        return reply({ error: 'Срок ссылки истёк. Если у вас есть постоянный доступ, войдите через App' }, 410);
      }
      if (!admin && !viewing && !register && !editContent && Object.keys(patch).some(key => !key.startsWith(prefix))) {
        return reply({ error: 'Нет доступа к этим изменениям' }, 403);
      }
      if (admin && !viewing && !editContent) {
        const profiles = { ...answers, ...patch };
        const emails = Object.entries(profiles).filter(([key, value]) => profileKey.test(key) && value && !value.removed && value.appEmail)
          .map(([, value]) => emailKey(value.appEmail));
        if (new Set(emails).size !== emails.length) return reply({ error: 'Эта почта уже привязана к другому участнику курса' }, 409);
        if (Object.hasOwn(patch, accessKey) && typeof patch[accessKey] !== 'boolean') return reply({ error: 'Некорректный режим доступа' }, 400);
        for (const [key, value] of Object.entries(patch).filter(([key]) => practiceWeekKey.test(key))) {
          const update = prepareWeekUpdate(answers, key, value, Date.now());
          if (update.error) return reply({ error: update.error }, update.status);
          updates[key] = update.value;
        }
      }
      const role = profile?.role === 'lead' || profile?.role === 'host' ? profile.role : 'both';
      if (editContent && !(admin || editor)) return reply({ error: 'Редактирование доступно администраторам' }, 403);
      if (!valid) return reply({ error: 'Ссылка недействительна или отозвана' }, 401);
      if (editor && !viewing && !editContent) return reply({ error: 'Нет доступа к этому действию' }, 403);
      if (register && !profile.registrationPending) {
        return profile.name === name ? reply({ ok: true }) : reply({ error: 'По этой ссылке стажёр уже зарегистрирован' }, 409);
      }
      if (!admin && !register && profile.registrationPending) {
        return read ? reply({ ok: true, registrationPending: true })
          : reply({ error: 'Сначала укажите имя и фамилию' }, 403);
      }
      if (video) {
        const lesson = salesCourse.days.flatMap(day => day.lessons)
          .find(item => item.id === patch?.lesson && visible(item, admin || editor ? 'both' : role));
        const recording = lesson && lessonRecordings.get(lesson.id)?.find(item => item.id === patch?.recording);
        if (!recording) return reply({ error: 'Запись недоступна для этого урока' }, 404);
        const file = await env.DB.prepare('SELECT id, status, deleted_at, extension, r2_key FROM zoom_files WHERE id=?')
          .bind(recording.fileId).first();
        const deadline = !admin && !appEmail ? invitationDeadline(profile) : Infinity;
        const expiresAt = Math.min(Date.now() + 3 * 3600000, deadline);
        try {
          const url = await shareZoomRecording(env, file, expiresAt);
          return reply({ ok: true, url: url + '/media' });
        } catch (error) {
          if (error.status === 404) return reply({ error: error.message }, 404);
          throw error;
        }
      }
      if (read) {
        const content = (await loadRecord(env, 'content')).value.answers || {};
        const course = courseFor(admin || editor ? 'both' : role);
        if (admin) return reply({ ok: true, mode: 'mentor', course, progress: answers, content });
        const expiresAt = appEmail ? null : invitationDeadline(profile);
        if (editor) return reply({ ok: true, mode: 'editor', id, expiresAt, name: profile.name, course, content, progress: {} });
        const own = Object.fromEntries(Object.entries(answers).filter(([key]) => key.startsWith(prefix)));
        const { token: _token, appEmail: _appEmail, ...learner } = profile;
        own[prefix + 'p'] = learner;
        return reply({ ok: true, mode: 'trainee', id, expiresAt, course, progress: own, content: selectedContent(course, content) });
      }
      if (!admin && !editor && !register && Object.keys(patch).some(key => {
        const [kind, lessonId] = key.slice(prefix.length).split('.');
        return kind === 'l' && !salesCourse.days.some(day => day.lessons.some(lesson => lesson.id === lessonId && visible(lesson, role)));
      })) return reply({ error: 'Урок не относится к вашей роли' }, 403);
      if (!admin && !register) {
        const taskKey = prefix + 'k.d6';
        if (Object.hasOwn(patch, taskKey)) {
          const tasks = patch[taskKey];
          if (!Array.isArray(tasks) || tasks.length !== practiceTaskCount || !tasks.every(task => typeof task === 'boolean')) {
            return reply({ error: 'Некорректные отметки ученичества' }, 400);
          }
          if (answers[prefix + 'w.d6']?.outcome) return reply({ error: 'Итог стажировки уже зафиксирован' }, 403);
        }
        const resultKey = prefix + 's.d6';
        if (Object.hasOwn(patch, resultKey)) {
          const week = answers[prefix + 'w.d6'];
          if (!week || week.outcome || Date.now() < practiceWeekStart(week.start)) {
            return reply({ error: 'Запись результата доступна с начала зачётной недели до решения наставника' }, 403);
          }
          const result = patch[resultKey];
          if (![result?.leads, result?.booked, result?.meetings].every(count => Number.isInteger(count) && count >= 0 && count <= 100) ||
              typeof result.sale !== 'string' || result.sale.length > 200) {
            return reply({ error: 'Проверьте число лидов и встреч, а также карточку сделки' }, 400);
          }
          const next = {
            leads: result.leads, booked: result.booked, meetings: result.meetings,
            sale: result.sale.trim(), at: new Date().toISOString(),
          };
          const previous = answers[resultKey];
          if (meetsPracticeQuota(next, role)) {
            next.metAt = previous?.sale === next.sale && meetsPracticeQuota(previous, role)
              ? previous.metAt || previous.at || next.at : next.at;
          }
          updates[resultKey] = next;
        }
        const finalKey = prefix + 'q.final';
        if (Object.hasOwn(patch, finalKey) && !answers[finalKey]?.passed && answers[prefix + 'w.d6']?.outcome !== 'passed') {
          return reply({ error: 'Сначала завершите ученичество с наставником' }, 403);
        }
      }
      if (register) updates[prefix + 'p'] = {
        ...profile, name, registrationPending: false, registeredAt: new Date().toISOString(),
      };
      const actor = editContent ? (admin
        ? { role: 'super-admin', name: 'Супер-администратор (вход HR)' }
        : { role: 'editor', id, name: profile.name }) : null;
      const record = editContent ? await loadRecord(env, 'content') : progress;
      const result = await saveRecord(env, record, updates, actor, editContent && editor ? progress : null);
      if (result === 'saved') {
        const practiceResult = !admin && !editor && updates[prefix + 's.d6'];
        return reply(practiceResult ? { ok: true, practiceResult } : { ok: true });
      }
      if (result === 'too large') return reply({ error: 'Слишком большой объём данных' }, 413);
    }
    return reply({ error: 'Повторите сохранение' }, 409);
  } catch {
    return reply({ error: 'Сервис курса временно недоступен' }, 503);
  }
}
