logo='<svg width="48" height="48" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#0f2539"/><circle cx="50" cy="50" r="36" fill="none" stroke="#f2efe6" stroke-width="5"/><path d="M50 10v80M10 50h80" stroke="#f2efe6" stroke-width="2"/><path d="M50 20l8 30-8 30-8-30z" fill="#e2632f"/><path d="M50 20l8 30H42z" fill="#f2efe6"/></svg>'
build({'out':ROOT+'/app/kp-morskoy-tore.html','pages':HERE+'/kp_pages.html','logo':logo,
 'title':'Коммерческое предложение · морской учебный центр и группа компаний · для Торе Курбана · Pllato',
 'fav':"<link rel=\"icon\" href=\"data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='%230f2539'/><circle cx='50' cy='50' r='30' fill='none' stroke='%23f2efe6' stroke-width='6'/><path d='M50 26l8 24-8 24-8-24z' fill='%23e2632f'/></svg>\">",
 'fonts':'https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;500;600;700&family=PT+Serif:wght@400;700&family=JetBrains+Mono:wght@400;500;600&display=swap',
 'root':'--ink:#0f2539;--ink2:#173450;--y:#e2632f;--y2:#b84a1d;--y3:#ffb08c;',
 'mono':'JetBrains Mono','body':'Golos Text','head':'PT Serif','fallback':'serif',
 'colors':[('#e7f2ea','#fbe6db'),('#cfe4d5','#dcecf0'),('#b9cbbd','#bfb9aa'),('#93a898','#8a949c'),('#d8dce1','#dcd8cc'),('rgba(238,193,112,.2)','rgba(226,99,47,.12)'),('--green:#1f7a5a','--green:#1b6f86')],
 'extra':'''
h1{font-weight:700;font-size:28px;letter-spacing:-.005em}.cover h1{font-size:25px}h2{font-weight:700;font-size:20px}
td.r,.cvs b,.strip b,.pay b{font-variant-numeric:lining-nums tabular-nums}
.cover:after{display:none}
.paytab tr.cur td{background:#fbe6db}
th.r{text-align:right}
.paytab td span{display:block;font-size:8px;color:var(--muted)}
.card,.shot,.pay div,.strip,.quote,.said,.compare{border-radius:0}
.strip div:last-child b{color:#ffb08c}
.bonus{border:1.5px solid #e2632f;background:#fff8f3;padding:8px 11px;margin:8px 0;font-size:9.4px}.bonus b{display:block;font-size:11px;margin-bottom:2px;color:#b84a1d}
.cmp2{display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--line);margin:8px 0}.cmp2>div{padding:9px 11px;font-size:9.4px}.cmp2>div:first-child{border-right:1px solid var(--line);background:#fbe6db}.cmp2>div:last-child{background:#f5f3ec}.cmp2 b{display:block;font-size:11px;margin-bottom:3px}
@media print{h1{font-size:28px}.cover h1{font-size:25px}}
'''})
