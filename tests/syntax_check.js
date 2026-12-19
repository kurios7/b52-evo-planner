// Verifies the app's main script parses as ES2017 (async/await, but no object spread, ??, ?. or other newer syntax).
// That is what keeps it loading on older iOS Safari (a single unsupported token makes the browser skip the whole script).
const acorn=require('acorn'),fs=require('fs'),path=require('path');
let bad=0;
for(const f of ['B52-EVO-Workout-Planner.html','deploy/index.html','deploy/sw.js']){
  const src=fs.readFileSync(path.join(__dirname,'..',f),'utf8');
  const scripts=f.endsWith('.js')?[src]:[...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  scripts.forEach((js,i)=>{ const v=(f.endsWith('.js')||i<scripts.length-1)?5:2017;   // every small helper script is ES5; the big last one is ES2017
    try{ acorn.parse(js,{ecmaVersion:v}); console.log(f,'script',i,'OK (ES'+v+')'); }catch(e){ bad++; console.log(f,'script',i,'FAIL',e.message); }});
}
const scripts=[...fs.readFileSync(path.join(__dirname,'..','B52-EVO-Workout-Planner.html'),'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const apis=[/\.at\(/,/replaceAll\(/,/structuredClone/,/\?\?/,/\?\./,/Object\.hasOwn\(/,/\.flat\(/];
scripts.forEach((js,i)=>apis.forEach(r=>{ if(r.test(js.replace(/"[^"\n]*"/g,'""'))){ console.log('WARN script',i,'uses',r); }}));
process.exit(bad?1:0);
