import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {channelCreatesLeads,requiredGroupAdmins,PLLATO_TECH_INSTANCE,groupParticipantAllowed,waInboundCanCreateLead,PLLATO_LEADS_FROM} from './wa-channel-policy.js';
test('для номера Pllato доступна только обработка свежих вебхуков',()=>{
 const technical={id_instance:PLLATO_TECH_INSTANCE,default_pipeline_id:'pipeline_r22lrm'};
 assert.equal(channelCreatesLeads(technical),false);
 assert.deepEqual(requiredGroupAdmins(technical).map(p=>p.chatId),['77011239999@c.us']);
 assert.equal(channelCreatesLeads({id_instance:'720122810934',default_pipeline_id:'astana'}),true);
 assert.deepEqual(requiredGroupAdmins({id_instance:'720122810934'}),[]);
 assert.equal(channelCreatesLeads({id_instance:'other'}),false);
});
test('создание сделки техническим каналом останавливается до запросов в БД',async()=>{
 const src=readFileSync(new URL('./worker.js',import.meta.url),'utf8');
 const body=src.slice(src.indexOf('async function ensureDealForWaContact('),src.indexOf('// GREEN-API',src.indexOf('async function ensureDealForWaContact(')));
 // Извлекаем только функцию с балансировкой фигурных скобок через следующий именованный блок.
 const end=body.indexOf('\n}\n')+3;
 const context=vm.createContext({channelCreatesLeads,waInboundCanCreateLead});vm.runInContext(body.slice(0,end),context);
 const env={DB:{prepare(){throw Error('Не должно быть обращений к базе');}}};
 assert.equal(await context.ensureDealForWaContact(env,{id_instance:PLLATO_TECH_INSTANCE,default_pipeline_id:'p'},'c','Клиент','77010000000'),null);
 assert.match(src,/if \(allowInboundLead && contactId\)/);
 assert.match(src,/if \(!channelCreatesLeads\(channel\)\) continue;/);
 const backfill=src.slice(src.indexOf('async function handleWaChannelBackfillDeals('),src.indexOf('// каналов клиентов'));
 assert.match(backfill,/if \(!channelCreatesLeads\(channel\)\) return json/);
});

test('порог по времени сообщения, только новое личное входящее с ID и валидным временем',()=>{
 const channel={id_instance:PLLATO_TECH_INSTANCE,default_pipeline_id:'pipeline_r22lrm'};
 const event={direction:'in',chatId:'77010000000@c.us',waMessageId:'m1',sentAt:PLLATO_LEADS_FROM};
 const now=PLLATO_LEADS_FROM+1000;
 assert.equal(waInboundCanCreateLead(channel,event,now),true);
 for(const fields of [{sentAt:PLLATO_LEADS_FROM-1000},{sentAt:null},{sentAt:now+360000},{direction:'out'},{isGroup:true},{chatId:'opaque@lid'},{waMessageId:''}]){
  assert.equal(waInboundCanCreateLead(channel,{...event,...fields},now),false);
 }
 assert.equal(waInboundCanCreateLead({...channel,id_instance:'other'}, {...event,sentAt:null},now),true);
});

test('исключение номера применяется только к техническим группам Pllato',()=>{
 const channel={id_instance:PLLATO_TECH_INSTANCE};
 for(const phone of ['77064261516@c.us','+7 (706) 426-15-16','87064261516','7064261516'])assert.equal(groupParticipantAllowed(channel,phone),false);
 assert.equal(groupParticipantAllowed(channel,'77011239999@c.us'),true);
 assert.equal(groupParticipantAllowed({id_instance:'720122810934'},'77064261516@c.us'),true);
});
