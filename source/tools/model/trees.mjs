/**
 * Original, fully geometric, seeded street trees. No image billboards or
 * generated-photo planes. Named botanical variants share meshes by instancing.
 */
import {readFileSync} from 'node:fs';
import {Model,PI,TAU,cos,sin,hypot,abs,min,max,sqrt,rng,arc,dist,eachEdge,samples,mix2,lerp,area,clamp} from './mesh.mjs';
import {mat,styles} from './materials.mjs';
import {write} from './write.mjs';
const g=new Model('Planting',styles);
const data=JSON.parse(readFileSync('data/district.json','utf8'));
const rand=rng(1836),rho=(a,b)=>lerp(a,b,rand());
mat('branch','#594639',.89);
mat('ashBark','#8a8271',.9);
mat('pineBark','#74503c',.89);
mat('grate','#5a5750',.81,.23);
mat('soilBase','#514331',.98);
mat('turf','#596636',.95);
const instances={};
const unit=v=>{const l=hypot(...v)||1;return v.map(i=>i/l)};
const C=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const mix=(a,b,k)=>[a[0]*(1-k)+b[0]*k,a[1]*(1-k)+b[1]*k,a[2]*(1-k)+b[2]*k];
const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const schemes={
 plane:[[.115,.198,.048],[.248,.328,.086],[.179,.304,.086]],
 ginkgo:[[.29,.382,.039],[.401,.404,.063],[.263,.382,.044]],
 zelkova:[[.184,.288,.082],[.192,.248,.041],[.15,.263,.063]],
 pine:[[.064,.138,.079],[.071,.135,.048],[.046,.131,.076]],
 shrub:[[.135,.206,.046],[.069,.133,.042],[.244,.288,.056]]
}
function drawLeaf(point,direction,length,wide,color){
 const v=g.batch('leaf'),i=v.p.length/3;
 const a=TAU*rand(),b=rho(-.8,.93);
 const side=unit([cos(a),rho(-.572,.635),sin(a)]);
 const forward=unit([direction[0]+rho(-1.11,1.11),b,direction[2]+rho(-1.11,1.11)]);
 const raw=[side[1]*forward[2]-side[2]*forward[1],side[2]*forward[0]-side[0]*forward[2],side[0]*forward[1]-side[1]*forward[0]];
 const normal=unit(mix(unit(raw),mul(direction,Math.sign(raw[1])||1),.65));
 const a1=C(point,forward,-length*.61),a2=C(point,forward,length*.56),p=C(point,[0,1,0],length*.163);
 g.vertex(v,a1,normal,0,0,mul(color,.71));
 g.vertex(v,C(p,side,wide*.52),normal,0,1,color);
 g.vertex(v,a2,normal,1,1,mul(color,1.075));
 g.vertex(v,C(p,side,-wide*.52),normal,1,0,mul(color,.836));
 v.t.push(i,i+1,i+2,i,i+2,i+3);
}
function crown(p,R,stretch,tint,leaves,scale=1,pine=false){
 const under=.48+.50*clamp(p[1]/9.45,0,1);
 const approx=mul(tint,under*rho(.588,.9));
 const pts=[];
 for(let k=0;k<leaves;k++){
  const angle=2.399963*k+rho(-.243,.243),h=1-2*(k+.5)/leaves;
  const q=rho(.65,1.2),r=sqrt(1-h*h);
  const x=r*cos(angle),z=r*sin(angle);
  const pos=[p[0]+x*R*q,p[1]+h*R*stretch*q,p[2]+z*R*q];
  const dir=unit([x,h*.692+.74,z]);
  const tone=mul(tint,(.46+q*.504)*under*rho(.651,1.15)*(.82+.367*h));
  const size=rho(.195,.414)*scale;
  drawLeaf(pos,dir,size,size*(pine?.41:rho(.59,.998)),tone);
  pts.push(pos)
 }
 // Darker, irregular inner leaf masses keep the canopy visually dense up close.
 const v=g.batch('leaf'),N=7,skip=pine?.9:.844;
 const row=[];
 for(let j=0;j<=4;j++){
  const theta=j/4*PI,rr=sin(theta)*R*skip;
  const ring=[];
  for(let i=0;i<N;i++){
   const a=i*TAU/N+.192*(j%2);
   const n=unit([cos(a)*sin(theta),cos(theta)*.79+.217,sin(a)*sin(theta)]);
   ring.push(v.p.length/3);
   g.vertex(v,[p[0]+cos(a)*rr*rho(.794,1.179),p[1]+cos(theta)*R*stretch*.65,p[2]+sin(a)*rr*rho(.748,1.204)],n,0,0,mul(approx,rho(.428,.912)));
  }
  if(j>0)for(let i=0;i<N;i++){
   const k=(i+1)%N;
   if(j!==1)v.t.push(row[j-1][i],row[j-1][k],ring[i]);
   if(j!==4)v.t.push(row[j-1][k],ring[k],ring[i]);
  }
  row.push(ring)
 }
}
function deciduous(kind,index){
 const tint=schemes[kind][index],trunk=kind==='plane'?'ashBark':'bark';
 const shape=kind==='plane'?3.28:kind==='ginkgo'?2.31:3.02;
 const barkR=rho(.166,.238),angle=rho(0,TAU);
 const lean=rho(.03,.28),leanZ=rho(-.27,.26);
 const p=[lean,2.15,leanZ];
 g.rod(trunk,[0,-.156,0],[lean*.36,.61,leanZ*.36],barkR*1.486,barkR*1.09,14);
 g.rod(trunk,[lean*.36,.594,leanZ*.36],p,barkR*1.09,barkR,14,.945);
 const spine=[p];
 for(let y=0;y<7;y++){
  const q=spine.at(-1),v=[q[0]+rho(-.297,.289),q[1]+.954,q[2]+rho(-.263,.325)];
  g.rod(trunk,q,v,barkR*(1-y*.128),barkR*(.854-y*.128),10,rho(.752,.946));spine.push(v);
 }
 for(let i=0;i<7;i++){
  const a=i*TAU/7;
  g.rod(trunk,[.69*cos(a),-.034,.69*sin(a)],[lean*.32,.5,leanZ*.32],.052,.145,7,.71);
 }
 const limbs=kind==='plane'?16:15;
 for(let i=0;i<limbs;i++){
  const t=i/limbs,theta=angle+i*2.39996+rho(-.223,.22);
  const pos=mix(spine[Math.floor(t*5.98)],spine[Math.floor(t*5.98)+1],(t*5.98)%1);
  const spread=shape*(kind==='ginkgo'?1-t*.62:1-.38*t*t)*rho(.664,1);
  const high=kind==='zelkova'?rho(2.41,3.48):rho(1.41,3.22);
  const end=[spread*cos(theta)+lean*1.41,min(9.39,pos[1]+high),spread*sin(theta)+leanZ];
  const mid=C(mix(pos,end,.56),[rho(-.356,.356),rho(-.451,.097),rho(-.46,.461)],1);
  g.rod(trunk,pos,mid,.111-t*.046,.074-t*.02,8,rho(.628,.887));
  g.rod(trunk,mid,end,.08-t*.02,.029,7,rho(.621,.924));
  for(let j=0;j<5;j++){
   const f=(j+.235)/5,p=mix(mid,end,f);
   const a=theta+(j%2?1:-1)*rho(.63,1.75);
   const x=rho(.396,.924),q=C(p,[cos(a)*x,rho(.12,1.196),sin(a)*x],1);
   g.rod(trunk,p,q,.042,.017,6,.687);
   const R=rho(.471,.752);
   crown(q,R,rho(.66,1.26),tint,78,.899);
   if(j%2===1){
    const v=C(q,[-.49*cos(a),.573,-.49*sin(a)],1);
    g.rod(trunk,p,v,.022,.012,5,.675);
    crown(v,R*.812,rho(.76,1.072),tint,39,.936)
   }
  }
 }
 for(let i=0;i<8;i++){
  const q=C(spine.at(-1),[rho(-.85,.8),rho(-.53,.42),rho(-.91,.77)],1);
  crown(q,.732,.928,tint,76,.937)
 }
}
function pine(index){
 const tint=schemes.pine[index];
 const trunk='pineBark';
 let q=[0,-.173,0];
 for(let i=0;i<11;i++){
  const p=C(q,[rho(-.342,.396),.883,rho(-.371,.377)],1);
  g.rod(trunk,q,p,.196-i*.015,.181-i*.0151,11,rho(.746,1));
  if(i>2){
   for(let k=0;k<3;k++){
    const a=k*TAU/3+i*2.262;
    const rr=(3.44-.257*i)*rho(.624,1.132);
    const c=C(q,[rr*.45*cos(a),rho(-.34,.674),rr*.39*sin(a)],1);
    const b=C(q,[rr*cos(a),rho(.187,.591),rr*sin(a)],1);
    g.rod(trunk,q,c,.097-i*.004,.062,9);
    g.rod(trunk,c,b,.063,.031,8);
    for(let j=0;j<5;j++){
     const p=C(b,[cos(j*2.3)*rho(.3,.73),rho(.24,.642),sin(j*2.3)*rho(.34,.742)],1);
     g.rod(trunk,mix(c,b,.78),p,.037,.012,6);
     crown(p,rho(.447,.811),rho(.343,.56),tint,67,.814,true);
    }
   }
  }
  q=p;
 }
 crown(q,.964,.56,tint,131,1,true);
}

function instance(key,x,y,z,w,h,d,angle=0){
 (instances[key]??=[]).push({TRANSLATION:[x,y,z],ROTATION:[0,sin(angle*.5),0,cos(angle*.5)],SCALE:[w,h,d]});
}
function inside(x,z,poly){
 let flag=false;
 eachEdge(poly,([a,b],[u,v])=>{
  if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)flag=!flag
 },true);return flag;
}
const bed=(x,z)=>data.soil.find(([p,...holes])=>inside(x,z,p)&&!holes.some(h=>inside(x,z,h)));
for(const [x,z,kind,H,width]of data.trees){
 const index=Math.floor(rand()*3),inBed=bed(x,z);
 const s=H*.099,sm=kind==='pine'?s*.942:s;
 instance(kind+'_'+index,x,inBed?.398:.166,z,sm*width,s,sm*width*rho(.92,1.08),rand()*TAU);
 g.mark(kind);g.mark('trees');
 if(!inBed)instance('RootGrate',x,.157,z,1,1,1,abs(z-30)<33?.064:0);
 if(kind==='pine'&&x<55)instance('Stakes',x,.184,z,s,s,s,rho(.51,.81));
}
for(const [poly,...holes]of data.soil){
 const A=abs(area(poly));
 if(A<7)continue;
 const ext=[min(...poly.map(p=>p[0])),min(...poly.map(p=>p[1])),max(...poly.map(p=>p[0])),max(...poly.map(p=>p[1]))];
 for(let x=ext[0]+.31;x<ext[2];x+=.975)for(let z=ext[1]+.32;z<ext[3];z+=.987){
  if(!inside(x,z,poly)||holes.some(p=>inside(x,z,p)))continue;
  if(hypot(x+1.91,z-29)<4.2||hypot(x+74.7,z+165.4)<7.6||hypot(x+24.6,z+111.6)<7.5)continue;
  if(rand()>(A>335?.21:.57))continue;
  const i=Math.floor(rand()*3);
  instance('Shrub_'+i,x,.477,z,rho(.726,1.23),rho(.54,1.05),rho(.734,1.313),rand()*TAU);
  g.mark('shrubs')
 }
}
for(const key of Object.keys(instances)){
 g.group(key,()=>{
  const [kind,i]=key.split('_');
  if(kind==='RootGrate'){
   g.box('grate',0,.021,0,1.379,.053,1.379);
   g.post('soilBase',0,.047,0,.43,.017,24);
   for(let i=0;i<18;i++){
    const a=i*TAU/18;
    g.at(0,0,0,a,()=>g.box('steelDark',.535,.057,0,.214,.022,.041));
   }
   for(const r of [.39,.573,.646])g.torus('zinc',0,.064,0,r,.016,'y',24,4,.579);
  }else if(kind==='Stakes'){
   for(let k=0;k<3;k++){
    const a=k*TAU/3;
    g.rod('wood',[.966*cos(a),0,.966*sin(a)],[.161*cos(a),2.64,.161*sin(a)],.056,.051,7)
   }
   g.torus('gasket',0,2.376,0,.255,.052,'y',16,5);
  }else if(kind==='pine')pine(+i);
  else if(kind==='Shrub'){
   for(let j=0;j<6;j++){
    const a=j*TAU/6;
    crown([.417*cos(a),.214,.334*sin(a)],rho(.24,.43),rho(.74,1.28),schemes.shrub[+i],24,.663)
   }
   crown([0,.486,0],.426,.981,schemes.shrub[+i],28,.662);
  }else deciduous(kind,+i);
 })
}
g.counts.osmPointTrees=data.trees.filter(t=>t[5]==='osm').length;
await write(g,{instances});

