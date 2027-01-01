// Prints a battlefield (MAP=1 or 2) as text, and checks that every open cell has a way to the post. node tools/mapshow.mjs
import {open} from './sim.mjs';
const g=open(2000);g.e.fl_setup(g.h,1,0,0);g.e.fl_new(g.h,0,5);const s=g.pack(19)[1],[n,p]=g.pack(6),a=[...s.slice(0,16384)].map(v=>'.~-=#'[v]);
for(let i=0;i<n;i++){const c=(p[i*6+1]/2|0)*128+(p[i*6]/2|0);if(p[i*6+5]){if(a[c]!=='.')console.log('PROP IN',a[c],p.slice(i*6,i*6+3));a[c]='otwf'[p[i*6+2]]}}
const seen=new Uint8Array(16384),q=[64*128+64];seen[q[0]]=1;const shut=c=>'~#o'.includes(a[c]);while(q.length){const c=q.pop();for(const d of [1,-1,128,-128]){const m=c+d;if(m<0||m>16383||(Math.abs(d)===1&&(m>>7)!==(c>>7))||seen[m]||shut(m))continue;seen[m]=1;q.push(m)}}
let cut=0,near=0;for(let c=0;c<16384;c++){if(!seen[c]&&!shut(c))cut++;if(s[c]&&Math.hypot((c%128)*2+1-128,(c>>7)*2+1-128)<38)near++}
for(let z=0;z<128;z+=1)console.log(a.slice(z*128,z*128+128).join(''));console.log('cells cut off',cut,'within 38 m',near,'props',n,'kinds',[0,1,2,3,4].map(k=>s.slice(0,16384).filter(v=>v===k).length));
