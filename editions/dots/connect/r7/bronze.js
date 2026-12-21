import * as T from 'three'
import bind from './bronze.json' with {type:'json'}
import {ease} from '../routes.js'

// Temporary geometry for T14 only. The right hand, scabbard and pedestal
// remain in the authored casting. All coordinates are local to its plinth.
export function bronze(people){
 const source=people.parent.getObjectByName('Yi_Monument').getObjectByName('Admiral_Yi')
 const base=source.geometry,geo=base.clone()
 const {position:p,normal:n}=geo.attributes
 if(p.count!==bind.count)throw Error('Unexpected bronze geometry')
 const data=new Int32Array(Uint8Array.from(atob(bind.bytes),c=>c.charCodeAt(0)).buffer)
 const links=bind.links.map(({p,q})=>({pivot:new T.Vector3(...p),q:new T.Quaternion(...q),transform:new T.Matrix4()}))
 const v=new T.Vector3(),dir=v.clone(),tip=v.clone(),nv=v.clone(),tmp=v.clone()
 const turn=new T.Quaternion(),helmet=new T.Quaternion(...bind.helmet.q),neck=new T.Vector3(...bind.helmet.p)
 const a=new T.Matrix4()
 function apply(n7){
  // Start from the supplied fixed casting. Lead with the helmet, then
  // unfold the arm and finally turn the open palm just before the spark.
  const glance=ease(n7,1516,1539)
  const weights=[ease(n7,1521,1550),ease(n7,1524,1552),ease(n7,1528,1554)]
  for(const [i,{pivot:o,q,transform:m}] of links.entries()){
   m.makeTranslation(o.x,o.y,o.z)
    .multiply(a.makeRotationFromQuaternion(turn.identity().slerp(q,weights[i])))
    .multiply(a.makeTranslation(-o.x,-o.y,-o.z))
   if(i)m.premultiply(links[i-1].transform)
  }
  for(let j=0;j<data.length;j+=11){
   const i=data[j],head=data[j+7]/65535
   v.fromArray(data,j+1).multiplyScalar(1e-6)
   dir.fromArray(data,j+4).multiplyScalar(1/32767)
   if(head){
    turn.identity().slerp(helmet,glance*head)
    tip.copy(v).sub(neck).applyQuaternion(turn).add(neck)
    nv.copy(dir).applyQuaternion(turn)
   }else{
    const remainder=1-(data[j+8]+data[j+9]+data[j+10])/65535
    tip.copy(v).multiplyScalar(remainder);nv.copy(dir).multiplyScalar(remainder)
    for(let k=0;k<3;k++){
     const w=data[j+8+k]/65535
     if(!w)continue
     const m=links[k].transform
     tip.addScaledVector(tmp.copy(v).applyMatrix4(m),w)
     nv.addScaledVector(tmp.copy(dir).transformDirection(m),w)
    }
   }
   // Converge to the exact, already textured edition mesh.
   const end=ease(n7,1547,1554)
   tip.lerp(tmp.fromBufferAttribute(base.attributes.position,i),end)
   nv.lerp(tmp.fromBufferAttribute(base.attributes.normal,i),end).normalize()
   p.setXYZ(i,tip.x,tip.y,tip.z);n.setXYZ(i,nv.x,nv.y,nv.z)
  }
  p.needsUpdate=n.needsUpdate=true;geo.computeBoundingSphere()
  source.geometry=geo
 }
 function restore(){if(source.geometry===geo)source.geometry=base}
 return {apply,restore,dispose(){restore();geo.dispose()}}
}
