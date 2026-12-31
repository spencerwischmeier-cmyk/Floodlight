# Freezes the game at chosen moments after strikes land, to check fire and smoke (Q=?lite for the phone shaders): python3 tools/boom.py out.jpg (needs a real GPU; PORT as in look.py).
import subprocess,sys,os
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));port=int(os.environ.get('PORT','8155'));srv=subprocess.Popen(['python3','-m','http.server',str(port),'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);pics=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'])
    def page(w=1200,h=800,s=1):
        g=b.new_context(viewport={'width':w,'height':h},device_scale_factor=s,service_workers='block').new_page();g.on('pageerror',lambda e:print(e));g.on('console',lambda m:m.type=='error' and print(m.text[:300]));g.goto(f'http://localhost:{port}/'+os.environ.get('Q',''),wait_until='commit');g.wait_for_function('window.__game',timeout=60000);return g
    page().close();g=page()
    def snap(size=(900,600)):
        g.evaluate('window.__r=window.requestAnimationFrame;window.requestAnimationFrame=c=>{window.__c=c;return 0}');g.wait_for_timeout(120);pics.append(Image.open(BytesIO(g.screenshot())).convert('RGB').resize(size));g.evaluate('window.requestAnimationFrame=window.__r;__r(__c)')
    g.evaluate('__game.play(1);__game.cam.d=62');g.wait_for_timeout(6000);snap()
    # A lost and restored context must come back with everything in place.
    g.evaluate("window.__x=document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context');__x.loseContext()");g.wait_for_timeout(500);print('toast:',g.inner_text('#toast'));g.evaluate('__x.restoreContext()');g.wait_for_timeout(2500);snap()
    g.evaluate('(()=>{const [n,d]=__game.things;let b=[1e9];for(let i=0;i<n;i++){const o=i*8;if(d[o+2]===12){const q=Math.hypot(d[o]-__game.cam.x,d[o+1]-__game.cam.z);if(q<b[0])b=[q,d[o],d[o+1]]}}__game.cam.x=128+(b[1]-128)*1.1;__game.cam.z=128+(b[2]-128)*1.1;__game.cam.d=34})()')
    for t in range(60):
        if g.evaluate('(()=>{const [n,d]=__game.things;for(let i=0;i<n;i++){const o=i*8;if(d[o+2]===12&&d[o+5]>0&&Math.hypot(d[o]-__game.cam.x,d[o+1]-__game.cam.z)<9)return 1}return 0})()'): break
        g.wait_for_timeout(200)
    snap();g.wait_for_timeout(500);snap()
    g.evaluate('__game.play(0);__game.cmd(4);__game.cam.d=95')
    for i in range(40):
        g.evaluate('__game.step(60)');g.wait_for_timeout(120)
        if g.evaluate('[...__game.S.slice(59,67)].filter(v=>v>0).length')>1: break
    g.wait_for_timeout(400);snap();g.wait_for_timeout(1500);snap()
    g.evaluate('__game.play(0);__game.cam.d=60;__game.choose(10)');g.wait_for_timeout(2500);g.mouse.move(700,560);g.wait_for_timeout(300);snap()
    g.evaluate('__game.choose(-1);__game.title()');g.wait_for_timeout(3000);snap()
    b.close()
  W=Image.new('RGB',(1800,600*((len(pics)+1)//2)));[W.paste(q,(900*(i%2),600*(i//2))) for i,q in enumerate(pics)];W.save(sys.argv[1],quality=86);print(len(pics))
finally: srv.terminate()
