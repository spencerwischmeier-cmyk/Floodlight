# Pictures of the people in the new guns, the supply crate, collapse, blackout and dawn: python3 tools/base_look.py out.jpg [view ...]. PORT=n, runs tools/pics.py with its own views.
import os,sys
H=os.path.dirname(os.path.abspath(__file__));s=open(H+'/pics.py').read();i=s.index('s=subprocess.Popen(')
V2='''
SAFE="S[0]=9e9;"
FAKE="const PK=pack;"
def man(n,x,d=30,lv=2,kinds='[20,21,23,25]',R=17):return arms(n,x,d,lv,kinds,R)
AT1=lambda k,d:"{const[n,q]=pack(5);for(let i=0;i<n;i++)if(q[i*8+2]===%d){cam.x=q[i*8];cam.z=q[i*8+1]}}cam.d=%d;"%(k,d)
N1="cmd(4);for(let i=0;i<10;i++){X.fl_step(H,15);S=[...pack(7)[1]];events()};"
M=(760,560,1,1.5)
STAT="const B1=stats;let FS={};setInterval(()=>{for(const k in FS)S[k]=FS[k]},1);const F0=R.frame;R.frame=F=>{for(const k in FS)F.S[k]=FS[k];F0(F)};"
DROP=lambda t:man(3,STAT+"cmd(4);cam.x=128+Math.cos(a0)*40;cam.z=128+Math.sin(a0)*40;cam.d=52;const cx=128+Math.cos(a0)*52,cz=128+Math.sin(a0)*52;setTimeout(()=>R.event(53,cx,cz,7),300);setTimeout(()=>{FS[140]=cx;FS[141]=cz;FS[142]=40;R.event(54,cx,cz,0)},7300)",52)
V.update({**{f'C{k}_{lv}{side}':((520,420,1,1.9),row(3,lv,'[%d]'%k,17,"cam.yaw+=%s"%y,R=14),14) for k in(10,20,21,23,25) for lv in(0,2) for side,y in(('a',.7),('b',2.5))},**{f'M_{k}':(M,man(3,N1+AT1(k,26)+"cam.yaw+=%s;"%y),t) for k,y,t in((20,.6,11),(21,2.6,11),(23,2.4,11),(25,.6,11))},
'M_night':(L,man(4,N1,46),11),'M_up':(U,man(4,N1,56),11),
'K_air':(L,DROP(0),5.2),'K_air2':(L,DROP(0),3),'K_land':(L,DROP(0),9.5),'K_close':(M,DROP(0)+";cam.x=cx;cam.z=cz;cam.d=26",8.2),
'K_haul':(L,DROP(0)+";setTimeout(()=>{R.event(55,cx,cz,50);FS[140]=0;FS[9]=0},8500)",14.2),
'F_fall':(L,man(4,N1+"cam.d=40;setTimeout(()=>{const[n,d]=bd;for(let i=0;i<n;i++){const k=d[i*8+2];if(k>1&&k!==8)R.event(4,d[i*8],d[i*8+1],k)}bd[0]=0;const B0=R.buildings;R.buildings=(a,b,c)=>B0(a,0,c)},1500)",40),2.35),
'F_fall2':(L,man(4,N1+"cam.d=40;setTimeout(()=>{const[n,d]=bd;for(let i=0;i<n;i++){const k=d[i*8+2];if(k>1&&k!==8)R.event(4,d[i*8],d[i*8+1],k)}bd[0]=0;const B0=R.buildings;R.buildings=(a,b,c)=>B0(a,0,c)},1500)",40),2.75),
'F_post':(L,man(4,N1+"cam.x=128;cam.z=130;cam.d=36;setTimeout(()=>{const B0=R.buildings;R.buildings=(a,b,c)=>B0(a,0,c);R.event(4,128,128,0)},1500)",36),2.9),
**{f'G{k}_{i}':((520,400,1,1.5),man(4,N1+AT1(k,30)+"{const k=%d,d0=[cam.x,cam.z];setTimeout(()=>{const B0=R.buildings;R.buildings=(a,b,c)=>{const q=a.slice(0,b*8);let j=-1;for(let i=0;i<b;i++)if(q[i*8]===d0[0]&&q[i*8+1]===d0[1])j=i;if(j>=0){q[j*8]=q[j*8+1]=-500}B0(q,b,c)};R.event(4,d0[0],d0[1],k)},1500)}"%k),1.6+i*.17) for k in (20,1) for i in range(5)},
'T20_0a':((520,420,1,1.9),row(3,0,'[20]',24,'cam.yaw+=.7;cam.x+=2.5*Math.sin(cam.yaw)*-1;cam.z-=2.5*Math.cos(cam.yaw)',R=14),12),'T20_2b':((520,420,1,1.9),row(3,2,'[20]',24,'cam.yaw+=2.5;cam.x-=2.5*Math.sin(cam.yaw);cam.z-=2.5*Math.cos(cam.yaw)',R=14),12),**{f'H_{i}':((760,420,1,1.5),man(3,STAT+"const cx=128+Math.cos(a0)*52,cz=128+Math.sin(a0)*52;cam.x=128+Math.cos(a0)*%d;cam.z=128+Math.sin(a0)*%d;cam.d=34;R.event(53,cx,cz,1);setTimeout(()=>R.event(54,cx,cz,0),1100);setTimeout(()=>R.event(55,cx,cz,50),3000)"%(r,r),34),t) for i,(r,t) in enumerate(((44,7.5),(50,9.3),(42,16),(34,19)))},
'W_out':(L,man(4,"X.fl_place(H,0,16);play(0,(()=>{const d=[...pack(10)[1].slice(0,pack(10)[0])];d[63]=1;return d})());cam.x=128;cam.z=134;cam.d=44;"+N1+"const T0=setInterval(()=>{if(S[138]<1)X.fl_step(H,10);S=[...pack(7)[1]]},30);",44),9),
'K_up':(M,DROP(0)+";cam.x=cx+4;cam.z=cz;cam.d=48;cam.yaw+=.6",5.1),'K_plane':(L,DROP(0)+";cam.x=cx;cam.z=cz;cam.d=80",2.6),'K_haul1':(M,DROP(0)+";cam.x=cx;cam.z=cz;cam.d=30;setTimeout(()=>{R.event(55,cx,cz,50);FS[140]=0;FS[9]=0},8500)",13.2),'K_haul2':(M,DROP(0)+";cam.x=128+(cx-128)*.8;cam.z=128+(cz-128)*.8;cam.d=30;setTimeout(()=>{R.event(55,cx,cz,50);FS[140]=0;FS[9]=0},8500)",16.6),
'M_25':(M,man(3,N1+AT1(25,26)+"cam.yaw+=2.6;",26,2,'[25,20]'),11),'M_day':(L,man(3,"cam.x=128;cam.z=134;",44),8),
'W_torch':(M,man(4,STAT+N1+"cam.d=24;FS[137]=1;FS[138]=1;FS[139]=12",40),11),
'W_dark':(L,man(4,STAT+N1+"cam.x=128;cam.z=134;cam.d=40;FS[137]=1;FS[138]=1;FS[139]=12",40),11),
'W_light':(L,man(4,STAT+N1+"cam.x=128;cam.z=134;cam.d=40;",40),11),
'W_dawn':(L,man(4,STAT+N1+"cam.x=128;cam.z=134;cam.d=34;setTimeout(()=>{FS[9]=0},9000)",34),12.5)})
'''
sys.argv[0]=H+'/pics.py';exec(compile(s[:i].replace('__file__',repr(H+'/pics.py'))+V2+s[i:],'pics.py','exec'))
