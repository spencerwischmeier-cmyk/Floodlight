# Step two for the horde: gaits, falls, one atlas and the packed bones. First people.py makes the .npz files, then
# python3 tools/bake_horde.py npzdir outdir [sheet.jpg]   (numpy, scipy, Pillow; writes art/horde.webp and art-horde.js)
import sys,os,math
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as GF
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from rig import *
npz,out=sys.argv[1:3];look=sys.argv[3] if len(sys.argv)>3 else None
WALK,ATK,FALL,DEAD=14,8,9,4;AW,AH,CW,CH=1024,2048,512,340
SRC={n:Src(f'{npz}/{n}.npz') for n in('z0','z1','z5','z6','z7','z8','z9','z10','z11')}
def cut(n,lo,hi):c=cycle(SRC[n],lo,hi);return n,c[1],c[2]
G=dict(casual=('z0',41,33),sprint=('z1',0,13.6),unsteady=cut('z5',22,27),injured=cut('z6',33,38),monster=cut('z7',30,36),orc=cut('z8',62,70),crawl=cut('z11',18,42));print(G)
# Arms and trunk laid over a gait: s and c swing once a loop.
def reach_out(q,s,c):q.spine(14,3*s);q.arms((.25,1,-.12+.1*s),(.12,1,-.35-.1*s));q.head(Y(16)@X(-6+4*c))
def limp_arm(q,s,c):q.spine(13,-9+3*s);q.arms((.2,1,.02+.08*c),(.45,.5,-1),.9);q.head(Y(-24)@X(8))
def sprint(q,s,c):q.spine(6);q.arms((.3,1,-.25+.35*s),(.3,1,-.25-.35*s),.6);q.head(X(-14))
def sprint2(q,s,c):q.spine(4,4*s);q.arms((.55,.9,.15+.2*c),(.5,.8,-.5-.3*c),.75);q.head(Y(9)@X(-16))
def heavy(q,s,c):q.spine(17,4*s);q.arms((.75,.8,-.75+.2*s),(.75,.8,-.75-.2*s),.8,.5);q.head(X(-10))
def stagger(q,s,c):q.spine(10,7*c,6*s);q.arms((.9,.5,-.8+.25*c),(.8,.3,-.9-.2*c),.7,.35);q.head(Y(-10*c)@X(4))
def waddle(q,s,c):q.spine(-3,6*s);q.arms((.95,.45,-.75+.1*s),(.95,.45,-.75-.1*s),.8);q.head(Y(10*s))
def droop(q,s,c):q.spine(20,5*s);q.arms((.3,.55,-1+.06*c),(.3,.7,-1-.06*c),.75,.1);q.head(X(18)@Y(12))
def grab(q,s,c):q.spine(8,-4*s);q.arms((.35,1,.1+.12*c),(.3,1,.18-.12*s),.9,.15);q.head(X(-12)@Y(-9*s))
def tilt(q,s,c):q.spine(5,8);q.head(Y(26)@X(6*c))
def plain(q,s,c):q.head(X(-6)@Y(6*s))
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
def dead(j,h):                                         # broken poses for bodies thrown by a blast
    q=Pose(h)
    # upper arm, forearm, thigh, shin for left and right; then spine lean/side/twist, head, roll on the ground
    Q=[[(.9,.2,-.3),(.5,-.2,.9),(-.4,-.1,-.9),(.6,-.6,-.2),(.3,-.6,-.75),(.25,.6,-.9),(-.35,0,-1),(-.25,.1,-1),(0,6,10),Y(28)@Z(30),0],
       [(.3,-.5,-.8),(-1,-.3,.1),(-.7,.05,.7),(.2,-.1,1),(.75,-.35,-.6),(-.15,.15,-1),(-.12,0,-1),(-.2,.05,-1),(0,-8,-10),Z(55)@X(35),0],
       [(.1,-1,-.3),(-.2,-.6,.7),(-.3,-.7,-.7),(.2,-1,.3),(.1,-1,-.35),(0,.8,-.75),(-.1,-.65,-.8),(0,.95,-.4),(38,0,8),X(-22),82],
       [(.6,-.3,-.7),(.9,-.3,.25),(-.9,.2,.3),(-.35,-.2,-1),(.7,-.5,-.6),(-.1,.45,-.9),(.4,-.7,-.7),(.25,.55,-.8),(6,-22,40),Y(-30)@Z(-35),12]][j]
    q.spine(*Q[8]);q.limb('LeftArm','LeftForeArm','LeftHand',Q[0],Q[1]);q.limb('RightArm','RightForeArm','RightHand',Q[2],Q[3]);q.limb('LeftUpLeg','LeftLeg','LeftFoot',Q[4],Q[5]);q.limb('RightUpLeg','RightLeg','RightFoot',Q[6],Q[7]);q.head(Q[9]);q.rot('Hips',Z(Q[10]));return q
rng=np.random.default_rng(7)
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
        rgb+=(l-rgb)*np.clip(.22+(.45 if own else .62)*sat,0,.60 if own else .66)[...,None]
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
        a=1-.55*np.clip(b*1.3,0,1)*np.clip(n2*2,0,1)       # alpha: 1 dry, down to .45 wet, below .2 an eye
        if sd==0:
            for x,y in eyes:e=np.hypot(xx-x-.5,yy-(H-y))<1.75;rgb[e]=(.74,.76,.62);a[e]=.08
        R.append(np.concatenate([np.clip(rgb,0,1),a[...,None]],2))
    return np.concatenate(R,1)
bodies=[];rate=[];rows=[];lab=[]
for i,(n,HT,ga,gb,eyes,kind) in enumerate(T):
    d=np.load(f'{npz}/{n}.npz');h=d['heads'].astype(float);ht=float(d['ht']);sc=HT/ht;ox,oy=(i%2)*CW,(i//2)*CH;atlas[oy:oy+CH,ox:ox+CW]=grade(i,d,kind,eyes);Ms=[]
    for l in(0,1):
        p,nn,W=d[f'p{l}'].astype(float),d[f'n{l}'].astype(float),d[f'w{l}'].astype(float);p=p.copy();hd=W[:,5];ha=W[:,9]+W[:,17];lim=W[:,7:10].sum(1)+W[:,15:18].sum(1);legs=W[:,10:14].sum(1)+W[:,18:22].sum(1)
        # Slightly large heads and hands read better from far away.
        p+=(p-h[5])*((.10 if i!=3 else 0)*hd)[:,None]
        for g in('Left','Right'):p+=(p-h[IX[g+'Hand']])*(.25*W[:,IX[g+'Hand']])[:,None]
        if i==4:e=np.exp(-((d[f'p{l}'][:,2]/ht-.56)/.13)**2)*(1-lim).clip(0,1);p[:,:2]+=nn[:,:2]*(.075*e)[:,None];p[:,1]-=.05*e*np.maximum(0,-nn[:,1])
        if l:p+=nn*(ht*(.004+.010*np.clip(lim+legs,0,1)))[:,None]
        uv=d[f'uv{l}'].astype(float);uv=np.stack([(ox+uv[:,0]*CW)/AW,(oy+uv[:,1]*CH)/AH],1);Ms.append(dict(p=p,n=nn,w=W,uv=uv,s=np.clip(hd+W[:,4]+ha,0,1),a=d[f'a{l}'].astype(float),t=d[f't{l}'].astype(int)))
    M=Ms[0];P=[];rt=[];sp=(2.3 if i==3 else 2.7 if i==4 else 6.4 if i==2 else 3.2)
    for clip,lay,amp in(ga,gb):
        s,f0,L=G[clip];L0=loop(SRC[s],h,WALK,f0,L,amp);st=stride(L0)*sc
        if lay:
            for k,q in enumerate(L0):a=k/WALK*2*math.pi;lay(q,math.sin(a),math.cos(a))
        low=[skin(q,M)[0][:,2].min() for q in L0];lo=np.percentile(low,40)
        for q,z in zip(L0,low):q.hips[2]-=max(lo-.0,min(z,lo)) if z>=lo else z
        v=6.4 if clip=='sprint' else sp;cap={'sprint':2.3,'crawl':2.6}.get(clip,.95 if i==3 else 1.9);r=min(max(v/st,.5),cap);rt.append(round(r,2));P+=L0;print(n,clip,'stride %.2f m, %.2f loops a second (wanted %.2f)'%(st,r,v/st))
    # Clawing at a wall: feet planted in the widest step of gait A. Then the same reaching over the top.
    w=max(P[:WALK],key=lambda q:abs(q.pos()[IX['LeftFoot'],1]-q.pos()[IX['RightFoot'],1]));s,f0,L=G[ga[0] if i!=2 else 'casual'];base=loop(SRC[s],h,WALK,f0,L,.8)
    w=max(range(WALK),key=lambda k:abs(base[k].pos()[IX['LeftFoot'],1]-base[k].pos()[IX['RightFoot'],1])*(-1 if i==2 else 1));wd=1.25 if i==3 else 1
    for high in(0,1):
        for k in range(ATK):
            a=k/ATK*2*math.pi;s,c=math.sin(a),math.cos(a);q=Pose(h,base[w].R,base[w].hips)
            if not high:q.spine(20 if i!=4 else 8,3*c,12*s);q.arms((.25*wd,1,.35+.95*s),(.25*wd,1,.35-.95*s),1,.25);q.head(X(-12+6*abs(s))@Y(7*s))
            else:q.spine(9,5*s,7*c);q.arms((.28*wd,.55+.3*c,1.0+.25*s),(.28*wd,.55-.3*c,.9-.35*s),1,.1);q.head(X(-26)@Y(-9*s))
            q.hips[1]-=.03*s;P.append(ground(q,M))
    # Falling: shot backwards, then shot forwards. Every body ends with its limbs a little different.
    r=np.random.default_rng(40+i);A=r.uniform(-1,1,(2,6))
    for j,(s,f0,f1) in enumerate((("z9",37,80),('z10',1,52))):
        for k in range(FALL):
            u=k/(FALL-1);q=fit(SRC[s],f0+(f1-f0)*u,h);u=u*u*(3-2*u);o=fit(SRC[s],f0,h).hips[:2];q.hips[:2]=(q.hips[:2]-o)*.8
            for b,m,x in(('LeftArm',38,0),('RightArm',38,1),('LeftForeArm',30,2),('RightForeArm',30,3),('LeftUpLeg',11,4),('RightUpLeg',11,5)):q.rot(b,Z(m*A[j,x]*u))
            q.head(Z(24*A[j,0]*u));P.append(ground(q,M))
    for j in range(DEAD):P.append(ground(dead(j,h),M) if False else dead(j,h))
    bodies.append(dict(h=h,s=sc,mesh=Ms,poses=P));rate.append(rt)
    if look:
        im=atlas[...,:3];U=M['uv'];C=im[np.clip((U[:,1]*AH).astype(int),0,AH-1),np.clip((U[:,0]*AW).astype(int),0,AW-1)]*255
        pick=[0,3,7,10,14,17,21,24,28,30,34,36,38,40,42,44,46,47,49,51,53,55,56,58];rows.append([(*skin(P[k],M),M['t'],C,.62/ht*1.75/1.0) for k in pick]);lab.append(n)
if look:sheet(rows,look,cell=96,ortho=.72,labels=lab)
# Meat for gibs in the spare strip above the last cells.
y0=6*CH;h0=AH-y0;g=np.clip((noise(h0,AW,40,rng)*.6+noise(h0,AW,120,rng)*.4-.3)*2.2,0,1)[...,None];atlas[y0:,:,:3]=np.array((.17,.035,.03))*(1-g)+np.array((.42,.13,.10))*g;atlas[y0:,:,3]=.6
os.makedirs(out+'/art',exist_ok=True);Image.fromarray((np.clip(atlas,0,1)*255+.5).astype(np.uint8),'RGBA').save(out+'/art/horde.webp',quality=82,method=6,alpha_quality=60,exact=True)
pack(bodies,out+'/art-horde.js','HORDE',dict(walk=WALK,atk=ATK,fall=FALL,dead=DEAD,rate=rate,tall=[t[1] for t in T]),'Written by tools/bake_horde.py: bones, weights and poses; horde.js works out the posed points when the game starts.')
print('webp',os.path.getsize(out+'/art/horde.webp'),'js',os.path.getsize(out+'/art-horde.js'))
