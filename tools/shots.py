# Pictures of the interface in every state and screen size: python3 tools/shots.py outdir [state ...] [size=phone,land,tablet,desk]. The battlefield is drawn small on purpose, to be quick.
import subprocess,sys,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));out=sys.argv[1];os.makedirs(out,exist_ok=True);port=os.environ.get('PORT','8180')
SIZE={'phone':(393,760,2),'land':(844,390,2),'small':(667,375,2),'tablet':(1180,820,1),'desk':(1440,900,1)}
sizes=[k for a in sys.argv[2:] if a.startswith('size=') for k in a[5:].split(',')] or ['phone','land','desk'];want=[a for a in sys.argv[2:] if not a.startswith('size=')]
PAD="window.__pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:18},(_,j)=>({pressed:j===5,value:j===5?1:0}))};setTimeout(()=>__pad.buttons=__pad.buttons.map(()=>({pressed:false,value:0})),300)"
ST={'title':'__game.title()','day':'__game.play(0)','build':'__game.play(0);__game.choose(10)','night':'__game.play(0);__game.cmd(4);__game.step(700)','siege':'__game.play(1);__game.step(400)','strike':'__game.play(1);__game.aimAt(2)','upgrades':"__game.play(1);document.querySelector('#bLab').click()",'pause':"__game.play(0);document.querySelector('#bMenu').click()",'lost':'__game.play(0);finish(false)','won':'__game.play(0);finish(true)','pad':'__game.play(0);'+PAD}
srv=subprocess.Popen(['python3','-m','http.server',port,'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    for z in sizes:
        w,h,d=SIZE[z];c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=d,service_workers='block',has_touch=z!='desk');g=c.new_page();er=[]
        g.on('pageerror',lambda e:er.append(str(e)[:300]));g.add_init_script('window.__pad=null;navigator.getGamepads=()=>[window.__pad];')
        g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=120000);g.evaluate('__game.scale=.25')
        for n,js in ST.items():
            if want and n not in want: continue
            g.evaluate('window.__pad=null;__game.scale=.25');g.evaluate(js);g.wait_for_timeout(1800);g.screenshot(path=f'{out}/{z}_{n}.png',timeout=120000)
        print(z,er[:4]);c.close()
    b.close()
finally: srv.terminate()
