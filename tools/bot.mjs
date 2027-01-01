// A plain-minded player: economy, homes, then guns on the threatened side, steel over containers, strikes on crowds.
// NEW=1 spends about four tenths of its gun money on the second batch of unlocks that OPEN allows (kinds 20 to 26) and calls the gunship; NEW=21,22 only on those (NEW=13 or 15 is the same with an old gun, to compare).
// The log marks a night's condition (B blackout, F fog, M blood moon, C cloudburst, H hard frost, A ash wind) and its supply crate (+ won, - lost).
// Options by name: MAP=0 crossroads, 1 river, 2 dead city (and RULES=challenge bits), read in sim.mjs; DIFF=0-3 POST=0-3 OPEN=unlock bits TILL=last night to play GOOD=1 spends like a decent player (outer guns, gun levels, all strikes).
import {open} from './sim.mjs';
// PICK=old|new|none chooses which kind of perk it takes, GIVE=6,11 starts it with perks, OPEN=65280 unlocks the earned ones, TRAPS=1 lays wire and mines.
const PICK=process.env.PICK||'',GIVE=(process.env.GIVE||'').split(',').filter(Boolean).map(Number),OPEN=+(process.env.OPEN||0),TRAPS=!!process.env.TRAPS;
const E=process.env,DIFF=+(E.DIFF??1),POST=+(E.POST||0),TILL=+(E.TILL||10),GOOD=+(E.GOOD||0),cost=(S,k)=>k>5?S[129]:k<4?S[29+k]:S[69+k],wait=(S,k)=>k>5?S[128]:k<4?S[21+k]:S[65+k];
const NEW=E.NEW?(E.NEW==='1'?[20,21,22,23,24,25,26]:E.NEW.split(',').map(Number)).filter(k=>k<20||OPEN>>(k+1)&1):[],BAND={10:[19,24],12:[22,25],13:[10,20],14:[19,24],15:[19,24],20:[10,20],21:[19,24],22:[20,24],23:[18,24],24:[14,20],25:[10,19],26:[19,24]};
const SLOW=+(process.argv[4]||2),NOSTR=process.argv[5]==="x";const seeds=(process.argv[2]||'1,2,3').split(',').map(Number),skill=+(process.argv[3]||1);
for(const seed of seeds){const g=open(26000),got=[];g.e.fl_setup(g.h,DIFF,POST,OPEN);g.e.fl_new(g.h,0,seed);if(GIVE.length){const [n,d]=g.pack(10);for(const p of GIVE)d[24+p]++;const b=g.e.blood_alloc(n*4,16)>>>0;new Float32Array(g.e.memory.buffer,b,n).set(d.subarray(0,n));g.e.fl_load(g.h,b,n)}let rng=seed*7919;const rnd=()=>(rng=(rng*16807)%2147483647)/2147483647;let pk=0,log=[],prevDay=1,minHq=1,rep={},nightT=0,worst=0,om=0,dr='';
const cnt=k=>{const [n,d]=g.pack(5);let c=0;for(let i=0;i<n;i++)if(d[i*8+2]===k)c++;return c};
const spot=(k,r0,r1,a=null,w=.5)=>{for(let i=0;i<14;i++){const an=a===null?rnd()*6.283:a+(rnd()-.5)*2*w,r=r0+rnd()*(r1-r0);const c=g.cmd(0,k,128+Math.cos(an)*r,128+Math.sin(an)*r);if(c===0)return 0;if(c!==2&&c!==4)return c}return 9};
for(let step=0;step<2400*(TILL>10?12:2);step++){const t0=performance.now();g.e.fl_step(g.h,15);worst=Math.max(worst,(performance.now()-t0)/15);const S=g.pack(7)[1];if(S[15]===1)break;minHq=Math.min(minHq,S[20]);pk=Math.max(pk,S[11]);
if(S[8]!==prevDay){log.push(`n${prevDay}${' BFMCHA'[om]?.trim()||''}${dr}:${nightT.toFixed(0)}s hq${minHq.toFixed(2)} pk${pk} b${g.pack(5)[0]} $${S[0]|0}`);prevDay=S[8];minHq=1;pk=0;dr=''}nightT=S[10];om=S[137];{const [n,e]=g.pack(8);for(let i=0;i<n;i++)if(e[i*4]===55)dr='+';else if(e[i*4]===56)dr='-'}if(S[15]===2){if(TILL<=10)break;g.cmd(6)}if(S[8]>TILL)break;
const sides=[...S.slice(52,52+S[51])];
if(step%SLOW===0&&skill>0){let c;const crewFree=S[2]-S[3],pw=S[4]-S[5];
 if(crewFree<4)spot(S[1]>30&&S[0]>130?2:1,9,22);
 else if(cnt(3)<Math.min(3+S[8]*2,14)&&S[0]>70&&rnd()<.7)spot(3,9,24);
 else if(cnt(4)<Math.min(1+S[8],7)&&S[0]>90&&rnd()<.6)spot(4,9,24);
 else if(pw<6&&S[0]>80)spot(S[1]>60&&S[0]>260?7:6,9,22);
 else {const a=sides[(rnd()*sides.length)|0];const r=rnd();
  const k=S[8]<3?(r<.85?10:11):r<.35?10:r<.5&&S[1]>25?13:r<.63&&S[1]>15?12:r<.8&&S[1]>45?14:S[1]>70?15:r<.9?11:10;
  if(NEW.length&&S[8]>2&&S[1]>40&&rnd()<.4){const q=NEW[(rnd()*NEW.length)|0];if(!(q===24||q===26)||cnt(q)<1+S[8]/2.5)spot(q,...BAND[q],a,.5)}else if(k===12)spot(12,22,25,a,.5);else spot(k,k===13?10:19,k===13?20:24,a,.55);
  if(S[1]>40+S[8]*5){for(let q=0;q<4;q++){const an=a+(rnd()-.5);const rr=28/Math.max(Math.abs(Math.cos(an)),Math.abs(Math.sin(an)),(Math.abs(Math.cos(an))+Math.abs(Math.sin(an)))*.7071);g.cmd(0,9,128+Math.cos(an)*rr,128+Math.sin(an)*rr)}}
  for(let q=0;q<2;q++){const an=a+(rnd()-.5)*1.2;const rr=28/Math.max(Math.abs(Math.cos(an)),Math.abs(Math.sin(an)),(Math.abs(Math.cos(an))+Math.abs(Math.sin(an)))*.7071);g.cmd(0,8,128+Math.cos(an)*rr,128+Math.sin(an)*rr)}
 }
 }
if(S[78]&&PICK!=='none'){const of=[0,1,2],good=of.filter(i=>PICK==='old'?S[75+i]<6:PICK==='new'?S[75+i]>5:1),i=good.length?good[(rnd()*good.length)|0]:(rnd()*3)|0;got.push(S[75+i]);g.cmd(8,i)}
if(TRAPS&&!S[9]&&S[8]>2&&step%SLOW===1&&S[0]>120&&S[85]<16+S[8]*6){const a=sides[(rnd()*sides.length)|0]+(rnd()-.5),r=31+rnd()*9;g.cmd(0,rnd()<.7?17:16,128+Math.cos(a)*r,128+Math.sin(a)*r)}
// Rich: more homes and power, guns farther out on every side to come, better guns, steel under the threatened wall.
if(GOOD&&S[0]>900&&step%2===0)for(let q=0;q<Math.min(6,S[0]/900);q++){const a=sides[(rnd()*sides.length)|0]+(rnd()-.5)*1.3,r=rnd();
 if(S[2]-S[3]<8)spot(S[1]>60?2:1,9,40);else if(S[4]-S[5]<8)spot(S[1]>80?7:6,9,40);
 else if(r<.45){const [n,d]=g.pack(5);let i=(rnd()*n)|0;for(let j=0;j<30;j++,i=(i+1)%n){const o=i*8;if(d[o+2]>=10&&g.cmd(7,0,d[o],d[o+1])===0)break}}
 else if(r<.6)spot(5,16,24);else if(NEW.length&&S[1]>90&&rnd()<.4){const q=NEW[(rnd()*NEW.length)|0];if(!(q===24||q===26)||cnt(q)<1+S[8]/2.5)spot(q,BAND[q][0],q===22||q===26?36:34,a,.6)}else spot(r<.7?13:r<.8?14:r<.88&&S[1]>90?15:r<.93?12:10,r<.7?14:22,r<.7?30:40,a,.6);
 if(S[1]>30)for(let w=0;w<8;w++){const an=a+(rnd()-.5)*1.2,rr=(28+2*(w%2))/Math.max(Math.abs(Math.cos(an)),Math.abs(Math.sin(an)),(Math.abs(Math.cos(an))+Math.abs(Math.sin(an)))*.7071);g.cmd(0,9,128+Math.cos(an)*rr,128+Math.sin(an)*rr)}}
if(S[9]&&skill>0&&S[11]>80){const m=g.pack(13)[1];let b=0,bi=0;for(let i=0;i<4096;i++)if(m[i]>b){b=m[i];bi=i}const x=(bi%64)*4+2,z=(bi/64|0)*4+2;if(b>5&&S[0]>150&&step%(SLOW*4)===0&&!NOSTR)for(const k of GOOD?[...(NEW.length?[6]:[]),2,1,4,3,5,0]:[0,1,2,3])if(wait(S,k)<=0&&(k<4||OPEN>>(k>5?28:k-2)&1)&&S[0]>cost(S,k)*1.6&&(k<2||S[11]>400*k)){g.cmd(2,k,x,z,-(z-128),x-128);break}}
}
const S=g.pack(7)[1];console.log(`seed ${seed}: ${S[15]===1?'LOST on':S[15]===2?'WON':'at'} night ${S[8]} t=${S[17]|0}s kills=${S[14]} worst ${worst.toFixed(1)} ms | perks ${got} | ${log.join(' | ')}`)}
