/**
 * Dong-A Media Center. Plan traced by dimensions and bays from the July
 * 2000 issue of KIRA, p.22, checked against the later curtain-wall photographs.
 * Local origin = centre of the circular west atrium. Units are metres.
 */
import { Model,TAU,PI,cos,sin,atan2,min,max,abs,rng,arc,dist,eachEdge,samples,mix2,lerp,clamp } from './mesh.mjs';
import { styles } from './materials.mjs';
import { unit,door,guard,roofCooler,ladder,satellite,ladderRack } from './details.mjs';
import {write} from './write.mjs';
const g=new Model('Donga',styles);
const rnd=rng(1999);
const L=47.75;
const ground=.16;
const drum=6.64;
const curve=x=>7.21+.59*(1-(x/23.875-1)**2);
const rear=[[L,-3.69],[41.82,-3.69],[41.82,-4.76],[43.22,-4.76],[43.22,-9.65],[35.97,-9.65],[35.97,-11.02],[0,-7.18]];
const baseFront=samples(32,t=>[t*L,curve(t*L)]);
const topFront=[[0,curve(0)],...baseFront.slice(1,17),[25.2,7.65],[30.7,6.4],[39.18,6.33],[39.18,curve(39.18)],...baseFront.slice(27)];
const rotunda=arc(0,0,drum,-PI/2,-PI*1.5,64);
const footprint=front=>[...front,...rear,...rotunda];
const roof=footprint(baseFront);
const hh=4.105;
const h5=19.74;
const h22=h5+17*hh;
const officeEnd=h22+4.05;
const floorHeight=i=>h5+i*hh;
const bandMaterials=['spandrel','spandrelLite','bluePanel'];
function bay(w,y,h,profile,i,features={}){
 // Each unit has separate pressure plates, cap, glazing bead, mullion,
 // insulated shadow box, daylight opening and a flush exterior sill.
 const {curved=false,open=false,light=false,glass='sea'}=features;
 const apron=profile==='north'?1.48:1.92;
 const over=h-apron;
 let a=profile==='north'?.051:.065;
 const tone=.68+.3*rnd(),shade=profile==='north'?(.76+.23*rnd()):(.91+.085*rnd());
 g.mark('curtainUnits');
 g.box('gasket',w*.5,y+h*.5,-.112,w+.012,h,.165);
 g.panel(glass,w/2,y+apron+over/2,-.018,w-.05,over-.036,tone);
 if(!curved&&rnd()>.67&&!light){
  const dep=(.09+(.58*rnd()))*over;
  g.panel(profile==='north'?'teal':'greyGlass',w/2,y+h-.032-dep/2,-.009,w-.07,dep,tone*.93);
  g.box('steelDark',w/2,y+h-dep-.03,.002,w-.065,.022,.023);
 }
 if(profile==='east'){
  g.box('bluePanel',w/2,y+apron/2,-.013,w-.045,apron-.02,.049,shade)
 }else{
  g.panel(profile==='north'?'bluePanel':light?'spandrelLite':'spandrel',w/2,y+apron/2,-.008,w-.046,apron-.01,shade);
 }
 g.box('zinc',.006,y+h/2,.025,a+.038,h,.137);
 g.box('alu',.006,y+h/2,.105,a,h,.033);
 g.box('steel',w/2,y+apron,.026,w,.111,.114);
 g.box('alu',w/2,y+apron+.03,.094,w,.035,.047);
 g.box('steel',w/2,y+h-.044,.058,w,.077,.075);
 g.box('steelDark',w/2,y+.041,.031,w,.076,.071);
 if(profile==='south'){
  g.box('alu',w/2,y+1.1,.059,w,.067,.081);
  if(!light)for(let j=0;j<4;j++){
   g.box('zinc',w/2,y+.21+j*.204,.043,w-.065,.038,.074);
   g.box('alu',w/2,y+.228+j*.204,.087,w-.056,.017,.019);
  }
  if(i%3===0)g.box('zinc',w-.125,y+1.98,.072,.081,.19,.087);
 }else if(profile==='north')g.box('glassFrame',w/2,y+.71,.045,w,.038,.082);
 if(open)g.box('void',w/2,y+h-.17,.074,w-.14,.12,.09)
}
function shade(w,y,circular=false,width=1.13){
 // Open grating, cross-brackets, two fascias. The sky remains visible between fins.
 g.mark('sunshades');
 g.box('steelDark',0,y-.032,width*.49,.067,.144,width+.13);
 g.box('alu',0,y+.051,width*.49,.083,.032,width+.15);
 g.box('zinc',w/2,y-.03,width,w+(circular?.17:.036),.135,.086);
 g.box('alu',w/2,y+.028,width+.039,w+(circular?.18:.036),.044,.033);
 for(let i=1;i<=4;i++)g.box(i===4?'alu':'steel',w/2,y+.02,i*width/5,w+(circular?.041*i:.018),.034,width*.136);
 g.beam('steel',[0,y-.25,.045],[0,y-.028,width*.76],.041,.039);
}
function upperStoreys(){
 for(let level=0;level<18;level++){
  const y=floorHeight(level),isTop=level===17;
  const inset=level>=12&&level<=14;
  const h=isTop?4.05:hh;
  const front=inset?topFront:baseFront;
  const screen=level>=1&&level<=15;
  g.group('D01_FloorPlates',()=>{
   g.slab('coal',footprint(front),y-.108,.185,1,'office');
   g.slab('office',footprint(front),y+h-.21,.088,1,'shade');
  });
  g.group('D02_South_CurtainWall',()=>{
   // The upper control rooms step back in three storeys behind the shade line.
   let count=0;
   function side(a,b,exposed){
    const panels=max(1,Math.round(dist(a,b)/1.47));
    for(let i=0;i<panels;i++){
     const A=mix2(a,b,i/panels),B=mix2(a,b,(i+1)/panels);
     g.wall(A,B,w=>{
      bay(w,y,h,'south',count++,{light:level>=16,glass:level>=16?'cloud':'storm'});
      if(exposed&&(!screen||A[0]>25.05))shade(w,y);
     });
    }
   }
   eachEdge(front,(a,b,i)=>side(a,b,!(inset&&a[0]>23.5&&a[0]<39.18)));
   g.box('alu',L,y+h*.5,curve(L)+.01,.155,h,.22);
   if(inset){
    const line=topFront.filter(p=>p[0]>23.5&&p[0]<=39.18);
    g.path(line,w=>{
     for(let j=0;j<5;j++)g.box('alu',w/2,y+.29+j*.145,.115,w,.028,.126)
    });
   }
  });
  g.group('D03_Rear_Core',()=>{
   // Long diagonal northern face and a folded return at the east stair core.
   const walls=[[L,curve(L)],...rear,[0,-drum]];
   eachEdge(walls,(a,b,i)=>{
    g.wall(a,b,w=>{
     if(i===0||i===1||i===7){
      const n=Math.max(2,Math.round(w/1.47));
      for(let k=0;k<n;k++)g.at(k*w/n,0,0,0,()=>{
       bay(w/n,y,h,i===0?'east':'north',k,{glass:i===0?'storm':'sea'});
       if(i===0)g.box('alu',.014,y+h*.5,.108,.082,h,.21);
      });
      g.box('alu',w-.03,y+h*.5,.041,.135,h,.15)
     }else{
      const n=Math.ceil(w/1.35);
      for(let k=0;k<n;k++){
       g.box('pearl',(k+.5)*w/n,y+h*.5,-.06,w/n-.018,h-.027,.124,.91+.08*rnd());
       if(i===4&&k===1)g.box('storm',(k+.5)*w/n,y+2.34,.03,.45,1.37,.09);
      }
      if(i===5){
       g.box('steelDark',w*.5,y+2,.025,w*.58,1.45,.09);
       for(let j=0;j<12;j++)g.box('alu',w*.5,y+1.35+j*.113,.095,w*.58,.038,.09);
      }
     }
    })
   });
  });
  g.group('D04_Rounded_West',()=>{
   const curve=arc(0,0,drum,-PI/2,-PI*1.5,20);
   g.path(curve,(w,i)=>{
    bay(w,y,h,'south',i,{curved:true,light:level>=15,glass:level>14?'cloud':'storm'});
    if(!screen)shade(w,y,true,1.28)
   });
   g.wall([0,drum],[0,7.21],w=>g.box('alu',w/2,y+h*.5,0,w,h,.074));
   if(!screen){
    g.ring('steel',0,0,drum+1.2,drum+1.31,y-.108,.16,PI*.5,PI*1.5,96)
   }
  })
 }
}

// July 2025 media specification. U is defined by the three physical module banks.
function led(){
 const H=60.5,Y=23.75,R=8.10,T=2.26825;
 const points=[],U=[];
 const w1=24.10,w2=23.13,w3=2.27;
 const angle=PI/2+.028;
 const center=[0,.25];
 const P=[R*cos(angle),.25+R*sin(angle)];
 const Q=[P[0]+cos(.028)*w2,P[1]+sin(.028)*w2];
 const end=[Q[0]-T*cos(angle),Q[1]-T*sin(angle)];
 for(let i=0;i<=192;i++){
  const t=i/192,a=angle+w1/R*(1-t);
  points.push([R*cos(a),center[1]+R*sin(a)]);U.push(t*2304/4728)
 }
 for(let i=1;i<=92;i++){
  points.push(mix2(P,Q,i/92));U.push((2304+2208*i/92)/4728)
 }
 for(let i=1;i<=36;i++){
  const a=angle-w3/T*i/36;
  points.push([end[0]+T*cos(a),end[1]+T*sin(a)]);
  U.push((4512+216*i/36)/4728)
 }
 g.group('D10_LUUX_4728x5760',()=>{
  g.band('LUUX',points,Y,H,{us:U,rows:120});
 });
 g.group('D11_LUUX_Casing',()=>{
  const shifted=dep=>points.map(([x,z],i)=>{
   const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],l=dist(a,b);
   return [x-dep*(b[1]-a[1])/l,z+dep*(b[0]-a[0])/l];
  });
  const inner=shifted(-.225),outer=shifted(.02);
  g.band('dotPanel',inner,Y,H,{reverse:true});
  g.band('steelDark',[points[0],inner[0]],Y,H);
  g.band('steelDark',[inner.at(-1),points.at(-1)],Y,H);
  for(const top of [true,false]){
   const y=top?Y+H:Y-.19;
   g.band('tvFrame',outer,y,.19);
   g.band('steelDark',inner,y,.19,{reverse:true});
   g.band('zinc',outer,top?y+.149:y,.039);
   for(let i=0;i<outer.length-1;i++){
    const edge=[outer[i],outer[i+1],inner[i+1],inner[i]];
    const back=[inner[i],inner[i+1]];
    g.quad('steelDark',...edge.map(([x,z])=>[x,y+.19,z]));
    g.quad(top?'steelDark':'coal',...edge.reverse().map(([x,z])=>[x,y,z]));
    if(i%6===0){
     const dx=inner[i][0],dz=inner[i][1],nx=dx-outer[i][0],nz=dz-outer[i][1];
     g.beam('steelDark',[dx,y+.06,dz],[dx+4.1*nx,y+.06,dz+4.1*nz],.1,.112);
    }
   }
  }
  for(const j of [0,outer.length-1]){
   const [x,z]=outer[j];g.post('tvFrame',x,Y-.16,z,.077,H+.32,10);
  }
  // Braced steel behind the wrap is visible at the north return and soffit.
  for(let k=0;k<24;k++){
   const p=inner[k*8],q=inner[(k+1)*8];
   g.post('steelDark',p[0]*.978,Y,p[1]*.978,.076,H,10);
   for(let i=0;i<15;i++){
    const bottom=Y+i*H/15;
    const pt=(a,y)=>[a[0]*.955,y,a[1]*.955];
    g.beam('zinc',pt(p,bottom),pt(q,bottom+H/15),.072,.07);
    g.beam('zinc',pt(p,bottom),pt(q,bottom),.11,.07);
   }
  }
  const p=inner[0];
  for(let i=0;i<=30;i++){
   const y=Y+i*H/30;
   g.beam('steelDark',[p[0],y,p[1]],[-1.53,y,-6.15],.098,.103)
  }
  g.counts.luux={width:49.5,height:60.5,pixels:[4728,5760],wrapRadius:R,rightRadius:T,spanPixels:[2304,2208,216],bottom:Y+ground};
 });
}
function penthouse(){
 const high=94.83,top=101.24;
 g.group('D05_Crown',()=>{
  g.slab('zinc',roof,officeEnd,.23,1,'roof',5.6);
  // Structural shadow gap beneath the tiled white crown
  for(let i=0;i<26;i++){
   const a=L*i/26,b=L*(i+1)/26;
   g.beam('steelDark',[a,officeEnd,curve(a)-.73],[b,high,curve(b)-.73],.201,.18);
   g.beam('steelDark',[a,high,curve(a)-.73],[b,officeEnd,curve(b)-.73],.125,.112);
   g.box('zinc',a,officeEnd+.635,curve(a)-.57,.123,1.27,.38);
   g.box('lamp',a+.15,officeEnd+.32,curve(a)-.64,.26,.104,.15);
  }
  g.slab('steelDark',roof,high-.12,.18,1,'roof',5.6);
  const panels=32;
  g.path(samples(panels,i=>[L*i,curve(L*i)+.22]),(w,i)=>{
   g.box('zinc',w*.5,(top+high)/2,-.25,w+.02,top-high,.47);
   for(let j=0;j<3;j++)g.box('pearl',w*.5,high+(top-high)*(j+.5)/3,.018,w-.012,(top-high)/3-.018,.057,.934+.065*rnd());
   g.box('enamel',w*.5,top,.02,w+.03,.12,.18);
   g.box('steel',w*.5,high+.044,.05,w+.015,.086,.19);
  });
  g.path([[L,7.46],...rear,[0,-6.62]],(w,i)=>{
   const n=Math.ceil(w/1.65);
   g.box('steel',w*.5,96.05,-.17,w,7.19,.32);
   for(let j=0;j<n;j++)for(let k=0;k<4;k++){
    g.box('pearl',w*(j+.5)/n,93.3+k*1.805,0,w/n-.026,1.782,.071,.9+.09*rnd())
   }
   g.box('alu',w*.5,99.7,-.04,w+.05,.153,.45);
   if(i===0){
    g.box('pearl',w*.5,100.38,-.01,w,1.51,.28);
    g.box('coal',w*.36,96.06,.091,w*.56,2.35,.09);
    for(let k=0;k<14;k++)g.box('alu',w*.36,95.02+k*.16,.166,w*.56,.046,.116);
   }
  });
  // Round drum, five vent slots, cap fascia, and radial standing seams
  g.post('steelDark',0,93.51,0,6.75,9.03,128);
  for(let i=0;i<48;i++){
   const a=i*TAU/48,b=(i+1)*TAU/48;
   g.wall([6.84*cos(b),6.84*sin(b)],[6.84*cos(a),6.84*sin(a)],w=>{
    for(let j=0;j<4;j++)g.box('pearl',w*.5,94.61+2.255*j,0,w-.014,2.233,.112,.921+rnd()*.078);
   })
  }
  for(let k=0;k<5;k++){
   const a=PI-.41-k*.057,b=PI+.82-k*.058;
   g.ring('steelDark',0,0,6.885,6.956,97.46+k*.517,.24,a,b,44);
   g.ring('alu',0,0,6.93,6.995,97.65+k*.517,.042,a,b,44)
  }
  g.post('zinc',0,102.55,0,8.01,.325,144);
  for(let j=0;j<3;j++)g.ring('alu',0,0,6.75,8.025+j*.027,102.8+j*.47,.137,0,TAU,144);
  g.post('pearl',0,103.88,0,8.1,.128,144);
  g.post('roof',0,104.015,0,7.91,.095,144);
  for(let k=0;k<60;k++){
   const a=k*TAU/60;
   g.at(0,0,0,a,()=>{
    g.box('steel',7.38,102.539,0,1.254,.062,.052);
    g.box('zinc',7.92,103.29,0,.122,1.31,.052);
    g.box('steel',5.02,104.07,0,5.94,.096,.036);
   });
  }
  g.post('zinc',0,104.1,0,2.26,.16,64);
 });
 g.group('D06_SignLetters',()=>{
  g.at(0,0,7.52,.027,()=>{
   g.text('coal','동아일보',13.13,98.05,.4,18.05,3.68,.32,{spacing:.105,bevel:true});
   g.text('letter','동아일보',13.13,98.05,.73,18.05,3.68,.079,{spacing:.105,bevel:true});
   for(let j=0;j<10;j++)g.box('coal',5.5+1.73*j,98.3,.24,.085,1.3,.44);
  });
  g.wall(rear[6],rear[7],w=>{
   g.text('coal','동아일보    Channel A',w*.52,96.16,.08,25.15,2.44,.22,{spacing:.07});
   g.text('letter','동아일보    Channel A',w*.52,96.16,.32,25.15,2.44,.065,{spacing:.07});
  });
 })
}

function rooftop(){
 g.group('D07_PlantAndRoof',()=>{
  // Open roof well with paired round mechanical plant, catwalks and piping.
  const inset=[[6,6.72],[24,7.29],[47.32,6.67],[47.32,-3.32],[41.45,-3.32],[41.45,-9.26],[35.4,-9.26],[35.4,-10.4],[3,-7.03],[3,1]];
  g.slab('steelDark',inset,94.74,.23,1,'roof',5.6);
  for(let j=-3;j<=6;j++)g.box('zinc',26,94.98,j,41,.022,.016);
  for(let j=8;j<47;j+=2)g.box('zinc',j,94.99,1,.025,.032,10.6);
  g.box('concrete',17,96.98,-2.3,15.67,4.0,8.12);
  g.box('steelDark',17,99.08,-2.3,15.92,.28,8.43);
  g.box('roof',17,99.28,-2.3,15.63,.21,8.08);
  g.box('alu',35.9,97.25,-6.62,9.04,4.7,4.44);
  for(const x of [29.44,38.31]){
   g.post('darkStone',x,94.97,.76,3.85,1.35,64);
   roofCooler(g,x,96.32,.76,3.35);
   for(let k=0;k<3;k++){
    const cx=x-2.3+k*.6;
    g.pipe('zinc',[[cx,96.74,2.9],[cx,96.47,4.56],[cx,95.47,5.27],[cx-1.2,95.36,5.51],[19,95.36,5.51+k*.34],[18,95.36,1.25]],.088,10,22);
   }
  }
  for(let i=0;i<4;i++)unit(g,11+i*2.28,99.39,-4.3,true);
  for(let j=0;j<4;j++)g.box('steel',18,99.5+j*.043,-.48+j*.41,11.44,.18,.19);
  ladder(g,18,95,2.06,5);
  guard(g,[9.3,1.68],[24.77,1.68],99.38,.86);
  guard(g,[24.77,1.68],[24.77,-6.31],99.38,.86);
  g.box('airVent',44.04,96.03,2.3,2.84,2.14,5.7);
  for(let j=0;j<32;j++)g.box('steel',44.04,97.12,-.43+j*.174,2.95,.128,.116);
  guard(g,[8.4,6.83],[46.69,6.7],95.02);
  g.post('mirror',26.72,95.04,-6.28,.074,9.33,14);
  g.post('steelDark',26.72,95.04,-6.28,.29,1.2,14);
  for(let i=0;i<3;i++){
   const a=i*TAU/3;
   g.rod('zinc',[26.72,102.9,-6.28],[26.72+2.33*cos(a),95.08,-6.28+2.33*sin(a)],.013,.013,6);
  }
  g.ball('redLight',26.72,104.4,-6.28,.085,.12,.085);
 })
}
function atrium(){
 g.group('D12_Atrium_Interior',()=>{
  // Round atrium, gallery landings, visible steel stair and suspended media installation.
  g.post('granite',0,.01,0,6.91,.22,96);
  for(let i=0;i<4;i++){
   const a=i*PI/2+.63;
   g.post('alu',4.82*cos(a),.18,4.82*sin(a),.34,19.65,24);
   g.ring('steelDark',0,0,1.8,6.45,4.84+i*4.62,.231,-.86,1.01,40);
  }
  g.post('coal',0,19.37,0,6.75,.36,96);
  for(let j=0;j<3;j++){
   const high=4.5+j*4.62;
   const pt=i=>[4.2*Math.cos(-1.41+i*.037),high+i*.165,-.18+4.2*Math.sin(-1.41+i*.037)];
   for(let i=0;i<28;i++){
    const [x,h,z]=pt(i);
    g.at(x,h,z,-1.41+i*.037,()=>{
     g.box('warmStone',0,0,0,1.47,.12,.225);
     if(i%3===0)g.post('mirror',-.67,0,0,.026,.95);
    });
   }
   g.pipe('mirror',samples(30,t=>{
    const [x,h,z]=pt(t*28);
    return [x*.84,h+.95,z*.84]
   }),.039,8,40);
  }
  for(let i=0;i<26;i++){
   const a=i*TAU/26;
   g.rod('steel',[2.4*cos(a),12.18,2.4*sin(a)],[2.4*cos(a),19.48,2.4*sin(a)],.012,.012,6)
  }
  for(let j=0;j<5;j++)for(let i=0;i<29;i++){
   const a=i*TAU/29;
   g.at(0,11.35+j*.71,0,a,()=>{
    const r=1.8+.66*Math.sin((j+.35)*.73);
    g.box('coal',0,0,r,.43,.62,.27);
    g.panel(i%4===2?'lamp':'bluePanel',0,0,r+.145,.385,.54);
   });
  }
  g.post('stone',0,.09,0,2,.24,64);
  g.torus('lamp',0,.36,0,1.94,.047,'y',72,6);
 });
 g.group('D13_Atrium_SpiderGlazing',()=>{
  const glass=arc(0,0,6.87,PI*1.54,PI*.46,24);
  g.path(glass,(w,i)=>{
   g.post('mirror',0,.2,0,.047,19.46,10);
   g.box('steel',0,9.74,-.24,.049,19.46,.171);
   const hv=[.2,3.87,6.91,9.84,12.52,15.13,17.66,19.72];
   for(let j=0;j<7;j++){
    const h=hv[j+1]-hv[j],y=hv[j]+h/2;
    g.panel(j===1||j===2?'greenGlass':j===0?'tinted':'glassClear',w/2,y,0,w-.015,h-.019,.94+.06*rnd());
    g.box('steel',w*.5,hv[j],-.011,w,.026,.066);
    g.rod('mirror',[0,hv[j],-.31],[0,hv[j],.044],.039,.039,8);
    for(const dx of [-1,1])for(const dy of [-1,1]){
     const cx=.091*dx,cy=hv[j]+.097*dy;
     g.rod('mirror',[0,hv[j],-.024],[cx,cy,.006],.013,.013,6);
     g.rod('alu',[cx,cy,-.016],[cx,cy,.043],.032,.032,10);
    }
   }
  });
  for(const y of [3.86,6.87,19.68])g.ring('alu',0,0,6.73,6.99,y,.131,PI*.46,PI*1.54,96);
  const opening=arc(0,0,6.926,PI*1.18,PI*.83,46);
  g.band('print',opening,7.58,10.08);
  const title='OPEN STUDIO';
  for(const [i,ch]of [...title].entries()){
   const a=PI+.49-i*.098;
   if(ch!==' ')g.at(6.946*cos(a),4.34,6.946*sin(a),a-PI/2,()=>g.text('letter',ch,0,0,0,.55,.47,.058));
  }
  g.at(-6.64,0,0,PI/2,()=>door(g,0,.204,.32,2.61,3.36,'steelDark','storm'));
  // Tension rods and laminated radial canopy at the west entrance
  for(let i=0;i<34;i++){
   const a=PI*.745+i*.51*PI/34,b=a+.51*PI/34;
   g.ring('balustrade',0,0,6.96,9.16,3.857,.051,a,b,3);
   if(i%2===0){
    g.at(0,3.83,0,a,()=>{
     g.box('steelDark',8.07,0,0,2.35,.126,.056);
     if(i%4===0)g.rod('mirror',[6.9,1.65,0],[8.91,.08,0],.021,.022,9)
    });
   }
  }
  for(let r=7.13;r<9.31;r+=.51)g.ring('steel',0,0,r,r+.045,3.809,.114,PI*.745,PI*1.255,64);
 })
}

function podium(){
 const lower=[[4.34,4.88],[25.55,5.28],[46.82,4.86],[46.82,-3.12],[41,-3.12],[41,-5.38],[42.55,-5.38],[42.55,-8.91],[35.25,-8.91],[35.25,-10.05],[3.66,-5.91]];
 g.group('D14_Base',()=>{
  const pad=[...arc(0,0,8.58,.49*PI,1.51*PI,64),[36.52,-11.68],[43.69,-10.62],[47.92,-4.71],[47.92,9.35],[34.55,9.35],[26.9,7.38]];
  g.slab('granite',pad,-.061,.149,1,'pavement',5.6);
  g.slab('darkStone',lower,.077,.502,1,'stoneFace',3.6);
  for(let i=0;i<4;i++){
   g.box('granite',31.41,.165+i*.124,6.78-i*.363,8.32,.135,.388);
   g.box('limestone',31.41,.216+i*.124,6.946-i*.363,8.34,.066,.055);
  }
  for(const dx of [-4.01,4.01]){
   g.beam('steel',[31.41+dx,1.11,7.11],[31.41+dx,1.63,5.53],.064,.063);
   for(let i=0;i<4;i++)g.post('steel',31.41+dx,.11+i*.148,6.95-i*.443,.024,1.081,10)
  }
  for(const x of [7.3,15.1,22.9,39.62,46.5]){
   g.post('granite',x,.091,6.43,.587,.486,32);
   g.post('alu',x,.577,6.43,.464,5.66,48);
   for(let i=0;i<7;i++)g.ring('steel',x,6.43,.463,.481,.72+i*.751,.019,0,TAU,40);
   g.post('steel',x,5.421,6.43,.474,.52,28,.73);
  }
  for(let x=7;x<43;x+=7.49)g.post('alu',x,.123,-5.28-x*.098,.477,5.65,24);
  g.path(lower,(w,i)=>{
   const n=Math.round(w/1.5);
   for(let j=0;j<n;j++){
    const u=w/n;
    g.box('hall',u*(j+.5),2.95,-.103,u-.021,4.739,.124,.68+.31*rnd());
    g.box('steel',u*j,2.95,.018,.077,4.75,.159);
    g.box('alu',u*(j+.5),4.11,.024,u,.066,.196);
    g.box('alu',u*(j+.5),.75,.024,u,.129,.193);
   }
  },true);
  for(let i=-1;i<2;i++)door(g,31.41+2.58*i,.61,5.32,2.52,3.15,'mirror','hall');
  g.box('steel',31.41,4.19,6.557,9.54,.139,3.08);
  g.box('coal',31.41,4.52,8.021,9.67,.612,.175);
  g.text('letter','동아미디어센터',31.41,4.51,8.132,3.35,.359,.049);
  for(let i=-4;i<=4;i++){
   g.box('lamp',31.41+i,4.111,7.133,.36,.027,.17);
   if(i%2===0)g.rod('mirror',[31.41+i,4.31,7.83],[31.41+i,5.88,5.15],.021,.021,8);
  }
  for(let i=0;i<13;i++){
   const x=8.23+i*1.404;
   g.box('granite',x,.28,7.81,1.36,.35,.603);
   for(let j=0;j<5;j++)g.box('wood',x,.481,7.6+j*.108,1.347,.068,.086);
  }
 });
 g.group('D15_Lower_HorizontalLouvers',()=>{
  // Two-band public front, black vision glass behind external horizontal blades.
  const p=[[2.02,7.07],[24.6,7.66],[47.51,7.09],...rear,[3,-6.74]];
  for(const h of [5.03,10.37,15.25])g.slab('zinc',p,h,.235,1,'roof',5.6);
  g.path(p,(w,i)=>{
   const n=max(1,Math.round(w/(i<2?1.86:1.45)));
   const u=w/n;
   for(let k=0;k<n;k++){
    const x=(k+.5)*u;
    g.box('steel',k*u,10.375,.005,.081,10.65,.135);
    for(let j=0;j<2;j++){
     const y=5.13+j*5.08;
     g.panel('storm',x,y+2.55,-.063,u-.045,5.086,.58+.32*rnd());
     g.box('spandrel',x,y+3.91,.002,u-.066,2.37,.085,.87+.12*rnd());
     g.box('steelDark',x,y+2.69,.089,u,.116,.157);
     if(i<3){
      for(let b=0;b<6;b++){
       g.box(b===0?'steel':'alu',x,y+.17+b*.831,.311,u+.011,.081,.678);
       g.box('steelDark',x,y+.136+b*.831,.621,u+.009,.038,.046);
      }
     }else g.box('steel',x,y,.015,u,.109,.148);
    }
    g.panel('hall',x,17.6,-1.54,u,4.22,.56+.26*rnd());
    g.box('steel',k*u,17.6,-1.51,.071,4.27,.125);
   }
  },true)
 });
 g.group('D16_TechnicalGallery',()=>{
  const service=[[2.1,7.23],[24.59,7.88],[47.66,7.254]];
  for(const [a,b]of [[service[0],service[1]],[service[1],service[2]]])guard(g,a,b,15.47,.92,1.43,'steel');
  for(let j=0;j<19;j++){
   const x=5.15+2.213*j;
   const z=curve(x)-.388;
   unit(g,x,15.49,z,j%3!==0,j<8);
   if(j%4===0)unit(g,x,16.409,z,false,false);
  }
  for(let i=0;i<6;i++){
   const x=6.35+i*7.85;
   g.post('alu',x,15.5,curve(x)-1.14,.38,4.6,24);
   g.box('lamp',x,19.43,curve(x)-1,1.55,.075,.24);
  }
  for(const [s,x,w]of [['채널A',14.8,6.9],['동아일보',31.61,10.45]]){
   g.at(x,0,curve(x)+.31,x>22?-.026:.026,()=>{
    g.text('coal',s,0,16.877,.05,w,2.12,.31,{bevel:true});
    g.text('letter',s,0,16.877,.383,w,2.12,.071,{bevel:true});
    g.box('steel',0,15.673,.19,w+.6,.115,.26);
   })
  }
 });
}
g.at(-7.19,ground,-5.62,.0875,()=>{
 upperStoreys();penthouse();rooftop();atrium();podium();led();
});
g.counts.ground=ground;
g.counts.crown=104.27;
g.counts.storeys=21;
await write(g,{occlusion:{radius:2.75,passes:42}});
