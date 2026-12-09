// Скриншоты демо для КП → app/img/kp-santeh-ansar/*.jpg
// Запуск из корня: node tools/sales-kit/projects/santeh-ansar/shots.js
const fs = require('fs'), path = require('path');
const { launch, url, ROOT } = require('../../scripts/lib');
const O = path.join(ROOT, 'app/img/kp-santeh-ansar/'); fs.mkdirSync(O, { recursive: true });
const S = [
 ['dash', 'Руководство', '', '#content', 1050],
 ['kanban', 'Менеджер магазина', '', '.kan', 600],
 ['mnew', 'Начальник участка', "NEWQ.g='Автополив';NEWQ.lines={19:600,22:40,21:24}", '.phone', 1500],
 ['mmy', 'Начальник участка', "MYSEL='З-1284';ACC={0:{ok:true},1:{ok:true},2:{ok:false,why:'Не тот размер'},3:{ok:true},4:{ok:true}}", '.phone', 1500],
 ['card', 'Руководство', "SELR='З-1282'", '#content', 700],
 ['pick', 'Кладовщик', '', '.phone', 1500],
 ['map', 'Руководство', '', '.wmap', 700],
 ['tools', 'Руководство', '', '#content', 900],
 ['kpi', 'Руководство', '', '#content', 900]
];
(async () => {
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1.5 });
  await p.goto(url('app/santeh-ansar.html'), { waitUntil: 'networkidle' }); await p.waitForTimeout(400);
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
