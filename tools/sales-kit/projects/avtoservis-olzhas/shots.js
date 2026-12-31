// Скриншоты демо «Вольт Сервис» для КП: node tools/sales-kit/projects/avtoservis-olzhas/shots.js
const { launch, url, demoPath } = require('../../scripts/lib');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../../../../app/img/kp-avtoservis-olzhas'); fs.mkdirSync(OUT, { recursive: true });
const W = [['dash','Владелец'],['inbox','Администратор'],['funnel','Администратор'],['ads','Владелец'],['loss','Владелец'],['lost','Администратор'],['cal','Администратор'],['wo','Приёмщик'],['cars','Приёмщик'],['pay','Владелец'],['parts','Кладовщик']];
(async () => {
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });
  await p.goto(url(demoPath('avtoservis-olzhas')), { waitUntil: 'networkidle' });
  await p.evaluate(() => { localStorage.clear(); D = seed(); });
  await p.click('.role'); await p.waitForTimeout(300);
  for (const [s, r] of W) {
    const y = await p.evaluate(({ s, r }) => { closeM(); role = r; setMe(); cur = s; build(); window.scrollTo(0, 0); document.getElementById('toast').classList.remove('show'); return s === 'dash' ? 0 : document.getElementById('boxes').getBoundingClientRect().top; }, { s, r });
    await p.waitForTimeout(250);
    await p.screenshot({ path: `${OUT}/${s}.jpg`, type: 'jpeg', quality: 80, clip: { x: 0, y, width: 1440, height: 860 } });
  }
  for (const [n, js] of [['m-wo', "role='Владелец';setMe();cur='wo';build();card('wo',D.wo.find(w=>w.st==='appr').id)"], ['m-pay', "role='Приёмщик';setMe();cur='today';build();card('pay',D.wo.find(w=>w.st==='ready').id)"], ['m-car', "role='Приёмщик';setMe();cur='cars';build();card('car','K001')"]]) {
    await p.evaluate(js => { closeM(); eval(js); document.getElementById('toast').classList.remove('show'); }, js);
    await p.waitForTimeout(250); const el = await p.$('.mod'); await el.screenshot({ path: `${OUT}/${n}.jpg`, type: 'jpeg', quality: 82 });
  }
  const m = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await m.goto(url(demoPath('avtoservis-olzhas')), { waitUntil: 'networkidle' });
  await m.evaluate(() => { localStorage.clear(); D = seed(); });
  for (const [s, r] of [['mech', 'Мастер'], ['inbox', 'Администратор']]) {
    await m.evaluate(({ s, r }) => { enter(r); role = r; setMe(); cur = s; build(); window.scrollTo(0, 0); document.getElementById('toast').classList.remove('show'); }, { s, r });
    await m.waitForTimeout(250); await m.screenshot({ path: `${OUT}/ph-${s}.jpg`, type: 'jpeg', quality: 80 });
  }
  await b.close(); console.log('shots ok');
})();
