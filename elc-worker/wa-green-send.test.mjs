import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { GreenSendUnknown, sendGreenOnce } from './wa-green-send.js';

const channel = {id_instance:'1',api_url:'https://example.test',api_token_instance:'test'};
const message = {chatId:'77010000001@c.us',message:'Проверка'};
function fixture() {
  const sqlite = new DatabaseSync(':memory:');
  const DB = {prepare(sql) {
    const statement = sqlite.prepare(sql);
    const execution = args => ({
      run: async() => ({meta:{changes:statement.run(...args).changes}}),
      first: async() => statement.get(...args),
    });
    return {...execution([]),bind:(...args)=>execution(args)};
  }};
  return {DB,sqlite};
}

test('concurrent sends claim once, lost response blocks another send', async t => {
  const env = fixture();
  const provider = t.mock.method(globalThis,'fetch',async()=>{throw new Error('timeout');});
  const attempt = () => sendGreenOnce(env,channel,'sendMessage',message);
  const results = await Promise.allSettled([attempt(),attempt()]);
  assert.ok(results.every(r=>r.status==='rejected'&&r.reason instanceof GreenSendUnknown));
  await assert.rejects(attempt(),GreenSendUnknown);
  assert.equal(provider.mock.callCount(),1);
});

test('receipt is reused, while explicit rejection releases the attempt', async t => {
  const env = fixture();
  let calls = 0;
  const provider = t.mock.method(globalThis,'fetch',async()=>++calls===1
    ? Response.json({error:'invalid'},{status:400}) : Response.json({idMessage:'id-1'}));
  const attempt = () => sendGreenOnce(env,channel,'sendMessage',message);
  await assert.rejects(attempt(),/отклонил/);
  assert.deepEqual(await attempt(),{idMessage:'id-1',duplicate:false});
  assert.deepEqual(await attempt(),{idMessage:'id-1',duplicate:true});
  assert.equal(provider.mock.callCount(),2);
});
