# The graphics card's own time for a frame, old against new, both running at the same moment so that a busy machine hurts both alike: python3 tools/ab.py olddir newdir [scene ...] (real GPU). PORT=n OMEN=1..6 (new only) SECS=10 SEED=7. Gives the 20th and 50th percentile in ms on a canvas of 4 x.
import subprocess,sys,os
from playwright.sync_api import sync_playwright
port=int(os.environ.get('PORT','8157'));SECS=int(os.environ.get('SECS','10'));OMEN=os.environ.get('OMEN','')
A=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu','--enable-unsafe-webgpu','--enable-webgl-developer-extensions','--enable-privileged-webgl-extension']
HOOK="(()=>{let a="+os.environ.get('SEED','7')+";Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};const raf=window.requestAnimationFrame.bind(window),G=window.__G={ms:[],js:[],q:[]};let gl,ext;window.requestAnimationFrame=f=>f.name!=='loop'?raf(f):raf(t=>{if(!gl){gl=document.querySelector('#view').getContext('webgl2');ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')}let q=null;if(ext&&G.on&&G.q.length<6){q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q)}const t0=performance.now();f(t);G.on&&G.js.push(performance.now()-t0);if(q){gl.endQuery(ext.TIME_ELAPSED_EXT);G.q.push(q)}while(G.q.length&&gl.getQueryParameter(G.q[0],gl.QUERY_RESULT_AVAILABLE)){const k=G.q.shift();G.ms.push(gl.getQueryParameter(k,gl.QUERY_RESULT)/1e6);gl.deleteQuery(k)}})})()"
# man10, man13, man15: the new one stands behind that gun in the siege, the old one shows the normal view of the same siege. UP=1: an upright phone. TITLE=1: the old one shows the title scene instead.
MAN={'man10':"const K=10;__game.play(1);__game.cam.d=70;if(typeof Man==='object'){const go=()=>{if(Man.id>=0||!playing)return;stats();const a=S[52],l=[],n=bd[0],d=bd[1];for(let i=0;i<n;i++)if(d[i*8+2]===K)l.push([Math.cos(Math.atan2(d[i*8+1]-128,d[i*8]-128)-a)*Math.hypot(d[i*8]-128,d[i*8+1]-128),d[i*8+7]]);l.sort((x,y)=>y[0]-x[0]);if(l[0])Man.enter(l[0][1])};setTimeout(go,300);setInterval(go,1000)}",'man13':"const K=13;__game.play(1);__game.cam.d=70;if(typeof Man==='object'){const go=()=>{if(Man.id>=0||!playing)return;stats();const a=S[52],l=[],n=bd[0],d=bd[1];for(let i=0;i<n;i++)if(d[i*8+2]===K)l.push([Math.cos(Math.atan2(d[i*8+1]-128,d[i*8]-128)-a)*Math.hypot(d[i*8]-128,d[i*8+1]-128),d[i*8+7]]);l.sort((x,y)=>y[0]-x[0]);if(l[0])Man.enter(l[0][1])};setTimeout(go,300);setInterval(go,1000)}",'man15':"const K=15;__game.play(1);__game.cam.d=70;if(typeof Man==='object'){const go=()=>{if(Man.id>=0||!playing)return;stats();const a=S[52],l=[],n=bd[0],d=bd[1];for(let i=0;i<n;i++)if(d[i*8+2]===K)l.push([Math.cos(Math.atan2(d[i*8+1]-128,d[i*8]-128)-a)*Math.hypot(d[i*8]-128,d[i*8+1]-128),d[i*8+7]]);l.sort((x,y)=>y[0]-x[0]);if(l[0])Man.enter(l[0][1])};setTimeout(go,300);setInterval(go,1000)}"}
SC={'siege':"__game.play(1);__game.cam.d=70",'far':"__game.play(1);__game.cam.d=130",'strike':"__game.play(1);__game.cam.d=70;const f=()=>{for(let i=-1;i<2;i++)R.event(5,cam.x+(cam.x-128)*.15+i*9,cam.z+(cam.z-128)*.15+i*6,8)};f();setInterval(f,900)",'title':"0",**MAN}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A);srv=[subprocess.Popen(['python3','-m','http.server',str(port+i),'-d',d],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL) for i,d in enumerate(sys.argv[1:3])]
    try:
        for n in sys.argv[3:] or ['siege','strike']:
            P=[]
            for i in(0,1):
                c=b.new_context(viewport={'width':390,'height':844} if os.environ.get('UP') else {'width':844,'height':390},device_scale_factor=3,has_touch=True,is_mobile=True,service_workers='block');g=c.new_page();g.add_init_script(HOOK);g.goto(f'http://localhost:{port+i}/?lite',wait_until='commit');P.append(g)
            for g in P:g.wait_for_function('window.__game',timeout=90000,polling=100)
            for i,g in enumerate(P):g.evaluate('()=>{'+('0' if os.environ.get('TITLE') and not i else SC[n])+(f';__game.omen({OMEN},1)' if OMEN and i else '')+'}')
            P[0].wait_for_timeout(4000)
            for g in P:g.evaluate('()=>{__game.scale=4;__G.on=1;setInterval(()=>{__game.scale=4},50)}')
            P[0].wait_for_timeout(SECS*1000)
            for i,g in enumerate(P):
                r=g.evaluate("()=>{const s=a=>{a=a.slice(5).sort((x,y)=>x-y);return[a[a.length*.2|0],a[a.length>>1]]};return[s(__G.ms),s(__G.js),__G.ms.length]}");print(f"{n:7} {['old','new'][i]}  gpu {r[0][0] or 0:6.3f} {r[0][1] or 0:6.3f} ms   js {r[1][0]:5.2f} {r[1][1]:5.2f} ms   frames {r[2]}",flush=True)
            for g in P:g.context.close()
    finally:
        for s in srv:s.terminate()
        b.close()
