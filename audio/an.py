import subprocess,numpy as np,glob,os,json
def load(p,sr=44100):
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','2','-ar',str(sr),'-'],capture_output=True).stdout,np.float32).reshape(-1,2);return a
if __name__=='__main__':
  for p in sorted(glob.glob('raw/*.mp3')):
    a=load(p);m=np.abs(a).max(1);pk=m.max();n=len(a)/44100
    e=np.sqrt(np.convolve((a**2).mean(1),np.ones(882)/882,'same'));on=np.argmax(e>e.max()*.12)/44100;pkT=np.argmax(e)/44100
    S=np.abs(np.fft.rfft(a.mean(1)))**2;f=np.fft.rfftfreq(len(a),1/44100);c=(S*f).sum()/S.sum()
    h=[round(float(20*np.log10(np.sqrt((x**2).mean())+1e-6)),0) for x in np.array_split(a.mean(1),8)]
    print(f'{os.path.basename(p):13s} {n:5.2f}s pk {20*np.log10(pk):5.1f}dB onset {on:4.2f} peak@{pkT:5.2f} centroid {c:5.0f}Hz env {h}')
  w=json.load(open('words.json'))
  for k,v in w.items(): print(k,[(x['text'],x['start'],x['end']) for x in v if '...' not in x['text']])
