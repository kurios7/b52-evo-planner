#!/usr/bin/env python3
"""Camera rep counter: browser check + phone screenshots (fake camera, no person needed).
Serves deploy/, opens Chromium with a fake camera, loads the real MediaPipe model from deploy/cam/,
then feeds simulated squat landmarks through the app's test hook (window.__b52CamFeed) to drive counting,
the auto-finish sheet, saving into the set log, the rest screen and the next set.
Run: python3 tools/cam_shots.py [live-url]   Screenshots -> screenshots/camera/"""
import os, sys, threading, http.server, functools, json
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D=os.path.join(ROOT,'deploy'); OUT=os.path.join(ROOT,'screenshots','camera'); os.makedirs(OUT,exist_ok=True)
LIVE=sys.argv[1] if len(sys.argv)>1 else None
R=[]
def ok(n,c,i=''):
    R.append((n,bool(c))); print(('  PASS ' if c else '  FAIL ')+n+(' — '+str(i) if i!='' else ''))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a,**k): pass
    def guess_type(self,p):
        if p.endswith('.webmanifest'): return 'application/manifest+json'
        if p.endswith('.wasm'): return 'application/wasm'
        return super().guess_type(p)
if LIVE: URL=LIVE.rstrip('/')+'/'
else:
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=D)); threading.Thread(target=srv.serve_forever,daemon=True).start()
    URL='http://localhost:%d/'%srv.server_address[1]
SETUP="""(()=>{try{wizClose()}catch(e){}; const p=Object.assign(newProfile(),{name:'Jon',level:'intermediate',style:'girvan',days:4,minutes:50,goals:['muscle']});
state.profiles.push(p);state.activeId=p.id;state.accepted=true;state.tipSeen=true;state.plans[p.id]=generatePlan(p,4242);save();setTab('today');render();})()"""
# put a squat-pattern exercise first in today's session so the camera has something to count
FIRST_SQUAT="""(()=>{const p=active(),s=state.sessions[p.id]; const i=s.ex.findIndex(e=>camProfile(e.exId)&&camProfile(e.exId).pattern==='squat');
 if(i<0){ s.ex.unshift({exId:'smith_squat',sets:[{w:95,reps:'',rpe:'',done:false},{w:95,reps:'',rpe:'',done:false},{w:95,reps:'',rpe:'',done:false}]}); const plan=planOf(p.id), d=plan.days.find(d=>d.id===s.dayId); d.items.unshift(Object.assign({},d.items[0],{uid:'camtest',exId:'smith_squat',fmt:'reps',sets:3,lo:8,hi:10,rest:60})); }
 save(); render(); return s.ex.map(e=>e.exId).slice(0,4);})()"""
# simulated side-view squat: knee angle drives a simple skeleton; window.__sim.depth sets the bottom angle
FEED="""(()=>{ const rad=d=>d*Math.PI/180, rot=(v,d)=>{const a=rad(d),c=Math.cos(a),s=Math.sin(a);return {x:v.x*c-v.y*s,y:v.x*s+v.y*c}}, add=(a,v,l)=>({x:a.x+v.x*l,y:a.y+v.y*l}), un=v=>{const n=Math.hypot(v.x,v.y);return {x:v.x/n,y:v.y/n}};
 function skel(knee){ const asp=4/3; const A={x:0.5*asp,y:0.9}, s=(180-knee)*0.45, shin=un({x:Math.sin(rad(s)),y:-Math.cos(rad(s))}), K=add(A,shin,0.2), H=add(K,un(rot({x:-shin.x,y:-shin.y},knee)),0.2), lean=s, S=add(H,{x:Math.sin(rad(lean)),y:-Math.cos(rad(lean))},0.26), E=add(S,{x:0.6,y:0.8},0.12), W=add(E,{x:1,y:0},0.11);
  const lm=Array.from({length:33},()=>({x:0.5,y:0.3,visibility:0.95})); const put=(i,p,dx)=>{lm[i]={x:(p.x+(dx||0))/asp,y:p.y,visibility:0.95}};
  [[11,S],[13,E],[15,W],[23,H],[25,K],[27,A]].forEach(([i,p])=>{put(i,p);put(i+1,p,0.01)}); put(0,{x:S.x+0.03,y:S.y-0.09}); put(31,{x:A.x+0.06,y:A.y+0.02}); put(32,{x:A.x+0.07,y:A.y+0.02}); put(29,{x:A.x-0.03,y:A.y+0.01}); put(30,{x:A.x-0.02,y:A.y+0.01}); return lm; }
 window.__sim={t0:performance.now(),reps:0,depth:85,period:2000,on:true,hold:false};
 window.__b52CamFeed=function(now){ const S=window.__sim; if(!S.on) return null; if(S.hold) return skel(175); const ph=((now-S.t0)%S.period)/S.period; return skel(175+(S.depth-175)*(1-Math.cos(2*Math.PI*ph))/2); };
 })()"""
SHOT=lambda pg,n: pg.screenshot(path=os.path.join(OUT,n))
def wait_for(pg,js,ms=60000,step=250):
    t=0
    while t<ms:
        try:
            if pg.evaluate(js): return True
        except Exception: pass
        pg.wait_for_timeout(step); t+=step
    return False
ARGS=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
    ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,permissions=['camera'])
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    reqs=[]; pg.on('request',lambda r:reqs.append(r.url))
    pg.goto(URL+'index.html'); pg.wait_for_timeout(1200)
    pg.evaluate("navigator.serviceWorker.ready.then(()=>1)"); pg.reload(); pg.wait_for_timeout(1200)
    ok('normal load does not fetch camera files',not any('/cam/' in u for u in reqs),[u for u in reqs if '/cam/' in u][:2])
    pg.evaluate(SETUP); pg.wait_for_timeout(500); print('   first exercises:',pg.evaluate(FIRST_SQUAT)); pg.wait_for_timeout(400)
    nb=pg.evaluate("document.querySelectorAll('#tab-today .cambtn').length"); ok('Today shows camera buttons for trackable exercises',nb>0,nb)
    sz=pg.evaluate("(()=>{const r=document.querySelector('.cambtn').getBoundingClientRect();return [r.width,r.height]})()"); ok('camera button is at least 44x44',sz[0]>=44 and sz[1]>=44,sz)
    nocam=pg.evaluate("[...document.querySelectorAll('#tab-today .exlog')].filter(c=>!c.querySelector('.cambtn')).map(c=>{const s=state.sessions[active().id].ex[+c.dataset.ii];return s.exId+':'+(camProfile(s.exId)?'HAS':'none')})")
    ok('cards without a camera button are exercises with no camera profile',all(x.endswith(':none') for x in nocam),nocam)
    ow=pg.evaluate("document.documentElement.scrollWidth<=innerWidth"); ok('no sideways scroll with the camera column (390 px)',ow)
    pg.evaluate("document.querySelector('#tab-today .exlog').scrollIntoView({block:'start'})"); pg.wait_for_timeout(300); SHOT(pg,'01-today-camera-buttons.png')
    pg.click('#tab-today .exlog[data-ii="0"] .cambtn'); pg.wait_for_timeout(700)
    SHOT(pg,'02-opening-hint.png')
    ok('camera view opens full screen with the privacy note',pg.is_visible('#camHost .camv') and 'Video stays on your phone; nothing is recorded or uploaded.' in pg.inner_text('#camHost'))
    ok('setup hint shown',"6–8 ft away" in pg.inner_text('#camMsg'),pg.inner_text('#camMsg')[:90])
    loaded=wait_for(pg,"CAMS&&!!CAMS.pl&&!!CAMS.stream",90000); ok('MediaPipe model loads from deploy/cam (relative paths)',loaded,pg.evaluate("CAMS&&CAMS.mode"))
    print('   camera files requested:',sorted(set(u.split('/')[-1] for u in reqs if '/cam/' in u)))
    ok('camera stream live (front camera by default)',pg.evaluate("!!CAMS.stream&&CAMS.stream.getVideoTracks()[0].readyState==='live'&&CAMS.facing==='user'"))
    pg.wait_for_timeout(2500)
    ok('no person in the fake video → waiting, "whole body in frame" message',"whole body" in pg.inner_text('#camMsg') and pg.evaluate("CAMS.counter.reps")==0,pg.inner_text('#camMsg'))
    SHOT(pg,'03-body-not-visible.png')
    # simulated squats
    pg.evaluate(FEED); pg.evaluate("window.__sim.t0=performance.now()")
    wait_for(pg,"CAMS.counter.reps>=3",20000); SHOT(pg,'04-counting-skeleton.png')
    tg=pg.evaluate("CAMS.target"); print('   target reps:',tg)
    ok('counts simulated squat reps',pg.evaluate("CAMS.counter.reps")>=3,pg.evaluate("CAMS.counter.reps"))
    # shallow reps -> depth tip
    pg.evaluate("window.__sim.depth=112"); got=wait_for(pg,"document.querySelector('#camMsg.tip')&&/deeper/.test(document.querySelector('#camMsg').textContent)",15000)
    ok('form tip appears for shallow squats',got,pg.inner_text('#camMsg')); SHOT(pg,'05-form-tip.png')
    pg.evaluate("window.__sim.depth=85")
    done=wait_for(pg,"CAMS.counter.reps>=CAMS.target",40000); pg.evaluate("window.__sim.hold=true")
    sheet=wait_for(pg,"CAMS.mode==='sheet'",8000); ok('target reached + stillness → "Set done" sheet',sheet,pg.evaluate("[CAMS.counter.reps,CAMS.target,CAMS.mode]"))
    SHOT(pg,'06-set-done-sheet.png')
    n=pg.evaluate("CAMS.sheetN"); pg.click('[data-cam=splus]'); pg.wait_for_timeout(200)
    ok('count can be adjusted before saving (+ stops the auto-save)',pg.evaluate("CAMS.sheetN")==n+1 and pg.evaluate("CAMS.auto")==0)
    pg.click('[data-cam=save]'); pg.wait_for_timeout(600)
    st=pg.evaluate("(()=>{const x=state.sessions[active().id].ex[0].sets[0];return {reps:x.reps,done:x.done}})()")
    ok('saved into set 1 log entry and ticked',st['reps']==n+1 and st['done'],st)
    ok('set 1 input + checkbox updated on Today',pg.evaluate("document.querySelector('[data-set=reps][data-ii=\"0\"][data-si=\"0\"]').value")==str(n+1) and pg.evaluate("document.querySelector('[data-set=done][data-ii=\"0\"][data-si=\"0\"]').checked"))
    ok('rest timer started (existing timer)',pg.evaluate("!document.getElementById('timer').classList.contains('hidden')"))
    ok('camera moves on to set 2 (rest screen)',pg.evaluate("CAMS.mode==='rest'&&CAMS.restNext&&CAMS.restNext.si===1"),pg.evaluate("CAMS.mode"))
    SHOT(pg,'07-rest-next-set.png')
    pg.click('[data-cam=go]'); pg.wait_for_timeout(400)
    ok('Start now → counting set 2 from 0',pg.evaluate("CAMS.mode==='count'&&CAMS.si===1&&CAMS.counter.reps===0"))
    ok('header shows set 2',"set 2 of" in pg.inner_text('#camSetLbl').lower(),pg.inner_text('#camSetLbl'))
    pg.evaluate("window.__sim.on=false"); pg.wait_for_timeout(1200)
    ok('body leaves the frame mid-set → "Paused" message, counting paused',"Paused" in pg.inner_text('#camMsg'),pg.inner_text('#camMsg')); SHOT(pg,'03b-paused-out-of-frame.png')
    # zero reps refused
    pg.evaluate("window.__sim.on=false"); pg.click('[data-cam=done]'); pg.wait_for_timeout(200); pg.click('[data-cam=save]'); pg.wait_for_timeout(200)
    msg=pg.inner_text('#camSheet'); ok('0 reps refused with the existing message',"Reps can't be 0. Type how many you did, or clear the box." in msg,msg[:80])
    ok('0-rep attempt saved nothing',pg.evaluate("state.sessions[active().id].ex[0].sets[1].reps===''&&!state.sessions[active().id].ex[0].sets[1].done"))
    SHOT(pg,'08-zero-refused.png')
    pg.click('[data-cam=resume]'); pg.wait_for_timeout(200)
    # badge: fake Netlify badge, controls must clear it
    pg.evaluate("(()=>{const f=document.createElement('iframe');f.id='nl-badge-frame';f.style.cssText='position:fixed;right:0;bottom:0;width:195px;height:64px;border:0;z-index:2147483647;background:rgba(255,0,0,.35)';document.body.appendChild(f);badgeWatch();})()"); pg.wait_for_timeout(500)
    HIT="""(()=>{const f=document.getElementById('nl-badge-frame').getBoundingClientRect();return [...document.querySelectorAll('#camHost button, #camHost .cam-priv')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&r.right>f.left&&r.left<f.right&&r.bottom>f.top&&r.top<f.bottom}).map(e=>e.textContent.trim()||e.getAttribute('aria-label'))})()"""
    ok('portrait: no camera control under the badge',not pg.evaluate(HIT),pg.evaluate(HIT))
    pg.evaluate("window.__sim.on=true;window.__sim.hold=false;window.__sim.t0=performance.now()"); pg.wait_for_timeout(2500); SHOT(pg,'09-portrait-with-badge.png')
    pg.set_viewport_size({'width':844,'height':390}); pg.wait_for_timeout(1500); pg.evaluate("badgeWatch()"); pg.wait_for_timeout(1300)
    ok('landscape: no camera control under the badge',not pg.evaluate(HIT),pg.evaluate(HIT)); SHOT(pg,'10-landscape-counting.png')
    pg.evaluate("window.__sim.hold=true"); pg.click('[data-cam=done]'); pg.wait_for_timeout(300); SHOT(pg,'11-landscape-sheet.png')
    ok('landscape: no sheet control under the badge',not pg.evaluate(HIT),pg.evaluate(HIT))
    pg.click('[data-cam=resume]'); pg.set_viewport_size({'width':390,'height':844}); pg.wait_for_timeout(500)
    # flip + sound toggle
    pg.click('[data-cam=sound]'); ok('sound toggle cycles (Counts only)',pg.inner_text('#camSound')=='Counts only'); pg.click('[data-cam=sound]'); ok('… then Muted',pg.inner_text('#camSound')=='Muted'); pg.click('[data-cam=sound]')
    pg.click('[data-cam=flip]'); pg.wait_for_timeout(1500); ok('flip switches to the rear camera',pg.evaluate("CAMS.facing==='environment'&&!!CAMS.stream"))
    # close stops tracks
    pg.evaluate("window.__s=CAMS.stream"); pg.click('[data-cam=close]'); pg.wait_for_timeout(300)
    ok('closing stops every camera track',pg.evaluate("window.__s.getTracks().every(t=>t.readyState==='ended')&&!document.getElementById('camHost')"))
    # hidden tab stops tracks
    pg.click('#tab-today .exlog[data-ii="0"] .cambtn'); wait_for(pg,"CAMS&&!!CAMS.stream",15000); pg.evaluate("window.__s=CAMS.stream")
    pg.evaluate("Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(300)
    ok('hidden tab stops camera tracks',pg.evaluate("window.__s.getTracks().every(t=>t.readyState==='ended')&&!CAMS.stream"))
    pg.evaluate("Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(500)
    ok('coming back offers Resume camera',pg.is_visible('[data-cam=resume-cam]')); pg.click('[data-cam=resume-cam]'); ok('resume restarts the camera',wait_for(pg,"CAMS&&!!CAMS.stream",10000)); pg.click('[data-cam=close]')
    # offline: camera files cached after first use
    pg.wait_for_timeout(1500)
    cached=pg.evaluate("caches.keys().then(ks=>Promise.all(ks.filter(k=>k.indexOf('b52-cam-')===0).map(k=>caches.open(k).then(c=>c.keys()).then(x=>x.map(r=>r.url.split('/').pop())))))")
    ok('camera files saved in their own SW cache',cached and set(['vision_bundle.js','vision_wasm_internal.js','vision_wasm_internal.wasm','pose_landmarker_lite.task'])<=set(cached[0]),cached)
    if not LIVE:
        ctx.set_offline(True); pg.reload(); pg.wait_for_timeout(1500); pg.evaluate("setTab('today');render()"); pg.wait_for_timeout(300)
        pg.click('#tab-today .exlog[data-ii="0"] .cambtn'); ok('OFFLINE: camera + model still load from the cache',wait_for(pg,"CAMS&&!!CAMS.pl&&!!CAMS.stream",60000),pg.evaluate("CAMS&&CAMS.mode")); pg.click('[data-cam=close]'); ctx.set_offline(False)
    ok('no page errors',not errs,errs[:3]); b.close()
    # permission denied
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-fake-device-for-media-stream','--deny-permission-prompts'])
    ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=ctx.new_page(); pg.goto(URL+'index.html'); pg.wait_for_timeout(1000); pg.evaluate(SETUP); pg.evaluate(FIRST_SQUAT); pg.wait_for_timeout(300)
    pg.click('#tab-today .exlog[data-ii="0"] .cambtn'); wait_for(pg,"CAMS&&CAMS.mode==='error'",15000)
    ok('camera denied → friendly message + Log by hand',"Camera access is off" in pg.inner_text('#camMsg') and pg.is_visible('[data-cam=close]'),pg.inner_text('#camMsg')[:80])
    SHOT(pg,'12-permission-denied.png'); pg.click('[data-cam=close]'); ok('… and closes cleanly',pg.evaluate("!document.getElementById('camHost')"))
    b.close()
    # offline single file: no camera button, a note instead
    if not LIVE:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg=b.new_page(viewport={'width':390,'height':844})
        pg.goto('file://'+os.path.join(ROOT,'B52-EVO-Workout-Planner.html')); pg.wait_for_timeout(800); pg.evaluate(SETUP); pg.evaluate(FIRST_SQUAT); pg.wait_for_timeout(300)
        ok('single offline file: no camera buttons',pg.evaluate("document.querySelectorAll('.cambtn').length")==0)
        ok('single offline file: "Camera works in the installed app" note',pg.evaluate("document.querySelectorAll('.camnote').length")>0 and 'Camera rep counting works in the installed app.' in pg.inner_text('#tab-today'))
        pg.evaluate("document.querySelector('.camnote').scrollIntoView({block:'center'})"); SHOT(pg,'13-single-file-note.png'); b.close()
bad=[n for n,c in R if not c]; print('CAMERA TOTAL %d/%d'%(len(R)-len(bad),len(R))); sys.exit(1 if bad else 0)
