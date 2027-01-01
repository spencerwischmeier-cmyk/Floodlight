# How much of the time a firing machine gun can be heard: python3 tools/gun_sound.py. Logs every clip the page starts and compares it with which guns are firing.
import subprocess,time,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));port=os.environ.get('PORT','8193');srv=subprocess.Popen(['python3','-m','http.server',port,'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
LOG='''window.__clips=[];const st=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(w,o,l){if(!this.loop&&l)window.__clips.push([Math.max(w||0,this.context.currentTime),o,l/this.playbackRate.value,this.buffer.duration,this.context,this.buffer.take]);return st.apply(this,arguments)};'''
WATCH='''()=>{const at=(f,o)=>{const s=AUDIO[f];for(const k in s)if(/^gun/.test(k)&&k!=='guns'&&Math.abs(Sound.state.off[f]+s[k][0]-o)<.02)return k};window.__r={n:0,fire:0,heard:0,gap:0,worst:0,near:0,names:{}};let seen=0,ends=[],t0=performance.now();clearInterval(window.__w);
 window.__w=setInterval(()=>{const r=__r,dt=(performance.now()-t0)/1000;t0=performance.now();for(;seen<__clips.length;seen++){const c=__clips[seen],k=c[5]||at('sfx',c[1])||at('sfx2',c[1]);if(k&&/^gun/.test(k)){ends.push(c[0]+({gun1:.2,gun2:.2,gun3:.18,gun4:.14,gun5:.18,gunfar1:.9,gunfar2:.62,gunfar3:.6})[k]);r.names[k]=(r.names[k]||0)+1}window.__ac=c[4]}
 let f=0;const[n,d]=bd;for(let i=0;i<n;i++)if(d[i*8+2]===10&&d[i*8+5]>0)f++;r.near=Math.max(r.near,f);const now=window.__ac?.currentTime||0;ends=ends.filter(e=>e>now);const loud=ends.length||(Sound.state.loops.guns||0)>.05;if(f){r.fire+=dt;if(loud){r.heard+=dt;r.gap=0}else{r.gap+=dt;r.worst=Math.max(r.worst,r.gap)}}},50)}'''
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--autoplay-policy=no-user-gesture-required'])
    for name,js,d,secs in [('one gun, close','one',45,14),('starting base, usual view','night',66,14),('starting base, far view','night',120,14),('siege','siege',84,14)]:
        g=b.new_context(viewport={'width':667,'height':375},service_workers='block').new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:200]));g.add_init_script(LOG);g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=90000);g.evaluate('__game.scale=.2');g.mouse.click(300,60);g.wait_for_timeout(2500)
        if js=='siege': g.evaluate('__game.play(1);__game.step(200)')
        else:
            g.evaluate('__game.play(0)')
            if js=='one': g.evaluate('()=>{const l=[];const[n,d]=bd;for(let i=0;i<n;i++)if(d[i*8+2]===10)l.push([d[i*8],d[i*8+1]]);const a=S[52],s=l.map(([x,z])=>[Math.cos(a)*(x-128)+Math.sin(a)*(z-128),x,z]).sort((p,q)=>q[0]-p[0]);for(const q of s.slice(1))cmd(1,0,q[1],q[2]);cam.x=s[0][1];cam.z=s[0][2];window.__stay=[s[0][1],s[0][2]]}')
            g.evaluate('__game.cmd(4)')
            for _ in range(60):
                if g.evaluate('()=>{__game.step(15);const[n,d]=pack(5);for(let i=0;i<n;i++)if(d[i*8+2]===10&&d[i*8+5]>0)return 1;return 0}'): break
        g.evaluate(f'cine=null;cam.d={d}');g.evaluate(WATCH);g.wait_for_timeout(secs*1000);r=g.evaluate('__r');print(f"{name}: guns firing at once {r['near']}, fired {r['fire']:.1f} s, heard {100*r['heard']/max(r['fire'],.01):.0f}%, longest silence {r['worst']:.1f} s",r['names'],er[:2],flush=True);g.context.close()
    b.close()
finally: srv.terminate()
