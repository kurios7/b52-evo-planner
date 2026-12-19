from playwright.sync_api import sync_playwright
import sys
LIVE=sys.argv[1] if len(sys.argv)>1 else None
src=open('/workspace/b52-planner/tools/round2_check.py').read()
exec(src[src.index('SETUP="""'):src.index('BADGE="""')])
BADGE="""(()=>{if(document.getElementById('nl-badge-frame'))return;const f=document.createElement('iframe');f.id='nl-badge-frame';f.style.cssText='position:fixed;right:0;bottom:0;width:195px;height:64px;border:0;z-index:2147483647;background:rgba(255,0,0,.35)';document.body.appendChild(f);badgeWatch();})()"""
STATE="""(()=>{const all=[...document.querySelectorAll('.nl-inset')];return {n:all.length,hidden:all.filter(e=>{const r=e.getBoundingClientRect();return !(r.height>0&&r.width>0)}).length,styled:[...document.querySelectorAll('[style*="--nl-inset"]')].length}})()"""
base=LIVE or 'file:///workspace/b52-planner/B52-EVO-Workout-Planner.html'
with sync_playwright() as pw:
    b=pw.webkit.launch(); c=b.new_context(**{**pw.devices['iPhone 13'],'viewport':{'width':750,'height':342}}); pg=c.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(base); pg.wait_for_timeout(1500); pg.evaluate(SETUP)
    if not LIVE: pg.evaluate(BADGE)
    pg.wait_for_timeout(1500)
    pg.evaluate("setTab('today');render()"); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelectorAll('#tab-today details.howtop').forEach(d=>d.open=true)"); pg.wait_for_timeout(1200)
    H=pg.evaluate("document.documentElement.scrollHeight")
    for i in range(0,11): pg.evaluate(f"window.scrollTo(0,{H}*{i/10})"); pg.wait_for_timeout(200)
    print('landscape, How-to expanded:',pg.evaluate(STATE))
    pg.evaluate("setTab('plan');render()"); pg.wait_for_timeout(1000)
    print('after switching to Plan (landscape):',pg.evaluate(STATE))
    pg.evaluate("setTab('today');render()"); pg.wait_for_timeout(1000)
    pg.set_viewport_size({'width':390,'height':664}); pg.wait_for_timeout(2000)
    print('rotated to portrait:',pg.evaluate(STATE))
    pg.evaluate("document.querySelectorAll('#tab-today details.howtop').forEach(d=>d.open=false)"); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelectorAll('#tab-today details.howtop').forEach(d=>d.open=true)"); pg.wait_for_timeout(1200)
    st=pg.evaluate(STATE); print('portrait, re-expanded:',st)
    wide=pg.evaluate("[...document.querySelectorAll('#tab-today .setgrid, #tab-today .figscroll, #tab-today .steps')].filter(e=>e.getBoundingClientRect().height>0).map(e=>getComputedStyle(e).marginRight)")
    print('portrait margins on set grids / graphics:',sorted(set(wide)))
    pg.evaluate("window.__mut=0;window.__mo=new MutationObserver(ms=>{window.__mut+=ms.length});window.__mo.observe(document.querySelector('main'),{attributes:true,subtree:true,attributeFilter:['class','style']})")
    pg.wait_for_timeout(5000); print('portrait idle 5 s mutations:',pg.evaluate("window.__mut"))
    pg.set_viewport_size({'width':750,'height':342}); pg.wait_for_timeout(2000)
    print('back to landscape:',pg.evaluate(STATE))
    pg.evaluate("window.__mut=0")
    pg.wait_for_timeout(5000); print('landscape idle 5 s mutations:',pg.evaluate("window.__mut"),'errors',errs)
    b.close()
