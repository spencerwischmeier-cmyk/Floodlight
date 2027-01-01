# Better boughs, leaf clumps, scrub and grass for the cards of bake_scenery.py, and spruces built from tented boughs round a dark heart. Runs after it and replaces those tiles and models in place.
# blender -b -t 5 -P tools/bake_trees.py -- outdir ; then python3 tools/bake_trees.py outdir webdir
import sys,math,os,json
import numpy as np
try: import bpy
except ImportError: bpy=None
TILE={'pine':(0,1024),'leaf':(512,1024),'bush':(1024,1024),'grass':(1536,1024)};S=512;M=('pine','pineF','grass','broad','broadF','thin')
if bpy is None:
    import re;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import geo
    from PIL import Image
    from scipy.ndimage import distance_transform_edt as edt
    D,W=sys.argv[1:3];lin=lambda c:np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4);srgb=lambda c:np.where(c<.0031308,c*12.92,1.055*np.maximum(c,1e-6)**(1/2.4)-.055);im=np.asarray(Image.open(W+'/art/scenery.webp').convert('RGBA')).copy();k=S-8;prev=[]
    GAIN={'pine':(.92,.95,.95),'leaf':(.98,1,1),'bush':(.80,.88,.95),'grass':(.86,.92,1.0)}
    for n,(x,y) in TILE.items():
        q=np.load(f'{D}/{n}.npy').astype(float);f=q.shape[0]//k;q=q[:f*k,:f*k].reshape(k,f,k,f,4).mean((1,3));a=q[...,3];c=q[...,:3]/np.maximum(a,1e-4)[...,None];i=edt(a<.35,return_distances=False,return_indices=True);c=c[i[0],i[1]];old=im[y:y+S,x:x+S]/255.;m=old[...,3]>.6;t=lin(old[...,:3])[m].mean(0)*GAIN[n];c=c/c[a>.6].mean(0)*t
        a=np.clip(a*1.12,0,1);o=np.dstack([srgb(c).clip(0,1),a]);o=np.pad(o,((4,4),(4,4),(0,0)),'edge');o[:3,:,3]=0;o[:,:3,3]=0;o[:,-3:,3]=0;im[y:y+S,x:x+S]=(o*255+.5).astype('uint8');prev.append(im[y:y+S,x:x+S]);print(n,'cover %.2f'%(a>.5).mean(),'mean',t.round(3))
    o=Image.fromarray(im,'RGBA');o.save(W+'/art/scenery.webp',quality=86,method=5,exact=True);p=Image.fromarray(np.hstack(prev),'RGBA');b=Image.new('RGB',p.size,(70,74,86));b.paste(p,(0,0),p);b.save(D+'/tiles.jpg',quality=88)
    f=W+'/art-scenery.js';s=open(f).read();h=json.loads(re.search(r'm: (\{.*?\}), i:',s).group(1));nv=int(re.search(r', i: (\d+)',s).group(1));V,I=geo.read(W,'scenery',nv);ks=sorted(h,key=lambda k:h[k][0]);ends=[h[k][0] for k in ks[1:]]+[nv];hv={k:V[h[k][0]:e] for k,e in zip(ks,ends)};hi={k:I[h[k][1]:h[k][1]+h[k][2]*2] for k in ks}
    for n in M: z=np.load(f'{D}/{n}.npz');hv[n]=z['v'].tobytes();hi[n]=z['i'].astype('<u2').tobytes();h[n][3]=float(z['r'])
    V=I=b'';H={}
    for k in h: H[k]=[len(V),len(I),len(hi[k])//2,h[k][3]];V+=hv[k];I+=hi[k]
    V+=b'\0'*(-len(V)%4);open(f,'w').write(s[:s.index('const')]+'const ART_SCENERY = { m: %s, i: %d };\nArt.need(\'scenery\', ART_SCENERY.i);\n'%(json.dumps(H,separators=(',',':')),len(V)));geo.mesh(W,'scenery',V,I);print({n:H[n] for n in M},os.path.getsize(W+'/art/scenery.webp'));sys.exit()
OUT=sys.argv[sys.argv.index('--')+1];os.makedirs(OUT,exist_ok=True);rng=np.random.default_rng(3);R=rng.random;RES=1512
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sc=bpy.context.scene;[bpy.data.objects.remove(o) for o in list(bpy.data.objects)];sc.render.engine='CYCLES';p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='OPTIX';p.get_devices();[setattr(d,'use',d.type=='OPTIX') for d in p.devices];sc.cycles.device='GPU';sc.cycles.samples=96;sc.cycles.use_denoising=False;sc.cycles.max_bounces=4;sc.render.film_transparent=True;sc.view_settings.view_transform='Raw';sc.render.resolution_x=sc.render.resolution_y=RES;sc.render.image_settings.file_format='OPEN_EXR';sc.render.image_settings.color_mode='RGBA';sc.render.image_settings.color_depth='32'
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1);su=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN'));su.data.energy=2.2;su.data.angle=.3;sc.collection.objects.link(su)
cm=bpy.data.objects.new('c',bpy.data.cameras.new('c'));cm.data.type='ORTHO';cm.data.ortho_scale=1;cm.location=(0,0,5);sc.collection.objects.link(cm);sc.camera=cm
mat=bpy.data.materials.new('m');mat.use_nodes=True;t=mat.node_tree;t.nodes.clear();o=t.nodes.new('ShaderNodeOutputMaterial');a=t.nodes.new('ShaderNodeAttribute');a.attribute_name='col';d=t.nodes.new('ShaderNodeBsdfDiffuse');tr=t.nodes.new('ShaderNodeBsdfTranslucent');mx=t.nodes.new('ShaderNodeMixShader');mx.inputs[0].default_value=.22;t.links.new(a.outputs['Color'],d.inputs[0]);t.links.new(a.outputs['Color'],tr.inputs[0]);t.links.new(d.outputs[0],mx.inputs[1]);t.links.new(tr.outputs[0],mx.inputs[2]);t.links.new(mx.outputs[0],o.inputs[0])
P=[]
def strip(a,b,wd,col,bend=None,seg=1,tip=.1):  # tapering blades from a to b through a bend, all at once
    n=len(a);q=np.linspace(0,1,seg+1)[None,:,None];bend=(a+b)/2 if bend is None else bend;C=(1-q)**2*a[:,None]+2*q*(1-q)*bend[:,None]+q*q*b[:,None];t=np.gradient(C,axis=1) if seg>1 else np.repeat((b-a)[:,None],2,1);r=np.stack([-t[...,1],t[...,0],(R((n,1))-.5)*np.hypot(t[...,0],t[...,1])*1.4],2);r/=np.linalg.norm(r,axis=2,keepdims=True)+1e-9;W=np.broadcast_to(np.asarray(wd)[...,None],(n,1))[:,None]*(1-(1-tip)*q);L=C-r*W;Q=C+r*W;c=np.repeat(col[:,None],2,1)
    for i in range(seg): P.append((np.concatenate([np.stack([L[:,i],Q[:,i],Q[:,i+1]],1),np.stack([L[:,i],Q[:,i+1],L[:,i+1]],1)]),np.concatenate([col,col])))
def leaf(p,an,l,wd,tilt,col):  # folded leaves
    n=len(p);f=np.stack([np.cos(an),np.sin(an),tilt],1);r=np.stack([-np.sin(an),np.cos(an),(R(n)-.5)*.9],1);m=p+f*l[:,None]*.45-np.array([0,0,1])*l[:,None]*.14;e=p+f*l[:,None];r=r*wd[:,None];P.append((np.stack([p,m+r,e],1),col));P.append((np.stack([p,e,m-r],1),col*.93))
J=lambda c,n,k=.4:np.asarray(c)[None]*(1-k/2+k*R((n,1)))*(1+(R((n,3))-.5)*.18)
def shoot(name,sun):
    su.rotation_euler=Vector(sun).to_track_quat('Z','Y').to_euler();V=np.concatenate([q[0] for q in P]).reshape(-1,3).astype('f4');C=np.repeat(np.concatenate([q[1] for q in P]),3,0);n=len(V)//3;me=bpy.data.meshes.new(name);me.vertices.add(n*3);me.vertices.foreach_set('co',V.ravel());me.loops.add(n*3);me.loops.foreach_set('vertex_index',np.arange(n*3));me.polygons.add(n);me.polygons.foreach_set('loop_start',np.arange(n)*3);a=me.attributes.new('col','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.hstack([C.clip(0,1),np.ones((n*3,1))]).astype('f4').ravel());me.update();me.materials.append(mat);ob=bpy.data.objects.new(name,me);sc.collection.objects.link(ob)
    sc.render.filepath=f'{OUT}/{name}.exr';bpy.ops.render.render(write_still=True);im=bpy.data.images.load(f'{OUT}/{name}.exr');im.colorspace_settings.name='Non-Color';q=np.empty(RES*RES*4,'f4');im.pixels.foreach_get(q);np.save(f'{OUT}/{name}.npy',q.reshape(RES,RES,4)[::-1]);bpy.data.objects.remove(ob);P.clear();print(name,n,'faces',flush=True)
BR=[.11,.07,.045]
# Spruce bough from above: root left, tip right, side twigs like feathers, every twig a brush of needles, the young tips paler.
def brush(a,b,dens,l,u0):  # needles all round twigs from a to b
    n=len(a);ln=np.linalg.norm(b-a,axis=1);k=np.maximum((ln*dens).astype(int),6);i=np.repeat(np.arange(n),k);m=len(i);u=R(m);t=(b-a)[i]/ln[i][:,None];p=a[i]+(b-a)[i]*u[:,None];s=np.stack([-t[:,1],t[:,0],0*u],1);ph=R(m)*6.283;side=s*np.cos(ph)[:,None]+np.array([0,0,1])*np.sin(ph)[:,None]*.8;L=l*(.7+.5*R(m))*(1-.35*u);e=p+(t*.75+side*.85)*L[:,None];tip=np.clip(u*.6+u0[i]*.55,0,1)[:,None];strip(p,e,np.full(m,.0042),J([.075,.125,.058],m,.5)*(1-tip)+J([.115,.165,.078],m,.5)*tip,tip=.35)
strip(np.array([[-.5,0,0.]]),np.array([[.44,0,0]]),[.014],np.array([BR]),seg=6);A=[];B=[];U=[]
for i in range(26):
    s=-.44+.86*(i/25);L=(.47*min(1,(s+.56)/.16)*(1-(s+.5)/1.0)**.8+.06)*(.62+.5*R());sd=1 if i%2 else -1;an=sd*(1.02-.28*R());e=np.array([s+math.cos(an)*L,math.sin(an)*L,-.05*L-.02*R()]);r=np.array([s,0,.01]);A.append(r);B.append(e);U.append((s+.5)*.6)
    for j in range(int(L*13)): u=.22+.72*R();q=r+(e-r)*u;a2=an+(.62 if j%2 else -.62);l2=L*(1-u)*.45+.03;A.append(q);B.append(q+np.array([math.cos(a2)*l2,math.sin(a2)*l2,(R()-.5)*.05]));U.append(.35+.5*u)
A,B,U=map(np.array,(A,B,U));strip(A,B,np.full(len(A),.0045),J(BR,len(A)));brush(A,B,640,.032,U);brush(np.array([[-.45,0,0]]),np.array([[.47,0,0]]),900,.036,np.array([.3]));shoot('pine',(.35,.45,.8))
# A clump of leaves seen from outside the crown: twigs from one point, leaves along them, sky between.
k=17;ta=np.arange(k)/k*6.283+(R(k)-.5)*.3;tl=.30+.17*R(k);tz=.20*R(k)-.02;e=np.stack([np.cos(ta)*tl,np.sin(ta)*tl,tz],1);strip(np.zeros((k,3))-[0,0,.12],e,np.full(k,.0075),J([.15,.11,.075],k),e*.5+[0,0,.06],4,.3)
n=560;q=rng.integers(0,k,n);u=.25+.80*R(n)**.8;o=(R((n,3))-.5)*np.array([.13,.13,.12]);p=e[q]*u[:,None]+o*(1.1-.4*u[:,None]);pale=(R(n)<.3)[:,None];leaf(p,ta[q]+(R(n)-.5)*2.2,.055+.035*R(n),.018+.010*R(n),(R(n)-.5)*1.1,np.where(pale,J([.72,.58,.30],n),J([.52,.43,.23],n,.6)));shoot('leaf',(.25,.6,.75))
# Scrub from the side: many stems from one root, leaves thick towards the top, dark inside.
T=[];n=26;an=1.57+(np.arange(n)/(n-1)-.5)*2.3;ln=.50+.36*np.sin(an)*(.6+.5*R(n));a=np.stack([(np.arange(n)/(n-1)-.5)*.14,np.full(n,-.5),(R(n)-.5)*.1],1);b=a+np.stack([np.cos(an)*ln*.95,np.sin(an)*ln,(R(n)-.5)*.35],1);strip(a,b,np.full(n,.0085),J([.16,.12,.085],n),a*.45+b*.55+np.array([0,.07,0]),5,.3);i=np.repeat(np.arange(n),9);u=.35+.62*R(len(i));p=a[i]+(b-a)[i]*u[:,None];a2=an[i]+(R(len(i))-.5)*1.9;l2=.10+.10*R(len(i));e=p+np.stack([np.cos(a2)*l2,np.sin(a2)*l2,(R(len(i))-.5)*.16],1);strip(p,e,np.full(len(i),.0042),J([.17,.125,.09],len(i)))
m=1500;j=rng.integers(0,len(p),m);u=R(m)**.7;q=p[j]+(e-p)[j]*u[:,None]+(R((m,3))-.5)*.05;q=q[(q[:,1]>-.34+.2*np.abs(q[:,0]))&(np.abs(q[:,0])<.46)&(q[:,1]<.45)];m=len(q);g=(R(m)<.45)[:,None];leaf(q,R(m)*6.283,.045+.026*R(m),.015+.007*R(m),(R(m)-.5)*1.2,np.where(g,J([.34,.36,.17],m,.6),J([.50,.38,.19],m,.6))*(.55+.5*np.clip((q[:,1:2]+.3)/.6,0,1)));shoot('bush',(.3,.8,.5))
# Dry grass: fewer and broader blades than before, so that it stays crisp when small; dark at the foot.
def blades(n,w,spread,h0,h1,c0,c1,z):
    x=(R(n)-.5)*.22;ln=x*3.4+(R(n)-.5)*spread;h=(h0+h1*R(n))*(1-np.abs(ln)*.42);a=np.stack([x,np.full(n,-.5),z+(R(n)-.5)*.08],1);b=a+np.stack([ln*.62,h,(R(n)-.5)*.1],1);b[:,0]=b[:,0].clip(-.47,.47);k=(R(n)<.6)[:,None];c=np.where(k,J(c0,n,.5),J(c1,n,.5));seg=6;mid=a*.6+b*.4+np.stack([-ln*.12,h*.34,0*h],1);q0=len(P);strip(a,b,w*(.7+.6*R(n)),c,mid,seg,.08)
    for i in range(seg): P[q0+i]=(P[q0+i][0],P[q0+i][1]*(.32+.72*min(1,(i+.5)/seg*1.7)))
blades(46,.0150,.75,.30,.40,[.34,.29,.16],[.22,.24,.12],-.12);blades(44,.0125,.75,.40,.55,[.60,.50,.29],[.36,.37,.19],.06);shoot('grass',(.3,.8,.55))
# ---- spruces ----
def uv(n,x,y): X,Y=TILE[n];return np.stack([(X+4+np.asarray(x)*(S-8))/2048,(Y+4+np.asarray(y)*(S-8))/2048],-1)
def tree(full):
    V=[];N=[];T=[];C=[];tri=lambda v,n,t,sw,ao:(V.append(v),N.append(n),T.append(t),C.append(np.stack([np.broadcast_to(sw,3),np.broadcast_to(ao,3)],1)));H=8.0;wx,wy=1540/2048,1796/2048;ws=248/2048
    def cone(y0,y1,r0,r1,k,f,ao,sw):
        for i in range(k):
            a,b=i/k*6.283,(i+1)/k*6.283;p=lambda q,y,r:np.array([math.cos(q)*r,y,math.sin(q)*r]);o=lambda q:np.array([math.cos(q),.35,math.sin(q)]);tri(np.array([p(a,y0,r0),p(b,y1,r1),p(b,y0,r0)]),np.array([o(a),o(b),o(b)]),f(np.array([0,1,1]),np.array([1,0,1])),sw,ao);tri(np.array([p(a,y0,r0),p(a,y1,r1),p(b,y1,r1)]),np.array([o(a),o(a),o(b)]),f(np.array([0,0,1]),np.array([1,0,0])),sw,ao)
    cone(-.1,1.7,.20,.15,5 if full else 3,lambda x,y:np.stack([wx+x*ws*.3,wy+y*ws],1),.5,0);cone(1.05,7.1,.95,.06,6 if full else 4,lambda x,y:uv('pine',.16+.22*x,.44+.12*y),.25,.2)
    rows=[11,10,10,10,9,9,8,8,7,6,5,4] if full else [7,6,6,5,5,4]
    for r,k in enumerate(rows):
        u=r/(len(rows)-1);y=1.05+(H-1.55)*u**.95;L=(2.55*(1-u)**.86+.40)*(1 if full else 1.08);off=r*2.4
        for j in range(k):
            a=off+(j+(R()-.5)*.55)/k*6.283;l=L*(.62+.52*R());d=np.array([math.cos(a),0,math.sin(a)]);q=np.array([-d[2],0,d[0]]);y1=y+(R()-.5)*.40;sl=-.52+.62*u+(R()-.5)*.16;wd=l*(.37 if full else .56)*(1+.25*u);roll=(R()-.5)*.5;A=np.array([0,y1,0])+d*.05;B=A+d*l+np.array([0,sl*l,0]);E=lambda p,s:p+q*wd*s+np.array([0,-wd*(.52+roll*s),0]);up=np.array([0,1.,0])-d*sl*.4
            nr=lambda s,o:(lambda v:v/np.linalg.norm(v))(up*.75+q*s*.75+d*o);A1,A2,B1,B2=E(A,-1),E(A,1),E(B,-1),E(B,1);sw=.2+.45*u
            for s,Aa,Bb,v in((-1,A1,B1,0),(1,A2,B2,1)):
                v_=uv('pine',[0,1,1,0],[.5,.5,v,v]);p=[A,B,Bb,Aa];n=[nr(s*.2,.1),nr(s*.2,.6),nr(s,.7),nr(s,.1)];ao=[.35,1.,.92,.42];ii=((0,1,2),(0,2,3)) if s<0 else((0,2,1),(0,3,2))
                for f in ii: f=list(f);tri(np.array([p[i] for i in f]),np.array([n[i] for i in f]),v_[f],sw,np.array([ao[i] for i in f]))
    for a in(.3,1.87) if full else(.3,): d=np.array([math.cos(a),0,math.sin(a)]);c=np.array([0,H-.35,0]);v=uv('pine',[.5,.5,1,1],[.12,.88,.88,.12]);p=[c-d*.34+[0,-.6,0],c+d*.34+[0,-.6,0],c+d*.34+[0,.62,0],c-d*.34+[0,.62,0]];[tri(np.array([p[i] for i in f]),np.array([[0,1.,.2]]*3),v[list(f)],.7,1.) for f in((0,1,2),(0,2,3))]
    return tuple(np.array(q,float) for q in(V,N,T,C))
def tuft():  # three clumps, each of crossed cards fanning out of one root, seen well from above
    V=[];N=[];T=[];C=[]
    for cx,cz,h,k in((0,0,.86,5),(.62,.28,.66,4),(-.38,.60,.58,4)):
        for i in range(k):
            a=i/k*6.283+R()*.5;d=np.array([math.cos(a),0,math.sin(a)]);q=np.array([-d[2],0,d[0]]);H=h*(.85+.3*R());o=np.array([cx,-.03,cz])-d*.02;up=np.array([0,H*.86,0])+d*H*(.30+.34*R());w=H*.62;p=[o-q*w,o+q*w,o+q*w+up,o-q*w+up];v=uv('grass',[0,1,1,0],[1,1,0,0])
            for f in((0,1,2),(0,2,3)): f=list(f);V.append(np.array([p[i] for i in f]));N.append(np.array([d*.35+[0,1,0]]*3));T.append(v[f]);C.append(np.array([[.8,1.]]*3))
    return tuple(np.array(q,float) for q in(V,N,T,C))
def crown(leaves,size,seed,far=False):  # a trunk that forks and forks again, leaf clumps along the outer twigs
    r=np.random.default_rng(seed);V=[];N=[];T=[];C=[];wx,wy,ws=1540/2048,1796/2048,248/2048;tips=[]
    def pipe(a,b,ra,rb,k,ao):
        t=(b-a)/np.linalg.norm(b-a);u=np.cross(t,[.3,.1,1.]);u/=np.linalg.norm(u);v=np.cross(t,u);L=np.linalg.norm(b-a)
        for i in range(k):
            o=[math.cos(q/k*6.283)*u+math.sin(q/k*6.283)*v for q in(i,i+1)];p=[a+o[0]*ra,a+o[1]*ra,b+o[1]*rb,b+o[0]*rb];n=[o[0],o[1],o[1],o[0]];w=np.array([[wx,wy],[wx,wy+ws*.1],[wx+ws*min(L*.3,1),wy+ws*.1],[wx+ws*min(L*.3,1),wy]])
            for f in([0,2,1],[0,3,2]): V.append(np.array([p[j] for j in f]));N.append(np.array([n[j] for j in f]));T.append(w[f]);C.append(np.array([[.05,ao]]*3))
    P0=np.array([0,-.15,0.]);P1=np.array([.10,1.15,.05])*[1,size,1];P2=np.array([-.06,2.1,.12])*[1,size,1];pipe(P0,P1,.24,.17,3 if far else 5,.6);pipe(P1,P2,.17,.13,3 if far else 5,.7);n=4 if far else 6
    for i in range(n):
        a=i*2.4+r.random()*.6;el=.35+.75*(i/n)+.2*r.random();L=(1.75-.5*el+.3*r.random())*size;d=np.array([math.cos(a)*math.cos(el),math.sin(el),math.sin(a)*math.cos(el)]);b0=P1+(P2-P1)*(.25+.75*i/n);m=b0+d*L*.55+np.array([0,.08,0]);e=b0+d*L+np.array([0,.35*size,0])
        pipe(b0,m,.095,.065,3,.8);far or pipe(m,e,.065,.02,3,.95);tips.append((m,e))
        for j in range(1 if far else 3): a2=a+(j-1)*.95+(r.random()-.5)*.5;d2=np.array([math.cos(a2)*.8,.45+.6*r.random(),math.sin(a2)*.8]);q=m+(e-m)*r.random()*.6;f=q+d2*(.75+.45*r.random())*size;far or pipe(q,f,.04,.012,3,1.);tips.append((q,f))
    for i in range(leaves):
        a,b=tips[i%len(tips)];c=a+(b-a)*(.45+.65*r.random())+(r.random(3)-.5)*.42*size;o=c-np.array([0,3.0*size,0]);o/=np.linalg.norm(o);f=o*.55+np.array([r.random()-.5,.25+.6*r.random(),r.random()-.5]);f/=np.linalg.norm(f);u=np.cross(f,[.2,.1,1.]);u/=np.linalg.norm(u);v=np.cross(f,u);th=r.random()*6.283;u,v=u*math.cos(th)+v*math.sin(th),v*math.cos(th)-u*math.sin(th);w=(.95 if far else .40+.30*r.random())*size;p=[c-u*w-v*w,c+u*w-v*w,c+u*w+v*w,c-u*w+v*w];t=uv('leaf',[0,1,1,0],[1,1,0,0])
        for g in([0,1,2],[0,2,3]): V.append(np.array([p[j] for j in g]));N.append(np.array([o+[0,.45,0]]*3));T.append(t[g]);C.append(np.array([[.6,1.]]*3))
    return tuple(np.array(q,float) for q in(V,N,T,C))
for name in M:
    V,N,T,C=crown(118,1.28,4) if name=='broad' else crown(18,1.28,4,True) if name=='broadF' else crown(46,1.18,9) if name=='thin' else tuft() if name=='grass' else tree(name=='pine');F=V.reshape(-1,3);bv=BVHTree.FromPolygons(F.tolist(),np.arange(len(F)).reshape(-1,3).tolist());Q=N.reshape(-1,3);Q=Q/np.linalg.norm(Q,axis=1)[:,None];ao=np.empty(len(F));g=2.39996;D=[Vector((math.sqrt(1-z*z)*math.cos(i*g),z,math.sqrt(1-z*z)*math.sin(i*g))) for i in range(40) for z in[.08+.9*(i+.5)/40]]
    for i in range(len(F)): o=Vector(F[i]*.97+Q[i]*.16);h=sum(.75 for d in D if bv.ray_cast(o,d,2.0)[0] is not None)/len(D);ao[i]=1-h
    ao=(ao*C.reshape(-1,2)[:,1]**.6*1.25).clip(.06,1);rec=np.zeros(len(F),np.dtype([('p','<i2',4),('n','i1',4),('u','<u2',2),('a','u1',4)]));rec['p'][:,:3]=np.round(F*1000);rec['n'][:,:3]=np.round(Q*127);rec['n'][:,3]=C.reshape(-1,2)[:,0]*127;rec['u']=np.round(T.reshape(-1,2)*65535);rec['a'][:,1]=ao*255;rec['a'][:,3]=0
    raw,ix=np.unique(rec.view('V20'),return_inverse=True);np.savez(f'{OUT}/{name}.npz',v=np.frombuffer(raw.tobytes(),'u1'),i=ix.reshape(-1),r=round(float(np.abs(F).max()),1));print(name,len(ix)//3,'tris',len(raw),'verts ao',ao.mean().round(2),flush=True)
