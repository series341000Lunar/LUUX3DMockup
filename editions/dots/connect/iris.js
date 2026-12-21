import * as THREE from 'three'

const tau = Math.PI * 2
const count = 12, pitch = tau / count
const clamp = x => Math.max(0, Math.min(1, x))
const smooth = x => x*x*(3-2*x)

export function makeIris(scene) {
  const root = new THREE.Group()
  root.name = 'LUUX • iris'
  root.position.z = 4
  scene.add(root)
  const metal = new THREE.MeshBasicMaterial({vertexColors:true, side:THREE.DoubleSide})
  const tint = new THREE.Color()
  function grid(cols, rows, dynamic=false) {
    const g = new THREE.BufferGeometry()
    const pos = new THREE.BufferAttribute(new Float32Array(cols*rows*3),3)
    const rgb = new THREE.BufferAttribute(new Float32Array(cols*rows*3),3)
    if(dynamic) {
      pos.setUsage(THREE.DynamicDrawUsage)
      rgb.setUsage(THREE.DynamicDrawUsage)
    }
    g.setAttribute('position',pos)
    g.setAttribute('color',rgb)
    const indices=[]
    for(let y=1;y<rows;y++) for(let x=1;x<cols;x++) {
      const i=y*cols+x
      indices.push(i-cols-1,i-cols,i, i-cols-1,i,i-1)
    }
    g.setIndex(indices)
    function vertex(i,r,a,z,color,k=1) {
      pos.setXYZ(i,r*Math.cos(a),r*Math.sin(a),z)
      tint.set(color)
      rgb.setXYZ(i,tint.r*k,tint.g*k,tint.b*k)
    }
    return {g,vertex,refresh(){pos.needsUpdate=rgb.needsUpdate=true}}
  }
  // Turned housing. Baked studio reflections keep the finish independent of tunnel lights.
  const profile = [
    [10.38,-.55,0x0a1222],[10,-.39,0x465978],[10,.06,0x132034],
    [10,.10,0x75ffff],[10.045,.155,0xecffff],[10.11,.18,0x42dce9],
    [10.14,.19,0x193352],[10.21,.22,0x071123],[10.24,.28,0xfbe5ba],
    [10.29,.29,0xc38c54],[10.34,.27,0x1c2b42],[10.41,.32,0x899bb0],
    [10.46,.33,0x415671],[10.92,.33,0x1b2941],[10.96,.29,0x071222],
    [11.01,.28,0x111e33],[11.04,.32,0xffdf9f],[11.09,.32,0xfff3da],
    [11.15,.27,0x996639],[11.20,.23,0x172b41],[11.24,.24,0x62edff],
    [11.27,.24,0xcafaff],[11.30,.23,0x14233a],[11.46,.08,0x60778c],
    [11.48,.01,0x1a2840],[11.48,-.44,0x091328],[11.36,-.55,0x415471],
    [10.38,-.55,0x0a1222]
  ]
  const ring=grid(profile.length,385)
  for(let i=0;i<=384;i++) {
    const a=tau*i/384
    const key=.42+.42*Math.cos(2*a-1)+.9*Math.cos(3*a+.6)**12
    profile.forEach(([r,z,c],j)=>ring.vertex(i*profile.length+j,r,a,z,c,
      [3,4,5,20,21].includes(j) ? 1 : .32+key*.85))
  }
  root.add(new THREE.Mesh(ring.g,metal))
  const marks=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),144)
  const marker=new THREE.Object3D()
  for(let i=0;i<144;i++){
    const a=i*tau/144, major=i%12===0
    const length=major ? .36 : i%3===0 ? .21 : .095
    marker.rotation.z=a
    marker.position.set((10.86-length/2)*Math.cos(a),(10.86-length/2)*Math.sin(a),.344)
    marker.scale.set(length,major ? .116 : .045,.024)
    marker.updateMatrix()
    marks.setMatrixAt(i,marker.matrix)
    marks.setColorAt(i,tint.set(major?0xffe3ad:i%3===0?0x97ffff:0x8196ab))
  }
  root.add(marks)

  // Each leaf cuts a radius-14 arc. Clip hidden overlaps at the intersection
  // with the neighbouring arc and roll the trailing lip under its neighbour.
  const rows=97
  const colors=[0x050c19,0x091324,0x344c67,0x607791,0x263c58,0x152940,
    0x1c304a,0x2e4663,0x495e78,0x21324c,0x081326,0x68efff,0xffefce,0x997043,0x0a1121]
  const n=colors.length
  const blade=grid(n,rows,true)
  blade.g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),11)
  const leaves=new THREE.InstancedMesh(blade.g,metal,count)
  const matrix=new THREE.Matrix4()
  for(let i=0;i<count;i++) leaves.setMatrixAt(i,matrix.makeRotationZ(i*pitch))
  root.add(leaves)
  const pin=new THREE.Mesh(new THREE.SphereGeometry(.093,24,12),new THREE.MeshBasicMaterial({color:0xfff9df}))
  pin.position.z=.085
  root.add(pin)
  const halo=grid(2,65)
  for(let i=0;i<=64;i++){
    halo.vertex(i*2,.04,i*tau/64,.10,0x8ffaff)
    halo.vertex(i*2+1,.47,i*tau/64,.10,0x000000)
  }
  const glow=new THREE.Mesh(halo.g,new THREE.MeshBasicMaterial({
    vertexColors:true,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false
  }))
  root.add(glow)
  let last=-1
  function apply(t){
    const u=smooth(clamp((t-.65)/1.4))
    if(last===u)return
    last=u
    leaves.visible=u<1
    pin.visible=glow.visible=u<.01
    pin.scale.setScalar(clamp(1-u*100))
    glow.material.opacity=clamp(1-u*100)
    if(u===1)return
    const R=14, a=10.001*u, d=R-a
    const h=pitch/2
    const join=Math.sqrt(R*R-d*d*Math.sin(h)**2)-d*Math.cos(h)
    const pivot=10.5, arm=7
    leaves.rotation.z=Math.acos((pivot*pivot+d*d-arm*arm)/(2*pivot*d))-.18
    for(let j=0;j<rows;j++){
      const r=j<12 ? a+(join-a)*(j/12)**2 : join+(10.42-join)*((j-12)/(rows-13))**1.6
      const right=r===0?Math.PI/2:Math.acos(Math.max(-1,Math.min(1,(R*R-r*r-d*d)/(2*r*d))))
      const width=Math.min(pitch,2*right)
      const e=Math.min(.105,.074/Math.max(.01,r*width))
      const fractions=[0,e*.5,e,e*1.4,.19,.31,.50,.64,.76,.83,1-e*1.5,1-e,1-e*.45,1,1]
      for(let i=0;i<n;i++){
        const f=fractions[i], angle=right-width*(1-f)
        const shine=.55+.74*Math.cos(angle+u*1.7-.65)**8+.38*Math.cos(r*.35-.7)**6
        blade.vertex(j*n+i,r,angle,i===14 ? -.09 : -.085+.108*f-(i===13 ? .025 : 0),colors[i],i>=11?1:shine)
      }
    }
    blade.refresh()
  }
  apply(0)
  return {apply,dispose(){
    root.removeFromParent()
    const resources=new Set()
    root.traverse(obj=>{
      if(obj.isInstancedMesh)obj.dispose()
      if(obj.isMesh){resources.add(obj.geometry);resources.add(obj.material)}
    })
    resources.forEach(resource=>resource.dispose())
  }}
}
