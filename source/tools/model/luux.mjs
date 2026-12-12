/**
 * LUUX panel and rear frame. The user-provided calibration mesh is registered
 * to the west drum of the new building. The permit details control the
 * secondary structure. No geometry from a legacy building is loaded.
 */
import {readFileSync} from 'node:fs';
import {PI,TAU,cos,sin,clamp,mix2,dist,lerp} from './mesh.mjs';
import {mat} from './materials.mjs';
const BASE=23.73762663,HEIGHT=60.4700078;
const datum=BASE+.215;
const level=i=>datum+(i===0?0:i===20?60.04:3*i+.07);
const raw=readFileSync('data/baker.bin');
const size=raw.readUInt32LE(0),faces=raw.readUInt32LE(4);
const data=new Float32Array(raw.buffer,raw.byteOffset+8,size*13);
const tris=new Uint16Array(raw.buffer,raw.byteOffset+8+size*13*4,faces*3);
const N=386,full=49.25;
const pos=(x,j)=>[data[(x+N*j)*13],data[(x+N*j)*13+2]];
// Surveyed surface varies with height. Working stations are defined by bake U.
function panelPoint(u,y){
 const station=clamp(u/full,0,1)*385,ix=Math.min(384,Math.floor(station)),tx=station-ix;
 const row=clamp((y-BASE)/HEIGHT,0,1)*69,j=Math.min(68,Math.floor(row)),t=row-j;
 return mix2(mix2(pos(ix,j),pos(ix+1,j),tx),mix2(pos(ix,j+1),pos(ix+1,j+1),tx),t)
}
function point(u,y,depth=0){
 const A=panelPoint(u-.081,y),B=panelPoint(u+.081,y),len=dist(A,B)||1;
 const [x,z]=panelPoint(u,y);
 return [x+depth*(B[1]-A[1])/len,y,z-depth*(B[0]-A[0])/len]
}
const deck=(u,y)=>u<24?1.394-.17*Math.exp(-u*2.):u>=47?Math.max(.39,1.035-(u-47)*.281):.791+.011*(u-24);
function at(g,u,y,d,fn){
 const [x,_,z]=point(u,y,d),a=panelPoint(u-.08,y),b=panelPoint(u+.08,y);
 g.at(x,y,z,Math.atan2(b[1]-a[1],b[0]-a[0]),fn);
}
const spans=[0];
for(let i=1;i<=32;i++)spans.push(.75*i);
for(let i=1;i<=23;i++)spans.push(24+i);
spans.push(47.75,48.5,49.25);
mat('powderBlue','#5c6a72',.388,.468);
mat('beamGrey','#939a9b',.41,.62);
mat('zincEdge','#bfc7c7',.341,.53);
mat('shadowFrame','#2b3139',.429,.472);
mat('caseBlack','#171d24',.47,.22);
function panel(g){
 const b=g.batch('LUUX');
 b.calibration=Array.from({length:4},()=>[]);
 for(let i=0;i<size;i++){
  const o=i*13,L=i%N===0?i:i-1,R=i%N===N-1?i:i+1;
  const dx=data[R*13]-data[L*13],dz=data[R*13+2]-data[L*13+2],l=Math.hypot(dx,dz);
  g.vertex(b,[data[o],data[o+1],data[o+2]],[-dz/l,0,dx/l],data[o+3],data[o+4]);
  for(let j=0;j<4;j++)b.calibration[j].push(data[o+5+2*j],data[o+6+2*j]);
 }
 for(const i of tris)b.t.push(i);
}
function edging(g){
 for(const y of [BASE-.028,BASE+HEIGHT+.028]){
  const sign=y<50?-1:1;
  for(let k=0;k<N-1;k++){
   const a=k*full/(N-1),b=(k+1)*full/(N-1);
   g.beam('caseBlack',point(a,y,.084),point(b,y,.084),.138,.178);
   g.beam('beamGrey',point(a,y+sign*.099,.088),point(b,y+sign*.099,.089),.032,.168);
   const q=[point(a,y,.177),point(b,y,.177),point(b,y,deck(b,y)),point(a,y,deck(a,y))];
   if(sign>0)g.quad('shadowFrame',...q);else g.quad('shadowFrame',...q.reverse());
  }
 }
 for(const u of [.006,full-.006]){
  const w=u<1?.088:-.088;
  g.beam('caseBlack',point(u,BASE-.03,.06),point(u,BASE+HEIGHT+.03,.06),.094,.094);
  g.beam('powderBlue',point(u,BASE,deck(u,BASE)),point(u,BASE+HEIGHT,deck(u,BASE+HEIGHT)),.11,.11);
  for(let i=0;i<20;i++){
   const y=level(i),end=level(i+1);
   g.beam('beamGrey',point(u,y,.16),point(u,end,deck(u,end)),.055,.057);
   g.beam('zinc',point(u,y,deck(u,y)),point(u,end,.16),.047,.056);
  }
 }
}
function cabinets(g){
 // 32 curved bays, 23 straight, 3 return. 60 cabinet courses.
 for(let k=0;k<spans.length-1;k++){
  const a=spans[k],b=spans[k+1];
  for(let i=0;i<60;i++){
   const y=BASE+.235+i;
   const A=point(a,y,.119),B=point(b,y,.119);
   const u=(a+b)*.5;
   at(g,u,y+.5,.154,()=>{
    const w=Math.min(dist([A[0],A[2]],[B[0],B[2]]),b-a+.007);
    g.box('caseBlack',0,0,0,w-.009,.99,.125);
    g.box('shadowFrame',0,0,-.084,w*.842,.837,.058);
    for(const s of [-1,1])g.box('coal',.201*s,0,-.121,.17,.679,.039);
    g.box('zinc',0,.374,-.121,w*.293,.039,.043);
   });
   g.mark('ledCabinets')
  }
 }
}
function structure(g){
 for(const [i,u]of spans.entries()){
  const main=i%2===0||i===55||i===spans.length-1, w=main?.10:.061;
  for(const dep of [.23,deck(u,baseFor(u))]){
   for(let h=0;h<20;h+=4)g.beam(main?'beamGrey':'powderBlue',point(u,level(h),dep),point(u,level(h+4),dep),w,w);
  }
  if(i===spans.length-1)continue;
  const v=spans[i+1];
  for(let k=0;k<=60;k++){
   const y=datum+(k===0?0:k===60?60.04:k+.07);
   const key=k%3===0;
   g.beam('beamGrey',point(u,y,.223),point(v,y,.223),.061,key?.10:.06);
   if(key){
    const d0=deck(u,y),d1=deck(v,y);
    g.beam('beamGrey',point(u,y,d0),point(v,y,d1),.075,.095);
    g.beam('powderBlue',point(u,y,.234),point(u,y,d0),.066,.074);
    g.beam('steelDark',point(u,y,.239),point(v,y,d1),.047,.044);
    if(main){
     at(g,u,y,d0,()=>{
      g.box('zinc',0,0,-.064,.346,.173,.024);
      for(const sign of [-1,1])g.rod('steelDark',[.109*sign,0,-.07],[.109*sign,0,-.094],.018,.018,6)
     });
    }
   }
  }
 }
 function baseFor(u){return level(10)}
 for(let k=0;k<20;k++){
  const lo=level(k),hi=level(k+1);
  for(let i=0;i<spans.length-1;i+=2){
   const a=spans[i],b=spans[Math.min(i+2,spans.length-1)];
   const flip=(k+i/2)%2===1;
   const A=point(a,flip?hi:lo,deck(a,lo)),B=point(b,flip?lo:hi,deck(b,hi));
   g.beam('zinc',A,B,.06,.046);
   if(i<32||i%4===0)g.beam('beamGrey',point(a,flip?lo:hi,deck(a,lo)),point(b,flip?hi:lo,deck(b,hi)),.051,.038);
   g.mark('bracedBays');
  }
 }
}
function service(g){
 for(const u of [2.61,45.493]){
  const d=u<20?.621:.514;
  for(const s of [-1,1])g.beam('zincEdge',point(u+s*.279,level(0),d),point(u+s*.279,level(20),d),.048,.054);
  for(let k=0;k<=200;k++){
   const y=level(0)+k*.3;
   g.rod('alu',point(u-.28,y,d),point(u+.28,y,d),.018,.018,8);
  }
  g.mark('inspectionLadders')
 }
 for(let k=0;k<20;k++){
  const y=level(k),u=18.06;
  for(let j=0;j<13;j++){
   const p=lerp(u,u+2.8,(j+.5)/13),h=lerp(y,level(k+1),(j+.5)/13);
   at(g,p,h,.786,()=>g.box('steel',0,0,0,.241,.064,.59));
  }
  for(const d of [.494,1.106]){
   g.beam('beamGrey',point(u,y,d),point(u+2.8,level(k+1),d),.079,.117);
   g.rod('zincEdge',point(u,y+.931,d),point(u+2.8,level(k+1)+.931,d),.024,.024,8);
   for(const w of [0,.5,1]){
    const h=lerp(y,level(k+1),w);
    g.rod('zincEdge',point(u+2.8*w,h,d),point(u+2.8*w,h+.931,d),.018,.018,8)
   }
  }
 }
 for(let i=0;i<8;i++){
  const u=26.81+(i%2)*1.92;
  at(g,u,level(1+i*2)+.63,.53,()=>{
   g.box('zinc',0,0,0,.806,1.138,.324);
   g.box('steelDark',0,0,-.181,.706,1.019,.043);
   g.box('alu',0,0,-.217,.682,.989,.044);
   g.box('safety',.209,.377,-.256,.119,.058,.015)
  })
 }
 for(let i=0;i<29;i++){
  const u=i<17?1.12+1.365*i:24.14+(i-17)*2.012;
  const r=u<24?.307:.228;
  at(g,u,BASE+HEIGHT+.034,u<24?.757:.518,()=>{
   g.box('steelDark',0,0,0,r*2.37,.051,r*2.37);
   g.post('void',0,.027,0,r,.024,20);
   g.torus('steel',0,.058,0,r*.982,.014,'y',24,5);
   for(let j=-3;j<=3;j++)g.box('airVent',0,.063,j*r*.212,r*1.51,.019,.023);
  });
  g.mark('roofFans')
 }
 for(let i=0;i<40;i++){
  const u=i<17?1.11+i*1.367:24.5+i-17;
  at(g,u,BASE-.066,u<24?.779:.49,()=>{
   g.box('void',0,-.041,0,.73,.022,.462);
   for(const v of [-1,1])g.beam('zinc',[-.331,-.061,.206*v],[.331,-.061,-.206*v],.029,.029)
  });
  g.mark('lowerInlets')
 }
}
export function luux(g){
 g.group('D10_LUUX_4728x5760',()=>panel(g));
 g.group('D11_LUUX_Perimeter',()=>edging(g));
 g.group('D11_LUUX_Cabinets',()=>cabinets(g));
 g.group('D11_LUUX_Bracing',()=>structure(g));
 g.group('D11_LUUX_Service',()=>service(g));
 g.counts.luux={pixels:[4728,5760],native:[386,70],width:49.25,height:60.47,activeHeight:60,levels:21,bottom:BASE+.16,uv:['master','Baker Front','Baker Back','Direct Front','Direct Back']};
}

