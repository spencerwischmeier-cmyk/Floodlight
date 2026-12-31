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
ST.update({'continue':POST+"saved=post(5,3614,702,860);best={night:7,siege:204,kills:5312};title()",'settings':'__game.title();settings()','howto':'__game.title();howTo()','controls':'__game.title();howTo(1)','touch':'__game.title();howTo(1);hand=0;drawHow()','keyboard':'__game.title();howTo(1);hand=2;drawHow()',
 'padmenu':'__game.title();'+PAD+';setTimeout(()=>howTo(1),500)','confirm':POST+"saved=post(5,3614,702,860);title();document.querySelector('[data-g=\"0\"]').click()",'leave':"__game.play(0);__game.step(900);menu();document.querySelector('#pRow button:last-child').click()",'poor':"__game.play(0);cmd(3,4);lab(true)",
 'nightcard':POST+"play(0,post(4,1660,480,640));setTimeout(()=>cmd(4),900)",'dawncard':POST+"play(0,post(5,3614,702,860));setTimeout(()=>{run.tonight={8:7,10:1};dawnCard(280)},900)",'install':"title();sheet('Install Floodlight','In Safari, tap the Share button (look under the \u2022\u2022\u2022 menu if you do not see it), then Add to Home Screen. It opens full screen and plays without a connection. Saves made in Safari stay in Safari.',[['Got it',()=>hide('pause'),1]])",
 'realloss':(POST+"best={night:4};saved=post(6,7360,1015,300);play(0,saved);for(let i=0;i<4;i++)cmd(0,10,150,120+i*5);cmd(4);window.__t=setInterval(()=>{if(ended)clearInterval(__t);else __game.step(60)},40)","ended&&!document.querySelector('#pause').hidden"),
 'realwin':POST+"best={night:7};play(0,post(10,58200,2184,1900));S=[...pack(7)[1]];finish(true)",'siegeloss':"best={siege:204,kills:5312};play(1);run.broke[3]=14;S=[...pack(7)[1]];finish(false)",'bigtext':"opts.big=true;keepOpts();__game.play(1);lab(true)",'bigsettings':"opts.big=true;keepOpts();__game.title();settings()"})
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
