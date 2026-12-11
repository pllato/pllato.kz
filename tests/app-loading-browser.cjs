const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');

const html=fs.readFileSync('app.html','utf8');
const css=[...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(match=>match[1]).join('\n');
const appCode=html.slice(html.indexOf('function calTimeLabel('),html.indexOf('function calTipBox('));
const tasksCode=fs.readFileSync('app/day-tasks.js','utf8').replace('export function','function');

async function run(){
  const browser=await chromium.launch({headless:true,channel:'chrome'});
  try{
    for(const width of [1440,800,390,320]){
      const mobile=width<=390;
    const page=await browser.newPage({viewport:{width,height:740},timezoneId:'Asia/Almaty',hasTouch:mobile,isMobile:mobile});
      try{
        await page.clock.setFixedTime(new Date('2026-12-11T17:35:00+05:00'));
        await page.setContent(`<meta name="viewport" content="width=device-width, initial-scale=1">
          <style>${css}</style><section class="cal-days"><div id="calWidget" class="cal-widget"></div><div id="calTomorrowWidget" class="cal-widget"></div></section>
          <div id="after" style="height:800px">Проекты</div>`);
        await page.addScriptTag({content:`
          let CAL_EVENTS=null;
          let FINANCE_WEEK_TASKS=[];
          let CAL_ERROR=false,FINANCE_WEEK_TASKS_ERROR=false,FINANCE_WEEK_TASKS_LOADED=true;
          const calCanSee=()=>true,escapeHtml=value=>String(value),calBindTips=()=>{},calZoomUrl=url=>url||'';
          const calDayKey=date=>date.toLocaleDateString('sv-SE');
          const financeDemoTaskText=task=>task.title;
          window.openFinanceWeekTaskEditor=(kind,start,end,id)=>{window.openedTask=id;};
          ${tasksCode}
          ${appCode}
          bindCalendarAgenda();renderTodayCalendar();`});
        const today=page.locator('#calWidget');
        const tomorrow=page.locator('#calTomorrowWidget');
        assert.equal(await today.getByText('Загружаю встречи…').count(),1);
        const emptyHeight=(await tomorrow.boundingBox()).height;
        await page.evaluate(()=>{
          const event=(hour,minute,endHour,endMinute,title)=>({
            at:+new Date(2026,11,11,hour,minute),end:+new Date(2026,11,11,endHour,endMinute),title,href:'#deal',zoomUrl:'https://zoom.us/j/123',
          });
          CAL_EVENTS=[
            event(10,0,11,0,'Утренняя встреча'),
            event(17,0,17,45,'Идёт сейчас '+('длинное название встречи с клиентом '.repeat(9))),
            event(18,0,19,0,'Ближайшая встреча с очень длинным названием проекта, которое должно читаться на телефоне целиком'),
            event(19,0,19,30,'Встреча в 19:00'),
            event(20,0,20,30,'Встреча в 20:00'),
            event(21,0,21,30,'Последняя встреча'),
          ];
          FINANCE_WEEK_TASKS=[
            {id:'overdue',title:'Просроченное дело',dueTime:'11:44',dueDate:'2026-12-11',kind:'orders'},
            {id:'next',title:'Созвон с клиентом',dueTime:'18:00',dueDate:'2026-12-11',kind:'orders'},
            {id:'done',title:'Обработанный заказ',dueTime:'18:35',dueDate:'2026-12-11',kind:'orders',done:true},
          ];
          renderTodayCalendar();
        });
        assert.equal(await today.locator('.cw-chip.now').innerText().then(value=>value.includes('Идёт сейчас')),true);
        assert.equal(await today.locator('.cw-meetings .cw-chip.next').innerText().then(value=>value.includes('18:00')),true);
        assert.equal(await today.getByText('Утренняя встреча').isVisible(),false);
        assert.equal(await today.getByText('Последняя встреча').isVisible(),false);
        assert.equal(await today.getByText('Созвон с клиентом').isVisible(),true);
        assert.equal(await today.getByText('Обработанный заказ').isVisible(),false);
        assert.ok((await tomorrow.boundingBox()).height<=emptyHeight+20,'Empty day stays compact');

        const running=today.locator('.cw-entry:has(.cw-chip.now)');
        const join=running.getByRole('link',{name:/Войти во встречу/});
        assert.ok((await running.boundingBox()).height<=64,'A long title fits in a compact meeting row');
        assert.ok((await join.boundingBox()).height<=(await running.boundingBox()).height);
        assert.equal(await join.getAttribute('href'),'https://zoom.us/j/123');
        if(mobile) assert.ok((await join.boundingBox()).height>=44,'Touch target is at least 44px tall');

        const control=today.getByText('Прошедшие встречи · 1');
        await (mobile?control.tap():control.click());
        assert.equal(await today.getByText('Утренняя встреча').isVisible(),true);
        await today.getByText('Остальные встречи · 1').click();
        assert.equal(await today.getByText('Последняя встреча').isVisible(),true);
        await page.evaluate(()=>{CAL_EVENTS[5].title='Обновлённая поздняя встреча';renderTodayCalendar();});
        assert.equal(await today.getByText('Обновлённая поздняя встреча').isVisible(),true);
        assert.equal(await today.getByText('Утренняя встреча').isVisible(),true);
        await today.getByText('Просроченные дела · 1').click();
        await today.getByText('Просроченное дело').click();
        assert.equal(await page.evaluate(()=>window.openedTask),'overdue');
        await today.getByText('Просроченные дела · 1').click();
        await page.evaluate(()=>{
          FINANCE_WEEK_TASKS.find(task=>task.id==='next').dueTime='14:00';
          FINANCE_WEEK_TASKS.push({id:'old',title:'Дело утром',dueTime:'08:00',dueDate:'2026-12-11',kind:'orders'});
          renderTodayCalendar();
        });
        assert.equal(await today.getByText('Просроченное дело').isVisible(),true);
        assert.equal(await today.getByText('Дело утром').isVisible(),false);
        await today.getByText('Остальные просроченные дела · 1').click();
        assert.equal(await today.getByText('Дело утром').isVisible(),true);
        assert.ok(await today.locator('.cw-list').evaluateAll(lists=>lists.every(list=>getComputedStyle(list).overflowY==='visible')));
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'No horizontal scrolling');
        await page.locator('#after').scrollIntoViewIfNeeded();
        assert.ok(await page.evaluate(()=>window.scrollY>0));
        await page.addScriptTag({content:html.match(/<script>([\s\S]*?)<\/script>/)[1]});
        await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:false})));
        assert.equal(await page.evaluate(()=>window.scrollY),0,'A fresh visit starts at the top');
      }finally{
        await page.close();
      }
    }
  }finally{
    await browser.close();
  }
}

run().then(()=>console.log('Calendar agenda verified at 1440, 800, 390 and 320px')).catch(error=>{console.error(error);process.exitCode=1;});
