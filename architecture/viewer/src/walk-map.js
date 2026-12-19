import footprints from './footprints.json'

// Metres in the local frame of tools/model/stream.mjs.
const c=Math.cos(.058),s=Math.sin(.058)
const inside=(x,z,p)=>{
 let hit=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[i],[u,v]=p[j]
  if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))hit=!hit
 }
 return hit
}
function channel(u,v,last){
 const a=Math.abs(v)
 if(u>132.85-.15052*v||u< -49.3)return
 if(u>=-49.3&&u<6.3&&v>6.12&&v<10.31){
  if(v<7.17||v>8.86)return null
  return .163-3.683*(u+49.3)/55.6
 }
 if(u< -7.45)return
 if(u<0)return a<6.56?null:undefined
 if(a>10.32)return
 if(last>-.6&&u>52.92&&u<78.68)return u<61.82||u>69.78?.1585:-.095
 if(u<15.45&&v< -6.6){
  if(u>7.52&&u<8.2&&v<=-9.06)return .10
  if(u>3.12&&v> -9.06&&v< -7.36){
   return .16-Math.min(24,Math.max(0,1+Math.floor((u-7.075)/.337)))*3.68/24
  }
  return null
 }
 if(u<6.3||a>9.02||u>132.25-.15052*v)return null
 const side=Math.sign(v)
 const edge=5.17+.399*Math.sin(.091*u+.85*side)+.237*Math.sin(.33*u+1.67*side)+.062*Math.cos(.81*u)
 if(a<edge+.52||u>51.5&&u<80.1&&a>7.75)return null
 return -3.52
}

// Index the static GLBs once. Keep only paving planes and body-height
// cross sections. The channel has two superimposed floors, handled above.
export function buildWalkMap(groups){
 const cells=new Map(),cell=x=>Math.floor(x/4),key=(i,j)=>i*1024+j
 function insert(points,type,item,pad=0){
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[1])
  const lo=cell(Math.min(...xs)-pad),hi=cell(Math.max(...xs)+pad)
  const bottom=cell(Math.min(...zs)-pad),top=cell(Math.max(...zs)+pad)
  for(let i=Math.max(-50,lo);i<=Math.min(50,hi);i++)
   for(let j=Math.max(-50,bottom);j<=Math.min(50,top);j++){
    const k=key(i,j)
    if(!cells.has(k))cells.set(k,{walls:[],floors:[],blocks:[]})
    cells.get(k)[type].push(item)
   }
 }
 function wall(a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1]
  insert([a,b],'walls',[...a,dx,dz,dx*dx+dz*dz||1],.35)
 }
 const exhibit=groups.Donga?.getObjectByName('D24_Smile')
 const people=groups.Donga?.getObjectByName('D26_OnAir')
 const stations=people?.children.filter(o=>o.userData.onAir?.role==='visitor')||[]
 const sc=Math.cos(.0875),ss=Math.sin(.0875)
 const donga=[[0,7.22],[24,7.83],[47.75,7.22],[47.75,-3.69],[43.22,-3.69],[43.22,-9.65],[36,-11.02],[0,-7.18],[-5,-5],[-6.7,0],[-5,5]]
  .map(([x,z])=>[-7.19+x*Math.cos(.0875)-z*Math.sin(.0875),-5.62+x*Math.sin(.0875)+z*Math.cos(.0875)])
 for(const poly of [...footprints,donga,[[-26.87,-58.79],[-8.49,-58.79],[-8.49,-15.5],[-13,-15.5],[-26.87,-21.35]]]){
  insert(poly,'blocks',poly)
  poly.forEach((p,i)=>wall(p,poly[(i+1)%poly.length]))
 }
 for(const id of ['Ground','City','Streets','Donga','Ilmin','Lumi','Koreana','Traffic']){
  const root=groups[id]
  root?.updateMatrixWorld(true)
  root?.traverse(o=>{
   if(!o.isMesh||o.isSkinnedMesh||o.name.startsWith('Studio_'))return
   if(id==='Donga'&&/^D2[458]_/.test(o.parent.name))return
   const floor=id==='Ground'&&/^G0[1239]_/.test(o.parent.name===id?o.name:o.parent.name)
   const g=o.geometry,p=g.attributes.position,idx=g.index
   const m=o.matrixWorld.elements
   const height=i=>p.getY(i)*m[5]+m[13]
   const point=i=>[p.getX(i)*m[0]+m[12],p.getZ(i)*m[10]+m[14]]
   for(let k=0;k<(idx?.count??p.count);k+=3){
    const i=idx?idx.getX(k):k,j=idx?idx.getX(k+1):k+1,l=idx?idx.getX(k+2):k+2
    const a=height(i),b=height(j),d=height(l),low=Math.min(a,b,d),high=Math.max(a,b,d)
    if(floor&&low>-.18&&high<.21){
     const A=point(i),B=point(j),D=point(l)
     const x=B[0]-A[0],z=B[1]-A[1],u=D[0]-A[0],v=D[1]-A[1],det=x*v-u*z
     if(Math.abs(det)>1e-6)insert([A,B,D],'floors',[...A,v/det,-u/det,-z/det,x/det,a,b-a,d-a])
    }
    if(high<.52||low>1.79||floor)continue
    const plane=low<.99&&high>.99?.99:(low+high)/2
    if(high===low)continue
    const line=[]
    function cut(i,j,a,b){
     if((a<plane)===(b<plane))return
     const A=point(i),B=point(j),t=(plane-a)/(b-a)
     line.push([A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t])
    }
    cut(i,j,a,b);cut(j,l,b,d);cut(l,i,d,a)
    if(line.length===2)wall(...line)
   }
  })
 }
 function sample(x,z,last=0){
  if(x*x+z*z>199.55**2||(x+1.91)**2+(z-29.02)**2<4.2**2)return null
  const lx=(x+7.19)*sc+(z+5.62)*ss,lz=(z+5.62)*sc-(x+7.19)*ss
  if(people?.visible&&groups.Donga.visible&&stations.some(o=>(x-o.position.x)**2+(z-o.position.z)**2<.414**2))return null
  if(groups.Donga?.visible){
   const ax=lx-.30,az=lz-7.995
   if(Math.abs(ax*.997263+az*.073932)<1.989&&Math.abs(az*.997263-ax*.073932)<.892)return null
  }
  if(exhibit?.visible&&groups.Donga.visible&&(lx+8.76)**2+(lz+5.87)**2<2.91**2)return null
  const stream=channel((x-66.68)*c+(z-34.52)*s,(z-34.52)*c-(x-66.68)*s,last)
  if(stream===null||stream<0&&stream!==-.095)return stream
  const bucket=cells.get(key(cell(x),cell(z)))
  if(!bucket||bucket.blocks.some(p=>inside(x,z,p)))return null
  for(const [a,b,dx,dz,len] of bucket.walls){
   const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/len))
   if((x-a-t*dx)**2+(z-b-t*dz)**2<.32**2)return null
  }
  if(stream!==undefined)return stream
  let y=null
  for(const [a,b,r,t,j,k,h,du,dv] of bucket.floors){
   const u=(x-a)*r+(z-b)*t,v=(x-a)*j+(z-b)*k
   if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)y=Math.max(y??-1,h+du*u+dv*v)
  }
  if(y!==null&&groups.Donga){
   if(lx< -6.88&&lx> -9.82&&Math.abs(lz)<2.94)y=Math.max(y,.393+(lx+6.88)*.077)
   if(lx<=0&&lx*lx+lz*lz<8.58**2)y=Math.max(y,.248)
  }
  return y
 }
 function spawn(eye){
  const distant=eye.y>65||Math.hypot(eye.x,eye.z)>200
  for(const [a,b] of distant?[[-24,26]]:[[eye.x,eye.z],[-24,26]]){
   for(let i=0;i<50;i++)for(let j=0;j<Math.max(1,6*i);j++){
    const angle=Math.PI*j/(3*i||1),x=a+.45*i*Math.cos(angle),z=b+.45*i*Math.sin(angle)
    const h=sample(x,z,eye.y<0?-3.52:0)
    if(h!==null&&(eye.y<0&&a===eye.x?h===-3.52:h>.145&&h<.19)&&
      [[.42,0],[-.42,0],[0,.42],[0,-.42]].every(([dx,dz])=>Math.abs((sample(x+dx,z+dz,h)??99)-h)<.05))
     return {x,z,h,defaultView:distant||a!==eye.x}
   }
  }
 }
 function advance(p,dx,dz){
  const n=Math.ceil(Math.hypot(dx,dz)/.075)
  function step(x,z){
   const h=sample(x,z,p.h)
   if(h===null||Math.abs(h-p.h)>.31)return false
   Object.assign(p,{x,z,h})
   return true
  }
  for(let i=0;i<n;i++){
   if(!step(p.x+dx/n,p.z+dz/n)){
    if(dx)step(p.x+dx/n,p.z)
    if(dz)step(p.x,p.z+dz/n)
   }
  }
 }
 return {sample,spawn,advance}
}
