import * as T from 'three'
import wordmark from '../wordmark.json' with {type:'json'}

// Artwork coordinates in thousandths of the wordmark width, y down.
const W=1650,H=550
const smooth=(n,a,b)=>T.MathUtils.smoothstep(n,a,b)
export const flight=f=>725-1450*Math.pow(1-f/36,1.45)
export const arc=x=>130*Math.sin((x+45)*.0058)-x*.036

// The same four curved points and amber falloff as the LED punctuation.
function spark(){
 const tile=document.createElement('canvas')
 tile.width=tile.height=128
 const c=tile.getContext('2d',{willReadFrequently:true})
 c.translate(64,64)
 const glow=c.createRadialGradient(0,0,0,0,0,64)
 for(const [k,v] of [[0,'#fff'],[.09,'#fffbe8'],[.19,'#ffdf98ca'],[.43,'#f5bd4b35'],[1,'#ffad4b00']])glow.addColorStop(k,v)
 c.fillStyle=glow;c.fillRect(-64,-64,128,128)
 c.beginPath();c.moveTo(0,-64)
 for(let i=0;i<4;i++){c.quadraticCurveTo(2,-2,64,0);c.rotate(Math.PI/2)}
 c.fillStyle='#fff';c.fill()
 return tile
}

function sweep(c,tile,f,x){
 const fade=1-smooth(f,29,36)
 c.save()
 c.globalCompositeOperation='lighter'
 // A thin continuous filament connects the glints even at peak velocity.
 const left=flight(Math.max(0,f-7))
 if(x>left){
  const g=c.createLinearGradient(left,0,x,0)
  g.addColorStop(0,'#ffae4400');g.addColorStop(.68,'#ffc76588');g.addColorStop(1,'#fffbe8')
  c.strokeStyle=g;c.beginPath();c.moveTo(left,arc(left))
  for(let i=1;i<=64;i++){
   const a=left+(x-left)*i/64
   c.lineTo(a,arc(a))
  }
  c.globalAlpha=.16*fade;c.lineWidth=6;c.stroke()
  c.globalAlpha=.9*fade;c.lineWidth=1.6;c.stroke()
 }
 // Reconstruct the wake from emission times, including on reverse seeks.
 for(let i=Math.max(0,Math.ceil((f-10)*9));i<f*9;i++){
  const age=(f-i/9)/10,seed=.5+.5*Math.sin(i*143.71+i*i*.17)
  const a=flight(i/9),b=arc(a)+age*(9+34*seed)*Math.sin(i*38.34+i*i*.71)
  const r=3+7*seed
  c.globalAlpha=fade*(1-age)**2*.83
  c.drawImage(tile,a-r,b-r,2*r,2*r)
 }
 const y=arc(x),r=(34+9*smooth(f,0,4)+5*Math.sin(f*.55))*Math.sqrt(fade)
 c.globalAlpha=fade
 c.drawImage(tile,x-r,y-r,2*r,2*r)
 c.restore()
}

export function makeSignature(external=false){
 // Preserve the six paths, including the p descender below the cap line.
 const logo=new Path2D(),tile=spark()
 const fit=new DOMMatrix().scale(1000/847.656).translate(-606.002,-282)
 for(const d of wordmark)logo.addPath(new Path2D(d),fit)
 const canvas=document.createElement('canvas')
 // Keep path rasterization on one backend across forward and random reads.
 const c=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
 const scene=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,2)
 eye.position.z=1
 const geometry=new T.PlaneGeometry(2,2)
 const material=new T.MeshBasicMaterial({toneMapped:false,depthTest:false,depthWrite:false})
 scene.add(new T.Mesh(geometry,material))
 let last,scale

 function resize(unit,limit){
  // Sample four subpixels per output pixel at HD. Cap the upload on larger screens.
  const s=Math.min(2*unit,limit/W)
  if(scale===s)return
  scale=s;last=undefined
  material.map?.dispose()
  canvas.width=2*Math.ceil(W*s/2);canvas.height=2*Math.ceil(H*s/2)
  c.setTransform(s,0,0,s,canvas.width/2,canvas.height/2)
  const map=material.map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.center.set(.5,.5)
  map.minFilter=T.LinearFilter;map.generateMipmaps=false
 }

 function paint(f){
  c.fillStyle='#000';c.fillRect(-W,-H,2*W,2*H)
  if(f<0)return
  const x=flight(f)
  c.fillStyle='#fff'
  if(x<720){
   const g=c.createLinearGradient(x-189,30,x-12,0)
   g.addColorStop(0,'#fff');g.addColorStop(.5,'#bcbcbc');g.addColorStop(1,'#000')
   c.fillStyle=g
  }
  c.fill(logo,'evenodd')
  if(!external&&f<36)sweep(c,tile,f,x)
 }

 return {draw(renderer,n,width,height){
  const f=n<2040?-1:Math.min(n-2040,36)
  // Clamp-to-edge extends the opaque black border over the entire viewport.
  const unit=Math.min(width*.60,height*.56)/1000
  resize(unit,Math.min(4096,renderer.capabilities.maxTextureSize))
  const map=material.map
  if(f!==last){paint(f);map.needsUpdate=true;last=f}
  map.repeat.set(width*scale/(canvas.width*unit),height*scale/(canvas.height*unit))
  const clear=renderer.autoClear
  try{renderer.autoClear=false;renderer.render(scene,eye)}
  finally{renderer.autoClear=clear}
 },dispose(){
  scene.clear();geometry.dispose();material.dispose();material.map?.dispose()
  canvas.width=tile.width=0
 }}
}
