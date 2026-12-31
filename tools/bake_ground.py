# Bakes web/art/ground.webp: five tiling ground materials (dirt, gravel, dead grass, asphalt, trodden mud), brightness on the left, height on the right.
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
roll=lambda v,dx,dy:torch.roll(v,(dy,dx),(0,1))
cav=lambda h,k:ss(-.02,.10,roll(h,-k,-k)-h)  # shade cast by what stands towards one corner, so relief survives when seen small
def lines(cell,w,wid,mask):a,b,c=cells(cell,.9,w);return (1-ss(.3*wid,wid,b-a))*mask,c
def strokes(m,x,y,an,cu,ln,z,val,H,V,n=30,w=2,fade=.65):  # short curves, highest wins
    for t in range(n):
        q=t/(n-1);A=an+cu*q;x=x+torch.cos(A)*ln/n;y=y+torch.sin(A)*ln/n
        for ox,oy,wf in((0,0,1.),(1,0,.93),(0,1,.93),(1,1,.9))[:w+1]:
            id=((y*N+oy).long()%N)*N+(x*N+ox).long()%N;hh=z*(1-fade+fade*q)*wf;H.scatter_reduce_(0,id,hh,'amax');win=(H[id]-hh).abs()<1e-6;V[id[win]]=(val+.16*q)[win]
def twigs(m,l0,l1,v0,v1):
    H=torch.zeros(N*N,device=D);V=H.clone();strokes(m,rnd(m),rnd(m),rnd(m)*6.283,(rnd(m)-.5)*.9,l0+rnd(m)*(l1-l0),.6+.4*rnd(m),v0+(v1-v0)*rnd(m),H,V,60,3,0.);return H.view(N,N),V.view(N,N)
# Dirt: crusted clods with drying cracks, scattered stones and twigs
w=[fbm(4,60,1.2)*.2,fbm(4,60,1.2)*.2];dry=ss(.1,1.1,fbm(2,7,1.));k1,cl=lines(17,w,.10,dry);h=fbm(3,30,1.5)*.16+fbm(14,200,1.)*.07-k1*.22;a,i=stones(15,.16,.34);b,j=stones(40,.26,.46);c,k=stones(110,.35,.5);h0=h;h=h+a*.62+b*.30+c*.10;tw,tv=twigs(130,.03,.09,.25,.75)
l=.5+fbm(3,16,1.2)*.075+fbm(16,120,.9)*.06-k1*.24+dry*(cl-.5)*.09+(a>0)*(.10+(i-.4)*.34)+(b>0)*(.05+(j-.45)*.34)+(c>0)*(k-.5)*.16;l=l-cav(h,5)*.20-cav(h,12)*.08;l=torch.where(tw>0,tv,l);h=h+tw*.12;L.append((l,h))
# Rubble and gravel: from fist to brick, with sand showing between
a,i=stones(19,.42,.60);b,j=stones(41,.62,.62);c,k=stones(95,.8,.62);sand=fbm(3,18,1.2)*.05;h=torch.maximum(torch.maximum(a*.72,b*.44),c*.2+sand)+fbm(60,500,.6)*.012;top=torch.where(a*.72>=torch.maximum(b*.44,c*.2+sand),i,torch.where(b*.44>c*.2+sand,j,.35+.3*k))
l=.30+h*.42+(top-.5)*.36+fbm(40,300,.5)*.03-cav(h,4)*.22-cav(h,10)*.10;L.append((l,h))
# Dead grass: tufts of blades leaning out from their hearts
m=560;tx=rnd(m);ty=rnd(m);cl=fbm(3,9,1.);ok=cl[(ty*N).long(),(tx*N).long()]>-1.0+rnd(m)*.8;tx=tx[ok];ty=ty[ok];m=len(tx);sz=.55+.75*rnd(m);tb=rnd(m);q=torch.arange(m*150,device=D)%m;M=len(q);an=rnd(M)*6.283;H=torch.zeros(N*N,device=D);V=H.clone();r0=rnd(M)*.012*sz[q]
strokes(M,tx[q]+torch.cos(an)*r0,ty[q]+torch.sin(an)*r0,an+(rnd(M)-.5)*.8,(rnd(M)-.5)*1.8,(.010+rnd(M)*.021)*sz[q],(.35+.65*rnd(M))*(.6+.4*sz[q]/1.3),.20+.30*tb[q]+.32*rnd(M),H,V,34,3,.45)
m=9000;strokes(m,rnd(m),rnd(m),rnd(m)*6.283,(rnd(m)-.5)*2,.006+rnd(m)*.014,.1+.3*rnd(m),.30+.35*rnd(m),H,V,24,2)
H=H.view(N,N);V=V.view(N,N);b,j=stones(44,.12,.42);soil=.27+fbm(6,200,.9)*.06+(b>0)*.22*j;l=torch.where(H>0,V*(.42+.62*H),soil);h=torch.where(H>0,.18+H*.8,b*.2)+fbm(6,60,1.2)*.04;l=l-cav(h,6)*.13;L.append((l,h))
# Asphalt: aggregate, wear, wide cracks, crazed patches, tar seams and holes down to the gravel
a,b,c=cells(210,.95);agg=(1-a*1.3).clamp(0,1);w=[fbm(3,60,1.3)*.22,fbm(3,60,1.3)*.22];mask=ss(-.9,.2,fbm(2,8,1.));cr,_=lines(4,w,.050,mask);cr2,cc=lines(9,w,.075,ss(-.1,.7,fbm(2,8,1.)));bad=ss(.35,1.0,fbm(2,7,1.2));cr3,cd=lines(27,w,.16,bad);tar,_=lines(3,[fbm(3,20,1.4)*.10,fbm(3,20,1.4)*.10],.075,ss(.0,.3,fbm(2,5,1.)));crk=torch.maximum(torch.maximum(cr,cr2*.9),cr3*.9);hole=ss(1.45,1.62,fbm(3,14,1.5)+bad*.45)
rim=(ss(1.25,1.45,fbm(3,14,1.5))*0);gs,gi=stones(46,.8,.6);l=.50+(c-.5)*.17*agg+fbm(3,24,1.2)*.065+fbm(30,200,.7)*.03+bad*(cd-.5)*.16+ss(.1,.7,fbm(2,6,1.))*.05-tar*.20-crk*.44;l=l*(1-hole)+hole*(.33+gs*.30+(gi-.5)*.22)
h=.55+agg*.04+fbm(4,50,1.3)*.025+tar*.04-crk*.40+bad*(cd-.5)*.05-hole*.34+hole*gs*.22;l=l-cav(h,5)*.16*hole+ss(.03,.2,roll(h,4,4)-h)*0;L.append((l,h))
# Trodden mud: wheel tracks with tread, boot prints, hollows that hold water, litter
sw=fbm(2,4,1.)*.010;h=fbm(3,24,1.4)*.10+fbm(20,200,1.)*.045;l=.52+fbm(3,20,1.2)*.05+fbm(20,160,.8)*.045
for (u,v,at,s) in((xx,yy,.18,1.),(xx,yy,.335,1.),(yy,xx,.62,.8),(yy,xx,.775,.8)):
    e=((v-at-.012*torch.sin(6.283*u)-sw+.5)%1-.5).abs();band=1-ss(.022,.032,e);ridge=(ss(.030,.038,e)*(1-ss(.040,.060,e)));tread=ss(.35,.6,((u*46+e*38)%1-.5).abs()*2);gap=ss(-1.2,-.2,fbm(2,9,1.));h=h*(1-band*.6*gap)-band*(.16+.13*tread)*s*gap+ridge*.13*s*gap;l=l-band*(.07+.17*tread)*s*gap+ridge*.12*s*gap
def boots(n):
    P=torch.zeros(N,N,device=D)
    for q in range(n):
        x0,y0,a0=[float(v) for v in rnd(3)];a0*=6.283
        for st in range(7):
            sx=x0+math.cos(a0)*st*.062+math.sin(a0)*.011*(1 if st%2 else -1);sy=y0+math.sin(a0)*st*.062-math.cos(a0)*.011*(1 if st%2 else -1);R=40;cx=int(sx*N);cy=int(sy*N);j=torch.arange(-R,R,device=D);Y,X=torch.meshgrid(j,j,indexing='ij');u=(X*math.cos(a0)+Y*math.sin(a0))/N;v=(-X*math.sin(a0)+Y*math.cos(a0))/N
            sole=((u-.005)/.0125)**2+(v/.0065)**2;heel=((u+.0125)/.0065)**2+(v/.0058)**2;f=(1-ss(.6,1.1,torch.minimum(sole,heel)))*(.7+.3*torch.sin(u*N*1.1));iy=(cy+Y)%N;ix=(cx+X)%N;P[iy,ix]=torch.maximum(P[iy,ix],f)
    return P
bt=boots(46);h=h-bt*.24;l=l-bt*.22;hol=ss(.9,1.7,fbm(3,10,1.5));h=h-hol*.22;l=l-hol*.07;b,j=stones(38,.13,.45);h=h+b*.26;l=l+(b>0)*(.04+(j-.4)*.36);tw,tv=twigs(90,.02,.07,.20,.95);l=torch.where(tw>0,tv,l-cav(h,5)*.20);h=h+tw*.1;L.append((l,h))
rows=[]
for l,h in L:
    l=flat(l);l=(l-l.mean())*1.0+.5;h=flat(h);lo=torch.quantile(h.flatten()[::7],.002);hi=torch.quantile(h.flatten()[::7],.998);h=(h-lo)/(hi-lo);rows.append(torch.cat([l,h],1).clamp(0,1))
im=Image.fromarray((torch.cat(rows).cpu().numpy()*255+.5).astype('uint8')).resize((T*2,T*len(L)),Image.LANCZOS)
im.save(out,quality=int(sys.argv[3]) if len(sys.argv)>3 else 68,method=6);import os;print(im.size,os.path.getsize(out),[float(r[:,:N].std()) for r in rows]);
v=Image.new('L',(T*len(L),T*2))
for i in range(len(L)):v.paste(im.crop((0,T*i,T,T*i+T)).convert('L'),(T*i,0));v.paste(im.crop((0,T*i,T,T*i+T)).convert('L').resize((T//4,T//4),Image.BOX).resize((T,T),0),(T*i,T))
v.resize((2000,800),Image.LANCZOS).save(out+'.jpg',quality=85)
