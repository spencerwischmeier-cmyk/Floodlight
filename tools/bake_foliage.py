# Renders the leaf, needle and grass cards used by bake_scenery.py into PNGs with a clear background.
# blender -b -P tools/bake_foliage.py -- <outdir>
import sys, os, math
import numpy as np
import bpy
OUT = sys.argv[-1]; os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(11)
sc = bpy.context.scene; [bpy.data.objects.remove(q) for q in list(bpy.data.objects)]; sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = False; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
try:
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices(); [setattr(d, 'use', True) for d in p.devices]; sc.cycles.device = 'GPU'
except Exception as e: print('cpu', e)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .85
su = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); su.data.energy = 1.4; su.data.angle = .3; su.rotation_euler = (math.radians(-38), math.radians(18), 0); sc.collection.objects.link(su)
cm = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cm.data.type = 'ORTHO'; cm.data.ortho_scale = 1; cm.location = (0, 0, 5); sc.collection.objects.link(cm); sc.camera = cm
mat = bpy.data.materials.new('m'); mat.use_nodes = True; nt = mat.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); d = nt.nodes.new('ShaderNodeBsdfDiffuse'); a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'col'; t = nt.nodes.new('ShaderNodeBsdfTranslucent'); mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .25
nt.links.new(a.outputs[0], d.inputs[0]); nt.links.new(a.outputs[0], t.inputs[0]); nt.links.new(d.outputs[0], mx.inputs[1]); nt.links.new(t.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o.inputs[0])
class G:
    def __init__(s): s.T, s.C = [], []
    def tri(s, a, b, c, col): s.T.append([a, b, c]); s.C.append(col)
    def blade(s, a, b, w, col, bend=None):  # flat tapering strip, optionally through a bend point
        a, b = np.array(a, float), np.array(b, float); pts = [a, b] if bend is None else [(1-u)**2*a+2*u*(1-u)*np.array(bend, float)+u*u*b for u in np.linspace(0, 1, 7)]
        for i in range(len(pts)-1):
            p, q = pts[i], pts[i+1]; t = q-p; n = np.array([-t[1], t[0], 0]); n /= np.linalg.norm(n)+1e-9; u0, u1 = i/(len(pts)-1), (i+1)/(len(pts)-1); w0, w1 = w*(1-u0*.85), w*(1-u1*.95)
            s.tri(p-n*w0, p+n*w0, q+n*w1, col); s.tri(p-n*w0, q+n*w1, q-n*w1, col)
    def leaf(s, p, ang, l, wd, tilt, col):
        c, sn = math.cos(ang), math.sin(ang); f = np.array([c, sn, tilt]); r = np.array([-sn, c, (rng.random()-.5)*.8]); p = np.array(p, float); m = p+f*l*.45+[0, 0, -.12*l]
        s.tri(p, m+r*wd, p+f*l, col); s.tri(p, p+f*l, m-r*wd, col)
    def render(s, name, size):
        v = np.array(s.T, float).reshape(-1, 3); me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], np.arange(len(v)).reshape(-1, 3).tolist()); l = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
        l.data.foreach_set('color', np.hstack([np.repeat(np.clip(np.array(s.C, float), 0, 1), 3, 0), np.ones((len(v), 1))]).reshape(-1)); me.materials.append(mat); ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob)
        sc.render.resolution_x = sc.render.resolution_y = size*2; sc.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True); bpy.data.objects.remove(ob); print(name, len(v)//3, flush=True)
R = rng.random; J = lambda c, k=.3: np.array(c)*(1-k/2+k*R())*(1+(R(3)-.5)*.16)
def needles(g, a, b, n, l, col, z=0):
    a, b = np.array(a), np.array(b); t = (b-a)/np.linalg.norm(b-a); th = math.atan2(t[1], t[0])
    for i in range(n):
        u = R(); p = a+(b-a)*u; sd = 1 if R() < .5 else -1; an = th+sd*(.55+.5*R()); q = [p[0]+math.cos(an)*l*(.7+.5*R()), p[1]+math.sin(an)*l*(.7+.5*R()), p[2]+(R()-.35)*l*.9]; g.blade(p, q, .0036, J(col, .7))
# pine bough from above: root at the left edge, tip at the right
g = G(); brown = [.10, .062, .038]; g.blade([-.5, 0, 0], [.46, 0, 0], .012, brown, [0, .03, .03]); GR = [.105, .150, .062]
for i in range(24):
    s = -.44+.86*(i/23); L = (.44*(1-((s+.5)/1.02))**.75+.05)*(.62+.5*R())
    if s < -.38: L *= .55
    sd = 1 if i % 2 else -1; an = sd*(.95-.25*R()); e = [s+math.cos(an)*L, math.sin(an)*L, -.02*R()]; g.blade([s, 0, .01], e, .005, brown); needles(g, [s, 0, .01], e, int(430*L)+20, .036, GR)
    for j in range(int(L*11)):
        u = .25+.7*R(); p = [s+math.cos(an)*L*u, math.sin(an)*L*u, .01]; a2 = an+(.7 if R() < .5 else -.7); l2 = L*(1-u)*.8+.03; needles(g, p, [p[0]+math.cos(a2)*l2, p[1]+math.sin(a2)*l2, .015], int(420*l2)+8, .034, GR)
needles(g, [-.1, 0, 0], [.46, 0, 0], 240, .036, GR); g.render('pine', 512)
# leafy autumn clump, nearly round; pale so that the shader can tint it
g = G()
for i in range(26):
    an = i/26*6.283+R()*.3; L = .28+.2*R(); g.blade([0, 0, -.05], [math.cos(an)*L, math.sin(an)*L, -.03], .007, [.13, .09, .06], [math.cos(an+.3)*L*.5, math.sin(an+.3)*L*.5, -.02])
for i in range(1150):
    an = R()*6.283; r = .47*math.sqrt(R())*(.86+.14*math.sin(an*5+1.3)+.08*math.sin(an*11)); c = [.62, .50, .26] if R() < .75 else [.42, .36, .20]; g.leaf([math.cos(an)*r, math.sin(an)*r, R()*.16-.1], an+(R()-.5)*2.6, .045+.03*R(), .014+.008*R(), (R()-.5)*1.2, J(c, .6))
g.render('leaf', 512)
# scrub: bare twigs with the last leaves
g = G()
def twig(p, an, L, w, dep):
    q = [p[0]+math.cos(an)*L, p[1]+math.sin(an)*L, p[2]+(R()-.5)*.06]; g.blade(p, q, w, J([.17, .125, .09], .5), [(p[0]+q[0])/2+(R()-.5)*L*.3, (p[1]+q[1])/2+(R()-.5)*L*.2, p[2]])
    if dep:
        for k in range(3): u = .35+.6*R(); twig([p[0]+(q[0]-p[0])*u, p[1]+(q[1]-p[1])*u, p[2]], an+(R()-.5)*1.5, L*(.45+.25*R()), w*.6, dep-1)
    else:
        for k in range(5): u = R(); g.leaf([p[0]+(q[0]-p[0])*u, p[1]+(q[1]-p[1])*u, p[2]+.01], R()*6.28, .032+.022*R(), .011, R()-.5, J([.50, .37, .18] if R() < .6 else [.30, .32, .15], .6))
for i in range(30): an = 1.57+(i/29-.5)*2.5; twig([(i/29-.5)*.16, -.5, (R()-.5)*.1], an+(R()-.5)*.25, .34+.26*R()*math.sin(an), .0065, 2)
g.render('bush', 512)
# tall dry grass
g = G()
for i in range(330):
    x = (R()-.5)*.42; ln = (x*1.7+(R()-.5)*.55); h = (.45+.5*R())*(1-abs(ln)*.55); c = [.60, .49, .27] if R() < .7 else [.36, .37, .18]; g.blade([x, -.5, (R()-.5)*.1], [x+ln*.62, -.5+h, (R()-.5)*.1], .0062*(.7+.6*R()), J(np.array(c)*(.55 if R() < .3 else 1), .4), [x+ln*.12, -.5+h*.7, 0])
    if R() < .13: [g.leaf([x+ln*.62-ln*.05*k, -.5+h-.018*k, .02], 1.57+(R()-.5), .03, .006, 0, J([.66, .54, .33], .3)) for k in range(5)]
g.render('grass', 512)
# reeds with seed heads
g = G()
for i in range(70): x = (R()-.5)*.5; ln = (R()-.5)*.5; h = .5+.45*R(); g.blade([x, -.5, (R()-.5)*.1], [x+ln*.7, -.5+h, 0], .009, J([.46, .42, .22], .6), [x, -.5+h*.8, 0])
for i in range(13): x = (R()-.5)*.44; h = .62+.32*R(); y = -.5+h; g.blade([x, -.5, .06], [x+.02, y, .06], .004, [.4, .34, .2]); [g.tri([x+.008, y-.13, .07], [x+.032, y-.13, .07], [x+.032, y-.02, .07], c) or g.tri([x+.008, y-.13, .07], [x+.032, y-.02, .07], [x+.008, y-.02, .07], c) for c in [J([.17, .09, .045], .3)]]
g.render('reed', 256)
# leaf litter, twigs and scraps lying flat
g = G()
for i in range(300): an = R()*6.283; r = .47*R()**.6; g.leaf([math.cos(an)*r, math.sin(an)*r, R()*.02], R()*6.28, .045+.03*R(), .016, .1, J([.42, .27, .12] if R() < .7 else [.24, .18, .10], .6))
for i in range(16): p = (R(2)-.5)*.7; an = R()*6.28; g.blade([*p, .03], [p[0]+math.cos(an)*.2, p[1]+math.sin(an)*.2, .03], .005, J([.16, .12, .085]), [p[0]+math.cos(an+.3)*.1, p[1]+math.sin(an+.3)*.1, .03])
g.render('litter', 256)
# a stand of firs from the side, for the far tree line
g = G()
for x, h, wd, z in [(-.36, .62, .11, -.2), (-.12, .74, .12, -.2), (.14, .66, .11, -.2), (.37, .72, .115, -.2), (-.26, .86, .125, 0), (.02, .97, .13, 0), (.27, .82, .12, 0), (-.42, .45, .08, .1), (.42, .5, .08, .1), (.13, .42, .08, .15)]:
    g.blade([x, -.5, z], [x, -.5+h, z], .012, [.09, .065, .05])
    for i in range(1900):
        u = R()**.8; y = -.5+h*(1-u*.9); sd = R()*2-1; r = wd*1.75*u*(.55+.45*math.sin(u*46+x*9)**2)*(.75+.4*R()); g.blade([x+sd*r*.15, y, z], [x+sd*r, y-r*.45*abs(sd)-.012, z+(1-abs(sd))*.06], .008, J([.085, .115, .062], .8))
g.render('firs', 512)
