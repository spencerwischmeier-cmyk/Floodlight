# Bakes web/art/fx.webp, a flipbook of 8 x 10 cells, from the gas simulations of tools/sim_fx.py by marching through their grids on the GPU.
# Cells: 0-23 fireball, 24-31 rising column (loop), 32-47 flame (loop), 48-63 smoke puff, 64-75 burst of earth and dust, 76-79 muzzle flash.
# Green = cover, blue = light from above. Red = heat where there is fire (0-23, 32-47, 76-79), light from below in the smoke and the dust.
# Usage: python3 tools/bake_fx.py out.webp simdir [cell size]
import torch,sys,math,numpy as np
import torch.nn.functional as Fn
from PIL import Image
D='cuda';out,sim=sys.argv[1:3];FS=int(sys.argv[3]) if len(sys.argv)>3 else 192;SS=2
def load(k,f):
    import os
    while f>1 and not os.path.exists(f'{sim}/{k}/{f:03d}.npz'): f-=1
    z=np.load(f'{sim}/{k}/{f:03d}.npz');g={q:torch.tensor(z[q].astype(np.float32),device=D) for q in z.files}
    # Gas that has reached the walls of the box would end in a straight edge: it thins out before, along a wavy round border.
    if k in('blast','smoke','column'):
        nz,ny,nx=g['d'].shape;y=(torch.arange(ny,device=D)+.5)/ny*2-1;x=(torch.arange(nx,device=D)+.5)/nx*2-1;h=(torch.arange(nz,device=D)+.5)/nz;a=torch.atan2(y[:,None].expand(ny,nx),x[None].expand(ny,nx));r=(x[None]**2+y[:,None]**2).sqrt();w=.06*torch.sin(a[None]*5+h[:,None,None]*19)+.05*torch.sin(a[None]*9-h[:,None,None]*31+2)
        e=((1.0+w-r[None])/.34).clamp(0,1);e=e*e*(3-2*e)
        if k!='column': e=e*((1.02+w-h[:,None,None])/.16).clamp(0,1)
        g['d']=g['d']*e;g['f']=g['f']*e
    return g
def light(d,ax,sgn,k,size,blur=2):
    # Optical depth towards the light, seen straight and, blurred, as the soft light that wanders through the gas.
    n=d.shape[ax];dz=size/n;v=torch.flip(d,[ax]) if sgn>0 else d;o=torch.cumsum(v,ax)*dz;o=torch.flip(o,[ax]) if sgn>0 else o
    s=Fn.avg_pool3d(o[None,None],9,1,4,count_include_pad=False)[0,0];return .55*torch.exp(-o*k)+.45*torch.exp(-s*k*.35)
# Cut out a window (centre, width, height in metres), lean the camera over by `tilt` and march.
def view(vols,size,cx,cz,w,h,tilt=.5,steps=224,stretch=1.):
    sx,sy,sz=size;R=FS*SS;u=(torch.arange(R,device=D)+.5)/R*2-1;dist=1.6*max(sx,sy);t=((torch.arange(steps,device=D)+.5)/steps*2-1)*dist/2
    T,V,U=torch.meshgrid(t,-u,u,indexing='ij');V=V*h/2;U=U*w/2;c,s=math.cos(tilt),math.sin(tilt)
    X=U+cx;Yy=V*s*1.+T*c;Zz=cz+V*c-T*s
    G=torch.stack([X/(sx/2),Yy/(sy/2),(Zz-sz/2)/(sz/2)],-1)[None];return [Fn.grid_sample(v[None,None],G,padding_mode='zeros',align_corners=False)[0,0] for v in vols],dist/steps
def firm(d,k,top): v=d[d>.01*d.max()];return d*(k/max(float(torch.quantile(v[::max(1,v.numel()//400000)],.9)),top))
down=lambda im:Fn.interpolate(im[None],size=(FS,FS),mode='area')[0].clamp(0,1)
def march(d,size,win,kd,sk,heat=None,kh=1.,tilt=.5):
    a=light(d,0,1,sk,size[2])*.8+light(d,2,-1,sk,size[0])*.2;b=light(d,0,-1,sk,size[2])*.75+light(d,1,-1,sk,size[1])*.25;v=[d,a,b]+([heat] if heat is not None else [])
    s,dz=view(v,size,*win,tilt=tilt);dd=s[0]*kd*dz+(s[3]*kh*dz*.35 if heat is not None else 0);tr=torch.exp(-(torch.cumsum(dd,0)-dd));w=tr*(1-torch.exp(-dd));cov=w.sum(0);e=cov+1e-3
    L=(w*s[1]).sum(0)/e;B=(w*s[2]).sum(0)/e;H=1-torch.exp(-(tr*s[3]).sum(0)*dz*kh) if heat is not None else None;return H,cov,L,B
edge=lambda: (lambda u:(1-((u[None]**2+u[:,None]**2).sqrt()-.86).div(.14).clamp(0,1)))((torch.arange(FS,device=D)+.5)/FS*2-1)
norm=lambda x,lo,hi:((x-lo)/(hi-lo)).clamp(0,1)
E=edge();F=[]
pick=lambda n,a,b,p=1.:[round(a+(b-a)*(i/(n-1))**p) for i in range(n)]
kinds=sys.argv[4].split(',') if len(sys.argv)>4 else 'blast column flame smoke dust muzzle'.split()
blank=lambda n:[torch.zeros(3,FS,FS,device=D)]*n
# The soot is thin where the gas still burns, and hot gas glows on for a while after the flame has gone.
def blast():
    r=[];S=(4,4,5.6)
    for i,f in enumerate(pick(24,2,58,1.3)):
        g=load('blast',f);t=i/23;c=1.05+1.75*t**.85;w=2.3+2.2*min(1,t*1.7);fl=g['f'].clamp(0,1);h=torch.maximum(fl,((g['t']-1.1)/1.6).clamp(0,1)*(1-t)**1.5*.8*(g['d']>.02))
        H,C,L,B=march(firm(g['d'],.8,.06)*(1-.8*(fl*3).clamp(0,1)),S,(0,c,w,w),16-5*t,3.2,h**1.8,11.*(1-.45*t),tilt=.4);H=(H**1.5*(1.62-.60*norm(L,.05,.95))).clamp(0,1);r.append(down(torch.stack([H,C,norm(L,.05,.95)]))*E)
    return r
def column():
    def one(f): g=load('column',f);H,C,L,B=march(g['d'],(2.8,2.8,6),(0,2.75,3.0,5.5),7,2.,tilt=.2);return down(torch.stack([norm(B,.05,.9),C,norm(L,.05,.9)]))
    return [one(72+i*4)*(1-i/8)+one(40+i*4)*(i/8) for i in range(8)]
def flame():
    q=[]
    for f in range(40,40+32):
        g=load('flame',f);h=g['f'].clamp(0,1.)**1.4;_,C,L,B=march(h,(2,2,3),(0,1.28,1.72,2.5),3.2,1,tilt=.25);s,dz=view([h],(2,2,3),0,1.28,1.72,2.5,tilt=.25);H=(1-torch.exp(-s[0].sum(0)*dz*4.2))**1.3;q.append(down(torch.stack([H,C,C*0+.5])))
    return [q[i+16]*(1-i/16)+q[i]*(i/16) for i in range(16)]
def smoke():
    r=[]
    for i,f in enumerate(pick(16,3,44,1.2)):
        g=load('smoke',f);t=i/15;w=2.5+1.3*t;H,C,L,B=march(firm(g['d'],.9,.03),(4,4,4),(0,1.85+.35*t,w,w),5.5-2.6*t,2.2,tilt=.5);r.append(down(torch.stack([norm(B,.05,.9),C,norm(L,.05,.9)]))*E)
    return r
# Earth: thousands of crumbs on ballistic paths, bunched into fingers, inside the dust of the simulation.
def dust():
    r=[];q=torch.Generator(D).manual_seed(4);M=500000;rnd=lambda *n:torch.rand(*n,device=D,generator=q);NF=46;n=160;S=(4,4,4)
    fa=torch.arange(NF,device=D)*2.39996+rnd(NF)*.9;fe=.45+1.08*rnd(NF)**.8;fv=(5+8.5*rnd(NF)**1.3)*(.55+.45*torch.sin(fe));fw=.025+.06*rnd(NF);k=(rnd(M)**1.15*NF).long();a=fa[k]+torch.randn(M,device=D,generator=q)*fw[k]*1.6;e=fe[k]+torch.randn(M,device=D,generator=q)*fw[k]
    u=rnd(M);v=fv[k]*(.10+.90*u**.75)*(1+.06*torch.randn(M,device=D,generator=q));m=(1.15-u)*(.3+.7*rnd(M));jit=torch.randn(3,M,device=D,generator=q);dr=1.5;G=24
    for i in range(12):
        t=(i+.35)/11.35;T=t*1.05;f=round(2+52*t**1.5);g=load('dust',f);s=(1-math.exp(-dr*T))/dr;X=torch.cos(a)*torch.cos(e)*v*s;Y=torch.sin(a)*torch.cos(e)*v*s;Z=(torch.sin(e)*v+G/dr)*s-G/dr*T;j=.012+.075*T;X=X+jit[0]*j;Y=Y+jit[1]*j;Z=Z+jit[2]*j+.05;ok=(Z>0)&(Z<4)&(X.abs()<2)&(Y.abs()<2)
        ix=((X[ok]+2)/4*n).long().clamp(0,n-1);iy=((Y[ok]+2)/4*n).long().clamp(0,n-1);iz=(Z[ok]/4*n).long().clamp(0,n-1);V=torch.zeros(n*n*n,device=D).index_add_(0,iz*n*n+iy*n+ix,m[ok]).view(n,n,n);V=(V*.6+Fn.avg_pool3d(V[None,None],3,1,1)[0,0]*.4)*.75
        d=Fn.interpolate(firm(g['d'],.5,.1)[None,None],size=(n,n,n),mode='trilinear')[0,0]*(.9-.35*t)+V.clamp(0,6)
        H,C,L,B=march(d,S,(0,1.55,3.9,3.9),9,2.4,tilt=.25);r.append(down(torch.stack([norm(B,.05,.9),C,norm(L,.05,.9)])))
    return r
def muzzle():
    r=[]
    for f in(2,3,4,5):
        g=load('muzzle',f);H,C,L,B=march(g['d'],(2,2,3),(0,1.35,1.6,2.7),2,1,g['f'].clamp(0,1.)**1.5,5,tilt=.1);r.append(down(torch.stack([H,C,norm(L,.05,.95)])))
    return r
N=dict(blast=24,column=8,flame=16,smoke=16,dust=12,muzzle=4)
for k in N:
    try: F+=globals()[k]() if k in kinds else blank(N[k])
    except FileNotFoundError as e: print('missing',k,e);F+=blank(N[k])
    a=torch.stack(F[-N[k]:]);print(k,[round(float(a[:,c].max()),2) for c in range(3)],[round(float(x[1].mean()),3) for x in a])
A=torch.cat([torch.cat(F[r*8:r*8+8],2) for r in range(10)],1).clamp(0,1);im=Image.fromarray((A.permute(1,2,0).cpu().numpy()*255+.5).astype('uint8'));im.save(out,quality=90,method=6);im.save(out+'.png')
# Preview in colour on grey, lit from above with a fire below.
a=np.asarray(im).astype(float)/255;h,c,l=a[...,0:1],a[...,1:2],a[...,2:3];n=FS;fm=np.ones_like(h);fm[3*n:4*n]=0;fm[6*n:9*n]=0;fm[9*n:,:4*n]=0
hh=h*fm;bl=h*(1-fm);fire=np.array([1,.2,.028])*hh*hh*2+np.array([1,.43,.085])*np.clip((hh-.3)/.55,0,1)*1.25+np.array([.7,.72,.5])*np.clip((hh-.74)/.26,0,1)*1.15
o=.22*(1-c)+c*(l*l*np.array([.5,.5,.52])+.03)*(1-np.clip(hh*3,0,1))+bl*bl*c*np.array([.7,.3,.08])*.6+fire;o=o/(1+o*.35);Image.fromarray((np.clip(o,0,1)**.7*255).astype('uint8')).save(out+'.jpg',quality=85)
