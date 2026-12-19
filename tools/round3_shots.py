from playwright.sync_api import sync_playwright
import os, sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT=ROOT+'/screenshots/round3/'
URL=sys.argv[1] if len(sys.argv)>1 else 'file://'+ROOT+'/B52-EVO-Workout-Planner.html'
SETUP="""(()=>{try{wizClose()}catch(e){}; const p=Object.assign(newProfile(),{name:'Jon',level:'intermediate',style:'girvan',days:4,minutes:50,goals:['muscle']});
state.profiles.push(p);state.activeId=p.id;state.accepted=true;state.tipSeen=true;state.plans[p.id]=generatePlan(p,4242);save();setTab('plan');render();})()"""
BADGE="""(()=>{if(document.getElementById('nl-badge-frame'))return;const f=document.createElement('iframe');f.id='nl-badge-frame';f.style.cssText='position:fixed;right:0;bottom:0;width:195px;height:64px;border:0;z-index:2147483647;background:rgba(255,0,0,.35)';document.body.appendChild(f);badgeWatch();})()"""
LEAD="""(()=>{const bad=[];document.querySelectorAll('.rx').forEach(rx=>{const w=document.createTreeWalker(rx,NodeFilter.SHOW_TEXT);let n,prevTop=null,lineStart=true;const items=[];
while(n=w.nextNode()){for(let i=0;i<n.length;i++){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);const b=r.getBoundingClientRect();if(!b.height)continue;items.push([b.top,n.data[i]])}}
items.sort((a,b)=>a[0]-b[0]);let cur=null,first=null;const lines=[];items.forEach(([t,ch])=>{if(cur===null||t-cur>8){lines.push([]);cur=t}lines[lines.length-1].push(ch)});
lines.forEach(l=>{const s=l.join('').trim();if(s.startsWith('·'))bad.push(s.slice(0,20))});});return bad})()"""
with sync_playwright() as pw:
    b=pw.webkit.launch()
    for label,dev,vp in [('land','iPhone 13',{'width':750,'height':342}),('se','iPhone SE',None),('pixel','Pixel 7',None),('iphone','iPhone 13',None)]:
        d=dict(pw.devices[dev])
        if vp: d['viewport']=vp
        c=b.new_context(**d); pg=c.new_page(); pg.goto(URL); pg.wait_for_timeout(700); pg.evaluate(SETUP)
        if URL.startswith('file'): pg.evaluate(BADGE)
        pg.wait_for_timeout(1500)
        leads={}
        for tab in ['plan','today']:
            pg.evaluate(f"setTab('{tab}');render()"); pg.wait_for_timeout(400)
            leads[tab]=pg.evaluate(LEAD)
            if tab=='plan' and label=='land':
                pg.evaluate("document.querySelector('#tab-plan .ex').scrollIntoView({block:'center'})"); pg.wait_for_timeout(900)
                pg.screenshot(path=OUT+'land-plan.png')
                print('land main padding-right',pg.evaluate("getComputedStyle(document.querySelector('main')).paddingRight"),'insets',pg.evaluate("document.querySelectorAll('.nl-inset').length"), 'ex width', pg.evaluate("Math.round(document.querySelector('#tab-plan .exmain').getBoundingClientRect().width)"))
            pg.evaluate("document.querySelector('#tab-"+tab+" .rx').scrollIntoView({block:'center'})"); pg.wait_for_timeout(900)
            pg.screenshot(path=OUT+f'{label}-{tab}-rx.png')
        print(label,'lines starting with ·',leads, 'overflow', pg.evaluate("document.documentElement.scrollWidth>innerWidth"))
        c.close()
    b.close()
