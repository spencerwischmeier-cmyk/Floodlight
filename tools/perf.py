# Where a frame's time goes, old against new: python3 tools/perf.py webdir [webdir2] (real GPU). Env: Q=?lite PORT=n SLOW=4 (processor pace of a phone) SCENES=siege,far,night,day
# js = processor time of one frame in ms (median, 95th); calls, tris, kb = draw calls, thousand triangles and kilobytes sent to the card per frame; gpu = ms per frame on a huge canvas with waits for the card; load = ms to the title; tex = megabytes of textures; heap = kilobytes of garbage per frame.
import subprocess,sys,os,json
from playwright.sync_api import sync_playwright
port=int(os.environ.get('PORT','8157'));SLOW=float(os.environ.get('SLOW','4'));Q=os.environ.get('Q','?lite');want=os.environ.get('SCENES','siege,far,day').split(',')
A=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu','--disable-frame-rate-limit','--disable-gpu-vsync','--enable-precise-memory-info','--js-flags=--expose-gc']
HOOK="""(()=>{const P=WebGL2RenderingContext.prototype,C=window.__C={c:0,t:0,b:0,x:0,js:[]},size=new Map();let cur=null,unit=0;const on={};
const w=(n,f)=>{const o=P[n];P[n]=function(...a){f.call(this,a);return o.apply(this,a)}};const tri=(m,n,k=1)=>{C.c++;C.t+=(m===4?n/3:m===5||m===6?n-2:0)*k};
w('drawArrays',a=>tri(a[0],a[2]));w('drawElements',a=>tri(a[0],a[1]));w('drawArraysInstanced',a=>tri(a[0],a[2],a[3]));w('drawElementsInstanced',a=>tri(a[0],a[1],a[4]));
w('bufferSubData',a=>{const d=a[2],n=a[4]!=null&&a[4]>0?a[4]*(d.BYTES_PER_ELEMENT||1):d.byteLength;C.b+=n||0});w('texSubImage2D',a=>{const d=a[8];if(d&&d.byteLength)C.b+=a[4]*a[5]*(d.byteLength/(a[4]*a[5])>4?16:4)});
w('activeTexture',a=>{unit=a[0]});w('bindTexture',a=>{on[unit+':'+a[0]]=a[1]});const put=(a,w,h,d=1)=>{const t=on[unit+':'+a[0]];if(t){const k=a[0]+':'+a[1],m=size.get(t)||{};m[k]=w*h*d;size.set(t,m)}};
const bpp={0x8058:4,0x8C43:4,0x881A:8,0x8814:16,0x822D:2,0x822E:4,0x822B:2,0x8229:1,0x81A6:4,0x8CAC:4,0x81A5:2,0x8C3A:4,0x1908:4};w('texImage2D',a=>{const s=a.length<=6?[a[5].width,a[5].height]:[a[3],a[4]];put(a,s[0],s[1],bpp[a[2]]||4)});w('texStorage2D',a=>put(a,a[3],a[4],(bpp[a[2]]||4)*(a[1]>1?1.33:1)));w('generateMipmap',a=>{const t=on[unit+':'+a[0]];if(t){const m=size.get(t);if(m)m.mip=Object.values(m)[0]*.33}});
C.tex=()=>{let n=0;for(const m of size.values())for(const v of Object.values(m))n+=v;return n/1048576};
const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>raf(t=>{const a=performance.now();f(t);if(f.name==='loop'){C.js.push(performance.now()-a);C.x++}})})()"""
SC={'strike':"__game.play(1);__game.cam.d=70;const f=()=>{S[0]=9e9;for(let i=-1;i<2;i++)R.event(5,cam.x+(cam.x-128)*.15+i*9,cam.z+(cam.z-128)*.15+i*6,8)};f();setInterval(f,900)",'siege':"__game.play(1);__game.cam.d=70",'far':"__game.play(1);__game.cam.d=130",'day':"__game.play(0);__game.cam.d=55",'night':"__game.play(0);__game.cmd(4);__game.step(1200);__game.cam.d=60"}
res=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A)
    for wd in sys.argv[1:]:
        srv=subprocess.Popen(['python3','-m','http.server',str(port),'-d',wd],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        try:
            for n in want:
                c=b.new_context(viewport={'width':844,'height':390},device_scale_factor=3,has_touch=True,is_mobile=True,service_workers='block');g=c.new_page();g.add_init_script(HOOK);g.add_init_script('(()=>{let a='+os.environ.get('SEED','7')+';Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})()');s=c.new_cdp_session(g);s.send('Emulation.setCPUThrottlingRate',{'rate':SLOW})
                g.goto(f'http://localhost:{port}/'+Q,wait_until='commit');g.wait_for_function('window.__game',timeout=90000,polling=100);load=g.evaluate('performance.now()');g.evaluate('()=>{'+SC[n]+'}');g.wait_for_timeout(3500)
                r=g.evaluate("""async()=>{const C=window.__C;window.gc&&gc();C.c=C.t=C.b=C.x=0;C.js=[];let garbage=0,last=performance.memory.usedJSHeapSize;const t0=performance.now();await new Promise(r=>{const f=()=>{const h=performance.memory.usedJSHeapSize;if(h>last)garbage+=h-last;last=h;performance.now()-t0>4000?r():requestAnimationFrame(f)};f()});const j=C.js.slice().sort((a,b)=>a-b),n=C.x||1;return {js:j[j.length>>1],p95:j[Math.floor(j.length*.95)],calls:C.c/n,tris:C.t/n/1000,kb:C.b/n/1024,heap:garbage/n/1024,fps:n/4,tex:C.tex()}}""")
                s.send('Emulation.setCPUThrottlingRate',{'rate':1})
                r['gpu']=g.evaluate("""async()=>{const cv=document.querySelector('#view'),gl=cv.getContext('webgl2'),px=new Uint8Array(4);let n=0,a=performance.now();const v=await new Promise(r=>{let k=0;const f=()=>{__game.scale=4;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);if(++k===20){n=0;a=performance.now()}n++;const t=performance.now()-a;k>20&&t>2500?r(t/n):requestAnimationFrame(f)};f()});return v}""")
                r['load']=load;print(f"{wd[-14:]:14} {n:6} js {r['js']:5.2f}/{r['p95']:5.2f} ms  calls {r['calls']:4.0f}  tris {r['tris']:5.0f}k  up {r['kb']:5.0f} KB  gpu {r['gpu']:5.2f} ms  fps {r['fps']:4.0f}  heap {r['heap']:5.1f} KB  tex {r['tex']:4.0f} MB  load {r['load']:5.0f} ms",flush=True);c.close()
        finally: srv.terminate();srv.wait()
    b.close()
