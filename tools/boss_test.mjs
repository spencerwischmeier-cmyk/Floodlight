// Boss nights, played by scripts: node tools/boss_test.mjs [seeds] [plan] [last night]. plan 0: a plain player who never thinks of the boss (guns, walls, no strikes);
// 1: a sensible one, who puts cannons and mortars on its side and saves strikes for it; 2: like 1 without strikes; 3: an average one, with some mortars and cannons but no thought for the boss and no strikes.
import {open} from './sim.mjs';
const seeds=(process.argv[2]||'1,2').split(',').map(Number),plan=+(process.argv[3]??1),upto=+(process.argv[4]||10),diff=+(process.argv[5]??1);
for(const seed of seeds){const g=open(26000);g.e.fl_setup(g.h,diff,0,0);g.e.fl_new(g.h,0,seed);let rng=seed*7919;const rnd=()=>(rng=(rng*16807)%2147483647)/2147483647;let b=null,step=0,S,prev=1;
const list=()=>{const [n,d]=g.pack(5);const o=[];for(let i=0;i<n;i++)o.push([d[i*8+2],d[i*8],d[i*8+1],d[i*8+4]]);return o},cnt=(l,k)=>l.filter(q=>q[0]===k).length;
const spot=(k,r0,r1,a=null,w=.5)=>{for(let i=0;i<14;i++){const an=a===null?rnd()*6.283:a+(rnd()-.5)*2*w,r=r0+rnd()*(r1-r0),c=g.cmd(0,k,128+Math.cos(an)*r,128+Math.sin(an)*r);if(c===0)return 0;if(c!==2&&c!==4)return c}return 9};
const octo=an=>28/Math.max(Math.abs(Math.cos(an)),Math.abs(Math.sin(an)),(Math.abs(Math.cos(an))+Math.abs(Math.sin(an)))*.7071);
const end=t=>{const l=list();const w=l.filter(q=>q[0]===8||q[0]===9).length,gn=l.filter(q=>q[0]===10||q[0]>11&&q[0]<16).length;console.log(`seed ${seed} plan ${plan} night ${b.day} ${b.k===9?'BUTCHER':'COLOSSUS'} ${t} after ${b.t|0}s, closest ${b.min.toFixed(0)} m, health left ${(b.hp*100).toFixed(0)}%, HQ ${(S[20]*100).toFixed(0)}% | walls ${b.w}>${w} guns ${b.g}>${gn} cannons ${b.c} mortars ${b.m} teslas ${b.te} blows ${b.ev.filter(e=>e==='26.1'||e==='27.2').length} sup ${S[0]|0} scrap ${S[1]|0} crew ${S[3]}/${S[2]} power ${S[5]}/${S[4]}`);b=null};
for(;step<6000;step++){g.e.fl_step(g.h,15);S=g.pack(7)[1];const [en,ev]=g.pack(8);
 for(let i=0;i<en;i++){const [t,x,z,v]=ev.slice(i*4,i*4+4);if(t===18){const l=list();b={day:S[8],k:v,t:0,min:999,hp:1,w:l.filter(q=>q[0]===8||q[0]===9).length,g:l.filter(q=>q[0]===10||q[0]>11&&q[0]<16).length,c:cnt(l,15),m:cnt(l,13),te:cnt(l,14),ev:[]}}if(b&&t>=26&&t<=28)b.ev.push(t+'.'+v);if(t===19&&b)end('KILLED')}
 if(S[9]&&S[8]===10&&step%20===0)console.log('   ',S[10]|0,'s left',S[11]+S[12],'HQ',S[20].toFixed(2),'guns',list().filter(q=>q[0]===10||q[0]>11&&q[0]<16).length,'boss',S[79]?(S[80]*100|0)+'% at '+Math.hypot(S[81]-128,S[82]-128).toFixed(0):'-');
 if(b){b.t+=.5;b.hp=S[80];b.min=Math.min(b.min,Math.hypot(S[81]-128,S[82]-128))}
 if(S[15]===1){if(b)end('WON THE NIGHT');console.log(`seed ${seed} plan ${plan} lost on night ${S[8]}`);break}if(S[8]>upto||S[15]===2){console.log(`seed ${seed} plan ${plan} through night ${S[8]-1}`);break}
 if(step%2)continue;for(let q=0,Q=S[0]>1500?6:1;q<Q;q++){S=g.pack(7)[1];const sides=[...S.slice(52,52+S[51])],l=list(),pw=S[4]-S[5],due=S[83]&&!S[9]&&plan&&plan<3;
 if(S[78])g.cmd(8,(rnd()*3)|0);
 if(S[2]-S[3]<4)spot(S[1]>30&&S[0]>130?2:1,9,22);else if(cnt(l,3)<Math.min(3+S[8]*2,14)&&S[0]>70&&rnd()<.7)spot(3,9,24);else if(cnt(l,4)<Math.min(1+S[8],7)&&S[0]>90&&rnd()<.6)spot(4,9,24);
 else if(pw<6&&S[0]>80)spot(S[1]>60&&S[0]>260?7:6,9,22);
 else{const a=due?sides[0]:sides[(rnd()*sides.length)|0],r=rnd();let k=S[8]<3?(r<.85?10:11):r<.35?10:r<.5&&S[1]>25?13:r<.63&&S[1]>15?12:r<.8&&S[1]>45?14:plan&&S[1]>70?15:r<.9?11:10;if(!plan&&k===13)k=10;if(due&&r<.7)k=S[1]>70&&S[0]>340?15:S[1]>25&&r<.3?13:k;const late=plan&&S[8]>5;if(late&&S[1]>95)k=r<.6?15:r<.8?13:14;
  if(k===12)spot(12,22,25,a,.5);else{const c=spot(k,k===13?10:late?14:19,k===13?20:24,a,late?.9:.55);if(late&&c===9)spot(k,8,24)}
  for(let q=0;q<(S[1]>40+S[8]*5?4:0);q++){const an=a+(rnd()-.5),rr=octo(an);g.cmd(0,9,128+Math.cos(an)*rr,128+Math.sin(an)*rr)}for(let q=0;q<2;q++){const an=a+(rnd()-.5)*1.2,rr=octo(an);g.cmd(0,8,128+Math.cos(an)*rr,128+Math.sin(an)*rr)}}
 }
 if(S[9]&&plan===1&&S[11]>20){const m=g.pack(13)[1];let t=0,ti=0;for(let i=0;i<4096;i++)if(m[i]>t){t=m[i];ti=i}let x=(ti%64)*4+2,z=(ti/64|0)*4+2;const far=Math.hypot(S[81]-128,S[82]-128),on=S[79]&&far<62;if(on){x=S[81];z=S[82]}
  if(on||(t>5&&step%8===0&&S[0]>150&&!(S[83]||S[79])))for(const k of on?[3,2,1,0]:[0,1,2,3])if(S[21+k]<=0&&S[0]>S[29+k]*(on?1:1.6)&&(on||k<2||S[11]>400*k)){g.cmd(2,k,x,z,-(z-128),x-128);break}}
}}
