# Step one for all people: rigged GLB files in, one plain .npz each out (two light meshes, front and back picture with baked occlusion, cavity, edges and normals, bone weights, every clip as bone turns).
# The pictures are rendered by Cycles on the GPU (OptiX): pick one with CUDA_VISIBLE_DEVICES.
# blender -b --python tools/people.py -- outdir near far cellw cellh height:file.glb ...
# Used for the horde: 600 110 512 340 for the twelve bodies (720 150 for brute and bloater, 800 132 for the special ones), 4400 900 1024 680 for the two bosses.
import bpy,sys,math,os
import numpy as np
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
out,NT,FT,CW,CH=sys.argv[sys.argv.index('--')+1:][:5];NT,FT,CW,CH=int(NT),int(FT),int(CW),int(CH);os.makedirs(out,exist_ok=True)
S=['Shoulder','Arm','ForeArm','Hand','UpLeg','Leg','Foot','ToeBase'];BN=['Hips','Spine02','Spine01','Spine','neck','Head']+['Left'+s for s in S]+['Right'+s for s in S]
END={'head_end':'Head','headfront':'Head','LeftHand_End':'LeftHand','RightHand_End':'RightHand','LeftToe_end':'LeftToeBase','RightToe_end':'RightToeBase'}
TI=20*math.pi/180;D=[Vector((0,-math.cos(TI),math.sin(TI))),Vector((0,math.cos(TI),math.sin(TI)))];U=[Vector((0,math.sin(TI),math.cos(TI))),Vector((0,-math.sin(TI),math.cos(TI)))]
def pull(img,mask):                                    # fills empty texels from coarser levels, so mips do not bleed black
    if min(mask.shape)<2:return img/np.maximum(mask,1e-6)[...,None]
    h,w=mask.shape;H,W=h+h%2,w+w%2;a=np.zeros((H,W,3),np.float32);m=np.zeros((H,W),np.float32);a[:h,:w]=img*mask[...,None];m[:h,:w]=mask
    a2=a.reshape(H//2,2,W//2,2,3).sum((1,3));m2=m.reshape(H//2,2,W//2,2).sum((1,3));g=pull(np.where(m2[...,None]>0,a2/np.maximum(m2,1e-6)[...,None],0),(m2>0).astype(np.float32))
    return np.where(mask[...,None]>0,img,g.repeat(2,0).repeat(2,1)[:h,:w])
def bake(sc,arm,src,img,sd,xr,vr,cw,ch,ht):          # colour, (wide occlusion, cavity, worn edges) and normals of the full model, seen from the front or the back
    arm.data.pose_position='REST';sc.render.engine='CYCLES';cp=bpy.context.preferences.addons['cycles'].preferences;cp.compute_device_type='OPTIX';cp.get_devices()
    for d in cp.devices:d.use=d.type=='OPTIX'
    c=sc.cycles;c.device='GPU';c.samples=128;c.use_denoising=False;c.max_bounces=0;sc.render.film_transparent=True;sc.render.resolution_x=cw;sc.render.resolution_y=ch;sc.render.resolution_percentage=100
    k=(vr[1]-vr[0])/(2*xr)*cw/ch;sc.render.pixel_aspect_x=max(1,1/k);sc.render.pixel_aspect_y=max(1,k);f=sc.render.image_settings;f.file_format='OPEN_EXR';f.color_mode='RGBA';f.color_depth='32'
    if not sc.camera:cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.sensor_fit='HORIZONTAL';o=bpy.data.objects.new('c',cam);sc.collection.objects.link(o);sc.camera=o
    o=sc.camera;o.data.ortho_scale=2*xr;right=U[sd].cross(D[sd]);M=Matrix((right,U[sd],D[sd])).transposed().to_4x4();M.translation=U[sd]*((vr[0]+vr[1])/2)+D[sd]*5;o.matrix_world=M;r=[]
    for what in('alb','occ','nrm'):
        m=bpy.data.materials.new(what);m.use_nodes=True;n=m.node_tree.nodes;n.clear();L=m.node_tree.links.new;e=n.new('ShaderNodeEmission');L(e.outputs[0],n.new('ShaderNodeOutputMaterial').inputs[0])
        if what=='alb':t=n.new('ShaderNodeTexImage');t.image=img;L(t.outputs[0],e.inputs[0])
        elif what=='occ':
            q=n.new('ShaderNodeCombineColor');L(q.outputs[0],e.inputs[0])
            for i,(dist,inn) in enumerate(((.30,False),(.030,False),(.016,True))):a=n.new('ShaderNodeAmbientOcclusion');a.samples=8;a.inside=inn;a.only_local=False;a.inputs['Distance'].default_value=dist*ht;L(a.outputs['AO'],q.inputs[i])
        else:
            g=n.new('ShaderNodeNewGeometry');v=n.new('ShaderNodeVectorMath');v.operation='MULTIPLY_ADD';v.inputs[1].default_value=(.5,)*3;v.inputs[2].default_value=(.5,)*3;L(g.outputs['Normal'],v.inputs[0]);L(v.outputs[0],e.inputs[0])
        src.data.materials.clear();src.data.materials.append(m);sc.render.filepath=f'/tmp/people_{os.getpid()}.exr';bpy.ops.render.render(write_still=True)
        i=bpy.data.images.load(sc.render.filepath);i.colorspace_settings.name='Non-Color';a=np.empty(cw*ch*4,np.float32);i.pixels.foreach_get(a);a=a.reshape(ch,cw,4).copy();bpy.data.images.remove(i);a[...,:3]/=np.maximum(a[...,3:],1e-4)
        if what=='alb':q=np.clip(a[...,:3],0,1);a[...,:3]=np.where(q<.0031308,q*12.92,1.055*q**(1/2.4)-.055)
        r.append(a[:,::-1] if sd else a)
    arm.data.pose_position='POSE';return r
for arg in sys.argv[sys.argv.index('--')+6:]:
    HT,file=arg.split(':');HT=float(HT);name=os.path.basename(file)[:-4]
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=file);sc=bpy.context.scene
    arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];src=[o for o in bpy.data.objects if o.name.startswith('Mesh')][0]
    im0=[m for m in bpy.data.images if m.size[0]>0][0]
    me=src.data;me.calc_loop_triangles();V=[v.co.copy() for v in me.vertices];tr=[tuple(t.vertices) for t in me.loop_triangles];tl=[tuple(t.loops) for t in me.loop_triangles];uv=np.array([d.uv for d in me.uv_layers[0].data])
    bvh=BVHTree.FromPolygons(V,tr);A=np.array(V);ht=A[:,2].max();scl=HT/ht;B=arm.data.bones
    pr=np.concatenate([A@np.array(U[0]),A@np.array(U[1])]);vr=(pr.min()-.02,pr.max()+.02);xr=abs(A[:,0]).max()+.02;cw,ch=CW//2,CH;cells=[]
    shots=[bake(sc,arm,src,im0,sd,xr,vr,cw,ch,ht) for sd in(0,1)]
    for alb,occ,nrm in shots:
        mk=(alb[...,3]>.35).astype(np.float32);cells.append(np.concatenate([pull(alb[...,:3],mk),mk[...,None]],2))
    extra=dict(occ=np.stack([pull(o[...,:3],(a[...,3]>.35).astype(np.float32)) for a,o,_ in shots]),nrm=np.stack([pull(n[...,:3],(a[...,3]>.35).astype(np.float32)) for a,_,n in shots]))
    extra={k:np.clip(v*255+.5,0,255).astype(np.uint8) for k,v in extra.items()}
    R=dict(**extra,cells=np.stack(cells),scl=scl,ht=ht,xr=xr,vr=vr,heads=np.array([B[b].head_local for b in BN]))
    for e,b in(('handL','LeftHand_End'),('handR','RightHand_End'),('top','head_end'),('front','headfront')):R[e]=np.array(B[b].head_local) if b in B else np.zeros(3)
    for lod,tris in((0,NT),(1,FT)):
        o=src.copy();o.data=src.data.copy();sc.collection.objects.link(o);bpy.context.view_layer.objects.active=o
        for q in bpy.context.selected_objects:q.select_set(False)
        o.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=.0008*ht);bpy.ops.object.mode_set(mode='OBJECT')
        am=[m for m in o.modifiers if m.type=='ARMATURE'];[o.modifiers.remove(m) for m in am]
        n0=sum(len(p.vertices)-2 for p in o.data.polygons);d=o.modifiers.new('d','DECIMATE');d.ratio=min(1,tris/n0);d.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier='d')
        m=o.data;m.shade_smooth();rest=np.array([v.co for v in m.vertices]);nn=np.array([v.vector for v in m.vertex_normals]);gn={g.index:END.get(g.name,g.name) for g in o.vertex_groups}
        W=np.zeros((len(rest),22))
        for k,v in enumerate(m.vertices):
            for g in v.groups:
                if gn[g.group] in BN:W[k,BN.index(gn[g.group])]+=g.weight
            if W[k].sum()<1e-4:W[k,0]=1
        AOv=[]
        for k in range(len(rest)):
            n=Vector(nn[k]);hit=0
            for r in range(32):
                a=r*2.39996;zz=(r+.5)/32;rr=math.sqrt(1-zz*zz);dr=n.to_track_quat('Z','Y')@Vector((math.cos(a)*rr,math.sin(a)*rr,zz))
                if bvh.ray_cast(Vector(rest[k])+n*.012+dr*.004,dr,.45*ht)[2] is not None or (dr.z<0 and (rest[k,2]/-dr.z)<.5):hit+=1
            AOv.append(1-hit/32*.85)
        key={};tri=[];uvs=[]
        for p in m.polygons:
            sd=0 if p.normal.y-p.normal.z*.3<=0 else 1;t=[]
            for k in p.vertices:
                if(k,sd) not in key:key[k,sd]=len(key);r=rest[k];uvs.append(((sd*cw+(r[0]+xr)/(2*xr)*cw)/CW,(r@np.array(U[sd])-vr[0])/(vr[1]-vr[0])))
                t.append(key[k,sd])
            tri.append(t)
        ks=[k for k,_ in key];R.update({f'p{lod}':rest[ks],f'n{lod}':nn[ks],f'w{lod}':W[ks],f'a{lod}':np.array(AOv)[ks],f'uv{lod}':np.array(uvs),f't{lod}':np.array(tri)})
    act=arm.animation_data.action;n=int(math.ceil(act.frame_range[1]))+1;C=np.zeros((n,22,3,3));H=np.zeros((n,3));RI=[B[b].matrix_local.to_3x3().inverted() for b in BN]
    for f in range(n):
        sc.frame_set(f)
        for j,b in enumerate(BN):C[f,j]=np.array(arm.pose.bones[b].matrix.to_3x3().normalized()@RI[j])
        H[f]=arm.pose.bones['Hips'].matrix.translation
    R.update(clip=C,hips=H,end=act.frame_range[1]);R['cells']=np.clip(R['cells']*255+.5,0,255).astype(np.uint8);R={k:v.astype(np.float32) if getattr(v,'dtype',None)==np.float64 else v for k,v in R.items()};np.savez_compressed(f'{out}/{name}.npz',**R);print('OK',name,act.name,'verts',len(R['p0']),len(R['p1']),'tris',len(R['t0']),len(R['t1']),'frames',n,flush=True)
