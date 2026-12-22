// Скриншоты демо для КП → app/img/kp-gaz-zhaisan/ (JPEG). Запуск из корня: node tools/sales-kit/projects/gaz-zhaisan/shots.js
const fs=require('fs'),path=require('path');const {launch,url,demoPath,ROOT}=require('../../scripts/lib');
const O=path.join(ROOT,'app','img','kp-gaz-zhaisan')+'/';fs.mkdirSync(O,{recursive:true});
const FULL=['dash','obj:D.sc.obj="О-101"'];
const CLIP=['anl','stuck','calc','lot:D.sc.lot="Т-48"','pto:D.sc.obj="О-102"','design','load','perm','stock','tasks','tenders','price','money'];
const MOB=['fore:fDone(1);fPhoto()','wmob'];
(async()=>{const b=await launch({args:['--lang=ru-RU']});
 const ctx=await b.newContext({viewport:{width:1600,height:1020},deviceScaleFactor:1.5,locale:'ru-RU'});const p=await ctx.newPage();
 await p.goto(url(demoPath('gaz-zhaisan')),{waitUntil:'networkidle'});await p.evaluate(()=>{try{localStorage.clear()}catch(e){}});await p.reload({waitUntil:'networkidle'});await p.waitForTimeout(500);
 await p.screenshot({path:O+'gate.jpg',type:'jpeg',quality:84});await p.click('.role');await p.waitForTimeout(400);
 const show=async(pg,s)=>{const i=s.indexOf(':');const k=i<0?s:s.slice(0,i),ex=i<0?'':s.slice(i+1);await pg.evaluate(({k,ex})=>{closeM();role=k==='fore'?'Прораб':k==='wmob'?'Кладовщик':'Собственник';setMe();cur=k;if(ex)eval(ex);cur=k;build();document.getElementById('toast').classList.remove('show');window.scrollTo(0,0)},{k,ex});await pg.waitForTimeout(350);return k};
 for(const s of FULL){const k=await show(p,s);await p.screenshot({path:O+k+'.jpg',type:'jpeg',quality:84});console.log('полный',k)}
 for(const s of CLIP){const k=await show(p,s);const h=await p.evaluate(()=>Math.round(Math.max(...[...document.getElementById('content').children].map(e=>e.getBoundingClientRect().bottom))+24));
  await p.screenshot({path:O+k+'-c.jpg',type:'jpeg',quality:86,clip:{x:236,y:120,width:1364,height:Math.max(420,Math.min(1000,h))-120}});console.log('обрезка',k)}
 const m=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'ru-RU'});const q=await m.newPage();
 await q.goto(url(demoPath('gaz-zhaisan')),{waitUntil:'networkidle'});await q.click('.role');await q.waitForTimeout(300);
 for(const s of MOB){const k=await show(q,s);await q.evaluate(()=>{const c=document.getElementById('content');window.scrollTo(0,c.querySelector('.phone').getBoundingClientRect().top+window.scrollY-96)});await q.waitForTimeout(200);await q.screenshot({path:O+k+'-m.jpg',type:'jpeg',quality:84});console.log('телефон',k)}
 await b.close()})();
