# Step two for the horde: gaits, falls, one atlas and the packed bones. First people.py makes the .npz files, then
# python3 tools/bake_horde.py npzdir outdir [sheet.jpg]   (numpy, scipy, Pillow; writes art/horde.webp and art-horde.js)
import sys,os,math
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as GF
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from rig import *
npz,out=sys.argv[1:3];look=sys.argv[3] if len(sys.argv)>3 else None
WALK,ATK,FALL,DEAD=14,8,9,4;AW,AH,CW,CH=2048,2048,512,340   # left half: the twelve common bodies; right half: four special ones, then the two bosses at twice the size
SRC={n:Src(f'{npz}/{n}.npz') for n in('z0','z1','z5','z6','z7','z8','z9','z10','z11','n1','n2','n3','n4','n5','n6')}
def cut(n,lo,hi):c=cycle(SRC[n],lo,hi);return n,c[1],c[2]
G=dict(casual=('z0',41,33),sprint=('z1',0,13.6),unsteady=cut('z5',22,27),injured=cut('z6',33,38),monster=cut('z7',30,36),orc=cut('z8',62,70),crawl=cut('z11',18,42),march=cut('n4',28,36));print(G)
# Arms and trunk laid over a gait: s and c swing once a loop.
def reach_out(q,s,c):q.spine(16,7*s,9*c);q.arms((.28,1,.10+.16*s),(.10,1,-.28-.18*s));q.head(Y(18+6*s)@X(-16+5*c))
def limp_arm(q,s,c):q.spine(17,-14+8*s,8*c);q.arms((.2,1,.02+.08*c),(.45,.5,-1),.9);q.head(Y(-24)@X(8))
def sprint(q,s,c):q.spine(17,0,9*s);q.arms((.35,1,-.05+.45*s),(.35,1,-.05-.45*s),.7);q.head(X(-32))
def sprint2(q,s,c):q.spine(20,7*s,6*c);q.arms((.5,.95,.2+.25*c),(.55,.45,-.8-.4*c),.8);q.head(Y(11)@X(-36))
def heavy(q,s,c):q.spine(21,9*s,11*c);q.arms((.75,.8,-.75+.2*s),(.75,.8,-.75-.2*s),.8,.5);q.head(X(-10))
def stagger(q,s,c):q.spine(14,13*c,12*s);q.arms((.9,.5,-.8+.25*c),(.8,.3,-.9-.2*c),.7,.35);q.head(Y(-10*c)@X(4))
def waddle(q,s,c):q.spine(-4,11*s,7*c);q.arms((.95,.45,-.75+.1*s),(.95,.45,-.75-.1*s),.8);q.head(Y(10*s))
def droop(q,s,c):q.spine(23,9*s,6*c);q.arms((.3,.55,-1+.06*c),(.3,.7,-1-.06*c),.75,.1);q.head(X(18)@Y(12))
def grab(q,s,c):q.spine(15,-9*s,10*c);q.arms((.35,1,.1+.12*c),(.3,1,.18-.12*s),.9,.15);q.head(X(-12)@Y(-9*s))
def tilt(q,s,c):q.spine(11,15+5*s,-8*c);q.head(Y(26)@X(6*c))
def plain(q,s,c):q.spine(9,7*s,7*c);q.head(X(-14)@Y(8*s))
# file, height, gait A and B (clip, overlay, leg swing), eyes in the front picture, colouring
T=[('z0',1.75,('monster',reach_out,1.15),('unsteady',droop,1.15),((119,34),(136,34)),'cloth'),
   ('z4',1.75,('injured',limp_arm,1.2),('crawl',None,1),((120,50.5),(137,51)),'cloth'),
   ('z1',1.72,('sprint',sprint,1),('sprint',sprint2,1),((120,51),(136,51)),'own'),
   ('z2',3.70,('casual',heavy,1.1),('orc',stagger,1.1),((121,35),(135,35)),'brute'),
   ('z3',2.00,('casual',waddle,1.05),('unsteady',waddle,1.1),((118,42),(133,42)),'bloat'),
   ('z5',1.78,('unsteady',tilt,1.2),('monster',droop,1.15),((119,44),(136,44)),'work'),
   ('z6',1.80,('injured',plain,1.2),('sprint',sprint2,1),((120,43),(136,43)),'soldier'),
   ('z7',1.68,('monster',None,1.15),('sprint',sprint,1),((119,46),(138,46)),'woman'),
   ('z8',1.86,('orc',plain,1.1),('unsteady',grab,1.15),((117,57),(134,57)),'fire'),
   ('z9',1.84,('unsteady',grab,1.15),('orc',droop,1.1),((117,50),(134,50)),'farmer'),
   ('z10',1.79,('casual',limp_arm,1.25),('crawl',None,1),((120,49),(137,49)),'doctor'),
   ('z11',1.74,('monster',tilt,1.2),('sprint',sprint,1),((118,38.5),(137,38)),'jogger')]
# What the special ones do besides walking. u runs from 0 to 1 over the second gait's rows; horde.js decides when.
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(max((x-a)/(b-a),0),1))
def hunch(q,s,c):q.spine(27,4*s,5*c);q.arms((.42,.75,-.75+.12*s),(.42,.75,-.75-.12*s),.85,.55);q.head(X(-36)@Y(8*s))
def lope(q,s,c):q.spine(34,5*s);q.arms((.35,.95,-.75+.5*s),(.35,.95,-.75-.5*s),.9,.1);q.head(X(-34))
def wail(q,s,c):q.spine(7,-5+3*s);q.arms((.35,.35,-1+.1*c),(.35,.35,-1-.1*c),.8,.15);q.head(X(14)@Y(13+5*c))
def shield(q,s,c):q.spine(9,1.5*s);q.arms((.45,.62,-.62+.05*s),(.45,.62,-.62-.05*s),.9,.95);q.head(X(4))
def spit(q,u):                                         # rears back, holds, then throws the head forward
    b=sm(0,.34,u)-sm(.46,.58,u);f=sm(.46,.60,u)-sm(.76,1,u);q.spine(18-46*b+30*f);q.arms((.55+.3*b,.35-1.1*b+.2*f,-.8+.25*b),(.55+.3*b,.35-1.1*b+.2*f,-.8+.25*b),.95,.35-.2*b);q.head(X(-12-30*b-6*f));q.hips[1]+=.10*b-.12*f
def haul(q,u):                                         # up a wall: one hand reaches while the other pulls, knees drawn up in turn
    a=u*2*math.pi;s,c=math.sin(a),math.cos(a);q.spine(-4,9*s);h=lambda g,m,k:(q.aim(g+'Arm',g+'ForeArm',(m*(.42-.16*k),-.30-.10*abs(k),.70+.75*k)),q.aim(g+'ForeArm',g+'Hand',(m*.02,-.24,.9+.25*k)),q.hand(g,(0,-.45,.8)),q.aim(g+'UpLeg',g+'Leg',(m*.62,-.52,-.62+.62*-k)),q.aim(g+'Leg',g+'Foot',(-m*.10,.30,-.95)),q.aim(g+'Foot',g+'ToeBase',(m*.25,-.55,-.5)))
    h('Left',1,s);h('Right',-1,-s);q.head(X(-30)@Z(8*c));q.hips[2]+=.05*abs(c)
def scream(q,u):                                       # first third: draws breath; then head back, arms flung out, shaking
    k=sm(.10,.36,u);d=sm(0,.12,u)*(1-k);t=math.sin(u*40)*k;q.spine(5+22*d-30*k,2.5*t);q.arms((.95*k+.3,.35*d+.1-.45*k,-1+.85*k+.10*t),(.95*k+.3,.35*d+.1-.45*k,-1+.85*k-.10*t),.95,.1+.35*k);q.head(X(14*d-42*k)@Y(5*t))
def brace(q,u):s=math.sin(u*2*math.pi);q.spine(16,2*s);q.arms((.40,.85,-.10+.05*s),(.40,.85,-.10-.05*s),.95,.6);q.head(X(6))
ACT=dict(spit=spit,haul=haul,scream=scream,brace=brace)
T+=[('n1',1.80,('unsteady',hunch,1.2),'spit',((112,71.5),(133,71.5)),'hazmat'),
    ('n2',1.74,('sprint',lope,1.05),'haul',((121,63.5),(135,63.5)),'climber'),
    ('n3',1.82,('injured',wail,1.2),'scream',((123,56.5),(133.5,56)),'coat'),
    ('n4',1.98,('march',shield,1.1),'brace',(),'armour')]
def dead(j,h):                                         # broken poses for bodies thrown by a blast
    q=Pose(h)
    # upper arm, forearm, thigh, shin for left and right; then spine lean/side/twist, head, roll on the ground
    Q=[[(.9,.2,-.3),(.5,-.2,.9),(-.4,-.1,-.9),(.6,-.6,-.2),(.3,-.6,-.75),(.25,.6,-.9),(-.35,0,-1),(-.25,.1,-1),(0,6,10),Y(28)@Z(30),0],
       [(.3,-.5,-.8),(-1,-.3,.1),(-.7,.05,.7),(.2,-.1,1),(.75,-.35,-.6),(-.15,.15,-1),(-.12,0,-1),(-.2,.05,-1),(0,-8,-10),Z(55)@X(35),0],
       [(.1,-1,-.3),(-.2,-.6,.7),(-.3,-.7,-.7),(.2,-1,.3),(.1,-1,-.35),(0,.8,-.75),(-.1,-.65,-.8),(0,.95,-.4),(38,0,8),X(-22),82],
       [(.6,-.3,-.7),(.9,-.3,.25),(-.9,.2,.3),(-.35,-.2,-1),(.7,-.5,-.6),(-.1,.45,-.9),(.4,-.7,-.7),(.25,.55,-.8),(6,-22,40),Y(-30)@Z(-35),12]][j]
    q.spine(*Q[8]);q.limb('LeftArm','LeftForeArm','LeftHand',Q[0],Q[1]);q.limb('RightArm','RightForeArm','RightHand',Q[2],Q[3]);q.limb('LeftUpLeg','LeftLeg','LeftFoot',Q[4],Q[5]);q.limb('RightUpLeg','RightLeg','RightFoot',Q[6],Q[7]);q.head(Q[9]);q.rot('Hips',Z(Q[10]));return q
rng=np.random.default_rng(7)
# What Cycles saw on the full model: folds and hollows dark, whatever looks up lighter, edges worn. Mean 1 over the body, so the colours keep their level.
def relief(d,sd,k=1.):
    if 'occ' not in d:return np.ones(d['cells'].shape[1:3]),np.zeros(d['cells'].shape[1:3])
    o=d['occ'][sd].astype(np.float32)/255;n=d['nrm'][sd].astype(np.float32)/127.5-1;m=d['cells'][sd][...,3]>0;wide,cav,inn=o[...,0],o[...,1],o[...,2];up_=n[...,2]*.5+.5;edge=np.clip((1-inn)*1.5-.15,0,1)*np.clip(cav*2-1,0,1)
    fine=GF(up_,1.)-GF(up_,7.);q=(.16+.84*wide**1.25)*(.25+.75*np.clip(cav*1.5-.45,0,1))*(.62+.60*up_)*(1+.7*fine);q=q/np.maximum(q[m].mean(),1e-3);return 1+(np.clip(q,.10,1.9)-1)*k,edge
# An open wound: soaked cloth, a dark torn rim, wet flesh, and over the chest the ribs.
def wound(rgb,xx,yy,p,r,ribs,f,fine,turn=0.,long=1.):
    u,v=xx-p[0],yy-p[1];c_,s_=math.cos(turn),math.sin(turn);q=np.hypot((u*c_+v*s_)/long,(v*c_-u*s_)*1.1)/r+(f-.5)*2.6;soak=np.clip((1.9-q-.30*(v>0))*1.2,0,1);rim=np.clip(1-abs(q-1.02)*4,0,1);core=np.clip((1-q)*6,0,1)
    rgb+=(np.array((.095,.018,.016))*(.6+.7*fine[...,None])-rgb)*(soak*.78)[...,None];rgb+=(np.array((.33,.062,.046))*(.30+1.3*fine[...,None])-rgb)*core[...,None]
    if ribs:b=np.clip(np.sin((v+.22*abs(u))*2*math.pi/(r*.42))*2.6-1.1,0,1)*np.clip((.80-q)*6,0,1);rgb+=(np.array((.58,.50,.37))*(.65+.5*fine[...,None])-rgb)*(b*.9)[...,None]
    rgb*=(1-.75*rim)[...,None];return np.clip(np.maximum(core,soak*.6),0,1)
def noise(h,w,f,r):                                    # smooth random field, 0..1
    g=r.random((int(f*h/w)+2,f+2));yy,xx=np.linspace(0,g.shape[0]-1.01,h),np.linspace(0,f+.99,w);y0,x0=yy.astype(int),xx.astype(int);fy,fx=(yy-y0)[:,None],(xx-x0)[None];fy=fy*fy*(3-2*fy);fx=fx*fx*(3-2*fx);return (g[y0][:,x0]*(1-fx)+g[y0][:,x0+1]*fx)*(1-fy)+(g[y0+1][:,x0]*(1-fx)+g[y0+1][:,x0+1]*fx)*fy
LUM=np.array((.3,.59,.11));atlas=np.zeros((AH,AW,4),np.float32);atlas[...,3]=1
def grade(i,d,kind,eyes):
    c=d['cells'].astype(np.float32)/255;H,W=c.shape[1:3];xr,vr=float(d['xr']),d['vr'];r=np.random.default_rng(100+i);R=[];ti=math.radians(20)
    for sd in(0,1):
        m=c[sd];rgb=m[...,:3].copy();U=np.array((0,math.sin(ti),math.cos(ti))) if sd==0 else np.array((0,-math.sin(ti),math.cos(ti)));at=lambda p:((p[0]+xr)/(2*xr)*W,(p@U-vr[0])/(vr[1]-vr[0])*H)
        yy,xx=np.mgrid[0:H,0:W]+.5;hd=at(d['heads'][5]);hl,hr=at(d['heads'][IX['LeftHand']]),at(d['heads'][IX['RightHand']]);far=lambda p,s:np.clip(1.6-np.hypot(xx-p[0],yy-p[1])/s,0,1)
        l=rgb@LUM;sat=(rgb.max(2)-rgb.min(2))/np.maximum(rgb.max(2),1e-3)
        bl=np.stack([GF(rgb[...,q],2.2) for q in range(3)],2);wide=np.stack([GF(rgb[...,q],9) for q in range(3)],2);inn=(m[...,3:]>0);rgb=np.clip(rgb+((rgb-bl)*.9+(bl-wide)*.25)*inn,0,1);l=rgb@LUM
        # Skin turns grey-green: hands, forearms and face, where the colour is fleshy.
        flesh=np.clip((rgb[...,0]-rgb[...,2])*9+.2,0,1)*np.clip((.62-sat)*8,0,1);hands=np.maximum(far(hl,26),far(hr,26));face=far((hd[0],hd[1]+12),21)*(sd==0)
        k=np.zeros((H,W));tone=np.array((.88,.92,.80))
        if kind=='farmer':k=np.maximum(hands,face)*flesh
        elif kind=='woman':k=np.clip((rgb[...,1]-np.maximum(rgb[...,0],rgb[...,2]))*14,0,1);tone=np.array((.88,.92,.80))
        elif kind in('doctor','jogger','work','soldier','fire'):k=np.maximum(hands,face)*np.clip((.45-sat)*8,0,1)*.8
        elif kind=='brute':k=np.clip((.20-sat)*9,0,1)*np.clip((l-.30)*8,0,1);tone=np.array((.92,.95,.88))
        elif kind=='bloat':k=np.maximum(hands,face)*.6;tone=np.array((.90,.93,.78))
        rgb+=(np.minimum(l,.52)[...,None]*tone*(.58 if kind!='brute' else .52)-rgb)*k[...,None]
        # Worn, washed-out cloth: strong hues lose the most.
        l=(rgb@LUM)[...,None];sat=(rgb.max(2)-rgb.min(2))/np.maximum(rgb.max(2),1e-3);own=kind in('work','soldier','woman','fire','farmer','doctor','jogger')
        rgb+=(l-rgb)*np.clip(.26+(.60 if own else .66)*sat,0,.70)[...,None]
        if kind in('cloth','bloat'):rgb*=.85;l=(rgb@LUM)[...,None];rgb+=(l-rgb)*(.75 if kind=='cloth' else .6)
        if own:rgb=np.minimum(rgb,.56)*dict(doctor=.60,jogger=.74,work=.84,fire=.74,farmer=.8).get(kind,.88);rgb+=((rgb@LUM)[...,None]-rgb)*(.3 if kind=='jogger' else 0)
        if kind=='work':rgb*=(1-.5*(yy>hd[1]+13)*np.clip((sat-.3)*6,0,1))[...,None]*.92;rgb+=((rgb@LUM)[...,None]-rgb)*.15
        if kind=='brute':l=(rgb@LUM)[...,None];rgb=(rgb+(l-rgb)*.35*np.clip((sat-.35)*5,0,1)[...,None])*(1-.28*np.clip((sat-.35)*5,0,1))[...,None]
        # Dirt climbs from the boots and sits in blotches; blood runs from the mouth, over the chest and on the hands.
        n1=noise(H,W,7,r);n2=noise(H,W,22,r);n3=noise(H,W,60,r);n4=noise(H,W,128,r);hgt=yy/H;dirt=np.clip((n1*.30+n2*.22+n3*.28+n4*.20-.44)*3.6+.12+np.clip(.40-hgt,0,1)*1.6*(.5+n3),0,.88);rgb+=(rgb*np.array((.62,.52,.40))+np.array((.030,.022,.014))-rgb)*(dirt*(.9 if kind!='brute' else .6))[...,None]
        ex=np.mean([e[0] for e in eyes]);ey=H-np.mean([e[1] for e in eyes]);mouth=(ex,ey-13);f=n2*.35+n3*.40+n4*.25
        drip=np.exp(-((xx-mouth[0])/(5+(mouth[1]-yy).clip(0,90)*.16))**2)*(yy<mouth[1]+3)*np.exp(-np.clip(mouth[1]-yy,0,None)/(16+30*r.random()))*(sd==0)
        spots=np.clip((n1*.35+n2*.30+n3*.22+n4*.13-(.565+.05*r.random()))*12,0,1)*(hgt>.18);b=np.clip(np.clip(drip*1.9-f*.9,0,1)*1.6+spots*(.85 if sd==0 else .5)+np.maximum(far(hl,15),far(hr,15))*np.clip((f-.42)*7,0,1)*.9,0,1)
        if kind=='brute':b=np.maximum(b*.6,sum(np.exp(-(((xx-hd[0]-a)*c1+(yy-hd[1]+q)*s1)/1.1)**2-(((yy-hd[1]+q)*c1-(xx-hd[0]-a)*s1)/w)**2) for a,q,c1,s1,w in((-52,28,.8,.6,13),(47,22,.7,-.7,15),(12,-3,.9,.4,8),(60,40,.9,.3,11),(-66,45,.6,.8,10)))*.8)
        rgb+=(np.array((.125,.026,.022))*(.55+.8*n3)[...,None]-rgb)*(b*.92)[...,None]
        t1=noise(H,W,16,r);t2=noise(H,W,90,r);cloth=1-np.maximum(np.maximum(far(hl,15),far(hr,15)),far((hd[0],hd[1]+10),17));tear=np.clip((t1*.72+t2*.28-.685)*14,0,1)*cloth*(hgt>.10);edge=np.clip((t1*.72+t2*.28-.64)*14,0,1)*cloth*(hgt>.10);rgb*=(1-.3*edge)[...,None];rgb+=(rgb*np.array((.30,.24,.21))+np.array((.020,.012,.010))*(.6+t2[...,None])-rgb)*(tear*.85)[...,None]
        J=lambda i,k=0,t=0.:at(d['heads'][i]*(1-t)+d['heads'][k]*t);f2=n2*.5+n3*.5;z=W/256;places=[(J(3,2,.3),19,1),(J(IX['LeftArm']),11,0),(J(IX['RightUpLeg'],IX['RightLeg'],.45),12,0),(J(1),16,0),(J(IX['RightArm'],IX['RightForeArm'],.4),9,0),(J(IX['LeftLeg']),9,0)]
        for j in r.choice(6,2,replace=False,p=(.30,.16,.14,.16,.12,.12)) if kind!='brute' else (1,4,2):p,rad,ribs=places[j];p=(p[0]+r.uniform(-9,9),p[1]+r.uniform(-7,7));b=np.maximum(b,wound(rgb,xx,yy,p,rad*r.uniform(.75,1.25),ribs and sd==0,f2,n4*.5+n3*.5,r.uniform(-1.2,1.2)*(not ribs),1. if ribs else r.uniform(1.,2.1))*(m[...,3]>0))
        if kind=='brute':rgb+=(np.stack([GF(rgb[...,q],8) for q in range(3)],2)-rgb)*.45      # his wrappings striped him like a tiger
        sh,edge=relief(d,sd);rgb=rgb*sh[...,None]+edge[...,None]*np.array((.16,.15,.13))*(1-.7*b[...,None])
        rgb*=(1-.34*np.maximum(face,hands*.6)*np.clip(1-b,0,1))[...,None]
        if sd==0:                                      # sunken eyes and an open mouth
            for x,y in eyes:rgb*=(1-.88*np.exp(-((xx-x-.5)**2+((yy-(H-y)-.5)*1.15)**2)/34))[...,None]
            g=np.exp(-((xx-ex)/5.5)**4-((yy-mouth[1]+1)/4.2)**4);rgb+=(np.array((.045,.008,.008))-rgb)*(g*.92)[...,None]
        a=1-.55*np.clip(b*1.3,0,1)*np.clip(n2*2,0,1)       # alpha: 1 dry, down to .45 wet, below .2 an eye
        if sd==0:
            for x,y in eyes:e=np.hypot(xx-x-.5,yy-(H-y))<1.75;rgb[e]=(.74,.76,.62);a[e]=.08
        R.append(np.concatenate([np.clip(rgb,0,1),a[...,None]],2))
    return np.concatenate(R,1)
# The special ones keep their colours: they have to be told apart at a glance from high up. z is the size of the picture against the common ones; alpha below .2 glows.
def grade2(i,d,kind,eyes):
    c=d['cells'].astype(np.float32)/255;H,W=c.shape[1:3];z=H/340;xr,vr=float(d['xr']),d['vr'];r=np.random.default_rng(300+i);R=[];ti=math.radians(20);grey=lambda q:(q@LUM)[...,None]
    for sd in(0,1):
        m=c[sd];rgb=m[...,:3].copy();U=np.array((0,math.sin(ti),math.cos(ti))) if sd==0 else np.array((0,-math.sin(ti),math.cos(ti)));at=lambda p:((p[0]+xr)/(2*xr)*W,(p@U-vr[0])/(vr[1]-vr[0])*H);yy,xx=np.mgrid[0:H,0:W]+.5;hd=at(d['heads'][5]);nk=at(d['heads'][4]);hl,hr=at(d['heads'][IX['LeftHand']]),at(d['heads'][IX['RightHand']]);far=lambda p,s:np.clip(1.6-np.hypot(xx-p[0],yy-p[1])/(s*z),0,1)
        inn=m[...,3:]>0;bl=np.stack([GF(rgb[...,q],1.8*z) for q in range(3)],2);wide=np.stack([GF(rgb[...,q],8*z) for q in range(3)],2);rgb=np.clip(rgb+((rgb-bl)*.7+(bl-wide)*.45)*inn,0,1);l=rgb@LUM;mx,mn=rgb.max(2),rgb.min(2);sat=(mx-mn)/np.maximum(mx,1e-3);red=np.clip((rgb[...,0]-rgb[...,2])*6,0,1);hands=np.maximum(far(hl,24),far(hr,24));face=far((hd[0],hd[1]+10*z),20)*(sd==0);a=np.ones((H,W));hgt=yy/H
        n1,n2,n3,n4=[noise(H,W,f,r) for f in(6,20,56,128)];glow=np.zeros((H,W));gore=1.;dirt=.55
        if kind=='hazmat':y=np.clip((sat-.45)*6,0,1)[...,None];rgb+=(np.minimum(rgb*np.array((1.12,1.0,.45)),1)-rgb)*y;rgb+=(grey(rgb)*np.array((.70,.82,.56))-rgb)*(np.maximum(hands,face)*(1-y[...,0]))[...,None]*.85
        elif kind=='climber':sk=np.clip((rgb[...,2]-rgb[...,0])*12,0,1)*np.clip((l-.22)*8,0,1);sk=np.maximum(sk,np.maximum(hands,face)*(l>.28));rgb+=(grey(rgb)*np.array((.92,1.12,1.22))*1.12-rgb)*(sk*.8)[...,None];o=np.clip((sat-.45)*6,0,1)*red;rgb+=(np.clip(rgb*np.array((2.1,1.35,.55)),0,1)-rgb)*o[...,None]
        elif kind=='coat':w=np.clip((l-.45)*7,0,1)*np.clip((.45-sat)*8,0,1);rgb+=(np.clip(grey(rgb)*np.array((1.22,1.16,1.02)),0,.95)-rgb)*w[...,None]*.85;gore=.75
        elif kind=='armour':
            v=red*np.clip((sat-.45)*8,0,1)*(l>.12)*far((hd[0],hd[1]+4*z),32)*(sd==0);dome=far((hd[0],hd[1]+14*z),21);pl=np.clip((.30-sat)*8,0,1)*np.clip((l-.11)*9,0,1)*(hgt>.40);pl=np.maximum(pl*.75,dome*(1-v));rgb+=(np.clip(grey(rgb)*np.array((1.75,1.95,2.2))+np.array((.05,.065,.085)),0,.8)-rgb)*pl[...,None];st=np.exp(-((xx-hd[0])/(3.2*z))**4)*(yy>hd[1]+(9 if sd==0 else -30)*z)*dome;rgb+=(np.array((.86,.88,.90))-rgb)*(st*.9)[...,None];rgb+=(np.array((1.,.42,.10))-rgb)*v[...,None];a-=.30*pl;gore=.45;dirt=.45
        elif kind=='butcher':
            bl_=np.clip((rgb[...,2]-rgb[...,0])*9,0,1);rgb+=(grey(rgb)*np.array((.66,.58,.50))*.95-rgb)*(bl_*.84)[...,None]      # overalls gone the colour of old grease
            sk=red*np.clip((l-.30)*7,0,1)*np.clip((.62-sat)*8,0,1);rgb+=(grey(rgb)*np.array((.98,.93,.78))*.92-rgb)*(sk*.72)[...,None];met=np.clip((.16-sat)*12,0,1)*np.clip((l-.26)*8,0,1);rgb+=(rgb*np.array((.70,.71,.75))-rgb)*met[...,None];a-=.42*met;gore=.9;dirt=.55
        elif kind=='colossus':
            em=np.clip((rgb[...,0]-rgb[...,2]*1.9)*4,0,1)*(l>.10)*(np.hypot(xx-hl[0],yy-hl[1])>34*z)*(np.hypot(xx-hr[0],yy-hr[1])>34*z)*(hgt>.40);sk=np.clip((.12-sat)*14,0,1)*np.clip((l-.24)*8,0,1)*(1-em);line=np.clip((GF(l,5*z)-GF(l,.7)-.045)*16,0,1)*np.clip((n1*.6+n2*.4-.44)*9,0,1)*(hgt>.42)*(hgt<.80)*np.clip((GF(l,8*z)-.30)*8,0,1)*(np.hypot(xx-hd[0],yy-hd[1]-8*z)>34*z)
            rot=np.clip((n1*.5+n2*.3+n3*.2-.44)*6,0,1);rgb+=(np.minimum(grey(rgb),.66)*np.array((.60,.61,.56))*(1-.50*rot[...,None])-rgb)*(sk*.9)[...,None];rgb*=(1-.55*np.clip(GF(line,3*z)*3,0,1))[...,None];hot=np.clip(np.maximum(em,line*(1 if sd else .8)),0,1);rgb+=(np.array((1.,.30,.05))-rgb)*(line*(1-em))[...,None];rgb+=(np.clip(rgb*1.25,0,1)-rgb)*em[...,None];glow=np.maximum(glow,hot>.42);gore=.25;dirt=.5
        f=n2*.35+n3*.40+n4*.25;dk=np.clip((n1*.3+n2*.25+n3*.27+n4*.18-.46)*3.4+np.clip(.34-hgt,0,1)*1.7*(.5+n3),0,.85)*dirt*(1-glow);rgb+=(rgb*np.array((.55,.45,.34))+np.array((.02,.015,.01))-rgb)*dk[...,None]
        ex,ey=(np.mean([e[0] for e in eyes])*z,H-np.mean([e[1] for e in eyes])*z) if eyes else (hd[0],hd[1]);my=ey-(13 if kind!='colossus' else 11)*z;acid=kind=='hazmat'
        drip=np.exp(-((xx-ex)/(((6 if z<2 else 3.2)+(my-yy).clip(0,90*z)/z*.17)*z))**2)*(yy<my+3*z)*np.exp(-np.clip(my-yy,0,None)/(30*z))*(sd==0)*(kind!='armour');spots=(.55 if acid else 1)*np.clip((n1*.30+n2*.32+n3*.24+n4*.14-(.575-.03*gore))*13,0,1)*(hgt>.16);b=np.clip(np.clip(drip*1.9-f*.9,0,1)*1.5+spots*.75*min(gore,1.3)+np.maximum(far(hl,17),far(hr,17))*np.clip((f-.42+.08*gore)*7,0,1),0,1)*(1-glow)
        if kind=='butcher':ap=np.exp(-((xx-W/2)/(62*z))**4)*np.clip((.74-hgt)*8,0,1)*np.clip((hgt-.14)*5,0,1);b=np.maximum(b,np.clip((n1*.35+n2*.30+n3*.22+n4*.13-(.49 if sd==0 else .56))*8,0,1)*ap)
        col=np.array((.36,.50,.05)) if acid else np.array((.17,.022,.018));rgb+=(col*(.55+.9*n3)[...,None]-rgb)*(b*.9)[...,None];a-=.5*np.clip(b*1.2,0,1)*np.clip(n2*2,0,1);a=np.maximum(a,.42)
        if acid:g=(drip*1.5-f>.40)|((spots>.46)&(n3>.66));rgb[g]=(.62,.90,.10)
        sh,edge=relief(d,sd,1.05 if z>1 else .9);k=(1-glow)[...,None];rgb=rgb*(1+(sh[...,None]-1)*k)+edge[...,None]*np.array((.17,.165,.155))*(1-.7*b[...,None])*k
        a[glow>.5]=.08
        if sd==0:
            for x,y in eyes:e=((xx-x*z-.5)/1.35)**2+(yy-(H-y*z))**2<(1.8*z)**2;rgb[e]=(1.,.42,.10) if z>1 else (.8,.82,.68);a[e]=.06
        R.append(np.concatenate([np.clip(rgb,0,1),a[...,None]],2))
    return np.concatenate(R,1)
bodies=[];rate=[];rows=[];lab=[]
for i,(n,HT,ga,gb,eyes,kind) in enumerate(T):
    d=np.load(f'{npz}/{n}.npz');h=d['heads'].astype(float);ht=float(d['ht']);sc=HT/ht;ox,oy=(i%2)*CW+(i>11)*1024,(i//2-(i>11)*6)*CH;atlas[oy:oy+CH,ox:ox+CW]=(grade if i<12 else grade2)(i,d,kind,eyes);Ms=[]
    for l in(0,1):
        p,nn,W=d[f'p{l}'].astype(float),d[f'n{l}'].astype(float),d[f'w{l}'].astype(float);p=p.copy();hd=W[:,5];ha=W[:,9]+W[:,17];lim=W[:,7:10].sum(1)+W[:,15:18].sum(1);legs=W[:,10:14].sum(1)+W[:,18:22].sum(1)
        # Slightly large heads and hands read better from far away.
        p+=(p-h[5])*((.10 if i!=3 else 0)*hd)[:,None]
        for g in('Left','Right'):p+=(p-h[IX[g+'Hand']])*(.25*W[:,IX[g+'Hand']])[:,None]
        if i==4:e=np.exp(-((d[f'p{l}'][:,2]/ht-.56)/.13)**2)*(1-lim).clip(0,1);p[:,:2]+=nn[:,:2]*(.075*e)[:,None];p[:,1]-=.05*e*np.maximum(0,-nn[:,1])
        if i==12:e=np.exp(-(((d[f'p{l}']-h[4]-np.array((0,-.055*ht,.005*ht)))/ht/.055)**2).sum(1));p+=nn*(.045*ht*e)[:,None]   # the spitter's throat
        if l:p+=nn*(ht*(.004+.010*np.clip(lim+legs,0,1)))[:,None]
        uv=d[f'uv{l}'].astype(float);uv=np.stack([(ox+uv[:,0]*CW)/AW,(oy+uv[:,1]*CH)/AH],1);Ms.append(dict(p=p,n=nn,w=W,uv=uv,s=np.clip(hd+W[:,4]+ha,0,1),a=d[f'a{l}'].astype(float),t=d[f't{l}'].astype(int)))
    M=Ms[0];P=[];rt=[];sp=(2.3 if i==3 else 2.7 if i==4 else 6.4 if i==2 else 3.2)
    if i==13:sp=4.4
    for clip,lay,amp in([ga] if isinstance(gb,str) else [ga,gb]):
        s,f0,L=G[clip];L0=loop(SRC[s],h,WALK,f0,L,amp);st=stride(L0)*sc
        if lay:
            for k,q in enumerate(L0):a=k/WALK*2*math.pi;lay(q,math.sin(a),math.cos(a));q.hips[0]+=(.0 if 'sprint' in clip else .030)*ht*math.sin(a)   # the weight goes over the leg that stands
        low=[skin(q,M)[0][:,2].min() for q in L0];lo=np.percentile(low,40)
        for q,z in zip(L0,low):q.hips[2]-=max(lo-.0,min(z,lo)) if z>=lo else z
        v=6.4 if clip=='sprint' and i<12 else sp;cap={'sprint':2.3,'crawl':2.6}.get(clip,.95 if i==3 else 1.9);r=min(max(v/st,.5),cap);rt.append(round(r,2));P+=L0;print(n,clip,'stride %.2f m, %.2f loops a second (wanted %.2f)'%(st,r,v/st))
    if isinstance(gb,str):
        s,f0,L=G['unsteady'];st0=loop(SRC[s],h,WALK,f0,L,.55);w=max(st0,key=lambda q:abs(q.pos()[IX['LeftFoot'],1]-q.pos()[IX['RightFoot'],1]));rt.append(1.6)
        for k in range(WALK):u=k/(WALK if gb in('haul','brace') else WALK-1);q=Pose(h,w.R,w.hips);ACT[gb](q,u);P.append(q if gb=='haul' else ground(q,M))
    # Clawing at a wall: feet planted in the widest step of gait A. Then the same reaching over the top.
    w=max(P[:WALK],key=lambda q:abs(q.pos()[IX['LeftFoot'],1]-q.pos()[IX['RightFoot'],1]));s,f0,L=G[ga[0] if i!=2 else 'casual'];base=loop(SRC[s],h,WALK,f0,L,.8)
    w=max(range(WALK),key=lambda k:abs(base[k].pos()[IX['LeftFoot'],1]-base[k].pos()[IX['RightFoot'],1])*(-1 if i==2 else 1));wd=1.25 if i==3 else 1
    for high in(0,1):
        for k in range(ATK):
            a=k/ATK*2*math.pi;s,c=math.sin(a),math.cos(a);q=Pose(h,base[w].R,base[w].hips)
            if not high:q.spine((24 if i!=4 else 10)+7*abs(s),6*c,24*s);q.arms((.34*wd,1,.45+1.15*s),(.34*wd,1,.45-1.15*s),1,.45);q.head(X(-32+12*abs(s))@Y(14*s))
            else:q.spine(15,9*s,15*c);q.arms((.34*wd,.75+.45*c,1.0+.45*s),(.34*wd,.75-.45*c,.95-.50*s),1,.30);q.head(X(-42+6*c)@Y(-14*s))
            q.hips[1]-=.05*ht*max(s,-s);P.append(ground(q,M))
    # Falling: shot backwards, then shot forwards. Every body ends with its limbs a little different.
    r=np.random.default_rng(40+i);A=r.uniform(-1,1,(2,6))
    for j,(s,f0,f1) in enumerate((("z9",37,80),('z10',1,52))):
        for k in range(FALL):
            u=k/(FALL-1);q=fit(SRC[s],f0+(f1-f0)*u,h);u=u*u*(3-2*u);o=fit(SRC[s],f0,h).hips[:2];q.hips[:2]=(q.hips[:2]-o)*.8
            for b,m,x in(('LeftArm',38,0),('RightArm',38,1),('LeftForeArm',30,2),('RightForeArm',30,3),('LeftUpLeg',11,4),('RightUpLeg',11,5)):q.rot(b,Z(m*A[j,x]*u))
            q.head(Z(24*A[j,0]*u));P.append(ground(q,M))
    # The third way down: the knees give, it sinks onto them and tips over sideways, curled up.
    side=1 if i%2 else -1
    for k in range(FALL):
        u=k/(FALL-1);q=fit(SRC['z9'],37,h);q.hips[:2]=h[0][:2];a,b=sm(0,.46,u),sm(.44,.92,u);q.spine(30*a+14*b,-8*side*a,16*A[0,1]*b);q.head(X(22*a)@Y(14*A[0,0]*a))
        for g,m,x in(('Left',1,2),('Right',-1,3)):
            t=A[1,x]*.25*b;q.aim(g+'UpLeg',g+'Leg',(m*.18,-.45-.55*b-t,-1+.45*b),a);q.aim(g+'Leg',g+'Foot',(m*.08,.95-.25*t,-.20-.35*b),a);q.aim(g+'Foot',g+'ToeBase',(0,.6,-.6),a)
            q.aim(g+'Arm',g+'ForeArm',(m*(.30+.25*b),-.20-.55*b*(1+t),-1+.45*b),a);q.aim(g+'ForeArm',g+'Hand',(m*.15,-.35-.45*b,-1+.5*b),a)
        q.rot('Hips',Y(side*80*b));q.hips[0]+=side*.30*ht*b*.5;P.append(ground(q,M))
    for j in range(DEAD):P.append(ground(dead(j,h),M) if False else dead(j,h))
    bodies.append(dict(h=h,s=sc,mesh=Ms,poses=P));rate.append(rt)
    if look:
        im=atlas[...,:3];U=M['uv'];C=im[np.clip((U[:,1]*AH).astype(int),0,AH-1),np.clip((U[:,0]*AW).astype(int),0,AW-1)]*255
        pick=[0,3,7,10,14,17,21,24,28,30,34,36,38,40,42,44,46,47,49,51,53,55,56,58];rows.append([(*skin(P[k],M),M['t'],C,.62/ht*1.75/1.0) for k in pick]);lab.append(n)
# The two bosses: no table of points, only bones. horde.js bends them on the GPU and blends from one move to the next.
BW,BS,BR,BC,BF,BH=24,40,24,16,24,32;big=[];strd=[];TT=[('n5',5.0,'butcher',((118.5,64.8),(133.5,64.8))),('n6',8.5,'colossus',((120.2,52.3),(137,52.3)))]
def bulk(q,s,c):q.spine(5,8*s,9*c);q.arms((.80,.42,-.72+.18*c),(.80,.42,-.72-.18*c),.85,.55);q.head(X(-20)@Y(-6*s))
def titan(q,s,c):q.spine(6,7*s,12*c);q.arms((.62,.50,-.95+.40*c),(.62,.50,-.95-.40*c),.85,.25);q.head(X(-24)@Y(-5*s))
def rush(q,s,c):q.spine(2,6*s,10*c);q.arms((.85,.6,-.35+.45*c),(.85,.6,-.35-.45*c),.9,.5);q.head(X(-34))
def roar(q,u,big):k=sm(.05,.30,u)-sm(.80,1,u);d=sm(0,.12,u)*(1-sm(.12,.30,u));t=math.sin(u*50)*k;q.spine(10+20*d-26*k,1.5*t);q.arms((.9,.45+.3*d-.55*k,-.8+.55*k+.05*t),(.9,.45+.3*d-.55*k,-.8+.55*k-.05*t),.9,.5);q.head(X(-4+12*d-30*k)@Y(3*t))
def settle(q,k):                                       # flat on its back the limbs drop to the ground
    for g,m in(('Left',1),('Right',-1)):q.aim(g+'UpLeg',g+'Leg',(m*(.30 if m>0 else .16),-1,-.02),k);q.aim(g+'Leg',g+'Foot',(m*.12,-1,-.06),k);q.aim(g+'Arm',g+'ForeArm',(m*1,.35*m+.1,-.06),k);q.aim(g+'ForeArm',g+'Hand',(m*.75,-.55*m+.2,-.05),k)
    return q
def hurl(q,u):                                         # picks something heavy off the ground, lifts it over the head and throws it
    b=sm(0,.26,u)-sm(.36,.52,u);t=sm(.36,.56,u)-sm(.62,.71,u);f=sm(.62,.71,u)-sm(.82,1,u);z=1-b-t-f;q.spine(14+52*b-34*t+34*f,0,14*t-10*f);A=[.5*z+.22*b+.24*t+.30*f,.4*z+.75*b-.25*t+1.*f,-.85*z-1*b+1.1*t-.15*f];q.arms(A,A,.97,.35*z+.1);q.head(X(-10-26*b+4*t-18*f))
    for g in('Left','Right'):q.rot(g+'UpLeg',X(-48*b-10*f));q.rot(g+'Leg',X(80*b+18*f));q.rot(g+'Foot',X(-32*b-8*f))
for i,(n,HT,kind,eyes) in enumerate(TT):
    d=np.load(f'{npz}/{n}.npz');h=d['heads'].astype(float);ht=float(d['ht']);sc=HT/3/ht;ox,oy=1024,(2+i*2)*CH;atlas[oy:oy+2*CH,ox:ox+2*CW]=grade2(20+i,d,kind,eyes);uv=d['uv0'].astype(float);W=d['w0'].astype(float);p=d['p0'].astype(float).copy()
    for g in('Left','Right'):p+=(p-h[IX[g+'Hand']])*((.28 if i else .15)*W[:,IX[g+'Hand']])[:,None]
    if i:p+=d['n0'].astype(float)*(ht*(.020*(W[:,6:9].sum(1)+W[:,14:17].sum(1))+.012*W[:,1:4].sum(1)+.010*(W[:,10:12].sum(1)+W[:,18:20].sum(1)))).clip(0,.03)[:,None]   # more meat on the Colossus
    M=dict(p=p,n=d['n0'].astype(float),w=W,uv=np.stack([(ox+uv[:,0]*2*CW)/AW,(oy+uv[:,1]*2*CH)/AH],1),s=np.clip(W[:,5]+W[:,4],0,1),a=d['a0'].astype(float),t=d['t0'].astype(int));P=[]
    for clip,lay,amp,N in((('casual',bulk,1.0,BW),('sprint',rush,.85,BC)) if i==0 else (('march',titan,1.25,BW),('orc',titan,1.2,BC))):
        s,f0,L=G[clip];Q=loop(SRC[s],h,N,f0,L,amp);strd.append(round(stride(Q)*HT/ht,2))
        for k,q in enumerate(Q):a=k/N*2*math.pi;lay(q,math.sin(a),math.cos(a));ground(q,M)
        P+=Q
    S0=SRC[n];o=fit(S0,0,h).hips[:2]
    for k in range(BS):q=fit(S0,(len(S0.C)-1)*k/(BS-1),h);q.hips[:2]=(q.hips[:2]-o)*.8;P.append(ground(q,M))
    w=max(P[:BW],key=lambda q:-abs(q.pos()[IX['LeftFoot'],1]-q.pos()[IX['RightFoot'],1]))
    for k in range(BR):q=Pose(h,w.R,w.hips);roar(q,k/(BR-1),i);P.append(ground(q,M))
    for s,f0,f1 in(("z9",37,80),('z10',1,52)):
        for k in range(BF):q=fit(SRC[s],f0+(f1-f0)*k/(BF-1),h);o=fit(SRC[s],f0,h).hips[:2];q.hips[:2]=(q.hips[:2]-o)*.8;P.append(ground(settle(q,sm(.42,.85,k/(BF-1))) if s=='z9' else q,M))
    for k in range(BH):q=Pose(h,w.R,w.hips);hurl(q,k/(BH-1));P.append(ground(q,M))
    for z0 in(BW+BC+BS+BR,BW+BC+BS+BR+BF):print('falls: chest height by frame',[round(float(q.pos()[3,2]),2) for q in P[z0:z0+BF:2]])
    hz=[min(q.pos()[IX['LeftHand'],2],q.pos()[IX['RightHand'],2]) for q in P[BW+BC:BW+BC+BS]];print(n,'strides',strd[-2:],'slam: hands lowest at',int(np.argmin(hz)),'highest',int(np.argmax([max(q.pos()[IX['LeftHand'],2],q.pos()[IX['RightHand'],2]) for q in P[BW+BC:BW+BC+BS]])),'of',BS);big.append(dict(h=h,s=sc,mesh=[M],poses=P))
    if look:
        U=M['uv'];C=atlas[np.clip((U[:,1]*AH).astype(int),0,AH-1),np.clip((U[:,0]*AW).astype(int),0,AW-1),:3]*255;at0=[0,4,8,12,16,20,24,28,32,36,40,45,50,54,58,62,66,70,74,79,83,87,90,96,100,103,106,110,115,127,130,134,139,151,155,160,164,168,171,174,176,180];rows+=[[(*skin(P[k],M),M['t'],C,1.05/ht) for k in at0[j::2]] for j in(0,1)];lab+=[n,'']
# Meat for gibs in the spare strip above the last cells.
y0=6*CH;h0=AH-y0;g=np.clip((noise(h0,AW,80,rng)*.6+noise(h0,AW,240,rng)*.4-.3)*2.2,0,1)[...,None];atlas[y0:,:,:3]=np.array((.17,.035,.03))*(1-g)+np.array((.42,.13,.10))*g;atlas[y0:,:,3]=.6
os.makedirs(out+'/art',exist_ok=True);Image.fromarray((np.clip(atlas,0,1)*255+.5).astype(np.uint8),'RGBA').save(out+'/art/horde.webp',quality=82,method=6,alpha_quality=60,exact=True)
pack(bodies,out+'/art-horde.js','HORDE',dict(walk=WALK,atk=ATK,fall=FALL,dead=DEAD,rate=rate,tall=[t[1] for t in T]),'Written by tools/bake_horde.py: bones, weights and poses; horde.js works out the posed points when the game starts.')
print('webp',os.path.getsize(out+'/art/horde.webp'),'js',os.path.getsize(out+'/art-horde.js'))
pack(big,out+'/titans.tmp','TITANS',dict(walk=BW,run=BC,slam=BS,roar=BR,fall=BF,hurl=BH,stride=strd,tall=[t[1] for t in TT]),'The bosses: bones and weights only.');open(out+'/art-horde.js','a').write(open(out+'/titans.tmp').read());os.remove(out+'/titans.tmp')
if look:Image.fromarray((np.clip(atlas[...,:3],0,1)[::1]*255).astype(np.uint8)[::-1]).save(look.replace('.jpg','_atlas.jpg'),quality=88)
if look:sheet(rows[12:],look,cell=130,ortho=.72,labels=lab[12:])
