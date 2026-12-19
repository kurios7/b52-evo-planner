/* B52 EVO Workout Planner service worker: caches the app after the first visit so it works offline. Cache 112f6660f6 */
var CACHE="b52-planner-112f6660f6";
var CORE=["./","index.html","manifest.webmanifest","icons/icon-192.png","icons/icon-512.png","icons/apple-touch-icon.png","icons/favicon-32.png"];
/* camera rep counter files: NOT downloaded at install (they're ~21 MB). They are cached the first time the camera is used,
   in their own cache that survives app updates (it only changes when these files change). */
var CAMCACHE="b52-cam-49710a6518";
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
