# First half of tools/bake_arms.py. The raw models have millions of triangles and torn uv, so each is skinned anew: a voxel skin, thinned, unwrapped, and then colour, normals with rounded edges and close occlusion are baked onto it from the raw model.
# Leaves per model <name>.npz (triangle soup P and UV, glTF axes), <name>.png (colour) and hi/<name>_bev, _nor, _ao.exr.
# N="k20 ... drone" blender -b -P tools/bake_arms_prep.py -- <folder of glb> <out>
import bpy, sys, os, time, math
import numpy as np
RAW, OUT = sys.argv[-2:]; HI = OUT+'/hi'; os.makedirs(HI, exist_ok=True); ROOT = math.radians
DR = ((-.28, -.43, .36), (-.36, .40, .35), (.50, .08, .33)); dr = lambda C, i: (np.hypot(C[:, 0]-DR[i][0], C[:, 2]-DR[i][1]) < DR[i][2]) & (C[:, 1] > -.040) & (C[:, 1] < .13)
PZ, PY = (-.577, -.309, .309, .577), -.063; eng = lambda C: np.min([np.hypot(C[:, 1]-PY, C[:, 2]-z) for z in PZ], 0)
# triangles, voxel, what is cut away (by the middle of each face, glTF axes): the shredded net of the tower, half of the dump's roof, the nest's drones, the gunship's blades
JOB = dict(k20=(2000, .0085, lambda C: (C[:, 1] > .575) & (np.hypot(C[:, 0]-.18, C[:, 2]-.33) > .05)), k21=(2100, .009, None), k22=(2000, .009, None), k23=(2100, .009, None), k24=(2100, .010, lambda C: (C[:, 1] > .36) & (C[:, 2] > -.02) & (C[:, 0] > -.62)),
    k25=(1600, .009, lambda C: dr(C, 0) | dr(C, 1) | dr(C, 2)), k26=(2100, .008, None), gunship=(2000, .007, lambda C: (C[:, 0] < -.285) & (C[:, 0] > -.375) & (eng(C) > .062) & (eng(C) < .17)), drone=(520, .0045, lambda C: ~dr(C, 1)))
def strike(ob, bad):
    me = ob.data; bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_mode(type='FACE'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT'); me.polygons.foreach_set('select', bad); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.delete(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT')
def cutaway(ob, k, drop):  # only after the skin is closed, or it would collapse
    me = ob.data; v = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', v); co = np.empty(len(me.vertices)*3, np.float32); me.vertices.foreach_get('co', co); C = co.reshape(-1, 3)[v.reshape(-1, k)].mean(1); strike(ob, drop(np.stack([C[:, 0], C[:, 2], -C[:, 1]], -1)))
def crumbs(w):  # loose bits of the skin under 6 hundredths would eat the triangles of the rest
    me = w.data; n = len(me.polygons); v = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', v); F = v.reshape(n, 4); co = np.empty(len(me.vertices)*3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); L = np.arange(len(co))
    while True:
        m = L[F].min(1); N = L.copy(); np.minimum.at(N, L[F].reshape(-1), np.repeat(m, 4)); N = N[N]; N = N[N]; N = np.minimum(N, N[L])
        if (N == L).all(): break
        L = N
    lo = np.full((len(co), 3), 9.); hi = -lo; np.minimum.at(lo, L, co); np.maximum.at(hi, L, co); small = (hi-lo).max(1) < .06; bad = small[L[F[:, 0]]]; print('crumbs', bad.sum(), 'of', n)
    strike(w, bad)
for name in os.environ.get('N', ' '.join(JOB)).split():
    t = time.time(); tris, vox, drop = JOB[name]; bpy.ops.wm.read_factory_settings(use_empty=True); p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in p.devices]
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'GPU'; s.cycles.samples = 12; s.cycles.use_denoising = False
    bpy.ops.import_scene.gltf(filepath=f'{RAW}/{"k25" if name == "drone" else name}.glb'); o = [q for q in s.objects if q.type == 'MESH'][0]; me = o.data; img = next(q.image for q in me.materials[0].node_tree.nodes if q.type == 'TEX_IMAGE'); bpy.context.view_layer.objects.active = o; o.select_set(True)
    w = o.copy(); w.data = me.copy(); s.collection.objects.link(w); bpy.ops.object.select_all(action='DESELECT'); w.select_set(True); bpy.context.view_layer.objects.active = w
    m = w.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; bpy.ops.object.modifier_apply(modifier='r')
    if drop: cutaway(w, 4, drop); cutaway(o, 3, drop); bpy.context.view_layer.objects.active = w
    crumbs(w); full = len(w.data.polygons)*2; m = w.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris/full); m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
    bpy.ops.object.shade_smooth_by_angle(angle=ROOT(50)); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=ROOT(62), island_margin=.006, area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT')
    def mat(ob):
        m = bpy.data.materials.new('m'); m.use_nodes = True; n = m.node_tree; n.nodes.clear(); ob.data.materials.clear(); ob.data.materials.append(m); N = n.nodes.new; out = N('ShaderNodeOutputMaterial'); em = N('ShaderNodeEmission'); n.links.new(em.outputs[0], out.inputs[0]); return n, N, em
    n, N, em = mat(o); tx = N('ShaderNodeTexImage'); tx.image = img; bv = N('ShaderNodeBevel'); bv.samples = 4; bv.inputs['Radius'].default_value = .008; ao = N('ShaderNodeAmbientOcclusion'); ao.samples = 8; ao.inputs['Distance'].default_value = .10
    def half(n, N, src): a = N('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = a.inputs[2].default_value = (.5, .5, .5); n.links.new(src, a.inputs[0]); return a.outputs[0]
    n2, N2, em2 = mat(w); ge = N2('ShaderNodeNewGeometry'); ti = N2('ShaderNodeTexImage'); n2.nodes.active = ti; B = s.render.bake; B.margin = 8; B.cage_extrusion = .02; B.max_ray_distance = .07
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); w.select_set(True); bpy.context.view_layer.objects.active = w
    for k, tree, src in (('col', n, tx.outputs['Color']), ('bev', n, half(n, N, bv.outputs[0])), ('ao', n, ao.outputs['AO']), ('nor', n2, half(n2, N2, ge.outputs['Normal']))):
        im = bpy.data.images.new(k, 1024, 1024, float_buffer=k != 'col', is_data=k != 'col'); ti.image = im
        if k != 'col': im.colorspace_settings.name = 'Non-Color'
        tree.links.new(src, (em if tree is n else em2).inputs[0]); B.use_selected_to_active = tree is n; bpy.ops.object.bake(type='EMIT', use_selected_to_active=tree is n, cage_extrusion=.02, max_ray_distance=.07, margin=8)
        im.filepath_raw = f'{OUT}/{name}.png' if k == 'col' else f'{HI}/{name}_{k}.exr'; im.file_format = 'PNG' if k == 'col' else 'OPEN_EXR'; im.save()
    r = w.data; r.calc_loop_triangles(); k = len(r.loop_triangles); co = np.empty(len(r.vertices)*3); r.vertices.foreach_get('co', co); uv = np.empty(len(r.loops)*2); r.uv_layers.active.data.foreach_get('uv', uv); v = np.empty(k*3, int); r.loop_triangles.foreach_get('vertices', v); lp = np.empty(k*3, int); r.loop_triangles.foreach_get('loops', lp)
    P = co.reshape(-1, 3)[v].reshape(-1, 3, 3); U = uv.reshape(-1, 2)[lp].reshape(-1, 3, 2); np.savez(f'{OUT}/{name}.npz', P=np.stack([P[..., 0], P[..., 2], -P[..., 1]], -1), UV=np.stack([U[..., 0], 1-U[..., 1]], -1)); print('PREP', name, full, '->', k, round(time.time()-t, 1), 's', flush=True)
