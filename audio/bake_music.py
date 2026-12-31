from baselib import *
# ---- music loops
def loop(n,s,L,xf):
    a=load(f'raw/{n}.mp3').astype(float);S,E,X=int(s*SR),int((s+L)*SR),int(xf*SR);y=a[:E].copy();t=np.linspace(0,np.pi/2,X)[:,None]
    y[E-X:E]=a[E-X:E]*np.cos(t)+a[S-X:S]*np.sin(t);y=np.concatenate([y,a[S:S+int(.4*SR)]]);r=np.sqrt((y**2).mean());y*=db(-17)/r;pk=np.abs(y).max();y=np.tanh(y*.9)/.9 if pk>.98 else y
    enc(np.clip(y,-.98,.98),f'{OUT}/{n[2:]}.mp3','112k',2);return [round(S/SR,7),round(E/SR,7)]
table('music',{'night':loop('m_night',2.0,56.0,.05),'siege':loop('m_siege',60/140*2,32*4*60/140,.05),'day':loop('m_day',4.2,37.0,3.8)},'Loop start and end in seconds.')
