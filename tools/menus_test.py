# The menus by controller, touch and with larger text, in a real page: PORT=8176 python3 tools/menus_test.py
import subprocess,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));port=os.environ.get('PORT','8176');bad=[]
def ok(n,c,x=''): print('ok  ' if c else 'FAIL',n,x); c or bad.append(n)
POST="const post=(day,of,own)=>{play(0);const d=[...pack(10)[1].slice(0,pack(10)[0])];d[1]=day;d[4]=3614;d[5]=702;d[18]=of?1:0;(of||[]).forEach((p,i)=>d[19+i]=p);for(const p of own)d[24+p]++;return d};"
# Anything cut off or outside its plate, and targets under 44 px, on the sheet that is open.
FIT="""()=>{const t=topSheet(),o=[];t.querySelectorAll('button,b,small,em,p,h2,h3,i.plaque,.badges>span').forEach(e=>{if(!e.offsetParent||e.closest('svg')||e.closest('#rail'))return;const r=e.getBoundingClientRect();if(e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline')o.push('cut '+(e.id||e.className||e.tagName)+' '+e.innerText.slice(0,24));if(r.right>innerWidth+1||r.left<-1)o.push('out '+e.innerText.slice(0,24));if((e.tagName==='BUTTON')&&(r.height<43.5||r.width<43.5))o.push('small '+Math.round(r.width)+'x'+Math.round(r.height)+' '+e.innerText.slice(0,20))});if(t.id!=='title'&&t.scrollHeight>t.clientHeight+2)o.push('scrolls '+(t.scrollHeight-t.clientHeight));return [...new Set(o)]}"""
SCREENS={'title':"title()",'offer':POST+"play(0,post(5,[13,11,27],[0,0,6]));dawnPick=0;lab(true)",'kept':POST+"play(0,post(5,null,[0,0,6,13,8,24,24,16,22,18]));lab(true)",'lost':POST+"purse.pts=purse.seen=240;saved=post(6,null,[0,0,1,6,13,8,16,22,18,3,31]);play(0,saved);S=[...pack(7)[1]];finish(false)",'won':POST+"purse.pts=purse.seen=600;saved=post(11,null,[0,1,6]);play(0,saved);S=[...pack(7)[1]];finish(true)",
 'siege lost':"play(1);S=[...pack(7)[1]];finish(false)",'unlocks':"title();purse.pts=840;purse.seen=120;unlocks()",'new game':"title();newGame()",'settings':"title();settings()",'pause':"play(0);menu()",'how':"title();howTo()",'zombies':"title();howTo(2)",'ask':"title();ask('Leave for the main menu?','What you did since the dawn before night 6 will be lost.','Leave',()=>{},'Stay')"}
srv=subprocess.Popen(['python3','-m','http.server',port,'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    c=b.new_context(viewport={'width':667,'height':375},has_touch=True,service_workers='block');g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:300]))
    g.add_init_script('window.__pad=null;navigator.getGamepads=()=>[window.__pad];');E=g.evaluate;W=g.wait_for_timeout
    g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=120000);E('__game.scale=.15');W(900)
    def frames(k=3): n=E('frames');g.wait_for_function(f'frames>={n+k}',timeout=30000)
    def press(i,ms=90): # held until the page has drawn with it, however busy the machine is
        E('i=>{__pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:18},(_,j)=>({pressed:j===i,value:j===i?1:0}))}}',i);frames(2);W(min(ms,120));E('__pad.buttons.forEach(b=>{b.pressed=false;b.value=0})');frames();W(ms)
    for z in((844,390),(667,375),(393,760)):
        g.set_viewport_size({'width':z[0],'height':z[1]})
        for big in(False,True):
            E(f"opts.big={str(big).lower()};keepOpts()")
            for n,js in SCREENS.items(): E('()=>{'+js+'}');W(750);print(z,'big' if big else '   ',n,E(FIT))
    E("opts.big=false;keepOpts()");g.set_viewport_size({'width':667,'height':375})
    # The offer by controller: right, right, back, pick; then the rack.
    E("()=>{"+SCREENS['offer']+"}");W(900);press(5);press(4);W(300);E("hold(document.querySelector('#ups button'))");press(15);press(15);ok('right reaches the third card',E("sel&&sel.dataset.u")=='2');press(14);press(0,300);W(900);ok('cross keeps the second',E('owns(11)')==1 and E("document.querySelector('#lab').hidden"))
    E("()=>{"+SCREENS['kept']+"}");W(600);press(15);a=E("document.querySelector('#labInfo b').innerText");press(15);ok('the rack shows the card in focus',E("document.querySelector('#labInfo b').innerText")!=a and E("sel&&sel.matches('.kept')"));press(1);ok('circle closes it',E("document.querySelector('#lab').hidden"))
    E("()=>{"+SCREENS['unlocks']+"}");W(500);seen=set()
    for i in(13,14,14,14,14,13,15,15,15,15): press(i);seen.add(E("sel&&sel.dataset.g"))
    ok('the rail is walked from end to end',{'5','6','7','8','9','10','14'}<=seen,seen);ok('its picture follows',E("document.querySelector('#unlInfo b').innerText")==E("GIFTS[+sel.dataset.g].name"));press(1);ok('circle goes back to the title',E("document.querySelector('#unl').hidden"))
    ok('the lamp is on a switch',E("menuLamp.classList.contains('on')"));press(12);press(12);press(12);y=E("menuLamp.style.transform");press(13);ok('and moves with the focus',E("menuLamp.style.transform")!=y)
    E("()=>{"+SCREENS['settings']+"}");W(300);v=E('Sound.vol.music');press(14);ok('left moves the lever',E('Sound.vol.music')<v)
    print('page errors',er[:5]);er and bad.append('errors');b.close()
finally: srv.terminate()
print('FAILED '+', '.join(bad) if bad else 'all good')
