# One contact sheet of the game as a phone draws it (P) or as a computer does (D), without the HUD: python3 tools/pics.py out.jpg [name ...] (real GPU). W=webdir PORT=n HUD=1 HTML=1.
import subprocess,sys,os
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));W=os.environ.get('W',R+'/web');out=sys.argv[1];want=sys.argv[2:];port=os.environ.get('PORT','8170')
A=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu']
POST="const post=(day,sup=2600)=>{play(0);const d=[...pack(10)[1].slice(0,pack(10)[0])];d[1]=day;d[2]=sup;d[3]=400;d[4]=5000;d[5]=900;d[6]=2;d[9]=1;return d};"
ARM="const arm=()=>{for(let a=0;a<6.28;a+=.35){const x=128+Math.cos(a)*24,z=128+Math.sin(a)*24;cmd(0,[10,13,12,14,15,11][Math.floor(a*3)%6],x,z);cmd(7,0,x,z);cmd(7,0,x,z)}for(let a=0;a<6.28;a+=.06)cmd(0,17,128+Math.cos(a)*46,128+Math.sin(a)*46);for(let a=0;a<6.28;a+=.1)cmd(0,16,128+Math.cos(a)*52,128+Math.sin(a)*52)};"
AT="const a=S[52];cam.x=128+Math.cos(a)*38;cam.z=128+Math.sin(a)*38;cam.yaw=Math.atan2(-Math.cos(a),-Math.sin(a))";B="if(S[79]){cam.x=S[81];cam.z=S[82];}"
def day(n,d,x=''):return POST+ARM+f"play(0,post({n},9000));S=[...pack(7)[1]];arm();{x};cam.d={d}"
def night(n,secs,x='',d=60):return POST+ARM+f"play(0,post({n},9000));S=[...pack(7)[1]];arm();cmd(4);for(let i=0;i<{secs*2};i++){{X.fl_step(H,15);S=[...pack(7)[1]];events()}};{x};cam.d={d}"
L,U,K=(844,390,1,2),(393,760,1,2),(1280,800,0,1)
SI="play(1);for(let i=0;i<40;i++){X.fl_step(H,15);S=[...pack(7)[1]];events()};"
ALL="game.open=0x7fffffff;"+POST
def arms(n,x,d=40,lv=2,kinds='[20,21,22,23,24,25,26]',R=17):return ALL+f"play(0,post({n},90000));S=[...pack(7)[1]];const a0=S[52],K={kinds};[7,2,2,7,2,2,2,7,2].forEach((k,i)=>{{const a=a0+1.5+i*.4;for(let r=0;r<12;r++)if(!cmd(0,k,128+Math.cos(a)*(17+r),128+Math.sin(a)*(17+r)))break}});K.forEach((k,i)=>{{const a=a0+(i-(K.length-1)/2)*6.4/{R},x=128+Math.cos(a)*{R},z=128+Math.sin(a)*{R};for(let r=0;r<9;r++)if(!cmd(0,k,x+Math.cos(a)*r,z+Math.sin(a)*r))break;}});{{const[n,d]=pack(5),q=d.slice(0,n*8);for(let i=0;i<n;i++)for(let j=0;j<{lv};j++)cmd(7,0,q[i*8],q[i*8+1])}}cam.x=128+Math.cos(a0)*{R}*1.1;cam.z=128+Math.sin(a0)*{R}*1.1;cam.yaw=Math.atan2(-Math.cos(a0),-Math.sin(a0));cam.d={d};{x}"
FIGHT="cmd(4);for(let i=0;i<70;i++){X.fl_step(H,15);S=[...pack(7)[1]];events()};"
def row(n,lv,kinds,d,x='',R=44,gap=6):  # guns in a line on open ground, put straight into a save, with power and crew for all
    return ALL+f"let d=post({n},90000);const a0=S[52],hd=d.length-d[12]*6-d[13]*5-d[14]*4,at=hd+d[12]*6+d[13]*5,K={kinds},add=[],cx=128+Math.cos(a0)*{R},cz=128+Math.sin(a0)*{R},tx=-Math.sin(a0),tz=Math.cos(a0),sn=v=>Math.round(v/2)*2;K.forEach((k,i)=>{{const u=(i-(K.length-1)/2)*{gap};add.push([k,sn(cx+tx*u),sn(cz+tz*u),[700,600,900,1000,700,500,700,600,700][i%9],{lv}])}});for(let i=0;i<14;i++){{const a=a0+2+i*.17;add.push([i%3?2:7,sn(128+Math.cos(a)*40),sn(128+Math.sin(a)*40),400,0])}}d.splice(at,0,...add.flat());d[13]+=add.length;play(0,d);S=[...pack(7)[1]];cam.x=cx;cam.z=cz;cam.yaw=Math.atan2(-Math.cos(a0),-Math.sin(a0));cam.d={d};{x}"
SIX="cmd(4);for(let i=0;i<64;i++){X.fl_step(H,15);S=[...pack(7)[1]];events()};"
ROW="[18,20,21,22,23,24,25,26,19]"
WD=(1600,560,0,1.25);WP=(1600,560,1,1.25)
HURT=";const B0=R.buildings;R.buildings=(d,n,l)=>{for(let i=0;i<n;i++)if(d[i*8+2]>17)d[i*8+4]=.3;B0(d,n,l)};"
DY=';const F0=R.frame;R.frame=F=>{F.day=1;F0(F)};'
RIVER=(POST+ARM).replace('%','%%')+"const q=post(7,9000);q[61]=1;play(0,q);S=[...pack(7)[1]];arm();cmd(4);for(let i=0;i<%d*2;i++){X.fl_step(H,15);S=[...pack(7)[1]];events()}%s;cam.x=%d;cam.z=%d;cam.yaw=0;cam.d=%d;setInterval(()=>{const s=4+Math.random()*3;if(Math.random()<.5)R.event(57,cam.x+Math.random()*16-8,cam.z+Math.random()*10-5,0)},600)" 
V={'H_n25':(L,night(6,35,AT,25),4),'H_n45':(L,night(6,35,AT,45),4),'H_n70':(L,SI+"cam.d=70",4),'H_d25':(L,night(6,35,AT+DY,25),4),'H_d45':(L,night(6,35,AT+DY,45),4),'H_d70':(L,SI+DY+"cam.d=70",4),
'H_7':(L,night(7,32,AT,25),4),'H_7d':(L,night(7,32,AT+DY,25),4),'H_blood':(L,night(7,32,AT+";__game.weather('blood')",25),4),'H_boss':(L,night(5,48,B,30),3),'H_boss10':(L,night(10,60,B,40),3),'H_ice':(L,arms(5,FIGHT+"cam.x+=Math.cos(a0)*14;cam.z+=Math.sin(a0)*14",24,2,'[18,10,18,18,18,10,18]',28),5),'H_iced':(L,arms(4,FIGHT+DY+"cam.x+=Math.cos(a0)*14;cam.z+=Math.sin(a0)*14",24,2,'[18,10,18,18,18,10,18]',28),5),
**{f'H_r{n}':(L,RIVER%(sec,DY if dy else '',x,z,d),t) for n,sec,dy,x,z,d,t in [('f',14,0,165,77,26,4),('fd',14,1,165,77,26,4),('b',16,0,113,64,30,5),('bd',16,1,113,64,40,5)]},'H_boom':(L,night(7,32,AT,30)+";S[0]=9e9;setTimeout(()=>cmd(2,2,cam.x,cam.z,-Math.sin(S[52]),Math.cos(S[52])),300)",5.2),
**{f'A_d{k}':((900,560,1,1.5),row(1,1,'[18,%d,19]'%k,24,'cam.yaw+=.7',gap=5),3) for k in range(20,27)},'A_slam':(WP,row(5,2,'[20,21,22,22,21,20]',34,SIX+"let nn=0;setInterval(()=>{if(nn++%14===0){const[n,d]=bd;for(let i=0;i<n;i++)if(d[i*8+2]===22)R.event(42,d[i*8],d[i*8+1],15)}},100)"),3.35),'A_slam2':(WP,row(5,2,'[21,20,22,20,21]',34,SIX),5),'A_boom':(L,row(3,0,'[24,20,21]',40,"setTimeout(()=>{R.event(5,cam.x,cam.z,9);R.event(48,cam.x,cam.z,9)},1500)"),2.6),'A_hurt':(WP,row(3,2,ROW,40,HURT),3),'A_row':(WP,row(3,0,ROW,40),3),'A_row3':(WP,row(3,2,ROW,40),3),'A_rown':(WP,row(6,2,ROW,40,SIX),4),'A_rown2':(WP,row(6,0,ROW,40,SIX),6),'A_rowp':(L,row(6,2,ROW,52,SIX),5),'A_rowd':(WD,row(3,2,ROW,40),3),
**{f'A_c{k}':((900,560,1,1.5),row(3,0,'[%d]'%k,17),3) for k in range(20,27)},**{f'A_n{k}':((900,560,1,1.5),row(2,2,'[%d]'%k,26,SIX),5) for k in range(20,27)},'A_day':((1280,720,1,1.25),arms(3,'',34,0),3),'A_day3':((1280,720,1,1.25),arms(3,'',34,2),3),'A_up':(U,arms(3,'',60,2),3),'A_night':(L,arms(5,FIGHT,46),4),'A_night2':(L,arms(5,FIGHT,46),7),'A_far':(L,arms(5,FIGHT,80),5),
'A_ship':(L,arms(5,FIGHT+"cam.d=70;setTimeout(()=>{S[0]=9e9;cmd(2,6,cam.x+Math.cos(a0)*14,cam.z+Math.sin(a0)*14,0,0)},200)",46),6.5),'A_ship2':(L,arms(5,FIGHT+"cam.d=110;setTimeout(()=>{S[0]=9e9;cmd(2,6,cam.x+Math.cos(a0)*14,cam.z+Math.sin(a0)*14,0,0)},200)",46),8),
'A_icons':((1260,720,1,1),"title();const w=document.createElement('div');w.style.cssText='position:fixed;inset:0;z-index:999;background:#2a3034;display:flex;flex-wrap:wrap';[10,18,19,15,20,21,22,23,24,25,26].forEach(k=>{const c=Art.made.icons[k];c.style.width='250px';c.style.height='230px';w.append(c)});document.body.append(w)",1),
**{f'A_k{k}':((900,620,1,1.5),arms(3,"{const[n,d]=pack(5);for(let i=0;i<n;i++)if(d[i*8+2]===%d){cam.x=d[i*8];cam.z=d[i*8+1]}}cam.d=17"%k,17),3) for k in range(20,27)},
'P_day':(L,day(2,55),4),'P_dayclose':(L,day(3,26),4),'P_dayup':(U,day(1,60),4),'P_night3':(L,night(3,30,AT),4),'P_n3b':(L,night(3,30,AT),9),'P_n1':(L,night(1,30,AT),9),'P_wall2':(L,night(6,35,AT,30),9),'P_n10':(L,night(10,12,AT,45),9),'P_day5':(L,day(5,45),9),'P_noon':(L,day(4,60),9),'P_blood':(L,"play(1);__game.weather('blood');cam.d=55",6),'P_fog':(L,"play(1);__game.weather('fog');cam.d=55",6),'P_harvest':(L,"play(1);__game.weather('harvest');cam.d=55",6),'P_clear':(L,"play(1);__game.weather('clear');cam.d=45",6),'P_wall':(L,night(6,35,AT,30),4),'P_snow':(L,"play(1);__game.weather('snow');cam.d=60",6),'P_rain':(L,"play(1);__game.weather('storm');cam.d=45",6),'P_siege':(L,SI+"cam.d=70",4),
'P_siegeup':(U,SI+"cam.d=62",4),'P_far':(L,SI+"cam.d=130",4),'P_boss':(L,night(5,48,B,44),3),'P_strike':(L,SI+"cam.d=75;setTimeout(()=>{S[0]=9e9;cmd(2,2,cam.x+(cam.x-128)*.2,cam.z+(cam.z-128)*.2,128-cam.z,cam.x-128);cmd(2,1,cam.x+8,cam.z)},2600)",4.6),'P_blast':(L,night(6,35,AT,34)+";for(const [d,t] of [[-15,1.6],[-6,2.7],[5,3.2],[14,3.44]])setTimeout(()=>{const a=S[52];R.event(5,cam.x+Math.cos(a)*9-Math.sin(a)*d,cam.z+Math.sin(a)*9+Math.cos(a)*d,7)},t*1000)",3.55),
'P_strike2':(L,SI+"cam.d=60;setTimeout(()=>cmd(2,2,cam.x+(cam.x-128)*.12,cam.z+(cam.z-128)*.12,128-cam.z,cam.x-128),1500)",3.9),'P_strike3':(L,SI+"cam.d=60;setTimeout(()=>cmd(2,2,cam.x+(cam.x-128)*.12,cam.z+(cam.z-128)*.12,128-cam.z,cam.x-128),1500)",5.6),'P_napalm':(L,SI+"cam.d=60;setTimeout(()=>{S[0]=9e9;cmd(2,4,cam.x+(cam.x-128)*.12,cam.z+(cam.z-128)*.12,128-cam.z,cam.x-128)},1000)",4.4),'P_hell':(L,SI+"cam.d=85;setTimeout(()=>cmd(2,3,cam.x+(cam.x-128)*.1,cam.z+(cam.z-128)*.1),800)",3.2),'P_hell2':(L,SI+"cam.d=85;setTimeout(()=>cmd(2,3,cam.x+(cam.x-128)*.1,cam.z+(cam.z-128)*.1),800)",5.4),
'P_close':(L,night(6,35,AT,20),4),'P_hell0':(L,SI+"cam.d=85;setTimeout(()=>cmd(2,3,cam.x+(cam.x-128)*.1,cam.z+(cam.z-128)*.1),800)",2.75),'P_dayblast':(L,day(2,50)+";for(const [d,t] of [[-20,.8],[-12,1.7],[8,2.6],[17,3.2]])setTimeout(()=>R.event(5,cam.x+d,cam.z+4,7),t*1000)",3.45),
'P_cold':(L,POST+"play(0,post(6,9000));S=[...pack(7)[1]];for(let a=0;a<6.28;a+=.35){const x=128+Math.cos(a)*24,z=128+Math.sin(a)*24;cmd(0,[18,19,14,18,12,11][Math.floor(a*3)%6],x,z);cmd(7,0,x,z);cmd(7,0,x,z)}cmd(4);for(let i=0;i<64;i++){X.fl_step(H,15);S=[...pack(7)[1]];events()};"+AT+";cam.d=44;MORE.over.push(F=>{const a=S[52];frostJet([cam.x-9,cam.z-4,18,a,1,1,0,3],0,17,()=>{});const u=time%1.1;rocketTrail([cam.x,3,cam.z],[cam.x+Math.cos(a)*30,.3,cam.z+Math.sin(a)*30],1.1-u,1)})",4),
'P_wood':(L,day(3,46,'cam.x=60;cam.z=196'),4),'P_wood2':(L,"play(1);__game.weather('clear');cam.x=196;cam.z=70;cam.d=50",6),'P_ruin1':(L,day(3,34,'cam.x=212;cam.z=48'),4),'P_ruin2':(L,day(3,34,'cam.x=212;cam.z=176'),4),'P_ruin3':(L,day(3,34,'cam.x=132;cam.z=20'),4),'P_oaks':(L,POST+"play(0,post(3,9000));S=[...pack(7)[1]];const [n,d]=pack(6);let b=[1e9,128,40];for(let i=0;i<n;i++){const x=d[i*6],z=d[i*6+1],r=Math.hypot(x-128,z-128);if(d[i*6+2]===1&&Math.sin(x*.045+.6)+Math.cos(z*.05-x*.02)>1.1&&r<b[0]&&r>100)b=[r,x,z]}cam.x=b[1];cam.z=b[2];cam.d=34",4),'P_woodc':(L,day(3,24,'cam.x=52;cam.z=204'),4),'P_title':(L,'title()',3),
'P_wood':(L,day(3,46,'cam.x=60;cam.z=196'),4),'P_wood2':(L,"play(1);__game.weather('clear');cam.x=196;cam.z=70;cam.d=50",6),'P_ruin1':(L,day(3,34,'cam.x=212;cam.z=48'),4),'P_ruin2':(L,day(3,34,'cam.x=212;cam.z=176'),4),'P_ruin3':(L,day(3,34,'cam.x=132;cam.z=20'),4),'P_woodc':(L,day(3,24,'cam.x=52;cam.z=204'),4),'P_post':(L,night(4,20,'cam.x=128;cam.z=130',40),4),'P_post2':(L,SI+"cam.x=128;cam.z=130;cam.d=34",4),'P_title':(L,'title()',3),
'P_hurt':(L,night(6,35,AT,26)+";const B0=R.buildings;R.buildings=(d,n,l)=>{for(let i=0;i<n;i++)if(d[i*8+2]===8||d[i*8+2]===9)d[i*8+4]=.12+.8*((i*37%10)/10);B0(d,n,l)}",4),'P_hurt2':(L,SI+"cam.d=34;const B0=R.buildings;R.buildings=(d,n,l)=>{for(let i=0;i<n;i++)if(d[i*8+2]===8||d[i*8+2]===9)d[i*8+4]=.12+.8*((i*37%10)/10);B0(d,n,l)}",4),'P_guns':(L,day(3,24,"cam.x=128+24;cam.z=128+8"),4),'P_guns2':(L,SI+"cam.d=30",4),'P_wallday':(L,day(3,26,"cam.z=128-26"),4),
'P_guns':(L,night(6,35,AT,30)+";setTimeout(()=>{const [n,d]=bd;let b=9e9,x,z;for(let i=0;i<n;i++){const o=i*8;if(d[o+2]!==10)continue;const q=Math.hypot(d[o]-cam.x,d[o+1]-cam.z);if(q<b){b=q;x=d[o];z=d[o+1]}}cam.x=x+(x-128)*.1;cam.z=z+(z-128)*.1;cam.d=22;MORE.over.push(()=>{const [n,d]=bd;for(let i=0;i<n;i++){const o=i*8;if(d[o+2]!==10)continue;const c=Math.cos(d[o+3]),s=Math.sin(d[o+3]);R.burst(d[o]+c*2.1,2.3,d[o+1]+s*2.1,1.15,14+((d[o+3]/6.2832%1+1)%1)*.999)}})},1500)",4),
'P_fall':(L,night(6,20,AT,32)+";setTimeout(()=>R.event(4,cam.x+4,cam.z,8),2700);setTimeout(()=>R.event(4,cam.x-6,cam.z+2,8),1800)",3.1),
'P_burn':(L,night(4,20,'',44)+";const B0=R.buildings;R.buildings=(d,n)=>{const q=d.slice(0,n*8);for(let i=0;i<n;i++)if(q[i*8+2]<8)q[i*8+4]=.12+.06*(i%5);B0(q,n)}",4),
'P_wrecks':(L,night(4,20,"cam.x=128+80;cam.z=128",70),4),'P_daywreck':(L,day(3,70,"cam.x=128;cam.z=128+70"),4),'P_lost':(L,night(6,20,'',46)+";setTimeout(()=>R.event(4,cam.x+14,cam.z+6,2),1200);setTimeout(()=>R.event(4,cam.x-14,cam.z+4,3),3200)",5),
'P_strip':(L,night(3,10,AT,36)+";const Q=[[-22,0],[-13,500],[-4,850],[5,1050],[14,1180],[22,1270]],b=S[52];for(const [d,t] of Q)setTimeout(()=>R.event(5,cam.x-Math.sin(b)*d,cam.z+Math.cos(b)*d,7),t);setTimeout(()=>{paused=true},1350)",3),
'P_striphell':(L,night(3,10,AT,80)+";setTimeout(()=>R.event(5,cam.x-20,cam.z,26),600);setTimeout(()=>R.event(5,cam.x+22,cam.z,26),1900);setTimeout(()=>{paused=true},2300)",3.5),
'P_title':(L,'title()',3),
'D_day':(K,day(3,45),4),'D_night':(K,night(4,34,AT,48),4),'D_siege':(K,SI+"cam.d=70",4)}
# The other battlefields: M1 river, M2 dead city. MAPV(map, day or night, place, distance, weather).
def mapv(m,night_,x,z,d,w='clear',secs=40,yaw='cam.yaw'):return "game.map=%d;"%m+POST+f"play(0,post(4,9000));S=[...pack(7)[1]];"+ARM+"arm();"+(f"cmd(4);for(let i=0;i<{secs*2};i++){{X.fl_step(H,15);S=[...pack(7)[1]];events()}};__game.weather('{w}');" if night_ else '')+f"cam.x={x};cam.z={z};cam.d={d};cam.yaw={yaw}"
V.update({'R_ford':(L,mapv(1,0,165,77,46),4),'R_bridge':(L,mapv(1,0,113,64,40),4),'R_east':(L,mapv(1,0,188,112,40),4),'R_all':(L,mapv(1,0,132,92,120),4),'R_up':(U,mapv(1,0,140,70,60),4),'R_nford':(L,mapv(1,1,165,77,46),4),'R_nbridge':(L,mapv(1,1,113,66,40),4),'R_storm':(L,mapv(1,1,120,66,44,'storm'),4),'R_snow':(L,mapv(1,1,150,70,50,'snow'),4),'R_far':(L,mapv(1,1,128,90,120),4),'R_close':(L,mapv(1,0,92,67,26),4),
'C_day':(L,mapv(2,0,175,150,50),4),'C_day2':(L,mapv(2,0,90,70,60),4),'C_all':(L,mapv(2,0,128,110,140),4),'C_up':(U,mapv(2,0,80,140,60),4),'C_night':(L,mapv(2,1,175,150,50),4),'C_fog':(L,mapv(2,1,90,70,60,'fog'),4),'C_far':(L,mapv(2,1,128,110,120),4),'C_close':(L,mapv(2,0,180,110,26),4),'C_horde':(L,mapv(2,1,'128+Math.cos(S[52])*55','128+Math.sin(S[52])*55',52),4)})
s=subprocess.Popen(['python3','-m','http.server',port,'-d',W],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);im=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A)
    for n,((w,h,touch,ds),js,t) in V.items():
        if want and n not in want:continue
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=ds,service_workers='block',has_touch=bool(touch),is_mobile=bool(touch));g=c.new_page();er=[]
        g.on('pageerror',lambda e:er.append(str(e)[:300]));g.on('console',lambda m:m.type=='error' and er.append(m.text[:300]));g.goto(f'http://localhost:{port}/'+('?lite' if touch else ''),wait_until='commit');g.wait_for_function('window.__game',timeout=60000);g.wait_for_timeout(500)
        if not os.environ.get('HUD') and 'title' not in n:g.add_style_tag(content='#hud,#marks,#toast,#card,#keys{display:none!important}')
        try:g.evaluate('()=>{'+js+'}')
        except Exception as e:er.append(str(e)[:300])
        g.wait_for_timeout(int(t*1000));f=f'/tmp/pic{port}_{n}.png';g.screenshot(path=f);im.append((n,f,w,h));print(n,er[:3],flush=True);c.close()
finally:s.terminate()
# Landscape pictures two abreast at 1.5 x, upright ones in a last row.
wide=[i for i in im if i[2]>i[3]];tall=[i for i in im if i[2]<=i[3]];cw=1000 if len(wide)>1 else 1600;x=y=rh=0;pl=[]
for q in(wide,tall):
    x=0
    for n,f,w,h in q:
        k=cw if w>h else 500;v=round(h*k/w)
        if x+k>2000:x=0;y+=rh;rh=0
        pl.append((n,f,x,y,k,v));x+=k;rh=max(rh,v)
    y+=rh;rh=0
S=Image.new('RGB',(max(a[2]+a[4] for a in pl),y))
for n,f,x,y,k,v in pl:S.paste(Image.open(f).convert('RGB').resize((k,v),Image.LANCZOS),(x,y));ImageDraw.Draw(S).text((x+8,y+6),n,fill=(255,255,120))
S.save(out,quality=88)
