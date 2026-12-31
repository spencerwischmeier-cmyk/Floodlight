from baselib import *
from scipy.signal import resample_poly
# Effects. raw/n_*.mp3 are the second set of recordings, the rest the first. Every take is cut to its true start,
# brought to one loudness for its kind and held under full scale by a soft knee, so the game only sets the mix.
def raw(n):return load(f'raw/{n}.mp3').astype(float)
def loud(a,w=.05):
    m=a if a.ndim<2 else a.mean(1);k=max(1,int(w*SR));q=max(1,len(m)//k);return np.sqrt(max((m[:q*k].reshape(q,k)**2).mean(1).max(),1e-12))
def knee(a,t=.7,c=.94):
    b=np.abs(a);return np.where(b<t,a,np.sign(a)*(t+(c-t)*np.tanh((b-t)/(c-t))))
def lp(a,f):return sosfilt(butter(2,f,'low',fs=SR,output='sos'),a,axis=0)
def hp(a,f):return sosfilt(butter(2,f,'high',fs=SR,output='sos'),a,axis=0)
def cut(n,ln,db_=-12,start=None,out=.12,f=None,stereo=False):
    a=raw(n);a=a if stereo else (a.mean(1) if np.corrcoef(a[:,0],a[:,1])[0,1]>.35 else a[:,int((a**2).sum(0).argmax())])
    m=np.abs(a if not stereo else a.mean(1));s=int(start*SR)if start is not None else max(0,int(np.argmax(m>m.max()*.12))-int(.004*SR))
    a=a[s:s+int(ln*SR)];a=lp(a,f)if f else a;a=hp(a,28);return fade(knee(a*db(db_)/loud(a)),.0015,min(out,ln*.5))
def ring(a,x):
    # Fold the end over the start with equal power, so the loop has no seam.
    n=int(x*SR);r=np.linspace(0,np.pi/2,n);r=r if a.ndim<2 else r[:,None];b=a[:-n].copy();b[:n]=b[:n]*np.sin(r)+a[-n:]*np.cos(r);return b
def level(a,to,w=1.5):
    # Even out slow swells in a loop without touching its detail.
    n=len(a);e=(a**2 if a.ndim<2 else (a**2).mean(1));k=int(w*SR);f=np.fft.rfft(e);g=np.fft.rfft(np.r_[np.hanning(k)/np.hanning(k).sum(),np.zeros(n-k)]);e=np.sqrt(np.maximum(np.roll(np.fft.irfft(f*g,n),-k//2),1e-12));g=(e/np.sqrt((e**2).mean()))**-.6;a=a*(g if a.ndim<2 else g[:,None]);return knee(a*db(to)/np.sqrt((a**2).mean()),.5,.9)
def loop(n,to,x=.4,ln=None,w=1.5,lo=None,stereo=False,low=35):
    a=raw(n);a=a if stereo else a.mean(1)
    if ln:a=a[:int(ln*SR)]
    a=hp(a,low);a=lp(a,lo)if lo else a;return level(ring(a,x),to,w)
# Dozens of guns at once: near bursts and far ones scattered round a ring. Plays under the single bursts when the line is hot.
def line(ln=6.,rate=13):
    n=int(ln*SR);o=np.zeros(n);src=[cut(f'n_gun{i}',.5,-14)for i in(1,2,3,4)]+[cut(f'n_gunfar{i}',.95,-15,f=2600)for i in(1,3)];t=0
    while t<ln:
        a=src[rng.integers(6)];r=[(40,41),(1,1),(41,40),(20,21)][rng.integers(4)];a=resample_poly(a,*r)if r[0]!=1 else a;a=lp(a,rng.uniform(900,3200))*rng.uniform(.35,1);k=(np.arange(len(a))+int(t*SR))%n;o[k]+=a;t+=rng.exponential(1/rate)
    return level(o,-20,1.)
core,more={},{}
def put(d,n,*a,**k):d[n]=(cut(*a,**k),False)
for i,t in enumerate((1,2,3),1):put(core,f'tap{i}',f'n_tap{t}',.09,-22,out=.05)
put(core,'open1','n_open1',.2,-20);put(core,'open2','n_open2',.3,-20);put(core,'select1','n_metal1',.22,-22,out=.1);put(core,'select2','n_metal3',.18,-22,out=.1);put(core,'deny1','n_deny2',.27,-20,f=1500,out=.06)
for i in(1,2,3,4):put(core,f'gun{i}',f'n_gun{i}',.52,-11)
put(core,'gun5','gun1',.5,-11)
put(core,'gunfar1','n_gunfar1',1.2,-14,f=2200);put(core,'mortar1','n_mortar1',.62,-12);put(core,'mortar2','n_mortar4',.55,-12)
put(core,'boomS1','n_boomS4',1.,-11);put(core,'boomS2','boom3',1.1,-11);put(core,'boomM1','n_boomM1',1.9,-9,out=.4);put(core,'boomM2','n_boomM2',2.,-9,out=.4)
put(core,'gas1','n_gas1',.62,-13);put(core,'tesla1','n_tesla3',.62,-15);put(core,'snarl1','n_snarl2',1.5,-14);put(core,'horn1','n_horn2',.76,-14)
put(core,'wood1','n_wood1',.4,-14);put(core,'wood2','n_wood2',.42,-14);put(core,'metal1','n_metal2',.35,-16);put(core,'metal2','place',.5,-14);put(core,'heavy1','n_heavy1',.8,-12);put(core,'heavy2','n_heavy3',.8,-12)
put(core,'sell1','n_sell1',.55,-17);put(core,'sell2','n_sell3',.55,-17);put(core,'up1','n_up1',1.7,-15,start=.02)
core['flame']=(loop('n_flame1',-19,.4,3.4),True)
put(more,'gunfar2','n_gunfar2',1.2,-14,f=2200);put(more,'gunfar3','n_gunfar3',1.,-14,f=2200)
for i,t in((2,1),(3,4)):put(more,f'tesla{i}',f'n_tesla{t}',.85,-15)
for i,t in((1,1),(2,3)):put(more,f'rail{i}',f'n_rail{t}',2.,-11,out=.4)
put(more,'boomS3','n_boomS2',1.1,-11);put(more,'boomS4','n_boomS3',1.1,-11);put(more,'boomM3','n_boomM3',1.9,-9,out=.4);put(more,'boomM4','boom2',2.,-9,out=.4)
put(more,'huge1','n_huge3',5.4,-6,out=1.5);put(more,'huge2','n_huge2',4.4,-6,out=1.5)
for i,t in((1,1),(2,2),(3,3)):put(more,f'boomfar{i}',f'n_boomfar{t}',2.2,-12,out=.8)
put(more,'ignite1','n_ignite2',1.1,-15,out=.5);put(more,'ignite2','n_ignite3',1.1,-15,out=.5)
put(more,'gas2','n_gas2',.75,-13);put(more,'gas3','n_gas3',.4,-13)
put(more,'snarl2','n_snarl1',1.5,-14);put(more,'snarl3','n_snarl3',1.4,-14);put(more,'moan1','n_moan1',2.1,-15,out=.4);put(more,'moan2','n_moan3',2.2,-15,out=.4);put(more,'moan3','growl3',1.7,-15,out=.3);put(more,'shriek1','n_shriek3',1.5,-15,out=.3);put(more,'shriek2','n_shriek4',1.45,-15,out=.3)
put(more,'roar1','n_roar1',1.7,-11,out=.4);put(more,'roar2','n_roar4',1.6,-11,out=.4);put(more,'stomp1','n_stomp2',.7,-10,out=.3);put(more,'stomp2','n_stomp3',.75,-10,out=.3)
put(more,'body1','n_body2',.35,-17);put(more,'body2','n_body3',.3,-17)
put(more,'fallC1','n_fallC1',1.7,-11,out=.5);put(more,'fallC2','n_fallC2',1.75,-11,out=.4);put(more,'fallS1','n_fallS1',1.6,-10,out=.4);put(more,'fallS2','n_fallS3',1.6,-10,out=.4);put(more,'ruin1','n_ruin3',2.4,-11,out=.6);put(more,'ruin2','n_ruin4',2.3,-11,out=.6)
put(more,'whistle1','n_whistle1',1.45,-17,start=0);put(more,'whistle2','n_whistle3',1.35,-17,start=.05);put(more,'cluster1','n_cluster1',1.7,-11,out=.4);put(more,'cluster2','n_cluster3',1.2,-11,out=.3)
put(more,'siren1','n_siren1',6.,-15,start=.1,out=1.5);put(more,'lose1','n_lose1',4.7,-9,start=0,out=1.5)
more['guns']=(line(),True);more['hitC']=(loop('n_hitC1',-20,1.,6.),True);more['hitS']=(loop('n_hitS1',-20,1.2,6.4),True);more['fire']=(loop('n_fire1',-22,.5,5.5),True)
A=sprite(core,f'{OUT}/sfx.mp3','112k');B=sprite(more,f'{OUT}/sfx2.mp3','96k')
# Wide loops, one file each with a little of the ring wrapped round both ends: decoders pad mp3 files by a few hundredths of a second.
C={};PAD=int(.1*SR)
for n,ln,to,lo in(('few',11.,-24,5200),('crowd',12.5,-21,7500),('swarm',12.5,-18,None),('wind',11.,-24,None),('day',13.,-30,6000),('base',9.,-24,6000)):
    a=loop('n_'+{'few':'few1','crowd':'crowd1','swarm':'swarm1','wind':'wind1','day':'day4','base':'base2'}[n],to,1.,ln,2.5,lo,True,160 if n=='day'else 35);enc(np.concatenate([a[-PAD:],a,a[:PAD]]),f'{OUT}/sfx-{n}.mp3','80k'if n in('few','base')else'96k',2);C[n]=round(len(a)/SR,4)
enc(cut('n_jet3',4.2,-9,start=.35,out=1.,stereo=True),f'{OUT}/sfx-jet.mp3','112k',2)
enc(hp(cut('n_dawn4',7.9,-19,start=0,out=2.,stereo=True),180),f'{OUT}/sfx-dawn.mp3','96k',2)
open('../web/audio-sfx.js','w').write('// Written by audio/bake_sfx.py. Seconds from the marker click, length, 1 = loop. sfx loads first, sfx2 after it; beds are stereo loops in files of their own, with .1 s wrapped round each end.\n'+''.join(f'AUDIO.{k} = {json.dumps(v)};\n'for k,v in(('sfx',A),('sfx2',B),('beds',C))))
if __name__=='__main__':
    for d in(core,more):
        for n,(a,l) in d.items():print(f'{n:9s}{len(a)/SR:5.2f}s pk {20*np.log10(np.abs(a).max()):5.1f} loud {20*np.log10(loud(a)):5.1f}'+(f' seam {abs(a[0]-a[-1]):.3f}'if l else ''))
