/* =====================================================================
   ONBOARDING WIZARD — one question per screen, big monochrome type.
   Runs on first launch (no profile yet) and from Profile → "+ New".
   Steps: safety → name → body → level → goals → schedule → style → preferences → summary.
   ===================================================================== */
const WSTEPS=["safety","name","body","level","goals","schedule","style","prefs","summary"];
const LEVEL_TXT={beginner:["Beginner","New to lifting, or coming back after a long break."],intermediate:["Intermediate","Training steadily for 6 months to 2 years."],advanced:["Advanced","2+ years of steady training. Comfortable with heavy compound lifts."]};
const GOAL_TXT={fat:["Fat loss","Burn more, rest less."],muscle:["Muscle gain","More volume, steady overload."],strength:["Strength","Heavier loads, lower reps."],endurance:["Endurance","Stamina and work capacity."]};
let W=null;

function startWizard(opts){
  opts=opts||{};
  const d=newProfile(); d.name=""; d.custom.favorites=[]; d.custom.excluded=[]; d._new=true;
  W={i:0,d:d,cancel:!!opts.cancelable,ack:!!opts.ackOnly,accepted:!!state.accepted,exQ:"",exOpen:false,err:""};
  if(state.accepted&&!W.ack) W.i=1;                 // already acknowledged the safety note: skip that screen
  document.body.classList.add("wiz-open");
  wizRender();
}
function wizClose(){ W=null; $("#wizHost").innerHTML=""; document.body.classList.remove("wiz-open"); }
function wizRead(){
  if(!W) return; const d=W.d, g=id=>document.getElementById(id), step=WSTEPS[W.i];
  if(step==="safety"&&g("w-accept")) W.accepted=g("w-accept").checked;
  if(step==="name"&&g("w-name")) d.name=g("w-name").value.trim();
  if(step==="body"){
    if(g("w-age")) d.age=+g("w-age").value||"";
    if(g("w-bw")){ const v=+g("w-bw").value, shown=d.bwLb===""?"":(d.unit==="kg"?Math.round(toKg(d.bwLb)*10)/10:Math.round(d.bwLb*10)/10); if(v!==shown) d.bwLb=v?(d.unit==="kg"?toLb(v):v):""; }
    if(g("w-h")){ const v=+g("w-h").value; d.heightIn=v?(d.unit==="kg"?v/2.54:v):""; }
  }
  if(step==="schedule"&&g("w-min")){ const v=+g("w-min").value; if(v) d.minutes=Math.min(120,Math.max(20,v)); }
}
function wizValid(){
  const d=W.d, step=WSTEPS[W.i];
  if(step==="safety"&&!W.accepted) return "Tick the box to continue.";
  if(step==="name"&&!d.name) return "Add a name (any name works).";
  if(step==="body"){
    if(!(d.age>=13&&d.age<=95)) return "Enter an age between 13 and 95.";
    if(!(d.bwLb>=60&&d.bwLb<=700)) return "Enter your body weight.";
  }
  if(step==="goals"&&!d.goals.length) return "Pick at least one goal.";
  return "";
}
const optBtn=(act,attrs,on,title,sub)=>`<button type="button" class="opt ${on?"on":""}" data-act="${act}" ${attrs} aria-pressed="${on}"><span class="opt-t">${title}</span><span class="opt-s">${sub}</span></button>`;
function wizStep(step){
  const d=W.d, c=d.custom, unit=d.unit;
  const bwShown=d.bwLb===""?"":(unit==="kg"?Math.round(toKg(d.bwLb)*10)/10:Math.round(d.bwLb*10)/10);
  const hShown=d.heightIn===""?"":(unit==="kg"?Math.round(d.heightIn*2.54):Math.round(d.heightIn*10)/10);
  const seg=(k,opts,val)=>`<div class="seg wseg" role="group">${opts.map(o=>`<button type="button" class="${String(val)===String(o[0])?"on":""}" data-act="wiz-set" data-k="${k}" data-v="${o[0]}" aria-pressed="${String(val)===String(o[0])}">${o[1]}</button>`).join("")}</div>`;
  switch(step){
  case "safety": return `<div class="kicker">Before you start</div><h1 class="wq">Train smart.</h1>
    <ol class="steps"><li><b>Check with your doctor</b> before starting any exercise program, especially with a medical condition, injury, pregnancy, or if you're new to exercise.</li>
    <li><b>Start light.</b> Suggested weights are estimates and deliberately conservative.</li>
    <li><b>Always set the Smith safety spotter arms.</b> Return cables slowly, because the 2:1 cable can snap back.</li>
    <li><b>Stop if you feel pain,</b> dizziness or chest discomfort.</li></ol>
    <label class="check wcheck"><input type="checkbox" id="w-accept" ${W.accepted?"checked":""}> <span>I understand. This is general fitness information, not medical advice.</span></label>
    <p class="small muted">Not affiliated with Major Fitness, Beachbody/P90X or Caroline Girvan.</p>
    ${W.ack?"":`<p class="small"><a href="#" data-act="wiz-sample">Explore with sample data instead</a> <span class="muted">(a demo profile you can delete later)</span></p>`}`;
  case "name": return `<div class="kicker">Profile</div><h1 class="wq">What should we call you?</h1>
    <input class="wbig" id="w-name" value="${esc(d.name)}" placeholder="Your name" maxlength="30" autocomplete="given-name" aria-label="Name">
    <p class="small muted">Everything stays on this device. Nothing is uploaded.</p>`;
  case "body": return `<div class="kicker">Starting weights</div><h1 class="wq">A little about you.</h1><p class="whint">We filled in typical numbers. <b>Change them to yours</b>, because they set your starting weights.</p>
    <div class="grid g2 tight"><div><label for="w-age">Age</label><input class="wbig" id="w-age" type="number" inputmode="numeric" min="13" max="95" value="${esc(d.age)}"></div>
    <div><label>Sex</label>${seg("sex",[["male","Male"],["female","Female"]],d.sex)}</div></div>
    <div class="grid g2 tight"><div><label for="w-bw">Body weight</label><div class="row nowrap"><input class="wbig" id="w-bw" type="number" inputmode="decimal" step="0.1" value="${bwShown}">${seg("unit",[["lb","lb"],["kg","kg"]],unit)}</div></div>
    <div><label for="w-h">Height, optional (${unit==="kg"?"cm":"in"})</label><input class="wbig" id="w-h" type="number" inputmode="decimal" value="${hShown}" placeholder="—"></div></div>
    <p class="small muted">Used only to scale your suggested starting weights. Sex and age adjust them conservatively.</p>`;
  case "level": return `<div class="kicker">Experience</div><h1 class="wq">Your fitness level?</h1>
    <div class="opts">${LEVELS.map(l=>optBtn("wiz-set",`data-k="level" data-v="${l}"`,d.level===l,LEVEL_TXT[l][0],LEVEL_TXT[l][1])).join("")}</div>`;
  case "goals": return `<div class="kicker">Goals</div><h1 class="wq">What are you training for?</h1><p class="muted">Pick one or more.</p>
    <div class="opts two">${GOALS.map(g=>optBtn("wiz-goal",`data-g="${g[0]}"`,d.goals.includes(g[0]),GOAL_TXT[g[0]][0],GOAL_TXT[g[0]][1])).join("")}</div>`;
  case "schedule": return `<div class="kicker">Schedule</div><h1 class="wq">How often, and how long?</h1>
    <label>Days per week</label><div class="daybtns">${[2,3,4,5,6].map(n=>`<button type="button" class="daybtn ${d.days===n?"on":""}" data-act="wiz-set" data-k="days" data-v="${n}" aria-pressed="${d.days===n}">${n}</button>`).join("")}</div>
    <label>Minutes per session</label><div class="chips">${[30,45,60,75,90].map(m=>`<button type="button" class="chip big ${d.minutes===m?"on":""}" data-act="wiz-set" data-k="minutes" data-v="${m}" aria-pressed="${d.minutes===m}">${m}</button>`).join("")}</div>
    <div class="row" style="margin-top:10px"><span class="muted small">or exactly</span><input id="w-min" class="wsmall" type="number" min="20" max="120" step="5" inputmode="numeric" value="${d.minutes}" aria-label="Minutes per session"></div>
    <p class="small muted">Each day is trimmed or extended to fit your time.</p>${d.style==="ulf"?`<p class="small muted">Upper / Lower / Full is always 3 days a week (Upper, Lower, Full Body), built for about 45 minutes.</p>`:""}`;
  case "style": return `<div class="kicker">Style</div><h1 class="wq">Pick a training style.</h1><p class="muted">You can switch any time from the Plan or Today screen.</p>
    <div class="opts">${STYLE_ORDER.map(k=>optBtn("wiz-set",`data-k="style" data-v="${k}"`,d.style===k,STYLES[k].name+' <span class="opt-i">'+STYLES[k].inspired+'</span>',STYLES[k].line)).join("")}</div>`;
  case "prefs": return `<div class="kicker">Preferences · optional</div><h1 class="wq">Make it yours.</h1>
    <label>Intensity</label>${seg("intensity",[[-1,"Easier"],[0,"Standard"],[1,"Harder"]],c.intensity||0)}
    ${d.style==="bodybuilding"?`<label>Split</label>${seg("split",[["auto","Auto"],["fb","Full body"],["ppl","Push/Pull/Legs"],["ul","Upper/Lower"],["bro","Bro split"]],c.split||"auto")}`:""}
    <div class="opts two" style="margin-top:14px">
      ${optBtn("wiz-flag",'data-f="cardio"',c.cardio!==false,"Cardio","Finishers and conditioning")}
      ${optBtn("wiz-flag",'data-f="flex"',c.flex!==false,"Flexibility","Yoga and mobility work")}
      ${optBtn("wiz-flag",'data-f="core"',c.core!==false,"Core finisher","Add a core finisher to every workout (5–8 min of abs at the end)")}</div>
    <details class="wex" ${W.exOpen?"open":""}><summary>Favorite or skip exercises <span class="muted small">(${(c.favorites||[]).length} ★ · ${(c.excluded||[]).length} ⊘)</span></summary>
      <input id="w-exq" placeholder="Search exercises…" value="${esc(W.exQ)}" autocomplete="off" aria-label="Search exercises"><div class="list" id="w-exlist">${wizExList()}</div></details>`;
  case "summary": {
    const prof=wizProfile(), plan=generatePlan(prof,777);
    const row=(k,v,s)=>`<div class="srow"><span class="kicker">${k}</span><b>${v}</b><a href="#" data-act="wiz-goto" data-s="${s}" class="small">Edit</a></div>`;
    return `<div class="kicker">Review</div><h1 class="wq">Ready to build.</h1>
     <div class="sumrows">${row("Name",esc(prof.name),1)}${row("Body",`${prof.age} · ${prof.sex} · ${unit==="kg"?Math.round(toKg(prof.bwLb))+" kg":Math.round(prof.bwLb)+" lb"}${prof.heightIn?" · "+(unit==="kg"?Math.round(prof.heightIn*2.54)+" cm":Math.round(prof.heightIn)+" in"):""}`,2)}
     ${row("Level",LEVEL_TXT[prof.level][0],3)}${row("Goals",prof.goals.map(g=>GOAL_TXT[g][0]).join(", "),4)}${row("Schedule",`${prof.days} days · ${prof.minutes} min`,5)}
     ${row("Style",STYLES[prof.style].name,6)}${row("Preferences",`${["Easier","Standard","Harder"][(prof.custom.intensity||0)+1]} · cardio ${prof.custom.cardio!==false?"on":"off"} · core finisher ${prof.custom.core!==false?"on":"off"} · flexibility ${prof.custom.flex!==false?"on":"off"}`,7)}</div>
     <div class="kicker" style="margin-top:20px">Your week</div>
     <div class="grid g3 tight">${plan.days.map((x,i)=>`<div class="mini"><div class="mono small">${pad2(i+1)}</div><b>${esc(x.name)}</b><div class="small muted mono">${estimateDay(x,plan,1,prof)} min</div></div>`).join("")}</div>`; }
  }
  return "";
}
function wizExList(){
  const c=W.d.custom, q=W.exQ.toLowerCase();
  return LIBRARY.filter(e=>!q||(e.n+" "+e.m.join(" ")).toLowerCase().includes(q)).map(e=>`<div class="listrow"><span class="grow"><b>${esc(e.n)}</b> <span class="muted small">${ST_LABEL[e.st]}</span></span>
    <button type="button" class="btn sm icon ${c.favorites.includes(e.id)?"on":""}" data-act="wiz-fav" data-id="${e.id}" aria-pressed="${c.favorites.includes(e.id)}" aria-label="Favorite ${esc(e.n)}">★</button>
    <button type="button" class="btn sm icon ${c.excluded.includes(e.id)?"on":""}" data-act="wiz-exc" data-id="${e.id}" aria-pressed="${c.excluded.includes(e.id)}" aria-label="Skip ${esc(e.n)}">⊘</button></div>`).join("");
}
function wizProfile(){ const d=JSON.parse(JSON.stringify(W.d)); delete d._new; if(!d.name) d.name="Me"; return d; }
function wizRender(){
  if(!W) return;
  const step=WSTEPS[W.i], n=WSTEPS.length, first=W.i===(state.accepted&&!W.ack?1:0), last=step==="summary";
  const label=step==="safety"?(W.ack?"I understand":"I understand"):last?"Build my plan":"Next";
  $("#wizHost").innerHTML=`<div class="wiz" role="dialog" aria-modal="true" aria-label="Set up your plan"><div class="wiz-in">
    <div class="wiz-top"><div class="wiz-prog" aria-hidden="true">${WSTEPS.map((s,i)=>`<i class="${i<=W.i?"on":""}"></i>`).join("")}</div>
      <div class="row"><span class="kicker">Step ${W.i+1} of ${n}</span><span class="spacer"></span>${W.cancel||W.ack?`<button class="btn sm" data-act="wiz-cancel">Close ✕</button>`:""}</div></div>
    <div class="wiz-body" data-step="${step}" id="wizBody">${wizStep(step)}<p class="werr" id="wizErr" role="alert">${esc(W.err)}</p></div>
    <div class="wiz-nav"><button class="btn big" data-act="wiz-back" ${first?"disabled":""}>← Back</button><button class="btn primary big grow" data-act="wiz-next">${label} →</button></div></div></div>`;
  W.err="";
  const wb=$("#wizHost .wiz"); if(wb) wb.scrollTop=0;
  if(step==="style"){ const o=document.querySelector("#wizHost .opt.on"); if(o&&o.scrollIntoView) setTimeout(()=>o.scrollIntoView({block:"center"}),30); }
}
function wizNext(){
  wizRead(); const err=wizValid(); if(err){ W.err=err; const e=$("#wizErr"); if(e) e.textContent=err; return; }
  const step=WSTEPS[W.i];
  if(step==="safety"){ state.accepted=true; save(); if(W.ack){ wizClose(); render(); return; } }
  if(step==="summary") return wizFinish();
  W.i++; wizRender();
}
function wizBack(){ wizRead(); const min=(state.accepted&&!W.ack)?1:0; if(W.i>min){ W.i--; wizRender(); } }
function wizFinish(){
  const d=wizProfile(); d.id=uid(); d.name=d.name.trim()||"Me";
  state.profiles.push(d); state.activeId=d.id; state.accepted=true;
  state.plans[d.id]=generatePlan(d); ui.week=1; draft=null; save();
  wizClose(); setTab("plan"); toast("Your plan is ready"); checkHash();
}

/* =====================================================================
   STYLE SWITCHER + SAVED PLANS
   The current plan can always be swapped for another style. The plan being replaced is kept
   (unless you untick the box) in "My plans", so edits are never lost by accident.
   Logs and history are never touched.
   ===================================================================== */
const MAXSAVED=8;
function savedPlans(pid){ return state.saved[pid]||(state.saved[pid]=[]); }
function archivePlan(pid,plan){
  if(!plan) return; const arr=savedPlans(pid);
  const i=arr.findIndex(x=>x.id===plan.id); if(i>=0) arr.splice(i,1);
  arr.unshift(plan); if(arr.length>MAXSAVED) arr.length=MAXSAVED;
}
function renderStyleBar(){
  const el=$("#styleBar"); if(!el) return;
  const p=active(), plan=p&&planOf(p.id);
  if(!(TAB==="plan"||TAB==="today")||!plan){ el.innerHTML=""; el.classList.add("hidden"); return; }
  el.classList.remove("hidden");
  const n=savedPlans(p.id).length+1;
  el.innerHTML=`<div class="sb-in"><span class="kicker sb-l">Style</span>
    <div class="sb-chips" role="group" aria-label="Workout style">${STYLE_ORDER.map(k=>`<button class="chip ${plan.style===k?"on":""}" data-act="style-pick" data-s="${k}" aria-pressed="${plan.style===k}">${STYLES[k].name}</button>`).join("")}</div>
    <button class="btn sm" data-act="plans-modal">My plans · ${n}</button></div>`;
  const on=el.querySelector(".chip.on"), sc=el.querySelector(".sb-chips"); if(on&&sc) sc.scrollLeft=Math.max(0,on.offsetLeft-sc.offsetLeft-12);
}
function styleSwitchModal(k){
  const p=active(), cur=planOf(p.id), same=savedPlans(p.id).filter(x=>x.style===k)[0];
  const s=state.sessions[p.id], mid=s&&s.ex.some(e=>e.sets.some(x=>x.done));
  modal(`<div class="row"><div class="kicker">Switch style</div><div class="spacer"></div><button class="btn sm" data-act="close">Cancel</button></div>
   <h2>Switch to ${esc(STYLES[k].name)}?</h2><p class="muted">${esc(STYLES[k].inspired)} · ${esc(STYLES[k].line)}</p>
   <div class="banner"><b>Heads up:</b> a new plan is built from your profile, so any edits you made to “${esc(cur.name)}” (swaps, sets, added or reordered exercises) will <b>not</b> carry over. Your logs and history stay exactly as they are.${mid?" <b>Your workout in progress on Today will be discarded.</b>":""}</div>
   <label class="check"><input type="checkbox" id="keepcopy" checked> <span>Keep a copy of my current plan in <b>My plans</b> so I can switch back, edits included.</span></label>
   <div class="row actions">
     ${same?`<button class="btn primary big" data-act="do-switch" data-s="${k}" data-mode="saved" data-id="${same.id}">Use my saved ${esc(STYLES[k].name)} plan</button><button class="btn big" data-act="do-switch" data-s="${k}" data-mode="fresh">Build a fresh one</button>`
        :`<button class="btn primary big" data-act="do-switch" data-s="${k}" data-mode="fresh">Switch &amp; build plan</button>`}
   </div>`);
}
function doSwitch(k,mode,id){
  const p=active(), cur=planOf(p.id), keep=$("#keepcopy")?$("#keepcopy").checked:true; let next;
  if(mode==="saved"){ const arr=savedPlans(p.id), i=arr.findIndex(x=>x.id===id); if(i<0) return; next=arr.splice(i,1)[0]; }
  else { p.style=k; next=generatePlan(p); }
  if(keep&&cur) archivePlan(p.id,cur);
  state.plans[p.id]=next; p.style=next.style; draft=null; delete state.sessions[p.id]; ui.week=next.currentWeek||1; ui.todaySel=null;
  save(); closeModal(); render(); toast("Now on "+STYLES[next.style].name);
}
function plansModal(){
  const p=active(), cur=planOf(p.id), arr=savedPlans(p.id);
  const row=(pl,activeRow)=>`<div class="planrow ${activeRow?"cur":""}"><div class="pr-info"><b class="pr-name">${esc(planTitle(pl))}</b>${activeRow?` <span class="tag inv">Active</span>`:""}<div class="muted small">${esc(STYLES[pl.style].name)} · ${esc(STYLES[pl.style].inspired)}</div><div class="small mono muted">${pl.days.length} days · ${pl.weeks} wks · ${pl.created}${pl.shared?" · shared":""}${pl.sample?" · sample":""}</div></div>
    <div class="pr-btns">${activeRow?`<span class="small muted pr-note">You're using this plan now.</span><button class="btn danger" data-act="del-plan" aria-label="Delete active plan">Delete</button>`:`<button class="btn primary" data-act="use-saved" data-id="${pl.id}">Switch to this plan</button><button class="btn danger" data-act="del-saved" data-id="${pl.id}" aria-label="Delete saved plan">Delete</button>`}</div></div>`;
  modal(`<div class="row"><h2>My plans</h2><div class="spacer"></div><button class="btn sm" data-act="close">Close</button></div>
   <p class="small muted">Plans for ${esc(p.name)}. Switching keeps the plan you leave, edits and all (up to ${MAXSAVED} saved). Your logs are shared across all plans.</p>
   ${row(cur,true)}${arr.map(x=>row(x,false)).join("")||`<p class="muted small">No saved plans yet. Switching styles saves the old one here.</p>`}
   <div class="row actions"><button class="btn" data-act="copy-plan">Save a copy of the active plan</button></div>`);
}

/* ---------- on-screen status: storage banner + error bar ---------- */
function renderStoreBanner(){
  const el=$("#storeBanner"); if(!el) return;
  el.innerHTML=STORE.ok?"":`<div class="banner warn"><b>Saving is turned off in this window</b> (${esc(STORE.why||"private or preview mode")}). The app works, but your data only lasts until you close this tab. Open the file in a normal Safari/Chrome window, or use <b>Settings → Export all</b> before you leave.</div>`;
}
function showErr(msg){
  const el=$("#errBar"); if(!el) return;
  el.innerHTML=`<div class="errin" role="alert"><b>Something went wrong.</b> <span class="mono small">${esc(String(msg).slice(0,200))}</span> <button class="btn sm" data-act="err-close">Dismiss</button></div>`; el.classList.remove("hidden");
}

/* ---------- in-app confirm (window.confirm is unreliable in iOS home-screen apps and some previews) ---------- */
let CF=null;
function ask(msg,okLabel,danger){
  return new Promise(res=>{
    if(CF) CF(false);
    CF=res; const h=$("#confirmHost");
    if(!h){ res(window.confirm(msg)); CF=null; return; }
    h.innerHTML=`<div class="cf-bg" data-act="cf-cancel"><div class="cf" role="alertdialog" aria-modal="true" aria-labelledby="cfMsg"><p id="cfMsg">${esc(msg)}</p>
      <div class="row actions"><button class="btn" data-act="cf-cancel">Cancel</button><button class="btn ${danger?"danger solid":"primary"}" data-act="cf-ok">${esc(okLabel||"OK")}</button></div></div></div>`;
    const b=h.querySelector("[data-act=cf-ok]"); if(b) b.focus({preventScroll:true});
  });
}
function cfDone(v){ const h=$("#confirmHost"); if(h) h.innerHTML=""; const r=CF; CF=null; if(r) r(v); }
function deleteActivePlan(p){
  const arr=savedPlans(p.id), cur=planOf(p.id);
  delete state.sessions[p.id]; ui.week=1; ui.todaySel=null; draft=null;
  if(arr.length){ const next=arr.shift(); state.plans[p.id]=next; p.style=next.style; ui.week=next.currentWeek||1; save(); if($("#modalHost .modal")) plansModal(); render(); toast("Plan deleted. Now on "+STYLES[next.style].name); }
  else { delete state.plans[p.id]; save(); closeModal(); render(); toast("Plan deleted"); }
  return cur;
}
