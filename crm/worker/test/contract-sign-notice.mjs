import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {ensureContractNoticeSchema,drainContractNotices,contractNoticeText,sendMetaContractNotice,CONTRACT_NOTICE_PHONE} from '../contract-sign-notice.js';
import {GreenSendUnknown} from '../../../elc-worker/wa-green-send.js';
function fixture(){
 const sql=new DatabaseSync(':memory:');
 sql.exec(`CREATE TABLE contracts(id TEXT PRIMARY KEY,title TEXT);INSERT INTO contracts VALUES('c','Договор Satoo');
 CREATE TABLE contract_signers(id TEXT PRIMARY KEY,contract_id TEXT,status TEXT,full_name TEXT,signer_cn TEXT,signed_at INTEGER,role TEXT DEFAULT 'employee');`);
 const db={prepare(query){let args=[];return {bind(...v){args=v;return this},async run(){return sql.prepare(query).run(...args)},async first(){return sql.prepare(query).get(...args)},async all(){return {results:sql.prepare(query).all(...args)}}}},async batch(stmts){sql.exec('BEGIN');try{for(const stmt of stmts)await stmt.run();sql.exec('COMMIT')}catch(e){sql.exec('ROLLBACK');throw e}}};
 return {db,sql};
}
test('only new signatures create one notice, including OTP inserts and ECP updates',async()=>{
 const {db,sql}=fixture();await ensureContractNoticeSchema(db);
 sql.exec(`INSERT INTO contract_signers(id,contract_id,status,full_name,signer_cn,signed_at) VALUES('owner','c','pending','Платон',NULL,NULL),('decline','c','declined','Нет',NULL,NULL),('otp','c','signed','Иван',NULL,1000);UPDATE contract_signers SET status='signed',signed_at=1000 WHERE id='owner';UPDATE contract_signers SET status='signed' WHERE id='owner';`);
 assert.equal(sql.prepare('SELECT COUNT(*) n FROM contract_sign_notices').get().n,2);
 const sent=[];await Promise.all([drainContractNotices(db,async(row)=>{sent.push(contractNoticeText(row));return 'id-'+row.signer_id},2000),drainContractNotices(db,async(row)=>{sent.push(contractNoticeText(row));return 'id-'+row.signer_id},2000)]);
 assert.equal(sent.length,2);assert.ok(sent.every(x=>x.includes('Договор Satoo')));assert.equal(sql.prepare("SELECT COUNT(*) n FROM contract_sign_notices WHERE state='accepted'").get().n,2);
});
test('rejected sends retry; uncertain sends do not duplicate',async()=>{
 const {db,sql}=fixture();await ensureContractNoticeSchema(db);sql.exec(`INSERT INTO contract_signers(id,contract_id,status,full_name,signer_cn,signed_at) VALUES('a','c','signed','Иван',NULL,1000);`);
 await drainContractNotices(db,async()=>{throw new Error('rejected')},2000);assert.equal(sql.prepare('SELECT state FROM contract_sign_notices').get().state,'pending');
 const next=sql.prepare('SELECT next_at FROM contract_sign_notices').get().next_at;
 await drainContractNotices(db,async()=>{throw new GreenSendUnknown()},next);assert.equal(sql.prepare('SELECT state FROM contract_sign_notices').get().state,'uncertain');
 await drainContractNotices(db,async()=>{assert.fail('duplicate send')},next+3600000);
});
test('Meta sends the separate utility template to the owner number',async()=>{
 const row={title:'Договор Satoo',signer_name:'Иван',signed_at:1000};
 const id=await sendMetaContractNotice({CONTRACT_OTP_META_PHONE_ID:'123',CONTRACT_OTP_META_ACCESS_TOKEN:'test'},row,async(url,init)=>{
  assert.match(url,/123\/messages$/);const body=JSON.parse(init.body);assert.equal(body.to,CONTRACT_NOTICE_PHONE);assert.equal(body.template.name,'pllato_contract_signed');assert.equal(body.template.components[0].parameters[0].text,row.title);assert.equal(body.template.components[0].parameters[1].text,row.signer_name);return Response.json({messages:[{id:'notice-id'}]});
 });assert.equal(id,'notice-id');
});
