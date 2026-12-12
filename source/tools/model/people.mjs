// C4D backup and City cast. Static poses generated from original joint weights.
// No original project files, background photos, or source rigs needed at runtime.
import {readFileSync,writeFileSync} from 'node:fs';
import {Model,rng,TAU,PI,sin,cos,dist,eachEdge,lerp} from './mesh.mjs';
import {mat,styles} from './materials.mjs';
import {write} from './write.mjs';
import {placement} from './clearance.mjs';
const d=JSON.parse(readFileSync('data/district.json'));
const safeStep=placement(d).clear;
const g=new Model('People',styles),rnd=rng(150726);
const cast=JSON.parse(readFileSync('data/cast/index.json')),bytes=readFileSync('data/cast/posed.bin');
const names=[...new Set(cast.map(item=>item.surface))],adults=names.filter(s=>!/Boy|Girl/.test(s));
const select=arr=>arr[Math.min(arr.length-1,Math.floor(rnd()*arr.length))];
for(const id of names)mat(id,'#ffffff',.81,.013,{map:'cast/'+id,double:true});
function inside(x,z,p){
 let flag=false;
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[i],[c,e]=p[j];
  if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)flag=!flag
 }
 return flag
}
const has=(x,z,regions)=>regions.some(([p,...rest])=>inside(x,z,p)&&!rest.some(r=>inside(x,z,r)));
const clear=(x,z)=>has(x,z,d.raisedSidewalk)&&!has(x,z,d.soil)&&!has(x,z,d.cycle)&&!has(x,z,d.median)&&!d.buildings.some(b=>inside(x,z,b.outline))&&!d.trees.some(([tx,tz])=>Math.hypot(tx-x,tz-z)<1.37);
const instances={},pos=[];
const forbidden=[[-77.74,-136.7,6.1,15.7],[-77.74,-121.5,4.7,10.1],[-75.1,-166.4,6.2,6.2],[-24.6,-111.5,8.3,8.3],[-1.91,29,4.52,4.52],[-30.33,-44.6,.69,1.04],[-33.37,-35.77,3.4,5.7],[-35.37,-45.61,1.4,4.03],[-91.16,133.54,2.22,7.33]];
for(const [x,z]of d.streetShelters)forbidden.push([x,z,1.5,5.38]);
for(const [x,z] of [[-87.24,161.65],[-79.38,139.1],[-86.4,-110.17],[-90,-135],[-88.96,115.26],[-95.73,-108.04]])forbidden.push([x,z,1.7,1.7]);
for(let j=0;j<8;j++)forbidden.push([-83.79,-110.753-j*5.263,.89,1.873]);
for(let j=0;j<6;j++)forbidden.push([-96.07,-145.68+j*6.71,.864,2.55]);
for(let j=0;j<5;j++)forbidden.push([12.43+j*9.86,23.61+j*.843,1.817,.714]);
for(let j=0;j<7;j++)forbidden.push([-85.44,3.121+j*5.35,.778,1.812],[-39.44,73.76+j*4.55,.848,1.503]);
forbidden.push([-83.787,119.8,.917,2.327],[-83.787,152.7,.917,2.436],[-90.76,133.41,1.67,7.87],[-86.18,127.54,.713,.713],[-86.18,139.77,.713,.713]);
for(const name of ['street','public']){
 for(const [kind,x,z]of JSON.parse(readFileSync('checks/'+name+'-xy.json'))){
  const r=kind==='planter'?1.17:kind==='bin'?.863:kind==='rail'?.551:.657;
  forbidden.push([x,z,r,r])
 }
}
for(const x of [-94.4,-90.2,-86.1,-82.1,-78.23])forbidden.push([x,-99.186,.616,.616]);
for(const z of [-114.07,-128,-143.51])forbidden.push([-94.67,z,.731,.536]);
for(let j=0;j<6;j++)forbidden.push([-96.07,-147.57+j*6.71,.79,2.14]);
function place(x,z,heading,stance=0,model,kind='walk',height=null){
 if(pos.some(q=>Math.hypot(q.x-x,q.z-z)<.83)||forbidden.some(([a,b,w,h])=>Math.abs(x-a)<w&&Math.abs(z-b)<h))return false;
 if(height===null&&(!clear(x,z)||!safeStep(x,z,.279,1.392,0)))return false;
 if(height===null)height=has(x,z,d.tileRegions)?.204:z>15&&z<48&&x>0?.174:.163;
 const choices=adults.filter(id=>!pos.some(p=>p.model===id&&Math.hypot(p.x-x,p.z-z)<9));
 const id=model||select(choices.length?choices:adults),key=id+'_'+stance;
 const size=.945+.099*rnd();
 const yaw=heading+(.5-rnd())*.23;
 (instances[key]??=[]).push({TRANSLATION:[x,height,z],ROTATION:[0,Math.sin(yaw*.5),0,Math.cos(yaw*.5)],SCALE:[size,size,size]});
 pos.push({x,z,height,model:id,pose:stance,kind});
 return true
}
function row(a,b,n,width,still=false,side=0){
 const dx=b[0]-a[0],dz=b[1]-a[1],head=Math.atan2(dx,dz);
 const line=Math.hypot(dx,dz);
 for(let i=0;i<n;i++){
  const t=(i+rnd())/n,d=(rnd()-.5)*width;
  const x=lerp(a[0],b[0],t)+d*dz/line,z=lerp(a[1],b[1],t)-d*dx/line;
  place(x,z,still?side:head+(rnd()>.5?PI:0),still?0:rnd()>.44?1:2,undefined,still?'waiting':'walk');
 }
}
// The centreline of each path avoids the two camera sight lines.
row([-90.37,-152.7],[-88.23,-100.02],21,8.8);
row([-107.62,-103.96],[-72.41,-104.7],19,4.2);
row([-82.6,-99.4],[-74.54,-102.5],8,2.6,true,1.58);
row([-83.97,-117.78],[-84.79,-143.21],9,1.9);
row([-92.15,-141.31],[-90.54,-163.81],9,3.4);
// Split the waiting crowd between the triangular refuge and the museum apron.
// The former straight line went through the new right-turn approach.
row([-41.29,-59.74],[-37.04,-64.18],15,1.89,true,-.26);
row([-39.59,-58.67],[-35.37,-63.26],12,1.35,true,-1.24);
row([-27.23,-62.813],[-21.41,-65.25],13,1.583,true,-1.52);
row([-28.59,-59.17],[-24.47,-62.94],11,2.74,true,-2.77);
row([-26.12,-56.68],[-19.17,-60.3],11,2.17);
row([-30,-58.29],[-30.01,-23.14],12,2.763);
row([-19.63,-59.82],[49.96,-59.72],17,2.92);
row([-26.89,-16.02],[-24.78,-1.13],7,4.67);
row([-21.64,-12.3],[-17.62,-2.6],10,2.95,true,1.46);
row([-18.7,4.23],[38.03,8.09],13,1.953);
row([1,19.27],[61.99,24.43],24,3.36);
row([8.27,31.8],[57.56,33.57],22,5.112);
row([-86.92,101.3],[-87.99,125.42],9,2.371);
row([-89.09,112.7],[-88.74,145.076],10,2.19);
row([-88.3,140.85],[-87.61,167.15],10,2.769);
row([-83.43,127.36],[-83.13,139.66],6,1.78,true,1.58);
row([-81.1,100.94],[-81.27,114.21],6,2.07,true,1.49);
row([-93.01,61.34],[-81.49,80.55],14,3.864);
row([-97.66,-46.18],[-88.19,-39.74],12,2.443);
row([-84.97,-36.31],[-86.05,34.09],17,5.19);
row([-4.1,53.46],[117.44,61.21],18,3.268);
row([-41.81,91.14],[-41.07,122.4],11,1.664);
for(let j=0;j<13;j++){
 const x=6.7+rnd()*52.1,z=23.63+.032*x+rnd()*6.51;
 const h=1.33+rnd()*.6;
 if(place(x,z,h,0,select(adults),'group'))place(x+.877,z+.09,h-PI,0,select(adults),'group');
}
for(const [x,z,child]of [[-87.35,-121.65,'Disaster_Girl01'],[23.36,29.51,'Disaster_Boy01'],[-87.63,160.3,'Disaster_Boy02']]){
 if(place(x,z,.09,1,'City_Woman01','pair'))place(x+.861,z,.03,1,child,'pair')
}
for(const child of names.filter(t=>/Boy|Girl/.test(t))){
 if(pos.some(t=>t.model===child))continue;
 for(let i=0;i<60;i++){
  const x=7.88+i*.806,z=25.14+i*.077;
  if(!clear(x,z)||!clear(x+.859,z)||pos.some(p=>Math.hypot(p.x-x-.43,p.z-z)<1.69))continue;
  if(place(x,z,1.62,1,'City_Man02','pair')&&place(x+.859,z,1.61,1,child,'pair'))break
 }
}
// Lower promenade walking surface, in the same local frame as the stream.
for(let i=0;i<21;i++){
 const x=17.77+97*rnd(),z=i%2===1?7.13:-7.09;
 if((x>50&&x<82)||x>111)continue;
 place(66.68+cos(.058)*x-sin(.058)*z,34.52+sin(.058)*x+cos(.058)*z,(i%2===0?1:-1)*PI/2,1+i%2,undefined,'promenade',-3.504)
}
const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
for(const c of cast){
 if(!instances[c.key]?.length)continue;
 g.group(c.key,()=>{
  const a=g.batch(c.surface);
  let j=c.offset;
  const f=()=>{const t=dv.getFloat32(j,true);j+=4;return t};
  for(let i=0;i<c.vertices;i++){
   const pt=[f(),f(),f()],norm=[f(),f(),f()],u=f(),v=f();
   g.vertex(a,pt,norm,u,v,.831+.163*Math.min(1,pt[1]/1.6))
  }
  for(let i=0;i<c.indices;i++){a.t.push(dv.getUint16(j,true));j+=2}
 });
}
g.counts.pedestrians=pos.length;g.counts.characters=new Set(pos.map(s=>s.model)).size;
writeFileSync('checks/people-xy.json',JSON.stringify(pos));
await write(g,{instances});
