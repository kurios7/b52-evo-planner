/* =====================================================================
   CAMERA REP COUNTER — core (no DOM). Pure functions so tests can feed it
   recorded or simulated pose landmarks (MediaPipe Pose, 33 points, x/y 0–1).
   Rep = one cycle of a joint angle away from its rest position and back,
   with smoothing (EMA + spike rejection), hysteresis (separate enter/exit
   thresholds) and a debounce (minimum time between reps).
   Form cues are tips, not guarantees.
   ===================================================================== */
const LM={nose:0,lsh:11,rsh:12,lel:13,rel:14,lwr:15,rwr:16,lhip:23,rhip:24,lkn:25,rkn:26,lan:27,ran:28};
const CAM_SIDES={L:{sh:11,el:13,wr:15,hip:23,kn:25,an:27},R:{sh:12,el:14,wr:16,hip:24,kn:26,an:28}};
// skeleton lines for the overlay
const CAM_BONES=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28],[27,31],[28,32],[27,29],[28,30]];
function camPt(lm,i,asp){ const p=lm[i]; return p?{x:p.x*(asp||1),y:p.y,v:p.visibility==null?1:p.visibility}:null; }
function camAngle(a,b,c){ if(!a||!b||!c) return NaN; const ux=a.x-b.x,uy=a.y-b.y,vx=c.x-b.x,vy=c.y-b.y, d=Math.hypot(ux,uy)*Math.hypot(vx,vy); if(!d) return NaN;
  return Math.acos(Math.max(-1,Math.min(1,(ux*vx+uy*vy)/d)))*180/Math.PI; }
function camDist(a,b){ return Math.hypot(a.x-b.x,a.y-b.y); }
function camMid(a,b){ return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,v:Math.min(a.v,b.v)}; }
// joints each metric needs, per side
const CAM_METRIC={
  knee:{j:["hip","kn","an"],f:(s)=>camAngle(s.hip,s.kn,s.an)},
  hip:{j:["sh","hip","kn"],f:(s)=>camAngle(s.sh,s.hip,s.kn)},
  elbow:{j:["sh","el","wr"],f:(s)=>camAngle(s.sh,s.el,s.wr)},
  shoulder:{j:["hip","sh","el"],f:(s)=>camAngle(s.hip,s.sh,s.el)},
  // two-sided metrics (need both sides visible)
  wristGap:{both:true,j:["sh","wr"],f:(L,R)=>Math.abs(L.wr.x-R.wr.x)/Math.max(0.02,Math.abs(L.sh.x-R.sh.x))},
  wristHeight:{both:true,j:["sh","hip","wr"],f:(L,R)=>{ const h=camMid(L.hip,R.hip), s=camMid(L.sh,R.sh), w=camMid(L.wr,R.wr); return (h.y-w.y)/Math.max(0.02,camDist(h,s)); }},
  bodyHeight:{both:true,j:["sh","hip","kn","an"],f:(L,R)=>{ const s=camMid(L.sh,R.sh),h=camMid(L.hip,R.hip),k=camMid(L.kn,R.kn),a=camMid(L.an,R.an); return (a.y-s.y)/Math.max(0.02,camDist(s,h)+camDist(h,k)+camDist(k,a)); }}
};
function camSide(lm,asp,k){ const ix=CAM_SIDES[k], o={}; for(const n in ix) o[n]=camPt(lm,ix[n],asp); return o; }
function camVis(s,joints){ let v=1; for(const j of joints){ if(!s[j]) return 0; v=Math.min(v,s[j].v); } return v; }

/* ---- movement patterns. rest:"high" = the angle is large at the start (stand, arms straight) and dips during the rep;
   rest:"low" = small at the start and rises. enter/exit are the hysteresis thresholds; "full" is the range a good rep reaches.
   Thresholds are 2D angles in degrees from a side view (ratios for the gap/height metrics). ---- */
const CAM_PATTERNS={
  squat:{label:"Squat",metric:"knee",side:"best",rest:"high",enter:122,exit:155,full:105,lockout:160,leanMax:60,kneesIn:true,fastMs:900,minRepMs:800,view:"side",
    hint:"Prop phone 6–8 ft away, side view, whole body in frame. Face the phone instead to get the knees-in tip.",
    cue:{range:"Try to sit a little deeper, if it feels OK.",lockout:"Stand all the way up between reps.",lean:"Chest up. You're leaning forward a lot.",kneesIn:"Push your knees out, in line with your toes.",fast:"Slow down. Control the way down."}},
  lunge:{label:"Lunge / split squat",metric:"knee",side:"min",rest:"high",enter:125,exit:155,full:105,leanMax:35,fastMs:900,minRepMs:900,view:"side",
    hint:"Prop phone 6–8 ft away, side view, whole body in frame. Each leg's rep counts as one.",
    cue:{range:"Lower a little further, back knee toward the floor.",lean:"Keep your torso tall.",fast:"Slow down. Control the way down."}},
  hinge:{label:"Hinge (RDL)",metric:"hip",side:"min",rest:"high",enter:138,exit:160,full:115,lockout:165,backFlat:true,fastMs:1000,minRepMs:900,view:"side",
    hint:"Prop phone 6–8 ft away, side view, whole body in frame.",
    cue:{range:"Push your hips back a little further, if your back stays flat.",lockout:"Stand tall and squeeze your glutes at the top.",back:"Keep your back flat. Stop when your hamstrings feel tight.",fast:"Slow down. Control the lowering."}},
  hipext:{label:"Hip extension",metric:"hip",side:"best",rest:"low",enter:155,exit:135,full:168,fastMs:800,minRepMs:800,view:"side",
    hint:"Prop phone 6–8 ft away, side view, whole body in frame.",
    cue:{range:"Finish the rep. Drive your hips all the way up.",fast:"Slow down. Pause at the top."}},
  press:{label:"Overhead press",metric:"elbow",side:"best",rest:"low",enter:140,exit:105,full:160,swingMax:15,fastMs:700,minRepMs:700,view:"side",
    hint:"Prop phone 6–8 ft away, side view, upper body and arms in frame.",
    cue:{range:"Press all the way up and finish with straight arms.",swing:"Brace. Don't lean back to push the weight.",fast:"Slow down. Control the way down."}},
  chestpress:{label:"Chest press",metric:"elbow",side:"best",rest:"low",enter:140,exit:100,full:160,swingMax:15,fastMs:700,minRepMs:700,view:"side",
    hint:"Prop phone 6–8 ft away, side view, upper body and arms in frame.",
    cue:{range:"Press until your arms are straight.",swing:"Keep your torso still. Let your arms do the work.",fast:"Slow down. Control the way back."}},
  pushup:{label:"Push-up / dip",metric:"elbow",side:"best",rest:"high",enter:115,exit:150,full:95,lockout:155,bodyLine:true,fastMs:800,minRepMs:700,view:"side",
    hint:"Phone on the floor or a low shelf 6–8 ft away, side view, whole body in frame.",
    cue:{range:"Go a little lower, if your shoulders feel good.",lockout:"Straighten your arms at the top.",line:"Keep your body in one straight line, no sagging or piking.",fast:"Slow down. Control the way down."}},
  row:{label:"Row",metric:"elbow",side:"best",rest:"high",enter:120,exit:145,full:95,swingMax:20,fastMs:800,minRepMs:750,view:"side",
    hint:"Prop phone 6–8 ft away, side view, upper body and arms in frame.",
    cue:{range:"Pull a bit further. Elbows back past your body.",swing:"Keep your torso still. Don't heave the weight.",fast:"Slow down. Control the way back."}},
  vpull:{label:"Pulldown / pull-up",metric:"elbow",side:"best",rest:"high",enter:110,exit:145,full:90,lockout:150,swingMax:20,fastMs:800,minRepMs:800,view:"side",
    hint:"Prop phone 6–8 ft away, side or front view, arms and torso in frame.",
    cue:{range:"Pull higher, chest toward the bar.",lockout:"Let your arms get nearly straight at the bottom.",swing:"Keep your body still. No swinging or leaning way back.",fast:"Slow down. Control the way down."}},
  curl:{label:"Curl",metric:"elbow",side:"best",rest:"high",enter:100,exit:140,full:65,lockout:150,swingMax:12,fastMs:800,minRepMs:700,view:"side",
    hint:"Prop phone 6–8 ft away, side view, upper body and arms in frame.",
    cue:{range:"Curl all the way up.",lockout:"Lower all the way and straighten your arms.",swing:"Keep your body still. No swinging.",fast:"Slow down. Control the way down."}},
  ext:{label:"Triceps extension",metric:"elbow",side:"best",rest:"low",enter:130,exit:100,full:155,swingMax:15,fastMs:700,minRepMs:650,view:"side",
    hint:"Prop phone 6–8 ft away, side view, upper body and arms in frame.",
    cue:{range:"Straighten your arms fully at the end of each rep.",swing:"Keep your elbows and body still.",fast:"Slow down. Control the way back."}},
  raise:{label:"Raise",metric:"shoulder",side:"best",rest:"low",enter:55,exit:35,full:75,over:110,fastMs:700,minRepMs:700,view:"front",
    hint:"Prop phone 6–8 ft away, facing you, upper body and arms in frame.",
    cue:{range:"Raise to about shoulder height.",over:"No need to go above shoulder height.",fast:"Slow down. Control the way down."}},
  uprow:{label:"Upright row",metric:"shoulder",side:"best",rest:"low",enter:50,exit:30,full:70,over:100,fastMs:700,minRepMs:700,view:"front",
    hint:"Prop phone 6–8 ft away, facing you, upper body and arms in frame.",
    cue:{range:"Pull up to about chest height.",over:"Stop with your elbows about shoulder height. Higher can pinch the shoulder.",fast:"Slow down. Control the way down."}},
  yraise:{label:"Y-raise",metric:"shoulder",side:"best",rest:"low",enter:90,exit:50,full:120,fastMs:700,minRepMs:700,view:"front",
    hint:"Prop phone 6–8 ft away, facing you, whole upper body and arms in frame.",
    cue:{range:"Reach up and out into a Y.",fast:"Slow down. Control the way down."}},
  straightarm:{label:"Straight-arm pulldown",metric:"shoulder",side:"best",rest:"high",enter:90,exit:125,full:45,fastMs:700,minRepMs:700,view:"side",
    hint:"Prop phone 6–8 ft away, side view, upper body and arms in frame.",
    cue:{range:"Bring the bar all the way to your thighs.",fast:"Slow down. Control the way up."}},
  hangraise:{label:"Hanging raise",metric:"hip",side:"best",rest:"high",enter:125,exit:155,full:100,fastMs:900,minRepMs:900,view:"side",
    hint:"Prop phone 6–8 ft away, side view, whole body (bar to feet) in frame.",
    cue:{range:"Lift your knees a little higher.",fast:"Slow down. No swinging."}},
  // count-only patterns (no form tips): the camera angle is too rough to judge form
  fly:{label:"Fly",metric:"wristGap",rest:"high",enter:1.6,exit:2.1,minRepMs:700,view:"front",hint:"Prop phone 6–8 ft away, facing you, arms and shoulders in frame."},
  spread:{label:"Pull-apart / rear-delt fly",metric:"wristGap",rest:"low",enter:2.0,exit:1.4,minRepMs:700,view:"front",hint:"Prop phone 6–8 ft away, facing you, arms and shoulders in frame."},
  elbowflex:{label:"Elbow bend",metric:"elbow",side:"best",rest:"high",enter:110,exit:145,minRepMs:700,view:"side",hint:"Prop phone 6–8 ft away, side view, upper body and arms in frame."},
  elbowext:{label:"Press out",metric:"elbow",side:"best",rest:"low",enter:140,exit:100,minRepMs:700,view:"side",hint:"Prop phone 6–8 ft away, side view, upper body and arms in frame."},
  chopdown:{label:"Chop (high to low)",metric:"wristHeight",rest:"high",enter:0.45,exit:0.9,minRepMs:900,view:"front",hint:"Prop phone 6–8 ft away, facing you, whole body in frame."},
  chopup:{label:"Lift (low to high)",metric:"wristHeight",rest:"low",enter:0.6,exit:0.2,minRepMs:900,view:"front",hint:"Prop phone 6–8 ft away, facing you, whole body in frame."},
  crunch:{label:"Crunch",metric:"hip",side:"best",rest:"high",enter:75,exit:92,minRepMs:900,view:"side",hint:"Prop phone 6–8 ft away, side view, whole body in frame."},
  hipopen:{label:"Hip extension (floor)",metric:"hip",side:"best",rest:"low",enter:150,exit:128,minRepMs:800,view:"side",hint:"Phone on the floor 6–8 ft away, side view, whole body in frame."},
  kneebend:{label:"Squat pattern",metric:"knee",side:"best",rest:"high",enter:125,exit:155,minRepMs:600,view:"side",hint:"Prop phone 6–8 ft away, side view, whole body in frame."},
  burpee:{label:"Burpee",metric:"bodyHeight",rest:"high",enter:0.45,exit:0.8,minRepMs:1200,view:"side",hint:"Prop phone 8–10 ft away, side view, whole body in frame."},
  jack:{label:"Jumping jack",metric:"shoulder",side:"max",rest:"low",enter:110,exit:50,minRepMs:400,view:"front",hint:"Prop phone 8 ft away, facing you, whole body in frame."}
};
/* ---- exercise → pattern. mode "full" = count + form tips, "count" = count only. Missing = no camera button. See CAMERA.md ---- */
const CAM_MAP={
  smith_squat:["squat","full"],smith_front_squat:["squat","full"],smith_sumo_squat:["squat","full"],rack_squat:["squat","full"],cable_goblet:["squat","full"],lm_squat:["squat","full"],bw_squat:["squat","full"],
  smith_split_squat:["lunge","full"],smith_rev_lunge:["lunge","full"],smith_bulgarian:["lunge","full"],cable_rev_lunge:["lunge","full"],lm_rev_lunge:["lunge","full"],bw_lunge:["lunge","full"],
  smith_rdl:["hinge","full"],smith_good_morning:["hinge","full"],cable_pull_through:["hinge","full"],cable_rdl:["hinge","full"],lm_rdl:["hinge","full"],
  smith_hip_thrust:["hipext","full"],rack_pull:["hipext","full"],
  smith_ohp:["press","full"],smith_shoulder_shrug_press:["press","full"],cable_shoulder_press:["press","full"],lm_press:["press","full"],
  cable_press:["chestpress","full"],cable_1arm_press:["chestpress","full"],
  pushup:["pushup","full"],smith_incline_pushup:["pushup","full"],rack_dip:["pushup","full"],
  smith_row:["row","full"],cable_seated_row:["row","full"],cable_1arm_row:["row","full"],lm_row:["row","full"],lm_meadows:["row","full"],
  lat_pulldown:["vpull","full"],cable_1arm_pulldown:["vpull","full"],pullup:["vpull","full"],chinup:["vpull","full"],neutral_pullup:["vpull","full"],
  cable_curl:["curl","full"],cable_hammer:["curl","full"],cable_bayesian:["curl","full"],
  cable_pushdown:["ext","full"],cable_oh_triceps:["ext","full"],
  cable_lateral:["raise","full"],cable_upright_row:["uprow","full"],smith_upright_row:["uprow","full"],cable_y_raise:["yraise","full"],
  cable_straight_arm:["straightarm","full"],
  hanging_knee_raise:["hangraise","full"],hanging_leg_raise:["hangraise","full"],
  // count only
  smith_incline:["elbowext","count"],smith_inverted_row:["elbowflex","count"],pullup_negative:["elbowext","count"],cable_high_curl:["elbowflex","count"],cable_face_pull:["elbowflex","count"],cable_pallof:["elbowext","count"],
  fly_high_low:["fly","count"],fly_mid:["fly","count"],fly_low_high:["fly","count"],cable_rear_delt:["spread","count"],rack_band_pullapart:["spread","count"],
  cable_chop_high:["chopdown","count"],cable_chop_low:["chopup","count"],cable_crunch:["crunch","count"],
  glute_bridge:["hipopen","count"],lm_rollout:["hipopen","count"],
  squat_jump:["kneebend","count"],lm_thruster:["kneebend","count"],cable_squat_row:["kneebend","count"],
  burpee:["burpee","count"],jumping_jack:["jack","count"],
  // dumbbells + EZ curl bar
  db_goblet_squat:["squat","full"],db_bulgarian:["lunge","full"],db_reverse_lunge:["lunge","full"],db_rdl:["hinge","full"],
  db_shoulder_press:["press","full"],db_arnold_press:["press","full"],
  db_one_arm_row:["row","full"],db_hammer_curl:["curl","full"],db_curl:["curl","full"],db_incline_curl:["curl","full"],ez_curl:["curl","full"],ez_preacher_curl:["curl","full"],
  db_flat_press:["elbowext","count"],db_incline_press:["elbowext","count"],db_chest_supported_row:["elbowflex","count"],ez_skullcrusher:["elbowext","count"],
  ez_oh_extension:["ext","full"],db_lateral_raise:["raise","full"],db_rear_delt_fly:["spread","count"],ez_reverse_curl:["elbowflex","count"]
};
function camProfile(exId){ const m=CAM_MAP[exId]; if(!m||!CAM_PATTERNS[m[0]]) return null; return {exId:exId,pattern:m[0],mode:m[1],p:CAM_PATTERNS[m[0]]}; }

/* torso angle from vertical (0 = upright, 90 = horizontal), using the side with the better shoulder+hip */
function camTorso(L,R){ const s=Math.min(L.sh.v,L.hip.v)>=Math.min(R.sh.v,R.hip.v)?L:R; const dx=s.sh.x-s.hip.x, dy=s.hip.y-s.sh.y; return Math.atan2(Math.abs(dx),dy)*180/Math.PI; }

class RepCounter{
  constructor(prof,opt){ opt=opt||{}; this.prof=prof; this.p=prof.p; this.full=prof.mode==="full"; this.alpha=opt.alpha||0.45; this.minVis=opt.minVis||0.5; this.reset(); }
  reset(){ this.reps=0; this.phase="wait"; this.v=NaN; this.raw=NaN; this.spike=0; this.lastRepT=-1e9; this.lostT=null; this.activeFrames=0; this.sideK=null;
    this.rep=null; this.restPeak=NaN; this.stillV=NaN; this.stillT=0; this.restTorso=NaN; this.lastCue=null; this.visible=false; }
  /** feed one frame. lm = 33 landmarks (x,y in 0..1, visibility), t = ms, asp = frame width/height */
  update(lm,t,asp){
    const p=this.p, M=CAM_METRIC[p.metric], out={visible:false,reps:this.reps,event:null,cue:null,value:NaN,phase:this.phase};
    let val=NaN, L=null, R=null;
    if(lm&&lm.length>=29){ L=camSide(lm,asp,"L"); R=camSide(lm,asp,"R");
      if(M.both){ if(Math.min(camVis(L,M.j),camVis(R,M.j))>=this.minVis) val=M.f(L,R); }
      else { const vl=camVis(L,M.j), vr=camVis(R,M.j), al=vl>=this.minVis?M.f(L):NaN, ar=vr>=this.minVis?M.f(R):NaN;
        if(p.side==="min"||p.side==="max"){ const xs=[al,ar].filter(isFinite); if(xs.length) val=p.side==="min"?Math.min.apply(null,xs):Math.max.apply(null,xs); }
        else { // "best": stick with one side unless the other is clearly more visible
          if(!this.sideK||(this.sideK==="L"?vr>vl+0.15:vl>vr+0.15)) this.sideK=vl>=vr?"L":"R";
          val=this.sideK==="L"?al:ar; if(!isFinite(val)) val=isFinite(al)?al:ar; } } }
    if(!isFinite(val)){ // body (or the needed joints) not in view: pause; after 1 s, re-arm so a half rep isn't counted
      if(this.lostT==null) this.lostT=t;
      if(t-this.lostT>1000){ this.phase="wait"; this.v=NaN; this.rep=null; this.activeFrames=0; }
      this.visible=false; out.phase=this.phase; out.lostMs=t-this.lostT; return out; }
    this.lostT=null; this.visible=true; out.visible=true;
    // smoothing: EMA, and a single-frame spike (big jump) is ignored unless it persists 3 frames
    const jump=p.metric==="wristGap"||p.metric==="wristHeight"||p.metric==="bodyHeight"?0.9:55;
    if(!isFinite(this.v)) this.v=val;
    else if(Math.abs(val-this.v)>jump&&this.spike<2){ this.spike++; }
    else { this.spike=0; this.v=this.v+this.alpha*(val-this.v); }
    const v=this.v; out.value=v; this.raw=val;
    // stillness (for auto-finish)
    const tol=jump>1?8:0.08; if(!isFinite(this.stillV)||Math.abs(v-this.stillV)>tol){ this.stillV=v; this.stillT=t; }
    const hi=p.rest==="high", atRest=hi?v>=p.exit:v<=p.exit, inRep=hi?v<p.enter:v>p.enter;
    let torso=NaN; if(L&&R&&Math.max(Math.min(L.sh.v,L.hip.v),Math.min(R.sh.v,R.hip.v))>=this.minVis) torso=camTorso(L,R);
    if(this.phase==="wait"){ if(atRest){ this.phase="rest"; this.restPeak=v; } }
    else if(this.phase==="rest"){
      if(isFinite(v)) this.restPeak=hi?Math.max(this.restPeak,v):Math.min(this.restPeak,v);
      if(isFinite(torso)&&Math.abs(v-this.restPeak)<(jump>1?6:0.06)) this.restTorso=torso;   // torso angle while settled at the start position
      if(inRep){ this.activeFrames++; if(this.activeFrames>=2){ this.phase="active"; this.activeFrames=0;
          const t0=isFinite(this.restTorso)?this.restTorso:torso;
          this.rep={t0:t,ext:v,restPeak:this.restPeak,tMin:Math.min(t0,isFinite(torso)?torso:t0),tMax:Math.max(t0,isFinite(torso)?torso:t0),knee:NaN,back:false,line:180,over:false}; } }
      else this.activeFrames=0;
    } else if(this.phase==="active"){
      const r=this.rep; r.ext=hi?Math.min(r.ext,v):Math.max(r.ext,v);
      if(isFinite(torso)){ r.tMin=isFinite(r.tMin)?Math.min(r.tMin,torso):torso; r.tMax=isFinite(r.tMax)?Math.max(r.tMax,torso):torso; }
      if(this.full) this._formFrame(L,R,r);
      if(atRest){ this.phase="rest"; this.restPeak=v;
        if(t-this.lastRepT>=(p.minRepMs||700)){ this.reps++; this.lastRepT=t; out.event="rep"; out.cue=this.full?this._cue(r,t):null; if(out.cue) this.lastCue=out.cue; } }
    }
    out.reps=this.reps; out.phase=this.phase; return out;
  }
  _formFrame(L,R,r){ const p=this.p;
    if(p.kneesIn&&Math.min(L.kn.v,R.kn.v,L.an.v,R.an.v,L.sh.v,R.sh.v)>=0.5){
      const shw=Math.abs(L.sh.x-R.sh.x), tl=camDist(camMid(L.sh,R.sh),camMid(L.hip,R.hip));
      if(tl>0&&shw/tl>0.45){ const k=Math.abs(L.kn.x-R.kn.x)/Math.max(0.01,Math.abs(L.an.x-R.an.x)); r.knee=isFinite(r.knee)?Math.min(r.knee,k):k; } }   // facing the phone
    if(p.backFlat){ const s=Math.min(L.sh.v,L.hip.v)>=Math.min(R.sh.v,R.hip.v)?L:R; const tl=camDist(s.sh,s.hip); if(s.sh.y>s.hip.y+0.25*tl) r.back=true; }   // shoulders well below hips
    if(p.bodyLine){ const s=Math.min(L.sh.v,L.an.v)>=Math.min(R.sh.v,R.an.v)?L:R; if(s.an.v>=0.5){ const a=camAngle(s.sh,s.hip,s.an); if(isFinite(a)) r.line=Math.min(r.line,a); } }
  }
  _cue(r,t){ const p=this.p, c=p.cue||{}, hi=p.rest==="high", dur=t-r.t0;
    if(p.over&&r.ext>p.over&&c.over) return c.over;
    if(r.back&&c.back) return c.back;
    if(isFinite(r.knee)&&r.knee<0.7&&c.kneesIn) return c.kneesIn;
    if(p.bodyLine&&r.line<155&&c.line) return c.line;
    if(p.full!=null&&c.range&&(hi?r.ext>p.full:r.ext<p.full)) return c.range;
    if(p.lockout&&c.lockout&&isFinite(r.restPeak)&&(hi?r.restPeak<p.lockout:false)) return c.lockout;
    if(p.leanMax&&c.lean&&r.tMax>p.leanMax) return c.lean;
    if(p.swingMax&&c.swing&&r.tMax-r.tMin>p.swingMax) return c.swing;
    if(p.fastMs&&c.fast&&dur<p.fastMs) return c.fast;
    return null; }
  stillFor(t){ return this.visible?t-this.stillT:0; }
}
/* rate limit for spoken/on-screen tips: at most one every 4 s, the same tip at most every 12 s */
function camCueGate(){ let last=-1e9; const seen={}; return function(cue,t){ if(!cue) return false; if(t-last<4000) return false; if(seen[cue]&&t-seen[cue]<12000) return false; last=t; seen[cue]=t; return true; }; }
