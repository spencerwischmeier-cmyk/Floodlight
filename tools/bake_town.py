# Bakes web/art/town.webp, the sheet for the ruined streets and the bridges that web/land.js builds: four house fronts, one inside wall, rubble, floor, concrete, steel.
# CUDA_VISIBLE_DEVICES=1 blender -b -t 2 -P tools/bake_town.py -- <out.png>   Everything in it is modelled here. 64 pixels a metre; each front is 16 m wide and 8 m high and repeats sideways.
import bpy, sys, math, random
import numpy as np
OUT = sys.argv[-1]; rnd = random.Random(7); r = rnd.uniform
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices()
for d in pr.devices: d.use = True
sc.cycles.device = 'GPU'; sc.cycles.samples = 96; sc.cycles.use_denoising = False; sc.view_settings.view_transform = 'Standard'; sc.render.film_transparent = False; sc.cycles.max_bounces = 3
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'
def mat(name, c, c2=None, kind='noise', sc_=1.2, dirt=.6, bw=.5, bh=.17):  # colour with grime that runs down and stains, optional bricks
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; N = t.nodes; L = t.links; b = N['Principled BSDF']; b.inputs['Roughness'].default_value = 1
    g = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); L.new(g.outputs['Object'], mp.inputs[0])
    n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = sc_; n1.inputs['Detail'].default_value = 9; n1.inputs['Roughness'].default_value = .68; L.new(mp.outputs[0], n1.inputs[0])
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 1.0; n2.inputs['Detail'].default_value = 7; m2 = N.new('ShaderNodeMapping'); m2.inputs['Scale'].default_value = (2.2, 2.2, .28); L.new(g.outputs['Object'], m2.inputs[0]); L.new(m2.outputs[0], n2.inputs[0])
    def ramp(s, a, b_, ca, cb): q = N.new('ShaderNodeValToRGB'); q.color_ramp.elements[0].position = a; q.color_ramp.elements[1].position = b_; q.color_ramp.elements[0].color = (*ca, 1); q.color_ramp.elements[1].color = (*cb, 1); L.new(s, q.inputs[0]); return q.outputs[0]
    def mix(a, b_, f, mode='MIX'):
        q = N.new('ShaderNodeMixRGB'); q.blend_type = mode
        for i, v in ((1, a), (2, b_)):
            if isinstance(v, tuple): q.inputs[i].default_value = (*v, 1)
            else: L.new(v, q.inputs[i])
        if isinstance(f, (int, float)): q.inputs[0].default_value = f
        else: L.new(f, q.inputs[0])
        return q.outputs[0]
    c2 = c2 or tuple(v*.55 for v in c)
    if kind in ('brick', 'worn'):
        bt = N.new('ShaderNodeTexBrick'); m3 = N.new('ShaderNodeMapping'); m3.inputs['Rotation'].default_value = (math.pi/2, 0, 0); L.new(g.outputs['Object'], m3.inputs[0]); L.new(m3.outputs[0], bt.inputs[0]); bt.inputs['Scale'].default_value = 1; bt.inputs['Brick Width'].default_value = bw; bt.inputs['Row Height'].default_value = bh; bt.inputs['Mortar Size'].default_value = .018; bt.inputs['Color1'].default_value = (.27, .115, .07, 1); bt.inputs['Color2'].default_value = (.15, .062, .042, 1); bt.inputs['Mortar'].default_value = (.20, .18, .155, 1)
        k = bt.outputs[0]
        if kind == 'worn': k = mix(k, ramp(n1.outputs[0], .3, .7, c2, c), ramp(n1.outputs[0], .46, .50, (1, 1, 1), (0, 0, 0)))
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .6; bp.inputs['Distance'].default_value = .03; L.new(bt.outputs[1], bp.inputs['Height']); bp.invert = True; L.new(bp.outputs[0], b.inputs['Normal'])
    else: k = ramp(n1.outputs[0], .28, .72, c2, c)
    k = mix(k, ramp(n2.outputs[0], .36, .66, (.16, .13, .10), (1, 1, 1)), dirt, 'MULTIPLY'); L.new(k, b.inputs['Base Color']); return m
M = {'brick': mat('brick', (.2, .1, .07), kind='brick'), 'cream': mat('cream', (.52, .44, .31), (.34, .28, .20), 'worn', .55), 'green': mat('green', (.26, .33, .28), (.17, .21, .18), 'worn', .5), 'conc': mat('conc', (.36, .35, .33), (.20, .195, .185)), 'pale': mat('pale', (.46, .44, .40), (.28, .27, .25)), 'dark': mat('dark', (.012, .013, .016), dirt=0), 'room': mat('room', (.035, .030, .026), (.012, .011, .010), dirt=.3), 'wood': mat('wood', (.24, .16, .095), (.09, .06, .04), sc_=5), 'frame': mat('frame', (.50, .48, .43), (.22, .2, .18)), 'steel': mat('steel', (.17, .175, .18), (.10, .06, .04), sc_=2.5), 'rust': mat('rust', (.24, .10, .05), (.09, .045, .03), sc_=4), 'red': mat('red', (.34, .05, .035), (.14, .035, .03)), 'blue': mat('blue', (.06, .13, .2), (.04, .07, .1)), 'glass': mat('glass', (.10, .135, .15), (.03, .04, .05), dirt=.3), 'paper': mat('paper', (.33, .30, .22), (.16, .15, .11), 'worn', .6), 'wall2': mat('wall2', (.24, .27, .28), (.12, .13, .13), 'worn', .6), 'tile': mat('tile', (.30, .28, .25), (.10, .09, .08), sc_=.9), 'soil': mat('soil', (.11, .09, .07), (.045, .038, .03), sc_=2)}
V8 = [(-.5, -.5, -.5), (.5, -.5, -.5), (.5, .5, -.5), (-.5, .5, -.5), (-.5, -.5, .5), (.5, -.5, .5), (.5, .5, .5), (-.5, .5, .5)]; F6 = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]; heap = {}
from mathutils import Euler
def box(c, d, m, rot=(0, 0, 0)):  # gathered by material and made into one mesh each, so that patterns run in metres and thousands of boxes stay cheap
    E = Euler(rot).to_matrix() if rot != (0, 0, 0) else None; vs, fs = heap.setdefault(m, ([], [])); n = len(vs)
    for v in V8:
        p = (v[0]*d[0], v[1]*d[1], v[2]*d[2])
        if E: p = E @ __import__('mathutils').Vector(p)
        vs.append((p[0]+c[0], p[1]+c[1], p[2]+c[2]))
    fs += [tuple(i+n for i in f) for f in F6]
def shot(name, w_, h_, px, py, top=False):
    made = []
    for m, (vs, fs) in heap.items(): me = bpy.data.meshes.new(m); me.from_pydata(vs, [], fs); me.materials.append(M[m]); o = bpy.data.objects.new(m, me); sc.collection.objects.link(o); made.append(o)
    heap.clear(); sc.render.resolution_x = px; sc.render.resolution_y = py; sc.render.resolution_percentage = 100; cam.data.ortho_scale = max(w_, h_)
    if top: cam.location = (w_/2, h_/2, 20); cam.rotation_euler = (0, 0, 0)
    else: cam.location = (w_/2, -20, h_/2); cam.rotation_euler = (math.pi/2, 0, 0)
    sc.render.filepath = f'/tmp/town_{name}.png'; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(sc.render.filepath, check_existing=False); a = np.array(im.pixels[:]).reshape(py, px, 4)[::-1, :, :3]
    for o in made: bpy.data.objects.remove(o)
    return a
# A front: the wall is made of boxes round the openings. x to the right, z up, the face at y 0, rooms behind it.
def front(wall, trim, wins, shop=False, seed=1):
    rnd.seed(seed); box((8, 1.6, 4), (20, .1, 9), 'room'); xs = sorted(wins); z = [(0.95, 2.45), (4.15, 5.75)] if not shop else [(.35, 2.55), (4.15, 5.75)]
    for s, (z0, z1) in enumerate(z):
        lo = 0 if s == 0 else z[0][1]; cols = xs if not (shop and s == 0) else [(.5, 3.6), (4.3, 5.3), (6.0, 9.6), (10.3, 11.2), (11.9, 15.5)]; spans = []; px = -1
        for a, b in cols: spans.append((px, a)); px = b
        spans.append((px, 17)); box((8, .2, (lo+z0)/2), (18, .4, z0-lo), wall)
        for a, b in spans: box(((a+b)/2, .2, (z0+z1)/2), (b-a, .4, z1-z0), wall)
        for a, b in cols:
            c = (a+b)/2; W = b-a; door = s == 0 and (W < 1.2 if shop else abs(c-8) < .9)
            box((c, -.03, z1+.12), (W+.3, .2, .22), trim)
            if door: box((c, .05, z0/2), (W+.02, .45, z0), 'dark'); box((c, .32, z1/2), (W, .08, z1), rnd.choice(['wood', 'blue', 'green'])); continue
            box((c, -.06, z0-.06), (W+.3, .32, .12), trim)
            for q in (a+.05, b-.05) + ((c,) if W < 2 else tuple(a+W*k/3 for k in (1, 2))): box((q, .2, (z0+z1)/2), (.08, .09, z1-z0), 'frame')
            box((c, .2, z0+.05), (W, .09, .08), 'frame'); box((c, .2, z1-.05), (W, .09, .08), 'frame'); box((c, .2, z0+(z1-z0)*.66), (W, .08, .06), 'frame'); k = r(0, 1)
            if k < .32:  # boarded up
                for i in range(rnd.randint(3, 5)): box((c+r(-.1, .1), -.03, z0+.25+i*(z1-z0-.3)/4), (W+.35, .05, .2), 'wood', (0, r(-.13, .13), 0))
            elif k < .66:  # what is left of the glass
                for i in range(4): h = r(.2, .9)*(z1-z0)*.6; box((a+W*(i+.5)/4, .22, z0+h/2), (W/4*.8, .02, h), 'glass', (0, r(-.1, .1), 0))
            elif k < .8: box((c+W*.22, .4, (z0+z1)/2), (W*.4, .03, z1-z0), rnd.choice(['paper', 'red', 'blue']))
    box((8, .2, (2.45+4.15)/2), (18, .39, 1.7), wall); box((8, .2, (5.75+8.5)/2), (18, .4, 8.5-5.75), wall); box((8, -.05, 3.25), (18, .2, .22), trim); box((8, -.12, 6.55), (18, .36, .26), trim); box((8, -.06, .12), (18, .2, .24), 'conc')
    if shop:  # signs over the shop windows
        for a, b, m, t in ((.4, 5.4, 'red', .05), (5.9, 11.3, 'blue', -.02), (11.8, 15.6, 'green', .03)):
            box(((a+b)/2, -.14, 2.92), (b-a, .14, .58), m, (0, t*.3, 0))
            for i in range(int((b-a-.6)/.55)): box((a+.5+i*.55, -.23, 2.92), (.34, .03, r(.22, .36)), 'pale')
    for x in (r(3.2, 4), r(11.8, 12.6)):
        box((x, -.1, 3.3), (.11, .12, 6.6), 'steel')
        for z_ in (1, 3, 5): box((x, -.1, z_), (.18, .16, .08), 'rust')
    for i in range(3): box((r(1, 15), -.25, r(3.5, 3.9)), (.75, .5, .5), 'pale')
    for i in range(26):  # holes shot into it: dark pits with a pale rim
        x, zz, q = r(0.3, 15.7), r(.3, 7.8), r(.05, .2); box((x, -.005, zz), (q*2.0, .03, q*1.7), 'pale', (0, r(0, 3), 0)); box((x, -.012, zz), (q*1.1, .04, q), 'dark', (0, r(0, 3), 0))
pairs = lambda n, W, o: [(o+i*(16/n), o+i*(16/n)+W) for i in range(n)]
T = {}
front('brick', 'pale', pairs(6, 1.3, .7), seed=3); T['brick'] = shot('brick', 16, 8, 1024, 512)
front('cream', 'pale', pairs(5, 1.5, .85), seed=5); T['cream'] = shot('cream', 16, 8, 1024, 512)
front('conc', 'conc', pairs(5, 2.5, .35), seed=9); T['conc'] = shot('conc', 16, 8, 1024, 512)
front('green', 'pale', pairs(6, 1.2, .75), True, 11); T['shop'] = shot('shop', 16, 8, 1024, 512)
# Inside walls: two floors of old wallpaper, sockets of torn out beams, a skirting of plaster dust.
rnd.seed(4); box((4, .1, 1.5), (9, .2, 3.1), 'paper'); box((12, .1, 1.5), (8, .2, 3.1), 'wall2'); box((3, .1, 5.5), (7, .2, 4.9), 'wall2'); box((11.3, .1, 5.5), (9.6, .2, 4.9), 'paper'); box((8, -.05, 3.15), (18, .3, .3), 'wood')
for i in range(22): box((i*.75, -.06, 3.15), (.2, .34, .22), 'dark' if i % 3 else 'wood')
for x in (2.2, 6.1, 10.4, 14): box((x, -.01, 1.6), (1.1, .06, 1.2), 'dark'); box((x+.3, -.01, 4.9), (1.1, .06, 1.4), 'dark'); box((x, -.03, .95), (1.3, .1, .08), 'frame'); box((x+.3, -.03, 4.15), (1.3, .1, .08), 'frame')
for i in range(30): q = r(.06, .3); box((r(.4, 15.6), -.005, r(0, 8)), (q*2, .03, q), 'pale', (0, r(0, 3), 0))
T['inside'] = shot('inside', 16, 8, 1024, 512)
# Seen from above, 8 m square and repeating: rubble, floor, and plain concrete and steel for beams.
def scatter(n, f):
    for i in range(n):
        x, y = r(0, 8), r(0, 8); a = f()
        for dx in (-8, 0, 8):
            for dy in (-8, 0, 8):
                if -1.5 < x+dx < 9.5 and -1.5 < y+dy < 9.5: box((x+dx, y+dy, a[0]), a[1], a[2], a[3])
rnd.seed(8); box((4, 4, -.5), (12, 12, .5), 'soil')
scatter(900, lambda: (r(-.25, .1), (r(.12, .30), r(.10, .2), r(.08, .16)), rnd.choice(['brick']*5+['pale', 'conc']), (r(-.6, .6), r(-.6, .6), r(0, 3))))
scatter(150, lambda: (r(-.1, .2), (r(.35, .95), r(.3, .7), r(.12, .3)), rnd.choice(['conc', 'pale', 'cream', 'brick', 'conc']), (r(-.5, .5), r(-.5, .5), r(0, 3))))
scatter(46, lambda: (r(.1, .3), (r(1.0, 2.2), r(.08, .18), r(.06, .12)), rnd.choice(['wood', 'wood', 'rust', 'steel']), (r(-.15, .15), r(-.15, .15), r(0, 3))))
T['rubble'] = shot('rubble', 8, 8, 512, 512, True)
rnd.seed(9); box((4, 4, -.5), (12, 12, .8), 'tile')
for i in range(-1, 17):
    for j in range(-1, 17):
        if rnd.random() < .8: box((i*.5+.25, j*.5+.25, -.08), (.485, .485, .05), rnd.choice(['tile', 'tile', 'pale', 'conc']), (r(-.02, .02), r(-.02, .02), 0))
scatter(160, lambda: (-.02, (r(.06, .3), r(.06, .2), r(.05, .12)), rnd.choice(['brick', 'pale', 'wood', 'conc']), (r(-.4, .4), r(-.4, .4), r(0, 3))))
T['floor'] = shot('floor', 8, 8, 512, 512, True)
rnd.seed(10); box((4, .2, 4), (10, .4, 10), 'pale')
for z_ in (2, 4, 6): box((4, -.002, z_), (10, .02, .03), 'dark')
for x in (0, 2.67, 5.33, 8): box((x, -.002, 4), (.03, .02, 10), 'dark')
for i in range(26): q = r(.05, .22); box((r(0, 8), -.004, r(0, 8)), (q*2, .03, q), 'conc', (0, r(0, 3), 0))
for i in range(7): box((r(.5, 7.5), .0, r(0, 8)), (.03, .05, r(.5, 1.3)), 'rust', (0, r(-.2, .2), 0))
T['concrete'] = shot('concrete', 8, 8, 512, 512)
rnd.seed(12); box((4, .2, 4), (10, .4, 10), 'steel')
for z_ in range(0, 9):
    box((4, -.03, z_), (10, .08, .12), 'rust')
    for x in range(0, 33): box((x*.25, -.05, z_), (.06, .06, .06), 'steel')
for i in range(60): box((r(0, 8), -.002, r(0, 8)), (r(.1, .7), .015, r(.1, .5)), 'rust', (0, r(0, 3), 0))
T['steel'] = shot('steel', 8, 8, 512, 512)
A = np.zeros((2048, 2048, 3))
for n, x, y in (('brick', 0, 0), ('cream', 1024, 0), ('conc', 0, 512), ('shop', 1024, 512), ('inside', 0, 1024), ('rubble', 1024, 1024), ('floor', 1536, 1024), ('concrete', 1024, 1536), ('steel', 1536, 1536)): h, w_ = T[n].shape[:2]; A[y:y+h, x:x+w_] = T[n]
np.save(OUT+'.npy', (np.clip(A, 0, 1)*255+.5).astype(np.uint8)); print('done')
