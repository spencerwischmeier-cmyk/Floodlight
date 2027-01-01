# Medals, records and battlefields in a real page: won in play, kept for good, and old players have what they earned. PORT=8364 python3 tools/medals_test.py
import subprocess,os,json
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));port=os.environ.get('PORT','8364');bad=[]
def ok(n,c,x=''): print('ok  ' if c else 'FAIL',n,x if not c or len(str(x))<80 else '',flush=True); c or bad.append(n)
srv=subprocess.Popen(['python3','-m','http.server',port,'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    c=b.new_context(viewport={'width':390,'height':844},has_touch=True,service_workers='block');g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:300]));g.add_init_script('window.__pad=null;navigator.getGamepads=()=>[window.__pad];')
    E=g.evaluate;W=lambda t=400:g.wait_for_timeout(t);got=lambda:set(E('Object.keys(MD.got)'))
    def go(): g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=120000);E('__game.scale=.15');W(600)
    def put(**k):
        E('localStorage.clear()')
        for a,v in k.items(): E("([k,v])=>localStorage.setItem('floodlight-'+k,v)",[a,v if isinstance(v,str) else json.dumps(v)])
        go()
    def frames(k=3): n=E('frames');g.wait_for_function(f'frames>={n+k}',timeout=30000)
    def press(i,ms=90): # held until the page has drawn with it, however busy the machine is
        E('i=>{__pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:18},(_,j)=>({pressed:j===i,value:j===i?1:0}))}}',i);frames(2);W(min(ms,120));E('__pad.buttons.forEach(b=>{b.pressed=false;b.value=0})');frames();W(ms)
    go();ok('24 medals, none for a new player',E('MEDALS.length')==24 and not got() and E('new Set(MEDALS.map(m=>m.id)).size')==24);ok('a new player has one battlefield',E('[0,1,2].filter(mapOpen)')==[0]);ok('medals pay nothing',E('purse.pts')==0)
    # Players from before.
    put(best={'night':6});ok('the oldest best result: River, and halfway',E('[0,1,2].filter(mapOpen)')==[0,1] and {'dawn','half'}<=got() and E('reached(1,0,0).night')==6 and E('reached(1).night')==6,got())
    put(best={'night':10,'n':[2,10,4,0],'w':[False,True,False,False],'siege':700,'kills':15000,'s':[[0,0],[700,15000],[0,0],[0,0]]},unlocks2={'v':2,'pts':900,'seen':900,'own':[0,13],'from':0,'era':0,'news':0},setup={'diff':2,'post':0});o=got()
    ok('a winner has all battlefields and the medals for it',E('[0,1,2].filter(mapOpen)')==[0,1,2] and {'dawn','half','ten','siege10','kill1'}==o,o);ok('purse and setup as before',E('purse.pts')==900 and E('game.diff')==2 and E('game.map')==0);ok('all of it told quietly',E('mdFresh.length')==0)
    ok('old bests stand in the records',E('reached(1,0,0)')=={'night':10,'won':True} and E('reached(1,0,1).night')==0)
    # Records by battlefield.
    E("setup('map',1);play(0)");W();ok('River is played',E('S[135]')==1);E("S[8]=5;keepBest();title()");bs=E("JSON.parse(localStorage['floodlight-best'])");ok('a record of its own',bs['m'][1][0]==[0,0,5,0] and bs['m'][0][0]==[2,10,4,0] and bs['n']==[2,10,5,0] and bs['night']==10,bs);go();ok('the choice is kept',E('game.map')==1 and E('reached(2,0,1).night')==5)
    # A dawn save from before, with zeros where map, rules and condition now stand.
    E("play(0)");E("const d=[...pack(10)[1].slice(0,pack(10)[0])];d[1]=4;d[61]=d[62]=d[63]=0;store.set('save',d)");go();E('play(0,saved)');W();ok('an old save plays on at the crossroads',E('S[8]')==4 and E('S[135]')==0 and E('S[136]')==0);E('title()');ok('and the choice for a new game stays',E('game.map')==1)
    # In play.
    put(best={});E('play(0);payRun=()=>{};1');W();E("S[8]=2;S[14]=500;run.tonight={};tell('event',16,0,0,100)");ok('first dawn',got()=={'dawn'} and E('mdFresh.length')==1);E("dawnCard(100)");W(200);ok('told on the dawn card','Medal: First dawn' in E("document.querySelector('#card').innerText"),E("document.querySelector('#card').innerText"));ok('and only there',E('mdFresh.length')==0)
    E("S[8]=6;run.omen=2;run.tonight={};mdCalls=0;tell('event',16,0,0,100)");ok('night five: clean, quiet, few guns, halfway',{'half','clean','quiet','few'}<=got() and E('MD.omens')==4,got());E("tell('event',19,0,0,9);for(let i=0;i<10;i++)tell('event',55,0,0,50);keepMedals()");ok('a boss and ten crates',{'butcher','crates'}<=got())
    E("run.tonight={8:1};mdCalls=1;S[8]=7;const c=MD.clean,q=MD.quiet;window.__r=[c,q];tell('event',16,0,0,1)");ok('a lost wall and a strike do not count',E('MD.clean===__r[0]&&MD.quiet===__r[1]'));ok('River opens on the way',E('mapOpen(1)') and E('mapOpen(2)'),E('farNight()'))
    E("for(const k of [1,2,3,4,5,6]){run.omen=k;S[8]=3;tell('event',16,0,0,1)}");ok('all six conditions','omens' in got());E("S[8]=6;for(let i=0;i<6;i++){S[68]=i;tell('event',16,0,0,1)}");ok('all six posts','posts' in got());E("S[8]=11;S[67]=3;S[135]=2;S[20]=1;tell('event',16,0,0,1)");ok('ten on nightmare in the dead city',{'ten','hard','mare','city','full'}<=got() and 'river' not in got())
    E("S=[...pack(7)[1]];S[144]=50;title()");n=got();go();ok('kept over a reload',got()==n);ok('with the day it was won',abs(E('MD.got.dawn-Date.now()'))<9e5,E('MD.got.dawn'));E('store.set("medals",{...MD,got:{},kills:5})');E('keepMedals(1)');ok('a lost list comes back from the numbers',got()==n)
    # What did the killing, over a reload.
    E("payRun=()=>{};play(0)");E("killDay=S[8];const d=pack;S[144]=30;S[146]=70;tell('event',16,0,0,1);keep()");ok('the tally is summed at dawn',E('killSum[0]')==30 and E('killSum[2]')==70);t=E("(()=>{const e=document.createElement('div');e.style.cssText='position:fixed;inset:0;z-index:99';e.innerHTML=killRow();document.body.append(e);const t=e.innerText;e.remove();return t})()");ok('the best three',t.index('Mortars')<t.index('Gun nests') and '70%' in t and '30%' in t,t);go();E('play(0,saved)');ok('and goes on after a reload',E('killSum[2]')==70);E('play(0)');ok('but not into a new run',E('killSum[2]')==0);E('title()')
    for name,v in(('nonsense','{"v":1,"held":"x","got":{"dawn":"y","nope":1},"kills":-5,"era":{}}'),('cut off','{"v":1,"held":5'),('list','[3]')): put(medals=v,best='{"n":"x","m":{"1":5},"s":9,"night":5}');E('medalPage()');W(200);ok('broken store, '+name,E("topSheet().id")=='med' and len(E('MEDALS'))==24 and E('mapOpen(1)'));E('medalPage(1)')
    # The pages by controller.
    E("title()");W();E('usePad(true)');press(13);E("hold(document.querySelector('#menu [data-m=med]'))");press(0,500);ok('controller opens the medals',E('topSheet().id')=='med');seen=set()
    for i in(15,13,13,14,13,15):press(i);seen.add(E("sel&&sel.dataset.i"))
    ok('walks over them and shows each',len(seen)>=4 and E("document.querySelector('#medInfo b').innerText")==E('MEDALS[+sel.dataset.i].name'),seen);press(5);ok('R1 turns to the records',E('mdPage')==1);press(1);ok('circle goes back',E('topSheet().id')=='title')
    E("newGame()");W(300);E("hold(document.querySelector('#newMap [data-t=\"2\"]'))");press(0);ok('a closed battlefield says what it takes','night 7' in E("document.querySelector('#newBody .hint').innerText") and E('game.map')==0);E("hold(document.querySelector('#newMap [data-t=\"1\"]'))");press(0);ok('an open one is taken',E('game.map')==1 and E("sel.dataset.t")=='1')
    E("usePad(false);back();settings()");W(200);E("document.querySelector('#wipe').click()");W(200);E("document.querySelector('#askRow .warn').click()");W(300);go();ok('reset clears medals, bests and the daily',not got() and not E('mapOpen(1)') and E("localStorage.getItem('floodlight-daily')") in(None,'null') and E('game.map')==0,got())
    print('page errors',er[:5]);er and bad.append('errors');b.close()
finally: srv.terminate()
print('FAILED '+', '.join(bad) if bad else 'all good')
