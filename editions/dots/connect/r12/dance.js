import {Quaternion,Vector3} from 'three'
import rig from '../r11/music-rig.json' with {type:'json'}

const {sin,cos,PI}=Math
const V=(...p)=>new Vector3(...p)
const joint=name=>V(...rig.joints[name])
const arms=['Right','Left'].map((name,i)=>{
 const collar=joint(name+'Shoulder'),upper=joint(name+'Arm'),fore=joint(name+'ForeArm')
 return {s:2*i-1,collar,offset:upper.clone().sub(collar),a:upper.distanceTo(fore),b:fore.distanceTo(joint(name+'Hand'))}
})

// Construct both links in the moving chest frame. Azimuth is measured from
// the sternum's forward axis, elevation from horizontal, all in radians.
const axis=(s,yaw,elev)=>V(s*sin(yaw)*cos(elev),sin(elev),cos(yaw)*cos(elev))

// Only the last forearm ring bridges the right wrist on this mesh.
// Share the twist with that ring, leaving both arm links and the hand pivot fixed.
const wrist=joint('RightHand'),axisToHand=wrist.clone().sub(joint('RightForeArm')).normalize()
const cuff=rig.weights.RightForeArm.filter((id,k)=>{
 if(k%2)return false
 const d=wrist.clone().sub(V(...rig.bind[id])).dot(axisToHand)
 return d>0&&d<.12
})
export function rollWrist(tf,points){
 const axis=axisToHand.clone().transformDirection(tf.RightForeArm)
 const center=wrist.clone().applyMatrix4(tf.RightForeArm)
 const q=new Quaternion().setFromRotationMatrix(tf.RightHand)
 q.multiply(new Quaternion().setFromRotationMatrix(tf.RightForeArm).invert())
 const roll=2*Math.atan2(q.x*axis.x+q.y*axis.y+q.z*axis.z,q.w)
 for(const i of cuff)points[i].sub(center).applyAxisAngle(axis,roll*.58).add(center)
}

export function dance12(n,visitor,{arm,torso,rot}){
 const phase=2*PI*(n-1272-1.6)/15.5
 const beat=2*PI*((n-1272)*53/44/13.5-.2)
 const nod=Math.asin(visitor.morphTargetInfluences?.[0]||0)
 const tf=torso(-.102-.027*sin(beat),-.156+.042*cos(phase),.039*sin(phase-.52),
  rot(-.22+nod,-.54+.048*sin(phase),.055*cos(phase)))
 const chest=tf.Spine2
 for(const {s,collar,offset,a,b} of arms){
  const near=s<0,p=phase+s*.31
  const lift=.17+.125*sin(p+.46)
  const shoulder=offset.clone().applyQuaternion(rot(0,0,s*lift)).add(collar)
  const reach=.5+.5*sin(p+.12),follow=.5+.5*sin(p-.21)
  // On the middle upswing, fold the near forearm sooner so the fingers
  // pass to the left of the pink visitor's eyes in the T08 lens.
  const tuck=near?Math.exp(-(((n-1291)/3.1)**2)):0
  const azimuth=(near ? .49 : .89+.49*reach)+.055*cos(p)
  const upper=axis(s,azimuth,near?-1.04+.99*reach:-.84+1.32*reach)
  const fore=axis(s,azimuth-.24,near ? .97+.34*follow+.21*tuck : .76+.68*follow)
  const wrist=shoulder.addScaledVector(upper,a).addScaledVector(fore,b).applyMatrix4(chest)
  // Use the planned upper arm as the pole. The elbow stays on the same
  // side of the shoulder-to-wrist line through both changes of direction.
  const forward=axis(s,azimuth-.29,near?1.41+.13*sin(p-.47)+.17*tuck:1.30+.23*sin(p-.47))
  // Keep the right thumb towards the performer through all three lifts.
  const palm=near?V(1,0,-.22):V(-.68,0,.75)
  arm(tf,s,lift,wrist,upper.transformDirection(chest),forward.transformDirection(chest),palm.transformDirection(chest))
 }
 return tf
}
