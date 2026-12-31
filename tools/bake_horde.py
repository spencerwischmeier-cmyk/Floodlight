# Bakes the rigged zombies into light meshes, one atlas and one animation table.
# python3 tools/bake_horde.py -- rawdir outdir   (needs bpy, numpy and Pillow; writes horde.webp and art-horde.js)
import bpy,sys,math,json,base64,os
import numpy as np
from mathutils import Matrix,Vector,Quaternion
from mathutils.bvhtree import BVHTree
raw,out=sys.argv[sys.argv.index('--')+1:][:2]
WALK,ATK,DEAD=12,10,4;FR=WALK+ATK+DEAD
AW,AH,CW,CH=1024,1024,512,341
# name, final height, near tris, far tris, loop start, loop length, texture cell
T=[('z0',1.75,600,110,41,33),('z4',1.75,600,110,41,33),('z1',1.72,600,110,0,13.6),('z2',3.7,700,140,41,33),('z3',2.0,640,132,41,33)]
atlas=np.zeros((AH,AW,3),np.float32);TI=20*math.pi/180
VU=[];VX=[];IDX=[];AN=[];meta=[];base=0
UP=Vector((0,0,1));FW=Vector((0,-1,0))
def rot(pb,q,arm):
    h=pb.matrix.translation.copy();pb.matrix=Matrix.Translation(h)@q.to_matrix().to_4x4()@Matrix.Translation(-h)@pb.matrix;bpy.context.view_layer.update()
def aim(arm,b,c,d,k=1):
    p=arm.pose.bones;cur=(p[c].matrix.translation-p[b].matrix.translation).normalized();q=cur.rotation_difference(Vector(d).normalized());rot(p[b],Quaternion().slerp(q,k),arm)
def X(a):return Quaternion((1,0,0),math.radians(a))   # + leans back, - leans to the front (-y)
def Y(a):return Quaternion((0,1,0),math.radians(a))
def Z(a):return Quaternion((0,0,1),math.radians(a))
def arms(arm,l,r,k=1,bend=.35):
    for s,(sx,sy,sz),g in(('Left',l,1),('Right',r,-1)):
        aim(arm,s+'Arm',s+'ForeArm',(sx*g,-sy,sz),k);aim(arm,s+'ForeArm',s+'Hand',(sx*g*.3,-sy,sz+bend),k);aim(arm,s+'Hand',s+'Hand_End',(sx*g*.2,-sy,sz-bend*.6),k)
def spine(arm,lean,side=0,twist=0):
    p=arm.pose.bones
    for b in('Spine02','Spine01'):rot(p[b],Y(side/2)@Z(twist/2)@X(lean/2),arm)
def pose(arm,i,u):
    s=math.sin(u*2*math.pi);c=math.cos(u*2*math.pi);p=arm.pose.bones
    if i==0:spine(arm,16,3*s);arms(arm,(.25,1,-.12+.1*s),(.12,1,-.35-.1*s));rot(p['Head'],Y(16)@X(-6+4*c),arm)
    if i==1:spine(arm,13,-9+3*s);arms(arm,(.2,1,.02+.08*c),(.45,.5,-1),.9);rot(p['Head'],Y(-24)@X(8),arm)
    if i==2:spine(arm,10,0);arms(arm,(.3,1,-.25+.35*s),(.3,1,-.25-.35*s),.6);rot(p['Head'],X(-14),arm)
    if i==3:spine(arm,17,4*s);arms(arm,(.75,.8,-.75+.2*s),(.75,.8,-.75-.2*s),.8,.5);rot(p['Head'],X(-10),arm)
    if i==4:spine(arm,-3,6*s);arms(arm,(.95,.45,-.75+.1*s),(.95,.45,-.75-.1*s),.8);rot(p['Head'],Y(10*s),arm)
def claw(arm,i,u):
    s=math.sin(u*2*math.pi);w=1.0 if i!=3 else 1.25;p=arm.pose.bones
    spine(arm,22 if i!=4 else 8,0,14*s);arms(arm,(.25*w,1,.35+.95*s),(.25*w,1,.35-.95*s),1,.25);rot(p['Head'],X(-12+6*abs(s)),arm)
def dead(arm,i,j):
    for pb in arm.pose.bones:pb.matrix_basis=Matrix()
    bpy.context.view_layer.update();p=arm.pose.bones
    def limb(a,b,c,d,e):aim(arm,a,b,d);aim(arm,b,c,e)
    # upper arm, forearm, thigh, shin for left and right; then spine lean/side/twist, head, roll on the ground
    Q=[[(.9,.2,-.3),(.5,-.2,.9),(-.4,-.1,-.9),(.6,-.6,-.2),(.3,-.6,-.75),(.25,.6,-.9),(-.35,0,-1),(-.25,.1,-1),(0,6,10),Y(28)@Z(30),0],
       [(.3,-.5,-.8),(-1,-.3,.1),(-.7,.05,.7),(.2,-.1,1),(.75,-.35,-.6),(-.15,.15,-1),(-.12,0,-1),(-.2,.05,-1),(0,-8,-10),Z(55)@X(35),0],
       [(.1,-1,-.3),(-.2,-.6,.7),(-.3,-.7,-.7),(.2,-1,.3),(.1,-1,-.35),(0,.8,-.75),(-.1,-.65,-.8),(0,.95,-.4),(38,0,8),X(-22),82],
       [(.6,-.3,-.7),(.9,-.3,.25),(-.9,.2,.3),(-.35,-.2,-1),(.7,-.5,-.6),(-.1,.45,-.9),(.4,-.7,-.7),(.25,.55,-.8),(6,-22,40),Y(-30)@Z(-35),12]][j]
    spine(arm,*Q[8]);limb('LeftArm','LeftForeArm','LeftHand',Q[0],Q[1]);limb('RightArm','RightForeArm','RightHand',Q[2],Q[3]);limb('LeftUpLeg','LeftLeg','LeftFoot',Q[4],Q[5]);limb('RightUpLeg','RightLeg','RightFoot',Q[6],Q[7]);rot(p['Head'],Q[9],arm);rot(p['Hips'],Z(Q[10]),arm)
def pull(img,mask):                                    # fills empty texels from coarser levels, so mips do not bleed black
    if min(mask.shape)<2:return img/np.maximum(mask,1e-6)[...,None]
    h,w=mask.shape;H,W=h+h%2,w+w%2;a=np.zeros((H,W,3),np.float32);m=np.zeros((H,W),np.float32);a[:h,:w]=img*mask[...,None];m[:h,:w]=mask
    a2=a.reshape(H//2,2,W//2,2,3).sum((1,3));m2=m.reshape(H//2,2,W//2,2).sum((1,3));g=pull(np.where(m2[...,None]>0,a2/np.maximum(m2,1e-6)[...,None],0),(m2>0).astype(np.float32))
    return np.where(mask[...,None]>0,img,g.repeat(2,0).repeat(2,1)[:h,:w])
for i,(name,HT,NT,FT,f0,fl) in enumerate(T):
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=f'{raw}/{name}.glb');sc=bpy.context.scene
    arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];src=[o for o in bpy.data.objects if o.name.startswith('Mesh')][0]
    im=[m for m in bpy.data.images if m.size[0]>0][0];w,h=im.size;px=np.empty(w*h*4,np.float32);im.pixels.foreach_get(px);px=px.reshape(h,w,4)[...,:3];px=px.reshape(h//2,2,w//2,2,3).mean((1,3));h//=2;w//=2
    me=src.data;me.calc_loop_triangles();V=[v.co.copy() for v in me.vertices];tr=[tuple(t.vertices) for t in me.loop_triangles];tl=[tuple(t.loops) for t in me.loop_triangles];uv=np.array([d.uv for d in me.uv_layers[0].data])
    bvh=BVHTree.FromPolygons(V,tr);A=np.array(V);ht=A[:,2].max();scl=HT/ht
    D=[Vector((0,-math.cos(TI),math.sin(TI))),Vector((0,math.cos(TI),math.sin(TI)))];U=[Vector((0,math.sin(TI),math.cos(TI))),Vector((0,-math.sin(TI),math.cos(TI)))]
    pr=np.concatenate([A@np.array(U[0]),A@np.array(U[1])]);vr=(pr.min()-.02,pr.max()+.02);xr=abs(A[:,0]).max()+.02;cw,ch=CW//2,CH;ox,oy=(i%2)*CW,(i//2)*CH
    for sd in(0,1):
        cell=np.zeros((ch,cw,3),np.float32);mk=np.zeros((ch,cw),np.float32)
        for yy in range(ch):
            for xx in range(cw):
                o=Vector(((xx+.5)/cw*2*xr-xr,0,0))+U[sd]*(vr[0]+(yy+.5)/ch*(vr[1]-vr[0]))
                q,n,ti,_=bvh.ray_cast(o+D[sd]*4,-D[sd])
                if ti is None:continue
                a,b,c=[A[k] for k in tr[ti]];P=np.array(q);v0,v1,v2=b-a,c-a,P-a;d00,d01,d11,d20,d21=v0@v0,v0@v1,v1@v1,v2@v0,v2@v1;de=d00*d11-d01*d01 or 1e-9;vv=(d11*d20-d01*d21)/de;ww=(d00*d21-d01*d20)/de
                t=uv[tl[ti][0]]*(1-vv-ww)+uv[tl[ti][1]]*vv+uv[tl[ti][2]]*ww;cell[yy,xx]=px[int(t[1]*h)%h,int(t[0]*w)%w];mk[yy,xx]=1
        atlas[oy:oy+ch,ox+sd*cw:ox+sd*cw+cw]=pull(cell,mk)
    objs=[]
    for lod,tris in((0,NT),(1,FT)):
        o=src.copy();o.data=src.data.copy();sc.collection.objects.link(o);bpy.context.view_layer.objects.active=o
        for q in bpy.context.selected_objects:q.select_set(False)
        o.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=.0008*ht);bpy.ops.object.mode_set(mode='OBJECT')
        am=[m for m in o.modifiers if m.type=='ARMATURE'];[o.modifiers.remove(m) for m in am]
        n0=sum(len(p.vertices)-2 for p in o.data.polygons);d=o.modifiers.new('d','DECIMATE');d.ratio=min(1,tris/n0);d.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier='d')
        m=o.data;m.shade_smooth();co=np.array([v.co for v in m.vertices]);nn=np.array([v.vector for v in m.vertex_normals]);rest=co.copy()
        gn={g.index:g.name for g in o.vertex_groups};W=[{gn[g.group]:g.weight for g in v.groups} for v in m.vertices];B=arm.data.bones
        def wt(k,*s):return sum(x for n,x in W[k].items() if any(q in n for q in s))
        for k in range(len(co)):
            hd=wt(k,'Head','neck');ha=wt(k,'Hand');z=co[k,2]/ht
            c=np.array(B['Head'].head_local);co[k]+=(co[k]-c)*(.13 if i!=3 else 0)*wt(k,'Head')
            for s in('Left','Right'):co[k]+=(co[k]-np.array(B[s+'Hand'].head_local))*.3*wt(k,s+'Hand')
            if i==4:e=math.exp(-((z-.56)/.13)**2)*(1-wt(k,'Arm','Hand'));co[k,:2]+=nn[k,:2]*.075*e;co[k,1]-=.05*e*max(0,-nn[k,1])
            if lod:co[k]+=nn[k]*ht*(.004+.010*wt(k,'Arm','Hand','Leg','Foot'))
        AOv=[]
        for k in range(len(co)):
            n=Vector(nn[k]);hit=0
            for r in range(24):
                a=r*2.39996;zz=(r+.5)/24;rr=math.sqrt(1-zz*zz);dr=Vector((math.cos(a)*rr,math.sin(a)*rr,zz));dr=n.to_track_quat('Z','Y')@dr
                if bvh.ray_cast(Vector(rest[k])+n*.012+dr*.004,dr,.45*ht)[2] is not None or (dr.z<0 and (rest[k,2]/-dr.z)<.5):hit+=1
            AOv.append(1-hit/24*.85)
        for v,c in zip(m.vertices,co):v.co=c
        key={};tri=[];uvs=[]
        for p in m.polygons:
            sd=0 if p.normal.y-p.normal.z*.3<=0 else 1;t=[]
            for k in p.vertices:
                if(k,sd) not in key:
                    key[k,sd]=len(key);r=rest[k];z=wt(k,'Head','neck','Hand')
                    uvs.append(((ox+sd*cw+(r[0]+xr)/(2*xr)*cw)/AW,(oy+(r@np.array(U[sd])-vr[0])/(vr[1]-vr[0])*ch)/AH,min(1,z),AOv[k]))
                t.append(key[k,sd])
            tri.append(t)
        am=o.modifiers.new('a','ARMATURE');am.object=arm;objs.append((o,[k for k,_ in key],tri,uvs))
    src.hide_viewport=True;act=arm.animation_data.action;fr=[]
    def grab():
        dg=bpy.context.evaluated_depsgraph_get();r=[]
        for o,ks,_,_ in objs:
            e=o.evaluated_get(dg);m=e.to_mesh();r.append((np.array([m.vertices[k].co for k in ks]),np.array([m.vertex_normals[k].vector for k in ks])));e.to_mesh_clear()
        return r
    def at(f):sc.frame_set(int(f),subframe=f-int(f))
    at(f0);h0=np.array(arm.pose.bones['Hips'].matrix.translation);at(f0+fl);h1=np.array(arm.pose.bones['Hips'].matrix.translation)
    seq=[]
    for f in range(WALK+1):
        u=f/WALK;at(f0+fl*u);pose(arm,i,u);r=grab();dr=h0*(1-u)+h1*u;dr[2]=0;seq.append([(p-dr,n) for p,n in r])
    for l in(0,1):                                      # spread the small leftover gap so that the loop closes
        gap=seq[0][l][0]-seq[WALK][l][0];print(name,l,'gap',abs(gap).max(),'tris',len(objs[l][2]),'verts',len(objs[l][1]))
        for f in range(WALK):seq[f][l]=(seq[f][l][0]+gap*(f/WALK),seq[f][l][1])
    seq=seq[:WALK];lo=min(s[0][0][:,2].min() for s in seq)
    # stance for clawing: the frame with the feet furthest apart
    best=max(range(24),key=lambda f:(at(f0+fl*f/24),abs((arm.pose.bones['LeftFoot'].matrix.translation-arm.pose.bones['RightFoot'].matrix.translation).y)*(-1 if i==2 else 1))[1])
    for f in range(ATK):
        at(f0+fl*best/24);claw(arm,i,f/ATK);r=grab();dr=np.array(arm.pose.bones['Hips'].matrix.translation);dr[2]=0;l2=r[0][0][:,2].min();seq.append([(p-dr-np.array((0,0,l2-lo)),n) for p,n in r])
    arm.animation_data.action=None
    for j in range(DEAD):dead(arm,i,j);seq.append(grab())
    for l,(o,ks,tri,uvs) in enumerate(objs):
        i0=sum(len(x) for x in IDX)
        IDX.append(np.array(tri,np.int64).reshape(-1)+base);meta.append([i0,len(tri)*3]);base+=len(ks);VU+=uvs;fr=[]
        for s in seq:
            p,n=s[l];p=(p-np.array((0,0,lo)))*scl;p=np.stack([p[:,0],p[:,2],-p[:,1]],1);n=np.stack([n[:,0],n[:,2],-n[:,1]],1)
            q=np.clip(np.round((p+4)/8*65535),0,65535).astype(np.uint16);n=n/np.maximum(np.abs(n).sum(1,keepdims=True),1e-6)
            a,b=n[:,0].copy(),n[:,2].copy();dn=n[:,1]<0;sa,sb=np.where(a<0,-1,1),np.where(b<0,-1,1);a2,b2=np.where(dn,(1-abs(b))*sa,a),np.where(dn,(1-abs(a))*sb,b)
            e=np.round((a2*.5+.5)*255).astype(np.uint16)|(np.round((b2*.5+.5)*255).astype(np.uint16)<<8);fr.append(np.concatenate([q,e[:,None]],1))
        AN.append(np.stack(fr))
# Grade: worn, washed-out cloth. Strong hues (orange armour, blue jeans) lose the most.
g=atlas@np.array((.3,.59,.11));sat=(atlas.max(2)-atlas.min(2))/np.maximum(atlas.max(2),1e-3);atlas+=(g[...,None]-atlas)*np.clip(.12+.62*sat,0,.62)[...,None]
b=atlas[CH:2*CH,CW:];b*=np.array((.95,.93,.82))*.92   # brute: greyer, sicklier
for ci,k in((0,.72),(1,.78),(4,.6)):                     # walkers and bloater take their colour from the tint in the shader
    y,x=(ci//2)*CH,(ci%2)*CW;c=atlas[y:y+CH,x:x+CW];c+=((c@np.array((.3,.59,.11)))[...,None]-c)*k
# Meat for gibs in the spare cell.
rng=np.random.default_rng(4);g=np.zeros((CH,CW),np.float32)
for f,a in((8,.5),(24,.3),(64,.2)):
    r=rng.random((f+1,f+1));yy,xx=np.linspace(0,f-.01,CH),np.linspace(0,f-.01,CW);y0,x0=yy.astype(int),xx.astype(int);fy,fx=(yy-y0)[:,None],(xx-x0)[None];g+=a*((r[y0][:,x0]*(1-fx)+r[y0][:,x0+1]*fx)*(1-fy)+(r[y0+1][:,x0]*(1-fx)+r[y0+1][:,x0+1]*fx)*fy)
g=np.clip((g-.3)*2.4,0,1)[...,None];atlas[2*CH:2*CH+CH,CW:]=np.array((.17,.035,.03))*(1-g)+np.array((.42,.13,.10))*g
an=np.concatenate(AN,1);vu=np.array(VU);ix=np.concatenate(IDX).astype(np.uint16);print('table',an.shape,'index',ix.shape)
vb=np.zeros((len(vu),4),np.uint16);vb[:,0]=np.round(vu[:,0]*65535);vb[:,1]=np.round(vu[:,1]*65535);vb[:,2]=np.round(vu[:,2]*65535);vb[:,3]=np.round(vu[:,3]*65535)
blob=vb.tobytes()+ix.tobytes()+b'\0'*(-len(ix)*2%8)+an.tobytes()
os.makedirs(out,exist_ok=True)
open(out+'/art-horde.js','w').write('// Written by tools/bake_horde.py: vertices (u v skin shade), indices, then one row of positions per frame.\nconst HORDE='+json.dumps(dict(v=len(vu),i=len(ix),walk=WALK,atk=ATK,dead=DEAD,m=meta),separators=(',',':'))+';\nconst ART_HORDE="'+base64.b64encode(blob).decode()+'";\n')
im=bpy.data.images.new('a',AW,AH);f=np.ones((AH,AW,4),np.float32);f[...,:3]=np.clip(atlas,0,1);im.pixels.foreach_set(f.reshape(-1));im.filepath_raw=out+'/horde.png';im.file_format='PNG';im.save()
from PIL import Image
Image.open(out+'/horde.png').convert('RGB').save(out+'/horde.webp',quality=84,method=6);print('done',os.path.getsize(out+'/horde.webp'),os.path.getsize(out+'/art-horde.js'))
