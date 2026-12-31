from baselib import *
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
table('voice',sprite(vox,f'{OUT}/voice.mp3','64k'),'Seconds from the marker click, length, 1 = loop.')
