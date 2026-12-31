# Bakes web/art/fx.webp (8x8 flipbook: 32 blast, 16 flame, 16 smoke frames) from a small 3D gas simulation on the GPU.
# Red = heat, green = cover, blue = light from above. Usage: python3 tools/bake_fx.py out.webp [frame size]
import torch,sys,math
import torch.nn.functional as Fn
from PIL import Image
D='cuda';N=176;out=sys.argv[1];FS=int(sys.argv[2]) if len(sys.argv)>2 else 192
ax=torch.arange(N,device=D).float();Z,Y,X=torch.meshgrid(ax,ax,ax,indexing='ij');G=torch.stack([X,Y,Z])
k=torch.fft.fftfreq(N,device=D)*2*math.pi;kz,ky,kx=torch.meshgrid(k,k,torch.fft.rfftfreq(N,device=D)*2*math.pi,indexing='ij');K2=(kx*kx+ky*ky+kz*kz);K2[0,0,0]=1
def noise(seed,octs=((8,1.),(16,.5),(32,.25),(64,.13)),c=1):
    g=torch.Generator(D).manual_seed(seed);v=0
    for f,a in octs: v=v+a*Fn.interpolate(torch.randn(1,c,f,f,f,device=D,generator=g),size=(N,N,N),mode='trilinear',align_corners=False)[0]
    return v[0] if c==1 else v
def samp(f,p): return Fn.grid_sample(f[None],(p.permute(1,2,3,0)/(N-1)*2-1)[None],mode='bilinear',padding_mode='border',align_corners=True)[0]
def adv(f,u,dt):
    u=u.clamp(-5,5)
    a=samp(f,G-u*dt);b=samp(a,G+u*dt);r=a+.5*(f-b);lo=-Fn.max_pool3d(-f[None],3,1,1)[0];hi=Fn.max_pool3d(f[None],3,1,1)[0];return torch.maximum(torch.minimum(r,samp(hi,G-u*dt)),samp(lo,G-u*dt))
def proj(u,S=None):
    U=torch.fft.rfftn(u,dim=(1,2,3));d=kx*U[0]+ky*U[1]+kz*U[2]
    if S is not None: d=d+1j*torch.fft.rfftn(S)
    q=d/K2;return torch.fft.irfftn(torch.stack([U[0]-kx*q,U[1]-ky*q,U[2]-kz*q]),s=(N,N,N),dim=(1,2,3))
def grad(f): return torch.stack([(torch.roll(f,-1,2)-torch.roll(f,1,2))/2,(torch.roll(f,-1,1)-torch.roll(f,1,1))/2,(torch.roll(f,-1,0)-torch.roll(f,1,0))/2])
def swirl(u,e):
    gx,gy,gz=grad(u[0]),grad(u[1]),grad(u[2]);w=torch.stack([gz[1]-gy[2],gx[2]-gz[0],gy[0]-gx[1]]);n=grad(w.norm(dim=0));n=n/(n.norm(dim=0)+1e-4);return e*torch.linalg.cross(n,w,dim=0)
def shot(d,T,kd,ke,zx=1.,zy=1.,cy=.5):
    dd=d*kd;a=torch.exp(-torch.cumsum(dd,0));tr=torch.cat([torch.ones_like(a[:1]),a[:-1]]);w=tr*(1-torch.exp(-dd))
    # light from above and a little from the left; y is up
    sh=torch.exp(-torch.flip(torch.cumsum(torch.flip(dd,[1]),1),[1])*.55)*.75+torch.exp(-torch.cumsum(dd,2)*.55)*.25
    cov=w.sum(0);lum=(w*sh).sum(0)/(cov+1e-3);we=tr*(1-torch.exp(-(T*ke)));heat=((we*T).sum(0)/(we.sum(0)+.02))*torch.clamp(we.sum(0)*1.3,0,1)
    im=torch.stack([heat,cov,lum]);im=torch.flip(im,[1]);w2=int(N*zx/2);h2=int(N*zy/2);c2=int(N*(1-cy));im=im[:,max(0,c2-h2):c2+h2,N//2-w2:N//2+w2];return Fn.interpolate(im[None],size=(FS,FS),mode='area')[0].clamp(0,1)
R=((X-N/2)**2+(Y-N*.44)**2+(Z-N/2)**2).sqrt();rim=torch.clamp((N*.5-((X-N/2)**2+(Y-N/2)**2+(Z-N/2)**2).sqrt())/(N*.09),0,1);box=torch.clamp((N*.40-((X-N/2)**2+(Y-N*.52)**2).sqrt())/(N*.07),0,1);tube=torch.clamp((N*.27-(X-N/2).abs())/(N*.06),0,1)*torch.clamp((N*.97-Y)/(N*.12),0,1)
frames=[]
# Blast
n=noise(3,((7,1.),(14,.55),(28,.3)));u=noise(9,((6,1.),(12,.8),(24,.5)),3)*.5;core=torch.sigmoid((N*.135+n*N*.036-R)*.6);d=core.clone();T=core*1.0;src=core
for f in range(32):
    for q in range(4):
        dt=.5;st=f*4+q;push=math.exp(-st/7.)*.85;S=T*push;u=proj(u+swirl(u,.2)*dt*.5+torch.stack([X*0,T*.10-d*.006,X*0])*dt,S)
        u=u*.988;u=adv(u,u,dt);d=adv(d[None],u,dt)[0]*(1-.0018);T=adv(T[None],u,dt)[0]
        T=(T-dt*(.004+.012*T*T*min(1,st/20)+.007*(st>40))).clamp(0,1);d=(d+T*.02*(st<60)).clamp(0,3)
    frames.append(shot(d*box,T*box,.2,.17,.8,.8,.52))
print('blast',float(d.max()),float(u.abs().max()))
# Flame: a steady burner, looped by fading its end into its start
u=torch.zeros(3,N,N,N,device=D);d=torch.zeros(N,N,N,device=D);T=d.clone();seq=[];base=torch.exp(-(((X-N/2)/(N*.125))**2+((Z-N/2)/(N*.11))**2+((Y-N*.13)/(N*.05))**2)*1.3)
for f in range(74):
    for q in range(3):
        dt=.6;s=noise(100+(f*3+q)//4,((8,1.),(16,.8)));b=(base*(1+.9*s)).clamp(0,1);T=torch.maximum(T,b);d=torch.maximum(d,b*.6)
        u=u+swirl(u,.18)*dt*.5+torch.stack([X*0,T*.30,X*0])*dt;u[0]+=(s*.10*T+(-(X-N/2)/N*.22*T))*dt;u[2]+=-(Z-N/2)/N*.22*T*dt;u=proj(u)*.985;u=adv(u,u,dt);d=adv(d[None],u,dt)[0]*.955;T=(adv(T[None],u,dt)[0]-dt*(.010+.034*Y/N)).clamp(0,1)
    if f>=50: seq.append(shot(d*tube,T*tube,.07,.2,.54,1.,.5))
for i in range(16): w=max(0,(i-7)/8.);frames.append(seq[i+8]*(1-w)+w*seq[i-8] if i>7 else seq[i+8])
# Smoke
n=noise(21);u=noise(33,((5,1.),(10,.8),(20,.5)),3)*.9;d=torch.sigmoid((N*.20+n*N*.075-R)*.35)*(.8+.4*noise(5));d=d.clamp(0,2);u=proj(u)
for f in range(16):
    for q in range(4):
        dt=.6;u=proj(u+swirl(u,.16)*dt*.5+torch.stack([X*0,d*.035,X*0])*dt,d*.012*math.exp(-f/5.));u=u*.99;u=adv(u,u,dt);d=adv(d[None],u,dt)[0]*.998
    frames.append(shot(d*rim,d*0,.13,.1,.94,.94,.5))
A=torch.cat([torch.cat(frames[r*8:r*8+8],2) for r in range(8)],1)
im=Image.fromarray((A.permute(1,2,0).cpu().numpy()*255+.5).astype('uint8'));im.save(out,quality=88,method=6);im.save(out+'.png')

# Preview in colour on grey
import numpy as np
a=np.asarray(im).astype(float)/255;h,c,l=a[...,0:1],a[...,1:2],a[...,2:3];fire=np.concatenate([np.clip(h*2.6,0,1)**1.0,np.clip(h*1.9-.35,0,1)**1.2,np.clip(h*1.8-.95,0,1)],2);o=(.25*(1-c)+c*l*np.array([.45,.44,.43])+fire*1.0).clip(0,1);Image.fromarray((o*255).astype('uint8')).resize((1152,1152)).save(out+'.jpg',quality=85)
