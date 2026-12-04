// Скриншоты демо для КП → app/img/kp-avtobus-nariman/*.jpg
// Запуск из корня: node tools/sales-kit/projects/avtobus-nariman/shots.js
const fs = require('fs'), path = require('path');
const { launch, url, ROOT } = require('../../scripts/lib');
const O = path.join(ROOT, 'app/img/kp-avtobus-nariman/'); fs.mkdirSync(O, { recursive: true });
const S = [
 ['dash', 'Владелец', '', '#content', 1500],
 ['map', 'Владелец', '', '.wmap', 900],
 ['item', 'Владелец', '', '#content', 900],
 ['deal', 'Менеджер по продажам', 'SELR=3', '#content', 1100],
 ['shop', 'Клиент · юрлицо', 'shopAdd(18);shopAdd(19);shopAdd(0)', '#content', 1000],
 ['scan', 'Кладовщик', 'SCN.step=2;SCN.half=1;SCN.log=[["Колодки тормозные задние","→ B-02-3-04 · 12 к-т",0],["Колодки тормозные передние","→ B-02-3-05 · 10 к-т",0]]', '.phone', 2000],
 ['pick', 'Кладовщик', 'PICK={req:3,done:[1],err:1,shipped:0}', '.phone', 2000],
 ['income', 'Владелец', 'INC.acc=1', '#content', 900],
 ['labels', 'Владелец', '', '.g2', 700],
 ['order', 'Владелец', '', '#content', 1000],
 ['c1', 'Менеджер по продажам', '', '#content', 900],
 ['stale', 'Владелец', '', '#content', 900],
 ['reorder', 'Владелец', '', '#content', 900],
];
(async () => {
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1.5 });
  await p.goto(url('app/avtobus-nariman.html'), { waitUntil: 'networkidle' }); await p.waitForTimeout(400);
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
