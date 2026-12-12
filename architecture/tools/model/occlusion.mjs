import {openSync,writeSync,closeSync,existsSync,readFileSync,unlinkSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';

// One baked visibility channel. Direct shadows remain dynamic in Three.js.
export function ambient(model,parts,{radius=2.5,passes=36,strength=.8}){
 const run=process.platform==='win32'?'.work/ao.exe':'.work/ao';
 if(!existsSync(run))throw new Error('Build tools/ao.cpp before the lighting pass or set AO=off for a draft.');
 const solid=parts.filter(s=>!model.styles[s.m].alpha&&!model.styles[s.m].unlit);
 const n=solid.reduce((i,s)=>i+s.p.length/3,0),faces=solid.reduce((i,s)=>i+s.t.length/3,0);
 const file='.work/'+model.id+'.geo';
 const hash=createHash('sha256').update(readFileSync('tools/ao.cpp')).update(JSON.stringify({radius,passes}));
 const fd=openSync(file,'w');
 function add(data){
  const b=Buffer.from(data.buffer,data.byteOffset,data.byteLength);
  hash.update(b);writeSync(fd,b);
 }
 add(new Uint32Array([n,faces]));
 for(const s of solid)add(s.p);
 for(const s of solid)add(s.n);
 let offset=0;
 for(const s of solid){
  const t=Uint32Array.from(s.t);
  for(let j=0;j<t.length;j++)t[j]+=offset;
  add(t);offset+=s.p.length/3
 }
 closeSync(fd);
 const cache='.work/'+model.id+'-'+hash.digest('hex').slice(0,18)+'.ao';
 if(!existsSync(cache)){
  console.log('Tracing ambient visibility',model.id,n,'points',passes,'rays per point');
  execFileSync(resolve(run),[file,cache,String(radius),String(passes)],{stdio:'inherit',windowsHide:true});
 }
 const visibility=readFileSync(cache);
 unlinkSync(file);
 if(visibility.length!==n)throw Error('Invalid occlusion cache');
 offset=0;
 for(const s of solid){
  const amount=strength*(model.styles[s.m].glass?.51:
    (['ilminTiles','brick','pearl','roof','alu','spandrel','spandrelLite'].includes(s.m)?.54:.83));
  for(let j=0;j<s.c.length;j+=3){
   const ao=1-(1-visibility[offset++]/255)*amount;
   s.c[j]*=ao;s.c[j+1]*=ao;s.c[j+2]*=ao
  }
 }
 model.counts.occlusion={passes,radius,vertices:n};
}
