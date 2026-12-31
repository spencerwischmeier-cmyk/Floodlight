import {open} from './sim.mjs';
for(const act of [0,1])for(const seed of [5,6,7]){const g=open(26000);g.e.fl_new(g.h,1,seed);let pk=0,S;for(let q=0;q<2400;q++){g.e.fl_step(g.h,15);S=g.pack(7)[1];pk=Math.max(pk,S[11]);if(S[15])break;
if(act&&q%4===0){const m=g.pack(13)[1];let b=0,bi=0;for(let i=0;i<4096;i++){const x=(i%64)*4+2-128,z=(i/64|0)*4+2-128,d=Math.hypot(x,z);const v=m[i]*(d<80?2:1);if(v>b){b=v;bi=i}}const x=(bi%64)*4+2,z=(bi/64|0)*4+2;for(const k of [3,2,1,0])if(S[21+k]<=0&&S[0]>S[29+k]){g.cmd(2,k,x,z,-(z-128),x-128);break}
if(q%8===0){const a=Math.atan2(z-128,x-128)+(Math.random()-.5)*.6,k=[10,14,12,15][q/8%4|0];g.cmd(0,k,128+Math.cos(a)*(42+Math.random()*12),128+Math.sin(a)*(42+Math.random()*12))}
if(q%60===0)g.cmd(3,(Math.random()*6)|0)}}
console.log(act?'active':'passive',seed,`held ${S[17]|0}s kills ${S[14]} peak ${pk} sup ${S[0]|0}`)}
