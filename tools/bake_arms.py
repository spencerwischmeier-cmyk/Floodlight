# Bakes the second batch of guns (kinds 20 to 26), the gunship and the drone into web/art-arms.js and web/art/arms.bin, arms.webp, arms-n.jpg: a pack of its own, so that world.bin and world.webp stay as they are.
# It runs the shared parts of tools/bake_world.py (atlas, relief, Soup, bake) on its own tiles. First tools/bake_arms_prep.py thins the raw models and bakes their fine detail.
# PYTHONPATH=<pillow> blender -b --python-use-system-env -P tools/bake_arms.py -- <out folder of bake_arms_prep.py>
# Vertex as in bake_world.py, but the last byte (tint) says how a piece moves: 1 spins about the barrel, 2 slides back at a shot, 3 rises and falls, 4 is a propeller.
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = open(HERE+'/bake_world.py').read(); cut = lambda a, b: SRC[SRC.index(a):SRC.index(b)]; sys.path.insert(0, HERE)
NAMES = ['k20', 'k21', 'k22', 'k23', 'k24', 'k25', 'k26', 'gunship']
head = cut('# Bakes', '# per model: brightness').replace('H = 2560', 'H = 1280').replace('os.path.abspath(__file__)', repr(HERE+'/x')); i = head.index("BIG = ["); j = head.index('\n', head.index('TILE = {', i))
head = head[:i]+"TILE = {n: ((i % 4)*512, i//4*512, 512) for i, n in enumerate(NAMES)}; TILE.update(sw=(0, 1024, 256), pad=(256, 1024, 256), drone=(512, 1024, 256))"+head[j:]
exec(compile(head, 'bake_world.py', 'exec')); from PIL import ImageFilter; LOW = RAW; HI = LOW+'/hi'
LIFT = dict(k22=.88, gunship=1, k26=.80, k20=.80)  # the raw colours carry their own shade: dark ones are lifted so that olive and rust survive away from the sun
def load(f): n = os.path.basename(f)[:-4]; d = np.load(f'{LOW}/{n}.npz'); im = Image.open(f'{LOW}/{n}.png').convert('RGB'); im = im.point([round(255*(v/255)**LIFT.get(n, .74)) for v in range(256)]*3); return d['P'], d['UV'], Image.blend(im, im.filter(ImageFilter.GaussianBlur(9)), .75) if n == 'gunship' else im  # the aircraft is one dark shape: its panel lines nearly go
exec(compile(cut('# per model: brightness', '# container sides and armour'), 'bake_world.py', 'exec')); exec(compile(cut('# ---- geometry built here', 'def build():'), 'bake_world.py', 'exec'))
WEAR = .12; BUMP = .42; SHINE = .45; DEEP = .66; GRADE.update(k20=(.86, 1.4), k21=(.86, 1.8), k22=(.92, 1.2), k23=(.86, 1.7), k24=(.76, 1.5), k25=(.76, 1.7), k26=(.84, 1.5), gunship=(.40, 1.1), drone=(.95, 1.1))
LIT.update(k23=lambda c, r, g, b, sat, mx: np.clip((r-np.maximum(g, b)-.22)*5, 0, 1)*(r > .35), k26=lambda c, r, g, b, sat, mx: np.clip((b-r-.10)*6, 0, 1)*(b > .45), k25=lambda c, r, g, b, sat, mx: np.clip((r-np.maximum(g, b)-.3)*5, 0, 1)*(r > .5))

model_ = model
def model(name, target):  # near: the skin as it was prepared; far: thinned, and first rid of its small loose pieces, which cannot be thinned
    P, U, im = load(f'{RAW}/{name}.glb')
    if LOD == 1: texture(name, im, U, P); return P, tuv(name, U)
    big = np.concatenate([c for c in comps(P) if np.ptp(P[c].reshape(-1, 3), axis=0).max() > .22]); P, U = thin(P[big], U[big], target); return P, tuv(name, U)
Soup.sharp = .55
def fitted(name, target, face, mid, sc, y0):  # thinned model round its turning point `mid` (x, z), scaled, its front at +x. Gives the places on the raw model too, to cut it by
    P, U = model(name, target); Q = R(P-[mid[0], y0, mid[1]], face)*sc; Q[..., 1] += .09; return P, U, Q
MARK = [1/255*i for i in range(6)]; PV = {}
PZ, PY = (-.577, -.309, .309, .577), -.063
def reach(name, q):  # where a barrel ends, its height and its line, measured on the near model
    if LOD == 1: PV[name] = [float(q[..., 0].max()), float((q[..., 1].min()+q[..., 1].max())/2), float((q[..., 2].min()+q[..., 2].max())/2)]
    e, y, z = PV[name]; return y, e, z
def shell(s, x, y, z, h, r, **o): s.pipe([[x, y, z], [x, y+h*.62, z]], r, 'copper', 6, cap=False, **o); s.pipe([[x, y+h*.62, z], [x, y+h*.72, z]], r, 'red', 6, cap=False, **o); s.pipe([[x, y+h*.72, z], [x, y+h, z]], r, 'olive', 6, r2=.02, cap=False, **o)

def build():
    M = []
    # 20 marksman tower: the cabin turns on its trestle. The long barrel, a little shorter and thicker than the raw one, slides back at a shot and is the sign of this gun from above
    s = Soup(); s.pad(3.7); P, U, Q = fitted('k20', 1700, '-x', (.5, 0), [4.9, 4.25, 4.9], -.952); C = P.mean(1); h = C[:, 1] > -.20; b = h & (P[..., 0].min(1) < .10) & (C[:, 1] > .1) & (C[:, 1] < .4)
    x = Q[..., 0]; Q[..., 0] = np.where(b[:, None] & (x > 1.9), 1.9+(x-1.9)*.66, x); s.add(Q[~h], U[~h]); s.add(Q[h & ~b], U[h & ~b], part=1); q = Q[b]; y, e, zc = reach('k20', q); q[..., 1:] = (q[..., 1:]-[y, zc])*1.35+[y, zc]; s.add(q, U[b], part=1, tint=MARK[2])
    g = lambda i, j: [-1.5+i*.62, 7.12-.30*math.sin(i*1.25)*math.sin(j*1.25)-(.5 if i in (0, 5) or j in (0, 5) else 0)+.05*math.sin(i*5+j*3), -1.55+j*.62]  # the camouflage net, new: the raw one was a thousand shreds
    for i in range(5):
        for j in range(5): s.quad(g(i, j), g(i, j+1), g(i+1, j+1), g(i+1, j), ('tarp', 'olive', 'tarp', 'bag2', 'tarp')[(i*2+j*3+i*j) % 5], part=1)
    for a, b_ in ((-1.3, -1.35), (-1.3, 1.35), (1.3, -1.35), (1.3, 1.35)): s.pipe([[a, 6.3, b_], [a, 7.0, b_]], .06, 'wood', 4, part=1, cap=False)
    dress(s, 'bags', 'crates', 'bags', 'drums'); chevrons(s, 1.95)
    for z in (-1.9, 1.9): s.box([.1, 3.45, z], [2.9, 1.0, .10], 'plate', part=1, var=1)
    s.box([-1.9, 3.45, 0], [.1, 1.0, 2.9], 'plate', part=1, var=1); [s.pipe([[1.0, y-.5, zc+z], [2.7, y-.1, zc+z*.3]], .07, 'steel', 5, part=1, var=1) for z in (-.5, .5)]
    s.pipe([[2.2, y, zc], [e+1.0, y, zc]], .20, 'dark', 8, part=1, tint=MARK[2], var=2); s.box([e+.75, y-.27, zc], [.85, .54, .62], 'steel', part=1, tint=MARK[2], var=2); s.pipe([[2.1, y+.42, zc], [3.3, y+.42, zc]], .16, 'olive', 7, part=1, tint=MARK[2], var=2); s.box([3.31, y+.32, zc], [.04, .2, .2], 'cyan', glow=.8, part=1, tint=MARK[2], var=2)
    for z in (-1.9, 1.9): s.box([.1, 4.46, z], [2.5, .05, .16], 'mark', glow=.2, part=1, var=2)
    M.append(s)
    # 21 vulcan: everything above the ring turns, the six barrels spin about their own line
    s = Soup(); s.pad(3.9); P, U, Q = fitted('k21', 1900, '-x', (.24, 0), [2.72, 2.72, 2.72], -.684); C = P.mean(1); h = C[:, 1] > -.315; b = (P[..., 0].max(1) < -.11) & (np.abs(C[:, 2]) < .2) & (C[:, 1] > .1); q = Q[b]; y, e, zc = reach('k21', q)
    q[..., 1:] = (q[..., 1:]-[y, 0])*1.2+[y, 0]; s.add(Q[~h], U[~h]); s.add(Q[h & ~b], U[h & ~b], part=1); s.add(q, U[b], part=1, tint=MARK[1])
    dress(s, 'crates', 'bags', 'bags', 'crates'); chevrons(s, 2.02, .16); [shield(s, 1.15, y-1.0, .62, 1.5, z=z) for z in (-1.2, 1.2)]; [s.box([-.9, 3.45, z], [.9, .42, .5], 'olive', part=1, var=1) for z in (-.95, .95)]
    for z in (-.78, .78):  # level 3: a pod of three more barrels on either side
        s.box([.6, y-.38, z], [1.1, .76, .56], 'plate', part=1, var=2)
        for i in range(3): a = i*2.0944; s.pipe([[1.0, y+.15*math.cos(a), z+.15*math.sin(a)], [e+.1, y+.15*math.cos(a), z+.15*math.sin(a)]], .08, 'steel', 5, part=1, tint=MARK[1], var=2)
        for x in (1.9, e-.1): s.pipe([[x, y, z], [x+.16, y, z]], .27, 'dark', 8, part=1, tint=MARK[1], var=2)
    s.box([-.2, 3.92, 0], [.8, .05, .3], 'mark', glow=.2, part=1, var=2); M.append(s)
    # 22 thumper: nothing turns; the block on top is the weight that rises and slams down
    s = Soup(); s.pad(3.9); P, U, Q = fitted('k22', 1700, '+x', (0, 0), [2.05, 2.25, 2.6], -.952); C = P.mean(1); h = (C[:, 1] > .495) & (C[:, 2] < .20) & (np.abs(C[:, 0]) < .55)
    cz = float((Q[h][..., 2].min()+Q[h][..., 2].max())/2); cx = float((Q[h][..., 0].min()+Q[h][..., 0].max())/2); tp = float(np.quantile(Q[h][..., 1], .9)); PV['k22'] = [cx, tp, cz]
    s.add(Q[~h], U[~h]); s.add(Q[h], U[h], tint=MARK[3]); s.pipe([[cx, 1.7, cz], [cx, 3.5, cz]], .40, 'steel', 9, tint=MARK[3]); s.pipe([[cx, 2.0, cz], [cx, 3.2, cz]], .60, 'dark', 9); dress(s, None, 'crates', 'cable', None); chevrons(s, 1.95)
    for a in range(4): an = a*math.pi/2+math.pi/4; s.box([cx+1.12*math.cos(an), tp-.75, cz+1.12*math.sin(an)], [.5, .8, .5], 'yellow', ry=an, tint=MARK[3], var=1)
    s.torus(.62, 1.62, .17, 'dark', 16, 5, var=2); s.torus(.68, 1.62, .10, 'sodium', 16, 4, glow=.55, var=2); s.box([cx, tp+.02, cz], [1.45, .36, 1.45], 'plate', tint=MARK[3], var=2); s.box([cx, tp+.38, cz], [.9, .05, .9], 'mark', glow=.25, tint=MARK[3], var=2); M.append(s)
    # 23 laser lance: the ring stays, yoke and lance turn
    s = Soup(); s.pad(3.9); P, U, Q = fitted('k23', 1800, '+z', (-.02, -.11), [3.0, 2.95, 3.0], -.741); C = P.mean(1); h = C[:, 1] > -.43; s.add(Q[~h], U[~h]); s.add(Q[h], U[h], part=1); q = Q[h & (C[:, 2] > .8)]; y, e, zc = reach('k23', q)
    dress(s, 'bags', 'cable', 'crates', 'bags'); chevrons(s, 2.0)
    for i in range(3): s.pipe([[1.35+i*.5, y, zc], [1.47+i*.5, y, zc]], .50, 'lampred', 10, glow=.30, part=1, var=1)
    for z in (-.62, .62): s.pipe([[-1.5, y+.42, zc+z], [.6, y+.42, zc+z]], .20, 'dark', 7, part=1, var=1); s.pipe([[.55, y+.42, zc+z], [.7, y+.42, zc+z]], .22, 'copper', 7, part=1, var=1)
    for z in (-.86, .86): s.pipe([[.1, y-.05, zc+z], [e-.45, y-.05, zc+z]], .20, 'jetdark', 8, part=1, var=2); s.pipe([[e-.5, y-.05, zc+z], [e-.34, y-.05, zc+z]], .26, 'lampred', 8, glow=.8, part=1, var=2); s.box([1.3, y-.16, zc+z*.6], [.2, .24, .7], 'steel', part=1, var=2)
    s.box([-.6, y+.60, zc], [1.3, .05, .3], 'mark', glow=.2, part=1, var=2); M.append(s)
    # 24 ammo dump: half of its tin roof is gone, so that the shells show from above; more of them stand on the open side
    s = Soup(); s.pad(3.9); P, U, Q = fitted('k24', 2000, '+x', (0, 0), [2.0, 2.0, 2.25], -.680); s.add(Q, U); PV['k24'] = [0, float(Q[..., 1].max()), 0]
    for i in range(5):
        for j in range(3 if LOD == 1 else 1): shell(s, -.75+i*.40, .85 if j < 2 else .1, .25+j*.42+.02*(i % 2), 1.35, .145)
    s.box([.05, .1, .45], [2.1, .75, .95], 'olive'); s.box([1.45, .1, .75], [.62, .62, .8], 'crate', ry=.15); s.box([1.45, .72, .72], [.5, .3, .6], 'red', ry=-.1); [s.box([1.45, 1.03, .6+i*.26], [.52, .04, .07], 'yellow', ry=-.1) for i in range(2)]
    s.box([-.9, 2.62, -.80], [1.1, .05, .30], 'red', rz=.0) if 0 else None; lantern(s, 1.75, 1.72, 2.9, -.10); dress(s, None, None, None, None); M.append(s)
    # 25 drone nest: the three drones of the model are cut out, live ones sit in their places. Mast, dish and a ring of landing lights tell it from far
    P, U = model('k25', 1700); Q = (P-[0, -.932, 0])*[2.02, 2.1, 2.02]; s = Soup(); s.add(Q, U); t = (-.045+.932)*2.1; I = .06+.88*np.array([[0, 0], [1, 0], [1, 1], [0, 1.]]); b = 1.6; V4 = np.array([[-b, t-.05, -b], [b, t-.05, -b], [b, t-.05, b], [-b, t-.05, b]]); s.add([V4[[0, 3, 2]], V4[[0, 2, 1]]], [tuv('pad', I[[0, 3, 2]]), tuv('pad', I[[0, 2, 1]])])  # a floor under the holes the drones leave
    PV['k25'] = [0, t, 0]
    for i in range(8): a = i*math.pi/4+.39; s.box([1.42*math.cos(a), t-.02, 1.42*math.sin(a)], [.15, .08, .15], 'bulb' if i % 2 else 'cyan', glow=.45)
    for i in range(4): a = i*math.pi/2; s.box([1.76*math.cos(a), t+.02, 1.76*math.sin(a)], [1.0, .06, .24], 'mark', glow=.22, ry=a+math.pi/2, var=1)
    s.pipe([[-1.6, t, 1.6], [-1.6, t+1.7, 1.6]], .05, 'steel', 4, var=1); s.box([-1.6, t+1.7, 1.6], [.16, .18, .16], 'lampred', glow=.9, var=1); s.box([-1.6, t, -1.6], [.5, .5, .5], 'olive', ry=.4, var=1)
    for a in (1, 3, 5, 7)[:4]: an = a*math.pi/4; s.box([1.95*math.cos(an), t+.02, 1.95*math.sin(an)], [.5, .36, .9], 'plate', ry=-an, var=2)
    s.torus(t+.05, 1.58, .06, 'cyan', 20, 4, glow=.28, var=2); M.append(s)
    # 26 shield pylon
    s = Soup(); s.pad(3.9); P, U, Q = fitted('k26', 2000, '+x', (0, 0), [3.6, 3.25, 3.6], -.952); s.add(Q, U); C = P.mean(1); q = Q[(C[:, 1] > .55) & (np.hypot(C[:, 0], C[:, 2]) < .17)]; PV['k26'] = [0, float((q[..., 1].max()+q[..., 1].min())/2), 0]; dress(s, 'cable', 'crates', 'cable', 'bags'); M.append(s)
    # the gunship: nose at +x, its middle at 0. The blades are cut off and built new, so that they can turn
    K = 8.6; P, U = model('gunship', 2000); s = Soup(); s.add(R(P, '-x')*K, U)
    for z in PZ:
        for i in range(3): a = i*2.0944+z; u = np.array([0, math.cos(a), math.sin(a)]); w = np.array([0, -math.sin(a), math.cos(a)]); c = np.array([.335*K, PY*K, z*K]); q = [c+u*.1-w*.11, c+u*1.12-w*.09, c+u*1.12+w*.09+[.06, 0, 0], c+u*.1+w*.11+[.06, 0, 0]]; s.quad(*q, 'steel', tint=MARK[4]); s.quad(*q[::-1], 'steel', tint=MARK[4])
    for z, k in ((-.945, 'lampred'), (.945, 'frost')): s.box([-.02*K, -.03*K, z*K], [.5, .18, .22], k, glow=1)
    s.box([-.72*K, .262*K, 0], [.2, .16, .16], 'lampred', glow=1); M.append(s)
    # one drone of the nest, larger than life so that it can be seen from the camera
    P, U = model('drone', 600); q = P.reshape(-1, 3); lo, hi = q.min(0), q.max(0); Q = (P-[(lo[0]+hi[0])/2, lo[1], (lo[2]+hi[2])/2])*(1.7/max(hi[0]-lo[0], hi[2]-lo[2])); s = Soup(); s.add(Q, U)
    t = float(Q[..., 1].max()); s.box([.30, t*.45, 0], [.16, .12, .16], 'frost', glow=1); s.box([-.30, t*.55, 0], [.14, .10, .14], 'lampred', glow=1); M.append(s); return M

heads, V, I = [], b'', b''; near = build(); LOD = .3; pv = {k: [round(float(c), 2) for c in v] for k, v in PV.items()}; far = build()
for k, s in enumerate(near+far): v, i = bake(k, s); heads.append([len(V), len(I), len(i)//2]); V += v; I += i
V += b'\0'*(-len(V) % 4); import geo; geo.mesh(WEB, 'arms', V, I)
open(WEB+'/art-arms.js', 'w').write("// Written by tools/bake_arms.py: [vertex byte, index byte, index count] per model (0-6 the kinds 20 to 26, 7 the gunship, 8 a drone, 9-17 their far versions), how many vertex bytes there are, and where each fires from or glows (x ahead, height, z). The data is in art/arms.bin.\nconst ART_ARMS = { m: %s, i: %d, at: %s };\nArt.need('arms', ART_ARMS.i);\n" % (json.dumps(heads, separators=(',', ':')), len(V), json.dumps(pv)))
lin = (atlas[..., :3]/255.)**2.2; l = lin @ [.3, .59, .11]; f = np.clip(l/(soft(l, 3.6)+.012), .42, 1.6); atlas[..., :3] = (np.clip(lin*(1+(f-1)*.55)[..., None], 0, 1)**(1/2.2)*255).round()
old = np.asarray(Image.open(WEB+'/art/world.webp').convert('RGBA'))[1792:2048, 1536:2048]; atlas[1024:1280, :512] = old  # swatches and pad exactly as the old guns have them
rl = np.dstack([fit(relief[..., i], A//2, H//2) for i in range(3)]); rl = (np.clip(rl, 0, 1)*255).round().astype(np.uint8); rl[512:640, :256] = np.asarray(Image.open(WEB+'/art/world-n.jpg').convert('RGB'))[896:1024, 768:1024]; Image.fromarray(rl).save(WEB+'/art/arms-n.jpg', quality=60, subsampling=0, optimize=True); im = Image.fromarray(atlas, 'RGBA'); im.save(WEB+'/art/arms.webp', quality=66, method=6, exact=True, alpha_quality=60); im.convert('RGB').resize((1024, 640)).save(LOW+'/atlas.jpg', quality=70)
print('SIZES relief', os.path.getsize(WEB+'/art/arms-n.jpg'), 'webp', os.path.getsize(WEB+'/art/arms.webp'), 'bin', os.path.getsize(WEB+'/art/arms.bin'), 'tris', len(I)//6, pv)
