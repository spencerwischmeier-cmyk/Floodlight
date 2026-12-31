# Pictures of perks at work, for the GPU box.
import subprocess,sys,os
from playwright.sync_api import sync_playwright
out=sys.argv[1];os.makedirs(out,exist_ok=True);R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv=subprocess.Popen(['python3','-m','http.server','8164','-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
MK="""(own,sup)=>{play(0);const d=[...pack(10)[1].slice(0,pack(10)[0])];d[1]=6;d[2]=sup;d[3]=900;for(const p of own)d[24+p]++;play(0,d);dawnPick=0;for(let q=0;q<9;q++)cmd(0,2,112+q%3*4,118+(q/3|0)*5);for(let q=0;q<4;q++)cmd(0,7,140+q%2*4,112-(q>>1)*4);const a=S[52];
const at=(k,r,o)=>{const x=128+Math.cos(a)*r-Math.sin(a)*o,z=128+Math.sin(a)*r+Math.cos(a)*o;return cmd(0,k,x,z)};for(let o=-18;o<=18;o+=2){at(17,33,o);if(o%4===0)at(16,40,o)}for(const o of [-12,-4,4,12])at(12,23.5,o);for(const o of [-8,0,8])at(10,19.5,o);at(14,15,-6);at(14,15,6);at(13,12,0);at(15,16,0);return a}"""
V=[('fire',[6,11,11,18,18,12],34,38,22),('arcs',[7,12,9,10],30,42,22),('strike',[25,30,17],36,60,22),('roof',[18,11,11],0,34,6),('wallday',[11,11,18],24,26,-1),('wire',[12,29,23],33,30,17)]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'])
    for n,own,r,d,t in V:
        if len(sys.argv)>2 and n not in sys.argv[2:]: continue
        c=b.new_context(viewport={'width':1100,'height':620},service_workers='block');g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:300]))
        g.goto('http://localhost:8164/',wait_until='commit');g.wait_for_function('window.__game',timeout=90000)
        a=g.evaluate(f'()=>{{const a=({MK})({own},60000);cam.x=128+Math.cos(a)*{r};cam.z=128+Math.sin(a)*{r};cam.d={d};cam.yaw=Math.atan2(-Math.cos(a),-Math.sin(a))+.4;return a}}')
        if t>0:
            g.evaluate('cmd(4)');g.wait_for_timeout(t*1000)
            if n=='strike': g.evaluate(f'()=>{{cmd(2,2,128+Math.cos({a})*36,128+Math.sin({a})*36,-Math.sin({a}),Math.cos({a}));cmd(2,0,128+Math.cos({a})*30,128+Math.sin({a})*30)}}');g.wait_for_timeout(5000)
        else: g.wait_for_timeout(4000)
        g.screenshot(path=f'{out}/{n}.png');print(n,er,g.evaluate('[S[11],S[14],S[5],S[4]].join()'));c.close()
    b.close()
finally: srv.terminate()
