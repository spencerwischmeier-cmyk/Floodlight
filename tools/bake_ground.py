# Bakes web/art/ground.webp: four tiling ground materials (dirt, gravel, dead grass, asphalt), brightness on the left, height on the right.
# Usage: python3 tools/bake_ground.py out.webp [tile size]
import torch,sys,math
from PIL import Image
D='cuda';N=1024;g=torch.Generator(D).manual_seed(7);out=sys.argv[1];T=int(sys.argv[2]) if len(sys.argv)>2 else 768
rnd=lambda *s:torch.rand(*s,device=D,generator=g)
fy=torch.fft.fftfreq(N,device=D)[:,None]*N;fx=torch.fft.rfftfreq(N,device=D)[None]*N;fr=(fx*fx+fy*fy).sqrt()
def fbm(lo,hi,p=1.):  # tiling band-limited noise, unit spread
    f=torch.fft.rfft2(torch.randn(N,N,device=D,generator=g))*torch.where((fr>=lo)&(fr<=hi),1/fr.clamp(min=1)**p,0*fr);v=torch.fft.irfft2(f,s=(N,N));return v/v.std()
yy,xx=torch.meshgrid(torch.arange(N,device=D).float()/N,torch.arange(N,device=D).float()/N,indexing='ij')
def cells(n,jit=.9,warp=None):  # tiling cells: nearest and second distance, plus a random number per cell
    px=rnd(n,n)*jit+(1-jit)/2;py=rnd(n,n)*jit+(1-jit)/2;ids=rnd(n,n);x=xx*n;y=yy*n
    if warp is not None: x=x+warp[0];y=y+warp[1]
    ix=x.floor();iy=y.floor();a=torch.full((N,N),9.,device=D);b=a.clone();c=a.clone()
    for j in(-1,0,1):
        for i in(-1,0,1):
            u=((ix+i)%n).long();v=((iy+j)%n).long();d=((ix+i+px[v,u]-x)**2+(iy+j+py[v,u]-y)**2).sqrt();b=torch.where(d<a,a,torch.minimum(b,d));c=torch.where(d<a,ids[v,u],c);a=torch.minimum(a,d)
    return a,b,c
ss=lambda a,b,x:((x-a)/(b-a)).clamp(0,1)**2*(3-2*((x-a)/(b-a)).clamp(0,1))
def stones(n,keep,size=.55,w=.12):
    a,b,c=cells(n,.85,[fbm(8,90)*w,fbm(8,90)*w]);r=size*(.45+.55*((c*7.3)%1));h=(1-(a/r)**2).clamp(0,1).sqrt()*(c<keep);return h,(c*13.7)%1
def flat(v,k=5):  # take out slow drift so repeats do not show from far away
    f=torch.fft.rfft2(v);f=torch.where((fr>0)&(fr<k),f*0.25,f);return torch.fft.irfft2(f,s=(N,N))
L=[]
# Dirt: clods, grit and a few stones
h=fbm(4,40,1.4)*.12+fbm(20,400,1.)*.07;a,i=stones(26,.22,.42);b,j=stones(70,.35,.5);c,k=stones(150,.4,.5);h=h+a*.38+b*.2+c*.08
l=.5+fbm(5,60,1.2)*.05+fbm(60,500,.4)*.045+(a>0)*(i-.35)*.22+(b>0)*(j-.45)*.22+(c>0)*(k-.5)*.12-ss(.0,.25,-h)*.12;L.append((l,h))
# Gravel
a,i=stones(34,.75,.62);b,j=stones(62,.9,.62);c,k=stones(120,1.,.62);h=torch.maximum(torch.maximum(a*.55,b*.36),c*.2)+fbm(60,500,.6)*.015;top=torch.where(a*.55>=torch.maximum(b*.36,c*.2),i,torch.where(b*.36>c*.2,j,k))
l=.30+h*.5+(top-.5)*.30+fbm(60,500,.3)*.03;L.append((l,h))
# Dead grass: blades drawn as short curves, highest wins
m=70000;x=rnd(m);y=rnd(m);an=rnd(m)*6.283;cu=(rnd(m)-.5)*2.2;ln=(.010+rnd(m)*.022);z=rnd(m);sh=rnd(m);clump=fbm(5,22,1.);H=torch.zeros(N*N,device=D);V=torch.zeros(N*N,device=D)
ok=clump[(y*N).long()%N,(x*N).long()%N]>-.9+rnd(m)*.9;x,y,an,cu,ln,z,sh=[q[ok] for q in(x,y,an,cu,ln,z,sh)]
for t in range(30):
    q=t/29;A=an+cu*q;x=x+torch.cos(A)*ln/30;y=y+torch.sin(A)*ln/30
    for ox,oy,wf in((0,0,1.),(1,0,.93),(0,1,.93)):
        id=((y*N+oy).long()%N)*N+(x*N+ox).long()%N;hh=(.25+.75*z)*(.35+.65*q)*wf;code=hh*(1 if True else 0);H.scatter_reduce_(0,id,hh,'amax');win=(H[id]-hh).abs()<1e-6;V[id[win]]=(.28+.55*sh+.18*q)[win]
H=H.view(N,N);V=V.view(N,N);soil=.25+fbm(10,300,.8)*.05;l=torch.where(H>0,V*(.55+.45*H),soil);h=H*.55+fbm(6,60,1.2)*.05;L.append((l,h))
# Asphalt: aggregate, wear and cracks
a,b,c=cells(230,.95);agg=(1-a*1.3).clamp(0,1);w=[fbm(4,60,1.2)*.16,fbm(4,60,1.2)*.16];p,q,o=cells(6,.9,w);ed=q-p;mask=ss(-.35,.5,fbm(3,14,1.));cr=(1-ss(.0,.022,ed))*mask;p2,q2,o2=cells(19,.9,w);cr2=(1-ss(.0,.045,q2-p2))*ss(.55,1.3,fbm(3,12,1.));crk=torch.maximum(cr,cr2*.8);hole=ss(1.25,1.9,fbm(4,16,1.4))
gs,gi=stones(80,.8,.6);l=.46+(c-.5)*.24*agg+fbm(5,80,1.1)*.035-crk*.38;l=l*(1-hole)+hole*(.40+gs*.22+(gi-.5)*.15);h=.5+agg*.05+fbm(6,60,1.3)*.02-crk*.38-hole*.28+hole*gs*.18;L.append((l,h))
rows=[]
for l,h in L:
    l=flat(l);l=(l-l.mean())*1.0+.5;h=flat(h);lo=torch.quantile(h.flatten()[::7],.002);hi=torch.quantile(h.flatten()[::7],.998);h=(h-lo)/(hi-lo);rows.append(torch.cat([l,h],1).clamp(0,1))
im=Image.fromarray((torch.cat(rows).cpu().numpy()*255+.5).astype('uint8')).resize((T*2,T*4),Image.LANCZOS)
im.save(out,quality=72,method=6);import os;print(im.size,os.path.getsize(out),[float(r[:,:N].std()) for r in rows]);im.crop((0,0,T*2,T*4)).resize((1100,2200)).save(out+'.jpg',quality=85)
