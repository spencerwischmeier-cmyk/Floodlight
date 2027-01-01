# The thirty unlocks on four phone sizes: every card, strike, post and reward can be reached by finger, key and controller, and the new buildings say what they do. PORT=8167 python3 tools/thirty_test.py
import subprocess,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));port=os.environ.get('PORT','8167');GPU=os.environ.get('GPU');bad=[]
def ok(n,c,*x): print('ok  ' if c else 'FAIL',n,*x,flush=True); c or bad.append(n)
SETUP="""window.give=(a,b)=>{const [n,d]=pack(10),v=[...d.subarray(0,n)];v[2]=a;v[3]=b;const p=X.blood_alloc(n*4,16)>>>0;mem(p,n).set(v);X.fl_load(H,p,n);X.blood_free(p,n*4);S=[...pack(7)[1]]};
window.near=(k,x,z)=>{for(let r=0;r<40;r+=2)for(let a=0;a<24;a++){const q=snap(k,x+Math.cos(a/24*6.283)*r,z+Math.sin(a/24*6.283)*r);if(!cmd(5,k,...q))return q}};
window.all=()=>{purse.pts=purse.seen=28200;purse.news=0;game.open=opened();game.post=0};
window.inside=q=>[...document.querySelectorAll(q)].filter(e=>e.offsetParent).map(e=>{const r=e.getBoundingClientRect(),m=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);return {w:r.width,h:r.height,hit:e.contains(m),t:e.innerText.replace(/\\n/g,' '),cut:[...e.querySelectorAll('span,em')].some(c=>c.scrollWidth>c.clientWidth+1||c.getBoundingClientRect().right>r.right+1)}})"""
srv=subprocess.Popen(['python3','-m','http.server',port,'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-gpu-blocklist']+(['--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'] if GPU else ['--use-angle=swiftshader','--enable-unsafe-swiftshader']))
    for w,h in ((375,667),(390,844),(844,390),(667,375)):
        c=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,service_workers='block');g=c.new_page();er=[];E=g.evaluate;W=g.wait_for_timeout;t=f'{w}x{h}';cdp=c.new_cdp_session(g)
        g.on('pageerror',lambda e:er.append(str(e)[:300]));g.add_init_script('window.__pad=null;navigator.getGamepads=()=>[window.__pad];');g.goto(f'http://localhost:{port}/?lite',wait_until='commit');g.wait_for_function('window.__game',timeout=120000);E('()=>{__game.scale=.15;'+SETUP+'}')
        def press(i,ms=340): E('i=>{__pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:18},(_,j)=>({pressed:j===i,value:j===i?1:0}))}}',i);W(ms);E('__pad.buttons.forEach(b=>{b.pressed=false;b.value=0})');W(ms)
        def swipe(x,y,dy): # a finger on the glass, moved and lifted
            f=lambda k,q:cdp.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[{'x':x,'y':q}] if k!='touchEnd' else []});f('touchStart',y)
            for i in range(1,9): f('touchMove',y+dy*i/8);W(16)
            f('touchEnd',0);W(350)
        # The rail: the next reward in view at the start, all thirty by finger and by controller.
        for pts in(0,1500,12000,28200):
            E(f'title();purse.pts=purse.seen={pts};purse.news=0;unlocks()');W(250);q=E("(()=>{const r=document.querySelector('#rail').getBoundingClientRect(),b=(document.querySelector('#rail .next')||document.querySelector('#rail [data-g=\"29\"]')).getBoundingClientRect();return [b.top>=r.top-1&&b.bottom<=r.bottom+1,r.height,b.width,b.height]})()");ok(f'{t} next reward in view at {pts}',q[0] and q[2]>=44 and q[3]>=44,[round(v) for v in q[1:]])
        E('title();purse.pts=purse.seen=0;unlocks()');W(300);x,y=E("(()=>{const r=document.querySelector('#rail').getBoundingClientRect();return [(r.left+r.right)/2,(r.top+r.bottom)/2+40]})()")
        for _ in range(6): swipe(x,y,-110)
        r=E("inside('#rail [data-g=\"29\"]')[0].hit");ok(t+' a finger slides the rail to the last one',r,E("document.querySelector('#rail').scrollTop"));g.tap('#rail [data-g="29"]');ok(t+' and a tap shows it',E("document.querySelector('#unlInfo b').innerText===GIFTS[29].name"))
        E('hold(document.querySelector("#rail .next"))');[press(13,260) for _ in range(6)];ok(t+' controller walks down the rail',E("+sel.dataset.g>=25&&inside('#rail .sel,#rail :focus')[0].hit"),E("sel.dataset.g"));E('usePad(false);__pad=null')
        # Six posts and the two start buttons.
        E('title();all();newGame()');W(300);q=E("[...document.querySelectorAll('#newPost button,#new .row button')].map((b,i)=>{b.scrollIntoView({block:'nearest'});return inside('#newPost button,#new .row button')[i]})");ok(t+' six posts and both buttons',len(q)==8 and all(v['hit'] and v['h']>=44 for v in q),[v['t'][:12] for v in q if not v['hit']]);E("document.querySelector('#newPost [data-p=\"5\"]').click()");ok(t+' observation post can be picked',E('game.post')==5);E('setup("post",0)')
        # Cards: twelve guns, five works, all on the screen at once.
        E('play(0);give(9000,2000)');W(900);g.tap('#aBuild');W(300)
        for tab,n in((2,5),(5,12)):
            g.tap(f'#tabs button:nth-child({tab})');W(250);q=E("inside('#items button')");ok(f'{t} {n} cards in reach',len(q)==n and all(v['hit'] and v['w']>=44 and v['h']>=44 and not v['cut'] for v in q),[v['t'] for v in q if not v['hit'] or v['cut']],[round(q[0]['w']),round(q[0]['h'])])
        g.tap('#items [data-b="25"]');ok(t+' a tap on the last card takes it',E('build')==25);E('done()')
        for i,k in enumerate('zxcvbghftm,.'): g.keyboard.press('5');g.keyboard.press(k);(E('build')==E(f'TABS[4][1][{i}]')) or bad.append(f'{t} key {k}')
        E('done()');press(5);E('tab=4;drawItems();choose(10)');seen=set()
        for _ in range(12): press(15,110);seen.add(E('build'))
        ok(t+' controller walks all twelve',len(seen)==12,seen);press(1);E('usePad(false);__pad=null;done()')
        # Larger text on the lowest window: what does not fit slides.
        E("opts.big=true;keepOpts();tab=4;drawItems();dock(true)");W(300);E("document.querySelector('#items button:last-child').scrollIntoView({block:'nearest'})");ok(t+' last card with larger text',E("inside('#items button:last-child')[0].hit"));E("opts.big=false;keepOpts();done()")
        # Each new building: placed, picked, and its panel in numbers.
        E('game.open=opened();play(0);give(30000,9000);for(let i=0;i<3;i++)cmd(0,7,...near(7,120,128));for(let i=0;i<3;i++)cmd(0,2,...near(2,136,128))');W(300);at={}
        for k in(10,20,21,22,23,25,24,26):
            q=E(f'(()=>{{const q=near({k},128,104);const r=cmd(0,{k},...q);return [r,...q]}})()');at[k]=q[1:];W(150);E(f'pick({q[1]},{q[2]})');W(250);s=g.inner_text('#info').replace('\n',' ');ok(f'{t} {k} stands and speaks',q[0]==0 and E('picked&&picked.k')==k and 'NaN' not in s and 'undefined' not in s,s[:120])
            e=E("(()=>{const r=document.querySelector('#info').getBoundingClientRect();return [r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,[...document.querySelectorAll('#info b,#info small')].every(c=>c.scrollWidth<=c.clientWidth+1||getComputedStyle(c).display==='inline')]})()");ok(f'{t} {k} panel fits',all(e),e)
        x,z=at[24];n=E(f'(()=>{{const q=near(24,{x},{z});choose(24);ghost=q;const F={{rings:[]}};for(const f of MORE.over)try{{f(F)}}catch{{}};return [F.rings.length,aidLine(24,...q,1)]}})()');ok(t+' rings on the guns an ammo dump would reach',n[0]>=5 and '5 guns would' in n[1],n);E('done()')
        # Seven strikes in the tray.
        E('cmd(4)');W(500);g.tap('#aStrike');W(300);q=E("inside('#strikes button')");ok(t+' seven strikes in the tray',len(q)==7 and all(v['hit'] and v['w']>=44 and v['h']>=44 and not v['cut'] for v in q),[(v['t'],round(v['w'])) for v in q if v['cut'] or v['w']<44]);g.tap('#strikes [data-k="6"]');ok(t+' the gunship can be picked',E('strike')==6)
        s0=E('S[0]');E('fire(128,90)');W(700);ok(t+' and comes',E('S[131]')>0 and E('S[128]')>60 and E('S[0]')<s0-200,round(E('S[131]'),1),round(E('S[128]')))
        for _ in range(8): E('__game.step(120)');W(120)
        ok(t+' night runs with all of them',E('playing') and not er,er[:3]);c.close()
    b.close()
finally: srv.terminate()
print('FAILED '+', '.join(bad) if bad else 'all good')
