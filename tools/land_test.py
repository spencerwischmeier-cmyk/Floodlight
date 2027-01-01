# The battlefields in the browser: each map, a save of each, back to the crossroads, a lost graphics context, both graphics settings. PORT=n python3 tools/land_test.py (real GPU)
import subprocess,os,sys
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));port=os.environ.get('PORT','8324');bad=[]
A=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu']
s=subprocess.Popen(['python3','-m','http.server',port,'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A)
    for q in ('?lite',''):
        g=b.new_context(viewport={'width':844,'height':390},device_scale_factor=1,service_workers='block').new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:200]));g.on('console',lambda m:m.type in('error','warning') and not any(w in m.text for w in ('GPU stall','Service Worker','offline copy','CONTEXT_LOST','preload')) and er.append(m.text[:200]))
        g.goto(f'http://localhost:{port}/{q}',wait_until='commit');g.wait_for_function('window.__game',timeout=60000)
        def see(n,js,ok):
            g.evaluate('()=>{'+js+'}');g.wait_for_timeout(900);r=g.evaluate('()=>{const gl=document.querySelector("#view").getContext("webgl2");return [Land.id,S[135],Land.bridges.length,Land.blocks.length,gl.getError()]}');good=ok(r) and not er;print('ok ' if good else 'BAD',q or 'full',n,r,er[:3],flush=True);good or bad.append(n);er.clear()
        see('title','',lambda r:r[0]==0 and r[4]==0)
        for m in (1,2): see(f'map {m}',f'game.map={m};play(0)',lambda r:r[0]==m==r[1] and (r[2]==2 if m==1 else r[3]>30) and r[4]==0); see(f'night on {m}','cmd(4);for(let i=0;i<40;i++){X.fl_step(H,15);S=[...pack(7)[1]];events()}',lambda r:r[0]==m and r[4]==0)
        see('save of map 2 while map 1 is chosen','window.D=[...pack(10)[1].slice(0,pack(10)[0])];game.map=1;play(0);play(0,D)',lambda r:r[0]==2==r[1])
        see('siege','game.map=2;play(1)',lambda r:r[0]==r[1]); see('title again','title()',lambda r:r[0]==0)
        see('river again','game.map=1;play(0)',lambda r:r[0]==1 and r[2]==2)
        g.evaluate('()=>{const x=R.gl.getExtension("WEBGL_lose_context");x.loseContext();setTimeout(()=>x.restoreContext(),300)}');g.wait_for_timeout(6000);er.clear();see('after a lost context','cam.x=113;cam.z=64',lambda r:r[0]==1 and r[4]==0);g.screenshot(path=f'/tmp/land_lost{len(q)}.png');g.close()
finally: s.terminate()
print('failed:' if bad else 'all good',*bad);sys.exit(bool(bad))
