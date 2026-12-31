# The third effects sprite: bosses, the special dead, traps, the two locked guns and strikes, perks. raw/x_*.mp3 were made for it.
# Uses the cutting and levelling of bake_sfx.py without baking its files again.
exec(open('bake_sfx.py').read().split("core,more={},{}")[0])
S={}
def slow(a,k):p,q=[int(v) for v in __import__('fractions').Fraction(k).limit_denominator(40).as_integer_ratio()];return resample_poly(a,p,q)
def over(a,b,g=1.,at=0.):n=int(at*SR);o=np.zeros(max(len(a),n+len(b)));o[:len(a)]+=a;o[n:n+len(b)]+=b*g;return o
def fin(a,ln,to,out=.4):a=a[:int(ln*SR)];return fade(knee(a*db(to)/loud(a)),.0015,out)
def one(n,*a,**k):S[n]=(cut(*a,**k),False)
def takes(n,pick,ln,to,**k):
    for i,t in enumerate(pick,1):one(f'{n}{i}',f'x_{n}{t}',ln,to,**k)
takes('spit',(1,4),.75,-15);takes('acid',(1,3),1.5,-14,out=.6);takes('scream',(1,2),2.6,-12,out=.6);takes('climb',(1,2),.7,-15);takes('ping',(1,4,3),.32,-17,out=.15)
takes('roarA',(2,3),2.6,-9,out=.5);takes('slam',(4,1),1.7,-8,out=.6);takes('throw',(1,4),1.7,-12,out=.4);takes('bossdie',(1,2),4.6,-8,out=.5);takes('rocket',(2,3),1.9,-11,out=.5)
takes('wire',(3,4),.55,-18,out=.15);takes('raise',(2,3),1.,-14);takes('perk',(1,4),.8,-14);one('unlock1','x_unlock1',2.2,-15,out=.8);takes('flare',(1,),2.4,-15,out=.8);takes('charge',(1,2),2.1,-11,out=.4)
# A phone cannot play the bottom octave these live in, so each gets a layer it can.
for i,(t,q) in enumerate(((1,1),(3,4),(2,2)),1):S[f'step{i}']=(fin(over(cut(f'x_step{t}',1.,-10),lp(hp(cut(f'x_slam{q}',.6,-14),140),1500),.9),.95,-10,.35),False)
for i,t in enumerate((4,1),1):S[f'roarB{i}']=(fin(over(cut(f'x_roarB{t}',4.,-12),lp(slow(cut(f'x_roarA{(3,1)[i-1]}',2.6,-11),1.5),2400),1.),4.,-8,1.),False)
for i,t in enumerate((2,4),1):S[f'napalm{i}']=(fin(over(cut(f'x_napalm{t}',2.6,-13,out=1.),over(slow(cut('n_ignite2',1.1,-9),1.6),raw('n_fire1').mean(1)[:int(2.8*SR)]*db(-11)/loud(raw('n_fire1').mean(1)[:int(2.8*SR)])*np.r_[np.linspace(0,1,SR//2),np.linspace(1,.3,int(2.8*SR)-SR//2)]),1.),2.9,-9,1.),False)
S['cryo']=(loop('x_cryo3',-20,.5,3.8,low=200),True)
if __name__=='__main__':
    T=sprite(S,f'{OUT}/sfx3.mp3','64k');p='../web/audio-sfx.js';s=''.join(l for l in open(p).read().splitlines(True) if not l.startswith('AUDIO.sfx3'));open(p,'w').write(s+f'AUDIO.sfx3 = {json.dumps(T)};\n')
    for n,(a,l) in S.items():
        m=np.abs(np.fft.rfft(a))**2;f=np.fft.rfftfreq(len(a),1/SR);on=np.argmax(np.abs(a)>np.abs(a).max()*.12)/SR
        print(f'{n:9s}{len(a)/SR:5.2f}s pk {20*np.log10(np.abs(a).max()):5.1f} loud {20*np.log10(loud(a)):5.1f} above 300 Hz {20*np.log10(loud(hp(a,300))):5.1f} onset {on*1000:3.0f} ms centroid {(m*f).sum()/m.sum():5.0f}'+(f' seam {abs(a[0]-a[-1]):.3f}'if l else ''))
