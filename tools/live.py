# Plays a boss night with the real rules and takes pictures: live.py out day seconds...
import subprocess,sys,os,re
from playwright.sync_api import sync_playwright
W=os.environ.get('W','/opt/w/bodies');src=open(W+'/tools/shots.py').read();ns={};exec('\n'.join(l for l in src.split('\n') if re.match(r'^(POST|BOSS)=',l)),ns)
out=sys.argv[1];os.makedirs(out,exist_ok=True);port=8162;srv=subprocess.Popen(['python3','-m','http.server',str(port),'-d',W+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'])
    g=b.new_context(viewport={'width':1280,'height':720},service_workers='block').new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:600]));g.on('console',lambda m:m.type=='error' and 'offline' not in m.text and print(m.text[:500]))
    g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=90000)
    for sp in sys.argv[2:]:
        day,half,dist,yaw,*ts=sp.split(',');g.evaluate(ns['POST']+ns['BOSS']+f"boss({day},{half},1);__game.cam.d={dist};__game.cam.yaw={yaw}")
        for t in ts:
            g.evaluate("()=>{bossGo()}");g.wait_for_timeout(int(float(t)*1000));g.evaluate("()=>{bossGo()}");g.wait_for_timeout(60);n=f"{out}/d{day}h{half}t{t}.png";g.screenshot(path=n);print(n,g.evaluate("[S[79],S[80],S[8],S[11]].map(q=>+q.toFixed(2))"),flush=True)
    b.close()
finally:srv.terminate()
