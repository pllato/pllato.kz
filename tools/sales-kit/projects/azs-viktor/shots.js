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
  const shots = [['dash'], ['pipe'], ['calc', "SELD='С-215';CQ='усс';build();cadd(9);cdAll(5)"], ['kp', "makeKP('С-215')"], ['projs'], ['svc'], ['wh'], ['dead'], ['kpi'], ['fin'], ['cold'], ['client'], ['prem'], ['repl', "RP={cl:0,obj:'АЗС №8',to:0,old:1,nw:1,part:28,q:1,why:'генератор импульсов не считает',pq:''}"], ['rep'], ['mont'], ['funds'], ['fp'], ['charts'], ['perm', "PROLE='Менеджер продаж'"], ['board'], ['load'], ['act'], ['c1'], ['calcm', null, 'Менеджер продаж']];
  for (const [k0, a, r] of shots) {
    const k = k0 === 'calcm' ? 'calc' : k0;
    await p.evaluate(({ k, a, r }) => { switchRole(r || 'Собственник'); if (k === 'calc' && r) { SELD = 'С-214'; tender('С-214'); cdMax(); } cur = k; build(); if (a) eval(a); cur = k; build(); document.getElementById('toast').classList.remove('show'); closeM(); window.scrollTo(0, 0); }, { k, a, r });
    await p.waitForTimeout(250);
    await p.screenshot({ path: `${out}/${k0}.jpg`, quality: 82 });
  }
  await b.close(); console.log('ok');
})();
