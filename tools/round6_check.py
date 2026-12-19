from playwright.sync_api import sync_playwright
import sys, re
LIVE=sys.argv[1] if len(sys.argv)>1 else None
src=open('/workspace/b52-planner/tools/round2_check.py').read()
exec(src[src.index('SETUP="""'):src.index('BADGE="""')]); exec(src[src.index('AUDIT="""'):src.index('HIT="""')])
BADGE="""(()=>{if(document.getElementById('nl-badge-frame'))return;const f=document.createElement('iframe');f.id='nl-badge-frame';f.style.cssText='position:fixed;right:0;bottom:0;width:195px;height:64px;border:0;z-index:2147483647;background:rgba(255,0,0,.35)';document.body.appendChild(f);badgeWatch();})()"""
base=LIVE or 'file:///workspace/b52-planner/B52-EVO-Workout-Planner.html'
with sync_playwright() as pw:
    b=pw.webkit.launch(); c=b.new_context(**{**pw.devices['iPhone 13'],'viewport':{'width':750,'height':342}}); pg=c.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(base); pg.wait_for_timeout(1500); pg.evaluate(SETUP)
    if not LIVE: pg.evaluate(BADGE)
    pg.wait_for_timeout(1500)
    pg.evaluate("setTab('today');render()"); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelectorAll('#tab-today details.howtop').forEach(d=>d.open=true)"); pg.wait_for_timeout(1500)
    print('expanded cards:',pg.evaluate("[...document.querySelectorAll('#tab-today .card.exlog')].map(e=>Math.round(e.getBoundingClientRect().height)+'px'+(e.classList.contains('nl-inset')?' INSET':'')).join(', ')"))
    hits=[]
    H=pg.evaluate("document.documentElement.scrollHeight")
    for i in range(0,21):
        pg.evaluate(f"window.scrollTo(0,{H}*{i/20})"); pg.wait_for_timeout(250)
        for x in pg.evaluate(AUDIT): hits.append(f'{i/20}: {x}')
        if i in (4,8,12): pg.screenshot(path=f'/workspace/b52-planner/screenshots/round3/r6-land-today-expanded-{i}.png')
    print('badge overlaps with How-to expanded:',sorted(set(hits)) or 'none')
    # widths of cards
    print('card widths:',pg.evaluate("[...new Set([...document.querySelectorAll('#tab-today .card.exlog')].map(e=>Math.round(e.getBoundingClientRect().width)))].join(',')"), 'inset now:', pg.evaluate("[...document.querySelectorAll('.nl-inset')].map(e=>e.className.replace(' nl-inset','')+':'+Math.round(e.getBoundingClientRect().width)).join(', ')"))
    pg.evaluate("window.__mut=0;window.__mo=new MutationObserver(ms=>{window.__mut+=ms.length});window.__mo.observe(document.querySelector('main'),{attributes:true,subtree:true,attributeFilter:['class','style']})")
    pg.wait_for_timeout(5000); print('idle 5 s mutations (expanded):',pg.evaluate("window.__mut"),'errors',errs)
    b.close()
