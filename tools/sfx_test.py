# Starts every effect of the third sprite, every new event and every new radio line in the real page, and reports what did not start: PORT=8163 python3 tools/sfx_test.py
import subprocess,os
from playwright.sync_api import sync_playwright
port=os.environ.get('PORT','8163');srv=subprocess.Popen(['python3','-m','http.server',port,'-d',os.path.dirname(os.path.abspath(__file__))+'/../web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--autoplay-policy=no-user-gesture-required'])
    g=b.new_context(viewport={'width':500,'height':300},service_workers='block').new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:300]));g.on('console',lambda m:m.type=='error' and er.append(m.text[:200]))
    g.add_init_script("""window.began=[];const s0=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(w,o,d){began.push([this.buffer.duration,o,d]);return s0.call(this,w,o,d)}""")
    g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=120000);g.evaluate('__game.scale=.1;Sound.start()');g.wait_for_function("Sound.state.off.sfx3!=null",timeout=60000)
    g.evaluate("__game.play(0);__game.cam.d=60");g.wait_for_timeout(3500);g.evaluate("paused=true");g.wait_for_timeout(6000)
    print(g.evaluate("""async()=>{const zz=m=>new Promise(r=>setTimeout(r,m)),L=Sound.state.buf.length&&AUDIO.sfx3,out={file:Sound.state.off.sfx3.toFixed(4),silent:[],events:{}},from=n=>began.filter(q=>Object.values(L).some(a=>q[2]===a[1]&&q[1]<.0201)).length;
      const names=[...new Set(Object.keys(L).filter(k=>!L[k][2]).map(k=>k.replace(/\\d$/,'')))];for(const n of names){const k=from();Sound.play(n);if(from()!==k+1)out.silent.push(n);await zz(900)}
      const at={vol:1,pan:.2,S,playing:true};for(const [t,v] of [[14,3],[18,9],[18,10],[19,9],[20,0],[21,1],[22,20],[23,0],[24,4],[25,0],[26,0],[26,1],[26,2],[27,0],[27,1],[27,2],[28,1],[28,2],[31,10],[34,0],[35,0],[36,0],[11,4],[5,5.4],[11,5],[40,0],[41,.2],[41,1],[42,15],[43,0],[43,1],[44,0],[46,0],[47,0],[48,0],[50,2],[50,3],[50,4],[50,5],[50,6],[51,15],[52,0],[53,7],[54,45],[55,120],[56,0],[57,0],[58,0]]){const k=began.length;Sound.on(t,v,at);await zz(t===50?4300:900);out.events[t+'.'+v]=began.length-k+(t===53&&Sound.state.plane?4:0);await zz(1700)}
      // What runs on: one voice each however often it is called, rising with the value, and silent soon after the last call.
      const H=()=>Sound.state.hums,k0=began.length;for(let i=0;i<20;i++){Sound.on(41,1,at);Sound.on(43,i/20,at);Sound.on(44,0,at);await zz(120)}out.hums=H();out.started=began.length-k0;for(let i=0;i<12;i++){Sound.mood({S,wall:0,near:0,zoom:60});await zz(170)}out.after=H();const T=[...S];T[131]=14;for(let i=0;i<8;i++){Sound.mood({S:T,wall:0,near:0,zoom:60});await zz(170)}out.ship=H().ship;Sound.hush();await zz(1500);out.hushed=H();
      return JSON.stringify(out)}"""))
    print('radio',g.evaluate("""async()=>{const R=Object.keys(AUDIO.voice).filter(k=>AUDIO.voice[k][0]===2),raw=await(await fetch('audio/voice3.mp3')).arrayBuffer(),ac=new AudioContext(),bad=[];for(const k of R){const [,a,n,s]=AUDIO.voice[k];try{const d=await ac.decodeAudioData(raw.slice(a,a+n));if(Math.abs(d.duration-s)>.15)bad.push(k+' '+d.duration)}catch(e){bad.push(k+' '+e)}}return R.length+' lines, bad: '+bad}"""))
    print('errors',er[:6]);b.close()
finally:srv.terminate()
