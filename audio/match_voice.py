# Compares a transcription of voice.mp3 and voice2.mp3 (a saved flow status) with the script, line by line.
import json,sys,re
from lines import LINES
d=json.load(open(sys.argv[1]));t=json.loads(re.search(r'AUDIO.voice = (.*);',open('../web/audio-voice.js').read())[1])
said={n:s for _,l in LINES.values() for n,s in l.items()};n=lambda s:re.sub(r'[^a-z ]','',s.lower().replace('-',''));bad=0
for x in d['transcripts']:
    f=0 if 'Contact' in x['text'] else 1
    for i in sorted([i for i in t if t[i][0]==f],key=lambda i:t[i][1]):
        a=t[i][1]/5000;e=a+t[i][2]/5000;g=' '.join(w['text'] for w in x['words'] if w.get('type','word')=='word' and a<=(w['start']+w['end'])/2<e) # 40 kbit/s
        if n(g)!=n(said[i]):bad+=1;print(i,'|',said[i],'|',g)
print(len(t),'lines,',bad,'differ')
