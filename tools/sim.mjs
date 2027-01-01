import fs from 'fs';
const m=new WebAssembly.Module(fs.readFileSync(process.env.SIM||new URL('../web/sim.wasm',import.meta.url)));
export function open(cap=40000){const e=new WebAssembly.Instance(m,{}).exports;e.__wasm_call_ctors?.();const h=e.fl_open(cap);
const vp=e.blood_alloc(68,16)>>>0,op=e.blood_alloc(400000*4,16)>>>0;
if(+process.env.MAP||+process.env.RULES)e.fl_place(h,+(process.env.MAP||0),+(process.env.RULES||0));
const g={e,h,pack(w,len=400000){new Float32Array(e.memory.buffer,vp,17).fill(0);for(let i=0;i<4;i++)new Float32Array(e.memory.buffer,vp,17)[i*4+3]=1;const n=e.fl_pack(h,w,vp,17,op,len);return [n,new Float32Array(e.memory.buffer,op,w==7?160:n*8+80).slice()]},
cmd:(o,k=0,x=0,z=0,dx=0,dz=0)=>e.fl_cmd(h,o,k,x,z,dx,dz)};return g}
