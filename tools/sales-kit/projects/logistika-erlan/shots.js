// Скриншоты демо «Тасымал» для КП: node tools/sales-kit/projects/logistika-erlan/shots.js
const { launch, url, demoPath } = require('../../scripts/lib');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../../../../app/img/kp-logistika-erlan'); fs.mkdirSync(OUT, { recursive: true });
const W = [['dash','Собственник'],['leads','Руководитель продаж'],['funnel','Руководитель продаж'],['client','Менеджер продаж'],['debt','Бухгалтерия · дебиторка'],['invoices','Руководитель продаж'],['tasks','Исполнительный директор'],['chat','Исполнительный директор'],['load','Руководитель филиала'],['health','Администратор системы'],['saving','Собственник'],['org','Собственник']];
(async () => {
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });
  await p.goto(url(demoPath('logistika-erlan')), { waitUntil: 'networkidle' });
  await p.evaluate(() => { localStorage.clear(); D = seed(); });
  await p.click('.role'); await p.waitForTimeout(300);
  for (const [s, r] of W) {
    await p.evaluate(({ s, r }) => { role = r; setMe(); cur = s; if (s === 'client') D.sc.cl = 'K1'; if (s === 'health' && !D.down) simDown(); if (s !== 'health' && D.down) fixDown(); build(); window.scrollTo(0, 0); document.getElementById('toast').classList.remove('show'); }, { s, r });
    await p.waitForTimeout(250);
    await p.screenshot({ path: `${OUT}/${s}-c.jpg`, type: 'jpeg', quality: 80, clip: { x: 236, y: 0, width: 1204, height: 820 } });
  }
  await p.evaluate(() => { if (D.down) fixDown(); });
  const m = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await m.goto(url(demoPath('logistika-erlan')), { waitUntil: 'networkidle' });
  await m.evaluate(() => { localStorage.clear(); D = seed(); });
  for (const [s, r] of [['courier', 'Курьер'], ['pvz', 'Сотрудник ПВЗ'], ['funnel', 'Менеджер продаж'], ['chat', 'Руководитель филиала']]) {
    await m.evaluate(({ s, r }) => { enter(r); role = r; setMe(); cur = s; build(); window.scrollTo(0, 0); document.getElementById('toast').classList.remove('show'); if (s === 'courier' || s === 'chat') { const e = document.querySelector(s === 'courier' ? '.phones' : '.msgr'); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 70); } }, { s, r });
    await m.waitForTimeout(250); await m.screenshot({ path: `${OUT}/m-${s}.jpg`, type: 'jpeg', quality: 80 });
  }
  await b.close(); console.log('shots ok');
})();
