# The hands at a manned gun: mouse, keys, controller and thumb, how fine and how smooth the aim is, and the way in and out. PORT=8371 python3 tools/man_hands.py (real GPU)
import subprocess,os,time,statistics as st
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));port=os.environ.get('PORT','8371');bad=[]
def ok(n,c,x=''): print('ok  ' if c else 'FAIL',n,x,flush=True); c or bad.append(n)
GPU=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu']
NIGHT="""(n=>{play(0);const d=[...pack(10)[1].slice(0,pack(10)[0])];d[1]=n;d[2]=9000;d[3]=9000;d[4]=5000;d[5]=900;d[6]=2;d[9]=1;play(0,d);S=[...pack(7)[1]];for(let a=0;a<6.28;a+=.35){const x=128+Math.cos(a)*24,z=128+Math.sin(a)*24;cmd(0,[10,13,12,14,15,11][Math.floor(a*3)%6],x,z);cmd(7,0,x,z);cmd(7,0,x,z)}for(let a=0;a<6.28;a+=.06)cmd(0,17,128+Math.cos(a)*46,128+Math.sin(a)*46);cmd(4);for(let i=0;i<56;i++){X.fl_step(H,15);stats();events()}hushToasts();const a=S[52];cam.x=128+Math.cos(a)*30;cam.z=128+Math.sin(a)*30;cam.yaw=Math.atan2(-Math.cos(a),-Math.sin(a));cam.d=60;cine=null;day=0})"""
GUN="""(k=>{const a=S[52],[n,d]=pack(5);let b=1e9,r=null;for(let i=0;i<n;i++){const o=i*8;if(d[o+2]!==k)continue;const l=Math.hypot(d[o]-128-Math.cos(a)*24,d[o+1]-128-Math.sin(a)*24);if(l<b){b=l;r=[d[o],d[o+1],d[o+7]]}}return r})"""
wrap=lambda d:(d+3.14159)%6.28318-3.14159
srv=subprocess.Popen(['python3','-m','http.server',port,'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.5)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=GPU)
    c=b.new_context(viewport={'width':1100,'height':620},service_workers='block');g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:300]));g.on('console',lambda m:m.type=='error' and er.append(m.text[:300]))
    g.add_init_script("window.__pad=null;window.__buzz=[];navigator.getGamepads=()=>[window.__pad];");g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=60000);g.wait_for_timeout(700);E=g.evaluate;Z=g.wait_for_timeout
    # Mouse and keys.
    E(f"{NIGHT}(7)");t=E(f"{GUN}(10)");Z(400);E(f"pick({t[0]},{t[1]})");Z(150);g.mouse.move(550,300);g.keyboard.press('Enter');Z(1000);ok('Enter mans',E("Man.id>=0&&!paused"));ok('a mouse gun waits for the button',not E("Man.fire"))
    g.mouse.move(620,360,steps=5);Z(500);q=E("(()=>{const q=R.project(Man.x,1,Man.z);return[(q[0]*.5+.5)*vw,(.5-q[1]*.5)*vh]})()");ok('the sight is under the pointer',abs(q[0]-620)<14 and abs(q[1]-360)<14,q)
    g.mouse.down();Z(300);ok('left button fires',E("Man.fire"));k0=E("S[175]");Z(900);print('   kills',k0,E("S[175]"));g.mouse.up();Z(60);ok('and stops',not E("Man.fire"))
    f0=E("mn.face");g.mouse.move(1060,250,steps=6);Z(700);ok('a pointer at the side turns the view',wrap(E("mn.face")-f0)>.5,wrap(E("mn.face")-f0));g.mouse.move(550,250,steps=4);Z(300);f0=E("mn.face");Z(300);ok('and the middle holds it still',abs(wrap(E("mn.face")-f0))<.01)
    y0=E("Man.yaw");g.keyboard.down('d');Z(500);ok('D turns',wrap(E("Man.yaw")-y0)>.15,wrap(E("Man.yaw")-y0));g.keyboard.up('d');Z(100);g.keyboard.down('f');Z(200);ok('F fires',E("Man.fire"));g.keyboard.up('f');Z(60);ok('F stops',not E("Man.fire"));b0=E("bd[0]")
    for k in 'zj4nuyr': g.keyboard.press(k)
    Z(100);ok('other keys do nothing',E("build<0&&strike<0&&$('#lab').hidden&&Man.id>=0") and E("bd[0]")==b0)
    g.keyboard.down('d');Z(50);g.keyboard.press(' ');Z(150);ok('space pauses',E("paused"));y0=E("Man.yaw");Z(300);ok('nothing moves in the pause',E("Man.yaw")==y0);g.keyboard.up('d');g.keyboard.press('Escape');Z(300);ok('and goes on at the gun',E("!paused&&Man.id>=0"));y0=E("Man.yaw");Z(300);ok('no key stuck',E("mKeys.size")==0)
    g.keyboard.press('Escape');Z(900);ok('Esc leaves',E("Man.id<0&&Man.go===0&&!paused&&S[160]===0"));x0=E("cam.x");g.keyboard.down('d');Z(200);g.keyboard.up('d');ok('keys move the view again',E("cam.x")!=x0)
    # Controller.
    E("window.__pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,value:0})),vibrationActuator:{playEffect(n,o){__buzz.push(o);return Promise.resolve()}}}")
    ax=lambda *a:E("a=>{a.forEach((v,i)=>__pad.axes[i]=v)}",list(a));dn=lambda i,v=True:E("([i,v])=>{__pad.buttons[i].pressed=v;__pad.buttons[i].value=v?1:0}",[i,v])
    def press(i,ms=120): dn(i);Z(ms);dn(i,False);Z(120)
    E(f"{NIGHT}(7)");ax(.3,0,0,0);Z(200);ax(0,0,0,0);ok('pad on',E("pad"));t=E(f"{GUN}(10)");E(f"cam.x={t[0]};cam.z={t[1]};cam.d=50;look()");Z(300);press(0);ok('cross picks',E("picked&&picked.k")==10,E("picked"));print('   hints',E("$('#keys').innerText.replace(/\\n/g,' ')"));press(3);Z(900);ok('triangle mans',E("Man.id>=0"));print('   hints',E("$('#keys').innerText.replace(/\\n/g,' ')"))
    ok('waits for R2',not E("Man.fire"));dn(7);Z(300);ok('R2 fires',E("Man.fire"));Z(500);ok('rumble',E("__buzz.length")>0,E("__buzz.length"));
    def rate(x,y=0):
        ax(0,0,x,y);Z(200);a=E("[mn.yawT,mn.lenT,performance.now()]");Z(350);c_=E("[mn.yawT,mn.lenT,performance.now()]");ax(0,0,0,0);Z(250);return round(wrap(c_[0]-a[0])/(c_[2]-a[2])*1000,3)
    print('   turn rate rad/s at .25 .5 1',rate(.25),rate(-.5),rate(1));l0=E("Man.len");ax(0,0,0,.7);Z(400);ax(0,0,0,0);ok('down comes nearer',E("Man.len")<l0-2,[l0,E("Man.len")]);ok('no strike was picked',E("strike<0"));dn(7,False);Z(60);ok('R2 off stops',not E("Man.fire"))
    press(9);ok('options pauses',E("paused"));press(1);Z(700);ok('circle goes on, still at the gun',E("!paused&&Man.id>=0"),E("[paused,Man.id]"));press(1);Z(800);ok('circle leaves',E("Man.id<0&&Man.go===0&&!paused"));ok('sight is back',E("!$('#reticle').hidden"))
    # Boss: the sight stays on it with a quiet hand.
    E("()=>{%s(5);for(let i=0;i<500&&!(S[79]&&Math.hypot(S[81]-128,S[82]-128)<46);i++){X.fl_step(H,15);stats();events()}hushToasts()}"%NIGHT);print('   boss',E("[S[79],S[80],S[81],S[82],ended]"))
    if E("S[79]>0&&!ended"):
        t=E("()=>{const[n,d]=pack(5);let b=1e9,r=null;for(let i=0;i<n;i++){const o=i*8;if(d[o+2]!==10)continue;const l=Math.hypot(d[o]-S[81],d[o+1]-S[82]);if(l<b){b=l;r=[d[o],d[o+1],l]}}return r}");E(f"pick({t[0]},{t[1]});Man.enter()");Z(300);dn(7);Z(1500);a=E("[S[80],Math.hypot(S[81]-Man.x,S[82]-Man.z),S[79],S[166],Math.hypot(S[81]-Man.gx,S[82]-Man.gz)]");print('   boss hp, sight off by, reach, distance',a);dn(7,False)
    E(f"{NIGHT}(5)");t=E(f"{GUN}(10)");E(f"cam.x={t[0]};cam.z={t[1]};look();pick({t[0]},{t[1]});Man.enter()");Z(900);dn(7);Z(200);f1=E("Man.fire");E("window.__pad=null");Z(200);ok('a controller that goes away lets go of the trigger',f1 and not E("mn.hold") and not E("pad") and E("Man.id>=0"),f1)
    ok('no page errors',not er,er[:4]);c.close()
    c=b.new_context(viewport={'width':393,'height':760},has_touch=True,is_mobile=True,device_scale_factor=2,service_workers='block');g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:300]));g.on('console',lambda m:m.type=='error' and er.append(m.text[:300]))
    g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=60000);g.wait_for_timeout(700);E=g.evaluate;Z=g.wait_for_timeout
    cd=c.new_cdp_session(g)
    def T(t,*pts): cd.send('Input.dispatchTouchEvent',{'type':'touch'+t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    LOG="()=>{window.__l=[];MORE.over.push(()=>{__l.push([performance.now(),Man.yaw,mn.yawT,Man.len,mn.face,Man.x,Man.z,S[173],S[174],mn.busy])})}"
    E(f"{NIGHT}(7)");E(LOG)
    for k in (10,15):
        t=E(f"{GUN}({k})");E(f"pick({t[0]},{t[1]});Man.enter()");Z(1500)
        E("__l=[]");Z(2500);l=E("__l");d=[abs(wrap(a[1]-b_[1])) for a,b_ in zip(l,l[1:])];
        turn=sum(d);net=abs(wrap(l[-1][1]-l[0][1]));ok(f'gun {k}: a quiet hand does not tremble',max(d)<.012);print('   frames',len(l),'turned rad',round(turn,3),'net',round(net,3),'largest step',round(max(d),4))
        E("__l=[]");T('Start',(120,520))
        for i in range(1,61): T('Move',(120+i*2.2,520));Z(8)
        l=E("__l");T('End');d=[wrap(b_[4]-a[4]) for a,b_ in zip(l,l[1:])];v=[wrap(b_[4]-a[4])/(b_[0]-a[0])*1000 for a,b_ in zip(l,l[1:]) if b_[0]>a[0]];m=v[6:-2];lag=wrap(l[-3][2]-l[-3][4])/(st.mean(m) or 1);ok('a steady drag turns steadily and without delay',st.pstdev(m)<.4*st.mean(m) and lag<.09);print('   steady drag: turn speed',round(st.mean(m),3),'rad/s, spread',round(st.pstdev(m),3),'backward steps',sum(x<-1e-4 for x in d),'lag ms',round(lag*1000))
        y0=E("Man.yaw");T('Start',(60,520))
        for i in range(1,9): T('Move',(60+i*30,520));Z(16)
        T('End');Z(250);print('   one flick of 240 px turns',round(wrap(E("Man.yaw")-y0),2),'rad')
        E("Man.leave()");Z(900)
    E(f"{NIGHT}(4)");Z(100)
    # Two fingers, lifted in the other order; a cancelled touch; leaving with the thumb down.
    t=E(f"{GUN}(10)");E(f"pick({t[0]},{t[1]});Man.enter()");Z(1000);T('Start',(100,500));T('Move',(130,500));T('Start',(130,500),(300,500));Z(50);T('Move',(140,500),(300,400));Z(50);ok('the first thumb keeps the aim',E("Man.thumb&&Man.thumb[2]")==140);T('End',(300,400));Z(60);T('End');Z(60);ok('nothing held after two fingers',E("Man.thumb===null&&mn.id===-1"))
    T('Start',(100,500));T('Move',(130,500));Z(40);E("Man.leave()");Z(900);T('Move',(200,500));x0=E("cam.x");T('Move',(240,520));Z(60);ok('a thumb still down after leaving moves nothing',E("cam.x")==x0 and E("pts.size")==0);T('End');Z(50);T('Start',(150,450));[(T('Move',(150+i*8,450)),Z(16)) for i in range(10)];T('End');ok('a new one pans',E("cam.x")!=x0)
    # Turning the phone; a finger during the glide back.
    E("cam.vx=cam.vz=0");t=E(f"{GUN}(10)");E(f"pick({t[0]},{t[1]});Man.enter()");Z(300);g.set_viewport_size({'width':844,'height':390});Z(900);q=E("R.project(Man.x,1,Man.z)");ok('turned in the glide',E("Man.go===1") and abs(q[0])<.4 and abs(q[1])<.9,q);h=E("[mn.home.x,mn.home.d]");E("Man.leave()");Z(150);T('Start',(400,200));Z(60);T('End');Z(100);ok('a finger ends the glide back',E("Man.go")==0 and E("cam.d")==h[1],[h,E("[cam.x,cam.d]")])
    # The gun falls; dawn; end; a new run; all three leave the camera and the hands free.
    def man(k=10):
        t=E(f"{GUN}({k})");E(f"done();pick({t[0]},{t[1]})");r=E("Man.enter()");Z(1000);return r
    E(f"{NIGHT}(4)");man();E("cmd(1,0,Man.gx,Man.gz)");Z(900);ok('gun gone: back',E("Man.id<0&&Man.go===0"),E("Man.why"));E(f"{NIGHT}(4)");man();E("()=>{document.dispatchEvent(new Event('visibilitychange'));menu()}");Z(200);ok('paused',E("paused"));E("menu()");Z(200);ok('still manned after the pause',E("Man.id>=0&&!paused"))
    E("title()");Z(400);ok('title: free',E("Man.id<0&&Man.go===0&&!document.body.classList.contains('manned')"));E(f"{NIGHT}(3)");Z(200);ok('new run',E("Man.id<0&&S[160]===0"));man();E("play(1)");Z(500);ok('siege from a manned gun',E("Man.id<0&&Man.go===0&&S[160]===0"));E("()=>{for(let i=0;i<40;i++){X.fl_step(H,15);stats();events()}}");r=man();ok('manned in the siege',r and E("S[160]===Man.id+1"))
    ok('no page errors',not er,er[:4]);c.close()
    b.close()
finally: srv.terminate()
print('ALL GOOD' if not bad else 'FAILED',bad);raise SystemExit(len(bad))
