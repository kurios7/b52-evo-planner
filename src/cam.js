/* =====================================================================
   CAMERA REP COUNTER — UI. Opens from the camera button on a set (Today).
   MediaPipe Pose Landmarker (lite) runs on the phone; files are self-hosted
   in cam/ (relative paths) and loaded only the first time the camera is used.
   Video stays on the phone; nothing is recorded or uploaded.
   ===================================================================== */
const CAM_PRIVACY="Video stays on your phone; nothing is recorded or uploaded.";
function camAvailable(){ return window.B52_CAM===true&&/^https?:$/.test(location.protocol)&&!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)&&window.isSecureContext!==false; }
function camIcon(){ return '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M4 7h3l2-2.5h6L17 7h3v12H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter"/><circle cx="12" cy="13" r="3.6" fill="none" stroke="currentColor" stroke-width="2"/></svg>'; }
/** per-set button (only for exercises with a camera profile, only where the camera can run) */
function camBtn(exId,ii,si,it){ const pr=camProfile(exId); if(!pr||!camAvailable()) return "";
  const timed=it.fmt==="timed";
  return '<button type="button" class="cambtn" data-act="cam" data-ii="'+ii+'" data-si="'+si+'" data-tg="'+(timed?0:(it.hi||0))+'" data-lo="'+(timed?0:(it.lo||it.hi||0))+'" aria-label="Count set '+(si+1)+' with the camera'+(pr.mode==="count"?" (count only)":"")+'">'+camIcon()+'</button>'; }
function camCol(exId){ return !!camProfile(exId)&&camAvailable(); }
function camNote(exId){ return camProfile(exId)&&window.B52_CAM!==true?'<p class="camnote small muted">Camera rep counting works in the installed app.</p>':""; }

let CAMS=null;            // the open camera session
let camLib=null;          // promise of the PoseLandmarker (loaded once)
function camBase(){ try{ if(navigator.serviceWorker&&navigator.serviceWorker.controller) return new URL("./",navigator.serviceWorker.controller.scriptURL).href; }catch(e){} return new URL("./",location.href).href; }
function camLoadScript(src){ return new Promise((res,rej)=>{ if(window.Vision&&window.Vision.PoseLandmarker) return res(window.Vision);
  const s=document.createElement("script"); s.src=src; s.async=true; const to=setTimeout(()=>rej(new Error("timeout")),45000);
  s.onload=()=>{ clearTimeout(to); window.Vision&&window.Vision.PoseLandmarker?res(window.Vision):rej(new Error("no Vision")); }; s.onerror=()=>{ clearTimeout(to); s.remove(); rej(new Error("load")); };
  document.head.appendChild(s); }); }
function camLoad(){
  if(camLib) return camLib;
  const b=camBase();
  camLib=camLoadScript(new URL("cam/vision_bundle.js",b).href).then(V=>V.FilesetResolver.forVisionTasks(new URL("cam",b).href).then(fs=>{
    const opt=(d)=>({baseOptions:{modelAssetPath:new URL("cam/pose_landmarker_lite.task",b).href,delegate:d},runningMode:"VIDEO",numPoses:1,minPoseDetectionConfidence:0.5,minPosePresenceConfidence:0.5,minTrackingConfidence:0.5});
    return V.PoseLandmarker.createFromOptions(fs,opt("GPU")).catch(()=>V.PoseLandmarker.createFromOptions(fs,opt("CPU")));
  })).then(pl=>{ try{ if(navigator.serviceWorker&&navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({type:"cache-cam"}); }catch(e){} return pl; });
  camLib.catch(()=>{ camLib=null; });   // allow a retry
  return camLib;
}
function camSay(txt,isTip){ if(!CAMS) return; const m=state.camSound||"all"; if(m==="off"||(isTip&&m!=="all")) return;
  try{ const ss=window.speechSynthesis; if(!ss) return; if(!isTip) ss.cancel(); const u=new SpeechSynthesisUtterance(String(txt)); u.rate=isTip?1.05:1.15; u.lang="en-US"; ss.speak(u); }catch(e){} }
function camBuzz(ms){ try{ if(navigator.vibrate) navigator.vibrate(ms); }catch(e){} }
function camSessionSet(ii,si){ const p=active(), s=p&&state.sessions[p.id]; return s&&s.ex[ii]&&s.ex[ii].sets[si]?{p:p,s:s,se:s.ex[ii],x:s.ex[ii].sets[si]}:null; }

function camOpen(ii,si,btn){
  if(!camAvailable()){ toast("Camera works in the installed app."); return; }
  const ss=camSessionSet(ii,si); if(!ss) return;
  const prof=camProfile(ss.se.exId); if(!prof) return;
  try{ if(window.speechSynthesis){ const u=new SpeechSynthesisUtterance(" "); u.volume=0; window.speechSynthesis.speak(u); } }catch(e){}   // unlock speech inside the tap (iOS)
  CAMS={ii:ii,si:si,prof:prof,target:+(btn&&btn.dataset.tg)||0,lo:+(btn&&btn.dataset.lo)||0,facing:CAMS&&CAMS.facing||"user",stream:null,raf:0,counter:new RepCounter(prof),gate:camCueGate(),
    mode:"loading",lastT:-1,tipUntil:0,tip:"",lostShown:false,sheet:null,restNext:null,pl:null,vidT:-1};
  document.body.classList.add("cam-open");
  const host=document.createElement("div"); host.id="camHost"; document.body.appendChild(host);
  host.innerHTML='<div class="camv" role="dialog" aria-modal="true" aria-label="Camera rep counter">'+
    '<video id="camVid" playsinline muted autoplay></video><canvas id="camCv" aria-hidden="true"></canvas><div class="cam-scrim" aria-hidden="true"></div>'+
    '<div class="cam-top"><div class="cam-title"><div class="cam-k mono" id="camSetLbl"></div><div class="cam-n" id="camExName"></div></div>'+
      '<div class="cam-tools"><button type="button" class="cam-b" data-cam="flip" aria-label="Switch camera">Flip</button><button type="button" class="cam-b" data-cam="sound" id="camSound"></button><button type="button" class="cam-b cam-x" data-cam="close" aria-label="Close camera">✕</button></div></div>'+
    '<div class="cam-mid"><div class="cam-count" id="camCount" aria-live="polite">0</div><div class="cam-of mono" id="camOf"></div></div>'+
    '<div class="cam-msg" id="camMsg" role="status"></div>'+
    '<div class="cam-bot"><div class="cam-ctl"><button type="button" class="cam-b big" data-cam="minus" aria-label="One rep less">−</button><button type="button" class="cam-b big primary" data-cam="done">Done</button><button type="button" class="cam-b big" data-cam="plus" aria-label="One rep more">+</button></div>'+
      '<p class="cam-priv">'+esc(CAM_PRIVACY)+'</p></div>'+
    '<div class="cam-sheet hidden" id="camSheet"></div></div>';
  host.addEventListener("click",camClick);
  camLabels(); camSoundLbl();
  camMsg(esc(prof.p.hint)+(prof.mode==="count"?"<br><b>Count only.</b> No form tips for this move.":"")+'<br><span class="cam-dim">Starting camera…</span>',"hint");
  camStart();
}
function camLabels(){ if(!CAMS) return; const ss=camSessionSet(CAMS.ii,CAMS.si); if(!ss) return;
  const ex=EX[ss.se.exId]; $("#camExName").textContent=ex.n;
  $("#camSetLbl").textContent="Set "+(CAMS.si+1)+" of "+ss.se.sets.length+(CAMS.prof.mode==="count"?" · count only":"");
  $("#camOf").textContent=CAMS.target?"of "+(CAMS.lo&&CAMS.lo!==CAMS.target?CAMS.lo+"–":"")+CAMS.target+" reps":"reps";
  $("#camCount").textContent=CAMS.counter.reps; }
function camSoundLbl(){ const m=state.camSound||"all", b=$("#camSound"); if(!b) return; b.textContent=m==="all"?"Sound on":m==="count"?"Counts only":"Muted"; b.setAttribute("aria-label","Sound: "+b.textContent+". Tap to change."); }
function camMsg(html,kind){ const m=$("#camMsg"); if(!m) return; m.innerHTML=html||""; m.className="cam-msg"+(kind?" "+kind:""); m.hidden=!html; }
async function camStart(){
  const C=CAMS; if(!C) return;
  camStopTracks();
  let stream;
  try{ stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:C.facing,width:{ideal:640},height:{ideal:480}}}); }
  catch(err){ if(CAMS!==C) return;
    const denied=err&&(err.name==="NotAllowedError"||err.name==="SecurityError"||err.name==="PermissionDeniedError");
    C.mode="error";
    camMsg(denied?"<b>Camera access is off.</b> To count reps with the camera, allow the camera for this site (iPhone: Settings → Safari → Camera, or the aA menu → Website Settings). You can still log reps by hand.":
      "<b>No camera found or it's busy.</b> Close other apps using the camera and try again, or log reps by hand.","err");
    camSheetHtml('<div class="row actions"><button type="button" class="cam-b big primary" data-cam="close">Log by hand</button><button type="button" class="cam-b big" data-cam="retry">Try again</button></div>');
    return; }
  if(CAMS!==C){ stream.getTracks().forEach(t=>t.stop()); return; }
  C.stream=stream; const v=$("#camVid"); v.srcObject=stream; v.classList.toggle("mirror",C.facing==="user"); $("#camCv").classList.toggle("mirror",C.facing==="user");
  try{ await v.play(); }catch(e){}
  if(!C.pl){ camMsg(esc(C.prof.p.hint)+'<br><span class="cam-dim">Loading body tracking… (first time only)</span>',"hint");
    try{ C.pl=await camLoad(); }catch(err){ if(CAMS!==C) return; C.mode="error";
      camMsg(navigator.onLine===false?"<b>Body tracking needs a connection the first time.</b> Connect once, open the camera, and after that it works offline.":"<b>Body tracking couldn't start on this browser.</b> Log reps by hand for now.","err");
      camSheetHtml('<div class="row actions"><button type="button" class="cam-b big primary" data-cam="close">Log by hand</button><button type="button" class="cam-b big" data-cam="retry">Try again</button></div>');
      return; } }
  if(CAMS!==C) return;
  if(C.mode!=="rest"&&C.mode!=="sheet") C.mode="count";
  camMsg(esc(C.prof.p.hint),"hint"); C.tipUntil=performance.now()+3500; C.tip="";
  cancelAnimationFrame(C.raf); C.raf=requestAnimationFrame(camLoop);
}
function camStopTracks(){ if(CAMS&&CAMS.stream){ CAMS.stream.getTracks().forEach(t=>{ try{ t.stop(); }catch(e){} }); CAMS.stream=null; const v=$("#camVid"); if(v) v.srcObject=null; } }
function camLoop(){
  const C=CAMS; if(!C||!C.stream) return;
  C.raf=requestAnimationFrame(camLoop);
  const v=$("#camVid"); if(!v||v.readyState<2||!C.pl) return;
  if(v.currentTime===C.vidT) return; C.vidT=v.currentTime;
  const now=performance.now(); if(now<=C.lastT) return; C.lastT=now;
  let res; try{ res=window.__b52CamFeed?{landmarks:[window.__b52CamFeed(now)].filter(Boolean)}:C.pl.detectForVideo(v,now); }catch(e){ return; }   // __b52CamFeed: test hook (simulated landmarks)
  const lm=res&&res.landmarks&&res.landmarks[0]||null;
  camDraw(lm,v);
  if(C.mode!=="count") return;
  const r=C.counter.update(lm,now,(v.videoWidth||4)/(v.videoHeight||3));
  if(r.event==="rep"){ $("#camCount").textContent=r.reps; const c=$("#camCount"); c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump"); camSay(r.reps); camBuzz(40);
    if(r.cue&&C.gate(r.cue,now)){ C.tip=r.cue; C.tipUntil=now+3200; camMsg(esc(r.cue),"tip"); setTimeout(()=>{ if(CAMS===C) camSay(r.cue,true); },650); } }
  if(r.visible&&!C.seen){ C.seen=true; if(!C.tip) camMsg("",""); }
  if(!C.seen){ if(!C.waitShown){ C.waitShown=true; camMsg(esc(C.prof.p.hint)+"<br><b>Waiting for you to step into frame.</b>","hint"); } }
  else if(!r.visible&&(r.lostMs||0)>400){ if(!C.lostShown){ C.lostShown=true; camMsg("<b>Paused.</b> Step back so your whole body is in frame.","lost"); } }
  else if(C.lostShown&&r.visible){ C.lostShown=false; camMsg("",""); }
  else if(C.tip&&now>C.tipUntil){ C.tip=""; camMsg("",""); }
  // auto-finish: target reached (or the low end of a range plus a longer pause), then stillness or stepping away
  const n=C.counter.reps, still=C.counter.stillFor(now), away=!r.visible&&(r.lostMs||0)>=1500;
  if(n>0&&r.phase!=="active"&&((C.target&&n>=C.target&&(still>=1500||away))||(C.lo&&n>=C.lo&&(still>=4000||away&&(r.lostMs||0)>=4000)))) camFinish(true);
}
function camDraw(lm,v){
  const cv=$("#camCv"); if(!cv) return; const W=cv.clientWidth, H=cv.clientHeight, dpr=Math.min(2,window.devicePixelRatio||1);
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){ cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); }
  const g=cv.getContext("2d"); g.setTransform(dpr,0,0,dpr,0,0); g.clearRect(0,0,W,H); if(!lm) return;
  const vw=v.videoWidth||640, vh=v.videoHeight||480, sc=Math.max(W/vw,H/vh), ox=(W-vw*sc)/2, oy=(H-vh*sc)/2;
  const P=i=>({x:ox+lm[i].x*vw*sc,y:oy+lm[i].y*vh*sc,v:lm[i].visibility==null?1:lm[i].visibility});
  g.lineCap="round"; g.lineWidth=5; g.strokeStyle="rgba(0,229,255,.9)";
  CAM_BONES.forEach(b=>{ const a=P(b[0]), c=P(b[1]); if(a.v<0.4||c.v<0.4) return; g.beginPath(); g.moveTo(a.x,a.y); g.lineTo(c.x,c.y); g.stroke(); });
  g.fillStyle="#ffd400"; [11,12,13,14,15,16,23,24,25,26,27,28].forEach(i=>{ const a=P(i); if(a.v<0.4) return; g.beginPath(); g.arc(a.x,a.y,6,0,Math.PI*2); g.fill(); });
}
function camSheetHtml(html){ const sh=$("#camSheet"); if(!sh) return; sh.innerHTML=html||""; sh.classList.toggle("hidden",!html); }
/* the "set done" sheet: adjust the count, then save. Auto-saves after a short countdown unless touched. */
function camFinish(auto){
  const C=CAMS; if(!C||C.mode==="sheet") return; C.mode="sheet"; C.sheetN=C.counter.reps; C.auto=auto?4:0;
  camRenderSheet(); clearInterval(C.autoId);
  if(auto){ camSay("Set done"); C.autoId=setInterval(()=>{ if(CAMS!==C||C.mode!=="sheet"){ clearInterval(C.autoId); return; } C.auto--; if(C.auto<=0){ clearInterval(C.autoId); camSave(); } else camRenderSheet(); },1000); }
}
function camRenderSheet(err){ const C=CAMS; if(!C) return;
  camSheetHtml('<div class="kicker">Set '+(C.si+1)+' done</div><div class="cam-adj"><button type="button" class="cam-b big" data-cam="sminus" aria-label="One rep less">−</button>'+
    '<div class="cam-sn"><span class="cam-sbig" id="camSN">'+C.sheetN+'</span><span class="mono">reps</span></div><button type="button" class="cam-b big" data-cam="splus" aria-label="One rep more">+</button></div>'+
    '<p class="cam-err" role="alert"'+(err?'':' hidden')+'>'+esc(err||"")+'</p>'+
    '<div class="cam-acts"><button type="button" class="cam-b big primary" data-cam="save">'+(C.auto>0?'Save set ('+C.auto+')':'Save set')+'</button><button type="button" class="cam-b big" data-cam="resume">Keep counting</button></div>'+
    '<p class="cam-dim small">Check the number. Fix it with − and + before saving.</p>'); }
function camSave(){
  const C=CAMS; if(!C) return; clearInterval(C.autoId);
  const n=C.sheetN, err=setValueError("reps",n);
  if(err||!(n>0)){ C.auto=0; camRenderSheet(err||"Reps can't be 0. Type how many you did, or clear the box."); return; }
  const ok=camWriteSet(C.ii,C.si,n); if(!ok){ C.auto=0; camRenderSheet("Couldn't save this set. Close the camera and log it by hand."); return; }
  toast("Set "+(C.si+1)+": "+n+" reps logged");
  camNext();
}
/** write the count through the normal logging inputs (same validation, rest timer and progress as typing it) */
function camWriteSet(ii,si,n){
  const ss=camSessionSet(ii,si); if(!ss) return false;
  const ri=$('[data-set=reps][data-ii="'+ii+'"][data-si="'+si+'"]'), ck=$('[data-set=done][data-ii="'+ii+'"][data-si="'+si+'"]');
  if(ri&&ck){ ri.value=String(n); ri.dispatchEvent(new Event("change",{bubbles:true}));
    if(+ss.x.reps!==n) return false;
    if(!ck.checked){ ck.checked=true; ck.dispatchEvent(new Event("change",{bubbles:true})); }
    return !!ss.x.done; }
  ss.x.reps=n; ss.x.done=true; save(); return true;    // Today isn't on screen: update the session directly
}
function camNext(){
  const C=CAMS; if(!C) return; const ss=camSessionSet(C.ii,C.si); if(!ss) return camClose();
  const s=ss.s; let ni=-1, nsi=-1;
  for(let j=C.si+1;j<ss.se.sets.length;j++) if(!ss.se.sets[j].done){ ni=C.ii; nsi=j; break; }
  if(ni<0) for(let i=C.ii+1;i<s.ex.length&&ni<0;i++) for(let j=0;j<s.ex[i].sets.length;j++) if(!s.ex[i].sets[j].done){ ni=i; nsi=j; break; }
  if(ni<0){ C.mode="end"; camMsg("",""); camSheetHtml('<div class="kicker">All sets ticked</div><h2 class="cam-h">Nice work.</h2><p>Do your core finisher and cooldown, then tap <b>Finish &amp; save workout</b>.</p><div class="cam-acts"><button type="button" class="cam-b big primary" data-cam="close">Close camera</button></div>'); camSay("All sets done"); return; }
  const nex=EX[s.ex[ni].exId], np=camProfile(s.ex[ni].exId);
  const btn=$('[data-act=cam][data-ii="'+ni+'"][data-si="'+nsi+'"]');
  if(!np){ C.mode="end"; camSheetHtml('<div class="kicker">Next</div><h2 class="cam-h">'+esc(nex.n)+'</h2><p>The camera can\'t follow this one well. Log it by hand.</p><div class="cam-acts"><button type="button" class="cam-b big primary" data-cam="close">Close camera</button></div>'); return; }
  C.restNext={ii:ni,si:nsi,tg:btn?+btn.dataset.tg||0:0,lo:btn?+btn.dataset.lo||0:0,name:nex.n,n:s.ex[ni].sets.length,newEx:ni!==C.ii};
  C.mode="rest"; $("#camCount").classList.add("dim"); camRest();
}
function camRest(){
  const C=CAMS; if(!C||C.mode!=="rest") return; const nx=C.restNext;
  const left=typeof timer!=="undefined"&&!$("#timer").classList.contains("hidden")?Math.max(0,Math.ceil((timer.end-Date.now())/1000)):0;
  camSheetHtml('<div class="kicker">Rest'+(left?' · '+Math.floor(left/60)+':'+pad2(left%60):'')+'</div><h2 class="cam-h">Next: set '+(nx.si+1)+' of '+nx.n+'</h2><p>'+esc(nx.name)+(nx.newEx?'. Set up the new exercise, then get back in frame.':'')+'</p>'+
    '<div class="cam-acts"><button type="button" class="cam-b big primary" data-cam="go">'+(left?'Start now':'Start set')+'</button><button type="button" class="cam-b big" data-cam="close">Close camera</button></div>'+
    '<p class="cam-dim small">'+(left?'Counting starts by itself when the rest timer ends.':'Tap Start set when you\'re ready.')+'</p>');
  clearTimeout(C.restId); if(left>0) C.restId=setTimeout(()=>{ if(CAMS===C&&C.mode==="rest"){ const l2=$("#timer").classList.contains("hidden")?0:Math.ceil((timer.end-Date.now())/1000); if(l2<=0){ C.restLeft=0; camGo(); } else camRest(); } },1000);
}
function camGo(){
  const C=CAMS; if(!C||!C.restNext) return; const nx=C.restNext; clearTimeout(C.restId);
  if(!$("#timer").classList.contains("hidden")&&timer.phase==="rest") stopTimer();
  C.ii=nx.ii; C.si=nx.si; C.target=nx.tg; C.lo=nx.lo; C.prof=camProfile(camSessionSet(nx.ii,nx.si).se.exId); C.counter=new RepCounter(C.prof); C.restNext=null;
  C.mode="count"; camSheetHtml(""); $("#camCount").classList.remove("dim"); camLabels(); camMsg(esc(C.prof.p.hint),"hint"); C.tipUntil=performance.now()+3000; camSay("Go");
}
function camClick(e){
  const b=e.target.closest("[data-cam]"); if(!b||!CAMS) return; const a=b.dataset.cam, C=CAMS;
  switch(a){
    case "close": camClose(); return;
    case "retry": camSheetHtml(""); C.mode="loading"; camStart(); return;
    case "flip": C.facing=C.facing==="user"?"environment":"user"; camStart(); return;
    case "sound": state.camSound={all:"count",count:"off",off:"all"}[state.camSound||"all"]; save(); camSoundLbl(); if(state.camSound==="off") try{ speechSynthesis.cancel(); }catch(_){} return;
    case "plus": case "minus": if(C.mode!=="count") return; C.counter.reps=Math.max(0,Math.min(SETLIM.reps,C.counter.reps+(a==="plus"?1:-1))); $("#camCount").textContent=C.counter.reps; return;
    case "done": if(C.mode==="count"||C.mode==="loading") { if(C.mode==="loading") C.mode="count"; camFinish(false); } return;
    case "splus": case "sminus": C.auto=0; clearInterval(C.autoId); C.sheetN=Math.max(0,Math.min(SETLIM.reps,C.sheetN+(a==="splus"?1:-1))); camRenderSheet(); return;
    case "save": camSave(); return;
    case "resume": clearInterval(C.autoId); C.auto=0; C.counter.reps=C.sheetN; $("#camCount").textContent=C.sheetN; C.mode="count"; camSheetHtml(""); C.counter.stillT=performance.now()+3000; return;
    case "go": camGo(); return;
    case "resume-cam": camSheetHtml(""); camStart(); return;
  }
}
function camClose(){
  const C=CAMS; if(!C) return; clearInterval(C.autoId); clearTimeout(C.restId); cancelAnimationFrame(C.raf); camStopTracks();
  try{ if(window.speechSynthesis) speechSynthesis.cancel(); }catch(e){}
  CAMS=null; const h=$("#camHost"); if(h) h.remove(); document.body.classList.remove("cam-open");
  const card=$('.exlog[data-ii="'+C.ii+'"]'); if(card&&card.scrollIntoView) try{ card.scrollIntoView({block:"center"}); }catch(e){}
}
// stop the camera whenever the app is hidden; offer Resume when it comes back
document.addEventListener("visibilitychange",()=>{ if(!CAMS) return;
  if(document.hidden){ cancelAnimationFrame(CAMS.raf); camStopTracks(); try{ speechSynthesis.cancel(); }catch(e){} }
  else if(!CAMS.stream&&CAMS.mode!=="error"&&CAMS.mode!=="end"){ if(CAMS.mode==="sheet"||CAMS.mode==="rest"){ camStart(); } else { camMsg("<b>Camera paused</b> while the app was in the background.","lost"); camSheetHtml('<div class="cam-acts"><button type="button" class="cam-b big primary" data-cam="resume-cam">Resume camera</button><button type="button" class="cam-b big" data-cam="close">Close</button></div>'); } } });
window.addEventListener("pagehide",()=>{ if(CAMS) camClose(); });
document.addEventListener("keydown",e=>{ if(CAMS&&e.key==="Escape") camClose(); });
