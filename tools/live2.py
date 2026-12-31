# Finds special ones in a real night and films each for a moment: live2.py out day half
import sys,os,re,subprocess,base64
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright
W='/opt/w/bodies';src=open(W+'/tools/shots.py').read();ns={};exec('\n'.join(l for l in src.split('\n') if re.match(r'^(POST|BOSS)=',l)),ns)
out,day,half=sys.argv[1:4];os.makedirs(out,exist_ok=True);port=8162;srv=subprocess.Popen(['python3','-m','http.server',str(port),'-d',W+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
FIND="([k,bit,d])=>{const v=mem(view,17);const old=[...v];for(let i=0;i<4;i++)v.set([0,0,0,1],i*4);const [n,h]=pack(0);let best=-1,bd=1e9;for(let i=0;i<n;i++){const l=h[i*6+5];if((l&15)!==k||(bit&&!(l&bit)))continue;if(bit===256){const p=l>>11;if(p>12)continue}const r=Math.hypot(h[i*6]-128,h[i*6+1]-128);if(r<bd){bd=r;best=i}}const o=best<0?null:[h[best*6],h[best*6+1],bd];v.set(old);if(o){cam.x=o[0];cam.z=o[1];cam.d=d;cam.vx=cam.vz=0;cam.yaw=Math.atan2(o[0]-128,o[1]-128)+.7}return o}"
SNAP="([n,ms])=>new Promise(done=>{const V=document.querySelector('#view'),o=[];let t0=performance.now();const f=()=>{if(performance.now()-t0>=o.length*ms){const c=document.createElement('canvas');c.width=480;c.height=400;c.getContext('2d').drawImage(V,V.width/2-V.height*.48,V.height*.1,V.height*.96,V.height*.8,0,0,480,400);o.push(c.toDataURL('image/jpeg',.9))}o.length<n?requestAnimationFrame(f):done(o)};requestAnimationFrame(f)})"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'])
    g=b.new_context(viewport={'width':1280,'height':720},service_workers='block').new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:600]));g.on('console',lambda m:m.type=='error' and 'offline' not in m.text and print(m.text[:500]))
    g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=90000);g.evaluate('()=>{'+ns['POST']+ns['BOSS']+f"boss({day},{half},0);X.fl_give&&0}}");g.wait_for_timeout(3000)
    rows=[]
    for name,k,bit,d in(('climb',5,256,20),('spit',4,1024,17),('scream',6,1024,17),('armour',7,0,17)):
        at=None
        for i in range(60):
            at=g.evaluate(FIND,[k,bit,d])
            if at:break
            g.wait_for_timeout(120)
        print(name,at,flush=True)
        if at:rows.append(g.evaluate(SNAP,[6,260]))
    if int(day)%5==0:
        g.evaluate("()=>{bossGo();cam.d=30;cam.yaw=.6}");g.wait_for_timeout(300);rows.append(g.evaluate(SNAP,[6,500]));g.evaluate("()=>{cam.d=30;tell('event',19,S[81],S[82],S[79]);R.event(19,S[81],S[82],S[79])}");rows.append(g.evaluate(SNAP,[6,500]))
    W0=Image.new('RGB',(480*6,400*len(rows)))
    for j,r in enumerate(rows):
        for i,u in enumerate(r):W0.paste(Image.open(BytesIO(base64.b64decode(u.split(',')[1]))),(480*i,400*j))
    W0.save(out+'/live2.png');b.close()
finally:srv.terminate()
