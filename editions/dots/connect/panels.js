import { CanvasTexture, SRGBColorSpace } from 'three'

const tau = 2 * Math.PI
const palette = ['#68ffed','#89dcff','#b2afff','#edbaff','#ffacc9','#ffdf98','#bdffbd']
function ease(a,b,t){
  const u = Math.max(0,Math.min(1,(t-a)/(b-a)))
  return u*u*(3-2*u)
}
function surface(w,h){
  const canvas = document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  return canvas.getContext('2d')
}
function gradient(g,stops){
  for(const [p,c] of stops) g.addColorStop(p,c)
  return g
}

// Cache the luminous falloff and chromatic rim once, then project at each depth.
function iris(){
  const c=surface(768,768)
  c.translate(384,384)
  c.fillStyle=gradient(c.createRadialGradient(0,0,0,0,0,384),[
    [0,'#fff0'],[.46,'#fff0'],[.65,'#fff2'],[.736,'#fff6'],
    [.754,'#fffb'],[.76,'#fff'],[.766,'#fff5'],[.79,'#fff2'],
    [.81,'#fff4'],[.813,'#fff1'],[1,'#fff0']
  ])
  c.fillRect(-384,-384,768,768)
  c.globalCompositeOperation='source-in'
  c.fillStyle=gradient(c.createConicGradient(0,0,0),[
    [0,'#5133ac'],[.13,'#ecacff'],[.27,'#623dec'],[.44,'#14266a'],
    [.61,'#33ecd9'],[.7,'#97faff'],[.82,'#2354dd'],[1,'#5133ac']
  ])
  c.fillRect(-384,-384,768,768)
  return c.canvas
}

function halo(color){
  const c=surface(96,96)
  c.fillStyle=gradient(c.createRadialGradient(48,48,0,48,48,48),[
    [0,'#fff'],[.18,color],[.22,color+'80'],[.43,color+'30'],[1,color+'00']
  ])
  c.fillRect(0,0,96,96)
  return c.canvas
}

function portal(material,wide,ring,halos){
  const w=wide?1034:788, h=wide?320:960
  const c=surface(w,h)
  const map=new CanvasTexture(c.canvas)
  map.flipY=false
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  let seed=wide?79:337
  function random(){
    seed=seed*16807%2147483647
    return seed/2147483647
  }
  const dust=Array.from({length:wide?380:680},()=>({
    a:random()*tau, z:random(), size:random()**5, phase:random()*tau,
    index:Math.floor(random()*palette.length)
  }))
  const x=w*(wide ? .61:.561), y=h*.5
  const rx=w*(wide ? .54:.59), ry=h*.56
  const base=gradient(c.createRadialGradient(0,0,0,0,0,1.6),[
    [0,'#231961'],[.22,'#131149'],[.54,'#080928'],[.84,'#060623'],[1,'#21134e']
  ])
  const flare=gradient(c.createRadialGradient(0,0,0,0,0,1),[
    [0,'#ffffff'],[.075,'#e8ffff'],[.21,'#61eaffbb'],[.48,'#5958ff55'],[1,'#762bff00']
  ])
  const border=surface(w,h)
  border.globalCompositeOperation='lighter'
  for(let i=0;i<4;i++){
    border.save()
    border.translate(i===1||i===2?w:0,i>=2?h:0)
    border.rotate(i*Math.PI/2)
    const color=i<2?'#49fafa':'#cf87ff'
    const d=h*.16
    border.fillStyle=gradient(border.createLinearGradient(0,0,0,d),[
      [0,'#efffff'],[.026,color],[.033,color+'80'],[.16,color+'3a'],[1,color+'00']
    ])
    border.fillRect(0,0,i%2?h:w,d)
    border.restore()
  }

  let previous, last
  function paint(t){
    const charge=ease(0,.35,t)
    const fire=ease(.35,.52,t)*(1-ease(.86,1.6,t))
    const echo=ease(.35,.65,t)*(1-ease(1.6,3,t))
    const settle=ease(3,5,t)
    const travel=.105*t-.31*charge+1.45*ease(.35,1.65,t)+.36*ease(1.25,3,t)
    const power=.66+.17*charge+.15*fire-.22*settle
    c.save()
    c.clearRect(0,0,w,h)
    c.translate(x,y)
    c.scale(rx,ry)
    c.fillStyle=base
    c.fillRect(-2,-2,4,4)
    c.globalCompositeOperation='lighter'
    for(let i=0;i<10;i++){
      const z=(i/10+travel*.35+2)%1
      const r=.087*Math.exp(z*3.52)
      c.save()
      c.rotate(.76*Math.sin(4.8*z+.8*t)+(wide?Math.PI:0))
      c.globalAlpha=power*ease(0,.16,z)*(1-ease(.83,1,z))*(.73+.26*Math.cos(z*14-travel*4))
      c.drawImage(ring,-r,-r,2*r,2*r)
      c.restore()
    }
    const size=.34-.11*charge+.76*fire+.36*echo+.24*ease(.35,1.6,t)-.21*settle
    c.scale(size,size)
    c.globalAlpha=power
    c.fillStyle=flare
    c.fillRect(-1,-1,2,2)
    c.restore()

    c.save()
    c.globalCompositeOperation='lighter'
    for(const p of dust){
      const z=(p.z+travel*(.39+.11*p.size)+2)%1
      const r=.053*Math.exp(z*3.56)
      const a=p.a+.22*t+.56*z
      const dx=rx*r*Math.cos(a),dy=ry*r*Math.sin(a)
      const u=x+dx,v=y+dy
      if(u< -24||v< -24||u>w+24||v>h+24) continue
      const radius=(.8+17*p.size*p.size)*(.22+r)*(wide ? .63:1)
      c.globalAlpha=ease(0,.21,z)*(.76+.24*Math.sin(p.phase+t*3))*(1-.26*settle)
      const color=palette[p.index]
      if(radius>2){
        const d=radius*5
        c.drawImage(halos[p.index],u-d,v-d,d*2,d*2)
      }
      c.fillStyle=color
      if(fire>.01&&p.size<.25){
        c.strokeStyle=color
        c.lineWidth=radius
        c.beginPath()
        c.moveTo(u,v)
        c.lineTo(u-dx*.087*fire,v-dy*.087*fire)
        c.stroke()
      }
      c.beginPath()
      if(radius>2) c.globalCompositeOperation='source-over'
      c.arc(u,v,radius,0,tau)
      c.fill()
      if(radius>2) c.globalCompositeOperation='lighter'
    }
    c.globalAlpha=power
    c.drawImage(border.canvas,0,0)
    c.restore()
    map.needsUpdate=true
  }
  return {
    apply(t){
      if(t!==last){paint(t);last=t}
      if(material.map!==map){
        previous=material.map
        material.map=map
      }
    },
    restore(){
      if(material.map===map) material.map=previous
    },
    dispose(){map.dispose()}
  }
}

export function makePanels(screens){
  const ring=iris(), halos=palette.map(halo)
  const panels=[portal(screens.Ilmin.material,true,ring,halos)]
  function restore(){for(const panel of panels) panel.restore()}
  return {
    apply(t){
      if(!Number.isFinite(t)||t< -9||t>5) return restore()
      for(const panel of panels) panel.apply(t)
    },
    restore,
    dispose(){restore();for(const panel of panels) panel.dispose()}
  }
}
