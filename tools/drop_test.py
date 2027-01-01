# A real night with a supply drop and a real blackout, played by the rules: python3 tools/drop_test.py [out.jpg]. Prints what the page sees, and any error. PORT=n.
import subprocess,sys,os
from playwright.sync_api import sync_playwright
from PIL import Image
from io import BytesIO
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));port=int(os.environ.get('PORT','8339'));out=sys.argv[1] if len(sys.argv)>1 else '/tmp/drop.jpg';s=subprocess.Popen(['python3','-m','http.server',str(port),'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);P=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'])
    for n in map(int,os.environ.get('NIGHTS','2,4,7').split(',')):
        g=b.new_context(viewport={'width':900,'height':520},service_workers='block').new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:400]));g.on('console',lambda m:m.type=='error' and print('LOG',m.text[:300]));g.goto(f'http://localhost:{port}/?lite',wait_until='commit');g.wait_for_function('window.__game',timeout=60000);g.add_style_tag(content='#hud,#marks,#toast,#card,#keys{display:none!important}')
        g.evaluate("(n)=>{play(0);const d=[...pack(10)[1].slice(0,pack(10)[0])];d[1]=n;d[2]=90000;d[3]=9000;d[4]=5000;d[5]=9000;play(0,d);S=[...pack(7)[1]];for(let a=0;a<6.28;a+=.35){const x=128+Math.cos(a)*24,z=128+Math.sin(a)*24;for(let r=0;r<3;r++)cmd(0,[10,13,10,14,15,11][Math.floor(a*3)%6],x,z);cmd(7,0,x,z);cmd(7,0,x,z)}for(let a=0;a<6.28;a+=.5)cmd(0,2,128+Math.cos(a)*15,128+Math.sin(a)*15);window.EV=[];MORE.event.push((t,x,z,v)=>t>49&&t<57&&EV.push([t,+S[17].toFixed(0),+x.toFixed(0),+z.toFixed(0),+v.toFixed(1)]));cmd(4);setSpeed(3);window.D=()=>{const k=window.DROP;}}",n)
        seen=0
        for i in range(int(os.environ.get('SECS','60'))):
            g.wait_for_timeout(1000);e=g.evaluate("[EV.splice(0),S[137],S[138],S[9],S[140],+S[143].toFixed(2)]")
            if e[0]:print(n,i,e,flush=True)
            for v in e[0]:
                if v[0] in(53,54,55,51) and len(P)<30:
                    if v[0]!=51:g.evaluate(f"cam.x={v[2]};cam.z={v[3]};cam.d=46")
                    else:g.evaluate("cam.x=128;cam.z=134;cam.d=46")
                    g.wait_for_timeout(700);P.append(Image.open(BytesIO(g.screenshot())).convert('RGB'))
            if not e[3]:
                if not seen:g.evaluate("document.querySelectorAll('button').forEach(b=>b.textContent.trim()==='Later'&&b.click());setSpeed(1)");g.evaluate("(()=>{const o=R.cam;cam.d=60})()");[(g.wait_for_timeout(2600),P.append(Image.open(BytesIO(g.screenshot())).convert('RGB'))) for _ in range(5)];P.append(Image.open(BytesIO(g.screenshot())).convert('RGB'));seen=1;print(n,'dawn',i)
                else:break
        g.close()
finally:s.terminate()
if P:
    o=Image.new('RGB',(1800,520*((len(P)+1)//2)));[o.paste(q,(900*(i%2),520*(i//2))) for i,q in enumerate(P)];o.save(out,quality=85)
