# Pictures of the guns at every level, of the traps and of the new guns at work: python3 tools/arms_look.py outdir [view ...]. GPU=1 on a machine with a real GPU.
import subprocess,sys,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));out=sys.argv[1];os.makedirs(out,exist_ok=True);want=sys.argv[2:];port=int(os.environ.get('PORT','8166'))
GPU=os.environ.get('GPU');args=['--no-sandbox','--ignore-gpu-blocklist']+(['--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'] if GPU else ['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
# mk(guns, traps, night): starts from a hand-made dawn save. guns: [kind, x, z, level], traps: [kind, x, z].
MK='''window.mk=(guns,traps,night,day=8)=>{game.open=3;play(0);const d=[...pack(10)[1].slice(0,pack(10)[0])],h=64+d[12]*6,b=[];for(let i=0;i<d[13];i++){const o=h+i*5;if(d[o]!==10)b.push(...d.slice(o,o+5))}for(let i=0;i<40;i++)b.push(2,90+i%10*4,150+(i/10|0)*4,600,0);for(let i=0;i<6;i++)b.push(7,140+i*4,170,500,0);
for(const [k,x,z,l] of guns)b.push(k,x,z,700,l);const t=[];for(const [k,x,z] of traps)t.push(k,x,z,k===16?1:260);d[1]=day;d[2]=9000;d[3]=2000;d[13]=b.length/5;d[14]=t.length/4;d[17]=3;d[18]=0;const v=[...d.slice(0,h),...b,...t];play(0,v);game.open=3;hushToasts();if(night)cmd(4)};
window.row=(z=112)=>[10,12,13,14,15,18,19].flatMap((k,i)=>[0,1,2].map(l=>[k,112+i*5.4,z+l*6,l]));
window.fort=[];for(let i=0;i<7;i++)fort.push([[10,12,15,14,18,19,13][i],114+i*5,104,i%3]);window.field=[];for(let i=0;i<30;i++)field.push([17,99+i*2,87]);for(let i=0;i<30;i++)field.push([17,99+i*2,79+Math.round(Math.sin(i*.4)*3)]);for(let i=0;i<14;i++)field.push([16,100+i*4,71+(i%2)*4]);'''
SW="cam.x=128;cam.z=%s;cam.yaw=0;"
HORDE="const s=S;for(let i=0;i<1;i++);"
V={'lineup':(1440,760,"mk(row(),[],0);"+SW%118,38,3),'lineupn':(1440,760,"mk(row(),[],1);"+SW%118,38,9),'usual':(844,390,"mk(row(),[],1);"+SW%118,66,9),
 'traps':(1440,760,"mk(fort,field,0);"+SW%84,40,3),'trapsn':(844,390,"mk(fort,field,1);"+SW%84,60,9),
 'salvo':(844,390,"mk([...Array(7)].map((_,i)=>[19,114+i*5,112,i%3]),[],1);"+SW%92,58,24),
 'fight':(1440,760,"mk(fort,field,1);"+SW%88,46,30),'fight2':(844,390,"mk(fort.map(g=>[g[0]>17?g[0]:19,g[1],g[2],2]),field,1);"+SW%88,56,33),'phone':(393,760,"mk(fort,field,1);"+SW%90,62,30)}
srv=subprocess.Popen(['python3','-m','http.server',str(port),'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=args)
    for n,(w,h,js,d,t) in V.items():
        if want and n not in want: continue
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1 if w>900 else 2,service_workers='block');g=c.new_page();errs=[]
        g.on('pageerror',lambda e:errs.append(str(e)));g.on('console',lambda m:m.type in('error','warning') and errs.append(m.text))
        g.goto(f'http://localhost:{port}/'+('?lite' if w<900 else ''),wait_until='commit');g.wait_for_function('window.__game',timeout=90000);g.evaluate(MK)
        if not GPU: g.evaluate('__game.scale=.35')
        # The attack is turned to the north, where the camera looks.
        g.evaluate('()=>{'+js+'}');g.evaluate(f'__game.cam.d={d}')
        if t>20: g.evaluate("()=>{let k=0;while(k++<60&&Math.abs(Math.atan2(Math.sin(S[52]+1.5708),Math.cos(S[52]+1.5708)))>.35){"+js.replace('mk(','mk(')+"S=[...pack(7)[1]]}__game.step(150)}")
        g.evaluate(f'__game.cam.d={d}');g.wait_for_timeout(t*1000)
        if not GPU: g.evaluate('__game.scale=1');g.wait_for_timeout(4000)
        if n=='salvo': g.wait_for_function('tracers[0]>5&&[...Array(tracers[0]).keys()].filter(i=>tracers[1][i*8+7]===4&&tracers[1][i*8+6]<.7).length>5',timeout=30000);
        g.screenshot(path=f'{out}/{n}.jpg',type='jpeg',quality=88,timeout=120000);print(n,errs[:4],g.evaluate('[S[11],S[14],S[85],S[1]].map(Math.round)'),flush=True);c.close()
    b.close()
finally:srv.terminate()
