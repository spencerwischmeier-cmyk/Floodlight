// How long the ready-made fortress stands with one perk: node tools/siegeperk.mjs perks seeds
import {open} from './sim.mjs';
const give=(process.argv[2]||'').split(',').filter(Boolean).map(Number),out=[];
for(const seed of (process.argv[3]||'5,6').split(',').map(Number)){const g=open(26000);g.e.fl_new(g.h,1,seed);
if(give.length){const u=()=>new Uint32Array(g.e.memory.buffer);let m=u(),hit=0;for(let i=1024;i<m.length-40&&!hit;i++){if(m[i]!==1||m[i+1]!==1||m[i+2]!==1||m[i+3]!==1||m[i+4])continue;let z=1;for(let j=4;j<32;j++)if(m[i+j])z=0;if(!z)continue;m[i+31]=1;const ok=g.pack(7)[1][121]===1;m[i+31]=0;if(ok){for(const p of give)m[i+p]++;hit=1;for(let u=i-64;u<i;u++)if(!m[u+4]&&!m[u+5]&&m[u]===1&&m[u+1]===1&&m[u+2]===1&&m[u+3]===1){for(const p of give)if(p<6)m[u+p]++;if(give[0]<6&&g.pack(7)[1][33+give[0]]!==(give[0]<4?2:1))throw 2}}}if(!hit)throw 1}
let S,pk=0;for(let q=0;q<1600;q++){g.e.fl_step(g.h,15);S=g.pack(7)[1];pk=Math.max(pk,S[11]);if(S[15])break}out.push(`${S[17]|0}s ${S[14]/1000|0}k`)}
console.log(give.join(),'|',out.join(' | '));
