import sys, time, json, threading, http.server, functools, os
from playwright.sync_api import sync_playwright
W,H,theme,tag,demo=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3],sys.argv[4],sys.argv[5]
tabs=sys.argv[6].split(',') if len(sys.argv)>6 else ['map','soch','saboot','deep','jawab','yaaddasht','naap','itihaas','lab']
site='/home/claude/harness/v21/site'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=site)); port=srv.server_address[1]
threading.Thread(target=srv.serve_forever,daemon=True).start()
errs=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    p=b.new_page(viewport={'width':W,'height':H},color_scheme=theme); p.on('console',lambda m: m.type=='error' and 'fonts.g' not in (m.location.get('url') or '') and errs.append(m.text[:300])); p.on('pageerror',lambda e: errs.append('UNCAUGHT '+str(e.stack or e)[:500]))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(700); p.screenshot(path=f'/tmp/diag/v21/{tag}_problem.png',full_page=True)
    if demo!='none':
        p.click(f'button[data-a=demo][data-id={demo}]'); p.wait_for_selector('button[data-a=think]'); p.wait_for_timeout(300)
        if 'map' in tabs: p.screenshot(path=f'/tmp/diag/v21/{tag}_map.png',full_page=True)
        p.click('button[data-a=think] >> nth=0'); p.wait_for_timeout(2500); p.screenshot(path=f'/tmp/diag/v21/{tag}_live.png',full_page=True)
        p.click('#nav a[href="#deep"]'); p.wait_for_timeout(900); p.screenshot(path=f'/tmp/diag/v21/{tag}_livedeep.png',full_page=True)
        if p.locator('button[data-a=quick]').count(): p.click('button[data-a=quick]')
        t=time.time()
        while time.time()-t<30 and p.locator('#state button[data-a=stop]').count(): p.wait_for_timeout(200)
        print('run ended after',round(time.time()-t,1),'s; state:',p.inner_text('#state') if p.is_visible('#state') else '-')
    for t in tabs:
        if t in ('map','problem') : continue
        p.click(f'#nav a[href="#{t}"]'); p.wait_for_timeout(350); p.screenshot(path=f'/tmp/diag/v21/{tag}_{t}.png',full_page=True)
        o=p.evaluate("()=>({over:document.documentElement.scrollWidth-innerWidth,h:document.documentElement.scrollHeight,small:[...document.querySelectorAll('#main *')].filter(e=>e.children.length===0&&e.textContent.trim()&&e.offsetParent&&parseFloat(getComputedStyle(e).fontSize)<12.9).length,undef:(document.getElementById('main').innerText.match(/undefined|NaN|\\[object|null/g)||[]).length})")
        print(t,o)
    b.close()
print('ERRORS',len(errs)); [print('  ',e) for e in errs[:12]]
