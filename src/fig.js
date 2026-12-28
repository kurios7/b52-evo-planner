/* =====================================================================
   FIG — parametric figure renderer (inline SVG, works offline)
   ---------------------------------------------------------------------
   A pose is a set of absolute joint angles (degrees):
       0 = straight up, 90 = forward (the way the figure faces), 180 = down, 270 = backward.
   Side view ("side"): t torso, ua/fa upper arm/forearm, th/sh thigh/shin (+ ua2,fa2,th2,sh2
   for the far limbs). Front view ("front"): same keys, right arm/leg on screen-right;
   left side mirrors by default. al = arm length scale (fakes foreshortening).
   Placement: auto-ground on contact points (feet by default), or
     anchor:{pt:"hand",at:[x,y]} / anchor:{pt:"hip",at:[x,y]}, or
     level:["foot","hand",dy] rotates the body around the foot so the hand sits dy above it
     (push-ups, planks, inverted rows).
   Each exercise references an archetype in POSES with start / (mid) / end poses.
   Renders START | END (with ghost + motion arrow) | LOOP (SMIL animation, play/pause).
   ===================================================================== */
const FIG = (()=>{
  const W=160, H=200, G=188;                       // panel size + ground line
  const LEN={t:50,ua:27,fa:25,th:40,sh:38,head:9};
  const rad=a=>a*Math.PI/180;
  const dir=(a,l)=>[Math.sin(rad(a))*l, -Math.cos(rad(a))*l];
  const add=(p,v)=>[p[0]+v[0],p[1]+v[1]];
  const S=o=>Object.assign({v:"side",t:0,th:180,sh:180,ua:172,fa:176},o);
  const F=o=>Object.assign({v:"front",ua:180,fa:180,th:180,sh:180},o);
  const M=function(){ return Object.assign.apply(null,[{}].concat([].slice.call(arguments))); };  // merge helper (no object-spread: keeps old Safari parsing)
  const BACK={ua:200,fa:340};                      // hands holding a bar on the upper back
  // ---------- archetypes ----------
  const P={
    squat:{tr:"neck",s:S(BACK),e:S({t:40,th:95,sh:205,ua:240,fa:20})},
    frontsquat:{tr:"hand",s:S({ua:100,fa:300}),e:S({t:20,th:95,sh:205,ua:115,fa:315})},
    goblet:{tr:"hand",s:S({ua:170,fa:20}),e:S({t:25,th:95,sh:205,ua:190,fa:40})},
    sumo:{tr:"neck",s:F({ua:105,fa:355,th:168,sh:182}),e:F({ua:105,fa:355,th:122,sh:178})},
    lunge:{tr:"neck",s:S(M(BACK,{th:165,sh:180,th2:200,sh2:200})),e:S(M(BACK,{th:95,sh:180,th2:185,sh2:265}))},
    lungeside:{tr:"hand",s:S({th:165,sh:180,th2:200,sh2:200}),e:S({th:95,sh:180,th2:185,sh2:265})},
    lungechest:{tr:"hand",s:S({ua:170,fa:20,th:165,sh:180,th2:200,sh2:200}),e:S({ua:175,fa:25,th:95,sh:180,th2:185,sh2:265})},
    bulgarian:{tr:"neck",prop:"bench-foot2",c:["foot"],s:S(M(BACK,{th:165,sh:180,th2:205,sh2:285})),e:S(M(BACK,{t:10,th:100,sh:185,th2:178,sh2:290}))},
    hinge:{tr:"hand",s:S({}),e:S({t:80,th:165,sh:190})},
    goodmorning:{tr:"neck",s:S(BACK),e:S({t:75,th:168,sh:185,ua:275,fa:55})},
    rackpull:{tr:"hand",s:S({t:42,th:155,sh:190}),e:S({})},
    hipthrust:{tr:"hip",prop:"bench-neck",c:["foot"],s:S({t:290,th:42,sh:178,ua:80,fa:145}),e:S({t:268,th:80,sh:182,ua:60,fa:125})},
    bridge:{tr:"hip",c:["foot","neck"],s:S({t:268,th:40,sh:180,ua:95,fa:95}),e:S({t:245,th:80,sh:190,ua:100,fa:100})},
    bench:{tr:"hand",prop:"bench-flat",anchor:{pt:"hip",at:[98,146]},s:S({t:270,th:97,sh:180,ua:0,fa:0}),e:S({t:270,th:97,sh:180,ua:160,fa:10})},
    incline:{tr:"hand",prop:"bench-incline",anchor:{pt:"hip",at:[100,150]},s:S({t:300,th:95,sh:180,ua:5,fa:5}),e:S({t:300,th:95,sh:180,ua:165,fa:20})},
    ohp:{tr:"hand",prop:"seat",anchor:{pt:"hip",at:[70,150]},s:S({th:90,sh:180,ua:165,fa:350}),e:S({th:90,sh:180,ua:5,fa:5})},
    ohpstand:{tr:"hand",s:S({ua:165,fa:350}),e:S({ua:5,fa:5})},
    zpress:{tr:"hand",anchor:{pt:"hip",at:[55,184]},s:S({th:90,sh:90,ua:165,fa:350}),e:S({th:90,sh:90,ua:5,fa:5})},
    row:{tr:"hand",s:S({t:55,th:165,sh:190}),e:S({t:55,th:165,sh:190,ua:232,fa:155})},
    row1:{tr:"hand",s:S({t:25,th:170,sh:185,th2:195,ua:95,fa:95,ua2:180,fa2:180}),e:S({t:20,th:170,sh:185,th2:195,ua:222,fa:105,ua2:180,fa2:180})},
    seatedrow:{tr:"hand",prop:"footplate",anchor:{pt:"hip",at:[40,182]},s:S({t:18,th:78,sh:112,ua:88,fa:88}),e:S({t:355,th:78,sh:112,ua:215,fa:95})},
    invrow:{tr:"hand",level:["foot","hand",-92],s:S({t:75,th:255,sh:255,ua:355,fa:355}),e:S({t:68,th:248,sh:248,ua:230,fa:20})},
    inclinepushup:{tr:"hand",level:["foot","hand",-70],s:S({t:65,th:245,sh:245,ua:155,fa:155}),e:S({t:62,th:242,sh:242,ua:235,fa:140})},
    pushup:{tr:"neck",level:["foot","hand",0],s:S({t:80,th:260,sh:260,ua:180,fa:180}),e:S({t:84,th:264,sh:264,ua:255,fa:160})},
    plank:{tr:"none",hold:1,level:["foot","hand",0],s:S({t:80,th:262,sh:262,ua:180,fa:95}),e:S({t:81,th:263,sh:263,ua:182,fa:95})},
    sideplank:{tr:"hip",level:["foot","hand",0],s:S({t:84,th:265,sh:265,ua:180,fa:95}),e:S({t:76,th:257,sh:257,ua:182,fa:95})},
    climber:{tr:"none",level:["foot2","hand",0],c:["foot2"],s:S({t:75,th:255,sh:255,th2:255,sh2:255}),e:S({t:75,th:150,sh:245,th2:255,sh2:255})},
    burpee:{tr:"none",s:S({}),m:S({t:55,th:95,sh:205,ua:175,fa:175}),e:S({ua:15,fa:10,air:22})},
    squatjump:{tr:"none",s:S({t:35,th:95,sh:205,ua:215,fa:215}),e:S({ua:20,fa:15,air:22})},
    jack:{tr:"none",s:F({ua:186,fa:186,th:178,sh:180}),e:F({ua:30,fa:10,th:160,sh:166,air:5})},
    skater:{tr:"none",s:F({dx:-28,ua:210,fa:215,ua2:200,fa2:195,th:180,sh:180,th2:160,sh2:80}),e:F({dx:28,ua:160,fa:165,ua2:150,fa2:145,th:200,sh:280,th2:180,sh2:180})},
    march:{tr:"foot",s:S({}),e:S({th:95,sh:180})},
    highknees:{tr:"foot",s:S({ua:200,fa:120,ua2:160,fa2:60}),e:S({th:95,sh:180,ua:160,fa:60,ua2:200,fa2:120})},
    deadbug:{tr:"none",anchor:{pt:"hip",at:[95,178]},s:S({t:270,th:0,sh:90,ua:0,fa:0}),e:S({t:270,th:82,sh:85,th2:0,sh2:90,ua:275,fa:275,ua2:0,fa2:0})},
    kneeraise:{tr:"foot",prop:"bar-hand",anchor:{pt:"hand",at:[80,26]},s:S({ua:0,fa:0}),e:S({ua:0,fa:0,th:72,sh:170})},
    hang:{tr:"none",hold:1,anchor:{pt:"hand",at:[80,26]},s:S({ua:0,fa:0,th:185,sh:190}),e:S({ua:0,fa:0,th:185,sh:190,sg:-5})},
    chin:{tr:"neck",anchor:{pt:"hand",at:[88,26]},s:S({ua:0,fa:0,th:185,sh:200}),e:S({ua:165,fa:5,th:185,sh:200})},
    pullupw:{tr:"neck",anchor:{pt:"hand",at:[110,26]},s:F({ua:22,fa:22}),e:F({ua:112,fa:355})},
    dip:{tr:"neck",anchor:{pt:"hand",at:[88,100]},s:S({t:5,th:190,sh:230}),e:S({t:25,th:195,sh:235,ua:262,fa:170})},
    pulldown:{tr:"hand",c:["knee","foot"],s:S({t:350,sh:270,ua:15,fa:10}),e:S({t:345,sh:270,ua:190,fa:25})},
    straightarm:{tr:"hand",s:S({t:25,th:175,sh:185,ua:55,fa:55}),e:S({t:25,th:175,sh:185,ua:172,fa:172})},
    pushdown:{tr:"hand",s:S({t:12,ua:178,fa:40}),e:S({t:12,ua:178,fa:178})},
    ohtri:{tr:"hand",s:S({t:30,th:165,sh:185,th2:195,ua:10,fa:200}),e:S({t:30,th:165,sh:185,th2:195,ua:40,fa:45})},
    facepull:{tr:"hand",s:S({t:350,ua:80,fa:80}),e:S({t:350,ua:290,fa:60})},
    flyhigh:{tr:"hand",s:F({ua:55,fa:60}),e:F({ua:195,fa:200,al:.85})},
    flymid:{tr:"hand",s:F({ua:90,fa:95}),e:F({ua:100,fa:100,al:.16})},
    flylow:{tr:"hand",s:F({ua:160,fa:160}),e:F({ua:290,fa:290,al:.26})},
    lateral:{tr:"hand",s:F({ua:195,fa:195,ua2:180,fa2:180}),e:F({ua:95,fa:95,ua2:180,fa2:180})},
    yraise:{tr:"hand",s:F({ua:200,fa:200}),e:F({ua:38,fa:38})},
    reardelt:{tr:"hand",s:F({ua:250,fa:250,al:.35}),e:F({ua:92,fa:92})},
    highcurl:{tr:"hand",s:F({ua:90,fa:90}),e:F({ua:90,fa:340})},
    curl:{tr:"hand",s:S({}),e:S({ua:175,fa:25})},
    bayesian:{tr:"hand",s:S({t:8,th:165,sh:190,th2:195,ua:205,fa:205}),e:S({t:8,th:165,sh:190,th2:195,ua:205,fa:15})},
    pullthrough:{tr:"hand",s:S({t:78,th:165,sh:192,ua:198,fa:198}),e:S({ua:185,fa:185})},
    kickback:{tr:"foot2",c:["foot"],s:S({t:45,ua:110,fa:110}),e:S({t:45,ua:110,fa:110,th2:232,sh2:236})},
    cablepress:{tr:"hand",s:S({th:170,th2:195,sh2:190,ua:225,fa:80}),e:S({th:170,th2:195,sh2:190,ua:88,fa:88})},
    pallof:{tr:"hand",s:S({ua:170,fa:40}),e:S({ua:90,fa:90})},
    crunch:{tr:"hand",c:["knee","foot"],s:S({t:15,sh:270,ua:20,fa:200}),e:S({t:110,sh:270,ua:115,fa:295})},
    uprow:{tr:"hand",s:S({}),e:S({ua:105,fa:215})},
    chophigh:{tr:"hand",s:F({ua:40,fa:40,ua2:62,fa2:55}),e:F({ua:215,fa:220,ua2:200,fa2:200})},
    choplow:{tr:"hand",s:F({ua:200,fa:200,ua2:195,fa2:195}),e:F({ua:40,fa:40,ua2:62,fa2:55})},
    rainbow:{tr:"hand",s:F({ua:150,fa:150,ua2:165,fa2:150}),m:F({ua:5,fa:0,ua2:-5,fa2:0}),e:F({ua:-165,fa:-150,ua2:-150,fa2:-150})},
    lmpress:{tr:"hand",s:S({th:170,th2:195,sh2:190,ua:165,fa:350}),e:S({th:170,th2:195,sh2:190,ua:55,fa:55})},
    thruster:{tr:"hand",s:S({t:30,th:95,sh:205,ua:175,fa:20}),e:S({ua:30,fa:30})},
    squatrow:{tr:"hand",s:S({t:30,th:100,sh:205,ua:80,fa:80}),e:S({ua:220,fa:100})},
    shrug:{tr:"hand",s:S({}),e:S({sg:7})},
    calf:{tr:"neck",s:S(BACK),e:S(M(BACK,{air:9}))},
    pullapart:{tr:"hand",s:F({ua:100,fa:100,al:.2}),e:F({ua:90,fa:90})}
  };

  // ---------- skeleton from a pose (relative to hip at 0,0) ----------
  function skeleton(p){
    const k={hip:[0,0]};
    if(p.v==="front"){
      const al=p.al==null?1:p.al;
      k.neck=[0,-LEN.t+(p.sg?-p.sg:0)]; k.head=[0,-LEN.t-LEN.head-1];
      k.sh=[13,-LEN.t+4-(p.sg||0)]; k.sh2=[-13,-LEN.t+4-(p.sg||0)];
      const ua2=p.ua2!=null?p.ua2:360-p.ua, fa2=p.fa2!=null?p.fa2:360-p.fa;
      k.elbow=add(k.sh,dir(p.ua,LEN.ua*al)); k.hand=add(k.elbow,dir(p.fa,LEN.fa*al));
      k.elbow2=add(k.sh2,dir(ua2,LEN.ua*al)); k.hand2=add(k.elbow2,dir(fa2,LEN.fa*al));
      k.hipR=[7,0]; k.hipL=[-7,0];
      const th2=p.th2!=null?p.th2:360-p.th, sh2=p.sh2!=null?p.sh2:360-p.sh;
      k.knee=add(k.hipR,dir(p.th,LEN.th)); k.foot=add(k.knee,dir(p.sh,LEN.sh));
      k.knee2=add(k.hipL,dir(th2,LEN.th)); k.foot2=add(k.knee2,dir(sh2,LEN.sh));
      k.toe=add(k.foot,[6,0]); k.toe2=add(k.foot2,[-6,0]);
    } else {
      k.neck=dir(p.t,LEN.t); k.head=add(k.neck,dir(p.t,LEN.head+1));
      k.sh=add(k.neck,[0,-(p.sg||0)]); k.sh2=k.sh;
      k.elbow=add(k.sh,dir(p.ua,LEN.ua)); k.hand=add(k.elbow,dir(p.fa,LEN.fa));
      k.elbow2=add(k.sh,dir(p.ua2!=null?p.ua2:p.ua,LEN.ua)); k.hand2=add(k.elbow2,dir(p.fa2!=null?p.fa2:p.fa,LEN.fa));
      k.hipR=k.hip; k.hipL=k.hip;
      k.knee=dir(p.th,LEN.th); k.foot=add(k.knee,dir(p.sh,LEN.sh));
      k.knee2=dir(p.th2!=null?p.th2:p.th,LEN.th); k.foot2=add(k.knee2,dir(p.sh2!=null?p.sh2:p.sh,LEN.sh));
      // toes point "forward" relative to shin (90° to the shin, toward facing direction)
      const toeA=(a)=>{let t=a-90; return t;};
      k.toe=add(k.foot,dir(toeA(p.sh)+0,8)); k.toe2=add(k.foot2,dir(toeA(p.sh2!=null?p.sh2:p.sh),8));
    }
    return k;
  }
  // ---------- place a skeleton inside the panel ----------
  function place(p,arch){
    const k=skeleton(p);
    const pts=Object.keys(k);
    if(arch.level){ // rotate the whole body around one point so another sits at a set height
      const [a,b,dy]=arch.level, A=k[a], B=k[b];
      const d=Math.hypot(B[0]-A[0],B[1]-A[1]), phi=Math.atan2(B[1]-A[1],B[0]-A[0]);
      let target=Math.asin(Math.max(-1,Math.min(1,dy/d)));
      if(B[0]<A[0]) target=Math.PI-target;
      const th=target-phi, c=Math.cos(th), s=Math.sin(th);
      pts.forEach(n=>{const x=k[n][0]-A[0], y=k[n][1]-A[1]; k[n]=[A[0]+x*c-y*s, A[1]+x*s+y*c];});
    }
    let ox,oy;
    if(arch.anchor){ const q=k[arch.anchor.pt]; ox=arch.anchor.at[0]-q[0]; oy=arch.anchor.at[1]-q[1]; }
    else {
      const cs=arch.c||(arch.level?[arch.level[0],arch.level[1]]:["foot","foot2"]);
      const extra=arch.level?[]:["toe","toe2"].filter(()=>!arch.c);
      const maxY=Math.max(...cs.concat(extra).map(n=>k[n][1]));
      oy=G-maxY-(p.air||0);
      ox=(p.v==="front"?80:72)+(p.dx||0);
      if(arch.level) ox=78-(k.neck[0]+k.foot[0])/2;
    }
    pts.forEach(n=>{k[n]=[k[n][0]+ox,k[n][1]+oy];});
    return k;
  }
  const trackPt=(k,tr)=>tr==="neck"?k.neck:tr==="hip"?k.hip:tr==="foot"?k.foot:tr==="foot2"?k.foot2:k.hand;

  // muscles → which segments to halo
  function hiSegs(muscles){
    const s=new Set();
    muscles.forEach(m=>{
      if(/quad|hamstring|adductor/.test(m)) s.add("thigh");
      if(/glute/.test(m)) s.add("glute");
      if(/calv/.test(m)) s.add("shin");
      if(/chest|back|lats|core|oblique|traps|full/.test(m)) s.add("torso");
      if(/shoulder|delt/.test(m)) s.add("delt");
      if(/bicep|tricep/.test(m)) s.add("uarm");
      if(/forearm/.test(m)) s.add("farm");
    });
    return s;
  }

  // ---------- build one scene: arrays of lines/circles (stable order for animation) ----------
  function scene(p,arch,ex,anc){
    const k=place(p,arch), Ls=[], Cs=[], hs=anc.hs, el=ex.fig.el, pul=ex.fig.pul||"";
    const T=trackPt(k,arch.tr);
    // machine (drawn first = behind the figure)
    if(el==="smith"||el==="rack"){
      if(p.v==="front"){ Ls.push([22,10,22,G,"m"],[138,10,138,G,"m"],[14,T[1],146,T[1],"bar"]); }
      else { Ls.push([anc.t0[0],10,anc.t0[0],G,el==="rack"?"m dash":"m"]); Cs.push([T[0],T[1],9,"plate"],[T[0],T[1],3,"barc"]); }
    }
    if(el==="cable"){
      const pulleys=[];
      if(pul.startsWith("sides")){
        const y=/high/.test(pul)?22:/mid/.test(pul)?anc.sy:180;
        const Lp=[18,y], Rp=[142,y], x=/-x$/.test(pul);
        if(/high1$/.test(pul)) pulleys.push([Rp,k.hand],[Rp,k.hand2]);
        else if(/low1$/.test(pul)) pulleys.push([Lp,k.hand],[Lp,k.hand2]);
        else if(x) pulleys.push([Lp,k.hand],[Rp,k.hand2]);
        else pulleys.push([Rp,k.hand],[Lp,k.hand2]);
      } else {
        const cl=v=>Math.max(10,Math.min(150,v));
        const pos={high:[cl(anc.t0[0]+22),20],highback:[cl(anc.h0[0]-46),34],mid:[cl(anc.t0[0]+42),anc.t0[1]],
          midback:[cl(anc.h0[0]-52),anc.t0[1]],low:[cl(anc.t0[0]+34),180],lowback:[cl(anc.h0[0]-50),180]}[pul]||[140,20];
        pulleys.push([pos,T]);
      }
      pulleys.forEach(([pp,h])=>{ Ls.push([pp[0],8,pp[0],G,"m"],[pp[0],pp[1],h[0],h[1],"cable"]); Cs.push([pp[0],pp[1],4.5,"pulley"]); });
    }
    if(el==="pullup"){ if(p.v==="front") Ls.push([60,26,160,26,"bar"]); else { Ls.push([anc.t0[0]-30,10,anc.t0[0]-30,G,"m"]); Cs.push([arch.anchor.at[0],arch.anchor.at[1],3.5,"barc"]); } }
    if(el==="dip"){ Ls.push([arch.anchor.at[0]-12,arch.anchor.at[1],arch.anchor.at[0]+12,arch.anchor.at[1],"bar"],[arch.anchor.at[0]+12,arch.anchor.at[1],arch.anchor.at[0]+12,G,"m"]); }
    if(el==="landmine"){
      const pv=p.v==="front"?[80,G]:[Math.min(156,anc.h0[0]+92),G], h=p.v==="front"?[(k.hand[0]+k.hand2[0])/2,(k.hand[1]+k.hand2[1])/2]:T;
      const vx=h[0]-pv[0], vy=h[1]-pv[1], d=Math.hypot(vx,vy)||1, end=[h[0]+vx/d*14,h[1]+vy/d*14];
      Ls.push([pv[0],pv[1],end[0],end[1],"bar"]); Cs.push([pv[0],pv[1],4,"pulley"],[h[0]+vx/d*7,h[1]+vy/d*7,9,"plate"]);
    }
    // free weights: a dumbbell in each hand (vertical handle with a plate each end), or an EZ curl bar
    if(el==="db"){
      const one=ex.fig.grip==="one";
      [k.hand,k.hand2].forEach((h,j)=>{
        if(one&&j===1){ Ls.push([h[0],h[1],h[0],h[1],"bar"]); Cs.push([h[0],h[1],0.01,"plate"],[h[0],h[1],0.01,"plate"]); return; }   // one dumbbell held in both hands
        Ls.push([h[0],h[1]-5,h[0],h[1]+5,"bar"]); Cs.push([h[0],h[1]-5,3.6,"plate"],[h[0],h[1]+5,3.6,"plate"]);
      });
    }
    if(el==="ez"){
      const a=k.hand, b=k.hand2, vx=b[0]-a[0], vy=b[1]-a[1], d=Math.hypot(vx,vy);
      if(p.v==="front"&&d>6){ const ux=vx/d, uy=vy/d, e1=[a[0]-ux*9,a[1]-uy*9], e2=[b[0]+ux*9,b[1]+uy*9];
        Ls.push([e1[0],e1[1],e2[0],e2[1],"bar"]); Cs.push([e1[0],e1[1],5,"plate"],[e2[0],e2[1],5,"plate"]); }
      else { const h=a; Ls.push([h[0]-11,h[1],h[0]+11,h[1],"bar"]); Cs.push([h[0]-9,h[1],6,"plate"],[h[0]+9,h[1],6,"plate"]); }
    }
    // props (benches etc.)
    if(arch.prop==="bench-flat") Ls.push([k.hip[0]+18,152,k.neck[0]-14,152,"benchl"],[k.hip[0]+8,152,k.hip[0]+8,G,"m"],[k.neck[0],152,k.neck[0],G,"m"]);
    if(arch.prop==="bench-incline"){ const a=k.hip, b=k.neck; Ls.push([a[0]+4,a[1]+6,b[0]+4,b[1]+8,"benchl"],[a[0]+4,a[1]+6,a[0]+4,G,"m"]); }
    if(arch.prop==="seat") Ls.push([k.hip[0]-14,k.hip[1]+5,k.hip[0]+18,k.hip[1]+5,"benchl"],[k.hip[0],k.hip[1]+5,k.hip[0],G,"m"],[k.hip[0]-10,k.hip[1]+5,k.hip[0]-10,k.hip[1]-48,"benchl"]);
    if(arch.prop==="bench-neck") Ls.push([anc.n0[0]-26,anc.n0[1]+6,anc.n0[0]+6,anc.n0[1]+6,"benchl"],[anc.n0[0]-10,anc.n0[1]+6,anc.n0[0]-10,G,"m"]);
    if(arch.prop==="bench-foot2") Ls.push([anc.f20[0]-20,anc.f20[1]+4,anc.f20[0]+10,anc.f20[1]+4,"benchl"],[anc.f20[0]-5,anc.f20[1]+4,anc.f20[0]-5,G,"m"]);
    if(arch.prop==="footplate") Ls.push([k.foot[0]+5,k.foot[1]-14,k.foot[0]+5,G,"benchl"]);
    if(arch.prop==="bar-hand"||(el==="pullup"&&p.v!=="front"&&!Cs.length)){}
    // halo on target muscles (gray underlay)
    const halo=(a,b)=>Ls.push([a[0],a[1],b[0],b[1],"hi"]);
    if(hs.has("torso")) halo(k.hip,k.neck);
    if(hs.has("thigh")){ halo(k.hipR,k.knee); halo(k.hipL,k.knee2); }
    if(hs.has("shin")){ halo(k.knee,k.foot); halo(k.knee2,k.foot2); }
    if(hs.has("uarm")){ halo(k.sh,k.elbow); halo(k.sh2,k.elbow2); }
    if(hs.has("farm")){ halo(k.elbow,k.hand); halo(k.elbow2,k.hand2); }
    Cs.push([k.hip[0],k.hip[1],hs.has("glute")?8:0.01,"hic"],[k.sh[0],k.sh[1],hs.has("delt")?7:0.01,"hic"],[k.sh2[0],k.sh2[1],hs.has("delt")?7:0.01,"hic"]);
    // far limbs (dimmer), torso, near limbs
    Ls.push([k.sh2[0],k.sh2[1],k.elbow2[0],k.elbow2[1],"f2"],[k.elbow2[0],k.elbow2[1],k.hand2[0],k.hand2[1],"f2"],
            [k.hipL[0],k.hipL[1],k.knee2[0],k.knee2[1],"f2"],[k.knee2[0],k.knee2[1],k.foot2[0],k.foot2[1],"f2"],[k.foot2[0],k.foot2[1],k.toe2[0],k.toe2[1],"f2"]);
    if(p.v==="front") Ls.push([k.sh2[0],k.sh2[1],k.sh[0],k.sh[1],"f"],[k.hipL[0],k.hipL[1],k.hipR[0],k.hipR[1],"f"]);
    Ls.push([k.hip[0],k.hip[1],k.neck[0],k.neck[1],"f"],
            [k.hipR[0],k.hipR[1],k.knee[0],k.knee[1],"f"],[k.knee[0],k.knee[1],k.foot[0],k.foot[1],"f"],[k.foot[0],k.foot[1],k.toe[0],k.toe[1],"f"],
            [k.sh[0],k.sh[1],k.elbow[0],k.elbow[1],"f"],[k.elbow[0],k.elbow[1],k.hand[0],k.hand[1],"f"]);
    Cs.push([k.head[0],k.head[1],LEN.head,"head"]);
    return {Ls,Cs,T};
  }

  const n1=v=>Math.round(v*10)/10;
  function staticSVG(sc,cls){
    return sc.Ls.map(l=>`<line class="${l[4]} ${cls||""}" x1="${n1(l[0])}" y1="${n1(l[1])}" x2="${n1(l[2])}" y2="${n1(l[3])}"/>`).join("")+
           sc.Cs.map(c=>`<circle class="${c[3]} ${cls||""}" cx="${n1(c[0])}" cy="${n1(c[1])}" r="${n1(c[2])}"/>`).join("");
  }
  // interpolate between two poses (numeric, not shortest-angle — archetypes choose their own path)
  function lerpPose(a,b,u){
    const o=Object.assign({},a);
    const keys=new Set([...Object.keys(a),...Object.keys(b)]);
    keys.forEach(key=>{
      if(key==="v") return;
      const defs={t:0,th:180,sh:180,ua:180,fa:180,air:0,dx:0,sg:0,al:1};
      let va=a[key], vb=b[key];
      if(va==null) va=(key.endsWith("2")&&a[key.slice(0,-1)]!=null&&a.v==="side")?a[key.slice(0,-1)]:(key.endsWith("2")&&a.v==="front"?360-(a[key.slice(0,-1)]==null?180:a[key.slice(0,-1)]):defs[key]);
      if(vb==null) vb=(key.endsWith("2")&&b[key.slice(0,-1)]!=null&&b.v==="side")?b[key.slice(0,-1)]:(key.endsWith("2")&&b.v==="front"?360-(b[key.slice(0,-1)]==null?180:b[key.slice(0,-1)]):defs[key]);
      if(typeof va==="number"&&typeof vb==="number") o[key]=va+(vb-va)*u;
    });
    return o;
  }
  let uid=0;
  /** Render the START | END | LOOP figure strip for an exercise. */
  function render(ex,opts){
    opts=opts||{};
    const arch=P[ex.fig.p]; if(!arch) return "";
    const id="fg"+(++uid);
    const k0=place(arch.s,arch);
    const anc={t0:trackPt(k0,arch.tr),h0:k0.hip,n0:k0.neck,f20:k0.foot2,sy:k0.sh[1],hs:hiSegs(ex.m)};
    const s0=scene(arch.s,arch,ex,anc), s1=scene(arch.e,arch,ex,anc);
    const ghost=scene(arch.s,arch,ex,anc);
    // motion arrow from start track point to end track point
    let arrow="";
    if(arch.tr!=="none"&&!arch.hold){
      const a=s0.T,b=s1.T,dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
      if(len>6){
        const mx=(a[0]+b[0])/2-dy*0.18, my=(a[1]+b[1])/2+dx*0.18;
        const sh=(v,t)=>[v[0]+(dx/len)*t,v[1]+(dy/len)*t];
        const A=sh(a,4),B=sh(b,-6);
        arrow=`<path class="arrow" d="M${n1(A[0])},${n1(A[1])} Q${n1(mx)},${n1(my)} ${n1(B[0])},${n1(B[1])}" marker-end="url(#${id}a)"/>`;
      }
    }
    // animation frames: start → (mid) → end, then back (ping-pong)
    const seq=[arch.s].concat(arch.m?[arch.m]:[]).concat([arch.e]);
    const frames=[], N=8;
    for(let i=0;i<seq.length-1;i++) for(let j=0;j<N;j++){ const u=j/N, e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2; frames.push(lerpPose(seq[i],seq[i+1],e)); }
    frames.push(seq[seq.length-1]);
    const loop=frames.concat(frames.slice(0,-1).reverse());
    // hold a moment at each end
    const fr=[loop[0],loop[0]].concat(loop).concat([loop[0]]);
    const mid=Math.floor(fr.length/2); fr.splice(mid,0,fr[mid],fr[mid]);
    const scenes=fr.map(p=>scene(p,arch,ex,anc));
    const dur=(arch.hold?3:2.6)+"s";
    const anim=scenes[0].Ls.map((l,i)=>{
      const v=c=>scenes.map(s=>n1(s.Ls[i][c])).join(";");
      return `<line class="${l[4]}" x1="${n1(l[0])}" y1="${n1(l[1])}" x2="${n1(l[2])}" y2="${n1(l[3])}">`+
        ["x1","y1","x2","y2"].map((a,c)=>`<animate attributeName="${a}" values="${v(c)}" dur="${dur}" repeatCount="indefinite"/>`).join("")+`</line>`;
    }).join("")+scenes[0].Cs.map((c,i)=>{
      const v=ci=>scenes.map(s=>n1(s.Cs[i][ci])).join(";");
      return `<circle class="${c[3]}" cx="${n1(c[0])}" cy="${n1(c[1])}" r="${n1(c[2])}"><animate attributeName="cx" values="${v(0)}" dur="${dur}" repeatCount="indefinite"/><animate attributeName="cy" values="${v(1)}" dur="${dur}" repeatCount="indefinite"/></circle>`;
    }).join("");
    const lab=(x,t)=>`<text class="flab" x="${x+8}" y="16">${t}</text>`;
    const ground=x=>`<line class="gnd" x1="${x+4}" y1="${G}" x2="${x+W-4}" y2="${G}"/>`;
    return `<div class="figwrap"><div class="figscroll"><svg class="fig" id="${id}" viewBox="0 0 ${W*3} ${H}" role="img" aria-label="${ex.n}: start and end positions with looping animation">
      <defs><marker id="${id}a" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="arrowhead"/></marker></defs>
      <g>${ground(0)}${staticSVG(s0)}${lab(0,"01 START")}</g>
      <line class="div" x1="${W}" y1="6" x2="${W}" y2="${H-6}"/>
      <g transform="translate(${W},0)">${ground(0)}<g opacity=".22">${staticSVG(ghost)}</g>${staticSVG(s1)}${arrow}${lab(0,arch.hold?"02 HOLD":"02 END")}</g>
      <line class="div" x1="${W*2}" y1="6" x2="${W*2}" y2="${H-6}"/>
      <g transform="translate(${W*2},0)">${ground(0)}${anim}${lab(0,"03 LOOP")}</g>
    </svg></div>
    <div class="figbar"><button class="btn sm figplay" data-fig="${id}" aria-pressed="true">❚❚ Pause</button><span class="small muted">Gray halo = target muscles · arrow = bar / cable / body path</span></div></div>`;
  }
  return {render,POSES:P};
})();
