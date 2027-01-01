# The same frozen siege drawn with different model thresholds, cut out at full size: python3 tools/lod.py out.jpg "[52,19,12]" "[60,30,18]", or one number: pixels per metre from which buildings get the fine model (real GPU). D=camera distance PORT=n
import subprocess,sys,os
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));src=open(R+'/tools/perf.py').read();A=eval(src[src.index("A=[")+2:src.index("]",src.index("A=["))+1]);port=os.environ.get('PORT','8182');im=[]
s=subprocess.Popen(['python3','-m','http.server',port,'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A);c=b.new_context(viewport={'width':844,'height':390},device_scale_factor=3,has_touch=True,is_mobile=True,service_workers='block');g=c.new_page();g.on('pageerror',lambda e:print(str(e)[:300]))
    g.route('**/horde.js*',lambda r:r.fulfill(body=open(R+'/web/horde.js').read().replace('let crowd = 1;','window.__F = FINE; let crowd = 1;'),content_type='text/javascript'))
    g.route('**/world.js*',lambda r:r.fulfill(body=open(R+'/web/world.js').read().replace('vp[9]) / 17','vp[9]) / (window.__q||17)'),content_type='text/javascript'))
    g.goto(f'http://localhost:{port}/?lite',wait_until='commit');g.wait_for_function('window.__game',timeout=60000);g.add_style_tag(content='#hud,#marks,#toast,#card,#keys{display:none!important}')
    for d in os.environ.get('D','70,130').split(','):
        g.evaluate("()=>{play(1);for(let i=0;i<40;i++){X.fl_step(H,15);S=[...pack(7)[1]];events()};cam.d=%s}"%d);g.wait_for_timeout(3500);g.evaluate("()=>{paused=true}");g.wait_for_timeout(400)
        for k in sys.argv[2:]:
            g.evaluate("()=>{if((%s).length)for(let i=0;i<3;i++)__F[i]=%s;else __q=%s}"%(k,k,k));g.wait_for_timeout(400);g.screenshot(path='/tmp/lod.png');q=Image.open('/tmp/lod.png').convert('RGB').crop(tuple(map(int,os.environ.get('CROP','900,0,1900,420').split(',')))).resize((1000,420),Image.LANCZOS);ImageDraw.Draw(q).text((8,6),d+' '+k,fill=(255,255,120));im.append(q)
        g.evaluate("()=>{paused=false}")
    b.close()
finally:s.terminate()
n=len(sys.argv)-2;S=Image.new('RGB',(1000*len(im)//n,420*n))
for i,q in enumerate(im):S.paste(q,(i//n*1000,i%n*420))
S.save(sys.argv[1],quality=90)
