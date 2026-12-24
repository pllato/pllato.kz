// Скриншоты демо для КП: node tools/sales-kit/projects/fruit-agro-aidos/shots.js
const { launch, url, demoPath } = require('../../scripts/lib');
const path = require('path'); const OUT = path.join(__dirname, '../../../../app/img/kp-fruit-agro-aidos');
const W = [['dash','Руководитель'],['client','Руководитель'],['pedit','Руководитель'],['neword','Менеджер продаж'],['order','Руководитель'],['conv','Руководитель'],['pick','Заведующий складом'],['whmap','Заведующий складом'],['trips','Логист'],['rmap','Логист'],['shop','Клиент · кабинет'],['shcat','Клиент · кабинет'],['shprod','Клиент · кабинет'],['shcart','Клиент · кабинет'],['cab','Клиент · кабинет'],['pos','Кассир'],['papp','Ответственный за цены'],['onec','Бухгалтер']];
(async () => {
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });
  await p.goto(url(demoPath('fruit-agro-aidos')), { waitUntil: 'networkidle' });
  await p.evaluate(() => { localStorage.clear(); D = seed(); });
  await p.click('.role'); await p.waitForTimeout(300);
  for (const [s, r] of W) {
    await p.evaluate(({ s, r }) => { role = r; setMe(); cur = s; if (s === 'neword') { D.newo = { cl: 'K2', br: 0, items: [['П-21', 6], ['П-18', 10], ['П-36', 5], ['П-44', 8], ['П-45', 4]], slot: '07:00–09:00', date: '2026-12-26', cm: '' }; NC = 'Зелень' } if (s === 'cab') SH().tab = 'ord'; build(); window.scrollTo(0, 0); document.getElementById('toast').classList.remove('show'); }, { s, r });
    await p.waitForTimeout(250);
    await p.screenshot({ path: `${OUT}/${s}.jpg`, type: 'jpeg', quality: 80 });
  }
  for (const s of ['pickm', 'drv']) {
    await p.evaluate(k => { role = k === 'pickm' ? 'Складской сотрудник' : 'Водитель'; setMe(); cur = k; build(); }, s); await p.waitForTimeout(200);
    const el = await p.$('.phone'); await el.screenshot({ path: `${OUT}/${s}.jpg`, type: 'jpeg', quality: 82 });
  }
  const m = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
  await m.goto(url(demoPath('fruit-agro-aidos')) + '&s=shop', { waitUntil: 'networkidle' });
  await m.evaluate(() => { role = 'Клиент · кабинет'; setMe(); cur = 'shop'; build(); const s = document.querySelector('.shop'); window.scrollTo(0, s.getBoundingClientRect().top + scrollY - 8); document.getElementById('toast').classList.remove('show'); });
  await m.waitForTimeout(200); await m.screenshot({ path: `${OUT}/m-shop.jpg`, type: 'jpeg', quality: 80 });
  await m.evaluate(() => { cur = 'shprod'; build(); const s = document.querySelector('.prod'); window.scrollTo(0, s.getBoundingClientRect().top + scrollY - 8); });
  await m.waitForTimeout(200); await m.screenshot({ path: `${OUT}/m-shprod.jpg`, type: 'jpeg', quality: 80 });
  await b.close(); console.log('shots ok');
})();
