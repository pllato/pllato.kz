// Слайды 16:9 → app/prez-beton-ermukhammet.pdf. Запуск из корня: node tools/sales-kit/projects/beton-ermukhammet/prez-pdf.js
const path = require('path');
const { launch, url, ROOT } = require('../../scripts/lib');
(async () => {
  const b = await launch(); const p = await b.newPage();
  await p.goto(url('app/prez-beton-ermukhammet.html'), { waitUntil: 'networkidle' }); await p.waitForTimeout(900);
  await p.pdf({ path: path.join(ROOT, 'app/prez-beton-ermukhammet.pdf'), width: '297mm', height: '167mm', printBackground: true, preferCSSPageSize: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  console.log('ok'); await b.close();
})();
