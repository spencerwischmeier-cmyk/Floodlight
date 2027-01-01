# Lets a whole siege run at triple speed and checks the survivors every second: nobody in a building or outside the walls, no errors, and a lost graphics context comes back. python3 tools/crew_soak.py [seconds]
import subprocess,sys,os,json
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));T=int(sys.argv[1]) if len(sys.argv)>1 else 40;port=int(os.environ.get('PORT','8152'))
srv=subprocess.Popen(['python3','-m','http.server',str(port),'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
CHK="""()=>{const K=window.KREW,[m,d]=__game.things,bad={},n={};let fall=0,wr=0;for(let i=0;i<m;i++)if(d[i*8+2]===8||d[i*8+2]===9)wr=Math.max(wr,Math.hypot(d[i*8]-128,d[i*8+1]-128));for(const a of K.crew){const s=a.state===3?'in':a.clip;n[s]=(n[s]||0)+1;if(a.vis<.5)continue;if(wr&&Math.hypot(a.x-128,a.z-128)>wr)bad.outside=(bad.outside||0)+1;if(a.h>.1||a.post&&[10,20,21,23,25].includes(a.post.k))continue;for(let i=0;i<m;i++){const k=d[i*8+2],h=k===0?3.6:k===8||k===9||k===11?.9:1.5;if((k!==1||a.near<0)&&Math.abs(a.x-d[i*8])<h&&Math.abs(a.z-d[i*8+1])<h)bad['k'+k]=(bad['k'+k]||0)+1}}return JSON.stringify([m,K.crew.length,n,bad,+__game.S[17].toFixed(0),+__game.S[20].toFixed(2),__game.S[9]])}"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'] if os.environ.get('GPU') else ['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);w=b.new_page();w.goto(f'http://localhost:{port}/',wait_until='commit');w.wait_for_timeout(2500);w.close()
    g=b.new_context(viewport={'width':900,'height':600},service_workers='block').new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:500]));g.on('console',lambda m:m.type=='error' and print('LOG',m.text[:300]))
    g.route('**/crew.js',lambda r:r.fulfill(body=open(R+'/web/crew.js').read()+';{const k=Crew;Crew=C=>window.KREW=k(C)}',content_type='text/javascript'))
    g.route('**/horde.js',lambda r:r.fulfill(body=open(R+'/web/horde.js').read()+';{const k=Rig;Rig=(...a)=>{const t=performance.now(),r=k(...a);console.log("rig",(performance.now()-t).toFixed(1));(window.RT=window.RT||[]).push(performance.now()-t);return r}}',content_type='text/javascript'))
    for mode in(1,0):
        g.goto(f'http://localhost:{port}/'+os.environ.get('Q',''),wait_until='commit');g.wait_for_function('window.__game',timeout=60000);print('unpack ms',g.evaluate('RT.map(x=>+x.toFixed(1))'));g.evaluate(f"__game.play({mode});document.querySelectorAll('button').forEach(b=>b.textContent.trim()=='3×'&&b.click())")
        if mode==0:g.wait_for_timeout(6000);g.evaluate('__game.cmd(4)')
        for i in range(T if mode else T//3):
            if i in(4,8,12):print('built on',g.evaluate("(()=>{let n=0;window.PUT=window.PUT||[];for(const a of KREW.crew){if(a.vis<.9||a.state===3||n>14)continue;const x=Math.round(a.x/2)*2,z=Math.round(a.z/2)*2,k=n%3?1:3;if(__game.cmd(0,k,x,z)===0){n++;PUT.push([x,z])}}return n})()"))
            if i==16:print('sold',g.evaluate("(()=>{let n=0;for(const [x,z] of PUT)if(__game.cmd(1,0,x,z)===0)n++;return n})()"))
            g.wait_for_timeout(1000);r=g.evaluate(CHK)
            if i%8==7 or json.loads(r)[3]:print(i,r)
        if mode:g.evaluate("(()=>{const e=document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context');e.loseContext();setTimeout(()=>e.restoreContext(),600)})()");g.wait_for_timeout(5000);print('after a lost context',g.evaluate(CHK))
finally:srv.terminate()
