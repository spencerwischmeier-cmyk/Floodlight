# Bakes with Cycles on the GPU what tools/bake_world.py needs from the full raw models: normals with rounded edges (bev), plain normals (nor) and close occlusion (ao), 1024 x 1024 each in the model's own uv.
# N="b0 b10 ..." blender -b -P tools/bake_world_hi.py -- <folder of b0..b19.glb and p1..p3.glb> <out folder, the HI of bake_world.py>   (b18 is the cryo sprayer, b19 the rocket battery)
import bpy, sys, os, math, time
RAW, OUT = sys.argv[-2:]; os.makedirs(OUT, exist_ok=True)
p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in p.devices]
for name in os.environ.get('N', 'b0 b1 b2 b3 b4 b5 b6 b7 b10 b11 b12 b13 b14 b15 b18 b19 p1 p2 p3').split():
    t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'GPU'; s.cycles.samples = 12; s.cycles.use_denoising = False; s.render.bake.margin = 6
    bpy.ops.import_scene.gltf(filepath=f'{RAW}/{name}.glb'); o = [q for q in s.objects if q.type == 'MESH'][0]; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; me = o.data
    if me.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0005); bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(44))  # the same angle as Soup.sharp
    im = bpy.data.images.new('b', 1024, 1024, float_buffer=True, is_data=True); im.colorspace_settings.name = 'Non-Color'; m = bpy.data.materials.new('m'); m.use_nodes = True; n = m.node_tree; n.nodes.clear(); me.materials.clear(); me.materials.append(m)
    N = n.nodes.new; out = N('ShaderNodeOutputMaterial'); em = N('ShaderNodeEmission'); n.links.new(em.outputs[0], out.inputs[0]); ti = N('ShaderNodeTexImage'); ti.image = im; n.nodes.active = ti
    bv = N('ShaderNodeBevel'); bv.samples = 4; bv.inputs['Radius'].default_value = .009; ge = N('ShaderNodeNewGeometry'); ao = N('ShaderNodeAmbientOcclusion'); ao.samples = 8; ao.inputs['Distance'].default_value = .09
    def half(src): a = N('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = a.inputs[2].default_value = (.5, .5, .5); n.links.new(src, a.inputs[0]); return a.outputs[0]
    for k, src in (('bev', half(bv.outputs[0])), ('nor', half(ge.outputs['Normal'])), ('ao', ao.outputs['AO'])): n.links.new(src, em.inputs[0]); bpy.ops.object.bake(type='EMIT'); im.filepath_raw = f'{OUT}/{name}_{k}.exr'; im.file_format = 'OPEN_EXR'; im.save()
    print(name, len(me.polygons), round(time.time()-t, 1), 's', flush=True)
