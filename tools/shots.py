# Pictures of the interface in every state and screen size: python3 tools/shots.py outdir [state ...] [size=phone,land,tablet,desk]. The battlefield is drawn small on purpose, to be quick.
import subprocess,sys,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));out=sys.argv[1];os.makedirs(out,exist_ok=True);port=os.environ.get('PORT','8180')
SIZE={'phone':(393,760,2),'land':(844,390,2),'small':(667,375,2),'tablet':(1180,820,1),'desk':(1440,900,1)}
sizes=[k for a in sys.argv[2:] if a.startswith('size=') for k in a[5:].split(',')] or ['phone','land','desk'];want=[a for a in sys.argv[2:] if not a.startswith('size=')]
PAD="window.__pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:18},(_,j)=>({pressed:j===5,value:j===5?1:0}))};setTimeout(()=>__pad.buttons=__pad.buttons.map(()=>({pressed:false,value:0})),300)"
ST={'title':'__game.title()','day':'__game.play(0)','build':'__game.play(0);__game.choose(10)','night':'__game.play(0);__game.cmd(4);__game.step(700)','siege':'__game.play(1);__game.step(400)','strike':'__game.play(1);__game.aimAt(2)','upgrades':"__game.play(1);document.querySelector('#bLab').click()",'pause':"__game.play(0);document.querySelector('#bMenu').click()",'lost':'__game.play(0);finish(false)','won':'__game.play(0);finish(true)','pad':'__game.play(0);'+PAD,
 'gun':'__game.play(0);cmd(6);const g=pick;setTimeout(()=>{give(4000,300);g(128,106)},200)','gunpoor':'__game.play(0);setTimeout(()=>pick(128,106),200)','guntop':'__game.play(0);give(4000,300);cmd(7,0,128,106);cmd(7,0,128,106);setTimeout(()=>pick(128,106),200)','guns':'game.open=3;__game.play(0);give(4000,300);tab=4;drawItems();dock(true)','walls':'__game.play(0);tab=3;drawItems();dock(true)','wire':'__game.play(0);give(900,90);for(let i=0;i<9;i++)cmd(0,17,112+i*2,88);cmd(0,16,132,80);choose(17);ghost=[134,84]','far':'__game.play(0);choose(16);ghost=[128,27]','trap':'__game.play(0);give(900,90);for(let i=0;i<9;i++)cmd(0,17,112+i*2,88);setTimeout(()=>pick(120,88),200)','padgun':'__game.play(0);give(4000,300);cam.x=128;cam.z=106;'+PAD+';setTimeout(()=>{tab=4;pick(128,106)},900)'}
# Stores for the pictures: a save with other numbers in it, read back in.
GIVE="window.give=(a,b)=>{const [n,d]=pack(10),v=[...d.subarray(0,n)];v[2]=a;v[3]=b;const p=X.blood_alloc(n*4,16)>>>0;mem(p,n).set(v);X.fl_load(H,p,n);X.blood_free(p,n*4);S=[...pack(7)[1]]}"
# A post some nights in: a dawn save with the day, kills, seconds and stores of a run that got that far.
POST="const post=(day,kills,secs,sup)=>{play(0);const d=[...pack(10)[1].slice(0,pack(10)[0])];d[1]=day;d[2]=sup;d[3]=140;d[4]=kills;d[5]=secs;d[6]=2;d[9]=1;return d};"
ST.update({'foes4':POST+"play(0,post(4,1660,480,640))",'foes7':POST+"play(0,post(7,9660,980,640))",'foes5card':POST+"play(0,post(5,1660,480,640));setTimeout(()=>cmd(4),900)",'foetip':POST+"play(0,post(5,1660,480,640));cmd(4);setTimeout(()=>{__game.step(700);cam.d=150},300);setTimeout(()=>{for(const t of [4]){toast(FOE_TIP[t],false,7)}},900)"})
# A boss night, some seconds in: boss(day, half seconds after nightfall, look at it).
BOSS="const boss=(d,n,go)=>{play(0,post(d,3614,702,860));cmd(4);for(let i=0;i<n;i++){X.fl_step(H,15);S=[...pack(7)[1]];events();if(S[79]&&S[80]>.7&&n>50&&d<9)for(let q=0;q<2;q++)cmd(2,q,S[81],S[82])}if(go)bossGo()};"
ST.update({'continue':POST+"saved=post(5,3614,702,860);best={night:7,siege:204,kills:5312};title()",'settings':'__game.title();settings()','howto':'__game.title();howTo()','controls':'__game.title();howTo(1)','touch':'__game.title();howTo(1);hand=0;drawHow()','keyboard':'__game.title();howTo(1);hand=2;drawHow()',
 'padmenu':'__game.title();'+PAD+';setTimeout(()=>howTo(1),500)','confirm':POST+"saved=post(5,3614,702,860);title();document.querySelector('[data-g=\"0\"]').click()",'leave':"__game.play(0);__game.step(900);menu();document.querySelector('#pRow button:last-child').click()",'poor':"__game.play(0);cmd(3,4);lab(true)",
 'nightcard':POST+"play(0,post(4,1660,480,640));setTimeout(()=>cmd(4),900)",'dawncard':POST+"play(0,post(5,3614,702,860));setTimeout(()=>{run.tonight={8:7,10:1};dawnCard(280)},900)",'install':"title();sheet('Install Floodlight','In Safari, tap the Share button (look under the \u2022\u2022\u2022 menu if you do not see it), then Add to Home Screen. It opens full screen and plays without a connection. Saves made in Safari stay in Safari.',[['Got it',()=>hide('pause'),1]])",
 'realloss':(POST+"best={night:4};saved=post(6,7360,1015,300);play(0,saved);for(let i=0;i<4;i++)cmd(0,10,150,120+i*5);cmd(4);window.__t=setInterval(()=>{if(ended)clearInterval(__t);else __game.step(60)},40)","ended&&!document.querySelector('#pause').hidden"),
 'bossday':(POST+"play(0,post(10,3614,702,860));setSpeed(3)","!!document.querySelector('#due.open')"),'bossin':POST+BOSS+"boss(5,34,1)",'bossfight':POST+BOSS+"boss(5,58)",'colossus':POST+BOSS+"boss(10,44)",'bossfall':POST+BOSS+"boss(5,40);setTimeout(()=>tell('event',19,150,60,9),1300)",
 'realwin':POST+"best={night:7};play(0,post(10,58200,2184,1900));S=[...pack(7)[1]];finish(true)",'siegeloss':"best={siege:204,kills:5312};play(1);run.broke[3]=14;S=[...pack(7)[1]];finish(false)",'bigtext':"opts.big=true;keepOpts();__game.play(1);lab(true)",'bigsettings':"opts.big=true;keepOpts();__game.title();settings()"})
# Unlocks: points, choices and all six strikes.
EARN="const earn=(n,seen=n)=>{purse.pts=n;purse.seen=seen;game.open=opened();};"
ST.update({'fresh':"purse.pts=purse.seen=0;best={};saved=null;game.diff=1;game.post=0;game.open=0;title()",'tune':EARN+"best={};earn(140);title();newGame()",'track':EARN+"earn(140,20);title();unlocks()",'titlenew':POST+EARN+"earn(140,20);saved=post(5,3614,702,860);title()",
 'earnloss':(EARN+POST+"earn(28,28);best={};saved=post(4,900,300,300);play(0,saved);S=[...pack(7)[1]];finish(false)","!document.querySelector('#pause').hidden"),'earnwin':EARN+POST+"earn(100,100);best={};saved=post(11,90200,1300,2000);play(0,saved);S=[...pack(7)[1]];finish(true)",
 'six':EARN+"earn(2000);__game.play(1);__game.step(300)",'sixday':EARN+"earn(2000);__game.play(0);choose(10)",'decoy':EARN+"earn(2000);__game.play(1);__game.step(300);aimAt(5);aim={x:128,z:60,sx:128,sz:60}",'zombies':"__game.title();howTo(2)",'grow':"__game.title();howTo(3)"})
PERKS=POST+"const give=(of,own,more=0)=>{const d=post(5,3614,702,860);d[18]=of?1:0;(of||[]).forEach((p,i)=>d[19+i]=p);d[22]=more;for(const p of own)d[24+p]++;return d};"
ST.update({'offer':PERKS+"play(0,give([7,0,24],[0,6,13]));dawnPick=0;lab(true)",'offerlong':PERKS+"play(0,give([13,11,27],[0,0,11,6],2));dawnPick=0;lab(true)",'kept':PERKS+"play(0,give([7,0,24],[0,0,6,13,8,24,24,16,22,18]));dawnPick=0;lab(true);document.querySelector('[data-l=\"1\"]').click()",'keptonly':PERKS+"play(0,give(null,[0,6]));lab(true)",
 'dawnall':PERKS+"play(0,give([7,0,24],[0,6]));dawnPick=0;setTimeout(()=>{run.tonight={8:7,10:1};dawnCard(280)},900)",'dueboss':PERKS+"play(0,give([7,0,24],[0,6]));dawnPick=0;labelTill=1e9;setTimeout(()=>{__game.step(60)},300)",'bossinfo':PERKS+"play(0,give([7,0,24],[0,6],1));dawnPick=0;setTimeout(()=>bossInfo(true,16),500)",'due':PERKS+"play(0,give([7,0,24],[0,6],1));dawnPick=0;labelTill=1e9",'duebuild':PERKS+"play(0,give([7,0,24],[0,6]));choose(10)",'duesiege':PERKS+"play(1);__game.step(2720)",'auto':(PERKS+"play(0,give([7,0,24],[0,6]))","!document.querySelector('#lab').hidden"),'padoffer':PERKS+"play(0,give([7,0,24],[0,6,13]));dawnPick=0;"+PAD+";setTimeout(()=>lab(true),700)",'icons':PERKS+"play(0,give(null,PERK.map((_,p)=>p)));lab(true)"})
srv=subprocess.Popen(['python3','-m','http.server',port,'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    for z in sizes:
        w,h,d=SIZE[z];c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=d,service_workers='block',has_touch=z!='desk');g=c.new_page();er=[]
        g.on('pageerror',lambda e:er.append(str(e)[:300]));g.add_init_script('window.__pad=null;navigator.getGamepads=()=>[window.__pad];')
        
        if not want or 'loading' in want: l=c.new_page();l.route('**/game.js',lambda r:None);l.goto(f'http://localhost:{port}/',wait_until='commit');l.wait_for_timeout(2500);l.screenshot(path=f'{out}/{z}_loading.png',timeout=120000);l.unroute_all(behavior='ignoreErrors');l.close()
        g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=120000);g.evaluate('()=>{__game.scale=.25;'+GIVE+'}')
        for n,js in ST.items():
            if want and n not in want: continue
            js,until=js if isinstance(js,tuple) else (js,None);g.evaluate('window.__pad=null;__game.scale=.25;opts.big=false;keepOpts();usePad(false)');g.evaluate('()=>{'+js+'}');until and g.wait_for_function(until,timeout=90000);g.wait_for_timeout(1800);g.screenshot(path=f'{out}/{z}_{n}.png',timeout=120000)
        print(z,er[:4]);c.close()
    b.close()
finally: srv.terminate()
