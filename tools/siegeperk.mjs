// How long the ready-made fortress stands with one perk: node tools/siegeperk.mjs perks seeds
import {open} from './sim.mjs';
const give=(process.argv[2]||'').split(',').filter(Boolean).map(Number),out=[];
for(const seed of (process.argv[3]||'5,6').split(',').map(Number)){const g=open(26000);g.e.fl_setup(g.h,1,0,0xffff);g.e.fl_new(g.h,1,seed);
if(give.length){const u=()=>new Uint32Array(g.e.memory.buffer);let m=u(),hit=0;for(let i=1024;i<m.length-40&&!hit;i++){if(m[i]!==1||m[i+1]!==1||m[i+2]!==1||m[i+3]!==1||m[i+4])continue;let z=1;for(let j=4;j<32;j++)if(m[i+j])z=0;if(!z)continue;m[i+31]=1;const ok=g.pack(7)[1][121]===1;m[i+31]=0;if(ok){for(const p of give)m[i+p]++;hit=1;for(let u=i-64;u<i;u++)if(!m[u+4]&&!m[u+5]&&m[u]===1&&m[u+1]===1&&m[u+2]===1&&m[u+3]===1){for(const p of give)if(p<6)m[u+p]++;if(give[0]<6&&g.pack(7)[1][33+give[0]]!==(give[0]<4?2:1))throw 2}}}if(!hit)throw 1}
// FULL=1: spends the purse on wire, mines, the two late guns and gun levels first.
if(process.env.FULL){const s=g.pack(7)[1],a=[...s.slice(52,52+s[51])],at=(k,r,o,b)=>g.cmd(0,k,128+Math.cos(b)*r-Math.sin(b)*o,128+Math.sin(b)*r+Math.cos(b)*o);for(const b of a){for(let o=-14;o<=14;o+=2){at(17,65,o,b);if(o%4===0)at(16,69,o,b)}at(18,50,3,b)||at(18,48,6,b)}at(19,40,0,a[0])||at(19,36,0,a[1]);const [n,d]=g.pack(5);for(let lv=0;lv<2;lv++)for(let i=0;i<n;i++)if([10,12,14].includes(d[i*8+2]))g.cmd(7,0,d[i*8],d[i*8+1])}
let S,pk=0;for(let q=0;q<1600;q++){g.e.fl_step(g.h,15);S=g.pack(7)[1];pk=Math.max(pk,S[11]);if(S[15])break}out.push(`${S[17]|0}s ${S[14]/1000|0}k`)}
console.log(give.join(),'|',out.join(' | '));
