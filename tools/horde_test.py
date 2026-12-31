# Pictures and timings of the horde alone: python3 tools/horde_test.py outdir [line|lod|heavy ...]. GPU=1 on a real GPU.
import subprocess,sys,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));out=sys.argv[1];os.makedirs(out,exist_ok=True);want=sys.argv[2:];port=int(os.environ.get('PORT','8152'))
args=['--no-sandbox','--ignore-gpu-blocklist','--disable-gpu-vsync','--disable-frame-rate-limit']+(['--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'] if os.environ.get('GPU') else ['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
WRAP=r"""
;{const real=Horde;Horde=C=>{const h=real(C),g=C.gl,cs=C.corpseTest;return{draw(F){const t=window.T;if(!t)return h.draw(F);C.view.cam=t.cam(C.view.cam);if(t.time!=null)F={...F,time:t.time};F={...F,day:t.day||0,nZ:t.z.length/6,horde:t.z,nC:t.c.length/6,corpses:t.c};const a=performance.now();const n=t.reps||1;for(let i=0;i<n;i++)h.draw(F);t.cpu=(t.cpu||0)*.9+.1*(performance.now()-a)/n;if(t.fin){const p=new Uint8Array(4);const q=performance.now();g.finish();t.gpu=(t.gpu||0)*.9+.1*(performance.now()-a)/n}t.stats=h.stats},shade(F){const t=window.T;h.shade(t?{...F,nZ:t.z.length/6,nC:t.c.length/6}:F)},stats:h.stats}}}
"""
# Rows of each look: kind across, state down.
LINE="""(o)=>{const z=[],c=[];const B=[128,206],W=[0,1,2,3,4,5,6,7,8],a=o.yaw*Math.PI/180,put=(x,dz,k,s)=>z.push(x,B[1]+dz,Math.sin(a),Math.cos(a),s,k);
 W.forEach(j=>put(B[0]+(j-6.5)*1.7,0,o.k||0,(j+.5)/13/57.3+(j*3+2+(o.n||0))/57.3));[0,1,3,4].forEach((j,i)=>put(B[0]+(i+2.5)*1.7,0,1+(o.k||0),(j+.5)/5/57.3+(j*5+3)/57.3));put(B[0]+11.8,0,2+(o.k||0),.31);put(B[0]+14.8,0,3+(o.k||0),.6);
 [0,0,0,0,0,1,0,0,1,3,0,2].forEach((k,i)=>c.push(B[0]+(i-5)*2.3,0,B[1]+4.4,i*1.7+.4+(o.n||0),i%2?Math.PI/2:Math.PI*1.5,k));
 window.T={z:new Float32Array(z),c:new Float32Array(c),time:o.time,day:o.day||0,cam:m=>m}; __game.cam.x=B[0]+(o.x||0);__game.cam.z=B[1]+1.5;__game.cam.d=o.d;__game.cam.yaw=0}"""
HEAVY="""(n)=>{const z=new Float32Array(n*6);for(let i=0;i<n;i++){const a=Math.random()*6.283;z.set([128+(Math.random()-.5)*110,128+(Math.random()-.5)*110,Math.sin(a),Math.cos(a),Math.random(),Math.random()<.8?0:1+Math.floor(Math.random()*3)],i*6)}window.T={z,c:new Float32Array(0),cam:m=>m,fin:1};__game.cam.x=128;__game.cam.z=128;__game.cam.d=100}"""
# Eight bodies die where they stand: the first five shot, the rest thrown by a blast. phase 0 alive, then seconds since death.
DIE="""(o)=>{const B=[128,206],z=[],c=[],q=o.t;for(let i=0;i<9;i++){const x=B[0]+(i-4)*2.4,s=(i+.5)/13/57.3+(i*5+3)/57.3,a=.5+i*.1,yaw=a+Math.PI+(i%3-1)*.3+(i==4?Math.PI:0),k=i==5?2:0,t=q,vy=i>5?9:2.6,T=2*vy/22;if(q<=0)z.push(x,B[1],Math.sin(a),Math.cos(a),s,k);else{const fly=t<T,r=t*(i>5?7:4),v=i>5?5:1.6,f=Math.min(t,T);c.push(x+Math.sin(yaw)*v*f,fly?.1+vy*t-11*t*t:0,B[1]+Math.cos(yaw)*v*f,yaw,fly?r:(Math.floor(T*(i>5?7:4)/Math.PI)+.5)*Math.PI,k)}}
 window.T={z:new Float32Array(z),c:new Float32Array(c),time:o.time,day:o.day||0,cam:m=>m};__game.cam.x=B[0];__game.cam.z=B[1]+1;__game.cam.d=22;__game.cam.yaw=0}"""
srv=subprocess.Popen(['python3','-m','http.server',str(port),'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=args);w=b.new_page();w.goto(f'http://localhost:{port}/');w.wait_for_timeout(2500);w.close();c=b.new_context(viewport={'width':1440,'height':640},service_workers='block');g=c.new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:600]));L=[];g.on('console',lambda m:m.type in('error','warning') and 'ReadPixels' not in m.text and m.text not in L and (L.append(m.text),print(m.text[:600])))
    g.route('**/horde.js',lambda r:r.fulfill(body=open(R+'/web/horde.js').read()+WRAP,content_type='text/javascript'))
    g.route('**/render.js',lambda r:r.fulfill(body=open(R+'/web/render.js').read().replace('fx.ground(F);','fx.ground(F); horde.shade(F);') if 'horde.shade' not in open(R+'/web/render.js').read() else open(R+'/web/render.js').read(),content_type='text/javascript'))
    g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=90000);g.evaluate('__game.play(1)');g.wait_for_timeout(1500)
    g.add_style_tag(content='body>*:not(canvas){visibility:hidden!important}')
    def shot(n,o,w=350):g.evaluate(LINE,o);g.wait_for_timeout(w);g.screenshot(path=f'{out}/{n}.png')
    if not want or 'line' in want:
        shot('front',dict(d=20,yaw=0,time=1.0));shot('side',dict(d=20,yaw=90,time=1.0));shot('back',dict(d=20,yaw=180,time=1.0,day=1))
    if 'crawl' in want:
        # Seeds whose body crawls, side on, half a second apart; then the same row clawing.
        S=[x/4001 for x in range(4001) if (int((x/4001*57.3)%1*13)in(1,10,7)) and (x/4001*101.3)%1>.9][:200:20]
        for k,(t,st) in enumerate(((1.0,0),(1.12,0),(1.24,0),(1.36,0),(1.36,4))):
            g.evaluate("([S,t,st])=>{const z=[];S.forEach((s,i)=>z.push(128+(i-4.5)*2,206,1,.15,s,st));window.T={z:new Float32Array(z),c:new Float32Array(0),time:t,day:1,cam:m=>m};__game.cam.x=128;__game.cam.z=206;__game.cam.d=22;__game.cam.yaw=0}",[S,t,st]);g.wait_for_timeout(300);g.screenshot(path=f'{out}/crawl{k}.png')
    if 'wall' in want:shot('wall',dict(d=22,yaw=150,time=1.4,k=4))
    if 'die' in want:
        # Steps at true speed inside the page, keeping a picture of each.
        import base64;from io import BytesIO;from PIL import Image
        g.evaluate("window.DIE="+DIE+";0");R0=g.evaluate("()=>new Promise(done=>{const V=document.querySelector('#view'),o=[],want=[-.05,.03,.12,.25,.4,.55,.75,1,1.4];let t0=performance.now()+400;const f=()=>{const t=(performance.now()-t0)/1000;DIE({t,time:5+t,day:1});if(o.length<want.length&&t>=want[o.length]){const c=document.createElement('canvas');c.width=1300;c.height=190;c.getContext('2d').drawImage(V,V.width/2-650,V.height/2-150,1300,190,0,0,1300,190);o.push(c.toDataURL('image/jpeg',.9))}o.length<want.length?requestAnimationFrame(f):done(o)};requestAnimationFrame(f)})")
        W=Image.new('RGB',(1300,190*len(R0)));[W.paste(Image.open(BytesIO(base64.b64decode(u.split(',')[1]))),(0,190*i)) for i,u in enumerate(R0)];W.save(out+'/die.png')
    if 'near' in want:
        for i,y in enumerate((0,75)):shot(f'near{i}',dict(d=11,yaw=y,time=1.3,day=i))
    if 'seq' in want:
        for i in range(6):shot(f'seq{i}',dict(d=20,yaw=70,time=1+i*.12))
    if 'far' in want:shot('far',dict(d=64,yaw=20,time=1.0))
    if 'heavy' in want:
        for n in(10000,26000,40000):
            g.evaluate(HEAVY,n);g.wait_for_timeout(4000);fps=g.evaluate('new Promise(r=>{let n=0,a=performance.now();const f=()=>{n++;const t=performance.now()-a;t>2000?r(n/t*1000):requestAnimationFrame(f)};f()})')
            print(n,'fps %.0f'%fps,g.evaluate('[T.cpu,T.gpu,T.stats]'));g.screenshot(path=f'{out}/heavy{n}.png')
    b.close()
finally:srv.terminate()
