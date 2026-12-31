# Contact sheet of weather, light and effects: python3 tools/sky.py out.jpg scene ... (real GPU; PORT and Q as in look.py). A scene is name[:weather][@seconds], see V.
import subprocess,sys,os
from io import BytesIO
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));port=int(os.environ.get('PORT','8153'));srv=subprocess.Popen(['python3','-m','http.server',str(port),'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);P=[]
SZ=tuple(int(v) for v in os.environ.get('SIZE','1200x800').split('x'));OUT=tuple(int(v) for v in os.environ.get('CELL','900x600').split('x'));COLS=int(os.environ.get('COLS','2'))
FIRE="const [n,d]=g.things;let b=null,m=1e9;for(let i=0;i<n;i++){const o=i*8,q=Math.hypot(d[o]-c.x,d[o+1]-c.z);if(d[o+2]===%d&&q<m){m=q;b=[d[o],d[o+1]]}};"
# name: (script, seconds before the picture)
V={'siege':("g.play(1);c.d=70",7),'edge':("g.play(1);c.x=128;c.z=40;c.d=90",6),'full':("g.play(1);c.x=128;c.z=128;c.d=175",8),'low':("g.play(1);c.d=24",8),'town':("g.play(1);c.x=128;c.z=128;c.d=46",5),
 'day':("g.play(0);c.d=60",3),'daywide':("g.play(0);c.d=150",3),'dusk':("g.play(0);c.d=70;g.step(2500);setTimeout(()=>g.cmd(4),500)",4.2),'evening':("g.play(0);c.d=70;g.step(2350)",2),'noon':("g.play(0);c.d=110;g.step(1000)",2),'evewide':("g.play(0);c.d=120;g.step(2500)",1.5),'ruin':("g.play(0);c.d=60;g.cmd(4);let k=0;const f=()=>{g.step(120);const [n,d]=g.things;for(let i=0;i<n;i++){const o=i*8;if(d[o+4]<.45&&(d[o+2]<8||d[o+2]>9)&&d[o+2]!==11){c.x=d[o];c.z=d[o+1];c.d=40;return}}if(++k<60)setTimeout(f,60)};setTimeout(f,900)",9),'homes':("g.play(0);document.querySelector('[data-t=\"0\"]').click()",2),'works':("g.play(0);document.querySelector('[data-t=\"1\"]').click()",2),'power':("g.play(0);document.querySelector('[data-t=\"2\"]').click()",2),'walls':("g.play(0);document.querySelector('[data-t=\"3\"]').click()",2),
 'alert':("g.play(0);c.d=80;g.cmd(4);let k=0;const f=()=>{g.step(60);if(!g.S[9])g.cmd(4);if(g.S[20]<.5||++k>300)return;setTimeout(f,30)};setTimeout(f,500)",14),'pause':("g.play(1);c.d=70;setTimeout(()=>document.querySelector('#bMenu').click(),2500)",3),'lab':("g.play(1);c.d=70;setTimeout(()=>document.querySelector('#bLab').click(),2500)",3),'dawn':("g.play(0);c.d=80;g.cmd(4);let k=0;const f=()=>{for(let i=0;i<10;i++){g.step(20);if(!g.S[9]&&g.S[8]>1)return}if(++k<200)setTimeout(f,30)};setTimeout(f,900)",9),'lost':("g.play(0);c.d=60;let k=0;const f=()=>{g.step(120);if(!g.S[9])g.cmd(4);if(!document.querySelector('#pause').hidden||++k>400)return;setTimeout(f,20)};f()",14),'hellfar':("g.play(1);c.d=165;setTimeout(()=>g.cmd(2,3,c.x+(c.x-128)*.2,c.z+(c.z-128)*.2),1500)",6),'dayfort':("g.play(1);c.d=80;c.x=128;c.z=100",3),
 'title':("0",4),'ui':("g.play(1);c.d=70",4),'build':("g.play(0);g.choose(10);c.d=60",2),
 'mortar':("g.play(1);c.d=60;setTimeout(()=>g.cmd(2,0,c.x+(c.x-128)*.3,c.z+(c.z-128)*.3),3000)",4.75),
 'air':("g.play(1);c.d=90;setTimeout(()=>g.cmd(2,2,c.x+(c.x-128)*.3,c.z+(c.z-128)*.3,-(c.z-128),c.x-128),3000)",6.4),
 'cluster':("g.play(1);c.d=80;setTimeout(()=>g.cmd(2,1,c.x+(c.x-128)*.3,c.z+(c.z-128)*.3),3000)",5.2),
 'hell':("g.play(1);c.d=105;setTimeout(()=>g.cmd(2,3,c.x+(c.x-128)*.45,c.z+(c.z-128)*.45),3000)",8)}
for i in range(1,8): V['siege%d'%i]=("g.play(1);c.d=80;let k=0;const f=()=>{g.step(120);if(g.S[17]<%d)setTimeout(f,10)};f()"%(i*80-20 if i<7 else 72),12)  # siege weather over time; 7 is in the middle of a change
# A bolt that hits the ground: the camera jumps to it and the picture is frozen while it burns.
V['bolt']=("g.play(1);const q=window.requestAnimationFrame;let n=0;window.requestAnimationFrame=h=>q(t=>{const w=Weather.now;if(w.strike||n){n++;c.x=w.at[0];c.z=w.at[1];c.d=95;c.yaw=Math.atan2(c.x-128,c.z-128)+Math.PI;if(n>4)return}h(t)})",45)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'])
    w=b.new_page();w.goto(f'http://localhost:{port}/',wait_until='commit');w.wait_for_timeout(2500);w.close()
    for s in sys.argv[2:]:
        s2,_,at=s.partition('@');n,_,sky=s2.partition(':');js,t=V[n];t=float(at or t);g=b.new_context(viewport={'width':SZ[0],'height':SZ[1]},device_scale_factor=float(os.environ.get('DPR','1')),service_workers='block').new_page();g.on('pageerror',lambda e:print('PE',str(e)[:600]));g.on('console',lambda m:m.type in('error','warning') and print(m.text[:900]))
        g.goto(f'http://localhost:{port}/'+os.environ.get('Q',''),wait_until='commit');g.wait_for_function('window.__game',timeout=60000)
        if sky: g.evaluate(f"__game.weather('{sky}')")
        g.evaluate("(()=>{const g=__game,c=g.cam;"+js+"})()");
        if 'FLASH' in os.environ: g.wait_for_function('Weather.now.flash>.35',timeout=40000,polling=8);t=.01
        g.wait_for_timeout(t*1000);im=Image.open(BytesIO(g.screenshot())).convert('RGB').resize(OUT);ImageDraw.Draw(im).text((OUT[0]//2,OUT[1]-14),s,fill=(255,255,0));P.append(im);g.close()
finally: srv.terminate()
W=Image.new('RGB',(OUT[0]*COLS,OUT[1]*((len(P)+COLS-1)//COLS)));[W.paste(q,(OUT[0]*(i%COLS),OUT[1]*(i//COLS))) for i,q in enumerate(P)];W.save(sys.argv[1],quality=85);print(len(P))
