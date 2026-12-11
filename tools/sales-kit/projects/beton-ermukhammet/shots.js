// Скриншоты демо для КП и слайдов → app/img/kp-beton-ermukhammet/*.jpg
// Запуск из корня: node tools/sales-kit/projects/beton-ermukhammet/shots.js
const fs = require('fs'), path = require('path');
const { launch, url, ROOT } = require('../../scripts/lib');
const O = path.join(ROOT, 'app/img/kp-beton-ermukhammet/'); fs.mkdirSync(O, { recursive: true });
const S = [
 ['dash', 'Руководство', '#content', 1150],
 ['sched', 'Диспетчер', '#content', 820],
 ['trips', 'Диспетчер', '#content', 900],
 ['batch', 'Мастер завода', '#content', 800],
 ['raw', 'Мастер завода', '#content', 620],
 ['tabel', 'Руководство', '#content', 900],
 ['docs', 'Руководство', '#content', 800],
 ['budget', 'Финансист', '#content', 1000],
 ['dds', 'Финансист', '#content', 640],
 ['pnl', 'Финансист', '#content', 760],
 ['ig', 'Финансист', '#content', 760],
 ['fm', 'Финансист', '#content', 720],
 ['onec', 'Финансист', '#content', 760],
 ['access', 'Руководство', '#content', 760],
 ['drv', 'Водитель', '.phone', 2000],
];
(async () => {
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1.5 });
  await p.goto(url('app/beton-ermukhammet.html'), { waitUntil: 'networkidle' }); await p.waitForTimeout(400);
  await p.click('.role'); await p.waitForTimeout(300);
  for (const [k, r, sel, maxH] of S) {
    await p.evaluate(({ k, r }) => { switchRole(r); cur = k; build(); document.getElementById('toast').classList.remove('show'); window.scrollTo(0, 0) }, { k, r });
    await p.waitForTimeout(300);
    const el = await p.$(sel); const bb = await el.boundingBox();
    await p.screenshot({ path: O + k + '.jpg', type: 'jpeg', quality: 82, fullPage: true, clip: { x: bb.x, y: bb.y, width: bb.width, height: Math.min(bb.height, maxH) } });
    console.log(k, Math.round(bb.width), Math.round(Math.min(bb.height, maxH)));
  }
  await b.close();
})();
