# Cost of a frame on the graphics card alone: a huge canvas with waits for the card between frames, so that pixel work decides. python3 tools/gpu.py webdir [weather ...] (real GPU; Q=?lite for phone shaders).
import subprocess,sys,os
from playwright.sync_api import sync_playwright
port=int(os.environ.get('PORT','8157'));srv=subprocess.Popen(['python3','-m','http.server',str(port),'-d',sys.argv[1]],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu','--disable-frame-rate-limit','--disable-gpu-vsync'])
    for w in ['warm']+(sys.argv[2:] or ['']):
        g=b.new_context(viewport={'width':1900,'height':1000},device_scale_factor=1,service_workers='block').new_page();g.goto(f'http://localhost:{port}/'+os.environ.get('Q',''),wait_until='commit');g.wait_for_function('window.__game',timeout=60000)
        if w and w!='warm': g.evaluate(f"__game.weather('{w}')")
        g.evaluate("__game.play(1);__game.cam.d=70;Object.defineProperty(window,'devicePixelRatio',{value:2});__game.scale=4;setInterval(()=>__game.scale=4,10)");g.wait_for_timeout(5000)
        r=g.evaluate("new Promise(r=>{const gl=document.querySelector('#view').getContext('webgl2'),px=new Uint8Array(4);let n=0,a=performance.now();const f=()=>{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);n++;const t=performance.now()-a;t>3000?r([t/n,document.querySelector('#view').width]):requestAnimationFrame(f)};f()})")
        print(w or 'plain','%.2f ms at width %d'%tuple(r));g.close()
finally: srv.terminate()
