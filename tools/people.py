# Step one for all people: rigged GLB files in, one plain .npz each out (two light meshes, front and back picture, bone weights, every clip as bone turns).
# blender -b --python tools/people.py -- outdir near far cellw cellh height:file.glb ...
import bpy,sys,math,os
import numpy as np
from mathutils import Vector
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
for arg in sys.argv[sys.argv.index('--')+6:]:
    HT,file=arg.split(':');HT=float(HT);name=os.path.basename(file)[:-4]
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=file);sc=bpy.context.scene
    arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];src=[o for o in bpy.data.objects if o.name.startswith('Mesh')][0]
    im=[m for m in bpy.data.images if m.size[0]>0][0];w,h=im.size;px=np.empty(w*h*4,np.float32);im.pixels.foreach_get(px);px=px.reshape(h,w,4)[...,:3];px=px.reshape(h//2,2,w//2,2,3).mean((1,3));h//=2;w//=2
    me=src.data;me.calc_loop_triangles();V=[v.co.copy() for v in me.vertices];tr=[tuple(t.vertices) for t in me.loop_triangles];tl=[tuple(t.loops) for t in me.loop_triangles];uv=np.array([d.uv for d in me.uv_layers[0].data])
    bvh=BVHTree.FromPolygons(V,tr);A=np.array(V);ht=A[:,2].max();scl=HT/ht;B=arm.data.bones
    pr=np.concatenate([A@np.array(U[0]),A@np.array(U[1])]);vr=(pr.min()-.02,pr.max()+.02);xr=abs(A[:,0]).max()+.02;cw,ch=CW//2,CH;cells=[]
    for sd in(0,1):
        cell=np.zeros((ch,cw,3),np.float32);mk=np.zeros((ch,cw),np.float32);z0=np.zeros((ch,cw),np.float32)
        for yy in range(ch):
            for xx in range(cw):
                o=Vector(((xx+.5)/cw*2*xr-xr,0,0))+U[sd]*(vr[0]+(yy+.5)/ch*(vr[1]-vr[0]));q,n,ti,_=bvh.ray_cast(o+D[sd]*4,-D[sd])
                if ti is None:continue
                a,b,c=[A[k] for k in tr[ti]];P=np.array(q);v0,v1,v2=b-a,c-a,P-a;d00,d01,d11,d20,d21=v0@v0,v0@v1,v1@v1,v2@v0,v2@v1;de=d00*d11-d01*d01 or 1e-9;vv=(d11*d20-d01*d21)/de;ww=(d00*d21-d01*d20)/de
                t=uv[tl[ti][0]]*(1-vv-ww)+uv[tl[ti][1]]*vv+uv[tl[ti][2]]*ww;cell[yy,xx]=px[int(t[1]*h)%h,int(t[0]*w)%w];mk[yy,xx]=1
        cells.append(np.concatenate([pull(cell,mk),mk[...,None]],2))
    R=dict(cells=np.stack(cells),scl=scl,ht=ht,xr=xr,vr=vr,heads=np.array([B[b].head_local for b in BN]))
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
