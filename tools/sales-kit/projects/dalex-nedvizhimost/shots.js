// Скриншоты демо для КП: node tools/sales-kit/projects/dalex-nedvizhimost/shots.js
const { launch, url, demoPath } = require('../../scripts/lib');
const path = require('path'); const OUT = path.join(__dirname, '../../../../app/img/kp-dalex-nedvizhimost');
const W = [['dash','Руководитель',''],['cat','Руководитель',''],['obj','Руководитель',"D.sc.obj='D-1042'"],['match','Агент',"D.sc.buyer='B-201'"],
 ['builder','Агент',"D.bld=newBld(['D-1042','D-1044','D-1056'],'B-201','set');D.bld.i=2"],['builder2','Агент',"D.bld=newBld(['D-1042','D-1044','D-1056'],'B-201','set');D.bld.i=6"],
 ['pres','Руководитель',"D.sc.pres='P-0071'"],['deals','Руководитель',"D.sc.pipe='sale'"],['shows','Руководитель',''],['tasks','Руководитель',''],['inbox','Руководитель',''],
 ['owners','Руководитель',''],['comm','Бухгалтер',''],['an','Руководитель',"D.sc.an='exp'"],['ads','Маркетолог','']];
(async () => {
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.25 });
  await p.goto(url(demoPath('dalex-nedvizhimost')), { waitUntil: 'networkidle' });
  await p.evaluate(() => { localStorage.clear(); D = seed(); D.ver = 3; });
  await p.click('.role'); await p.waitForTimeout(300);
  for (const [s, r, js] of W) {
    await p.evaluate(({ s, r, js }) => { role = r; setMe(); if (js) eval(js); cur = s.replace(/\d$/, ''); build(); window.scrollTo(0, 0); document.getElementById('toast').classList.remove('show'); }, { s, r, js });
    await p.waitForTimeout(300);
    await p.screenshot({ path: `${OUT}/${s}.jpg`, type: 'jpeg', quality: 78 });
  }
  // слайды презентации крупно
  for (const [i, n] of [[0, 's-cover'], [2, 's-cmp'], [-1, 's-mort']]) {
    await p.evaluate(i => { role = 'Агент'; setMe(); D.bld = newBld(['D-1042', 'D-1044', 'D-1056'], 'B-201', 'set'); D.bld.i = i < 0 ? slides(D.bld).findIndex(x => x[0].includes('ипотека')) : i; cur = 'builder'; build(); }, i);
    await p.waitForTimeout(250); const el = await p.$('.sviewport'); await el.screenshot({ path: `${OUT}/${n}.jpg`, type: 'jpeg', quality: 82 });
  }
  const m = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
  await m.goto(url(demoPath('dalex-nedvizhimost')) + '&s=pview', { waitUntil: 'networkidle' });
  await m.evaluate(() => { localStorage.clear(); D = seed(); D.ver = 3; D.sc.pres = 'P-0071'; D.sc.pv = 0; role = 'Клиент · презентация'; setMe(); cur = 'pview'; build(); const s = document.querySelector('.cvhead'); window.scrollTo(0, s.getBoundingClientRect().top + scrollY - 6); document.getElementById('toast').classList.remove('show'); });
  await m.waitForTimeout(300); await m.screenshot({ path: `${OUT}/m-pview.jpg`, type: 'jpeg', quality: 78 });
  await b.close(); console.log('shots ok');
})();
