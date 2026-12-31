# Pictures of the special zombies at work: python3 tools/foes_look.py outdir [scene ...]. GPU=1 on a machine with a real GPU, LITE=1 for the phone shaders.
import subprocess,sys,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));out=sys.argv[1];os.makedirs(out,exist_ok=True);want=sys.argv[2:];port=int(os.environ.get('PORT','8161'));q='?lite' if os.environ.get('LITE') else ''
args=['--no-sandbox','--ignore-gpu-blocklist']+(['--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'] if os.environ.get('GPU') else ['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
# post(day, guns, secs): a base with those guns, some seconds into that night. eye(kind, d): the camera on the body of that kind that is busy, or nearest to the base.
JS='''window.post=(day,guns,secs)=>{Weather.force&&Weather.force('clear');play(0);let d=[...pack(10)[1].slice(0,pack(10)[0])];d[1]=day;d[2]=90000;d[3]=9000;play(0,d);for(let i=0;i<9;i++)for(const s of[1,-1])cmd(0,2,128+s*(5+i%3*4.2),112+(i/3|0)*4.4);for(let i=0;i<16;i++){const a=i/16*6.283,k=guns[i%guns.length],r=k===13?14:20;cmd(0,k,128+Math.cos(a)*r,128+Math.sin(a)*r)}cmd(4);X.fl_step(H,secs*30);foeSaid=255;day=0};
window.eye=(k,d)=>{mem(view,17).fill(0);for(let i=0;i<4;i++)mem(view,17)[i*4+3]=1;const [n,h]=pack(0);let b=1e9,at=null;for(let i=0;i<n;i++){const o=i*6;if((h[o+5]&15)!==k)continue;const r=Math.hypot(h[o]-128,h[o+1]-128)-(h[o+5]&(1024|256)?60:0);if(r<b){b=r;at=[h[o],h[o+1]]}}if(at){cam.x=at[0];cam.z=at[1]}cam.d=d;cam.vx=cam.vz=0};
window.busy=(k,d,t=0)=>{let n=0;const f=()=>{X.fl_step(H,2);mem(view,17).fill(0);const m=mem(view,17);for(let i=0;i<4;i++)m[i*4+3]=1;const [c,h]=pack(0);let hit=null;for(let i=0;i<c;i++){const o=i*6;if((h[o+5]&15)===k&&(h[o+5]&(1024|256))&&(k!==5||(h[o+5]>>11)>20))hit=[h[o],h[o+1]]}if(hit){cam.x=hit[0];cam.z=hit[1];cam.d=d;return true}return n++<900?f():false};return f()};
window.zones=l=>{MORE.over.push(F=>{F.nZones=l.length;F.zones=new Float32Array(l.flat())})};0'''
S={'spit':(1440,960,"post(4,[10],34);busy(4,34)",1.2),'spitwide':(1440,960,"post(4,[10],44);busy(4,95);cam.x=(cam.x+128)/2;cam.z=(cam.z+128)/2",1.5),'climb':(1440,960,"post(5,[10],24);busy(5,26)",.35),'scream':(1440,960,"post(6,[10,13],20);busy(6,48)",.5),'armour':(1440,960,"post(7,[10],24);eye(7,30)",.4),
 'crowd':(1440,960,"post(7,[10,13,15],30);cam.x=128;cam.z=170;cam.d=120",1.5),'climbday':(1440,960,"post(5,[11],23);busy(5,30);day=1",.2),'climbside':(1440,960,"post(5,[11],25);busy(5,22);cam.yaw+=1.57",.3),'phone':(393,760,"post(7,[10,13,15],30);cam.x=128;cam.z=160;cam.d=90",1.5),
 'ground':(1440,960,"post(4,[10],1);zones([[116,166,5,9,0],[130,166,6,9,1],[143,166,3,9,2],[150,172,3,9,2],[108,176,3,9,0],[128,180,9,9,1]]);cam.x=130;cam.z=170;cam.d=44",2),'groundday':(1440,960,"play(0);day=1;zones([[116,166,5,9,0],[130,166,6,9,1],[143,166,3,9,2]]);cam.x=130;cam.z=168;cam.d=40",3)}
srv=subprocess.Popen(['python3','-m','http.server',str(port),'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=args)
    for n,(w,h,js,t) in S.items():
        if want and n not in want: continue
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if w<500 else 1,service_workers='block');g=c.new_page();er=[]
        g.on('pageerror',lambda e:er.append(str(e)[:300]));g.on('console',lambda m:m.type in('error','warning') and not any(q in m.text for q in('ReadPixels','ervice Worker','offline copy')) and er.append(m.text[:600]))
        g.goto(f'http://localhost:{port}/{q}',wait_until='commit');g.wait_for_function('window.__game',timeout=90000);g.wait_for_timeout(600);g.evaluate(JS);r=g.evaluate(js+";['#hud','#marks','#toast','#card'].forEach(q=>document.querySelector(q).style.display='none')");g.wait_for_timeout(int(t*1000))
        fps=g.evaluate('new Promise(r=>{let n=0,a=performance.now();const f=()=>{n++;const t=performance.now()-a;t>900?r(n/t*1000):requestAnimationFrame(f)};f()})') if os.environ.get('FPS') else 0
        g.screenshot(path=f'{out}/{n}.png',timeout=120000);print(n,'fps %.0f'%fps,er[:3],g.evaluate('[S[8],S[11],S[15]]'));c.close()
    b.close()
finally:srv.terminate()
