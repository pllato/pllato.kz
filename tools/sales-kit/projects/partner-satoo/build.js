// Сборка партнёрского соглашения PRT-2026-01 (SATOO SALES DEPARTMENT): DOCX + HTML (PDF — pdf.js).
// Запуск: NODE_PATH=/opt/node-tools/node_modules node tools/sales-kit/projects/partner-satoo/build.js
const fs = require('fs'), path = require('path');
const D = require('docx');
const { NUM, DATEW, PL, PA, MAIN, NDA } = require('./content');
const ROOT = path.resolve(__dirname, '../../../..');
const OUT = path.join(ROOT, 'app'), BASE = 'partner-satoo';
const TITLE = 'Партнёрское соглашение № ' + NUM + ' · Pllato × SATOO SALES DEPARTMENT';

// ---------- DOCX ----------
const FONT = 'Arial', SZ = 18, W = 10206; // 9pt, поля 1,5 см
const runs = (s, o = {}) => s.split(/(<b>.*?<\/b>)/).filter(Boolean).map(t => t.startsWith('<b>')
  ? new D.TextRun({ text: t.slice(3, -4), bold: true, font: FONT, size: o.size || SZ })
  : new D.TextRun({ text: t, bold: !!o.bold, font: FONT, size: o.size || SZ, color: o.color }));
const para = (s, o = {}) => new D.Paragraph({ children: runs(s, o), alignment: o.align || D.AlignmentType.JUSTIFIED, spacing: { after: o.after ?? 50, before: o.before || 0, line: 240 }, keepNext: o.keepNext });
const clause = (n, x) => new D.Paragraph({ children: [new D.TextRun({ text: n + '\t', bold: true, font: FONT, size: SZ }), ...runs(x)], alignment: D.AlignmentType.JUSTIFIED, tabStops: [{ type: D.TabStopType.LEFT, position: 520 }], indent: { left: 520, hanging: 520 }, spacing: { after: 40, line: 240 } });
const noB = Object.fromEntries(['top', 'bottom', 'left', 'right', 'insideHorizontal', 'insideVertical'].map(k => [k, { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' }]));
const two = (L, R) => new D.Table({ layout: D.TableLayoutType.FIXED, width: { size: W, type: D.WidthType.DXA }, columnWidths: [W / 2, W / 2], borders: noB,
  rows: [new D.TableRow({ children: [L, R].map(col => new D.TableCell({ width: { size: W / 2, type: D.WidthType.DXA }, borders: noB, margins: { right: 200 }, children: col })) })] });
const side = (lbl, lines, short) => [para(lbl, { bold: true, after: 20, align: D.AlignmentType.LEFT }), ...lines.map((x, i) => para(x, { bold: i === 0, after: 0, size: 16, align: D.AlignmentType.LEFT })), para('', { after: 160 }), para('_______________ / ' + short + ' /', { after: 0, align: D.AlignmentType.LEFT, size: 16 }), para('М.П. (при наличии)', { size: 14, color: '6B7B88', align: D.AlignmentType.LEFT })];
const sigs = (full) => two(side('Pllato', full ? PL : PL.slice(0, 1), 'Цай П. Л.'), side('Партнёр', full ? PA : PA.slice(0, 1), 'Бекбосын С. Б.'));
const kids = [];
kids.push(para('ПАРТНЁРСКОЕ СОГЛАШЕНИЕ № ' + NUM, { bold: true, size: 26, align: D.AlignmentType.CENTER, after: 20 }));
kids.push(para('о рекомендации клиентов', { size: 18, color: '4A5560', align: D.AlignmentType.CENTER, after: 80 }));
kids.push(two([para('г. Алматы', { align: D.AlignmentType.LEFT, after: 0 })], [para(DATEW, { align: D.AlignmentType.RIGHT, after: 0 })]));
kids.push(para('', { after: 40 }));
for (const b of MAIN) {
  if (b.t === 'pre') kids.push(para(b.x, { after: 60 }));
  else if (b.t === 'h') kids.push(para(b.x, { bold: true, before: 70, after: 30, align: D.AlignmentType.LEFT, keepNext: true }));
  else kids.push(clause(b.n, b.x));
}
kids.push(para('', { after: 60 }));
kids.push(sigs(true));
kids.push(new D.Paragraph({ children: [new D.PageBreak()] }));
kids.push(para('Приложение № 1 к Партнёрскому соглашению № ' + NUM + ' от ' + DATEW, { size: 16, color: '4A5560', align: D.AlignmentType.RIGHT, after: 120 }));
kids.push(para('СОГЛАШЕНИЕ О КОНФИДЕНЦИАЛЬНОСТИ (NDA)', { bold: true, size: 24, align: D.AlignmentType.CENTER, after: 120 }));
for (const b of NDA) kids.push(clause(b.n, b.x));
kids.push(para('', { after: 100 }));
kids.push(sigs(false));
const doc = new D.Document({
  creator: 'Pllato', title: TITLE,
  styles: { default: { document: { run: { font: FONT, size: SZ } } } },
  sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 850, bottom: 850, left: 850, right: 850 } } },
    footers: { default: new D.Footer({ children: [new D.Paragraph({ alignment: D.AlignmentType.RIGHT, children: [new D.TextRun({ text: 'Соглашение ' + NUM + ' · стр. ', font: FONT, size: 14, color: '6B7B88' }), new D.TextRun({ children: [D.PageNumber.CURRENT], font: FONT, size: 14, color: '6B7B88' }), new D.TextRun({ text: ' из ', font: FONT, size: 14, color: '6B7B88' }), new D.TextRun({ children: [D.PageNumber.TOTAL_PAGES], font: FONT, size: 14, color: '6B7B88' })] })] }) },
    children: kids }]
});
D.Packer.toBuffer(doc).then(buf => { fs.writeFileSync(path.join(OUT, BASE + '.docx'), buf); console.log('docx ok', buf.length); });

// ---------- HTML ----------
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/&lt;b&gt;/g, '<b>').replace(/&lt;\/b&gt;/g, '</b>');
const sideH = (lbl, lines, short) => `<div><div class="sl">${lbl}</div>${lines.map((x, i) => `<div class="${i ? '' : 'nm'}">${esc(x)}</div>`).join('')}<div class="ln">_______________ / ${esc(short)} /</div><div class="mp">М.П. (при наличии)</div></div>`;
const sigH = full => `<div class="req">${sideH('Pllato', full ? PL : PL.slice(0, 1), 'Цай П. Л.')}${sideH('Партнёр', full ? PA : PA.slice(0, 1), 'Бекбосын С. Б.')}</div>`;
const h = [];
h.push(`<section class="pg"><h1>ПАРТНЁРСКОЕ СОГЛАШЕНИЕ № ${NUM}</h1><div class="sub">о рекомендации клиентов</div><div class="place"><span>г. Алматы</span><span>${DATEW}</span></div>`);
for (const b of MAIN) {
  if (b.t === 'pre') h.push(`<p>${esc(b.x)}</p>`);
  else if (b.t === 'h') h.push(`<h2>${b.x}</h2>`);
  else h.push(`<div class="cl"><span class="n">${b.n}</span><span>${esc(b.x)}</span></div>`);
}
h.push(sigH(true) + '</section>');
h.push(`<section class="pg"><div class="ak">Приложение № 1 к Партнёрскому соглашению № ${NUM} от ${DATEW}</div><h1>СОГЛАШЕНИЕ О КОНФИДЕНЦИАЛЬНОСТИ (NDA)</h1><div class="sub">&nbsp;</div>`);
for (const b of NDA) h.push(`<div class="cl"><span class="n">${b.n}</span><span>${esc(b.x)}</span></div>`);
h.push(`<div style="height:10mm"></div>${sigH(false)}</section>`);
const css = `@page{size:A4;margin:12mm 14mm 13mm}*{box-sizing:border-box}body{font:8.7pt/1.32 Arial,'Liberation Sans',sans-serif;color:#1b2229;margin:0}
.pg{break-after:page}.pg:last-child{break-after:auto}
h1{font-size:12.5pt;text-align:center;margin:0}.sub{text-align:center;color:#4a5560;margin:1px 0 6px}
.place{display:flex;justify-content:space-between;margin-bottom:6px}h2{font-size:9.2pt;margin:6px 0 2px;break-after:avoid}
p{margin:0 0 4px;text-align:justify}.cl{display:grid;grid-template-columns:8.5mm 1fr;margin:0 0 2.5px;text-align:justify}.cl .n{font-weight:700}
.req{display:grid;grid-template-columns:1fr 1fr;gap:16px;font-size:8.2pt;margin-top:8px;break-inside:avoid}.req .nm{font-weight:700}.sl{font-weight:700;font-size:9pt;margin-bottom:2px}.ln{margin-top:11px}.mp{color:#6b7b88;font-size:7.4pt}
.ak{text-align:right;color:#4a5560;font-size:8pt;margin-bottom:10px}`;
fs.writeFileSync(path.join(OUT, BASE + '.html'), `<!doctype html><html lang="ru"><head><script src="/app/gate.js"></script><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${TITLE}</title><style>${css}@media screen{body{max-width:180mm;margin:20px auto;padding:0 12px;background:#fff}.pg{border-bottom:1px dashed #cfd5da;padding-bottom:16px;margin-bottom:16px}}</style></head><body>${h.join('\n')}</body></html>`);
console.log('html ok');
