#!/usr/bin/env python3
"""Tests the hosted/installable build in deploy/: manifest, icons, service worker, offline reload, iPhone WebKit load.
Run: python3 tests/deploy_test.py [root_dir]   (root_dir defaults to the project folder)"""
import os, sys, json, threading, http.server, functools
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1] if len(sys.argv)>1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D=os.path.join(ROOT,'deploy'); R=[]
def ok(n,c,i=''):
    R.append((n,bool(c))); print(('  PASS ' if c else '  FAIL ')+n+(' — '+str(i) if i else ''))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a,**k): pass
    def guess_type(self,p): return 'application/manifest+json' if p.endswith('.webmanifest') else super().guess_type(p)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=D)); threading.Thread(target=srv.serve_forever,daemon=True).start()
URL='http://127.0.0.1:%d/'%srv.server_address[1]
ok('deploy files exist',all(os.path.exists(os.path.join(D,f)) for f in ['index.html','manifest.webmanifest','sw.js','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','icons/apple-touch-icon.png']))
m=json.load(open(os.path.join(D,'manifest.webmanifest')))
ok('manifest: standalone, black, 192+512+maskable icons, start_url',m['display']=='standalone' and m['background_color']=='#000000' and {i['sizes'] for i in m['icons']}>={'192x192','512x512'} and any(i['purpose']=='maskable' for i in m['icons']) and m['start_url'].endswith('index.html'))
ok('zip exists',os.path.exists(os.path.join(ROOT,'B52-Planner-deploy.zip')))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); ctx=b.new_context(viewport={'width':1280,'height':900}); pg=ctx.new_page()
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL+'index.html'); pg.wait_for_timeout(800)
    ok('hosted: app starts (wizard)',pg.query_selector('#boot') is None and pg.is_visible('.wiz'))
    ok('hosted: manifest + apple tags present',pg.evaluate("!!document.querySelector('link[rel=manifest]') && !!document.querySelector('link[rel=apple-touch-icon]') && document.querySelector('meta[name=apple-mobile-web-app-capable]').content==='yes'"))
    ok('hosted: manifest/icons fetch OK',all(pg.evaluate("u=>fetch(u).then(r=>r.ok)",u) for u in ['manifest.webmanifest','icons/icon-192.png','icons/apple-touch-icon.png','sw.js']))
    ready=pg.evaluate("navigator.serviceWorker.ready.then(r=>!!r.active)"); ok('service worker registered and active',ready)
    pg.wait_for_timeout(800); n=pg.evaluate("caches.keys().then(ks=>caches.open(ks[0]).then(c=>c.keys()).then(k=>k.length))"); ok('assets cached',n>=3,n)
    # finish setup so we can check data survives an offline reload
    pg.check('#w-accept'); pg.click('[data-act=wiz-next]'); pg.fill('#w-name','Offline Tester'); pg.click('[data-act=wiz-next]')
    pg.fill('#w-age','40'); pg.fill('#w-bw','180'); pg.click('[data-act=wiz-next]')
    for _ in range(8):
        if not pg.is_visible('.wiz'): break
        pg.click('[data-act=wiz-next]'); pg.wait_for_timeout(150)
    if pg.is_visible('.wiz'): print('   wizard still open at step',pg.evaluate('WSTEPS[W.i]'),pg.inner_text('#wizErr'))
    pg.wait_for_timeout(300)
    ctx.set_offline(True); pg.reload(); pg.wait_for_timeout(1000)
    ok('OFFLINE reload still runs the app',pg.query_selector('#boot') is None and pg.is_visible('#tabs'))
    ok('OFFLINE: saved profile still there',pg.evaluate("state.profiles.some(p=>p.name==='Offline Tester')"))
    pg.goto(URL); pg.wait_for_timeout(800); ok('OFFLINE: root URL ("/") also works',pg.query_selector('#boot') is None)
    ok('no page errors',not errs,errs[:2]); b.close()
    b=p.webkit.launch(); ctx=b.new_context(**p.devices['iPhone 13']); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(1000)
    ok('iPhone WebKit: hosted app starts + wizard shown',pg.query_selector('#boot') is None and pg.is_visible('.wiz') and not errs,errs[:2])
    ok('iPhone WebKit: apple-touch-icon resolves',pg.evaluate("fetch(document.querySelector('link[rel=apple-touch-icon]').href).then(r=>r.ok)"))
    b.close()
bad=[n for n,c in R if not c]; print('DEPLOY TOTAL %d/%d'%(len(R)-len(bad),len(R))); sys.exit(1 if bad else 0)
