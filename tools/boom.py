# Freezes the game at chosen moments after strikes land, to check fire and smoke: python3 tools/boom.py out.jpg (needs a real GPU; PORT as in look.py).
import subprocess,sys,os
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));port=int(os.environ.get('PORT','8155'));srv=subprocess.Popen(['python3','-m','http.server',str(port),'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);pics=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'])
    def page(w=1200,h=800,s=1):
        g=b.new_context(viewport={'width':w,'height':h},device_scale_factor=s,service_workers='block').new_page();g.on('pageerror',lambda e:print(e));g.on('console',lambda m:m.type=='error' and print(m.text[:300]));g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=60000);return g
    page().close();g=page()
    def snap(size=(900,600)):
        g.evaluate('window.__r=window.requestAnimationFrame;window.requestAnimationFrame=c=>{window.__c=c;return 0}');g.wait_for_timeout(120);pics.append(Image.open(BytesIO(g.screenshot())).convert('RGB').resize(size));g.evaluate('window.requestAnimationFrame=window.__r;__r(__c)')
    g.evaluate('__game.play(1);__game.cam.d=62');g.wait_for_timeout(6000);snap()
    # A lost and restored context must come back with everything in place.
    g.evaluate("window.__x=document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context');__x.loseContext()");g.wait_for_timeout(500);print('toast:',g.inner_text('#toast'));g.evaluate('__x.restoreContext()');g.wait_for_timeout(2500);snap()
    out='(()=>{const c=__game.cam,a=Math.atan2(c.z-128,c.x-128);return [c.x+Math.cos(a)*10,c.z+Math.sin(a)*10]})()'
    print(g.evaluate(f'(()=>{{const [x,z]={out};return [__game.cmd(2,0,x,z),__game.cmd(2,3,x+12,z+6)]}})()'))
    for t in (700,300,400,900): g.wait_for_timeout(t); snap()
    g.evaluate('__game.play(0);__game.cam.d=60;__game.choose(10)');g.wait_for_timeout(2500);g.mouse.move(700,560);g.wait_for_timeout(300);snap()
    g.evaluate('__game.choose(-1);__game.title()');g.wait_for_timeout(3000);snap()
    b.close()
  W=Image.new('RGB',(1800,600*((len(pics)+1)//2)));[W.paste(q,(900*(i%2),600*(i//2))) for i,q in enumerate(pics)];W.save(sys.argv[1],quality=86);print(len(pics))
finally: srv.terminate()
