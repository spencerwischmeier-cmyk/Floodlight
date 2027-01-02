# Mouse and controller behind a gun on a wide screen: where the sight goes against where the hand points, and whether the pull helps or fights. python3 tools/man_wide.py (real GPU)
import subprocess,time,os
from playwright.sync_api import sync_playwright
W=os.environ.get('W',os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/web');PORT=os.environ.get('PORT','8529');src=open(W+'/../tools/pics.py').read();ns={};exec(src[src.index('POST='):src.index('def arms(')],ns)
srv=subprocess.Popen(['python3','-m','http.server',PORT,'-d',W],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.7)
SET="()=>{ended=false;"+ns['night'](6,30,ns['AT'],50).replace('d[3]=400','d[3]=9000')+"}"
TAKE="k=>{const[n,d]=bd;let b=-1,w=1e9;for(let i=0;i<n;i++)if(d[i*8+2]===k){const l=Math.hypot(d[i*8]-cam.x,d[i*8+1]-cam.z);if(l<w){w=l;b=i}}return b<0?'none':Man.enter(d[b*8+7])}"
ST="()=>{const p=R.project(Man.x,1,Man.z);return{id:Man.id,x:(p[0]*.5+.5)*vw,y:(.5-p[1]*.5)*vh,yaw:Man.yaw,len:Man.len,px:S[173],pz:S[174],off:S[173]?Math.hypot(S[173]-Man.x,S[174]-Man.z):-1,fire:Man.fire,mode:mn.mode,kills:S[175]}}"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'])
    for k in (10,13,15):
        c=b.new_context(viewport={'width':1280,'height':720},service_workers='block');g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:300]));g.add_init_script("window.__pad=null;navigator.getGamepads=()=>[window.__pad]")
        g.goto(f'http://localhost:{PORT}/',wait_until='commit');g.wait_for_function('window.__game',timeout=30000);E=g.evaluate;E(SET);g.wait_for_timeout(900);E('()=>{if(typeof pace==="function")R.detail=1}');ok=E(TAKE,k);g.wait_for_timeout(1300);out=[]
        for x,y in ((640,300),(760,330),(520,280),(900,360),(640,420)):
            g.mouse.move(x-30,y);g.mouse.move(x,y,steps=6);g.wait_for_timeout(450);s=E(ST);out.append((round(s['x']-x),round(s['y']-y),round(s['len'])))
        g.mouse.down();g.wait_for_timeout(400);f1=E(ST)['fire'];g.mouse.up();g.wait_for_timeout(120);f0=E(ST)['fire'];print(k,ok,'mouse: sight minus pointer in px, and metres out',out,'fires while held',f1,'stops',not f0,er[:2],flush=True)
        # Controller: a full and a gentle push, then a quiet stick, then a slow push away from the crowd.
        P=lambda rx=0,ry=0,r2=0:E("([x,y,r])=>{const b=Array.from({length:18},()=>({pressed:false,value:0}));b[7]={pressed:r>0,value:r};window.__pad={connected:true,buttons:b,axes:[0,0,x,y],id:'t'}}",[rx,ry,r2])
        if E(ST)['id']<0:print('  gun gone');continue
        P(.9);g.wait_for_timeout(60);P();g.wait_for_timeout(500);a=E(ST);P(1);g.wait_for_timeout(300);d=E(ST);P();g.wait_for_timeout(300);e=E(ST);P(.35);g.wait_for_timeout(600);q=E(ST);P(0,0,1);g.wait_for_timeout(200);m=E(ST);tr=[]
        for _ in range(6):g.wait_for_timeout(400);tr.append(round(E(ST)['off'],1))
        s0=E(ST);P(.3,0,1);g.wait_for_timeout(1500);s1=E(ST);P(0,0,0);g.wait_for_timeout(200);import math;deg=lambda u,v:round(math.degrees(math.atan2(math.sin(v['yaw']-u['yaw']),math.cos(v['yaw']-u['yaw']))),1)
        print('   controller: full push 0.3 s',deg(a,d),'deg, runs on',deg(d,e),'deg; gentle push 0.6 s',deg(e,q),'deg; quiet stick, metres from the crowd',tr,'; slow push off the crowd 1.5 s',deg(s0,s1),'deg; R2 fires',s1['fire'],'kills',s1['kills'],er[:2],flush=True);c.close()
finally:srv.terminate()
