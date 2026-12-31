# Measures music takes: length, onset, tempo and first downbeat, key fit, level per 8th, low/mid/high balance. Usage: an_music.py bpm file...
import sys,os,numpy as np
from an import load
from scipy.signal import stft
SR=44100;HOP=441
def flux(m,lo=0,hi=20000):
    f,t,Z=stft(m,SR,nperseg=2048,noverlap=2048-HOP);M=np.log1p(200*np.abs(Z[(f>=lo)&(f<hi)]));d=np.maximum(np.diff(M,axis=1),0).sum(0);d=np.r_[0,d];return np.maximum(d-np.convolve(d,np.ones(51)/51,'same'),0)
def tempo(o,near=None):
    # comb score over fine tempo grid; returns best bpm within 4% of near, and its strength against the mean
    n=len(o);F=np.fft.rfft(o,16*n);bp=np.fft.rfftfreq(16*n,HOP/SR)*60;P=np.abs(F);g=np.arange(near*.94,near*1.06,.02);s=sum(np.interp(g*k,bp,P) for k in(1,2,4));i=s.argmax();b=np.arange(60,200,.1);w=sum(np.interp(b*k,bp,P) for k in(1,2,4));return g[i],s[i]/s.mean(),b[w.argmax()]
def beat(o,bpm):
    p=60/bpm*SR/HOP;ph=np.arange(0,p,.25);n=int((len(o)-p)//p);i=np.arange(n);s=[np.interp(q+i*p,np.arange(len(o)),o).sum() for q in ph];return ph[int(np.argmax(s))]*HOP/SR
def bar(m,bpm,t0):
    # which beat of four carries the most low end
    o=flux(m,20,160);p=60/bpm*SR/HOP;x=t0*SR/HOP+np.arange(int((len(o)-t0*SR/HOP)//p))*p;v=np.array([o[max(0,int(k)-3):int(k)+4].max(initial=0) for k in x]);return [round(float(v[k::4].mean()/(v.mean()+1e-9)),2) for k in range(4)]
def key(m):
    f,_,Z=stft(m,SR,nperseg=16384);P=(np.abs(Z)**2).mean(1);c=np.zeros(12)
    for a,b in zip(f,P):
        if 60<a<2000:c[int(round(12*np.log2(a/440)+69))%12]+=b**.5
    maj=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88];mi=[6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17];N='C C# D D# E F F# G G# A A# B'.split()
    r=sorted([(np.corrcoef(np.roll(q,k),c)[0,1],N[k]+s) for q,s in((maj,''),(mi,'m')) for k in range(12)],reverse=True);return ' '.join(f'{n}{v:.2f}' for v,n in r[:3])
if __name__=='__main__':
    near=float(sys.argv[1])
    for p in sys.argv[2:]:
        a=load(p);m=a.mean(1);n=len(m)/SR;e=np.abs(m);on=np.argmax(e>e.max()*.08)/SR;db=lambda x:round(float(20*np.log10(np.sqrt((x**2).mean())+1e-6)),1)
        S=np.abs(np.fft.rfft(m))**2;f=np.fft.rfftfreq(len(m),1/SR);q=[round(float(10*np.log10(S[(f>=l)&(f<h)].sum()/S.sum()+1e-9)),1) for l,h in((20,120),(120,500),(500,2500),(2500,16000))]
        print(os.path.basename(p),f'{n:.2f}s onset {on:.2f} pk {np.abs(a).max():.2f} rms {db(m)}',[db(x) for x in np.array_split(m,10)],'bands',q,'key',key(m))
        if n>20:
            o=flux(m);b,s,w=tempo(o,near);t=beat(o,b);print('   bpm %.2f x%.1f (wide %.1f) beat0 %.3f'%(b,s,w,t),'beats',bar(m,b,t))
