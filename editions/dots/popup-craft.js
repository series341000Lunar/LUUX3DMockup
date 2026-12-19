// Modular Cheonggye Plaza pop-up. All distances are in metres.
// The print sheet is embedded so the file:// player and web player match.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import print from './popup-print.json' with {type:'json'}

const P=Math.PI
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const white='#fffefa', snow='#eff2f6', ink='#151824', metal='#a7b2be',oak='#e8b67d'
export const swatches=['#2466fc','#afdf47','#ffcb24','#ff70b5','#ee4c95','#ffae11']
export const frame=new T.Matrix4().makeRotationY(-.086).setPosition(0,.171,28.63)
export const world=(x,y,z)=>V(x,y,z).applyMatrix4(frame)
export const models=['Felipe','Todd','Alfred','Iggy','Headphones','Shades']

function round(w,h,r){
 const a=w/2,b=h/2,t=Math.min(a,b,r)
 const s=new T.Shape()
 s.moveTo(-a+t,-b);s.lineTo(a-t,-b);s.absarc(a-t,-b+t,t,-P/2,0)
 s.lineTo(a,b-t);s.absarc(a-t,b-t,t,0,P/2)
 s.lineTo(-a+t,b);s.absarc(-a+t,b-t,t,P/2,P)
 s.lineTo(-a,-b+t);s.absarc(-a+t,-b+t,t,P,P*1.5)
 return s
}

function surface(name,params,night,light,fill=0){
 const material=new T.MeshStandardMaterial({name:'Pop / '+name,vertexColors:true,...params})
 if(light||fill){
  material.customProgramCacheKey=()=> 'dots-pop-'+name+'-'+light+'-'+fill
  material.onBeforeCompile=shader=>{
   shader.uniforms.plazaNight=night
   shader.fragmentShader='uniform float plazaNight;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * ('+fill.toFixed(4)+' + '+light.toFixed(4)+' * smoothstep(0.1,0.98,plazaNight));')
  }
 }
 return material
}

export async function craft(people,night){
 const site=new T.Group()
 site.name='Dotsaeng Plaza'
 site.matrix.copy(frame);site.matrixAutoUpdate=false
 const art=await new T.TextureLoader().loadAsync(print.url)
 art.colorSpace=T.SRGBColorSpace
 art.anisotropy=8
 art.name='Dotsaeng / exhibition graphics'
 const types={
  shell:surface('porcelain',{roughness:.58},night,.18,.055),
  enamel:surface('enamel',{roughness:.33},night,.24,.055),
  wood:surface('ash',{roughness:.71},night,.14,.05),
  steel:surface('alloy',{roughness:.37,metalness:.52},night,.095,.015),
  diffuser:surface('edge',{roughness:.38},night,1.68,.39),
  print:surface('printed',{roughness:.61,map:art,alphaTest:.43},night,.49,.152),
  led:surface('lightbox',{roughness:.53,map:art,alphaTest:.43},night,.74,.30),
  decal:surface('wayfinding',{roughness:.72,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1},night,.22,.036),
  glazing:surface('acrylic',{color:0xf4fcff,transparent:true,opacity:.149,depthWrite:false,side:T.FrontSide,roughness:.13,metalness:.10},night,.22)
 }
 const occ=document.createElement('canvas');occ.width=occ.height=128
 const ctx=occ.getContext('2d'),fade=ctx.createRadialGradient(64,64,0,64,64,64)
 for(const [t,a] of [[0,.48],[.48,.36],[.78,.112],[1,0]])fade.addColorStop(t,'rgba(20,25,38,'+a+')')
 ctx.fillStyle=fade;ctx.fillRect(0,0,128,128)
 const shadeMap=new T.CanvasTexture(occ)
 types.shade=new T.MeshBasicMaterial({name:'Pop / contacts',map:shadeMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 const store=new Map(),stock=new Map(),dolls=new Map(),walls=[],labels=[],plinths=[]
 const cache=(key,fn)=>{if(!stock.has(key))stock.set(key,fn());return stock.get(key)}
 let basis=new T.Matrix4(),heading=0
 const tmp=new T.Matrix4(),norm=new T.Matrix3(),p=V(),n=V(),rgb=new T.Color(),q=new T.Quaternion(),rot=new T.Euler()
 const unit=V(1,1,1)
 function at(x,y,z,a,fn){
  const old=basis,turn=heading
  basis=basis.clone().multiply(new T.Matrix4().makeRotationY(a).setPosition(x,y,z));heading+=a
  fn()
  basis=old;heading=turn
 }
 function place(g,x,y,z,color,key='shell',rx=0,ry=0,rz=0,scale=unit,uv=null){
  if(!store.has(key))store.set(key,{pos:[],norm:[],col:[],uv:[],idx:[]})
  const out=store.get(key),k=out.pos.length/3
  q.setFromEuler(rot.set(rx,ry,rz,'YXZ'))
  tmp.compose(p.set(x,y,z),q,scale).premultiply(basis)
  norm.getNormalMatrix(tmp);rgb.set(color)
  const a=g.attributes
  for(let i=0;i<a.position.count;i++){
   p.fromBufferAttribute(a.position,i).applyMatrix4(tmp)
   n.fromBufferAttribute(a.normal,i).applyNormalMatrix(norm)
   out.pos.push(p.x,p.y,p.z);out.norm.push(n.x,n.y,n.z);out.col.push(rgb.r,rgb.g,rgb.b)
   if(uv)out.uv.push(uv[0]+a.uv.getX(i)*uv[2],uv[1]+a.uv.getY(i)*uv[3])
   if(!g.index)out.idx.push(k+i)
  }
  if(g.index)for(const ix of g.index.array)out.idx.push(k+ix)
 }
 const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry()
 function box(x,y,z,w,h,d,col=white,key='shell',r=0,rz=0,rx=0){
  if(!r)return place(cube,x,y,z,col,key,rx,0,rz,V(w,h,d))
  const g=cache('r'+[w,h,d,r],()=>new RoundedBoxGeometry(w,h,d,r<.035?1:2,r))
  place(g,x,y,z,col,key,rx,0,rz)
 }
 function extrusion(shape,depth,bevel){
  return new T.ExtrudeGeometry(shape,{steps:1,depth:depth-2*bevel,curveSegments:6,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2}).translate(0,0,-depth/2+bevel)
 }
 function plate(x,y,z,w,h,d,r,col=white,key='shell',horizontal=false,bevel=0){
  const g=cache('p'+[w,h,d,r,bevel],()=>extrusion(round(w-2*bevel,h-2*bevel,r-bevel),d,bevel))
  place(g,x,y,z,col,key,horizontal?-P/2:0)
 }
 function slab(x,y,z,w,depth,thick,r,col=white,key='shell',bevel=0){plate(x,y,z,w,depth,thick,r,col,key,true,bevel)}
 function tube(x,y,z,r,h,col=white,key='shell',axis='y',segments=32,open=false,top=1){
  const g=cache('c'+[segments,open,top],()=>new T.CylinderGeometry(top,1,1,segments,1,open))
  place(g,x,y,z,col,key,axis==='z'?P/2:0,0,axis==='x'?P/2:0,V(r,h,r))
 }
 function ball(x,y,z,w,h,d,col,key='enamel',segments=16){
  const g=cache('b'+segments,()=>new T.SphereGeometry(1,segments,Math.max(5,Math.floor(segments*.6))))
  place(g,x,y,z,col,key,0,0,0,V(w/2,h/2,d/2))
 }
 function ring(x,y,z,r,wire,col,key='shell',floor=false){
  const g=cache('t'+[r,wire],()=>new T.TorusGeometry(r,wire,7,48))
  place(g,x,y,z,col,key,floor?-P/2:0)
 }
 function bar(a,b,r,col=metal,key='steel',seg=10){
  const A=V(...a),B=V(...b),center=A.clone().lerp(B,.5)
  const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),B.clone().sub(A).normalize()),'YXZ')
  place(cache('pipe'+seg,()=>new T.CylinderGeometry(1,1,1,seg)),...center,col,key,e.x,e.y,e.z,V(r,A.distanceTo(B),r))
 }
 function sign(name,x,y,z,w,h,turn=0,key='print',tilt=0,roll=0){
  const uv=print.uv[name]
  if(!uv)throw Error('Missing print '+name)
  const v=V(x,y,z).applyMatrix4(basis)
  labels.push([name,...v.toArray().map(n=>+n.toFixed(3))])
  place(plane,x,y,z,0xffffff,key,tilt,turn,roll,V(w,h||w*uv[3]/uv[2],1),uv)
 }
 function shadow(x,y,z,w,d){
  place(plane,x,y,z,0xffffff,'shade',-P/2,0,0,V(w,d,1),[0,0,1,1])
 }
 function block(x,z,w,d,r=.06){
  const v=V(x,0,z).applyMatrix4(basis)
  walls.push([v.x,v.z,w/2,d/2,Math.cos(heading),Math.sin(heading),r])
 }
 function sculpt(id,x,y,z,width,angle=0,kind='display'){
  const model=models[id]
  const source=people.getObjectByName('Dot_'+model)
  if(!source)throw Error('Missing Dot '+model)
  const geo=source.geometry
  if(!geo.boundingBox)geo.computeBoundingBox()
  const scale=width/(geo.boundingBox.max.x-geo.boundingBox.min.x)
  const m=new T.Matrix4().makeRotationY(angle).scale(V(scale,scale,scale))
  m.setPosition(x,y-geo.boundingBox.min.y*scale,z).premultiply(basis)
  for(const suf of ['','_eyes','_tint']){
   const mesh=people.getObjectByName('Dot_'+model+suf)
   if(!mesh)continue
   if(!dolls.has(mesh))dolls.set(mesh,[])
   dolls.get(mesh).push(m)
  }
  plinths.push([kind,model,...V(x,y,z).applyMatrix4(basis).toArray().map(k=>+k.toFixed(3)),width])
  shadow(x,y+.004,z,width*1.19,width*.95)
 }
 function finish(){
  for(const [key,out] of store){
   const g=new T.BufferGeometry()
   for(const [name,arr,size] of [['position',out.pos,3],['normal',out.norm,3],['color',out.col,3],['uv',out.uv,2]]){
    if(arr.length)g.setAttribute(name,new T.Float32BufferAttribute(arr,size))
   }
   g.setIndex(out.idx);g.computeBoundingSphere()
   if(!Number.isFinite(g.boundingSphere.radius))throw Error('Invalid pop-up geometry '+key)
   const mesh=new T.Mesh(g,types[key])
   mesh.name='Plaza_'+key
   mesh.castShadow=['shell','enamel','wood','steel'].includes(key)
   mesh.receiveShadow=!['led','glazing','shade','diffuser'].includes(key)
   if(key==='shade')mesh.renderOrder=-1
   site.add(mesh)
  }
  for(const [source,matrices] of dolls){
   const mesh=new T.InstancedMesh(source.geometry,source.material,matrices.length)
   mesh.name='Plaza_'+source.name;mesh.castShadow=!source.material.transparent;mesh.receiveShadow=true
   matrices.forEach((m,i)=>mesh.setMatrixAt(i,m))
   mesh.computeBoundingSphere();site.add(mesh)
  }
  site.userData={walls,labels,plinths}
  people.add(site)
  site.updateMatrixWorld(true)
  return site
 }
 return {at,box,tube,plate,slab,ball,bar,ring,sign,block,shadow,sculpt,place,extrusion,finish}
}
