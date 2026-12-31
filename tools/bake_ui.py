# The console kit of the interface: worn steel, bevelled frames with screws and an instrument glass, all made from noise. python3 tools/bake_ui.py [preview.jpg]
import numpy as np,os,sys
from PIL import Image
from scipy.ndimage import gaussian_filter as G
O=os.path.join(os.path.dirname(__file__),'../web/art/ui');os.makedirs(O,exist_ok=True);R=np.random.default_rng(7)
def tile(n,s,a=1.0):return G(R.standard_normal((n,n)),(s,s*a),mode='wrap')
def norm(x):x=x-x.min();return x/x.max()
def steel(n):                                                   # tileable: brushed grain, stains, scratches, chipped paint
    g=norm(tile(n,.5,14))*.5+norm(tile(n,1.2,30))*.5;st=norm(tile(n,18));sc=np.zeros((n,n))
    for _ in range(46):
        x,y,l,a=R.integers(n),R.integers(n),R.integers(8,46),R.normal(0,.5);t=np.arange(l);sc[(y+t*np.sin(a)).astype(int)%n,(x+t*np.cos(a)).astype(int)%n]+=R.uniform(.3,1)
    sc=G(sc,.45,mode='wrap');chip=np.clip((norm(tile(n,3.2))-.70)*9,0,1)*np.clip((st-.45)*4,0,1)
    v=.72+.30*(g-.5)+.34*(st-.5)+.45*sc;c=np.stack([v*30,v*37,v*31],-1);rust=np.stack([62*v,42*v,26*v],-1);return c*(1-chip[...,None]*.55)+rust*chip[...,None]*.55
S=steel(256);Image.fromarray(np.clip(S,0,255).astype(np.uint8)).save(O+'/steel.webp',quality=82)
def frame(name,n,w,screw,tone,rim):                             # nine-slice frame, twice its drawn size; the middle stays clear
    y,x=np.mgrid[0:n,0:n]+.5;d=np.minimum.reduce([x,y,n-x,n-y]);cut=14.0 if screw else 8.0;d=np.minimum(d,((x+y)-cut)/1.414);d=np.minimum(d,((n-x+n-y)-cut)/1.414);d=np.minimum(d,((n-x+y)-cut*(1.9 if screw else 2.2))/1.414);d=np.minimum(d,((x+n-y)-cut)/1.414)
    T=np.tile(steel(256),(1,1,1))[:n,:n]/33*np.array(tone);a=np.clip(d+.5,0,1)*np.clip(w-d+.5,0,1)
    up=(y<n/2)|(x<n*.0);lx=np.where(np.minimum(y,n-y)<np.minimum(x,n-x),np.where(y<n/2,1,-1),np.where(x<n/2,.35,-.45))
    e1=np.exp(-((d-1.6)/1.3)**2);e2=np.exp(-((d-(w-1.6))/1.4)**2);v=1+lx*.75*e1-lx*.6*e2;c=T*v[...,None];c+=np.array(rim)[None,None]*(np.exp(-((d-w*.5)/1.1)**2)*.55)[...,None]
    wear=(norm(tile(n,1.6))>.60)*e1*.8;c=c*(1-wear[...,None])+np.array([150,152,138])*wear[...,None]*.75+c*wear[...,None]*.25
    if screw:
        for cx,cy in((w*.9+5,w*.9+5),(n-w*.9-5,n-w*.9-5),(w*.9+5,n-w*.9-5)):
            r=np.hypot(x-cx,y-cy);b=np.clip(7.2-r+.5,0,1);sh=np.clip(9.5-r,0,1)*.75;lit=.75+.5*np.clip(-(x-cx)*.10-(y-cy)*.14,-.6,1);an=.6+cx*.7+cy;slot=np.clip(1.5-abs((x-cx)*np.sin(an)+(y-cy)*np.cos(an)),0,1)*b
            hd=np.array([112,112,100])*lit[...,None]*(1-.75*slot[...,None]);a2=np.maximum(a,np.maximum(b,sh));c=np.where((a2>0)[...,None],c*(1-sh[...,None]),c);c=c*(1-b[...,None])+hd*b[...,None];a=a2
    inn=np.clip(1-(d-w)/ (w*.9),0,1)*(d>=w)*.55;A=np.maximum(a,inn);c=np.where((d>=w)[...,None]&(a<.5)[...,None],0,c)
    Image.fromarray(np.dstack([np.clip(c,0,255),A*255]).astype(np.uint8)).save(f'{O}/{name}.webp',lossless=True,quality=80)
frame('big',160,26,True,(64,63,58),(0,0,0));frame('thin',72,11,False,(60,60,54),(0,0,0));frame('hot',72,11,False,(74,44,34),(150,30,10));frame('gold',72,11,False,(176,112,46),(255,180,60))
# Paint for main buttons: sodium yellow enamel with chips and grime.
n=256;p=.93+.10*(norm(tile(n,14))-.5)+.05*(norm(tile(n,.6,10))-.5);chip=np.clip((norm(tile(n,2.4))-.80)*14,0,1)*np.clip((norm(tile(n,22))-.55)*5,0,1);c=np.stack([p*255,p*188,p*72],-1);c=c*(1-chip[...,None]*.7)+np.array([70,58,34])*chip[...,None]*.7;Image.fromarray(np.clip(c,0,255).astype(np.uint8)).save(O+'/paint.webp',quality=84)
for f in sorted(os.listdir(O)):print(f,os.path.getsize(O+'/'+f))
# Card frames, one per upgrade family: painted steel, chipped at the edges.
for nm,tone,rim in(('guns',(170,98,36),(90,50,0)),('fire',(158,62,30),(90,20,0)),('volt',(62,100,146),(0,40,80)),('base',(88,110,56),(10,50,0)),('loot',(142,118,92),(50,40,10)),('dare',(112,62,140),(50,0,80))):frame('f-'+nm,96,17,False,tone,rim);print('f-'+nm,os.path.getsize(f'{O}/f-{nm}.webp'))
