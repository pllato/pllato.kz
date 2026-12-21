const path=require('path');const {launch,url,ROOT}=require('../../scripts/lib');
(async()=>{const b=await launch();const p=await b.newPage();await p.goto(url('app/partner-satoo.html'),{waitUntil:'networkidle'});await p.waitForTimeout(500);
await p.pdf({path:path.join(ROOT,'app/partner-satoo.pdf'),format:'A4',printBackground:true,displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:'<div style="font:7px Arial;color:#6b7b88;width:100%;padding:0 14mm;display:flex;justify-content:space-between"><span>Партнёрское соглашение PRT-2026-01 · Pllato × SATOO SALES DEPARTMENT</span><span>стр. <span class="pageNumber"></span> из <span class="totalPages"></span></span></div>',margin:{top:'12mm',bottom:'13mm',left:'14mm',right:'14mm'}});
await b.close();console.log('pdf ok')})();
