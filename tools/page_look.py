# Every screen outside the fight at five sizes, as pictures on one sheet for each size (real GPU): PORT=8361 python3 tools/page_look.py outdir [screen ...]
import subprocess,sys,os
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));out=sys.argv[1];want=sys.argv[2:];port=os.environ.get('PORT','8361');os.makedirs(out,exist_ok=True)
A=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu']
SIZES=[(375,667),(390,844),(844,390),(667,375),(1280,720)];only=os.environ.get('SIZE')
POST="const post=(day,o=0)=>{play(0);const d=[...pack(10)[1].slice(0,pack(10)[0])];d[1]=day;d[2]=900;d[4]=3614;d[5]=702;d[18]=0;d[63]=o;return d};"
SEED="const T=dayNo();DAY.res={};[4200,0,6120,9800,13150,7400].forEach((s,i)=>{if(s)DAY.res[T-6+i]={s,h:5,k:900,won:s>12000,over:true}});DAY.top=13150;best={night:8,n:[3,8,2,0],w:[0,0,0,0],s:[[0,0],[742,31000],[0,0],[0,0]],far:8,m:[[[3,8,2,0],[0,0,0,0]],[[0,5,0,0],[0,0,0,0]],[[0,0,0,0],[0,0,0,0]]]};Object.assign(MD,{held:7,kills:41234,crates:3,siege:742,omens:6,streak:3,butcher:1,got:{}});keepMedals(1);purse.pts=purse.seen=840;purse.news=0;game.open=opened();"
KILLS="const P0=pack;S=[...pack(7)[1]];[410,0,300,0,120].forEach((n,i)=>killSum[i]=n);"
V={'title':SEED+"saved=null;title()",'title2':SEED+POST+"saved=post(6);title()",'new':SEED+"title();newGame()",'daily':SEED+"title();dailyPage()",'dailydone':SEED+"DAY.res[T]={s:8930,h:8,k:4000,won:false,over:true};title();dailyPage()",'medals':SEED+"title();medalPage()",'records':SEED+"title();medalPage(1)",'nights':SEED+"title();howTo(4)",'stronger':SEED+"title();howTo(3)",
'dayend':SEED+"dayPlay(false);dayRun.hp=640;S=[...pack(7)[1]];[410,0,300,0,120].forEach((n,i)=>killSum[i]=n);mdFresh=[MEDALS[1]];const q=pack;finish(false)",'lost':SEED+POST+"purse.seen=700;saved=post(7);play(0,saved);run.dawn=true;[410,0,300,0,120].forEach((n,i)=>killSum[i]=n);mdFresh=[MEDALS[1],MEDALS[9]];finish(false)",
'pause':SEED+"dayPlay(false);setTimeout(()=>menu(),300)",'dusk':SEED+POST+"play(0,post(5,2));S=[...pack(7)[1]];cmd(4)",'dawn':SEED+POST+"play(0,post(5,2));setTimeout(()=>{S=[...pack(7)[1]];mdFresh=[MEDALS[1]];mapsSaid=3;dawnCard(340)},900)",'day':SEED+POST+"play(0,post(5,2));setTimeout(()=>{S=[...pack(7)[1]];toast(omenLine(),false,9)},600)",
'crate':SEED+POST+"play(0,post(4));cmd(4);for(let i=0;i<400&&!(S[140]>0);i++){X.fl_step(H,15);S=[...pack(7)[1]]}for(let i=0;i<30;i++)X.fl_step(H,15);cam.d=100"}
s=subprocess.Popen(['python3','-m','http.server',port,'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
FIT="""()=>{const t=topSheet(),o=[];if(!t)return o;t.querySelectorAll('button,b,small,em,p,h2,h3,i.plaque,.badges>span').forEach(e=>{if(!e.offsetParent||e.closest('svg')||e.closest('#rail'))return;const r=e.getBoundingClientRect();if(e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline')o.push('cut '+(e.id||e.className||e.tagName)+' '+e.innerText.slice(0,24));if(r.right>innerWidth+1||r.left<-1)o.push('out '+e.innerText.slice(0,24));if(t.id==='title'&&(r.bottom>innerHeight+1||r.top<-1))o.push('off '+e.innerText.slice(0,24));if((e.tagName==='BUTTON')&&(r.height<43.5||r.width<43.5))o.push('small '+Math.round(r.width)+'x'+Math.round(r.height)+' '+e.innerText.slice(0,20))});if(t.id!=='title'&&t.scrollHeight>t.clientHeight+2)o.push('scrolls '+(t.scrollHeight-t.clientHeight));return [...new Set(o)]}"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A)
    for w,h in SIZES:
        if only and only!=f'{w}x{h}':continue
        ph=w<1000;c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1.5 if ph else 1,has_touch=ph,is_mobile=ph,service_workers='block',**({'user_agent':'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'} if os.environ.get('IOS') and ph else {}));g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:200]));im=[]
        g.add_init_script("localStorage.setItem('floodlight-news8','1')");g.goto(f'http://localhost:{port}/'+('?lite' if ph else ''),wait_until='commit');g.wait_for_function('window.__game',timeout=60000);g.wait_for_timeout(1700)
        if os.environ.get('BIG'):g.evaluate("opts.big=true;keepOpts()")
        for n,js in V.items():
            if want and n not in want:continue
            try:g.evaluate('()=>{'+js+'}')
            except Exception as e:er.append(n+' '+str(e)[:200])
            g.wait_for_timeout({'dayend':3200,'lost':3200,'dawn':1500,'dusk':700,'crate':4200}.get(n,800));f=f'/tmp/pl{port}_{w}_{n}.png';g.screenshot(path=f);im.append((n,f));t=g.evaluate(FIT);t and print((w,h),n,t,flush=True)
            g.evaluate("for(let i=setInterval(()=>{},1e6);i>i-1&&0;i--);")
        print((w,h),'errors',er,flush=True);c.close();k=1 if ph else .7;W=int(w*1.25*k) if ph else 900;H=round(h*W/w);cols=max(1,2000//W);S=Image.new('RGB',(W*min(cols,len(im)),H*((len(im)+cols-1)//cols)))
        for i,(n,f) in enumerate(im):S.paste(Image.open(f).convert('RGB').resize((W,H),Image.LANCZOS),(i%cols*W,i//cols*H));ImageDraw.Draw(S).text((i%cols*W+6,i//cols*H+4),n,fill=(255,255,120))
        S.save(f'{out}/{w}x{h}.jpg',quality=86)
finally:s.terminate()
