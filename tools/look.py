# Captures fixed views of the running game for comparing looks: python3 tools/look.py outdir [view ...]. Set GPU=1 on a machine with a real GPU.
import subprocess,sys,os,json
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));out=sys.argv[1];os.makedirs(out,exist_ok=True);want=sys.argv[2:];port=int(os.environ.get('PORT','8140'))
GPU=os.environ.get('GPU');args=['--no-sandbox','--ignore-gpu-blocklist']+(['--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'] if GPU else ['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
# name: (width, height, start, camera distance, seconds of play before the picture)
V={'base':(1440,960,'__game.play(1)',70,9),'close':(1440,960,'__game.play(1)',30,14),'wide':(1440,960,'__game.play(1)',110,20),'phone':(393,760,'__game.play(1)',62,12),'day':(1440,960,'__game.play(0)',60,4),'strike':(1440,960,'__game.play(1);const c=__game.cam;setTimeout(()=>__game.cmd(2,2,c.x+(c.x-128)*.35,c.z+(c.z-128)*.35),7300)',80,9.6),'late':(1440,960,'__game.play(0);__game.choose(9)',34,4),'title':(1440,960,'0',0,3)}
srv=subprocess.Popen(['python3','-m','http.server',str(port),'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=args)
    for n,(w,h,js,d,t) in V.items():
        if want and n not in want: continue
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if w<500 else 1,service_workers='block');g=c.new_page();errs=[]
        g.on('pageerror',lambda e:errs.append(str(e)));g.on('console',lambda m:m.type in('error','warning') and errs.append(m.text))
        g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=90000)
        if not GPU: g.evaluate('__game.scale=.35')
        g.evaluate(js); d and g.evaluate(f'__game.cam.d={d}'); g.wait_for_timeout(t*1000)
        if not GPU: g.evaluate('__game.scale=1'); g.wait_for_timeout(5000)
        fps=g.evaluate('new Promise(r=>{let n=0,a=performance.now();const f=()=>{n++;const t=performance.now()-a;t>1500?r(n/t*1000):requestAnimationFrame(f)};f()})')
        g.screenshot(path=f'{out}/{n}.png',timeout=120000);print(n,'fps %.0f'%fps,errs[:4]);c.close()
    b.close()
finally:srv.terminate()
