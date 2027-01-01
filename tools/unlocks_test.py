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
    def frames(k=3): n=E('frames');g.wait_for_function(f'frames>={n+k}',timeout=30000)
    def press(i,ms=90): # held until the page has drawn with it, however busy the machine is
        E('i=>{__pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:18},(_,j)=>({pressed:j===i,value:j===i?1:0}))}}',i);frames(2);W(min(ms,120));E('__pad.buttons.forEach(b=>{b.pressed=false;b.value=0})');frames();W(ms)
    def dawn():
        d=E('S[8]')
        for i in range(60):
            E('__game.step(300)');W(120)
            if E('S[8]')>d or E('ended'): break
        W(300)
    # The purse of a player from the days of fifteen rewards. Nothing in it may lock again, and the bar stands where it stood.
    AT=[5,35,75,125,185,250,325,410,500,600,710,830,960,1100,1250,1410,1580,1760,1950,2150,2360,2580,2810,3050,3300,3560,3830,4110,4400,4700];OLD=[0,13,2,4,9,1,12,3,5,14,11,6,10,15,8]
    def put(k,v): E("([k,v])=>v===null?localStorage.removeItem('floodlight-'+k):localStorage.setItem('floodlight-'+k,v)",[k,v])
    def bits(n): return {b for b in range(31) if n>>b&1}
    def migrate():
        import json
        for v in(0,4,5,84,600,1250,1900,5000):
            put('unlocks2',None);put('unlocks',json.dumps({'pts':v,'seen':v,'save':{'id':'run1','paid':17}}));q=E("(()=>{const o=readPurse();return {...o,open:GIFTS.reduce((b,g)=>b|(g.at<=o.pts?1<<g.bit:0),0),span:giftSpan(o.pts),first:GIFTS.map(g=>g.bit)}})()")
            had={b for a,b in zip(AT,OLD) if a<=v};p=min(v,1250)*6+max(0,v-1250);n=sum(a*6<=p for a in AT);lo=AT[n-1]*6 if n else 0;span=(p-lo)/(AT[n]*6-lo) if n<30 else 1
            ok(f'old purse of {v}: all of it still open',had<=bits(q['open']) and len(bits(q['open']))==n,sorted(had));ok(f'old purse of {v}: points, bar, run and order',q['pts']==p and q['seen']==p and abs(q['span']-span)<1e-6 and q['save']=={'id':'run1','paid':17} and q['first'][:len(had)]==[b for b in OLD if b in had] and sorted(q['first'])==sorted({*OLD,*q['first']}) and len(set(q['first']))==30,(q['pts'],round(q['span'],3)))
        # In a real reload, once only, with what comes after it.
        put('unlocks2',None);put('unlocks',json.dumps({'pts':600,'seen':600,'save':None}));put('setup','{"diff":1,"post":2}');go();ok('600 points: ten open after the update',E('GIFTS.filter(g=>g.at<=purse.pts).length')==10 and E('purse.pts')==3600 and E('game.post')==2);W(1500)
        ok('one calm line says so','Everything you had is still yours' in E("document.querySelector('#toast').innerText"),E("document.querySelector('#toast').innerText"));W(3200);go();W(1700);ok('only once',E('purse.pts')==3600 and E("document.querySelector('#toast').innerText")=='')
        ok('the next one comes from the new line',E('nextGift().bit')==21,E('nextGift().name'));E('purse.pts+=900;keepPurse()');own=E('opened()');go();ok('and stays open over a reload',E('opened()')==own and E('purse.pts')==4500)
        # An old page in another tab goes on writing the old purse: its points are taken in, and nothing of the new one goes.
        put('unlocks',json.dumps({'pts':720,'seen':720,'save':None}));go();ok('points from a tab with the old page',E('purse.pts')==4500+720 and bits(own)<=bits(E('opened()')) and 11 in bits(E('opened()')),E('purse.pts'))
        put('unlocks',json.dumps({'pts':1900,'seen':1900}));put('unlocks2',None);go();ok('leftover points open nothing new by themselves',len(bits(E('opened()')))==15 and E('purse.pts')==8150,E('purse.pts'));put('unlocks2',None);put('unlocks',json.dumps({'pts':720,'seen':720}));go()
        # A second tab with the new page: neither takes anything from the other.
        t=c.new_page();t.goto(f'http://localhost:{port}/',wait_until='commit');t.wait_for_function('window.__game',timeout=120000);t.evaluate('__game.scale=.1;purse.pts+=1000;keepPurse();1');a=t.evaluate('purse.pts');o=t.evaluate('opened()');W(600);ok('the first tab hears of it',E('purse.pts')==a);E('purse.pts+=10;keepPurse();1');go();ok('two tabs keep the most',E('purse.pts')==a+10 and bits(o)<=bits(E('opened()')))
        t.evaluate('dropUnlocks()');W(600);ok('a reset reaches the other tab',E('purse.pts')==0);E('keepPurse()');go();ok('and stays a reset',E('purse.pts')==0 and E('opened()')==0);t.close()
        # Half written or broken.
        for name,v2,want in(('no points but a list','{"v":2,"own":[0,13,21]}',{0,13,21}),('points without a list','{"v":2,"pts":1000}',{0,13,21,2}),('nonsense','{"v":2,"pts":"x","own":[99,"a",null,21],"save":7,"era":{}}',{21}),('cut off','{"v":2,"pts":10',set())):
            put('unlocks',None);put('unlocks2',v2);go();ok('broken purse, '+name,want<=bits(E('opened()')) and len(E('GIFTS'))==30,(E('purse.pts'),sorted(bits(E('opened()')))))
        put('unlocks',json.dumps({'pts':130,'seen':130}));put('unlocks2','{"v":2,"p');go();ok('a broken new purse falls back on the old one',{0,13,2,4}<=bits(E('opened()')) and E('purse.pts')==780)
        # A dawn save from before the update plays on with what it had, though the purse is gone.
        put('unlocks',None);put('unlocks2',None);put('setup',None);go();E('game.open=63;play(0);keep();S=[...pack(7)[1]]');E('game.open=0;play(0,saved)');W(300);ok('a dawn save keeps its own unlocks',E('openBits()')==63 and E('TABS[4][1].includes(18)'));E('title()');put('save',None)
    go();ok('starts empty',E('purse.pts')==0 and E('game.open')==0)
    # Leaving before a night pays nothing.
    E('play(0)');W();E('menu()');W(300);E("[...document.querySelectorAll('#pRow button')].pop().click()");W(400)
    if E("!document.querySelector('#ask').hidden"): E("document.querySelector('#askRow .warn').click()");W(300)
    ok('nothing for leaving at once',E('purse.pts')==0)
    # A night held pays at dawn; the same dawn played again does not.
    E('play(0);for(let i=0;i<9;i++)X.fl_cmd(H,0,10,128+Math.cos(S[52])*21+(i%3)*4-4,128+Math.sin(S[52])*21+(i/3|0)*4-4,0,0);cmd(4)');W(300);dawn();a=E('purse.pts');ok('a dawn pays',a>=18,a);ok('six times slower: the first reward is not there yet',E('game.open')==0 and E('GIFTS[0].at')==30 and E('GIFTS[29].at')==28200)
    E('play(0,saved)');W();E('cmd(4)');W(200);E('__game.step(60)');W(200);E('keepBest();payRun()');z=E('purse.pts');ok('same dawn again pays nothing',z==a,(a,z))
    go();ok('points survive a reload',E('purse.pts')==a);E('play(0,saved)');W();E('payRun()');ok('continue after reload pays nothing',E('purse.pts')==a)
    E('for(const id of [0])for(let b=0;b<1;b++);S=[...pack(7)[1]];finish(false)');W(3600);z=E('purse.pts');ok('losing right after pays nothing twice',z==a,(a,z));ok('end screen shows the points',E("document.querySelector('#pMore .earn').innerText.includes('points')"),E("document.querySelector('#pMore .earn').innerText"))
    E("title()");W()
    # A lost first night still pays the smallest sum, on a fresh start.
    E("localStorage.clear()");go();E('play(0)');W(300);E('cmd(4);S=[...pack(7)[1]];finish(false)');W(2500);ok('a lost first night pays',E('purse.pts')>=5,E('purse.pts'));ok('and names what comes next',"Cryo" in E("document.querySelector('#pMore .earn').innerText"))
    E("purse.pts=purse.seen=24;play(0)");W(300);E('cmd(4);S=[...pack(7)[1]];finish(false)');W(2500);ok('the run that reaches it opens it',E('game.open&1')==1 and 'Unlocked' in E("document.querySelector('#pMore .earn').innerText"))
    migrate()
    # Broken storage
    E("localStorage.clear();localStorage.setItem('floodlight-unlocks','{\"pts\":\"x\",\"seen\":1e99,\"save\":5}');localStorage.setItem('floodlight-setup','{\"diff\":9,\"post\":3}')");go();ok('broken storage is read safely',E('purse.pts')==0 and E('game.diff')==1 and E('game.post')==0)
    # Controller: title -> change -> hard -> quarry -> start.
    E("purse.pts=purse.seen=28200;purse.news=0;game.open=opened();title()");W();press(0,150) if False else None
    E("usePad(true)");press(13);E("hold(document.querySelector('#menu .tune'))");press(0,700);ok('controller opens the choice',E("!document.querySelector('#new').hidden"))
    press(5);ok('R1 raises the difficulty',E('game.diff')==2);press(13);press(13);press(15);press(0);ok('controller picks a post',E('game.post')>0,E('game.post'))
    p0=E('game.post');press(13);press(13);ok('focus reaches start',E("sel&&sel.dataset.n")=='0' or E("sel&&sel.dataset.n")=='1');E("hold(document.querySelector('#new [data-n=\"0\"]'))");press(0,700);ok('starts hard at the post',E('playing')and E('S[67]')==2 and E('S[68]')==p0)
    E('cmd(4)');W(300);seen=set()
    for i in range(8): press(7,300);seen.add(E('strike'))
    ok('controller reaches all seven strikes',seen=={0,1,2,3,4,5,6},seen)
    press(1);E('usePad(false);__pad=null');g.keyboard.press('i');W(200);ok('key i is napalm',E('strike')==4);g.keyboard.press('o');W(200);ok('key o is the decoy',E('strike')==5);g.keyboard.press('p');W(200);ok('key p is the gunship',E('strike')==6 and not E('paused'));g.keyboard.press('Escape')
    E('()=>{cmd(4)}');W(600);g.locator('#aStrike').click();W(400)
    r=E("[...document.querySelectorAll('#strikes button')].filter(b=>!b.hidden).map(b=>{const r=b.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})");d=E("(()=>{const r=document.querySelector('#acts').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})()")
    ok('seven strikes clear of the buttons at 667x375',len(r)==7 and all(q[2]<=d[0] or q[3]<=d[1] for q in r) and all(q[2]-q[0]>=44 and q[3]-q[1]>=44 for q in r),(r[-1],d))
    go();ok('the choice is remembered',E('game.diff')==2);print('page errors',er[:5]);er and bad.append('errors');b.close()
finally: srv.terminate()
print('FAILED '+', '.join(bad) if bad else 'all good')
