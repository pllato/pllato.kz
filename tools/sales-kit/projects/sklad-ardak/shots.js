// Скриншоты демо для КП → app/img/kp-sklad-ardak/*.jpg
// Запуск из корня: node tools/sales-kit/projects/sklad-ardak/shots.js
const fs = require('fs'), path = require('path');
const { launch, url, ROOT } = require('../../scripts/lib');
const O = path.join(ROOT, 'app/img/kp-sklad-ardak/'); fs.mkdirSync(O, { recursive: true });
const S = [
 ['dash', 'Собственник', '', '#content', 1000],
 ['map', 'Собственник', '', '#content', 1300],
 ['tin', 'Заскладом', "tinScan();TIN.step=2", '.phwrap', 900],
 ['tpick', 'Заскладом', "pickWrong('old')", '.phwrap', 900],
 ['reqs', 'Менеджер склада', '', '.kan', 520],
 ['rules', 'Собственник', '', '#content', 900],
 ['cab', 'Клиент', '', '#content', 1100],
 ['bill', 'Бухгалтер', '', '#content', 1000]
];
(async () => {
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1.5 });
  await p.goto(url('app/sklad-ardak.html'), { waitUntil: 'networkidle' }); await p.waitForTimeout(400);
  await p.click('.role'); await p.waitForTimeout(300);
  for (const [k, r, prep, sel, maxH] of S) {
    await p.evaluate(({ k, r, prep }) => { switchRole(r); cur = k; build(); if (prep) { eval(prep); build(); } document.getElementById('toast').classList.remove('show'); window.scrollTo(0, 0) }, { k, r, prep });
    await p.waitForTimeout(300);
    const el = await p.$(sel); const bb = await el.boundingBox();
    await p.screenshot({ path: O + k + '.jpg', type: 'jpeg', quality: 82, fullPage: true, clip: { x: bb.x, y: bb.y, width: bb.width, height: Math.min(bb.height, maxH) } });
    console.log('ok', k, Math.round(bb.width), Math.round(Math.min(bb.height, maxH)));
  }
  await b.close();
})();
