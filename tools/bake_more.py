# Bakes the second set of ruins and wrecks into web/art-more.js and web/art/more.webp, which scenery.js joins to the first set when it loads.
# python3 tools/bake_more.py <folder of e1..e15.glb>   (plain python3 with bpy, numpy and pillow). Vertex layout as in bake_scenery.py, whose helpers it borrows.
# The joined atlas is 2048 x 3072: bake_scenery.py's picture on top, this one below it.
import sys, os, json, base64, math
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = sys.argv[-1]; WEB = os.path.join(os.path.dirname(HERE), 'web')
src = open(HERE+'/bake_world.py').read(); sys.argv = ['x', RAW]; head, geo = src.split('# ---- geometry built here ----'); exec(compile(head+geo.split('def model(name')[0], 'bake_world.py', 'exec'), globals())
two = open(HERE+'/bake_scenery.py').read(); at = two.index('BIG = ['); exec(two[at:two.index('atlas = ')], globals())  # where the first set keeps its swatches
B2 = ['e1', 'e4', 'e5', 'e6', 'e8', 'e9']; S4 = ['e2', 'e3', 'e7', 'e10', 'e14', 'e15', 'e13']
TILE.update({n: (i % 4*512, 2048+i//4*512, 512) for i, n in enumerate(B2)}); TILE.update({n: (1024+i % 4*256, 2560+i//4*256, 256) for i, n in enumerate(S4)}); TILE.update(e11=(1792, 2816, 128), e12=(1920, 2816, 128))
atlas = np.full((3072, A, 4), 255, np.uint8)
def tuv(name, uv): x, y, s = TILE[name]; return (np.array([x, y])+G+np.clip(uv, 0, 1)*(s-2*G))/[A, 3072]
exec(two[two.index('def src3'):two.index('# ---- trees ----')], globals())
GRADE.update(e1=(1.0, .75), e2=(.62, .5), e3=(1.25, .7), e4=(.9, .7), e5=(.85, .72), e6=(.95, .72), e7=(.8, .6), e8=(1.0, .8), e9=(.72, .7), e10=(.95, .8), e11=(.85, .6), e12=(.8, .7), e13=(.9, .75), e14=(.9, .75), e15=(.62, .5))
shade = {}
def parts(name): P, U, im = load(f'{RAW}/{name}.glb'); e = np.linalg.norm(np.cross(P[:, 1]-P[:, 0], P[:, 2]-P[:, 0]), axis=1)/2; return P, U, im, e, comps(P)
def take(name, keep, target, sc, sink=0, warp=None):  # like solid(), with a choice of triangles and a change of shape
    P, U, im, e, c = parts(name); k = np.zeros(len(P), bool)
    t = np.asarray(im)[np.minimum((U.mean(1)[:, 1]*im.height).astype(int), im.height-1), np.minimum((U.mean(1)[:, 0]*im.width).astype(int), im.width-1)].astype(float); k[keep(P, e, c, t)] = True; P, U = P[k], U[k]
    texture(name, im, U, P); P, U = thin(P, U, target); P = warp(P) if warp else P; s = S2(); s.add(fit(P, sc, sink), tuv(name, U)); return s
every = lambda P, e, c, t: np.arange(len(P))
def build():
    M = {}
    # army post, without the slab of desert it stood on
    M['post'] = take('e1', lambda P, e, c, t: ~((P[..., 1].max(1) < -.262) & (e > .0015)), 2200, [16, 16, 16], .05)
    M['house2'] = take('e4', every, 2009, [14, 13, 14], .15); M['gas2'] = take('e5', every, 1800, [14, 12.5, 14], .05); M['ruins'] = take('e6', every, 1800, [13, 11.5, 13], .15)
    M['tower2'] = take('e7', every, 1100, [16, 17, 16], .1); M['truck2'] = take('e8', every, 1638, [7.8, 7.0, 7.6], .03); M['pickup2'] = take('e10', every, 1239, [5.6, 5.4, 5.6], .05); M['supply2'] = take('e14', every, 900, [4.2, 3.9, 4.2], .03)
    # the bus came out with its back half swollen: press the sides flat and stretch it to a bus's length
    press = lambda P: np.concatenate([P[..., :2], np.where(P[..., 2:] > .215, .215+(P[..., 2:]-.215)*.06, np.where(P[..., 2:] < -.245, -.245+(P[..., 2:]+.245)*.06, P[..., 2:]))], -1)
    M['bus2'] = take('e9', every, 1500, [9.8, 4.9, 5.9], .1, press)
    M['rubble2'] = take('e15', every, 800, [8, 4.6, 8], .12); M['gun2'] = take('e3', every, 1500, [6.6, 6.6, 6.6], .1)
    # pole, transformer and cross arm; the web of flat wires goes, scenery.js hangs real ones
    M['pole2'] = take('e13', lambda P, e, c, t: np.concatenate([k for i, k in enumerate(sorted(c, key=lambda k: -e[k].sum())) if i == 0 or e[k].max() < .005]), 400, [9.7, 10, 9.7], .3)
    # bare trees: only bark stays, not the sheets that stood for leaves
    M['dead2'] = take('e11', lambda P, e, c, t: (lambda k: k[max(comps(P[k]), key=len)])((lambda k: k[(t[k].mean(1) < 92) | (P[k].mean(1)[:, 1] < -.15)])(max(c, key=len))), 420, [7.6, 7.8, 7.6], .1)
    M['bare'] = take('e12', lambda P, e, c, t: np.concatenate([k for k in c if len(k) >= 12 and e[k].max() < .0014]), 330, [10.5, 12.5, 10.5], .1)
    # shot-down jet: nose dug in, one wing torn off and lying beside it
    P, U, im, e, c = parts('e2'); texture('e2', im, U, P); y, x, s_ = TILE['e2'][1], TILE['e2'][0], 256; soot = np.clip(.35+1.1*noise(256, 5), .3, 1)[..., None]; atlas[y:y+s_, x:x+s_, :3] = atlas[y:y+s_, x:x+s_, :3]*soot
    P, U = thin(P, U, 1700); U = tuv('e2', U); P = fit(P, [17.5, 15, 17.5]); C = P.mean(1); far = C[:, 0] > 2.3; s = S2()
    nose = 1 if np.ptp(P[C[:, 2] > 6.5][..., 0]) < np.ptp(P[C[:, 2] < -6.5][..., 0]) else -1
    def pose(P, pitch, roll): a, b = math.cos(pitch), math.sin(pitch); P = np.stack([P[..., 0], P[..., 1]*a-P[..., 2]*b, P[..., 1]*b+P[..., 2]*a], -1); a, b = math.cos(roll), math.sin(roll); return np.stack([P[..., 0]*a-P[..., 1]*b, P[..., 0]*b+P[..., 1]*a, P[..., 2]], -1)
    s.add(pose(P[~far]-[0, 1.6, 0], nose*.13, -.16)+[0, 1.0, 0], U[~far]); W = turn(P[far]-[4, 1.6, 0], .9); s.add(pose(W, .05, .12)+[6.6, .45, -nose*4.5], U[far])
    for i in range(16): a, d = r_(0, 6.28), r_(2.5, 7.5); s.box([math.cos(a)*d, 0, math.sin(a)*d], [r_(.3, 1.1), r_(.04, .2), r_(.2, .6)], ('jetdark', 'steel', 'dark')[i % 3], ry=r_(0, 6.28), rz=r_(-.3, .3))
    M['jet2'] = s; return M
heads, V, I = {}, b'', b''
for k, s in build().items():
    v, i = pack(k, s); r = max(np.abs(np.concatenate(s.P)).max(), 1); heads[k] = [len(V), len(I), len(i)//2, round(float(r), 1)]; V += v; I += i
d = V+I
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import geo; geo.mesh(WEB, 'more', V, I)
open(WEB+'/art-more.js', 'w').write('// Written by tools/bake_more.py: [vertex byte, index byte, index count, reach] per model, then how many vertex bytes there are. The data is in art/more.bin.\nconst ART_MORE = { m: %s, i: %d };\nArt.need(\'more\', ART_MORE.i);\n' % (json.dumps(heads, separators=(',', ':')), len(V)))
im = Image.fromarray(atlas[2048:, :, :3], 'RGB'); im.save(WEB+'/art/more.webp', quality=84, method=6); im.save('/tmp/more_atlas.png')
print('geometry', len(d), 'webp', os.path.getsize(WEB+'/art/more.webp'), 'tris', len(I)//6)
