// Скриншоты демо «Ақ Жағалау» для КП: node tools/sales-kit/projects/morskoy-tore/shots.js
const { launch, url, demoPath } = require('../../scripts/lib');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../../../../app/img/kp-morskoy-tore'); fs.mkdirSync(OUT, { recursive: true });
const W = [['dash','Учредитель','ru'],['leads','Администратор УЦ','ru'],['students','Администратор УЦ','ru'],['contracts','Администратор УЦ','ru'],['pay','Бухгалтер','ru'],['lms','Слушатель','ru'],['lmstest','Слушатель','en'],['lmscert','Слушатель','ru'],['builder','Инструктор','ru'],['certs','Администратор УЦ','ru'],['renew','Администратор УЦ','ru'],['practice','Инструктор','ru'],['repair','Менеджер судоремонта','ru'],['fleet','Менеджер судоремонта','ru'],['qms','Директор учебного центра','ru'],['kpi','Учредитель','ru'],['proc','Директор учебного центра','ru']];
(async () => {
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });
  await p.goto(url(demoPath('morskoy-tore')), { waitUntil: 'networkidle' });
  await p.evaluate(() => { localStorage.clear(); D = seed(); CO = 'all'; });
  await p.click('.role'); await p.waitForTimeout(300);
  for (const [s, r, l] of W) {
    const k = s.startsWith('lms') ? 'lms' : s;
    const y = await p.evaluate(({ k, r, l, s }) => { D = seed(); setLang(l); role = r; setMe(); cur = k;
      if (s === 'lmstest') { D.lms.done = ['m1','m2','m3','m4','m5']; D.lms.mod = 'm6'; D.lms.ans = {0:0,1:1,2:0}; }
      if (s === 'lmscert') { D.lms.done = ['m1','m2','m3','m4','m5']; lmsAuto(); lmsSubmit(); D.lms.mod = 'm6'; }
      build(); window.scrollTo(0, 0); document.getElementById('toast').classList.remove('show'); return s === 'dash' ? 0 : Math.max(0, document.getElementById('content').getBoundingClientRect().top - 4); }, { k, r, l, s });
    await p.waitForTimeout(250);
    await p.screenshot({ path: `${OUT}/${s}.jpg`, type: 'jpeg', quality: 80, clip: { x: 216, y, width: 1224, height: 840 } });
  }
  // модалка подписания
  await p.evaluate(() => { D = seed(); setLang('ru'); role = 'Администратор УЦ'; setMe(); cur = 'contracts'; build(); card('sign', 'Д-26-412'); });
  await p.waitForTimeout(250); await p.screenshot({ path: `${OUT}/sign.jpg`, type: 'jpeg', quality: 80, clip: { x: 380, y: 30, width: 680, height: 620 } });
  await p.evaluate(() => { closeM(); card('qr', D.certs[0].no); });
  await p.waitForTimeout(250); await p.screenshot({ path: `${OUT}/qr.jpg`, type: 'jpeg', quality: 80, clip: { x: 380, y: 30, width: 680, height: 470 } });
  const m = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await m.goto(url(demoPath('morskoy-tore')), { waitUntil: 'networkidle' });
  await m.evaluate(() => { localStorage.clear(); D = seed(); setLang('en'); });
  for (const [s, r] of [['lms', 'Слушатель'], ['dash', 'Учредитель']]) {
    await m.evaluate(({ s, r }) => { if (s === 'dash') setLang('ru'); enter(r); role = r; setMe(); cur = s; build(); window.scrollTo(0, s === 'lms' ? 330 : 0); document.getElementById('toast').classList.remove('show'); }, { s, r });
    await m.waitForTimeout(250); await m.screenshot({ path: `${OUT}/m-${s}.jpg`, type: 'jpeg', quality: 80 });
  }
  await b.close(); console.log('shots ok');
})();
