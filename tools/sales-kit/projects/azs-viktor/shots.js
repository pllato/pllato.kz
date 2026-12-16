// Скриншоты демо для КП: node tools/sales-kit/projects/azs-viktor/shots.js <папка>
const { launch, url } = require('../../scripts/lib');
const out = process.argv[2] || 'app/img/kp-azs-viktor';
(async () => {
  const b = await launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(url('app/azs-viktor.html'), { waitUntil: 'networkidle' });
  await p.evaluate(() => { localStorage.removeItem('azsv-demo'); });
  await p.goto(url('app/azs-viktor.html'), { waitUntil: 'networkidle' });
  await p.screenshot({ path: out + '/gate.jpg', quality: 82 });
  await p.click('.role');
  const shots = [['dash'], ['pipe'], ['calc', "SELD='С-215';CQ='усс';build();cadd(9);cdAll(5)"], ['kp', "makeKP('С-215')"], ['projs'], ['svc'], ['wh'], ['dead'], ['kpi'], ['fin'], ['cold'], ['client']];
  for (const [k, a] of shots) {
    await p.evaluate(({ k, a }) => { cur = k; build(); if (a) eval(a); cur = k; build(); document.getElementById('toast').classList.remove('show'); closeM(); window.scrollTo(0, 0); }, { k, a });
    await p.waitForTimeout(250);
    await p.screenshot({ path: `${out}/${k}.jpg`, quality: 82 });
  }
  await b.close(); console.log('ok');
})();
