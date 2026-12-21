import {Vector3,CatmullRomCurve3,MathUtils} from 'three'
import spread from './spread.json' with {type:'json'}

export const HERO=45
// Flat LED artwork UV (0.561, 0.5) on LUUX, in the district's world coordinates.
// All launch heads, light trails and the star field use this one point.
export const STAR_ORIGIN=Object.freeze([-4.596928175141285,54.13263188736158,2.929773122403157])
// Two citizens at the northwest corner otherwise stand behind the facade.
// The shot applies the same temporary shift to each citizen and their guest.
export const sidewalkShift=id=>id===78?-5.2:id===79?-5.45:0
const random=(id,n)=>{const x=Math.sin((id+11)*173.183+n*651.724)*26113.31;return x-Math.floor(x)}
const v=(...a)=>new Vector3(...a)
export const ease=(x,a,b)=>MathUtils.smoothstep(x,a,b)

// A shot is evaluated from absolute time. Neither frame history nor camera
// position affects which citizen receives which visitor.
export function route(id,kind,dest,variant=0,scatter=spread[id]||0){
 dest.x+=sidewalkShift(id)
 const r=n=>random(id+variant*301,n),bias=n=>r(n)*2-1
 const {x,y,z}=dest,hero=id===HERO
 const north=z<0,east=!north&&x>0
 const start=hero?.42:.31+.96*r(1)**1.35
 const arrival=hero?4.02:3.29+1.24*r(2)+.18*Math.min(1,Math.hypot(x,z)/140)
 const gate=v(...STAR_ORIGIN),h=54+17*bias(4)
 const fan=north?v(-42-22*r(5),h+28*bias(6)+3,4+22*bias(7)):
   east?v(-11+26*bias(5),h+25*bias(6)+4,30+19*r(7)):
   v(-35-19*r(5),h+30*bias(6)+3,38+19*r(7))
 if(east&&fan.x>0&&fan.y>80)fan.y=78
 const side=bias(8)
 // Use the two long open streets for descent, turning in above the pavement.
 let cross=north?v(-52+side*18,26+32*r(9),z*.64-8):
   east?v(Math.max(6,x*.64),23+33*r(9),33+14*side):
   v(-62+side*17,25+30*r(9),z*.58+22)
 if(north&&x>-24) cross.set(-35-12*r(10),34+19*r(9),-65-8*r(6))
 if(north&&z>-16) cross.set(-45+side*12,24+25*r(9),4+12*bias(10))
 if(north&&x>0)cross.z=-81
 if(!north&&!east&&x>-16)cross.set(-22,31,31)
 const above=v(x,10+10*r(11),z)
 if(north&&x>0)above.z-=8
 const pad=dest.clone().add(v(0,1.53+r(10),0))
 if(north&&x>0)pad.z-=1.6
 const pts=hero?[gate,v(-39,71,9),v(-66,48,-42),v(-79,21,-99),v(-85.4,3.6,-126),dest]:
   [gate,fan,cross,above,pad,dest]
 // Nonuniform spacing follows the fast release with a slower approach.
 const curve=new CatmullRomCurve3(pts,false,'centripetal')
 const knots=hero?[0,.26,.53,.79,.94,1]:[0,.245,.565,.824,.952,1]
 const duration=arrival-start
 const t0=hero?.24:.26+.1*r(12)
 const diameter=hero?4.7:1.95+1.8*r(13)
 const targetWidth=kind===1?.135:.5
 const phase=r(14)*Math.PI*2
 // Expand outward before banking around the corner. Keep the gate clear
 // until a traveler has grown enough for the eyes and accessories to read.
 const angleNoise=n=>random(id+variant*301+scatter*391,n)
 const yaw=hero?-1.25:-.67+1.49*(2*angleNoise(23)-1)
 const flightX=Math.sin(yaw)*(38+10*angleNoise(25))
 const flightZ=12+Math.max(0,Math.cos(yaw))*25
 const flightY=hero?24:38*(2*angleNoise(24)-1)
 function point(t,out){
  if(t<=start)return out.copy(pts[0])
  if(t>=arrival)return out.copy(dest)
  const u=(t-start)/duration
  let k=0
  while(k<4&&u>knots[k+1])k++
  let f=(u-knots[k])/(knots[k+1]-knots[k])
  if(k===4)f=f+f*f*(1-f)
  curve.getPoint((k+f)/5,out)
  const curl=Math.sin(Math.PI*u)**2*(hero?.34:1+1.8*r(15))
  out.x+=curl*Math.cos(phase+u*9)
  out.y+=curl*Math.sin(phase+u*9)
  const age=t-start
  if(age<.8){
   const mix=1-ease(age,.04,.8)
   out.x+=(gate.x+flightX*age-out.x)*mix
   out.z+=(gate.z+flightZ*age-out.z)*mix
   out.y+=(gate.y+flightY*age-out.y)*mix
  }
  // Leave a short lane-change window around the first bend, then merge
  // back onto the edited approach to the original recipient.
  if(age<1.4&&scatter){
   const drift=ease(age,.23,.86)*(1-ease(age,.86,1.4))
   out.y+=6*(2*angleNoise(28)-1)*drift
   out.z+=4*(2*angleNoise(29)-1)*drift
  }
  return out
 }
 function scale(t){
  const size=1+(diameter/targetWidth-1)*(1-ease(t,start+duration*(hero?.59:.34),arrival-.08))
  const expand=hero?1:.84+.16*ease(t-start,.95,1.35)
  return Math.max(.0001,expand*size*ease(t,start,start+t0))
 }
 return {id,kind,start,arrival,phase,diameter,point,scale,hero,pts}
}
