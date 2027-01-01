# Relief for ruins and wrecks: the full raw models under an even sky, with their own normal maps, give a map of fine shade (gaps, ribs, edges) that is multiplied into their atlas tiles. Coarse shade stays with the vertices.
# blender -b -t 5 -P tools/bake_relief.py -- outdir file.glb ... ; then python3 tools/bake_relief.py outdir webdir [strength]
import sys,os
import numpy as np
try: import bpy
except ImportError: bpy=None
BIG=['d1','d2','d3','d5','d17','d16','d11','d0'];SMALL=['d6','d7','d9','d12','d14','d15','d4'];B2=['e1','e4','e5','e6','e8','e9'];S4=['e2','e3','e7','e10','e14','e15','e13']
T={'scenery':{**{n:(i%4*512,i//4*512,512) for i,n in enumerate(BIG)},**{n:((2+i%6)*256,(6+i//6)*256,256) for i,n in enumerate(SMALL)}},'more':{**{n:(i%4*512,i//4*512,512) for i,n in enumerate(B2)},**{n:(1024+i%4*256,512+i//4*256,256) for i,n in enumerate(S4)}}}
if bpy is None:
    from PIL import Image
    from scipy.ndimage import gaussian_filter as G
    D,W=sys.argv[1:3];K=float(sys.argv[3]) if len(sys.argv)>3 else 1.;prev=[]
    for f in('scenery','more'):
        p=f'{W}/art/{f}.webp';I=Image.open(p);im=np.asarray(I).astype(float)/255
        for n,(x,y,s) in T[f].items():
            if not os.path.exists(f'{D}/{n}.npy'): print('none',n);continue
            q=np.load(f'{D}/{n}.npy').astype(float);a=(q[...,3]>.5)*1.;k=s-12;R=lambda v:np.asarray(Image.fromarray(v.astype('f4')).resize((k,k),Image.BOX)).astype(float);v=R(q[...,:3].mean(-1)*a);a=R(a);c=v/np.maximum(a,1e-3);b=G(v,k/22)/np.maximum(G(a,k/22),1e-3);m=np.where(a>.5,((c+.06)/(b+.06)).clip(.35,1.5),1);m=np.pad(m,6,'edge')**K;t=im[y:y+s,x:x+s,:3];lin=t**2.2*m[...,None];im[y:y+s,x:x+s,:3]=lin.clip(0,1)**(1/2.2);prev.append(Image.fromarray((im[y:y+s,x:x+s,:3]*255).astype('uint8')).resize((250,250)));print(n,'spread %.2f'%m.std())
        Image.fromarray((im*255+.5).astype('uint8')).save(p,quality=85,method=5,**({'exact':True} if I.mode=='RGBA' else {}));print(f,os.path.getsize(p))
    v=Image.new('RGB',(2000,250*((len(prev)+7)//8)));[v.paste(q,(i%8*250,i//8*250)) for i,q in enumerate(prev)];v.save(D+'/relief.jpg',quality=85);sys.exit()
A=sys.argv[sys.argv.index('--')+1:];OUT=A[0];os.makedirs(OUT,exist_ok=True);sc=bpy.context.scene;sc.render.engine='CYCLES';p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='OPTIX';p.get_devices();[setattr(d,'use',d.type=='OPTIX') for d in p.devices];sc.cycles.device='GPU';sc.cycles.samples=64;sc.cycles.max_bounces=2
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1)
for f in A[1:]:
    n=os.path.basename(f)[:-4];[bpy.data.objects.remove(o) for o in list(bpy.data.objects)];bpy.ops.import_scene.gltf(filepath=f);obs=[o for o in sc.objects if o.type=='MESH'];im=bpy.data.images.new(n,1024,1024,alpha=True,float_buffer=True);im.generated_color=(0,0,0,0);im.colorspace_settings.name='Non-Color';seen=set()
    for o in obs:
        for ms in o.material_slots:
            m=ms.material
            if not m or m.name in seen: continue
            seen.add(m.name);t=m.node_tree;it=t.nodes.new('ShaderNodeTexImage');it.image=im;t.nodes.active=it;b=next((q for q in t.nodes if q.type=='BSDF_PRINCIPLED'),None)
            if b:
                for k in('Base Color','Metallic','Roughness','Alpha','Emission Color'):
                    for l in list(b.inputs[k].links): t.links.remove(l)
                b.inputs['Base Color'].default_value=(.7,.7,.7,1);b.inputs['Metallic'].default_value=0;b.inputs['Roughness'].default_value=1;b.inputs['Alpha'].default_value=1;b.inputs['Emission Strength'].default_value=0;b.inputs['Specular IOR Level'].default_value=0
                if b.inputs['Normal'].links: [q.inputs['Strength'].__setattr__('default_value',1.6) for q in t.nodes if q.type=='NORMAL_MAP']
    bpy.ops.object.select_all(action='DESELECT');[o.select_set(True) for o in obs];bpy.context.view_layer.objects.active=obs[0];bpy.ops.object.bake(type='COMBINED',margin=3,use_clear=False);q=np.empty(1024*1024*4,'f4');im.pixels.foreach_get(q);q=q.reshape(1024,1024,4)[::-1];np.save(f'{OUT}/{n}.npy',q);print('BAKED',n,len(obs),'parts',(q[...,3]>.5).mean().round(2),q[...,0].mean().round(2),flush=True)
