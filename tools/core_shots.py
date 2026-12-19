from playwright.sync_api import sync_playwright
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT=ROOT+'/screenshots/core/'
URL='file://'+ROOT+'/B52-EVO-Workout-Planner.html'
SETUP="""(()=>{try{wizClose()}catch(e){}; const p=Object.assign(newProfile(),{name:'Jon',level:'intermediate',style:'girvan',days:4,minutes:50,goals:['muscle']});
state.profiles.push(p);state.activeId=p.id;state.accepted=true;state.tipSeen=true;state.plans[p.id]=generatePlan(p,4242);save();setTab('today');render();})()"""
with sync_playwright() as pw:
    b=pw.webkit.launch(); d=pw.devices['iPhone 13']
    c=b.new_context(**d); pg=c.new_page(); pg.goto(URL); pg.wait_for_timeout(600); pg.evaluate(SETUP); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelector('#tab-today .corehead').scrollIntoView({block:'start'}); window.scrollBy(0,-90)"); pg.wait_for_timeout(300)
    pg.screenshot(path=OUT+'today-core-finisher.png')
    pg.evaluate("setTab('plan');render()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelectorAll('#tab-plan .corehead')[0].scrollIntoView({block:'start'}); window.scrollBy(0,-90)"); pg.wait_for_timeout(300)
    pg.screenshot(path=OUT+'plan-core-finisher.png')
    # heavy-leg day (light) on plan
    pg.evaluate("(()=>{const pl=planOf(active().id);const i=pl.days.findIndex(d=>isHeavyLowerDay(d));const h=[...document.querySelectorAll('#tab-plan .day')][i].querySelector('.corehead');h.scrollIntoView({block:'start'});window.scrollBy(0,-90)})()"); pg.wait_for_timeout(300)
    pg.screenshot(path=OUT+'plan-core-light-day.png')
    pg.evaluate("setTab('profile');render()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('[data-draft=core]').scrollIntoView({block:'center'})"); pg.wait_for_timeout(200)
    pg.screenshot(path=OUT+'profile-core-toggle.png')
    # set validation
    pg.evaluate("setTab('today');render()"); pg.wait_for_timeout(300)
    sel='#tab-today [data-set=w][data-ii="0"][data-si="0"]'
    pg.fill(sel,'-50'); pg.dispatch_event(sel,'change'); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelector('#tab-today .exlog .seterr').scrollIntoView({block:'center'})"); pg.wait_for_timeout(200)
    pg.screenshot(path=OUT+'set-validation.png')
    c.close()
    c=b.new_context(**{**d,'viewport':{'width':750,'height':342}}); pg=c.new_page(); pg.goto(URL); pg.wait_for_timeout(600); pg.evaluate(SETUP); pg.wait_for_timeout(400)
    pg.screenshot(path=OUT+'landscape-today.png')
    pg.evaluate("window.scrollTo(0,500)"); pg.wait_for_timeout(200); pg.screenshot(path=OUT+'landscape-today-scrolled.png')
    b.close()
print('ok')
