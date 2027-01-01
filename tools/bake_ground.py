# Bakes web/art/ground.webp in Blender: five tiling ground materials (dirt, gravel, dead grass, asphalt, trodden mud) built from real geometry (displaced ground, scattered stones, clods, twigs, leaves, grass blades), brightness on the left, height on the right.
# blender -b -t 5 -P tools/bake_ground.py -- outdir [samples] [which, e.g. 024] ; then python3 tools/bake_ground.py outdir ground.webp [tile size] [quality]
import sys,math,os,time
import numpy as np
try: import bpy
except ImportError: bpy=None
NAMES=['dirt','gravel','grass','asphalt','mud']
if bpy is None:
    from PIL import Image
    from scipy.ndimage import gaussian_filter as G
    D=sys.argv[1];out=sys.argv[2];T=int(sys.argv[3]) if len(sys.argv)>3 else 768;rows=[];box=lambda a:a.reshape(T,a.shape[0]//T,T,a.shape[1]//T).mean((1,3))
    for k,n in enumerate(NAMES):
        c=box(np.load(f'{D}/{n}_c.npy'));h=box(np.load(f'{D}/{n}_h.npy'));c=c/c.mean();low=G(c,T/9,mode='wrap');c=c/(low/low.mean())**.7  # slow drift out, so that repeats do not show from far away
        v=.5*(c/c.mean())**(1/1.45);v=v+(v-G(v,1.1,mode='wrap'))*.5;h=h-G(h,T/16,mode='wrap')*.8;lo,hi=np.quantile(h,[.004,.996]);h=(h-lo)/(hi-lo);print(n,'mean %.3f std %.3f height %.3f'%(v.mean(),v.std(),h.mean()));rows.append(np.hstack([v+.5-v.mean(),h]).clip(0,1))
    im=Image.fromarray((np.vstack(rows)*255+.5).astype('uint8'));im.save(out,quality=int(sys.argv[4]) if len(sys.argv)>4 else 74,method=6);print(im.size,os.path.getsize(out))
    v=Image.new('L',(T*5,T*2))
    for i in range(5): v.paste(im.crop((0,T*i,T,T*i+T)),(T*i,0));v.paste(im.crop((T,T*i,T*2,T*i+T)),(T*i,T))
    v.resize((2000,800),Image.LANCZOS).save(out+'.jpg',quality=86);sys.exit()
A=sys.argv[sys.argv.index('--')+1:];OUT=A[0];SPP=int(A[1]) if len(A)>1 else 32;WHICH=[int(c) for c in A[2]] if len(A)>2 else range(5);os.makedirs(OUT,exist_ok=True);N=1280;RES=1536;rng=np.random.default_rng(5);R=rng.random
sc=bpy.context.scene;[bpy.data.objects.remove(o) for o in list(bpy.data.objects)];sc.render.engine='CYCLES';p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='OPTIX';p.get_devices();[setattr(d,'use',d.type=='OPTIX') for d in p.devices];sc.cycles.device='GPU';sc.view_settings.view_transform='Raw';sc.render.resolution_x=sc.render.resolution_y=RES;sc.render.image_settings.file_format='OPEN_EXR';sc.render.image_settings.color_depth='32';sc.cycles.max_bounces=3
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=1
# A share of light from where the moon and the sun of the game stand (render.js), so baked shade and lit slopes agree.
from mathutils import Vector
su=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN'));su.data.energy=2.1;su.data.angle=.35;su.rotation_euler=Vector((-.5,-.5,.75)).to_track_quat('Z','Y').to_euler();sc.collection.objects.link(su)
cm=bpy.data.objects.new('c',bpy.data.cameras.new('c'));cm.data.type='ORTHO';cm.data.ortho_scale=1;cm.location=(.5,-.5,3);cm.data.clip_end=9;sc.collection.objects.link(cm);sc.camera=cm
def mat(n,f): m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;t.nodes.clear();f(t,t.nodes.new('ShaderNodeOutputMaterial'));return m
def f1(t,o): a=t.nodes.new('ShaderNodeAttribute');a.attribute_name='val';d=t.nodes.new('ShaderNodeBsdfDiffuse');t.links.new(a.outputs['Fac'],d.inputs[0]);t.links.new(d.outputs[0],o.inputs[0])
def f2(t,o): g=t.nodes.new('ShaderNodeNewGeometry');s=t.nodes.new('ShaderNodeSeparateXYZ');e=t.nodes.new('ShaderNodeEmission');t.links.new(g.outputs['Position'],s.inputs[0]);ad=t.nodes.new('ShaderNodeMath');ad.operation='ADD';ad.inputs[1].default_value=.5;t.links.new(s.outputs[2],ad.inputs[0]);t.links.new(ad.outputs[0],e.inputs[0]);t.links.new(e.outputs[0],o.inputs[0])
MC,MH=mat('c',f1),mat('h',f2)
fy=np.fft.fftfreq(N)[:,None]*N;fx=np.fft.rfftfreq(N)[None]*N;fr=np.hypot(fx,fy)
def fbm(lo,hi,p=1.): f=np.fft.rfft2(rng.standard_normal((N,N)).astype('f4'))*np.where((fr>=lo)&(fr<=hi),1/np.maximum(fr,1)**p,0);v=np.fft.irfft2(f,s=(N,N));return (v/v.std()).astype('f4')
yy,xx=np.mgrid[0:N,0:N].astype('f4')/N;ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def cells(n,warp=None,jit=.9):  # tiling cells: first and second distance, id, offset from the centre
    px=R((n,n))*jit+(1-jit)/2;py=R((n,n))*jit+(1-jit)/2;x=xx*n;y=yy*n
    if warp is not None: x=x+warp[0];y=y+warp[1]
    ix=np.floor(x).astype(int);iy=np.floor(y).astype(int);a=np.full((N,N),9.,'f4');b=a.copy();c=np.zeros((N,N),int);ox=a*0;oy=a*0
    for j in(-1,0,1):
        for i in(-1,0,1):
            u=(ix+i)%n;v=(iy+j)%n;dx=ix+i+px[v,u]-x;dy=iy+j+py[v,u]-y;d=np.hypot(dx,dy).astype('f4');m=d<a;b=np.where(m,a,np.minimum(b,d));c=np.where(m,v*n+u,c);ox=np.where(m,dx,ox);oy=np.where(m,dy,oy);a=np.minimum(a,d)
    return a,b,c,ox,oy
S=[]  # parts of the scene: points, triangles, value per point
def add(V,F,C): S.append((V.reshape(-1,3).astype('f4'),F.reshape(-1,3).astype('i4'),np.broadcast_to(C,V.shape[:-1]).reshape(-1).astype('f4')))
at=lambda M,x,y:M[(y*N).astype(int)%N,(x*N).astype(int)%N]
def ico(k):
    import bmesh;b=bmesh.new();bmesh.ops.create_icosphere(b,subdivisions=k,radius=1);V=np.array([v.co[:] for v in b.verts]);F=np.array([[v.index for v in f.verts] for f in b.faces]);b.free();return V,F
IC={k:ico(k) for k in(1,2,3,4)}
def rocks(n,k,cut,rough):  # lumps cut by random planes: broken stone; few cuts and much noise: clods
    V,F=IC[k];L=[]
    for _ in range(n):
        v=V*1.
        for _ in range(cut): d=rng.standard_normal(3);d/=np.linalg.norm(d);q=.45+.4*R();e=v@d;v=v-np.maximum(e-q,0)[:,None]*d
        for s in range(5): d=rng.standard_normal(3)*(1.5+1.5*s);v=v*(1+rough/(1+.7*s)*np.sin(V@d+6.28*R()))[:,None]
        L.append(v/np.abs(v).max())
    return L,F
def scatter(shapes,x,y,z,s,val,flat=.7,sink=.35,tilt=.5):  # one lump per point; shapes stretched, turned and sunk in
    L,F=shapes;n=len(x);P=np.stack(L)[rng.integers(0,len(L),n)]*(np.stack([.75+.5*R(n),.65+.4*R(n),flat*(.7+.6*R(n))],1)*s[:,None])[:,None]
    for ax,an in((0,(R(n)-.5)*2*tilt),(1,(R(n)-.5)*2*tilt),(2,R(n)*6.283)):
        c,q=np.cos(an)[:,None],np.sin(an)[:,None];i,j=[(1,2),(2,0),(0,1)][ax];u=P[...,i]*c-P[...,j]*q;P[...,j]=P[...,i]*q+P[...,j]*c;P[...,i]=u
    P=P+np.stack([x,y,z+s*flat*(1-2*sink)],1)[:,None];add(P,F[None]+(np.arange(n)*P.shape[1])[:,None,None],np.repeat(val[:,None],P.shape[1],1))
def ribbons(x,y,z,an,ln,wd,rise,drop,cu,v0,v1,seg=6,cross=.25):  # bent blades: leave the ground at angle an, rise, then hang over
    n=len(x);q=np.linspace(0,1,seg+1)[None];A=an[:,None]+cu[:,None]*q;dx=np.cos(A)*ln[:,None]/seg;dy=np.sin(A)*ln[:,None]/seg;X=x[:,None]+np.cumsum(dx,1)-dx;Y=y[:,None]+np.cumsum(dy,1)-dy;Z=z[:,None]+rise[:,None]*np.sin(q*1.75)-drop[:,None]*q**3;W=wd[:,None]*(1-q**2.2*.92);ox=-np.sin(A)*W;oy=np.cos(A)*W
    V=np.stack([np.stack([X-ox,Y-oy,Z-W*cross],2),np.stack([X+ox,Y+oy,Z+W*cross],2)],2);i=np.arange(seg)*2;T=np.concatenate([np.stack([i,i+1,i+3],1),np.stack([i,i+3,i+2],1)]);add(V,T[None]+(np.arange(n)*(seg+1)*2)[:,None,None],np.repeat((v0[:,None]+(v1-v0)[:,None]*q)[...,None],2,2))
def twigs(n,H,l0,l1,w0,w1,v0,v1,mask=None):
    x,y=spots(n,mask);an=R(n)*6.283;ln=l0+(l1-l0)*R(n)**2;wd=w0+(w1-w0)*R(n);v=v0+(v1-v0)*R(n);cu=(R(n)-.5)*.9;z=at(H,x,y)+wd*1.2;seg=7;q=np.linspace(0,1,seg+1)[None];A=an[:,None]+cu[:,None]*q+rng.standard_normal((n,seg+1))*.12;X=x[:,None]+np.cumsum(np.cos(A),1)*ln[:,None]/seg;Y=y[:,None]+np.cumsum(np.sin(A),1)*ln[:,None]/seg;Z=np.maximum(z[:,None],at(H,X,Y)+wd[:,None]);t=np.arange(5)/5*6.283;W=wd[:,None]*(1-.6*q)
    V=np.stack([X[...,None]-np.sin(A)[...,None]*np.cos(t)*W[...,None],Y[...,None]+np.cos(A)[...,None]*np.cos(t)*W[...,None],Z[...,None]+np.sin(t)*W[...,None]],3);f=[[a*5+b,a*5+(b+1)%5,a*5+5+b] for a in range(seg) for b in range(5)]+[[a*5+(b+1)%5,a*5+5+(b+1)%5,a*5+5+b] for a in range(seg) for b in range(5)];add(V,np.array(f)[None]+(np.arange(n)*(seg+1)*5)[:,None,None],v[:,None,None])
def spots(n,mask=None):  # random places, thinned by a mask of 0..1
    if mask is None: return R(n),R(n)
    X=[];Y=[];c=0
    while c<n: x,y=R(n*3),R(n*3);k=R(n*3)<at(mask,x,y);X.append(x[k]);Y.append(y[k]);c+=k.sum()
    return np.concatenate(X)[:n],np.concatenate(Y)[:n]
def leaves(n,H,s0,s1,v0,v1,mask=None):
    x,y=spots(n,mask);s=s0+(s1-s0)*R(n);an=R(n)*6.283;g=np.array([[-1,0,.25],[-.4,.42,.05],[.35,.40,.02],[1,0,.35],[.35,-.40,.10],[-.4,-.42,.12],[0,0,-.08]]);P=g[None]*s[:,None,None]*np.stack([np.ones(n),.8+.5*R(n),R(n)*1.4-.3],1)[:,None];tl=(R(n)-.5)*1.1;c,q=np.cos(tl)[:,None],np.sin(tl)[:,None];u=P[...,1]*c-P[...,2]*q;P[...,2]=P[...,1]*q+P[...,2]*c;P[...,1]=u;c,q=np.cos(an)[:,None],np.sin(an)[:,None];u=P[...,0]*c-P[...,1]*q;P[...,1]=P[...,0]*q+P[...,1]*c;P[...,0]=u
    P=P+np.stack([x,y,at(H,x,y)+s*(.15+.5*R(n))],1)[:,None];T=np.array([[6,i,(i+1)%6] for i in range(6)]);add(P,T[None]+(np.arange(n)*7)[:,None,None],np.repeat((v0+(v1-v0)*R(n))[:,None],7,1)*np.array([.8,1,1,1.05,1,1,.72]))
def field(H,C):  # the ground itself, one point per texel, closed across the seam
    i=np.arange(N+1);X,Y=np.meshgrid(i/N,i/N);V=np.stack([X,Y,H[np.ix_(i%N,i%N)]],2);a=(np.arange(N)[:,None]*(N+1)+np.arange(N)[None]).reshape(-1);add(V,np.concatenate([np.stack([a,a+1,a+N+2],1),np.stack([a,a+N+2,a+N+1],1)]),C[np.ix_(i%N,i%N)])
STONE=rocks(14,3,9,.05);PEB=rocks(10,2,5,.06);CLOD=rocks(12,3,3,.13);BIG=rocks(10,4,11,.05)
def dirt():
    w=[fbm(4,40,1.5)*.16,fbm(4,40,1.5)*.16];dry=ss(-.2,.9,fbm(2,7));a,b,c,ox,oy=cells(15,w);rs=R(225)[c];e=b-a;H=fbm(3,24,1.5)*.0035+fbm(20,160,1.1)*.0011;H+=dry*(ss(.0,.16,e)*.0055+ss(.55,.05,e)*ss(0,.08,e)*.0022+(rs-.5)*.0035);C=.36+fbm(4,40,1.1)*.03+dry*(rs-.5)*.07-dry*ss(.10,.0,e)*.12;field(H,C)
    d=ss(.1,1.3,fbm(2,9))*.95+.05;n=2500;x,y=spots(n,d);s=.0026+.0125*R(n)**3.;scatter(CLOD,x,y,at(H,x,y),s,.31+.15*R(n),.8,.33)
    n=5200;x,y=spots(n,d*.9+.1);scatter(PEB,x,y,at(H,x,y),.0013+.0024*R(n)**2,.28+.38*R(n),.7,.3);n=330;x,y=spots(n,1-d*.7);scatter(STONE,x,y,at(H,x,y),.006+.010*R(n)**2,.34+.34*R(n),.66,.28,.4);n=36;x,y=spots(n);scatter(BIG,x,y,at(H,x,y),.014+.014*R(n),.38+.22*R(n),.6,.33,.3)
    m=ss(.5,1.6,fbm(2,8));leaves(900,H,.0035,.0065,.22,.62,m*.9+.06);twigs(110,H,.03,.10,.0006,.0015,.16,.5);tufts(H,60,(14,30),.022,m*.7+.3,.3,.62)
def tufts(H,n,per,ln,mask,v0,v1,lean=0.,wd=.0009,hgt=.5):
    x,y=spots(n,mask);k=rng.integers(per[0],per[1],n);q=np.repeat(np.arange(n),k);m=len(q);sz=(.5+.8*R(n))[q];an=R(m)*6.283;r=R(m)*.006*sz;X=x[q]+np.cos(an)*r;Y=y[q]+np.sin(an)*r;vx=np.cos(an)+lean*(1+.5*np.sin(y[q]*6.283));vy=np.sin(an)+lean*.55*np.cos(x[q]*6.283);an=np.arctan2(vy,vx)+(R(m)-.5)*.5;L=ln*sz*(.45+.75*R(m))*(.65+.35*np.hypot(vx,vy).clip(0,2));t=(R(n)*.55)[q]*(v1-v0);v=v0+t+(v1-v0)*.45*R(m);ribbons(X,Y,at(H,X,Y),an,L,wd*(.7+.7*R(m)),L*hgt*(.35+.9*R(m)),L*hgt*.8*R(m),(R(m)-.5)*1.3,v*.62,v*1.12)
def gravel():
    H=fbm(3,20,1.4)*.004+fbm(30,300,.8)*.0006;C=.30+fbm(30,400,.5)*.03;field(H,C);d=ss(-1.4,.6,fbm(2,8))
    n=30000;x,y=spots(n);scatter(PEB,x,y,at(H,x,y)+.0015*R(n),.0016+.0030*R(n)**1.5,.24+.34*R(n),.75,.3);n=5200;x,y=spots(n,d);scatter(STONE,x,y,at(H,x,y)+.003*R(n),.0045+.0075*R(n)**2,.26+.36*R(n),.68,.25,.6);n=620;x,y=spots(n,d);scatter(BIG,x,y,at(H,x,y)+.003,.012+.014*R(n)**2,.32+.30*R(n),.62,.28,.5);n=34;x,y=spots(n);scatter(BIG,x,y,at(H,x,y)+.004,.028+.014*R(n),.36+.22*R(n),.55,.3,.4)
    twigs(60,H+.006,.03,.09,.0007,.0016,.16,.5);leaves(300,H+.006,.0035,.006,.2,.55);tufts(H,26,(14,34),.03,None,.3,.6)
def grass():
    H=fbm(3,24,1.4)*.005+fbm(20,200,1.)*.0012;field(H,.20+fbm(8,200,.8)*.025);d=ss(-1.3,.5,fbm(3,10));n=22000;x,y=spots(n);ribbons(x,y,at(H,x,y)+.001,R(n)*6.283,.012+.025*R(n),.0006+.0006*R(n),.002+.004*R(n),.003*R(n),(R(n)-.5)*2,.2+.2*R(n),.26+.26*R(n))
    tufts(H,1900,(50,110),.044,d,.16,.66,1.1,.0009,.5);tufts(H,260,(60,120),.062,d,.24,.72,.5,.0009,.75);leaves(500,H+.003,.004,.0065,.18,.5);n=40;x,y=spots(n,1-d*.9);scatter(STONE,x,y,at(H,x,y),.007+.012*R(n),.36+.25*R(n),.6,.3,.3)
def asphalt():
    w=[fbm(3,12,1.5)*.10+fbm(12,50,1.6)*.022,fbm(3,12,1.5)*.10+fbm(12,50,1.6)*.022];bad=ss(.55,1.25,fbm(2,6,1.2));m1=ss(-1.0,-.2,fbm(2,6));H=fbm(2,10,1.5)*.0018+fbm(150,600,.3)*.00045;C=.40+fbm(4,40,1.3)*.022+fbm(150,600,.3)*.035;K=H*0;thick=np.clip(.42+.62*fbm(2,9,.8),.0,1.9)
    for n,wid,am,msk in((4,.060,.0045,m1),(9,.062,.0050,ss(.75,1.3,fbm(2,7))),(24,.12,.0070,bad)):
        a,b,c,ox,oy=cells(n,[w[0]*n/5,w[1]*n/5]);q=R((n*n,4));e=b-a;lw=wid*thick+1e-4;k=ss(lw,lw*.35,e)*msk*ss(.0,.25,thick);H+=msk*((q[c,0]-.5)*am+((q[c,1]-.5)*ox+(q[c,2]-.5)*oy)*am*2.6+ss(wid*5,wid,e)*.0010*q[c,3]);C=C+msk*(q[c,3]-.5)*.055+ss(wid*3,wid,e)*msk*.03;K=np.maximum(K,k)
    hole=ss(1.45,1.60,fbm(2,7,1.)+.16*fbm(10,60,1.3)+bad*.35);pat=H*0
    for x0,y0,hw,hh in((.24,.30,.085,.060),(.70,.16,.055,.075),(.52,.74,.120,.050)): ed_=.006*fbm(4,60,1.3);q=np.minimum(hw-np.abs((xx-x0+.5)%1-.5),hh-np.abs((yy-y0+.5)%1-.5))+ed_*.5;f=ss(-.001,.003,q);seam=ss(.006,.001,np.abs(q));pat=np.maximum(pat,f);H=H*(1-f*.8)+f*.0022+seam*.0012;K=K*(1-f*.93);C=C*(1-f)+f*(.27+fbm(200,600,.3)*.03)-seam*.10
    H=H-np.maximum(K*.011,hole*.014);C=np.where(hole>.5,.27,C*(1-K*.55));field(H,C);e=np.maximum(hole,K*.55*bad)
    n=7000;x,y=spots(n,hole+bad*.10+K*.12);scatter(PEB,x,y,at(H,x,y),.0012+.0030*R(n)**1.6,.24+.34*R(n),.75,.3);n=520;x,y=spots(n,hole+.01);scatter(STONE,x,y,at(H,x,y),.005+.009*R(n),.28+.32*R(n),.7,.3);twigs(40,H,.02,.07,.0006,.0013,.14,.4);leaves(260,H,.003,.0055,.2,.52,K*.5+.1);tufts(H,46,(12,34),.018,K*(.3+bad),.34,.62)
def mud():
    sw=fbm(2,4)*.008;H=fbm(3,24,1.4)*.0035+fbm(20,200,1.2)*.0013;C=.36+fbm(4,60,1.1)*.03;cov=H*0
    for u,v,a0,s,bow in((xx,yy,.17,1.,.030),(xx,yy,.325,1.,.030),(yy,xx,.60,.75,-.045),(yy,xx,.755,.75,-.045)):
        e=(v-a0-bow*np.sin(6.283*u)-sw+.5)%1-.5;ab=np.abs(e);band=1-ss(.020,.029,ab);lug=ss(.25,.45,np.abs(((u*44+ab*40)%1)-.5)*2)*ss(.002,.006,ab);gap=ss(-.9,.2,fbm(1,6))*s;H=H*(1-.8*band*gap)-band*gap*(.0085+.0045*lug)+ss(.019,.030,ab)*ss(.056,.034,ab)*gap*(.0060+fbm(12,90,1.)*.0022);C=C-band*gap*(.05+.04*lug);cov=np.maximum(cov,ss(.03,.05,ab)*ss(.075,.05,ab)*gap)
    for _ in range(17):  # people walking: a line of boot prints
        x0,y0,a=R(),R(),R()*6.283
        for st in range(rng.integers(5,11)):
            sd=1 if st%2 else -1;X=x0+math.cos(a)*st*.055+math.sin(a)*.010*sd;Y=y0+math.sin(a)*st*.055-math.cos(a)*.010*sd;a+=(R()-.5)*.12;q=34;j=np.arange(-q,q);J,I=np.meshgrid(j,j,indexing='ij');cx,cy=int(X*N),int(Y*N);u=(I*math.cos(a)+J*math.sin(a))/N;v=(-I*math.sin(a)+J*math.cos(a))/N;d=np.minimum(((u-.0045)/.0092)**2+(v/.0050)**2,((u+.0092)/.0048)**2+(v/.0043)**2);f=1-ss(.7,1.1,d);r=ss(.9,1.25,d)*ss(2.3,1.3,d);ij=np.ix_((cy+j)%N,(cx+j)%N);H[ij]+=-f*(.0048+.0016*np.sin(u*2200))+r*.0016;C[ij]-=f*.05
    field(H,C);n=6000;x,y=spots(n,cov*.85+.17);scatter(CLOD,x,y,at(H,x,y),.0020+.0100*R(n)**2.6,.29+.16*R(n),.85,.3);n=900;x,y=spots(n);scatter(PEB,x,y,at(H,x,y),.0016+.003*R(n)**2,.32+.3*R(n),.7,.3);n=150;x,y=spots(n,1-cov);scatter(STONE,x,y,at(H,x,y),.005+.009*R(n),.36+.26*R(n),.6,.35,.3);twigs(90,H,.02,.08,.0006,.0015,.15,.55);leaves(420,H,.0035,.006,.2,.56);tufts(H,40,(12,30),.022,None,.3,.6)
def shoot(f):
    sc.render.filepath=f+'.exr';bpy.ops.render.render(write_still=True);im=bpy.data.images.load(f+'.exr');im.colorspace_settings.name='Non-Color';a=np.empty(RES*RES*4,'f4');im.pixels.foreach_get(a);np.save(f+'.npy',a.reshape(RES,RES,4)[::-1,:,0]);bpy.data.images.remove(im);os.remove(f+'.exr')
for k in WHICH:
    t=time.time();S.clear();rng=np.random.default_rng(50+k);R=rng.random;[dirt,gravel,grass,asphalt,mud][k]();o=np.cumsum([0]+[len(s[0]) for s in S]);V=np.concatenate([s[0] for s in S]);F=np.concatenate([s[1]+q for s,q in zip(S,o)]);C=np.concatenate([s[2] for s in S]);V[:,1]-=1
    me=bpy.data.meshes.new('m');me.vertices.add(len(V));me.vertices.foreach_set('co',V.ravel());me.loops.add(F.size);me.loops.foreach_set('vertex_index',F.ravel());me.polygons.add(len(F));me.polygons.foreach_set('loop_start',np.arange(len(F))*3);a=me.attributes.new('val','FLOAT','POINT');a.data.foreach_set('value',C.clip(.02,.9));me.update();me.materials.append(MC);obs=[]
    for i in(-1,0,1):  # nine copies side by side: shade and overhang run on across the seam
        for j in(-1,0,1): ob=bpy.data.objects.new('g',me);ob.location=(i,j,0);sc.collection.objects.link(ob);obs.append(ob)
    print(NAMES[k],len(F),'faces',round(time.time()-t,1),'s',flush=True);sc.cycles.samples=SPP;sc.cycles.use_denoising=True;me.materials[0]=MC;shoot(f'{OUT}/{NAMES[k]}_c');sc.cycles.samples=16;sc.cycles.use_denoising=False;me.materials[0]=MH;shoot(f'{OUT}/{NAMES[k]}_h');[bpy.data.objects.remove(q) for q in obs];bpy.data.meshes.remove(me);print(NAMES[k],'done',round(time.time()-t,1),'s',flush=True)
