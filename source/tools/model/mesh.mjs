/**
 * Metric modelling tools. World Y is up. A facade is drawn left-to-right
 * looking at it from outside. Its local +Z points towards the viewer.
 * Geometry is batched by material within each named architectural assembly.
 */
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { readFileSync,existsSync } from 'node:fs';
export const TAU=2*Math.PI, PI=Math.PI;
export const {sin,cos,hypot,sqrt,abs,min,max,atan2,round,floor}=Math;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const clamp=(v,a,b)=>max(a,min(v,b));
export const mix2=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
export const dist=(p,q)=>hypot(q[0]-p[0],q[1]-p[1]);
export function rng(seed=907){
 return ()=>{seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}
}
export function samples(n,fn){return Array.from({length:n+1},(_,i)=>fn(i/n,i))}
export function offset(p,q,s){
 const l=dist(p,q);
 return [p[0]-(q[1]-p[1])*s/l,p[1]+(q[0]-p[0])*s/l]
}
export function area(p){
 return p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a[0]*b[1]-b[0]*a[1]},0)/2
}
export function eachEdge(points,fn,closed=false){
 for(let i=0;i<points.length-(closed?0:1);i++){
  const a=points[i],b=points[(i+1)%points.length];
  if(dist(a,b)>0.0001)fn(a,b,i);
 }
}
export const arc=(x,z,r,a,b,n=32)=>samples(n,t=>[x+r*cos(lerp(a,b,t)),z+r*sin(lerp(a,b,t))]);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>{let l=hypot(...v)||1;return [v[0]/l,v[1]/l,v[2]/l]};
const plus=(p,v,k=1)=>[p[0]+v[0]*k,p[1]+v[1]*k,p[2]+v[2]*k];
const base=[0,0,0,1,0];
const cache=new Map();
const glyphs=existsSync('data/type.json')?JSON.parse(readFileSync('data/type.json','utf8')):{};
function makeGlyph(font,ch,bevel){
 const glyph=glyphs[font]?.[ch];
 if(!glyph)return null;
 const key=font+ch+bevel;
 if(cache.has(key))return cache.get(key);
 const path=new T.ShapePath();
 for(const c of glyph.cmds){
  if(c[0]==='closePath')path.currentPath.closePath();
  else path[c[0]](...c.slice(1));
 }
 const shapes=path.toShapes(false);
 const geo=new T.ExtrudeGeometry(shapes,{depth:1,bevelEnabled:bevel,bevelThickness:.025,bevelSize:.004,bevelSegments:2,curveSegments:5,steps:1});
 const result=[geo,glyph.w];cache.set(key,result);
 return result
}
function sumLengths(path){
 const arr=[0];for(let i=1;i<path.length;i++)arr.push(arr.at(-1)+dist(path[i],path[i-1]));
 return arr;
}
export class Model {
 constructor(id,styles={}){
  this.id=id; this.styles=styles; this.parts=new Map(); this.partName=id;
  this.tr=base;this.counts={};this.tint=1;
 }
 group(name,fn){
  const prev=this.partName;this.partName=name;
  if(fn){fn();this.partName=prev}
  return this;
 }
 batch(m){
  const name=this.partName+'|'+m;
  let v=this.parts.get(name);
  if(!v){
   if(!this.styles[m])throw Error('Missing material '+m+' on '+name);
   this.parts.set(name,v={name:this.partName,m,p:[],n:[],uv:[],c:[],t:[]});
  }
  return v
 }
 mark(k,n=1){this.counts[k]=(this.counts[k]||0)+n}
 at(x,y,z,angle,fn){
  const prev=this.tr, [X,Y,Z,c,s]=prev;
  const C=cos(angle),S=sin(angle);
  this.tr=[X+x*c-z*s,Y+y,Z+x*s+z*c,c*C-s*S,c*S+s*C];
  try{fn()}finally{this.tr=prev}
 }
 wall(a,b,fn){
  const d=dist(a,b); if(d<.0001)return;
  this.at(a[0],0,a[1],atan2(b[1]-a[1],b[0]-a[0]),()=>fn(d))
 }
 path(path,fn,closed=false){
  eachEdge(path,(a,b,i)=>this.wall(a,b,d=>fn(d,i,a,b)),closed);
 }
 paint(tint,fn){const prev=this.tint;this.tint=tint;try{fn()}finally{this.tint=prev}}
 vertex(v,p,n,u=0,w=0,t=1){
  const [X,Y,Z,c,s]=this.tr;
  v.p.push(X+p[0]*c-p[2]*s,Y+p[1],Z+p[0]*s+p[2]*c);
  v.n.push(n[0]*c-n[2]*s,n[1],n[0]*s+n[2]*c);
  v.uv.push(u,w);
  if(typeof t==='number'){t*=this.tint;v.c.push(t,t,t)}
  else v.c.push(t[0]*this.tint,t[1]*this.tint,t[2]*this.tint)
 }
 quad(m,a,b,c,d,uv=null,t=1,n=null){
  const v=this.batch(m),i=v.p.length/3;
  if(!n)n=unit(cross(sub(b,a),sub(d,a)));
  if(!uv)uv=[[0,1],[1,1],[1,0],[0,0]];
  this.vertex(v,a,n,...uv[0],t);this.vertex(v,b,n,...uv[1],t);
  this.vertex(v,c,n,...uv[2],t);this.vertex(v,d,n,...uv[3],t);
  v.t.push(i,i+1,i+2,i,i+2,i+3);
 }
 tri(m,a,b,c,t=1){
  const v=this.batch(m),i=v.p.length/3;
  const n=unit(cross(sub(b,a),sub(c,a)));
  this.vertex(v,a,n,0,1,t);this.vertex(v,b,n,1,1,t);this.vertex(v,c,n,.5,0,t);
  v.t.push(i,i+1,i+2)
 }
 // Panels have UV origin at upper left. An explicit UV rectangle is [u0,v0,u1,v1].
 panel(m,x,y,z,w,h,t=1,r=[0,0,1,1]){
  const a=x-w/2,b=x+w/2,c=y-h/2,d=y+h/2,[l,top,hx,bot]=r;
  this.quad(m,[a,c,z],[b,c,z],[b,d,z],[a,d,z],[[l,bot],[hx,bot],[hx,top],[l,top]],t,[0,0,1]);
 }
 tile(m,x,y,z,w,d,t=1,r=[0,0,1,1]){
  const a=x-w/2,b=x+w/2,c=z+d/2,e=z-d/2,[l,top,hx,bot]=r;
  this.quad(m,[a,y,c],[b,y,c],[b,y,e],[a,y,e],[[l,bot],[hx,bot],[hx,top],[l,top]],t,[0,1,0]);
 }
 box(m,x,y,z,w,h,d,t=1){
  if(w<1e-5||h<1e-5||d<1e-5)return;
  const v=this.batch(m),a=x-w/2,b=x+w/2,e=y-h/2,f=y+h/2,g=z-d/2,k=z+d/2;
  const pt=[[a,e,g],[b,e,g],[b,f,g],[a,f,g],[a,e,k],[b,e,k],[b,f,k],[a,f,k]];
  for(const [a,b,c,d,n] of sides){
   const i=v.p.length/3;
   this.vertex(v,pt[a],n,0,1,t);this.vertex(v,pt[b],n,1,1,t);this.vertex(v,pt[c],n,1,0,t);this.vertex(v,pt[d],n,0,0,t);
   v.t.push(i,i+1,i+2,i,i+2,i+3)
  }
 }
 roundBox(m,x,y,z,w,h,d,r=.026,segments=2,t=1){
  if(min(w,h,d)<1e-5)return;
  const key=[w,h,d,r,segments].join('|');
  let g=cache.get(key);
  if(!g){g=new RoundedBoxGeometry(w,h,d,segments,min(w*.45,h*.45,d*.45,r));if(cache.size<600)cache.set(key,g)}
  this.geometry(m,g,x,y,z,1,1,1,t)
 }
 geometry(m,g,x=0,y=0,z=0,sx=1,sy=1,sz=1,t=1){
  const v=this.batch(m),start=v.p.length/3;
  if(!g.attributes.normal)g.computeVertexNormals();
  const {position:p,normal:n,uv:tex}=g.attributes;
  for(let i=0;i<p.count;i++){
   this.vertex(v,[x+p.getX(i)*sx,y+p.getY(i)*sy,z+p.getZ(i)*sz],
      unit([n.getX(i)/sx,n.getY(i)/sy,n.getZ(i)/sz]),tex?tex.getX(i):0,tex?1-tex.getY(i):0,t)
  }
  if(g.index)for(const i of g.index.array)v.t.push(start+i);
  else for(let i=0;i<p.count;i++)v.t.push(start+i);
 }
 // Roof or pavement polygon, optional holes.
 flat(m,points,y,scale=1,holes=[],t=1,flip=false){
  const rings=[points,...holes].map(r=>r.map(([x,z])=>new T.Vector2(x,z)));
  const tri=T.ShapeUtils.triangulateShape(rings[0],rings.slice(1));
  const v=this.batch(m),start=v.p.length/3,n=[0,flip?-1:1,0];
  for(const path of rings)for(const p of path)this.vertex(v,[p.x,y,p.y],n,p.x/scale,p.y/scale,t);
  for(const [a,b,c]of tri)flip?v.t.push(start+a,start+b,start+c):v.t.push(start+a,start+c,start+b)
 }
 slab(m,p,y,h,t=1,top=m,scale=1,holes=[],bottom=true){
  if(h<=0)return;
  this.flat(top,p,y+h,scale,holes,t);
  if(bottom)this.flat(m,p,y,scale,holes,t,true);
  for(const [i,r]of [p,...holes].entries()){
   const poly=(area(r)>0)===(i===0)?[...r].reverse():r;
   this.path(poly,l=>this.panel(m,l/2,y+h/2,0,l,h,t,[0,0,l/scale,h/scale]),true)
  }
 }
 beam(m,a,b,w,d=w,t=1){
  const u=sub(b,a),l=hypot(...u);
  if(l<.0001)return;
  const n=unit(u),r=unit(cross(abs(n[1])>.997?[0,0,1]:[0,1,0],n)),s=cross(n,r);
  const point=(p,i,j)=>plus(plus(p,r,w*i*.5),s,d*j*.5);
  const pts=[a,b].flatMap(p=>[point(p,-1,-1),point(p,1,-1),point(p,1,1),point(p,-1,1)]);
  for(const [i,j,k,l] of sides)this.quad(m,pts[i],pts[j],pts[k],pts[l],null,t)
 }
 rod(m,a,b,r,R=r,segments=12,t=1,caps=true){
  const u=sub(b,a),l=hypot(...u);
  if(l<1e-5)return;
  const n=unit(u),x=unit(cross(abs(n[1])>.998?[0,0,1]:[0,1,0],n)),z=cross(n,x);
  const v=this.batch(m),start=v.p.length/3;
  const pts=[];
  for(let j=0;j<=segments;j++){
   const k=j/segments,dir=plus(x.map(q=>q*cos(k*TAU)),z,sin(k*TAU));
   const normal=unit(plus(dir,n,(r-R)/l));
   const p=plus(a,dir,r),q=plus(b,dir,R);
   this.vertex(v,p,normal,k,1,t);this.vertex(v,q,normal,k,0,t);
   const i=start+j*2;
   if(j<segments)v.t.push(i,i+2,i+3,i,i+3,i+1);
   pts.push([p,q])
  }
  if(caps){
   for(const side of [0,1]){
    const nc=side?n:n.map(q=>-q),o=v.p.length/3;
    for(let j=0;j<segments;j++)this.vertex(v,pts[j][side],nc,.5+.5*cos(j*TAU/segments),.5+.5*sin(j*TAU/segments),t);
    for(let j=1;j<segments-1;j++)side?v.t.push(o,o+j,o+j+1):v.t.push(o,o+j+1,o+j)
   }
  }
 }
 post(m,x,y,z,r,h,segments=16,t=1,rt=r){this.rod(m,[x,y,z],[x,y+h,z],r,rt,segments,t)}
 pipe(m,points,r,n=8,s=0,t=1,close=false){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),close);
  this.geometry(m,new T.TubeGeometry(path,s||points.length*3,r,n,close),0,0,0,1,1,1,t)
 }
 ball(m,x,y,z,w,h=w,d=w,n=12,t=1){
  const key='sphere'+n;
  if(!cache.has(key))cache.set(key,new T.SphereGeometry(1,n,max(4,Math.round(n*.6))));
  this.geometry(m,cache.get(key),x,y,z,w,h,d,t)
 }
 torus(m,x,y,z,r,tube,axis='z',segs=36,sides=8,t=1){
  const g=new T.TorusGeometry(r,tube,sides,segs);
  if(axis==='y')g.rotateX(-PI/2);if(axis==='x')g.rotateY(PI/2);
  this.geometry(m,g,x,y,z,1,1,1,t)
 }
 band(m,path,base,height,opts={}){
  const {t=1,reverse=false,u0=0,u1=1,v0=0,v1=1,us}=opts;
  const pts=reverse?[...path].reverse():path;
  const lens=sumLengths(pts);
  if(opts.rows){
   // Subdivide in both directions. This keeps the LED joins watertight at
   // grazing angles without sliver triangles across a full-height strip.
   const v=this.batch(m),first=v.p.length/3,R=opts.rows+1;
   for(let i=0;i<pts.length;i++){
    const [x,z]=pts[i],a=pts[max(0,i-1)],b=pts[min(pts.length-1,i+1)];
    const n=unit([a[1]-b[1],0,b[0]-a[0]]);
    const u=us?us[i]:lerp(u0,u1,lens[i]/lens.at(-1));
    for(let j=0;j<R;j++){
     const y=j/opts.rows;
     this.vertex(v,[x,base+y*height,z],n,u,lerp(v1,v0,y),t);
     const k=first+i*R+j;
     if(i<pts.length-1&&j<opts.rows)v.t.push(k,k+R,k+R+1,k,k+R+1,k+1);
    }
   }
   return;
  }
  eachEdge(pts,([x,z],[X,Z],i)=>{
   const a=us?us[i]:lerp(u0,u1,lens[i]/lens.at(-1)),b=us?us[i+1]:lerp(u0,u1,lens[i+1]/lens.at(-1));
   this.quad(m,[x,base,z],[X,base,Z],[X,base+height,Z],[x,base+height,z],[[a,v1],[b,v1],[b,v0],[a,v0]],t)
  })
 }
 // Circular ring sector with volume
 ring(m,x,z,r1,r2,y,h,a=0,b=TAU,n=72,t=1){
  const A=arc(x,z,r1,a,b,n),B=arc(x,z,r2,a,b,n);
  for(let j=0;j<n;j++){
   const pts=[A[j],B[j],B[j+1],A[j+1]];
   if(a>b)pts.reverse();
   const p=pts.map(([x,z])=>[x,y,z]),q=pts.map(([x,z])=>[x,y+h,z]);
   this.quad(m,...p,null,t);this.quad(m,...q.reverse(),null,t)
  }
  this.band(m,A,y,h,{t,reverse:b<a});this.band(m,B,y,h,{t,reverse:b>a});
  if(abs(b-a)<TAU-1e-4){
   this.band(m,[B[0],A[0]],y,h,{t,reverse:b<a});this.band(m,[A[n],B[n]],y,h,{t,reverse:b<a})
  }
 }
 text(m,str,x,y,z,w,h,depth=.04,options={}){
  const {font='sans',spacing=.08,bevel=false}=options;
  const gs=[...str].map(ch=>makeGlyph(font,ch,bevel));
  let total=-spacing,lo=Infinity,hi=-Infinity;
  for(const g of gs){
   total+=(g?g[1]:.34)+spacing;
   if(g){g[0].computeBoundingBox();lo=min(lo,g[0].boundingBox.min.y);hi=max(hi,g[0].boundingBox.max.y)}
  }
  if(!Number.isFinite(lo))return;
  const sx=w/total,sy=h/(hi-lo||1);
  let px=x-w/2;
  for(const g of gs){
   if(g)this.geometry(m,g[0],px,y-sy*(hi+lo)/2,z,sx,sy,depth);
   px+=((g?g[1]:.34)+spacing)*sx;
  }
 }
}
const sides=[
 [4,5,6,7,[0,0,1]],[1,0,3,2,[0,0,-1]],
 [5,1,2,6,[1,0,0]],[0,4,7,3,[-1,0,0]],
 [7,6,2,3,[0,1,0]],[0,1,5,4,[0,-1,0]]
];
