# How loud the manned gun is against the same night left alone, overall and in the low end: python3 tools/man_hear.py (real GPU)
import subprocess,sys,time,os,json
from playwright.sync_api import sync_playwright
W=os.environ.get('W',os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/web');PORT=os.environ.get('PORT','8526');src=open(W+'/../tools/pics.py').read();ns={};exec(src[src.index('POST='):src.index('def arms(')],ns)
srv=subprocess.Popen(['python3','-m','http.server',PORT,'-d',W],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.7)
TAP='''()=>{const C=AudioNode.prototype.connect;window.__taps=[];AudioNode.prototype.connect=function(d,...a){const r=C.call(this,d,...a);if(d===d.context?.destination&&!this.__t){this.__t=1;const m=d.context.createScriptProcessor(2048,2,1);C.call(this,m);C.call(m,d);m.onaudioprocess=e=>{const q=e.inputBuffer,x=q.getChannelData(0);let s=0,p=0,lo=0,y=window.__y||0;for(let i=0;i<x.length;i++){s+=x[i]*x[i];p=Math.max(p,Math.abs(x[i]));y+=(x[i]-y)*.028;lo+=y*y}window.__y=y;__taps.push([performance.now(),s/x.length,p,lo/x.length])}}return r}}'''
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu','--autoplay-policy=no-user-gesture-required'])
    for kind in (10,13,15):
        c=b.new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,service_workers='block');g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:300]))
        g.add_init_script('('+TAP+')()');g.goto(f'http://localhost:{PORT}/?lite',wait_until='commit');g.wait_for_function('window.__game',timeout=30000)
        g.evaluate('()=>{Sound.start();'+ns['night'](6,30,ns['AT'],50).replace('d[3]=400','d[3]=9000')+'}');g.wait_for_timeout(4000)
        m=lambda:g.evaluate('()=>{const t=performance.now(),l=__taps.filter(q=>q[0]>t-5000),n=l.length||1,db=v=>+(10*Math.log10(v+1e-12)).toFixed(1);return{n,rms:db(l.reduce((a,q)=>a+q[1],0)/n),low:db(l.reduce((a,q)=>a+q[3],0)/n),peak:+Math.max(...l.map(q=>q[2])).toFixed(2)}}')
        g.wait_for_timeout(5000);r0=m()
        ok=g.evaluate(f'()=>{{const[n,d]=bd,a=S[52];let b=null,w=1e9;for(let i=0;i<n;i++)if(d[i*8+2]==={kind}){{const l=Math.hypot(d[i*8]-cam.x,d[i*8+1]-cam.z);if(l<w){{w=l;b=i}}}}const r=Man.enter(d[b*8+7]);mn.mode="touch";return r}}');g.wait_for_timeout(6500);r1=m();fx=g.evaluate('[Man.id,Man.fire,S[175]]');g.evaluate("Man.leave('left')");g.wait_for_timeout(6500);r2=m()
        print(kind,ok,fx,'before',r0,'manned',r1,'after',r2,er[:3],flush=True);c.close()
finally:srv.terminate()
