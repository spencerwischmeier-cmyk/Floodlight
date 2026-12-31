# lead's pictures of the merged game: lead.py webdir outdir [names]
import subprocess,sys,os
from playwright.sync_api import sync_playwright
W,out=sys.argv[1:3];want=sys.argv[3:];os.makedirs(out,exist_ok=True);port=os.environ.get('PORT','8170')
A=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu']
POST="const post=(day,sup=2600)=>{play(0);const d=[...pack(10)[1].slice(0,pack(10)[0])];d[1]=day;d[2]=sup;d[3]=400;d[4]=5000;d[5]=900;d[6]=2;d[9]=1;return d};"
ARM="const arm=()=>{for(let a=0;a<6.28;a+=.35){const x=128+Math.cos(a)*24,z=128+Math.sin(a)*24;cmd(0,[10,13,12,14][Math.floor(a*3)%4],x,z);cmd(7,0,x,z);cmd(7,0,x,z)}for(let a=0;a<6.28;a+=.06)cmd(0,17,128+Math.cos(a)*46,128+Math.sin(a)*46);for(let a=0;a<6.28;a+=.1)cmd(0,16,128+Math.cos(a)*52,128+Math.sin(a)*52)};"
def night(day,secs,extra='',d=70):return POST+ARM+f"play(0,post({day},9000));S=[...pack(7)[1]];arm();cmd(4);for(let i=0;i<{secs*2};i++){{X.fl_step(H,15);S=[...pack(7)[1]];events()}};{extra};cam.d={d}"
AT="const a=S[52];cam.x=128+Math.cos(a)*42;cam.z=128+Math.sin(a)*42;cam.yaw=Math.atan2(-Math.cos(a),-Math.sin(a))"
B="if(S[79]){cam.x=S[81];cam.z=S[82];}"
V={'title':((844,390),'title()',3),'titleP':((393,760),'title()',3),'dawn5':((844,390),POST+"play(0,post(5))",5),'dawn5P':((393,760),POST+"play(0,post(5))",5),
'n4':((1280,800),night(4,30,AT,60),4),'n7':((1280,800),night(7,40,AT,60),4),'boss5':((1280,800),night(5,48,B,48),3),'boss10':((1280,800),night(10,70,B,60),3),'boss5L':((844,390),night(5,48,B,48),3),
'traps':((1280,800),POST+ARM+"play(0,post(6,9000));arm();cam.x=128;cam.z=170;cam.d=46",4)}
s=subprocess.Popen(['python3','-m','http.server',port,'-d',W],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A);c=b.new_context();c.new_page().goto('about:blank')
    for n,((w,h),js,t) in V.items():
        if want and n not in want:continue
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if w<900 else 1,service_workers='block',has_touch=w<900);g=c.new_page();er=[]
        g.on('pageerror',lambda e:er.append(str(e)[:300]));g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=60000);g.wait_for_timeout(700)
        try:g.evaluate('()=>{'+js+'}')
        except Exception as e:er.append(str(e)[:300])
        g.wait_for_timeout(t*1000);g.screenshot(path=f'{out}/{n}.png');print(n,er[:3],g.evaluate('[S[8],S[11],S[79],S[20],S[14]].map(v=>Math.round(v*100)/100)'),flush=True);c.close()
finally:s.terminate()
