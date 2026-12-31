from baselib import *
import subprocess
# Music: cuts whole bars out of each take, joins the end to the start without a seam, matches loudness.
# Each file is: PRE seconds of lead-in, the loop, then .4 s of its start again, so a player may loop [PRE, PRE+L] even if the decoder shifts it a little.
PRE=.1;KW=butter(2,60,'high',fs=SR,output='sos');SH=butter(1,1500,'high',fs=SR,output='sos')
def loud(y):
    # Rough loudness as the ear weighs it: little weight under 60 Hz, 4 dB more on top. Mean of the louder .4 s blocks.
    z=sosfilt(KW,y,0);z=z+.58*sosfilt(SH,z,0);n=int(.4*SR);p=np.array([(b**2).mean()*2 for b in np.array_split(z,max(1,len(z)//n))]);p=p[p>p.mean()*.1];return 10*np.log10(p.mean())-.7
def limit(y,c=.94):
    # Smooth peak limiter: 3 ms look-ahead, 80 ms release.
    from scipy.ndimage import maximum_filter1d,uniform_filter1d
    g=np.minimum(1,c/np.maximum(maximum_filter1d(np.abs(y).max(1),int(.012*SR)),1e-9));return np.clip(y*uniform_filter1d(g,int(.006*SR))[:,None],-c,c)
def take(n,semi=0):
    p=f'raw/m2_{n}.mp3'
    if semi:p2='/tmp/shift_%s.wav'%n;subprocess.run(['ffmpeg','-v','error','-y','-i',p,'-af',f'rubberband=pitch={2**(semi/12)}:transients=crisp','-c:a','pcm_f32le',p2],check=True);p=p2
    return load(p).astype(float)
def spec(x):
    P=np.abs(np.fft.rfft(x.mean(1)*np.hanning(len(x))))**2;f=np.fft.rfftfreq(len(x),1/SR);e=np.geomspace(40,12000,25);v=np.array([10*np.log10(P[(f>=a)&(f<b)].sum()+1e-6) for a,b in zip(e,e[1:])]);return np.maximum(v,v.max()-45)
def best(a,bpm,bars,lo=0,xf=.1):
    # Tries every start bar for which the loop fits; the best is where the music after the loop's end is most like the music at its start, and what leads up to them too.
    B=240/bpm;r=[]
    for k in range(lo,int((len(a)/SR-.5)/B)-bars+1):
        S=int(round(k*B*SR));E=int(round((k+bars)*B*SR));w=int(B/2*SR)
        if S<int(xf*SR)or E+w>len(a):continue
        d=np.abs(spec(a[S:S+w])-spec(a[E:E+w])).mean()+np.abs(spec(a[S:S+w//4])-spec(a[E:E+w//4])).mean()+np.abs(spec(a[max(0,S-w):S])-spec(a[E-w:E])).mean() if S>=w else 99
        r.append((d,k))
    return sorted(r)[:4]
def loop(n,bpm,bars,br,start=None,semi=0,xf=.1,lufs=-17):
    a=take(n,semi);B=240/bpm;c=best(a,bpm,bars);k=c[0][1] if start is None else start
    S=int(round(k*B*SR));L=int(round(bars*B*SR));E=S+L;X=int(xf*SR);t=np.linspace(0,np.pi/2,X)[:,None]
    y=a[S:E].copy();y[L-X:]=a[E-X:E]*np.cos(t)+a[S-X:S]*np.sin(t);p=int(PRE*SR);y=np.concatenate([y[-p:],y,y[:int(.4*SR)]]);y=limit(y*db(lufs-loud(y)))
    enc(y,f'{OUT}/{n}.mp3',br,2)
    # check on the encoded file: the step over the seam against the steps over all the other bar lines
    q=load(f'{OUT}/{n}.mp3');o=int(np.argmax(np.correlate(q[:p+SR//2].mean(1),y[:SR//2].mean(1),'valid')));z=q[o+p:o+p+L];z2=np.concatenate([z[-SR:],z[:SR]]);h=int(.05*SR);v=lambda x:10*np.log10((x**2).mean()+1e-9)
    bl=[int(round(i*B*SR)) for i in range(1,bars)];step=[abs(v(z[i-h:i])-v(z[i:i+h])) for i in bl];sp=[np.abs(spec(z[i-h:i])-spec(z[i:i+h])).mean() for i in bl];jump=np.abs(np.diff(z.mean(1)));j=np.abs(np.diff(z2[SR-3:SR+3].mean(1))).max()
    print(f'{n:7s} bar {k} of {[(round(float(x),1),b) for x,b in c]} {L/SR:.3f}s loud {loud(z):.1f} rms {v(z):.1f} peak {np.abs(z).max():.2f} seam level {abs(v(z2[SR-h:SR])-v(z2[SR:SR+h])):.1f} dB (other bar lines {np.mean(step):.1f}, most {max(step):.1f}) spectrum {np.abs(spec(z2[SR-h:SR])-spec(z2[SR:SR+h])).mean():.1f} ({np.mean(sp):.1f}, most {max(sp):.1f}) step {j:.3f} (99.9% {np.percentile(jump,99.9):.3f})',os.path.getsize(f'{OUT}/{n}.mp3'))
    return [PRE,round(PRE+L/SR,6),round(B,6)]
def sting(n,length,br='80k',lufs=-15,out=.8,start=0,into=.002):
    a=take(n);a=a[int(start*SR):];m=np.abs(a).max(1);on=max(0,int(np.argmax(m>m.max()*.05))-int(.005*SR));y=fade(a[on:on+int(length*SR)],into,out);y=limit(y*db(lufs-loud(y)));enc(y,f'{OUT}/{n}.mp3',br,2)
    print(f'{n:7s} onset {on/SR:.2f} cut, {len(y)/SR:.2f}s loud {loud(y):.1f} peak {np.abs(y).max():.2f}',os.path.getsize(f'{OUT}/{n}.mp3'));return [0,round(len(y)/SR,3)]
if __name__=='__main__':
    # Loops start on a four-bar phrase; the search prints how good that start is against the best one.
    T={}
    T['title']=loop('title',80,16,'80k',4)
    T['day']=loop('day',80,24,'80k')
    T['stalk']=loop('stalk',120,24,'80k',4)
    T['battle']=loop('battle',120,24,'96k',4)
    T['siege']=loop('siege',140,36,'96k',8)
    T['last']=loop('last',120,24,'96k',4)
    T['dusk']=sting('dusk',4.5);T['dawn']=sting('dawn',6,out=1.5,start=1.95,into=.25);T['victory']=sting('victory',13);T['defeat']=sting('defeat',8.5,out=1.5)
    table('music',T,'Loops: start, end and bar length in seconds. Stingers: 0 and length.')
