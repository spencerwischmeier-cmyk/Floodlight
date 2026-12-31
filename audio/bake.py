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
# ---- effects
W=sys.argv[1]
trim={'jet':(.0,4.3),'sell':(.18,1.0),'growl1':(.05,1.75),'growl2':(.05,1.95),'siren':(.15,6.6),'mortar':(0,.8),'gun1':(0,.6),'gun2':(0,.7),'place':(.03,.6),'gas':(0,.9),'zap':(0,.9),'cannon':(0,1.4),'boom3':(0,1.2)}
target={'gun1':-1,'gun2':-1,'horde':-3,'flame':-3,'wind':-6,'bang':-4,'siren':-5,'place':-3,'sell':-6,'up':-5}
loops={'horde','flame','wind','bang'};sfx={}
for n in ['gun1','gun2','mortar','boom1','boom2','boom3','huge','flame','zap','cannon','gas','growl1','growl2','growl3','bang','fall','place','sell','siren','jet','whistle','up','horde','wind']:
    a=load(f'raw/{W if n=="whistle" else n}.mp3').mean(1).astype(float)
    if n in trim:a=a[int(trim[n][0]*SR):int(trim[n][1]*SR)]
    a*=db(target.get(n,-1.5))/np.abs(a).max()
    if n not in loops:a=fade(a,.001,.08)
    sfx[n]=(a,n in loops)
tab={'sfx':sprite(sfx,f'{OUT}/sfx.mp3','96k')}
# ---- radio voice
words=json.load(open('words.json'));lines={}
def cut(src,names,starts):
    a=load(f'raw/{src}.mp3').mean(1).astype(float);w=[x for x in words[src] if '...' not in x['text'] and not x['text'].startswith('[') and not x['text'].endswith(']')]
    e=np.sqrt(np.convolve(a**2,np.ones(441)/441,'same'));idx=[];k=0
    for s in starts:
        while w[k]['text'].strip()!=s:k+=1
        idx.append(k);k+=1
    b=[]
    for i,k in enumerate(idx):
        lo=w[k-1]['end']-.12 if k else 0;hi=w[k]['start']+.05
        if i==0:b.append(0.0);continue
        s=e[int(lo*SR):int(hi*SR)];b.append(lo+int(np.argmin(s))/SR)
    b.append(len(a)/SR)
    for i,n in enumerate(names):
        x=a[int(b[i]*SR):int(b[i+1]*SR)];m=np.where(np.abs(x)>.012)[0];x=x[max(0,m[0]-400):m[-1]+2600];lines[n]=x
cut('v_dirs',[f'c{i}' for i in range(8)],['Contact,']*8)
cut('v_urgent',['lights','thousands','breach','mortar','cluster','jets','hellfire','hq','power','siege'],['Lights',"That's",'Breach!','Mortars,','Cluster','Jets','Hellfire','Command',"We're","They're"])
cut('v_calm',['intro','sunsup','morning','bigone','won','lost'],['This',"Sun's",'Good',"Tonight's",'Ten','Floodlight'])
vox={}
for n,x in lines.items():
    x=fade(x,.004,.03);x=bp(x,330,3500);x/=np.sqrt((x**2).mean())+1e-9;x=np.tanh(x*.42)*.62
    lead,tail=int(.07*SR),int(.13*SR);y=np.concatenate([np.zeros(lead),x,np.zeros(tail)]);h=bp(rng.normal(size=len(y)),700,4200)
    y+=h*.012;c=int(.05*SR);y[:c]+=h[:c]*.16*np.linspace(1,.3,c);s=int(.09*SR);y[-s:]+=h[-s:]*.22*np.linspace(.6,1,s)**2;vox[n]=(fade(y,.002,.012)*.95,False)
tab['voice']=sprite(vox,f'{OUT}/voice.mp3','64k')
# ---- music loops
def loop(n,s,L,xf):
    a=load(f'raw/{n}.mp3').astype(float);S,E,X=int(s*SR),int((s+L)*SR),int(xf*SR);y=a[:E].copy();t=np.linspace(0,np.pi/2,X)[:,None]
    y[E-X:E]=a[E-X:E]*np.cos(t)+a[S-X:S]*np.sin(t);y=np.concatenate([y,a[S:S+int(.4*SR)]]);r=np.sqrt((y**2).mean());y*=db(-17)/r;pk=np.abs(y).max();y=np.tanh(y*.9)/.9 if pk>.98 else y
    enc(np.clip(y,-.98,.98),f'{OUT}/{n[2:]}.mp3','112k',2);return [round(S/SR,7),round(E/SR,7)]
tab['music']={'night':loop('m_night',2.0,56.0,.05),'siege':loop('m_siege',60/140*2,32*4*60/140,.05),'day':loop('m_day',4.2,37.0,3.8)}
open('../web/audio.js','w').write('// Where each sound sits in its sprite file (seconds from the marker click, length, 1 = loop) and the music loop points.\n// Written by audio/bake.py.\nconst AUDIO = '+json.dumps(tab)+';\n')
for n,(a,_) in vox.items():print(n,round(len(a)/SR,2),end='  ')
print();os.system(f'ls -la {OUT}')
