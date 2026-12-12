// Shared details used on both primary buildings.
import { PI,TAU,sin,cos,arc,eachEdge,dist } from './mesh.mjs';
export function fan(g,x,y,z,r,blades=8,guard=true){
 g.rod('void',[x,y,z-.03],[x,y,z+.008],r,r,32);
 g.torus('zinc',x,y,z+.019,r,.016,'z',32,6);
 for(let i=0;i<blades;i++){
  const a=i*TAU/blades;
  const pt=(fr,da,depth)=>[x+fr*r*cos(a+da),y+fr*r*sin(a+da),z+depth];
  g.quad('airVent',pt(.14,0,.012),pt(.97,.17,.015),pt(.91,.63,.027),pt(.22,.86,.023));
 }
 g.rod('steelDark',[x,y,z],[x,y,z+.036],r*.18,r*.16,16);
 if(guard){
  for(let j=1;j<=4;j++)g.torus('zinc',x,y,z+.042,r*j*.19,.0045,'z',24,4);
  for(let i=0;i<4;i++){
   const a=i*PI/4;
   g.rod('airVent',[x+r*cos(a),y+r*sin(a),z+.053],[x-r*cos(a),y-r*sin(a),z+.053],.008,.008,5);
  }
 }
}
export function unit(g,x,y,z,wide=false,hi=true){
 const w=wide?1.7:.97,h=wide?.92:.76;
 g.mark('acUnits');
 for(const dx of [-1,1])g.box('zinc',x+dx*w*.34,y+.062,z,.095,.124,.48);
 g.box('steel',x,y+.119,z,w+.024,.049,.446);
 g.box('pearl',x,y+.13+h/2,z,w,h,.398);
 g.box('alu',x,y+.16+h,z,w+.025,.055,.422);
 for(let i=0;i<(wide?2:1);i++)fan(g,x-w/2+(wide?.388:.374)+i*.72,y+.13+h*.51,z+.206,wide?.32:.295,7,hi);
 for(let j=0;j<10;j++)g.box('airVent',x+w/2-.105,y+.175+j*.029,z+.205,.132,.013,.015);
 g.box('marine',x+w/2-.11,y+.046+h,z+.212,.148,.046,.016);
 g.pipe('steel',[ [x-w/2+.1,y+.49,z-.22],[x-w/2+.1,y+.48,z-.34],[x-w/2+.12,y+.062,z-.36],[x+w/2,y+.056,z-.4] ],.029,6,10);
}
export function roofCooler(g,x,y,z,r=2.7){
 g.at(x,y,z,0,()=>{
  g.post('steelDark',0,0,0,r+.14,.27,64);
  g.post('zinc',0,.27,0,r,1.55,64);
  g.post('alu',0,1.82,0,r+ .10,.14,64);
  g.post('void',0,1.96,0,r*.9,.085,64);
  for(let i=0;i<20;i++)g.ring('steelDark',0,0,r,r+.055,.36+i*.071,.027,0,TAU,64);
  for(let i=0;i<42;i++){
   const a=i*TAU/42;
   g.at(r*cos(a),.25,r*sin(a),a,()=>g.box('alu',0,.8,0,.16,1.6,.095));
  }
  for(let i=0;i<10;i++){
   const a=i*TAU/10;
   g.at(0,2.06,0,a,()=>{
    g.quad('airVent',[.31,0,0],[r*.82,.02,.36],[r*.78,.11,-.16],[.36,.13,-.29]);
    g.beam('zinc',[.2,.19,0],[r,.19,0],.04,.064);
   });
  }
  for(let i=1;i<9;i++)g.torus('steelDark',0,2.20,0,i*r*.107,.024,'y',64,5);
  g.post('steel',0,2.06,0,.45,.24,32);
 });
}
export function guard(g,a,b,y,h=1.07,gap=1.46,m='zinc',type='tube'){
 g.wall(a,b,w=>{
  const n=Math.max(1,Math.round(w/gap));
  for(let j=0;j<=n;j++){
   const x=j*w/n;
   g.box(m,x,y+h*.5,0,.052,h,.06);
   g.box(m,x,y+.027,0,.135,.054,.12);
   if(type==='glass'&&j<n)g.box('balustrade',x+w/n/2,y+h*.51,0,w/n-.06,h*.82,.024);
  }
  for(const level of (type==='glass'?[.98]:[.28,.63,.98])){
   g.rod(m,[0,y+h*level,0],[w,y+h*level,0],level===.98?.033:.016,level===.98?.033:.016,10)
  }
 })
}
export function ladder(g,x,y,z,h){
 for(const s of [-1,1])g.post('steel',x+s*.31,y,z,.027,h,10);
 for(let j=.15;j<h;j+=.29)g.rod('steel',[x-.31,y+j,z],[x+.31,y+j,z],.018,.018,8);
}
export function door(g,x,y,z,w=2.8,h=3.14,frame='alu',glass='hall',push='mirror'){
 g.mark('doorPairs');
 g.box('void',x,y+h/2,z-.055,w+.15,h+.09,.071);
 for(const dx of [-1,0,1])g.box(frame,x+w*.5*dx,y+h/2,z+.018,.079,h,.102);
 for(const dy of [0,h])g.box(frame,x,y+dy,z+.03,w,.085,.114);
 for(const s of [-1,1]){
  const xx=x+s*w*.25;
  g.box(glass,xx,y+h*.5,z,w*.5-.08,h-.09,.04);
  g.box(frame,xx,y+.17,z+.048,w*.5-.06,.27,.045);
  g.box(frame,xx,y+h-.085,z+.048,w*.5-.06,.125,.045);
  g.box('alu',xx,y+1.11,z+.052,w*.5-.06,.018,.012);
  for(const dy of [.71,1.35])g.rod(push,[x+s*.163,y+dy,z+.034],[x+s*.163,y+dy,z+.151],.021,.021,12);
  g.post(push,x+s*.163,y+.61,z+.149,.026,.84,16);
 }
}
export function satellite(g,x,y,z,r,dir=0){
 g.at(x,y,z,dir,()=>{
  g.box('steelDark',0,.075,0,r*1.3,.15,r*1.3);
  g.post('steel',0,.15,0,.08,r*1.7,16);
  const pt=(rr,a)=>{
   const t=rr*Math.cos(a),q=rr*Math.sin(a),d=rr*rr*.32/r;
   return [t,r*1.4+q*.8+d*.6,r*.28+d*.8-q*.6]
  };
  for(let i=0;i<40;i++){
   const a=i*TAU/40,b=(i+1)*TAU/40;
   for(let j=0;j<8;j++){
    const v=j*r/8,u=(j+1)*r/8;
    g.quad('pearl',pt(v,a),pt(u,a),pt(u,b),pt(v,b));
    g.quad('steel',pt(v,b),pt(u,b),pt(u,a),pt(v,a));
   }
   if(i%10===0)g.rod('steel',pt(r,a),[0,r*2,r*1.1],.017,.017,8);
  }
  g.ball('zinc',0,r*2,r*1.1,.14,.09,.15);
 })
}
export function ladderRack(g,x,y,z,w,h,d){
 const main='steelDark';
 for(let i=0;i<=w+.01;i+=w/8)for(const s of [-1,1])g.box(main,x+i,y+h/2,z+s*d/2,.075,h,.075);
 for(let j=0;j<5;j++)for(const s of [-1,1])g.box(main,x+w*.5,y+j*h/4,z+s*d/2,w,.078,.096);
 for(let j=0;j<8;j++){
  for(const s of [-1,1]){
   g.beam(main,[x+j*w/8,y,z+s*d/2],[x+(j+1)*w/8,y+h,z+s*d/2],.07,.07);
   g.beam(main,[x+j*w/8,y+h,z+s*d/2],[x+(j+1)*w/8,y,z+s*d/2],.07,.07);
  }
 }
}

