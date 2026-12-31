# Measures every baked line and writes check.mp3 (all lines, a second apart) for a transcription.
import json,re,subprocess,numpy as np,sys
from scipy.signal import butter,sosfilt
H=butter(2,450,'high',fs=24000,output='sos')
t=json.loads(re.search(r'AUDIO.voice = (.*);',open('../web/audio-voice.js').read())[1]);B=[open(f'../web/audio/{n}.mp3','rb').read() for n in('voice','voice2','voice3')];o=[];L={}
for n,(f,a,l,s) in t.items():
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','mp3','-i','-','-f','f32le','-ar','24000','-ac','1','-'],input=B[f][a:a+l],capture_output=True,check=True).stdout,np.float32);e=np.sqrt(np.convolve(x*x,np.ones(480)/480,'same')+1e-12);v=e[e>e.max()*.2]
    L[n]=(len(x)/24000-s,(lambda q:20*np.log10(np.sqrt((q[q>q.max()*.2]**2).mean())))(np.sqrt(np.convolve(sosfilt(H,x)**2,np.ones(480)/480,'same')+1e-12)),np.abs(x).max(),np.argmax(e>.03)/24000,(len(e)-np.argmax(e[::-1]>.03))/24000,s);o+=[x,np.zeros(24000)]
r=[v[1] for v in L.values()];print('loudness above 450 Hz',min(r),max(r),'peak',max(v[2] for v in L.values()),'extra s',max(abs(v[0]) for v in L.values()),'voice starts',min(v[3] for v in L.values()),max(v[3] for v in L.values()))
if len(sys.argv)>1:subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','24000','-ac','1','-i','-','-b:a','64k',sys.argv[1]],input=np.concatenate(o).astype(np.float32).tobytes(),check=True)
