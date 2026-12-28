logo='<svg width="48" height="48" viewBox="0 0 100 100" aria-hidden="true"><rect x="22" y="10" width="56" height="80" rx="6" fill="#e9edf0" stroke="#121b22" stroke-width="3"/><rect x="22" y="10" width="56" height="18" rx="6" fill="#c9d1d7"/><rect x="31" y="16" width="14" height="6" fill="#121b22"/><circle cx="50" cy="58" r="20" fill="#121b22"/><circle cx="50" cy="58" r="14" fill="none" stroke="#d23a2a" stroke-width="6"/></svg>'
build({'out':ROOT+'/app/kp-tehnika-megadom.html','pages':HERE+'/kp_pages.html','logo':logo,
 'title':'Коммерческое предложение · магазин бытовой техники · для Алмата Ганиева, «Мегадом» · Pllato',
 'fav':"<link rel=\"icon\" href=\"data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='8' fill='%23121b22'/><rect x='24' y='18' width='52' height='66' rx='5' fill='none' stroke='%23e9edf0' stroke-width='6'/><circle cx='50' cy='56' r='15' fill='none' stroke='%23d23a2a' stroke-width='7'/></svg>\">",
 'fonts':'https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700&family=Rubik:wght@500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap',
 'root':'--ink:#121b22;--ink2:#1e2b35;--y:#d23a2a;--y2:#a92a1d;--y3:#ff9a8c;',
 'mono':'JetBrains Mono','body':'Onest','head':'Rubik','fallback':'sans-serif',
 'colors':[('#e7f2ea','#fbe5e1'),('#cfe4d5','#e2edf6'),('#b9cbbd','#b9c3cb'),('#93a898','#8c99a3'),('#d8dce1','#d6dce1'),('rgba(238,193,112,.2)','rgba(210,58,42,.12)'),('--green:#1f7a5a','--green:#24689f')],
 'extra':'''
h1{font-weight:600;font-size:28px;letter-spacing:-.01em}.cover h1{font-size:25px}h2{font-weight:600;font-size:20px}
td.r,.cvs b,.strip b,.pay b{font-variant-numeric:lining-nums tabular-nums}
.cover:after{display:none}
.paytab tr.cur td{background:#fbe5e1}
th.r{text-align:right}
.paytab td span{display:block;font-size:8px;color:var(--muted)}
.card,.shot,.pay div,.strip,.quote,.said,.compare{border-radius:3px}
.strip div:last-child b{color:#ff9a8c}
.cmp2{display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--line);margin:8px 0}.cmp2>div{padding:9px 11px;font-size:9.4px}.cmp2>div:first-child{border-right:1px solid var(--line);background:#f5f7f8}.cmp2>div:last-child{background:#e2edf6}.cmp2 b{display:block;font-size:11px;margin-bottom:3px}
@media print{h1{font-size:28px}.cover h1{font-size:25px}}
'''})
