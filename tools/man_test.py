# Manning a gun in a real page: by thumb, controller, keys and mouse, every way out, and everything that could get stuck. PORT=8531 python3 tools/man_test.py (real GPU; SOFT=1 without one)
import subprocess,os,sys
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));port=os.environ.get('PORT','8531');bad=[];sys.stdout.reconfigure(line_buffering=True);OUT=os.environ.get('OUT','/tmp')
def ok(n,c,x=''): print('ok  ' if c else 'FAIL',n,x if not c or len(str(x))<90 else ''); c or bad.append(n)
A=['--no-sandbox','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']+(['--use-angle=swiftshader','--enable-unsafe-swiftshader'] if os.environ.get('SOFT') else ['--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'])
# night(n, map, omen): a strong post with every gun on the side the horde comes from, then the night until bodies are in reach.
SET="""()=>{window.give=(day,map=0,rules=0,omen=0)=>{best={};store.set('guided',7);store.set('hints',3);told=7;guide=null;game.open=0xffffff;game.map=map;game.rules=rules;play(0);const d=[...pack(10)[1].slice(0,pack(10)[0])];d[1]=day;d[2]=90000;d[3]=9000;d[5]=60;d[63]=omen;play(0,d);game.map=game.rules=0;stats();bd[0]=pack(5)[0]};
window.raise=()=>{const a=S[52],c=Math.cos(a),q=Math.sin(a),put=(k,f,l)=>{const x=128+c*f-q*l,z=128+q*f+c*l;for(const[u,v]of[[0,0],[2,0],[-2,0],[0,2],[0,-2],[4,0],[0,4],[-4,0],[0,-4]])if(!cmd(0,k,x+u,z+v)){cmd(7,0,x+u,z+v);return[x+u,z+v]}return null};for(let i=-4;i<5;i++)cmd(0,2,128-c*18+q*i*5,128-q*18-c*i*5);for(let i=-4;i<5;i++)cmd(0,6,128-c*26+q*i*4,128-q*26-c*i*4);
window.P={10:put(10,30,0),13:put(13,24,-9),15:put(15,26,10)};for(const l of[-20,-14,16,21])put(10,28,l);for(let l=-26;l<27;l+=2)cmd(0,9,128+c*37-q*l,128+q*37+c*l);for(let i=0;i<6.28;i+=.16){const x=128+Math.cos(i)*(i*25%2<1?21:25),z=128+Math.sin(i)*(i*25%2<1?21:25);if(!cmd(0,[14,10,12,13,14,15][Math.round(i/.16)%6],x,z)){cmd(7,0,x,z);cmd(7,0,x,z)}}for(let i=0;i<6.28;i+=.1)cmd(0,i*20%2<1?6:2,128+Math.cos(i)*(i*20%2<1?14:18),128+Math.sin(i)*(i*20%2<1?14:18));for(let i=0;i<6.28;i+=.045)cmd(0,9,128+Math.cos(i)*33,128+Math.sin(i)*33);stats()};
window.post=(day,map=0,rules=0,omen=0)=>{give(day,map,rules,omen);raise();stats()};
window.fall=()=>{cmd(4);for(let i=0;i<260;i++){X.fl_step(H,15);stats();pack(8);const[n,d]=pack(5);let m=null;const[zn,z]=pack(0);let c=0;for(let j=0;j<zn;j+=3)if(Math.hypot(z[j*6]-P[10][0],z[j*6+1]-P[10][1])<36)c++;if(c>7||(S[9]&&S[11]>20&&S[11]+S[12]<S[13]*.8))break}S[78]&&cmd(8,0);stats();hushToasts();$('#card').hidden=true};
window.slot=k=>{const[n,d]=pack(5);for(let i=0;i<n;i++)if(d[i*8+2]===k&&P[k]&&Math.hypot(d[i*8]-P[k][0],d[i*8+1]-P[k][1])<3)return d[i*8+7];return-1};
window.scr=(x,z)=>{look();const p=R.project(x,1.2,z);return[(p[0]*.5+.5)*vw,(.5-p[1]*.5)*vh]};
window.over=k=>{cut();fly=null;done();cam.x=P[k][0];cam.z=P[k][1]+4;cam.d=46;cam.yaw=0;cam.vx=cam.vz=0};
window.shown=()=>[...document.querySelectorAll('#hud *,#marks,#keys,#reticle,#toast')].filter(e=>e.id&&!e.closest('#toast')&&!e.closest('#marks')&&e.offsetParent!==null&&getComputedStyle(e).visibility!=='hidden'&&+getComputedStyle(e).opacity>.05).map(e=>e.id).sort().join(' ');
window.btn=t=>{const e=[...document.querySelectorAll('button')].find(b=>b.offsetParent!==null&&getComputedStyle(b).visibility!=='hidden'&&b.innerText.replace(/\\s+/g,' ').trim().includes(t));if(!e)return null;const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return[r.left+r.width/2,r.top+r.height/2,r.width,r.height,e===h||e.contains(h),r.left>=0&&r.top>=0&&r.right<=vw+1&&r.bottom<=vh+1]};
window.head=()=>{const c=R.cam,[a,b]=[R.ground(0,-.6),R.ground(0,-.2)];return Math.atan2(b[1]-a[1],b[0]-a[0])}}"""
srv=subprocess.Popen(['python3','-m','http.server',port,'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A)
    want=sys.argv[1:]
    for name,w,h,touch in (('upright',393,760,1),('sideways',844,390,1),('desk',1440,900,0)):
        if want and name not in want: continue
        c=b.new_context(viewport={'width':w,'height':h},has_touch=bool(touch),is_mobile=bool(touch),device_scale_factor=float(os.environ.get('DS',2 if touch else 1)),service_workers='block');g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:300]));g.on('console',lambda m:m.type=='error' and er.append(m.text[:300]))
        g.add_init_script("window.__pad=null;window.__buzz=[];navigator.getGamepads=()=>[window.__pad];let hid=false;Object.defineProperty(document,'hidden',{get:()=>hid,configurable:true});window.__hide=v=>{hid=v;document.dispatchEvent(new Event('visibilitychange'));dispatchEvent(new Event('visibilitychange'));dispatchEvent(new Event(v?'blur':'focus'))};")
        E=g.evaluate;W=g.wait_for_timeout;g.goto(f'http://localhost:{port}/'+os.environ.get('Q',''),wait_until='commit');g.wait_for_function('window.__game',timeout=90000);W(800);E(SET);tag=lambda s:f'{name}: {s}'
        cd=c.new_cdp_session(g)
        def T(t,*pts): cd.send('Input.dispatchTouchEvent',{'type':'touch'+t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
        def drag(a,z,n=12,ms=16,up=True):
            T('Start',a)
            for i in range(1,n+1): T('Move',(a[0]+(z[0]-a[0])*i/n,a[1]+(z[1]-a[1])*i/n));W(ms)
            if up: T('End')
        def press(x,y):
            if touch: T('Start',(x,y));W(40);T('End')
            else: g.mouse.move(x,y);g.mouse.down();W(40);g.mouse.up()
        def frames(k=3): n=E('frames');g.wait_for_function(f'frames>={n+k}',timeout=30000)
        man=lambda:E("[S[160],Man.id,document.body.classList.contains('manned'),Man.why,'why '+S[170],'night '+S[9]+' day '+S[8]+' left '+(S[11]+S[12]),'paused '+paused+' ended '+ended+' playing '+playing+' sheet '+covered(),$('#toast').innerText]")
        def inn(what,t=1500):
            try: g.wait_for_function("S[160]>0&&Man.id>=0&&document.body.classList.contains('manned')",timeout=t);ok(tag(what),True)
            except Exception: ok(tag(what),False,man())
        def out(what,t=2500):
            try: g.wait_for_function("S[160]===0&&Man.id<0&&!document.body.classList.contains('manned')",timeout=t);ok(tag(what),True);return True
            except Exception: ok(tag(what),False,man());return False
        def take(k,settle=900): E(f"over({k})");frames();E(f"Man.enter(slot({k}))");W(settle)
        # Bodies are set where the gun points: the crowd of the night comes when it likes.
        def kills(what):
            E("""()=>{for(let i=0;i<260&&S[160]&&S[9];i++){const[n,z]=pack(0),far=S[166]*.92,near=(S[167]||2)+1;let b=null;for(let j=0;j<n;j++){const x=z[j*6],y=z[j*6+1],l=Math.hypot(x-Man.gx,y-Man.gz);if(l<far&&l>near&&(!b||l<b[2]))b=[x,y,l]}if(b){mn.moved=true;mn.yawT=Math.atan2(b[1]-Man.gz,b[0]-Man.gx);mn.lenT=b[2];return}X.fl_step(H,10);stats();if(i%20===0)hushToasts()}}""")
            E("(()=>{mn.mode='touch';return 1})()")
            if touch: f=E("btn('Fire')");T('Start',(f[0],f[1]))
            try: g.wait_for_function("S[175]>0",timeout=9000);ok(tag(what),True)
            except Exception: ok(tag(what),False,man()+E("[S[175],S[165],S[173],S[11]]"))
            if touch: T('End')
        # By day nothing is offered.
        E("post(4)");E("over(10)");frames(4);press(*E("scr(...P[10])"));W(350)
        ok(tag('a tap picks the nest by day'),E("picked&&picked.k")==10,E("picked"));ok(tag('by day no button'),E("btn('Man this gun')") is None);ok(tag('and the rules refuse by day'),E("cmd(11,1,...P[10])")==1)
        E("done();fall()");E("over(10)");W(500);before=E("shown()");v0=E("[cam.x,cam.z,cam.d,cam.yaw]");press(*E("scr(...P[10])"));W(400)
        q=E("btn('Man this gun')");ok(tag('at night the button is there, big enough, on top and on the screen'),q and q[2]>=44 and q[3]>=44 and q[4] and q[5],q);g.screenshot(path=f'{OUT}/man_{name}_button.png')
        if q: press(q[0],q[1]);inn('one press and the gun is yours')
        else: E("Man.enter(slot(10))")
        W(1100);ok(tag('the eye is low and behind the gun'),E("(()=>{const e=R.cam.e||[0,9e9,0],a=S[164];return e[1]<14&&(e[0]-S[162])*Math.cos(a)+(e[2]-S[163])*Math.sin(a)<0})()"),E("[[...R.cam.e],S[162],S[163],S[164]]"))
        g.screenshot(path=f'{OUT}/man_{name}_10.png')
        q=E("btn('Leave')");ok(tag('Leave gun is big enough, on top and on the screen'),q and q[2]>=44 and q[3]>=44 and q[4] and q[5],q)
        if touch:
            shot=lambda:E("(()=>{const[n,d]=pack(5);for(let i=0;i<n;i++)if(d[i*8+7]===S[160]-1)return d[i*8+5]})()") or 0;turn=lambda a,b:E("([a,b])=>Math.atan2(Math.sin(b-a),Math.cos(b-a))",[a,b])
            W(300);ok(tag('silent until Fire is held'),not E("Man.fire") and max((W(60),shot())[1] for _ in range(8))<=0);q=E("btn('Fire')");ok(tag('Fire is big, on top and on the screen'),q and q[2]>=80 and q[3]>=80 and q[4] and q[5],q);f0=(q[0],q[1]);o=E("btn('Leave')");ok(tag('Leave gun is far from Fire'),abs(o[1]-q[1])>110,[o,q])
            a0=E("Man.yaw");E("()=>{mn.busy=0}");T('Start',f0);W(250);ok(tag('Fire fires'),E("Man.fire") and max((W(50),shot())[1] for _ in range(10))>0);g.screenshot(path=f'{OUT}/man_{name}_fire.png');T('End');W(250);ok(tag('and stops when let go'),not E("Man.fire"))
            E("()=>{window.__n=0;const t=performance.now(),f=()=>{if(Man.fire)__n++;performance.now()-t<1500&&requestAnimationFrame(f)};f()}");T('Start',f0);T('End');W(900);ok(tag('a quick tap is a shot, and only that'),E("__n>0&&!Man.fire"),E("__n"))
            W(400);a0=E("Man.yaw");T('Start',f0)
            for i in range(1,9): T('Move',(f0[0]-i*12,f0[1]));W(16)
            W(200);d=turn(a0,E("Man.yaw"));ok(tag('one thumb on Fire aims and fires'),-2.4<d<-.03 and E("Man.fire"),d);T('End');W(200);ok(tag('no finger stays behind'),E("mn.id<0&&mn.fid<0&&!Man.fire"))
            # Left thumb aims, right thumb fires, in both orders of letting go.
            p0=(w*.3,h*.55);T('Start',p0);W(40);T('Start',p0,f0);W(120);a0=E("Man.yaw")
            for i in range(1,9): T('Move',(p0[0]+i*9,p0[1]),f0);W(16)
            W(200);d=turn(a0,E("Man.yaw"));ok(tag('two thumbs: one aims while the other fires'),.03<d<2.4 and E("Man.fire&&!!Man.thumb"),d);lift=lambda i,q:cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[{'x':q[0],'y':q[1],'id':i}]});lift(1,f0);W(300);ok(tag('Fire lifted: aims on, silent'),not E("Man.fire") and E("!!Man.thumb"),E("[mn.id,mn.fid,Man.fire]"));T('Start',(p0[0]+72,p0[1]),f0);W(200);lift(0,(p0[0]+72,p0[1]));W(300);ok(tag('the aiming thumb lifted: still fires, and Fire has the aim'),E("Man.fire&&mn.fid>=0&&mn.id===mn.fid&&!Man.thumb"),E("[mn.id,mn.fid,Man.fire]"));T('End');W(150);ok(tag('both lifted'),E("mn.id<0&&mn.fid<0&&!Man.thumb&&!Man.fire"))
            T('Start',f0);W(100);E("menu()");W(200);T('End');E("menu()");W(300);ok(tag('a pause under a held Fire lets go of it'),not E("Man.fire") and E("mn.fid<0&&Man.id>=0"),E("[Man.fire,mn.fid]"))
            E('Man.leave(1);post(4);fall()');take(10,1100) # a fresh night: the first may be over by now on a slow machine
            a0=E("S[164]");drag((w*.5,h*.6),(w*.5+90,h*.6),12,16,False);W(250);a1=E("S[164]");d=E("([a,b])=>Math.atan2(Math.sin(b-a),Math.cos(b-a))",[a0,a1]);ok(tag('a thumb to the right turns the gun to the right'),.03<d<2.4,d)
            m0=E("S[164]");W(700);ok(tag('a thumb that rests lets the gun rest'),abs(E("([a,b])=>Math.atan2(Math.sin(b-a),Math.cos(b-a))",[m0,E("S[164]")]))<.25,[m0,E("S[164]")]);T('End')
            # A second finger, a cancel in the middle of a drag.
            T('Start',(w*.4,h*.6),(w*.7,h*.6));W(40);T('Move',(w*.45,h*.6),(w*.75,h*.55));W(40);T('Cancel');W(100);ok(tag('two fingers and a cancel leave no finger behind'),E("pts.size")==0 and not E("Man.thumb"),E("[pts.size,Man.thumb]"));a0=E("S[164]");drag((w*.5,h*.6),(w*.5-90,h*.6),12);W(250);d=E("([a,b])=>Math.atan2(Math.sin(b-a),Math.cos(b-a))",[a0,E("S[164]")]);ok(tag('and the next thumb aims as before'),-2.4<d<-.03,d)
        # Keys that build and strike do nothing here.
        for k in '1zj5k': g.keyboard.press(k);W(40)
        ok(tag('no card and no strike while manned'),E("build<0&&strike<0"),E("[build,strike]"));inn('still at the gun after those keys')
        # Pause and back.
        E("menu()");W(300);s0=E("S[17]");ok(tag('nothing of the gun shines through the pause sheet'),E("(e=>!e||e.hidden||getComputedStyle(e).visibility==='hidden'||+getComputedStyle(e).opacity<.05||e.offsetParent===null&&getComputedStyle(e).display==='none')($('#mg'))"));ok(tag('pause stops it'),E("paused") and E("!$('#pause').hidden"));W(300);g.screenshot(path=f'{OUT}/man_{name}_pause.png');E("menu()");W(400);ok(tag('and goes on at the gun'),E("!paused&&S[160]>0&&Man.id>=0"),man())
        if touch:
            T('Start',(w*.5,h*.6));T('Move',(w*.5+40,h*.6));W(60);E("__hide(true)");W(200);ok(tag('a call in the middle of a drag pauses'),E("paused"));T('Cancel');E("__hide(false)");W(200);E("$('#pause').hidden||menu()");W(500);a0=E("S[164]");W(600);d=E("([a,b])=>Math.atan2(Math.sin(b-a),Math.cos(b-a))",[a0,E("S[164]")]);ok(tag('after the call nothing turns by itself'),abs(d)<.3 and E("!Man.thumb"),[d,E("Man.thumb")]);inn('and the gun is still yours')
            T('Start',(w*.5,h*.6));T('Move',(w*.5+30,h*.6));W(50);g.set_viewport_size({'width':h,'height':w});W(600);T('End');W(200);g.screenshot(path=f'{OUT}/man_{name}_turned.png');q=E("btn('Leave')");ok(tag('turning the phone: still manned, Leave gun in reach'),q and q[4] and q[5] and E("S[160]>0"),[q,man()]);a0=E("S[164]");drag((h*.5,w*.6),(h*.5+80,w*.6));W(250);d=E("([a,b])=>Math.atan2(Math.sin(b-a),Math.cos(b-a))",[a0,E("S[164]")]);ok(tag('and the thumb still aims'),.03<abs(d)<2.4,d);g.set_viewport_size({'width':w,'height':h});W(500)
        q=E("btn('Leave')");q and press(q[0],q[1]);out('Leave gun leaves');W(1300);E("done()");W(300);v1=E("[cam.x,cam.z,cam.d,cam.yaw]");ok(tag('the camera is back where it was'),all(abs(a-c)<2.5 for a,c in zip(v0,v1)),[v0,v1]);ok(tag('and so is the screen'),not set(before.split())^set(E("shown()").split())-{'boss','drop','card'},[x for x in set(before.split())^set(E("shown()").split())])
        x0=E("cam.x")
        if touch: E("cut();cam.x=cam.z=128;cam.vx=cam.vz=0");drag((w*.5,h*.45),(w*.5+80,h*.45));W(200);ok(tag('a drag moves the map again'),abs(E("cam.x")-128)>1,E("cam.x"))
        # Each gun, and every way out.
        for k in (13,15):
            E('post(4);fall()');take(k);inn(f'kind {k} can be manned');W(700);g.screenshot(path=f'{OUT}/man_{name}_{k}.png');ok(tag(f'kind {k} tells its reload and its reach'),0<=E("S[165]")<=1 and E("S[166]")>10,E("[S[165],S[166],S[168],S[169]]"));touch or (g.mouse.move(w*.5,h*.42),g.mouse.down());kills(f'kind {k} kills');touch or g.mouse.up()
            E(f"cmd(1,0,...P[{k}])");out(f'kind {k} gone: back to the map');W(600);ok(tag('no leftover of it'),E("cam.d")>20 and E("!fly"))
        E('post(4);fall()');take(10);inn('manned again');E("X.fl_step(H,1);for(let i=0;i<400&&S[160];i++){cmd(1,0,...P[10]);stats()}");out('the gun falls under you')
        E("post(1);fall()");take(10);inn('night 1');E("()=>{for(let i=0;i<900&&S[9];i++){for(const q of[0,1,2,3])cmd(2,q,128+Math.cos(S[52])*50,128+Math.sin(S[52])*50,0,1);X.fl_step(H,30);stats()}}");ok(tag('dawn came'),E("!S[9]"));out('dawn puts you back',4000);W(700);n=E("pack(10)[0]")
        E("post(4);fall()");m=E("pack(10)[0]");take(10);ok(tag('a save knows nothing of a manned gun'),E("pack(10)[0]")==m);E("title()");W(500);ok(tag('the title while manned'),E("Man.id<0&&!document.body.classList.contains('manned')&&!playing"),man());E("play(1)");W(700);ok(tag('a new run starts on the map'),E("Man.id<0&&!document.body.classList.contains('manned')&&cam.d>60"),man())
        # The command post falls while manned.
        E("give(9);window.P={};cmd(0,10,136,128+14);P[10]=[135,143]");E("()=>{const[n,d]=pack(5);for(let i=0;i<n;i++)if(d[i*8+2]===10){P[10]=[d[i*8],d[i*8+1]];break}cmd(4);for(let i=0;i<30;i++)X.fl_step(H,15);stats()}");take(10);inn('a last gun');E("()=>{for(let i=0;i<2400&&!S[15];i++){X.fl_step(H,15);stats()}}");ok(tag('the post has fallen'),E("S[15]")>0,E("[S[15],S[20]]"));W(3200);ok(tag('the debrief is there and nobody mans'),E("Man.id<0&&!document.body.classList.contains('manned')&&!$('#pause').hidden"),[man(),E("$('#pause').hidden")]);g.screenshot(path=f'{OUT}/man_{name}_fallen.png')
        q=E("btn('Main menu')");ok(tag('and its buttons can be pressed'),q and q[4],q)
        # A lost graphics context.
        E("post(4);fall()");take(10);E("()=>{window.__x=R.gl.getExtension('WEBGL_lose_context');__x.loseContext()}");W(300);E("window.__same=1;__x.restoreContext()");W(5000);same=E("!!window.__same")
        if not same: print('     the browser gave the graphics back too late, the page started again from its save (as in the live game)');g.wait_for_function('window.__game',timeout=90000);W(1500);E(SET);E('post(4);fall()');take(10)
        ok(tag('the graphics come back at the gun'),E("!gone&&(S[160]>0)===(Man.id>=0)"),man());g.screenshot(path=f'{OUT}/man_{name}_gl.png');E("Man.id>=0&&Man.leave(1)");out('and it can be left')
        # Speed, upgrades, another build.
        E("post(4);fall()");take(10);E("setSpeed(3)");W(900);inn('three times as fast');E("setSpeed(1);lab(true)");W(400);E("lab(false)");W(300);ok(tag('the upgrades sheet and back'),E("(S[160]>0)===(Man.id>=0)"),man());E("Man.id>=0&&Man.leave(1)");out('left')
        for i in range(6): E("Man.enter(slot(10))");W(60);E("Man.leave(1)");W(60)
        W(1200);ok(tag('in and out six times in a second'),E("Man.id<0&&!document.body.classList.contains('manned')&&cam.d>=22"),man())
        # Siege, daily, maps, every condition.
        E("play(1);hushToasts()");W(300);E("()=>{S[0]=9e9;window.P={};const[n,d]=pack(5);for(let i=0;i<n;i++)if([10,13,15].includes(d[i*8+2]))P[d[i*8+2]]=[d[i*8],d[i*8+1]]}");take(10);inn('siege');W(700);E("Man.leave(1)");out('siege left')
        for m in (0,1,2):
            E(f"post({3+m},{m});fall()");ok(tag(f'map {m} is map {m}'),E("S[135]")==m,E("S[135]"))
            for k in (10,13,15): 
                if E(f"!!P[{k}]&&slot({k})>=0"): take(k,500);inn(f'map {m} kind {k}');E("Man.leave(1)");out(f'map {m} kind {k} left')
        if E("typeof dayPlay==='function'"):
            E("()=>{dayPlay(true)}");W(900);E("()=>{const a=S[52];window.P={};for(let f=24;f<40&&!P[10];f+=2)for(const l of[0,6,-6,12,-12]){const x=128+Math.cos(a)*f-Math.sin(a)*l,z=128+Math.sin(a)*f+Math.cos(a)*l;if(!P[10]&&!cmd(0,10,x,z))P[10]=[x,z]}cmd(4);for(let i=0;i<60;i++)X.fl_step(H,15);stats()}");k=E("[10,13].find(k=>P[k]&&slot(k)>=0)||0")
            if k: take(k);inn('daily challenge');E("Man.leave(1)");out('daily left')
            else: print('     daily: nothing could be built',E("[dayRun&&dayRun.n,S[0]]"))
        for o in (2,3,4,5,6):
            E(f"post(4,0,0,{o});fall()");a=E("S[137]");take(13 if o%2 else 10,600);inn(f'condition {o} ({a})');E("Man.leave(1)");out(f'condition {o} left')
        # A blackout: no power, no rail cannon.
        dark=E("()=>{for(let d=3;d<6;d++){post(d,0,0,1);{const[n,b]=pack(5),l=[];for(let i=0;i<n;i++)if(b[i*8+2]===6)l.push([b[i*8],b[i*8+1]]);l.slice(3).forEach(q=>cmd(1,0,...q))}cmd(4);stats();if(S[137]!==1)continue;for(let i=0;i<300;i++){X.fl_step(H,10);stats();if(S[15]||!S[9])break;const r=cmd(11,1,...P[15]);if(r===3)return d;if(!r)cmd(11,0)}}return 0}")
        if dark: E("over(15)");W(300);E("hushToasts()");press(*E("scr(...P[15])"));W(500);q=E("btn('Man this gun')");g.screenshot(path=f'{OUT}/man_{name}_nopower.png');ok(tag('in a blackout the button does not offer the rail cannon'),q is None or not q[4] or E("$('#manBtn').className.includes('off')"),q);q2=E("btn('No power')") or q;q2 and press(q2[0],q2[1]);W(400);ok(tag('and the page does not put you there'),E("S[160]===0&&Man.id<0"),man())
        else: ok(tag('a blackout was found to try'),False)
        # Controller.
        E("__pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,value:0})),vibrationActuator:{playEffect(n,o){__buzz.push(o);return Promise.resolve()}}}");ax=lambda *a:E("a=>{a.forEach((v,i)=>__pad.axes[i]=v)}",list(a));dn=lambda i,v=True:E("([i,v])=>{__pad.buttons[i].pressed=v;__pad.buttons[i].value=v?1:0}",[i,v])
        def tap(i,ms=140): dn(i);frames();W(ms);dn(i,False);frames();W(120)
        E("post(4);fall();over(10);usePad(true)");ax(.3,0,0,0);W(120);ax(0,0,0,0);E("over(10);cam.x=P[10][0];cam.z=P[10][1];look()");W(300);ok(tag('the controller is in use'),E("pad"));tap(0);ok(tag('cross picks the nest'),E("picked&&picked.k")==10,E("picked"));ok(tag('the hints name the button'),'Man' in E("$('#keys').innerText"),E("$('#keys').innerText"));tap(3);inn('triangle mans it');W(900)
        a0=E("S[164]");k0=E("S[175]");ax(0,0,.7,0);W(400);ax(0,0,0,0);W(250);d=E("([a,b])=>Math.atan2(Math.sin(b-a),Math.cos(b-a))",[a0,E("S[164]")]);ok(tag('the right stick turns it to the right'),.03<d<3,d);a1=E("S[164]");W(700);ok(tag('and lets go'),abs(E("([a,b])=>Math.atan2(Math.sin(b-a),Math.cos(b-a))",[a1,E("S[164]")]))<.3)
        f=lambda:E("(()=>{const[n,d]=pack(5);for(let i=0;i<n;i++)if(d[i*8+7]===S[160]-1)return d[i*8+5]})()");idle=max((W(60),f())[1] or 0 for _ in range(12));dn(7);W(200);busy=max((W(60),f())[1] or 0 for _ in range(12));ok(tag('silent without R2, fires with it'),idle<=0<busy,[idle,busy]);g.screenshot(path=f'{OUT}/man_{name}_pad.png');ok(tag('no strike came of it'),E("strike")<0)
        E("__pad.connected=false");W(300);ok(tag('the controller dies with R2 held: still manned, page alive'),E("S[160]>0&&Man.id>=0"),man());E("__pad.connected=true");dn(7,False);ax(.3,0,0,0);W(200);ax(0,0,0,0);W(200);tap(1);out('circle leaves');W(900);ok(tag('circle did not do more than that'),E("playing&&!paused"))
        tap(9);ok(tag('options still pauses'),E("paused"));tap(9);W(200);E("__pad=null;usePad(false)")
        if not touch:
            E("post(4);fall();over(10)");W(300);x,y=E("scr(...P[10])");g.mouse.move(x,y);g.mouse.down();g.mouse.up();W(300);g.keyboard.press('Enter');inn('Enter mans it');W(900);a0=E("S[164]");g.mouse.move(w*.5,h*.5);g.mouse.move(w*.5+220,h*.5,steps=12);W(400);d=E("([a,b])=>Math.atan2(Math.sin(b-a),Math.cos(b-a))",[a0,E("S[164]")]);ok(tag('the mouse aims'),abs(d)>.02,d);k0=E("S[175]");g.mouse.down();W(900);busy=f();g.mouse.up();ok(tag('the left button fires'),busy and busy>0,busy);g.keyboard.down('f');W(500);ok(tag('F fires'),(f() or 0)>0,f());g.keyboard.press('Escape');g.keyboard.up('f');out('Esc leaves');ok(tag('and does not pause'),E("!paused"))
        ok(tag('no page errors'),not er,er[:4]);c.close()
finally: srv.terminate()
print('FAILED '+str(len(bad))+': '+', '.join(bad) if bad else 'all good')
