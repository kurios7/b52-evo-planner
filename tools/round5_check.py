from playwright.sync_api import sync_playwright
exec(open('/workspace/b52-planner/tools/round3_shots.py').read().split('with sync_playwright')[0].split('URL=')[0])
SETUP=re=__import__('re').search(r'SETUP=""".*?"""',open('/workspace/b52-planner/tools/round3_shots.py').read(),__import__('re').S).group(0); exec(SETUP)
BADGE="""(()=>{if(document.getElementById('nl-badge-frame'))return;const f=document.createElement('iframe');f.id='nl-badge-frame';f.style.cssText='position:fixed;right:0;bottom:0;width:195px;height:64px;border:0;z-index:2147483647;background:rgba(255,0,0,.35)';document.body.appendChild(f);badgeWatch();})()"""
COUNT="""(()=>{window.__mut=0;window.__mo&&window.__mo.disconnect();window.__mo=new MutationObserver(ms=>{window.__mut+=ms.length});window.__mo.observe(document.querySelector('main'),{attributes:true,subtree:true,attributeFilter:['class','style']});})()"""
with sync_playwright() as pw:
    b=pw.webkit.launch()
    for label,vp in [('land',{'width':750,'height':342})]:
        c=b.new_context(**{**pw.devices['iPhone 13'],'viewport':vp}); pg=c.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto('file:///workspace/b52-planner/B52-EVO-Workout-Planner.html'); pg.wait_for_timeout(700); pg.evaluate(SETUP); pg.evaluate(BADGE); pg.wait_for_timeout(1500)
        for tab in ['today','plan','more']:
            pg.evaluate(f"setTab('{tab}');render()"); pg.wait_for_timeout(1500)
            pg.evaluate(COUNT); pg.wait_for_timeout(5000)
            print(label,tab,'class/style mutations in 5 s idle:',pg.evaluate("window.__mut"),'| inset blocks:',pg.evaluate("[...document.querySelectorAll('.nl-inset')].map(e=>e.className.replace(' nl-inset','')).join(', ')"))
            H=pg.evaluate("document.documentElement.scrollHeight")
            for fr in [0.3,0.6,1]:
                pg.evaluate(f"window.scrollTo(0,{H}*{fr})"); pg.wait_for_timeout(900)
            pg.evaluate(COUNT); pg.wait_for_timeout(5000)
            print(label,tab,'after scrolling, idle 5 s:',pg.evaluate("window.__mut"))
            if tab=='plan':
                pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(500)
                pg.evaluate("document.querySelector('#tab-plan .ex').scrollIntoView({block:'center'})"); pg.wait_for_timeout(900)
                pg.screenshot(path='/workspace/b52-planner/screenshots/round3/r5-land-plan.png')
        print('errors',errs)
        b.close()
