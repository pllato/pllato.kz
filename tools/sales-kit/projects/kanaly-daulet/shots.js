// Скриншоты демо для КП → app/img/kp-kanaly-daulet/*.jpg
// Запуск из корня: node tools/sales-kit/projects/kanaly-daulet/shots.js
const fs = require('fs'), path = require('path');
const { launch, url, ROOT } = require('../../scripts/lib');
const O = path.join(ROOT, 'app/img/kp-kanaly-daulet/'); fs.mkdirSync(O, { recursive: true });
const S = [
 ['dash', 'Владелец', '', '#content', 1250],
 ['grid', 'Менеджер каналов', '', '#content', 1000],
 ['alerts', 'Менеджер каналов', '', '#content', 1050],
 ['tg', 'Менеджер каналов', '', '#content .g2>div:first-child', 900],
 ['chans', 'Владелец', '', '#content', 900],
 ['staff', 'Владелец', '', '#content', 800],
 ['fin', 'Финансы', '', '#content', 900],
 ['collect', 'Владелец', '', '#content', 900],
 ['my', 'Сотрудник', '', '.phone', 2000],
 ['myinc', 'Сотрудник', '', '.phone', 2000],
 ['chat', 'Владелец', '', '#content', 700],
];
(async () => {
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1.5 });
  await p.goto(url('app/kanaly-daulet.html'), { waitUntil: 'networkidle' }); await p.waitForTimeout(400);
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
