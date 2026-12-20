// CPU rasterization of pre-projected calibrated triangles. Legacy renderers
// only need a Canvas2D context. Store perspective-correct UVs at each sample,
// then reuse them for brightness controls, photos, video frames and exports.
import meta from './mesh-data.json'
import {gradeNight} from './night-grade.js'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'
export function decodeMap(id,bytes){
 const data=bytes[0]===31&&bytes[1]===139?gunzipSync(bytes):bytes
 let offset=data.byteOffset
 const manifest=meta[id]
 if(data.byteLength!==manifest.bytes)throw Error('시점 데이터를 읽을 수 없습니다.')
 const panels=manifest.panels.map(p=>{
  const vertices=new Float32Array(data.buffer,offset,p.n*p.components)
  offset+=vertices.byteLength
  const indices=new Uint16Array(data.buffer,offset,p.triangles*3)
  offset+=indices.byteLength
  offset=(offset+3)&~3
  return {...p,vertices,indices}
 })
 return {id,panels,occluders:manifest.occluders}
}
export const defaults=()=>({enabled:true,mode:'auto',exposure:1,tone:'#ffffff',flipX:false,flipY:false,quarter:0,offsetU:0,offsetV:0,scaleU:1,scaleV:1,repeat:false})
export function chooseMode(slot,media,settings){
 if(settings.mode!=='auto')return settings.mode
 if(!media||media.sample)return 'flat'
 const ratio=media.width/media.height
 if(slot===0){
  if(Math.abs(ratio*3840/3000-1)<.007)return 'front75f'
  if(Math.abs(ratio*3840/2100-1)<.007)return 'back75f'
 }
 return Math.abs(ratio*9/16-1)<.006?'wide':'flat'
}
const clip=(v,a,b)=>Math.max(a,Math.min(b,v))
const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}
const newFrame=()=>({key:'',uv:null,canvas:null,pixels:null,texture:null})
const clearFrame=c=>{
 if(c.canvas)c.canvas.width=0
 if(c.texture)c.texture.canvas.width=0
 Object.assign(c,newFrame())
}
export const defaultView=()=>({zoom:1,panX:0,panY:0})
export const newCache=()=>[newFrame(),newFrame()]
export function release(cache){cache.forEach(clearFrame)}
function buildTable(geo,uvOffset,sx,sy,ox,oy,W,H){
 const {n,components:nc,vertices:verts,indices}=geo
 const x=new Float64Array(n),y=new Float64Array(n),z=new Float64Array(n)
 const u=new Float64Array(n),v=new Float64Array(n)
 for(let i=0,k=0;i<n;i++,k+=nc){
  x[i]=verts[k]*sx+ox-.5;y[i]=verts[k+1]*sy+oy-.5
  z[i]=1/verts[k+2];u[i]=verts[k+uvOffset]*z[i];v[i]=verts[k+uvOffset+1]*z[i]
 }
 const uv=new Float32Array(W*H*2),depth=new Float32Array(W*H)
 uv.fill(-10)
 for(let k=0;k<indices.length;k+=3){
  const a=indices[k],b=indices[k+1],c=indices[k+2]
  const ax=x[a],ay=y[a],bx=x[b],by=y[b],cx=x[c],cy=y[c]
  const minX=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-1e-5)),maxX=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)+1e-5))
  const minY=Math.max(0,Math.ceil(Math.min(ay,by,cy)-1e-5)),maxY=Math.min(H-1,Math.floor(Math.max(ay,by,cy)+1e-5))
  if(minX>maxX||minY>maxY)continue
  const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
  if(Math.abs(det)<1e-10)continue
  const kx=(by-cy)/det,ky=(cx-bx)/det,lx=(cy-ay)/det,ly=(ax-cx)/det
  for(let py=minY;py<=maxY;py++){
   let alpha=kx*(minX-cx)+ky*(py-cy),beta=lx*(minX-cx)+ly*(py-cy)
   for(let px=minX;px<=maxX;px++,alpha+=kx,beta+=lx){
    const gamma=1-alpha-beta
    if(alpha<-.000002||beta<-.000002||gamma<-.000002)continue
    const at=py*W+px
    const d=alpha*z[a]+beta*z[b]+gamma*z[c]
    if(depth[at]>d)continue
    depth[at]=d
    uv[at*2]=(alpha*u[a]+beta*u[b]+gamma*u[c])/d
    uv[at*2+1]=(alpha*v[a]+beta*v[b]+gamma*v[c])/d
   }
  }
 }
 return uv
}
function sampleSource(entry,media,maxDim){
 const {width,height,img,video}=media
 const ratio=Math.min(1,maxDim/Math.max(width,height),Math.sqrt(33554432/width/height))
 const W=Math.max(1,Math.round(width*ratio)),H=Math.max(1,Math.round(height*ratio))
 let texture=entry.texture
 if(texture?.owner===media&&texture.w===W&&texture.h===H){
  if(video?texture.time===video.currentTime:texture.image===img)return texture
 }else{
  if(texture)texture.canvas.width=0
  const canvas=make(W,H)
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  if(!ctx)throw Error('이미지를 열 수 없습니다. 더 작은 파일로 시도해 주세요.')
  texture=entry.texture={canvas,ctx,w:W,h:H,owner:media}
 }
 const ctx=texture.ctx
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
 ctx.clearRect(0,0,W,H)
 ctx.drawImage(video||img,0,0,W,H)
 texture.texels=ctx.getImageData(0,0,W,H).data
 texture.time=video?.currentTime
 texture.image=img
 return texture
}
function shade(cache,map,board,slot,media,settings,view,o){
 const {canvas,pixels,uv}=cache,W=canvas.width,H=canvas.height,dst=pixels.data
 const mode=chooseMode(slot,media,settings)
 const {w,h,texels:src}=sampleSource(cache,media,o.maxTexture)
 const master=slot===0?4728/5760:3720/1152
 const aspect=media.width/media.height
 let su=1,sv=1
 if(mode==='cover'){
  if(aspect>master)su=master/aspect
  else sv=aspect/master
 }else if(mode==='wide'){
  if(slot===0)su=.4617
  else sv=.5506
 }
 su*=settings.scaleU*(settings.flipX?-1:1)
 sv*=settings.scaleV*(settings.flipY?-1:1)
 const du=settings.offsetU+.5,dv=settings.offsetV+.5
 const r=settings.quarter*Math.PI/2,cos=Math.cos(r),sin=Math.sin(r)
 const c=parseInt(settings.tone.slice(1),16)
 const intensity=Math.pow(settings.exposure,1/2.2)
 const gain=[(c>>16)/255*intensity,((c>>8)&255)/255*intensity,(c&255)/255*intensity,1]
 const wrap=settings.repeat
 for(let at=0,p=0;at<uv.length;at+=2,p+=4){
  const a=uv[at]-.5,b=uv[at+1]-.5
  if(a< -5)continue
  let U=du+(a*cos+b*sin)*su,V=dv+(b*cos-a*sin)*sv
  if(wrap){U-=Math.floor(U);V-=Math.floor(V)}
  const fx=clip(U*w-.5,0,w-1),fy=clip(V*h-.5,0,h-1)
  const x=fx|0,y=fy|0,px=fx-x,py=fy-y
  const p00=(y*w+x)*4,p10=x===w-1?p00:p00+4,p01=y===h-1?p00:p00+w*4,p11=p01+p10-p00
  const k0=(1-px)*(1-py),k1=px*(1-py),k2=(1-px)*py,k3=px*py
  for(let j=0;j<4;j++)dst[p+j]=(src[p00+j]*k0+src[p10+j]*k1+src[p01+j]*k2+src[p11+j]*k3)*gain[j]
 }
 const ctx=canvas.getContext('2d')
 ctx.putImageData(pixels,0,0)
 const shadows=map.occluders[slot?'B':'A']||[]
 if(shadows.length){
  ctx.save();ctx.globalCompositeOperation='destination-out'
  for(const poly of shadows){
   ctx.beginPath()
   for(const [x,y]of poly)ctx.lineTo(x*o.sx/3000+o.ox,y*o.sy/2000+o.oy)
   ctx.closePath();ctx.fill()
  }
  ctx.restore()
 }
}
export function compose(canvas,plate,map,slots,view,options={}){
 const {transparent=false,original=false,output=false,cache=newCache()}=options
 const w=canvas.width,h=canvas.height
 const ctx=canvas.getContext('2d',{alpha:true,willReadFrequently:true})
 if(!ctx)throw Error('이미지 저장 메모리가 부족합니다. 출력 크기를 줄여 주세요.')
 ctx.clearRect(0,0,w,h)
 const W0=options.crop?Math.max(w,h*1.5):w,H0=options.crop?W0/1.5:h
 const X=w/2+(view.panX-view.zoom/2)*W0,Y=h/2+(view.panY-view.zoom/2)*H0
 const wide=W0*view.zoom,tall=H0*view.zoom
 ctx.imageSmoothingQuality='high';ctx.imageSmoothingEnabled=true
 if(!transparent&&plate){
  const W=plate.naturalWidth||plate.width,H=plate.naturalHeight||plate.height
  const unit=Math.min(W/3,H/2)
  ctx.drawImage(plate,(W-unit*3)/2,(H-unit*2)/2,unit*3,unit*2,X,Y,wide,tall)
  if(!original&&map?.id==='sweetNight'&&options.grade>0){
   gradeNight(ctx,{x:X,y:Y,w:wide,h:tall,strength:options.grade})
  }
 }
 if(original)return
 for(let i=0;i<slots.length;i++){
  const {media,settings}=slots[i]
  if(!media||!settings.enabled||!map?.panels[i]||(media.video&&media.video.readyState<2))continue
  const board=map.panels[i],b=board.bbox
  const left=Math.max(0,Math.floor(X+wide*b[0])-1),top=Math.max(0,Math.floor(Y+tall*b[1])-1)
  const right=Math.min(w,Math.ceil(X+wide*b[2])+1),bottom=Math.min(h,Math.ceil(Y+tall*b[3])+1)
  const width=right-left,height=bottom-top
  if(width<1||height<1)continue
  // Work only in the visible portion of each screen. Tall stills are tiled
  // to cap memory independently of the resolution of the background photo.
  const ss=width*height<1280000?2:1
  const rows=Math.max(1,Math.floor(5300000/(width*ss*ss)))
  const mode=chooseMode(i,media,settings)
  const channel=i===0&&mode==='front75f'?5:i===0&&mode==='back75f'?7:3
  const maxTexture=Math.min(8192,Math.max(384,Math.round(Math.max((b[2]-b[0])*wide,(b[3]-b[1])*tall)*((mode==='front75f'||mode==='back75f')?2:1.54))))
  const entry=cache[i]
  for(let y=top;y<bottom;y+=rows){
   const sw=width*ss,sh=Math.min(rows,bottom-y)*ss
   const sx=wide*ss,sy=tall*ss,ox=(X-left)*ss,oy=(Y-y)*ss
   const key=[map.id,channel,sw,sh,ox,oy,sx,sy].join(',')
   if(entry.key!==key){
    if(entry.canvas)entry.canvas.width=0
    entry.uv=null;entry.pixels=null
    entry.canvas=make(sw,sh)
    entry.pixels=new ImageData(sw,sh)
    entry.uv=buildTable(board,channel,sx,sy,ox,oy,sw,sh)
    entry.key=key
   }
   shade(entry,map,board,i,media,settings,view,{sx,sy,ox,oy,maxTexture})
   ctx.drawImage(entry.canvas,left,y,width,sh/ss)
  }
  if(output)clearFrame(entry)
 }
}
