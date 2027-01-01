# Draw calls and triangles per kind of thing, one frame on average: python3 tools/count.py webdir [webdir2] (real GPU). SCENES=siege,far,day,near PORT=n
import subprocess,sys,os,json
from playwright.sync_api import sync_playwright
port=int(os.environ.get('PORT','8182'));want=os.environ.get('SCENES','siege,far,day').split(',')
src=open(os.path.dirname(os.path.abspath(__file__))+'/perf.py').read();A=eval(src[src.index("A=[")+2:src.index("]",src.index("A=["))+1])
SC={'siege':"__game.play(1);__game.cam.d=70",'far':"__game.play(1);__game.cam.d=130",'day':"__game.play(0);__game.cam.d=55",'near':"__game.play(1);__game.cam.d=34"}
HOOK="""(()=>{const P=WebGL2RenderingContext.prototype;window.__T=null;const tri=(m,n,k=1)=>{const T=window.__T;if(!T)return;const s=(window.__g&&window.__d?window.__g/3+' ':'')+new Error().stack.split('\\n').slice(4,6).map(l=>(l.match(/at (\\S+) .*\\/(\\w+)\\.js:(\\d+)/)||[,,,l.trim()]).slice(1).join('/')).join('<');const e=T[s]||(T[s]=[0,0]);e[0]++;e[1]+=(m===4?n/3:m===5||m===6?n-2:0)*k};
const w=(n,f)=>{const o=P[n];P[n]=function(...a){f(a);return o.apply(this,a)}};w('drawArrays',a=>tri(a[0],a[2]));w('drawElements',a=>tri(a[0],a[1]));w('drawArraysInstanced',a=>tri(a[0],a[2],a[3]));w('drawElementsInstanced',a=>{window.__g=a[1];tri(a[0],a[1],a[4]);window.__g=0});})()"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A)
    for wd in sys.argv[1:]:
        srv=subprocess.Popen(['python3','-m','http.server',str(port),'-d',wd],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        try:
            for n in want:
                c=b.new_context(viewport={'width':844,'height':390},device_scale_factor=3,has_touch=True,is_mobile=True,service_workers='block');g=c.new_page();g.add_init_script(HOOK);g.on('console',lambda m:(m.type=='error' or m.text.startswith('detail')) and print(m.text[:300]));g.on('pageerror',lambda m:print(str(m)[:300]))
                g.goto(f'http://localhost:{port}/?lite',wait_until='commit');g.wait_for_function('window.__game',timeout=60000);g.evaluate('()=>{'+SC[n]+'}');g.wait_for_timeout(3500)
                r=g.evaluate("""async()=>{window.__T={};window.__d=%d;let n=0;await new Promise(r=>{const f=()=>{n++;n>60?r():requestAnimationFrame(f)};f()});const T=window.__T;window.__T={};R.shadows();await new Promise(r=>setTimeout(r,900));let sc=0,st=0;for(const k in window.__T)if(/shadows/.test(k)){sc+=window.__T[k][0];st+=window.__T[k][1]}window.__T=null;const v=document.querySelector('#view');console.log('detail '+(R.lite?'phone ':'computer ')+R.detail+' scale '+scale+' canvas '+v.width+'x'+v.height+' cam '+cam.d+' shadow map '+sc+' calls '+Math.round(st/1000)+'k alive '+(typeof S!=='undefined'?S[11]:''));return [n,T]}""" % int(bool(os.environ.get('EACH'))))
                k=r[0];t=sorted(r[1].items(),key=lambda e:-e[1][1]);print('==',wd,n,'calls %.0f tris %.0fk'%(sum(e[1][0] for e in t)/k,sum(e[1][1] for e in t)/k/1000));
                for s,(a,q) in t[:int(os.environ.get('TOP','16'))]:print('  %6.1f calls %7.1fk  %s'%(a/k,q/k/1000,s))
                sys.stdout.flush();c.close()
        finally: srv.terminate();srv.wait()
    b.close()
