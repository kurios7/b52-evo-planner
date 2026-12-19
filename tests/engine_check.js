const fs=require('fs'),vm=require('vm');
const code=fs.readFileSync(__dirname+'/../src/lib.js','utf8')+fs.readFileSync(__dirname+'/../src/app1.js','utf8')+`
console.log("lib",LIBRARY.length);
for(const st of STYLE_ORDER) for(const lv of LEVELS) for(const d of [2,3,4,5,6]) for(const g of [["muscle","fat"],["strength"],["endurance"]]){
 const pr={id:'x',level:lv,sex:lv=='beginner'?'female':'male',age:40,bwLb:180,goals:g,minutes:d==2?75:45,days:d,style:st,custom:{}};
 const p=generatePlan(pr,123+d);
 for(const day of p.days){ for(let w=1;w<=p.weeks;w++) for(const it of day.items){const x=itemForWeek(it,p,w,pr); suggestLoad(x,pr); if(!EX[x.exId]) throw 'bad';} const e=estimateDay(day,p,1,pr); if(e>pr.minutes+8) console.log('OVER',st,lv,d,day.name,e);}
 if(d==4&&lv=='intermediate'&&g[0]=='muscle'){console.log(st, p.days.map(x=>x.name+':'+x.items.length+':'+estimateDay(x,p,1,pr)+'m').join(' | '));console.log('  ',p.days[0].items.map(i=>EX[i.exId].n+' '+i.sets+'x'+i.lo+'-'+i.hi+' r'+i.rest+' '+suggestLoad(i,pr).text).slice(0,4).join('\\n   '))}
}
console.log(JSON.stringify(howTo(EX.smith_bench),null,1));
`;
vm.runInThisContext(code);
