# Files saved flow-status results: downloads takes as raw/v2_<batch>.mp3 and keeps their word times in words.json.
import json,sys,os,subprocess
from lines import LINES
W=json.load(open('words.json'));M=json.load(open('manifest_radio.json')) if os.path.exists('manifest_radio.json') else {}
for p in sys.argv[1:]:
    d=json.load(open(p))
    for m in d.get('media') or []:
        k=next(b for b,(w,l) in LINES.items() if list(l.values())[0] in m['prompt']);f=f'raw/v2_{k}.mp3'
        subprocess.run(['curl','-sfL','-o',f,m['url']],check=True);W.update({'v2_'+k:m['words']} if m.get('words') else {});M['v2_'+k]=dict(generation_id=m['generation_id'],voice_id=m['voice']['voice_id'],voice=m['voice']['name'],model=m['model_id'],prompt=m['prompt']);print(k,m['duration_secs'],os.path.getsize(f))
for p in sys.argv[1:]:
    for m in json.load(open(p)).get('transcripts') or []: # word times made separately, when the take itself has none
        k=next(b for b,(w,l) in LINES.items() if list(l.values())[0][:14] in m['text'].replace('’',"'"))
        if len(m['words'])!=m['word_count']:print('words cut short',k)
        W.setdefault('v2_'+k,m['words']);print('words',k,m['word_count'])
json.dump(W,open('words.json','w'));json.dump(M,open('manifest_radio.json','w'),indent=1)
