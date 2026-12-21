import rig from '../r5/selfie-rig.json' with {type:'json'}

// Same lengths as the two-link solve in selfie.pose, in citizen metres.
const {LeftArm:a,LeftForeArm:b,LeftHand:c}=rig.joints
const distance2=(p,q)=>p.reduce((sum,x,i)=>sum+(x-q[i])**2,0)
const upper2=distance2(a,b),lower2=distance2(b,c)

export function leftElbow(n,side,pole,ray,from,to,spine){
 if(side!=='Left'||n<=1381||n>=1449)return
 // The elbow can move around the shoulder-wrist axis without changing
 // either endpoint. Find the centre and radius of that circle.
 const d=from.distanceTo(to)
 if(d<1e-6)return
 const along=(d*d+upper2-lower2)/(2*d)
 const radius=Math.sqrt(Math.max(0,upper2-along*along))
 if(radius<1e-6)return
 const center=from.clone().addScaledVector(ray,along)
 // In spine space the sleeve clears the jacket at a projected elbow
 // distance of 231 mm along this outward and forward chest normal.
 const normal=from.clone().set(.56,0,Math.sqrt(1-.56*.56)).transformDirection(spine)
 const origin=from.clone().setFromMatrixPosition(spine)
 const x=radius*normal.dot(pole)
 const y=radius*normal.dot(ray.clone().cross(pole))
 const reach=Math.hypot(x,y)
 if(reach<1e-6)return
 const gap=.237-normal.dot(center.sub(origin))-x
 // Round the onset over 12 mm so the elbow eases away before contact.
 const band=.006
 if(gap<=-band)return
 const move=gap>=band?gap:(gap+band)**2/(4*band)
 const phase=Math.atan2(y,x)
 const angle=phase-Math.sign(phase||1)*Math.acos(Math.min(1,(x+move)/reach))
 pole.applyAxisAngle(ray,angle)
 pole.addScaledVector(ray,-pole.dot(ray)).normalize()
}
