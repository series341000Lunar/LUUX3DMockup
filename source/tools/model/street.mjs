/* Road equipment. 1:1 scale. Arm and street-light positions are a visual reconstruction. */
import {readFileSync,writeFileSync} from 'node:fs';
import {Model,PI,TAU,cos,sin,hypot,abs,max,min,sqrt,rng,arc,dist,eachEdge,samples,mix2,lerp,area,clamp} from './mesh.mjs';
import {mat,styles,glazing} from './materials.mjs';
import {guard} from './details.mjs';
import {write} from './write.mjs';
const g=new Model('Streets',styles),rnd=rng(889);
const data=JSON.parse(readFileSync('data/district.json','utf8'));
import {placement} from './clearance.mjs';
const {snap,clear}=placement(data);
const lights=[],signals=[],footings=[];
function footing(type,x=0,z=0){
 const [X,Y,Z,c,s]=g.tr;
 footings.push([type,+(X+c*x-s*z).toFixed(3),+(Z+s*x+c*z).toFixed(3)])
}
function lens(x,y,z,green,scale=1){
 const [X,Y,Z,c,s]=g.tr;
 signals.push([X+c*x-s*z,Y+y,Z+s*x+c*z,-s,c,green?1:0,scale].map(v=>+v.toFixed(4)))
}
function fixture(x,y,z,power){
 const [X,Y,Z,c,s]=g.tr;
 lights.push([X+c*x-s*z,Y+y,Z+s*x+c*z,power].map(v=>Number(v.toFixed(3))));
}
mat('postMetal','#525c61',.43,.46);
mat('postBlack','#31393c',.38,.42);
mat('licorice','#15191b',.58);
mat('reflector','#edeedf',.54);
mat('bikeGreen','#76ab4a',.36,.33);
mat('bikeWhite','#eceee4',.39,.33);
mat('sunshade','#b9c2c1',.34,.47);
mat('pavingGold','#d69e4e',.81);
mat('panelSign','#19615b',.34,.12);
mat('routeBlue','#185993',.42,.24);
mat('lawnLight','#d9d7a5',.55,.04,{emissive:'#ffc768',light:.49});
mat('stop','#81312b',.4,.16);
mat('redGlass','#502824',.34);
mat('greenGlass2','#1a3c38',.36);
mat('brightSteel','#ccd2cc',.39,.57);
mat('statueBronze','#484c43',.48,.54);
mat('statueTrim','#707565',.5,.57);
mat('pedestal','#5c676c',.8);
mat('foamMist','#deece7',.34,0,{alpha:.57,double:true});
function cylinder(m,x,y,z,r,d=0.046,n=20){g.rod(m,[x,y,z],[x,y,z+d],r,r,n)}
function basePole(h,m='postMetal',r=.108){
 footing(h===7.57?'signal':h===7.59?'guide':'lamp');
 g.post('granite',0,.131,0,r*2.19,.206,12);
 g.post(m,0,.312,0,r*1.62,.64,12,r*1.39);
 g.post(m,0,.887,0,r,h-.894,12,r*.703);
 g.post('zinc',0,.935,0,r*1.12,.046,12);
 g.post('zinc',0,h-.12,0,r*.921,.081,12);
}
function speedSign(x,y,z){
 plateBack(x,y,z);
 cylinder('red',x,y,z,.456,.097,40);cylinder('reflector',x,y,z+.077,.377,.04,40);
 g.text('blackIron','50',x,y,z+.119,.506,.35,.014)
}
function plateBack(x,y,z){
 cylinder('zinc',x,y,z-.038,.463,.039,40);
 for(const d of [-1,1]){
  g.box('postMetal',x,y+d*.172,z-.061,.683,.041,.044);
  g.box('zinc',x,y+d*.172,z-.081,.096,.101,.048)
 }
}
function laneMarker(x,y,z,bus){
 plateBack(x,y,z);
 cylinder(bus?'routeBlue':'red',x,y,z,.449,.044,40);
 if(bus){
  g.torus('reflector',x,y,z+.043,.413,.018,'z',40,6);
  g.box('letter',x,y+.023,z+.061,.439,.45,.037);
  g.box('routeBlue',x,y+.055,z+.089,.367,.19,.028);
  g.box('routeBlue',x,y+.2,z+.089,.249,.036,.025);
  for(const s of [-1,1]){
   cylinder('routeBlue',x+s*.152,y-.114,z+.086,.043,.029,12);
   g.box('letter',x+s*.154,y-.216,z+.07,.061,.102,.023)
  }
 }else{
  cylinder('reflector',x,y,z+.043,.357,.033,40);
  g.box('postBlack',x+.104,y-.041,z+.088,.071,.331,.021);
  g.box('postBlack',x-.004,y+.096,z+.088,.246,.082,.022);
  g.tri('postBlack',[x-.099,y+.22,z+.105],[x-.279,y+.096,z+.105],[x-.099,y-.028,z+.105]);
  g.rod('red',[x-.266,y+.266,z+.123],[x+.266,y-.266,z+.123],.036,.036,10)
 }
}
function streetName(x,y,z,text,en='',length=2.38){
 g.box('steel',x,y,z,length+.058,.594,.09);
 g.box('routeBlue',x,y,z+.036,length,.54,.07);
 g.text('letter',text,x,y+.069,z+.08,min(length*.74,text.length*.285),.254,.016);
 if(en)g.text('reflector',en,x,y-.143,z+.079,min(length*.826,en.length*.084),.086,.008)
}
function signal(w,dir,name,en,green=false){
 const m='postMetal';
 basePole(7.57,m,.149);
 g.rod(m,[0,6.24,0],[w*dir,6.24,0],.116,.059,14);
 g.rod('postBlack',[0,7.407,0],[w*dir*.86,6.238,0],.018,.018,7);
 g.rod('zinc',[0,7.25,0],[w*dir*.39,6.244,0],.014,.014,6);
 g.rod('postMetal',[0,7.52,0],[0,7.679,0],.118,.1,10);
 for(const t of (w>10?[.384,.89]:[.78])){
  const x=dir*w*t;
  g.box('postBlack',x,5.753,.049,1.886,.505,.271);
  g.box('licorice',x,5.733,.183,1.824,.454,.025);
  for(const dx of [-.636,.636])g.box('postMetal',x+dx,6.095,.015,.095,.476,.088);
  for(let j=0;j<4;j++){
   const xx=x+(j-1.5)*.45;
   cylinder('postMetal',xx,5.75,.191,.202,.025);
   cylinder(j===0?(green?'redGlass':'redLight'):j===3?(green?'greenLight':'greenGlass2'):'void',xx,5.75,.216,.157,.04);
   if(j===(green?3:0))lens(xx,5.75,.31,green);
   for(let i=0;i<6;i++){
    const a=i*PI/6,b=(i+1)*PI/6;
    const p=(t,z)=>[xx+.184*cos(t),5.75+.184*sin(t),z];
    g.quad('licorice',p(a,.212),p(b,.212),p(b,.472),p(a,.472));
    g.quad('coal',p(a,.472),p(b,.472),p(b,.212),p(a,.212));
   }
  }
  g.mark('signalHeads')
 }
 g.box('coal',.22*dir,2.909,.12,.345,.882,.21);
 for(const [y,color]of [[3.109,green?'redLight':'redGlass'],[2.719,green?'greenGlass2':'greenLight']])cylinder(color,.22*dir,y,.216,.137);
 lens(.22*dir,green?3.109:2.719,.305,!green,.706);
 g.box('steelDark',0,1.218,.048,.384,.549,.31);
 g.box('trafficYellow',0,1.306,.202,.161,.193,.049);
 if(name)streetName(1.34*dir,4.52,.057,name,en);
 if(!name&&w>10){
  for(const [d,bus]of [[w*.198,false],[w*.645,true]]){
   g.box('postMetal',d*dir,6.05,.003,.072,.49,.077);
   laneMarker(d*dir,5.833,.081,bus)
  }
 }else speedSign(2.015*dir,5.667,.047)
}
function light(h,arm=2.736,both=false){
 basePole(h,'postMetal',h<7?.082:.118);
 g.post('postBlack',0,h-.298,0,.097,.316,10);
 const sides=both?[-1,1]:[1];
 for(const s of sides){
  g.pipe('postMetal',[[0,h-.68,0],[.394*s,h-.37,0],[1.75*s,h-.109,0],[s*arm,h,0]],.057,7,9);
  g.rod('postMetal',[0,h-1.354,0],[arm*.661*s,h-.157,0],.028,.028,7);
  g.ball('zinc',s*arm,h,0,.508,.152,.214,10);
  g.box('lamp',s*arm,h-.088,0,.684,.086,.274)
  fixture(s*arm,h-.13,0,1);
 }
 g.mark('lamps')
}
function wayfinding(title1,title2,road1,road2,dir=1){
 basePole(7.59,'postMetal',.159);
 g.rod('zinc',[0,6.733,0],[dir*8.31,6.733,0],.096,.096,12);
 g.rod('postMetal',[0,7.511,0],[dir*6.711,6.706,0],.038,.038,8);
 for(let j=0;j<2;j++){
  const x=(dir===1?2.476:-6.435)+j*3.959;
  g.box('steel',x,6.143,0,4.056,1.593,.135);
  g.box('reflector',x,6.143,.083,3.937,1.498,.039);
  g.box('panelSign',x,6.143,.106,3.856,1.412,.024);
  g.text('letter',j?title2:title1,x+.249,6.277,.138,2.069,.482,.015);
  g.text('reflector',j?road2:road1,x+.249,5.831,.144,2.27,.204,.013);
  const xx=x-1.369;
  g.box('letter',xx,6.047,.151,.106,.614,.021);
  g.tri('letter',[xx-.23,6.226,.162],[xx+.23,6.226,.162],[xx,6.596,.162]);
  if(j){
   g.box('letter',xx+.153,6.01,.157,.237,.109,.023);
   g.tri('letter',[xx+.27,5.834,.164],[xx+.559,6.023,.164],[xx+.27,6.194,.164])
  }
 }
 g.mark('wayfindingGantries')
}
g.group('S01_Intersection_Signals',()=>{
 const sig=[
  [-42.016,-57.29,.0,14.9,-1,'세종대로','Sejong-daero',1],
  [-71.19,-109.35,PI,14.3,-1,'세종대로','Sejong-daero',1],
  [-83.15,-64.95,PI/2,14.05,-1,'새문안로','Saemunan-ro',0],
  [-33.29,-96.2,-PI/2,13.2,-1,'종로','Jong-ro',0],
  [-39.22,-102.21,0,11.09,-1,'','',0],[-74.62,-61.85,PI,13.28,-1,'','',0],
  [-42.46,6.37,0,13.89,-1,'청계천로','Cheonggyecheon-ro',1],
  [-78.44,41.07,PI,12.29,-1,'청계광장','Cheonggye Plaza',1],
  [-12.37,16.416,-PI/2-.074,6.84,1,'청계천로','Cheonggyecheon-ro',0],
  [-24.52,37.35,PI/2+.068,6.6,1,'청계천로','Cheonggyecheon-ro',0],
  [125.94,25.56,-PI/2+.057,7.31,1,'무교로','Mugyo-ro',1],
  [115.36,50.12,PI/2+.078,7.57,1,'청계천로','Cheonggyecheon-ro',1],
  [125.41,71.24,.045,7.986,1,'무교로','Mugyo-ro',0],
  [148.6,26.63,-PI/2+.093,7.45,1,'청계천로','Cheonggyecheon-ro',1],
  [116.28,-65.06,PI/2,13.82,-1,'종로','Jong-ro',1],
  [164.38,-95.99,-PI/2,14.09,1,'종로','Jong-ro',1],
  [-73.584,151.13,PI,12.68,-1,'세종대로','Sejong-daero',0],
  [-41.619,169.33,0,13.691,-1,'세종대로','Sejong-daero',0]
 ];
 for(const [x,z,a,...args]of sig){
  const p=snap(x,z,3.71,.429,1.514,1.5);
  if(!p)throw Error('Missing footway at signal '+x+','+z);
  g.at(p[0],0,p[1],a,()=>signal(...args))
 }
 g.at(-42.31,0,69.11,-.009,()=>wayfinding('광화문','종로','Gwanghwamun','Jongno',-1));
 g.at(-69.84,0,-136.13,PI+.03,()=>wayfinding('시청','서대문','City Hall','Seodaemun',-1));
 g.at(42.1,0,-81.23,-PI/2,()=>wayfinding('서대문','광화문','Seodaemun','Gwanghwamun'));
 g.at(-120.02,0,-80.136,PI/2,()=>wayfinding('종로','시청','Jongno','City Hall'));
});

function safePole(x,z,dist=1.52){
 return !data.trees.some(([tx,tz])=>hypot(x-tx,z-tz)<dist)
}
g.group('S02_Lighting',()=>{
 const line=(a,b,n,h,angle,both=false)=>{
  for(let i=0;i<n;i++){
   let u=(i+.37)/n;
   let [x,z]=mix2(a,b,u);
   if(!safePole(x,z,2.31)){[x,z]=mix2(a,b,u+.145/n)}
   const p=snap(x,z,5.73,.411,1.896,1.92);
   if(p&&hypot(...p)<199.75)g.at(p[0],0,p[1],angle,()=>light(h,h<7?1.88:2.79,both))
  }
 };
 line([-81.09,-39],[-79.59,85],7,10.22,0);
 line([-81.48,108],[-79.74,178],4,10.21,.04);
 line([-42.07,-53],[-42.63,-14],2,10.21,PI);
 line([-41.99,65.71],[-41.36,147],4,10.57,PI);
 line([-71.26,-110.4],[-67.73,-184],4,10.44,.02);
 line([-40.18,-112],[-36.01,-186],4,10.44,PI);
 line([-164,-95.69],[-93,-96.52],4,9.58,PI/2);
 line([-166.11,-60.1],[-100.3,-55.9],3,10.27,-PI/2);
 line([-28,-96.92],[163,-95.49],9,10.3,PI/2);
 line([-23,-65.546],[160,-64.61],8,10.3,-PI/2);
 line([-8.99,6.61],[125,14.78],7,7.18,PI/2);
 line([-8.12,49.6],[120,59.69],7,7.16,-PI/2);
 line([19,19.44],[115,25.5],7,5.97,-PI/2);
 line([15.24,39.97],[113.26,49.17],6,5.76,PI/2);
 line([149,15.872],[195,20.37],3,7.81,PI/2);
 line([150,63.48],[182,66.12],2,7.81,-PI/2);
 line([127.62,5.92],[130.9,-58.76],3,8.03,0);
 line([124.26,73.28],[121.89,146.37],3,8.03,0);
});
function seat(x,z,a,width=2.46,back=true){
 g.at(x,.17,z,a,()=>{
  for(const s of [-1,1])g.box('granite',width*.339*s,.199,0,.263,.398,.558);
  for(let j=-2;j<=2;j++)g.box('wood',0,.471,j*.11,width,.114,.093,j%2===0?.88:1);
  if(back){
   for(let j=0;j<3;j++)g.box('wood',0,.685+j*.114,-.287,width,.091,.074,.93);
   for(const s of [-1,1])g.box('ash',width*.36*s,.73,-.343,.076,.54,.057);
  }
 });
 g.mark('benches')
}
function shelter(x,z,a,tag,num,median=false){
 g.at(x,0,z,a,()=>{
  if(median){
   g.box('concrete',0,.071,0,11.06,.202,2.486);
   g.box('trafficYellow',0,.184,.811,10.43,.019,.298);
   for(const dx of [-1,1]){
    g.box('trafficYellow',dx*5.285,.305,-.073,.2,.314,2.014);
    g.post('postMetal',dx*5.27,.24,0,.076,1.534,8)
   }
  }
  for(const s of [-1,1]){
   g.box('steelDark',3.982*s,1.571,-.713,.17,2.813,.173);
   g.box('steelDark',3.982*s,1.571,.529,.114,2.813,.185);
   g.box('glassClear',3.982*s,1.483,-.076,.039,2.437,1.205);
   g.box('ash',2.392*s,1.571,-.714,.164,2.813,.172);
   g.box('balustrade',3.185*s,1.502,-.716,1.491,2.437,.034);
   g.box('coal',3.22*s,1.621,-.592,1.219,1.816,.143);
   g.box('reflector',3.22*s,1.638,-.489,1.109,1.687,.068);
   for(let j=0;j<13;j++)g.box(j%4===2?'routeBlue':'zinc',3.22*s,2.345-j*.113,-.436,.899,.023,.035);
  }
  g.box('balustrade',0,1.581,-.716,4.68,2.5,.029);
  g.box('steelDark',0,2.974,0,8.4,.204,2.341);
  g.box('sunshade',0,3.101,0,8.51,.076,2.46);
  g.box('lamp',0,2.859,.154,6.799,.049,.217);
  for(const u of [-2.25,0,2.25])fixture(u,2.822,.24,.55);
  g.box('marine',0,2.784,1.111,8.119,.412,.181);
  g.text('letter',tag,0,2.791,1.216,Math.min(5,tag.length*.292),.211,.014);
  g.box('routeBlue',-3.48,2.789,1.214,1.042,.378,.029);
  g.text('letter',String(num),-3.481,2.792,1.25,.721,.223,.014);
  for(const dx of [-1.04,1.04])seat(dx,-.239,0,1.94,false);
  g.box('void',.06,2.31,-.54,2.576,.632,.154);
  for(let k=0;k<3;k++)for(let j=0;j<8;j++)g.box(j===7?'greenLight':'safety',-.966+j*.278,2.497-k*.171,-.455,.169,.059,.017);
  g.post('postMetal',4.561,.11,.366,.079,2.982,12);
  g.box('routeBlue',4.56,2.87,.371,.619,.694,.141);
  g.text('letter','BUS',4.56,2.871,.468,.461,.182,.022);
 });
 g.mark('busShelters')
}
g.group('S03_PublicTransport',()=>{
 shelter(-81.823,-2.071,-PI/2,'광화문역',5);
 shelter(-79.726,68.57,-PI/2,'광화문',1);
 shelter(-79.914,82.778,-PI/2,'광화문',2);
 shelter(-39.931,117.51,PI/2,'청계광장',3);
 shelter(-104,-80.69,.002,'광화문역',4,true);
 shelter(-4.5,-81.177,PI,'광화문역',6,true);
 shelter(146.11,-80.416,.006,'종로',7,true);
 shelter(-166.64,-56.2,PI,'광화문역',8);
 for(let i=0;i<7;i++){
  seat(-85.44,3.121+i*5.35,PI*.496,2.643);
  seat(-39.44,73.76+i*4.55,PI*.491,2.19);
 }
 for(let j=0;j<5;j++)seat(12.43+j*9.86,23.61+j*.843,.08,2.5,false);
 for(let j=0;j<5;j++)seat(-33.692+j*.309,-122.781-j*12.872,PI/2,2.36);
 for(let j=0;j<8;j++)seat(-83.79,-112.098-j*5.263,PI/2,2.69);
});
function bollard(x,z,h=.811){
 const pt=snap(x,z,.89,.235,1.49,1.107);
 if(!pt)return;
 [x,z]=pt;
 footing('bollard',x,z);
 g.post('rail',x,.114,z,.094,h,10,.07);
 g.post('reflector',x,h+.041,z,.078,.073,10);
 g.post('coal',x,h+.102,z,.077,.037,10,.06)
}
function fence(a,b){
 const n=Math.ceil(dist(a,b)/.408);
 let first=null;
 for(let i=0;i<=n+1;i++){
  const [x,z]=mix2(a,b,i/n);
  if(i<=n&&clear(x,z,.166,1.451,.385)){
   if(first===null)first=i;
  }else if(first!==null){
   if(i-first>3)railSection(mix2(a,b,first/n),mix2(a,b,(i-1)/n));
   first=null;
  }
 }
}
function railSection(a,b){
 g.wall(a,b,l=>{
  const n=max(1,Math.round(l/1.835)),s=l/n;
  for(let i=0;i<=n;i++){
   footing('rail',i*s,0);
   g.post('postBlack',i*s,.152,0,.049,.905,8);
   g.ball('zinc',i*s,1.09,0,.062,.069,.062,6);
  }
  for(const y of [.405,.91,1.041])g.rod('steelDark',[0,y,0],[l,y,0],.026,.026,6);
  for(let i=0;i<n;i++){
   const x=i*s;
   for(let k=0;k<4;k++)g.box('postBlack',x+.192+k*.403,.69,0,.025,.586,.033)
  }
 })
}
function bike(x,z,a){
 g.at(x,.18,z,a,()=>{
  for(const s of [-1,1]){
   g.torus('coal',s*.498,.356,0,.332,.028,'z',24,6);
   g.torus('bikeGreen',s*.498,.356,0,.284,.014,'z',24,4);
   for(let j=0;j<5;j++){
    const t=j*PI/5;
    g.rod('steel',[s*.498+.31*cos(t),.356+.31*sin(t),0],[s*.498-.31*cos(t),.356-.31*sin(t),0],.005,.005,4)
   }
  }
  const bars=[[-.49,.36,-.179,.815],[-.49,.35,-.026,.311],[-.177,.85,-.012,.327],[-.01,.32,.347,.632],[-.11,.649,.336,.727],[.497,.36,.249,1.146]];
  for(const [x1,y1,x2,y2]of bars)g.rod('bikeWhite',[x1,y1,0],[x2,y2,0],.026,.026,6);
  g.box('coal',-.18,.886,0,.251,.071,.151);
  g.rod('coal',[.25,1.14,-.219],[.25,1.14,.224],.021,.021,6);
  g.box('bikeGreen',.456,.903,0,.241,.199,.266);
  g.box('steelDark',.456,1.016,0,.236,.034,.279);
 });
 g.mark('bikes')
}
g.group('S04_Kerbside',()=>{
 for(let j=0;j<14;j++)bollard(-16.48+j*4.289,5.336+j*.336);
 for(let j=0;j<11;j++)bollard(-27.832+j*2.171,-61.893+j*.012);
 for(let j=0;j<15;j++)bollard(-23.43+j*4.69,15.94+j*.432);
 for(let j=0;j<24;j++)bollard(-42.621,-38.339+1.375*j);
 for(let j=0;j<6;j++)bollard(-111.02+j*2.61,-97.67);
 for(let j=0;j<7;j++){
  const z=-48.71+.946*j;
  g.pipe('steel',[[-35.8,.181,z],[-35.783,.83,z],[-35.481,.977,z],[-35.13,.81,z],[-35.12,.15,z]],.027,7,14);
  if(j!==4)bike(-35.561,z,.172+rnd()*.09);
 }
 for(let j=0;j<12;j++)bike(-85.13,48.92+j*1.063,PI+.178);
 fence([-22.1,-64.95],[48.241,-65.17]);
 fence([-80.62,-36.831],[-80.423,-8.592]);
 fence([-80.211,4.287],[-78.565,39.811]);
 fence([-42.33,70.657],[-41.69,106.881]);
 fence([-40.946,-109.981],[-37.639,-174.63]);
 fence([18.96,-96.74],[61.703,-96.209]);
 for(const [u,v]of [[-36,-8],[-28.4,-59.141],[-36.34,-26.36],[-17.878,16.42],[46.759,21.492],[87.63,24.21],[-82.16,-25.94],[-84.28,15.94],[-79.35,125.71],[-27.4,-106.64]]){
  const p=snap(u,v,2.45,.55,1.636,1.336);
  if(!p)continue;
  const [x,z]=p;
  footing('bin',x,z);
  g.post('granite',x,.169,z,.387,.185,12);
  g.post('rail',x,.347,z,.291,.691,16,.367);
  g.post('coal',x,1.04,z,.293,.019,16);
  g.torus('zinc',x,1.056,z,.331,.043,'y',16,6);
 }
});

function monument(){
 const M='statueBronze',T='statueTrim';
 g.at(-74.69,.173,-165.41,.036,()=>{
  for(let i=0;i<5;i++)g.box('granite',0,.131+i*.235,0,9.16-i*.71,.253,8.46-.668*i);
  g.box('pedestal',0,1.39,0,6.54,.47,6.134);
  g.box('darkStone',0,1.71,0,5.84,.181,5.391);
  for(let j=0;j<13;j++){
   const w=5.27-j*.094,t=4.733-j*.085;
   g.box('pedestal',0,2.114+j*.627,0,w,.622,t,.83+.15*rnd());
  }
  g.box('darkStone',0,10.042,0,4.741,.28,4.536);
  g.box('statueTrim',0,10.332,0,4.458,.337,4.182);
  for(const s of [-1,1]){
   g.ball(M,s*.517,10.667,.144,.393,.215,.661,12);
   g.rod(M,[s*.534,10.716,0],[s*.441,13.283,.017],.289,.443,18);
   g.ball(M,s*.854,14.512,.05,.41,.422,.558,16);
   g.rod(M,[s*.904,14.512,.074],[s*.877,13.465,.272],.357,.298,20);
   g.rod(M,[s*.874,13.499,.29],[s*.849,12.95,.596],.26,.207,16);
   g.ball(T,s*.848,12.841,.604,.195,.277,.204,12);
  }
  const profile=[[11.13,1.196,.795],[11.39,1.283,.821],[11.738,1.179,.793],[12.973,.872,.572],[13.247,.778,.594],[14.64,.992,.557],[14.945,.68,.471],[15.21,.38,.375]];
  for(let j=0;j<profile.length-1;j++)for(let i=0;i<64;i++){
   const p=(i,j)=>{
    const [y,w,d]=profile[j],a=i*TAU/64;
    const wave=1+.05*sin(a*13+j*.083);
    return [w*wave*cos(a),y+.047*cos(a*4+j),d*wave*sin(a)]
   };
   g.quad(M,p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j));
   if(j===3||j===0)g.rod(T,p(i,j+1),p(i+1,j+1),.052,.055,6);
  }
  for(let j=0;j<4;j++)for(let i=0;i<9;i++){
   const a=i*TAU/9;g.ball('statueTrim',(.9+.08*j)*cos(a),13.19+.37*j,(.592+.019*j)*sin(a),.053,.054,.053,6);
  }
  g.rod(T,[0,14.87,0],[0,15.498,0],.383,.322,20);
  g.ball(M,0,15.59,.02,.442,.61,.448,18);
  g.ball(T,0,15.575,.454,.076,.149,.091,10);
  g.rod(M,[0,14.642,.431],[0,15.425,.373],.058,.288,18);
  g.ball(M,0,16.024,-.053,.582,.566,.54,20);
  g.post(T,0,15.973,-.017,.674,.079,32);
  g.post(M,0,16.407,-.017,.13,.459,14,.054);
  g.ball(T,0,16.881,-.017,.102,.126,.102);
  for(const s of [-1,1])g.ball(M,s*.441,15.496,-.033,.125,.579,.294,12);
  g.box('darkStone',0,5.953,2.439,1.33,6.239,.16);
  for(const [i,ch]of [...'충무공이순신'].entries())g.text('brass',ch,0,8.258-i*.894,2.53,.67,.72,.047,{font:'serif'});
  for(let j=0;j<5;j++)g.tile('granite',-3.422,-.001,7.761+j*5.76,19.04,.212);
  for(let k=0;k<6;k++)for(let i=0;i<12;i++){
   const x=-11.16+.896*i,z=6.645+k*1.473;
   const h=.251+1.026*(.5+.5*sin(i*.751+k*.736));
   g.post('steel',x,.017,z,.106,.065,10);
   g.post('foamMist',x,.085,z,.028,h,6,.013);
   g.ball('mist',x,.075+h,z,.052,.083,.049,6)
  }
 })
}
g.group('S05_Gwanghwamun',()=>{
 monument();
 // Road origin marker near the west side of Sejong-daero.
 g.at(-100.71,.172,73.72,0,()=>{
  g.post('granite',0,0,0,2.191,.203,48);
  g.torus('brass',0,.215,0,1.861,.041,'y',48,6);
  for(let i=0;i<16;i++)g.at(0,.214,0,i*TAU/16,()=>g.tile('brass',1.634,.021,0,.285,.023));
  g.post('bronze',0,.214,0,.489,1.56,8,.332);
  g.ball('gold',0,1.841,0,.382,.195,.382,14)
 });
});
writeFileSync('src/fixtures.json',JSON.stringify(lights));
writeFileSync('src/signals.json',JSON.stringify(signals));
writeFileSync('checks/street-xy.json',JSON.stringify(footings));
await write(g,{occlusion:{radius:1.45,passes:22,strength:.529}});


