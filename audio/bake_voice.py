from baselib import *
from lines import LINES,LATER,THIRD
import re
# ---- radio voices: cut the recordings into lines, level them, give each speaker a radio, and pack every line as its own
# small mp3 inside one file. The page decodes only the line it is about to play, so the cast costs almost no memory.
words=json.load(open('words.json'));norm=lambda s:re.sub(r"[^a-z']",'',s.lower().replace('’',"'"))
R=24000;KB='40k' # speech below 4 kHz needs no more
def lp(a,f,n=2):return sosfilt(butter(n,f,'low',fs=SR,output='sos'),a)
def hp(a,f,n=2):return sosfilt(butter(n,f,'high',fs=SR,output='sos'),a)
def env(a,s):n=int(s*SR);return np.sqrt(np.convolve(a*a,np.ones(n)/n,'same')+1e-12)
def cut(batch):
    a=load(f'raw/v2_{batch}.mp3').mean(1).astype(float);a=hp(a,70);e=env(a,.02);out={}
    w=[x for x in words['v2_'+batch] if x['text'].strip() and x.get('type')!='spacing'];q=[];inside=False
    for x in w: # leave out the [tags]
        t=x['text'].strip()
        if t.startswith('['):inside=True
        if not inside:q.append(x)
        if t.endswith(']'):inside=False
    span=[];k=0
    for n,s in LINES[batch][1].items():
        t=[norm(v) for v in s.split()];got=[norm(x['text']) for x in q[k:k+len(t)]]
        if got!=t:print('WORDS DIFFER',batch,n,t,got)
        span.append((n,q[k]['start'],q[k+len(t)-1]['end']));k+=len(t)
    if k!=len(q):print('LEFT OVER',batch,[x['text'] for x in q[k:]])
    floor=np.percentile(e,8);prev=0
    for i,(n,s,t) in enumerate(span):
        # Cut in the middle of the longest quiet stretch between this line's last word and the next one's first.
        if i+1<len(span):
            lo,hi=int((t-.15)*SR),int((span[i+1][1]+.15)*SR);z=e[lo:hi]<max(floor*3,.006);best=(0,lo+(hi-lo)//2);j=0
            while j<len(z):
                if z[j]:
                    m=j
                    while m<len(z) and z[m]:m+=1
                    best=max(best,(m-j,lo+(j+m)//2));j=m
                else:j+=1
            end=best[1]
            if best[0]<.12*SR:print('SHORT GAP',batch,n,round(best[0]/SR,3))
        else:end=len(a)
        x=a[prev:end];m=np.where(env(x,.01)>.012)[0]
        x=x[max(0,m[0]-int(.03*SR)):m[-1]+int(.09*SR)];out[n]=tight(x,floor);prev=end
    return out
def tight(x,floor,most=.24):
    # Shorten pauses inside a line to a radio pace.
    z=env(x,.02)<max(floor*3,.006);y=[];k=0;j=0;m=int(most*SR);f=int(.01*SR)
    while j<len(z):
        if not z[j]:j+=1;continue
        e=j
        while e<len(z) and z[e]:e+=1
        if e-j>m and j>0 and e<len(z):
            a,b=x[k:j+m//2].copy(),x[e-m//2:].copy();a[-f:]*=np.linspace(1,0,f);b[:f]*=np.linspace(0,1,f);y.append(a);x=x.copy();x[e-m//2:]=b;k=e-m//2
        j=e
    return np.concatenate(y+[x[k:]])
def loud(y): # loudness as a phone speaker gives it: only what is above 450 Hz counts
    r=env(hp(y,450),.02);v=r[r>r.max()*.2];return np.sqrt((v**2).mean())
def level(x):
    # Slow gain rider, so quiet and shouted lines sit together, then one loudness for all.
    e=env(x,.12);g=(np.maximum(e,.02)/.1)**-.45;x=x*g;return x*.16/loud(x)
def radio(x,who):
    x=fade(x,.006,.05);x=hp(x,330,4) if who=='command' else x;x=level(x);x=lp(hp(x,250),3800);x+=.35*bp(x,1100,2600) # gentle slopes, a little presence
    d={'command':2.1,'wall':2.6,'strike':2.3}[who];x=np.tanh(x*d)/d;x=lp(x,4200)
    if who=='strike':x=hp(x,320)
    lead,tail=int(.07*SR),int(.11*SR);y=np.concatenate([np.zeros(lead),x,np.zeros(tail)]);N=len(y);t=np.arange(N)/SR;h=lp(hp(rng.normal(size=N),700),3600)
    if who=='command':y+=h*.0035+.002*np.sin(2*np.pi*120*t)
    elif who=='wall':y+=h*.006*(1+.6*lp(rng.normal(size=N),3)*60)                # wind that comes and goes
    else:y+=h*.013+.006*np.sin(2*np.pi*(410+3*np.sin(2*np.pi*.7*t))*t)+.02*lp(hp(rng.normal(size=N),180),420) # cockpit
    c=int(.06*SR);y[:c]+=h[:c]*.07*np.linspace(1,.15,c);s=int(.1*SR);y[-s:]+=h[-s:]*.085*np.hanning(s) # soft squelch
    y*=db(-13.6)/loud(y);p=np.abs(y).max();lim=.8
    if p>lim*.8:y=np.where(np.abs(y)<lim*.7,y,np.sign(y)*(lim*.7+lim*.3*np.tanh((np.abs(y)-lim*.7)/(lim*.3))))
    return fade(y,.004,.02)
def pack(y):
    return subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-ar',str(R),'-c:a','libmp3lame','-b:a',KB,'-reservoir','0','-write_xing','0','-id3v2_version','0','-f','mp3','-'],input=y.astype(np.float32).tobytes(),capture_output=True,check=True).stdout
if __name__=='__main__':
    blob=[b'',b'',b''];tab={};tot=0
    for b,(who,ls) in LINES.items():
        for n,x in cut(b).items():
            y=radio(x,who);m=pack(y);i=2 if b in THIRD else int(n.split('_')[0] in LATER);tab[n]=[i,len(blob[i]),len(m),round(len(y)/SR,2)];blob[i]+=m;tot+=len(y)/SR
    for i,n in enumerate(['voice','voice2','voice3']):open(f'{OUT}/{n}.mp3','wb').write(blob[i])
    table('voice',tab,'File (0 core, 1 later, 2 bosses and the rest), first byte, bytes, seconds.')
    md=['# Radio lines, as spoken','','Made with eleven_v4. Command: Marina Parrish. Wall: Jacob L. Strike: David, Airline Captain.','','Two transcriptions of the finished files hear `night_c` as "It\'s getting dark. Lamps on, eyes open." and `siege_b` ending in "the wall".','']
    for b,(who,ls) in LINES.items():md+=[f'## {who.title()}: {b}','']+[f'- `{n}` {s} ({tab[n][3]} s)' for n,s in ls.items()]+['']
    open('lines.md','w').write('\n'.join(md));print(len(tab),'lines',round(tot,1),'s',[len(x) for x in blob])
