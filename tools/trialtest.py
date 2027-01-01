# The merged game played in a real browser: python3 trialtest.py part port   (part: p l d old mem gl)
import sys,json,threading,functools,http.server,os,time
from playwright.sync_api import sync_playwright
W=os.environ.get('W','/opt/w/trial/web');OLD='/opt/w/old/web';part=sys.argv[1];port=int(sys.argv[2]);out=f'/opt/w/tt_{part}'
root=[W]
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p): s.directory=root[0];return super().translate_path(p)
    def log_message(s,*a):pass
    def end_headers(s): s.send_header('Cache-Control','no-store');super().end_headers()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',port),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
A=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu','--enable-precise-memory-info','--js-flags=--expose-gc','--autoplay-policy=no-user-gesture-required']
INIT="""(()=>{const g0=HTMLCanvasElement.prototype.getContext;window.__T={err:[],live:{},gl:null};const T=window.__T;
HTMLCanvasElement.prototype.getContext=function(t,...a){const g=g0.call(this,t,...a);if(t==='webgl2'&&g&&!g.__w){g.__w=1;if(this.id==='view')T.gl=g;for(const k of ['Texture','Buffer','VertexArray','Framebuffer','Program','Renderbuffer']){const c=g['create'+k].bind(g),d=g['delete'+k].bind(g);g['create'+k]=()=>{T.live[k]=(T.live[k]||0)+1;return c()};g['delete'+k]=o=>{if(o)T.live[k]--;return d(o)}}}return g};
const f=()=>{if(T.gl&&!T.gl.isContextLost()){const e=T.gl.getError();if(e&&T.err.length<20)T.err.push(e+' at '+(performance.now()|0))}requestAnimationFrame(f)};requestAnimationFrame(f)})()"""
JS="""window.raf=()=>new Promise(r=>requestAnimationFrame(r));
window.sum=a=>{let h=7;for(let i=0;i<a.length;i++)h=(Math.imul(h,31)+(a[i]*1000|0))|0;return h};
window.soilSum=()=>sum(pack(19)[1].slice(0,16384));window.mapSum=()=>{drawMap();const c=document.querySelector('#map');return sum(c.getContext('2d').getImageData(0,0,c.width,c.height).data)};
window.campaign=async(map,nights,day=3,data)=>{const log=[];if(!data){game.map=map;game.open=0x7fffffff;play(0);const[n,q]=pack(10),d=[...q.slice(0,n)];d[1]=day;d[2]=150000;d[3]=20000;if(day>6)for(let i=0;i<d[13];i++){const o=64+d[12]*6+i*5;if(d[o]===0)d[o+3]=5e6}play(0,d)}stats();
 for(let w=0;w<nights;w++){const from=S[8],bad={};let t=0;await raf();
  if(S[78]){lab(true);await raf();const b=document.querySelector('#ups button');if(b){b.click();await raf();await raf()}const v=S[78];stats();for(let i=0;i<9&&S[78];i++){cmd(8,i%3);stats()}lab(false);log.push('pick '+v)}
  for(const a0 of [...S.slice(52,52+S[51])])for(let r=0;r<14;r++){const a=a0+(r-7)*.14;[9,9].forEach((k,j)=>{for(let q=0;q<5;q++)cmd(0,9,128+Math.cos(a+q*.03)*30,128+Math.sin(a+q*.03)*30)});cmd(0,[10,15,13,10,19,14,20,21][r%8],128+Math.cos(a)*24,128+Math.sin(a)*24)}
  for(let k=1;k<27;k++){let c=9;for(let i=0;i<60&&c;i++){const a=i*2.4+k,r=10+i*.7;c=cmd(0,k,128+Math.cos(a)*r,128+Math.sin(a)*r)}if(c)bad[k]=c}
  for(const k of [2,7,2,7,2,7,2,7])for(let i=0;i<60;i++){const a=i*2.4,r=10+i*.7;if(!cmd(0,k,128+Math.cos(a)*r,128+Math.sin(a)*r))break}
  {const[n,d]=pack(5),q=d.slice(0,n*8);for(let i=0;i<n;i++){cmd(7,0,q[i*8],q[i*8+1])}}
  cam.x=128+Math.cos(S[52])*50;cam.z=128+Math.sin(S[52])*50;cam.d=45+10*w;for(let i=0;i<25;i++)await raf();
  cmd(4);stats();let f=0,pk=0,strikes={};
  while(S[8]===from&&S[15]!==1&&f<4000&&playing){X.fl_step(H,10);f++;await raf();pk=Math.max(pk,S[11]);if(f%9===0){const k=f/9%7|0,a=S[52+(f%S[51])],r=S[79]?0:60;const c=cmd(2,k,128+Math.cos(a)*r,128+Math.sin(a)*r,-Math.sin(a),Math.cos(a));if(!c)strikes[k]=1}}
  for(let i=0;i<20;i++)await raf();const sv=store.get('save');
  log.push({night:from,now:S[8],over:S[15],frames:f,peak:pk,kills:S[14],strikes:Object.keys(strikes).join(''),notBuilt:bad,cond:S[137],saved:sv&&sv[1],map:S[135]});if(S[15]===1||!playing)break}return log}"""
er=[];res=[]
def say(*a): 
    s=' '.join(str(x) for x in a);print(s,flush=True)
V={'p':(390,844,1,2),'l':(844,390,1,2),'d':(1280,720,0,1)}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A)
    def page(w,h,touch,ds):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=ds,service_workers='block',has_touch=bool(touch),is_mobile=bool(touch));g=c.new_page();g.add_init_script(INIT)
        g.on('pageerror',lambda e:er.append('PAGE '+(e.stack or str(e))[:400]));g.on('console',lambda m:(m.type=='error' or 'GL' in m.text or 'WebGL' in m.text) and er.append(m.type+' '+m.text[:300]));g.on('requestfailed',lambda r:er.append('REQ '+r.url[:120]))
        g.on('response',lambda r:r.status>399 and er.append(f'HTTP {r.status} {r.url[:120]}'));return c,g
    def go(g,q=''):
        g.goto(f'http://localhost:{port}/{q}',wait_until='commit');g.wait_for_function('window.__game',timeout=80000);g.evaluate('()=>{'+JS+'}');g.wait_for_timeout(700)
    def errs(g,tag):
        e=g.evaluate('__T.err.splice(0)');say('  errors',tag,(e+er)[:6] if e or er else 'none');er.clear()
    shot=lambda g,n:g.screenshot(path=f'{out}_{n}.png')
    if part in V:
        w,h,t,ds=V[part];c,g=page(w,h,t,ds);go(g,'?lite' if t else '');shot(g,'title');errs(g,'title')
        order={'p':[1,2],'l':[2,0],'d':[0,1]}[part]
        for m in order:
            say(part,'map',m,json.dumps(g.evaluate(f'()=>campaign({m},3)')));shot(g,f'map{m}');errs(g,f'campaign {m}')
            b4=g.evaluate('()=>({day:S[8],map:S[135],soil:soilSum(),sup:S[0]|0,n:pack(5)[0],rules:S[136],cond:S[137]})');go(g,'?lite' if t else '');shot(g,f'cont{m}');
            g.click('#menu [data-g=load]');g.wait_for_timeout(1500);af=g.evaluate('()=>({day:S[8],map:S[135],soil:soilSum(),sup:S[0]|0,n:pack(5)[0],rules:S[136],cond:S[137]})');say('  reload',"same" if {k:b4[k] for k in('day','map','soil','n','cond')}=={k:af[k] for k in('day','map','soil','n','cond')} else 'DIFFERENT',b4,af)
            say('  goes on',json.dumps(g.evaluate('()=>campaign(0,1,3,1)')));errs(g,f'continued {m}');g.evaluate('title()');g.wait_for_timeout(900);errs(g,'title again')
    if part=='day':
        c,g=page(844,390,1,2);go(g,'?lite')
        for n in range(3):
            say('daily',n,g.evaluate("n=>{const q=daySpec(dayNo()+n);return JSON.stringify(q)}",n))
        g.click('#menu [data-m=day]');g.wait_for_timeout(700);shot(g,'page');g.evaluate("document.querySelector('#dayRow .main').click()");g.wait_for_timeout(1500);say('daily run',g.evaluate("()=>JSON.stringify({playing,dayRun,map:S[135],rules:S[136],diff:S[67],post:S[68],day:S[8]})"))
        say('night',json.dumps(g.evaluate('()=>campaign(0,2,1,1)')));shot(g,'night');errs(g,'daily')
        go(g,'?lite');g.click('#menu [data-m=day]');g.wait_for_timeout(700);shot(g,'page2');say('row',g.evaluate("document.querySelector('#dayRow').innerText"),'normal save untouched',g.evaluate("store.get('save')===null"));g.evaluate("document.querySelector('#dayRow .main').click()");g.wait_for_timeout(1200);say('resumed',g.evaluate("()=>JSON.stringify({playing,free:dayRun&&dayRun.free,map:S[135],rules:S[136],day:S[8]})"))
        g.evaluate("()=>{for(let i=0;i<60;i++)cmd(1,0,128,128)}");g.evaluate("async()=>{let n=0;while(S[15]!==1&&n++<900){if(!S[9])cmd(4);X.fl_step(H,60);await raf()}for(let i=0;i<90;i++)await raf()}");g.wait_for_timeout(3500);shot(g,'end');say('end',g.evaluate("()=>JSON.stringify({over:S[15],day:S[8],res:DAY.res,ended})"));errs(g,'daily end')
        # every pair of rules on every map, one night
        say('pairs',g.evaluate("""async()=>{const o=[];for(const r of DAYPAIRS)for(const m of [0,1,2]){title();game.map=m;game.rules=r;game.seed=5;game.open=0x7fffffff;play(0);await raf();if(S[135]!==m||S[136]!==r)o.push([m,r,S[135],S[136]]);cmd(4);for(let i=0;i<20;i++){X.fl_step(H,60);await raf()}}game.rules=0;game.seed=null;game.map=0;return 'wrong '+JSON.stringify(o)}"""));errs(g,'rule pairs')
        g.evaluate('()=>{title();play(1)}');say('siege',g.evaluate("async()=>{for(let i=0;i<700&&S[15]!==1;i++){X.fl_step(H,10);if(i%9===0){const a=S[52+i%5];cmd(2,i/9%7|0,128+Math.cos(a)*75,128+Math.sin(a)*75,-Math.sin(a),Math.cos(a))}await raf()}return JSON.stringify({t:S[17]|0,bodies:S[11],hq:S[20],map:S[135],land:Land.id})}"));shot(g,'siege');errs(g,'siege')
    if part=='mem':
        c,g=page(844,390,1,2);go(g,'?lite');cdp=c.new_cdp_session(g);base={}
        for i,m in enumerate([0,1,2,1,0,2,2,1,0,1,2,0,1]):
            g.evaluate(f'()=>{{title();game.map={m};play(0)}}');g.evaluate('async()=>{for(let i=0;i<40;i++)await raf()}');cdp.send('HeapProfiler.collectGarbage')
            r=g.evaluate("()=>({map:S[135],land:Land.id,soil:soilSum(),mini:mapSum(),blocks:Land.blocks.length,bridges:Land.bridges.length,heap:+(performance.memory.usedJSHeapSize/1e6).toFixed(1),wasm:X.memory.buffer.byteLength/1e6|0,live:JSON.stringify(__T.live)})");say(i,r);i<4 and shot(g,f'sw{i}')
            k=(r['soil'],r['land'],r['blocks'],r['bridges']);base.setdefault(m,k)!=k and say('  LEFTOVER on map',m)
        errs(g,'switching')
        g.evaluate('()=>{title()}');g.wait_for_timeout(800);say('title land',g.evaluate('[Land.id,S[135]]'));shot(g,'titleafter')
    if part=='gl':
        c,g=page(844,390,1,2);go(g,'?lite')
        for m in (1,2):
            g.evaluate(f"()=>{{title();game.map={m};play(0);cam.x=128+(({m}===1)?-15:50);cam.z={m}===1?70:128;cam.d=60}}");g.wait_for_timeout(1500);shot(g,f'a{m}');er.clear()
            for n in range(3):
                g.evaluate("()=>{const x=R.gl.getExtension('WEBGL_lose_context');window.__x=x;x.loseContext();setTimeout(()=>x.restoreContext(),300)}");g.wait_for_timeout(4500);say('map',m,'round',n,g.evaluate("()=>({gone,lost:R.gl.isContextLost(),playing,fail:!document.querySelector('#fail').hidden,live:JSON.stringify(__T.live)})"))
            shot(g,f'b{m}');errs(g,f'context map {m}')
        g.evaluate("()=>{graphics('high')}");g.wait_for_timeout(5000);shot(g,'high');errs(g,'graphics high');g.evaluate("()=>{graphics('low')}");g.wait_for_timeout(4000);shot(g,'low');errs(g,'graphics low')
    if part=='old':
        root[0]=OLD;c,g=page(844,390,1,2);go(g,'?lite');say('old game',json.dumps(g.evaluate("()=>campaign(0,2)")));b4=g.evaluate("()=>{purse.pts=900;keepPurse(true);best.night=8;best.far=8;store.set('best',best);return {day:S[8],n:pack(5)[0],sup:S[0]|0,pts:purse.pts,own:purse.own.length,keys:Object.keys(localStorage).join()}}");errs(g,'old game')
        root[0]=W;go(g,'?lite');shot(g,'title');say('before',b4);say('purse',g.evaluate("()=>JSON.stringify({pts:purse.pts,own:purse.own.length,keys:Object.keys(localStorage).join(),medals:medalN()})"));g.click('#menu [data-g=load]');g.wait_for_timeout(1500);say('after',g.evaluate("()=>({day:S[8],n:pack(5)[0],sup:S[0]|0,map:S[135],rules:S[136]})"));shot(g,'play');say('goes on',json.dumps(g.evaluate('()=>campaign(0,2,3,1)')));errs(g,'old save in new')
        g.evaluate('title()');g.click('#menu [data-m=new]');g.wait_for_timeout(600);shot(g,'new');say('maps open',g.evaluate("[...document.querySelectorAll('#newBody button')].map(b=>(b.disabled?'x ':'')+b.innerText.replace(/\\n/g,' ').slice(0,24)).join(' | ')"))
        for bad in ('{}','[7302]','[7302,"a",null]','"x"',json.dumps([7302]+[9e9]*700),json.dumps([7301]+[0]*13)):
            g.evaluate("s=>{for(const k of ['save','unlocks','unlocks2','best','daily','medals','tally','setup'])localStorage.setItem('floodlight-'+k,s)}",bad);er.clear();go(g,'?lite');r=g.evaluate("()=>{const b=document.querySelector('#menu [data-g=load]');if(b)b.click();return [!!b,playing]}");g.wait_for_timeout(600);say('broken store',bad[:20],r);errs(g,'broken')
    if part=='ui':
        # By touch through the menus: pick River, lose, retry, New game, Dead city, pause, leave, Continue; an open map locked for a new player.
        c,g=page(844,390,1,2);go(g,'?lite');st=lambda:g.evaluate("()=>({map:S[135],land:Land.id,day:S[8],playing,sheet:(document.querySelector('.sheet:not([hidden])')||{}).id||''})");tap=lambda q:(g.tap(q),g.wait_for_timeout(800))
        tap('#menu [data-m=new]');tap('#newMap [data-t="1"]');say('new player: map chosen',g.evaluate('game.map'));tap('#new [data-x]')
        g.evaluate("()=>{best.far=8;best.night=8;store.set('best',best)}");go(g,'?lite');tap('#menu [data-m=new]');tap('#newMap [data-t="1"]');shot(g,'pick');tap('#new [data-n="0"]');say('river',st());errs(g,'start river')
        g.evaluate("async()=>{cmd(4);let n=0;while(S[15]!==1&&S[8]<2&&n++<900){X.fl_step(H,30);await raf()}for(let i=0;i<60;i++)await raf()}");say('after night 1',st(),g.evaluate("store.get('save')?.[1]"))
        g.evaluate("async()=>{const[n,d]=pack(5),q=d.slice(0,n*8);for(let i=0;i<n;i++)cmd(1,0,q[i*8],q[i*8+1]);let k=0;while(S[15]!==1&&k++<4000){if(!S[9])cmd(4);X.fl_step(H,60);await raf()}for(let i=0;i<60;i++)await raf()}");g.wait_for_timeout(1500);say('lost',st(),g.evaluate("document.querySelector('#pRow').innerText"));shot(g,'lost');tap('#pRow button:nth-child(1)');say('retry',st());errs(g,'retry')
        g.evaluate('menu()');g.wait_for_timeout(500);g.evaluate("title()");g.wait_for_timeout(600);tap('#menu [data-m=new]');tap('#newMap [data-t="2"]');g.evaluate("document.querySelector('#new [data-n=\"0\"]').click()");g.wait_for_timeout(700);now=st();say('asks',g.evaluate("document.querySelector('#askRow').innerText"))
        if now['sheet']=='ask':tap('#askRow .main')
        g.wait_for_timeout(900);say('city',now['sheet'],st());shot(g,'city');errs(g,'city')
        # rotate the phone in play, and back
        for z in ((390,844),(844,390)): g.set_viewport_size({'width':z[0],'height':z[1]});g.wait_for_timeout(900)
        shot(g,'turned');errs(g,'turned');g.evaluate("title()");g.wait_for_timeout(500);tap('#menu button');say('after title',st());errs(g,'end')
    if part=='late':
        # Nights 9 to 13 on the two new maps, over the win at night 10, and every condition forced once.
        c,g=page(844,390,1,2);go(g,'?lite')
        for m in (1,2):
            say('late',m,json.dumps(g.evaluate(f'()=>campaign({m},2,9)')));g.wait_for_timeout(1500);say('sheet',g.evaluate("(document.querySelector('#pause:not([hidden]) #pRow')||{}).innerText||''"));shot(g,f'won{m}');g.evaluate("()=>{const b=document.querySelector('#pause:not([hidden]) #pRow button');if(b)b.click()}");g.wait_for_timeout(700)
            say('on',json.dumps(g.evaluate('()=>S[15]===1?0:campaign(0,2,3,1)')));shot(g,f'late{m}');errs(g,f'late {m}')
        for m in (1,2):
            for o in range(1,7):
                r=g.evaluate("""async a=>{const[m,o]=a;title();game.map=m;game.open=0x7fffffff;play(0);const[n,q]=pack(10),d=[...q.slice(0,n)];d[1]=6;d[2]=90000;d[3]=9000;d[63]=o;play(0,d);stats();for(let k=10;k<27;k++)for(let i=0;i<40;i++){const a=i*2.4+k,r=12+i*.5;if(!cmd(0,k,128+Math.cos(a)*r,128+Math.sin(a)*r))break}cmd(4);let hi=0,ev=0;for(let i=0;i<110&&S[15]!==1;i++){X.fl_step(H,12);await raf();hi=Math.max(hi,S[138])}cam.x=m===1?150:170;cam.z=m===1?75:140;cam.d=70;for(let i=0;i<20;i++)await raf();return {map:S[135],cond:S[137],top:hi,over:S[15]}}""",[m,o]);say('condition',r);shot(g,f'c{m}{o}')
        errs(g,'conditions')
    b.close()
say('DONE',part)
