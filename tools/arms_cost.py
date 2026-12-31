# What 400 traps and levelled guns cost to draw: the same frame drawn many times with and without them. GPU=1 on a real GPU.
import subprocess,sys,os
from playwright.sync_api import sync_playwright
sys.argv=[sys.argv[0],'/tmp/arms_cost','none']
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));port=os.environ.get('PORT','8166');src=open(R+'/tools/arms_look.py').read();MK=src.split("MK='''")[1].split("'''")[0];GPU=os.environ.get('GPU')
srv=subprocess.Popen(['python3','-m','http.server',port,'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-gpu-blocklist']+(['--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'] if GPU else ['--use-angle=swiftshader','--enable-unsafe-swiftshader']))
    c=b.new_context(viewport={'width':844,'height':390},device_scale_factor=2,service_workers='block');g=c.new_page();g.goto(f'http://localhost:{port}/?lite',wait_until='commit');g.wait_for_function('window.__game',timeout=120000);g.evaluate(MK)
    g.evaluate("""()=>{const f=[];for(let r=0;r<13;r++)for(let i=0;i<30;i++)f.push([r%4===3?16:17,99+i*2,51+r*3]);mk(fort,f.slice(0,390),1);cam.x=128;cam.z=72;cam.d=78;cam.yaw=0;const o=R.frame;R.frame=F=>{window.FF=F;o(F)};window.draw9=o}""");g.wait_for_timeout(12000)
    print(g.evaluate("""()=>{paused=true;const px=new Uint8Array(4),gl=R.gl,T=n=>{FF.nTraps=n;const t=performance.now();for(let i=0;i<%d;i++)draw9(FF);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return (performance.now()-t)/%d};const n=S[85],r=[];T(n);for(let i=0;i<4;i++)r.push([+T(0).toFixed(2),+T(n).toFixed(2)]);return {traps:n,bodies:FF.nZ,msWithoutAndWith:r}}""" % ((300,300) if GPU else (6,6))))
    b.close()
finally: srv.terminate()
