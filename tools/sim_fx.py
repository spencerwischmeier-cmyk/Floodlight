# Gas simulations (Mantaflow) for the flipbook art/fx.webp; tools/bake_fx.py turns them into pictures.
# Usage: blender -b -t 3 -P tools/sim_fx.py -- kind outdir resolution   (kind: blast dust flame smoke column muzzle)
import bpy,sys,math,random,numpy as np,os,time
kind,out,res=sys.argv[sys.argv.index('--')+1:][:3];res=int(res);os.makedirs(out,exist_ok=True);random.seed(7);bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene;S.render.fps=24
K=dict(blast=dict(n=60,size=(4,4,5.6),vort=.55,a=.2,b=2.1,burn=.40,fsm=1.6,fv=.8,tmax=3.2,tig=1.6,diss=0),
 dust=dict(n=54,size=(4,4,4),vort=.5,a=-.5,b=0,diss=50,floor=1),
 flame=dict(n=76,size=(2,2,3),vort=.9,a=.3,b=5.,burn=.80,fsm=.3,fv=.7,tmax=3,tig=1.4,diss=9),
 smoke=dict(n=44,size=(4,4,4),vort=.7,a=0,b=.9,diss=0),
 column=dict(n=102,size=(2.8,2.8,6),vort=.5,a=.1,b=2.4,diss=0),
 muzzle=dict(n=7,size=(2,2,3),vort=.4,a=.1,b=.6,burn=1.1,fsm=.4,fv=.5,tmax=3,tig=1.4,diss=10))[kind]
sx,sy,sz=K['size'];n=K['n'];S.frame_start=1;S.frame_end=n
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,sz/2));D=bpy.context.object;D.scale=K['size'];bpy.ops.object.transform_apply(location=False,scale=True)
m=D.modifiers.new('f','FLUID');m.fluid_type='DOMAIN';d=m.domain_settings;d.domain_type='GAS';d.resolution_max=res;d.cache_type='REPLAY';d.cache_directory='/tmp/fxcache_'+kind+str(res);d.cache_frame_start=1;d.cache_frame_end=n
d.use_adaptive_domain=False;d.use_noise=False;d.vorticity=K['vort'];d.alpha=K['a'];d.beta=K['b'];d.cfl_condition=4;d.timesteps_max=4;d.timesteps_min=1
if 'burn' in K: d.burning_rate=K['burn'];d.flame_smoke=K['fsm'];d.flame_vorticity=K['fv'];d.flame_max_temp=K['tmax'];d.flame_ignition=K['tig']
if K['diss']: d.use_dissolve_smoke=True;d.dissolve_speed=K['diss'];d.use_dissolve_smoke_log=True
for s in('front','back','left','right','top','bottom'): setattr(d,'use_collision_border_'+s,bool(K.get('floor')) and s=='bottom')
tx=bpy.data.textures.new('n','CLOUDS');tx.noise_scale=.35;tx.noise_depth=3
def src(r,loc,ty,dens=1,temp=1,fuel=1,vn=0,v=(0,0,0),t0=1,t1=None,tex=1,sc=(1,1,1),sub=3,rough=0):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=r,location=loc,scale=sc);o=bpy.context.object;bpy.ops.object.transform_apply(location=False,scale=True)
    if rough:
        for q in o.data.vertices: q.co*=1+rough*(random.random()*2-1)
    f=o.modifiers.new('f','FLUID');f.fluid_type='FLOW';f=f.flow_settings;f.flow_type=ty;f.flow_behavior='INFLOW';f.density=dens;f.temperature=temp;f.fuel_amount=fuel;f.surface_distance=.5;f.volume_density=1;f.subframes=8 if kind=='muzzle' else 2
    if vn or any(v): f.use_initial_velocity=True;f.velocity_normal=vn;f.velocity_coord=v;f.velocity_factor=0
    if tex: f.use_texture=True;f.noise_texture=tx;f.texture_size=1.;f.texture_map_type='AUTO'
    if t1:
        f.use_inflow=True;f.keyframe_insert('use_inflow',frame=t0);f.use_inflow=False;f.keyframe_insert('use_inflow',frame=t1+1)
        if t0>1: f.keyframe_insert('use_inflow',frame=1);f.use_inflow=True;f.keyframe_insert('use_inflow',frame=t0)
    return o,f
def fling(r,v,g,t1,ty='SMOKE',dens=1.5,temp=0,fuel=1,z0=.1):
    o,f=src(r,(0,0,z0),ty,dens,temp,fuel,0,(0,0,0),1,t1,0,sub=2)
    for q in range(1,t1+4): t=(q-1)/24;o.location=(v[0]*t*1.,v[1]*t,max(-.2,z0+v[2]*t-g*t*t/2));o.keyframe_insert('location',frame=q);s=max(.3,1-q/(t1*1.35));o.scale=(s,s,s);o.keyframe_insert('scale',frame=q)
R=random.random
if kind=='blast':
    src(.42,(0,0,1.0),'BOTH',1.,1.6,2.8,5,(0,0,.6),1,4,1,rough=.3)
    for i in range(14):
        a=i*2.399+R()*.7;b=math.acos(1-1.75*(i+.5)/14);c=(math.cos(a)*math.sin(b),math.sin(a)*math.sin(b),math.cos(b));src(.13+.13*R(),(.40*c[0],.40*c[1],1.0+.40*c[2]),'BOTH',1.,1.6,2.4,1,tuple(q*(2+8*R()**1.4) for q in c),1,4,1,rough=.35)
elif kind=='dust':
    src(.40,(0,0,.08),'SMOKE',1.5,.0,1,4,(0,0,4.5),1,4,1,(1,1,.45),rough=.35)
    for i in range(12):
        a=i*2.399+R();src(.10+.10*R(),(.38*math.cos(a),.38*math.sin(a),.1),'SMOKE',1.4,0,1,1,(math.cos(a)*(2+6*R()),math.sin(a)*(2+6*R()),1+3*R()),1,4,1,rough=.35)
elif kind=='flame':
    # The bed wanders and breathes, so that tongues tear off and lean.
    for i,(x,y,r) in enumerate(((0,0,.20),(-.22,.08,.12),(.23,-.10,.14),(.04,.2,.11))):
        o,f=src(r,(0,0,0),'FIRE',1,1,1.35,0,(0,0,.3),sc=(1,1,.8),rough=.2);f.texture_offset=0;f.keyframe_insert('texture_offset',frame=1);f.texture_offset=14;f.keyframe_insert('texture_offset',frame=n)
        for q in range(1,n+1,4): o.location=(x+.07*math.sin(q*.55+i*2.1),y+.07*math.cos(q*.43+i*1.3),.2+.03*math.sin(q*.8+i));o.keyframe_insert('location',frame=q);k=.8+.35*math.sin(q*.62+i*2.6);o.scale=(k,k,k);o.keyframe_insert('scale',frame=q)
elif kind=='smoke':
    src(.62,(0,0,1.75),'SMOKE',1.2,.9,1,3,(0,0,.4),1,3,1,rough=.35)
    for i in range(16):
        a=i*2.399+R()*.6;b=math.acos(1-2*(i+.5)/16);c=(math.cos(a)*math.sin(b),math.sin(a)*math.sin(b),math.cos(b));src(.16+.12*R(),(.58*c[0],.58*c[1],1.75+.58*c[2]),'SMOKE',1.2,R()*1.8,1,2,tuple(q*(1+5*R()**1.5) for q in c),1,3,1,rough=.35)
elif kind=='column':
    o,f=src(.22,(0,0,.2),'SMOKE',1.2,1.6,1,.2,(0,0,1.6),sc=(1,1,.6));f.texture_offset=0;f.keyframe_insert('texture_offset',frame=1);f.texture_offset=14;f.keyframe_insert('texture_offset',frame=n)
elif kind=='muzzle':
    src(.15,(0,0,.2),'BOTH',.6,1.5,2.,3,(0,0,14),1,2,1,rough=.3)
    for i in range(9): a=i*2.399;e=0 if i==0 else .25+.75*R();v=(52 if i==0 else 20+18*R());fling(.12 if i==0 else .055+.03*R(),(math.cos(a)*math.sin(e)*v,math.sin(a)*math.sin(e)*v,math.cos(e)*v),0,2,'BOTH',.5,1.4,1.8,.2)
for o in bpy.data.objects:
    if o.animation_data and o.animation_data.action:
        try: cs=o.animation_data.action.fcurves
        except AttributeError: cs=[c for l in o.animation_data.action.layers for s in l.strips for b in s.channelbags for c in b.fcurves]
        for c in cs:
            for k in c.keyframe_points: k.interpolation='CONSTANT' if 'inflow' in c.data_path else 'LINEAR'
t=time.time()
for f in range(1,n+1):
    S.frame_set(f);g=D.evaluated_get(bpy.context.evaluated_depsgraph_get()).modifiers[0].domain_settings;r=np.array(g.domain_resolution[:])
    def grid(p,rr):
        L=len(p)
        if L<2: return None
        a=np.empty(L,np.float32);p.foreach_get(a);k=round((L/np.prod(rr))**(1/3));return a.reshape(rr[2]*k,rr[1]*k,rr[0]*k)
    de=grid(g.density_grid,r);fl=grid(g.flame_grid,r);te=grid(g.temperature_grid,r)
    q={'d':de,'f':fl,'t':te};np.savez(f'{out}/{f:03d}.npz',**{k:v.astype(np.float16) for k,v in q.items() if v is not None})
    print('FX',kind,f,r,None if de is None else (de.shape,float(de.max()),float(de.sum())),None if fl is None else float(fl.max()),round(time.time()-t,1),flush=True)
