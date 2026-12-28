#!/usr/bin/env python3
"""
End-to-end tests for the B52 EVO planner across engines.

  python3 e2e_test.py                 # everything
  python3 e2e_test.py chromium        # one engine (chromium | firefox | webkit | webkit-iphone | chromium-pixel)
  SHOTS=1 python3 e2e_test.py ...     # also write the README/report screenshots

Each engine runs from file:// and from http:// (local server), with the FULL desktop suite (or MOBILE suite for phone profiles),
then the RESILIENCE suite (storage that throws, JavaScript off, init failure, corrupt saved data).
"""
import sys, os, re, json, subprocess, time, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright

ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
FILE_URL='file://'+ROOT+'/B52-EVO-Workout-Planner.html'
SS=ROOT+'/screenshots/'
SHOTS=bool(os.environ.get('SHOTS'))
os.makedirs(SS,exist_ok=True)
RESULTS=[]   # (suite, name, passed, info)
ERRS={}

def ok(suite,name,cond,info=''):
    RESULTS.append((suite,name,bool(cond),str(info)[:160]))
    print(('  PASS ' if cond else '  FAIL ')+name+((' — '+str(info)[:160]) if info else ''),flush=True)

def serve():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a,**k): pass
    h=functools.partial(Q,directory=ROOT)
    class T(socketserver.TCPServer): allow_reuse_address=True
    srv=T(('127.0.0.1',0),h); threading.Thread(target=srv.serve_forever,daemon=True).start()
    return srv,'http://127.0.0.1:%d/B52-EVO-Workout-Planner.html'%srv.server_address[1]

def launch(p,eng):
    if eng in('chromium','chromium-pixel'): return p.chromium.launch(executable_path='/usr/bin/google-chrome'),(p.devices['Pixel 7'] if eng=='chromium-pixel' else {'viewport':{'width':1280,'height':900}})
    if eng=='firefox': return p.firefox.launch(),{'viewport':{'width':1280,'height':900}}
    if eng=='webkit': return p.webkit.launch(),{'viewport':{'width':1280,'height':900}}
    if eng=='webkit-iphone': return p.webkit.launch(),p.devices['iPhone 13']
    raise SystemExit('unknown engine '+eng)

class Ctx:
    def __init__(s,eng,url,touch): s.eng,s.url,s.touch=eng,url,touch
def shot(pg,path,**k):
    pg.evaluate("window.scrollTo(0,0);document.querySelectorAll('.toast').forEach(function(t){t.remove()})"); pg.wait_for_timeout(150); pg.screenshot(path=path,**k)
def C(x,pg,sel):
    """click (desktop) or real tap (touch profiles)"""
    loc=pg.locator(sel).first
    loc.tap() if x.touch else loc.click()
def OK(pg,x=None):
    """accept the in-app confirm sheet"""
    pg.wait_for_selector('#confirmHost [data-act=cf-ok]',timeout=3000)
    loc=pg.locator('#confirmHost [data-act=cf-ok]'); loc.tap() if (x and x.touch) else loc.click(); pg.wait_for_timeout(200)
def go(pg,t,x=None):
    """navigate: 4 main tabs + More in the nav; profile/library/machine/settings live under More"""
    tap=lambda sel:(pg.locator(sel).first.tap() if (x and x.touch) else pg.locator(sel).first.click())
    if t in ('today','plan','history','progress','more'): tap(f'#tabs button[data-tab={t}]')
    else: tap('#tabs button[data-tab=more]'); pg.wait_for_timeout(120); tap(f'#tab-more [data-tab={t}]')
    pg.wait_for_timeout(120)
def collect(pg,key):
    ERRS.setdefault(key,[])
    pg.on('pageerror',lambda e:ERRS[key].append('PAGEERR '+str(e)))
    pg.on('dialog',lambda d:(ERRS[key].append('NATIVE DIALOG (should be in-app): '+d.message),d.dismiss()))
    pg.on('console',lambda m: ERRS[key].append(m.text) if m.type=='error' and 'Failed to load resource' not in m.text else None)

def wizard(x,pg,name='Test User',style='strength',level='intermediate',days=4,minutes=50,shots=None,goal='strength'):
    """Drive the 9-step onboarding wizard. shots: filename prefix for screenshots of each step."""
    def snap(n):
        if shots: pg.wait_for_timeout(350); pg.screenshot(path=SS+f'{shots}-{n}.png')
    if pg.locator('#w-accept').count():
        snap('01-safety'); pg.check('#w-accept'); C(x,pg,'[data-act=wiz-next]'); pg.wait_for_timeout(200)
    pg.fill('#w-name',name); snap('02-name'); C(x,pg,'[data-act=wiz-next]'); pg.wait_for_timeout(200)
    pg.fill('#w-age','45'); pg.fill('#w-bw','200'); C(x,pg,'[data-act=wiz-set][data-k=sex][data-v=female]'); pg.fill('#w-age','45'); pg.fill('#w-bw','200'); snap('03-body'); C(x,pg,'[data-act=wiz-next]'); pg.wait_for_timeout(200)
    C(x,pg,f'[data-act=wiz-set][data-k=level][data-v={level}]'); snap('04-level'); C(x,pg,'[data-act=wiz-next]'); pg.wait_for_timeout(200)
    (C(x,pg,f'[data-act=wiz-goal][data-g={goal}]') if 'on' not in (pg.locator(f'[data-act=wiz-goal][data-g={goal}]').first.get_attribute('class') or '').split() else None); snap('05-goals'); C(x,pg,'[data-act=wiz-next]'); pg.wait_for_timeout(200)
    C(x,pg,f'[data-act=wiz-set][data-k=days][data-v="{days}"]'); pg.fill('#w-min',str(minutes)); snap('06-schedule'); C(x,pg,'[data-act=wiz-next]'); pg.wait_for_timeout(200)
    C(x,pg,f'[data-act=wiz-set][data-k=style][data-v={style}]'); snap('07-style'); C(x,pg,'[data-act=wiz-next]'); pg.wait_for_timeout(200)
    pg.locator('.wex summary').click(); pg.fill('#w-exq','curl'); pg.wait_for_timeout(150)
    C(x,pg,'#w-exlist [data-act=wiz-fav] >> nth=0') if False else pg.locator('#w-exlist [data-act=wiz-fav]').first.click()
    pg.wait_for_timeout(150); snap('08-preferences'); C(x,pg,'[data-act=wiz-next]'); pg.wait_for_timeout(300)
    snap('09-summary'); C(x,pg,'[data-act=wiz-next]'); pg.wait_for_timeout(600)

# ---------------------------------------------------------------------------------------------
def suite_full(p,eng,url,label):
    """Desktop viewport: every tab, wizard, plans for all styles x levels, editing, logging, charts, style switcher, sharing, persistence."""
    S=label; x=Ctx(eng,url,False)
    b,kw=launch(p,eng); ctx=b.new_context(accept_downloads=True,**kw); pg=ctx.new_page(); collect(pg,S)
    pg.goto(url); pg.wait_for_timeout(600)
    ok(S,'app starts: static "didn\'t start" box removed + tabs visible',pg.query_selector('#boot') is None and pg.is_visible('#tabs'))
    ok(S,'first run opens the setup wizard (not auto-loaded sample)',pg.is_visible('.wiz') and pg.evaluate('state.profiles.length')==0)
    pg.click('[data-act=wiz-next]'); pg.wait_for_timeout(150)
    ok(S,'wizard: safety step needs the checkbox',pg.is_visible('#w-accept') and 'Tick the box' in pg.inner_text('#wizErr'))
    pg.check('#w-accept'); pg.click('[data-act=wiz-next]'); pg.wait_for_timeout(150); pg.click('[data-act=wiz-next]'); pg.wait_for_timeout(100)
    ok(S,'wizard: name is required',pg.is_visible('#w-name') and 'name' in pg.inner_text('#wizErr').lower())
    pg.fill('#w-name','Test User'); pg.click('[data-act=wiz-next]'); pg.fill('#w-age','5'); pg.click('[data-act=wiz-next]'); pg.wait_for_timeout(100)
    ok(S,'wizard: age validated',pg.is_visible('#w-age') and 'age' in pg.inner_text('#wizErr').lower())
    pg.click('[data-act=wiz-back]'); pg.wait_for_timeout(150); ok(S,'wizard: back works',pg.is_visible('#w-name') and pg.input_value('#w-name')=='Test User')
    pg.click('[data-act=wiz-next]'); pg.wait_for_timeout(150)
    pg.fill('#w-age','45'); pg.fill('#w-bw','200'); pg.click('[data-act=wiz-set][data-k=unit][data-v=kg]'); pg.wait_for_timeout(100)
    ok(S,'wizard: lb/kg toggle converts',pg.input_value('#w-bw') in('90.7','90.6','90.8','90.72') and pg.evaluate('Math.round(W.d.bwLb)')==200,pg.input_value('#w-bw'))
    pg.click('[data-act=wiz-set][data-k=unit][data-v=lb]'); pg.wait_for_timeout(100)
    # restart wizard cleanly through the real flow
    pg.evaluate("wizClose(); startWizard({})")
    wizard(x,pg)
    ok(S,'wizard builds profile + plan',pg.evaluate("active().name==='Test User' && active().style==='strength' && active().days===4 && active().minutes===50 && !!planOf(active().id) && planOf(active().id).days.length===4 && state.accepted"))
    ok(S,'wizard favorites saved',pg.evaluate("active().custom.favorites.length===1"))
    ok(S,'no sample data was loaded',pg.evaluate("!state.profiles.some(p=>p.sample)"))
    ok(S,'lands on Plan with style bar',pg.evaluate("TAB==='plan'") and pg.is_visible('#styleBar'))
    ok(S,'first run: "How it works" guide + one primary Start button on Plan',pg.is_visible('#tab-plan .howcard') and pg.is_visible('#tab-plan .cta-row [data-tab=today]'))
    pg.click('#tab-plan [data-act=tip-ok]'); pg.wait_for_timeout(150)
    ok(S,'"Got it" hides the guide for good',not pg.is_visible('.howcard') and pg.evaluate("state.tipSeen===true"))
    go(pg,'more'); pg.click('#tab-more [data-act=how-modal]'); pg.wait_for_timeout(150)
    ok(S,'guide can be reopened from More',pg.is_visible('#modalHost .howsteps')); pg.click('#modalHost [data-act=close]')
    pg.click('#tab-more [data-act=glossary]'); pg.wait_for_timeout(150)
    ok(S,'glossary explains RPE, tempo, deload',all(w in pg.inner_text('#modalHost') for w in ['RPE','tempo','deload'])); pg.click('#modalHost [data-act=close]'); go(pg,'plan')
    go(pg,'settings'); pg.click('[data-act=add-sample]'); pg.wait_for_timeout(200)
    ok(S,'optional sample can be added later',pg.evaluate("state.profiles.some(p=>p.sample) && state.logs.filter(l=>l.sample).length>=8"))
    test=pg.evaluate("state.profiles.find(p=>p.name==='Test User').id"); go(pg,'profile'); pg.click(f'[data-act=switch-profile][data-id="{test}"]'); pg.wait_for_timeout(150)
    for t in ['profile','plan','today','history','progress','library','machine','settings']:
        go(pg,t); pg.wait_for_timeout(200)
        ok(S,'tab '+t+' renders',pg.evaluate(f"document.querySelector('#tab-{t}').innerText.length")>50)
    # plans: every style x level
    go(pg,'profile')
    bad=[]
    for st in ['p90x','girvan','bodybuilding','hiit','strength','functional']:
        for lv in ['beginner','intermediate','advanced']:
            go(pg,'profile'); pg.wait_for_timeout(50)
            pg.click(f'[data-act=draft][data-k=level][data-v={lv}]'); pg.click(f'[data-act=draft][data-k=style][data-v={st}]')
            pg.click('[data-act=save-profile][data-gen="1"]'); pg.wait_for_timeout(100)
            info=pg.evaluate("(()=>{const p=active(),pl=planOf(p.id);return {style:pl.style,level:p.level,days:pl.days.length,weeks:pl.weeks,items:pl.days.reduce((a,d)=>a+d.items.length+(d.flex?d.flex.length:0),0),cards:document.querySelectorAll('#tab-plan article.day').length,maxEst:Math.max(...pl.days.map(d=>estimateDay(d,pl,1,p)))}})()")
            pg.click(f'[data-act=week][data-w="{info["weeks"]}"]'); pg.wait_for_timeout(40)
            good=info['style']==st and info['level']==lv and info['cards']==4 and info['items']>12 and info['maxEst']<=58 and ('Easy week' in pg.inner_text('#tab-plan') and 'fewer sets' in pg.inner_text('#tab-plan'))
            if not good: bad.append((st,lv,info))
    ok(S,'plans OK for 6 styles x 3 levels (4 days, deload week, time budget)',not bad,bad[:2])
    # back to strength 4-day for editing tests
    go(pg,'profile'); pg.click('[data-act=draft][data-k=style][data-v=strength]'); pg.click('[data-act=draft][data-k=level][data-v=intermediate]'); pg.click('[data-act=save-profile][data-gen="1"]'); pg.wait_for_timeout(200)
    # swap / edit / add / remove / reorder
    before=pg.evaluate("planOf(active().id).days[0].items[1].exId")
    pg.locator('#tab-plan article.day >> nth=0').locator('[data-act=swap]').nth(1).click(); pg.wait_for_timeout(150)
    pg.locator('#modalHost [data-act=do-swap]').first.click(); pg.wait_for_timeout(200)
    after=pg.evaluate("planOf(active().id).days[0].items[1].exId")
    ok(S,'swap exercise (same pattern)',before!=after and pg.evaluate(f"EX['{before}'].p===EX['{after}'].p"),before+'->'+after)
    pg.locator('#tab-plan article.day >> nth=0').locator('[data-act=edit]').first.click(); pg.fill('#tab-plan [data-edit=sets]','5'); pg.press('#tab-plan [data-edit=sets]','Tab'); pg.wait_for_timeout(150)
    ok(S,'edit sets',pg.evaluate("planOf(active().id).days[0].items[0].sets")==5)
    n0=pg.evaluate("planOf(active().id).days[0].items.length")
    pg.locator('#tab-plan article.day >> nth=0').locator('[data-act=add-ex]').click(); pg.fill('#addq','face'); pg.wait_for_timeout(100); pg.locator('#addlist [data-act=do-add]').first.click(); pg.wait_for_timeout(150)
    ok(S,'add exercise',pg.evaluate("planOf(active().id).days[0].items.length")==n0+1)
    pg.locator('#tab-plan article.day >> nth=0').locator('[data-act=rm]').last.click(); OK(pg)
    ok(S,'remove exercise',pg.evaluate("planOf(active().id).days[0].items.length")==n0)
    d0=pg.evaluate("planOf(active().id).days[0].name"); pg.locator('#tab-plan article.day >> nth=0').locator('[data-act=mvday][data-dir="1"]').click(); pg.wait_for_timeout(150)
    ok(S,'reorder days',pg.evaluate("planOf(active().id).days[1].name")==d0)
    pg.click('[data-act=week][data-w="1"]'); pg.wait_for_timeout(100)
    pg.click('[data-act=gallery]'); pg.wait_for_timeout(300); ok(S,'default plans gallery lists 7 styles (incl. Upper / Lower / Full)',pg.evaluate("document.querySelectorAll('#modalHost .card').length")==7); pg.click('#modalHost [data-act=close]')
    # ---- style switcher
    lg=pg.evaluate("state.logs.length"); strengthPlanId=pg.evaluate("planOf(active().id).id")
    ok(S,'style bar: 7 chips, current highlighted',pg.evaluate("document.querySelectorAll('#styleBar .chip').length")==7 and pg.evaluate("document.querySelector('#styleBar .chip.on').textContent")==pg.evaluate("STYLES.strength.name"))
    if SHOTS and eng=='chromium' and url.startswith('file'): shot(pg,SS+'style-switcher-plan-dark.png')
    pg.click('#styleBar [data-s=hiit]'); pg.wait_for_timeout(200)
    ok(S,'style switch asks for confirmation and warns edits are replaced',pg.is_visible('#modalHost >> text=will not carry over') and pg.is_checked('#keepcopy'))
    if SHOTS and eng=='chromium' and url.startswith('file'): shot(pg,SS+'style-switcher-confirm-dark.png')
    pg.click('#modalHost [data-act=close]'); ok(S,'cancel keeps the plan',pg.evaluate("planOf(active().id).style")=='strength')
    pg.click('#styleBar [data-s=hiit]'); pg.click('#modalHost [data-act=do-switch]'); pg.wait_for_timeout(300)
    ok(S,'switch to HIIT regenerates plan, logs untouched',pg.evaluate("planOf(active().id).style==='hiit' && active().style==='hiit'") and pg.evaluate("state.logs.length")==lg)
    ok(S,'old plan kept under My plans',pg.evaluate("savedPlans(active().id).length>=1 && savedPlans(active().id)[0].id==='%s'"%strengthPlanId))
    go(pg,'today'); pg.wait_for_timeout(250)
    ok(S,'style bar also on Today',pg.is_visible('#styleBar') and pg.evaluate("document.querySelector('#styleBar .chip.on').textContent")==pg.evaluate("STYLES.hiit.name"))
    pg.click('#styleBar [data-s=strength]'); pg.wait_for_timeout(200)
    ok(S,'switching back offers the saved plan',pg.is_visible('#modalHost [data-mode=saved]'))
    pg.click('#modalHost [data-mode=saved]'); pg.wait_for_timeout(300)
    ok(S,'saved plan restored with its edits (5 sets)',pg.evaluate("planOf(active().id).id")==strengthPlanId and pg.evaluate("planOf(active().id).days.some(d=>d.items.some(i=>i.sets===5))"))
    pg.click('#styleBar [data-s=functional]'); pg.uncheck('#keepcopy'); pg.click('#modalHost [data-act=do-switch]'); pg.wait_for_timeout(250)
    ok(S,'"keep a copy" unticked: only previous saved plans remain',pg.evaluate("planOf(active().id).style==='functional'") and pg.evaluate("savedPlans(active().id).every(x=>x.id!=='%s')"%strengthPlanId))
    go(pg,'plan'); pg.click('[data-act=plans-modal]'); pg.wait_for_timeout(200)
    ok(S,'My plans modal lists active + saved',pg.is_visible('#modalHost .planrow.cur') and pg.evaluate("document.querySelectorAll('#modalHost .planrow').length")>=2)
    pg.click('#modalHost [data-act=copy-plan]'); pg.wait_for_timeout(200); n=pg.evaluate("savedPlans(active().id).length")
    pg.locator('#modalHost [data-act=del-saved]').first.click(); pg.wait_for_timeout(150)
    ok(S,'delete asks with an in-app confirm (no native dialog)',pg.is_visible('#confirmHost .cf') and 'Delete' in pg.inner_text('#confirmHost .cf'))
    pg.click('#confirmHost button[data-act=cf-cancel]'); pg.wait_for_timeout(150)
    ok(S,'cancel keeps the saved plan',pg.evaluate("savedPlans(active().id).length")==n and not pg.is_visible('#confirmHost .cf'))
    pg.locator('#modalHost [data-act=del-saved]').first.click(); OK(pg)
    ok(S,'copy + delete saved plan',pg.evaluate("savedPlans(active().id).length")==n-1)
    pg.click('#modalHost [data-act=copy-plan]'); pg.wait_for_timeout(150)
    n=pg.evaluate("savedPlans(active().id).length"); nxt=pg.evaluate("savedPlans(active().id)[0].id"); cur=pg.evaluate("planOf(active().id).id")
    ok(S,'active plan row has a Delete button',pg.is_visible('#modalHost .planrow.cur [data-act=del-plan]'))
    pg.click('#modalHost .planrow.cur [data-act=del-plan]'); OK(pg)
    ok(S,'delete ACTIVE plan: newest saved plan becomes active',pg.evaluate("planOf(active().id).id")==nxt and pg.evaluate("savedPlans(active().id).length")==n-1 and pg.evaluate("savedPlans(active().id).every(x=>x.id!=='%s')"%cur))
    pg.click('#modalHost [data-act=close]')
    go(pg,'profile'); pg.click('[data-act=draft][data-k=style][data-v=strength]'); pg.click('[data-act=draft][data-k=days][data-v="4"]'); pg.click('[data-act=save-profile][data-gen="1"]'); pg.wait_for_timeout(250)
    ok(S,'preferences editable from Profile (style/intensity) + regenerate',pg.evaluate("planOf(active().id).style==='strength'"))
    pg.click('[data-act=draft][data-k=style][data-v=girvan]') if False else None
    # girvan for the logging tests
    go(pg,'plan'); pg.click('#styleBar [data-s=girvan]'); pg.click('#modalHost [data-act=do-switch]'); pg.wait_for_timeout(300)
    # ---- today / logging
    pg.locator('#tab-plan article.day >> nth=0').locator('[data-act=start-day]').click(); pg.wait_for_timeout(300)
    ok(S,'today view shows day',pg.is_visible('#tab-today .todayhead'))
    pg.locator('#tab-today details.howtop >> nth=0').locator('summary').click(); pg.wait_for_timeout(250)
    ok(S,'today how-to panel renders graphic + steps',pg.evaluate("!!document.querySelector('#tab-today .howto-body svg.fig') && document.querySelectorAll('#tab-today .howto-body ol.steps li').length>=4"))
    nex=pg.evaluate("document.querySelectorAll('#tab-today .exlog').length")
    for ii in range(min(nex,3)):
        sets=pg.evaluate(f"document.querySelectorAll('#tab-today [data-set=done][data-ii=\"{ii}\"]').length")
        for si in range(sets):
            pg.fill(f'#tab-today [data-set=w][data-ii="{ii}"][data-si="{si}"]',str(60+si*5)); pg.fill(f'#tab-today [data-set=reps][data-ii="{ii}"][data-si="{si}"]','12'); pg.fill(f'#tab-today [data-set=rpe][data-ii="{ii}"][data-si="{si}"]','7.5')
            pg.check(f'#tab-today [data-set=done][data-ii="{ii}"][data-si="{si}"]')
    pg.wait_for_timeout(400)
    ok(S,'rest timer starts on set check',pg.is_visible('#timer') and re.match(r'\d:\d\d',pg.inner_text('#timerT')),pg.inner_text('#timerT'))
    pg.fill('#tnotes','Test session notes'); pg.press('#tnotes','Tab')
    pg.reload(); pg.wait_for_timeout(600); go(pg,'today'); pg.wait_for_timeout(250)
    ok(S,'in-progress session survives reload',pg.evaluate("document.querySelector('#tab-today [data-set=w][data-ii=\"0\"][data-si=\"0\"]').value")=='60' and pg.input_value('#tnotes')=='Test session notes')
    pg.click('[data-act=finish]'); pg.wait_for_timeout(300)
    ok(S,'finish with unticked sets asks first ("Save with X of Y sets")',pg.is_visible('#confirmHost .cf') and 'sets ticked' in pg.inner_text('#confirmHost .cf')); OK(pg)
    ok(S,'workout saved summary with next step',pg.is_visible('#modalHost >> text=Next up')); pg.click('#modalHost [data-act=close]')
    ok(S,'workout saved to history',pg.evaluate("TAB==='history' && state.logs.filter(l=>l.profileId===active().id).length===1"))
    go(pg,'plan'); pg.locator('#tab-plan article.day >> nth=0').locator('[data-act=start-day]').click(); pg.wait_for_timeout(300)
    tip=pg.evaluate("(document.querySelector('#tab-today .suggest')||{}).innerText||''")
    ok(S,'progressive overload tip shown',('Next step' in tip),tip[:100])
    pg.click('[data-act=discard]'); OK(pg)
    # progress with sample profile
    sample=pg.evaluate("state.profiles.find(p=>p.sample).id"); go(pg,'profile'); pg.click(f'[data-act=switch-profile][data-id="{sample}"]'); pg.wait_for_timeout(200)
    go(pg,'progress'); pg.wait_for_timeout(300)
    ok(S,'progress: e1RM chart',pg.evaluate("document.querySelectorAll('#chart-e1rm svg circle').length")>=2)
    ok(S,'progress: weekly volume chart',pg.evaluate("document.querySelectorAll('#chart-vol svg rect').length")>=4)
    ok(S,'progress: body-weight chart',pg.evaluate("document.querySelectorAll('#chart-bw svg circle').length")>=3)
    pg.fill('#bwval','183.6'); pg.click('[data-act=add-bw]'); pg.wait_for_timeout(150); ok(S,'body weight logged',pg.evaluate("state.bw.filter(b=>b.profileId===active().id).length")==6)
    # library
    go(pg,'library'); pg.wait_for_timeout(300)
    ok(S,'library >= 60 exercises',pg.evaluate("LIBRARY.length")>=60,pg.evaluate("LIBRARY.length"))
    ok(S,'every exercise: 4-9 steps, cues, mistakes, variations, animated figure',pg.evaluate("LIBRARY.every(e=>howTo(e).steps.length>=4&&howTo(e).steps.length<=9&&e.cues.length>=2&&e.mis.length>=2&&e.ez&&e.hd&&FIG.POSES[e.fig.p]&&FIG.render(e).includes('<animate'))"))
    pg.fill('#libq','bench'); pg.wait_for_timeout(200); ok(S,'library search',pg.evaluate("document.querySelectorAll('.libcard').length")>=2); pg.fill('#libq','')
    for i in range(3): pg.locator('.libcard').nth(i).locator('details.howtop summary').click()
    pg.wait_for_timeout(300); ok(S,'library how-to graphics render',pg.evaluate("document.querySelectorAll('.libcard .howto-body svg.fig').length")==3)
    ok(S,'watch-demo link is a YouTube search in a new tab',pg.evaluate("(()=>{exModal('smith_squat');const a=document.querySelector('#modalHost a[href*=youtube]');const r=a&&a.target==='_blank'&&a.href.includes('search_query=Smith%20Back%20Squat');closeModal();return !!r})()"))
    ok(S,'figure play/pause toggles SMIL',pg.evaluate("(()=>{exModal('cable_curl');const b=document.querySelector('#modalHost .figplay');b.click();const s=document.getElementById(b.dataset.fig);const paused=s.animationsPaused();b.click();const r=paused&&!s.animationsPaused();closeModal();return r})()"))
    # sharing
    go(pg,'profile'); pg.click(f'[data-act=switch-profile][data-id="{test}"]'); go(pg,'plan'); pg.click('[data-act=share-plan]'); pg.wait_for_timeout(500)
    code=pg.input_value('#sharecode'); ok(S,'share code generated',len(code)>50 and code[0] in 'zj',f'{len(code)} chars, kind {code[0]}')
    ok(S,'share leads with Copy link (hosted) or shows other ways (file)',pg.is_visible('#modalHost .share-main [data-t=link]') if url.startswith('http') else pg.is_visible('#modalHost [data-act=dl-plan]'))
    pg.evaluate("document.querySelector('#modalHost details.share-more').open=true")
    with pg.expect_download() as dl: pg.click('[data-act=dl-plan]')
    sh=json.load(open(dl.value.path())); ok(S,'plan .json download (no personal data)',sh.get('t')=='b52plan' and 'logs' not in sh and 'bwLb' not in json.dumps(sh))
    pg.click('#modalHost [data-act=close]')
    go(pg,'settings')
    with pg.expect_download() as dl2: pg.click('[data-act=export]')
    bk=json.load(open(dl2.value.path())); ok(S,'full backup export (profiles, saved plans, logs)',len(bk['profiles'])==2 and len(bk['logs'])>=9 and 'saved' in bk)
    # backup round-trip into a fresh context
    c2=b.new_context(accept_downloads=True,**kw); p3=c2.new_page(); collect(p3,S+'-fresh'); p3.goto(url); p3.wait_for_timeout(500)
    p3.evaluate("wizClose(); state.accepted=true; save(); setTab('settings')"); p3.wait_for_timeout(200)
    p3.set_input_files('#importAll',dl2.value.path()); OK(p3); p3.wait_for_timeout(400)
    ok(S,'full backup import restores everything',p3.evaluate("state.profiles.length===2 && state.logs.length>=9"))
    # plan link import in a fresh context
    c4=b.new_context(**kw); p4=c4.new_page(); collect(p4,S+'-link'); p4.goto(url+'#plan='+code); p4.wait_for_timeout(500)
    wizard(Ctx(eng,url,False),p4,name='Friend',style='hiit',days=3); p4.wait_for_timeout(300)
    ok(S,'#plan= link opens import dialog after setup',p4.is_visible('#impcode') and 'Ready to import' in p4.inner_text('#imperr'),p4.inner_text('#imperr') if p4.is_visible('#imperr') else '')
    p4.select_option('#imptarget','new'); p4.click('[data-act=do-import-plan]'); p4.wait_for_timeout(400)
    ok(S,'shared plan imported into new profile',p4.evaluate("active().name==='Shared plan' && planOf(active().id).shared"))
    # persistence
    pg.reload(); pg.wait_for_timeout(600)
    ok(S,'data persists after reload',pg.evaluate("state.profiles.length===2 && state.logs.length>=9 && !!state.plans[state.profiles.find(p=>p.name==='Test User').id] && state.accepted"))
    ok(S,'no wizard on return visit',not pg.is_visible('.wiz'))
    # light theme + screenshots
    go(pg,'settings'); pg.click('[data-act=theme][data-v=light]'); pg.wait_for_timeout(200)
    ok(S,'light theme applied',pg.evaluate("document.body.classList.contains('light')"))
    if SHOTS and eng=='chromium' and url.startswith('file'):
        go(pg,'plan'); pg.wait_for_timeout(300); shot(pg,SS+'style-switcher-plan-light.png')
    pg.click('[data-act=theme][data-v=dark]') if pg.is_visible('[data-act=theme][data-v=dark]') else None
    # remove sample
    go(pg,'settings'); pg.click('#tab-settings [data-act=remove-sample]'); OK(pg)
    ok(S,'remove sample data',pg.evaluate("!state.profiles.some(p=>p.sample) && !state.logs.some(l=>l.sample) && state.profiles.length===1"))
    ok(S,'no console/page errors',not ERRS[S] and not ERRS.get(S+'-fresh') and not ERRS.get(S+'-link'),[k+': '+m for k in (S,S+'-fresh',S+'-link') for m in ERRS.get(k,[])][:3])
    b.close()

# ---------------------------------------------------------------------------------------------
def suite_mobile(p,eng,url,label):
    """Phone profile: real taps through the wizard, tabs, style switcher, logging a set; no sideways scroll."""
    S=label; x=Ctx(eng,url,True)
    b,kw=launch(p,eng); ctx=b.new_context(**kw); pg=ctx.new_page(); collect(pg,S)
    pg.goto(url); pg.wait_for_timeout(700)
    shots='onboarding' if (SHOTS and eng=='webkit-iphone' and url.startswith('file')) else None
    ok(S,'phone: wizard visible, tapping works, nothing blocks',pg.is_visible('.wiz'))
    wizard(x,pg,name='Sam',style='girvan',days=3,minutes=45,level='beginner',goal='muscle',shots=shots)
    ok(S,'phone: wizard (taps) builds plan',pg.evaluate("active().name==='Sam' && active().style==='girvan' && planOf(active().id).days.length===3"))
    ok(S,'core finisher on by default: every day ends with 2-3 core moves',pg.evaluate("active().custom.core!==false && planOf(active().id).days.every(d=>{const c=d.items.filter(i=>i.core).length;return c>=2&&c<=3})"))
    ok(S,'core finisher heading shows on Plan',pg.locator('#tab-plan .corehead').count()>=3 and 'core finisher' in pg.inner_text('#tab-plan .corehead >> nth=0').lower())
    go(pg,'profile',x); pg.wait_for_timeout(200)
    ok(S,'Profile has "Add a core finisher to every workout" toggle (on)',pg.locator('#tab-profile [data-draft=core]').is_checked() and 'Add a core finisher to every workout' in pg.inner_text('#tab-profile'))
    C(x,pg,'#tab-profile [data-draft=core]'); C(x,pg,'#tab-profile [data-act=save-profile][data-gen="1"]'); pg.wait_for_timeout(300)
    ok(S,'core finisher off + rebuild: no core moves',pg.evaluate("active().custom.core===false && !planHasCore(planOf(active().id))"))
    go(pg,'plan',x); pg.evaluate("(()=>{const pl=planOf(active().id);removeCoreFinisher(pl);active().custom.core=true;save();render()})()"); pg.wait_for_timeout(200)   # an older plan made before the finisher existed
    ok(S,'existing plan without core: Plan offers "Add core finisher"',pg.is_visible('#tab-plan [data-act=add-core]'))
    C(x,pg,'#tab-plan [data-act=add-core]'); pg.wait_for_timeout(300)
    ok(S,'Add core finisher updates the existing plan in place',pg.evaluate("planHasCore(planOf(active().id)) && planOf(active().id).days.every(d=>estimateDay(d,planOf(active().id),1,active())<=active().minutes+5)") and not pg.is_visible('#tab-plan [data-act=add-core]'))
    go(pg,'today',x); pg.wait_for_timeout(250)
    ok(S,'Today lists the core finisher with log rows',pg.locator('#tab-today .corehead').count()==1 and pg.evaluate("(()=>{const p=active(),pl=planOf(p.id),s=state.sessions[p.id],d=pl.days.find(d=>d.id===s.dayId);return s.ex.length===d.items.length})()"))
    if shots: pg.locator('#tab-today .corehead').scroll_into_view_if_needed(); pg.wait_for_timeout(200); shot(pg,SS+'mobile-today-core-finisher.png')
    go(pg,'plan',x); pg.wait_for_timeout(200)
    ok(S,'phone: no horizontal overflow on Plan',pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1"),pg.evaluate("document.documentElement.scrollWidth"))
    if shots: pg.wait_for_timeout(300); shot(pg,SS+'mobile-plan-style-switcher-dark.png')
    for t in ['today','history','progress','library','machine','settings','profile','plan']:
        go(pg,t,x); pg.wait_for_timeout(200)
        ok(S,'phone: tab '+t,pg.evaluate(f"document.querySelector('#tab-{t}').innerText.length")>30 and pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1"))
    C(x,pg,'#styleBar [data-s=hiit]'); pg.wait_for_timeout(250)
    if shots: shot(pg,SS+'mobile-style-switch-confirm-dark.png')
    ok(S,'phone: style switch confirm shows',pg.is_visible('#modalHost >> text=will not carry over'))
    C(x,pg,'#modalHost [data-act=do-switch]'); pg.wait_for_timeout(300)
    ok(S,'phone: style switched by tap',pg.evaluate("planOf(active().id).style==='hiit'"))
    go(pg,'today',x); pg.wait_for_timeout(300)
    if shots: shot(pg,SS+'mobile-today-style-switcher-dark.png')
    C(x,pg,'#tab-today [data-set=done][data-ii="0"][data-si="0"]'); pg.wait_for_timeout(400)
    ok(S,'phone: tap logs a set and starts the timer',pg.evaluate("state.sessions[active().id].ex[0].sets[0].done")==True and pg.is_visible('#timer'))
    ok(S,'phone: ✓ on an empty set logs the target reps (never 0)',str(pg.evaluate("state.sessions[active().id].ex[0].sets[0].reps")) not in ('','0','None'),pg.evaluate("state.sessions[active().id].ex[0].sets[0].reps"))
    C(x,pg,'#timerStop')
    # Testy M1: impossible numbers are rejected with an inline message
    wsel='#tab-today [data-set=w][data-ii="0"][data-si="1"]'; rsel='#tab-today [data-set=reps][data-ii="0"][data-si="1"]'
    if pg.locator(wsel).count():
        pg.fill(wsel,'-50'); pg.dispatch_event(wsel,'change'); pg.wait_for_timeout(150)
        ok(S,'phone: negative weight rejected with inline message',pg.is_visible('#tab-today .exlog[data-ii="0"] .seterr') and 'negative' in pg.inner_text('#tab-today .exlog[data-ii="0"] .seterr').lower() and str(pg.evaluate("state.sessions[active().id].ex[0].sets[1].w")).find('-')<0)
    pg.fill(rsel,'99999'); pg.dispatch_event(rsel,'change'); pg.wait_for_timeout(150)
    ok(S,'phone: 99999 reps rejected, not stored',pg.evaluate("state.sessions[active().id].ex[0].sets[1].reps")!=99999 and pg.input_value(rsel)!='99999')
    pg.fill(rsel,'8'); pg.dispatch_event(rsel,'change'); pg.wait_for_timeout(100)
    ok(S,'phone: a normal value clears the message and saves',pg.evaluate("state.sessions[active().id].ex[0].sets[1].reps")==8 and not pg.is_visible('#tab-today .exlog[data-ii="0"] .seterr'))
    ok(S,'old bad logs are repaired (no negative volume)',pg.evaluate("(()=>{state.logs.push({id:'bad',profileId:active().id,date:'2026-01-01',week:1,dayName:'x',ex:[{exId:'smith_squat',sets:[{w:-50,reps:99999,rpe:''}]}]});repairLogs();const l=state.logs.find(l=>l.id==='bad');const ok=l.ex[0].sets[0].w===0&&l.ex[0].sets[0].reps===0;state.logs=state.logs.filter(l=>l.id!=='bad');return ok})()"))
    # Testy M3: zero-day / malformed plans are rejected BEFORE the replace prompt
    go(pg,'plan',x); pg.wait_for_timeout(150); C(x,pg,'#tab-plan [data-act=toggle-opts]'); pg.wait_for_timeout(100); C(x,pg,'#tab-plan [data-act=import-plan]'); pg.wait_for_timeout(200)
    for bad,word in [('{"t":"b52plan","v":1,"name":"x","style":"girvan","weeks":5,"days":[]}','no workouts'),('{"hello":1}',"doesn't look like"),('zzzz!!',"doesn't look like")]:
        pg.fill('#impcode',bad); C(x,pg,'#modalHost [data-act=do-import-plan]'); pg.wait_for_timeout(250)
        ok(S,f'import rejects {bad[:18]} with a friendly message, no replace prompt',not pg.is_visible('#confirmHost .cf') and word in pg.inner_text('#imperr'),pg.inner_text('#imperr'))
    C(x,pg,'#modalHost [data-act=close]') if pg.locator('#modalHost [data-act=close]').count() else pg.evaluate("closeModal()")
    pg.evaluate("ui.opts=false")
    # retest N2: typed 0 reps is rejected; N3: core off + Save only removes the finisher
    go(pg,'today',x); pg.wait_for_timeout(150)
    if pg.locator(rsel).count():
        pg.fill(rsel,'0'); pg.dispatch_event(rsel,'change'); pg.wait_for_timeout(150)
        ok(S,'phone: 0 reps rejected with a message',str(pg.evaluate("state.sessions[active().id].ex[0].sets[1].reps"))!='0')
    go(pg,'profile',x); pg.wait_for_timeout(150)
    if pg.locator('#tab-profile [data-draft=core]').is_checked(): C(x,pg,'#tab-profile [data-draft=core]')
    C(x,pg,'#tab-profile [data-act=save-profile]:not([data-gen])'); pg.wait_for_timeout(300)
    ok(S,'phone: core off + Save only removes the finisher from the plan',pg.evaluate("active().custom.core===false && !planHasCore(planOf(active().id))"))
    go(pg,'profile',x); pg.wait_for_timeout(150); C(x,pg,'#tab-profile [data-draft=core]'); C(x,pg,'#tab-profile [data-act=save-profile]:not([data-gen])'); pg.wait_for_timeout(300)
    ok(S,'phone: core on + Save only adds the finisher back',pg.evaluate("planHasCore(planOf(active().id))"))
    go(pg,'today',x); pg.wait_for_timeout(200)
    ok(S,'phone: anchored heading clears the sticky header',pg.evaluate("(()=>{const h=document.querySelector('#tab-today .corehead');if(!h)return false;h.scrollIntoView({block:'start'});return h.getBoundingClientRect().top>=document.querySelector('header.app').getBoundingClientRect().bottom-1})()"))
    go(pg,'plan',x); pg.wait_for_timeout(150); C(x,pg,'#tab-plan [data-act=plans-modal]'); pg.wait_for_timeout(250)
    ok(S,'phone: My plans dialog ends above the badge zone',pg.evaluate("(()=>{const m=document.querySelector('#modalHost .modal').getBoundingClientRect();const bd=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--badge'))||0;return m.bottom<=innerHeight-bd+1})()"))
    C(x,pg,'#modalHost [data-act=close]'); pg.wait_for_timeout(150)
    go(pg,'library',x); pg.wait_for_timeout(250); C(x,pg,'.libcard >> nth=3 >> details.howtop summary'); pg.wait_for_timeout(350)
    ok(S,'phone: exercise how-to + graphic opens',pg.evaluate("!!document.querySelector('.libcard .howto-body svg.fig')"))
    ok(S,'phone: open how-to graphic does not widen the page',pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1 && window.innerWidth<=430"),pg.evaluate("[document.documentElement.scrollWidth,window.innerWidth]"))
    ok(S,'phone: bottom nav has 5 big tabs',pg.evaluate("[...document.querySelectorAll('#tabs button')].filter(b=>b.getBoundingClientRect().height>=56&&b.getBoundingClientRect().bottom>=innerHeight-2).length")==5)
    go(pg,'today',x); C(x,pg,'#tab-today [data-act=term][data-k=RPE]'); pg.wait_for_timeout(200)
    ok(S,'phone: tap "effort" explains RPE in plain words',pg.is_visible('#modalHost >> text=how hard a set felt'))
    C(x,pg,'#modalHost [data-act=close]'); go(pg,'more',x)
    ok(S,'phone: More lists profile, library, machine, settings, glossary',all(pg.locator(f'#tab-more {q}').count() for q in ['[data-tab=profile]','[data-tab=library]','[data-tab=machine]','[data-tab=settings]','[data-act=glossary]']))
    # Netlify free-plan badge: a fixed iframe bottom-right. Nothing important may sit under it.
    pg.evaluate("(()=>{const f=document.createElement('iframe');f.id='nl-badge-frame';f.style.cssText='position:fixed;right:0;bottom:0;width:195px;height:64px;border:0;z-index:2147483647;background:red';document.body.appendChild(f)})()"); pg.wait_for_timeout(1500)
    clear=pg.evaluate("[...document.querySelectorAll('#tabs button')].every(b=>{const r=b.getBoundingClientRect();const e=document.elementFromPoint(r.left+r.width*0.8,r.top+r.height/2);return e&&b.contains(e)})")
    ok(S,'phone: Netlify badge never covers the tab bar',clear)
    go(pg,'today',x); C(x,pg,'#tab-today [data-set=done] >> nth=1'); pg.wait_for_timeout(400)
    ok(S,'phone: rest timer Stop/+15s not under the badge',pg.evaluate("['timerStop','timerPlus'].every(id=>{const b=document.getElementById(id),r=b.getBoundingClientRect();const e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return e===b||b.contains(e)})"))
    C(x,pg,'#timerStop'); pg.evaluate("document.getElementById('nl-badge-frame').remove()")
    # tempo: tap to explain (HIIT is timed, so switch to a lifting style first)
    go(pg,'plan',x); pg.wait_for_timeout(200); C(x,pg,'#styleBar [data-s=strength]'); pg.wait_for_timeout(250); C(x,pg,'#modalHost [data-act=do-switch]'); pg.wait_for_timeout(300)
    C(x,pg,'#tab-plan [data-act=tempo-help]'); pg.wait_for_timeout(250)
    if shots: shot(pg,SS+'mobile-tempo-help.png')
    ok(S,'phone: tap a tempo value explains lower-pause-lift',pg.is_visible('#modalHost .tempo-modal') and 'lower' in pg.inner_text('#modalHost .tempo-modal').lower() and 'pause' in pg.inner_text('#modalHost .tempo-modal').lower())
    C(x,pg,'#modalHost [data-act=close]'); pg.wait_for_timeout(150)
    # delete plans on the phone (in-app confirm, real taps)
    go(pg,'plan',x); pg.wait_for_timeout(200)
    nsaved=pg.evaluate("savedPlans(active().id).length")
    C(x,pg,'#tab-plan [data-act=toggle-opts]'); pg.wait_for_timeout(150)
    C(x,pg,'#tab-plan [data-act=del-plan]'); pg.wait_for_timeout(200)
    if shots: shot(pg,SS+'mobile-delete-confirm.png')
    ok(S,'phone: Delete plan shows in-app confirm sheet',pg.is_visible('#confirmHost .cf'))
    OK(pg,x)
    ok(S,'phone: active plan deleted, saved plan takes over',pg.evaluate("!!planOf(active().id)") and pg.evaluate("savedPlans(active().id).length")==max(0,nsaved-1)) if nsaved else None
    while pg.evaluate("!!planOf(active().id)"):
        (C(x,pg,'#tab-plan [data-act=toggle-opts]') if not pg.is_visible('#tab-plan [data-act=del-plan]') else None); C(x,pg,'#tab-plan [data-act=del-plan]'); OK(pg,x)
    ok(S,'phone: last plan deleted, Build-a-plan screen shows',pg.evaluate("!planOf(active().id)") and pg.evaluate("document.querySelector('#tab-plan').innerText.length")>20)
    go(pg,'today',x); pg.wait_for_timeout(200)
    ok(S,'phone: Today copes with no plan',pg.evaluate("document.querySelector('#tab-today').innerText.length")>20)
    go(pg,'settings',x); C(x,pg,'[data-act=theme][data-v=light]'); go(pg,'plan',x); pg.wait_for_timeout(300)
    if shots: shot(pg,SS+'mobile-plan-style-switcher-light.png')
    # Testy M2: short landscape keeps a usable content area
    vp=pg.viewport_size; pg.set_viewport_size({'width':750,'height':342}); pg.wait_for_timeout(300); go(pg,'today',x); pg.wait_for_timeout(300)
    if shots: shot(pg,SS+'mobile-landscape-today.png')
    land=pg.evaluate("(()=>{const h=document.querySelector('header.app'),n=document.getElementById('tabs').getBoundingClientRect();return {sticky:getComputedStyle(h).position,navW:n.width,navH:n.height,bottomFree:innerHeight-(n.width<200?0:n.height)}})()")
    ok(S,'landscape: header scrolls away, tabs are a slim side rail, content gets the full height',land['sticky']=='static' and land['navW']<=100 and land['bottomFree']>=300,land)
    pg.set_viewport_size(vp); pg.wait_for_timeout(200)
    ok(S,'phone: no console/page errors',not ERRS[S],ERRS[S][:3])
    b.close()

# ---------------------------------------------------------------------------------------------
BREAK_GETTER="Object.defineProperty(window,'localStorage',{configurable:true,get:function(){throw new DOMException('The operation is insecure.','SecurityError')}});"
BREAK_SET="Storage.prototype.setItem=function(){throw new DOMException('quota','QuotaExceededError')};"
BREAK_MISSING="try{Object.defineProperty(window,'localStorage',{configurable:true,value:undefined})}catch(e){}"
def suite_resilience(p,eng,url,label):
    S=label; x=Ctx(eng,url,eng=='webkit-iphone')
    b,kw=launch(p,eng)
    for nm,script in [('localStorage getter throws SecurityError',BREAK_GETTER),('localStorage.setItem throws (private mode/quota)',BREAK_SET),('localStorage missing',BREAK_MISSING)]:
        ctx=b.new_context(**kw); ctx.add_init_script(script); pg=ctx.new_page(); key=S+nm; collect(pg,key)
        pg.goto(url); pg.wait_for_timeout(600)
        ok(S,f'[{nm}] app still starts + wizard shown',pg.query_selector('#boot') is None and pg.is_visible('.wiz'))
        wizard(x,pg,name='Priv')
        ok(S,f'[{nm}] wizard builds plan in memory',pg.evaluate("!!active() && !!planOf(active().id)"))
        ok(S,f'[{nm}] banner explains saving is off',pg.is_visible('#storeBanner .banner') and 'Saving is turned off' in pg.inner_text('#storeBanner'))
        go(pg,'today',x); pg.wait_for_timeout(200); C(x,pg,'#tab-today [data-set=done][data-ii="0"][data-si="0"]'); go(pg,'plan',x); pg.wait_for_timeout(200)
        ok(S,f'[{nm}] still usable (Today, style switch)',pg.evaluate("state.sessions[active().id].ex[0].sets[0].done")==True)
        pg.click('#styleBar [data-s=hiit]'); pg.click('#modalHost [data-act=do-switch]'); pg.wait_for_timeout(250)
        ok(S,f'[{nm}] style switch works',pg.evaluate("planOf(active().id).style==='hiit'"))
        ok(S,f'[{nm}] no uncaught errors',not [e for e in ERRS[key] if 'PAGEERR' in e],ERRS[key][:2])
        ctx.close()
    # JavaScript disabled: the static notice must show
    ctx=b.new_context(java_script_enabled=False,**kw); pg=ctx.new_page(); pg.goto(url); pg.wait_for_timeout(400)
    vis=pg.is_visible('#boot'); txt=pg.inner_text('#boot') if vis else ''
    ok(S,'JS disabled: static "app didn\'t start" box visible with iPhone/Mac steps',vis and 'iPhone / iPad' in txt and 'Mac' in txt and "On iPhone/iPad this preview can't run the app. Open the hosted link instead, or open this file on a computer in Chrome/Safari." in txt and 'Add to Home Screen' in txt)
    ok(S,'JS disabled: <noscript> notice shown',pg.is_visible('.boot-ns') and 'JavaScript is turned off' in pg.inner_text('.boot-ns'))
    ok(S,'JS disabled: inert tab bar hidden',not pg.is_visible('#tabs'))
    if SHOTS and eng in('webkit-iphone',) and url.startswith('file'): pg.screenshot(path=SS+'fallback-no-javascript-iphone.png',full_page=True)
    ctx.close()
    # Init failure (script error while loading): boot box stays with the reason
    ctx=b.new_context(**kw); ctx.add_init_script("Object.fromEntries=function(){throw new Error('simulated old-browser failure')};"); pg=ctx.new_page(); pg.goto(url); pg.wait_for_timeout(500)
    ok(S,'script error: boot box stays with readable reason',pg.is_visible('#boot') and pg.is_visible('#boot-err') and (('simulated old-browser failure' in pg.inner_text('#boot-err')) or (eng.startswith('webkit') and pg.inner_text('#boot-err').startswith('Error:'))),pg.inner_text('#boot-err') if pg.is_visible('#boot-err') else '')
    ctx.close()
    # corrupt saved JSON -> starts clean
    ctx=b.new_context(**kw); ctx.add_init_script("try{localStorage.setItem('b52planner.v1','{not json')}catch(e){}"); pg=ctx.new_page(); pg.goto(url); pg.wait_for_timeout(500)
    ok(S,'corrupt saved data: app still starts (fresh wizard)',pg.query_selector('#boot') is None and pg.is_visible('.wiz'))
    ctx.close()
    # saved state with wrong shape -> init error shown, reset button recovers
    ctx=b.new_context(**kw); ctx.add_init_script("try{if(!sessionStorage.getItem('seeded')){localStorage.setItem('b52planner.v1',JSON.stringify({profiles:5,accepted:true,activeId:'x'}));sessionStorage.setItem('seeded','1')}}catch(e){}"); pg=ctx.new_page(); pg.goto(url); pg.wait_for_timeout(500)
    shown=pg.is_visible('#boot-err') and pg.is_visible('#boot-reset')
    ok(S,'bad saved data shape: error + "Reset saved data" button shown',shown,pg.inner_text('#boot-err') if pg.is_visible('#boot-err') else '')
    if shown:
        pg.click('#boot-reset'); pg.wait_for_timeout(700)
        ok(S,'reset button recovers the app',pg.query_selector('#boot') is None and pg.is_visible('.wiz'))
    ctx.close()
    b.close()

def run_engine(p,eng,urls):
    for scheme,url in urls:
        label=f'{eng} · {scheme}'
        print(f'\n=== {label}: main suite ===',flush=True)
        try:
            (suite_mobile if eng in('webkit-iphone','chromium-pixel') else suite_full)(p,eng,url,label)
        except Exception as e:
            ok(label,'SUITE CRASHED',False,repr(e)[:400])
        print(f'=== {label}: resilience ===',flush=True)
        try: suite_resilience(p,eng,url,label)
        except Exception as e: ok(label,'RESILIENCE CRASHED',False,repr(e)[:400])

if __name__=='__main__':
    engs=sys.argv[1:] or ['chromium','firefox','webkit','webkit-iphone','chromium-pixel']
    srv,http_url=serve()
    with sync_playwright() as p:
        for eng in engs: run_engine(p,eng,[('file://',FILE_URL),('http://',http_url)])
    print('\n==== SUMMARY BY SUITE ====')
    agg={}
    for s,n,okk,i in RESULTS: a=agg.setdefault(s,[0,0]); a[0]+=okk; a[1]+=1
    for s,(a,t) in agg.items(): print(f'{s:34s} {a}/{t}')
    fails=[r for r in RESULTS if not r[2]]
    for f in fails: print('FAIL',f)
    json.dump([dict(suite=s,name=n,passed=o,info=i) for s,n,o,i in RESULTS],open(os.path.join(ROOT,'tests','last_results.json'),'w'),indent=1)
    print('TOTAL %d/%d'%(sum(1 for r in RESULTS if r[2]),len(RESULTS)))
    sys.exit(1 if fails else 0)
