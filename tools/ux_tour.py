"""First-time phone user tour (iPhone 13, 390px, WebKit). Usage: ux_tour.py before|after"""
import sys,os; sys.path.insert(0,'/workspace/b52-planner/tests')
import e2e_test as T
from playwright.sync_api import sync_playwright
tag=sys.argv[1]; OUT=f'/workspace/b52-planner/screenshots/ux/{tag}/'; os.makedirs(OUT,exist_ok=True)
T.SS=OUT
url='file:///workspace/b52-planner/B52-EVO-Workout-Planner.html'
def snap(pg,n,full=False):
    pg.wait_for_timeout(350); pg.evaluate("document.querySelectorAll('.toast').forEach(function(t){t.remove()})")
    pg.screenshot(path=OUT+n+'.png',full_page=full)
def step(name,fn):
    try: fn(); print('ok',name)
    except Exception as e: print('ERR',name,str(e)[:200])
with sync_playwright() as p:
    b,kw=T.launch(p,'webkit-iphone'); ctx=b.new_context(**kw); pg=ctx.new_page(); x=T.Ctx('webkit-iphone',url,True)
    pg.goto(url); pg.wait_for_timeout(800); snap(pg,'00-first-open')
    step('wizard',lambda:T.wizard(x,pg,name='Jon',style='girvan',days=3,minutes=45,level='beginner',goal='muscle',shots='01-onboarding'))
    snap(pg,'02-after-setup'); snap(pg,'02-after-setup-full',True)
    def tab(t):
        if t in ('today','plan','history','progress','more'): T.C(x,pg,f'#tabs [data-tab={t}]')
        else: T.C(x,pg,'#tabs [data-tab=more]'); pg.wait_for_timeout(200); T.C(x,pg,f'#tab-more [data-tab={t}]')
        pg.wait_for_timeout(300)
    step('today',lambda:(tab('today'),snap(pg,'03-today'),snap(pg,'03-today-full',True)))
    def logset():
        T.C(x,pg,'#tab-today [data-set=done] >> nth=0'); pg.wait_for_timeout(400); snap(pg,'04-logging-set')
        if pg.is_visible('#timerStop'): T.C(x,pg,'#timerStop')
    step('log',logset)
    step('plan',lambda:(tab('plan'),snap(pg,'05-plan'),snap(pg,'05-plan-full',True)))
    step('history',lambda:(tab('history'),snap(pg,'06-history')))
    step('progress',lambda:(tab('progress'),snap(pg,'07-progress')))
    def plans():
        tab('plan'); T.C(x,pg,'[data-act=plans-modal]'); snap(pg,'08-my-plans'); T.C(x,pg,'#modalHost [data-act=close]')
    step('myplans',plans)
    def sw():
        tab('plan'); T.C(x,pg,'#styleBar [data-s=strength]'); snap(pg,'09-switch-style'); T.C(x,pg,'#modalHost [data-act=do-switch]'); pg.wait_for_timeout(300)
    step('switch',sw)
    def share():
        tab('plan'); pg.locator('[data-act=share-plan]').first.tap(); snap(pg,'10-share')
        if pg.locator('#modalHost [data-act=close]').count(): T.C(x,pg,'#modalHost [data-act=close]')
    step('share',share)
    step('more',lambda:(tab('more'),snap(pg,'10b-more')))
    def term():
        tab('today'); T.C(x,pg,'#tab-today [data-act=term]'); snap(pg,'14-rpe-help'); T.C(x,pg,'#modalHost [data-act=close]')
    step('term',term)
    step('library',lambda:(tab('library'),snap(pg,'11-library')))
    step('settings',lambda:(tab('settings'),snap(pg,'12-settings')))
    step('profile',lambda:(tab('profile'),snap(pg,'13-profile')))
    b.close()
