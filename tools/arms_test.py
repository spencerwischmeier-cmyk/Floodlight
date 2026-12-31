# Plays through gun upgrades and traps by touch, mouse, keyboard and controller, on three phone sizes: PORT=8166 python3 tools/arms_test.py
import subprocess,sys,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));port=os.environ.get('PORT','8166');GPU=os.environ.get('GPU');bad=[]
def ok(n,v,*x): print('ok  ' if v else 'FAIL',n,*x,flush=True); v or bad.append(n)
sys.argv=[sys.argv[0]]
GIVE="window.give=(a,b)=>{const [n,d]=pack(10),v=[...d.subarray(0,n)];v[2]=a;v[3]=b;const p=X.blood_alloc(n*4,16)>>>0;mem(p,n).set(v);X.fl_load(H,p,n);X.blood_free(p,n*4);S=[...pack(7)[1]]};window.lv=()=>[...pack(15)[1].slice(0,pack(5)[0])].reduce((a,b)=>a+b,0);window.nb=()=>pack(5)[0];window.scr=(x,z)=>{look();const [a,b]=R.project(x,0,z);return [(a*.5+.5)*vw,(.5-b*.5)*vh]}"
srv=subprocess.Popen(['python3','-m','http.server',port,'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-gpu-blocklist']+(['--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'] if GPU else ['--use-angle=swiftshader','--enable-unsafe-swiftshader']))
    for w,h in ((844,390),(667,375),(393,760)):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,service_workers='block',has_touch=True);g=c.new_page();er=[];E=g.evaluate;W=g.wait_for_timeout
        g.on('pageerror',lambda e:er.append(str(e)[:300]));g.add_init_script('window.__pad=null;navigator.getGamepads=()=>[window.__pad];')
        g.goto(f'http://localhost:{port}/?lite',wait_until='commit');g.wait_for_function('window.__game',timeout=120000);E('()=>{__game.scale=.2;'+GIVE+'}')
        E('()=>{game.open=3;__game.play(0);give(4000,400);cmd(0,10,136,106);cmd(4);__game.step(500);cam.x=128;cam.z=112;cam.d=70}');g.wait_for_function('frames>40',timeout=60000);W(900);tag=f'{w}x{h}'
        x,y=E('scr(128,106)');g.touchscreen.tap(x,y);W(500);ok(tag+' tap picks the gun',E('picked&&picked.k')==10,round(x),round(y),E('(a)=>{const e=document.elementFromPoint(a[0],a[1]);return e&&(e.id||e.className)}',[x,y]))
        r=E("(()=>{const q=s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left,r.right,r.width,r.height]};return [q('#raise'),q('#act'),document.querySelector('#info').getBoundingClientRect().height]})()");ok(tag+' buttons big and apart',r[0][2]>=44 and r[0][3]>=44 and r[1][2]>=44 and r[1][0]-r[0][1]>60,[round(v) for q in r[:2] for v in q],round(r[2]))
        s0=E('S[0]');g.locator('#raise').click();W(400);ok(tag+' one press raises one gun',E('lv()')==1 and E('S[0]')<s0-50)
        bx=g.locator('#raise').bounding_box();g.mouse.move(bx['x']+20,bx['y']+20);g.mouse.down();W(900);g.mouse.up();W(400);ok(tag+' hold raises all of the kind',E('lv()')==3,E('lv()'))
        for _ in range(3): g.locator('#raise').click();W(250)
        ok(tag+' top level stays, nothing sold',E('nb()')==E('bd[0]') and E('picked&&picked.lv')==2 and g.locator('#raise .top').count()==1)
        g.screenshot(path=f'/tmp/arms_{tag}_top.png')
        E('()=>{give(30,1);pick(128,150)}');W(400);ok(tag+' says what is missing','Need' in g.locator('#raise').inner_text(),g.locator('#raise').inner_text().replace('\n',' '));n=E('lv()');g.locator('#raise').click();W(300);ok(tag+' and does not take it',E('lv()')==n)
        # wire along a line, by one finger
        E('()=>{give(4000,400);done();cam.x=128;cam.z=88;cam.d=60;choose(17)}');W(300);x,y=E('scr(114,84)');x2,y2=E('scr(136,84)');x=max(x,20);x2=min(x2,w-20);g.mouse.move(x,y);g.mouse.down();[(g.mouse.move(x+(x2-x)*i/6,y),W(60)) for i in range(1,7)];g.mouse.up();W(300);n=E('S[85]');ok(tag+' wire drags into a line',n>=6,n)
        E('()=>{choose(16)}');W(200);x,y=E('scr(114,78)');x2,y2=E('scr(136,78)');x=max(x,20);x2=min(x2,w-20);g.mouse.move(x,y);g.mouse.down();[(g.mouse.move(x+(x2-x)*i/8,y),W(60)) for i in range(1,9)];g.mouse.up();W(300);m=E('S[85]')-n;ok(tag+' mines drag with gaps',2<=m<=7,m)
        E("()=>{ghost=[128,27]}");g.wait_for_function("document.querySelector('#info').innerText.includes('96 m')||(window.__q=(window.__q||0)+1)>60");ok(tag+' too far says why','96 m' in g.locator('#info').inner_text(),g.locator('#info').inner_text().replace('\n',' ')[:80]);ok(tag+' placing bar is slim',E("document.querySelector('#info').offsetHeight")<=76,E("document.querySelector('#info').offsetHeight"))
        E('()=>{done()}');x,y=E('(()=>{const t=pack(14)[1];return scr(t[8],t[9])})()');n=E('S[85]');g.touchscreen.tap(x,y);W(400);ok(tag+' tap picks a trap',E('picked&&picked.trap')==1);g.locator('#act').click();W(400);ok(tag+' and sells it',E('S[85]')==n-1)
        E('()=>{const t=pack(14)[1];pick(t[8],t[9])}');W(300);n=E('S[85]');bx=g.locator('#act').bounding_box();g.mouse.move(bx['x']+20,bx['y']+20);g.mouse.down();W(900);g.mouse.up();W(400);ok(tag+' hold clears the row',E('S[85]')<n-2,n,E('S[85]'))
        k=E('S[85]');L=E('lv()');E('()=>{keep();play(0,saved)}');W(500);ok(tag+' a save keeps traps and levels',E('S[85]')==k and E('lv()')==L,k,L)
        for t in (3,4):
            E(f'()=>{{tab={t};drawItems();dock(true)}}');W(250);q=E("[...document.querySelectorAll('#items button')].map(b=>{const r=b.getBoundingClientRect();const s=b.querySelector('span').getBoundingClientRect(),e=b.querySelector('em').getBoundingClientRect();return [r.left,r.right,r.height,r.width,s.width-r.width,e.width-r.width,r.bottom]})")
            ok(f'{tag} tab {t}: all {len(q)} cards on screen, words inside',all(a>=0 and z<=w and hh>=44 and ww>=44 and sw<=0 and ew<=0 and bt<=h for a,z,hh,ww,sw,ew,bt in q),[round(v,1) for v in q[0]],round(max(max(v[4],v[5]) for v in q),1));g.screenshot(path=f'/tmp/arms_{tag}_tab{t}.png')
        # controller
        P=lambda *on:E('(on)=>{window.__pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:18},(_,j)=>({pressed:on.includes(j),value:on.includes(j)?1:0}))}}',list(on))
        def tap(i,ms=260): P(i);W(ms);P();W(260)
        E('()=>{done();game.open=0;play(0);give(4000,400);cmd(0,10,136,150);cmd(4);__game.step(500);cam.x=128;cam.z=150;cam.d=66;cam.yaw=0}');P();W(200);tap(9+1);W(200);E('()=>{setSpeed(1);cam.x=128;cam.z=150}');W(200);tap(0);ok(tag+' cross picks',E('picked&&picked.k')==10);tap(0);ok(tag+' cross again raises',E('lv()')==1);tap(0,1000);ok(tag+' cross held raises all',E('lv()')>=3,E('lv()'));ok(tag+' hints',True,g.locator('#keys').inner_text().replace('\n',' '));g.screenshot(path=f'/tmp/arms_{tag}_pad.png')
        n=E('nb()');tap(2);ok(tag+' square sells',E('nb()')==n-1)
        E('()=>{cam.z=86;cam.x=120;choose(17)}');W(200);P(0);W(200);E("()=>{let i=0;window.__t=setInterval(()=>{cam.x+=1;if(++i>14)clearInterval(__t)},50)}");W(1100);P();W(200);ok(tag+' cross held lays wire',E('S[85]')>=5,E('S[85]'))
        E('done()');W(100);tap(0);ok(tag+' cross picks wire',bool(E('picked&&picked.trap')));n=E('S[85]');tap(2,1000);ok(tag+' square held clears wire',E('S[85]')<n-2,E('S[85]'))
        ok(tag+' no errors',not er,er[:3]);c.close()
    # Mouse and keyboard
    c=b.new_context(viewport={'width':1440,'height':900},service_workers='block');g=c.new_page();er=[];E=g.evaluate;W=g.wait_for_timeout;g.on('pageerror',lambda e:er.append(str(e)[:300]))
    g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=120000);E('()=>{__game.scale=.2;'+GIVE+'}');E('()=>{game.open=15;__game.play(0);give(4000,400);cmd(0,10,136,106);cam.x=128;cam.z=112;cam.d=70}');W(1200)
    x,y=E('scr(128,106)');g.mouse.move(x-3,y);g.mouse.move(x,y);W(200);g.keyboard.press('r');W(300);ok('desk R raises the gun under the pointer',E('lv()')==1);g.keyboard.press('Shift+R');W(300);ok('desk shift R raises all',E('lv()')==3,E('lv()'));g.screenshot(path='/tmp/arms_desk_gun.png')
    g.keyboard.press('Escape');W(200);ok('desk escape closes the panel',E("document.querySelector('#info').hidden"));g.keyboard.press('5');W(200);g.keyboard.press('h');W(200);ok('desk key H takes the rockets',E('build')==19,E('build'));g.keyboard.press('4');g.keyboard.press('b');W(200);ok('desk key B takes the wire',E('build')==17,E('build'))
    x,y=E('scr(118,82)');x2,y2=E('scr(138,82)');g.mouse.move(x,y);W(200);g.screenshot(path='/tmp/arms_desk_wire.png');g.mouse.down();[(g.mouse.move(x+(x2-x)*i/8,y),W(50)) for i in range(1,9)];g.mouse.up();W(200);ok('desk wire by mouse',E('S[85]')>=8,E('S[85]'));ok('desk no errors',not er,er[:3]);c.close()
    b.close()
finally: srv.terminate()
print('all good' if not bad else f'{len(bad)} failed: {bad}')
