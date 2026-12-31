# Uncapped frame rate of the siege on a phone-sized and a desktop screen: python3 tools/fps.py webdir (real GPU; SLOW=6 slows the processor to a phone's pace).
import subprocess,sys,os
from playwright.sync_api import sync_playwright
SLOW=float(os.environ.get('SLOW','0'));port=int(os.environ.get('PORT','8157'));srv=subprocess.Popen(['python3','-m','http.server',str(port),'-d',sys.argv[1]],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu','--disable-frame-rate-limit','--disable-gpu-vsync'])
    for w,h,s in((393,760,2),(393,760,2),(1440,960,1)):
        g=b.new_context(viewport={'width':w,'height':h},device_scale_factor=s,service_workers='block').new_page();SLOW and g.context.new_cdp_session(g).send('Emulation.setCPUThrottlingRate',{'rate':SLOW});g.goto(f'http://localhost:{port}/'+os.environ.get('Q',''),wait_until='commit');g.wait_for_function('window.__game',timeout=60000);os.environ.get('SKY') and g.evaluate("__game.weather('%s')"%os.environ['SKY']);g.evaluate('__game.play(1);__game.cam.d=70');g.wait_for_timeout(6000)
        print(w,h,s,'%.0f fps'%g.evaluate('new Promise(r=>{let n=0,a=performance.now();const f=()=>{n++;const t=performance.now()-a;t>3000?r(n/t*1000):requestAnimationFrame(f)};f()})'));g.close()
finally: srv.terminate()
