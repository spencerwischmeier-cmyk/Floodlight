from baselib import *
# ---- effects
W='whistle3'
trim={'jet':(.0,4.3),'sell':(.18,1.0),'growl1':(.05,1.75),'growl2':(.05,1.95),'siren':(.15,6.6),'mortar':(0,.8),'gun1':(0,.6),'gun2':(0,.7),'place':(.03,.6),'gas':(0,.9),'zap':(0,.9),'cannon':(0,1.4),'boom3':(0,1.2)}
target={'gun1':-1,'gun2':-1,'horde':-3,'flame':-3,'wind':-6,'bang':-4,'siren':-5,'place':-3,'sell':-6,'up':-5}
loops={'horde','flame','wind','bang'};sfx={}
for n in ['gun1','gun2','mortar','boom1','boom2','boom3','huge','flame','zap','cannon','gas','growl1','growl2','growl3','bang','fall','place','sell','siren','jet','whistle','up','horde','wind']:
    a=load(f'raw/{W if n=="whistle" else n}.mp3').mean(1).astype(float)
    if n in trim:a=a[int(trim[n][0]*SR):int(trim[n][1]*SR)]
    a*=db(target.get(n,-1.5))/np.abs(a).max()
    if n not in loops:a=fade(a,.001,.08)
    sfx[n]=(a,n in loops)
table('sfx',sprite(sfx,f'{OUT}/sfx.mp3','96k'),'Seconds from the marker click, length, 1 = loop.')
