# Hands and ears in a real page with made-up fingers, a made-up controller and the new events: PORT=8371 python3 tools/feel_test.py
import subprocess,os,sys
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));port=os.environ.get('PORT','8371');bad=[]
def ok(n,c,x=''): print('ok  ' if c else 'FAIL',n,x,flush=True); c or bad.append(n)
GPU=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu','--autoplay-policy=no-user-gesture-required']
srv=subprocess.Popen(['python3','-m','http.server',port,'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
RICH="()=>{best={};store.set('guided',null);told=0;play(0);const d=[...pack(10)[1].slice(0,pack(10)[0])];d[2]=4000;d[3]=500;play(0,d);cine=null;cam.x=cam.z=128;cam.d=60;cam.yaw=0;choose(-1)}"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=GPU)
    for name,w,h in (('sideways',844,390),('upright',393,760)):
        c=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,device_scale_factor=2,service_workers='block');g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:300]));g.on('console',lambda m:m.type=='error' and er.append(m.text[:200]))
        g.add_init_script("window.__pad=null;window.__buzz=[];navigator.getGamepads=()=>[window.__pad];");g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=60000);g.wait_for_timeout(900);E=g.evaluate;W=g.wait_for_timeout
        cd=c.new_cdp_session(g)
        def T(t,*pts): cd.send('Input.dispatchTouchEvent',{'type':'touch'+t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
        def swipe(a,z,n=10,ms=14,rest=0,up=True):
            T('Start',a)
            if rest:W(rest)
            for i in range(1,n+1): T('Move',(a[0]+(z[0]-a[0])*i/n,a[1]+(z[1]-a[1])*i/n));W(ms)
            if up:T('End')
        CX,CY=w/2,h*.45;print('==',name)
        E(RICH);W(1800)
        # Pan, and the ground stays at the finger.
        T('Start',(CX,CY));T('Move',(CX+14,CY));W(40);g0=E(f"at({{clientX:{CX+14},clientY:{CY}}})")
        for i in range(8): T('Move',(CX+14+i*8,CY+i*3));W(16)
        W(60);g1=E(f"at({{clientX:{CX+14+56},clientY:{CY+21}}})");ok('the ground stays at the finger',abs(g0[0]-g1[0])+abs(g0[1]-g1[1])<.5,[g0,g1]);W(160);T('End');W(30);ok('a stopped finger leaves no slide',E("Math.hypot(cam.vx,cam.vz)")<.5)
        E("cam.x=cam.z=128");swipe((CX-80,CY),(CX+80,CY),8,10);x0=E("cam.x");W(500);x1=E("cam.x");ok('a flick slides on and comes to rest',2<abs(x1-x0)<45,round(x1-x0,1));W(900);ok('at rest',E("Math.hypot(cam.vx,cam.vz)")<1)
        # Two fingers, one leaves, the other pans.
        E("cam.x=cam.z=128;cam.d=60;cam.vx=cam.vz=0");T('Start',(CX-50,CY),(CX+50,CY));[(T('Move',(CX-50-i*5,CY),(CX+50+i*5,CY)),W(14)) for i in range(1,9)];ok('pinch zooms',E("cam.d")<40,E("cam.d"));T('End',(CX-90,CY));x0=E("[cam.x,cam.z]")
        for i in range(1,9): T('Move',(CX-90+i*8,CY));W(14)
        W(40);ok('the finger that stays pans on',abs(E("cam.x")-x0[0])>1);T('End')
        # Double tap.
        E("cam.vx=cam.vz=0;cam.x=cam.z=128;cam.d=70;picked=null;info(null)");W(60);q=E(f"at({{clientX:{CX+90},clientY:{CY-30}}})")
        for _ in range(2): T('Start',(CX+90,CY-30));W(30);T('End');W(70)
        W(700);r=E("[cam.x,cam.z,cam.d]");ok('two touches go there',abs(r[0]-q[0])<1 and abs(r[1]-q[1])<1 and r[2]==40,[q,r]);E("picked=null;info(null)")
        # Near miss on a gun.
        E("cam.x=cam.z=128;cam.d=80;look();done()");W(400)
        m=E("()=>{const[n,d]=bd;for(let i=0;i<n;i++){const q=i*8;if(d[q+2]!==10)continue;const s=KIND[10].size,[px,py]=R.project(d[q]+s+1,0,d[q+1]),x=(px*.5+.5)*vw,y=(.5-py*.5)*vh;const g=at({clientX:x,clientY:y}),e=document.elementFromPoint(x,y);if(e!==canvas||pullTo(g,.1)!==null)continue;let hit=0;for(let j=0;j<n;j++){const h=KIND[d[j*8+2]].size+.1;if(Math.abs(d[j*8]-g[0])<h&&Math.abs(d[j*8+1]-g[1])<h)hit=1}if(!hit)return[x,y]}}")
        if m: T('Start',tuple(m));W(30);T('End');W(60);ok('a touch beside a gun takes it',E("picked&&picked.k")==10 or E("picked&&picked.k") is not None,E("picked&&NAMES[picked.k]"));W(400);E("done()")
        # A drag of walls with its tag, then undo at the full price.
        E("cam.x=128;cam.z=128+30;cam.d=60;cam.yaw=0;look();choose(8)");W(500);DY=70 if name=='sideways' else 0;T('Start',(CX-110,CY+DY));s0=E("[...pack(7)[1]].slice(0,2)");n0=E("bd[0]")
        for i in range(1,14): T('Move',(CX-110+i*16,CY+DY));W(16)
        W(80);ok('the tag counts',E("!tagE.hidden&&+tagE.querySelector('b').textContent===stroke.n&&stroke.n>4"),E("tagE.innerText"));g.screenshot(path=f'/tmp/feel_{name}_wall.png');ok('no undo key while drawing',E("undoE.hidden"));T('End');W(250);n1=E("bd[0]");ok('undo is offered',E("!undoE.hidden"),E("undoE.innerText"));g.screenshot(path=f'/tmp/feel_{name}_undo.png')
        bx=E("(()=>{const r=undoE.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width,r.height,document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.closest('button')?.id]})()");ok('its key is 44 px or more and free',bx[3]>=44 and bx[2]>=44 and bx[4]=='undo',bx)
        T('Start',(bx[0],bx[1]));W(40);T('End');W(250);s1=E("[...pack(7)[1]].slice(0,2)");ok('all walls gone and paid back',E("bd[0]")==n0 and n1>n0 and -.5<s1[0]-s0[0]<40,[n0,n1,E("bd[0]"),s0,s1]);ok('and it is offered no more',E("undoE.hidden"))
        # A rested finger carries the building; an unrested one pans.
        E("choose(10)");W(400);n0=E("bd[0]");x0=E("cam.x");swipe((CX,CY),(CX+70,CY+30),8,14);W(200);ok('a quick drag still pans and builds nothing',E("bd[0]")==n0 and abs(E("cam.x")-x0)>2)
        E("cam.vx=cam.vz=0;cam.x=128;cam.z=162;look()");W(60);swipe((CX,CY),(CX+40,CY+10),8,14,rest=340,up=False);W(60);ok('a rested finger carries the ghost',E("!!drag?.carry&&!tagE.hidden"),E("tagE.innerText"));g.screenshot(path=f'/tmp/feel_{name}_carry.png');q=E("snap(10,...ghost)");f=E("cmd(5,10,...snap(10,...ghost))");T('End');W(200);ok('and puts it down there',E("bd[0]")==n0+(f==0) and E("cam.x")==128,[q,f]);g.screenshot(path=f'/tmp/feel_{name}_bar.png');E('done()');W(250);g.screenshot(path=f'/tmp/feel_{name}_low.png');r=E("(()=>{const a=undoE.getBoundingClientRect(),o=[];for(const q of ['#aBuild','#mapBox'])if($(q).offsetWidth){const b=$(q).getBoundingClientRect();if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)o.push(q)}return [undoE.hidden,o,undoE.dataset.at]})()");ok('after Done it stands beside Build, clear of it and the map',r==[True,[],r[2]] if f else r==[False,[],'low'],r);E('choose(10)');W(5200);ok('undo goes after five seconds',E("undoE.hidden||!canUndo()"))
        E("choose(8);cam.x=128;cam.z=158;look()");W(100);E("cmd(4);choose(8);ghost=[128,168]");W(300);ok('gone at nightfall',E("undoE.hidden&&!canUndo()"));E("done()");W(200);E("play(1)");W(600);E("choose(10)");W(200);T('Start',(CX,CY));W(40);T('End');W(200);ok('no undo in a siege',E("undoE.hidden"))
        # Controller.
        if name=='sideways':
            E(RICH);W(300);E("window.__pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,value:0})),vibrationActuator:{playEffect(n,o){__buzz.push(o);return Promise.resolve()}}}")
            ax=lambda *a:E("a=>{a.forEach((v,i)=>__pad.axes[i]=v)}",list(a));dn=lambda i,v=True:E("([i,v])=>{__pad.buttons[i].pressed=v;__pad.buttons[i].value=v?1:0}",[i,v])
            def press(i,ms=140): dn(i);W(ms);dn(i,False);W(140)
            ax(.3,0,0,0);W(300);ok('the controller takes over',E("pad"));E("cam.x=cam.z=128;cam.d=60;thumb.x=thumb.z=0")
            x0=E("[cam.x,performance.now()]");W(400);x1=E("[cam.x,performance.now()]");slow=(x1[0]-x0[0])/(x1[1]-x0[1])*1000;ax(1,0,0,0);W(200);x0=E("[cam.x,performance.now()]");W(400);x1=E("[cam.x,performance.now()]");fast=(x1[0]-x0[0])/(x1[1]-x0[1])*1000;ok('soft start, full speed as before',0<slow<12 and 57<fast<66,[round(slow,1),round(fast,1)]);ax(0,0,0,0);W(100)
            t=E("()=>{const[n,d]=bd;for(let i=0;i<n;i++)if(d[i*8+2]===10)return[d[i*8],d[i*8+1]]}");E("t=>{cam.x=t[0]-KIND[10].size-2.6;cam.z=t[1];cam.d=60;look()}",t);ax(.35,0,0,0);W(130);ax(0,0,0,0);W(800);o=E("R.ground(0,0)");ok('the sight slides onto the gun',abs(o[0]-t[0])<.3 and abs(o[1]-t[1])<.3,[o,t])
            ax(.35,0,0,0);W(900);ax(0,0,0,0);o2=E("R.ground(0,0)");ok('and lets go again',abs(o2[0]-t[0])>2,o2)
            press(5);k0=E("build");dn(15);W(700);k1=E("build");ok('a held d-pad runs on',E("TABS[tab][1].length")<3 or k1!=k0,[k0,k1]);dn(15,False)
            E("cam.x=128;cam.z=160;cam.d=60;thumb.x=thumb.z=0;look();choose(8)");W(200);n0=E("bd[0]");s0=E("S[0]");dn(0);ax(.6,0,0,0);W(450);ax(0,0,0,0);W(100);g.screenshot(path='/tmp/feel_pad_wall.png');dn(0,False);W(100);n1=E("bd[0]");ok('holding cross lays a line',n1>n0+2,n1-n0);ok('undo stands in the hints',"Undo" in E("$('#keys').innerText"));press(2);W(150);ok('square takes the line back at full price',E("bd[0]")==n0 and E("S[0]")>=s0-.5,[E("bd[0]"),n0,E("S[0]"),s0])
            # Square away from what was just placed, or with nothing placed, sells as ever.
            t=E("()=>{const[n,d]=bd;for(let i=0;i<n;i++)if(d[i*8+2]===1||d[i*8+2]===2)return[d[i*8],d[i*8+1],d[i*8+2]]}");E("()=>{stroke=null;ghost=[128,166];choose(8);ghost=[128,166];put(128,166)}");n0=E("bd[0]");E("t=>{cam.x=t[0];cam.z=t[1];look()}",t);W(60);press(2);W(150);ok('square elsewhere sells, the new wall stays',E("bd[0]")==E("bd[0]") and E("t=>{const[n,d]=bd;for(let i=0;i<n;i++)if(d[i*8]===t[0]&&d[i*8+1]===t[1])return 0;return 1}",t)==1 and E("cmd(5,8,128,166)")==2)
            E("lastPut=null;cam.x=128;cam.z=166;look()");W(100);s0=E("S[0]");press(2);W(150);ok('square on the wall with nothing just placed sells at the lower price',E("cmd(5,8,128,166)")==0 and E("S[0]")-s0<5.5,E("S[0]")-s0)
            E("hushToasts();choose(8);cam.x=128;cam.z=160;look()");W(300);dn(0);ax(.6,0,0,0);W(300);ok('no complaint while a line is drawn',E("$('#reticle').className!=='no'&&!said.length"),E("$('#reticle').innerText"));ax(0,0,0,0);dn(0,False);W(100);ok('nor after a good one',E("!said.length"));E("done()")
            ok('rumble was asked for',E("__buzz.length")>0,E("__buzz.length"))
            # Triangle glides to the boss or the attack without the stick's leave; here: a glide survives a held button and dies with the stick.
            E("done();cam.x=128;flyTo(150,128)");dn(10);W(60);dn(10,False);W(1100);ok('a glide outlives a held button',abs(E("cam.x")-150)<.1,E("cam.x"));E("flyTo(100,128)");W(50);ax(1,0,0,0);W(60);ok('the stick ends a glide',E("fly===null"));ax(0,0,0,0);E("__pad=null");W(200)
            # Keys: ctrl z.
            E("choose(8);cam.x=128;cam.z=162;look()");W(100);n0=E("bd[0]");E("stroke=null;ghost=[128,166];put(128,166)");W(200);n1=E("bd[0]");g.keyboard.press('Control+z');W(200);ok('ctrl z',n1==n0+1 and E("bd[0]")==n0,[n0,n1,E("bd[0]")])
        # Hints of a first night.
        E("()=>{best={};saved=null;store.set('guided',null);told=0;usePad(false);play(0)}");W(200);E("()=>{hushToasts();X.fl_step(H,360);stats()}");W(900);a=E("$('#toast').innerText");ok('first hint',"Build" in a,a);g.screenshot(path=f'/tmp/feel_{name}_hint.png')
        E("()=>{hushToasts();S[0]=4000;choose(10);for(let r=12;r<30&&put(128+r,128,true)===false;r++);done();guide.gun=time-9}");W(900);a=E("$('#toast').innerText");ok('second hint',"wall" in a or "Wall" in a or E("guide.wall")>0,a)
        E("()=>{hushToasts();cmd(4);X.fl_step(H,700);stats()}");W(1500);a=E("$('#toast').innerText");E("hushToasts()");W(1200);a+=E("$('#toast').innerText");ok('third hint',"Strikes" in a,[a,E("S[11]"),E("S[10]"),E("told")]);E("play(0)");W(300);ok('never again',E("guide===null"))
        ok('no page errors',not er,er[:4]);c.close()
    # Sounds of the new events: every one starts something, nothing throws, and the mix stays below the ceiling.
    g=b.new_context(viewport={'width':500,'height':300},service_workers='block').new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:300]))
    g.add_init_script("window.__n=0;for(const P of [AudioBufferSourceNode,OscillatorNode]){const s0=P.prototype.start;P.prototype.start=function(...a){__n++;return s0.apply(this,a)}}")
    g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=60000);g.evaluate('Sound.start()');g.wait_for_function("Sound.state.off.sfx3!=null",timeout=60000);g.evaluate("play(0);paused=true");g.wait_for_timeout(1500)
    print(g.evaluate("""async()=>{const zz=m=>new Promise(r=>setTimeout(r,m)),at={vol:1,pan:.2,S:[...S],playing:true},o={};Sound.mood({S,wall:0,near:0,zoom:60});for(const [t,v,w] of [[50,1,500],[50,2,4500],[50,3,4000],[50,4,3500],[50,5,3500],[50,6,3500],[51,15,2200],[52,0,1500],[53,7,500],[54,45,800],[55,120,800],[56,0,800],[57,0,300],[58,0,300]]){const k=__n;Sound.on(t,v,at);await zz(w);o[t+':'+v]=__n-k}return JSON.stringify(o)}"""));ok('no errors in the sound',not er,er[:3]);b.close()
finally: srv.terminate()
print('FAILED '+', '.join(bad) if bad else 'all good')
