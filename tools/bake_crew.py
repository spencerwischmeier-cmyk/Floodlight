# Step two for the survivors: clips, rifle, hammer and crate, clothing masks and the packed bones.
# python3 tools/bake_crew.py npzdir outdir [sheet.jpg]   (after people.py with 1500 260 1024 512 for the four; writes art/crew.webp and art-crew.js)
import sys,os,math
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as GF
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from rig import *
npz,out=sys.argv[1:3];look=sys.argv[3] if len(sys.argv)>3 else None;CW,CH=1024,512;AW,AH=1024,2048;FOLK=(('s1',1.78),('s2',1.70),('s3',1.80),('s4',1.72));ARMED=(0,3);gain=[]
SRC={n:Src(f'{npz}/{n}.npz') for n in('z0','z1','s1','s2')}
CLIPS=dict(idle=10,walk=14,run=10,shoot=6,man=6,work=10,carry=14,sit=8,cheer=12,seat=6,duck=6,torch=8)
atlas=np.zeros((AH,AW,4),np.float32);atlas[...,3]=1;LUM=np.array((.3,.59,.11));bodies=[];rows=[];speed={}
# Swatches in the empty corner of the first cell: gun metal, wood, steel, crate.
def swatch(k,c,rng=np.random.default_rng(3)):
    y,x=CH-48,4+k*44;n=rng.random((40,1 if k==3 else 40))*.35+.8;atlas[y:y+40,x:x+40,:3]=np.array(c)*n[...,None];atlas[y:y+40,x:x+40,3]=1
    if k==3:
        for q in(0,9,19,29,38):atlas[y+q:y+q+2,x:x+40,:3]*=.35
        atlas[y:y+40,x:x+3,:3]*=.5;atlas[y:y+40,x+37:x+40,:3]*=.5
    return((x+3)/AW,(y+3)/AH,34/AW,34/AH)
def swatch2(k,c,rng=np.random.default_rng(5)):        # cloth for packs and pouches, a row lower
    y,x=CH-94,4+k*44;n=rng.random((20,20)).repeat(2,0).repeat(2,1)*.3+.8;atlas[y:y+40,x:x+40,:3]=np.array(c)*n[...,None]*np.linspace(.62,1.1,40)[:,None,None];atlas[y:y+40,x:x+40,3]=1
    for q in(0,1,38,39):atlas[y+q,x:x+40,:3]*=.45;atlas[y:y+40,x+q,:3]*=.45
    return((x+1)/AW,(y+1)/AH,38/AW,38/AH)
def boxes(L,bone,nb):                                  # list of (centre, size, swatch): a hard-edged little model on one extra bone
    P=[];N=[];T=[];U=[]
    for c,s,u in L:
        for ax in range(3):
            for g in(-1,1):
                a,b=(ax+1)%3,(ax+2)%3;n=np.zeros(3);n[ax]=g;i=len(P)
                for q,r in((-1,-1),(1,-1),(1,1),(-1,1)):
                    p=np.zeros(3);p[ax]=g*s[ax]/2;p[a]=q*s[a]/2;p[b]=r*s[b]/2;P.append(p+c);N.append(n);U.append((u[0]+(q+1)/2*u[2],u[1]+(r+1)/2*u[3]))
                T+=[[i,i+1,i+2],[i,i+2,i+3]] if g>0 else [[i,i+2,i+1],[i,i+3,i+2]]
    W=np.zeros((len(P),nb));W[:,bone]=1;return dict(p=np.array(P,float),n=np.array(N,float),t=np.array(T),uv=np.array(U,float),w=W,s=np.zeros(len(P)),a=np.ones(len(P))*.95)
def join(*M):
    r={};o=0;t=[]
    for m in M:t.append(m['t']+o);o+=len(m['p'])
    for k in('p','n','uv','w','s','a'):r[k]=np.concatenate([m[k] for m in M])
    r['t']=np.concatenate(t);return r
for i,(n,HT) in enumerate(FOLK):
    d=np.load(f'{npz}/{n}.npz');c=d['cells'].astype(np.float32)/255;y0=i*CH;G=[[0,1e-6],[0,1e-6]]
    for sd in(0,1):
        rgb=c[sd][...,:3].copy()
        if 'occ' in d:                                 # folds dark, upper sides light, edges worn: from the full model
            o_=d['occ'][sd].astype(np.float32)/255;u_=d['nrm'][sd][...,2].astype(np.float32)/255;q_=(.25+.75*o_[...,0]**1.2)*(.30+.70*np.clip(o_[...,1]*1.5-.45,0,1))*(.66+.55*u_)*(1+.7*(GF(u_,1.)-GF(u_,8.)));q_/=q_[c[sd][...,3]>0].mean();rgb*=np.clip(q_,.15,1.8)[...,None]
        bl=np.stack([GF(rgb[...,q],2.5) for q in range(3)],2);rgb=np.clip(rgb+(rgb-bl)*.8*(c[sd][...,3:]>0),0,1);sat=(rgb.max(2)-rgb.min(2))/np.maximum(rgb.max(2),1e-3);yy=np.mgrid[0:CH,0:CW//2][0]/CH;r,g,b=rgb[...,0],rgb[...,1],rgb[...,2]
        if i==2:top=(yy>.50)*(yy<.90)*np.clip((b-r)*30-.6,0,1)*np.clip((.34-rgb@LUM)*10,0,1);leg=(yy<.52)*(yy>.10)*np.clip((r-b)*14-.6,0,1)
        elif i==3:top=(yy>.40)*(yy<.84)*np.clip((b-r)*30-.1,0,1)*np.clip((.45-rgb@LUM)*8,0,1);leg=(yy<.40)*(yy>.14)*np.clip((.35-rgb@LUM)*8,0,1)*.8
        elif i:top=np.clip((sat-.55)*6,0,1)*(g>b*1.5)*(yy>.5);leg=(yy<.55)*(yy>.13)*np.clip((r-b)*14-.3,0,1)*np.clip((.8-sat)*6,0,1)
        else:top=(yy>.5)*np.clip((g-b)*20-.5,0,1)*np.clip((g-r)*40+1.2,0,1)*(yy<.86);leg=(yy<.53)*(yy>.12)*np.clip((g-b)*20-.5,0,1)
        m=np.clip(top+leg,0,1);l=rgb@LUM;li=l**2.2*(c[sd][...,3]>0)
        for q,mk in enumerate((top,leg)):G[q][0]+=float((li*mk).sum());G[q][1]+=float((mk*(c[sd][...,3]>0)).sum())
        rgb=rgb+(l[...,None]-rgb)*(.10+.25*sat)[...,None];rgb=np.where((m>.5)[...,None],rgb,rgb*.92)
        atlas[y0:y0+CH,sd*CW//2:(sd+1)*CW//2]=np.concatenate([np.clip(rgb,0,1),(1-.8*m)[...,None]],2)
    gain.append([round(min(.30/max(a/b,.004),12),2) for a,b in G]) # how much a tint must lift this cloth
print('gain',gain)

CANVAS=[swatch2(0,(.20,.215,.13)),swatch2(1,(.40,.32,.19)),swatch2(2,(.62,.60,.55)),swatch2(3,(.55,.10,.08))]
SW=[swatch(0,(.16,.17,.18)),swatch(1,(.30,.19,.11)),swatch(2,(.42,.43,.45)),swatch(3,(.44,.33,.20))]
for i,(n,HT) in enumerate(FOLK):
    d=np.load(f'{npz}/{n}.npz');h=d['heads'].astype(float);ht=float(d['ht']);sc=HT/ht;k=1.62/HT*sc;k=1/sc      # k: metres to model units
    B=lambda *L:[(np.array(a)*k,np.array(b)*k,SW[u]) for a,b,u in L];Ms=[]
    rifle=B(((0,-.02,.055),(.045,.30,.075),0),((0,-.30,.06),(.05,.26,.055),1),((0,-.56,.07),(.022,.34,.022),0),((0,.24,.03),(.04,.26,.10),1),((0,-.12,-.05),(.03,.07,.16),0),((0,.03,-.03),(.03,.05,.11),0),((0,-.04,.125),(.03,.16,.04),0));rfar=B(((0,-.10,.05),(.055,1.0,.085),0))
    ham=B(((0,-.17,0),(.032,.34,.032),1),((0,-.34,0),(.05,.05,.17),2));crate=B(((0,0,0),(.46,.36,.32),3))
    # What each carries on the body: pack, bedroll, pouches, radio, tools. Places are metres from the chest joint; facing -y.
    a=CANVAS;g=[[((0,.19,-.02),(.30,.17,.40),a[0]),((0,.20,.235),(.40,.13,.13),a[1]),((.085,-.165,-.16),(.10,.07,.13),a[1]),((-.085,-.165,-.16),(.10,.07,.13),a[1]),((.13,.24,.36),(.014,.014,.50),SW[0])],
       [((0,.17,-.04),(.25,.14,.30),a[1]),((.17,.02,-.36),(.07,.13,.16),a[0]),((-.17,.02,-.36),(.07,.15,.12),a[0]),((-.19,-.02,-.44),(.03,.03,.24),SW[1])],
       [((0,.19,-.02),(.32,.17,.34),SW[3]),((.09,.20,.20),(.05,.05,.22),SW[2]),((.18,.02,-.36),(.07,.14,.16),a[1]),((-.05,.20,.19),(.04,.04,.26),SW[1])],
       [((0,.19,0),(.32,.17,.36),a[2]),((0,.279,.01),(.20,.012,.065),a[3]),((0,.279,.01),(.065,.013,.20),a[3]),((.17,.02,-.34),(.07,.13,.14),a[2])]][i];worn=lambda L:boxes([(h[3]+np.array(p)*k,np.array(z)*k,u) for p,z,u in L],3,25)
    for l in(0,1):
        W=np.concatenate([d[f'w{l}'].astype(float),np.zeros((len(d[f'p{l}']),3))],1);uv=d[f'uv{l}'].astype(float);uv=np.stack([uv[:,0]*CW/AW,(i*CH+uv[:,1]*CH)/AH],1);b=dict(p=d[f'p{l}'].astype(float),n=d[f'n{l}'].astype(float),w=W,uv=uv,s=np.clip(W[:,5]+W[:,4]+W[:,9]+W[:,17],0,1),a=d[f'a{l}'].astype(float),t=d[f't{l}'].astype(int))
        Ms.append(join(b,worn(g[:1] if l else g),boxes(rfar if l else rifle,22,25),boxes(ham[1:] if l else ham,23,25),boxes(crate,24,25)))
    M=dict(p=d['p0'].astype(float),n=d['n0'].astype(float),w=d['w0'].astype(float));P=[];X3=[];wr=lambda q,g:q.pos()[IX[g+'Hand']]
    def hold(q,grip,dr,roll=0):                        # both hands on the rifle: grip point and barrel direction
        dr=np.array(dr,float);dr/=np.linalg.norm(dr);R=between((0,-1,0),dr)@Y(roll);G=np.array(grip)*k;q.reach('Right',G+R@(np.array((-.02,.05,-.05))*k),(-.7,.3,-1));q.hand('Right',R@np.array((.25,-1,-.1)));q.reach('Left',G+dr*.30*k+R@(np.array((.03,.02,-.01))*k),(.5,.1,-1));q.hand('Left',R@np.array((-.5,-1,.1)));return(R,G)
    def add(q,r=None,m=None,c=None):P.append(ground(q,M));X3.append((r,m,c))
    def put(q,fr=None,fh=None,fc=None):
        ground(q,M);z=q.hips[2];add(q,fr and fr(q),fh and fh(q),fc and fc(q))
    def stand(w=.10,bend=6):
        q=Pose(h);q.limb('LeftUpLeg','LeftLeg','LeftFoot',(w,-.10,-1),(w*.7,.10,-1));q.limb('RightUpLeg','RightLeg','RightFoot',(-w*1.2,.04,-1),(-w,.22,-1));q.one('LeftFoot',np.eye(3));q.R[IX['LeftFoot']]=q.R[IX['LeftToeBase']]=Z(8);q.R[IX['RightFoot']]=q.R[IX['RightToeBase']]=Z(-24);return q
    ready=(-.12,-.20,1.02)
    for f in range(CLIPS['idle']):
        a=f/CLIPS['idle']*2*math.pi;s,c=math.sin(a),math.cos(a);q=stand();q.hips[0]+=.012*s;q.spine(3+1.2*s,1.2*s,3*c);q.head(Z(26*s)@X(4))
        if i in ARMED:put(q,lambda q:hold(q,(ready[0],ready[1],ready[2]+.012*s),(.72,-.45,-.42)))
        else:q.limb('LeftArm','LeftForeArm','LeftHand',(.55,.25,-1),(-.25,-.35,-.85));q.limb('RightArm','RightForeArm','RightHand',(-.22,-.05,-1),(-.05,-.35,-1));q.hand('Left',(-.6,-.5,-.5));q.hand('Right',(0,-.2,-1));put(q)
    L=loop(SRC['z0'],h,CLIPS['walk'],41,33,1.0);speed.setdefault('walk',[]).append(round(stride(L)*sc,2))
    for f,q in enumerate(L):
        a=f/CLIPS['walk']*2*math.pi;s=math.sin(a)
        if i in ARMED:q.spine(3);put(q,lambda q:hold(q,(ready[0]+.01*s,ready[1],ready[2]+.015*math.cos(2*a)),(.75,-.42,-.40)))
        else:put(q)
    L=loop(SRC['z1'],h,CLIPS['run'],0,13.6,.92);speed.setdefault('run',[]).append(round(stride(L)*sc,2))
    for f,q in enumerate(L):
        a=f/CLIPS['run']*2*math.pi;s=math.sin(a);q.spine(-9)
        if i in ARMED:put(q,lambda q:hold(q,(ready[0]+.03*s,ready[1]-.10,ready[2]+.03*math.cos(2*a)),(.8,-.35,-.2)))
        else:q.arms((.25,.55*s+.1,-.8),(.25,-.55*s+.1,-.8),.8,.9);put(q)
    for f in range(CLIPS['shoot']):
        kick=(.035,.018,.006,0,0,0)[f];q=stand(.13);q.limb('LeftUpLeg','LeftLeg','LeftFoot',(.14,-.42,-1),(.05,.12,-1));q.limb('RightUpLeg','RightLeg','RightFoot',(-.2,.18,-1),(-.12,.45,-1));q.spine(9-kick*60,0,-14);q.head(Z(12)@Y(-9)@X(6));put(q,lambda q:hold(q,(-.115,-.33+kick,1.36+kick*.3),(.02,-1,.03+kick)))
    for f in range(CLIPS['man']):                      # both hands on the grips of a mounted gun
        a=f/CLIPS['man']*2*math.pi;s=math.sin(a);q=stand(.16);q.limb('LeftUpLeg','LeftLeg','LeftFoot',(.2,-.5,-1),(.05,.2,-1));q.limb('RightUpLeg','RightLeg','RightFoot',(-.22,.1,-1),(-.12,.5,-1));q.spine(15+.8*s,0,1.5*s);q.head(X(-9))
        for g,m in(('Left',1),('Right',-1)):q.reach(g,(np.array((.15*m,-.62+.008*s,1.28+.006*s)))*k,(m*.8,.2,-1));q.hand(g,(-.1*m,-1,.25))
        put(q)
    def hammer(q):f=q.R[IX['RightForeArm']]@(q.h[IX['RightHand']]-q.h[IX['RightForeArm']]);f/=np.linalg.norm(f);t=X(-80)@f;return between((0,-1,0),t),wr(q,'Right')+f*.09*k
    for f in range(CLIPS['work']):                     # one knee bent, hammering at a wall
        u=f/CLIPS['work'];w=(1-math.cos(2*math.pi*min(u/.68,1)))/2 if u<.68 else 0;q=stand(.15);q.limb('LeftUpLeg','LeftLeg','LeftFoot',(.2,-.6,-1),(.04,.35,-1));q.limb('RightUpLeg','RightLeg','RightFoot',(-.2,.05,-1),(-.12,.55,-1));q.spine(17-6*w,0,10*w);q.head(X(8));q.reach('Left',np.array((.20,-.55,1.05))*k,(.8,.1,-1));q.hand('Left',(-.1,-1,.3));q.limb('RightArm','RightForeArm','RightHand',(-.35-.25*w,-1+.75*w,-.45+.75*w),(.12,-1+.55*w,.05+1.35*w));q.hand('Right',(.05,-1+.6*w,.1+1.2*w));put(q,None,hammer)
    cy=cycle(SRC['s2'],46,54);L=loop(SRC['s2'],h,CLIPS['carry'],cy[1],cy[2],1.05);speed.setdefault('carry',[]).append(round(stride(L)*sc,2))
    for q in L:
        ground(q,M);p=q.pos();m=(p[IX['LeftHand']]+p[IX['RightHand']])/2;m[1]=min(m[1],p[3,1]-.34*k);m[2]=max(m[2],.92*k)
        for g,e in(('Left',1),('Right',-1)):q.reach(g,m+np.array((.23*e,.05,-.10))*k,(e*.8,.5,-1));q.hand(g,(-.15*e,-1,-.1))
        P.append(q);X3.append((None,None,(np.eye(3),m+np.array((0,-.13,.02))*k)))
    for f in range(CLIPS['sit']):                      # on the ground by the fire, hands to the heat
        a=f/CLIPS['sit']*2*math.pi;s,c=math.sin(a),math.cos(a);q=Pose(h);q.limb('LeftUpLeg','LeftLeg','LeftFoot',(.35,-1,.30),(-.1,-.32,-1));q.limb('RightUpLeg','RightLeg','RightFoot',(-.40,-1,.20),(.12,-.50,-.95));q.R[IX['LeftFoot']]=q.R[IX['LeftToeBase']]=Z(10);q.R[IX['RightFoot']]=q.R[IX['RightToeBase']]=Z(-10);q.spine(20+1.5*s);q.head(X(2)@Z(8*s));ground(q,M);p=q.pos()
        for g,e in(('Left',1),('Right',-1)):q.reach(g,p[3]+np.array((.13*e,-.42+.02*c*e,-.14+.02*s))*k,(e,.1,-.8));q.hand(g,(-.15*e,-1,.35))
        put(q,None,None,lambda q:(Z(12),np.array((q.hips[0],q.hips[1]+.03*k,q.hips[2]-.27*k))))
    for f in range(CLIPS['cheer']):                    # both arms up, a hop: dawn has come
        a=f/CLIPS['cheer']*2*math.pi;s,c=math.sin(a),math.cos(a);up_=max(0,math.sin(2*a));q=stand(.14);b=.35*max(0,-math.sin(2*a));q.limb('LeftUpLeg','LeftLeg','LeftFoot',(.14,-.1-b,-1),(.1,.1+b,-1));q.limb('RightUpLeg','RightLeg','RightFoot',(-.14,-.1-b,-1),(-.1,.1+b,-1));q.spine(-7+10*b,4*s);q.head(X(-14))
        w=.16*c;q.limb('LeftArm','LeftForeArm','LeftHand',(.55+w,-.15,1),(.12+w,-.1,1));q.limb('RightArm','RightForeArm','RightHand',(-.50+w,-.2,.9+.5*up_),(-.05+w,-.15,1));q.hand('Left',(.1,-.1,1));q.hand('Right',(0,-.1,1));ground(q,M);q.hips[2]+=.17*k*up_
        P.append(q);X3.append(((between((0,-1,0),(-.75+w,-.15,.55)),wr(q,'Right')+np.array((.05,0,.03))*k) if i in ARMED else None,None,None))
    for f in range(CLIPS['seat']):                     # in the seat of a gun, both hands on its grips
        a=f/CLIPS['seat']*2*math.pi;s=math.sin(a);q=Pose(h);q.limb('LeftUpLeg','LeftLeg','LeftFoot',(.20,-1,-.08),(.04,-.35,-1));q.limb('RightUpLeg','RightLeg','RightFoot',(-.20,-1,-.08),(-.04,-.35,-1));q.spine(8+.8*s,0,1.5*s);q.head(X(-5));ground(q,M);p=q.pos()
        for g,m in(('Left',1),('Right',-1)):q.reach(g,p[3]+np.array((.15*m,-.50+.008*s,-.06+.006*s))*k,(m*.8,.2,-1));q.hand(g,(-.1*m,-1,.25))
        put(q)
    for f in range(CLIPS['duck']):                     # down on the heels, arms over the head
        a=f/CLIPS['duck']*2*math.pi;s=math.sin(a);q=Pose(h);q.limb('LeftUpLeg','LeftLeg','LeftFoot',(.25,-1,-.05),(.0,.75,-1));q.limb('RightUpLeg','RightLeg','RightFoot',(-.25,-.8,-.45),(-.02,.95,-.75));q.spine(40+2*s);q.head(X(18));ground(q,M);p=q.pos()
        for g,m in(('Left',1),('Right',-1)):q.reach(g,p[IX['Head']]+np.array((.10*m,-.05,.17))*k,(m,-.3,-.2));q.hand(g,(-.8*m,.2,.3))
        put(q,lambda q:(Y(90),np.array((q.hips[0]-.45*k,q.hips[1]-.1*k,.05*k))) if i in ARMED else None)
    for f in range(CLIPS['torch']):                    # a torch held high in the right hand
        a=f/CLIPS['torch']*2*math.pi;s,c=math.sin(a),math.cos(a);q=stand();q.spine(2,1.5*s,5*c);q.head(Z(22*s)@X(3));q.limb('LeftArm','LeftForeArm','LeftHand',(.35,.15,-1),(.05,-.3,-1));q.limb('RightArm','RightForeArm','RightHand',(-.75,-.55,.15+.04*s),(-.15,-.45,1));q.hand('Right',(-.05,-.3,1));t=between((0,-1,0),(-.05,-.22,1))
        put(q,None,lambda q:(t,wr(q,'Right')+np.array((0,0,.04))*k))
    bodies.append(dict(h=h,s=sc,mesh=Ms,poses=P,extra=X3))
    if look:
        C=atlas[np.clip((Ms[0]['uv'][:,1]*AH).astype(int),0,AH-1),np.clip((Ms[0]['uv'][:,0]*AW).astype(int),0,AW-1),:3]*255;o=0
        for name,z in CLIPS.items():
            r=[]
            for f in range(0,z,max(1,z//7)):
                q,x=P[o+f],X3[o+f];A,N=skin(q,M);v=np.zeros((len(Ms[0]['p']),3));v[:len(A)]=A;nn=np.zeros_like(v);nn[:len(A)]=N
                for j in range(3):
                    s=Ms[0]['w'][:,22+j]>0
                    if x[j]:v[s]=Ms[0]['p'][s]@x[j][0].T+x[j][1];nn[s]=Ms[0]['n'][s]@x[j][0].T
                r.append((v,nn,Ms[0]['t'],C,1))
            rows.append(r);o+=z
if look:sheet(rows,look,cell=170,ortho=1.0,labels=list(CLIPS)*4,yaw=40)
os.makedirs(out+'/art',exist_ok=True);Image.fromarray((np.clip(atlas,0,1)*255+.5).astype(np.uint8),'RGBA').save(out+'/art/crew.webp',quality=80,method=6,alpha_quality=50,exact=True)
o=0;cl={}
for name,z in CLIPS.items():cl[name]=[o,z];o+=z
pack(bodies,out+'/art-crew.js','CREW',dict(clip=cl,step=speed,gain=gain),'Written by tools/bake_crew.py: guard, engineer, mechanic and medic. Unpacked by Rig in horde.js.')
print(speed,'webp',os.path.getsize(out+'/art/crew.webp'),'js',os.path.getsize(out+'/art-crew.js'))
