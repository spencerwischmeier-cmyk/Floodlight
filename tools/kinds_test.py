# Pictures of every kind of body with a made-up horde: python3 tools/kinds_test.py outdir [scene ...]. GPU=1 on a real GPU. Scenes: see S below.
import subprocess,sys,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));out=sys.argv[1];os.makedirs(out,exist_ok=True);want=sys.argv[2:];port=int(os.environ.get('PORT','8162'))
args=['--no-sandbox','--ignore-gpu-blocklist']+(['--disable-gpu-vsync','--disable-frame-rate-limit'] if 'cost' in want else [])+(['--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'] if os.environ.get('GPU') else ['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
WRAP=r"""
;{const real=Horde;Horde=C=>{const h=real(C);window.HR=h;let G=null;const fix=F=>{const t=window.T;if(!t)return F;t.t0??=F.time;const [z,c]=t.f(F.time-t.t0,h);return G={...F,S:undefined,nZ:z.length/6,horde:new Float32Array(z),nC:c.length/6,corpses:new Float32Array(c)}};return{...h,before(F){G=null;h.before(fix(F))},draw(F){h.draw(G||fix(F))},shade(F){h.shade(G||F)}}}}
"""
# Each scene: camera distance, yaw, seconds to wait, function of the time that gives the horde and the bodies. The middle is 128,204.
WALK="const Z=[],C=[],X=128,Y=ZZ,put=(x,z,a,s,k)=>Z.push(X+x,Y+z,Math.sin(a),Math.cos(a),s,k),W=(i)=>(i*7+.5)/13/57.3+(i*5+3)/57.3;"
S={
 'line':(26,0,2.2,WALK+"[0,1,2,3,4,5,6,7].forEach((k,i)=>{put((i-3.5)*2.3,-1+(t%6)*1.2,0,W(i),k);put((i-3.5)*2.3+.9,-4+(t%6)*1.2,0,W(i+9),k)});return[Z,C]"),
 'back':(26,2.6,2.2,WALK+"[0,1,2,3,4,5,6,7].forEach((k,i)=>{put((i-3.5)*2.3,-1+(t%6)*1.2,0,W(i),k);put((i-3.5)*2.3+.9,-4+(t%6)*1.2,0,W(i+9),k)});return[Z,C]"),
 'acts':(20,.5,2.4,WALK+"if(!T.said&&t>1.9){T.said=1;[-6,-4,-2].forEach((x,i)=>setTimeout(()=>h.event(23,X+x,Y,0),i*160))}[-6,-4,-2].forEach((x,i)=>put(x,0,.3,W(i),4+1024));[0,2,4].forEach((x,i)=>put(x,0,.3,W(i),6+1024));[6,8].forEach((x,i)=>put(x,0,.3,W(i),7+16));return[Z,C]"),
 'claw':(20,2.4,2.4,WALK+"[4,5,6,7,4,5,6,7].forEach((k,i)=>put((i-3.5)*2,0,0,W(i),k+16));return[Z,C]"),
 'moods':(22,.4,2.4,WALK+"[0,32,64,128,512].forEach((m,j)=>[0,4,5,6,7].forEach((k,i)=>put((j-2)*3.8+(i%3-1)*1.1,(i>2?1.5:0)+(t%5)*(m==64?0:.7),0,W(i+j),k+m)));return[Z,C]"),
 'pair':(30,.5,3,WALK+"put(-4,-5+t*2,0,.5,8);put(5,-5+t*1.5,0,.5,9);for(let i=0;i<9;i++)put(-6+i*1.5,3+(i%3)-3+t*1.3,0,W(i),i%8);return[Z,C]"),
 'butcher':(24,.5,3.2,WALK+"put(0,-5+t*2,0,.5,8);for(let i=0;i<9;i++)put(-6+i*1.5,3+(i%3)-3+t*1.3,0,W(i),i%8);return[Z,C]"),
 'butcher2':(24,-2.2,3.2,WALK+"put(0,-5+t*2,0,.5,8);for(let i=0;i<9;i++)put(-6+i*1.5,3+(i%3)-3+t*1.3,0,W(i),i%8);return[Z,C]"),
 'colossus':(34,.5,4,WALK+"put(0,-5+t*1.5,0,.5,9);for(let i=0;i<11;i++)put(-8+i*1.6,4+(i%3)-3+t*1.2,0,W(i),i%8);return[Z,C]"),
 'colossus2':(34,-2.4,4,WALK+"put(0,-5+t*1.5,0,.5,9);for(let i=0;i<11;i++)put(-8+i*1.6,4+(i%3)-3+t*1.2,0,W(i),i%8);return[Z,C]"),
 'wide':(75,.5,4,WALK+"put(-7,-5+t*2,0,.5,8);put(9,-8+t*1.5,.2,.5,9);for(let i=0;i<160;i++)put(-24+(i*7.3)%48,-16+(i*3.7)%26+t*1.2,0,W(i),i%4?0:i/4%8|0);return[Z,C]"),
}
# Moves of the bosses as strips: scene, kind, script, times, camera.
def strip(k,js,d=30,yaw=.9,dz=0):return d,yaw,WALK+js.replace('K',str(k)),dz
M={
 'slamB':(8,"if(!T.s&&t>.5){T.s=1;h.event(26,X,Y+4,0)}put(0,0,0,.5,8+(t>.5?16:0));put(4,3,3,.2,0);return[Z,C]",[.6,.9,1.2,1.5,1.66,1.74,1.95,2.3],22),
 'slamC':(9,"if(!T.s&&t>.5){T.s=1;h.event(26,X,Y+6,0)}put(0,0,0,.5,9+(t>.5?16:0));put(6,5,3,.2,0);return[Z,C]",[.6,.9,1.2,1.5,1.66,1.74,1.95,2.3],34),
 'hurl':(9,"if(!T.s&&t>.5){T.s=1;h.event(27,X,Y,0)}put(0,0,0,.5,9+(t>.5?16:0));put(6,5,3,.2,0);return[Z,C]",[.6,.85,1.0,1.2,1.35,1.5,1.7,2.0],34),
 'walkB':(8,"put(0,-6+t*2,0,.5,8);put(4,3,3,.2,0);return[Z,C]",[1,1.25,1.5,1.75,2,2.25,2.5,2.75],19),
 'walkC':(9,"put(0,-6+t*1.5,0,.5,9);put(6,5,3,.2,0);return[Z,C]",[1,1.5,2,2.5,3,3.5,4,4.5],27),
 'roar':(9,"if(!T.s&&t>.5){T.s=1;h.event(28,X,Y,2)}put(0,0,0,.5,9+(t>.5?16:0));put(6,5,3,.2,0);return[Z,C]",[.6,.85,1.0,1.3,1.6,1.9,2.2,2.6],34),
 'rush':(8,"put(0,-8+t*6.6,0,.5,8);put(4,3,3,.2,0);return[Z,C]",[.6,.8,1.0,1.2,1.4,1.6,1.8,2.0],26),
 'dieB':(8,"if(t<.5)put(0,-1+t*2,0,.5,8);else{if(!T.s){T.s=1;h.event(19,X,Y,9)}}put(4,3,3,.2,0);return[Z,C]",[.4,.8,1.2,1.5,1.8,2.0,2.3,4],24),
 'dieC':(9,"if(t<.5)put(0,-1+t*2,0,.5,9+16);else{if(!T.s){T.s=1;h.event(19,X,Y,10)}}put(6,5,3,.2,0);return[Z,C]",[.4,.9,1.3,1.7,2.1,2.5,3,5],36),
 'dieC2':(9,"if(t<.5)put(0,-1+t*2,0,.5,9);else{if(!T.s){T.s=1;h.event(19,X,Y,10)}}put(6,5,3,.2,0);return[Z,C]",[.4,.9,1.3,1.7,2.1,2.5,3,5],36),
 'climb':(5,"for(let i=0;i<4;i++){const q=(t-.4)/1.6,u=Math.min(1,Math.max(0,q)),x=-4+i*2.6;put(x,-2.2+(q<0?q*1.6*4.4:u*4.4+(q>1?(q-1)*1.6*4:0)),0,(i+.3)/7,5+(q>0&&q<1?256+2048*(1+Math.floor(u*62)):0))}for(let i=0;i<9;i++)put(-6+i*1.4,-2.3,0,W(i),16);return[Z,C]",[.3,.5,.8,1.1,1.3,1.5,1.8,2.05],22),
 'dieS':(4,"const q=t-.4;[4,5,6,7,4,5,6,7].forEach((k,i)=>{const x=(i-3.5)*2,yaw=(i>3?0:Math.PI)+i*.1;if(q<0)put(x,0,.2,W(i),k);else C.push(X+x+Math.sin(yaw)*.8*Math.min(q,.3),0,Y+Math.cos(yaw)*.8*Math.min(q,.3),yaw,1.5708,k)});for(let i=0;i<8;i++)C.push(X-5+i*1.4,0,Y+3,i*2.1,i,15);return[Z,C]",[.3,.6,.8,1.0,1.2,1.5,1.9,3],22),
}
srv=subprocess.Popen(['python3','-m','http.server',str(port),'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=args);w=b.new_page();w.goto(f'http://localhost:{port}/',wait_until='commit');w.wait_for_timeout(2500);w.close();g=b.new_context(viewport={'width':1280,'height':720},service_workers='block').new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:900]));L=[];g.on('console',lambda m:m.type in('error','warning') and 'ReadPixels' not in m.text and m.text not in L and (L.append(m.text),print(m.text[:900])))
    g.route('**/horde.js',lambda r:r.fulfill(body=open(R+'/web/horde.js').read()+WRAP,content_type='text/javascript'));g.goto(f'http://localhost:{port}/'+os.environ.get('Q',''),wait_until='commit');g.wait_for_function('window.__game',timeout=90000);g.evaluate(f"__game.play({os.environ.get('NIGHT','1')})");g.evaluate("k=>k&&__game.weather(k)",os.environ.get('SKY',''));g.wait_for_timeout(int(os.environ.get('SETTLE','1500')));g.add_style_tag(content='body>*:not(canvas){visibility:hidden!important}')
    ZZ=os.environ.get('Z','204')   # 204 stands in the floodlights, 236 out in the dark
    def scene(js,d,yaw):js=js.replace('ZZ',ZZ);g.evaluate("([js,d,yaw])=>{window.HR.reset();window.T={f:new Function('t','h',js)};const c=__game.cam;c.x=128;c.z="+ZZ+";c.d=d;c.yaw=yaw}",[js,d,yaw])
    for n,(d,yaw,t,js) in S.items():
        if want and n not in want:continue
        scene(js,d,yaw);g.wait_for_timeout(int(t*1000));g.screenshot(path=f'{out}/{n}.png');print(n,g.evaluate('[HR.stats.near,HR.stats.mid,HR.stats.far,HR.stats.tris]'),flush=True)
    if 'cost' in want:   # frame time of a screen with a crowd, with and without the two bosses in it, three times over
        crowd=WALK+"for(let i=0;i<4000;i++)put(-60+(i*7.31)%120,-50+(i*3.77)%80+t*1.2,0,(i*.6180339)%1,i%12?0:i/12%8|0);"
        for k in range(3):
            for n,extra in(('crowd',''),('and bosses',"put(-7,-5+(t%9)*2,0,.5,8);put(9,-8+(t%9)*1.5,.2,.5,9);")):
                scene(crowd+extra+'return[Z,C]',70,.5);g.wait_for_timeout(1500);print(n,'%.3f ms'%g.evaluate('new Promise(r=>{let n=0,a=performance.now();const f=()=>{n++;const t=performance.now()-a;t>2500?r(t/n):requestAnimationFrame(f)};f()})'),flush=True)
    from PIL import Image;from io import BytesIO;import base64
    for n,(k,js,times,d) in M.items():
        if want and n not in want:continue
        scene(WALK+js,d,float(os.environ.get('YAW','.9')));r=g.evaluate("want=>new Promise(done=>{const V=document.querySelector('#view'),o=[];const f=()=>{const t=T.t0==null?-1:(T.now??0);if(o.length<want.length&&T.tt>=want[o.length]){const c=document.createElement('canvas');c.width=480;c.height=430;c.getContext('2d').drawImage(V,V.width/2-V.height*.45,V.height*.08,V.height*.9,V.height*.8,0,0,480,430);o.push(c.toDataURL('image/jpeg',.9))}o.length<want.length?requestAnimationFrame(f):done(o)};const q=T.f;T.f=(t,h)=>{T.tt=t;return q(t,h)};requestAnimationFrame(f)})",times)
        W=Image.new('RGB',(480*4,430*2));[W.paste(Image.open(BytesIO(base64.b64decode(u.split(',')[1]))),(480*(i%4),430*(i//4))) for i,u in enumerate(r)];W.save(f'{out}/{n}.png');print(n,flush=True)
    b.close()
finally:srv.terminate()
