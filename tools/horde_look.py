# A parade of walkers, clawing, special and fallen ones as a phone draws them, to judge the art: python3 tools/horde_look.py out.jpg [night mid day] (real GPU).
import subprocess,sys,os
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
W=os.environ.get('W',os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/web');out=sys.argv[1];want=sys.argv[2:];port='8184'
A=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu']
# a parade: rows of walkers, clawing ones, special ones and fallen ones, drawn in place of the real horde
JS='''(day,d,mode)=>{Weather.force&&Weather.force('clear');play(0);const P=[...pack(10)[1].slice(0,pack(10)[0])];P[1]=3;P[2]=90000;P[3]=9000;play(0,P);S=[...pack(7)[1]];cmd(0,10,128,140);if(!day)cmd(4);X.fl_step(H,20);S=[...pack(7)[1]];
const fr=x=>x-Math.floor(x),h=[],c=[];let n=0;const sd=i=>fr(i*.61803+.137);
for(let r=0;r<3;r++)for(let i=0;i<14;i++)h.push(117+i*1.7+(r&1)*.8,166+r*2.6,(sd(i+r*9)-.5)*.5,-1+0*i,sd(i+r*14),(i%5==4?1:0)+(r==2?16:0));
for(let i=0;i<9;i++){const k=[3,2,4,5,6,7,3,2,6][i];h.push(114+i*3.4,175,.12*(i%3-1),-1,sd(i+50),k)}
if(mode>1){h.length=0;for(let r=0;r<3;r++)for(let i=0;i<9;i++)c.push(118+i*2.4,0,163+r*3.4,i*.7+r,.3,0)}else for(let i=0;i<22;i++)c.push(114+(i%11)*2.8,0.0,159.5+(i/11|0)*2.6+.5*sd(i+7),sd(i+3)*6.28,i%3?1.5708:-1.5708,i%9==8?3:i%7==6?4:0);
if(mode==1)for(let i=0;i<24;i++)c.push(116+i*1.05,0,164+(i%3)*.5,i*2.1,i%2?1.57:0,15);
if(mode>2){h.length=c.length=0;S[0]=9e9;for(let a=0;a<6.28;a+=.06)cmd(0,17,128+Math.cos(a)*46,128+Math.sin(a)*46);const n=mode>3?420:90;for(let i=0;i<n;i++){const a=1.5708+(sd(i+5)-.5)*(mode>3?1.1:.62),r=(mode>3?50.5:49.4)+(i%(mode>3?30:6))*1.05+sd(i+9)*.5;h.push(128+Math.cos(a)*r,128+Math.sin(a)*r,-Math.cos(a),-Math.sin(a),sd(i*1.7+.3),(i%7==6?1:0)+(i%(mode>3?30:6)<2?16:0)+(i%61==60?3:0))}for(let i=0;i<(mode>3?160:30);i++){const a=1.5708+(sd(i+55)-.5)*1.1,r=50+sd(i*3+1)*30;c.push(128+Math.cos(a)*r,0,128+Math.sin(a)*r,sd(i+3)*6.28,1.5708,0)}}
MORE.over.push(F=>{if(mode>1&&!F.dt)return;F.nZ=h.length/6;F.horde=new Float32Array(h);F.nC=c.length/6;F.corpses=new Float32Array(c);day>0&&0});cam.x=128;cam.z=mode>3?192:mode>2?175:167;cam.yaw=Math.PI;cam.d=d;if(mode==3)cam.yaw=Math.PI-.7}'''
V={'night':((844,390),0,24,1),'mid':((844,390),0,42,1),'day':((844,390),1,26,1),'falls':((844,390),1,19,2),'wall':((844,390),0,19,3),'crowd':((844,390),0,62,4)}
s=subprocess.Popen(['python3','-m','http.server',port,'-d',W],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);im=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A)
    for n,((w,h),day,d,_) in V.items():
        if want and n not in want:continue
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,service_workers='block',has_touch=True,is_mobile=True);g=c.new_page();er=[]
        g.on('pageerror',lambda e:er.append(str(e)[:400]));g.on('console',lambda m:m.type=='error' and er.append(m.text[:600]));g.goto(f'http://localhost:{port}/?lite',wait_until='commit');g.wait_for_function('window.__game',timeout=60000);g.wait_for_timeout(500)
        g.add_style_tag(content='#hud,#marks,#toast,#card,#keys{display:none!important}')
        try:g.evaluate('('+JS+')('+f'{day},{d},{_})')
        except Exception as e:er.append(str(e)[:300])
        g.wait_for_timeout(2600 if n!='falls' else 250);f=f'/tmp/zoo_{n}.png';g.screenshot(path=f);im.append(f)
        if n=='falls':
            for k in(1,2,3):g.wait_for_timeout(200);f=f'/tmp/zoo_{n}{k}.png';g.screenshot(path=f);im.append(f)
        print(n,er[:3],flush=True);c.close()
finally:s.terminate()
I=[Image.open(f).convert('RGB') for f in im];S=Image.new('RGB',(I[0].width,sum(i.height for i in I)));y=0
for i in I:S.paste(i,(0,y));y+=i.height
S.save(out,quality=88)
