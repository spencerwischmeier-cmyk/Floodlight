# Points and unlocks in a real page: paid once, kept over reloads, choices by touch, keys and controller. PORT=8165 python3 tools/unlocks_test.py
import subprocess,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));port=os.environ.get('PORT','8165');bad=[]
def ok(n,c,x=''): print('ok  ' if c else 'FAIL',n,x); c or bad.append(n)
srv=subprocess.Popen(['python3','-m','http.server',port,'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    c=b.new_context(viewport={'width':667,'height':375},has_touch=True,service_workers='block');g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:300]))
    g.add_init_script('window.__pad=null;navigator.getGamepads=()=>[window.__pad];')
    def go(): g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=120000);g.evaluate('__game.scale=.2');g.wait_for_timeout(900)
    E=g.evaluate;W=lambda t=500:g.wait_for_timeout(t)
    def press(i,ms=250): E('i=>{__pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:18},(_,j)=>({pressed:j===i,value:j===i?1:0}))}}',i);W(ms);E('__pad.buttons.forEach(b=>{b.pressed=false;b.value=0})');W(ms)
    def dawn():
        d=E('S[8]')
        for i in range(60):
            E('__game.step(300)');W(120)
            if E('S[8]')>d or E('ended'): break
        W(300)
    go();ok('starts empty',E('purse.pts')==0 and E('game.open')==0)
    # Leaving before a night pays nothing.
    E('play(0)');W();E('menu()');W(300);E("[...document.querySelectorAll('#pRow button')].pop().click()");W(400)
    if E("!document.querySelector('#ask').hidden"): E("document.querySelector('#askRow .warn').click()");W(300)
    ok('nothing for leaving at once',E('purse.pts')==0)
    # A night held pays at dawn; the same dawn played again does not.
    E('play(0);for(let i=0;i<9;i++)X.fl_cmd(H,0,10,128+Math.cos(S[52])*21+(i%3)*4-4,128+Math.sin(S[52])*21+(i/3|0)*4-4,0,0);cmd(4)');W(300);dawn();a=E('purse.pts');ok('a dawn pays',a>=18,a);ok('first reward earned',E('game.open&1')==1)
    E('play(0,saved)');W();E('cmd(4)');W(200);E('__game.step(60)');W(200);E('keepBest();payRun()');z=E('purse.pts');ok('same dawn again pays nothing',z==a,(a,z))
    go();ok('points survive a reload',E('purse.pts')==a);E('play(0,saved)');W();E('payRun()');ok('continue after reload pays nothing',E('purse.pts')==a)
    E('for(const id of [0])for(let b=0;b<1;b++);S=[...pack(7)[1]];finish(false)');W(3600);z=E('purse.pts');ok('losing right after pays nothing twice',z==a,(a,z));ok('end screen shows the points',E("document.querySelector('#pMore .earn').innerText.includes('points')"),E("document.querySelector('#pMore .earn').innerText"))
    E("title()");W()
    # A lost first night still pays the smallest sum, on a fresh start.
    E("localStorage.clear()");go();E('play(0)');W(300);E('cmd(4);S=[...pack(7)[1]];finish(false)');W(2500);ok('a lost first night opens the first reward',E('GIFTS[0].at<=purse.pts'),E('purse.pts'));ok('and says so',"Cryo" in E("document.querySelector('#pMore .earn').innerText"))
    # Broken storage
    E("localStorage.setItem('floodlight-unlocks','{\"pts\":\"x\",\"seen\":1e99,\"save\":5}');localStorage.setItem('floodlight-setup','{\"diff\":9,\"post\":3}')");go();ok('broken storage is read safely',E('purse.pts')==0 and E('game.diff')==1 and E('game.post')==0)
    # Controller: title -> change -> hard -> quarry -> start.
    E("purse.pts=purse.seen=2000;game.open=opened();title()");W();press(0,150) if False else None
    E("usePad(true)");press(13);E("hold(document.querySelector('#menu .tune'))");press(0,700);ok('controller opens the choice',E("!document.querySelector('#new').hidden"))
    press(5);ok('R1 raises the difficulty',E('game.diff')==2);press(13);press(15);press(0);ok('controller picks a post',E('game.post')>0,E('game.post'))
    p0=E('game.post');press(13);ok('focus reaches start',E("sel&&sel.dataset.n")=='0' or E("sel&&sel.dataset.n")=='1');E("hold(document.querySelector('#new [data-n=\"0\"]'))");press(0,700);ok('starts hard at the post',E('playing')and E('S[67]')==2 and E('S[68]')==p0)
    E('cmd(4)');W(300);seen=set()
    for i in range(7): press(7,200);seen.add(E('strike'))
    ok('controller reaches all six strikes',seen=={0,1,2,3,4,5},seen)
    press(1);E('usePad(false);__pad=null');g.keyboard.press('i');W(200);ok('key i is napalm',E('strike')==4);g.keyboard.press('o');W(200);ok('key o is the decoy',E('strike')==5);g.keyboard.press('Escape')
    E('()=>{cmd(4)}');W(600);g.locator('#aStrike').click();W(400)
    r=E("[...document.querySelectorAll('#strikes button')].filter(b=>!b.hidden).map(b=>{const r=b.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})");d=E("(()=>{const r=document.querySelector('#acts').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})()")
    ok('six strikes clear of the buttons at 667x375',len(r)==6 and all(q[2]<=d[0] or q[3]<=d[1] for q in r) and all(q[2]-q[0]>=44 and q[3]-q[1]>=44 for q in r),(r[-1],d))
    go();ok('the choice is remembered',E('game.diff')==2);print('page errors',er[:5]);er and bad.append('errors');b.close()
finally: srv.terminate()
print('FAILED '+', '.join(bad) if bad else 'all good')
