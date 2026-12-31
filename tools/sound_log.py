# Plays a big, busy night in the real page with everything built and unlocked, and counts what was heard: python3 tools/sound_log.py [day] [seconds]. GPU=1 on a machine with a real GPU. Prints events by number, effects by name, radio lines, and how loud the mix was.
import subprocess,sys,os,json
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));day=int(sys.argv[1]) if len(sys.argv)>1 else 9;secs=int(sys.argv[2]) if len(sys.argv)>2 else 45;port=os.environ.get('PORT','8163')
srv=subprocess.Popen(['python3','-m','http.server',port,'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
GO="""([d,secs])=>new Promise(async done=>{const L={};Sound.start();game.open=0xffffffff;const p0=Sound.play,o0=Sound.on;window.EV={};Sound.on=(t,v,a)=>{if(playing)EV[t+(t===11||t>25&&t<29?'.'+v:'')]=(EV[t+(t===11||t>25&&t<29?'.'+v:'')]||0)+1;return o0(t,v,a)};
 play(0);const D=[...pack(10)[1].slice(0,pack(10)[0])];D[1]=d;D[2]=60000;D[3]=9000;D[4]=9000;D[5]=900;D[17]=0xffff;play(0,D);cam.d=62;
 const a=S[52];for(let i=0;i<60;i++){const an=a+(i/59-.5)*5,r=15+(i%4)*3;cmd(0,2,128-Math.cos(a)*10+(i%6-3)*5,128-Math.sin(a)*10+(i/6|0)*5-12);cmd(0,i%2?7:6,128+(i%6-3)*6,128+18*(i%4>1?1:-1));cmd(0,[10,15,13,18,19,12,14,10,11][i%9],128+Math.cos(an)*r,128+Math.sin(an)*r);cmd(0,16+i%2,128+Math.cos(an)*36,128+Math.sin(an)*36)}
 for(let i=0;i<bd[0];i++);const [n,b]=pack(5),B=[...b.slice(0,n*8)];for(let i=0;i<n;i++)if(B[i*8+2]>9)cmd(7,0,B[i*8],B[i*8+1]);if(S[78])cmd(8,0);
 await new Promise(r=>setTimeout(r,2500));cmd(4);const t0=performance.now();let k=0,pk=0,sum=0,c=0;const buf=new Float32Array(4096);
 const T=setInterval(()=>{const m=window.__an;if(m){m.getFloatTimeDomainData(buf);for(const v of buf){pk=Math.max(pk,Math.abs(v));sum+=v*v;c++}}if(S[11]>900&&++k%12===0){const w=(k/12)%6|0,g=S[79]?[S[81],S[82]]:[128+Math.cos(a)*48,128+Math.sin(a)*48];cmd(2,w,...g,1,0)}S[78]&&cmd(8,0);S[20]<.6&&0;if(performance.now()-t0>secs*1000){clearInterval(T);done(JSON.stringify({ev:EV,heard:window.HEARD,radio:Sound.state.radio,at:[S[8],S[9],S[11],S[12],+S[20].toFixed(2),S[79],+S[80].toFixed(2)],peak:+(20*Math.log10(pk)).toFixed(1),rms:+(10*Math.log10(sum/c)).toFixed(1),secs:S[10]|0}))}},500)})"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']+(['--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'] if os.environ.get('GPU') else ['--use-angle=swiftshader','--enable-unsafe-swiftshader']))
    g=b.new_context(viewport={'width':844,'height':390},service_workers='block').new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:300]));g.on('console',lambda m:m.type=='error' and er.append(m.text[:200]))
    g.add_init_script("""window.HEARD={};const s0=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(w,o,d){try{for(const f of ['sfx','sfx2','sfx3']){const z=Sound.state.off[f];if(z!=null&&d)for(const n in AUDIO[f]){const q=AUDIO[f][n];if(q[1]===d&&Math.abs(q[0]+z-o)<1e-6){const k=n.replace(/\\d$/,'');HEARD[k]=(HEARD[k]||0)+1}}}}catch{}return s0.call(this,w,o,d)};
      const c0=AudioNode.prototype.connect;AudioNode.prototype.connect=function(d,...r){if(d instanceof AudioDestinationNode&&!window.__an){const a=this.context.createAnalyser();a.fftSize=8192;window.__an=a;c0.call(this,a)}return c0.call(this,d,...r)}""")
    g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=120000);g.evaluate('Sound.start()');g.wait_for_function('Sound.state.off.sfx3!=null',timeout=60000)
    d=json.loads(g.evaluate(GO,[day,secs]));print('night',day,'played',d['secs'],'s; end day/night/out/left/hq/boss',d['at'],'peak',d['peak'],'rms',d['rms'],'errors',er[:4])
    print('events',d['ev']);print('heard',dict(sorted(d['heard'].items(),key=lambda q:-q[1])));print('radio',d['radio']);g.screenshot(path='/tmp/sound_log.png');b.close()
finally:srv.terminate()
