import {arc,flight} from '../r8/signature.js'

// Interpolate position and velocity in screen heights. The last tangent
// matches the original ink reveal in both axes. Only light crosses the iris.
function hermite(t,a,b,p,q,va,vb){
 const x=(t-a)/(b-a)
 return p+(q-p)*x*x*(3-2*x)+(b-a)*x*(1-x)*(va*(1-x)-vb*x)
}
export function escape(p,f,eye,aspect){
 const unit=Math.min(aspect*.60,.56)*.001
 const x=flight(Math.max(0,Math.min(36,f-2040)))
 if(f>=2040)return p.set(.5*aspect+x*unit,.5-arc(x)*unit)
 const room=Math.min(1,aspect/1.2)
 const startX=eye.x+.029,startY=eye.y+.012
 const x1=eye.x+.069*room,y1=eye.y+.178*room
 const xe=.5*aspect+x*unit,ye=.5-arc(x)*unit
 const x2=xe+.109*room,y2=ye+.185*room
 if(f<=2019)return p.set(
  hermite(f,2010,2019,startX,x1,0,-.014*room),
  hermite(f,2010,2019,startY,y1,0,.017*room))
 if(f<=2033)return p.set(
  hermite(f,2019,2033,x1,x2,-.014*room,-.033*room),
  hermite(f,2019,2033,y1,y2,.017*room,-.024*room))
 const vx=1450*1.45/36*unit,vy=-vx*(130*.0058*Math.cos((x+45)*.0058)-.036)
 return p.set(hermite(f,2033,2040,x2,xe,-.033*room,vx),hermite(f,2033,2040,y2,ye,-.024*room,vy))
}
