# A scripted campaign and siege for the radio alone: feeds Radio() events and stats and prints the lines it chose. Usage: python3 tools/radio.py [port]
import subprocess,time,sys,os
from playwright.sync_api import sync_playwright
port=sys.argv[1] if len(sys.argv)>1 else '8166'
srv=subprocess.Popen(['python3','-m','http.server',port,'-d',os.path.dirname(os.path.abspath(__file__))+'/../web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
JS='''async()=>{
  // Virtual time: a fake clock, timers and audio context, so ten nights take a second.
  let T=0;const Q=[];const real=setTimeout;const st=(f,ms)=>{Q.push([T+ms/1000,f]);};const perf={now:()=>T*1000};
  const src=await (await fetch('radio.js')).text();const gain=()=>({gain:{setTargetAtTime(){}}});const out=[],over=[];let playing=null;
  const ac={get currentTime(){return T},decodeAudioData(b,ok){ok({duration:b.byteLength/5000})},createBufferSource(){const s={connect(){},start(){if(playing&&T<playing.end)over.push(T);const me=playing={end:T+s.buffer.duration};Q.push([T+s.buffer.duration,()=>{if(me.cut)return;s.onended()}]);s.me=me},stop(){s.me.cut=1;s.me.end=T;s.onended()}};return s}};
  const K={ac,vol:{radio:1},bus:{musicDuck:gain(),effectsDuck:gain(),radio:{}}};const R=new Function('AUDIO','setTimeout','performance',src+';return Radio')(AUDIO,st,perf)(K);
  const flush=()=>new Promise(r=>real(r,0));await new Promise(r=>real(r,600));
  const S=new Array(67).fill(0);S[20]=1;S[4]=8;S[8]=1;S[0]=5000;S[31]=200;S[32]=450;let near=0;const ev=(t,v=0)=>R.on(t,v,{S,playing:true});
  const run=async(sec,f)=>{const end=T+sec;while(T<end){T+=.17;let due;while((due=Q.findIndex(q=>q[0]<=T))>=0){Q.splice(due,1)[0][1]();}if(f)f();S[10]+=.17;S[17]+=.17;for(let i=59;i<67;i++)S[i]=Math.max(0,S[i]-.17);for(let i=21;i<25;i++)S[i]=Math.max(0,S[i]-.17);R.mood({S,near});await flush();}};
  const dump=l=>{const g=R.log.slice(dump.n||0);dump.n=R.log.length;out.push(l+': '+g.map(x=>x[0].toFixed(0)+' '+x[1]).join(', '));};const rnd=p=>Math.random()<p;
  R.scene('intro');
  for(let d=1;d<=10;d++){S[8]=d;S[9]=0;S[10]=0;S[20]=1;near=0;await run(d==1?80:50,()=>{if(rnd(.006))ev(14)});dump('day '+d);
    S[9]=1;S[10]=0;near=200*d;ev(15,d);const len=40+d*4;await run(len,()=>{const hard=d/10,k=S[10]/len;if(k>.25&&rnd(.12*hard+.02)){const v=Math.random()*Math.min(8,1+d)|0;if(S[59+v]<=0){ev(3,v)}S[59+v]=6;}if(k>.4&&rnd(.01*hard))ev(4,8);if(k>.5&&rnd(.004*hard))ev(4,[1,2,6,10,13][Math.random()*5|0]);for(const i of [0,1,2,3])if(S[21+i]<=0&&rnd([.02,.008,.006,.003][i])){S[21+i]=[16,38,62,140][i];ev(11,i)}if(d>5&&k>.5)S[20]=Math.max(.15,S[20]-.0012*d*hard);});dump('night '+d+' hq '+S[20].toFixed(2));
    near=0;S[9]=0;S[10]=0;if(d<10){S[8]=d+1;ev(16)}}
  R.hush();S[8]=11;R.scene('won');await run(12);dump('won');R.scene('title');await run(4);dump('title');const camp=R.log.map(l=>l[1]);
  S[16]=1;S[9]=1;S[8]=7;S[17]=0;S[20]=1;near=9000;R.scene('siege');dump.n=R.log.length;const t0=T,n0=R.log.length;await run(660,()=>{const v=Math.random()*8|0;if(rnd(.2)){if(S[59+v]<=0)ev(3,v);S[59+v]=6}if(rnd(.05))ev(4,9);if(rnd(.01))ev(4,[1,10,14][Math.random()*3|0]);for(const i of [0,1,2,3])if(S[21+i]<=0&&rnd(.02)){S[21+i]=[16,38,62,140][i];ev(11,i)}S[20]=Math.max(.1,1-S[17]/800)});dump('siege 11 min');
  const talk=R.log.slice(n0).reduce((s,l)=>s+AUDIO.voice[l[1]][3],0);R.scene('lost');await run(8);dump('lost');
  const count={};camp.forEach(i=>count[i]=(count[i]||0)+1);let b2b=0;for(let i=1;i<camp.length;i++)if(camp[i]===camp[i-1])b2b++;
  out.push('campaign lines '+camp.length+', different '+Object.keys(count).length+', most repeated '+Object.entries(count).sort((a,b)=>b[1]-a[1]).slice(0,5).map(x=>x.join(' x')).join(', ')+', back to back '+b2b+', overlaps '+over.length+', siege airtime '+(talk/6.6).toFixed(0)+'%');return out.join('\\n');}'''
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page();pg.route('**/icons/audio/*',lambda r:r.continue_(url=r.request.url.replace('/icons/','/')))
    pg.goto(f'http://localhost:{port}/icons/icon-180.png')
    a=open(os.path.dirname(os.path.abspath(__file__))+'/../web/audio.js').read()+open(os.path.dirname(os.path.abspath(__file__))+'/../web/audio-voice.js').read()
    pg.evaluate("a=>{window.AUDIO=new Function(a+';return AUDIO')()}",a);print(pg.evaluate(JS.replace("fetch('radio.js')","fetch('/radio.js')")));b.close()
finally:srv.terminate()
