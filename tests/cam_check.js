// Synthetic test for the camera rep counter (no camera needed).
// Builds side-view pose landmark sequences from joint-angle curves (with noise, spikes, threshold jitter,
// frame-rate wobble and body-out-of-frame dropouts), feeds them to RepCounter and checks the counts.
// Run: node tests/cam_check.js
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','src','lib.js'),'utf8')+fs.readFileSync(path.join(__dirname,'..','src','camcore.js'),'utf8');
const C=new Function(src+';return {RepCounter,camProfile,CAM_MAP,CAM_PATTERNS,camCueGate,LIBRARY};')();
let seed=12345; const rnd=()=>{ seed=(seed*1103515245+12345)%2147483648; return seed/2147483648; };
const gauss=()=>{ let u=0,v=0; while(!u) u=rnd(); while(!v) v=rnd(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); };
const rad=d=>d*Math.PI/180;
const rot=(v,deg)=>{ const a=rad(deg),c=Math.cos(a),s=Math.sin(a); return {x:v.x*c-v.y*s,y:v.x*s+v.y*c}; };
const add=(a,v,l)=>({x:a.x+v.x*l,y:a.y+v.y*l});
const unit=v=>{ const n=Math.hypot(v.x,v.y); return {x:v.x/n,y:v.y/n}; };
// side-view skeleton from angles: knee (hip-knee-ankle), hip (shoulder-hip-knee), sh (hip-shoulder-elbow), el (shoulder-elbow-wrist)
function skeleton(a,vis){
  const A={x:0.55,y:0.92}; const s=(180-a.knee)*0.45;
  const shin=unit({x:Math.sin(rad(s)),y:-Math.cos(rad(s))}); const K=add(A,shin,0.21);
  const KA={x:-shin.x,y:-shin.y}; const H=add(K,unit(rot(KA,a.knee)),0.21);
  const HK=unit({x:K.x-H.x,y:K.y-H.y}); const S=a.lean!=null?add(H,{x:Math.sin(rad(a.lean)),y:-Math.cos(rad(a.lean))},0.27):add(H,unit(rot(HK,a.hip)),0.27);   // lean = torso angle from vertical
  const SH=unit({x:H.x-S.x,y:H.y-S.y}); const E=add(S,unit(rot(SH,-a.sh)),0.14);
  const ES=unit({x:S.x-E.x,y:S.y-E.y}); const W=add(E,unit(rot(ES,-a.el)),0.13);
  const lm=Array.from({length:33},()=>({x:0.5,y:0.4,visibility:vis}));
  const put=(i,p,dx)=>{ lm[i]={x:p.x+(dx||0),y:p.y,visibility:vis}; };
  [[11,S],[13,E],[15,W],[23,H],[25,K],[27,A]].forEach(([i,p])=>{ put(i,p); put(i+1,p,0.004); });
  put(0,{x:S.x+0.03,y:S.y-0.08}); put(29,{x:A.x-0.03,y:A.y+0.01}); put(30,{x:A.x-0.026,y:A.y+0.01}); put(31,{x:A.x+0.06,y:A.y+0.02}); put(32,{x:A.x+0.064,y:A.y+0.02});
  return lm;
}
const base={squat:{knee:175,hip:175,sh:20,el:160},hinge:{knee:165,hip:175,sh:10,el:170},press:{knee:178,hip:178,sh:170,el:75},row:{knee:150,hip:110,sh:10,el:165},curl:{knee:178,hip:178,sh:8,el:165},vpull:{knee:178,hip:178,sh:170,el:170},lunge:{knee:172,hip:175,sh:15,el:165}};
// moving joint per pattern: [key, rest value, bottom/top value of a good rep]
const mover={squat:['knee',175,85],hinge:['hip',175,95],press:['el',75,172],row:['el',165,70],curl:['el',165,45],vpull:['el',170,70],lunge:['knee',172,90]};
function frames(pat,o){
  const [k,rest,bot]=mover[pat], bottom=o.depth!=null?o.depth:bot, out=[]; let t=0;
  const P=C.CAM_PATTERNS[pat];
  const push=(val,vis,extra)=>{ const a=Object.assign({},base[pat]); a[k]=val+(o.noise||0)*gauss();
    if(pat==='squat') a.lean=(180-a.knee)*0.45+(o.lean||0);      // torso roughly parallel to the shin
    if(pat==='lunge') a.lean=8;
    if(extra&&extra.swing) a.hip=base[pat].hip+extra.swing;
    out.push({t,lm:skeleton(a,vis)}); t+=o.fixedDt||(25+rnd()*20); };
  const hold=(val,ms,vis)=>{ const end=t+ms; while(t<end) push(val,vis==null?0.98:vis); };
  hold(rest,800);
  for(let r=0;r<o.reps;r++){
    const start=t, ms=o.repMs||2000;
    while(t<start+ms){ const ph=(t-start)/ms, val=rest+(bottom-rest)*(1-Math.cos(2*Math.PI*ph))/2;
      if(o.dropAt===r&&ph>0.45&&ph<0.5){ hold(val,1500,0.1); continue; }
      let v=val; if(o.spikes&&rnd()<0.04) v=val+(rnd()<0.5?-1:1)*75;
      push(v,0.98,o.swing?{swing:o.swing*Math.sin(Math.PI*ph)}:null); }
    if(o.jitter){ const thr=P.exit, end=t+1000; while(t<end) push(thr+(rnd()<0.5?-7:7),0.98); }
    if(o.dropRest===r) hold(rest,1500,0.05);
    hold(rest,o.restMs||600);
  }
  hold(rest,2200);
  return out;
}
function run(pat,o,exId){ const prof=exId?C.camProfile(exId):{exId:'x',pattern:pat,mode:'full',p:C.CAM_PATTERNS[pat]};
  const rc=new C.RepCounter(prof); const cues=[]; let events=0, last=0;
  for(const f of frames(pat,o)){ const r=rc.update(f.lm,f.t,1); last=f.t; if(r.event==='rep'){ events++; if(r.cue) cues.push(r.cue); } }
  return {reps:rc.reps,events,cues,still:rc.stillFor(last)};
}
let pass=0,fail=0; const ok=(n,c,i)=>{ if(c) pass++; else fail++; console.log((c?'  PASS ':'  FAIL ')+n+(i!=null?' — '+i:'')); };
const cases=[['squat','smith_squat'],['hinge','smith_rdl'],['press','smith_ohp'],['row','cable_seated_row'],['curl','cable_curl'],['vpull','lat_pulldown'],['lunge','smith_split_squat']];
for(const [pat,ex] of cases){
  const clean=run(pat,{reps:8,noise:2},ex); ok(pat+': 8 clean reps → 8',clean.reps===8,clean.reps);
  ok(pat+': good reps give no form tip',clean.cues.length===0,JSON.stringify(clean.cues.slice(0,2)));
  const noisy=run(pat,{reps:10,noise:5,spikes:true},ex); ok(pat+': 10 reps with ±5° noise + one-frame glitches → 10',noisy.reps===10,noisy.reps);
  const jit=run(pat,{reps:6,noise:3,jitter:true},ex); ok(pat+': 6 reps with jitter hovering ±7° around the threshold → 6 (no double count)',jit.reps===6,jit.reps);
  const fast=run(pat,{reps:12,noise:2,repMs:1100,restMs:150},ex); ok(pat+': 12 quick reps (1.1 s) → 12',fast.reps===12,fast.reps);
  const fr=run(pat,{reps:5,noise:3,fixedDt:66},ex); ok(pat+': 5 reps at 15 fps → 5',fr.reps===5,fr.reps);
  const drop=run(pat,{reps:6,noise:2,dropAt:3},ex); ok(pat+': body leaves frame at the bottom of rep 4 → that rep not counted (5)',drop.reps===5,drop.reps);
  const dropR=run(pat,{reps:6,noise:2,dropRest:2},ex); ok(pat+': body leaves frame between reps → counting resumes (6)',dropR.reps===6,dropR.reps);
  ok(pat+': still at the end (auto-finish trigger)',clean.still>=1500,Math.round(clean.still));
}
{ const P=C.CAM_PATTERNS.squat, rc=new C.RepCounter({exId:'x',pattern:'squat',mode:'full',p:P}); let t=0;
  const f=(k)=>{ rc.update(skeleton(Object.assign({},base.squat,{knee:k,hip:k}),0.98),t,1); t+=33; };
  for(let i=0;i<30;i++) f(175); for(let i=0;i<15;i++) f(i%4<2?95:175); for(let i=0;i<40;i++) f(175);
  ok('debounce: 0.5 s glitch burst counts at most 1',rc.reps<=1,rc.reps); }
{ const r=run('squat',{reps:5,noise:2,depth:140},'smith_squat'); ok('squat: 5 quarter-squats (knee 140°) → 0 reps',r.reps===0,r.reps); }
{ const r=run('squat',{reps:4,noise:1,depth:115},'smith_squat'); ok('cue: shallow squats → depth tip',r.reps===4&&r.cues.some(c=>/deeper/.test(c)),JSON.stringify(r.cues)); }
{ const r=run('squat',{reps:6,noise:1,repMs:700,restMs:300},'smith_squat'); ok('cue: 0.7 s squats → slow-down tip',r.cues.some(c=>/Slow down/.test(c)),JSON.stringify(r.cues)); }
{ const r=run('row',{reps:5,noise:1,swing:30},'cable_seated_row'); ok('cue: torso swinging 30° on rows → swing tip',r.reps===5&&r.cues.some(c=>/torso still/.test(c)),JSON.stringify(r.cues)); }
{ const r=run('press',{reps:4,noise:1,depth:145},'smith_ohp'); ok('cue: presses short of lockout → lockout tip',r.reps===4&&r.cues.some(c=>/straight arms/.test(c)),JSON.stringify(r.cues)); }
{ const r=run('hinge',{reps:4,noise:1,depth:60},'smith_rdl'); ok('cue: RDL past horizontal → flat-back tip',r.cues.some(c=>/back flat/.test(c)),JSON.stringify(r.cues)); }
{ const r=run('row',{reps:4,noise:1,swing:30},'smith_inverted_row'); ok('count-only profile never gives tips',r.reps===4&&r.cues.length===0,r.reps); }
{ const g=C.camCueGate(); const a=g('A',0), b=g('B',1000), c=g('B',5000), d=g('B',9500), e=g('B',18000); ok('cue gate: ≥4 s apart, same tip ≥12 s apart',a&&!b&&c&&!d&&e,[a,b,c,d,e].join(',')); }
{ const ids=C.LIBRARY.map(e=>e.id), unk=Object.keys(C.CAM_MAP).filter(k=>!ids.includes(k)); ok('every CAM_MAP id exists in the library',!unk.length,unk.join(','));
  const full=ids.filter(i=>{const p=C.camProfile(i);return p&&p.mode==='full';}).length, cnt=ids.filter(i=>{const p=C.camProfile(i);return p&&p.mode==='count';}).length;
  ok('library: '+full+' full, '+cnt+' count-only, '+(ids.length-full-cnt)+' no camera',full+cnt>=60); }
console.log('CAM TOTAL '+pass+'/'+(pass+fail)); process.exit(fail?1:0);
