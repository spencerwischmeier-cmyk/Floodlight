# Pictures of boss nights on a machine with a real GPU: python3 tools/boss_look.py outdir [name ...]
import subprocess,sys,os
from playwright.sync_api import sync_playwright
out=sys.argv[1];os.makedirs(out,exist_ok=True);want=sys.argv[2:]
B="""window.boss=(d,secs,dist,strong)=>{play(0);const D=[...pack(10)[1].slice(0,pack(10)[0])];D[1]=d;D[2]=60000;D[3]=9000;D[4]=9000;D[5]=900;play(0,D);
 const a=S[52];for(let i=0;i<26;i++){const an=a+(i/25-.5)*2.2;const r=19+(i%3)*2;cmd(0,2,128-Math.cos(a)*12+(i%5-2)*5,128-Math.sin(a)*12+(i/5|0)*5-10);cmd(0,6,128+(i%6-3)*6,128+20*(i%2?1:-1));cmd(0,[10,15,13,10,11][i%5],128+Math.cos(an)*r,128+Math.sin(an)*r)}
 cmd(4);if(d>9)X.fl_step(H,1);const t0=()=>S[79]?0:1;let n=0;while(n<secs*2){X.fl_step(H,15);S=[...pack(7)[1]];const e=pack(8);if(S[79])n++;}cam.x=S[81];cam.z=S[82];cam.d=dist;cam.yaw=Math.atan2(S[81]-128,S[82]-128);};"""
follow="setInterval(()=>{if(S[79]){cam.x+=(S[81]-cam.x)*.2;cam.z+=(S[82]-cam.z)*.2}},50);"
V={'walkB':("boss(5,24,30);"+follow,4,1440,900),'slamB':("boss(5,30,38);"+follow+"window.__w=()=>{const[m,h]=pack(11);for(let i=0;i<m;i++)if(h[i*7+5]===21&&h[i*7+4]<.35)return 1;return 0}",'w',1440,900),
 'faceB':("boss(5,16,22);cam.yaw+=2.6;"+follow,1.2,844,390),'faceC':("boss(10,12,36);cam.yaw+=2.6;"+follow,1.2,844,390),
 'landB':("boss(5,30,40);"+follow+"MORE.event.push((t,x,z,v)=>{if(t===26&&v===1)window.__hit=1});window.__w=()=>window.__hit",'w',1440,900),
 'walkC':("boss(10,30,46);"+follow,4,1440,900),'throwC':("boss(10,30,80);cam.x=(S[81]+128)/2;cam.z=(S[82]+128)/2;window.__w=()=>{const[m,h]=pack(11);for(let i=0;i<m;i++)if(h[i*7+5]===20&&h[i*7+4]<1.5&&h[i*7+4]>.9)return 1;return 0}",'w',1440,900),
 'handC':("boss(10,26,60);cam.x=S[81];cam.z=S[82];window.__w=()=>{const[m,h]=pack(11);for(let i=0;i<m;i++)if(h[i*7+5]===20&&h[i*7+4]<2.3&&h[i*7+4]>2.1)return 1;return 0}",'w',1440,900),'flyC':("boss(10,26,70);cam.x=S[81]*.7+128*.3;cam.z=S[82]*.7+128*.3;window.__w=()=>{const[m,h]=pack(11);for(let i=0;i<m;i++)if(h[i*7+5]===20&&h[i*7+4]<1.6&&h[i*7+4]>1.1)return 1;return 0}",'w',1440,900),
 'phoneC':("boss(10,34,90);cam.x=(S[81]+128)/2;cam.z=(S[82]+128)/2;window.__w=()=>{const[m,h]=pack(11);for(let i=0;i<m;i++)if(h[i*7+5]===20&&h[i*7+4]<1.2)return 1;return 0}",'w',844,390),
 'fallB':("boss(5,24,44);"+follow+"MORE.event.push((t,x,z,v)=>{if(t===19){window.__hit=1;cam.x=x;cam.z=z}});setTimeout(()=>{for(let i=0;i<60;i++){cmd(2,3,S[81],S[82]);cmd(2,2,S[81],S[82],1,0);cmd(2,1,S[81],S[82]);cmd(2,0,S[81],S[82])}},300);window.__w=()=>window.__hit||S[80]<=0",'w',1440,900)}
srv=subprocess.Popen(['python3','-m','http.server','8163','-d',os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'])
    for n,(js,t,w,h) in V.items():
        if want and n not in want:continue
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if h<500 else 1,service_workers='block');g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:300]))
        g.goto('http://localhost:8163/',wait_until='commit');g.wait_for_function('window.__game',timeout=60000);g.evaluate(B);'face' in n and g.add_style_tag(content='#hud,#marks,#toast,#card,#keys{display:none!important}');g.evaluate('()=>{'+js+'}')
        try:
            if t=='w':
                g.wait_for_function('window.__w()',timeout=40000)
                if n=='fallB':g.wait_for_timeout(1500)
            else:g.wait_for_timeout(t*1000)
        except Exception as e:er.append('TIMEOUT')
        g.screenshot(path=f'{out}/{n}.png');print(n,er[:3],g.evaluate('[S[79],S[80],S[81],S[82]].map(v=>v.toFixed(2)).join(" ")'),flush=True);c.close()
    b.close()
finally:srv.terminate()
