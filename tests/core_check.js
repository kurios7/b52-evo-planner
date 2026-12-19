const fs=require('fs');global.window=global;global.localStorage={getItem(){return null},setItem(){}};
let src=fs.readFileSync(__dirname+'/../src/lib.js','utf8')+fs.readFileSync(__dirname+'/../src/app1.js','utf8');
eval(src+`
let bad=0;
for(const style of Object.keys(STYLES)) for(const days of [2,3,4,5,6]) for(const lvl of ["beginner","intermediate","advanced"]) for(const min of [30,45,60]) for(const core of [true,false]){
  const prof={id:"x",level:lvl,goals:["muscle","fat"],minutes:min,days,style,sex:"male",bwLb:180,age:35,custom:{cardio:true,flex:true,core,intensity:0}};
  const plan=generatePlan(prof,12345+days);
  plan.days.forEach((d,i)=>{
    const c=d.items.filter(x=>x.core);
    if(core&&(c.length<2||c.length>3)){bad++;console.log("count",style,days,lvl,min,d.name,c.length);}
    if(!core&&c.length){bad++;console.log("off but core",style);}
    if(core){ const m=coreMinutes(c); if(m<3.5||m>9){bad++;console.log("min",style,lvl,min,d.name,m.toFixed(1));}
      if(isHeavyLowerDay(d)&&c.some(x=>x.exId==="cable_crunch")){bad++;console.log("crunch heavy");}
      if(d.items.some(x=>!x.core&&x.role==="core")){bad++;console.log("dup template core");}
      const est=estimateDay(d,plan,1,prof); if(est>min+5){bad++;console.log("over",style,days,lvl,min,d.name,est);}
    }
  });
  if(core&&days>=3){ const cats=new Set(plan.days.flatMap(d=>d.items.filter(x=>x.core).map(x=>x.cat))); if(cats.size<3){bad++;console.log("cats",style,days,lvl,min,[...cats]);} }
  // share roundtrip
  const back=shareToPlan(JSON.parse(JSON.stringify(planToShare(plan,prof))),"x");
  if(back.days.flatMap(d=>d.items.filter(x=>x.core)).length!==plan.days.flatMap(d=>d.items.filter(x=>x.core)).length){bad++;console.log("share");}
}
console.log("bad",bad); if(!planHasCore(generatePlan({id:"y",level:"beginner",goals:["muscle"],minutes:45,days:3,style:"girvan",custom:{}},3))){bad++;console.log("default off?");} if(bad) process.exit(1);
const prof={id:"x",level:"intermediate",goals:["muscle"],minutes:45,days:4,style:"bodybuilding",custom:{core:false}};
const pl=generatePlan(prof,7); prof.custom.core=true; applyCoreFinisher(pl,prof); console.log("apply",planHasCore(pl));
pl.days.forEach(d=>console.log(d.name,isHeavyLowerDay(d)?"LIGHT":"",d.items.filter(x=>x.core).map(x=>x.exId+" "+x.sets+"x"+(x.work?x.work+"s":x.lo+"-"+x.hi)).join(" | ")));
`);
