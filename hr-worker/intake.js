import { intakeQuestions } from '../app/hr/data/intake.js';

const urlFor = token => 'https://pllato.kz/app/hr/intake.html#' + token;
const iso = () => new Date().toISOString();
const tokenPattern = /^[a-f0-9]{64}$/;
const result = (data, status = 200) => ({ data, status });
const privateFormError = () => result({ error: 'Персональная ссылка недействительна.' }, 404);

export async function intakeReviewerOK(password, env) {
  if (!env.HR_INTAKE_REVIEW_PASSWORD || typeof password !== 'string' || password.length > 256) return false;
  const encode = new TextEncoder();
  const [candidate, expected] = await Promise.all([password, env.HR_INTAKE_REVIEW_PASSWORD]
    .map(value => crypto.subtle.digest('SHA-256', encode.encode(value)).then(data => new Uint8Array(data))));
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= candidate[i] ^ expected[i];
  return difference === 0;
}

async function readAnswers(request) {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let raw = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 100000) { await reader.cancel(); return null; }
      raw += decoder.decode(value, { stream: true });
    }
    return JSON.parse(raw + decoder.decode());
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

function normalizePhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  return /^8\d{10}$/.test(digits) ? '7' + digits.slice(1) : digits;
}

async function createInvite(db, id, phone) {
  const number = normalizePhone(phone);
  if (!/^[1-9]\d{9,14}$/.test(number)) return null;
  const token = crypto.randomUUID().replaceAll('-', '') + crypto.randomUUID().replaceAll('-', '');
  await db.prepare(`INSERT INTO hr_intake(candidate_id,phone,token,created_at)
    SELECT id,?,?,? FROM submissions WHERE id=? AND decision='reserve'
    ON CONFLICT DO NOTHING`).bind(number, token, iso(), id).run();
  return db.prepare('SELECT candidate_id, token, submitted_at FROM hr_intake WHERE phone=?').bind(number).first();
}

export async function intakeRoute(request, env, authorized) {
  const path = new URL(request.url).pathname;
  if (!path.startsWith('/api/hr/intake/')) return null;
  const action = path.split('/').pop();
  if (action === 'review' && request.method === 'GET') {
    if (!authorized && !(await intakeReviewerOK(request.headers.get('X-HR-Team'), env))) {
      return result({ error: 'Неверный пароль' }, 401);
    }
    const { results } = await env.DB.prepare(`SELECT s.name, i.submitted_at, i.answers
      FROM hr_intake i JOIN submissions s ON s.id=i.candidate_id
      WHERE i.submitted_at IS NOT NULL ORDER BY i.submitted_at DESC, i.candidate_id`).all();
    return result({ items: results.map(({name, submitted_at, answers}) => ({
      name, submitted_at, answers: JSON.parse(answers || '{}'),
    })) });
  }
  if (request.method !== 'POST') return result({ error: 'Не найдено' }, 404);
  if (action === 'invite') {
    if (!authorized) return result({ error: 'Нужен пароль команды' }, 401);
    const body = await request.json().catch(() => null);
    const candidate = await env.DB.prepare("SELECT id,phone FROM submissions WHERE id=? AND decision='reserve'")
      .bind(String(body?.id || '')).first();
    if (!candidate) return result({ error: 'Кандидату требуется статус «Претенденты».' }, 404);
    const invite = await createInvite(env.DB, candidate.id, candidate.phone);
    if (!invite) return result({ error: 'У кандидата нет подходящего номера телефона.' }, 400);
    if (invite.submitted_at) return result({ error: 'Этот претендент уже ответил на анкету.' }, 409);
    return result({ url: urlFor(invite.token) });
  }
  if (action !== 'check' && action !== 'submit') return result({ error: 'Не найдено' }, 404);

  // The fragment token is sent in the POST body and never returned with candidate data.
  if (Number(request.headers.get('Content-Length')) > 100000) return result({ error: 'Ответ слишком длинный.' }, 413);
  const body = await readAnswers(request);
  if (!body) return result({ error: 'Проверьте данные и длину ответов.' }, 400);
  if (typeof body?.token !== 'string' || !tokenPattern.test(body.token)) return privateFormError();
  const invite = await env.DB.prepare('SELECT submitted_at FROM hr_intake WHERE token=?').bind(body.token).first();
  if (!invite) return privateFormError();
  if (action === 'check' || invite.submitted_at) return result({ ok: true, submitted: !!invite.submitted_at });
  if (body.consent !== true) return result({ error: 'Подтвердите согласие на обработку ответов.' }, 400);
  const answers = {};
  for (const question of intakeQuestions) {
    const value = body.answers?.[question.id];
    if (typeof value !== 'string' || !value.trim() || value.trim().length > (question.max || 2000)) {
      return result({ error: 'Проверьте, что заполнены все вопросы и ответы укладываются в лимит.' }, 400);
    }
    answers[question.id] = value.trim();
  }
  if (!/^[1-9]\d{9,14}$/.test(normalizePhone(answers.phone))) return result({ error: 'Проверьте номер телефона.' }, 400);
  await env.DB.prepare('UPDATE hr_intake SET answers=?, submitted_at=? WHERE token=? AND submitted_at IS NULL')
    .bind(JSON.stringify(answers), iso(), body.token).run();
  return result({ ok: true, submitted: true });
}

export async function sendPendingIntake(env) {
  if (!env.HR_INTAKE_TEMPLATE || !env.HR_WHATSAPP) return;
  const db = env.DB;
  const { results: candidates } = await db.prepare(`WITH candidates AS (
      SELECT id, submitted_at, CASE
        WHEN length(ltrim(phone,'+'))=11 AND substr(ltrim(phone,'+'),1,1)='8'
        THEN '7'||substr(ltrim(phone,'+'),2) ELSE ltrim(phone,'+') END AS phone
      FROM submissions WHERE decision='reserve'
    ) SELECT c.id, c.phone FROM candidates c
    JOIN hr_intake_recipients recipient ON recipient.phone=c.phone
    LEFT JOIN hr_intake i ON i.phone=c.phone
    WHERE i.phone IS NULL AND length(c.phone) BETWEEN 10 AND 15 AND c.phone NOT GLOB '*[^0-9]*'
      AND substr(c.phone,1,1) BETWEEN '1' AND '9'
    ORDER BY c.submitted_at DESC, c.id LIMIT 20`).all();
  for (const candidate of candidates) await createInvite(db, candidate.id, candidate.phone);
  // Claim atomically. Do not resend when a provider acknowledgement may have been lost.
  await db.prepare("UPDATE hr_intake SET delivery_state='uncertain' WHERE delivery_state='sending' AND attempted_at<?")
    .bind(new Date(Date.now() - 20 * 60000).toISOString()).run();
  const minuteStart = new Date(Math.floor(Date.now() / 60000) * 60000).toISOString();
  const { results: pending } = await db.prepare(`UPDATE hr_intake SET delivery_state='sending', attempted_at=?
    WHERE candidate_id IN (SELECT i.candidate_id FROM hr_intake i
      JOIN submissions s ON s.id=i.candidate_id
      JOIN hr_intake_recipients recipient ON recipient.phone=i.phone
      WHERE i.delivery_state='pending' AND i.submitted_at IS NULL AND s.decision='reserve'
        AND NOT EXISTS (SELECT 1 FROM hr_intake recent WHERE recent.attempted_at>=?)
      ORDER BY i.created_at, i.candidate_id LIMIT 2)
    RETURNING candidate_id, phone, token`).bind(iso(), minuteStart).all();
  for (const row of pending) {
    let delivery = { state: 'uncertain', id: null };
    try {
      delivery = await env.HR_WHATSAPP.sendIntake({ phone: row.phone, link: urlFor(row.token), template: env.HR_INTAKE_TEMPLATE });
    } catch {
      // Ambiguous transport failures need manual review to avoid duplicate invitations.
    }
    await db.prepare('UPDATE hr_intake SET delivery_state=?, delivery_id=?, sent_at=? WHERE candidate_id=?')
      .bind(delivery.state, delivery.id, delivery.state === 'sent' ? iso() : null, row.candidate_id).run();
  }
}
