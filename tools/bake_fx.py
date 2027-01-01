# Bakes web/art/fx.webp (8x8 flipbook: 32 blast, 16 flame, 16 smoke frames) by marching through billowing noise volumes on the GPU.
# Red = heat, green = cover, blue = light from above. Usage: python3 tools/bake_fx.py out.webp [frame size]
import torch,sys,math
import torch.nn.functional as Fn
from PIL import Image
D='cuda';N=288;out=sys.argv[1];FS=int(sys.argv[2]) if len(sys.argv)>2 else 192
ax=(torch.arange(N,device=D).float()+.5)/N*2-1;az=(torch.arange(N//2,device=D).float()+.5)/N*4-1;Z,Y,X=torch.meshgrid(az,ax,ax,indexing='ij')
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(((x-a)/(b-a)).clamp(0,1))
def lat(seed,P): g=torch.Generator(D).manual_seed(seed);v=torch.randn(P,P,P,3,device=D,generator=g);return v/v.norm(dim=-1,keepdim=True)
LA={}
# Gradient noise that repeats every P steps.
def pn(x,y,z,seed,P=16):
    G=LA.setdefault((seed,P),lat(seed,P));fx,fy,fz=x.floor(),y.floor(),z.floor();a,b,c=x-fx,y-fy,z-fz;ix,iy,iz=fx.long(),fy.long(),fz.long();q=lambda t:t*t*t*(t*(t*6-15)+10);u,v,w=q(a),q(b),q(c);r=0
    for i in(0,1):
        for j in(0,1):
            for k in(0,1):
                g=G[(iz+k)%P,(iy+j)%P,(ix+i)%P];r=r+(g[...,0]*(a-i)+g[...,1]*(b-j)+g[...,2]*(c-k))*(u if i else 1-u)*(v if j else 1-v)*(w if k else 1-w)
    return r
def billow(x,y,z,seed,octs): s=0;t=0;f=1.;a=1.;r=[];[r.append(pn(x*2**o+o*5.3,y*2**o+o*1.7,z*2**o,seed+o).abs()*2) for o in range(octs)];return sum(q*.5**o for o,q in enumerate(r))/sum(.5**o for o in range(octs))
def shot(d,T,kd,sk=.16,ao=1.):
    dz=4./N;dd=d*kd*dz;a=torch.exp(-torch.cumsum(dd,0));tr=torch.cat([torch.ones_like(a[:1]),a[:-1]]);w=tr*(1-torch.exp(-dd));cov=w.sum(0);dy=2./N*kd
    sh=torch.exp(-torch.flip(torch.cumsum(torch.flip(d,[1]),1),[1])*dy*sk)*.8+torch.exp(-torch.cumsum(d,2)*dy*sk)*.2;sh=sh*ao;lum=(w*sh).sum(0)/(cov+1e-3);heat=(w*T).sum(0)
    im=torch.flip(torch.stack([heat,cov,lum]),[1]);return Fn.interpolate(im[None],size=(FS,FS),mode='area')[0].clamp(0,1)
frames=[]
# Blast: a ball of cauliflower billows. The creases stay hot while the outer skin turns to soot, then it all frays away.
def ball(R,seed,t,roll,fray,octs=5,bump=.62,freq=2.3):
    yy=Y-.06*t;r=(X*X+yy*yy*1.06+Z*Z).sqrt()+1e-4;q=freq/R*.62;s=roll/r;b=billow(X*q-X*s+3.1,yy*q-yy*s-t*.5,Z*q-Z*s+7.7,seed,octs);big=pn(X/R*.9+1.3,yy/R*.9+t*.3,Z/R*.9+4.4,seed+40)
    rd=R*(.66+bump*b*1.1+.34*big);e=(rd-r)/R
    if fray>0: e=e-fray*(.10+1.15*pn(X*5+2,yy*5-t*1.5,Z*5+9,seed+50).abs()*2*.6+.5*pn(X*2.2,yy*2.2-t,Z*2.2,seed+51).abs()*2)
    return e,b
edge=sm(1.,.88,(X*X+Y*Y).sqrt())
for f in range(32):
    t=f/31;R=.25+.67*(1-math.exp(-t*6.5));e,b=ball(R,5,t,.10+.5*t,max(.10,(t-.34)*.95));d=sm(0,.10+.25*t,e)*edge;k=(b/.62).clamp(0,1.4)
    T=(1.35-1.0*t-(.15+min(t*3.8,1.75))*k**1.1).clamp(0,1)*(1-sm(.50,.86,torch.tensor(t)).item());frames.append(shot(d*(1-.45*t),T,30-12*t))
# Fire: three tongues, torn by noise that climbs through them. The climb repeats after 16 frames.
yu=(Y+1)/2
for f in range(16):
    p=f/16;F=0
    for i,(cx,hh,ww) in enumerate(((.02,1.0,.44),(-.36,.60,.30),(.38,.74,.29))):
        y=(yu-.03)/hh;yc=y.clamp(0,1);sway=(pn(yu*2.2-p*4+i*1.3,yu*0+i*2.1+.4,yu*0+.3,60+i,4)*.95+.25*pn(yu*5-p*8,yu*0+i+.4,yu*0+.6,70+i,8))*yc**.8;x=X-cx*(.25+.75*sm(0,.42,yu))*(1-.30*yc)-sway*.62;w=ww*(.62+.38*(yc/.20).clamp(0,1)**.8)*(1-yc)**.55*(1-.25*yc)+.004
        n=pn(x*4.6+i*3,yu*3.4-p*8,Z*4.6,80+i,8)+.55*pn(x*9+i,yu*6.4-p*16,Z*9,85+i,8)+.28*pn(x*18,yu*12-p*32,Z*18,88+i,16);F=torch.maximum(F if i else torch.zeros_like(X),(1-(x*x+Z*Z).sqrt()/w+n*(.35+2.1*yc)-.42*yc)*sm(-.02,.16,y)*sm(1.12,.88,y))
    F=F.clamp(0,1.2);d=sm(0,.35,F);h=1-torch.exp(-(F*d).sum(0)*4./N*(8.5-2.5*yu[0]));h=h*(1.04-.40*yu[0]);cov=1-torch.exp(-d.sum(0)*4./N*4);frames.append(Fn.interpolate(torch.flip(torch.stack([h,cov,cov*0+.5]),[1])[None],size=(FS,FS),mode='area')[0].clamp(0,1))
# Smoke
for f in range(16):
    t=f/15;R=.78+.26*(1-math.exp(-t*2.6));e,b=ball(R,21,t*.8,.25*t,.34+.55*t,5,.62,2.3);d=sm(-.04,.62,e)*sm(1.,.55,(X*X+Y*Y).sqrt());frames.append(shot(d,d*0,8-4*t,.34,.45+.55*(b/.55).clamp(0,1)))
A=torch.cat([torch.cat(frames[r*8:r*8+8],2) for r in range(8)],1)
im=Image.fromarray((A.permute(1,2,0).cpu().numpy()*255+.5).astype('uint8'));im.save(out,quality=86,method=6);im.save(out+'.png')
# Preview in colour on grey
import numpy as np
a=np.asarray(im).astype(float)/255;h,c,l=a[...,0:1],a[...,1:2],a[...,2:3];fire=np.concatenate([np.clip(h*2.6,0,1)**1.0,np.clip(h*1.9-.35,0,1)**1.2,np.clip(h*1.8-.95,0,1)],2);o=(.25*(1-c)+c*l*np.array([.45,.44,.43])*(1-np.clip(h*2,0,1))+fire*1.0).clip(0,1);Image.fromarray((o*255).astype('uint8')).resize((1152,1152)).save(out+'.jpg',quality=85)
