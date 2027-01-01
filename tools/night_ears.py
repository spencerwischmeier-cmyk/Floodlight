# Runs whole nights in the real page and lists which of the events 50 to 58 came and what the sound did: PORT=8376 python3 tools/night_ears.py
import subprocess,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));port=os.environ.get('PORT','8376');srv=subprocess.Popen(['python3','-m','http.server',port,'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
GPU=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu','--autoplay-policy=no-user-gesture-required']
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=GPU);g=b.new_context(viewport={'width':844,'height':390},service_workers='block').new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:300]));g.on('console',lambda m:m.type=='error' and er.append(m.text[:200]))
    g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=60000);g.evaluate('Sound.start()');g.wait_for_function('Sound.state.off.sfx3!=null',timeout=60000)
    for m,day,sky in ((0,3,1),(1,4,2),(0,6,1),(1,7,6)):
        g.evaluate("([m,day,sky])=>{game.map=m;play(0);const d=[...pack(10)[1].slice(0,pack(10)[0])];d[1]=day;d[2]=9000;d[63]=sky;play(0,d);window.__ev={};MORE.event.push(t=>{if(t>49&&t<59)__ev[t]=(__ev[t]||0)+1});cmd(4);speed=3}",[m,day,sky]);r=[]
        for _ in range(9): g.wait_for_timeout(2000);r.append(g.evaluate("(()=>{for(let i=0;i<8&&!ended&&S[9];i++){X.fl_step(H,20);stats();events()}const q=Sound.state;return [S[137],+S[138].toFixed(1),q.dark?1:0,q.plane?1:0,q.live]})()"))
        print('map',m,'day',day,g.evaluate('JSON.stringify(__ev)'),r,er[:3],flush=True);g.evaluate("MORE.event.pop()")
    b.close()
finally: srv.terminate()
