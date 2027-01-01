# First half of tools/bake_arms.py: takes raw models of millions of triangles and leaves, per model, <name>.npz (20,000 triangles as soup, P and UV, glTF axes), <name>.png (colour) and hi/<name>_bev, _nor, _ao.exr:
# normals with rounded edges and close occlusion from the full model, plain normals from a thinned one, so that their difference is what the thinning lost.
# N="k20 ... gunship" blender -b -P tools/bake_arms_prep.py -- <folder of glb> <out>     ONLY=nor for the plain normals alone
import bpy, sys, os, time, math
import numpy as np
RAW, OUT = sys.argv[-2:]; HI = OUT+'/hi'; os.makedirs(HI, exist_ok=True); only = os.environ.get('ONLY', '')
def start():
    bpy.ops.wm.read_factory_settings(use_empty=True); p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in p.devices]
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'GPU'; s.cycles.samples = 12; s.cycles.use_denoising = False; s.render.bake.margin = 6; return s
def maps(s, o, want):
    me = o.data; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    if me.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(44)); im = bpy.data.images.new('b', 1024, 1024, float_buffer=True, is_data=True); im.colorspace_settings.name = 'Non-Color'; m = bpy.data.materials.new('m'); m.use_nodes = True; n = m.node_tree; n.nodes.clear(); me.materials.clear(); me.materials.append(m)
    N = n.nodes.new; out = N('ShaderNodeOutputMaterial'); em = N('ShaderNodeEmission'); n.links.new(em.outputs[0], out.inputs[0]); ti = N('ShaderNodeTexImage'); ti.image = im; n.nodes.active = ti
    bv = N('ShaderNodeBevel'); bv.samples = 4; bv.inputs['Radius'].default_value = .009; ge = N('ShaderNodeNewGeometry'); ao = N('ShaderNodeAmbientOcclusion'); ao.samples = 8; ao.inputs['Distance'].default_value = .09
    def half(src): a = N('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = a.inputs[2].default_value = (.5, .5, .5); n.links.new(src, a.inputs[0]); return a.outputs[0]
    for k, src in (('bev', half(bv.outputs[0])), ('nor', half(ge.outputs['Normal'])), ('ao', ao.outputs['AO'])):
        if k in want: n.links.new(src, em.inputs[0]); bpy.ops.object.bake(type='EMIT'); im.filepath_raw = f'{HI}/{name}_{k}.exr'; im.file_format = 'OPEN_EXR'; im.save()
def thinned(o, k): m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, k/len(o.data.polygons)); m.use_collapse_triangulate = True; r = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); r.calc_loop_triangles(); return r
for name in os.environ.get('N', 'k20 k21 k22 k23 k24 k25 k26 gunship').split():
    t = time.time()
    if only != 'nor':
        s = start(); bpy.ops.import_scene.gltf(filepath=f'{RAW}/{name}.glb'); o = [q for q in s.objects if q.type == 'MESH'][0]; me = o.data
        im = next(q.image for q in me.materials[0].node_tree.nodes if q.type == 'TEX_IMAGE'); im.scale(1024, 1024); im.filepath_raw = f'{OUT}/{name}.png'; im.file_format = 'PNG'; im.save()
        bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.00005); bpy.ops.object.mode_set(mode='OBJECT')
        r = thinned(o, 20000); k = len(r.loop_triangles); co = np.empty(len(r.vertices)*3); r.vertices.foreach_get('co', co); uv = np.empty(len(r.loops)*2); r.uv_layers[0].data.foreach_get('uv', uv); v = np.empty(k*3, int); r.loop_triangles.foreach_get('vertices', v); lp = np.empty(k*3, int); r.loop_triangles.foreach_get('loops', lp)
        P = co.reshape(-1, 3)[v].reshape(-1, 3, 3); U = uv.reshape(-1, 2)[lp].reshape(-1, 3, 2); np.savez(f'{OUT}/{name}.npz', P=np.stack([P[..., 0], P[..., 2], -P[..., 1]], -1), UV=np.stack([U[..., 0], 1-U[..., 1]], -1)); o.modifiers.clear(); maps(s, o, ('bev', 'ao'))
    s = start(); d = np.load(f'{OUT}/{name}.npz'); P, U = d['P'], d['UV']; P = np.stack([P[..., 0], -P[..., 2], P[..., 1]], -1).reshape(-1, 3); q, inv = np.unique(np.round(P, 5), axis=0, return_inverse=True); F = inv.reshape(-1, 3); ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])
    me = bpy.data.meshes.new('m'); me.from_pydata(q.tolist(), [], F[ok].tolist()); l = me.uv_layers.new(); W = np.stack([U[..., 0], 1-U[..., 1]], -1)[ok]; l.data.foreach_set('uv', W.reshape(-1)); o = bpy.data.objects.new('o', me); s.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = 5000/len(me.polygons); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='d'); maps(s, o, ('nor',))
    print('PREP', name, len(d['P']), round(time.time()-t, 1), 's', flush=True)
