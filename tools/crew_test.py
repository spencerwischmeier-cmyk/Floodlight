# Pictures of the survivors and the horde up close, and a check that nobody walks through a building: python3 tools/crew_test.py out.jpg [view ...]. GPU=1 on a real GPU, Q=?lite for the phone path.
import subprocess,sys,os
from io import BytesIO
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));out=sys.argv[1];want=sys.argv[2:];port=int(os.environ.get('PORT','8152'));GPU=os.environ.get('GPU')
args=['--no-sandbox','--ignore-gpu-blocklist']+(['--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'] if GPU else ['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
# name: (script, seconds). c is the camera, on(k,n) looks at the n-th building of a kind.
V={'night':("play(0);setTimeout(()=>__game.cmd(4),1500);c.d=60;c.z=120",16),'hq':("play(1);c.x=128;c.z=130;c.d=30",20),'plaza':("play(0);c.d=26;c.x=126;c.z=138",9),'seats':("play(0);on(1);c.d=22;c.yaw=-.6",16),'town2':("play(1);c.x=112;c.z=120;c.d=34",28),'day':("play(0);on(0);c.d=30",6),'fire':("play(0);on(1);c.d=22",22),'nest':("play(0);on(10);c.d=22",2),'dusk':("play(0);setTimeout(()=>__game.cmd(4),3000);c.d=46",8),'gunner':("play(1);on(10);c.d=22;c.yaw=1.2",5),'bay':("play(1);on(5);c.d=24",5),'lamp':("play(1);on(11);c.d=26",5),'town':("play(1);c.x=112;c.z=120;c.d=40",5),
 'horde':("play(1);out(6);c.d=22",7),'horde2':("play(1);out(14);c.d=24;c.yaw+=1.6",6),'press':("play(1);out(3);c.d=22;c.yaw+=3.1",9),'dead':("play(1);out(5);c.d=22",13),'mid':("play(1);out(4);c.d=55",9)}
PRE="""const c=__game.cam,on=(k,n=0)=>setTimeout(()=>{const [m,d]=__game.things;let j=0,b=null;for(let i=0;i<m;i++)if(d[i*8+2]===k){if(!b||j<=n)b=[d[i*8],d[i*8+1]];j++}if(b){c.x=b[0];c.z=b[1]}},400),out=q=>{const a=Math.atan2(c.z-128,c.x-128);let r=0;const [m,d]=__game.things;setTimeout(()=>{const [m,d]=__game.things;for(let i=0;i<m;i++)if(d[i*8+2]>7&&d[i*8+2]<10&&Math.abs(Math.atan2(d[i*8+1]-128,d[i*8]-128)-a)<.12)r=Math.max(r,Math.hypot(d[i*8]-128,d[i*8+1]-128));c.x=128+Math.cos(a)*(r+q);c.z=128+Math.sin(a)*(r+q)},400)};"""
BAD="""()=>{const K=window.KREW;if(!K)return 'no crew';const [m,d]=__game.things,bad=[],n={};for(const a of K.crew){const s=a.state+' '+(a.state==3?'in':a.clip);n[s]=(n[s]||0)+1;if(a.vis<.5||(a.post&&a.post.k===10))continue;for(let i=0;i<m;i++){const k=d[i*8+2],h=k===0?3.7:k===8||k===9||k===11?.95:1.75;if(Math.abs(a.x-d[i*8])<h-.15&&Math.abs(a.z-d[i*8+1])<h-.15&&!(k===1))bad.push([k,a.state,a.then,+(a.x-d[i*8]).toFixed(1),+(a.z-d[i*8+1]).toFixed(1)])}}return JSON.stringify([K.crew.length,n,bad.slice(0,8)])}"""
FILM={'chew':("play(1);setTimeout(()=>{const [m,d]=__game.things;let b=-1,bs=-1;for(let i=0;i<m;i++){if(d[i*8+6]<=0||(d[i*8+2]!==8&&d[i*8+2]!==9))continue;let s=0;for(let j=0;j<m;j++)if(d[j*8+6]>0&&Math.hypot(d[i*8]-d[j*8],d[i*8+1]-d[j*8+1])<6)s++;if(s>bs){bs=s;b=i}}if(b<0)return;const x=d[b*8],z=d[b*8+1],l=Math.hypot(x-128,z-128);c.x=x+(x-128)/l*2;c.z=z+(z-128)/l*2;c.yaw=Math.atan2(x-128,z-128)+.35;c.d=22},7600)",7.9,.3),'close':("play(1);out(6);c.d=22;c.yaw+=2.6",6,.35),'close2':("play(0);c.d=22;c.x=138;c.z=136",12,2),'fall':("play(1);out(4.5);c.d=22",5,.13),'wall':("play(1);out(1.5);c.d=22;c.yaw+=3.14",3,.25),'day2':("play(0);on(0);c.d=26",12,.3)}  # eight close frames in a row
srv=subprocess.Popen(['python3','-m','http.server',str(port),'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);P=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=args);w=b.new_page();w.goto(f'http://localhost:{port}/',wait_until='commit');w.wait_for_timeout(2500);w.close()
    for n,(js,t) in V.items():
        if want and n not in want:continue
        g=b.new_context(viewport={'width':1200,'height':760},service_workers='block').new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:500]));g.on('console',lambda m:m.type in('error',) and print('LOG',m.text[:400]))
        g.route('**/crew.js',lambda r:r.fulfill(body=open(R+'/web/crew.js').read()+';{const k=Crew;Crew=C=>window.KREW=k(C)}',content_type='text/javascript'))
        g.goto(f'http://localhost:{port}/'+os.environ.get('Q',''),wait_until='commit');g.wait_for_function('window.__game',timeout=60000);g.evaluate('(()=>{'+PRE+'__game.'+js+'})()');bad=[]
        for i in range(int(t)):
            g.wait_for_timeout(1000);bad.append(g.evaluate(BAD))
        im=Image.open(BytesIO(g.screenshot())).convert('RGB');ImageDraw.Draw(im).text((600,700),n,fill=(255,255,0));P.append(im.crop((0,40,1200,600)));print(n,bad[-1]);[print('   ',x) for x in bad[:-1] if not x.endswith('[]]')][:3];g.close()
    for n,(js,t,dt) in FILM.items():
        if n not in want:continue
        g=b.new_context(viewport={'width':1200,'height':760},device_scale_factor=2,service_workers='block').new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:500]));g.goto(f'http://localhost:{port}/'+os.environ.get('Q',''),wait_until='commit');g.wait_for_function('window.__game',timeout=60000);g.evaluate('(()=>{'+PRE+'__game.'+js+'})()');g.wait_for_timeout(t*1000)
        # Frames are taken with the page clock stopped in between, so the steps are even.
        F=[];g.evaluate("window.CV=document.querySelector('#view');window.GRAB=(n,dt)=>new Promise(d=>{const o=[];let t0=performance.now(),k=0;const f=()=>{if(performance.now()-t0>=k*dt*1000){const c=document.createElement('canvas');c.width=600;c.height=420;c.getContext('2d').drawImage(CV,CV.width/2-300,CV.height/2-230,600,420,0,0,600,420);o.push(c.toDataURL('image/jpeg',.9));k++}k<n?requestAnimationFrame(f):d(o)};requestAnimationFrame(f)})")
        import base64
        for u in g.evaluate(f'GRAB(8,{dt})'):F.append(Image.open(BytesIO(base64.b64decode(u.split(',')[1]))))
        for r in(0,4):
            q=Image.new('RGB',(1200,560));[q.paste(f.crop((0,70,600,350)),(600*(i%2),280*(i//2))) for i,f in enumerate(F[r:r+4])];P.append(q)
        g.close()
    if 'meet' in want: # one close picture of each thing the crew does
        import base64;q=Image.new('RGB',(1200,560));k=0
        for mode,clips in((0,('walk','carry','sit','work')),(1,('man','aim','run','carry'))):
            g=b.new_context(viewport={'width':1200,'height':760},device_scale_factor=2,service_workers='block').new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:500]));g.route('**/crew.js',lambda r:r.fulfill(body=open(R+'/web/crew.js').read()+';{const k=Crew;Crew=C=>window.KREW=k(C)}',content_type='text/javascript'));g.goto(f'http://localhost:{port}/'+os.environ.get('Q',''),wait_until='commit');g.wait_for_function('window.__game',timeout=60000);g.evaluate(f'__game.play({mode});0');g.wait_for_timeout(9000 if mode==0 else 26000)
            if mode==0:g.evaluate("(()=>{const [m,d]=__game.things;KREW.hurtTest=1})()")
            for cl in clips:
                u=g.evaluate("(cl)=>new Promise(d=>{const V=document.querySelector('#view'),a=KREW.crew.find(a=>a.clip===cl&&a.vis>.9)||KREW.crew.find(a=>a.vis>.9),c=__game.cam;let n=0;const f=()=>{c.x=a.x;c.z=a.z-.6;c.d=22;c.yaw=(a.yaw||0)+.6;if(++n<6)return requestAnimationFrame(f);const k=document.createElement('canvas');k.width=300;k.height=280;k.getContext('2d').drawImage(V,V.width/2-150,V.height/2-190,300,280,0,0,300,280);d(k.toDataURL('image/jpeg',.92))};requestAnimationFrame(f)})",cl);q.paste(Image.open(BytesIO(base64.b64decode(u.split(',')[1]))),((k%4)*300,(k//4)*280));k+=1
            g.close()
        P.append(q)
finally: srv.terminate()
W=Image.new('RGB',(2400,560*((len(P)+1)//2)));[W.paste(q,(1200*(i%2),560*(i//2))) for i,q in enumerate(P)];W.save(out,quality=86)
