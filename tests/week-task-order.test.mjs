import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {compareTaskSchedule} from '../app/task-schedule.js';
const html=fs.readFileSync(new URL('../app.html',import.meta.url),'utf8');
const code=['financeWeekTaskOrderGroup','orderFinanceWeekTasks','financeTaskReorderItems'].map(name=>{let start=html.indexOf('function '+name+'(');return html.slice(start,html.indexOf('\n}',start)+2)}).join('\n');
const c=vm.createContext({canEditFinanceTask:t=>!t.readonly,compareTaskSchedule});vm.runInContext(code,c);
const ids=rows=>Array.from(rows,r=>r.id);
test('moves in both directions and survives reload, keeping starred groups',()=>{
 const tasks=[{id:'a',starred:true},{id:'b',starred:true},{id:'c'},{id:'d'}];
 const updates=c.financeTaskReorderItems(tasks,'b',-1);
 const saved=tasks.map(t=>updates.find(u=>u.id===t.id)||t);
 assert.deepEqual(ids(c.orderFinanceWeekTasks(JSON.parse(JSON.stringify(saved)))),['b','a','c','d']);
 assert.deepEqual(ids(c.financeTaskReorderItems(saved,'b',1)),['a','b']);
 assert.equal(c.financeTaskReorderItems(tasks,'a',-1).length,0);
 assert.equal(c.financeTaskReorderItems(tasks,'b',1).length,0);
});
test('protects permissions, preserves data, puts new tasks after ordered rows',()=>{
 const tasks=[{id:'a',rowOrder:1,text:'keep',done:false},{id:'b',rowOrder:0,starred:false},{id:'new'}];
 assert.deepEqual(ids(c.orderFinanceWeekTasks(tasks)),['b','a','new']);
 assert.equal(c.financeTaskReorderItems(tasks,'a',-1)[0].text,'keep');
 assert.equal(c.financeTaskReorderItems([{id:'a'},{id:'b',readonly:true}],'a',1).length,0);
 assert.equal(c.financeTaskReorderItems(tasks,'a',3).length,0);
});
test('dragging inserts at a distant row and cannot cross groups',()=>{
 const tasks=[{id:'a',starred:true},{id:'b',starred:true},{id:'c',starred:true},{id:'d'}];
 assert.deepEqual(ids(c.financeTaskReorderItems(tasks,'a',1,'c')),['b','c','a']);
 assert.deepEqual(ids(c.financeTaskReorderItems(tasks,'c',1,'a')),['c','a','b']);
 assert.equal(c.financeTaskReorderItems(tasks,'a',1,'d').length,0);
 assert.equal(c.financeTaskReorderItems(tasks,'a',1,'a').length,0);
});

test('completed tasks stay below active tasks in both ordering modes',()=>{
 const tasks=[
   {id:'done-early',done:true,starred:true,dueDate:'2026-12-01',rowOrder:0},
   {id:'active-late',dueDate:'2026-12-09',rowOrder:5},
   {id:'active-early',starred:true,dueDate:'2026-12-07',rowOrder:4},
   {id:'active-undated'},
   {id:'done-late',done:true,dueDate:'2026-12-08',rowOrder:2}
 ];
 for(const chronological of [false,true]){
   assert.deepEqual(ids(c.orderFinanceWeekTasks(tasks,chronological)),
     ['active-early','active-late','active-undated','done-early','done-late']);
   const afterCompletion=tasks.map(t=>t.id==='active-early'?{...t,done:true}:t);
   assert.deepEqual(ids(c.orderFinanceWeekTasks(afterCompletion,chronological)).slice(0,2),
     ['active-late','active-undated']);
 }
 assert.equal(c.financeTaskReorderItems(tasks,'done-early',1,'active-late').length,0);
 assert.equal(c.financeTaskReorderItems(tasks,'active-late',1,'done-early').length,0);
});
