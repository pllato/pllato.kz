const ATTENDANCE_PARENT = '5494';
const ATTENDANCE_URL = 'https://skills.myelc.net/bitrix/fill-lateormissing';
const MINUTE = 60_000;
const BACKUP_DELAY = 2 * MINUTE;
const BACKUP_DEADLINE = 4 * MINUTE;

function utcSql(timestamp) {
  return new Date(timestamp).toISOString().slice(0, 19).replace('T', ' ');
}

export async function recoverSkillsAttendance(env, scheduledTime, { now = Date.now, fetchAttendance = fetch } = {}) {
  if (!env.SKILLS_INGEST_SECRET || !Number.isFinite(scheduledTime)) return;
  const slot = Math.floor(scheduledTime / (30 * MINUTE)) * 30 * MINUTE;
  const currentTime = now();
  // Cloudflare can deliver the minute tick at any second. Leave the portal time to
  // finish before SKILLS' five-minute window closes. The database allows one attempt per slot.
  if (scheduledTime < slot + BACKUP_DELAY || scheduledTime >= slot + BACKUP_DEADLINE ||
      currentTime < scheduledTime || currentTime >= slot + BACKUP_DEADLINE) return;

  const slotId = new Date(slot).toISOString();
  const since = utcSql(slot - 5 * MINUTE);
  const until = utcSql(slot + 5 * MINUTE);
  const received = `
    FROM audit_log a JOIN tasks t ON t.id = a.target_id
    WHERE a.actor_uid = 'skills_portal' AND a.action = 'skills_report'
      AND a.created_at >= ? AND a.created_at < ? AND t.bitrix_parent_id = ?
  `;
  const claim = await env.DB.prepare(`
    INSERT INTO audit_log (actor_uid, action, target_type, target_id, meta)
    SELECT 'skills_portal', 'skills_attendance_backup', 'attendance_slot', ?, json_object('status', 'started')
    WHERE NOT EXISTS (SELECT 1 ${received})
      AND NOT EXISTS (
        SELECT 1 FROM audit_log
        WHERE target_type = 'attendance_slot' AND target_id = ? AND action = 'skills_attendance_backup'
      )
    RETURNING id
  `).bind(slotId, since, until, ATTENDANCE_PARENT, slotId).first();
  if (!claim) return;

  let outcome;
  try {
    const reply = await fetchAttendance(ATTENDANCE_URL, {
      headers: { 'Cache-Control': 'no-cache' },
      redirect: 'manual',
      signal: AbortSignal.timeout(25_000),
    });
    await reply.body?.cancel();
    const { reports } = await env.DB.prepare(`SELECT COUNT(*) AS reports ${received}`)
      .bind(since, until, ATTENDANCE_PARENT).first();
    outcome = { status: reply.ok ? 'completed' : 'http_error', httpStatus: reply.status, reports };
  } catch (error) {
    outcome = { status: 'request_error', errorType: error.name };
  }
  await env.DB.prepare('UPDATE audit_log SET meta = ? WHERE id = ?')
    .bind(JSON.stringify(outcome), claim.id).run();
  console.log('[skills-attendance-backup]', slotId, JSON.stringify(outcome));
}

export async function appendSkillsAttendance(db, taskId, comment) {
  const path = `$.${comment.bitrixId}`;
  // Both the portal scheduler and the CRM recovery job can run in the same window.
  // Append to the current row atomically and only skip an identical nearby report.
  return db.prepare(`
    WITH current_comments AS (
      SELECT CASE WHEN json_valid(comments_data) AND json_type(comments_data) = 'object'
        THEN comments_data ELSE '{}' END AS data
      FROM tasks WHERE id = ? AND bitrix_parent_id = ?
    ), updated_comments AS (
      SELECT json_set(data, ?, json(?)) AS data,
        (SELECT COUNT(*) FROM json_each(current_comments.data)) + 1 AS count
      FROM current_comments
      WHERE NOT EXISTS (
        SELECT 1 FROM json_each(current_comments.data) c
        WHERE json_extract(c.value, '$.source') = 'skills_portal'
          AND json_extract(c.value, '$.text') = ?
          AND ABS(strftime('%s', json_extract(c.value, '$.bitrixPostDate')) - strftime('%s', ?)) <= 600
      )
    )
    UPDATE tasks SET comments_data = (SELECT data FROM updated_comments),
      comments_count = (SELECT count FROM updated_comments), comments_actual_count = (SELECT count FROM updated_comments)
    WHERE id = ? AND EXISTS (SELECT 1 FROM updated_comments)
    RETURNING comments_count
  `).bind(taskId, ATTENDANCE_PARENT, path, JSON.stringify(comment), comment.text, comment.bitrixPostDate, taskId).first();
}
