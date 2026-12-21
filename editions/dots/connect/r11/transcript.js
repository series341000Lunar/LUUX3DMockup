import * as T from 'three'
import {decode} from '../r10/selfie-jpeg.js'
import {stills} from './snapshots.js'

const W=1920,H=1080,pi=Math.PI
const ramp=(f,a,b)=>T.MathUtils.smoothstep(f,a,b)
const font=(size,weight=600)=>weight+' '+size+'px "Segoe UI","Malgun Gothic","Apple SD Gothic Neo",sans-serif'
function layer(paint){
 const scene=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,.1,3)
 eye.position.z=1
 const sheet=document.createElement('canvas');sheet.width=W;sheet.height=H
 const c=sheet.getContext('2d',{alpha:true})
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace
 map.generateMipmaps=false;map.minFilter=T.LinearFilter
 const m=new T.MeshBasicMaterial({transparent:true,map,depthTest:false,depthWrite:false,toneMapped:false})
 const geo=new T.PlaneGeometry(2,2),mesh=new T.Mesh(geo,m);scene.add(mesh)
 const size=new T.Vector2()
 let current
 function draw(renderer,f,alpha=1){
  if(f!==current){
   c.clearRect(0,0,W,H);c.save();paint(c,f);c.restore()
   map.needsUpdate=true;current=f
  }
  renderer.getDrawingBufferSize(size)
  const ratio=(size.x/size.y)/(W/H)
  mesh.scale.set(Math.min(1,1/ratio),Math.min(1,ratio),1)
  m.opacity=alpha
  const auto=renderer.autoClear
  try{renderer.autoClear=false;renderer.render(scene,eye)}finally{renderer.autoClear=auto}
 }
 return {draw,dispose(){geo.dispose();m.dispose();map.dispose();sheet.width=0}}
}
export function makeTitle(){
 const title=layer(c=>{
  c.font='600 122px "Segoe UI", Arial, sans-serif';c.textBaseline='alphabetic'
  c.letterSpacing='-5px'
  const label='Connect the dots'
  const metrics=c.measureText(label),x=(W-metrics.width-21)/2,y=(H+metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2
  c.fillStyle='#fcfdff';c.fillText(label,x,y)
  c.fillStyle='#75acff';c.beginPath();c.arc(x+metrics.width+17,y-10,10,0,pi*2);c.fill()
 })
 return {draw(renderer,alpha){title.draw(renderer,0,alpha)},dispose:title.dispose}
}
export function photograph(src){
 const map=decode(src),{data,width,height}=map.image
 const sheet=document.createElement('canvas')
 sheet.width=width;sheet.height=height
 sheet.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data.buffer),width,height),0,0)
 map.dispose()
 return sheet
}
function box(c,x,y,w,h,r,color,shadow=false){
 c.save();c.fillStyle=color
 if(shadow){c.shadowColor='rgba(9,19,42,.28)';c.shadowBlur=34;c.shadowOffsetY=10}
 c.beginPath();c.roundRect(x,y,w,h,r);c.fill();c.restore()
}
function circle(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*pi);c.fill()
}
function line(c,points,color,width){
 c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round'
 c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.stroke()
}
function print(c,label,x,y,size,color='#172035',weight=600){
 c.font=font(size,weight);c.fillStyle=color;c.letterSpacing='-.7px'
 c.fillText(label,x,y)
}
export function avatar(c,isDot,x,y,unit=1){
 c.save();c.translate(x,y);c.scale(unit,unit)
 const ink='#142036'
 circle(c,0,0,37,'#fff')
 circle(c,0,0,34,isDot?'#243148':'#bad5ff')
 if(isDot){
  c.fillStyle='#ffdb39';c.beginPath()
  c.moveTo(-26,7);c.lineTo(-8,-22)
  c.quadraticCurveTo(0,-34,9,-21);c.lineTo(26,7)
  c.quadraticCurveTo(32,20,16,20);c.lineTo(-16,20);c.quadraticCurveTo(-32,20,-26,7);c.fill()
  for(const i of [-1,1]){
   c.strokeStyle=ink;c.lineWidth=2.3;c.beginPath();c.arc(9*i,-1,7.9,0,2*pi);c.stroke()
   circle(c,8*i,-1,2.45,ink)
   c.beginPath();c.moveTo(0,17);c.lineTo(i*10,12);c.lineTo(i*10,22);c.fill()
  }
  line(c,[[-1,0],[1,0]],ink,2)
 }else{
  circle(c,-18,-13,9,ink);circle(c,-1,-4,19,ink)
  c.fillStyle='#fff';c.beginPath();c.arc(-1,31,17,pi,2*pi);c.fill()
  circle(c,1,0,15,'#ffcfaa')
  c.fillStyle=ink;c.beginPath();c.ellipse(-6,-12,14,7,-.55,0,2*pi);c.fill()
  for(const i of [-1,1])circle(c,2+i*6,0,1.6,ink)
  line(c,[[0,7],[3,8],[6,6]],'#994b40',1.6)
  line(c,[[12,25],[19,12]],ink,4);circle(c,19,11,6,ink)
  box(c,11,13,11,8,2,'#155cde')
 }
 c.restore()
}
const posts=[
 ['둘이서 찰칵','윙크도 같이 했어요!','#f3bb30'],
 ['청계천 산책','앗, 나비넥타이가 튕겼다!','#b2dc49'],
 ['오늘의 플레이리스트','좋아하는 노래가 똑같을 줄이야.','#ff7bb6'],
 ['한입 베이커리','누가 누굴 닮은 걸까요?','#fd9d59'],
 ['다정한 오후','말없이 꼭 안아 주셨어요.','#5a9eff']
]
function photo(c,shot,x,y,w,h,i){
 c.save();c.beginPath();c.roundRect(x,y,w,h,16);c.clip()
 const s=Math.max(w/shot.width,h/shot.height)
 const top=i===0?-.342*(shot.height*s-h):-.45*(shot.height*s-h)
 c.imageSmoothingQuality='high'
 c.drawImage(shot,x+(w-shot.width*s)/2,y+top,shot.width*s,shot.height*s)
 c.restore()
}
function heart(c,x,y,s){
 c.save();c.translate(x,y);c.scale(s,s);c.fillStyle='#f54b70'
 c.beginPath();c.moveTo(0,14);c.bezierCurveTo(-40,-11,-12,-24,0,-10)
 c.bezierCurveTo(12,-24,40,-11,0,14);c.fill();c.restore()
}
function card(c,img,i,age){
 const [title,caption,theme]=posts[i]
 const enter=ramp(age,0,10),leave=ramp(age,38,50)
 if(!enter||leave===1)return
 c.save()
 c.globalAlpha*=enter*(1-leave)
 c.translate(87,401+(1-enter)*90-150*leave)
 box(c,0,0,716,558,33,'#fff',true)
 circle(c,56,53,25,theme)
 circle(c,49,52,3.2,'#162132');circle(c,62,52,3.2,'#162132')
 print(c,title,96,49,27,'#151c2c',700)
 print(c,'청계광장  ·  닷츠 팝업',96,78,21,'#5b687e',500)
 for(let k=0;k<5;k++)circle(c,574+23*k,54,k===i?7:5,k===i?'#1766ed':'#d3dcea')
 photo(c,img,22,100,672,378,i)
 heart(c,55,515,.94+.21*Math.sin(pi*ramp(age,16,24)))
 print(c,caption,91,527,28,'#233149',600)
 line(c,[[650,505],[650,533],[663,524],[676,533],[676,505],[650,505]],'#2b3850',3.4)
 c.restore()
}
function message(c,f,start,isDot,x,y,w,lines){
 const a=ramp(f,start,start+10)
 if(!a)return
 c.save();c.globalAlpha*=a;c.translate(x,y+26*(1-a))
 const h=76+lines.length*49
 box(c,0,0,w,h,29,isDot?'#fff3bf':'#fff',true)
 avatar(c,isDot,51,52,.83)
 print(c,isDot?'알프레드':'기자',102,47,26,isDot?'#795201':'#175bc3',700)
 for(const [i,t] of lines.entries())print(c,t,101,95+i*48,36,'#162139',650)
 c.restore()
}
export function makeTranscript(){
 const photos=stills.map(photograph)
 const view=layer((c,f)=>{
  const blend=ramp(f,306,330),out=1-ramp(f,438,450)
  c.globalAlpha=out
  message(c,f,8,false,73,69,684,['알프레드야, 지피티 닷츠 팝업','반응 알려줘.'])
  message(c,f,80,true,137,264,607,['네, 자료들을 조사할게요.'])
  c.save()
  c.globalAlpha*=1-blend
  for(let i=0;i<photos.length;i++)card(c,photos[i],i,f-119-38*i)
  c.restore()
  if(blend>0){
   c.save();c.globalAlpha*=blend
   const y=410+30*(1-blend)
   box(c,137,y,607,123,24,'#fff',true)
   for(const [i,img] of photos.entries())photo(c,img,149+118*i,y+12,111,99,i)
   c.restore()
  }
  message(c,f,318,false,73,557,405,['반응은 어때?'])
  message(c,f,362,true,137,704,638,['오전에 이미 예약이 꽉 찼어요.','열기가 뜨거워요!'])
 })
 return {draw:view.draw,dispose(){view.dispose();for(const sheet of photos)sheet.width=sheet.height=0}}
}
