# Run once after tools/bake_arms.py: makes room for people in the second batch of guns and adds the supply crate and its parachute to the same pack. No Blender needed.
# python3 tools/arms_seats.py <folder with the arms.bin and art-arms.js that bake_arms.py wrote>
# The marksman tower loses the back of its net so that the roof is a manned deck, the vulcan gets a seat, the laser lance a stand at its side, the drone nest a control desk. Where they stand: SEAT in web/crew.js.
import os,sys,re,json,math
import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE);import geo
WEB=HERE+'/../web';SRC=sys.argv[1]
js=open(SRC+'/art-arms.js').read();assert ', x: ' not in js,'already done';M=json.loads(re.search(r'm: (\[\[.*?\]\])',js).group(1));NV=int(re.search(r', i: (\d+)',js).group(1))
os.makedirs('/tmp/arms_in/art',exist_ok=True);open('/tmp/arms_in/art/arms.bin','wb').write(open(SRC+'/arms.bin','rb').read());V,I=geo.read('/tmp/arms_in','arms',NV);V=np.frombuffer(V,np.uint8).reshape(-1,20);I=np.frombuffer(I,'<u2').astype(int)
ends=[m[0] for m in M[1:]]+[NV//20*20];parts=[(V[m[0]//20:e//20],I[m[1]//2:m[1]//2+m[2]].reshape(-1,3)) for m,e in zip(M,ends)]
KEYS='steel dark rust bag bag2 wood crate olive red yellow copper cyan warm lampred jet jetdark wire conc tarp flame tyre white sodium frost mine blade mark bulb'.split();A,H=2048,1280
G=int(re.search(r'\bG = (\d+)|\bG=(\d+)|, G = .*?(\d+)',open(HERE+'/bake_world.py').read()+' G = 4').group(1) or 4)
def suv(k,u,v):
    q=np.stack([(128*(k=='plate')+3+u*122)/256,(131+v*122)/256],-1) if k in('grate','plate') else (np.array([KEYS.index(k)%8,KEYS.index(k)//8])*32+5+np.stack([u,v],-1)*22)/256
    return (np.array([0,1024])+G+np.clip(q,0,1)*(256-2*G))/np.array([A,H])
class Soup:
    def __init__(s,turn=0):s.P=[];s.U=[];s.X=[];s.turn=turn
    def tri(s,P,U,glow,var,ao):s.P.append(P);s.U.append(U);s.X.append([glow,var,ao])
    def quad(s,a,b,c,d,k,glow=0,var=0,ao=.92):U=suv(k,np.array([0,1,1,0.]),np.array([0,0,1,1.]));s.tri([a,b,c],U[[0,1,2]],glow,var,ao);s.tri([a,c,d],U[[0,2,3]],glow,var,ao)
    def box(s,c,d,k,ry=0,**o):  # centre x, bottom y, centre z
        cy,sy=math.cos(ry),math.sin(ry);p=lambda i,j,l:[c[0]+i*d[0]/2*cy-l*d[2]/2*sy,c[1]+j*d[1],c[2]+i*d[0]/2*sy+l*d[2]/2*cy];v=[p(-1,0,-1),p(1,0,-1),p(1,0,1),p(-1,0,1),p(-1,1,-1),p(1,1,-1),p(1,1,1),p(-1,1,1)]
        for a in((4,7,6,5),(3,2,6,7),(1,0,4,5),(2,1,5,6),(0,3,7,4)):s.quad(*[v[i] for i in a],k,**o)
    def pipe(s,a,b,r,k,n=4,**o):
        a,b=np.array(a,float),np.array(b,float);t=(b-a)/np.linalg.norm(b-a);u=np.cross(t,[0,1,0] if abs(t[1])<.9 else [1,0,0]);u/=np.linalg.norm(u);w=np.cross(t,u);R=[[q+r*(math.cos(i/n*6.28318)*u+math.sin(i/n*6.28318)*w) for i in range(n)] for q in(a,b)]
        for i in range(n):j=(i+1)%n;s.quad(R[0][i],R[0][j],R[1][j],R[1][i],k,**o)
    def done(s):
        P=np.array(s.P,float);e=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]);L=np.linalg.norm(e,axis=1);ok=L>1e-9;P,e,L=P[ok],e[ok],L[ok];U=np.array(s.U)[ok];X=np.array(s.X)[ok];N=np.repeat((e/L[:,None])[:,None],3,1)
        r=np.zeros(len(P)*3,np.dtype([('p','<i2',4),('n','i1',4),('u','<u2',2),('a','u1',4)]));q=P.reshape(-1,3);r['p'][:,:3]=np.round(q*1000);r['n'][:,:3]=np.round(N.reshape(-1,3)*127);r['n'][:,3]=127*s.turn;r['u']=np.round(U.reshape(-1,2)*65535);X=np.repeat(X,3,0);low=np.clip((q[:,1]-q[:,1].min())/.5,0,1)
        r['a'][:,0]=np.round(X[:,0]*255);r['a'][:,1]=np.round(X[:,2]*255*(.55+.45*low));r['a'][:,2]=X[:,1];raw,ix=np.unique(r.view('V20'),return_inverse=True);return np.frombuffer(raw.tobytes(),np.uint8).reshape(-1,20),ix.reshape(-1,3)
def join(a,b):return np.concatenate([a[0],b[0]]),np.concatenate([a[1],b[1]+len(a[0])])
def cut(m,f):  # drops the triangles for which f(centre, level) holds
    v,t=m;p=v[:,:6].copy().view('<i2').reshape(-1,3)*.001;k=~f(p[t].mean(1),v[t[:,0],18]);t=t[k];u,ix=np.unique(t,return_inverse=True);return v[u],ix.reshape(-1,3)
for k in(0,9):  # marksman tower: net only over the front, a low plank rail at the back
    m=cut(parts[k],lambda c,l:(c[:,1]>6.5)&(c[:,0]<.3));s=Soup(1)
    for z in(-1.3,1.3):s.pipe([.38,5.9,z],[.38,7.02,z],.05,'wood')
    s.pipe([.38,7.0,-1.5],[.38,7.0,1.5],.04,'wood')
    for z in(-1.5,1.5):s.box([-.6,6.1,z],[1.9,.34,.08],'wood')
    for z in(-1.02,1.02):s.box([-1.55,6.1,z],[.08,.34,1.0],'wood')
    s.box([-.9,5.95,-.95],[.6,.34,.42],'olive',ry=.2);s.box([-.3,5.95,1.0],[.5,.26,.36],'crate',ry=-.15);parts[k]=join(m,s.done())
for k in(1,10):  # vulcan: a seat between the drums, a shield with a sight
    m=cut(parts[k],lambda c,l:(l==2)&(c[:,1]>3.9)&(np.abs(c[:,2])<.3));s=Soup(1)
    s.box([-.78,3.22,0],[.12,.62,.56],'olive');s.box([-.45,3.22,0],[.56,.12,.56],'dark');s.box([.34,3.25,0],[.16,.48,.34],'steel');[s.pipe([.30,3.66,z],[.06,3.82,z],.035,'dark') for z in(-.15,.15)];s.box([.62,3.3,-.36],[.07,.62,.44],'plate');s.box([.62,3.3,.36],[.07,.62,.44],'plate');s.box([.60,3.66,0],[.06,.10,.16],'cyan',glow=.5);parts[k]=join(m,s.done())
for k in(3,12):  # laser lance: a stand for its operator, high enough to look past it
    s=Soup(1);s.box([-1.0,2.36,-1.16],[1.0,.08,.86],'plate');s.pipe([-1.0,1.3,-.55],[-1.0,2.36,-1.1],.07,'steel');s.pipe([-.6,2.0,-.5],[-.6,2.36,-1.0],.06,'steel')
    for x in(-1.46,-.54):s.pipe([x,2.4,-1.54],[x,3.3,-1.54],.035,'yellow')
    for y in(2.85,3.3):s.pipe([-1.46,y,-1.54],[-.54,y,-1.54],.035,'yellow')
    s.pipe([-1.46,2.4,-.78],[-1.46,3.3,-.78],.035,'yellow');s.pipe([-1.46,3.3,-.78],[-1.46,3.3,-1.54],.035,'yellow')
    s.box([-.42,2.44,-1.16],[.16,1.0,.5],'dark');s.box([-.46,3.44,-1.16],[.26,.06,.56],'lampred',glow=.45);[s.pipe([-.42,3.48,-1.14+z],[-.38,3.76,-1.14+z],.035,'steel') for z in(-.15,.15)];parts[k]=join(parts[k],s.done())
for k in(5,14):  # drone nest: a control desk on the corner, in place of the plate that level 3 puts there
    parts[k]=cut(parts[k],lambda c,l:(l==2)&(np.hypot(c[:,0]-1.38,c[:,2]+1.38)<.6));s=Soup(0);s.box([1.08,1.88,-1.08],[.24,1.18,.62],'olive',ry=-math.pi/4);s.box([1.09,3.06,-1.09],[.34,.06,.72],'cyan',glow=.42,ry=-math.pi/4);s.box([1.62,1.86,-.95],[.34,.3,.34],'crate',ry=.5);s.pipe([1.75,1.86,-1.75],[1.75,4.3,-1.75],.03,'steel');s.pipe([1.75,4.3,-1.75],[1.5,4.75,-1.5],.02,'steel');s.box([1.42,1.80,-1.42],[.7,.10,.7],'plate',ry=math.pi/4);parts[k]=join(parts[k],s.done())
def crate():  # two metres on a pallet, straps, corner irons, a white and red mark on every side and a lamp at each corner
    s=Soup(1)
    for z in(-.8,0,.8):s.box([0,0,z],[2.1,.16,.2],'wood')
    s.box([0,.16,0],[2.0,1.35,2.0],'olive');s.box([0,.16,0],[2.06,1.385,.14],'dark')
    for x in(-.55,.55):s.box([x,.16,0],[.14,1.39,2.06],'yellow')
    for x in(-.98,.98):
        for z in(-.98,.98):s.box([x,.14,z],[.16,1.43,.16],'steel');s.box([x,1.56,z],[.16,.16,.16],'lampred',glow=.9)
    for z in(-1.02,1.02):s.box([0,.62,z],[.7,.42,.06],'white',ao=.8);s.box([0,.72,z*1.02],[.24,.24,.06],'red')
    for x in(-1.02,1.02):s.box([x,.62,0],[.06,.42,.86],'white',ao=.8);s.box([x*1.02,.72,0],[.06,.24,.24],'red')
    s.box([0,1.54,0],[.9,.03,.9],'white',ao=.8);s.box([0,1.57,0],[.62,.02,.2],'red');s.box([0,1.571,0],[.2,.02,.62],'red');return s.done()
def chute():  # a dome of twelve gores with its rim at height 0, lines down to a point 4.1 m below; seen from both sides
    s=Soup(1);n=12;R=3.5;P=lambda j,i:(lambda q,a:[R*q*math.cos(a),2.3*max(math.cos(q*math.pi/2),0)**.8,R*q*math.sin(a)])(math.sin(j/5*math.pi/2),i/n*2*math.pi)
    for i in range(n):
        for j in range(5):a,b,c,d=P(j,i),P(j,i+1),P(j+1,i+1),P(j+1,i);k=('sodium','white')[i%2];s.quad(a,b,c,d,k,ao=.95);s.quad(d,c,b,a,k,ao=.55)
        if i%2==0:e=P(5,i);s.pipe(e,[e[0]*.16,-4.1,e[2]*.16],.022,'bag',n=3)
    return s.done()
parts+=[crate(),chute()]
heads=[];VB=b'';IB=b''
for v,t in parts:heads.append([len(VB),len(IB),int(t.size)]);VB+=v.tobytes();IB+=t.astype('<u2').tobytes();assert len(v)<65536
geo.mesh(WEB,'arms',VB,IB)
js=js.replace(re.search(r'm: \[\[.*?\]\]',js).group(0),'m: '+json.dumps(heads[:18],separators=(',',':'))).replace(f', i: {NV}',f', x: {json.dumps(heads[18:],separators=(",",":"))}, i: {len(VB)}',1).replace("The data is in art/arms.bin.","x: the supply crate and its parachute. They and the seats come from tools/arms_seats.py. The data is in art/arms.bin.");open(WEB+'/art-arms.js','w').write(js);print(heads[18:],len(VB))
