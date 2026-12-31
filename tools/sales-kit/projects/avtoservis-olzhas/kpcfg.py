logo='<svg width="48" height="48" viewBox="0 0 100 100" aria-hidden="true"><rect x="4" y="4" width="92" height="92" fill="#f2b705"/><path d="M57 14L28 56h19l-6 30 31-44H53z" fill="#17191c"/><circle cx="80" cy="80" r="6" fill="#17191c"/><circle cx="20" cy="20" r="6" fill="#17191c"/></svg>'
build({'out':ROOT+'/app/kp-avtoservis-olzhas.html','pages':HERE+'/kp_pages.html','logo':logo,
 'title':'Коммерческое предложение · автосервис, автоэлектрика и диагностика · для Олжаса · Pllato',
 'fav':"<link rel=\"icon\" href=\"data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='14' fill='%2317191c'/><path d='M56 12L26 56h20l-6 32 32-46H52z' fill='%23f2b705'/></svg>\">",
 'fonts':'https://fonts.googleapis.com/css2?family=Russo+One&family=Source+Sans+3:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap',
 'root':'--ink:#17191c;--ink2:#23272b;--y:#f2b705;--y2:#c99400;--y3:#ffd34d;',
 'mono':'JetBrains Mono','body':'Source Sans 3','head':'Russo One','fallback':'sans-serif',
 'colors':[('#e7f2ea','#fdf2c9'),('#cfe4d5','#f4e3a6'),('#b9cbbd','#c3c8c2'),('#93a898','#c99400'),('#d8dce1','#d8dcd6'),('rgba(238,193,112,.2)','rgba(242,183,5,.14)')],
 'extra':'''
h1{font-weight:400;font-size:28px;letter-spacing:.005em}.cover h1{font-size:26px}h2{font-weight:400;font-size:20px}h3{font-weight:400}
td.r,.cvs b,.strip b,.pay b{font-variant-numeric:lining-nums tabular-nums}
.cover:after{display:none}
.paytab tr.cur td{background:#fdf2c9}
th.r{text-align:right}
.paytab td span{display:block;font-size:8px;color:var(--muted)}
.card,.shot,.pay div,.strip,.quote,.said,.compare{border-radius:0}
.strip div:last-child b{color:#f2b705}
.cmp2{display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--line);margin:4px 0}.cmp2>div{padding:8px 10px;font-size:9.2px}.cmp2>div:first-child{border-right:1px solid var(--line);background:#f6f7f4}.cmp2>div:last-child{background:#fdf2c9}.cmp2 b{display:block;font-size:10.5px;margin-bottom:3px}
.chk i{font-style:normal}
@media print{h1{font-size:28px}.cover h1{font-size:26px}}
'''})
