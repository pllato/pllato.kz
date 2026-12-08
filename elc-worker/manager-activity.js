import { PLLATO_TECH_INSTANCE } from './wa-channel-policy.js';

const PLLATO_SIP_LINE = 'binotel-1918';

// Aggregate staff activity without returning recipients, recordings or message text.
export async function managerActivity(db, buckets, me) {
  if (Array.isArray(me.orgPerms?.pipelineIds) && !me.orgPerms.pipelineIds.includes('pipeline_r22lrm')) return null;
  const all = me.role === 'admin';
  const own = [...new Set([me.canonicalUid, ...(me.matchUids || [])].filter(Boolean))];
  if (!all && (!me.userRecord?.active || !own.length)) return null;
  const scope = all ? '' : "AND u.uid IN (SELECT value FROM json_each(?))";
  const {results:staff} = await db.prepare(`
    WITH owners(uid) AS (
      SELECT responsible_uid FROM deals WHERE pipeline_id='pipeline_r22lrm'
      UNION
      SELECT CASE WHEN json_valid(custom_fields) THEN json_extract(custom_fields,'$.kepManagerUid') END
      FROM deals WHERE pipeline_id='pipeline_r22lrm'
    )
    SELECT u.uid, lower(u.email) AS email, u.name, u.last_name
    FROM users u JOIN owners ON owners.uid=u.uid
    WHERE u.active=1 ${scope}
    ORDER BY u.name,u.last_name,u.uid
  `).bind(...(all ? [] : [JSON.stringify(own)])).all();
  const uids = [...new Set(staff.flatMap(person => !all && own.includes(person.uid) ? own : [person.uid]))];
  const range = JSON.stringify(buckets.map(({startMs,endMs}) => [startMs/1000,endMs/1000]));
  const startDay = new Date(buckets[0].startMs).toISOString().slice(0,10);
  const clauses = [
    {kind:'callsOut',channel:PLLATO_SIP_LINE,query:`SELECT caller_uid AS uid, CAST(b.key AS INTEGER) AS bucket, COUNT(*) AS value
      FROM call_log JOIN json_each(?) b
        ON unixepoch(started_at)>=json_extract(b.value,'$[0]') AND unixepoch(started_at)<json_extract(b.value,'$[1]')
      WHERE caller_uid IN (SELECT value FROM json_each(?))
        AND direction='out' AND provider='sip-webrtc' AND started_at>=? AND sip_line_id=?
        AND status IN ('connected','no_answer','busy')
      GROUP BY caller_uid,b.key`},
    {kind:'waOut',channel:PLLATO_TECH_INSTANCE,query:`WITH periods AS (SELECT key,value FROM json_each(?)),
      actors AS (SELECT value AS uid FROM json_each(?)), scope AS (SELECT ? AS day, ? AS instance),
      sends AS (
        SELECT actor_uid AS uid, unixepoch(created_at) AS ts,
          COALESCE(CASE WHEN json_valid(meta) THEN target_id || ':' || json_extract(meta,'$.messageId') END,'audit:' || audit_log.id) AS message_key
        FROM audit_log
        WHERE actor_uid IN (SELECT uid FROM actors) AND action='wa_send' AND created_at>=(SELECT day FROM scope)
          AND target_id GLOB ('wa:' || (SELECT instance FROM scope) || ':*')
        UNION ALL
        SELECT w.created_by, CAST(w.sent_at/1000 AS INTEGER),
          'wa:'||ch.id_instance||':'||w.chat_id||':'||w.sent_message_id
        FROM wa_scheduled_messages w JOIN wa_channels ch ON ch.id=w.channel_id
        WHERE w.created_by IN (SELECT uid FROM actors) AND w.status='sent' AND w.sent_message_id IS NOT NULL
          AND ch.id_instance=(SELECT instance FROM scope)
          AND w.sent_at>=unixepoch((SELECT day FROM scope))*1000
      )
      SELECT sends.uid,CAST(b.key AS INTEGER) AS bucket,COUNT(DISTINCT sends.message_key) AS value
      FROM sends JOIN periods b ON sends.ts>=json_extract(b.value,'$[0]') AND sends.ts<json_extract(b.value,'$[1]')
      GROUP BY sends.uid,b.key`},
  ];
  const charts = {}, managers = {};
  await Promise.all(clauses.map(async ({kind,query,channel}) => {
    const {results} = uids.length ? await db.prepare(query).bind(range,JSON.stringify(uids),startDay,channel).all() : {results:[]};
    const values = new Map(results.map(row => [row.uid+':'+row.bucket, Number(row.value)]));
    const series = getValue => buckets.map(({label,partial,startMs,endMs},index) =>
      ({label,partial,start:startMs,end:endMs,value:getValue(index)}));
    // A user can have more than one Firebase identity from older deployments.
    const people = [...new Map(staff.map(person=>[person.email||person.uid,person])).values()];
    managers[kind] = people.map(person => {
      const aliases = all ? staff.filter(row => (row.email||row.uid)===(person.email||person.uid)).map(row=>row.uid) : uids;
      return {
        email:person.email||person.uid,
        name:[person.name,person.last_name].filter(Boolean).join(' ')||person.email||'Сотрудник',
        series:series(i=>aliases.reduce((sum,uid)=>sum+(values.get(uid+':'+i)||0),0)),
      };
    });
    charts[kind] = series(i => all ? managers[kind].reduce((sum,person)=>sum+person.series[i].value,0) : null);
  }));
  return {charts,managers,showTotal:all};
}
