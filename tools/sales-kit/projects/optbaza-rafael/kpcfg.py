logo='<svg width="48" height="48" viewBox="0 0 100 100" aria-hidden="true"><path d="M14 38l36-18 36 18v44H14z" fill="#d9c39a"/><path d="M14 38l36 18 36-18M50 56v26" stroke="#1f2a2e" stroke-width="5" fill="none"/><path d="M30 46l36-18" stroke="#a98950" stroke-width="4"/><circle cx="76" cy="24" r="13" fill="#e5702a"/><path d="M76 11c3 4 3 8 0 13" stroke="#4f7f3a" stroke-width="4" fill="none" stroke-linecap="round"/></svg>'
build({'out':ROOT+'/app/kp-optbaza-rafael.html','pages':HERE+'/kp_pages.html','logo':logo,
 'title':'Коммерческое предложение · оптовая база продуктов и соки · для Рафаэля Нарзиева · Pllato',
 'fav':"<link rel=\"icon\" href=\"data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='10' fill='%231f2a2e'/><path d='M22 40l28-14 28 14v34H22z' fill='%23d9c39a'/><circle cx='72' cy='28' r='11' fill='%23e5702a'/></svg>\">",
 'fonts':'https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;500;600;700&family=Oswald:wght@500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap',
 'root':'--ink:#1f2a2e;--ink2:#2c3a3f;--y:#e5702a;--y2:#b9541a;--y3:#f2a46e;',
 'mono':'JetBrains Mono','body':'Golos Text','head':'Oswald','fallback':'sans-serif',
 'colors':[('#e7f2ea','#fbe3d1'),('#cfe4d5','#efe4cd'),('#b9cbbd','#cbbfa5'),('#93a898','#a98950'),('#d8dce1','#ddd5c2'),('rgba(238,193,112,.2)','rgba(229,112,42,.12)'),('--green:#1f7a5a','--green:#4f7f3a')],
 'extra':'''
h1{font-weight:600;font-size:30px;letter-spacing:.005em}.cover h1{font-size:27px}h2{font-weight:600;font-size:21px}
td.r,.cvs b,.strip b,.pay b{font-variant-numeric:lining-nums tabular-nums}
.cover:after{display:none}
.paytab tr.cur td{background:#fbe3d1}
th.r{text-align:right}
.paytab td span{display:block;font-size:8px;color:var(--muted)}
.card,.shot,.pay div,.strip,.quote,.said,.compare{border-radius:2px}
.said{border-left-color:#e5702a;background:#fbe3d1}
.strip div:last-child b{color:#f2a46e}
.cmp2{display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--line);margin:8px 0}.cmp2>div{padding:9px 11px;font-size:9.4px}.cmp2>div:first-child{border-right:1px solid var(--line);background:#faf6ec}.cmp2>div:last-child{background:#e3eedb}.cmp2 b{display:block;font-size:11px;margin-bottom:3px}
@media print{h1{font-size:30px}.cover h1{font-size:27px}}
'''})
