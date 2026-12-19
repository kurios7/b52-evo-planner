#!/usr/bin/env python3
"""Hosted build: with the camera column on Today, no control may sit under the Netlify badge (landscape, 320 px, iPhone), and the inset logic stays idle.
Run: python3 tools/serve_and_run.py tools/cam_badge_check.py   (or pass a live URL; the live site has the real badge)"""
import sys
from playwright.sync_api import sync_playwright
URL=sys.argv[1]; LIVE='127.0.0.1' not in URL
SETUP="""(()=>{try{wizClose()}catch(e){}; const p=Object.assign(newProfile(),{name:'Jon',level:'intermediate',style:'girvan',days:4,minutes:50,goals:['muscle']});
state.profiles.push(p);state.activeId=p.id;state.accepted=true;state.tipSeen=true;state.plans[p.id]=generatePlan(p,4242);save();setTab('today');render();})()"""
BADGE="""(()=>{if(document.getElementById('nl-badge-frame'))return;const f=document.createElement('iframe');f.id='nl-badge-frame';f.style.cssText='position:fixed;right:0;bottom:0;width:195px;height:64px;border:0;z-index:2147483647;background:rgba(255,0,0,.35)';document.body.appendChild(f);badgeWatch();})()"""
HIT="""(()=>{const f=document.getElementById('nl-badge-frame'); if(!f) return ['no badge']; const F=f.getBoundingClientRect();
 return [...document.querySelectorAll('#tab-today button, #tab-today input, #tab-today select')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&r.right>F.left+1&&r.left<F.right&&r.bottom>F.top+1&&r.top<F.bottom}).map(e=>e.className+'|'+(e.getAttribute('aria-label')||e.textContent.trim()).slice(0,30))})()"""
bad=0
with sync_playwright() as pw:
    b=pw.webkit.launch()
    for name,vp in [('landscape',{'width':750,'height':342}),('320',{'width':320,'height':640}),('iphone',{'width':390,'height':664})]:
        c=b.new_context(**{**pw.devices['iPhone 13'],'viewport':vp}); pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(URL); pg.wait_for_timeout(1500); pg.evaluate(SETUP)
        if not LIVE: pg.evaluate(BADGE)
        pg.wait_for_timeout(1500); n=pg.evaluate("document.querySelectorAll('#tab-today .cambtn').length")
        H=pg.evaluate("document.documentElement.scrollHeight"); hits=set()
        if name=='landscape':                                 # landscape: the inset logic must keep every control clear at every scroll position
            for i in range(0,41):
                pg.evaluate(f"window.scrollTo(0,{H}*{i/40})"); pg.wait_for_timeout(120); hits.update(pg.evaluate(HIT))
        else:                                                 # portrait: content scrolls under the fixed badge; it must be able to scroll clear (bottom padding)
            pg.evaluate("window.scrollTo(0,document.documentElement.scrollHeight)"); pg.wait_for_timeout(400); hits.update(pg.evaluate(HIT))
        ow=pg.evaluate("document.documentElement.scrollWidth-innerWidth")
        pg.evaluate("window.__mut=0;new MutationObserver(ms=>{window.__mut+=ms.length}).observe(document.querySelector('main'),{attributes:true,subtree:true,attributeFilter:['class','style']})"); pg.wait_for_timeout(4000)
        idle=pg.evaluate("window.__mut")
        print(name,'camera buttons:',n,'| controls under badge:',sorted(hits) or 'none','| sideways overflow px:',ow,'| idle mutations 4 s:',idle,'| errors',errs)
        if hits or ow>0 or idle or errs or not n: bad+=1
        c.close()
    b.close()
print('CAM BADGE CHECK', 'OK' if not bad else 'FAIL'); sys.exit(1 if bad else 0)
