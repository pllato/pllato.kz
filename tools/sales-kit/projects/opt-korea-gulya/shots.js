// Скриншоты демо для КП (корейский интерфейс) → app/img/kp-opt-korea-gulya/*.jpg
// Запуск из корня: node tools/sales-kit/projects/opt-korea-gulya/shots.js
const fs = require('fs'), path = require('path');
const { launch, url, ROOT } = require('../../scripts/lib');
const O = path.join(ROOT, 'app/img/kp-opt-korea-gulya/'); fs.mkdirSync(O, { recursive: true });
const S = [
 ['dash', 'Директор', '', '#content', 760],
 ['calc', 'Менеджер по продажам', "CALC={c:0,g:0,lines:{0:10,1:6,8:4},q:''}", '.calc', 640],
 ['pick', 'Кладовщик', '', '.phone', 1500],
 ['docs', 'Менеджер по продажам', "SELO='З-3414'", '.doc', 700],
 ['map', 'Директор', '', '.wmap', 700],
 ['pays', 'Директор', '', '#content', 820]
];
(async () => {
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1.5 });
  await p.goto(url('app/opt-korea-gulya.html', '&lang=ko'), { waitUntil: 'networkidle' }); await p.waitForTimeout(600);
  await p.click('.role'); await p.waitForTimeout(300);
  for (const [k, r, prep, sel, maxH] of S) {
    await p.evaluate(({ k, r, prep }) => { switchRole(r); if (prep) eval(prep); cur = k; build(); document.getElementById('toast').classList.remove('show'); window.scrollTo(0, 0) }, { k, r, prep });
    await p.waitForTimeout(300);
    const el = await p.$(sel); const bb = await el.boundingBox();
    await p.screenshot({ path: O + k + '.jpg', type: 'jpeg', quality: 84, fullPage: true, clip: { x: bb.x, y: bb.y, width: bb.width, height: Math.min(bb.height, maxH) } });
    console.log('ok', k, Math.round(bb.width), Math.round(Math.min(bb.height, maxH)));
  }
  await b.close();
})();
