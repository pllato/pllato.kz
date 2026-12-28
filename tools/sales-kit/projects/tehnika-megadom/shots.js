// Скриншоты демо «Жайлы Үй» для КП: node tools/sales-kit/projects/tehnika-megadom/shots.js
const { launch, url, demoPath } = require('../../scripts/lib');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../../../../app/img/kp-tehnika-megadom'); fs.mkdirSync(OUT, { recursive: true });
const W = [['dash','Собственник','ru'],['dashkk','Собственник','kk'],['leads','Менеджер','ru'],['catalog','Менеджер','ru'],['serial','Кладовщик','ru'],['pos','Кассир','ru'],['dlv','Менеджер','ru'],['bonus','Маркетолог','ru'],['kaspi','Маркетолог','ru'],['shop','Маркетолог','ru'],['an','Собственник','ru'],['turn','Собственник','ru'],['subs','Собственник','ru'],['credit','Менеджер','ru']];
(async () => {
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });
  await p.goto(url(demoPath('tehnika-megadom')), { waitUntil: 'networkidle' });
  await p.evaluate(() => { localStorage.clear(); D = seed(); });
  await p.click('.role'); await p.waitForTimeout(300);
  for (const [s, r, l] of W) {
    const k = s === 'dashkk' ? 'dash' : s;
    const y = await p.evaluate(({ k, r, l, s }) => { setLang(l); role = r; setMe(); cur = k; if (k === 'pos') D.pos = { items: [{ s: 'W01', pr: priceNow(P('W01')) }, { s: 'A01', pr: priceNow(P('A01')) }], cl: 'C01', pay: 'Рассрочка Kaspi 0-0-12', bon: 0 }; if (k === 'shop') D.shopc = { T01: 1, W01: 1 }; build(); window.scrollTo(0, 0); document.getElementById('toast').classList.remove('show'); return s === 'dash' || s === 'dashkk' ? 0 : document.getElementById('content').getBoundingClientRect().top; }, { k, r, l, s });
    await p.waitForTimeout(250);
    await p.screenshot({ path: `${OUT}/${s}.jpg`, type: 'jpeg', quality: 80, clip: { x: 0, y, width: 1440, height: 860 } });
  }
  await p.evaluate(() => { setLang('ru'); D = seed(); });
  const m = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await m.goto(url(demoPath('tehnika-megadom')), { waitUntil: 'networkidle' });
  await m.evaluate(() => { localStorage.clear(); D = seed(); setLang('ru'); });
  for (const [s, r] of [['mnt', 'Монтажник'], ['leads', 'Менеджер'], ['dash', 'Собственник']]) {
    await m.evaluate(({ s, r }) => { enter(r); role = r; setMe(); cur = s; build(); window.scrollTo(0, 0); document.getElementById('toast').classList.remove('show'); }, { s, r });
    await m.waitForTimeout(250); await m.screenshot({ path: `${OUT}/m-${s}.jpg`, type: 'jpeg', quality: 80 });
  }
  await b.close(); console.log('shots ok');
})();
