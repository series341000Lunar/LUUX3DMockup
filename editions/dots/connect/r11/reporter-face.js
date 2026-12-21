import * as T from 'three'

// Static head-local skin in mm. Only the moving strokes need reprojecting.
export function reporterFace(head,{geo,skin,origin},mesh,mat){
 const p=geo.attributes.position,I=geo.index.array,tri=[]
 const points=Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i).sub(origin).multiplyScalar(1000))
 for(let i=0;i<I.length;i+=3){
  const a=I[i],b=I[i+1],c=I[i+2]
  if(skin.has(a)&&skin.has(b)&&skin.has(c))tri.push([points[a],points[b],points[c]])
 }
 function depth(x,y){
  let z=-Infinity
  for(const [a,b,c] of tri){
   const u=b.x-a.x,v=b.y-a.y,r=c.x-a.x,s=c.y-a.y,d=u*s-v*r
   if(Math.abs(d)<1e-6)continue
   const f=((x-a.x)*s-(y-a.y)*r)/d,h=(u*(y-a.y)-v*(x-a.x))/d
   if(f>=-1e-5&&h>=-1e-5&&f+h<=1.00001)z=Math.max(z,a.z+f*(b.z-a.z)+h*(c.z-a.z))
  }
  return z
 }
 const steps=24,rows=5
 const palette=[0x30202a,0x281924,0x231622,0xfff1d6,0x30202a,0x281924,0x231622,0xfff1d6,0xa54441,0x61272e]
 const geometry=new T.BufferGeometry(),idx=[],rgb=[]
 const pos=new T.BufferAttribute(new Float32Array(palette.length*(steps+1)*rows*3),3).setUsage(T.DynamicDrawUsage)
 for(const tint of palette){
  const color=new T.Color(tint)
  for(let i=0;i<=steps;i++)for(let j=0;j<rows;j++){
   const a=rgb.length/3
   rgb.push(...color.toArray())
   if(i<steps&&j<rows-1)idx.push(a,a+rows,a+1,a+1,a+rows,a+rows+1)
  }
 }
 geometry.setAttribute('position',pos)
 geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geometry.setIndex(idx)
 const ink=mat(0xffffff,true);ink.vertexColors=true
 const obj=mesh(head,'Reporter · expression',geometry,ink)
 obj.position.copy(origin);obj.scale.setScalar(.001);obj.frustumCulled=false;obj.castShadow=false
 let cursor
 function stroke(x,y,w,h,lift,curve){
  for(let i=0;i<=steps;i++){
   const t=2*i/steps-1,u=x+w*t,center=y+curve(t)
   const half=h*Math.sqrt(Math.max(0,1-t*t))
   for(let j=0;j<rows;j++){
    const v=center+half*(2*j/(rows-1)-1)
    pos.setXYZ(cursor++,u,v,depth(u,v)+lift)
   }
  }
 }
 return ({smile,syllable,blink,look,up,brow})=>{
  cursor=0
  const open=(1-blink)*(1-.19*smile)
  for(const sign of [-1,1]){
   const cx=sign*27,cy=26
   stroke(cx,cy+18+brow+sign*brow*.26,15.8,2.15,1.1,t=>4*(1-t*t)-2*sign*t)
   stroke(cx,cy+4.4*open,13,1.8+.3*blink,1.3,t=>1.5-(3.8+blink)*t*t+smile*t*sign)
   stroke(cx+look,cy+up*open,5.3*Math.min(1,open*2),6*open,1.8,()=>0)
   stroke(cx+look-1.55,cy+(up+2.15)*open,1.35*open,1.35*open,2.25,()=>0)
  }
  const width=15+7*smile-3*syllable
  const line=t=>(2+smile*7)*t*t+.65*t
  stroke(0,-26-2*syllable,width,2.05+3.75*syllable,1.25,line)
  stroke(0,-26-1.8*syllable,width*.84,3.9*syllable,1.9,t=>line(t*.84))
  pos.needsUpdate=true
 }
}
