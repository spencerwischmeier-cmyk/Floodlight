# Compact binary models for art.js: raw deflate of web/art/<name>.bin. The bake scripts call mesh(), raw() and idx(), read() gives a mesh back as (vertex bytes, index bytes).
# mesh: 20-byte points (x y z and a spare as int16, normal and sway int8, u v uint16, four bytes of light) and uint16 corners. Each column is stored by itself as steps from the point before,
# 16-bit ones zigzag coded and split into low and high bytes, which packs a third smaller than the plain bytes. Art.need in web/art.js is the other half.
# python3 tools/geo.py : checks that every web/art/*.bin reads back.
import numpy as np,zlib,os
def _deflate(b):c=zlib.compressobj(9,zlib.DEFLATED,-15,9);return c.compress(b)+c.flush()
def _step(a):d=np.diff(a.astype(np.int32),prepend=0).astype(np.int16).astype(np.int32);return ((d<<1)^(d>>15)).astype('<u2')
def _split(u):b=u.astype('<u2').view(np.uint8).reshape(-1,2);return b[:,0].tobytes()+b[:,1].tobytes()
def _join(b):n=len(b)//2;b=np.frombuffer(b,np.uint8);u=b[:n].astype(np.int32)|b[n:].astype(np.int32)<<8;return (np.cumsum((u>>1)^-(u&1))&65535).astype('<u2')
def _save(web,name,data):f=f'{web}/art/{name}.bin';open(f,'wb').write(_deflate(data));print(f,len(data),'->',os.path.getsize(f));return f
def mesh(web,name,V,I):
    w=np.frombuffer(V,'<u2').reshape(-1,10);b=np.frombuffer(V,np.uint8).reshape(-1,20);return _save(web,name,b''.join(_split(_step(w[:,c])) for c in(0,1,2,3,6,7))+b''.join(np.diff(b[:,c],prepend=np.uint8(0)).tobytes() for c in(8,9,10,11,16,17,18,19))+_split(_step(np.frombuffer(I,'<u2'))))
def raw(web,name,data):return _save(web,name,data)
def load(web,name):return zlib.decompress(open(f'{web}/art/{name}.bin','rb').read(),-15)
def read(web,name,nv):
    d=load(web,name);n=nv//20;V=np.zeros((n,20),np.uint8);o=0
    for c in(0,1,2,3,6,7):V[:,c*2:c*2+2]=_join(d[o:o+2*n]).view(np.uint8).reshape(-1,2);o+=2*n
    for c in(8,9,10,11,16,17,18,19):V[:,c]=np.cumsum(np.frombuffer(d[o:o+n],np.uint8)).astype(np.uint8);o+=n
    return V.tobytes(),_join(d[o:]).tobytes()
if __name__=='__main__':
    import re,glob
    W=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/web'
    for f in sorted(glob.glob(W+'/art-*.js')):
        for n,i in re.findall(r"Art\.need\('([\w-]+)'(?:, \w+\.i)?\)()",open(f).read()):
            m=re.search(r', i: (\d+)',open(f).read());print(n,[len(x) for x in read(W,n,int(m.group(1)))] if m else len(load(W,n)))
