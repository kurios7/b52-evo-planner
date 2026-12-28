// Targeted checks: dumbbell + EZ curl bar exercises, the Upper / Lower / Full program, hypertrophy audit.
const fs=require('fs');
const src=['lib.js','fig.js','app1.js','camcore.js'].map(f=>fs.readFileSync(__dirname+'/../src/'+f,'utf8')).join('\n');
const code=src+`
let bad=0; const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c) bad++; };
const db=LIBRARY.filter(e=>e.ld.t==='db'), ez=LIBRARY.filter(e=>e.ld.t==='ez');
ok(db.length>=15,'dumbbell exercises: '+db.length);
ok(ez.length>=5,'EZ curl bar exercises: '+ez.length);
[...db,...ez].forEach(e=>{
  const fields=['n','st','m','p','setup','how','cues','fig'];
  const miss=fields.filter(k=>!e[k]||(Array.isArray(e[k])&&!e[k].length));
  ok(!miss.length && ST_LABEL[e.st], e.id+' metadata complete'+(miss.length?' missing '+miss:''));
  let svg=''; try{ svg=FIG.render(e); }catch(err){ svg='ERR '+err.message; }
  ok(svg.includes('<svg')&&!/undefined|NaN/.test(svg), e.id+' figure renders');
  ok(!!CAM_MAP[e.id]||['db_shrug','db_calf_raise'].includes(e.id), e.id+' camera mapping '+JSON.stringify(CAM_MAP[e.id]||null));
});
ok(STYLE_ORDER.includes('ulf') && STYLES.ulf, 'Upper / Lower / Full program registered');
for(const d of [2,3,4,5,6]){
  const pr={id:'x',level:'intermediate',sex:'male',age:35,bwLb:180,goals:['muscle'],minutes:45,days:d,style:'ulf',custom:{}};
  const p=generatePlan(pr,7+d);
  ok(p.days.length===3 && p.days.map(x=>x.name).join('|')==='Upper Body|Lower Body|Full Body', d+'d request -> '+p.days.map(x=>x.name).join(', '));
  const ids=p.days.flatMap(x=>x.items.map(i=>i.exId));
  ok(ids.some(id=>EX[id].ld.t==='db') && ids.some(id=>EX[id].ld.t==='ez'), 'ULF uses dumbbells and EZ bar');
  p.days.forEach(day=>{ const est=estimateDay(day,p,1,pr); ok(est>=38&&est<=46, day.name+' ~'+est+' min'); });
  const groups={chest:['chest'],back:['lats','back'],side:['shoulders'],rear:['rear delts'],quads:['quads'],hams:['hamstrings'],glutes:['glutes'],calves:['calves'],bi:['biceps'],tri:['triceps']};
  const freq={};
  p.days.forEach(day=>{ const hit=new Set(); day.items.filter(i=>!i.core).forEach(i=>EX[i.exId].m.forEach(m=>{ for(const g in groups) if(groups[g].includes(m)) hit.add(g); })); hit.forEach(g=>freq[g]=(freq[g]||0)+1); });
  ok(Object.keys(groups).every(g=>(freq[g]||0)>=2), 'every major muscle trained on 2 days: '+JSON.stringify(freq));
}
for(const st of STYLE_ORDER.filter(s=>s!=='ulf')){
  const pr={id:'x',level:'intermediate',sex:'male',age:35,bwLb:180,goals:['muscle'],minutes:45,days:3,style:st,custom:{}};
  const p=generatePlan(pr,11);
  const ids=p.days.flatMap(x=>x.items.map(i=>i.exId));
  ok(ids.some(id=>EX[id].ld.t==='db'||EX[id].ld.t==='ez'), st+' 3d includes dumbbell/EZ exercises');
}
['p90x','girvan','bodybuilding','hiit','strength','functional'].forEach(st=>{
  const p=generatePlan({id:'old',level:'beginner',sex:'female',age:40,bwLb:140,goals:['muscle'],minutes:45,days:4,style:st,custom:{}},3);
  ok(p.days.length===4, 'existing style '+st+' still generates');
});
// chest volume on 2-4 day 45-min hypertrophy plans
for(const [st,split] of [['ulf','auto'],['girvan','auto'],['bodybuilding','auto'],['bodybuilding','fb'],['bodybuilding','ppl'],['bodybuilding','ul'],['bodybuilding','bro']]) for(const d of [2,3,4]){
  const pr={id:'x',level:'intermediate',sex:'male',age:35,bwLb:180,goals:['muscle'],minutes:45,days:d,style:st,custom:{split}};
  const p=generatePlan(pr,31+d);
  const chest=p.days.reduce((s,day)=>s+day.items.filter(i=>!i.core&&EX[i.exId].m[0]==='chest').reduce((a,i)=>a+i.sets,0),0);
  const times=p.days.map(day=>estimateDay(day,p,1,pr));
  ok(chest>=9, st+'/'+split+' '+d+'d direct chest sets '+chest);
  ok(times.every(t=>t<=46), st+'/'+split+' '+d+'d session times '+times.join(','));
}
for(const d of [3,4]){
  const pr={id:'x',level:'intermediate',sex:'male',age:35,bwLb:180,goals:['muscle'],minutes:45,days:d,style:'bodybuilding',custom:{split:'ul'}};
  const p=generatePlan(pr,31+d);
  const rd=p.days.reduce((s,day)=>s+day.items.filter(i=>!i.core&&EX[i.exId].m[0]==='rear delts').reduce((a,i)=>a+i.sets,0),0);
  ok(rd>=2, 'bodybuilding/ul '+d+'d direct rear-delt sets '+rd);
}
console.log('HYPERTROPHY CHECK bad',bad); if(bad) process.exit(1);
`;
require('vm').runInThisContext(code);
