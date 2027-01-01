# The daily challenge in a real page: the same for everybody, once a day, and nothing of the player's own post is touched. PORT=8363 python3 tools/daily_test.py
import subprocess,os,json
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));port=os.environ.get('PORT','8363');bad=[]
def ok(n,c,x=''): print('ok  ' if c else 'FAIL',n,x if not c or len(str(x))<80 else '',flush=True); c or bad.append(n)
srv=subprocess.Popen(['python3','-m','http.server',port,'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    c=b.new_context(viewport={'width':667,'height':375},has_touch=True,service_workers='block');g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:300]))
    # The clock can be set: window.__day is added to today.
    g.add_init_script("const D0=Date;window.__day=+(sessionStorage.day||0);window.Date=class extends D0{constructor(...a){a.length?super(...a):super(D0.now()+window.__day*864e5)}static now(){return D0.now()+window.__day*864e5}};window.__pad=null;navigator.getGamepads=()=>[window.__pad];")
    E=g.evaluate;W=lambda t=400:g.wait_for_timeout(t)
    def go(): g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=120000);E('__game.scale=.15');W(700)
    def dawn():
        d=E('S[8]');E('cmd(4)')
        for i in range(80):
            E('__game.step(300)');W(60)
            if E('S[8]')>d or E('ended'): break
        W(300)
    def frames(k=3): n=E('frames');g.wait_for_function(f'frames>={n+k}',timeout=30000)
    def press(i,ms=90): # held until the page has drawn with it, however busy the machine is
        E('i=>{__pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:18},(_,j)=>({pressed:j===i,value:j===i?1:0}))}}',i);frames(2);W(min(ms,120));E('__pad.buttons.forEach(b=>{b.pressed=false;b.value=0})');frames();W(ms)
    go()
    # What a day brings.
    l=E("Array.from({length:400},(_,i)=>daySpec(20819+i))");ok('a day is the same every time',l==E("Array.from({length:400},(_,i)=>daySpec(20819+i))"));ok('two rules a day',all(bin(q['rules']).count('1')==2 for q in l));ok('every battlefield and every rule comes up',{q['map'] for q in l}=={0,1,2} and {1,2,4,8,16,32}=={r for q in l for r in(1,2,4,8,16,32) if q['rules']&r} and {q['post'] for q in l}==set(range(6)))
    ok('never the same two days running',all((a['rules'],a['map'],a['post'])!=(z['rules'],z['map'],z['post']) for a,z in zip(l,l[1:])) and len({q['seed'] for q in l})==400);ok('no hopeless pair',not any(q['post']==3 and q['rules']&32 or q['post']==2 and q['rules']&8 or q['rules']&3==3 for q in l));ok('the local calendar day',E("dayNo(new Date(2027,0,1,0,1))")==E("dayNo(new Date(2027,0,1,23,59))") and E("dayNo(new Date(2027,0,2,0,1))")==E("dayNo(new Date(2027,0,1,23,59))")+1 and E("dayText(dayNo(new Date(2027,2,14,12)),{month:'short',day:'numeric'})")=='Mar 14')
    # A post of the player's own, saved at night 3 with a purse behind it.
    E("game.post=0;play(0);const d=[...pack(10)[1].slice(0,pack(10)[0])];d[1]=3;store.set('save',d);purse.save={id:'mine',paid:33};purse.pts=purse.seen=100;keepPurse(1);store.set('best',{night:3,n:[0,3,0,0],w:[0,0,0,0]});store.set('setup',{diff:2,post:0})");go();mine=E("localStorage['floodlight-save']");b0=E("JSON.parse(localStorage['floodlight-best'])");own=E('purse.own.length')
    E('dailyPage()');W();ok('the page opens',E("topSheet().id")=='day' and 'Start scored run' in E("document.querySelector('#dayRow').innerText"));E("document.querySelector('#dayRow .main').click()");W(600)
    q=E('daySpec(dayNo())');ok('it starts as the day says',E('playing') and [E('S[135]'),E('S[136]'),E('S[67]'),E('S[68]')]==[q['map'],q['rules'],q['diff'],q['post']],[E('S[135]'),E('S[136]'),E('S[67]'),E('S[68]'),q]);ok('every gun is open',E('TABS[4][1].length')==12 and E('openBits()&0x7fffffff')==0x7fffffff);ok('strikes follow the rule',E('sOpen(0)')==(not q['rules']&32))
    ok("the player's own choices stay",E('[game.diff,game.post,game.map,game.rules,game.seed]')==[2,0,0,0,None] and E('game.open===opened()'))
    one=E('[...pack(6)[1].slice(0,600)].join()');E('menu()');W();ok('pause shows the rules',all(r in E("document.querySelector('#pMore').innerText") for r in E('rulesOf(S[136]).map(r=>r[0])')));ok('no restart of a scored run','Restart' not in E("document.querySelector('#pRow').innerText"));E('menu()');W()
    E("for(let i=0;i<14;i++)X.fl_cmd(H,0,10,128+Math.cos(S[52])*20+(i%5)*4-8,128+Math.sin(S[52])*20+(i/5|0)*4-4,0,0)");dawn();v=E('DAY.run.save[1]');ok('a dawn is scored at once',v>=2 and E('DAY.res[dayNo()].h')==v-1 and E('DAY.res[dayNo()]?.s')>=1000 and not E('DAY.res[dayNo()].over'),E('DAY.res[dayNo()]'))
    ok('own save untouched',E("localStorage['floodlight-save']")==mine);ok('own run in the purse untouched',E('purse.save.id')=='mine' and E('purse.save.paid')==33,E('purse.save'));ok('the run earns points',E('purse.pts')>100,E('purse.pts'));pts=E('purse.pts');bs=E("JSON.parse(localStorage['floodlight-best'])");ok('own bests untouched',bs['n']==b0['n'] and bs['night']==3,bs)
    # Closed in the middle: it goes on from its dawn, and the own post too.
    go();ok('title still offers the own post',"Night 3" in E("document.querySelector('[data-g=load]').textContent") and 'waits' in E("document.querySelector('#menu [data-m=day]').textContent"),E("document.querySelector('#menu').innerText.slice(0,160)"));E("dailyPage()");W();t=E("document.querySelector('#dayRow').innerText");ok('the scored run waits',f'Continue, night {v}' in t,t);E("document.querySelector('#dayRow .main').click()");W(500)
    ok('and goes on where it was',E('S[8]')==v and E('S[135]')==q['map'] and E('S[136]')==q['rules'] and E('dayRun.hp')>0,E('[S[8],S[135],S[136],dayRun]'));E('payRun()');ok('nothing is paid twice',E('purse.pts')==pts,E('purse.pts'))
    E('S=[...pack(7)[1]];finish(false)');W(2600);t=E("document.querySelector('#pause').innerText");ok('a first score is not called better than itself','was' not in E("document.querySelector('#pause .badges').innerText"),E("document.querySelector('#pause .badges').innerText"));ok('the end shows the score',fm in t if (fm:=E('fmt(DAY.res[dayNo()].s)')) else False,t[:200]);ok('and closes the day',E('DAY.res[dayNo()].over') and E('DAY.run')is None);E("[...document.querySelectorAll('#pRow button')].find(b=>b.innerText==='Daily challenge').click()");W(600)
    t=E("document.querySelector('#dayRow').innerText");ok('only practice is left today','scored' not in t and 'Practice' in t,t);s=E('DAY.res[dayNo()].s');E("document.querySelector('#dayRow .main').click()");W(500);ok('practice is the same battle',E('dayRun.free') and E('S[136]')==q['rules'] and E('[...pack(6)[1].slice(0,600)].join()')==one);dawn();E('S=[...pack(7)[1]];finish(false)');W(2500);ok('practice never counts',E('DAY.res[dayNo()].s')==s)
    go();ok('result is kept',E('DAY.res[dayNo()].s')==s and E('dayStreak()')==1);ok('own post plays on',E('(play(0,saved),S[8])')==3 and E('dayRun')is None and E('tour.id')=='mine');E('title()')
    # Tomorrow, and a day left out.
    E("sessionStorage.day=1");go();ok('tomorrow there is a new one',E('dailyPage()')or 'Start scored run' in E("document.querySelector('#dayRow').innerText"));ok('yesterday still holds the streak',E('dayStreak()')==1);E("DAY.res[dayNo()]={s:2000,h:2,k:1,won:false,over:true};dayStore()");ok('two in a row',E('dayStreak()')==2);E("sessionStorage.day=3");go();ok('a day left out ends it',E('dayStreak()')==0);E('sessionStorage.day=0')
    # Midnight, or a clock set to another day, in the middle of a scored run: it counts once, for the day it began on.
    go();E("DAY.res={};DAY.run=null;dayPlay(false);window.n0=dayNo();1");W();E("window.__day=1;dayRun.hp=90;const d=[...pack(10)[1].slice(0,pack(10)[0])];d[1]=3;dayKeep(d);S[8]=3;dayMark(0);dayStore();title()");ok('over midnight it counts for its own day',E('DAY.res[n0].h')==2 and not E('DAY.res[dayNo()]'),E('DAY.res'))
    E('dailyPage()');W();t=E("document.querySelector('#dayRow').innerText");ok('and can still be finished','Finish' in t and 'Start scored run' in t,t);E("[...document.querySelectorAll('#dayRow button')].find(b=>b.innerText.startsWith('Finish')).click()");W(400);E('S=[...pack(7)[1]];S[14]=500;finish(false)');W(2300);q=E('DAY.res[n0]');ok('finished once',q['over'] and q['h']==2 and not E('DAY.res[dayNo()]') and E('DAY.run')is None,q)
    E("window.__day=0;title();dayPlay(false)");W(300);ok('the clock set back gives no second scored run',E('dayRun.free'));E("S[8]=9;dayMark(0,true)");ok('and the result stays',E('DAY.res[n0]')==q,E('DAY.res[n0]'));E("sessionStorage.day=0;title()")
    # Every gun is open only inside it.
    go();u=E('[opened(),purse.own.length,JSON.stringify(store.get("setup"))]');E('dayPlay(true)');W(300);E('title();play(0)');W(300);ok('nothing stays open afterwards',E('opened()')==u[0] and E('openBits()')==u[0] and E('purse.own.length')==u[1] and E('JSON.stringify(store.get("setup"))')==u[2],[E('openBits()'),u]);E('title()')
    # A win.
    go();E("DAY.res={};dayPlay(false)");W();E("const d=[...pack(10)[1].slice(0,pack(10)[0])];d[1]=10;d[4]=9000;dayRun.hp=880;dayKeep(d.map(v=>v));title()");go();E("DAY.run&&dayPlay(false,DAY.run)");W();E("S=[...pack(7)[1]];S[8]=11;const p0=pack;dayMark(0);");ok('ten nights are a win',E('DAY.res[dayNo()].won') and E('DAY.res[dayNo()].s')>=12000 and E('MD.wins')==1,E('DAY.res[dayNo()]'));E('title()')
    # Broken stores.
    for name,v in(('nonsense','{"res":{"20000000":5,"x":{"s":1},"20820":{"s":"abc"}},"run":{"save":"no","n":1},"free":7,"top":"x"}'),('cut off','{"res":{'),('a run that is no save',json.dumps({'res':{},'run':{'n':E('dayNo()'),'save':[1]*99,'hp':1,'tour':None}})),('null','null'),('list','[1,2]')):
        E("v=>localStorage.setItem('floodlight-daily',v)",v);go();E('dailyPage()');W(200);ok('broken store, '+name,E("topSheet().id")=='day' and E('DAY.top')==0)
        if 'no save' in name:
            E("document.querySelector('#dayRow .main').click()");W(500);ok('a broken daily run costs nothing else',not E('playing') and E("localStorage['floodlight-save']")==mine and E('DAY.run')is None and E('!!saved'))
    # By controller and keyboard, and every button big enough.
    E("localStorage.removeItem('floodlight-daily')");go();E('usePad(true)');press(13);E("hold(document.querySelector('#menu .day'))");press(0,500);ok('controller opens it',E('topSheet().id')=='day');press(1);ok('circle closes it',E("topSheet().id")=='title');E('usePad(false);__pad=null');g.keyboard.press('ArrowDown');E("hold(document.querySelector('#menu .day'))");g.keyboard.press('Enter');W(300);ok('keyboard opens it',E('topSheet().id')=='day');g.keyboard.press('ArrowRight');ok('and walks the buttons',E("current(topSheet()).innerText")=='Practice',E("current(topSheet()).innerText"));g.keyboard.press('Escape');W(200)
    print('page errors',er[:5]);er and bad.append('errors');b.close()
finally: srv.terminate()
print('FAILED '+', '.join(bad) if bad else 'all good')
