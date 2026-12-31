# Boss night, six strikes, a gun picked, guns and traps in hand: do the panels keep clear of each other and of the screen's edge? GPU=1 PORT=8166 python3 tools/arms_fit.py outdir
import subprocess,sys,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));out=sys.argv[1];os.makedirs(out,exist_ok=True);port=os.environ.get('PORT','8166');GPU=os.environ.get('GPU');MK=open(R+'/tools/arms_look.py').read().split("MK='''")[1].split("'''")[0].replace('game.open=3','game.open=15').replace('d[17]=3','d[17]=15');bad=0
PAD="window.__pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,value:0}))};usePad(true);"
CHECK="""()=>{const q=['#res','#util','#state','#boss','#hq','#warn','#tonight','#info','#mapBox','#strikes','#dock','#keys','#kinds','#card'].flatMap(s=>[...document.querySelectorAll(s)].map(e=>[s,e])).filter(([s,e])=>!e.hidden&&e.getClientRects().length&&getComputedStyle(e).opacity>.2&&e.childNodes.length).map(([s,e])=>{const r=e.getBoundingClientRect();return [s,r.left,r.top,r.right,r.bottom]}).filter(r=>r[3]-r[1]>2),o=[];
for(let i=0;i<q.length;i++){const a=q[i];if(a[1]<-1||a[2]<-1||a[3]>vw+1||a[4]>vh+1)o.push(a[0]+' off screen '+a.slice(1).map(Math.round));for(let j=i+1;j<q.length;j++){const b=q[j],x=Math.min(a[3],b[3])-Math.max(a[1],b[1]),y=Math.min(a[4],b[4])-Math.max(a[2],b[2]);if(x>1.5&&y>1.5)o.push(a[0]+' over '+b[0]+' by '+Math.round(x)+'x'+Math.round(y))}}
const cover=q.reduce((n,r)=>n+(r[3]-r[1])*(r[4]-r[2]),0)/vw/vh;for(const b of document.querySelectorAll('#info button,#items button,#strikes button,#tabs button')){const r=b.getBoundingClientRect();if(r.width&&(r.width<40||r.height<(pad?26:43.5)))o.push('small '+(b.id||b.textContent)+' '+Math.round(r.width)+'x'+Math.round(r.height));if(b.scrollWidth>b.clientWidth+1)o.push('words spill '+(b.id||b.textContent)+' '+b.scrollWidth+'>'+b.clientWidth)}
return [o,Math.round(cover*100)]}"""
ST={'pick':"done();pick(fort[1][1],104)",'picktop':"done();const q=bd[1],i=[...Array(bd[0]).keys()].find(i=>levels[i]===2);pick(q[i*8],q[i*8+1])",'wire':"done();choose(17);cam.z=80;ghost=[128,78]",'guns':"done();tab=4;drawItems();dock(true)",'place':"done();choose(19)",'aim':"done();aimAt(4)",'trap':"done();const t=pack(14)[1];pick(t[0],t[1])"}
srv=subprocess.Popen(['python3','-m','http.server',port,'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-gpu-blocklist']+(['--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'] if GPU else ['--use-angle=swiftshader','--enable-unsafe-swiftshader']))
    for w,h in ((844,390),(667,375),(393,760)):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if GPU else 1,service_workers='block',has_touch=True);g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:300]));g.add_init_script('window.__pad=null;navigator.getGamepads=()=>[window.__pad];')
        g.goto(f'http://localhost:{port}/?lite',wait_until='commit');g.wait_for_function('window.__game',timeout=120000);g.evaluate(MK);GPU or g.evaluate('__game.scale=.2')
        g.evaluate("()=>{const more=[];for(const z of [104,148])for(let i=0;i<9;i++)more.push([i%3?12:18,110+i*4,z===104?109:z,2]);for(let i=0;i<8;i++)more.push([12,106,112+i*4,2],[12,148,112+i*4,2]);mk([...fort.map(q=>[q[0],q[1],104,q[3]]),...more],field,1,5);cam.x=128;cam.z=100;cam.d=66;let i=0;while(!S[79]&&i++<90){__game.step(30);S=[...pack(7)[1]]}__game.step(240);S=[...pack(7)[1]];paused=true}");g.wait_for_timeout(2500)
        for pd in (0,1):
            g.evaluate('()=>{'+(PAD if pd else 'window.__pad=null;usePad(false)')+'}')
            for n,js in ST.items():
                g.evaluate('()=>{cam.x=128;cam.z=100;hushToasts();'+js+'}');g.wait_for_timeout(1900 if pd else 700);o,k=g.evaluate(CHECK);bad+=len(o);print('ok  ' if not o else 'FAIL',f'{w}x{h}','pad' if pd else 'touch',n,f'covers {k}%',o[:6],flush=True);g.screenshot(path=f'{out}/{w}_{"pad" if pd else "touch"}_{n}.jpg',type='jpeg',quality=85)
        print(g.evaluate('[S[79],S[80].toFixed(2),S[20].toFixed(2)]'),er[:3]);c.close()
    b.close()
finally: srv.terminate()
print('all clear' if not bad else f'{bad} faults')
