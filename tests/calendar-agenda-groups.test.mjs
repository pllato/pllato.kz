import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html=fs.readFileSync(new URL('../app.html',import.meta.url),'utf8');
const code=html.slice(html.indexOf('function calMeetingGroups('),html.indexOf('function calGroup('));
const context=vm.createContext({});
vm.runInContext(code,context);

test('shares the same current time across running, upcoming and past meeting groups',()=>{
  const ended={at:1,end:100};
  const running={at:100,end:150};
  const first={at:120,end:180};
  const last={at:130,end:190};
  const items=[last,ended,first,running];
  const groups=context.calMeetingGroups(items,100);
  assert.deepEqual(Array.from(groups.running),[running]);
  assert.deepEqual(Array.from(groups.upcoming),[first,last]);
  assert.deepEqual(Array.from(groups.past),[ended]);
  assert.equal(items[0],last);
});

test('keeps the due minute visible and groups overdue, untimed and completed tasks',()=>{
  const dueNow={dueTime:'17:35'};
  const later={dueTime:'18:00'};
  const overdue={dueTime:'17:34'};
  const untimed={};
  const done={dueTime:'18:00',done:true};
  const groups=context.calTaskGroups([overdue,dueNow,later,untimed,done],'17:35');
  assert.deepEqual(Array.from(groups.upcoming),[dueNow,later]);
  assert.deepEqual(Array.from(groups.overdue),[overdue]);
  assert.deepEqual(Array.from(groups.untimed),[untimed]);
  assert.deepEqual(Array.from(groups.done),[done]);
});
