// Скриншоты демо для КП → app/img/kp-estetika-diana/*.jpg
// Запуск из корня: node tools/sales-kit/projects/estetika-diana/shots.js
const fs = require('fs'), path = require('path');
const { launch, url, ROOT } = require('../../scripts/lib');
const O = path.join(ROOT, 'app/img/kp-estetika-diana/'); fs.mkdirSync(O, { recursive: true });
const S = [
 ['pult', 'Руководитель продаж', '', '#content', 1100],
 ['plan', 'Руководитель продаж', '', '.wkw', 720],
 ['client', 'Руководитель продаж', 'SELC=3', '#content', 900],
 ['wa', 'Руководитель продаж', 'SELW=2', '.chat', 600],
 ['orders', 'Руководитель продаж', '', '#content .box', 640],
 ['calc', 'Руководитель продаж', 'ST.dsc=5', '#content .g31', 620],
 ['kpi', 'Руководитель продаж', '', '#content .box', 760],
 ['edu', 'Обучения', 'SELE=1', '#content', 900],
 ['mday', 'Менеджер', '', '.phone', 2000],
 ['mrep', 'Менеджер', "ST.rep={stars:4,res:'Взяли образцы',next:'Звонок через 3 дня'}", '.phone', 2000],
 ['morder', 'Менеджер', '', '.phone', 2000],
 ['brands', 'Собственник', '', '#content .g2', 700],
];
(async () => {
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1.5 });
  await p.goto(url('app/estetika-diana.html'), { waitUntil: 'networkidle' }); await p.waitForTimeout(400);
  await p.click('.role'); await p.waitForTimeout(300);
  for (const [k, r, prep, sel, maxH] of S) {
    await p.evaluate(({ k, r, prep }) => { switchRole(r); if (prep) eval(prep); cur = k; build(); document.getElementById('toast').classList.remove('show'); window.scrollTo(0, 0) }, { k, r, prep });
    await p.waitForTimeout(300);
    const el = await p.$(sel); const bb = await el.boundingBox();
    await p.screenshot({ path: O + k + '.jpg', type: 'jpeg', quality: 84, fullPage: true, clip: { x: bb.x, y: bb.y, width: bb.width, height: Math.min(bb.height, maxH) } });
    console.log(k, Math.round(bb.width), Math.round(Math.min(bb.height, maxH)));
  }
  await b.close();
})();
