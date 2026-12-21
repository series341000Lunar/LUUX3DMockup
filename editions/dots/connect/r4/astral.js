import * as T from 'three'
import {spiral} from '../r3/stars.js'
import {hold,morph,blossom} from './timing.js'
import {ease} from '../routes.js'

const noise=(i,j)=>{
 const n=Math.sin(i*162.38+j*74.98)*51792.04
 return n-Math.floor(n)
}
const V=()=>new T.Vector3()
const tau=2*Math.PI
// Give each city visitor a place on the spiral and a permanent seat in
// Blossom. Each point actually travels through both marks, including the
// large grains exported to USD. The veil and the camera stay continuous.
export function makeAstral(nodes,city,{hub,east,up,normal}){
 const path=spiral().getSpacedPoints(2400)
 const point=(u,i,body)=>{
  const k=Math.floor(u*2399),p=path[k],t=path[k+1].clone().sub(p).normalize()
  const strand=i%2?1:-1
  const loose=!body&&noise(i,13)<.18
  const scatter=(noise(i,14)+noise(i,15)+noise(i,16)-1.5)*(loose?1.94:.25)
  const d=(strand*.47+scatter)*(1-.69*u)*Math.min(1,(1-u)*14)
  return hub.clone().addScaledVector(east,(p.x+t.y*d+.10)*5.12)
   .addScaledVector(up,(p.y-t.x*d-1.88)*5.12)
   .addScaledVector(normal,(noise(i,17)-.5)*(body?.14:1.72))
 }
 const large=nodes.map((n,i)=>point((i+.48)/nodes.length,i,true))
 // Match nearby origins to the two winding strands to keep the reveal legible.
 const cost=(i,j)=>nodes[i].init.distanceToSquared(large[j])+.43*nodes[i].goal.distanceToSquared(large[j])
 for(let k=0;k<8;k++){
  let swaps=0
  for(let i=0;i<nodes.length;i++)for(let j=0;j<i;j++){
   if(cost(i,j)+cost(j,i)<cost(i,i)+cost(j,j)){
    const p=large[i];large[i]=large[j];large[j]=p;swaps++
   }
  }
  if(!swaps)break
 }
 const all=nodes.concat(city)
 const movers=all.map((n,i)=>{
  const main=i<nodes.length
  const six=main?large[i]:point(noise(i,12),i,false)
  const target=n.goal.clone()
  const delta=target.clone().sub(six)
  const bend=V().crossVectors(normal,delta).multiplyScalar(.19+.19*noise(i,7))
  bend.addScaledVector(normal,11*(noise(i,9)-.5))
  n.finish=4.52+.495*noise(i,49)
  return {n,six,target,bend,phase:noise(i,31)}
 })
 const ice=new T.Color(0x9ccaff),white=new T.Color(0xfffaf4),gold=new T.Color(0xffc880)
 const centre=hub.clone().addScaledVector(east,.512).addScaledVector(up,-9.6256)
 const satellites=city.map((n,i)=>{
  const seed=noise(i,82),hue=noise(i,77)
  const color=hue>.80?gold:hue>.36?white:ice
  const flecks=Array.from({length:3},(_,j)=>{
   const a=noise(i,j+92)*tau,d=.15+2.17*noise(i,j+95)
   return east.clone().multiplyScalar(Math.cos(a)*d).addScaledVector(up,Math.sin(a)*d)
  })
  return {n,seed,color,flecks}
 })
 const p=V()
 let opacity=0,tick=0
 function apply(frame,t){
  tick=frame
  const u=T.MathUtils.clamp((frame-morph+1)/(blossom-morph+1),0,1)
  opacity=ease(t,3.45,4.87)*(1-ease(u,.4,1))
  for(const {n,six,target,bend,phase} of movers){
   if(u===0)n.goal.copy(six)
   else if(u===1)n.goal.copy(target)
   else{
    const travel=ease(u,.17*phase,.8+.2*phase)
    const w=Math.sin(travel*Math.PI)
    n.goal.lerpVectors(six,target,travel).addScaledVector(bend,w)
    n.goal.addScaledVector(normal,Math.sin(phase*23+u*6)*w*1.32)
   }
  }
  // Keep the vector hidden until the loose points have traced its openings.
  return Math.min(t,3.95+1.066666666666667*ease(u,.54,1))
 }
 function scatter(field){
  if(!opacity)return
  const seconds=tick/30
  for(const {n,seed,color,flecks} of satellites){
   const flicker=.5+.5*Math.sin(seed*501+seconds*(1.8+seed*3.1))
   const flux=opacity*(.57+.66*flicker)*(.31+1.53*seed**4)
   field.put(n.goal,color,.31+1.21*seed**6,flux,seed>.95?.67:0)
   for(let j=0;j<flecks.length;j++){
    p.copy(n.goal).add(flecks[j])
    field.put(p,color,.24+.33*seed,flux*(.35+.13*j))
   }
  }
  field.put(centre,ice,15.8,opacity*.71,.41)
  field.put(centre,white,6.32,opacity*2.12,1.4)
  field.put(centre,gold,2.68,opacity*2.68,.48)
 }
 // Break the evenly spaced highlights of the 208 hero points. Preserve
 // the full star count, using fewer large flares and many fine grains.
 const weight=seed=>1-opacity*(.74-.74*seed**4)
 return {apply,scatter,weight}
}
