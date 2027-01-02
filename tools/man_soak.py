# Takes and leaves guns with real taps at triple speed for half a minute, upright and sideways, and reports anything odd: python3 tools/man_soak.py (real GPU)
import subprocess,sys,time,os,json,random
from playwright.sync_api import sync_playwright
W=os.environ.get('W',os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/web');PORT=os.environ.get('PORT','8527');src=open(W+'/../tools/pics.py').read();ns={};exec(src[src.index('POST='):src.index('def arms(')],ns)
srv=subprocess.Popen(['python3','-m','http.server',PORT,'-d',W],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.7);random.seed(4)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'])
    for w,h in ((393,760),(844,390)):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True,service_workers='block');g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:300]));g.on('console',lambda m:m.type=='error' and er.append(m.text[:200]))
        g.goto(f'http://localhost:{PORT}/?lite',wait_until='commit');g.wait_for_function('window.__game',timeout=30000);E=g.evaluate;cd=c.new_cdp_session(g)
        T=lambda t,*q:cd.send('Input.dispatchTouchEvent',{'type':'touch'+t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(q)]})
        again=lambda:(E('()=>{ended=false;'+ns['night'](6,24,ns['AT'],50).replace('d[3]=400','d[3]=9000')+';setSpeed(3)}'),g.wait_for_timeout(900));again();t0=time.time();n=0;odd=[];kills=0;nights=1
        while time.time()-t0<30:
            at=E("()=>{if(!S[9]||ended)return null;cine=null;const l=[];const[n,d]=bd;for(let i=0;i<n;i++)if(canMan(d[i*8+2])){const q=R.project(d[i*8],1,d[i*8+1]),x=(q[0]*.5+.5)*vw,y=(.5-q[1]*.5)*vh;if(q[2]>0&&x>60&&x<vw-60&&y>130&&y<vh*.55)l.push([x,y,d[i*8+2]])}return l[Math.random()*l.length|0]||0}")
            if at is None:again();nights+=1;continue
            if not at:E('()=>{const a=Math.random()*6.28;cam.x=128+Math.cos(a)*22;cam.z=128+Math.sin(a)*22}');g.wait_for_timeout(120);continue
            T('Start',at[:2]);g.wait_for_timeout(40);T('End');g.wait_for_timeout(260);bb=E("()=>{const b=$('#manBtn'),r=b.getBoundingClientRect();if(b.hidden)return null;const e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return[r.x+r.width/2,r.y+r.height/2,b.contains(e),b.className]}")
            if not bb:continue
            if not bb[2]:odd.append('button covered')
            T('Start',bb[:2]);g.wait_for_timeout(40);T('End');g.wait_for_timeout(900);m=E('[Man.id,Man.go]')
            if m[0]<0:
                if E('S[170]')<2 and 'off' not in bb[3]:odd.append(('not taken',E("[S[170],S[9],Man.go,S[20],picked&&picked.k,document.querySelectorAll('.sheet:not([hidden])').length,$('#manBtn').hidden,$('#toast').textContent]"))) # 2 and 3: the gun or the night was gone first
                continue
            n+=1;E('()=>{mn.tap=99}');x,y=w*.4,h*.55;T('Start',(x,y))
            for _ in range(30):x=min(w-5,max(5,x+random.uniform(-25,25)));y=min(h-5,max(5,y+random.uniform(-9,9)));T('Move',(x,y));g.wait_for_timeout(30)
            s=E("()=>({id:Man.id,fire:Man.fire,k:S[175],far:Math.hypot(S[171]-Man.x,S[172]-Man.z),yaw:Math.abs(turnTo(S[164]-Man.yaw)),box:!$('#mg').hidden,nan:![Man.x,Man.z,Man.yaw,cam.x,cam.d].every(Number.isFinite)})");kills+=s['k']
            if s['id']>=0 and (s['far']>3 or s['yaw']>.25 or not s['fire'] or not s['box'] or s['nan']):odd.append(s)
            T('End')
            if s['id']>=0:
                r=E("()=>{const r=$('#mg .out').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]}");T('Start',r);g.wait_for_timeout(30);T('End');g.wait_for_timeout(750);z=E("()=>[Man.id,Man.go,$('#mg').hidden,document.body.classList.contains('manned'),cam.d]")
                if z[0]!=-1 or not z[2] or z[3]:odd.append(('stuck',z))
            E("()=>{pick(-99,-99);setSpeed(3)}")
        print(w,h,'nights',nights,'taken',n,'kills',kills,'odd',odd[:8],'errors',er[:4],E("[S[8],S[9],speed]"),flush=True);c.close()
finally:srv.terminate()
