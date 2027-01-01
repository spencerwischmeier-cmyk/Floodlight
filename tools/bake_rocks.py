# Two boulders modelled from cut and weathered spheres; bed lines, chips, lichen, sky light and occlusion are baked into the free corner of more.webp, the shapes go into art-more.js.
# blender -b -t 5 -P tools/bake_rocks.py -- outdir ; then python3 tools/bake_rocks.py outdir webdir
import sys,math,os,json
import numpy as np
try: import bpy
except ImportError: bpy=None
NAMES=('rockA','rockB');X0,Y0,S=1792,896,128;TM=2.05
if bpy is None:
    import re;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import geo
    from PIL import Image
    D,W=sys.argv[1:3];im=np.asarray(Image.open(W+'/art/more.webp').convert('RGB')).copy();srgb=lambda c:np.where(c<.0031308,c*12.92,1.055*np.maximum(c,1e-6)**(1/2.4)-.055)
    f=W+'/art-more.js';s=open(f).read();h=json.loads(re.search(r'm: (\{.*?\}), i:',s).group(1));nv=int(re.search(r', i: (\d+)',s).group(1));V,I=geo.read(W,'more',nv);d=V+I;ks=[k for k in h if k not in NAMES];vend=min([h[k][0] for k in NAMES if k in h]+[nv]);iend=max(h[k][1]+h[k][2]*2 for k in ks);V=d[:vend];V+=b'\0'*(-len(V)%4);I=d[nv:nv+iend];H={k:h[k] for k in ks}
    for j,n in enumerate(NAMES):
        q=np.load(f'{D}/{n}.npy')[...,:3].astype(float);k=q.shape[0]//S;q=q.reshape(S,k,S,k,3).mean((1,3));q=q/np.median(q[16:112,16:112])*.029;q=np.maximum(q,0)**1.12/.029**.12;im[Y0:Y0+S,X0+j*S:X0+j*S+S]=(srgb(q).clip(0,1)*255+.5).astype('uint8');z=np.load(f'{D}/{n}.npz');H[n]=[len(V),len(I),len(z['i']),float(z['r'])];V+=z['v'].tobytes();I+=z['i'].astype('<u2').tobytes()
    V+=b'\0'*(-len(V)%4);open(f,'w').write(s[:s.index('const')]+'const ART_MORE = { m: %s, i: %d };\nArt.need(\'more\', ART_MORE.i);\n'%(json.dumps(H,separators=(',',':')),len(V)));geo.mesh(W,'more',V,I);o=Image.fromarray(im);o.save(W+'/art/more.webp',quality=86,method=6);o.crop((X0,Y0,2048,1024)).resize((1024,512)).save(D+'/rocks.jpg');print({n:H[n] for n in NAMES},os.path.getsize(W+'/art/more.webp'));sys.exit()
OUT=sys.argv[sys.argv.index('--')+1];os.makedirs(OUT,exist_ok=True)
import bmesh
sc=bpy.context.scene;[bpy.data.objects.remove(o) for o in list(bpy.data.objects)];sc.render.engine='CYCLES';p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='OPTIX';p.get_devices();[setattr(d,'use',d.type=='OPTIX') for d in p.devices];sc.cycles.device='GPU';sc.cycles.samples=128
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1);bpy.ops.mesh.primitive_plane_add(size=40);gm=bpy.data.materials.new('g');gm.use_nodes=True;gm.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(.05,.05,.05,1);bpy.context.object.data.materials.append(gm)
for j,name in enumerate(NAMES):
    rng=np.random.default_rng(21+j*7);R=rng.random;b=bmesh.new();bmesh.ops.create_icosphere(b,subdivisions=7,radius=1);V=np.array([v.co[:] for v in b.verts]);u=V/np.linalg.norm(V,axis=1)[:,None]
    def nz(k,seed,oc=4):  # cheap smooth noise: sums of turned sines
        r=np.random.default_rng(seed);o=0
        for q in range(oc):
            for _ in range(4): d=r.standard_normal(3);d/=np.linalg.norm(d);o=o+np.sin(u@d*k*2**q+6.28*r.random())/1.9**q
        return o/4
    V=u*np.array([1.0,.80 if j else .92,.74 if j else .86])*(1+.10*nz(2.2,5+j))[:,None]
    for c in range(22): d=rng.standard_normal(3);d[2]=abs(d[2])*.9+.05 if c%3 else d[2];d/=np.linalg.norm(d);q=.50+.30*R();e=V@d+.018*nz(9,40+c,3)*.6;V=V-(np.maximum(e-q,0)*(.96-.1*R()))[:,None]*d
    t=np.array([.25,.15,.95]);t/=np.linalg.norm(t);lay=V@t*5+1.6*nz(2.5,77);bed=np.abs((lay%1)-.5)*2;crack=np.clip(1-np.abs(nz(4.5,91+j,3))*14,0,1)*(nz(1.7,13)>-.1);fine=nz(26,8,4);V=V*(1+.020*(bed**4*-1)+.010*fine-.06*crack+.012*nz(12,3))[:,None]
    V[:,2]+=.42;v=V*1.0
    for a,q in zip(b.verts,V): a.co=q
    b.normal_update();N=np.array([a.normal[:] for a in b.verts]);me=bpy.data.meshes.new(name);b.to_mesh(me);b.free();moss=np.clip((nz(5,61)+.35*fine+N[:,2]*.9-.75)*2.2,0,1);lich=np.clip((nz(8,33+j)+.4*fine-.75)*5,0,1)
    C=np.array([.34,.325,.30])*(1+.30*nz(2.5,2)+.34*fine+.2*nz(12,4))[:,None];C=C*(1-.25*bed**10)[:,None]*(1-.55*crack)[:,None];C=C*(1-moss[:,None]*.75)+moss[:,None]*.75*np.array([.17,.19,.09]);C=C*(1-lich[:,None]*.5)+lich[:,None]*.5*np.array([.50,.50,.42]);C*=(.55+.45*np.clip(V[:,2]/.35,0,1))[:,None]
    a=me.attributes.new('col','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.hstack([C.clip(.02,1),np.ones((len(C),1))]).astype('f4').ravel())
    def uvof(P): d=P-np.array([0,0,.30]);d=d/np.linalg.norm(d,axis=1)[:,None];th=np.arccos(d[:,2].clip(-1,1)).clip(0,TM);r=th/TM*.485;k=np.hypot(d[:,0],d[:,1])+1e-9;return np.stack([.5+d[:,0]/k*r,.5+d[:,1]/k*r],1)
    b=bmesh.new();b.from_mesh(me);b.verts.ensure_lookup_table();P=V-np.array([0,0,.30]);th=np.arccos(P[:,2]/np.linalg.norm(P,axis=1));bmesh.ops.delete(b,geom=[b.verts[int(i)] for i in np.nonzero(th>TM-.01)[0]],context='VERTS');b.to_mesh(me);b.free();V=np.array([q.co[:] for q in me.vertices])
    L=me.uv_layers.new(name='u');vi=np.empty(len(me.loops),int);me.loops.foreach_get('vertex_index',vi);L.data.foreach_set('uv',uvof(V)[vi].astype('f4').ravel());m=bpy.data.materials.new(name);m.use_nodes=True;tr=m.node_tree;tr.nodes.clear();o=tr.nodes.new('ShaderNodeOutputMaterial');d=tr.nodes.new('ShaderNodeBsdfDiffuse');q=tr.nodes.new('ShaderNodeAttribute');q.attribute_name='col';tr.links.new(q.outputs['Color'],d.inputs[0]);tr.links.new(d.outputs[0],o.inputs[0]);im=bpy.data.images.new(name,512,512,float_buffer=True);im.colorspace_settings.name='Non-Color';it=tr.nodes.new('ShaderNodeTexImage');it.image=im;tr.nodes.active=it;me.materials.append(m)
    ob=bpy.data.objects.new(name,me);sc.collection.objects.link(ob);[q.select_set(False) for q in sc.objects];ob.select_set(True);bpy.context.view_layer.objects.active=ob;[setattr(q,'use_smooth',True) for q in me.polygons];bpy.ops.object.bake(type='COMBINED',margin=12);px=np.empty(512*512*4,'f4');im.pixels.foreach_get(px);np.save(f'{OUT}/{name}.npy',px.reshape(512,512,4)[::-1])
    md=ob.modifiers.new('d','DECIMATE');md.ratio=250/len(me.polygons);lo=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();lo.calc_loop_triangles();P=np.array([q.co[:] for q in lo.vertices]);T=np.array([q.vertices[:] for q in lo.loop_triangles]);T=T[P[T][:,:,2].max(1)>-.02];fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);n=np.zeros_like(P);[np.add.at(n,T[:,i],fn) for i in range(3)];n/=np.linalg.norm(n,axis=1)[:,None]+1e-9
    uv=uvof(P);P[:,2]=np.maximum(P[:,2],-.05);k=1/np.abs(P[:,:2]).max();Q=np.stack([P[:,0],P[:,2],-P[:,1]],1)*k;n=np.stack([n[:,0],n[:,2],-n[:,1]],1);c=fn/np.linalg.norm(fn,axis=1)[:,None];c=np.stack([c[:,0],c[:,2],-c[:,1]],1)
    nn=n[T]*.25+c[:,None]*.75;nn/=np.linalg.norm(nn,axis=2)[...,None];F=Q[T].reshape(-1,3);rec=np.zeros(len(F),np.dtype([('p','<i2',4),('n','i1',4),('u','<u2',2),('a','u1',4)]));rec['p'][:,:3]=np.round(F*1000);rec['n'][:,:3]=np.round(nn.reshape(-1,3)*127);t=uv[T].reshape(-1,2);t[:,1]=1-t[:,1];rec['u'][:,0]=np.round((X0+j*S+t[:,0]*S)/2048*65535);rec['u'][:,1]=np.round((2048+Y0+t[:,1]*S)/3072*65535);rec['a'][:,1]=(255*(.30+.30*nn.reshape(-1,3)[:,1].clip(0,1)+.25*(F[:,1]/.9).clip(0,1))).round()
    raw,ix=np.unique(rec.view('V20'),return_inverse=True);np.savez(f'{OUT}/{name}.npz',v=np.frombuffer(raw.tobytes(),'u1'),i=ix.reshape(-1),r=round(float(np.abs(F).max()),2));print(name,len(ix)//3,'tris',len(raw),'verts',F.min(0).round(2),F.max(0).round(2),flush=True);bpy.data.objects.remove(ob)
