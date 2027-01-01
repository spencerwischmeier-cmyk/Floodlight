# Records what the page plays in a siege and how far the picture shakes: PORT=8372 python3 tools/mix.py webdir out.wav [events]. Effects only. With "events" the new signs are played one by one instead.
import subprocess,os,sys,base64,wave
import numpy as np
from playwright.sync_api import sync_playwright
W,out=sys.argv[1:3];ev=len(sys.argv)>3;port=os.environ.get('PORT','8372')
TAP="""localStorage.setItem('floodlight-volume','{"music":0,"effects":0.7,"radio":0}');window.__c=[];window.__on=0;const c0=AudioNode.prototype.connect;AudioNode.prototype.connect=function(d,...a){if(d instanceof AudioDestinationNode&&!this.__t){this.__t=1;const p=this.context.createScriptProcessor(4096,2,2);p.onaudioprocess=e=>{if(__on)__c.push([e.inputBuffer.getChannelData(0).slice(),e.inputBuffer.getChannelData(1).slice()])};c0.call(this,p);c0.call(p,d);window.__sr=this.context.sampleRate}return c0.call(this,d,...a)}"""
GPU=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu','--autoplay-policy=no-user-gesture-required']
srv=subprocess.Popen(['python3','-m','http.server',port,'-d',W],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=GPU);g=b.new_context(viewport={'width':844,'height':390},service_workers='block').new_page();g.add_init_script(TAP)
    g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=60000);g.evaluate('Sound.start()');g.wait_for_function('Sound.state.off.sfx3!=null',timeout=60000)
    if ev:
        g.evaluate("play(0);paused=true");g.wait_for_timeout(1500);g.evaluate("""async()=>{const zz=m=>new Promise(r=>setTimeout(r,m)),at={vol:1,pan:.2,S:[...S],playing:true};__on=1;for(const [t,v,w] of [[15,3,3500],[5,7,1500],[50,2,6000],[50,3,6000],[50,4,5000],[50,5,4500],[50,6,4500],[51,15,3000],[52,0,2500],[53,7,7000],[54,45,2000],[55,120,2500],[56,0,2000],[57,0,700],[57,0,700],[58,0,400],[58,0,400]]){Sound.mood({S,wall:0,near:0,zoom:60});(window.__m||=[]).push([t,v,__c.length]);Sound.on(t,v,at);await zz(w)}__on=0}""");marks=g.evaluate('__m')
    else:
        g.evaluate("play(1);for(let i=0;i<60;i++){X.fl_step(H,15);S=[...pack(7)[1]];events()};cam.d=70;cine=null;window.__q=[];(function f(){const o=R.ground(0,0);if(o)__q.push([performance.now(),o[0]-cam.x,o[1]-cam.z]);requestAnimationFrame(f)})()");g.wait_for_timeout(2500)
        g.evaluate("__on=1;setTimeout(()=>{S[0]=9e9;cmd(2,1,cam.x+10,cam.z)},6000)");g.wait_for_timeout(24000);g.evaluate("__on=0");print('live',g.evaluate("JSON.stringify({heat:Sound.state.heat,thick:Sound.state.thick,live:Sound.state.live,loops:Sound.state.loops,horde:S[11]})"))
        q=np.array(g.evaluate('__q'))[60:];d=np.diff(q[:,1:],axis=0);print('shake: size %.3f m, step a picture %.3f m'%(q[:,1:].std(0).mean(),np.abs(d).mean()),'most %.2f'%np.abs(q[:,1:]-np.median(q[:,1:],0)).max(),'pictures a second %.0f'%(1000/np.median(np.diff(q[:,0]))))
    n=g.evaluate('__c.length');sr=g.evaluate('__sr');raw=[]
    for i in range(0,n,40): raw.append(base64.b64decode(g.evaluate("i=>{const l=__c.slice(i,i+40),a=new Float32Array(l.length*8192);l.forEach((c,k)=>{for(let j=0;j<4096;j++){a[(k*4096+j)*2]=c[0][j];a[(k*4096+j)*2+1]=c[1][j]}});let s='';const u=new Uint8Array(a.buffer);for(let j=0;j<u.length;j+=32768)s+=String.fromCharCode(...u.subarray(j,j+32768));return btoa(s)}",i)))
    a=np.frombuffer(b''.join(raw),'<f4').reshape(-1,2);b.close()
finally: srv.terminate()
with wave.open(out,'wb') as w: w.setnchannels(2);w.setsampwidth(2);w.setframerate(int(sr));w.writeframes((np.clip(a,-1,1)*32767).astype('<i2').tobytes())
m=a.mean(1);k=int(sr*.05);db=lambda x:20*np.log10(max(float(x),1e-6));lv=lambda x:np.array([db(np.sqrt((x[i:i+k]**2).mean())) for i in range(0,len(x)-k,k)])
if ev:
    for i,(t,v,c) in enumerate(marks):
        x=m[c*4096:(marks[i+1][2] if i+1<len(marks) else n)*4096];print(t,v,'peak %.1f dB, loudest 50 ms %.1f dB'%(db(np.abs(x).max()),lv(x).max()) if len(x)>k else '-')
else:
    F=np.fft.rfftfreq(4096,1/sr);P=np.mean([np.abs(np.fft.rfft(m[i:i+4096]*np.hanning(4096)))**2 for i in range(0,len(m)-4096,4096)],0);T=P.sum();l=lv(m);on=np.maximum(0,np.diff(l))
    print('rms %.1f dB peak %.1f dB crest %.1f dB'%(db(np.sqrt((m**2).mean())),db(np.abs(a).max()),db(np.abs(m).max())-db(np.sqrt((m**2).mean()))),'| loud over quiet moments %.1f dB, attack %.2f dB a step'%(np.percentile(l,95)-np.percentile(l,20),on.mean()),'| below 150 Hz %.0f%%, 150-600 %.0f%%, 600-2500 %.0f%%, above %.0f%%'%tuple(100*P[(F>=x)&(F<y)].sum()/T for x,y in((0,150),(150,600),(600,2500),(2500,99999))))
