"""Round 2 checks: badge clearance (clip-aware) in landscape/320, tempo/effort hit boxes, deep-path offline (root and /repo/ subpath)."""
from playwright.sync_api import sync_playwright
import os, threading, http.server, functools, shutil, sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT=ROOT+'/screenshots/round2/'
LIVE=sys.argv[1] if len(sys.argv)>1 else None
# local static server with SPA fallback, serving deploy/ at / and at /repo/
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self,path):
        p=path.split('?')[0]
        if p.startswith('/repo/'): p=p[5:]
        elif p=='/repo': p='/'
        full=os.path.join(ROOT,'deploy',p.lstrip('/'))
        if os.path.isdir(full) and os.path.exists(os.path.join(full,'index.html')): full=os.path.join(full,'index.html')
        if not os.path.exists(full): full=os.path.join(ROOT,'deploy','index.html')
        return full
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8765),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
SETUP="""(()=>{try{wizClose()}catch(e){}; const p=Object.assign(newProfile(),{name:'Jon',level:'intermediate',style:'girvan',days:4,minutes:50,goals:['muscle']});
state.profiles.push(p);state.activeId=p.id;state.accepted=true;state.tipSeen=true;state.plans[p.id]=generatePlan(p,4242);save();setTab('today');render();})()"""
BADGE="""(()=>{if(document.getElementById('nl-badge-frame'))return;const f=document.createElement('iframe');f.id='nl-badge-frame';f.style.cssText='position:fixed;right:0;bottom:0;width:195px;height:64px;border:0;z-index:2147483647;background:rgba(255,0,0,.35)';document.body.appendChild(f);badgeWatch();})()"""
AUDIT="""(()=>{const f=document.getElementById('nl-badge-frame');if(!f)return [];const F=f.getBoundingClientRect();const bad=[];
const els=document.querySelectorAll('main button, main input, main select, main textarea, main a, main summary, main label.check, main [data-act], nav.tabs button, .timer button, .wiz-nav button');
els.forEach(b=>{let r=b.getBoundingClientRect();if(!r.width||!r.height)return;let top=r.top,bot=r.bottom,left=r.left,right=r.right;let a=b.parentElement;
while(a&&a!==document.documentElement){const cs=getComputedStyle(a);if(/(auto|scroll|hidden)/.test(cs.overflowY+cs.overflowX)){const q=a.getBoundingClientRect();top=Math.max(top,q.top);bot=Math.min(bot,q.bottom);left=Math.max(left,q.left);right=Math.min(right,q.right)}a=a.parentElement}
top=Math.max(top,0);bot=Math.min(bot,innerHeight);const tb=document.getElementById('tabs'),tr=tb.getBoundingClientRect();if(getComputedStyle(tb).position==='fixed'){if(tr.width>innerWidth/2)bot=Math.min(bot,tr.top);else right=Math.min(right,innerWidth)}
const cx=(left+right)/2,cy=(top+bot)/2;if(bot-top>=2){const e=document.elementFromPoint(cx,cy);if(!(e&&(e===b||b.contains(e)||b.contains(e.parentElement)&&e.closest('label')===b)))return;}if(bot-top<2||right-left<2)return;
if(right>F.left+1&&left<F.right&&bot>F.top+1&&top<F.bottom){bad.push((b.textContent||b.getAttribute('aria-label')||b.tagName).trim().slice(0,30)+' '+JSON.stringify([Math.round(left),Math.round(top),Math.round(right-left),Math.round(bot-top)]))}});
return bad})()"""
HIT="""(()=>{const out=[];document.querySelectorAll('.tempo-link').forEach(b=>{const r=b.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;let ok=0,n=0;for(let y=r.top+2;y<r.bottom-1;y+=2){const e=document.elementFromPoint(r.left+r.width/2,y);n++;if(e&&(e===b||b.contains(e)))ok++}
out.push([b.textContent.trim().slice(0,18),Math.round(r.height),Math.round(ok*2)])});return out})()"""
res={}
base=LIVE or 'http://127.0.0.1:8765/'
with sync_playwright() as pw:
    for eng,dev,vp,label in [('webkit','iPhone 13',{'width':750,'height':342},'land'),('webkit','iPhone SE',None,'se'),('webkit','iPhone 13',None,'iphone')]:
        b=pw.webkit.launch(); d=dict(pw.devices[dev])
        if vp: d['viewport']=vp
        c=b.new_context(**d); pg=c.new_page(); pg.goto(base); pg.wait_for_timeout(800); pg.evaluate(SETUP)
        if not LIVE: pg.evaluate(BADGE)
        pg.wait_for_timeout(1500)
        hits=[]
        for tab in ['today','plan','more','progress','history']:
            pg.evaluate(f"setTab('{tab}');render()"); pg.wait_for_timeout(300)
            H_=pg.evaluate("document.documentElement.scrollHeight")
            for frac in [0,0.25,0.5,0.75,1]:
                pg.evaluate(f"window.scrollTo(0,{H_}*{frac})"); pg.wait_for_timeout(150)
                for x in pg.evaluate(AUDIT): hits.append(f'{tab}@{frac}: {x}')
                if tab=='today':
                    pg.screenshot(path=OUT+f'{label}-{tab}-{frac}.png') if frac in (0,0.5) else None
        res[label+' badge overlaps']=sorted(set(hits)) or 'none'
        pg.evaluate("setTab('today');render();window.scrollTo(0,0)"); pg.wait_for_timeout(300)
        pg.evaluate("document.querySelector('#tab-today .tempo-link').scrollIntoView({block:'center'})"); pg.wait_for_timeout(200)
        res[label+' tempo/effort hit [text, box h, tappable h]']=pg.evaluate(HIT)
        pg.locator('#tab-today .exlog').first.screenshot(path=OUT+f'{label}-tempo-hit.png')
        b.close()
    # deep path offline
    b=pw.webkit.launch()
    for root in ['http://127.0.0.1:8765/','http://127.0.0.1:8765/repo/']:
        c=b.new_context(**pw.devices['iPhone 13']); pg=c.new_page(); errs=[]
        pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None); pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
        pg.goto(root); pg.wait_for_timeout(2500)
        scope=pg.evaluate("navigator.serviceWorker.getRegistration().then(r=>r&&r.scope)")
        c.set_offline(True); errs.clear()
        resp=pg.goto(root+'some/deep'); pg.wait_for_timeout(2500)
        res['offline deep '+root]={'status':resp.status,'app':pg.evaluate("!!document.querySelector('#tabs')"),'manifest':pg.evaluate("document.getElementById('appManifest').href"),'scope':scope,'errors':errs}
        c.close()
    b.close()
srv.shutdown()
for k,v in res.items(): print(k,'=>',v)
