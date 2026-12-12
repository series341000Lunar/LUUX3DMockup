import {readFileSync} from 'node:fs';
import {Model,PI,TAU,cos,sin,abs,max,min,rng,arc,dist,eachEdge,samples,mix2,lerp,clamp} from './mesh.mjs';
import {styles,mat} from './materials.mjs';
import {write} from './write.mjs';
import {accessiblePaving} from './publicspace.mjs';
import {guard} from './details.mjs';
const g=new Model('Ground',styles);
const data=JSON.parse(readFileSync('data/district.json','utf8'));
const rnd=rng(2026);
mat('bicycle','#a87c6e',.91);
mat('paverEdge','#858684',.88);
mat('dust','#a8a69e',.93);
mat('stoneWarm','#c8bdaa',.93);
mat('grassJoint','#879054',.87);
mat('bedding','#625d50',.94);
mat('parkLot','#858789',.94);
mat('markShadow','#585b60',.92);
function all(s,m,y,scale=1,tone=1){
 for(const [p,...holes] of s)g.flat(m,p,y,scale,holes,tone)
}
function blocks(shapes,side,base,height,cap,scale){
 for(const [p,...holes] of shapes)g.slab(side,p,base,height,1,cap,scale,holes,false);
}
function horizontalLine(m,a,b,y,w,t=1){
 g.wall(a,b,l=>g.tile(m,l/2,y,0,l,w,t));
}
g.group('G01_StonePlinth',()=>{
 blocks(data.base,'inset',-7.34,.71,'inset',1);
 for(const [p] of data.base){
  g.flat('earth',p,-7.338,1,[],1,true);
  g.band('base',p.concat([p[0]]),-6.72,.16);
 }
 blocks(data.ground,'earth',-6.633,6.467,'concrete',1);
 for(const [p,...rest]of data.ground){
  g.band('inset',p.concat([p[0]]),-5.91,.162);
 }
});
g.group('G02_Carriageways',()=>{
 blocks(data.road,'pitch',-.165,.07,'pitch',6);
 blocks(data.raisedSidewalk,'granite',-.164,.323,'pavement',5.6);
 for(const [polygon,...holes] of data.median)g.flat('warmStone',polygon,.168,1,holes);
 all(data.plaza,'plaza',.171,7.2);
 all(data.pedestrian,'plaza',.167,7.2,.916);
 all(data.parking,'parkLot',.179);
 all(data.cycle,'bicycle',.186);
 for(const [p]of data.cycle)g.path(p,w=>g.tile('trafficWhite',w/2,.19,0,w+.011,.072),true);
});
g.group('G03_GraniteCurbs',()=>{
 for(const line of data.curb)g.path(line,(l)=>{
  if(l<.045)return;
  const n=Math.max(1,Math.round(l/1.035));
  for(let i=0;i<n;i++){
   const span=l/n,x=(i+.5)*span;
   g.box('concrete',x,.043,0,span-.011,.287,.277,.755+.216*rnd());
   g.box('granite',x,-.07,0,span,.044,.315);
   g.box('stone',x,.181,0,span-.011,.033,.25,.811+.174*rnd());
   g.box('darkStone',x,-.089,0,span,.01,.437,.874);
   g.mark('kerbstones')
  }
 });
});
g.group('G04_PaintedLines',()=>g.at(0,-.1,0,0,()=>{
 for(const [key,m,h]of [['white','trafficWhite',.016],['yellow','trafficYellow',.019],['pink','trafficPink',.022],['blue','trafficBlue',.025],['crossing','trafficWhite',.027]]){
  all(data.paint[key],m,h)
 }
 for(const [x,z,deg,turn]of data.arrows){
  g.at(x,0,z,deg*PI/180,()=>{
   g.flat('trafficWhite',[[-2.18,-.11],[.384,-.11],[-.29,-.62],[.211,-.62],[2.18,0],[.211,.62],[-.29,.62],[.384,.11],[-2.18,.11]],.033);
   if(turn)g.flat('trafficWhite',[[-1.38,0],[-1.38,.48*turn],[-1.94,.48*turn],[-1.08,1.14*turn],[-.23,.48*turn],[-.88,.48*turn],[-.88,0]],.03)
  });
 }
 // Highway guidance numerals and bus-only lettering are embossed by 3 mm.
 function legend(str,x,z,theta,w,h){
  const label=new Model('mark',styles);label.text('trafficWhite',str,0,0,0,w,h,.003);
  const v=label.batch('trafficWhite'),v2=g.batch('trafficWhite');
  const start=v2.p.length/3;
  g.at(x,.03,z,theta,()=>{
   for(let j=0;j<v.p.length;j+=3){
    g.vertex(v2,[v.p[j],v.p[j+2],-v.p[j+1]],[v.n[j],v.n[j+2],-v.n[j+1]])
   }
  });
  for(const i of v.t)v2.t.push(i+start);
 }
 for(const s of [-1,1]){
  for(let i=1;i<=3;i++)legend('50',-59.379+s*(i+.5)*3.127,s>0?-29.2:61.35,s>0?.02:PI+.009,1.69,3.81);
 }
 for(let i=0;i<3;i++)legend('50',44.4,-86.33-i*3.37,PI*1.5,1.68,3.54);
 for(let i=0;i<3;i++)legend('50',-115.45,-75.16+i*3.21,PI*.5,1.66,3.59);
 legend('버스',31,-82.875,-PI/2,2.173,2.21);
 legend('전용',34.08,-82.875,-PI/2,2.173,2.21);
 legend('버스',-149.7,-78.55,PI/2,2.164,2.36);
 legend('전용',-152.86,-78.55,PI/2,2.17,2.36);
 legend('종로',-54,-20.15,0,2.33,2.36);
 legend('시청',-66.71,51.29,PI,2.15,2.12);
 // Waiting box on Sejong-daero's centre lane
 g.at(-59.39,.032,51.3,-.013,()=>{
   for(const x of [-.977,.977])g.tile('trafficYellow',x,0,0,.12,13.57);
   for(let j=0;j<10;j++){
    const z=-6+j*1.33;
    horizontalLine('trafficYellow',[-.977,z-.62],[.977,z+.62],.001,.11);
   }
 });
 g.counts.crossings=data.crosswalks.length;
 g.counts.arrows=data.arrows.length;
}));
g.group('G05_Gardens',()=>{
 blocks(data.soil,'warmStone',.155,.249,'grass',3.4);
 for(const [p,...holes]of data.soil)g.path(p,(l)=>{
  if(l>.062)g.box('warmStone',l*.5,.411,0,l+.043,.098,.181,.85+.14*rnd());
 },true);
 for(const [p]of data.parking){
  let mid=p.reduce(([sx,sy],[x,y])=>[sx+x/p.length,sy+y/p.length],[0,0]);
  function inside(x,y){
   let a=false;
   eachEdge(p,(i,j)=>{if((i[1]>y)!=(j[1]>y)&&x<(j[0]-i[0])*(y-i[1])/(j[1]-i[1])+i[0])a=!a},true);
   return a;
  }
  for(let z=-18;z<22;z+=6)for(let x=-24;x<27;x+=2.41){
   const xx=mid[0]+x,zz=mid[1]+z;
   if(inside(xx,zz-2.45)&&inside(xx,zz+2.45))g.tile('trafficWhite',xx,.204,zz,.081,4.92);
  }
 }
});
// Granite border stripes and embedded stream-line inlay on Cheonggye Plaza.
g.group('G06_PlazaPaving',()=>{
 g.at(0,.173,28.63,.086,()=>{
  for(let i=0;i<8;i++){
   for(const side of [-1,1])g.tile('granite',28+i*5.11,.005,side*4.2,.188,3.41,.89)
  }
  for(let j=0;j<6;j++)g.tile(j%2===0?'granite':'stoneWarm',26.5,.006,-10.32+j*.144,75,.091);
  for(const z of [-6.84,4.02,5.6])g.tile('paverEdge',26,.007,z,73,.105);
  for(let j=0;j<4;j++){
   const r=3.86+1.46*j;
   g.ring(j%2?'granite':'paverEdge',-1.83,.5,r,r+.097,.001,.012,0,TAU,120);
  }
  const line=samples(184,t=>[5.73+52*t,-1.51+.38*Math.sin(t*11)+.94*Math.sin(t*21)+.334*Math.cos(t*49)]);
  g.path(line,l=>{
   g.tile('stone',l/2,.008,0,l+.07,.748);
   g.tile('greenGlass',l/2,.014,0,l+.059,.426)
  });
  for(let i=0;i<21;i++){
   const [x,z]=line[Math.round(i*8.57)+4];
   g.box('brass',x,.023,z,.17,.024,.884);
   g.box('limestone',x,.007,z-.917,.838,.025,.486);
  }
 });
 // Entrance and tactile walking paths. Skipped at subway wells.
 const guides=[
 [[-30.3,-57.771],[-30.3,-44.33]],[[-30.31,-43.99],[-30.31,-26.1]],
 [[-24.13,-61.1],[51.6,-61.1]],[[63.6,-61.1],[117.44,-61.1]],
 [[-26.45,-44.27],[-30.31,-44.27]],[[-80.5,-40],[-80.41,37.86]],
 [[-78.71,117.43],[-76.05,160.86]],[[15.33,50.94],[56.31,54.43]],
 [[-14.821,5.34],[41.083,9.33]]
 ];
 for(const [a,b]of guides)g.wall(a,b,w=>{
  const n=Math.ceil(w/.298);
  for(let i=0;i<n;i++){
   const mid=w*(i+.5)/n;
   g.tile('trafficYellow',mid,.198,0,w/n-.008,.304,.88);
   if(i%2===0)for(const k of [-1,0,1])g.box('trafficYellow',mid,.2,k*.077,w/n-.029,.011,.035);
  }
 });
});

function entrance(x,z,a,num){
 g.at(x,0,z,a*PI/180,()=>{
  g.box('coal',0,-3.89,0,4.18,.21,9.5);
  for(const dx of [-2.015,2.015]){
   g.box('concrete',dx,-1.64,0,.199,3.92,9.55);
   g.box('granite',dx,.366,0,.248,.319,9.655);
   g.box('darkStone',dx,.544,0,.261,.052,9.661);
   g.box('steelDark',dx,.571,0,.167,.11,9.67);
   g.box('balustrade',dx,1.073,0,.051,.911,9.48);
   for(let j=-4;j<=4;j++)g.post('steel',dx,.38,j*1.12,.033,1.238,10);
   for(const dy of [1.562,.78])g.rod('mirror',[dx,dy,-4.739],[dx,dy,4.739],.041,.041,12);
  }
  g.box('granite',0,.289,-4.704,4.12,.301,.193);
  g.box('balustrade',0,1,-4.725,4.03,1.117,.064);
  g.rod('mirror',[-2.1,1.56,-4.71],[2.1,1.56,-4.71],.056,.056,14);
  g.box('coal',0,-1.67,-4.635,4.019,3.641,.129);
  for(let j=0;j<23;j++){
   const z=4.564-j*.337,y=.153-(j+1)*.165;
   g.box('granite',0,y-.102,z,3.941,.204,.342);
   g.box('limestone',0,y+.006,z+.131,3.923,.014,.077);
  }
  for(const dx of [-1.781,0,1.781]){
   for(let j=0;j<6;j++)g.post('mirror',dx,-.06-j*.664,4.52-j*1.349,.038,1.105,10);
   g.rod('mirror',[dx,1.081,4.78],[dx,-2.742,-3.061],.053,.053,12);
   g.rod('mirror',[dx,1.085,4.78],[dx,1.085,5.244],.053,.053,12);
  }
  for(let j=-2;j<=2;j++){
   g.box('steel',j*.783,-.102,-4.069,.49,.092,.87);
   g.box('lamp',j*.783,-.167,-4.069,.398,.035,.748);
  }
  g.box('trafficYellow',0,.177,5.065,3.94,.028,.576);
  for(let j=0;j<33;j++)for(let k=-1;k<=1;k++)g.post('trafficYellow',-1.823+j*.113,.191,5.068+k*.144,.027,.015,8);
  const xx=2.216;
  g.box('ash',xx,1.914,4.657,.292,3.61,.292);
  g.box('steel',xx,.34,4.657,.413,.62,.444);
  g.box('violet',xx,3.688,4.657,.552,.631,.46);
  g.box('marine',xx-1.118,3.633,4.651,1.716,.51,.18);
  for(const d of [1,-1])g.at(xx-1.118,3.633,4.65,d===1?0:PI,()=>{
   g.text('letter','광화문',0,.045,.098,1.2,.238,.016);
   g.text('letter','Gwanghwamun',0,-.152,.099,1.055,.079,.016);
  });
  for(let i=0;i<4;i++)g.at(xx,3.69,4.657,PI*i*.5,()=>g.text('letter',String(num),0,0,i%2===0?.24:.287,.257,.3,.017));
  g.mark('metroEntrances')
 })
}
g.group('G07_SubwayEntrances',()=>{for(const m of data.subway)entrance(...m)});
g.group('G08_Drainage',()=>g.at(0,-.1,0,0,()=>{
 for(let j=0;j<21;j++){
  const x=2.3+9.75*j,z=12.25+x*.068;
  for(const s of [-1,1]){
   const zz=(s===1?44.3+x*.092:z)+s*2.979;
   if(Math.hypot(x,zz)>201||x>115&&x<147)continue;
   g.at(x,0,zz,.078,()=>{
    g.box('coal',0,.021,0,.696,.027,.411);
    for(let i=0;i<10;i++)g.box('zinc',-.312+i*.069,.041,0,.026,.018,.386)
   })
  }
 }
 for(const [x,z]of [[-30.49,23.48],[-52.31,-22.673],[-66.762,36.24],[-60.32,-134.52],[18.28,13.87],[37.4,45.21],[100,52.15],[-32.32,-78.521],[24.5,-78.522],[108.19,-82.94],[-109.04,-71.524],[-54.887,125.538],[-114.19,45.836]]){
  g.post('coal',x,.019,z,.381,.019,32);
  for(const radius of [.1,.178,.25,.338])g.torus('granite',x,.043,z,radius,.011,'y',28,5);
  for(let i=0;i<5;i++){
   const a=i*PI/5;
   g.at(x,.041,z,a,()=>g.box('darkStone',0,0,0,.633,.007,.022));
  }
 }
}));
accessiblePaving(g,data);
g.counts.radius=200;
g.counts.axis=data.origin;
await write(g);


