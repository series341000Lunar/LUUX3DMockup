/** Optional static vehicles. Local +X is forward. Coordinates follow sampled street axes. */
import {Model,PI,TAU,cos,sin,hypot,abs,min,max,sqrt,rng,arc,dist,eachEdge,samples,mix2,lerp,area,clamp} from './mesh.mjs';
import {readFileSync} from 'node:fs';
import {mat,styles,glazing} from './materials.mjs';
import {write} from './write.mjs';
const g=new Model('Traffic',styles),rnd=rng(5514);
const data=JSON.parse(readFileSync('data/district.json','utf8'));
const palette=['#e7e6e0','#364049','#888c90','#181d22','#b3bcc4','#ce692f','#375069'];
for(const [i,hex]of palette.entries())mat('auto'+i,hex,.232,.427);
mat('tyre','#232527',.87);
mat('chrome','#dae1de',.18,.78);
mat('busRed','#c84436',.38,.18);
mat('busBlue','#246bb4',.32,.19);
mat('busGreen','#599c4f',.36,.18);
mat('tail','#bc352e',.38,.18,{emissive:'#be4532',light:.341});
mat('curbContact','#343536',.821);
glazing('windscreen','#1f3343',.094,.619,{double:true});
const instances={};
const vehicleBoxes=[];
function at(key,x,z,a,w=1,h=1,d=1){
 const bus=key.startsWith('bus');
 const half=bus?5.81:2.59;
 if(hypot(x,z)>195.2)return;
 const bx=abs(half*cos(a))+abs(1.003*sin(a)),bz=abs(half*sin(a))+abs(1.003*cos(a));
 if(vehicleBoxes.some(([cx,cz,dx,dz])=>abs(cx-x)<dx+bx+.13&&abs(cz-z)<dz+bz+.13))return;
 vehicleBoxes.push([x,z,bx,bz]);
 (instances[key]??=[]).push({TRANSLATION:[x,-.086,z],ROTATION:[0,-sin(a/2),0,cos(a/2)],SCALE:[w,h,d]});
 g.mark(bus?'buses':'cars')
}
function wheel(x,z,side,r=.342){
 const mid=r;
 const cz=(z+side*.092),axis=[x,mid,z];
 g.rod('tyre',[x,mid,z-side*.148],[x,mid,cz],r,r,24);
 g.rod('steelDark',[x,mid,cz],[x,mid,cz+.009*side],r*.689,r*.689,20);
 g.torus('chrome',x,mid,cz+side*.018,r*.663,.016,'z',20,5);
 for(let j=0;j<8;j++){
  const a=j*PI/4;
  g.beam('alu',[x,mid,cz+side*.031],[x+r*.586*cos(a),mid+r*.586*sin(a),cz+side*.031],r*.114,.023)
 }
 g.rod('chrome',axis,[x,mid,cz+.045*side],r*.214,r*.214,10);
}
function car(i){
 const m='auto'+i,suv=i===2||i===4||i===6;
 const scale=suv?1.134:1;
 // Loft separate painted shoulder line, rocker panel and glasshouse rings
 const sections=[[-2.369,.692,.725,.799],[-2.18,.864,.862,.932],[-1.859,.9,.873,.992],[-1.438,.903,.899,1.027],[-.627,.914,.905,1.021],[.71,.909,.894,.989],[1.441,.919,.831,.939],[2.136,.86,.749,.861],[2.342,.721,.623,.743]];
 const outline=([x,w,y,t])=>[
  [x,.233,w*.774],[x,.358,w*.955],[x,y*scale-.163,w],[x,y*scale,w*.982],[x,t*scale,w*.839],
  [x,t*scale,-w*.839],[x,y*scale,-w*.982],[x,y*scale-.163,-w],[x,.358,-w*.955],[x,.233,-w*.774]
 ];
 for(let j=0;j<sections.length-1;j++){
  const a=outline(sections[j]),b=outline(sections[j+1]);
  for(let k=0;k<a.length;k++){
   const l=(k+1)%a.length;
   g.quad(k===9?'tyre':m,a[k],b[k],b[l],a[l]);
  }
 }
 for(const s of [-1,1]){
  const p=outline(s===-1?sections[0]:sections.at(-1));
  for(let i=0;i<4;i++){
   const q=[p[i],p[i+1],p[8-i],p[9-i]];
   g.quad(m,...(s>0?q.reverse():q));
  }
 }
 const height=suv?1.668:1.446;
 const roof=[[suv?-2.171:-1.893,.983*scale,.761],[suv?-1.846:-1.215,height-.087,.684],[-.877,height,.682],[.191,height-.026,.682],[.478,height-.081,.691],[1.253,.943*scale,.762]];
 for(let j=0;j<roof.length-1;j++){
  const [x,y,d]=roof[j],[X,Y,D]=roof[j+1];
  g.quad(j===0||j===4?'windscreen':m,[x,y,d],[X,Y,D],[X,Y,-D],[x,y,-d]);
 }
 for(const s of [-1,1]){
  const glass=roof.map(([x,y,z])=>[x,y,z*s]);
  for(let j=1;j<glass.length-1;j++){
   const q=[glass[0],glass[j],glass[j+1]];
   g.tri('windscreen',...(s===1?q.reverse():q))
  }
  for(let j=0;j<glass.length-1;j++)g.beam(m,glass[j],glass[j+1],.066,.065);
  g.beam('ash',[-.552,.991*scale,.77*s],[-.49,height,.696*s],.094,.071);
  g.beam('chrome',glass[0],glass.at(-1),.034,.043);
  g.box(m,.879,1.062*scale,.9*s,.239,.133,.216);
  for(const dx of [-1.133,.36])g.box('chrome',dx,.832*scale,s*.905,.177,.044,.021);
  g.box('lamp',2.285,.644*scale,.581*s,.186,.12,.331);
  g.box('tail',-2.336,.686*scale,.556*s,.097,.148,.442);
  g.box('chrome',.031,.281,s*.864,2.22,.069,.078);
  for(const x of [-1.479,1.447])wheel(x,s*.855,s,suv?.377:.339);
 }
 g.box('coal',2.36,.44,0,.041,.23,.871);
 for(const x of [-2.384,2.393])g.box('reflector',x,.402,0,.035,.104,.47);
 g.tile('curbContact',0,.009,0,4.23,1.68);
 if(i===5){
  g.box('enamel',0,height+.105,0,.326,.211,.528);
  g.box('skyBlue',0,height+.104,0,.338,.091,.551)
 }
}
function bus(m){
 const T=m==='busBlue'?'700':m==='busRed'?'9401':'7018';
 g.roundBox(m,0,1.427,0,10.91,2.338,2.416,.148,1);
 g.roundBox('postWhite',0,2.825,0,10.905,.946,2.42,.199,1);
 g.box('coal',0,1.985,0,10.899,1.421,2.446);
 g.box('sunshade',-.515,3.361,0,5.896,.239,1.718);
 g.box('steel',-3.05,3.489,0,1.112,.094,1.117);
 g.box(m,0,2.928,0,10.771,.371,2.433);
 g.tile('curbContact',0,.014,0,10.732,2.292);
 for(const s of [-1,1]){
  g.at(0,0,1.234*s,s===1?0:PI,()=>{
   for(let i=0;i<8;i++){
    const x=-4.64+1.321*i;
    g.box('windscreen',x,1.978,0,1.233,1.201,.033);
    g.box('steelDark',x,2.26,.028,1.227,.048,.021);
   }
   g.box('reflector',0,1.209,.007,10.731,.07,.031);
   g.box('ash',0,.417,0,10.495,.108,.043);
   g.text('letter',T,-.76,.841,.063,1.416,.537,.017);
   if(s===1)for(const x of [4.32,-.11]){
    g.box('coal',x,1.498,.034,1.259,2.345,.051);
    for(const side of [-1,1]){
     g.box('teal',x+.297*side,1.681,.082,.478,1.791,.026);
     g.box('safety',x+.297*side,.401,.101,.478,.064,.029)
    }
   }
  });
  wheel(3.048,1.162*s,s,.502);wheel(-3.246,1.162*s,s,.502);
  g.box('skyBlue',5.182,2.473,s*1.284,.204,.36,.174);
  g.box('lamp',5.475,.856,.882*s,.108,.27,.35);
  g.box('tail',-5.448,.863,.872*s,.055,.482,.27);
  g.at(5.467*s,0,0,-s*PI*.5,()=>{
   g.box('windscreen',0,1.967,0,2.172,1.522,.041);
   g.box('ash',0,2.913,.026,2.141,.562,.062);
   g.text('safety',T,0,2.928,.084,1.327,.382,.026);
   g.box('trafficYellow',0,.66,.093,.447,.157,.043);
  });
 }
}
mat('sunshade','#ccd3d5',.421,.359);mat('postWhite','#e4edea',.427,.219);mat('reflector','#f2efdc',.56);
function randomCar(x,z,theta){
 const i=[0,0,0,1,2,3,3,4,5,4,6][Math.floor(rnd()*11)];
 at('auto'+i,x,z,theta,.971+.071*rnd(),.957+.087*rnd(),.963+.075*rnd())
}
function sampleRoad(name,coordinate,axis){
 const pts=data.roads[name];
 for(let i=1;i<pts.length;i++){
  const a=pts[i-1],b=pts[i],distance=b[axis]-a[axis];
  if(distance<.01||coordinate<a[axis]||coordinate>b[axis])continue;
  const other=1-axis,t=(coordinate-a[axis])/distance;
  return [lerp(a[other],b[other],t),Math.atan2(b[1]-a[1],b[0]-a[0])];
 }
 throw Error('Missing lane segment '+name+' '+coordinate);
}
for(const [x,z,angle,key] of [
 [-73.57,3.28,PI/2,'busBlue'],[-71.38,67.78,PI/2,'busGreen'],[-49.84,111.9,-PI/2,'busRed'],
 [-54.86,-36.17,-PI/2,'busBlue'],[-62.53,-127.61,PI/2,'busGreen'],
 [-104.51,-77.18,-.021,'busBlue'],[-.259,-84.38,PI+.003,'busRed'],[54.81,-77.62,.004,'busBlue'],
 [97.15,-84.02,PI,'busGreen'],[-69.03,128.82,PI/2,'busBlue']
])at(key,x,z,angle);
for(const s of [-1,1]){
 for(let i=0;i<5;i++){
  for(let z=-177+rnd()*9;z<177;z+=8.7+17.36*rnd()){
   if(z<-53.2&&z>-115||z<-110&&i>3||abs(z-52)<7.33||abs(z-161.1)<7.568||abs(z+15.1)<10&&s===1&&i===4)continue;
   const [axis,heading]=sampleRoad('Sejong-daero',z,1);
   randomCar(axis+s*3.1*(i+.5),z,heading+(s===1?PI:0));
  }
 }
 for(let i=0;i<4;i++){
  for(let x=-176+rnd()*11;x<174;x+=11.37+rnd()*14.15){
   if(x>-92&&x<-28||x>122&&x<160||abs(x-56)<7.87||i===0&&(abs(x+106)<13.7||abs(x+3)<14.2))continue;
   const [axis,heading]=sampleRoad('Jong-ro',x,0);
   randomCar(x,axis+s*(3.16+3.054*i),heading+(s===1?0:PI));
  }
 }
}
for(const x of [-6,6,17,36,73,94,109,159,175]){
 randomCar(x,12.122+.062*x+(rnd()>.45?1.63:-1.56),PI+.068);
 randomCar(x+4,44.829+.091*x+(rnd()>.5?1.62:-1.54),.091)
}
for(const z of [-49,-33,-3,35,79,113,133]){
 randomCar(133.97-z*.037+(rnd()>.49?1.68:-1.6),z,-1.53);
}
for(const k of Object.keys(instances))g.group(k,()=>{
 if(k.startsWith('bus'))bus(k);else car(Number(k.at(-1)));
});
await write(g,{instances});
