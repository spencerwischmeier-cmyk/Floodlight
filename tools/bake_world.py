# Bakes the building, wall and prop models into web/art-world.js and web/art/world.webp.
# blender -b -P tools/bake_world.py -- <folder of b0..b15.glb and p0..p3.glb>   (Blender's python needs pillow; or plain python3 with bpy)
# Vertex, 20 bytes: int16 pos in mm x3 + pad, int8 normal x3 + part, uint16 uv x2, uint8 glow, ao, variant, tint.
# Atlas alpha marks light-giving texels: 255 is none, 128 is full.
import sys, os, json, struct, io, base64, math
import numpy as np
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from PIL import Image, ImageDraw
LOD = 1.0  # second pass bakes far versions with this share of the triangles
RAW = sys.argv[-1]; WEB = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'web'); A = 2048; H = 2560  # atlas width and height
rng = np.random.default_rng(4)

def load(f):
    d = open(f, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20+n]); b = d[28+n:]
    T = {5123: '<u2', 5125: '<u4', 5126: '<f4'}; C = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; k = C[a['type']]
        return np.frombuffer(b, T[a['componentType']], a['count']*k, v.get('byteOffset', 0)+a.get('byteOffset', 0)).reshape(-1, k)
    p = j['meshes'][0]['primitives'][0]; v = j['bufferViews'][j['images'][0]['bufferView']]; o = v.get('byteOffset', 0)
    P = acc(p['attributes']['POSITION']).astype(float); UV = acc(p['attributes']['TEXCOORD_0']).astype(float); F = acc(p['indices']).reshape(-1, 3).astype(int)
    return P[F], UV[F], Image.open(io.BytesIO(b[o:o+v['byteLength']])).convert('RGB')

# Welds corners by place, thins with Blender's collapse, returns triangle soup again.
def thin(P, UV, target):
    target = int(max(target*(LOD if target != 690 or LOD == 1 else .52), min(target, 110)))
    if len(P) <= target: return P, UV
    q, inv = np.unique(np.round(P.reshape(-1, 3), 4), axis=0, return_inverse=True); F = inv.reshape(-1, 3)
    ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); F = F[ok]; U = UV[ok]
    me = bpy.data.meshes.new('m'); me.from_pydata(q.tolist(), [], F.tolist()); l = me.uv_layers.new()
    if len(me.polygons) != len(F): raise SystemExit('lost faces')
    l.data.foreach_set('uv', U.reshape(-1)); o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = target/len(F); m.use_collapse_triangulate = True
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); r = e.to_mesh(); r.calc_loop_triangles()
    co = np.empty(len(r.vertices)*3); r.vertices.foreach_get('co', co); co = co.reshape(-1, 3); uv = np.empty(len(r.loops)*2); r.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    t = np.array([list(x.vertices) for x in r.loop_triangles]); lp = np.array([list(x.loops) for x in r.loop_triangles])
    e.to_mesh_clear(); bpy.data.objects.remove(o); return co[t], uv[lp]

def comps(P):  # connected pieces, by shared corner places
    q, inv = np.unique(np.round(P.reshape(-1, 3), 4), axis=0, return_inverse=True); F = inv.reshape(-1, 3); p = np.arange(len(q))
    def find(a):
        while p[a] != a: p[a] = p[p[a]]; a = p[a]
        return a
    for a, b, c in F: x, y, z = find(a), find(b), find(c); p[y] = x; p[find(z)] = x
    r = np.array([find(a) for a in F[:, 0]]); return [np.where(r == k)[0] for k in np.unique(r)]

# ---- atlas ----
BIG = ['b0','b1','b2','b3','b4','b7','b8','b9','b10','b12','b13','b14','b15','p3']; SMALL = ['b5','b6','b11','p0','p1','p2','sw','pad']
TILE = {n: ((i % 4)*512, i//4*512, 512) for i, n in enumerate(BIG)}; TILE.update({n: (1024+(i % 4)*256, 1536+i//4*256, 256) for i, n in enumerate(SMALL)}); TILE.update(b18=(0, 2048, 512), b19=(512, 2048, 512))  # half of the last row is free
atlas = np.full((H, A, 4), 255, np.uint8); G = 6
def put(name, img):  # img: float rgba 0..1 of any size; shrinks it and copies the rim outwards
    x, y, s = TILE[name]; i = s-2*G; im = Image.fromarray((np.clip(img, 0, 1)*255).astype(np.uint8), 'RGBA').resize((i, i), Image.LANCZOS)
    atlas[y:y+s, x:x+s] = np.pad(np.asarray(im), ((G, G), (G, G), (0, 0)), 'edge')
def tuv(name, uv): x, y, s = TILE[name]; return (np.array([x, y])+G+np.clip(uv, 0, 1)*(s-2*G))/np.array([A, H])
def noise(s, f):
    o = np.zeros((s, s)); a = .5
    while f < s//2: o += a*np.asarray(Image.fromarray(rng.random((f, f)).astype(np.float32)).resize((s, s), Image.BICUBIC)); a *= .55; f *= 2
    o -= o.min(); return o/o.max()
def fill(rgb, mask):  # grow the used texels into the empty ones so mips never fetch background
    lev = [(rgb*mask[..., None], mask.astype(float))]
    while lev[-1][0].shape[0] > 4: c, m = lev[-1]; h = c.shape[0]//2; lev.append((c.reshape(h, 2, h, 2, 3).sum((1, 3)), m.reshape(h, 2, h, 2).sum((1, 3))))
    out = lev[-1][0]/np.maximum(lev[-1][1], 1e-6)[..., None]
    for c, m in lev[-2::-1]: u = out.repeat(2, 0).repeat(2, 1); out = np.where((m > 0)[..., None], c/np.maximum(m, 1e-6)[..., None], u)
    return out
# per model: brightness, saturation, warm shift
GRADE = {'b0': (.95, 1.0), 'b1': (1.45, .9), 'b2': (1.02, .68), 'b3': (1.1, .8), 'b4': (1.12, .62), 'b5': (1.0, .9), 'b6': (.9, .72), 'b7': (.78, .7), 'b8': (1.15, 1), 'b9': (.98, .85), 'b10': (1.35, .85), 'b11': (1.0, .7), 'b12': (1.0, .38), 'b13': (1.0, .85), 'b14': (1.05, .95), 'b15': (1.2, 1), 'b18': (.58, 1.25), 'b19': (1.45, 1.1), 'p0': (.95, .12), 'p1': (.85, .75), 'p2': (.95, .85), 'p3': (1.1, .8)}
def texture(name, im, UV, P):
    c = np.asarray(im.resize((1024, 1024), Image.LANCZOS)).astype(float)/255; m = Image.new('L', (1024, 1024)); d = ImageDraw.Draw(m)
    for t in UV*1024: d.polygon([tuple(p) for p in t], fill=1, outline=1)
    r, g, b = c[..., 0], c[..., 1], c[..., 2]; mx = c.max(-1); sat = (mx-c.min(-1))/(mx+1e-3); e = np.zeros_like(r)
    if name == 'p0': c = np.clip(.45+(c-.45)*1.9, .06, 1)
    if name == 'b1': e = np.clip((r-.62)*4, 0, 1)*(sat > .55)
    if name == 'b2': e = np.clip((b-r-.05)*9, 0, 1)*(b > .2)
    if name == 'b3': e = np.clip((b-r-.13)*8, 0, 1)*(b > .45)
    if name == 'b0': e = np.clip((g-r-.035)*20, 0, 1)*(mx < .33)*(g > .1)
    if name == 'b11': e = np.clip((c.min(-1)-.86)*12, 0, 1)
    if name == 'b15': e = np.clip((b-r-.3)*5, 0, 1)*(g > .4)
    if name == 'b0':  # the door is painted like the windows but must stay dark
        c = c**.86; q = P.mean(1); w = Image.new('L', (1024, 1024), 1); d = ImageDraw.Draw(w)
        for t in UV[(q[:, 0] > .02) & (q[:, 0] < .17) & (q[:, 1] < -.23) & (q[:, 2] > .3) | (q[:, 1] < -.375)]*1024: d.polygon([tuple(p) for p in t], fill=0, outline=0)
        e = e*np.asarray(w)
        pane = (b > g*.94) & (b-r > .035) & (mx < .5) & (sat > .3); e = np.maximum(e*.25, pane*np.asarray(w)*(.55+.45*noise(1024, 40)))  # lamps burn behind the glass, not on the frames
        l = c @ [.3, .59, .11]; z = np.clip((l-.42)*5, 0, 1)[..., None]*(1-pane[..., None]); q1, q2 = noise(1024, 5), noise(1024, 60); plaster = (c*.55+l[..., None]*.45)*np.array([.50, .475, .425])*(.74+.34*q1+.30*q2)[..., None]
        c = c*(1-z)+plaster*z; bare = np.clip((q2*.5+q1*.5-.68)*22, 0, 1)[..., None]*z; c = c*(1-bare)+np.array([.235, .150, .115])*(.6+.7*q2)[..., None]*bare; gr = np.clip((g-np.maximum(r, b)-.02)*14, 0, 1)[..., None]; c = c*(1-gr*.75)+np.array([.20, .21, .15])*(.5+.9*q1)[..., None]*gr*.75
    if name == 'b2': pane = (b > r*1.18) & (b > g*1.05) & (b > .13) & (mx < .5); e = np.maximum(e*.4, pane*.9)
    k, s = GRADE[name]; l = (c @ [.3, .59, .11])[..., None]; c = np.clip((l+(c-l)*s)*k, 0, 1)
    c = fill(c, np.asarray(m) > 0); put(name, np.dstack([c, 1-e*.5]))
# plain painted swatches for the parts built here
SW = dict(steel=0x59636b, dark=0x2a2e32, rust=0x5e4030, bag=0x8a7c5c, bag2=0x776a4c, wood=0x6f5638, crate=0x86683e, olive=0x4c5540, red=0x7c2e22, yellow=0xa58330, copper=0xb8713c, cyan=0x8fdcff, warm=0xd6a262, lampred=0xff3a20, jet=0x59616a, jetdark=0x3c444c, wire=0x6f777c, conc=0x57564f, tarp=0x40503f, flame=0xffa040, tyre=0x1b1c1e, white=0xe8f0ff, sodium=0xffb33a, frost=0xbfe4ff, mine=0x4a4f3c, blade=0x767f86, mark=0x8d6a30, bulb=0xffc070)
KEYS = list(SW); sw = np.ones((256, 256, 4)); nz = noise(256, 16)
for i, k in enumerate(KEYS): y, x = i//8*32, i % 8*32; sw[y:y+32, x:x+32, :3] = np.array([SW[k]>>16&255, SW[k]>>8&255, SW[k]&255])/255*(.72+.5*nz[y:y+32, x:x+32, None])
yy, xx = np.mgrid[0:128, 0:128]; gr = np.array([.17, .19, .2])*np.where((xx % 8 < 3) | (yy % 32 < 4), 1.25, .22)[..., None]*(.6+.7*nz[:128, :128, None]); gr[(yy < 7) | (yy > 120)] = [.2, .15, .11]; sw[128:, :128, :3] = gr
pl = np.array([.29, .315, .335])*(.55+.8*nz[128:, 128:, None]); pl[(xx % 64 < 2) | (yy % 64 < 2)] *= .35; bolt = ((xx % 16-8)**2+(np.minimum(yy % 64, 63-yy % 64)-8)**2); pl[bolt < 5] *= 1.7; pl[(bolt >= 5) & (bolt < 10)] *= .5
rs = np.clip((nz[:128, 128:]-.55)*5, 0, 1)[..., None]*.7; sw[128:, 128:, :3] = pl*(1-rs)+np.array([.3, .15, .08])*rs
put('sw', sw)
def suv(k, u, v):
    if k in ('grate', 'plate'): return tuv('sw', np.stack([(128*(k == 'plate')+3+u*122)/256, (131+v*122)/256], -1))
    i = KEYS.index(k); return tuv('sw', (np.array([i % 8, i//8])*32+5+np.stack([u, v], -1)*22)/256)
def rows_(n): return np.asarray(Image.fromarray(rng.random((n, 10)).astype(np.float32)).resize((n, n), Image.BICUBIC))
n1, n2 = noise(256, 4), noise(256, 24); yy, xx = np.mgrid[0:256, 0:256]/255; ed = np.minimum(np.minimum(xx, 1-xx), np.minimum(yy, 1-yy))
pd = np.array([.36, .35, .325])*(.62+.4*n1+.32*n2)[..., None]; dirt = np.clip(1.25-ed*7+(n1-.5)*2.2, 0, 1)[..., None]; pd = pd*(1-dirt*.8)+np.array([.17, .15, .12])*(.7+.6*n2)[..., None]*dirt*.8
for q in (.5,): pd[np.abs(xx-q) < .006] *= .55; pd[np.abs(yy-q) < .006] *= .55
oil = np.clip((noise(256, 7)-.60)*7, 0, 1)[..., None]*.75; scr = np.clip((rows_(256)-.80)*6, 0, 1)[..., None]; pd = pd*.74*(1-oil)+np.array([.045, .040, .036])*oil+scr*.035
put('pad', np.dstack([pd, np.ones((256, 256))]))

# container sides and armour plate, painted here so that they stay sharp up close. Grey is paint for the shader to tint, brown is rust. Upper half: first side, lower half: second side.
def rows(n, f): return np.asarray(Image.fromarray(rng.random((max(2, n//f[0]), max(2, n//f[1]))).astype(np.float32)).resize((n, n), Image.BICUBIC))
def rusty(c, m, k=1): r = np.array([.24, .115, .055])*(.55+.9*rows(512, (4, 4)))[..., None]; return c*(1-m[..., None]*k)+r*m[..., None]*k
def drips(k, long, w0=1.5, w1=5):  # single rust runs that start at a chip and fade downwards, inside each half
    o = np.zeros((512, 512)); Y, X = np.mgrid[0:512, 0:512]
    for _ in range(k): h = rng.integers(0, 2)*256; y0 = h+rng.random()**1.6*190; x0 = rng.random()*512; l = min(long*(.25+rng.random()), h+254-y0); w = w0+(w1-w0)*rng.random()**2; t = (Y-y0)/l; o = np.maximum(o, np.where((t >= 0) & (t <= 1), (1-t)**1.4*np.exp(-((X-x0-2*np.sin(Y*.05+x0))/w/(1-.5*np.clip(t, 0, 1)))**2), 0)*(.45+.55*rng.random()))
    return o
def text(d, xy, t, size, col):
    from PIL import ImageFont
    d.text(xy, t, fill=col, font=ImageFont.load_default(size))
yy, xx = np.mgrid[0:512, 0:512]; v = (yy % 256)/256; n1, n2 = noise(512, 6), noise(512, 40)
c = np.full((512, 512, 3), .56)*(.84+.16*n1+.08*n2)[..., None]; im = Image.fromarray((np.clip(c, 0, 1)*255).astype(np.uint8)); d = ImageDraw.Draw(im); text(d, (300, 276), 'FLDU 407 113', 27, (186, 186, 180)); text(d, (402, 306), '22G1', 22, (186, 186, 180)); text(d, (36, 306), 'NORTHLINE', 54, (176, 176, 170)); d.rectangle((36, 372, 270, 377), fill=(176, 176, 170)); [text(d, (300, 420+i*13), t, 11, (176, 176, 170)) for i, t in enumerate(('MAX GROSS 30480 KG', 'TARE 2230 KG', 'CU CAP 33.2 M3'))]
c = np.asarray(im).astype(float)/255*(.94+.08*n2)[..., None]; streak = drips(95, 170, 1.5, 7); low = np.clip((v-.80)*6+(n1-.5)*1.5, 0, 1)*.8; chip = np.clip((n2-.64)*14, 0, 1)*np.clip((n1-.46)*6, 0, 1); top = np.clip((.07-v)*14+(n2-.5), 0, 1)
c = rusty(c, np.clip(streak*.8+low*.85+chip*.9+top*.7, 0, 1)); c *= (1-.45*np.clip((v-.7)*2.4, 0, 1)*n1)[..., None]; put('b8', np.dstack([c, np.ones((512, 512))]))
c = np.array([.355, .395, .425])*(.88+.18*n1+.06*n2)[..., None]; seams = np.zeros((512, 512)); bolts = np.zeros((512, 512)); shade = np.ones((512, 512))
for y0, x0, x1, y1 in ((0, 0, 512, 92), (92, 0, 300, 256), (92, 300, 512, 200), (200, 300, 512, 256), (256, 0, 236, 400), (256, 236, 512, 356), (400, 0, 236, 512), (356, 236, 512, 512)):
    k = .84+.30*rng.random(); shade[y0:y1, x0:x1] *= k; cx, cy, hx, hy = (x0+x1)/2, (y0+y1)/2, (x1-x0)/2-30, (y1-y0)/2-24; q_ = np.maximum(np.abs(xx-cx)/hx, np.abs(yy-cy)/hy); shade *= 1-.30*np.exp(-((q_-1)*min(hx, hy)/2.2)**2)+.16*np.exp(-((q_-1)*min(hx, hy)/2.2-2)**2); seams[y0:y1, x0:x0+3] = seams[y0:y0+3, x0:x1] = 1; seams[y1-1:y1, x0:x1] = .5
    for bx in range(x0+12, x1-6, 32):
        for by in (y0+11, y1-11): bolts = np.maximum(bolts, np.clip(5-np.hypot(xx-bx, yy-by), 0, 1.5))
    for by in range(y0+37, y1-24, 26):
        for bx in (x0+11, x1-11): bolts = np.maximum(bolts, np.clip(4.4-np.hypot(xx-bx, yy-by), 0, 1.5))
c *= shade[..., None]; c *= (1-.72*seams)[..., None]; streak = drips(20, 90, 2, 5); c = rusty(c, np.clip(streak*.75+np.clip((v-.84)*4+(n1-.5)*1.4, 0, 1)*.7+np.clip((n2-.72)*12, 0, 1)*np.clip((n1-.5)*6, 0, 1)*.8, 0, 1)); c = c*(1-.55*np.clip(bolts, 0, 1)[..., None])+np.array([.46, .45, .43])*(np.clip(bolts-.5, 0, 1)*.9)[..., None]
for i in range(9): a = rng.integers(60, 440); b = rng.integers(270, 440); [c.__setitem__((slice(b+j, b+j+1), slice(max(0, a+int(j*.22)+q*9), a+int(j*.22)+q*9+2)), np.array([.62, .60, .56])) for j in range(int(rng.integers(20, 60))) for q in range(3)]
hz = (yy > 470) & (yy < 500); st = ((xx+yy)//17 % 2 == 0); c[hz & st] = c[hz & st]*.35+np.array([.52, .38, .10])*.6; c[hz & ~st] *= .4; put('b9', np.dstack([c, np.ones((512, 512))]))

# ---- geometry built here ----
class Soup:
    sharp = .72
    def __init__(s): s.P, s.U, s.A = [], [], []
    def add(s, P, U, glow=0, part=0, var=0, tint=0): P = np.asarray(P, float); s.P.append(P); s.U.append(np.asarray(U, float)); s.A.append(np.tile([glow, part, var, tint], (len(P), 1)).astype(float))
    def quad(s, a, b, c, d, k, **o): U = suv(k, np.array([0, 1, 1, 0.]), np.array([0, 0, 1, 1.])); s.add([[a, b, c], [a, c, d]], [U[[0, 1, 2]], U[[0, 2, 3]]], **o)
    def box(s, c, d, k, ry=0, rz=0, face=None, **o):  # centre x, bottom y, centre z
        cy, sy, cz, sz = math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
        def p(i, j, l): x, y, z = i*d[0]/2, j*d[1], l*d[2]/2; x, y = x*cz-y*sz, x*sz+y*cz; return [c[0]+x*cy-z*sy, c[1]+y, c[2]+x*sy+z*cy]
        v = [p(-1,0,-1), p(1,0,-1), p(1,0,1), p(-1,0,1), p(-1,1,-1), p(1,1,-1), p(1,1,1), p(-1,1,1)]
        for a in ((4,7,6,5), (3,2,6,7), (1,0,4,5), (2,1,5,6), (0,3,7,4)): s.quad(*[v[i] for i in a], k, **({**o, 'glow': face} if face is not None and a[0] == 2 else o))
    def pipe(s, pts, r, k, n=5, r2=None, cap=True, **o):
        n = n if LOD == 1 or n < 4 else 4
        pts = np.asarray(pts, float); rs = np.linspace(r, r if r2 is None else r2, len(pts)); rings = []
        for i, q in enumerate(pts):
            t = pts[min(i+1, len(pts)-1)]-pts[max(i-1, 0)]; t /= np.linalg.norm(t); u = np.cross(t, [0, 1, 0] if abs(t[1]) < .9 else [1, 0, 0]); u /= np.linalg.norm(u); w = np.cross(t, u)
            rings.append([q+rs[i]*(math.cos(a)*u+math.sin(a)*w) for a in np.arange(n)/n*2*math.pi])
        for a, b in zip(rings, rings[1:]):
            for i in range(n): j = (i+1) % n; s.quad(a[i], a[j], b[j], b[i], k, **o)
        if cap:
            for g, q, f in ((rings[0], pts[0], 1), (rings[-1], pts[-1], 0)):
                for i in range(n): j = (i+1) % n; t = [q, g[j], g[i]] if f else [q, g[i], g[j]]; s.add([t], [suv(k, np.array([.5, 0, 1]), np.array([.5, 1, 1]))], **o)
    def torus(s, y, R, r, k, n=14, m=5, sy=1, **o):
        if LOD < 1: n, m = 8, 3
        p = lambda i, j: [math.cos(i/n*6.28318)*(R+r*math.cos(j/m*6.28318)), y+r*sy*math.sin(j/m*6.28318), math.sin(i/n*6.28318)*(R+r*math.cos(j/m*6.28318))]
        for i in range(n):
            for j in range(m): s.quad(p(i, j), p(i, j+1), p(i+1, j+1), p(i+1, j), k, **o)
    def pad(s, w, h=.1, round_=0):
        if round_:
            q = [[math.cos(a)*w/2, h, math.sin(a)*w/2] for a in np.arange(round_)/round_*2*math.pi]
            for i in range(round_): t = [[0, h, 0], q[(i+1) % round_], q[i]]; s.add([t], [tuv('pad', np.array([[.5+p[0]/w*.7, .5+p[2]/w*.7] for p in t]))])
            return
        a, b = w/2, w/2-.08; T = [[-b, h, -b], [b, h, -b], [b, h, b], [-b, h, b]]; L = [[-a, 0, -a], [a, 0, -a], [a, 0, a], [-a, 0, a]]; E = np.array([[0, 0], [1, 0], [1, 1], [0, 1.]]); I = .04+E*.92
        s.add([[T[0], T[3], T[2]], [T[0], T[2], T[1]]], [tuv('pad', I[[0, 3, 2]]), tuv('pad', I[[0, 2, 1]])])
        for i in range(4): j = (i+1) % 4; s.add([[L[j], L[i], T[i]], [L[j], T[i], T[j]]], [tuv('pad', np.array([E[j], E[i], I[i]])), tuv('pad', np.array([E[j], I[i], I[j]]))])
    def coil(s, y, L=1.9, r=.3, turns=5, z=0, **o):  # loose razor wire along x
        q = 6 if LOD == 1 else 3; t = np.linspace(0, 1, turns*q+1); s.pipe(np.stack([(t-.5)*L, y+r+r*np.sin(t*turns*6.28318), z+r*np.cos(t*turns*6.28318)], -1), .035, 'wire', n=2, cap=False, **o)

def bake(k, s):  # joins the pieces, smooths normals, adds soft shade, packs
    P = np.concatenate(s.P); U = np.concatenate(s.U); X = np.repeat(np.concatenate(s.A)[:, None], 3, 1)
    e = np.cross(P[:, 1]-P[:, 0], P[:, 2]-P[:, 0]); ar = np.linalg.norm(e, axis=1); ok = ar > 1e-7; P, U, X, e, ar = P[ok], U[ok], X[ok], e[ok], ar[ok]; fn = e/ar[:, None]
    _, inv = np.unique(np.round(P.reshape(-1, 3), 3), axis=0, return_inverse=True); inv = inv.reshape(-1); by = {}
    for i, v in enumerate(inv): by.setdefault(v, []).append(i//3)
    N = np.empty((len(P)*3, 3))
    for i, v in enumerate(inv): f = np.array(by[v]); m = fn[f] @ fn[i//3] > s.sharp; q = e[f[m]].sum(0); N[i] = q/(np.linalg.norm(q)+1e-12)
    still = X[:, 0, 2] == 0; big = max(np.abs(P[..., 0]).max(), 1)*3
    V = np.concatenate([P[still].reshape(-1, 3), [[-big, 0, -big], [-big, 0, big], [big, 0, big], [big, 0, -big]]]); T = np.arange(still.sum()*3).reshape(-1, 3).tolist()+[[len(V)-4, len(V)-3, len(V)-2], [len(V)-4, len(V)-2, len(V)-1]]
    tree = BVHTree.FromPolygons(V.tolist(), T); g = (1+5**.5)/2; D = np.array([[math.sqrt(1-(1-(i+.5)/40)**2)*math.cos(2*math.pi*i/g), 1-(i+.5)/40, math.sqrt(1-(1-(i+.5)/40)**2)*math.sin(2*math.pi*i/g)] for i in range(40)])
    key, first, back = np.unique(np.round(np.hstack([P.reshape(-1, 3), N]), 2), axis=0, return_index=True, return_inverse=True); ao = np.empty(len(first)); reach = 2.2
    for a, i in enumerate(first):
        n = N[i]; o = Vector(P.reshape(-1, 3)[i]+n*.03); t = np.cross(n, [1, 0, 0] if abs(n[1]) > .7 else [0, 1, 0]); t /= np.linalg.norm(t)+1e-9; b = np.cross(n, t); h = w = 0
        for d in D:
            r = tree.ray_cast(o, Vector(d[0]*t+d[1]*n+d[2]*b), reach); w += d[1]
            if r[0] is not None: h += d[1]*(1-(r[3]/reach)**2*.6)
        ao[a] = max(0, 1-h/w)
    ao = (ao[back.reshape(-1)]*255).round(); X = X.reshape(-1, 4)
    rec = np.zeros(len(N), np.dtype([('p', '<i2', 4), ('n', 'i1', 4), ('u', '<u2', 2), ('a', 'u1', 4)]))
    rec['p'][:, :3] = np.round(P.reshape(-1, 3)*1000); rec['n'][:, :3] = np.round(N*127); rec['n'][:, 3] = X[:, 1]*127; rec['u'] = np.round(U.reshape(-1, 2)*65535)
    rec['a'] = np.stack([X[:, 0]*255, ao, X[:, 2], X[:, 3]*255], -1); raw, idx = np.unique(rec.view('V20'), return_inverse=True); print(k, len(idx)//3, 'tris', len(raw), 'verts', P.reshape(-1, 3).min(0).round(2), P.reshape(-1, 3).max(0).round(2), flush=True)
    return raw.tobytes(), idx.reshape(-1).astype('<u2').tobytes()

def model(name, target, drop=None):
    P, U, im = load(f'{RAW}/{name}.glb')
    if LOD == 1: texture(name, im, U, P)
    if drop: keep = np.ones(len(P), bool); C = P.mean(1); keep[drop(C)] = False; P, U = P[keep], U[keep]
    P, U = thin(P, U, target); return P, tuv(name, U)
R = lambda P, d: {'+x': P, '-x': P*[-1, 1, -1], '+z': np.stack([P[..., 2], P[..., 1], -P[..., 0]], -1), '-z': np.stack([-P[..., 2], P[..., 1], P[..., 0]], -1)}[d]  # turns that side to +x
def plain(name, target, sc, pad=0, face='+x', sink=0, tint=0, drop=None):
    s = Soup(); P, U = model(name, target, drop); P = R(P, face); lo = P.reshape(-1, 3).min(0); hi = P.reshape(-1, 3).max(0); P = (P-[(lo[0]+hi[0])/2, lo[1], (lo[2]+hi[2])/2])*sc; P[..., 1] += (pad and .09)-sink
    if pad: s.pad(pad)
    s.add(P, U, tint=tint); return s

def top(s, x, z):  # height of the roof over a spot
    P = np.concatenate([p for p, a in zip(s.P, s.A) if a[0, 2] == 0]); a, b, c = P[:, 0], P[:, 1], P[:, 2]; d = (b[:, 2]-c[:, 2])*(a[:, 0]-c[:, 0])+(c[:, 0]-b[:, 0])*(a[:, 2]-c[:, 2]); d = np.where(np.abs(d) < 1e-9, 1e-9, d)
    u = ((b[:, 2]-c[:, 2])*(x-c[:, 0])+(c[:, 0]-b[:, 0])*(z-c[:, 2]))/d; v = ((c[:, 2]-a[:, 2])*(x-c[:, 0])+(a[:, 0]-c[:, 0])*(z-c[:, 2]))/d; k = (u >= 0) & (v >= 0) & (u+v <= 1); return float((u*a[:, 1]+v*b[:, 1]+(1-u-v)*c[:, 1])[k].max()) if k.any() else 0
def drape(s, x0, x1, z0, z1, k, var, n=6, m=5):  # sheet that follows the roof, held down by stones
    if LOD < 1: n, m = 3, 2
    g = [[[x0+(x1-x0)*i/n+.05*math.sin(j*2.1+i), top(s, min(max(x0+(x1-x0)*i/n, -1.7), 1.7), z0+(z1-z0)*j/m)+.06, z0+(z1-z0)*j/m+.05*math.sin(i*1.7)] for j in range(m+1)] for i in range(n+1)]
    for i in range(n):
        for j in range(m): s.quad(g[i][j], g[i][j+1], g[i+1][j+1], g[i+1][j], k, var=var)
    if LOD == 1: [s.box(g[a][b], [.22, .13, .18], 'conc', ry=a+b, var=var) for a, b in ((0, 1), (n, 1), (2, m), (4, 0))]
def stove(s, x, z, var): y = top(s, x, z); s.pipe([[x, y-.15, z], [x, y+.75, z]], .09, 'steel', 6, var=var); s.pipe([[x, y+.8, z], [x, y+.95, z]], .16, 'dark', 6, r2=.03, var=var)
def mast(s, x, z, var): y = top(s, x, z); s.pipe([[x, y-.1, z], [x+.03, y+2.0, z]], .03, 'dark', 3, var=var); [s.box([x, y+1.25+i*.28, z], [.9-i*.22, .03, .03], 'steel', ry=.5, var=var) for i in range(3)]; s.box([x+.1, y, z+.1], [.35, .25, .3], 'olive', ry=.3, var=var)
def planks(s, x, z, var): [s.box([x+i*.25-.4, top(s, x+i*.25-.4, z)+.02, z+.06*math.sin(i*4)], [.2, .05, 1.5], 'wood' if i % 2 else 'crate', ry=.05*math.sin(i*3), var=var) for i in range(4)]
def roofs(s, a): drape(s, *a, 'tarp', 1); stove(s, .75, -.55, 2); mast(s, -.7, .5, 3); drape(s, -a[1], -a[0], -a[3], -a[2], 'rust' if a[0] < -1 else 'conc', 4, 5, 4); planks(s, .8, .5, 2); return s
# What a gun gains with each level. `var` is the level a piece belongs to: the shader hides it below that.
def rim(s, r): P = np.concatenate([p for p, a in zip(s.P, s.A) if a[0, 1] == 0 and a[0, 2] == 0]).reshape(-1, 3); d = np.hypot(P[:, 0], P[:, 2]); return float(np.quantile(P[(d > r-.25) & (d < r+.25), 1], .97))+.03  # top of the sandbags
def chevrons(s, r, h=.12):  # one worn painted mark on each side of the pad for level 1, two for level 2; just bright enough to count from the air
    for lv in (1, 2):
        for i in range(4):
            a = i*math.pi/2; c, n = math.cos(a), math.sin(a); q = r-.12-(lv-1)*.30; p = lambda u, v, y: [c*u-n*v, y, n*u+c*v]
            for sg in (1, -1): A_, B_ = (q, 0), (q-.26, sg*.62); s.quad(*[p(u, v, h+(.10 if u > q-.1 else .05)) for u, v in ((A_, B_, (B_[0]-.20, B_[1]), (A_[0]-.20, 0)) if sg < 0 else ((A_[0]-.20, 0), (B_[0]-.20, B_[1]), B_, A_))], 'mark', glow=.19, var=lv)
def shield(s, x, y, w, h, var=1, z=0, k='plate'):  # sloped armour plate in front of the crew, turns with the gun
    s.box([x, y, z], [.10, h, w], k, rz=.22, part=1, var=var); s.box([x-.02, y+h-.04, z], [.14, .07, w+.05], 'steel', rz=.22, part=1, var=var)
def lantern(s, x, z, h=2.5, lean=.06): s.pipe([[x, 0, z], [x+lean, h, z]], .045, 'wood', 4); s.box([x+lean, h-.22, z], [.15, .20, .15], 'bulb', glow=.7); s.box([x+lean, h, z], [.26, .05, .26], 'dark')
def bags(s, a, b, rows=3, y=.09):  # a breastwork of sandbags from a to b, laid like bricks
    a, b = np.array(a, float), np.array(b, float); L = np.hypot(*(b-a)); n = max(1, round(L/.56)); d = (b-a)/L; yaw = -math.atan2(d[1], d[0])
    if LOD < 1: s.box([(a[0]+b[0])/2, y, (a[1]+b[1])/2], [L, rows*.235, .36], 'bag2', ry=yaw); return
    for j in range(rows):
        for i in range(n-(j % 2)-(j == rows-1 and i_drop(j, n))): p = a+d*(L/n)*(i+.5+.5*(j % 2)); s.box([p[0]+.03*math.sin(i*5+j), y+j*.235, p[1]+.03*math.cos(i*3+j*2)], [L/n*.97, .25, .37], ('bag', 'bag2', 'bag2')[(i*2+j) % 3], ry=yaw+.10*math.sin(i*7+j*3))
def i_drop(j, n): return 1 if n > 3 else 0
def bulbs(s, a, b, n=7, sag=.45):  # a string of small lamps
    a, b = np.array(a, float), np.array(b, float); p = [a+(b-a)*i/n-[0, sag*4*(i/n)*(1-i/n), 0] for i in range(n+1)]; s.pipe(p if LOD == 1 else p[::3]+[p[-1]], .018, 'dark', 3, cap=False); [s.box(q-[0, .12, 0], [.09, .11, .09], 'bulb', glow=.7) for q in p[1:-1]]
def build():
    M = []
    # 0 command post
    s = plain('b0', 4000, [9.8, 9.2, 8.9]); s.box([-1.62, 8.95, -1.38], [.26, .26, .26], 'lampred', glow=1)
    for i in range(6): s.box([-2.7+i*.52, 6.05, 3.0], [.5, .34, .36], 'bag' if i % 2 else 'bag2', ry=(i % 3-1)*.08); s.box([3.0, 6.05, -2.8+i*.52], [.36, .34, .5], 'bag2' if i % 2 else 'bag', ry=(i % 3-1)*.08)
    s.box([1.6, 6.05, -1.9], [1.5, .5, 1.1], 'tarp', ry=.2); s.box([.95, 2.62, 3.36], [.5, .14, .2], 'warm', glow=.9)
    # lived in and dug in: breastworks at the door and corners, lamps on poles and strings, an awning with stores, plates over the cracks, a tall mast, wire
    bags(s, (-4.55, 4.15), (-.45, 4.15)); bags(s, (2.35, 4.15), (4.55, 4.15)); bags(s, (4.6, 4.0), (4.6, 1.2)); bags(s, (-4.6, 4.0), (-4.6, .6)); bags(s, (-4.6, -3.9), (-1.6, -4.1)); bags(s, (1.2, -4.1), (4.6, -4.0)); bags(s, (-.45, 3.95), (-.45, 3.55), 2)
    for x in (-3.15, 3.15): s.pipe([[x, 5.9, 3.05], [x, 7.7, 3.05]], .05, 'dark', 4)
    bulbs(s, [-3.15, 7.65, 3.05], [3.15, 7.65, 3.05], 9, .6); bulbs(s, [3.15, 7.65, 3.05], [3.0, 7.4, -3.0], 6, .4); s.pipe([[3.0, 5.9, -3.0], [3.0, 7.45, -3.0]], .05, 'dark', 4)
    s.pipe([[-3.0, 5.9, -3.0], [-2.95, 11.2, -3.0]], .07, 'steel', 5, r2=.03); s.box([-2.95, 11.15, -3.0], [.2, .2, .2], 'lampred', glow=1); [s.box([-2.97, 8.4+i*.8, -3.0], [1.5-i*.35, .05, .05], 'steel', ry=.6) for i in range(3)]; s.pipe([[-2.95, 10.2, -3.0], [-.4, 6.1, -2.9]], .016, 'dark', 3, cap=False); s.pipe([[-2.95, 10.2, -3.0], [-3.0, 6.1, .4]], .016, 'dark', 3, cap=False)
    g = [[-4.5+i*.62, 2.55-j*.30-.10*math.sin(i*1.9+j), 3.30+j*.42] for i in range(4) for j in range(3)]
    for i in range(3):
        for j in range(2): s.quad(g[i*3+j], g[i*3+j+1], g[i*3+j+4], g[i*3+j+3], 'olive'); s.quad(g[i*3+j+3], g[i*3+j+4], g[i*3+j+1], g[i*3+j], 'olive')
    for x in (-4.45, -2.68): s.pipe([[x, .09, 4.1], [x, 1.98, 4.1]], .045, 'wood', 4)
    for x, y, z, w, h, k, a in ((-3.9, .09, 3.75, .8, .5, 'crate', .1), (-3.0, .09, 3.7, .7, .55, 'olive', -.15), (-3.85, .59, 3.72, .6, .38, 'olive', .3), (3.3, .09, 3.7, .75, .5, 'crate', .2), (4.05, .09, 3.65, .55, .7, 'olive', 0)): s.box([x, y, z], [w, h, .55], k, ry=a)
    for x, z in ((3.55, 3.2), (4.2, .3), (-4.25, -.4)): s.pipe([[x, .09, z], [x, .98, z]], .30, 'rust' if x > 4 else 'olive', 8)
    s.box([2.55, 3.05, 3.33], [1.15, .95, .07], 'plate', rz=.06); s.box([-.15, 2.95, 3.33], [.8, 1.1, .06], 'rust', rz=-.08); s.box([-2.75, 2.9, 3.33], [.7, .85, .06], 'plate', rz=.05)
    n = 8 if LOD == 1 else 4  # a torn flag on the mast: part 1 of a post is cloth, the shader waves it
    for i in range(n):
        for y0, y1, k in ((10.98, 10.50, 'olive'), (10.50, 10.28, 'mark'), (10.28, 9.84+.10*math.sin(i*2.6), 'olive')):
            a, b = -2.92+i*2.2/n, -2.92+(i+1)*2.2/n; q = [[a, y1, -3.0], [b, y1, -3.0], [b, y0, -3.0], [a, y0, -3.0]]; s.quad(*q, k, part=1); s.quad(*q[::-1], k, part=1)
    for sg in (1, -1): s.box([sg*3.62, 3.0, -.8*sg], [.07, 1.1, 1.5], 'plate', rz=0); s.box([sg*3.62, 1.0, 1.3], [.06, 1.3, 1.1], 'rust')
    M.append(s)
    s = plain('b1', 2400, [4, 5, 4]); lantern(s, 1.75, 1.7, 2.3); lantern(s, -1.8, -1.75, 2.5); bulbs(s, [1.8, 2.25, 1.7], [-1.74, 2.45, -1.75], 4, .1); M.append(s); s = roofs(plain('b2', 2300, [3.95, 5.1, 4.2], 4), (-1.2, .5, .1, 1.5)); lantern(s, 1.85, 1.85); lantern(s, -1.85, -1.85, 2.2); M.append(s); s = roofs(plain('b3', 2100, [4.2, 4.3, 3.95]), (-.9, .8, .2, 1.6)); lantern(s, -1.85, 1.8); lantern(s, 1.9, -1.8, 2.2); M.append(s); s = plain('b4', 2500, [4.2, 4.8, 4.0]); lantern(s, 1.85, 1.8, 3.0); M.append(s)
    s = plain('b5', 1500, [4.9, 6, 3.75], 4); q = s.P[-1].reshape(-1, 3); s.box([0, 2.3, q[(q[:, 1] > 2.0) & (np.abs(q[:, 0]) < 1)][:, 2].max()], [.5, .14, .14], 'warm', glow=.8); M.append(roofs(s, (-1.4, .3, -1.2, .4)))
    s = plain('b6', 2100, [3.6, 3.7, 5.0], 4, '+z', drop=None); s.pipe([[1.2, .1, 1.5], [1.2, .95, 1.5]], .3, 'red', 8); s.pipe([[.45, .1, 1.55], [.45, .95, 1.55]], .3, 'olive', 8); s.box([-1.2, .1, 1.5], [.8, .55, .6], 'crate', ry=.2); s.pipe([[-1.7, .14, -.6], [-1.8, .13, -1.5], [-.6, .13, -1.75], [.9, .13, -1.6], [1.9, .13, -1.8]], .06, 'dark', 4); s.box([1.55, 1.5, .6], [.07, .2, .3], 'warm', glow=.7); M.append(s)
    s = plain('b7', 2200, [3.85, 5, 5.4], 4); s.pipe([[1.6, .1, -1.6], [1.6, 4.6, -1.6]], .11, 'steel', 6); s.pipe([[1.6, 4.6, -1.6], [1.6, 5.1, -1.6]], .16, 'flame', 6, r2=.03, glow=1); s.pipe([[1.6, .7, -1.6], [-1.6, .7, -1.6], [-1.6, .1, -1.6]], .1, 'rust', 5); M.append(s)
    # 8 container wall: pressed ribs on the long sides, posts and rails; the second side carries the lettering. Tops differ by variant
    half = lambda name, q, x0, x1, y0, y1: tuv(name, np.array([[x0, (q+y1)/2], [x1, (q+y1)/2], [x1, (q+y0)/2], [x0, (q+y0)/2]]))
    def face(s, a, b, c, d, T, **o): s.add([[a, b, c], [a, c, d]], [T[[0, 1, 2]], T[[0, 2, 3]]], **o)
    s = Soup(); s.sharp = .9; W, H, Z = 1.0, 2.42, .98; per = 7; prof = [(0, 0), (.30, 0), (.42, 1), (.88, 1), (1, 0)]
    xs = [(-W+.06+(i+u)*(2*W-.12)/per, k) for i in range(per) for u, k in prof[:-1]]+[(W-.06, 0)] if LOD == 1 else [(-W, .4), (W, .4)]
    for sg, q in ((1, 1), (-1, 0)):
        for (x0, k0), (x1, k1) in zip(xs, xs[1:]):
            z0, z1 = sg*(Z-.075*(1-k0)), sg*(Z-.075*(1-k1)); u0, u1 = (x0*sg+W)/2/W, (x1*sg+W)/2/W
            if sg > 0: face(s, [x0, .1, z0], [x1, .1, z1], [x1, H-.06, z1], [x0, H-.06, z0], half('b8', q, u0, u1, .02, .97), tint=1)
            else: face(s, [x1, .1, z1], [x0, .1, z0], [x0, H-.06, z0], [x1, H-.06, z1], half('b8', q, u1, u0, .02, .97), tint=1)
    for sg in (1, -1): p = [[sg*W, .1, sg*Z], [sg*W, .1, -sg*Z], [sg*W, H-.06, -sg*Z], [sg*W, H-.06, sg*Z]]; face(s, *p, half('b8', 0, .1, .9, .02, .97), tint=1)
    rib = [(-Z+i*2*Z/9, (i % 2)*.045) for i in range(10)] if LOD == 1 else [(-Z, .02), (Z, .02)]
    for (z0, k0), (z1, k1) in zip(rib, rib[1:]): face(s, [-W, H-.05+k1, z1], [W, H-.05+k1, z1], [W, H-.05+k0, z0], [-W, H-.05+k0, z0], half('b8', 0, .06, .42, .06+.62*(z0+Z)/2/Z, .06+.62*(z1+Z)/2/Z), tint=1)
    if LOD == 1:
        def bar(c, d): n = len(s.P); s.box(c, d, 'steel', tint=1); s.U[n:] = [half('b8', 0, .02, .30, .72, .90)[[[0, 1, 2], [0, 2, 3]]] for _ in s.U[n:]]
        for x in (-.955, .955):
            for z in (-.95, .95): bar([x, 0, z], [.12, H+.02, .12])
        for z in (-.955, .955): bar([0, 0, z], [1.8, .13, .11]); bar([0, H-.11, z], [1.8, .12, .11])
    for i in range(4): s.box([-.74+i*.49, 2.42, .68], [.47, .26, .4], 'bag' if i % 2 else 'bag2', ry=(i % 3-1)*.09, var=1)
    s.coil(2.42, var=2, turns=4); s.box([-.42, 2.4, .25], [.85, .24, .9], 'tarp', ry=.25, var=3); s.box([.45, 2.4, -.3], [.5, .3, .4], 'crate', ry=-.3, var=3)
    for i in range(3): s.box([-.66+i*.66, 2.36, .93-.02*(i % 2)], [.62, .50+.12*(i == 1), .05], ('rust', 'plate', 'rust')[i], rz=.05*(i-1), var=4); s.box([-.66+i*.66, 2.36, -.93], [.62, .46, .05], ('plate', 'rust', 'rust')[i], rz=-.04*(i-1), var=4)
    M.append(s)
    # 9 steel wall: +z faces out. Riveted plate, ribs and rails on both faces, a grated walkway on top, plate parapets, wire that runs on into the next cell
    s = Soup()
    for sg, q in ((1, 1), (-1, 0)): face(s, [-1.01*sg, 0, .98*sg], [1.01*sg, 0, .98*sg], [1.01*sg, 3.0, .98*sg], [-1.01*sg, 3.0, .98*sg], half('b9', q, .01, .99, .02, .98))
    for sg in (1, -1): face(s, [sg*1.01, 0, sg*.98], [sg*1.01, 0, -sg*.98], [sg*1.01, 3.0, -sg*.98], [sg*1.01, 3.0, sg*.98], half('b9', 0, .05, .95, .02, .98))
    if LOD == 1:
        for x, y, w, h, z, v_ in ((-.12, .5, .86, .8, 1.0, 1), (.28, 1.75, .9, .72, 1.0, 2), (-.3, 1.7, .8, .9, -1.0, 3), (.1, .3, 1.0, .7, -1.0, 4)): n = len(s.P); s.box([x, y, z], [w, h, .09], 'plate', rz=.05*(-1)**v_, var=v_); s.U[n:] = [half('b9', 0, .5, .97, .05, .55)[[[0, 1, 2], [0, 2, 3]]] for _ in s.U[n:]]
    s.quad([-1.01, 3.06, .82], [1.01, 3.06, .82], [1.01, 3.06, -.82], [-1.01, 3.06, -.82], 'grate')
    for z in (-.9, .9): s.box([0, 2.9, z], [2.02, .62 if z > 0 else .34, .13], 'plate')
    for x in (-.52, .48):
        for z in (-1.05, 1.05): s.box([x, 0, z], [.16, 3.2 if z > 0 else 3.0, .14], 'plate')
    s.box([0, 1.5, 1.04], [2.02, .16, .1], 'steel'); s.box([0, 1.5, -1.04], [2.02, .16, .1], 'steel')
    s.coil(3.3, L=2.02, r=.25, turns=4, z=.95)
    for i in range(3): s.box([-.55+i*.5, 3.06, .55], [.48, .27, .36], 'bag' if i % 2 else 'bag2', ry=(i-1)*.09, var=1)
    for i in range(3): a = -.7+i*.7; s.pipe([[a, 2.5, 1.0], [a+.05, 3.15, 1.75]], .06, 'rust' if i % 2 else 'steel', 3, r2=.004, cap=False, var=2)
    s.box([.35, 3.06, -.35], [.75, .36, .5], 'olive', ry=.3, var=3); s.box([-.4, 3.06, .1], [.5, .3, .4], 'crate', ry=-.4, var=4); M.append(s)
    # 10 gun nest
    s = Soup(); s.pad(3.6, .07, 14); P, U = model('b10', 2500, lambda C: np.where((C[:, 1] < -.13) & (np.hypot(C[:, 0], C[:, 2]) < .35))[0]); C = P.mean(1); r = np.hypot(C[:, 0]+.02, C[:, 2]+.02); h = (C[:, 1] > .055) & (r < .36); B = (P[~h]+[0, .237, 0])*[4, 4.3, 4]; s.add(B, U[~h])
    H = R(P[h]-[-.02, .055, -.02], '-z'); a = math.radians(-9); H = np.stack([H[..., 0]*math.cos(a)-H[..., 1]*math.sin(a), H[..., 0]*math.sin(a)+H[..., 1]*math.cos(a), H[..., 2]], -1)*[7.6, 6.6, 7.4]+[0, 1.24, 0]; s.add(H, U[h], part=1); s.pipe([[0, .05, 0], [0, 1.3, 0]], .3, 'dark', 7); s.box([-1.0, .07, .75], [.7, .4, .45], 'olive', ry=.9); s.box([-.95, .07, -.8], [.6, .32, .4], 'crate', ry=-.6)
    chevrons(s, 2.02, rim(s, 1.8)); [shield(s, .62, 1.25, .5, .85, z=z) for z in (-.52, .52)]; s.box([-.55, 1.0, .75], [.9, .62, .42], 'olive', part=1, var=1)
    for z in (-.34, .34): s.pipe([[.5, 1.98, z], [2.55, 1.72, z]], .13, 'dark', 7, part=1, var=2); s.pipe([[2.35, 1.745, z], [2.62, 1.71, z]], .19, 'steel', 7, part=1, var=2); s.pipe([[1.2, 1.89, z], [1.35, 1.87, z]], .19, 'steel', 7, part=1, var=2)
    s.box([.5, 1.72, 0], [.7, .5, 1.05], 'plate', part=1, var=2); s.box([.5, 2.22, 0], [.72, .05, .3], 'mark', glow=.2, part=1, var=2); M.append(s)
    # 11 floodlight: every lamp turns with the beam
    s = Soup(); P, U = model('b11', 1150); fixed = Soup()
    for c in comps(P):
        q = P[c].reshape(-1, 3); m = q.mean(0); sc = [5, 7.6, 5]
        if m[1] > .33: s.add(R(P[c], '-x')*sc+[0, 3.8, 0], U[c], part=1)
        elif m[1] > .19 and m[2] > .075: s.add(R(P[c], '+z')*sc+[0, 3.8, 0], U[c], part=1)
        else: s.add(P[c]*sc+[0, 3.8, 0], U[c])
    for z in (.375, -.275): s.box([.70, 6.58, z], [.09, .94, .55], 'warm', rz=-.31, glow=.13, face=1, part=1); s.box([.60, 5.32, z-.05], [.09, .9, .53], 'warm', rz=-.39, glow=.13, face=1, part=1)
    for z in (.375, -.275):  # cooling ribs, clamps and a cable on the back of every lamp
        for x, y, h in ((.12, 6.44, .82), (.03, 5.16, .78)):
            s.box([x+.02, y+.02, z], [.07, h, .56], 'steel', rz=-.33, part=1)
            for i in range(5 if LOD == 1 else 2): s.box([x-.07, y+.06, z-.21+i*(.105 if LOD == 1 else .42)], [.17, h-.12, .025], 'steel', rz=-.33, part=1)
            s.box([x-.13, y+h*.38, z], [.12, .16, .2], 'yellow', rz=-.33, part=1)
        s.pipe([[-.05, 6.7, z], [-.28, 6.2, z*.8], [-.2, 5.6, z*.9], [-.12, 5.4, z]], .022, 'dark', 3, cap=False, part=1)
    for z in (.70, .05, -.60): s.box([.30, 5.0, z], [.07, 2.5, .05], 'steel', rz=-.03, part=1)
    s.box([.28, 6.16, .05], [.12, .1, 1.42], 'steel', part=1); s.box([.28, 4.96, .05], [.12, .1, 1.42], 'steel', part=1); M.append(s)
    # 12 flamethrower: cone stays, gun and tanks turn
    s = Soup(); s.pad(4); P, U = model('b12', 2300); Q = P.copy(); y = Q[..., 1]+.373; Q[..., 1] = np.where(y < .27, y*.55, y-.27*.45)*3.7; Q[..., 0] *= 3.9; Q[..., 2] = (Q[..., 2]+.06)*3.9; Q = R(Q, '+z'); Q[..., 1] += .09
    for c in comps(P): m = P[c].reshape(-1, 3); s.add(Q[c], U[c], part=0 if m[:, 1].max() < -.03 and m[:, 2].mean() > -.3 else 1)
    s.box([2.16, 2.17, 0], [.1, .12, .12], 'flame', glow=.9, part=1)
    chevrons(s, 2.0)
    for z in (-.95, .95): s.pipe([[-1.3, 1.5, z], [-.2, 1.5, z]], .32, 'red', 8, part=1, var=1); s.pipe([[-1.42, 1.5, z], [-1.3, 1.5, z]], .2, 'steel', 6, part=1, var=1); s.pipe([[-.2, 1.5, z], [.5, 1.9, z*.5], [1.5, 2.15, z*.25]], .06, 'copper', 4, cap=False, part=1, var=1)
    s.pipe([[1.9, 2.2, 0], [2.95, 2.32, 0]], .15, 'dark', 7, part=1, var=2); s.pipe([[2.75, 2.3, 0], [3.0, 2.33, 0]], .24, 'steel', 7, part=1, var=2); M.append(s)
    # 13 mortar: the loose muzzle slides back down onto the tube
    s = Soup(); s.pad(3.7, .07, 14); P, U = model('b13', 2500)
    for c in comps(P):
        q = P[c].reshape(-1, 3); m = q.mean(0); T = P[c].copy(); head = math.hypot(m[0], m[2]) < .31 and q[:, 1].max() > -.16
        if m[1] > .03 and m[0] < -.05: T += [.095, -.105, 0] if m[1] > .13 else [.06, -.06, 0]
        if head: s.add(R(T-[.03, -.344, 0], '-x')*[5, 4.7, 5]+[0, .04, 0], U[c], part=1)
        else: s.add((T+[0, .344, 0])*[4, 5.2, 4], U[c])
    s.box([.75, .07, 1.0], [.9, .4, .45], 'crate', ry=.5)
    chevrons(s, 2.02, rim(s, 1.8))
    for z in (-1.0, 1.0): s.box([-.5, .07, z], [1.1, .75, .12], 'plate', var=1)
    s.pipe([[.62, 1.9, 0], [1.55, 3.15, 0]], .42, 'dark', 9, part=1, var=2); s.pipe([[1.42, 2.98, 0], [1.6, 3.22, 0]], .54, 'steel', 9, part=1, var=2); s.pipe([[.75, 2.08, 0], [.9, 2.28, 0]], .52, 'mark', 9, glow=.14, part=1, var=2)
    for z in (-.62, .62): s.pipe([[1.35, .3, z], [1.2, 2.5, z*.7]], .1, 'steel', 5, part=1, var=2)
    M.append(s)
    # 14 tesla coil: copper column with a crown and charged rings
    s = Soup(); s.pad(4); s.box([0, .1, 0], [2.7, .55, 2.7], 'steel'); P, U = model('b14', 1700, lambda C: np.where(C[:, 1] > .415)[0]); s.add((P+[0, .5, 0])*[6.6, 4.35, 6.6]+[0, .62, 0], U)
    s.torus(4.75, .78, .3, 'steel', 16, 7, .8); s.pipe([[0, 4.4, 0], [0, 5.1, 0]], .3, 'dark', 8); s.pipe([[0, 5.0, 0], [0, 5.55, 0]], .16, 'cyan', 7, r2=.03, glow=1)
    for y in (3.35, 3.7, 4.05): s.torus(y, .47, .05, 'cyan', 14, 4, glow=.8)
    for x, z in ((-1.1, -1.1), (1.1, 1.1), (-1.1, 1.1), (1.1, -1.1)): s.pipe([[x, .6, z], [x, 1.5, z]], .15, 'copper', 6); s.pipe([[x, 1.5, z], [x, 1.75, z]], .12, 'cyan', 6, glow=.9)
    chevrons(s, 2.0); s.torus(2.55, .74, .10, 'copper', 14, 5, var=1); s.torus(2.95, .68, .10, 'copper', 14, 5, var=1)
    s.torus(5.55, .52, .2, 'steel', 14, 6, .8, var=2); s.torus(5.55, .80, .05, 'cyan', 14, 4, glow=.9, var=2); s.pipe([[0, 5.4, 0], [0, 6.5, 0]], .14, 'cyan', 7, r2=.03, glow=1, var=2)
    for i in range(4): a = i*math.pi/2; s.pipe([[1.55*math.cos(a), .6, 1.55*math.sin(a)], [1.55*math.cos(a), 2.6, 1.55*math.sin(a)]], .09, 'copper', 5, var=2); s.pipe([[1.55*math.cos(a), 2.6, 1.55*math.sin(a)], [1.55*math.cos(a), 2.95, 1.55*math.sin(a)]], .16, 'cyan', 6, glow=.9, var=2)
    M.append(s)
    # 15 rail cannon: twin rails replace the stubby barrel
    s = Soup(); s.pad(4); P, U = model('b15', 2500, lambda C: np.where((C[:, 2] > .13) & (np.abs(C[:, 0]) < .07) & (C[:, 1] > .04))[0]); C = P.mean(1); h = C[:, 1] > -.165; Q = R((P+[0, .358, .14])*[5.4, 4.5, 5.4], '+z')+[0, .09, 0]; s.add(Q[~h], U[~h]); s.add(Q[h], U[h], part=1)
    for z in (-.22, .22): s.box([2.45, 1.92, z], [2.6, .36, .15], 'dark', part=1); s.box([2.45, 2.28, z], [2.6, .06, .09], 'steel', part=1)
    for x in (1.4, 2.0, 2.6, 3.2): s.box([x, 1.84-(2-x)*-.02, 0], [.12, .54-(x-1.4)*.04, .7-(x-1.4)*.05], 'steel', part=1)
    s.box([2.45, 2.04, 0], [2.4, .12, .12], 'cyan', glow=.75, part=1); s.box([3.68, 1.86, 0], [.14, .46, .62], 'jetdark', part=1)
    chevrons(s, 2.0); [shield(s, 1.15, 1.25, .5, 1.05, z=z) for z in (-.85, .85)]
    for z in (-.42, .42): s.box([3.0, 1.86, z], [3.9, .44, .16], 'jetdark', part=1, var=2); s.box([3.0, 2.30, z], [3.9, .06, .10], 'cyan', glow=.7, part=1, var=2)
    for x in (3.9, 4.9): s.box([x, 1.8, 0], [.16, .58, 1.05], 'steel', part=1, var=2)
    for z in (-.95, .95): s.pipe([[-1.2, 1.7, z], [.2, 1.7, z]], .26, 'copper', 8, part=1, var=2)
    M.append(s)
    # 16 rock 17 tree 18 car 19 tanker
    s = plain('p0', 280, [3.5, 3.2, 4.0], sink=.35); P = s.P[0]; q, inv = np.unique(np.round(P.reshape(-1, 3), 3), axis=0, return_inverse=True)  # chipped into hard facets
    q2 = np.round(np.sin(q @ np.array([[2.1, 1.3, -.7], [1.7, -2.3, 1.1], [-1.2, .9, 2.6]])+[.3, 1.9, 4]), 3); s.P[0] = (q*(1+.13*q2[:, :1]*np.array([1, .8, 1]))+rng.normal(0, .045, q.shape))[inv.reshape(-1)].reshape(-1, 3, 3); s.sharp = .93; M.append(s); s = plain('p1', 690, [7.6, 6.7, 7.6]); M.append(s); M.append(plain('p2', 1000, [4.3, 4.6, 4.1], face='+z', tint=1))
    s = plain('p3', 1300, [6.4, 5.9, 5.6], face='+z'); C = s.P[0].mean(1); s.A[0][:, 3] = (C[:, 0] < .75) & (C[:, 1] > .95); M.append(s)
    # 20 jet
    s = Soup(); s.pipe([[-7, 0, 0], [-6, 0, 0], [0, 0, 0], [3, 0, 0], [5.4, -.1, 0]], .72, 'jet', 9); s.P = [np.where((p[..., :1] > 2.5), p*[1, .55, .55], p) for p in s.P]; s.pipe([[1.2, .55, 0], [2.6, .62, 0], [3.7, .3, 0]], .4, 'cyan', 6, r2=.1)
    for z in (-.42, .42): s.pipe([[-7.6, 0, z], [-6.4, 0, z]], .4, 'jetdark', 8); s.pipe([[-8.9, 0, z], [-7.6, 0, z]], .08, 'flame', 6, r2=.36, glow=1)
    for q in (-1, 1):
        for a, b, c, d, t in (([2.2, 0, q*.5], [-3.6, 0, q*6.2], [-5, 0, q*6.2], [-4.4, 0, q*.5], .12), ([-5, .1, q*.5], [-7, .1, q*2.8], [-7.8, .1, q*2.8], [-7, .1, q*.5], .08), ([-4.2, .3, q*.6], [-6.6, 2.5, q*1.2], [-7.5, 2.5, q*1.2], [-6.8, .3, q*.6], .08)):
            s.quad(a, b, c, d, 'jet'); s.quad(d, c, b, a, 'jet')
        s.pipe([[-3, -.35, q*3], [-.6, -.35, q*3]], .16, 'white', 5, r2=.05)
    M.append(s)
    # 21 cryo sprayer: plate and tanks stay, the gun on top turns. Its barrel points to -x and it turns about the middle of the plate
    s = Soup(); s.pad(3.9); P, U = model('b18', 2300); C = P.mean(1); h = C[:, 1] > .10; Q = R(P-[.115, -.336, 0], '-x')*[4.9, 4.7, 4.9]; Q[..., 1] += .09
    s.add(Q[~h], U[~h]); s.add(Q[h], U[h], part=1); s.pipe([[0, 1.9, 0], [0, 2.5, 0]], .28, 'dark', 7); s.box([3.02, 2.85, 0], [.05, .2, .2], 'frost', glow=.8, part=1)
    chevrons(s, 1.95); s.torus(1.0, 1.0, .06, 'frost', 12, 4, glow=.35, var=1)
    s.pipe([[2.7, 2.95, 0], [3.7, 2.95, 0]], .22, 'steel', 8, r2=.46, part=1, var=2); s.pipe([[3.3, 2.95, 0], [3.42, 2.95, 0]], .46, 'frost', 8, glow=.6, part=1, var=2); s.box([-.2, 3.45, 0], [1.5, .3, .8], 'plate', part=1, var=2)
    for z in (-.62, .62): s.pipe([[-1.5, 3.1, z], [.2, 3.1, z]], .27, 'jet', 8, part=1, var=1); s.pipe([[.2, 3.1, z], [1.4, 2.95, z*.4]], .06, 'frost', 4, cap=False, glow=.5, part=1, var=1)
    M.append(s)
    # 22 rocket battery: the lower block stays; ring, cradle and tubes turn, tipped up so that the muzzles show
    s = Soup(); s.pad(3.9); P, U = model('b19', 2500); C = P.mean(1); h = C[:, 1] > -.285; Q = R(P-[0, -.494, 0], '+z')*[3.8, 3.9, 3.9]; Q[..., 1] += .09; a = math.radians(17); T = C[:, 1] > .02
    q = Q[T]; x, y = q[..., 0].copy(), q[..., 1]-1.75; Q[T] = np.stack([x*math.cos(a)-y*math.sin(a), x*math.sin(a)+y*math.cos(a)+1.75, q[..., 2]], -1); s.add(Q[~h], U[~h]); s.add(Q[h], U[h], part=1)
    chevrons(s, 1.98, .60); [s.box([-.2, 1.1, z], [1.7, 1.5, .1], 'plate', rz=.25, part=1, var=1) for z in (-1.72, 1.72)]
    for i in range(4): z = -.96+i*.64; s.pipe([[-1.9, 3.55, z], [1.7, 4.65, z]], .29, 'olive', 8, part=1, var=2); s.pipe([[1.62, 4.62, z], [1.95, 4.72, z]], .2, 'red', 7, r2=.05, part=1, var=2)
    s.box([.1, 3.7, 0], [.25, .3, 2.6], 'steel', rz=.3, part=1, var=2); M.append(s)
    # 23 mine: pressure plate with prongs and one small red lamp
    s = Soup(); s.pipe([[0, 0, 0], [0, .16, 0]], .74, 'mine', 12); s.pipe([[0, .16, 0], [0, .25, 0]], .50, 'steel', 10); s.pipe([[0, .25, 0], [0, .33, 0]], .15, 'lampred', 6, glow=1)
    for i in range(3): a = i*2.0944+.4; s.pipe([[.42*math.cos(a), .2, .42*math.sin(a)], [.62*math.cos(a), .55, .62*math.sin(a)]], .035, 'blade', 3, cap=False)
    for i in range(4): a = i*1.5708; s.box([.70*math.cos(a), 0, .70*math.sin(a)], [.26, .1, .14], 'yellow', ry=-a)
    M.append(s)
    # 24 razor wire along x: two coils and one on top, on crossed stakes. Longer than its cell so that neighbours run together, slanting rows too
    s = Soup(); s.sharp = -2; q, turns = (7, 7) if LOD == 1 else (3, 6)
    for y, z, r in ((0, -.36, .42), (0, .36, .42), (.60, 0, .40)): t = np.linspace(0, 1, turns*q+1); s.pipe(np.stack([(t-.5)*2.5, y+r+.02+r*np.sin(t*turns*6.28318+z*3), z+r*np.cos(t*turns*6.28318+z*3)], -1), .042 if LOD == 1 else .06, 'blade', n=2, cap=False)
    for x in (-.8, .8):
        for sg in (1, -1): s.pipe([[x, 0, -.66*sg], [x+.05, 1.42, .30*sg]], .055, 'rust', 3, cap=False)
    s.pipe([[-1.25, 1.02, 0], [1.25, 1.02, 0]], .03, 'steel', 3, cap=False); M.append(s); return M

heads, V, I = [], b'', b''; near = build(); LOD = .3; far = build()
for k, s in enumerate(near+far[:20]+far[21:]): v, i = bake(k, s); heads.append([len(V), len(I), len(i)//2]); V += v; I += i
V += b'\0'*(-len(V) % 4); d = V+I
open(WEB+'/art-world.js', 'w').write('// Written by tools/bake_world.py: [vertex byte, index byte, index count] per model (0-15 buildings, 16-19 props, 20 jet, 21 cryo sprayer, 22 rocket battery, 23 mine, 24 wire, 25-44 far versions of 0-19, 45-48 of 21-24), then the data.\nconst ART_WORLD = { m: %s, i: %d, d: "%s" };\n' % (json.dumps(heads, separators=(',', ':')), len(V), base64.b64encode(d).decode()))
os.makedirs(WEB+'/art', exist_ok=True); im = Image.fromarray(atlas, 'RGBA'); im.save(WEB+'/art/world.webp', quality=86, method=5, exact=True); im.convert('RGB').resize((1024, 1280)).save('/tmp/world_atlas.jpg')
print('geometry', len(d), 'webp', os.path.getsize(WEB+'/art/world.webp'), 'tris', len(I)//6)
