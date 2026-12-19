from playwright.sync_api import sync_playwright
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT=ROOT+'/screenshots/retest/'
URL='file://'+ROOT+'/B52-EVO-Workout-Planner.html'
SETUP="""(()=>{try{wizClose()}catch(e){}; const p=Object.assign(newProfile(),{name:'Jon',level:'intermediate',style:'girvan',days:4,minutes:50,goals:['muscle']});
state.profiles.push(p);state.activeId=p.id;state.accepted=true;state.tipSeen=true;state.plans[p.id]=generatePlan(p,4242);const c=JSON.parse(JSON.stringify(state.plans[p.id]));c.id=uid();c.label='Copy';archivePlan(p.id,c);save();setTab('plan');render();})()"""
BADGE="""(()=>{const f=document.createElement('iframe');f.id='nl-badge-frame';f.style.cssText='position:fixed;right:0;bottom:0;width:195px;height:64px;border:0;z-index:2147483647;background:rgba(255,0,0,.35)';document.body.appendChild(f);badgeWatch();})()"""
def overlap(pg,sel):
    return pg.evaluate("""sel=>{const f=document.getElementById('nl-badge-frame').getBoundingClientRect();return [...document.querySelectorAll(sel)].filter(b=>{let r=Object.assign({},b.getBoundingClientRect());if(!r.width)return false;let a=b.parentElement;while(a&&a!==document.body){const cs=getComputedStyle(a);if(/(auto|scroll|hidden)/.test(cs.overflowY)){const q=a.getBoundingClientRect();r.top=Math.max(r.top,q.top);r.bottom=Math.min(r.bottom,q.bottom)}a=a.parentElement}if(r.bottom<=r.top)return false;return r.right>f.left&&r.left<f.right&&r.bottom>f.top&&r.top<f.bottom}).length}""",sel)
res={}
with sync_playwright() as pw:
    b=pw.webkit.launch(); d=pw.devices['iPhone 13']
    for name,vp in [('land',{'width':750,'height':342}),('se',{'width':320,'height':568})]:
        c=b.new_context(**{**d,'viewport':vp}); pg=c.new_page(); pg.goto(URL); pg.wait_for_timeout(600); pg.evaluate(SETUP); pg.evaluate(BADGE); pg.wait_for_timeout(1400)
        pg.evaluate("plansModal()"); pg.wait_for_timeout(400); pg.screenshot(path=OUT+name+'-plans.png')
        res[name+' plans btns under badge']=overlap(pg,'#modalHost .planrow .btn, #modalHost .actions .btn')
        pg.evaluate("closeModal(); setTab('plan'); render()"); pg.wait_for_timeout(300)
        if name=='land':
            pg.evaluate("document.querySelector('#tab-plan .cta-row').scrollIntoView({block:'center'})"); pg.wait_for_timeout(200)
            pg.screenshot(path=OUT+'land-plan.png'); res['land plan start under badge']=overlap(pg,'#tab-plan .cta-row .btn')
            pg.evaluate("startWizard({})"); pg.wait_for_timeout(300); pg.screenshot(path=OUT+'land-wizard.png'); res['land wizard next under badge']=overlap(pg,'.wiz-nav .btn')
            pg.evaluate("wizClose()")
        c.close()
    c=b.new_context(**d); pg=c.new_page(); pg.goto(URL); pg.wait_for_timeout(600); pg.evaluate(SETUP); pg.evaluate("setTab('today');render()"); pg.wait_for_timeout(400)
    pg.evaluate("(()=>{const h=document.querySelector('#tab-today .corehead');h.scrollIntoView({block:'start'})})()"); pg.wait_for_timeout(300)
    res['anchored corehead top vs header bottom']=pg.evaluate("[Math.round(document.querySelector('#tab-today .corehead').getBoundingClientRect().top),Math.round(document.querySelector('header.app').getBoundingClientRect().bottom)]")
    pg.screenshot(path=OUT+'anchored-corehead.png')
    pg.evaluate("document.querySelector('#tab-today .tempo-link.term').scrollIntoView({block:'center'})"); pg.wait_for_timeout(200)
    el=pg.locator('#tab-today .exlog').filter(has=pg.locator('.tempo-link.term')).first
    el.screenshot(path=OUT+'term-underline.png')
    b.close()
for k,v in res.items(): print(k,v)
