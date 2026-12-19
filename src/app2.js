/* =====================================================================
   6. UI — rendering + events (vanilla JS, event delegation via data-act)
   ===================================================================== */
const $=(s,r)=>(r||document).querySelector(s), $$=(s,r)=>Array.from((r||document).querySelectorAll(s));
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad2=n=>String(n).padStart(2,"0");
let TAB="profile";
const ui={opts:false,pick:false,week:null,editing:{},libQ:"",libSt:"",libPat:"",libMus:"",progEx:"",volWeek:0,todaySel:null};

function toast(msg){ const t=document.createElement("div"); t.className="toast"; t.textContent=msg; document.body.appendChild(t); setTimeout(()=>t.classList.add("out"),1800); setTimeout(()=>t.remove(),2300); }
function modal(html,cls){ $("#modalHost").innerHTML=`<div class="modal-bg" data-act="modal-bg"><div class="modal ${cls||""}" role="dialog" aria-modal="true">${html}</div></div>`; const f=$("#modalHost .modal button, #modalHost .modal input"); if(f) f.focus({preventScroll:true}); }
function closeModal(){ $("#modalHost").innerHTML=""; }
function download(name,text){ const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([text],{type:"application/json"})); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500); }
async function copyText(t){ try{ await navigator.clipboard.writeText(t); toast("Copied"); }catch(e){ const ta=document.createElement("textarea"); ta.value=t; document.body.appendChild(ta); ta.select(); try{document.execCommand("copy"); toast("Copied");}catch(_){toast("Select and copy manually");} ta.remove(); } }
const unitW=(ex,p)=>(ex.ld.t==="cable"||ex.ld.t==="cable2")?"pin lb":(p&&p.unit==="kg"?"kg":"lb");
const toDisp=(ex,p,lb)=>lb===""||lb==null?"":((p.unit==="kg"&&!(ex.ld.t==="cable"||ex.ld.t==="cable2"))?Math.round(toKg(+lb)*2)/2:+lb);
const fromDisp=(ex,p,v)=>v===""?"":((p.unit==="kg"&&!(ex.ld.t==="cable"||ex.ld.t==="cable2"))?Math.round(toLb(+v)*10)/10:+v);
const rxText=i=>i.fmt==="timed"?`${i.work}s on / ${i.rest}s off`:(i.hi?`${i.sets} × ${i.lo===i.hi?i.hi:i.lo+"–"+i.hi}`:`${i.sets} × ${i.work||30}s`);
const rir=r=>Math.max(0,Math.round(10-r));

function setTab(t){
  TAB=t; const nt=NAVTAB[t]||t; $$("#tabs button").forEach(b=>{b.classList.toggle("active",b.dataset.tab===nt); b.setAttribute("aria-selected",b.dataset.tab===nt);});
  $$("section.tab").forEach(s=>s.classList.toggle("show",s.id==="tab-"+t));
  render(); window.scrollTo({top:0});
}
function render(){
  const p=active();
  $("#whoBox").innerHTML=p?`<b>${esc(p.name)}</b>${p.sample?' <span class="tag sample">sample</span>':""}<br><span class="muted">${esc(p.level)} · ${p.days} d/wk · ${p.minutes} min</span>`:"";
  renderStoreBanner(); renderStyleBar();
  ({profile:renderProfile,plan:renderPlan,today:renderToday,history:renderHistory,progress:renderProgress,library:renderLibrary,machine:renderMachine,settings:renderSettings,more:renderMore})[TAB]();
}
function sampleBanner(){ return state.profiles.some(p=>p.sample)?`<div class="banner sample no-print"><b>Sample data loaded.</b> The “Sample Lifter (demo)” profile, its plan and two weeks of example logs are only there to show how things work. <button class="btn sm" data-act="remove-sample">Remove sample data</button></div>`:""; }
const needProfile=()=>`<div class="empty"><div class="hero">No profile yet.</div><p class="muted">Create a profile first. It takes 30 seconds.</p><button class="btn primary" data-act="new-profile">Create profile →</button></div>`;
const needPlan=()=>`<div class="empty"><div class="hero">No plan yet.</div><p class="muted">Build one from your profile in a second. You can change the style any time.</p><button class="btn primary big" data-act="generate">Build my plan →</button> <button class="btn big" data-act="gallery">Pick a style first</button></div>`;

/* ---------------- PROFILE ---------------- */
function newProfile(){ return {id:uid(),name:"",age:35,sex:"male",bwLb:180,unit:"lb",heightIn:"",level:"beginner",goals:["muscle"],minutes:45,days:3,style:"bodybuilding",custom:{favorites:[],excluded:[],intensity:0,cardio:true,flex:true,core:true,split:"auto"}}; }
let draft=null;
function renderProfile(){
  const p=active();
  if(!draft||(p&&draft.id!==p.id&&!draft._new)) draft=p?JSON.parse(JSON.stringify(p)):Object.assign(newProfile(),{_new:true});
  const d=draft, c=d.custom;
  const bwShown=d.unit==="kg"?Math.round(toKg(d.bwLb)*10)/10:Math.round(d.bwLb*10)/10;
  const seg=(name,opts,val)=>`<div class="seg" role="group">${opts.map(([v,l])=>`<button type="button" class="${String(val)===String(v)?"on":""}" data-act="draft" data-k="${name}" data-v="${v}">${l}</button>`).join("")}</div>`;
  $("#tab-profile").innerHTML=`${sampleBanner()}
  <div class="kicker">Profile</div>
  <div class="row top"><div class="hero">${d._new?"New profile":esc(d.name||"Profile")}</div><div class="spacer"></div>
    <div class="chips">${state.profiles.map(x=>`<button class="chip ${x.id===state.activeId&&!d._new?"on":""}" data-act="switch-profile" data-id="${x.id}">${esc(x.name)}${x.sample?" · sample":""}</button>`).join("")}<button class="chip" data-act="new-profile">+ New</button></div></div>
  <div class="grid g2">
   <div class="card">
    <h3>You</h3>
    <label for="pf-name">Name</label><input id="pf-name" data-draft="name" value="${esc(d.name)}" placeholder="e.g. Alex" autocomplete="off">
    <div class="grid g2 tight">
     <div><label for="pf-age">Age</label><input id="pf-age" type="number" min="13" max="95" inputmode="numeric" data-draft="age" value="${esc(d.age)}"></div>
     <div><label>Sex</label>${seg("sex",[["male","Male"],["female","Female"],["other","Other"]],d.sex)}</div>
    </div>
    <div class="grid g2 tight">
     <div><label for="pf-bw">Body weight</label><div class="row nowrap"><input id="pf-bw" type="number" step="0.1" inputmode="decimal" data-draft="bw" value="${bwShown}">${seg("unit",[["lb","lb"],["kg","kg"]],d.unit)}</div></div>
     <div><label for="pf-h">Height (optional, ${d.unit==="kg"?"cm":"in"})</label><input id="pf-h" type="number" inputmode="decimal" data-draft="height" value="${d.heightIn?(d.unit==="kg"?Math.round(d.heightIn*2.54):d.heightIn):""}" placeholder="—"></div>
    </div>
    <label>Fitness level</label>${seg("level",LEVELS.map(l=>[l,l[0].toUpperCase()+l.slice(1)]),d.level)}
    <label>Goals (pick any)</label><div class="chips">${GOALS.map(([g,l])=>`<button type="button" class="chip ${d.goals.includes(g)?"on":""}" data-act="goal" data-g="${g}" aria-pressed="${d.goals.includes(g)}">${l}</button>`).join("")}</div>
    <div class="grid g2 tight">
     <div><label for="pf-min">Minutes per session</label><input id="pf-min" type="number" min="20" max="120" step="5" inputmode="numeric" data-draft="minutes" value="${d.minutes}"></div>
     <div><label>Days per week</label>${seg("days",[2,3,4,5,6].map(n=>[n,n]),d.days)}</div>
    </div>
   </div>
   <div class="card">
    <h3>Style</h3>
    <div class="styles">${STYLE_ORDER.map(k=>`<button type="button" class="stylecard ${d.style===k?"on":""}" data-act="draft" data-k="style" data-v="${k}"><span class="sname">${STYLES[k].name}</span><span class="sinsp">${STYLES[k].inspired}</span><span class="sblurb">${STYLES[k].blurb}</span></button>`).join("")}</div>
    <p class="small muted">Styles are “inspired by” popular approaches. This app isn't affiliated with or endorsed by Beachbody/P90X, Caroline Girvan or Major Fitness.</p>
    <h3>Customize</h3>
    <label>Intensity</label>${seg("intensity",[[-1,"Easier"],[0,"Standard"],[1,"Harder"]],c.intensity||0)}
    ${d.style==="bodybuilding"?`<label>Split</label>${seg("split",[["auto","Auto"],["fb","Full body"],["ppl","Push/Pull/Legs"],["ul","Upper/Lower"],["bro","Bro split"]],c.split||"auto")}`:""}
    <div class="row" style="margin-top:12px"><label class="toggle"><input type="checkbox" data-draft="cardio" ${c.cardio!==false?"checked":""}> Cardio / finishers</label><label class="toggle"><input type="checkbox" data-draft="flex" ${c.flex!==false?"checked":""}> Flexibility / yoga</label><label class="toggle"><input type="checkbox" data-draft="core" ${c.core!==false?"checked":""}> Add a core finisher to every workout</label></div>
    <p class="small muted">Favorites ★ and excluded ⊘ exercises: ${(c.favorites||[]).length} / ${(c.excluded||[]).length}. Manage them in the <a href="#" data-act="tab" data-tab="library">Library</a>.</p>
   </div>
  </div>
  <div class="row actions">
    <button class="btn primary" data-act="save-profile" data-gen="1">Save &amp; generate plan</button>
    <button class="btn" data-act="save-profile">Save only (keeps your current plan)</button>
  </div>`;
}
function readDraftInputs(){
  const d=draft; if(!d) return;
  $$("[data-draft]").forEach(el=>{
    const k=el.dataset.draft, v=el.type==="checkbox"?el.checked:el.value;
    if(k==="name") d.name=v.trim();
    else if(k==="age") d.age=+v||"";
    else if(k==="bw"){ const shown=d.bwLb===""?"":(d.unit==="kg"?Math.round(toKg(d.bwLb)*10)/10:Math.round(d.bwLb*10)/10); if(+v!==shown) d.bwLb=d.unit==="kg"?toLb(+v):+v; }
    else if(k==="height") d.heightIn=v?(d.unit==="kg"?+v/2.54:+v):"";
    else if(k==="minutes") d.minutes=Math.min(120,Math.max(20,+v||45));
    else if(k==="cardio"||k==="flex"||k==="core") d.custom[k]=v;
  });
}

/* ---------------- PLAN ---------------- */
function curWeek(plan){ if(ui.week==null||ui.week>plan.weeks) ui.week=plan.currentWeek||1; return ui.week; }
function exLine(it,p,plan,w,di,ii,editable){
  const ex=EX[it.exId], ld=suggestLoad(it,p), base=plan.days[di].items[ii];
  const fmt=it.fmt==="superset"?`<span class="fmt">${it.grp||"SS"}</span>`:it.fmt==="circuit"?`<span class="fmt">CIRCUIT</span>`:it.fmt==="timed"?`<span class="fmt">TIMED</span>`:"";
  const ed=ui.editing[base.uid];
  return `<div class="ex" data-uid="${base.uid}">
   <div class="exnum mono">${pad2(ii+1)}</div>
   <div class="exmain">
    <div class="name" data-act="ex-modal" data-id="${ex.id}" tabindex="0" role="button">${fmt}${esc(ex.n)}${it.variation?` <span class="tag">Var ${it.variation}</span>`:""}${base.locked?` <span class="tag" title="You swapped in or added this exercise, so it stays the same every week instead of rotating">your pick</span>`:""}${it.drop?` <span class="tag inv">drop set</span>`:""}</div>
    <div class="rx mono"><span class="nb">${rxText(it)}${it.fmt!=="timed"?` · rest ${it.rest}s`:""}</span> ${it.tempo&&it.fmt!=="timed"?`<span class="nb">${tempoBtn(it.tempo)}</span> `:""}<span class="nb">${rpeBtn(it.rpe)} (≈${rir(it.rpe)} RIR)</span></div>
    <div class="load">${esc(ld.text)}</div>
    <details class="setup no-print-open"><summary>Setup &amp; form</summary><p class="small">${esc(ex.setup)}</p><ul class="tight small">${ex.cues.map(c=>`<li>${esc(c)}</li>`).join("")}</ul><p class="small muted">Avoid: ${esc(ex.mis.join("; "))}</p></details>
    ${editable&&ed?`<div class="edit no-print">
      ${it.fmt==="timed"?`<div><label>Work s</label><input type="number" data-edit="work" value="${base.work||30}"></div><div><label>Rest s</label><input type="number" data-edit="rest" value="${base.rest}"></div>`:
      `<div><label>Sets</label><input type="number" min="1" max="10" data-edit="sets" value="${base.sets}"></div><div><label>Reps lo</label><input type="number" min="0" data-edit="lo" value="${base.lo}"></div><div><label>Reps hi</label><input type="number" min="0" data-edit="hi" value="${base.hi}"></div><div><label>Rest s</label><input type="number" step="15" data-edit="rest" value="${base.rest}"></div>`}
      <div><label>Effort (RPE 1–10)</label><input type="number" step="0.5" min="5" max="10" data-edit="rpe" value="${base.rpe}"></div></div>`:""}
   </div>
   ${editable?`<div class="ctrls no-print">
     <button class="btn sm" data-act="swap" data-d="${di}" data-i="${ii}" title="Swap for an alternative">Swap</button>
     <button class="btn sm" data-act="edit" data-uid="${base.uid}" aria-pressed="${!!ed}">${ed?"Done":"Edit"}</button>
     <button class="btn sm icon" data-act="mv" data-d="${di}" data-i="${ii}" data-dir="-1" aria-label="Move up">↑</button>
     <button class="btn sm icon" data-act="mv" data-d="${di}" data-i="${ii}" data-dir="1" aria-label="Move down">↓</button>
     <button class="btn sm icon" data-act="rm" data-d="${di}" data-i="${ii}" aria-label="Remove">✕</button></div>`:""}
  </div>`;
}
/** Heading shown above the first core-finisher item of a day. */
function coreHead(items,ii,day){
  if(!items[ii].core||(ii>0&&items[ii-1].core)) return "";
  const core=items.filter(i=>i.core), m=Math.max(4,Math.round(coreMinutes(core)));
  const cats=core.map(i=>CORE_CATS[i.cat]&&CORE_CATS[i.cat].label).filter(Boolean).join(" + ");
  return `<div class="corehead"><div class="kicker">Core finisher · ≈${m} min</div><div class="small muted">${esc(cats)}${day.type==="flex"?" · bodyweight only on mobility day":isHeavyLowerDay(day)?" · kept light today to spare your lower back after heavy legs":""}. Short rests (30 s). Move to the next one when you finish a set.</div></div>`;
}
function dayCard(day,di,plan,p,w,editable){
  const est=estimateDay(day,plan,w,p), items=day.items.map(i=>itemForWeek(i,plan,w,p));
  const over=est>p.minutes+5;
  return `<article class="day" data-day="${di}">
   <header class="day-h"><div class="bignum">${pad2(di+1)}</div>
     <div class="dtitle"><h3>${esc(day.name)}</h3><div class="muted small">${esc(day.focus)} · <span class="mono">${est} min</span>${over?' <span class="tag inv">over budget</span>':""}${day.rounds?` · <span class="mono">${day.rounds} rounds</span>`:""}</div></div>
     ${editable?`<div class="ctrls no-print"><button class="btn sm" data-act="start-day" data-d="${di}">Start →</button><button class="btn sm icon" data-act="mvday" data-d="${di}" data-dir="-1" aria-label="Move day up">↑</button><button class="btn sm icon" data-act="mvday" data-d="${di}" data-dir="1" aria-label="Move day down">↓</button></div>`:""}
   </header>
   <div class="day-b">
    <details class="warm" open><summary>Warm-up · 5–8 min</summary><ul class="tight">${day.warmup.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></details>
    ${day.type==="flex"?`<ol class="flexlist">${day.flex.map(f=>`<li><b>${esc(f[0])}</b> <span class="mono muted">${esc(f[1])}</span></li>`).join("")}</ol>`+items.map((it,ii)=>coreHead(items,ii,day)+exLine(it,p,plan,w,di,ii,editable)).join(""):
      (day.rounds?`<div class="small muted">${day.type==="hiit"?"Timed circuit: move station to station, ":"Circuit: do one set of each in order, "}rest 60–90 s between rounds × ${day.rounds}.</div>`:"")+
      items.map((it,ii)=>coreHead(items,ii,day)+exLine(it,p,plan,w,di,ii,editable)).join("")}
    ${editable&&day.type!=="flex"?`<button class="btn sm ghost no-print" data-act="add-ex" data-d="${di}">+ Add exercise</button>`:""}
    ${day.finisher?`<div class="finisher"><b>Finisher</b> ${esc(day.finisher.text.replace(/^Finisher: /,""))}</div>`:""}
    <details class="cool"><summary>Cooldown &amp; mobility</summary><ul class="tight">${day.cooldown.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></details>
   </div></article>`;
}
function renderPlan(){
  const p=active(); if(!p){ $("#tab-plan").innerHTML=needProfile(); return; }
  const plan=planOf(p.id); if(!plan){ $("#tab-plan").innerHTML=sampleBanner()+needPlan()+styleGalleryBtn(); return; }
  const w=curWeek(plan), wi=weekInfo(plan,w);
  $("#tab-plan").innerHTML=`${sampleBanner()}
   <div class="kicker">Your plan · ${esc(STYLES[plan.style].inspired)}</div>
   <div class="row top"><div class="hero">${esc(STYLES[plan.style].name)}<span class="hero-sub">${plan.days.length} workouts a week · ${plan.weeks}-week block</span></div></div>
   <div class="no-print cta-row"><button class="btn primary big wide-m" data-act="tab" data-tab="today">${state.sessions[p.id]?"Continue today's workout →":"Start today's workout →"}</button></div>
   ${howItWorks(true)}
   ${(p.custom||{}).core!==false&&!planHasCore(plan)?`<div class="banner no-print corebanner"><b>New: core finisher.</b> Add 5–8 minutes of abs to the end of every workout. Your other exercises and your logged history stay the same.<div class="row" style="margin-top:10px"><button class="btn primary" data-act="add-core">Add core finisher</button><button class="btn ghost" data-act="tab" data-tab="profile">Turn it off in Profile</button></div></div>`:""}
   <div class="print-only"><b>${esc(p.name)}</b> · Week ${w} of ${plan.weeks} (${wi.label}) · ${esc(plan.name)}</div>
   <div class="row no-print planbar">
     <div class="weekpick"><span class="kicker">Show week</span><div class="seg weeks" role="group" aria-label="Week">${Array.from({length:plan.weeks},(_,i)=>`<button class="${w===i+1?"on":""}" data-act="week" data-w="${i+1}">W${i+1}${i+1===plan.weeks?" easy":""}</button>`).join("")}</div></div>
     <div class="spacer"></div>
     <div class="plan-main"><button class="btn" data-act="plans-modal">My plans</button><button class="btn" data-act="share-plan">Share plan</button><button class="btn opts-toggle" data-act="toggle-opts" aria-expanded="${ui.opts?"true":"false"}">${ui.opts?"Fewer options ▴":"More options ▾"}</button></div>
     <div class="plan-opts ${ui.opts?"open":""}" id="planOpts">
     <button class="btn" data-act="regen">Rebuild this plan</button>
     <button class="btn" data-act="print">Print week</button>
     <button class="btn" data-act="import-plan">Import plan</button>
     <button class="btn" data-act="gallery">Browse all styles</button>
     <button class="btn danger" data-act="del-plan">Delete plan</button>
     </div>
   </div>
   <div class="banner ${wi.deload?"inv":""}"><b>Week ${w}: ${wi.label}.</b> ${wi.deload?`Easy week (a “${termBtn("deload")}”): fewer sets, effort about 6 out of 10, about 80% of your recent weights, so your body recovers.`:w===1?"Start light and learn the setups. Stop each set with a couple of reps still in the tank.":`Effort (${termBtn("RPE")}) goes up a little each week. Follow the tips in Today.`}${STYLES[plan.style].rotate?` Variations rotate every ${STYLES[plan.style].rotate>1?STYLES[plan.style].rotate+" weeks":"week"} (muscle confusion).`:""}</div>
   ${plan.days.map((d,di)=>dayCard(d,di,plan,p,w,true)).join("")}
   <p class="small muted">Weights are conservative starting ranges based on your profile. They're estimates, so adjust them to hit the RPE. Smith totals include the 39.55 lb bar. Cable pins are stack weight, and the handle feels about half (2:1).</p>`;
}
const styleGalleryBtn=()=>`<p><button class="btn" data-act="gallery">Browse default plans for every style</button></p>`;
function galleryModal(){
  const p=active()||Object.assign(newProfile(),{level:"intermediate",days:4});
  modal(`<div class="row"><h2>Default plans</h2><div class="spacer"></div><button class="btn sm" data-act="close">Close</button></div>
   <p class="muted small">A preview of each style for ${esc(p.name||"an intermediate lifter")} (${p.days} days, ${p.minutes} min). “Use this style” switches your profile and generates the plan.</p>
   ${STYLE_ORDER.map(k=>{ const prof=Object.assign({},p,{style:k,custom:Object.assign({},p.custom)}); const pl=generatePlan(prof,4242);
     return `<div class="card"><div class="row"><div><h3>${STYLES[k].name}</h3><div class="small muted">${STYLES[k].inspired}</div></div><div class="spacer"></div>${active()?`<button class="btn sm primary" data-act="use-style" data-s="${k}">Use this style</button>`:""}</div>
       <p class="small">${STYLES[k].blurb}</p><div class="grid g3">${pl.days.map((d,i)=>`<div class="mini"><div class="mono small">${pad2(i+1)}</div><b>${esc(d.name)}</b><div class="small muted">${d.type==="flex"?"Yoga / mobility flow":d.items.map(x=>esc(EX[x.exId].n)).join(", ")}</div></div>`).join("")}</div></div>`;}).join("")}`,"wide");
}
function swapModal(di,ii){
  const p=active(), plan=planOf(p.id), it=plan.days[di].items[ii], ex=EX[it.exId];
  const alts=LIBRARY.filter(x=>x.p===ex.p&&x.id!==ex.id);
  modal(`<div class="row"><h2>Swap ${esc(ex.n)}</h2><div class="spacer"></div><button class="btn sm" data-act="close">Close</button></div>
   <p class="small muted">Same pattern: ${PAT_LABEL[ex.p]}. Sets, reps and rest stay the same.</p>
   <div class="list">${alts.map(a=>`<button class="listbtn" data-act="do-swap" data-d="${di}" data-i="${ii}" data-id="${a.id}"><b>${esc(a.n)}</b><span class="tag">${ST_LABEL[a.st]}</span><span class="small muted">${esc(a.m.join(", "))}</span></button>`).join("")}</div>`);
}
function addModal(di){
  modal(`<div class="row"><h2>Add exercise</h2><div class="spacer"></div><button class="btn sm" data-act="close">Close</button></div>
   <input id="addq" placeholder="Search… e.g. curl, landmine, chest" autocomplete="off">
   <div class="list" id="addlist"></div>`);
  const draw=()=>{ const q=($("#addq").value||"").toLowerCase(); $("#addlist").innerHTML=LIBRARY.filter(e=>!q||(e.n+" "+e.m.join(" ")+" "+e.st+" "+e.p).toLowerCase().includes(q)).map(a=>`<button class="listbtn" data-act="do-add" data-d="${di}" data-id="${a.id}"><b>${esc(a.n)}</b><span class="tag">${ST_LABEL[a.st]}</span><span class="small muted">${PAT_LABEL[a.p]}</span></button>`).join(""); };
  $("#addq").addEventListener("input",draw); draw();
}
async function shareModal(){
  const p=active(), plan=planOf(p.id); const sh=planToShare(plan,p); const code=await encodeShare(sh);
  const web=/^https?:/.test(location.protocol), link=web?location.origin+location.pathname+"#plan="+code:"";
  modal(`<div class="row"><h2>Share plan</h2><div class="spacer"></div><button class="btn sm" data-act="close">Close</button></div>
   <p class="small">Shares <b>only this plan</b> and its customizations: no name, body stats or logs. The other person opens it in their own copy of this app.</p>
   ${web?`<div class="share-main"><button class="btn primary big wide-m" data-act="copy" data-t="link">Copy link</button><p class="small"><b>Easiest.</b> Paste the link in a text or email. Your friend taps it and the plan opens in their app.</p></div>`:`<p class="small muted">Links only work in the hosted app. Opened from a file, send the code or the .json instead.</p>`}
   <details class="share-more" ${web?"":"open"}><summary>Other ways to share</summary>
    <div class="share-opt"><button class="btn" data-act="copy" data-t="code">Copy share code</button><p class="small muted">A block of text. Your friend pastes it into Plan → More options → Import plan.</p></div>
    <div class="share-opt"><button class="btn" data-act="dl-plan">Download .json file</button><p class="small muted">A small file to AirDrop or attach. Your friend opens Import plan and chooses the file.</p></div>
    <label>Share code (${code.length} characters)</label><textarea id="sharecode" readonly rows="3" class="mono small">${esc(code)}</textarea>
    ${web?`<label>Link</label><textarea id="sharelink" readonly rows="2" class="mono small">${esc(link)}</textarea>`:""}
   </details>`);
}
function importPlanModal(prefill){
  modal(`<div class="row"><h2>Import plan</h2><div class="spacer"></div><button class="btn sm" data-act="close">Close</button></div>
   <p class="small">Paste a share code or link, or choose a plan .json file. This is separate from the full backup in Settings.</p>
   <textarea id="impcode" rows="4" class="mono small" placeholder="z… or https://…#plan=…">${esc(prefill||"")}</textarea>
   <div class="row"><label class="btn">Choose .json<input type="file" accept=".json,application/json" id="impfile" hidden></label></div>
   <label>Put it in</label>
   <select id="imptarget">${active()?`<option value="active">My active profile (${esc(active().name)}): replaces its plan</option>`:""}<option value="new">A new profile</option></select>
   <div class="row actions"><button class="btn primary" data-act="do-import-plan">Import</button></div><p class="small muted" id="imperr"></p>`);
  $("#impfile").addEventListener("change",e=>{ const f=e.target.files[0]; if(!f) return; readFileText(f).then(t=>{$("#impcode").value=t;}); });
}

/* ---------------- EXERCISE DETAIL (library + Today "How to") ---------------- */
function exDetail(ex,withFig){
  const h=howTo(ex);
  return `${withFig?FIG.render(ex):""}
   <div class="grid g2 howto">
    <div><div class="kicker">How to</div><ol class="steps">${h.steps.map(s=>`<li>${esc(s)}</li>`).join("")}</ol>
      <div class="safety"><b>Safety</b> ${esc(h.safety)}</div></div>
    <div><div class="kicker">Cues</div><ul class="tight">${ex.cues.map(c=>`<li>${esc(c)}</li>`).join("")}</ul>
      <div class="kicker">Common mistakes</div><ul class="tight">${ex.mis.map(c=>`<li>${esc(c)}</li>`).join("")}</ul>
      <div class="kicker">Variations</div><p class="small"><b>Easier:</b> ${esc(ex.ez)}<br><b>Harder:</b> ${tempoize(ex.hd)}</p>
      <p class="small muted">Attachment: ${esc(ex.at)}</p>
      <a class="btn" href="${demoUrl(ex)}" target="_blank" rel="noopener noreferrer">▶ Watch demo on YouTube ↗</a> <span class="small muted">needs internet</span></div>
   </div>`;
}
function exModal(id){
  const ex=EX[id];
  modal(`<div class="row"><div><div class="kicker">${ST_LABEL[ex.st]} · ${PAT_LABEL[ex.p]}</div><h2>${esc(ex.n)}</h2><div class="small muted">${esc(ex.m.join(" · "))}</div></div><div class="spacer"></div><button class="btn sm" data-act="close">Close</button></div>
   ${exDetail(ex,true)}`,"wide");
}

/* ---------------- TODAY ---------------- */
function nextSession(p,plan){
  const n=state.logs.filter(l=>l.profileId===p.id&&l.planId===plan.id).length;
  return {week:Math.min(plan.weeks,Math.floor(n/plan.days.length)+1),day:n%plan.days.length};
}
function getSession(p,plan){
  let s=state.sessions[p.id];
  if(s&&s.planId===plan.id&&plan.days.some(d=>d.id===s.dayId)) return s;
  const nx=ui.todaySel||nextSession(p,plan); ui.todaySel=null;
  return startSession(p,plan,nx.week,nx.day);
}
function startSession(p,plan,week,di){
  const day=plan.days[di];
  const items=day.items.map(i=>itemForWeek(i,plan,week,p));
  const s={planId:plan.id,week,dayId:day.id,date:today(),startedAt:Date.now(),warm:{},cool:{},flex:{},fin:false,notes:"",
    ex:items.map(it=>{
      const ex=EX[it.exId], tip=overloadTip(it,p), sug=suggestLoad(it,p);
      const w=ex.ld.t==="bw"?"":(tip?tip.next:sug.value);
      const n=it.fmt==="timed"?(day.rounds||3):it.sets;
      return {exId:it.exId,sets:Array.from({length:n},()=>({w:w===""?"":w,reps:"",rpe:"",done:false}))};
    })};
  state.sessions[p.id]=s; save(); return s;
}
function renderToday(){
  const p=active(); if(!p){ $("#tab-today").innerHTML=needProfile(); return; }
  const plan=planOf(p.id); if(!plan){ $("#tab-today").innerHTML=needPlan(); return; }
  const s=getSession(p,plan), di=plan.days.findIndex(d=>d.id===s.dayId), day=plan.days[di];
  const items=day.items.map(i=>itemForWeek(i,plan,s.week,p));
  const est=estimateDay(day,plan,s.week,p), wi=weekInfo(plan,s.week);
  const doneSets=s.ex.reduce((a,e)=>a+e.sets.filter(x=>x.done).length,0), allSets=s.ex.reduce((a,e)=>a+e.sets.length,0);
  $("#tab-today").innerHTML=`${sampleBanner()}
   <div class="kicker">Today's workout · Week ${s.week} of ${plan.weeks}${wi.deload?" (easy week)":""}</div>
   <div class="todayhead"><div class="bignum xl">${pad2(di+1)}</div><div><div class="hero">${esc(day.name)}</div><div class="muted">${esc(day.focus)} · <span class="mono">≈${est} min</span> · <span class="mono" id="progressSets">${doneSets}/${allSets}</span> sets</div></div></div>
   <div class="row no-print daybar"><span class="small muted">Workout ${di+1} of ${plan.days.length} this week</span><div class="spacer"></div><button class="btn sm pick-toggle" data-act="toggle-pick" aria-expanded="${ui.pick?"true":"false"}">${ui.pick?"Done":"Change day / date"}</button></div>
   <div class="row no-print pick ${ui.pick?"open":""}">
     <select id="tw" aria-label="Week">${Array.from({length:plan.weeks},(_,i)=>`<option value="${i+1}" ${s.week===i+1?"selected":""}>Week ${i+1}${i+1===plan.weeks?" (deload)":""}</option>`).join("")}</select>
     <select id="td" aria-label="Day">${plan.days.map((d,i)=>`<option value="${i}" ${i===di?"selected":""}>${pad2(i+1)} ${esc(d.name)}</option>`).join("")}</select>
     <button class="btn" data-act="load-day">Load</button>
     <input type="date" id="tdate" value="${s.date}" aria-label="Date">
   </div>
   ${s.ex.length?`<div class="steps-hint no-print"><b>How to log:</b> do a set, type the weight and reps, then tap <span class="ck">✓</span>. The rest timer starts by itself. Tap an exercise name to see how to do it.</div>`:""}
   <div class="banner small"><b>Safety:</b> Set the Smith spotter arms before every Smith set. Start light, return cables slowly (2:1 snap-back), and stop if anything hurts.</div>
   <section class="card"><h3>Warm-up</h3>${day.warmup.map((w,i)=>`<label class="check"><input type="checkbox" data-sess="warm" data-i="${i}" ${s.warm[i]?"checked":""}> ${esc(w)}</label>`).join("")}</section>
   ${day.type==="flex"?`<section class="card"><h3>Flow</h3>${day.flex.map((f,i)=>`<label class="check"><input type="checkbox" data-sess="flex" data-i="${i}" ${s.flex[i]?"checked":""}> <b>${esc(f[0])}</b> <span class="mono muted">${esc(f[1])}</span></label>`).join("")}</section>`:""}
   ${day.rounds?`<p class="small muted">${day.type==="hiit"?"Timed circuit":"Circuit"}: ${day.rounds} rounds. Each row below is one round. Rest 60–90 s between rounds.</p>`:""}
   ${items.map((it,ii)=>coreHead(items,ii,day)+todayEx(it,ii,s,p,day)).join("")}
   ${day.finisher?`<section class="card"><label class="check"><input type="checkbox" data-sess="fin" ${s.fin?"checked":""}> <b>Finisher</b> ${esc(day.finisher.text.replace(/^Finisher: /,""))}</label></section>`:""}
   <section class="card"><h3>Cooldown</h3>${day.cooldown.map((w,i)=>`<label class="check"><input type="checkbox" data-sess="cool" data-i="${i}" ${s.cool[i]?"checked":""}> ${esc(w)}</label>`).join("")}</section>
   <section class="card"><label for="tnotes">Session notes</label><textarea id="tnotes" data-sess="notes" placeholder="How did it feel? Anything to change?">${esc(s.notes)}</textarea></section>
   <div class="row actions finish-row"><button class="btn primary big" data-act="finish">Finish &amp; save workout</button><button class="btn danger" data-act="discard">Discard</button></div>`;
}
function todayEx(it,ii,s,p,day){
  const ex=EX[it.exId], se=s.ex[ii]; if(!se) return "";
  const sug=suggestLoad(it,p), tip=overloadTip(it,p), timed=it.fmt==="timed", bw=ex.ld.t==="bw";
  const restS=timed?it.rest:it.rest, cam=camCol(ex.id);
  return `<section class="card exlog" data-ii="${ii}">
   <div class="row top"><div class="exnum mono">${pad2(ii+1)}</div><div class="grow"><div class="name big" data-act="ex-modal" data-id="${ex.id}" role="button" tabindex="0">${esc(ex.n)}</div>
     <div class="rx mono"><span class="nb">${rxText(it)}${!timed?` · rest ${it.rest}s`:""}</span> ${it.tempo&&!timed?`<span class="nb">${tempoBtn(it.tempo)}</span> `:""}<span class="nb">${rpeBtn(it.rpe)}${it.drop?"":""}</span>${it.drop?` <span class="nb">last set: ${termBtn("drop set")}</span>`:""}</div>
     <div class="load">${esc(sug.text)}</div></div></div>
   ${tip?`<div class="suggest"><b>Next step:</b> ${esc(tip.text)} <span class="muted">(last: ${tip.last})</span></div>`:""}
   <details class="howtop" data-act-toggle="howto" data-id="${ex.id}"><summary>How to · graphic · safety</summary><div class="howto-body"></div></details>
   <div class="setgrid${cam?" cam":""}"><span class="h">✓</span><span class="h">${timed?"Rnd":"Set"}</span><span class="h">${bw?"Added":esc(unitW(ex,p))}</span><span class="h">${timed?"Reps/s":"Reps"}</span><span class="h">Effort</span>${cam?'<span class="h">Cam</span>':""}
   ${se.sets.map((x,si)=>`<input type="checkbox" class="big" aria-label="Set ${si+1} done" data-set="done" data-ii="${ii}" data-si="${si}" data-rest="${restS}" data-work="${timed?it.work:0}" ${x.done?"checked":""}>
     <span class="mono setn">${si+1}</span>
     <input type="number" inputmode="decimal" step="any" min="0" max="1000" data-set="w" data-ii="${ii}" data-si="${si}" value="${esc(toDisp(ex,p,x.w))}" placeholder="${bw?"0":""}" aria-label="Weight set ${si+1}">
     <input type="number" inputmode="numeric" min="0" max="600" step="1" data-set="reps" data-ii="${ii}" data-si="${si}" value="${esc(x.reps)}" placeholder="${it.hi||it.work||""}" aria-label="Reps set ${si+1}">
     <input type="number" inputmode="decimal" step="0.5" min="1" max="10" data-set="rpe" data-ii="${ii}" data-si="${si}" value="${esc(x.rpe)}" placeholder="${it.rpe}" aria-label="RPE set ${si+1}">${cam?camBtn(ex.id,ii,si,it):""}`).join("")}
   </div>
   <p class="seterr" role="alert" hidden></p>${camNote(ex.id)}
   <div class="row"><button class="btn sm" data-act="addset" data-ii="${ii}">+ Set</button>${timed?`<button class="btn sm" data-act="interval" data-work="${it.work}" data-rest="${it.rest}">▶ Interval ${it.work}/${it.rest}</button>`:`<button class="btn sm" data-act="rest" data-s="${it.rest}">Start ${it.rest}s rest timer</button>`}</div>
  </section>`;
}
async function finishSession(){
  const p=active(), plan=planOf(p.id), s=state.sessions[p.id]; if(!s) return;
  const day=plan.days.find(d=>d.id===s.dayId);
  const ex=s.ex.map(e=>({exId:e.exId,sets:e.sets.filter(x=>x.done||x.reps!=="").filter(x=>+x.reps>0).map(x=>({w:x.w===""||!(+x.w>=0&&+x.w<=SETLIM.w)?0:+x.w,reps:+x.reps>=0&&+x.reps<=SETLIM.reps?+x.reps||0:0,rpe:x.rpe===""?"":+x.rpe,done:!!x.done||x.reps!==""}))})).filter(e=>e.sets.length);
  const nDone=s.ex.reduce((a,e)=>a+e.sets.filter(x=>x.done).length,0), nAll=s.ex.reduce((a,e)=>a+e.sets.length,0);
  if(!ex.length&&!(day.type==="flex"&&Object.keys(s.flex).length)){ if(!(await ask("No sets are logged yet. Save the workout anyway?","Save anyway"))) return; }
  else if(day.type!=="flex"&&nDone<nAll&&!(await ask(`Save with ${nDone} of ${nAll} sets ticked? Sets you didn't tick or fill in won't be saved.`,"Save workout"))) return;
  state.logs.push({id:uid(),profileId:p.id,planId:plan.id,date:s.date,week:s.week,dayId:day.id,dayName:day.name,ex,notes:s.notes,minutes:Math.max(1,Math.round((Date.now()-s.startedAt)/60000)),flexDone:Object.keys(s.flex).length});
  delete state.sessions[p.id]; save(); stopTimer(); setTab("history");
  const nxt=plan.days[(plan.days.findIndex(d=>d.id===day.id)+1)%plan.days.length], nSets=ex.reduce((a,e)=>a+e.sets.length,0);
  modal(`<div class="kicker">Workout saved</div><h2 class="term-h">Nice work.</h2><p><b>${esc(day.name)}</b>: ${nSets} sets logged.</p>
   <p class="small muted">Next up: <b>${esc(nxt.name)}</b>. It'll be waiting in Today. The app will suggest when to add weight based on what you just did.</p>
   <div class="row actions"><button class="btn primary big" data-act="close">Done</button></div>`);
}

/* ---------------- REST TIMER (WebAudio beep) ---------------- */
let actx=null, timer={end:0,total:0,id:null,phase:"rest",next:null};
function beep(freq,dur,when){
  try{ actx=actx||new (window.AudioContext||window.webkitAudioContext)(); if(actx.state==="suspended") actx.resume();
    const o=actx.createOscillator(), g=actx.createGain(), t=actx.currentTime+(when||0);
    o.type="sine"; o.frequency.value=freq; g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(Math.max(0.001,state.beepVol||0.6),t+0.01); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t+dur+0.02); }catch(e){}
}
function startTimer(sec,phase,next){
  if(!(sec>0)) return;
  beep(1,0.001); // unlock audio inside the user gesture (iOS)
  timer.total=sec; timer.end=Date.now()+sec*1000; timer.phase=phase||"rest"; timer.next=next||null;
  $("#timer").classList.remove("hidden"); $("#timer").dataset.phase=timer.phase; clearInterval(timer.id); timer.id=setInterval(tick,200); tick();
}
function tick(){
  const left=Math.max(0,(timer.end-Date.now())/1000), s=Math.ceil(left);
  $("#timerT").textContent=Math.floor(s/60)+":"+pad2(s%60);
  $("#timerLbl").textContent=timer.phase==="work"?"WORK":"REST";
  const C=2*Math.PI*52; $("#ringFg").style.strokeDasharray=C; $("#ringFg").style.strokeDashoffset=C*(1-left/timer.total);
  if(s<=3&&s>0&&timer._last!==s){ beep(660,0.09); }
  timer._last=s;
  if(left<=0){ clearInterval(timer.id); beep(880,0.18); beep(880,0.18,0.25); beep(1175,0.4,0.5);
    if(timer.next){ const n=timer.next; timer.next=null; setTimeout(()=>startTimer(n.sec,n.phase,n.next),600); } else setTimeout(()=>$("#timer").classList.add("hidden"),1500); }
}
function stopTimer(){ clearInterval(timer.id); $("#timer").classList.add("hidden"); }

/* ---------------- HISTORY ---------------- */
function renderHistory(){
  const p=active(); if(!p){ $("#tab-history").innerHTML=needProfile(); return; }
  const logs=state.logs.filter(l=>l.profileId===p.id).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:0);
  $("#tab-history").innerHTML=`${sampleBanner()}<div class="kicker">Workout log</div><div class="hero">${logs.length} <span class="hero-sub">workouts logged</span></div>
   ${logs.length?logs.map(l=>{ const sets=l.ex.reduce((a,e)=>a+e.sets.length,0), vol=l.ex.reduce((a,e)=>a+e.sets.reduce((b,x)=>b+effLoad(EX[e.exId]||{ld:{t:"bw"}},x.w||0)*(x.reps||0),0),0);
     return `<details class="card hist"><summary><span class="mono">${l.date}</span> <b>${esc(l.dayName)}</b> <span class="muted small">W${l.week} · ${sets} sets · ${Math.round(p.unit==="kg"?toKg(vol):vol).toLocaleString()} ${p.unit==="kg"?"kg":"lb"} volume · ${l.minutes||"—"} min</span> ${l.sample?'<span class="tag sample">sample</span>':""}</summary>
      <table><thead><tr><th>Exercise</th><th>Sets (weight × reps @ RPE)</th></tr></thead><tbody>${l.ex.map(e=>{const ex=EX[e.exId]; return ex?`<tr><td>${esc(ex.n)}</td><td class="mono small">${e.sets.map(x=>`${x.w?toDisp(ex,p,x.w)+(unitW(ex,p)==="pin lb"?"p":""):"BW"}×${x.reps}${x.rpe?"@"+x.rpe:""}`).join(", ")}</td></tr>`:"";}).join("")}</tbody></table>
      ${l.notes?`<p class="small"><b>Notes:</b> ${esc(l.notes)}</p>`:""}<button class="btn sm danger" data-act="del-log" data-id="${l.id}">Delete</button></details>`;}).join(""):`<p class="muted">Nothing logged yet. Your finished workouts show up here.</p><button class="btn primary big" data-act="tab" data-tab="today">Go to today's workout →</button>`}`;
}

/* ---------------- PROGRESS ---------------- */
function weekKey(d){ const dt=new Date(d+"T12:00:00"); const day=(dt.getDay()+6)%7; dt.setDate(dt.getDate()-day); return dt.toISOString().slice(0,10); }
function renderProgress(){
  const p=active(); if(!p){ $("#tab-progress").innerHTML=needProfile(); return; }
  const logs=state.logs.filter(l=>l.profileId===p.id).sort((a,b)=>a.date<b.date?-1:1);
  // e1RM per exercise (best set per session, Epley)
  const byEx={};
  logs.forEach(l=>l.ex.forEach(e=>{ const ex=EX[e.exId]; if(!ex||ex.ld.t==="bw") return; const best=Math.max(0,...e.sets.filter(s=>s.reps>0&&s.w>0).map(s=>epley(effLoad(ex,s.w),s.reps))); if(best>0)(byEx[e.exId]=byEx[e.exId]||[]).push({x:l.date,y:Math.round(best)}); }));
  const exIds=Object.keys(byEx).sort((a,b)=>byEx[b].length-byEx[a].length);
  if(!ui.progEx||!byEx[ui.progEx]) ui.progEx=exIds[0]||"";
  // weekly sets per muscle group (primary muscle = 1 set, others = 0.5)
  const weeks={};
  logs.forEach(l=>{ const wk=weekKey(l.date); weeks[wk]=weeks[wk]||{}; l.ex.forEach(e=>{ const ex=EX[e.exId]; if(!ex) return; const n=e.sets.filter(s=>s.done!==false).length; ex.m.forEach((m,mi)=>{ weeks[wk][m]=(weeks[wk][m]||0)+n*(mi===0?1:0.5); }); }); });
  const wkKeys=Object.keys(weeks).sort(); if(ui.volWeek>=wkKeys.length) ui.volWeek=0;
  const wsel=wkKeys[wkKeys.length-1-ui.volWeek];
  const vol=wsel?Object.entries(weeks[wsel]).sort((a,b)=>b[1]-a[1]).map(([k,v])=>({label:k,value:Math.round(v*10)/10})):[];
  const bw=state.bw.filter(b=>b.profileId===p.id).sort((a,b)=>a.date<b.date?-1:1);
  const thisWk=weekKey(today()), wkLogs=logs.filter(l=>weekKey(l.date)===thisWk);
  const unit=p.unit==="kg"?"kg":"lb", cv=v=>p.unit==="kg"?Math.round(toKg(v)*10)/10:Math.round(v*10)/10;
  const ex=EX[ui.progEx];
  $("#tab-progress").innerHTML=`${sampleBanner()}<div class="kicker">Progress</div>
   <div class="kpis"><div><div class="kpi">${logs.length}</div><div class="small muted">workouts</div></div><div><div class="kpi">${wkLogs.length}/${p.days}</div><div class="small muted">workouts done this week (of ${p.days} planned)</div></div>
     <div><div class="kpi">${wkLogs.reduce((a,l)=>a+l.ex.reduce((b,e)=>b+e.sets.length,0),0)}</div><div class="small muted">sets this week</div></div>
     <div><div class="kpi">${bw.length?cv(bw[bw.length-1].value):"—"}</div><div class="small muted">body weight (${unit})</div></div></div>
   ${logs.length?"":`<div class="empty-guide"><b>Your charts fill in as you log workouts.</b> Finish your first workout in Today and come back here.<div><button class="btn primary" data-act="tab" data-tab="today">Go to today's workout →</button></div></div>`}
   <section class="card"><div class="row"><h3>Strength estimate (${termBtn("1RM")})</h3><div class="spacer"></div>
     <select id="progEx" aria-label="Exercise">${exIds.map(id=>`<option value="${id}" ${id===ui.progEx?"selected":""}>${esc(EX[id].n)}</option>`).join("")||"<option>No weighted lifts logged yet</option>"}</select></div>
     ${ex&&byEx[ui.progEx].length<2?`<p class="small muted">Only one workout so far. Log this exercise again to see a trend line.</p>`:""}${ex?`<div class="chart" id="chart-e1rm">${lineChart(byEx[ui.progEx].map(d=>({x:d.x.slice(5),y:p.unit==="kg"&&!(ex.ld.t==="cable"||ex.ld.t==="cable2")?Math.round(toKg(d.y)):d.y})),{unit:(ex.ld.t==="cable"||ex.ld.t==="cable2")?"lb at handle":unit})}</div>
     <p class="small muted">Estimated from your best set each workout (weight × (1 + reps ÷ 30)), so you never have to test a true max. ${ex.ld.t==="smith"?"Smith totals include the 39.55 lb bar.":ex.ld.t.startsWith("cable")?"Cable values are effective handle load (pin ÷ 2).":""}</p>`:`<p class="muted">Log some weighted sets to see estimated 1RM trends.</p>`}
   </section>
   <section class="card"><div class="row"><h3>Weekly volume by muscle</h3><div class="spacer"></div>
     ${wkKeys.length?`<button class="btn sm icon" data-act="volwk" data-d="1" aria-label="Previous week" ${ui.volWeek>=wkKeys.length-1?"disabled":""}>←</button><span class="mono small">wk of ${wsel}</span><button class="btn sm icon" data-act="volwk" data-d="-1" aria-label="Next week" ${ui.volWeek<=0?"disabled":""}>→</button>`:""}</div>
     ${vol.length?`<div class="chart" id="chart-vol">${barChart(vol)}</div><p class="small muted">Hard sets: primary muscle = 1, secondary = 0.5. Many lifters grow well on about 10–20 sets per muscle per week.</p>`:`<p class="muted">No sets logged yet.</p>`}
   </section>
   <section class="card"><h3>Body weight</h3>
     <div class="row nowrap"><input type="date" id="bwdate" value="${today()}" aria-label="Date"><input type="number" step="0.1" inputmode="decimal" id="bwval" placeholder="${unit}" aria-label="Body weight"><button class="btn primary" data-act="add-bw">Add</button></div>
     ${bw.length>1?`<div class="chart" id="chart-bw">${lineChart(bw.map(b=>({x:b.date.slice(5),y:cv(b.value)})),{unit})}</div>`:""}
     <div class="bwlist">${bw.slice().reverse().slice(0,10).map(b=>`<span class="chip">${b.date.slice(5)} · <b class="mono">${cv(b.value)}</b> ${b.sample?"· sample":""}<button class="x" data-act="del-bw" data-id="${b.id}" aria-label="Delete">✕</button></span>`).join("")}</div>
   </section>`;
}

/* ---------------- 7. CHARTS (inline SVG, no libraries) ---------------- */
function lineChart(pts,o){
  if(!pts.length) return "";
  const W=640,H=220,P={l:44,r:28,t:18,b:28};
  const ys=pts.map(p=>p.y), mn=Math.min(...ys), mx=Math.max(...ys), lo=Math.floor(mn-(mx-mn||10)*0.15), hi=Math.ceil(mx+(mx-mn||10)*0.15);
  const X=i=>P.l+(pts.length===1?(W-P.l-P.r)/2:i*(W-P.l-P.r)/(pts.length-1)), Y=v=>P.t+(hi-v)*(H-P.t-P.b)/((hi-lo)||1);
  const grid=[0,0.5,1].map(f=>{const v=lo+(hi-lo)*f; return `<line class="cgrid" x1="${P.l}" x2="${W-P.r}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${P.l-6}" y="${Y(v)+4}" text-anchor="end">${Math.round(v)}</text>`;}).join("");
  const path=pts.map((p,i)=>(i?"L":"M")+X(i).toFixed(1)+","+Y(p.y).toFixed(1)).join(" ");
  const step=Math.ceil(pts.length/8);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Line chart">${grid}<path class="cline" d="${path}"/>${pts.map((p,i)=>`<circle class="cdot" cx="${X(i)}" cy="${Y(p.y)}" r="4"><title>${p.x}: ${p.y} ${o.unit||""}</title></circle>${i%step===0||i===pts.length-1?`<text x="${X(i)}" y="${H-8}" text-anchor="middle">${p.x}</text>`:""}`).join("")}<text x="${W-P.r}" y="${P.t-4}" text-anchor="end">${o.unit||""}</text></svg>`;
}
function barChart(rows){
  const W=640,rh=26,H=rows.length*rh+10,L=120,mx=Math.max(...rows.map(r=>r.value),1);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bar chart">${rows.map((r,i)=>`<text x="${L-8}" y="${i*rh+18}" text-anchor="end">${esc(r.label)}</text><rect class="cbar" x="${L}" y="${i*rh+6}" width="${Math.max(2,(W-L-50)*r.value/mx)}" height="${rh-10}"/><text x="${L+Math.max(2,(W-L-50)*r.value/mx)+6}" y="${i*rh+18}">${r.value}</text>`).join("")}</svg>`;
}

/* ---------------- LIBRARY ---------------- */
function renderLibrary(){
  const p=active(), c=p?p.custom:{favorites:[],excluded:[]};
  const mus=[...new Set(LIBRARY.flatMap(e=>e.m))].sort();
  const q=ui.libQ.toLowerCase();
  const list=LIBRARY.filter(e=>(!q||(e.n+" "+e.m.join(" ")+" "+e.at).toLowerCase().includes(q))&&(!ui.libSt||e.st===ui.libSt)&&(!ui.libPat||e.p===ui.libPat)&&(!ui.libMus||e.m.includes(ui.libMus)));
  $("#tab-library").innerHTML=`<div class="kicker">Library</div><div class="hero">${LIBRARY.length} <span class="hero-sub">exercises for the B52 EVO</span></div>
   <div class="grid g3 filters no-print">
     <input id="libq" placeholder="Search name, muscle, attachment…" value="${esc(ui.libQ)}" aria-label="Search">
     <select id="libst" aria-label="Station"><option value="">All stations</option>${Object.entries(ST_LABEL).map(([k,v])=>`<option value="${k}" ${ui.libSt===k?"selected":""}>${v}</option>`).join("")}</select>
     <select id="libpat" aria-label="Pattern"><option value="">All patterns</option>${Object.entries(PAT_LABEL).map(([k,v])=>`<option value="${k}" ${ui.libPat===k?"selected":""}>${v}</option>`).join("")}</select>
     <select id="libmus" aria-label="Muscle"><option value="">All muscles</option>${mus.map(m=>`<option ${ui.libMus===m?"selected":""}>${m}</option>`).join("")}</select>
   </div>
   <p class="small muted">${list.length} shown. ${p?"★ favorite = picked more often · ⊘ exclude = never picked. Regenerate your plan to apply.":"Create a profile to save favorites/exclusions."}</p>
   <div class="libgrid">${list.map(e=>`<article class="card libcard" data-id="${e.id}">
     <div class="row top"><div class="grow"><div class="kicker">${ST_LABEL[e.st]} · ${PAT_LABEL[e.p]}</div><h3 class="name" data-act="ex-modal" data-id="${e.id}" role="button" tabindex="0">${esc(e.n)}</h3><div class="small muted">${esc(e.m.join(" · "))}</div></div>
       ${p?`<div class="ctrls"><button class="btn sm icon ${c.favorites.includes(e.id)?"on":""}" data-act="fav" data-id="${e.id}" aria-pressed="${c.favorites.includes(e.id)}" title="Favorite">★</button><button class="btn sm icon ${c.excluded.includes(e.id)?"on":""}" data-act="exc" data-id="${e.id}" aria-pressed="${c.excluded.includes(e.id)}" title="Exclude">⊘</button></div>`:""}</div>
     <details class="howtop" data-act-toggle="howto" data-id="${e.id}"><summary>How to · graphic · safety</summary><div class="howto-body"></div></details>
   </article>`).join("")}</div>`;
}

/* ---------------- MACHINE & SAFETY ---------------- */
function renderMachine(){
  $("#tab-machine").innerHTML=`<div class="kicker">Machine &amp; Safety</div><div class="hero">B52 EVO</div>
   <p class="muted">5-in-1: Smith machine, power rack, dual 170 lb stack cable system with Multi-Angle Flex Arms, multi-grip pull-up bar and a 360° landmine.</p>
   <section class="card"><h3>Specs used by this app</h3><table><thead><tr><th>Item</th><th>Value</th><th>Status</th></tr></thead><tbody>
    ${SPECS.map(s=>`<tr><td><b>${s[0]}</b></td><td>${esc(s[1])}<div class="small muted">${esc(s[3])}</div></td><td><span class="tag ${s[2]==="assumed"?"":"inv"}">${s[2]}</span></td></tr>`).join("")}</tbody></table>
    <p class="small muted">Sources (checked Dec 2026): Major Fitness Help Center, “Product information of B52evo”; Major Fitness B52 series comparison and weight-stack pages; retailer spec sheets (Fitness Factory, FitnessZone, Fitness Exchange). Check your own manual: specs can change between production runs.</p></section>
   <div class="grid g2">
    <section class="card"><h3>Load math</h3>
     <p><b>Smith:</b> total = 39.55 lb bar + plates. The app rounds the bar to ≈40 and suggests plates per side in 2.5 lb steps.</p>
     <p><b>Cables (2:1):</b> the handle feels about half the pin weight, and you pull twice the distance.</p>
     <table class="mono small"><thead><tr><th>Pin</th><th>At handle</th></tr></thead><tbody>${[10,20,30,50,80,100,130,170].map(v=>`<tr><td>${v} lb</td><td>≈${v/2} lb</td></tr>`).join("")}</tbody></table>
     <p class="small muted">Friction makes the real feel a bit heavier on low pins and over long cable paths. Log what the pin says, and the app converts it for 1RM math.</p></section>
    <section class="card"><h3>Safety</h3><ol class="steps">
     <li><b>Check with your doctor</b> before starting, especially with heart, blood-pressure or joint issues, pregnancy, recent surgery, or if you're new to training.</li>
     <li><b>Start light.</b> Your first 1–2 weeks are for learning the setups. Suggested weights are deliberately conservative.</li>
     <li><b>Always set the Smith safety spotter arms</b> just below the bottom of your range, and the J-hooks at a height you can re-rack from.</li>
     <li><b>Cable 2:1 snap-back:</b> never let go of a handle with the stack lifted. Return slowly until the plates touch, and check the pin is fully in.</li>
     <li><b>Pull-up bar</b> rated 600 lb, J-hooks and safety arms 1,500 lb, Smith bar 400 lb (Major Fitness). Stay well under these, and don't kip or swing.</li>
     <li><b>Stop if you feel sharp pain,</b> dizziness, chest pain or unusual shortness of breath. Don't train through it.</li>
     <li>Keep the area clear, check bolts and cables regularly, and keep kids away from the stacks.</li>
     <li>Warm up every session, and use the deload week.</li></ol></section>
   </div>
   <section class="card"><h3>Disclaimer</h3><p class="small">This app gives general fitness information. It isn't medical advice. Use it at your own risk. Not affiliated with or endorsed by Major Fitness, Beachbody (P90X) or Caroline Girvan. Names are used only to describe a training style.</p></section>`;
}

/* ---------------- SETTINGS ---------------- */
function renderSettings(){
  const kb=Math.round((sGet(KEY)||"").length/1024);
  $("#tab-settings").innerHTML=`<div class="kicker">Settings</div><div class="hero">Settings</div>
   <div class="grid g2">
    <section class="card"><h3>Look &amp; sound</h3>
     <label>Theme</label><div class="seg"><button class="${state.theme==="dark"?"on":""}" data-act="theme" data-v="dark">Dark</button><button class="${state.theme==="light"?"on":""}" data-act="theme" data-v="light">Light</button></div>
     <label for="vol">Timer beep volume</label><div class="row nowrap"><input id="vol" type="range" min="0" max="1" step="0.1" value="${state.beepVol}"><button class="btn sm" data-act="test-beep">Test</button></div></section>
    <section class="card"><h3>Your data</h3>
     <p class="small">Saved only in this browser on this device (${kb} KB). Nothing is uploaded. Clearing browser data erases it, so export a backup now and then.</p>
     <div class="row"><button class="btn primary" data-act="export">Export all (JSON)</button><label class="btn">Import backup<input type="file" accept=".json,application/json" id="importAll" hidden></label></div>
     <div class="row" style="margin-top:10px">${state.profiles.some(p=>p.sample)||state.logs.some(l=>l.sample)?`<button class="btn" data-act="remove-sample">Remove sample data</button>`:`<button class="btn" data-act="add-sample">Load sample data</button>`}<button class="btn danger" data-act="reset">Erase everything</button></div></section>
   </div>
   <section class="card"><h3>Share the app itself</h3>
    ${/^https?:/.test(location.protocol)?`<p>Send friends this link: <b class="mono">${esc(location.origin+location.pathname)}</b>. On iPhone they open it in Safari, then Share → “Add to Home Screen”.</p><div class="row"><button class="btn" data-act="copy-applink">Copy app link</button></div><details><summary>Other ways (file, self-hosting)</summary>`:"<details open><summary>How</summary>"}
    <ol class="steps"><li><b>Send the file.</b> This whole app is one HTML file. Email, AirDrop or text it. Your friend opens it in Safari or Chrome, and it works offline.</li>
     <li><b>Or host it free</b> so friends can just tap a link on their phones:
       <ul class="tight"><li><b>Netlify Drop:</b> go to app.netlify.com/drop and drag the file in (rename it to <span class="mono">index.html</span> first). You get a link right away.</li>
       <li><b>GitHub Pages:</b> create a repository, upload the file as <span class="mono">index.html</span>, then Settings → Pages → deploy from main.</li></ul></li>
     <li><b>Share a plan, not your data.</b> Plan → Share plan gives a small .json, a share code, and a link when the app is hosted. Your profile, logs and body weight are never included.</li>
     <li>Everyone's data stays in their own browser. On iPhone, Share → “Add to Home Screen” makes it feel like an app (when it's hosted).</li></ol></details></section>
   ${active()?`<section class="card danger-zone"><h3>Danger zone</h3><p class="small muted">Deletes the profile “${esc(active().name)}”, its plans and all of its workout logs.</p><button class="btn danger" data-act="delete-profile">Delete profile “${esc(active().name)}”</button></section>`:""}
   <section class="card"><h3>About</h3><p class="small">B52 EVO Workout Planner, a single-file offline app. <button class="btn sm" data-act="show-disclaimer">Show safety disclaimer</button></p></section>`;
}

/* ---------------- FIRST RUN DISCLAIMER ---------------- */
function disclaimer(){
  modal(`<div class="kicker">Before you start</div><h2 class="hero">Train smart.</h2>
   <ol class="steps"><li><b>Check with your doctor</b> before starting any exercise program, especially with a medical condition, injury, pregnancy, or if you're new to exercise.</li>
   <li><b>Start light.</b> Suggested weights are estimates and deliberately conservative. Learn each setup with an empty bar or light pin.</li>
   <li><b>Always set the Smith safety spotter arms,</b> and return cables slowly (the 2:1 cable can snap back).</li>
   <li><b>Stop if you feel pain,</b> dizziness or chest discomfort.</li></ol>
   <p class="small muted">General fitness information, not medical advice. Not affiliated with Major Fitness, Beachbody/P90X or Caroline Girvan.</p>
   <div class="row actions"><button class="btn primary" data-act="close">Close</button></div>`);
}

/* ---------------- 8. SAMPLE DATA ---------------- */
function addSample(){
  const p=Object.assign(newProfile(),{id:"sample-"+uid(),name:"Sample Lifter (demo)",sample:true,age:38,sex:"male",bwLb:185,unit:"lb",level:"intermediate",goals:["muscle","fat"],minutes:45,days:4,style:"girvan"});
  state.profiles.push(p); const plan=generatePlan(p,20261211); plan.sample=true; state.plans[p.id]=plan;
  // two weeks of example sessions, ending yesterday
  const offs=[13,12,10,9,6,5,3,2], d0=new Date();
  offs.forEach((off,k)=>{
    const dt=new Date(d0); dt.setDate(d0.getDate()-off); const date=dt.toISOString().slice(0,10);
    const week=k<4?1:2, day=plan.days[k%plan.days.length];
    const ex=day.items.map(base=>{ const it=itemForWeek(base,plan,week,p), e=EX[it.exId], sug=suggestLoad(it,p);
      let w=e.ld.t==="bw"?0:sug.value; if(week===2&&e.ld.t!=="bw") w+=(e.ld.t.startsWith("cable")?10:5);
      const n=it.fmt==="timed"?(day.rounds||3):it.sets;
      return {exId:it.exId,sets:Array.from({length:n},(_,i)=>({w,reps:it.fmt==="timed"?12:Math.max(1,(it.hi||10)-(i>1?1:0)-(week===1?1:0)),rpe:Math.min(10,it.rpe+(i===n-1?0.5:0)),done:true}))}; });
    state.logs.push({id:uid(),profileId:p.id,planId:plan.id,date,week,dayId:day.id,dayName:day.name,ex,notes:k===0?"Sample: first session — kept it light to learn the Smith hook positions.":k===5?"Sample: felt strong, added a pin on cables.":"",minutes:44+(k%3)*3,sample:true});
  });
  [14,10,7,3,0].forEach((off,i)=>{ const dt=new Date(d0); dt.setDate(d0.getDate()-off); state.bw.push({id:uid(),profileId:p.id,date:dt.toISOString().slice(0,10),value:185.4-i*0.35,sample:true}); });
  if(!state.activeId) state.activeId=p.id;
  return p;
}
function removeSample(){
  const ids=new Set(state.profiles.filter(p=>p.sample).map(p=>p.id));
  state.profiles=state.profiles.filter(p=>!p.sample); ids.forEach(id=>{ delete state.plans[id]; delete state.saved[id]; delete state.sessions[id]; });
  state.logs=state.logs.filter(l=>!l.sample&&!ids.has(l.profileId)); state.bw=state.bw.filter(b=>!b.sample&&!ids.has(b.profileId));
  if(ids.has(state.activeId)) state.activeId=state.profiles[0]?state.profiles[0].id:null;
  draft=null; save(); toast("Sample data removed"); render(); if(!state.profiles.length) startWizard({});
}

/* ---------- tempo: tap to explain ---------- */
function tempoBtn(t){ return `<button type="button" class="tempo-link" data-act="tempo-help" data-t="${esc(t)}" aria-label="Tempo ${esc(t)}: what does this mean?">tempo ${esc(t)}<span class="q" aria-hidden="true">?</span></button>`; }
function tempoParts(t){ const a=String(t||"").split("-"); if(a.length!==3) return null;
  const sec=x=>/^x$/i.test(x)?"as fast as you can (with control)":(+x===0?"no pause":(x+" second"+(+x===1?"":"s")));
  return [["Lower",sec(a[0]),"the lowering part, e.g. bending your knees in a squat or letting the bar come down to your chest"],["Pause",sec(a[1]),"at the bottom, before you start back up"],["Lift",sec(a[2]),"the lifting part, back to the start"]].map((r,i)=>({n:a[i],label:r[0],txt:r[1],note:r[2]})); }
function tempoModal(t){
  const parts=tempoParts(t);
  modal(`<div class="row"><div class="kicker">Tempo</div><div class="spacer"></div><button class="btn sm" data-act="close">Got it</button></div>
   <h2 class="tempo-big mono">${esc(t)}</h2>
   <p>Tempo is how many <b>seconds</b> each part of a rep takes, in this order: <b>lower – pause – lift</b>.</p>
   ${parts?`<div class="tempo-grid">${parts.map(x=>`<div class="tempo-cell"><div class="tempo-n mono">${esc(x.n)}</div><div><b>${x.label}</b> · ${esc(x.txt)}<div class="small muted">${x.note}</div></div></div>`).join("")}</div>`:""}
   <p class="small muted">Example: 3-1-1 means take 3 seconds to lower, hold 1 second at the bottom, then lift in 1 second. An X means lift fast but under control. Slower lowering builds muscle and control, so count it out. The time between reps doesn't count.</p>`,"tempo-modal");
}
function tempoize(txt){ const m=/(\d|X)-(\d|X)-(\d|X)/i.exec(txt||""); if(m) return esc(txt.slice(0,m.index)).replace(/tempo\s*$/i,"")+tempoBtn(m[0])+esc(txt.slice(m.index+m[0].length));
  return /tempo/i.test(txt||"")?esc(txt)+` <button type="button" class="tempo-link" data-act="tempo-help" data-t="3-1-1">what's tempo?<span class="q" aria-hidden="true">?</span></button>`:esc(txt); }

/* ---------- UX: nav mapping, More menu, first-run guide, plain-language glossary ---------- */
const NAVTAB={profile:"more",library:"more",machine:"more",settings:"more",more:"more"};
function renderMore(){
  const p=active(), plan=p&&planOf(p.id);
  const row=(attrs,title,sub)=>`<button class="morerow" ${attrs}><span class="mr-t">${title}</span><span class="mr-s">${sub}</span><span class="mr-a" aria-hidden="true">→</span></button>`;
  $("#tab-more").innerHTML=`<div class="kicker">More</div><div class="hero">Everything else</div>
   <div class="morelist">
    ${plan?row('data-act="plans-modal"',"My plans","Switch between saved plans, or delete one"):""}
    ${plan?row('data-act="tab" data-tab="plan"',"Change workout style","Tap a style in the Style bar at the top of Plan or Today"):""}
    ${plan?row('data-act="share-plan"',"Share my plan","Send it to a friend as a link or code"):""}
    ${row('data-act="tab" data-tab="profile"',"Profile &amp; preferences",p?esc(p.name)+" · level, days, time, favorite exercises":"Create your profile")}
    ${row('data-act="tab" data-tab="library"',"Exercise library","All 85 exercises, with how-to pictures")}
    ${row('data-act="tab" data-tab="machine"',"Machine &amp; safety","Your B52 EVO: parts, weights and safety")}
    ${row('data-act="tab" data-tab="settings"',"Settings &amp; backup","Light/dark, timer sound, save or restore your data")}
    ${row('data-act="how-modal"',"How this app works","The 3 steps, in 20 seconds")}
    ${row('data-act="glossary"',"What the words mean","RPE, tempo, sets, reps, deload, 1RM…")}
   </div>`;
}
const HOW_STEPS=[["Check Today","Today always shows your next workout. Each exercise lists sets × reps and a starting weight."],["Log as you go","Do a set, type the weight and reps, tap ✓. A rest timer starts. Tap an exercise name to see how to do it."],["Finish &amp; save","Tap “Finish &amp; save workout” at the bottom. Next time the app suggests when to add weight."]];
function howItWorks(onPlan){
  if(state.tipSeen) return "";
  return `<section class="howcard no-print"><div class="row"><div class="kicker">How it works</div><div class="spacer"></div><button class="btn sm" data-act="tip-ok">Got it</button></div>
   <ol class="howsteps">${HOW_STEPS.map(x=>`<li><b>${x[0]}</b><span>${x[1]}</span></li>`).join("")}</ol>
   ${onPlan?`<p class="small">This screen is your whole week. You can switch styles any time from the bar at the top.</p>`:""}</section>`;
}
function howModal(){
  modal(`<div class="row"><div class="kicker">How it works</div><div class="spacer"></div><button class="btn sm" data-act="close">Got it</button></div>
   <ol class="howsteps">${HOW_STEPS.map(x=>`<li><b>${x[0]}</b><span>${x[1]}</span></li>`).join("")}</ol>
   <p class="small muted">Plan shows your whole week. Log shows past workouts. Progress shows charts. Everything else (profile, exercise library, settings) is under More.</p>`);
}
const TERMS={
  "your pick":["An exercise you chose","You swapped in or added this exercise, so the plan keeps it the same every week instead of rotating it."],
  "RPE":["Effort, 1 to 10","RPE means how hard a set felt. 10 is all-out. 8 means you could have done about 2 more reps. 7 means about 3 more. Pick a weight that lands near the number shown."],
  "tempo":["Speed of each rep","Tempo is how many seconds each part of a rep takes: lower – pause – lift. 3-1-1 means lower for 3 seconds, pause 1, lift in 1. Tap any tempo value to see it broken down."],
  "deload":["Easy recovery week","The last week of each block is lighter: fewer sets and less weight, so your joints and muscles recover. Then the next block starts a little stronger."],
  "sets × reps":["How much to do","3 × 8–10 means 3 sets. In each set, do 8 to 10 reps (repetitions). Rest between sets for the time shown."],
  "superset":["Two moves back-to-back","Do one set of each exercise in the pair with no rest in between, then rest."],
  "drop set":["One extra push","On your last set, when you finish your reps, lower the weight about 25% right away and do more reps until you're close to failure."],
  "1RM":["One-rep max","The most you could lift once. The app estimates it from your logged sets (you never have to test it) so you can see strength trends."],
  "Smith":["The guided bar","The bar on the B52 that slides on rails. It hooks on and off with a twist of the wrist. Always set the safety arms."],
  "flex arms":["The cable arms","The adjustable cable pulleys on the B52. The weight you feel at the handle is about half the pin weight (2:1)."]
};
function termBtn(k){ return `<button type="button" class="tempo-link term" data-act="term" data-k="${esc(k)}">${esc(k)}<span class="q" aria-hidden="true">?</span></button>`; }
function rpeBtn(v){ return `<button type="button" class="tempo-link term" data-act="term" data-k="RPE" aria-label="Effort RPE ${esc(v)} out of 10: what does this mean?">effort ${esc(v)}/10<span class="q" aria-hidden="true">?</span></button>`; }
function termModal(k){ const t=TERMS[k]; if(!t) return;
  modal(`<div class="row"><div class="kicker">What it means</div><div class="spacer"></div><button class="btn sm" data-act="close">Got it</button></div>
   <h2 class="term-h">${esc(k)}</h2><p class="term-sub">${esc(t[0])}</p><p>${esc(t[1])}</p>
   <p class="small"><a href="#" data-act="glossary">See all the words →</a></p>`); }
function glossaryModal(){
  modal(`<div class="row"><h2>What the words mean</h2><div class="spacer"></div><button class="btn sm" data-act="close">Close</button></div>
   <dl class="gloss">${Object.keys(TERMS).map(k=>`<dt>${esc(k)} <span class="muted small">· ${esc(TERMS[k][0])}</span></dt><dd>${esc(TERMS[k][1])}</dd>`).join("")}</dl>`);
}

function planTitle(pl){ return pl.label||STYLES[pl.style].name; }
function nowStamp(){ const d=new Date(); let h=d.getHours(), m=d.getMinutes(), sec=d.getSeconds(); const ap=h>=12?"PM":"AM"; h=h%12||12; return ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getMonth()]+" "+d.getDate()+", "+h+":"+(m<10?"0":"")+m+":"+(sec<10?"0":"")+sec+" "+ap; }
/* Netlify's "Powered by Netlify" badge is a fixed iframe at the bottom-right that our CSS can't hide (free plan).
   Measure it and lift the tab bar, wizard buttons, timer and toasts above it. */
function badgeWatch(){
  const f=document.getElementById("nl-badge-frame")||document.querySelector('iframe[id^="nl-badge"],iframe[src*="netlify"][src*="badge"]');
  let h=0; if(f){ const r=f.getBoundingClientRect(), cs=getComputedStyle(f); if(r.height>0&&cs.display!=="none"&&cs.visibility!=="hidden"&&r.bottom>innerHeight-120) h=Math.ceil(innerHeight-r.top)+6; }
  const bw=f&&h?Math.ceil(innerWidth-f.getBoundingClientRect().left)+6:0; document.documentElement.style.setProperty("--badgew",bw+"px");
  const hd=document.querySelector("header.app"); if(hd&&getComputedStyle(hd).position==="sticky"){ const hh=Math.ceil(hd.getBoundingClientRect().height); if(hh>0) document.documentElement.style.setProperty("--header-h",hh+"px"); }
  const v=h+"px"; if(document.documentElement.style.getPropertyValue("--badge")!==v){ document.documentElement.style.setProperty("--badge",v); document.body.classList.toggle("nlbadge",h>0); }
}
/* Short landscape: the tab bar is a left rail, so page content reaches the bottom-right badge.
   Inset only the blocks that are actually in the badge's vertical band, so the rest stays full width. */
const NL_BLOCKS=".card,.ex,.day-h,.day-b>*,.daybar,.morerow,.row,.banner,.finisher,.corehead,.plan-main,.cta-row,.howcard,.empty-guide,details,section:not(.tab),article:not(.day)";
let nlTick=false;
function badgeInset(){
  const land=innerHeight<=450&&innerWidth>innerHeight&&innerWidth<=760+72;
  const f=document.getElementById("nl-badge-frame");
  const bw=parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--badgew"))||0;
  let blocks=[...document.querySelectorAll("main *")].filter(e=>e.matches(NL_BLOCKS));
  if(!land||!f||!bw){ document.querySelectorAll(".nl-inset").forEach(e=>{ e.classList.remove("nl-inset"); e.style.removeProperty("--nl-inset"); }); return; }   // portrait / no badge: clear every inset, including inner child blocks
  const F=f.getBoundingClientRect(), mainR=document.querySelector("main").getBoundingClientRect();
  const inset=Math.max(0,Math.ceil(mainR.right-F.left))+6, want=inset+"px";
  // a candidate taller than the viewport (e.g. an exercise card with "How to" expanded) is never inset as a whole:
  // use its child blocks instead, recursing while those are too tall too
  const tall=innerHeight*0.9, expanded=[], seen=new Set();
  const pushKids=(e,depth)=>{ [...e.children].forEach(k=>{
    if(k.matches(NL_BLOCKS)) return;                       // already a candidate
    if(k.getBoundingClientRect().height>tall&&depth<4&&k.children.length){ pushKids(k,depth+1); return; }
    if(!seen.has(k)){ seen.add(k); expanded.push(k); } }); };
  blocks.forEach(e=>{ if(e.getBoundingClientRect().height>tall&&e.children.length) pushKids(e,0); else expanded.push(e); });
  blocks=[...new Set(expanded)];
  // measure without changing anything: add back the margin an inset block currently has
  const info=blocks.map(e=>{ const had=e.classList.contains("nl-inset"), r=e.getBoundingClientRect();
    const cur=had?(parseFloat(e.style.getPropertyValue("--nl-inset"))||0):0;
    return {e,had,cur,top:r.top,bottom:r.bottom,right:r.right+cur,h:r.height}; });
  const insetEls=new Set([...document.querySelectorAll(".nl-inset")]);
  // hidden (0-size) blocks that still carry an inset: drop it, so they don't come back narrowed
  insetEls.forEach(e=>{ const r=e.getBoundingClientRect(); if(!(r.height>0&&r.width>0)){ e.classList.remove("nl-inset"); e.style.removeProperty("--nl-inset"); insetEls.delete(e); } });
  info.forEach(i=>{
    const hit=i.h>0&&i.bottom>F.top-4&&i.top<F.bottom&&i.right>F.left;
    let anc=i.e.parentElement, covered=false; while(anc&&anc!==document.body){ if(insetEls.has(anc)){ covered=true; break; } anc=anc.parentElement; }
    const need=hit&&!covered;
    if(need){
      if(i.e.style.getPropertyValue("--nl-inset")!==want) i.e.style.setProperty("--nl-inset",want);
      if(!i.had){ i.e.classList.add("nl-inset"); insetEls.add(i.e); }
    } else if(i.had){ i.e.classList.remove("nl-inset"); i.e.style.removeProperty("--nl-inset"); insetEls.delete(i.e); }
  });
}
function badgeInsetSoon(){ if(nlTick) return; nlTick=true; requestAnimationFrame(()=>{ nlTick=false; try{ badgeInset(); }catch(e){} }); }
window.addEventListener("scroll",()=>{ try{ badgeInset(); }catch(e){} },{passive:true});
let nlFrames=0;
function badgeInsetFrames(){ badgeInsetSoon(); if(nlFrames++<3) requestAnimationFrame(badgeInsetFrames); else nlFrames=0; } window.addEventListener("resize",badgeInsetSoon);
setInterval(badgeInsetSoon,700);
try{ new MutationObserver(ms=>{
  const own=ms.every(m=>m.type==="attributes"&&(m.attributeName==="style"&&[...m.target.classList].includes("nl-inset")||m.attributeName==="class"&&(()=>{const o=(m.oldValue||"").split(/\s+/).filter(Boolean),n=[...m.target.classList];const d=o.filter(x=>!n.includes(x)).concat(n.filter(x=>!o.includes(x)));return d.length===1&&d[0]==="nl-inset"})()));
  if(!own) badgeInsetFrames();
}).observe(document.querySelector("main"),{childList:true,subtree:true,attributes:true,attributeOldValue:true,attributeFilter:["class","open","style"]}); }catch(e){}
document.addEventListener("toggle",badgeInsetSoon,true);
setInterval(badgeWatch,1200); window.addEventListener("resize",badgeWatch); setTimeout(badgeWatch,300);
