import * as T from 'three'

const tau = Math.PI * 2
const ease = (a,b,t) => T.MathUtils.smoothstep(t,a,b)

export function makeChamber(scene) {
  const root = new T.Group()
  root.name = 'Orbital chamber'
  const previous = scene.background
  const sky = new T.Color(0x020619)
  scene.background = sky
  scene.add(root)
  const rotors = [], lamps = [], materials = new Set()
  const metal = new T.MeshPhongMaterial({
    vertexColors:true, specular:0x475975, shininess:68
  })
  const glass = new T.MeshPhongMaterial({
    color:0x3d98bc, transparent:true, opacity:.26, depthWrite:false,
    specular:0xffffff, shininess:80
  })
  const ink=0x060b1c, steel=0x20304d, silver=0x8ca7ba, pearl=0xc5d6e1
  const brass=0xc48748, mint=0x60fff3, violet=0xb794ff, gold=0xffca72
  const hemi = new T.HemisphereLight(0xcce6ff,0xa08ac6,1.07)
  root.add(hemi)
  function sun(color,power,x,y,z) {
    const l = new T.DirectionalLight(color,power)
    l.position.set(x,y,z)
    root.add(l)
    return l
  }
  const key = sun(0xfff0de,2.15,-4,6,7)
  sun(0x91caff,1.04,6,1,3)
  const rim = sun(0x81faff,2.8,2,4,-5)
  sun(0xffb5eb,1.3,-5,-2,-4)

  function mesh(parent,g,m) {
    const obj = new T.Mesh(g,m)
    materials.add(m)
    parent.add(obj)
    return obj
  }

  // Bake the machined cross sections into one indexed mesh per finish per rotor.
  function wheel(radius,z,speed,phase,delay,build) {
    const group = new T.Group()
    group.position.z=z
    root.add(group)
    rotors.push({group,z,speed,phase})
    const light = new T.MeshBasicMaterial({vertexColors:true})
    lamps.push({light,delay,phase})
    const batches = new Map()
    function band(r,w,h,d,color,count=1,fill=1,offset=0,finish=metal,bevel=.043) {
      if(!batches.has(finish)) batches.set(finish,{p:[],c:[],idx:[]})
      const {p,c,idx}=batches.get(finish)
      const tint = new T.Color(color)
      const a=radius+r, b=a+w, low=h-d, v=Math.min(w*.32,d*.32,bevel)
      const profile = v ? [[a,low],[b,low],[b,h-v],[b-v,h],[a+v,h],[a,h-v]] :
        [[a,low],[b,low],[b,h],[a,h]]
      const n=profile.length, steps=Math.ceil((z<-10?96:144)*fill/count)
      function point(i,theta) {
        const [x,y]=profile[i%n]
        p.push(x*Math.cos(theta),x*Math.sin(theta),y)
        const shade=finish===metal ? (y===low ? .075 : y<h ? .48 : 1) : 1
        c.push(tint.r*shade,tint.g*shade,tint.b*shade)
      }
      for(let j=0;j<count;j++) {
        const start=(j+offset)*tau/count, sweep=tau*fill/count
        for(let i=0;i<n;i++) {
          for(let k=0;k<=steps;k++) {
            const theta=start+sweep*k/steps, q=p.length/3
            point(i,theta)
            point(i+1,theta)
            if(k) idx.push(q-2,q,q-1,q-1,q,q+1)
          }
        }
        if(fill<1) for(let side=0;side<2;side++){
          const q=p.length/3
          for(let i=0;i<n;i++) point(side?n-1-i:i,start+sweep*side)
          for(let i=1;i<n-1;i++) idx.push(q,q+i,q+i+1)
        }
      }
    }
    const glow=(r,w,h,color,count,fill,offset)=>band(r,w,h,.045,color,count,fill,offset,light,0)
    build(band,glow)
    // Soft light spill without a full-screen bloom pass.
    const halo = new T.MeshBasicMaterial({
      transparent:true, depthWrite:false, blending:T.AdditiveBlending,
      vertexColors:true
    })
    lamps[lamps.length-1].halo=halo
    const arc = new T.RingGeometry(z>-8 ? Math.max(8.04,radius-1.6) : radius-1.6,radius+1.9,96,12)
    const pos = arc.attributes.position, rgb=[]
    const hue = new T.Color(z<-10 ? 0x7472ff : speed>0 ? mint : violet)
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i)
      const dist=Math.abs(Math.hypot(x,y)-radius-.18)
      const gain=(.32+.23*Math.cos(5*Math.atan2(y,x)))*Math.exp(-3.4*dist)
      rgb.push(hue.r*gain,hue.g*gain,hue.b*gain)
    }
    arc.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    mesh(group,arc,halo).position.z=.72
    for(const [m,{p,c,idx}] of batches) {
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(p,3))
      g.setAttribute('color',new T.Float32BufferAttribute(c,3))
      g.setIndex(idx)
      g.computeVertexNormals()
      mesh(group,g,m)
    }
  }

  // Recessed barrel and long radial vanes behind the outer bearing.
  wheel(12,-9,.014,0,.1,(b,l)=>{
    b(0,155,0,3,ink)
    b(.3,98,1,2,steel,36,.94)
    b(.6,97,1.1,1,ink,36,.84,.05)
    b(.8,30,1.36,.7,silver,36,.05,.03)
    l(.9,16,1.15,violet,36,.017,.11)
    b(2,1,1.5,.7,steel,12,.96)
    l(3.1,.06,1.2,mint)
  })
  wheel(18,-6.7,-.027,0,.28,(b,l)=>{
    for(const r of [0,5,14,24]) {
      b(r,2,0,1,ink)
      b(r+.15,1.55,.38,.6,steel,36,.93)
      b(r+.26,.12,.46,.22,silver,12,.83)
      l(r+.54,.079,.43,mint,12,.6)
      l(r+1.25,.24,.43,gold,144,.23)
      b(r+1.8,.09,.27,.5,brass)
    }
  })
  for(let i=0;i<3;i++) {
    const accent=[mint,gold,violet][i]
    wheel(8.2+i*1.65,-7.25+i*1.38,[.24,-.15,.086][i],i*1.7,.18*i,(b,l)=>{
      b(0,1.55,0,1.55,ink)
      b(-.025,.15,.16,1.5,silver)
      l(.15,.065,.04,accent)
      b(.25,1.05,.32,.56,steel,24,.985)
      b(.28,.98,.49,.3,i===1?silver:pearl,12,.73)
      b(.49,.55,.505,.065,ink,12,.54,.09)
      l(.57,.04,.52,accent,12,.47,.12)
      l(.71,.19,.52,accent,12,.04,.12)
      b(.33,.84,.54,.45,brass,12,.042,.755)
      b(.4,.69,.45,.3,ink,12,.14,.82)
      l(.45,.58,.47,accent,144,.14,0)
      b(1.34,.08,.21,.5,silver)
      l(1.46,.03,.08,accent,48,.81)
      b(.16,1.22,.63,.12,pearl,12,.16,.81,glass)
    })
  }

  for(let i=0;i<9;i++) {
    const color=[violet,mint,gold][i%3]
    wheel(6.9-i*.41,-10.6-i*4.5,(i%2?-1:1)*(.19+i*.038),i*.48,.48+i*.14,(b,l)=>{
      b(0,1.21,0,1.4,ink)
      b(.03,.12,.09,1.4,silver)
      b(.25,.75,.18,.6,steel,18,.965)
      b(.26,.21,.3,.4,i%2?brass:silver,18,.71)
      l(.16,.055,.1,color)
      l(.57,.15,.21,color,9,.64)
      l(.83,.105,.21,color,108,.24)
      b(1.1,3,.02,1,steel,18,.08)
      b(2.7,.6,-.3,4.3,ink)
      l(1.15,.034,.05,color,18,.93)
    })
  }

  function apply(t) {
    const ignition=ease(0,2,t), draw=ease(7.6,9,t)
    const time=t*.46+Math.max(0,t-1)**2*.105+draw*3.2
    key.intensity=1.52+.65*ignition+.35*draw
    rim.intensity=1.1+1.65*ignition+.38*Math.sin(3*t)+draw
    for(const {group,z,speed,phase} of rotors) {
      group.rotation.z=phase+time*speed
      if(z<-10) group.position.z=z+(z+9)*(.16*ease(0,8,t)+.53*draw)
    }
    for(const {light,halo,delay,phase} of lamps) {
      halo.opacity=ease(delay,delay+.9,t)*(.64+.18*Math.sin(3*t+phase)+.4*draw)
      light.color.setScalar(.024+ease(delay,delay+.7,t)*(.85+.15*Math.cos(4*t-phase)+.6*draw))
    }
  }
  function dispose() {
    root.removeFromParent()
    if(scene.background===sky) scene.background=previous
    root.traverse(o=>o.geometry?.dispose())
    for(const material of materials) material.dispose()
  }
  apply(0)
  return {apply,dispose}
}


