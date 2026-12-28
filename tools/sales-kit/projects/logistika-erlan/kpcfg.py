logo='<svg width="48" height="48" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#173845"/><path d="M18 70h20l14-40h30" fill="none" stroke="#f0a020" stroke-width="8"/><circle cx="18" cy="70" r="8" fill="#fff"/><circle cx="82" cy="30" r="8" fill="#fff"/></svg>'
build({'out':ROOT+'/app/kp-logistika-erlan.html','pages':HERE+'/kp_pages.html','logo':logo,
 'title':'Коммерческое предложение · своя CRM для сети доставки вместо Битрикс24 и amoCRM · Pllato',
 'fav':"<link rel=\"icon\" href=\"data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='%230f2530'/><path d='M18 70h20l14-40h30' fill='none' stroke='%23f0a020' stroke-width='9'/><circle cx='18' cy='70' r='8' fill='%23fff'/><circle cx='82' cy='30' r='8' fill='%23fff'/></svg>\">",
 'fonts':'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=Onest:wght@400;500;600;700;800&display=swap',
 'root':'--ink:#0f2530;--ink2:#173845;--y:#c98510;--y2:#8f5d07;--y3:#f0a020;',
 'mono':'IBM Plex Mono','body':'Onest','head':'Onest','fallback':'sans-serif',
 'colors':[('#e7f2ea','#fdf1d6'),('#cfe4d5','#f3d9a3'),('#b9cbbd','#c3d0d2'),('#93a898','#98a9ad'),('#d8dce1','#dde2e0'),('rgba(238,193,112,.2)','rgba(240,160,32,.14)'),('--green:#1f7a5a','--green:#2e7d4f')],
 'extra':'''
h1{font-weight:800;font-size:27px;text-transform:none;letter-spacing:-.015em}.cover h1{font-size:23px}h2{font-weight:700;font-size:19px}
td.r,.cvs b,.strip b,.pay b{font-variant-numeric:tabular-nums}
.cover:after{right:-30px;top:-40px;width:260px;height:260px;border-radius:0;background:transparent;border:0;border-top:3px dashed rgba(240,160,32,.35);transform:rotate(-24deg)}
.paytab tr.cur td{background:#fdf1d6}
th.r{text-align:right}
.paytab td span{display:block;font-size:8px;color:var(--muted)}
.mob4{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin:9px 0 5px}
.mob4 .shot img{height:300px;object-fit:cover;object-position:center top}
.qa td{font-size:9.2px}
@media print{h1{font-size:26px}.cover h1{font-size:22px}}
'''})
