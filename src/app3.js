/* =====================================================================
   EVENTS — one delegated click/change/input handler for the whole app
   ===================================================================== */
function mutatePlan(fn){ const p=active(), plan=planOf(p.id); fn(plan,p); save(); render(); }
document.addEventListener("click",async e=>{
  const t=e.target.closest("[data-act]"); if(!t) return;
  const a=t.dataset.act, p=active();
  if(t.tagName==="A") e.preventDefault();
  try{ await handleAct(a,t,e,p); }catch(err){ console.error(err); showErr(err&&err.message?err.message:err); }
});
async function handleAct(a,t,e,p){
  switch(a){
    // ----- onboarding wizard -----
    case "wiz-next": wizNext(); return;
    case "wiz-back": wizBack(); return;
    case "wiz-cancel": wizRead(); if(W&&W.ack&&!state.accepted){ wizClose(); render(); return; } wizClose(); render(); return;
    case "wiz-goto": wizRead(); W.i=+t.dataset.s; wizRender(); return;
    case "wiz-set": { wizRead(); const k=t.dataset.k, v=t.dataset.v, d=W.d;
      if(k==="days"||k==="minutes") d[k]=+v; else if(k==="intensity") d.custom.intensity=+v; else if(k==="split") d.custom.split=v; else d[k]=v;
      if(k==="style"){ d.custom.split=d.custom.split||"auto"; if(v==="ulf") d.days=3; } wizRender(); return; }
    case "wiz-goal": { wizRead(); const g=t.dataset.g, i=W.d.goals.indexOf(g); if(i>=0) W.d.goals.splice(i,1); else W.d.goals.push(g); wizRender(); return; }
    case "add-core": { const p=active(), plan=p&&planOf(p.id); if(!plan) return; applyCoreFinisher(plan,p); { syncCoreSession(p.id); } save(); render(); toast("Core finisher added to every workout"); return; }
    case "wiz-flag": { wizRead(); const f=t.dataset.f; W.d.custom[f]=!(W.d.custom[f]!==false); wizRender(); return; }
    case "wiz-fav": case "wiz-exc": { wizRead(); const c=W.d.custom, key=a==="wiz-fav"?"favorites":"excluded", other=a==="wiz-fav"?"excluded":"favorites", id=t.dataset.id;
      const i=c[key].indexOf(id); if(i>=0) c[key].splice(i,1); else { c[key].push(id); c[other]=c[other].filter(x=>x!==id); }
      W.exOpen=true; const q=$("#w-exq"); if(q) W.exQ=q.value; wizRender(); return; }
    case "wiz-sample": { const cb=$("#w-accept"); if(!cb||!cb.checked){ W.err="Tick the box first, then you can explore the sample."; $("#wizErr").textContent=W.err; return; }
      state.accepted=true; addSample(); save(); wizClose(); setTab("plan"); toast("Sample data loaded. Remove it any time in Settings."); return; }
    // ----- style switcher + saved plans -----
    case "style-pick": { if(!p||!planOf(p.id)) return; if(planOf(p.id).style===t.dataset.s){ toast("You're already on "+STYLES[t.dataset.s].name); return; } styleSwitchModal(t.dataset.s); return; }
    case "do-switch": doSwitch(t.dataset.s,t.dataset.mode,t.dataset.id); return;
    case "plans-modal": plansModal(); return;
    case "use-saved": { const arr=savedPlans(p.id), i=arr.findIndex(x=>x.id===t.dataset.id); if(i<0) return; const next=arr.splice(i,1)[0]; archivePlan(p.id,planOf(p.id)); state.plans[p.id]=next; p.style=next.style; draft=null; delete state.sessions[p.id]; ui.week=next.currentWeek||1; save(); closeModal(); render(); toast("Switched to "+STYLES[next.style].name); return; }
    case "del-saved": { const sp=savedPlans(p.id).find(x=>x.id===t.dataset.id); if(!await ask(`Delete the saved plan “${sp?planTitle(sp):"this plan"}”? Your workout logs stay.`,"Delete plan",true)) return; } state.saved[p.id]=savedPlans(p.id).filter(x=>x.id!==t.dataset.id); save(); if($("#modalHost .modal")) plansModal(); render(); toast("Plan deleted"); return;
    case "del-plan": { const cur=planOf(p.id); if(!cur) return; const arr=savedPlans(p.id);
      if(!await ask(arr.length?`Delete the active plan (${STYLES[cur.style].name})? Your most recent saved plan (${STYLES[arr[0].style].name}) becomes active. Your workout logs stay.`:`Delete the active plan (${STYLES[cur.style].name})? You'll have no plan until you build a new one. Your workout logs stay.`,"Delete plan",true)) return;
      deleteActivePlan(p); return; }
    case "copy-plan": { const c=JSON.parse(JSON.stringify(planOf(p.id))); c.id=uid(); c.created=today(); c.label=planTitle(planOf(p.id)).replace(/ \(copy[^)]*\)$/,"")+" (copy "+nowStamp()+")"; { const names=savedPlans(p.id).map(x=>planTitle(x)), base=c.label; let n=2; while(names.indexOf(c.label)>=0) c.label=base.replace(/\)$/," #"+(n++)+")"); } archivePlan(p.id,c); save(); plansModal(); renderStyleBar(); toast("Copy saved"); return; }
    case "err-close": $("#errBar").classList.add("hidden"); return;
    case "modal-bg": if(e.target===t) closeModal(); return;
    case "tempo-help": tempoModal(t.dataset.t); return;
    case "term": termModal(t.dataset.k); return;
    case "glossary": glossaryModal(); return;
    case "how-modal": howModal(); return;
    case "tip-ok": state.tipSeen=true; save(); render(); return;
    case "toggle-opts": ui.opts=!ui.opts; renderPlan(); if(ui.opts){ const o=$("#planOpts"); if(o&&o.scrollIntoView) o.scrollIntoView({block:"nearest"}); } return;
    case "toggle-pick": ui.pick=!ui.pick; renderToday(); return;
    case "cf-ok": cfDone(true); return;
    case "cf-cancel": if(t.classList.contains("cf-bg")&&e.target!==t) return; cfDone(false); return;
    case "close": closeModal(); return;
    case "tab": closeModal(); if(t.dataset.tab===TAB) window.scrollTo({top:0}); setTab(t.dataset.tab); return;
    // ----- profile -----
    case "draft": readDraftInputs(); { const k=t.dataset.k, v=t.dataset.v;
      if(k==="unit") draft.unit=v; else if(k==="days") draft.days=+v; else if(k==="intensity") draft.custom.intensity=+v; else if(k==="split") draft.custom.split=v; else draft[k]=v;
      if(k==="style"&&v==="ulf") draft.days=3; }
      renderProfile(); return;
    case "goal": readDraftInputs(); { const g=t.dataset.g, i=draft.goals.indexOf(g); if(i>=0) draft.goals.splice(i,1); else draft.goals.push(g); } renderProfile(); return;
    case "new-profile": startWizard({cancelable:true}); return;
    case "switch-profile": state.activeId=t.dataset.id; draft=null; ui.week=null; save(); render(); toast("Switched profile"); return;
    case "save-profile": {
      readDraftInputs(); if(!draft.name){ toast("Add a name first"); $("#pf-name").focus(); return; }
      if(!(+draft.age>=13&&+draft.age<=95)){ toast("Enter an age between 13 and 95."); const a=$("#pf-age"); if(a){ a.setAttribute("aria-invalid","true"); a.focus(); } return; }
      if(!(+draft.bwLb>=60&&+draft.bwLb<=700)){ toast("Enter your body weight."); const b=$("#pf-bw"); if(b){ b.setAttribute("aria-invalid","true"); b.focus(); } return; }
      if(!(+draft.minutes>=20&&+draft.minutes<=120)) draft.minutes=Math.min(120,Math.max(20,+draft.minutes||45));
      if(!draft.goals.length) draft.goals=["muscle"];
      const isNew=!!draft._new; delete draft._new;
      const i=state.profiles.findIndex(x=>x.id===draft.id); if(i>=0) state.profiles[i]=draft; else state.profiles.push(draft);
      state.activeId=draft.id; const prof=draft; draft=null;
      if(t.dataset.gen||!planOf(prof.id)){ const old=planOf(prof.id); if(old&&old.style!==prof.style) archivePlan(prof.id,old); state.plans[prof.id]=generatePlan(prof); delete state.sessions[prof.id]; ui.week=1; save(); toast(isNew?"Profile created, plan ready":"Saved, plan regenerated"); setTab("plan"); }
      else {
        let msg="Saved"; const plan=planOf(prof.id), coreOn=(prof.custom||{}).core!==false;
        if(plan&&!plan.shared){
          if(!coreOn&&planHasCore(plan)){ removeCoreFinisher(plan); msg="Saved. Core finisher removed from every workout"; syncCoreSession(prof.id); }
          else if(coreOn&&!planHasCore(plan)){ applyCoreFinisher(plan,prof); msg="Saved. Core finisher added to every workout"; syncCoreSession(prof.id); }
        }
        save(); toast(msg); render(); }
      return; }
    case "delete-profile": if(!await ask(`Delete the profile “${p.name}”? This deletes its plans and all of its workout logs, and can't be undone.`,`Delete ${p.name} and all logs`,true)) return;
      state.profiles=state.profiles.filter(x=>x.id!==p.id); delete state.plans[p.id]; delete state.saved[p.id]; delete state.sessions[p.id];
      state.logs=state.logs.filter(l=>l.profileId!==p.id); state.bw=state.bw.filter(b=>b.profileId!==p.id);
      state.activeId=state.profiles[0]?state.profiles[0].id:null; draft=null; save(); render(); toast("Profile deleted"); return;
    // ----- plan -----
    case "generate": if(!p){ setTab("profile"); return; } state.plans[p.id]=generatePlan(p); ui.week=1; save(); setTab("plan"); return;
    case "regen": if(!await ask("Rebuild this plan with the same style? You get a fresh mix of exercises, and any edits you made to this plan are replaced. Your logs are kept. To change style instead, tap a style in the Style bar.","Rebuild plan",true)) return;
      state.plans[p.id]=generatePlan(p); delete state.sessions[p.id]; ui.week=1; save(); render(); toast("New plan generated"); return;
    case "week": ui.week=+t.dataset.w; { const plan=planOf(p.id); plan.currentWeek=ui.week; save(); } renderPlan(); return;
    case "print": if(TAB!=="plan") setTab("plan"); $$("details",$("#tab-plan")).forEach(d=>d.open=true); setTimeout(()=>window.print(),50); return;
    case "edit": ui.editing[t.dataset.uid]=!ui.editing[t.dataset.uid]; renderPlan(); return;
    case "swap": swapModal(+t.dataset.d,+t.dataset.i); return;
    case "do-swap": mutatePlan(plan=>{ const it=plan.days[+t.dataset.d].items[+t.dataset.i]; it.exId=t.dataset.id; it.locked=true; it.alts=altsFor(it.exId,p.custom).slice(0,2); }); closeModal(); toast("Swapped (weekly rotation paused for this slot)"); return;
    case "mv": mutatePlan(plan=>{ const arr=plan.days[+t.dataset.d].items, i=+t.dataset.i, j=i+(+t.dataset.dir); if(j<0||j>=arr.length) return; [arr[i],arr[j]]=[arr[j],arr[i]]; }); return;
    case "rm": if(!await ask("Remove this exercise from the day? You can add it back with + Add exercise.","Remove exercise",true)) return; mutatePlan(plan=>{ plan.days[+t.dataset.d].items.splice(+t.dataset.i,1); }); return;
    case "mvday": mutatePlan(plan=>{ const i=+t.dataset.d, j=i+(+t.dataset.dir); if(j<0||j>=plan.days.length) return; [plan.days[i],plan.days[j]]=[plan.days[j],plan.days[i]]; }); return;
    case "add-ex": addModal(+t.dataset.d); return;
    case "do-add": mutatePlan(plan=>{ const day=plan.days[+t.dataset.d], ex=EX[t.dataset.id]; const rx=prescribe(plan.style,day,"acc",ex,p); day.items.push(Object.assign({uid:uid(),exId:ex.id,role:"acc",locked:true},rx)); }); closeModal(); toast("Added"); return;
    case "start-day": { const plan=planOf(p.id); if(state.sessions[p.id]&&!await ask("Replace the workout that's in progress in Today? Sets you logged there but didn't save will be lost.","Replace workout",true)) return; startSession(p,plan,curWeek(plan),+t.dataset.d); setTab("today"); return; }
    case "gallery": galleryModal(); return;
    case "use-style": if(planOf(p.id)){ closeModal(); if(planOf(p.id).style===t.dataset.s){ toast("You're already on "+STYLES[t.dataset.s].name); return; } styleSwitchModal(t.dataset.s); return; } p.style=t.dataset.s; state.plans[p.id]=generatePlan(p); delete state.sessions[p.id]; ui.week=1; save(); closeModal(); setTab("plan"); toast("Switched to "+STYLES[p.style].name); return;
    case "share-plan": shareModal(); return;
    case "dl-plan": { const plan=planOf(p.id); download(("b52-plan-"+plan.style+".json"),JSON.stringify(planToShare(plan,p),null,1)); return; }
    case "copy": copyText(t.dataset.t==="link"?$("#sharelink").value:$("#sharecode").value); { const o=t.textContent; t.textContent="Copied ✓"; setTimeout(()=>{ t.textContent=o; },1800); } return;
    case "copy-applink": copyText(location.origin+location.pathname); t.textContent="Copied ✓"; return;
    case "import-plan": importPlanModal(); return;
    case "do-import-plan": {
      try{
        const sh=await decodeShare($("#impcode").value); let prof=p;
        if($("#imptarget").value==="new"||!prof){ prof=Object.assign(newProfile(),{name:"Shared plan",level:LEVELS.includes(sh.level)?sh.level:"intermediate",minutes:+sh.minutes||45,days:Math.min(6,Math.max(2,sh.days.length)),style:STYLES[sh.style]?sh.style:"bodybuilding"}); Object.assign(prof.custom,sh.custom||{}); state.profiles.push(prof); }
        else if(!await ask(`Replace ${prof.name}'s current plan with “${String(sh.name||"the shared plan")}” (${sh.days.length} workouts)? Your current plan is kept in My plans.${+sh.v>1?" Note: this plan was made with a newer version of the app, so some details may not come across.":""}`,"Replace plan")) return;
        if(planOf(prof.id)) archivePlan(prof.id,planOf(prof.id)); state.plans[prof.id]=shareToPlan(sh,prof.id); state.activeId=prof.id; delete state.sessions[prof.id]; ui.week=1; draft=null; save(); closeModal(); setTab("plan"); toast("Plan imported");
      }catch(err){ $("#imperr").className="ierr"; $("#imperr").textContent=err&&err.friendly?err.message:SHARE_BAD; }
      return; }
    // ----- exercise details -----
    case "ex-modal": exModal(t.dataset.id); return;
    case "fav": case "exc": { const key=a==="fav"?"favorites":"excluded", other=a==="fav"?"excluded":"favorites", id=t.dataset.id, c=p.custom;
      c[key]=c[key]||[]; c[other]=c[other]||[]; const i=c[key].indexOf(id); if(i>=0) c[key].splice(i,1); else { c[key].push(id); c[other]=c[other].filter(x=>x!==id); }
      save(); renderLibrary(); return; }
    // ----- today -----
    case "load-day": { const plan=planOf(p.id); startSession(p,plan,+$("#tw").value,+$("#td").value); renderToday(); return; }
    case "cam": camOpen(+t.dataset.ii,+t.dataset.si,t); return;
    case "addset": { const s=state.sessions[p.id], se=s.ex[+t.dataset.ii], last=se.sets[se.sets.length-1]||{w:""}; se.sets.push({w:last.w,reps:"",rpe:"",done:false}); save(); renderToday(); return; }
    case "rest": startTimer(+t.dataset.s,"rest"); return;
    case "interval": startTimer(+t.dataset.work,"work",{sec:+t.dataset.rest,phase:"rest"}); return;
    case "finish": finishSession(); return;
    case "discard": if(await ask("Discard this workout without saving? The sets you ticked will be cleared and nothing goes in your Log.","Discard workout",true)){ delete state.sessions[p.id]; save(); stopTimer(); renderToday(); } return;
    // ----- history / progress -----
    case "del-log": if(await ask("Delete this workout from your Log? It also leaves your Progress charts. This can't be undone.","Delete workout log",true)){ state.logs=state.logs.filter(l=>l.id!==t.dataset.id); save(); render(); } return;
    case "volwk": ui.volWeek=Math.max(0,ui.volWeek+(+t.dataset.d)); renderProgress(); return;
    case "add-bw": { const v=+$("#bwval").value; if(!v){ toast("Enter a weight"); return; } state.bw.push({id:uid(),profileId:p.id,date:$("#bwdate").value||today(),value:p.unit==="kg"?toLb(v):v}); save(); renderProgress(); toast("Logged"); return; }
    case "del-bw": state.bw=state.bw.filter(b=>b.id!==t.dataset.id); save(); renderProgress(); return;
    // ----- settings -----
    case "theme": state.theme=t.dataset.v; applyTheme(); save(); renderSettings(); return;
    case "test-beep": beep(880,0.2); return;
    case "export": download("b52-planner-backup-"+today()+".json",JSON.stringify(Object.assign({app:"b52-evo-planner",exported:new Date().toISOString()},state),null,1)); return;
    case "remove-sample": if(await ask("Remove the sample profile, plan and example logs? Your own profiles aren't touched.","Remove sample")) removeSample(); return;
    case "add-sample": addSample(); save(); render(); toast("Sample data added"); return;
    case "reset": if(await ask("Erase ALL profiles, plans and workout logs in this browser? Export a backup first if you want to keep anything.","Erase everything",true)&&await ask("Last check: erase everything? This can't be undone.","Yes, erase it all",true)){ sDel(KEY); state=blankState(); draft=null; save(); setTab("profile"); startWizard({}); } return;
    case "show-disclaimer": disclaimer(); return;
    case "remove-sample-banner": removeSample(); return;
  }
}
// figure play/pause (SMIL)
document.addEventListener("click",e=>{
  const b=e.target.closest(".figplay"); if(!b) return;
  const svg=document.getElementById(b.dataset.fig); if(!svg) return;
  if(svg.animationsPaused()){ svg.unpauseAnimations(); b.textContent="❚❚ Pause"; b.setAttribute("aria-pressed","true"); }
  else { svg.pauseAnimations(); b.textContent="▶ Play"; b.setAttribute("aria-pressed","false"); }
});
// lazy-render "How to" panels the first time they open (keeps the page light)
document.addEventListener("toggle",e=>{
  const d=e.target; if(!(d.matches&&d.matches("details.howtop"))||!d.open) return;
  const body=d.querySelector(".howto-body"); if(body&&!body.dataset.done){ body.innerHTML=exDetail(EX[d.dataset.id],true); body.dataset.done=1; }
},true);
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&CF){ cfDone(false); return; }
  if(e.key==="Escape"){ if(W&&(W.cancel||W.ack)){ wizRead(); wizClose(); render(); } else closeModal(); }
  if(e.key==="Enter"&&W&&e.target.matches&&e.target.matches("#wizHost input:not([type=checkbox])")){ e.preventDefault(); wizNext(); }
  if((e.key==="Enter"||e.key===" ")&&e.target.matches('[role="button"][data-act]')){ e.preventDefault(); e.target.click(); }
});
// inputs: plan edits, today logging, library filters, settings
document.addEventListener("change",e=>{
  const el=e.target, p=active();
  if(el.dataset.edit){ const uidv=el.closest(".ex").dataset.uid; mutatePlan(plan=>{ for(const d of plan.days){ const it=d.items.find(i=>i.uid===uidv); if(it){ const v=+el.value; if(!isNaN(v)) it[el.dataset.edit]=v; if(it.lo>it.hi) it.hi=it.lo; } } }); return; }
  if(el.dataset.set){ const s=state.sessions[p.id], se=s.ex[+el.dataset.ii], x=se.sets[+el.dataset.si], k=el.dataset.set, ex=EX[se.exId];
    if(k==="done"){ x.done=el.checked;
      if(el.checked&&(x.reps===""||x.reps==null)){ const ri=$(`[data-set=reps][data-ii="${el.dataset.ii}"][data-si="${el.dataset.si}"]`), v=parseInt(ri&&ri.placeholder,10)||0;
        if(v>0){ x.reps=v; if(ri) ri.value=v; toast(`Logged ${v} reps (the target). Change the number if you did more or fewer.`); }
        else { x.done=false; el.checked=false; toast("Type how many reps you did, then tap ✓."); if(ri) ri.focus(); save(); return; } }
      if(el.checked){ const sec=+el.dataset.rest; if(+el.dataset.work) startTimer(sec,"rest"); else startTimer(sec,"rest"); }
      const done=s.ex.reduce((a,q)=>a+q.sets.filter(z=>z.done).length,0), all=s.ex.reduce((a,q)=>a+q.sets.length,0); const ps=$("#progressSets"); if(ps) ps.textContent=done+"/"+all; }
    else {
      const card=el.closest(".exlog"), err=card&&card.querySelector(".seterr"), unit=k==="w"?(unitW(ex,p)==="kg"?"kg":"lb"):"";
      const raw=String(el.value).trim(), v=raw===""?"":+raw, msg=raw!==""&&el.validity&&el.validity.badInput?"Enter a number.":setValueError(k,v,unit);
      if(msg){ el.value=k==="w"?toDisp(ex,p,x.w):(x[k]==null?"":x[k]); el.setAttribute("aria-invalid","true"); if(err){ err.textContent=msg; err.hidden=false; } setTimeout(()=>el.removeAttribute("aria-invalid"),2500); return; }
      if(err) err.hidden=true; el.removeAttribute("aria-invalid");
      if(k==="w") x.w=v===""?"":fromDisp(ex,p,v); else x[k]=v;
    }
    save(); return; }
  if(el.dataset.sess){ const s=state.sessions[p.id]; const k=el.dataset.sess;
    if(k==="notes") s.notes=el.value; else if(k==="fin") s.fin=el.checked; else s[k][el.dataset.i]=el.checked; save(); return; }
  if(el.id==="tdate"){ state.sessions[p.id].date=el.value; save(); return; }
  if(el.id==="libst"){ ui.libSt=el.value; renderLibrary(); return; }
  if(el.id==="libpat"){ ui.libPat=el.value; renderLibrary(); return; }
  if(el.id==="libmus"){ ui.libMus=el.value; renderLibrary(); return; }
  if(el.id==="progEx"){ ui.progEx=el.value; renderProgress(); return; }
  if(el.id==="vol"){ state.beepVol=+el.value; save(); return; }
  if(el.id==="importAll"){ const f=el.files[0]; if(!f) return; readFileText(f).then(async txt=>{ try{ const d=JSON.parse(txt); if(!d||!Array.isArray(d.profiles)) throw new Error("Not a B52 planner backup");
      if(!await ask("Replace ALL current data (every profile, plan and log) with this backup? Anything not in the backup will be lost.","Replace all data",true)) return; delete d.app; delete d.exported; state=Object.assign(blankState(),d); if(!state.saved) state.saved={}; try{ normSex(state); }catch(e){} state.accepted=true; draft=null; save(); applyTheme(); render(); toast("Backup imported"); }catch(err){ alert("Couldn't import: "+err.message); } }); return; }
});
document.addEventListener("input",e=>{
  if(e.target.id==="w-exq"&&W){ W.exQ=e.target.value; W.exOpen=true; $("#w-exlist").innerHTML=wizExList(); return; }
  if(e.target.id==="libq"){ ui.libQ=e.target.value; const pos=e.target.selectionStart; renderLibrary(); const q=$("#libq"); q.focus(); q.setSelectionRange(pos,pos); }
  if(e.target.dataset&&e.target.dataset.sess==="notes"){ const s=state.sessions[active().id]; s.notes=e.target.value; save(); }
});
$("#tabs").addEventListener("click",e=>{ const b=e.target.closest("button[data-tab]"); if(b) setTab(b.dataset.tab); });
$("#timerPlus").addEventListener("click",()=>{ timer.end+=15000; timer.total+=15; });
$("#timerStop").addEventListener("click",stopTimer);
function applyTheme(){ document.body.classList.toggle("light",state.theme==="light"); document.querySelector('meta[name="theme-color"]').setAttribute("content",state.theme==="light"?"#ffffff":"#000000"); }

/* ---------- shared-plan links (#plan=...) ---------- */
async function checkHash(){
  if(!location.hash.startsWith("#plan=")) return;
  const code=location.hash.slice(1);
  try{ history.replaceState(null,"",location.pathname+location.search); }catch(e){}
  importPlanModal(code);
  try{ const sh=await decodeShare(code); const el=$("#imperr"); if(el) el.textContent=`Ready to import “${sh.name}” (${sh.days.length} days).`; }catch(err){ const el=$("#imperr"); if(el){ el.className="ierr"; el.textContent=err&&err.friendly?err.message:SHARE_BAD; } }
}
window.addEventListener("hashchange",()=>{ if(state.accepted) checkHash(); });

/* ---------- INIT ----------
   Everything is wrapped so a failure shows a readable message instead of a dead page.
   The static "boot" box in the HTML (instructions for opening the file properly) is only removed after init succeeds. */
function bootFail(err){
  try{ console.error(err); }catch(e){}
  const b=document.getElementById("boot"); if(!b) return showErr(err&&err.message?err.message:err);
  b.style.display="block"; document.body.classList.remove("wiz-open");
  const x=document.getElementById("boot-err"); if(x){ x.style.display="block"; x.textContent="The app hit an error while starting: "+(err&&err.message?err.message:err); }
  const r=document.getElementById("boot-reset"); if(r) r.style.display="inline-block";
}
function init(){
  storeProbe();
  load();
  applyTheme();
  document.body.classList.add("ready");
  const needSetup=!state.profiles.length||!state.accepted;
  setTab(active()?(planOf(active().id)?"plan":"profile"):"profile");
  if(needSetup) startWizard({ackOnly:!!state.profiles.length&&!state.accepted});   // brand-new users get the step-by-step setup
  else checkHash();
  const boot=document.getElementById("boot"); if(boot) boot.parentNode.removeChild(boot);   // success: remove the "app didn't start" notice
  window.__b52ready=true;
}
window.addEventListener("error",e=>{ if(window.__b52ready) showErr(e.message||"Unknown error"); });
window.addEventListener("unhandledrejection",e=>{ if(window.__b52ready) showErr(e.reason&&e.reason.message?e.reason.message:e.reason); });
try{ init(); }catch(err){ bootFail(err); }
