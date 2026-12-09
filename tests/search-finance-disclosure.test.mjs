import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../app.html',import.meta.url),'utf8');
const extract=name=>{
 const start=source.indexOf('function '+name+'(');
 return source.slice(start,source.indexOf('\n}',start)+2);
};
function element(dataset={}){
 const classes=new Set();
 return {style:{},dataset,classList:{toggle(name,on){on?classes.add(name):classes.delete(name);},contains:name=>classes.has(name)},setAttribute(){},querySelector:()=>null};
}
test('search leaves finance visibility under the disclosure control',()=>{
 const chart=element(),strip=element(),button=element();
 chart.querySelector=()=>button;
 const match=element({searchIndex:'договор акмарал',appId:'project'});
 const other=element({searchIndex:'другое',appId:'favorite'});
 const forbidden=element({searchIndex:'договор акмарал',appId:'private'});
 const elements={financeCharts:chart,moneySum:element(),leadAnalyticsSlot:element()};
 const c=vm.createContext({
  SEARCH_TERM:'',PROJECT_SEARCH_TAB:'all',ACTIVE_TAB:'fav',PROJECT_SEARCH_RESULTS:[],
  FINANCE_DISCLOSURE_OPEN:false,adminScaleController:null,FAVS:new Set(['favorite']),DEVELOPMENT:new Set(),
  document:{getElementById:id=>elements[id],querySelectorAll:q=>q==='.money-strip'?[strip]:[match,other,forbidden]},
  sortProjectCards(){},cardAllowed:card=>card!==forbidden,cardMatchesProjectDates:()=>true,
  syncProjectDateFilterControls(){},updateSectionVisibility(){},updateTabCounts(){},renderSalesQuickLink(){},renderProjectSearchResults(){},
 });
 vm.runInContext(['applyProjectFilters','projectInTab','filterProjects','normalizeProjectSearch','financeChartsAreOpen','applyFinanceChartsFold','toggleFinanceCharts'].map(extract).join('\n'),c);
 c.applyFinanceChartsFold();
 c.filterProjects('Акмарал');
 assert.equal(chart.classList.contains('folded'),true);
 assert.equal(strip.classList.contains('finance-folded'),true);
 assert.equal(match.style.display,'');
 assert.equal(forbidden.style.display,'none');
 assert.deepEqual([...c.PROJECT_SEARCH_RESULTS],[match]);
 c.toggleFinanceCharts();
 assert.equal(chart.classList.contains('folded'),false);
 assert.equal(strip.classList.contains('finance-folded'),false);
 assert.equal(button.textContent,'Статистики · Свернуть');
 c.filterProjects('договор');
 assert.equal(chart.classList.contains('folded'),false);
 c.PROJECT_SEARCH_TAB='fav';
 c.applyProjectFilters();
 assert.equal(match.style.display,'none');
 c.filterProjects('');
 assert.equal(chart.classList.contains('folded'),false);
 assert.equal(elements.moneySum.classList.contains('finance-folded'),false);
 assert.equal(elements.leadAnalyticsSlot.classList.contains('finance-folded'),false);
 assert.equal(other.style.display,'');
 assert.equal(match.style.display,'none');
 assert.equal(c.ACTIVE_TAB,'fav');
 assert.equal(c.normalizeProjectSearch(' Серік — СЧЁТ '),'серік счет');
 assert.doesNotMatch(source,/search-active|search-hidden/);
});
