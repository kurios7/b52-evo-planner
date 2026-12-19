#!/usr/bin/env python3
"""Build the single-file app: subset + embed fonts, inline all JS/CSS.
Run: python3 build.py  (fontTools needed only to rebuild fonts; cached in src/fonts.css)"""
import os, base64, io, sys, hashlib
ROOT=os.path.dirname(os.path.abspath(__file__)); S=lambda f: os.path.join(ROOT,'src',f)
fontcss=S('fonts.css')
if not os.path.exists(fontcss):
    from fontTools import subset
    from fontTools.ttLib import TTFont
    uni=list(range(0x20,0x7f))+list(range(0xa0,0x100))+[0x2013,0x2014,0x2018,0x2019,0x201c,0x201d,0x2022,0x2026,0x2190,0x2191,0x2192,0x2193,0x2212,0x2248,0x2264,0x2265,0x00d7,0x2605,0x2298,0x2715,0x25b6,0x275a,0x2032,0x00b7,0x2713,0x2714,0x00b2]
    out=[]
    for fam,wt,path in [("Switzer",600,"/workspace/psalms-series/fonts/Switzer-600.ttf"),("Switzer",700,"/workspace/psalms-series/fonts/Switzer-700.ttf"),("Plex Mono",500,"/workspace/psalms-series/editable/fonts/IBMPlexMono-Medium.ttf")]:
        f=TTFont(path); opt=subset.Options(); opt.flavor="woff"; opt.layout_features=["kern","liga","tnum","calt"]; opt.name_IDs=["*"]; opt.notdef_outline=True
        sub=subset.Subsetter(opt); sub.populate(unicodes=uni); sub.subset(f)
        b=io.BytesIO(); f.flavor="woff"; f.save(b)
        out.append(f'@font-face{{font-family:"{fam}";font-weight:{wt};font-style:normal;font-display:swap;src:url(data:font/woff;base64,{base64.b64encode(b.getvalue()).decode()}) format("woff")}}')
        print(fam,wt,len(b.getvalue())//1024,"KB")
    open(fontcss,'w').write("/* Embedded fonts: Switzer (Fontshare, ITF Free Font License) and IBM Plex Mono (SIL OFL 1.1), subset to Latin. */\n"+"\n".join(out))
# ---- icons (monochrome: white "B52" on black) -------------------------------------------------
from PIL import Image, ImageDraw, ImageFont
import json, zipfile, shutil
def icon(size, maskable=False):
    im=Image.new('RGB',(size,size),(0,0,0)); d=ImageDraw.Draw(im)
    pad=0.16 if maskable else 0.07                      # maskable keeps the mark inside the safe zone
    box=size*(1-2*pad); fs=int(size*0.5)
    while True:
        f=ImageFont.truetype("/workspace/psalms-series/fonts/Switzer-700.ttf",fs); l,t,r,bm=d.textbbox((0,0),"B52",font=f)
        if r-l<=box*0.86 or fs<8: break
        fs-=2
    d.text(((size-(r-l))/2-l,(size-(bm-t))/2-t-size*0.045),"B52",font=f,fill=(255,255,255))
    y=int(size*0.5+(bm-t)/2+size*0.03); d.rectangle([ (size-(r-l))/2, y, (size+(r-l))/2, y+max(3,int(size*0.035)) ],fill=(255,255,255))   # underline bar
    return im
def png_bytes(im):
    b=io.BytesIO(); im.save(b,'PNG',optimize=True); return b.getvalue()
icons={'icon-192.png':icon(192),'icon-512.png':icon(512),'icon-maskable-512.png':icon(512,True),'apple-touch-icon.png':icon(180),'favicon-32.png':icon(32)}
touch_uri="data:image/png;base64,"+base64.b64encode(png_bytes(icons['apple-touch-icon.png'])).decode()

head_src=open(S('head.html')).read().replace('/*FONTS*/',open(fontcss).read())
body_src=open(S('body.html')).read()
js="\n".join(open(S(f)).read() for f in ['lib.js','fig.js','app1.js','app2.js','wiz.js','camcore.js','cam.js','app3.js'])
tail="\n<script>\n\"use strict\";\n"+js+"\n</script>\n</body>\n</html>\n"

# 1) the single file: works alone (no manifest/service worker; the icon is inlined for "Add to Home Screen")
single_pwa='<link rel="apple-touch-icon" href="%s">\n<link rel="icon" href="%s">'%(touch_uri,touch_uri)
html=head_src.replace('<!--PWA-->',single_pwa)+body_src+tail
dst=os.path.join(ROOT,'B52-EVO-Workout-Planner.html'); open(dst,'w').write(html)
print("wrote",dst,len(html.encode())//1024,"KB")

# 2) the deploy folder: index.html + manifest + service worker + icons
# camera files (MediaPipe pose, self-hosted, lazy-loaded): vendor/mediapipe -> deploy/cam
CAMDIR=os.path.join(ROOT,'vendor','mediapipe'); CAMFILES=['vision_bundle.js','vision_wasm_internal.js','vision_wasm_internal.wasm','pose_landmarker_lite.task']
ch=hashlib.sha1()
for f in CAMFILES: ch.update(open(os.path.join(CAMDIR,f),'rb').read())
CAMVER=ch.hexdigest()[:10]
VER=hashlib.sha1(html.encode()+CAMVER.encode()).hexdigest()[:10]
D=os.path.join(ROOT,'deploy'); shutil.rmtree(D,ignore_errors=True); os.makedirs(os.path.join(D,'icons'))
deploy_pwa=r'''<script>window.B52_CAM=true;</script>
<link rel="manifest" id="appManifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png">
<script>
/* Offline support: runs only when the page is served over http(s). Safe to fail. */
(function(){ try{ if("serviceWorker" in navigator && /^https?:$/.test(location.protocol)){ window.addEventListener("load",function(){ var base=new URL("./",location.href);
      if(navigator.serviceWorker.controller){ base=new URL("./",navigator.serviceWorker.controller.scriptURL); }
      else if(!/\/$|\.html?$/.test(location.pathname)){ base=new URL("../",location.href); }   // deep path served by the SPA fallback
      var ml=document.getElementById("appManifest"); if(ml) ml.href=new URL("manifest.webmanifest",base).href;
      navigator.serviceWorker.register(new URL("sw.js",base).href,{scope:base.href}).catch(function(){ if(base.href!==new URL("./",location.href).href) navigator.serviceWorker.register("sw.js").catch(function(){}); }); }); } }catch(e){} })();
</script>'''
open(os.path.join(D,'index.html'),'w').write(head_src.replace('<!--PWA-->',deploy_pwa)+body_src+tail)
for n,im in icons.items(): open(os.path.join(D,'icons',n),'wb').write(png_bytes(im))
os.makedirs(os.path.join(D,'cam'))
for f in CAMFILES+['LICENSE-mediapipe.txt']: shutil.copy(os.path.join(CAMDIR,f),os.path.join(D,'cam',f))
manifest={"name":"B52 EVO Workout Planner","short_name":"B52 Planner","description":"Workout planner for the Major Fitness B52 EVO Smith machine. Works offline.",
 "start_url":"./index.html","scope":"./","id":"./index.html","display":"standalone","orientation":"portrait","background_color":"#000000","theme_color":"#000000",
 "icons":[{"src":"icons/icon-192.png","sizes":"192x192","type":"image/png","purpose":"any"},{"src":"icons/icon-512.png","sizes":"512x512","type":"image/png","purpose":"any"},{"src":"icons/icon-maskable-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]}
open(os.path.join(D,'manifest.webmanifest'),'w').write(json.dumps(manifest,indent=2)+"\n")
sw=r"""/* B52 EVO Workout Planner service worker: caches the app after the first visit so it works offline. Cache %s */
var CACHE="b52-planner-%s";
var CORE=["./","index.html","manifest.webmanifest","icons/icon-192.png","icons/icon-512.png","icons/apple-touch-icon.png","icons/favicon-32.png"];
/* camera rep counter files: NOT downloaded at install (they're ~21 MB). They are cached the first time the camera is used,
   in their own cache that survives app updates (it only changes when these files change). */
var CAMCACHE="b52-cam-%s";
var CAM=["cam/vision_bundle.js","cam/vision_wasm_internal.js","cam/vision_wasm_internal.wasm","cam/pose_landmarker_lite.task"];
self.addEventListener("install",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return Promise.all(CORE.map(function(u){ return c.add(u).catch(function(){}); })); }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return (k.indexOf("b52-planner-")===0 && k!==CACHE)||(k.indexOf("b52-cam-")===0 && k!==CAMCACHE); }).map(function(k){ return caches.delete(k); })); }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener("fetch",function(e){
  var r=e.request; if(r.method!=="GET") return;
  var u=new URL(r.url); if(u.origin!==location.origin) return;
  if(u.pathname.indexOf("/.netlify/")===0){                         // host's own scripts (badge): never cache; offline -> empty reply, no page error
    e.respondWith(fetch(r).catch(function(){ return new Response(null,{status:204}); })); return;
  }
  if(u.pathname.indexOf("/cam/")>=0 && u.pathname.indexOf(new URL("cam/",self.registration.scope).pathname)===0){   // camera files: cache first, fill on first use
    e.respondWith(caches.open(CAMCACHE).then(function(c){ return c.match(r,{ignoreSearch:true}).then(function(hit){ return hit||fetch(r).then(function(res){ if(res&&res.ok) c.put(r,res.clone()); return res; }); }); })
      .catch(function(){ return new Response(null,{status:504}); })); return;
  }
  e.respondWith(
    caches.match(r,{ignoreSearch:true}).then(function(hit){
      var net=fetch(r).then(function(res){ if(res&&res.ok){ var cp=res.clone(); caches.open(CACHE).then(function(c){ c.put(r,cp); }); } return res; });
      if(hit){ net.catch(function(){}); return hit; }                 // cached copy first; refresh quietly for next time
      return net.catch(function(){
        if(r.mode==="navigate") return caches.match("index.html");
        var m=u.pathname.match(/(manifest\.webmanifest|sw\.js)$/);          // relative links resolved under a deep path: answer with the app's own file
        if(m) return caches.match(new URL(m[1],self.registration.scope).href).then(function(f){ return f||new Response(null,{status:204}); });
        return new Response(null,{status:204});
      });
    })
  );
});
self.addEventListener("message",function(e){                         // after the camera first works: make sure every camera file is saved for offline use
  if(e.data&&e.data.type==="cache-cam") e.waitUntil(caches.open(CAMCACHE).then(function(c){ return Promise.all(CAM.map(function(f){ var u=new URL(f,self.registration.scope).href; return c.match(u).then(function(h){ return h||c.add(u).catch(function(){}); }); })); }));
});
"""%(VER,VER,CAMVER)
open(os.path.join(D,'sw.js'),'w').write(sw)
open(os.path.join(D,'_headers'),'w').write("/sw.js\n  Cache-Control: no-cache\n/index.html\n  Cache-Control: no-cache\n/manifest.webmanifest\n  Content-Type: application/manifest+json\n/cam/*\n  Cache-Control: public, max-age=86400\n")
open(os.path.join(D,'.nojekyll'),'w').write("")
zp=os.path.join(ROOT,'B52-Planner-deploy.zip')
with zipfile.ZipFile(zp,'w',zipfile.ZIP_DEFLATED) as z:
    for dp,_,fs in os.walk(D):
        for f in sorted(fs): full=os.path.join(dp,f); z.write(full,os.path.join('deploy',os.path.relpath(full,D)))
print("wrote",D,"and",zp,"cache",VER)
