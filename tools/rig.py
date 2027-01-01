# Poses, retargeting and packing shared by bake_horde.py and bake_crew.py. Plain numpy: every bone holds its turn away from the rest pose, in world space (z up, facing -y).
import numpy as np,math,os,json
from scipy.spatial.transform import Rotation as Ro,Slerp
S=['Shoulder','Arm','ForeArm','Hand','UpLeg','Leg','Foot','ToeBase'];BN=['Hips','Spine02','Spine01','Spine','neck','Head']+['Left'+s for s in S]+['Right'+s for s in S];IX={b:i for i,b in enumerate(BN)}
PA=[-1,0,1,2,3,4, 3,6,7,8,0,10,11,12, 3,14,15,16,0,18,19,20]
def up(j):
    r=[]
    while j>=0:r.append(j);j=PA[j]
    return r
DESC=[[j for j in range(22) if i in up(j)] for i in range(22)]
def rv(ax,a):return Ro.from_rotvec(np.array(ax,float)*math.radians(a)).as_matrix()
X=lambda a:rv((1,0,0),a);Y=lambda a:rv((0,1,0),a);Z=lambda a:rv((0,0,1),a)   # X: + leans to the front, - leans back
def between(a,b):
    a=np.array(a,float);b=np.array(b,float);a/=np.linalg.norm(a)+1e-9;b/=np.linalg.norm(b)+1e-9;c=np.cross(a,b);s=np.linalg.norm(c);d=a@b
    if s<1e-7:return np.eye(3)
    return Ro.from_rotvec(c/s*math.atan2(s,d)).as_matrix()
def part(q,k):return Ro.from_rotvec(Ro.from_matrix(q).as_rotvec()*k).as_matrix()
class Pose:
    def __init__(s,h,R=None,hips=None):s.h=h;s.R=np.stack([np.eye(3)]*22) if R is None else R.copy();s.hips=h[0].copy() if hips is None else np.array(hips,float)
    def pos(s):
        p=np.zeros((22,3));p[0]=s.hips
        for j in range(1,22):k=PA[j];p[j]=p[k]+s.R[k]@(s.h[j]-s.h[k])
        return p
    def rot(s,b,q):
        for j in DESC[IX[b]]:s.R[j]=q@s.R[j]
    def one(s,b,q):s.R[IX[b]]=q@s.R[IX[b]]
    def aim(s,b,c,d,k=1):
        b0,c0=IX[b],IX[c];cur=s.R[b0]@(s.h[c0]-s.h[b0]);q=between(cur,d);s.rot(b,part(q,k))
    def hand(s,g,d,k=1):b=IX[g+'Hand'];cur=s.R[b]@(s.h[b]-s.h[IX[g+'ForeArm']]);s.rot(g+'Hand',part(between(cur,d),k))
    def limb(s,a,b,c,d,e):s.aim(a,b,d);s.aim(b,c,e)
    def arms(s,l,r,k=1,bend=.35):
        for g,(sx,sy,sz),m in(('Left',l,1),('Right',r,-1)):s.aim(g+'Arm',g+'ForeArm',(sx*m,-sy,sz),k);s.aim(g+'ForeArm',g+'Hand',(sx*m*.3,-sy,sz+bend),k);s.hand(g,(sx*m*.2,-sy,sz-bend*.6),k)
    def spine(s,lean,side=0,twist=0):
        for b in('Spine02','Spine01'):s.rot(b,Y(side/2)@Z(twist/2)@X(lean/2))
    def head(s,q):s.rot('Head',q)
    def reach(s,g,t,pole=(0,0,-1)):                    # two-bone reach: puts the wrist at t
        a,f,w=IX[g+'Arm'],IX[g+'ForeArm'],IX[g+'Hand'];p=s.pos();l1=np.linalg.norm(s.h[f]-s.h[a]);l2=np.linalg.norm(s.h[w]-s.h[f]);d=np.array(t,float)-p[a];L=np.clip(np.linalg.norm(d),abs(l1-l2)+.01,(l1+l2)*.999);d/=np.linalg.norm(d)
        x=(l1*l1-l2*l2+L*L)/(2*L);y=math.sqrt(max(l1*l1-x*x,0));o=np.array(pole,float);o-=d*(o@d);o/=np.linalg.norm(o)+1e-9;e=d*x+o*y;s.aim(g+'Arm',g+'ForeArm',e);s.aim(g+'ForeArm',g+'Hand',d*L-e)
class Src:                                             # one clip on its own skeleton
    def __init__(s,f):d=np.load(f);s.C=d['clip'].astype(float);s.H=d['hips'].astype(float);s.h=d['heads'].astype(float);s.ht=float(d['ht']);s.end=float(d['end'])
    def at(s,f):
        f=min(max(f,0),len(s.C)-1);a=int(f);b=min(a+1,len(s.C)-1);u=f-a;R=s.C[a] if u<1e-6 or a==b else np.stack([Slerp([0,1],Ro.from_matrix(s.C[[a,b],j]))(u).as_matrix() for j in range(22)]);return R,s.H[a]*(1-u)+s.H[b]*u
def fit(src,f,h):                                      # the pose of a clip at frame f on another skeleton
    R,H=src.at(f);R=R.copy();q=Pose(h)
    for g in('Left','Right'):
        for ch in(('Arm','ForeArm','Hand'),('UpLeg','Leg','Foot')):
            for a,b in zip(ch,ch[1:]):
                A=between(h[IX[g+b]]-h[IX[g+a]],src.h[IX[g+b]]-src.h[IX[g+a]]);R[IX[g+a]]=R[IX[g+a]]@A
                if b=='Hand':R[IX[g+b]]=R[IX[g+b]]@A
    leg=lambda k:np.linalg.norm(k[IX['LeftLeg']]-k[IX['LeftUpLeg']])+np.linalg.norm(k[IX['LeftFoot']]-k[IX['LeftLeg']])+k[IX['LeftFoot'],2]
    q.R=R;k=leg(h)/leg(src.h);q.hips=h[0]+(H-src.h[0])*k;q.hips[2]=H[2]*k;return q
def drift(src,f0,L):a,b=src.at(f0)[1],src.at(f0+L)[1];d=b-a;d[2]=0;return a*np.array((1,1,0)),d
def cycle(src,lo,hi):                                  # start and length of the cleanest single loop between lo and hi frames long
    best=(9e9,0,0);n=len(src.C)
    for L in range(lo,min(hi,n-1)+1):
        for f in range(0,n-L):
            c=np.abs(src.C[f]-src.C[f+L]).mean()+.3*abs(src.H[f,2]-src.H[f+L,2])
            if c<best[0]-1e-5:best=(c,f,L)
    return best
def loop(src,h,n,f0,L,amp=1,drop=0):                   # n poses that close
    a,d=drift(src,f0,L);P=[]
    for i in range(n+1):q=fit(src,f0+L*i/n,h);q.hips[:2]-=(d*i/n)[:2]*np.linalg.norm(h[0])/np.linalg.norm(src.h[0])+a[:2]*0;P.append(q)
    c=np.mean([q.hips[:2] for q in P[:n]],0);E=[Ro.from_matrix(P[0].R[j]@P[n].R[j].T).as_rotvec() for j in range(22)];g=P[0].hips-P[n].hips
    for i in range(n):
        P[i].hips+=g*i/n;P[i].hips[:2]-=c;P[i].hips[2]-=drop
        for j in range(22):P[i].R[j]=Ro.from_rotvec(E[j]*i/n).as_matrix()@P[i].R[j]
    P=P[:n]
    if amp!=1:
        for j in(IX['LeftUpLeg'],IX['LeftLeg'],IX['RightUpLeg'],IX['RightLeg']):
            m=Ro.from_matrix(np.stack([q.R[j] for q in P])).mean().as_matrix()
            for q in P:q.R[j]=part(q.R[j]@m.T,amp)@m
    return P
def stride(P):                                         # metres covered in one loop, from the foot that carries the weight
    n=len(P);F=np.stack([q.pos()[[IX['LeftToeBase'],IX['RightToeBase'],IX['LeftFoot'],IX['RightFoot']]] for q in P]);v=[]
    for i in range(n):
        for a,b in((0,2),(1,3)):
            z=F[i,a,2]+F[(i+1)%n,a,2]
            if z<=F[i,1-a,2]+F[(i+1)%n,1-a,2]:v.append(F[(i+1)%n,a,1]-F[i,a,1])
    return float(np.median(v)*n)
def skin(q,M):                                         # posed points and normals of a mesh
    p=q.pos();A=np.einsum('jab,vjb->vja',q.R,M['p'][:,None]-q.h[None])+p[None];P=(A*M['w'][...,None]).sum(1);N=np.einsum('vj,jab,vb->va',M['w'],q.R,M['n']);return P,N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-6)
def ground(q,M,z=0):q.hips[2]+=z-skin(q,M)[0][:,2].min();return q
BAS=np.array(((1,0,0),(0,0,1),(0,-1,0)),float)         # to the game's axes: y up, facing +z
def top3(W):
    W=W.copy();o=np.argsort(-W,1)[:,:3];w=np.take_along_axis(W,o,1);w/=w.sum(1,keepdims=True);q=np.round(w*255).astype(int);q[:,0]+=255-q.sum(1);return o.astype(np.uint8),q.astype(np.uint8)
def octa(n):
    n=n/np.maximum(np.abs(n).sum(1,keepdims=True),1e-6);a,b=n[:,0].copy(),n[:,2].copy();dn=n[:,1]<0;sa,sb=np.where(a<0,-1,1),np.where(b<0,-1,1);a2,b2=np.where(dn,(1-abs(b))*sa,a),np.where(dn,(1-abs(a))*sb,b);return np.stack([np.round((a2*.5+.5)*255),np.round((b2*.5+.5)*255)],1).astype(np.uint8)
def pack(bodies,file,name,meta,note):
    # bodies: dict(h heads, s scale, mesh [near, far], poses [Pose], extra per pose [(matrix, place) or None] )
    nb=22+max(len(b.get('extra',[[]])[0]) for b in bodies);V=[];ID=[];m=[];base=0;BQ=[];BP=[];HD=[]
    for b in bodies:
        s=b['s'];r=[]
        for M in b['mesh']:
            r+=[sum(len(x) for x in ID),M['t'].size,base,len(M['p'])];ID.append(M['t'].reshape(-1)+base);base+=len(M['p']);o,w=top3(M['w']);V.append((np.round(M['p']@BAS.T*s*8192),octa(M['n']@BAS.T),np.round(M['uv']*65535),np.round(np.stack([M['s'],M['a']],1)*255),o,w))
        m.append(r);HD.append(b['h']@BAS.T*s)
        q=np.stack([np.stack([Ro.from_matrix(BAS@R@BAS.T).as_quat() for R in p.R]) for p in b['poses']]);hp=np.stack([BAS@p.hips*s for p in b['poses']]);ex=[]
        BQ.append(np.round(q*32767).astype('<i2'));BP.append(np.round(hp*8192).astype('<i2'))
        for e in b.get('extra',[]):ex.append([np.r_[np.round(Ro.from_matrix(BAS@x[0]@BAS.T).as_quat()*32767),np.round(BAS@x[1]*s*8192)] if x else np.r_[0,0,0,0,0,0,0] for x in e])
        if ex:BQ.append(np.array(ex).astype('<i2'))
    cat=lambda i,t:np.concatenate([v[i] for v in V]).astype(t)
    ix=np.concatenate(ID).astype('<u2');blob=b''.join(a.tobytes() for a in(np.stack(HD).astype('<f4'),cat(0,'<i2'),cat(2,'<u2'),ix,*[a for a in BQ],*[a for a in BP],cat(1,'u1'),cat(3,'u1'),cat(4,'u1'),cat(5,'u1')))
    meta=dict(v=base,i=len(ix),b=len(bodies),r=len(bodies[0]['poses']),x=nb-22,m=m,**meta);open(file,'w').write(f'// {note}\nconst {name}='+json.dumps(meta,separators=(',',':'))+f';\nArt.need(\'{name.lower()}\');\n');import geo;geo.raw(os.path.dirname(os.path.abspath(file)),name.lower(),blob);print(name,'verts',base,'index',len(ix),'rows',meta['r'],'bytes',len(blob));return meta
def sheet(rows,file,cell=150,ortho=1.15,yaw=35,labels=None):    # a quick look without a GPU: rows of (points, normals, triangles, colour per vertex)
    from PIL import Image,ImageDraw
    W=max(len(r) for r in rows);im=np.full((cell*len(rows),cell*W,3),70,np.uint8);c,s=math.cos(math.radians(yaw)),math.sin(math.radians(yaw))
    for y,r in enumerate(rows):
        for x,(P,N,T,C,sc) in enumerate(r):
            zb=np.full((cell,cell),-9e9);out=im[y*cell:(y+1)*cell,x*cell:(x+1)*cell];X=P[:,0]*c+P[:,1]*s;D=P[:,0]*s-P[:,1]*c;k=cell/(2*ortho)*sc;sx=cell/2+X*k;sy=cell*.9-P[:,2]*k*.94+D*k*.3;D=D*.94+P[:,2]*.3
            nd=np.clip(N@np.array((.4,-.6,.7)),0,1)*.75+.3
            for t in T:
                a,b,e=t;x0,x1=int(max(min(sx[t]),0)),int(min(max(sx[t])+2,cell));y0,y1=int(max(min(sy[t]),0)),int(min(max(sy[t])+2,cell))
                if x0>=x1 or y0>=y1:continue
                de=(sy[b]-sy[e])*(sx[a]-sx[e])+(sx[e]-sx[b])*(sy[a]-sy[e])
                if abs(de)<1e-6:continue
                yy,xx=np.mgrid[y0:y1,x0:x1]+.0;w0=((sy[b]-sy[e])*(xx-sx[e])+(sx[e]-sx[b])*(yy-sy[e]))/de;w1=((sy[e]-sy[a])*(xx-sx[e])+(sx[a]-sx[e])*(yy-sy[e]))/de;w2=1-w0-w1;d=w0*D[a]+w1*D[b]+w2*D[e];ok=(w0>=-.02)&(w1>=-.02)&(w2>=-.02)&(d>zb[y0:y1,x0:x1])
                if ok.any():zb[y0:y1,x0:x1][ok]=d[ok];out[y0:y1,x0:x1][ok]=np.clip(C[t].mean(0)*nd[t].mean(),0,255)
    im=Image.fromarray(im);d=ImageDraw.Draw(im);[d.text((3,i*cell+3),str(l),fill=(255,255,0)) for i,l in enumerate(labels or [])];im.save(file,quality=85)
