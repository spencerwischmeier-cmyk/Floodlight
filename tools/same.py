# Are the old buildings still the same? Card pictures of kinds 1 to 19 from two web folders, pixel by pixel, and draw calls, triangles and samplers of one drawn frame: python3 tools/same.py old/web new/web (real GPU, PORT=n)
import subprocess,sys,os
from playwright.sync_api import sync_playwright
port=os.environ.get('PORT','8282');A=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'];out=[]
HOOK="(()=>{const P=WebGL2RenderingContext.prototype;window.__n=[0,0];for(const[n,f]of[['drawArrays',a=>a[0]===4?a[2]/3:a[2]-2],['drawElements',a=>a[1]/3],['drawArraysInstanced',a=>(a[0]===4?a[2]/3:a[2]-2)*a[3]],['drawElementsInstanced',a=>a[1]/3*a[4]]]){const o=P[n];P[n]=function(...a){__n[0]++;__n[1]+=f(a);return o.apply(this,a)}}})()"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A)
    for w in sys.argv[1:3]:
        s=subprocess.Popen(['python3','-m','http.server',port,'-d',w],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        try:
            c=b.new_context(viewport={'width':844,'height':390},device_scale_factor=3,has_touch=True,is_mobile=True,service_workers='block');g=c.new_page();g.add_init_script(HOOK);g.goto(f'http://localhost:{port}/?lite',wait_until='commit');g.wait_for_function('window.__game',timeout=60000)
            out.append(g.evaluate("Art.made.icons.slice(1,20).map(c=>[...c.getContext('2d').getImageData(0,0,288,288).data])"))
            r=g.evaluate("()=>{play(1);for(let i=0;i<40;i++){X.fl_step(H,15);S=[...pack(7)[1]];events()};cam.d=70;return new Promise(r=>setTimeout(()=>{const f=R.frame;let n=0;__n=[0,0];R.frame=F=>{f(F);if(++n===60){R.frame=f;const gl=document.querySelector('#view').getContext('webgl2');r([__n[0]/60,__n[1]/60,S[11]])}}},2500))}")
            print(w,'calls a frame %.1f, %.0fk triangles, %d dead on their feet'%(r[0],r[1]/1000,r[2]));c.close()
        finally:s.terminate();s.wait()
    for k,(x,y) in enumerate(zip(*out)):
        d=[abs(i-j) for i,j in zip(x,y)];print('kind',k+1,'largest step',max(d),'mean %.4f'%(sum(d)/len(d)))
    b.close()
