import {readFileSync} from 'node:fs';
import {Model,PI,TAU,cos,sin,hypot,abs,min,max,sqrt,rng,arc,dist,eachEdge,samples,mix2,lerp,clamp} from './mesh.mjs';
import {mat,styles} from './materials.mjs';
import {guard} from './details.mjs';
import {write} from './write.mjs';
const g=new Model('Stream',styles),rnd=rng(2005);
const axis=JSON.parse(readFileSync('data/district.json','utf8')).water.axis;
const deckLevel=.16,walkY=-3.52,waterY=-3.85;
const terminus=z=>132.8519-.15052*z;
const lip=s=>s*9.75;
const end=132.85;
mat('basalt','#67645c',.89);
mat('paverEdge','#82807e',.91);
mat('wetStone','#746e61',.55);
mat('boulder','#969181',.84);
mat('fountain','#5baaa8',.19,.21,{water:true,double:true});
mat('bridge','#c2beb2',.86);
mat('footway','#b9b1a5',.87);
mat('bridgeTrim','#938b7c',.87);
mat('riverLeaf','#678341',.81,0,{double:true,leaf:true});
mat('anodized','#566261',.46,.34);
mat('foamMist','#deece7',.34,0,{alpha:.57,double:true});
mat('pebble','#ada997',.9);
mat('coilRed','#c92140',.42,.18);
mat('coilBlue','#1452a2',.42,.23);
mat('coilInside','#f6ce43',.6,.09,{double:true});
function ledge(z,lo,hi){
 const length=hi-lo,sign=z<0?-1:1;
 g.box('darkStone',(hi+lo)*.5,-1.917,z-sign*.136,length,4.04,.291);
 for(let j=0;j<10;j++){
  const y=-3.838+j*.395;
  let x=lo;
  while(hi-x>.012){
   const dx=Math.min(hi-x,rnd()*.58+(x===lo&&j%2?.33:.839));
   g.box(j<2?'wetStone':(j===8?'granite':'boulder'),x+dx*.5,y+.185,z-sign*(.278+rnd()*.037),dx-.012,.381,.139,.69+.306*rnd());
   x+=dx;
  }
 }
 g.box('bridgeTrim',(hi+lo)*.5,.167,z-sign*.134,length,.213,.576);
 for(let i=0;i<length-1;i+=1.3)g.box('bridge',(lo+i)+.644,.284,z-sign*.116,min(1.284,length-i),.081,.644);
 for(let i=lo+1.5;i<hi;i+=4.86){
  g.box('coal',i,-.38,z-sign*.407,.504,.124,.06);
  g.box('lamp',i,-.402,z-sign*.443,.435,.055,.038)
 }
}
function screenFence(u,v,z){
 const n=Math.max(1,Math.round((v-u)/1.64)),w=(v-u)/n;
 for(let i=0;i<=n;i++){
  const x=u+w*i;
  g.box('zinc',x,.766,z,.095,1.019,.117);
  g.box('granite',x,.371,z,.205,.15,.205);
  if(i===n)break;
  for(const dy of [.499,.907,1.129])g.rod('steel',[x,dy,z],[x+w,dy,z],.02,.02,8);
  for(let k=0;k<6;k++)g.post('rail',x+(k+.5)*w/6,.51,z,.015,.607,6);
 }
 g.rod('steel',[u,1.273,z],[v,1.273,z],.058,.058,12)
}
const edgeZ=(x,side)=>side*(5.17+.399*sin(.091*x+.85*side)+.237*sin(x*.33+side*1.67)+.062*cos(.81*x));
function banks(){
 g.group('C01_RetainingWalls',()=>{
  for(const s of [-1,1]){
   const z=lip(s);
   ledge(z,s>0?-49.3:0,terminus(z));
   if(s===1)screenFence(-48.55,51.73,z+.23);
   else {screenFence(.21,7.24,z-.23);screenFence(16.1,51.73,z-.23)}
   screenFence(79.79,terminus(z)-.34,z+s*.23);
   // Top of the waterway and edge facing the plaza.
   const a=s===1?6.59:9.75;
   g.box('bridge',-.17,.233,a*s*.555,.35,.167,a*.87);
  }
  const shelf=[[0,-9.75],[terminus(-9.75),-9.75],[terminus(9.75),9.75],[0,9.75]];
  g.slab('inset',shelf,-6.63,2.487,1,'shore',2.25);
  g.slab('granite',shelf,-4.144,.137,1,'shore',2.25);
  g.quad('teal',[terminus(9.75),-4.009,9.75],[terminus(-9.75),-4.009,-9.75],[terminus(-9.75),waterY,-9.75],[terminus(9.75),waterY,9.75]);
 });
 g.group('C02_Promenades',()=>{
  for(const s of [-1,1]){
   const n=108,pts=[];
   for(let i=0;i<=n;i++){
    let x=lerp(2.48,terminus(s*5),i/n);
    const z=edgeZ(x,s);
    if(i===n)x=terminus(z);
    pts.push([x,z]);
   }
   const polygon=[[2.48,9.734*s],[terminus(9.734*s),9.734*s],...pts.reverse()];
   pts.reverse();
   g.slab('wetStone',polygon,-4.02,.5,1,'pavement',5.75);
   eachEdge(pts,(a,b,i)=>{
    const n=Math.max(1,Math.round(dist(a,b)/.619));
    for(let j=0;j<n;j++){
     g.wall(mix2(a,b,j/n),mix2(a,b,(j+1)/n),w=>{
      const h=.396+rnd()*.131;
      g.box(i%3?'granite':'paleRock',w/2,walkY-h/2+.024,s*.166,w-.012,h,.428,.7+rnd()*.28);
      g.box('wetStone',w/2,-3.902,-s*(.051+rnd()*.2),w*.945,.255,.407,.73+.26*rnd());
     });
    }
   });
   for(let k=4;k<128;k+=2.86){
    const y=walkY+.012,z=edgeZ(k,s)+s*.73;
    g.tile('paverEdge',k,y,(z+9.258*s)/2,.032,abs(z-9.258*s));
   }
   for(let pass=0;pass<10;pass++){
    let x=6+rnd()*118;if(x>48&&x<84)continue;
    for(let i=0;i<20;i++){
     const tx=x-.49+rnd()*4.6,tz=edgeZ(tx,s)+s*(.32+rnd()*.6);
     const h=.15+.11*rnd();
     g.ball('boulder',tx,walkY+.012,tz,.222+rnd()*.32,h,.146+rnd()*.21,8,.55+.37*rnd());
     for(let j=0;j<9;j++){
      const a=j*TAU/9+.258*rnd(),l=.33+.52*rnd();
      g.tri('riverLeaf',[tx-.029,walkY,tz],[tx+.051,walkY,tz-.019],[tx+l*.53*cos(a),walkY+l,tz+l*.39*sin(a)],.52+.43*rnd())
     }
    }
   }
  }
  for(const x of [21.5,88.73]){
   const a=edgeZ(x,-1),b=edgeZ(x,1),n=Math.round((b-a)/.848);
   for(let j=0;j<n;j++)g.at(x+.102*sin(j*1.91),waterY,lerp(a,b,(j+.5)/n),rnd()*.083,()=>{
    const t=.726+rnd()*.237;
    g.roundBox('darkStone',0,.045,0,.973,.469,(b-a)/n*.799,.058,1,t);
    g.box('granite',0,.278,0,.883,.038,(b-a)/n*.723,t);
    for(let k=-2;k<=2;k++)g.box('wetStone',-.36,.297,k*.104,.117,.008,.022)
   })
  }
  // South ramp follows the lowered channel over roughly fifty metres.
  const slope=x=>lerp(.163,walkY,clamp((x+49.3)/55.6,0,1));
  for(let i=0;i<45;i++){
   const a=lerp(-49.3,6.3,i/45),b=lerp(-49.3,6.3,(i+1)/45),z0=6.56,z1=9.58;
   g.quad('plaza',[a,slope(a),z1],[b,slope(b),z1],[b,slope(b),z0],[a,slope(a),z0],[[a/7,.5],[b/7,.5],[b/7,0],[a/7,0]]);
   g.quad('granite',[a,-4.19,z0],[a,slope(a),z0],[b,slope(b),z0],[b,-4.19,z0]);
   if(b<=.25)g.box('gRock',(a+b)/2,-1.71,6.658,b-a,.16+3.68,.191);
   if(i<43)for(const z of [6.849,9.18]){
    g.post('steel',a,slope(a),z,.031,.867,8);
    g.rod('alu',[a,slope(a)+.864,z],[b,slope(b)+.864,z],.038,.038,9);
   }
  }
  screenFence(-48.89,.023,6.412);
  // Stone access stair along the north bank.
  for(let i=0;i<24;i++){
   const x=7.25+i*.337,y=.16-(i+1)*3.68/24;
   g.box('concrete',x,(walkY+y)/2-.085,-8.226,.351,y-walkY+.165,2.72,.83+rnd()*.16);
   g.box('stone',x+.131,y+.009,-8.225,.075,.026,2.717)
  }
  g.box('granite',5.107,-1.732,-8.23,3.961,3.783,2.86);
  for(const z of [-9.378,-7.044]){
   g.rod('steel',[7.14,1.062,z],[15.34,walkY+.885,z],.057,.057,12);
   for(let i=0;i<=8;i++)g.post('steel',7.2+i*1.012,.026-i*.455,z,.036,.997,10)
  }
 })
}

function cascade(x,top,bottom,w){
 const profile=samples(14,t=>[x+.29*t+.39*Math.sqrt(t),lerp(top,bottom,t*t)]);
 for(let j=0;j<profile.length-1;j++){
  const [x1,y1]=profile[j],[x2,y2]=profile[j+1];
  g.quad('rapids',[x1,y1,-w/2],[x1,y1,w/2],[x2,y2,w/2],[x2,y2,-w/2]);
 }
 for(let k=0;k<202;k++){
  const z=(rnd()-.5)*w,mid=x+.25+rnd()*.21,far=mid+.168+rnd()*.47;
  g.pipe(k%4===0?'foam':'foamMist',[[x-.202,top+.022,z],[x+.07,top+.032,z],[mid,top-.28,z],[far,bottom+.103,z+.066*rnd()]],.009+.022*rnd(),4,6);
 }
 for(let i=0;i<172;i++){
  const z=(rnd()-.5)*(w+.33),rx=x+.38+rnd()*.647;
  g.ball('foam',rx,bottom+.028+rnd()*.095,z,.161+.28*rnd(),.024+.132*rnd(),.078+.186*rnd(),6,.753+.247*rnd());
 }
}
function watercourse(){
 g.group('C03_Stream',()=>{
  const N=221,Z=18;
  const v=g.batch('water'),first=v.p.length/3;
  for(let i=0;i<=N;i++)for(let k=0;k<=Z;k++){
   const z=(k/Z-.5)*13.71,x=lerp(5.18,terminus(z),i/N);
   const height=waterY+.017*sin(3.5*x+sin(5*z))+.012*sin(x*2.337+z*7.79);
   const shade=.63+.29*cos(.3*z)+.047*sin(x*3+z*.7);
   g.vertex(v,[x,height,z],[0,1,0],x*.5,z*.5,shade);
   if(i<N&&k<Z){
    const j=first+i*(Z+1)+k;
    v.t.push(j,j+1,j+Z+2,j,j+Z+2,j+Z+1)
   }
  }
  const coinX=36.55;
  g.post('wetStone',coinX,waterY-.12,.22,1.696,.171,64);
  g.post('water',coinX,waterY+.06,.22,1.43,.037,64);
  for(let i=0;i<4;i++)g.torus(i%2?'gold':'granite',coinX,waterY+.066,.22,.37+i*.445,.078,'y',64,8);
  for(let i=0;i<245;i++){
   const a=rnd()*TAU,r=1.59*sqrt(rnd());
   g.post(i%3===0?'mirror':'brass',coinX+r*cos(a),waterY+.101,.22+r*sin(a),.015+rnd()*.018,.006,6)
  }
  for(let i=0;i<410;i++){
   const x=5.75+rnd()*125,z=(rnd()-.5)*9.869;
   if(x>52&&x<78)continue;
   const w=.048+rnd()*.31;
   g.tri('mist',[x,waterY+.024,z],[x+w*.338,waterY+.029,z+.028],[x+w,waterY+.027,z-.022],.474+rnd()*.44)
  }
 });
 g.group('C04_TwoStageFalls',()=>{
  g.box('wetStone',.571,-1.927,.01,1.43,4.1,19.453);
  g.box('basalt',3.109,-2.986,0,4.66,2.034,13.559);
  g.box('wetStone',.34,.185,0,1.468,.193,12.802);
  g.box('wetStone',3.183,-1.929,0,4.702,.196,12.5);
  g.tile('water',3.33,-1.816,0,4.564,11.041);
  for(const s of [-1,1]){
   for(let i=0;i<10;i++){
    const h=4.24-(i+.46)*.387;
    g.box('granite',1.44+i*.514,-4.01+h*.5,s*6.106,.558,h,1.047,.688+.282*rnd());
   }
   for(let i=0;i<98;i++){
    const x=1.18+rnd()*4.9,dy=Math.max(-3.85,.4-(x-1)*.802);
    g.ball('boulder',x,dy-.283,(6.717+rnd()*.819)*s,.184+.296*rnd(),.274+.352*rnd(),.379+rnd()*.281,8,.535+.371*rnd())
   }
  }
  cascade(1.062,.324,-1.802,11.5);
  cascade(5.471,-1.831,waterY,10.95);
  // The candle fountain is located on the upper plaza.
  g.box('granite',-2.907,.202,0,8.11,.189,12.54);
  g.box('slatePool',-2.895,.291,0,7.954,.067,12.124);
  g.tile('fountain',-2.905,.344,0,7.94,11.668);
  for(const z of [-6.084,6.084]){
   g.box('granite',-2.915,.385,z,8.16,.187,.47);
   g.box('limestone',-2.915,.478,z,8.14,.045,.459)
  }
  for(let j=0;j<8;j++)g.box('stone',-6.921,.376,-5.26+j*1.499,.364,.17,1.463);
  for(let i=-4;i<=4;i++){
   const x=-2.79+Math.sin(i*.735)*.428,z=i*1.084;
   const h=.738+3.46*(1-abs(i*.22));
   g.post('steel',x,.351,z,.126,.061,16);
   g.post('lamp',x,.405,z,.099,.036,16);
   for(let k=0;k<6;k++){
    const a=TAU*k/6;
    const hh=h*(.84+.165*rnd());
    g.pipe('foamMist',samples(7,t=>[x+.227*cos(a)*t,.39+hh*(4*t*(1-t)),z+.239*sin(a)*t]),.018+.017*rnd(),5,11);
   }
   g.ball('foam',x,.379,z,.238,.089,.284,8)
  }
 });
}
mat('slatePool','#314b4f',.55);
function bridge(){
 const lo=52.05,hi=79.55,C=65.8;
 g.group('C05_Mojeongyo_Arch',()=>{
  const base=z=>-.649-1.47*(z/9.75)**2;
  const w=27.5;
  for(let j=0;j<54;j++){
   const z=-9.75+j*19.5/54,q=z+19.5/54;
   const y=base(z),v=base(q);
   g.quad('darkStone',[lo,y,z],[hi,y,z],[hi,v,q],[lo,v,q],null,.74+rnd()*.25);
   g.quad('bridge',[lo,y,z],[lo,v,q],[lo,-.081,q],[lo,-.081,z],null,.768+rnd()*.228);
   g.quad('bridge',[hi,v,q],[hi,y,z],[hi,-.081,z],[hi,-.081,q],null,.733+rnd()*.238);
  }
  g.box('concrete',C,-.236,0,w,.159,19.63);
  for(const s of [-1,1]){
   const x=C+s*w*.5;
   g.box('pavement',x-4.81*s,.024,0,9.719,.269,19.64);
   g.box('granite',x-9.655*s,.064,0,.217,.24,19.614);
   for(let j=0;j<37;j++){
    const a=-9.75+19.5*(j+.017)/37,b=-9.75+19.5*(j+.978)/37;
    const y=base(a),v=base(b);
    g.beam('stone',[x+s*.051,y+.185,a],[x+s*.051,v+.185,b],b-a>.1?.321:.29,.257,.821+rnd()*.179);
    g.beam('bridgeTrim',[x+s*.051,y+.356,a],[x+s*.051,v+.356,b],.037,.277,.91);
    if(j%4===0){
     g.box('steelDark',x-s*.39,y-.059,(a+b)*.5,.438,.101,.158);
     g.box('lamp',x-s*.39,y-.123,(a+b)*.5,.378,.035,.081);
    }
   }
   g.box('bridgeTrim',x,-.133,0,.327,.303,19.81);
   g.box('bridge',x,.085,0,.53,.266,19.77);
   g.at(x,-.269,0,-s*PI/2,()=>{
    g.box('stone',0,0,.248,4.437,.749,.227);
    g.box('bridgeTrim',0,.327,.338,4.524,.065,.182);
    g.text('coal','모전교',-.975,.015,.37,1.436,.338,.044,{font:'serif',spacing:.21});
    g.text('bronze','Mojeongyo',.965,.018,.37,1.674,.213,.026);
   });
   // Rail with granite piers, inset panels and stainless horizontal rails.
   for(let i=0;i<=10;i++){
    const z=-9.75+i*1.95,big=i%5===0;
    const ww=big?.576:.266,h=big?1.11:.893;
    g.box('bridgeTrim',x-.204*s,.256,z,ww+.106,.172,ww+.116);
    g.box('bridge',x-.204*s,.293+h*.5,z,ww,h,ww);
    g.box('stone',x-.204*s,h+.326,z,ww+.115,.117,ww+.123);
    g.box('bridge',x-.204*s,h+.426,z,ww+.033,.091,ww+.042);
    if(big)g.box('lamp',x+s*.099,.87,z,.038,.337,.268);
    if(i===10)continue;
    g.box('bridgeTrim',x-.174*s,.314,z+.975,.272,.205,1.89);
    for(const h of [.441,.726,.996,1.113])g.rod('rail',[x-.218*s,h,z],[x-.218*s,h,z+1.95],.03,.03,10);
    g.box('bridge',x-.212*s,1.19,z+.975,.219,.185,1.891);
    for(let j=0;j<5;j++){
     const zz=z+.445+j*.267;
     g.box('rail',x-.21*s,.736,zz,.045,.739,.043);
     g.box('gold',x-.219*s,.79,zz,.067,.076,.067)
    }
   }
   for(let j=0;j<3;j++){
    const x1=x-s*(3.14+j*2.14);
    g.pipe('zinc',samples(24,t=>[x1,base(t*19.5-9.75)-.02,t*19.5-9.75]),.06,8,30);
   }
  }
 });
 g.counts.archWidth=27.5;g.counts.archSpan=19.5;
}

function spring(){
 // Open helical shell. Axial taper and a periodic bulge describe each whorl,
 // while denser coloured horizontal ribs curl around the shell's axis.
 g.group('C06_Spring',()=>g.at(-1.91,.182,29.02,-.39,()=>{
  g.post('granite',0,0,0,3.851,.21,96);
  g.post('grass',0,.206,0,3.7,.091,96);
  g.ring('granite',0,0,3.593,3.779,.222,.104,0,TAU,96);
  for(let j=0;j<80;j++){
   const a=j*TAU/80;
   g.ball('field',3.437*cos(a),.388,3.437*sin(a),.229,.17+rnd()*.172,.21,8,.71+rnd()*.289)
  }
  const turns=7.35,N=160,M=380;
  const point=(f,t,off=0)=>{
   const a=f*TAU;
   const open=Math.max(0,1-t/.22);
   const hh=19.68*t+Math.pow(open,2)*(.023+4.74*Math.pow(.5+.5*cos(a-.9),2.33));
   const u=hh/19.68,core=turns*(u*.81+.19*u*u)+f;
   const fold=Math.pow(.5+.5*cos(TAU*core),.41);
   const body=(.109+3.1*Math.pow(1-u,.836))*(1-.144*fold);
   const r=body+off;
   const dx=-.27*Math.sin(u*3.74)+.44*u*u;
   return [dx+r*cos(a),.318+hh,r*sin(a)]
  };
  function surf(m,a,b,t,s,off=0,inside=false){
   const v=(u,row)=>clamp((row-50*u)/M,0,1);
   const p=[point(a,v(a,t),off),point(a,v(a,s),off),point(b,v(b,s),off),point(b,v(b,t),off)];
   if(inside)p.reverse();
   g.quad(m,...p)
  }
  for(let j=0;j<M+50;j++){
   const t=j,s=j+1;
   for(let k=0;k<N;k++){
    const a=k/N,b=(k+1)/N;
    if(j+1<=50*a||j>=M+50*b)continue;
    const stripe=(j/5)%2;
    surf(stripe<1?'coilRed':'coilBlue',a,b,t,s);
    if(j<144)surf('coilInside',a,b,t,s,-.093,true);
   }
  }
  for(let k=0;k<N;k++){
   const a=k/N,b=(k+1)/N;
   g.quad('coilInside',point(a,0),point(b,0),point(b,0,-.091),point(a,0,-.091));
  }
  // One smooth ridge reinforces the softer whorl profile.
  const knots=samples(940,t=>{
   const u=.195+.804*t;
   return point(.527-turns*(u*.81+.19*u*u),u,.007)
  });
  g.pipe('coilRed',knots,.053,8,1150);
  g.post('coilInside',.601,19.929,0,.114,.066,32);
  for(let j=0;j<9;j++){
   const a=j*TAU/9;
   g.post('steelDark',3.864*cos(a),.272,3.864*sin(a),.034,.54,10);
  }
  g.mark('publicArtwork')
 }))
}
g.at(axis[0],0,axis[1],axis[2],()=>{banks();watercourse();bridge()});
spring();
g.counts.levelDifference=4.01;
await write(g,{occlusion:{radius:1.37,passes:26,strength:.58}});


