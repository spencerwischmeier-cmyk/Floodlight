# Bakes the ruins, trees, ground cover, camp clutter, wreckage and the strike jet into web/art-scenery.js and web/art/scenery.webp.
# blender -b -P tools/bake_scenery.py -- <folder of d*.glb> <folder from bake_foliage.py>   Vertex layout as in bake_world.py, whose loader, swatches and Soup it borrows.
# Attribute bytes: glow, ao, variant, tint; normal w is sway for leaves. Atlas alpha is the cut-out.
import sys, os, json, base64, math
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); RAW, FOL = sys.argv[-2:]; WEB = os.path.join(os.path.dirname(HERE), 'web')
src = open(HERE+'/bake_world.py').read(); sys.argv = ['x', RAW]; head, geo = src.split('# ---- geometry built here ----'); exec(compile(head+geo.split('def model(name')[0], 'bake_world.py', 'exec'), globals())
BIG = ['d1','d2','d3','d5','d17','d16','d11','d0','pine','leaf','bush','grass','firs']; SMALL = ['d6','d7','d9','d12','d14','d15','d4','sw','reed','litter','wood','canvas']
TILE = {n: ((i % 4)*512, i//4*512, 512) for i, n in enumerate(BIG)}; TILE.update({n: ((2+i % 6)*256, (6+i//6)*256, 256) for i, n in enumerate(SMALL)})
atlas = np.full((A, A, 4), 255, np.uint8)
# two road signs in the free row of the swatch tile
sg = Image.new('RGB', (1024, 128), (150, 148, 136)); d = ImageDraw.Draw(sg); d.rectangle((0, 0, 511, 127), fill=(52, 78, 60)); d.rectangle((8, 8, 503, 119), outline=(196, 196, 184), width=5); text(d, (46, 12), 'LEAVING', 44, (204, 204, 192)); text(d, (46, 58), 'SAFE ZONE', 50, (204, 204, 192)); text(d, (540, 6), 'NO FUEL', 58, (120, 24, 16)); text(d, (640, 62), 'NO FOOD', 58, (120, 24, 16))
sg = np.asarray(sg.resize((256, 32), Image.LANCZOS)).astype(float)/255; sw[96:128, :, :3] = sg*(.55+.6*nz[96:128])[..., None]; put('sw', sw)
for n in ('pine', 'leaf', 'bush', 'grass', 'firs', 'reed', 'litter'):
    x, y, s = TILE[n]; im = np.asarray(Image.open(f'{FOL}/{n}.png')).astype(float)/255; a = im[..., 3]; c = fill(im[..., :3], a > .5); k = s-8; q = np.asarray(Image.fromarray((np.dstack([c, a])*255).astype(np.uint8), 'RGBA').resize((k, k), Image.LANCZOS)); atlas[y:y+s, x:x+s] = np.pad(q, ((4, 4), (4, 4), (0, 0)), 'edge'); 
    if n != 'firs': atlas[y:y+3, x:x+s, 3] = 0
    atlas[y:y+s, x:x+3, 3] = 0; atlas[y:y+s, x+s-3:x+s, 3] = 0
# weathered planks and dirty canvas, drawn here
yy, xx = np.mgrid[0:256, 0:256]; pn = noise(256, 8); grain = np.asarray(Image.fromarray(rng.random((256, 10)).astype(np.float32)).resize((256, 256), Image.BICUBIC)); row = yy//32; wd = np.array([.36, .29, .21])*(.55+.55*grain+.25*pn)[..., None]*(.8+.4*np.sin(row*7.3+2)**2)[..., None]; wd[(yy % 32 < 2)] *= .22; wd[((xx+row*83) % 128 < 2)] *= .35
wd[(((xx+row*83) % 128-8)**2+(yy % 32-16)**2) < 5] = [.12, .09, .07]; put('wood', np.dstack([wd, np.ones((256, 256))]))
fold = .5+.5*np.sin(xx/256*2*math.pi*6+1.2*np.sin(yy*.05)+pn*2.5); cre = np.clip(1-np.abs(noise(256, 5)-.5)*16, 0, 1); cv = np.array([.245, .270, .185])*(.70+.30*pn+.12*noise(256, 32))[..., None]*(.72+.36*fold)[..., None]*(1-.35*cre)[..., None]; put('canvas', np.dstack([cv, np.ones((256, 256))]))
GR = {'d0': (.95, .8), 'd1': (1.12, .66), 'd2': (1.2, .8), 'd3': (.9, .8), 'd4': (.95, .85), 'd5': (.72, .72), 'd6': (.62, .7), 'd7': (1.1, .8), 'd9': (1.2, .7), 'd11': (.95, .5), 'd12': (.85, .8), 'd14': (.85, .75), 'd15': (.95, .8), 'd16': (.85, .5), 'd17': (.95, .85)}; GRADE.update(GR)

def src3(name, target, crop=None):
    P, U, im = load(f'{RAW}/{name}.glb')
    if name not in done: texture(name, im, U, P); done.add(name)
    if name == 'd9': crop = lambda C: ~((C[:, 1] < -.478) | (C[:, 0] < -.11) & (np.abs(C[:, 1]) < .05))  # without its yellow leaf blob and ground disc
    if crop is not None: C = P.mean(1); k = crop(C); P, U = P[k], U[k]
    P, U = thin(P, U, target); return P, tuv(name, U)
done = set(); thin0 = thin
def thin(P, U, t): return thin0(P, U, t)
def fit(P, sc, sink=0): lo, hi = P.reshape(-1, 3).min(0), P.reshape(-1, 3).max(0); return (P-[(lo[0]+hi[0])/2, lo[1], (lo[2]+hi[2])/2])*sc-[0, sink, 0]
def solid(name, target, sc, sink=0, crop=None): s = S2(); P, U = src3(name, target, crop); s.add(fit(P, sc, sink), U); return s
def turn(P, a): c, s = math.cos(a), math.sin(a); return np.stack([P[..., 0]*c-P[..., 2]*s, P[..., 1], P[..., 0]*s+P[..., 2]*c], -1)
class S2(Soup):
    def __init__(s): super().__init__(); s.N = {}
    def card(s, c, r, u, tile, n=None, sway=.5, uv=(0, 0, 1, 1), bend=0):  # quad: centre, half right, half up; n fixes the normal for soft leaf light
        c, r, u = (np.array(q, float) for q in (c, r, u)); a, b, d, e = c-r-u, c+r-u, c+r+u, c-r+u; x0, y0, x1, y1 = uv; T = tuv(tile, np.array([[x0, y1], [x1, y1], [x1, y0], [x0, y0]]))
        s.add([[a, b, d], [a, d, e]], [T[[0, 1, 2]], T[[0, 2, 3]]], part=sway); s.N[len(s.P)-1] = n
    def tbox(s, c, d, tile, ry=0, uv=1, **o):  # box with whole-tile faces
        n = len(s.P); s.box(c, d, 'wood', ry=ry, **o)
        for i in range(n, len(s.P)): s.U[i] = tuv(tile, np.array([[[0, 1], [uv, 1], [uv, 0]], [[0, 1], [uv, 0], [0, 0]]])*np.array([1, min(1, uv)]))
    def merge(s, o, at=(0, 0, 0), ry=0, sc=1, var=None):
        for i, P in enumerate(o.P):
            if i in o.N: n = o.N[i]; s.N[len(s.P)] = None if n is None else turn(np.asarray(n, float), ry)
            s.P.append(turn(P, ry)*sc+np.array(at)); s.U.append(o.U[i]); a = o.A[i].copy()
            if var is not None: a[:, 2] = var
            s.A.append(a)
def pack(k, s, soft=False, rays=36):  # like bake() but keeps leaf normals and fills shade by crown depth
    P = np.concatenate(s.P); U = np.concatenate(s.U); X = np.repeat(np.concatenate(s.A)[:, None], 3, 1); F = np.full(P.shape, np.nan); i = 0
    for j, p in enumerate(s.P):
        if s.N.get(j) is not None: F[i:i+len(p)] = s.N[j]
        i += len(p)
    e = np.cross(P[:, 1]-P[:, 0], P[:, 2]-P[:, 0]); ar = np.linalg.norm(e, axis=1); ok = ar > 1e-7; P, U, X, F, e, ar = P[ok], U[ok], X[ok], F[ok], e[ok], ar[ok]; fn = e/ar[:, None]
    _, inv = np.unique(np.round(P.reshape(-1, 3), 3), axis=0, return_inverse=True); inv = inv.reshape(-1); by = {}
    for i, v in enumerate(inv): by.setdefault(v, []).append(i//3)
    N = np.empty((len(P)*3, 3))
    for i, v in enumerate(inv): f = np.array(by[v]); m = fn[f] @ fn[i//3] > s.sharp; q = e[f[m]].sum(0); N[i] = q/(np.linalg.norm(q)+1e-12)
    F = F.reshape(-1, 3); has = ~np.isnan(F[:, 0]); N[has] = F[has]/(np.linalg.norm(F[has], axis=1)[:, None]+1e-9)
    big = max(np.abs(P[..., 0]).max(), 1)*3; V = np.concatenate([P.reshape(-1, 3), [[-big, 0, -big], [-big, 0, big], [big, 0, big], [big, 0, -big]]]); T = np.arange(len(P)*3).reshape(-1, 3).tolist()+[[len(V)-4, len(V)-3, len(V)-2], [len(V)-4, len(V)-2, len(V)-1]]
    tree = BVHTree.FromPolygons(V.tolist(), T); g = (1+5**.5)/2; D = np.array([[math.sqrt(1-(1-(i+.5)/rays)**2)*math.cos(2*math.pi*i/g), 1-(i+.5)/rays, math.sqrt(1-(1-(i+.5)/rays)**2)*math.sin(2*math.pi*i/g)] for i in range(rays)])
    key, first, back = np.unique(np.round(np.hstack([P.reshape(-1, 3), N]), 2), axis=0, return_index=True, return_inverse=True); ao = np.empty(len(first)); reach = 2.2; Q = P.reshape(-1, 3)
    for a, i in enumerate(first):
        n = N[i]; t = np.cross(n, [1, 0, 0] if abs(n[1]) > .7 else [0, 1, 0]); t /= np.linalg.norm(t)+1e-9; b = np.cross(n, t); h = w = 0; o = Vector(Q[i]+n*(.25 if soft else .03))
        for d in D:
            r = tree.ray_cast(o, Vector(d[0]*t+d[1]*n+d[2]*b), reach); w += d[1]
            if r[0] is not None: h += d[1]*(1-(r[3]/reach)**2*.6)*(.55 if soft else 1)
        ao[a] = max(0, 1-h/w)
    ao = (ao[back.reshape(-1)]*255).round(); X = X.reshape(-1, 4)
    rec = np.zeros(len(N), np.dtype([('p', '<i2', 4), ('n', 'i1', 4), ('u', '<u2', 2), ('a', 'u1', 4)]))
    rec['p'][:, :3] = np.round(Q*1000); rec['n'][:, :3] = np.round(N*127); rec['n'][:, 3] = X[:, 1]*127; rec['u'] = np.round(np.clip(U.reshape(-1, 2), 0, 1)*65535); rec['a'] = np.stack([X[:, 0]*255, ao, X[:, 2], X[:, 3]*255], -1)
    raw, idx = np.unique(rec.view('V20'), return_inverse=True); print('%-9s %5d tris %5d verts' % (k, len(idx)//3, len(raw)), Q.min(0).round(2), Q.max(0).round(2), flush=True); return raw.tobytes(), idx.reshape(-1).astype('<u2').tobytes()
r_ = lambda a=0, b=1: a+(b-a)*rng.random()
def cut(P, U, n=1):  # splits every long triangle in four so that it can bend
    for _ in range(n):
        m = lambda q: np.stack([(q[:, 0]+q[:, 1])/2, (q[:, 1]+q[:, 2])/2, (q[:, 2]+q[:, 0])/2], 1); a, b = m(P), m(U); f = lambda q, w: np.concatenate([np.stack([q[:, 0], w[:, 0], w[:, 2]], 1), np.stack([w[:, 0], q[:, 1], w[:, 1]], 1), np.stack([w[:, 2], w[:, 1], q[:, 2]], 1), w]); P, U = f(P, a), f(U, b)
    return P, U
def wob(P, k, a, seed=0): q = P*k+seed; return np.stack([np.sin(q[..., 1]*1.7+q[..., 2]*1.1), np.sin(q[..., 0]*1.3+q[..., 2]*.7+2), np.sin(q[..., 0]*1.1+q[..., 1]*1.9+4)], -1)*a

# ---- trees ----
def pine(full):
    s = S2(); s.pipe([[0, -.1, 0], [.04, 3.2, .03], [0, 7.4, 0]], .2, 'wood', 6 if full else 3, r2=.03, cap=False); H = 7.9; rows = 11 if full else 7
    for i in range(rows):
        u = i/(rows-1); y = 1.15+(H-1.75)*u**.93; L = (2.55*(1-u)**.8+.42)*(1 if full else 1.12); n = (8 if u < .6 else 6 if u < .9 else 3) if full else (5 if u < .8 else 3); off = i*2.4
        for j in range(n):
            a = off+j/n*6.283+r_(-.2, .2); l = L*r_(.82, 1.12); d = np.array([math.cos(a), 0, math.sin(a)]); q = np.array([-d[2], 0, d[0]]); drop = .34+.24*(1-u); w = l*(.36 if full else .52); tw = r_(-.18, .18)
            A, B, C = np.array([0, y, 0])+d*.02, np.array([0, y+.05-l*drop*.38, 0])+d*l*.52, np.array([0, y-l*drop, 0])+d*l; n1 = d*.55+np.array([0, .85, 0]); W = q*w+np.array([0, tw*w, 0])
            f = lambda x, v: tuv('pine', np.array([x, v])); P0, P1, P2, P3, P4, P5 = A-W, A+W, B-W, B+W, C-W, C+W
            s.add([[P0, P3, P1], [P0, P2, P3], [P2, P5, P3], [P2, P4, P5]], [[f(0, 1), f(.52, 0), f(0, 0)], [f(0, 1), f(.52, 1), f(.52, 0)], [f(.52, 1), f(1, 0), f(.52, 0)], [f(.52, 1), f(1, 1), f(1, 0)]], part=.25+.5*u); s.N[len(s.P)-1] = n1
    for a in (0, 1.57): d = np.array([math.cos(a), 0, math.sin(a)]); s.card([0, H-.45, 0], d*.42, [0, .75, 0], 'pine', [0, 1, .2], .8, uv=(.45, .1, 1, .9))
    return s
def broad(full):  # oak-like crown of leaf clumps over real branches
    s = S2()
    if full:
        P, U = src3('d9', 300); P = fit(P, [6.8, 5.2, 6.8]); s.add(P, U)
    else: s.pipe([[0, -.1, 0], [.1, 1.6, 0], [0, 3.6, 0]], .24, 'wood', 3, r2=.1, cap=False)
    C = np.array([0, 4.05, 0]); n = 46 if full else 15; g = (1+5**.5)/2
    for i in range(n):
        z = 1-2*(i+.5)/n; t = 6.283*i/g; rr = math.sqrt(1-z*z); d = np.array([rr*math.cos(t), z, rr*math.sin(t)]); k = r_(.5, 1.05); c = C+d*np.array([2.3, 1.75, 2.3])*k*(1+.28*math.sin(t*2+1)+.2*math.sin(t*3+z*4)); c[1] = max(c[1], 1.9)
        w = r_(.55, 1.05)*(1 if full else 1.65); f = d*.6+np.array([r_(-.5, .5), r_(.1, .9), r_(-.5, .5)]); f /= np.linalg.norm(f); a = np.cross(f, [0, 1, 0] if abs(f[1]) < .9 else [1, 0, 0]); a /= np.linalg.norm(a); b = np.cross(a, f); th = r_(0, 6.28); a, b = a*math.cos(th)+b*math.sin(th), b*math.cos(th)-a*math.sin(th)
        s.card(c, a*w, b*w, 'leaf', d+np.array([0, .45, 0]), .6)
    return s
def tufts(tile, n, spread, hw, hh, lean=.18, sway=.8):
    s = S2()
    for i in range(n):
        a = i/n*3.1416+r_(-.3, .3); c = np.array([r_(-1, 1)*spread, 0, r_(-1, 1)*spread]); h = hh*r_(.75, 1.15); w = hw*r_(.8, 1.2); d = np.array([math.cos(a), 0, math.sin(a)]); l = np.array([r_(-lean, lean), 1, r_(-lean, lean)])*h; b = c+l*.5
        k = len(s.P); s.card(b-[0, .03, 0], d*w, l*.5, tile, [r_(-.2, .2), 1, r_(-.2, .2)], sway)
    return s
def scrub():  # round bush: twiggy cards standing in the middle, leaning ones around
    s = tufts('bush', 3, .1, .75, 1.25, .1, .5)
    for i in range(8): a = i*2.4; d = np.array([math.cos(a), 0, math.sin(a)]); q = np.array([-d[2], 0, d[0]]); up = d*.62+np.array([0, .62, 0]); c = d*r_(.28, .55)+np.array([0, r_(.32, .55), 0]); w = r_(.42, .6); s.card(c, q*w, up*w*1.1, 'bush', d+np.array([0, .9, 0]), .5)
    return s
def broken(n, seed):  # half bare tree for the ground near the walls: the horde shows through it
    s = S2(); P, U = src3('d9', 260); s.add(fit(P, [5.4, 5.4, 5.4]), U); g = (1+5**.5)/2
    for i in range(n):
        z = 1-1.5*(i+.5)/n; t = 6.283*i/g+.7; rr = math.sqrt(max(1-z*z, 0)); d = np.array([rr*math.cos(t), z, rr*math.sin(t)]); c = np.array([0, 3.9, 0])+d*np.array([1.5, 1.45, 1.5])*r_(.6, 1.05); w = r_(.34, .56); f = d*.5+np.array([r_(-.5, .5), r_(.2, 1), r_(-.5, .5)]); f /= np.linalg.norm(f); a = np.cross(f, [0, 0, 1]); a /= np.linalg.norm(a); s.card(c, a*w, np.cross(a, f)*w, 'leaf', d+np.array([0, .45, 0]), .6)
    return s
def truck():  # army lorry: the model's bed and wheels, a cab in front, and a hooped canvas cover with sagging folds
    s = S2(); P, U = src3('d6', 900, lambda C: C[:, 1] < -.02); s.add(fit(P, [8.2, 6.6, 8.2], .05), U); W, top, z0, z1 = 1.62, 3.5, -2.1, 3.95
    arc = [(-W, 1.62), (-W, 2.75), (-W*.86, 3.22), (-W*.45, top), (W*.45, top), (W*.86, 3.22), (W, 2.75), (W, 1.62)]; N = 24; zs = np.linspace(z0, z1, N+1); sag = lambda k: .10*(1-abs(math.cos(math.pi*6*k/N)))
    pt = lambda i, k: [arc[i][0]*(1-sag(k)*.7), arc[i][1]-(sag(k) if 2 <= i <= 5 else 0), zs[k]]
    for k in range(N):
        for i in range(7): T = tuv('canvas', np.array([[k/N, i/7], [(k+1)/N, i/7], [(k+1)/N, (i+1)/7], [k/N, (i+1)/7]])); a, b, c, d = pt(i, k), pt(i, k+1), pt(i+1, k+1), pt(i+1, k); s.add([[a, b, c], [a, c, d]], [T[[0, 1, 2]], T[[0, 2, 3]]])
    for k in (0, N):  # ends of the cover
        for i in range(1, 6): a, b, c = pt(0, k), pt(i, k), pt(i+1, k); t = [a, c, b] if k == 0 else [a, b, c]; t = t[::-1] if k else t; s.add([t], [tuv('canvas', np.array([[.1, .1], [.4, .5], [.3, .9]]))]); s.add([t[::-1]], [tuv('canvas', np.array([[.1, .1], [.4, .5], [.3, .9]]))])
    for j in range(7): z = z0+(z1-z0)*j/6; s.pipe([[x*1.015, y+.02, z] for x, y in arc], .045, 'dark', 3, cap=False)
    s.box([0, 1.0, -3.15], [2.7, 1.0, 1.9], 'olive'); s.box([0, 2.0, -2.85], [2.5, .85, 1.25], 'olive'); s.box([0, 2.15, -3.5], [2.2, .55, .06], 'cyan'); s.box([0, 2.85, -2.85], [2.6, .07, 1.35], 'olive')
    for x in (-1, 1): s.box([x*.95, 1.35, -4.12], [.28, .24, .06], 'white'); s.box([x*1.27, 2.15, -2.9], [.04, .5, .7], 'dark'); s.box([x*1.5, 2.0, -3.5], [.25, .35, .06], 'dark')
    s.box([0, .75, -4.15], [2.7, .25, .16], 'dark'); s.box([0, 1.35, -4.11], [1.3, .5, .05], 'dark'); return s
def sign(k):
    s = S2(); w, h, y = 6.4, 1.7, 2.3
    for x in (-2.2, 2.2): s.box([x, 0, -.12], [.22, y+h, .18], 'wood', rz=.02)
    s.box([0, y+.1, -.12], [w, .14, .1], 'wood'); s.box([0, y+h-.25, -.12], [w, .14, .1], 'wood'); u0, u1 = (.008, .492) if k == 0 else (.508, .992); T = tuv('sw', np.array([[u0, .495], [u1, .495], [u1, .38], [u0, .38]])); a, b, c, d = [-w/2, y, 0], [w/2, y-.18, 0], [w/2, y+h-.18, .06], [-w/2, y+h, .06]; s.add([[a, b, c], [a, c, d]], [T[[0, 1, 2]], T[[0, 2, 3]]]); s.quad(b, a, d, c, 'crate'); return s
def fence():
    s = S2()
    for i, l in ((0, .02), (1, .16), (2, -.05)): s.box([-3+i*3, -.1, 0], [.15, 1.35, .15], 'wood', rz=l)
    for y, a, b, t in ((.45, -3, 0, .02), (.95, -3, 0, -.03), (.5, 0, 3, -.10), (.98, 0, 1.9, -.2)): s.pipe([[a, y, .09], [b, y+(b-a)*t, .09+(.2 if b < 3 and b > 1 else 0)]], .055, 'wood', 4)
    return s
def graves():
    s = S2()
    for i in range(9):
        x, z = (i % 3-1)*1.9+r_(-.2, .2), (i//3-1)*2.8+r_(-.2, .2); t = r_(-.2, .2); s.pipe([[x, -.05, z+.3], [x, .16, z+1.0], [x, -.05, z+1.8]], .34, 'conc' if i % 2 else 'rust', 6); s.box([x, 0, z], [.1, 1.05, .08], 'wood', ry=t, rz=r_(-.15, .15)); s.box([x, .68, z], [.62, .1, .08], 'wood', ry=t, rz=r_(-.12, .12))
    return s
def bales():
    s = S2()
    for x, z, a in ((0, 0, .3), (1.9, .5, .5), (.9, 2.1, 1.4), (-3.2, 3.5, 2.2)): d = np.array([math.cos(a), 0, math.sin(a)])*.6; s.pipe([[x-d[0], .62, z-d[2]], [x+d[0], .62, z+d[2]]], .66, 'bag', 10)
    return s
# ---- clutter pieces built from boxes and tubes ----
def crate(s, x, z, w=.55, h=.42, d=.45, y=0, ry=0): s.tbox([x, y, z], [w, h, d], 'wood', ry=ry, uv=.6); s.box([x, y+h, z], [w*1.05, .03, d*1.05], 'wood', ry=ry)
def drum(s, x, z, k='rust', y=0, lay=None):
    if lay is None: s.pipe([[x, y, z], [x, y+.42, z], [x, y+.86, z]], .28, k, 9); s.torus2(x, y+.3, z, .285, k); s.torus2(x, y+.58, z, .285, k)
    else: d = np.array([math.cos(lay), 0, math.sin(lay)])*.43; s.pipe([[x-d[0], .28, z-d[2]], [x+d[0], .28, z+d[2]]], .28, k, 9)
S2.torus2 = lambda s, x, y, z, r, k: s.pipe([[x, y, z], [x, y+.03, z]], r+.02, k, 9, cap=False)
def pallet(s, x, z, y=0, ry=0):
    c, q = math.cos(ry), math.sin(ry)
    for i in range(5): o = -.45+i*.225; s.box([x-o*q, y+.09, z+o*c], [1.1, .025, .15], 'wood', ry=ry)
    for i in (-.45, 0, .45): s.box([x+i*c, y, z+i*q], [.09, .09, 1.0], 'wood', ry=ry)
def logs(s, x, z, n=5, rows=3, L=.8):
    for r in range(rows):
        for i in range(n-r): a = x+(i-(n-1-r)/2)*.2; s.pipe([[a, .1+r*.17, z-L/2+r_(-.04, .04)], [a, .1+r*.17, z+L/2+r_(-.04, .04)]], .1, 'wood', 6)
def jerry(s, x, z, k='olive', ry=0, y=0): s.box([x, y, z], [.34, .42, .16], k, ry=ry); s.box([x, y+.42, z], [.2, .06, .05], 'dark', ry=ry)
def tyre(s, x, z, y=0): 
    n = 10
    for i in range(n):
        a, b = i/n*6.283, (i+1)/n*6.283; R0, R1 = .36, .2; p = lambda t, r, h: [x+math.cos(t)*r, y+h, z+math.sin(t)*r]; s.quad(p(b, R0, 0), p(a, R0, 0), p(a, R0, .2), p(b, R0, .2), 'tyre'); s.quad(p(b, R0, .2), p(a, R0, .2), p(a, R1, .2), p(b, R1, .2), 'tyre'); s.quad(p(a, R1, .02), p(b, R1, .02), p(b, R1, .2), p(a, R1, .2), 'dark')
def sheet(s, pts, tile='canvas', nx=6, nz=3, sag=.12, flap=.25, sway=.25):  # hanging or spread cloth between four corners
    A, B, C, D = (np.array(p, float) for p in pts); g = lambda u, v: (A*(1-u)+B*u)*(1-v)+(D*(1-u)+C*u)*v-np.array([0, sag*math.sin(u*3.1416)*math.sin(v*3.1416)+.03*math.sin(u*19+v*7), 0])
    for i in range(nx):
        for j in range(nz): q = [(i/nx, j/nz), ((i+1)/nx, j/nz), ((i+1)/nx, (j+1)/nz), (i/nx, (j+1)/nz)]; p = [g(*k) for k in q]; T = tuv(tile, np.array(q)); s.add([[p[0], p[1], p[2]], [p[0], p[2], p[3]]], [T[[0, 1, 2]], T[[0, 2, 3]]], part=sway); s.add([[p[2], p[1], p[0]], [p[3], p[2], p[0]]], [T[[2, 1, 0]], T[[3, 2, 0]]], part=sway)
def lampost(s, x, z, h=1.5): s.pipe([[x, 0, z], [x, h, z], [x+.18, h+.12, z]], .03, 'dark', 4); s.pipe([[x+.18, h-.12, z], [x+.18, h+.1, z]], .07, 'warm', 6, r2=.05, glow=.9)

def build():
    M = {}
    h = solid('d1', 2500, [13.0, 12.4, 13.0], .1); M['house'] = h
    g = solid('d2', 2500, [14.0, 13.0, 14.0], .05); drum(g, 4.2, 4.8, 'red'); drum(g, 5.0, 4.1, 'rust', lay=.6); tyre(g, -3.6, 5.2); tyre(g, -3.3, 5.0, .2); tyre(g, -4.4, 4.7); M['gas'] = g
    b = solid('d3', 1700, [14.0, 12.5, 15.0], .05); logs(b, 6.2, 3.0, 7, 4, 1.4); s = b; [s.pipe([[x, .55, -7.6-abs(x)*.05], [x, .56, -6.6]], .55, 'bag', 10) for x in (-2.5, -1.2, 2.2)]; M['barn'] = b
    M['tower'] = solid('d4', 1300, [21, 19, 21], .1); M['bus'] = solid('d5', 1500, [10.8, 9.2, 10.6], .12); M['truck'] = truck(); M['pickup'] = solid('d17', 1300, [6.2, 5.6, 5.6], .12)
    M['pole'] = solid('d7', 260, [8.2, 9.4, 8.2], .3); M['dead'] = solid('d9', 420, [8.4, 8.4, 8.4], .1); M['barrier'] = solid('d14', 170, [3.4, 3.4, 3.4]); M['gate'] = solid('d15', 420, [4.4, 4.0, 4.4])
    M['supply'] = solid('d16', 800, [4.4, 4.2, 4.2])
    # wreckage, sized for a 4 m building: heap plus twisted beams, posts and sheet metal
    s = S2(); s.sharp = .9; P, U = src3('d11', 150); P = fit(P, [3.7, 1.5, 8.6], .1); s.add(P, U); H = lambda x, z: max(.05, .85*(1-math.hypot(x, z)/2.1))
    for i in range(46):  # blocks, bricks, broken timber
        a, d = r_(0, 6.28), 1.95*math.sqrt(r_()); x, z = math.cos(a)*d, math.sin(a)*d; q = r_(.16, .5)*(1.15-.25*d); k = ('conc', 'conc', 'wood', 'conc', 'rust', 'crate')[i % 6]; s.box([x, H(x, z)-q*.45, z], [q*r_(.8, 1.7), q*r_(.5, .9), q*r_(.7, 1.2)], k, ry=r_(0, 6.28), rz=r_(-.7, .7))
    for x, z, w, h, t in ((-1.55, -.5, 1.5, 1.35, 1.57), (-.75, -1.6, 1.7, 1.0, 0), (1.6, .7, 1.1, .8, 1.5)):  # stumps of the walls, torn along the top
        n = 5; c, q = math.cos(t), math.sin(t); top_ = [h*r_(.45, 1) for _ in range(n+1)]; f = lambda u, y, o: [x+(u-.5)*w*c-o*q, y, z+(u-.5)*w*q+o*c]
        for i in range(n):
            u0, u1 = i/n, (i+1)/n; T = tuv('wood', np.array([[u0, 1], [u1, 1], [u1, 1-top_[i+1]*.6], [u0, 1-top_[i]*.6]]))
            for o, fl in ((.06, 0), (-.06, 1)): K = [f(u0, 0, o), f(u1, 0, o), f(u1, top_[i+1], o), f(u0, top_[i], o)]; I = [[0, 1, 2], [0, 2, 3]] if not fl else [[2, 1, 0], [3, 2, 0]]; s.add([[K[j] for j in t_] for t_ in I], [T[t_] for t_ in I])
            s.quad(f(u0, top_[i], .06), f(u1, top_[i+1], .06), f(u1, top_[i+1], -.06), f(u0, top_[i], -.06), 'crate')
    for i in range(9): a = r_(0, 6.28); q = np.array([math.cos(a), 0, math.sin(a)]); c = q*r_(.1, 1.1); s.pipe([c+[0, .3, 0], c+q*r_(.6, 1.4)+[0, r_(.6, 1.6), 0]], .06, ('dark', 'rust', 'wood')[i % 3], 4, r2=.045)
    for i in range(5): a = r_(0, 6.28); x, z = math.cos(a)*r_(.4, 1.3), math.sin(a)*r_(.4, 1.3); s.box([x, H(x, z)+.12, z], [r_(1.0, 1.6), .035, r_(.6, .9)], 'steel' if i % 2 else 'rust', ry=a, rz=r_(-.45, .45))
    M['rubble'] = s
    # crushed container for a 2 m wall cell
    s = S2(); P, U = src3('d12', 230, lambda C: C[:, 2] < .47); P = fit(P, [3.1, 4.4, 2.1]); P, U = cut(P, U, 1); y = P[..., 1:2]/2.1; f = .42+.22*np.sin(P[..., :1]*2.1+.8)+.16*np.sin(P[..., 2:]*2.9); P = P*np.concatenate([1+.22*y*(1-y)*4, f, 1+.25*y*(1-y)*4], -1)+wob(P, 2.6, .07)*[1, 0, 1]; P[..., 1] = np.maximum(P[..., 1], 0); s.add(P, U); s.sharp = .6
    for i in range(4): a = r_(0, 6.28); s.tbox([math.cos(a)*.9, .05, math.sin(a)*.9], [r_(.4, .9), .04, r_(.3, .6)], 'd12', ry=a, rz=r_(-.4, .4), uv=.4)
    M['crush'] = s
    # torn steel wall: bent plates and posts
    s = S2()
    for x in (-.8, .1, .85): s.pipe([[x, -.1, 0], [x+r_(-.1, .1), .7, r_(-.1, .1)], [x+r_(-.3, .3), r_(1.0, 1.6), r_(-.6, -.2)]], .09, 'steel', 4)
    for x, z, w, t in ((-.55, .25, .9, .5), (.5, .1, 1.0, -.35), (.1, -.6, 1.1, 1.25), (-.5, -.7, .8, 1.35)):
        n = len(s.P); c, q = math.cos(t), math.sin(t); o = lambda u, v: [x+u*w/2, .05+v*1.25*c+.12*math.sin(u*2+x*5), z-v*1.25*q+.15*math.sin(u*3+v*2)]
        for i in range(3):
            for j in range(2):
                u0, u1, v0, v1 = -1+i*.667, -1+(i+1)*.667, j/2, (j+1)/2; K = [o(u0, v0), o(u1, v0), o(u1, v1), o(u0, v1)]; T = suv('plate', np.array([i, i+1, i+1, i])/3, np.array([j, j, j+1, j+1])/2); s.add([[K[0], K[1], K[2]], [K[0], K[2], K[3]]], [T[[0, 1, 2]], T[[0, 2, 3]]]); s.add([[K[2], K[1], K[0]], [K[3], K[2], K[0]]], [T[[2, 1, 0]], T[[3, 2, 0]]])
    s.coil(.05, L=1.8, r=.22, turns=3, z=.8); M['torn'] = s
    M['pine'] = pine(True); M['pineF'] = pine(False); M['broad'] = broad(True); M['broadF'] = broad(False); M['thin'] = broken(17, 3)
    M['grass'] = tufts('grass', 13, 1.0, .36, .78, .6); M['bush'] = scrub(); M['reed'] = tufts('reed', 6, .6, .5, 1.5, .08, .7)
    s = S2()  # scattered stones
    for i in range(5):
        a, d, q = r_(0, 6.28), r_(0, 1.5), r_(.1, .34); c = np.array([math.cos(a)*d, q*.25, math.sin(a)*d]); g = 5; ring = lambda y, r: [c+np.array([math.cos(k/g*6.283+i)*r*q*r_(.8, 1.2), y*q, math.sin(k/g*6.283+i)*r*q*r_(.8, 1.2)]) for k in range(g)]; lo, mid, hi = ring(-.5, 1.1), ring(.3, 1.0), ring(.75, .55); top = c+[0, q*.85, 0]
        for A, B in ((lo, mid), (mid, hi)):
            for k in range(g): j = (k+1) % g; s.quad(A[j], A[k], B[k], B[j], 'conc')
        for k in range(g): j = (k+1) % g; s.add([[hi[j], hi[k], top]], [suv('conc', np.array([0, 1, .5]), np.array([0, 0, 1]))])
    s.sharp = .95; M['stones'] = s
    s = S2()  # pebbles and scraps, almost flat
    for i in range(9): a, d = r_(0, 6.28), r_(0, 1.2); s.box([math.cos(a)*d, 0, math.sin(a)*d], [r_(.08, .2), r_(.03, .08), r_(.08, .16)], 'conc' if i % 3 else 'wood', ry=r_(0, 6))
    M['bits'] = s
    s = S2()  # fallen branch over leaf litter
    s.pipe([[-1.6, .12, .1], [-.3, .16, -.05], [.9, .1, .15], [1.7, .2, .5]], .11, 'wood', 5, r2=.03); s.pipe([[-.2, .15, 0], [.4, .4, -.7], [.8, .35, -1.2]], .06, 'wood', 4, r2=.015); s.pipe([[.5, .12, .1], [.9, .45, .8], [1.0, .5, 1.3]], .045, 'wood', 4, r2=.012)
    s.card([0, .035, 0], [1.5, 0, 0], [0, 0, -1.5], 'litter', [0, 1, 0], 0); M['branch'] = s
    s = S2(); s.card([0, 5.2, 0], [6.2, 0, 0], [0, 5.6, 0], 'firs', [0, .5, .8], 0); s.card([0, 4.6, -3], [6.0, 0, 1.5], [0, 5.0, 0], 'firs', [0, .5, .8], 0); M['firs'] = s
    # side strips: 3.4 m along x, .8 m deep, back edge at z = 0 against the building
    s = S2(); logs(s, -.85, .42, 6, 4, .7); s.box([.35, 0, .4], [.5, .32, .5], 'wood'); s.pipe([[.3, .3, .4], [.75, .75, .5]], .025, 'crate', 4); s.box([.28, .3, .36], [.2, .05, .1], 'steel', rz=.7); crate(s, 1.2, .35, ry=.1); s.pipe([[1.25, .45, .35], [1.25, .7, .35]], .12, 'steel', 7); M['wood'] = s
    s = S2(); crate(s, -1.2, .4, .75, .55, .6, ry=.06); crate(s, -.35, .36, .6, .42, .5, ry=-.1); crate(s, -1.05, .38, .55, .4, .45, .58, ry=.3); jerry(s, .35, .3, 'olive', .1); jerry(s, .75, .34, 'red', -.2); drum(s, 1.35, .42, 'olive'); s.box([-.35, .45, .36], [.4, .2, .3], 'olive', ry=.4); M['crates'] = s
    s = S2(); drum(s, -1.35, .38, 'rust'); drum(s, -.72, .42, 'red'); drum(s, -1.02, .95, 'olive', lay=.3); pallet(s, .75, .52, 0, .06); pallet(s, .78, .5, .12, -.05); s.box([.6, .24, .5], [.8, .3, .55], 'bag2', ry=.1); s.box([.95, .24, .45], [.5, .42, .4], 'bag', ry=-.2); M['drums'] = s
    s = S2()  # washing line
    for x in (-1.6, 1.6): s.pipe([[x, 0, .55], [x, 1.9, .55]], .04, 'wood', 4); s.box([x, 1.8, .55], [.05, .05, .5], 'wood')
    s.pipe([[-1.6, 1.85, .55], [0, 1.74, .55], [1.6, 1.85, .55]], .012, 'wire', 3, cap=False)
    for x, w, h, t in ((-1.15, .55, .75, 'bag'), (-.45, .45, .9, 'jet'), (.15, .5, .6, 'red'), (.75, .6, .85, 'white'), (1.25, .28, .5, 'olive')):
        for z, f in ((.56, 1), (.54, -1)): q = [[x-w/2, 1.78-h, z], [x+w/2, 1.78-h+.05, z], [x+w/2, 1.77, z], [x-w/2, 1.76, z]]; q = q if f > 0 else [q[1], q[0], q[3], q[2]]; s.quad(*q, t, part=.6)
    s.pipe([[1.0, 0, .3], [1.0, .3, .3]], .24, 'steel', 8, r2=.28); M['line'] = s
    s = S2()  # lean-to tarp over stores
    for x in (-1.55, 1.55): s.pipe([[x, 0, .95], [x, 1.35, .95]], .035, 'wood', 4)
    sheet(s, [[-1.65, 1.85, 0], [1.65, 1.85, 0], [1.6, 1.36, 1.0], [-1.6, 1.36, 1.0]], sag=.16); crate(s, -1.0, .4, .7, .5, .55); crate(s, -.25, .38, .6, .45, .5, ry=.1); s.pipe([[.6, 0, .45], [.6, .8, .45]], .27, 'steel', 8); s.box([1.15, 0, .4], [.45, .35, .5], 'bag2'); s.box([1.12, .35, .42], [.4, .22, .45], 'bag', ry=.2); lampost(s, 1.45, .8, 1.15); M['tarp'] = s
    s = S2()  # duckboards, tyres and a standing lamp
    for i in range(9): s.box([-1.5+i*.24, .03, .55+.02*math.sin(i*3)], [.17, .035, .72], 'wood', ry=.04*math.sin(i*5))
    for z in (.32, .78): s.box([-.54, 0, z], [2.1, .035, .07], 'wood')
    tyre(s, 1.15, .5); tyre(s, 1.2, .52, .2); tyre(s, 1.1, .47, .4); lampost(s, .72, .25, 1.75); M['boards'] = s
    s = S2()  # ladder to the wall walk, with a lantern, spare ammunition and sandbags; the wall face is at z = 0
    for x in (-.25, .25): s.pipe([[x-.35, 0, .85], [x-.35, 2.75, .06]], .035, 'wood', 4)
    for i in range(8): u = (i+.7)/8.4; s.box([-.35, 2.75*u, .85-.79*u], [.5, .035, .05], 'crate')
    s.box([.55, 0, .32], [.6, .3, .34], 'olive', ry=.08); s.box([.6, .3, .3], [.55, .26, .3], 'olive', ry=-.12); s.box([.55, .56, .3], [.3, .05, .16], 'yellow', ry=.2)
    for i in range(3): s.box([.35+i*.4, 0, .72], [.42, .2, .28], 'bag' if i % 2 else 'bag2', ry=(i-1)*.12)
    s.pipe([[.12, 0, .12], [.12, 1.9, .12], [.12, 1.95, .42]], .025, 'dark', 4); s.pipe([[.12, 1.68, .42], [.12, 1.92, .42]], .07, 'warm', 6, r2=.045, glow=.9); M['ladder'] = s
    s = S2()  # gunners' kit around the nest: ammunition, spent cases, a stool and a water can; ring radius 1.95
    for a, k in ((2.45, 0), (2.8, 1), (3.6, 2)):
        x, z = math.cos(a)*2.05, math.sin(a)*2.05; s.box([x, 0, z], [.6, .26, .3], 'olive', ry=-a+1.57); s.box([x, .26, z], [.62, .035, .32], 'tarp', ry=-a+1.57)
        if k == 1: s.box([x+.02, .3, z], [.55, .24, .28], 'olive', ry=-a+1.8); s.box([x, .54, z], [.4, .05, .16], 'yellow', ry=-a+1.8)
    for i in range(30): a, d = r_(0, 6.28), r_(.45, 2.3); x, z = math.cos(a)*d, math.sin(a)*d; y = .1 if d < 1.5 else .02; s.box([x, y, z], [.15, .035, .035], 'yellow', ry=r_(0, 6.28))
    jerry(s, math.cos(4.1)*2.0, math.sin(4.1)*2.0, 'olive', .8); M['nest'] = s
    s = S2(); s.pipe([[0, -.09, 0], [0, .09, 0]], .075, 'warm', 5, r2=.05, glow=.95); M['bulb'] = s
    M['signA'] = sign(0); M['signB'] = sign(1); M['fence'] = fence(); M['graves'] = graves(); M['bales'] = bales()
    # strike jet, nose to +x: gear and middle fin cut away
    P, U = src3('d0', 2600, lambda C: ~((C[:, 1] < -.085) & (np.abs(C[:, 0]) < .16) & ((C[:, 2] > .2) | (C[:, 2] < -.02) & (np.abs(C[:, 0]) > .07) & (C[:, 1] < -.11))) & ~((np.abs(C[:, 0]) < .022) & (C[:, 1] > .035) & (C[:, 2] < .0))); s = S2(); P = fit(P, [21, 15, 17]); P = np.stack([P[..., 2], P[..., 1]-1.2, -P[..., 0]], -1); s.add(P, U)
    for z in (-.75, .75): s.pipe([[-10.6, 1.0, z], [-8.2, 1.0, z]], .08, 'flame', 7, r2=.42, glow=1)
    M['jet'] = s; return M
heads, V, I = {}, b'', b''; LOD = 1.0
for k, s in build().items():
    v, i = pack(k, s, k in ('pine', 'pineF', 'broad', 'broadF', 'bush', 'grass', 'reed')); r = max(np.abs(np.concatenate(s.P)).max(), 1); heads[k] = [len(V), len(I), len(i)//2, round(float(r), 1)]; V += v; I += i
V += b'\0'*(-len(V) % 4); d = V+I
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import geo; geo.mesh(WEB, 'scenery', V, I)
open(WEB+'/art-scenery.js', 'w').write('// Written by tools/bake_scenery.py: [vertex byte, index byte, index count, reach] per model, then how many vertex bytes there are. The data is in art/scenery.bin.\nconst ART_SCENERY = { m: %s, i: %d };\nArt.need(\'scenery\', ART_SCENERY.i);\n' % (json.dumps(heads, separators=(',', ':')), len(V)))
im = Image.fromarray(atlas, 'RGBA'); im.save(WEB+'/art/scenery.webp', quality=84, method=5, exact=True); bg = Image.new('RGB', im.size, (90, 60, 110)); bg.paste(im, (0, 0), im); bg.resize((1024, 1024)).save('/tmp/scenery_atlas.jpg')
print('geometry', len(d), 'webp', os.path.getsize(WEB+'/art/scenery.webp'), 'tris', len(I)//6)
