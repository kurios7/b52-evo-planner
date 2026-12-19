#!/usr/bin/env python3
"""iPhone WebKit: the camera files load and the pose model initialises (no camera needed), plus a 320 px shot of the set grid with the camera column.
Run: python3 tools/serve_and_run.py tools/cam_webkit_load.py"""
import sys, os
from playwright.sync_api import sync_playwright
URL=sys.argv[1]; ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SETUP="""(()=>{try{wizClose()}catch(e){}; const p=Object.assign(newProfile(),{name:'Jon',level:'intermediate',style:'girvan',days:4,minutes:50,goals:['muscle']});
state.profiles.push(p);state.activeId=p.id;state.accepted=true;state.tipSeen=true;state.plans[p.id]=generatePlan(p,4242);save();setTab('today');render();})()"""
with sync_playwright() as pw:
    b=pw.webkit.launch(); c=b.new_context(**pw.devices['iPhone 13']); pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(1500)
    r=pg.evaluate("camLoad().then(pl=>{ const cv=document.createElement('canvas'); cv.width=320; cv.height=240; const g=cv.getContext('2d'); g.fillStyle='#777'; g.fillRect(0,0,320,240); const res=pl.detectForVideo(cv,performance.now()); return 'ok: model ready, detect ran, poses='+res.landmarks.length; }).catch(e=>'ERR '+(e&&e.message||e))")
    print('iPhone WebKit model load:',r,'| errors',errs[:2])
    c.close(); c=b.new_context(**{**pw.devices['iPhone SE'],'viewport':{'width':320,'height':640}}); pg=c.new_page(); pg.goto(URL); pg.wait_for_timeout(1200); pg.evaluate(SETUP); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('#tab-today .setgrid.cam').scrollIntoView({block:'center'})"); pg.wait_for_timeout(300)
    pg.screenshot(path=os.path.join(ROOT,'screenshots','camera','14-setgrid-320px.png'))
    print('320 px grid: inputs min width',pg.evaluate("Math.min(...[...document.querySelectorAll('.setgrid.cam input[type=number]')].map(e=>Math.round(e.getBoundingClientRect().width)))"),'cam btn',pg.evaluate("(()=>{const r=document.querySelector('.cambtn').getBoundingClientRect();return [r.width,r.height]})()"))
    b.close()
