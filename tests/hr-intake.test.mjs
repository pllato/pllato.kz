import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../hr-worker/worker.js';
import { intakeQuestions } from '../app/hr/data/intake.js';

const sqlite = new DatabaseSync(':memory:');
sqlite.exec(readFileSync(new URL('../hr-worker/schema.sql', import.meta.url), 'utf8'));
const DB = { prepare(query) {
  const handle = (...args) => ({
    async all() { return { results: sqlite.prepare(query).all(...args) }; },
    async first() { return sqlite.prepare(query).get(...args); },
    async run() { return { meta: sqlite.prepare(query).run(...args) }; },
  });
  return { ...handle(), bind: handle };
} };
const add = sqlite.prepare("INSERT INTO submissions(id,phone,decision,status,submitted_at) VALUES(?,?,?,'review',?)");
add.run('primary','77010000000','reserve','2026-12-07T09:00:00Z');
add.run('duplicate','87010000000','reserve','2026-12-07T10:00:00Z');
add.run('candidate-to-send','77010000001','reserve','2026-12-07T11:00:00Z');
add.run('candidate-failed','77010000002','reserve','2026-12-07T12:00:00Z');
add.run('rejected','77010000003','reject','2026-12-07T13:00:00Z');
add.run('unconfirmed','77010000004','reserve','2026-12-07T14:00:00Z');
add.run('next-batch','77010000005','reserve','2026-12-07T08:00:00Z');
sqlite.exec(`INSERT INTO hr_intake_recipients(phone,approved_at) VALUES
  ('77010000000','2026-12-07T10:00:00Z'),('77010000001','2026-12-07T10:00:00Z'),
  ('77010000002','2026-12-07T10:00:00Z'),('77010000003','2026-12-07T10:00:00Z');`);
const calls = [];
const env = { DB, HR_TEAM_PASSWORD: 'fixture', HR_WHATSAPP: { async sendIntake(invite) {
  calls.push(invite);
  return invite.phone.endsWith('2') ? { state:'failed', id:null } : { state:'sent', id:'fixture-accepted' };
} } };
async function request(route, body, authenticated = false, method = body ? 'POST' : 'GET') {
  const response = await worker.fetch(new Request('https://example.test/api/hr/' + route, {
    method,
    headers: { ...(authenticated ? { 'X-HR-Team':authenticated===true?'fixture':authenticated } : {}), 'Content-Type':'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  }), env);
  return { ...await response.json(), status: response.status };
}
assert.equal(intakeQuestions.length, 10);
assert.equal((await request('intake/invite',{id:'primary'})).status,401);
assert.equal((await request('intake/invite',{id:'rejected'},true)).status,404);
const {url} = await request('intake/invite',{id:'primary'},true);
const token = new URL(url).hash.slice(1);
assert.equal(token.length,64);
assert.equal((await request('intake/invite',{id:'duplicate'},true)).url,url);
assert.deepEqual(await request('intake/check',{token}),{ok:true,submitted:false,status:200});
assert.equal((await request('intake/check',{token:'0'.repeat(64)})).status,404);
assert.equal((await request('intake/submit',{token,answers:{},consent:true})).status,400);
const answers=Object.fromEntries(intakeQuestions.map(q=>[q.id,q.id==='phone'?'+77010000000':'Ответ']));
assert.equal((await request('intake/submit',{token,answers})).status,400);
assert.equal((await request('intake/submit',{token,answers,consent:true})).submitted,true);
assert.equal((await request('intake/submit',{token,answers:{...answers,identity:'Другое'},consent:true})).submitted,true);
const privateReport=await request('submission/primary',null,true);
assert.equal(JSON.parse(privateReport.item.intake_answers).identity,'Ответ');
assert.equal(privateReport.item.decision,'reserve');
assert.equal((await request('submission/primary')).status,401);
const list=await request('submissions',null,true);
assert.equal(list.items.filter(record=>record.intake_submitted_at).length,1);
assert.ok(!JSON.stringify(list).includes(token));
assert.ok(!JSON.stringify(list).includes('intake_answers'));
env.HR_INTAKE_REVIEW_PASSWORD='fixture-viewer';
assert.deepEqual(await request('login',{password:'fixture-viewer'}),{ok:true,role:'intake_reviewer',status:200});
assert.deepEqual(await request('login',{password:'fixture'}),{ok:true,status:200});
assert.equal((await request('intake/review')).status,401);
assert.equal((await request('intake/review',null,'wrong')).status,401);
const external=await request('intake/review',null,'fixture-viewer');
assert.equal(external.items.length,1);
assert.deepEqual(Object.keys(external.items[0]).sort(),['answers','name','submitted_at']);
assert.equal(external.items[0].answers.identity,'Ответ');
assert.equal((await request('intake/review',{},'fixture-viewer')).status,404);
assert.equal((await request('submissions',null,'fixture-viewer')).status,401);
assert.equal((await request('submission/primary',null,'fixture-viewer')).status,401);
assert.equal((await request('submission/primary',{decision:'hire'},'fixture-viewer','PATCH')).status,401);
assert.equal((await request('intake/invite',{id:'primary'},'fixture-viewer')).status,401);

await worker.scheduled(null,env);
assert.deepEqual(calls,[]);
env.HR_INTAKE_TEMPLATE='hr_intake_fixture';
sqlite.prepare('INSERT INTO hr_intake_recipients(phone,approved_at) VALUES(?,?)')
  .run('77010000005','2026-12-07T10:00:00Z');
await Promise.all([worker.scheduled(null,env),worker.scheduled(null,env)]);
await worker.scheduled(null,env);
assert.equal(calls.length,2);
assert.ok(calls.every(call=>['77010000001','77010000002','77010000005'].includes(call.phone)));
sqlite.exec("UPDATE hr_intake SET attempted_at='2026-01-01T00:00:00Z'");
await worker.scheduled(null,env);
assert.deepEqual(calls.map(call=>call.phone).sort(),['77010000001','77010000002','77010000005']);
assert.equal(sqlite.prepare("SELECT delivery_state FROM hr_intake WHERE candidate_id='candidate-to-send'").get().delivery_state,'sent');
assert.equal(sqlite.prepare("SELECT delivery_state FROM hr_intake WHERE candidate_id='candidate-failed'").get().delivery_state,'failed');
assert.equal(sqlite.prepare("SELECT count(*) AS n FROM hr_intake").get().n,4);
console.log('HR intake: permissions, ten answers, idempotence, registry and concurrent invitation delivery verified.');
