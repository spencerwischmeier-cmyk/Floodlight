# Shared by the three bake scripts. Run them from this folder; they read raw/ and write web/audio/ and web/audio-*.js.
import numpy as np,json,subprocess,os,sys
from scipy.signal import butter,sosfilt
from an import load
SR=44100;rng=np.random.default_rng(3)
db=lambda x:10**(x/20)
def fade(a,i=.003,o=.02):
    a=a.copy();n=int(i*SR);m=int(o*SR)
    if n:a[:n]*=np.linspace(0,1,n)[:,None]if a.ndim>1 else np.linspace(0,1,n)
    if m:a[-m:]*=np.linspace(1,0,m)[:,None]if a.ndim>1 else np.linspace(1,0,m)
    return a
def bp(a,lo,hi):return sosfilt(butter(4,[lo,hi],'band',fs=SR,output='sos'),a)
def enc(a,p,br,ch):
    a=np.clip(a,-1,1).astype(np.float32)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac',str(ch),'-i','-','-c:a','libmp3lame','-b:a',br,p],input=a.tobytes(),check=True)
OUT='../web/audio';os.makedirs(OUT,exist_ok=True)
MARK=int(.1*SR) # a click the page finds after decoding, so sprite offsets are exact in every browser
def sprite(items,p,br):
    out=[np.zeros(int(.3*SR))];out[0][MARK]=.9;out[0][MARK+1]=-.9;t=len(out[0]);tab={}
    for n,(a,loop) in items.items():
        tab[n]=[round((t-MARK)/SR,4),round(len(a)/SR,4)]
        if loop:a=np.concatenate([a,a[:int(.1*SR)]]);tab[n].append(1)
        out+= [a,np.zeros(int(.07*SR))];t+=len(a)+int(.07*SR)
    x=np.concatenate(out);enc(x,p,br,1);return tab
def table(name,tab,note):
    open(f'../web/audio-{name}.js','w').write(f'// Written by audio/bake_{name}.py. {note}\nAUDIO.{name} = {json.dumps(tab)};\n')
