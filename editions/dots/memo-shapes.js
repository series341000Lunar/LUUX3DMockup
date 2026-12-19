// Four die-cut sheets from the return desk: blue cloud, green frog,
// yellow triangle and pink heart. Artwork and clipping share one outline.
export const papers=['#5185f5','#5ec990','#ffdb46','#ff8ab7']
export const paperNames=['파란 구름','초록 개구리','노란 세모','분홍 하트']
const path=[
 'M151 151 C188 21 334 -15 441 72 C580 44 684 153 661 288 C747 397 695 532 568 565 C516 692 391 730 284 646 C145 679 38 567 62 432 C-24 325 24 189 151 151Z',
 'M66 282 C32 134 145 37 248 91 C305 120 307 173 360 173 C413 173 415 120 472 91 C575 37 688 134 654 282 C756 411 710 585 544 629 C452 653 268 653 176 629 C10 585 -36 411 66 282Z',
 'M236 118 C300 12 420 12 484 118 L678 462 C753 588 683 674 550 674 L170 674 C37 674 -33 588 42 462Z',
 'M360 150 C212 -47 7 65 13 235 C15 304 49 355 87 408 L228 603 C300 704 420 704 492 603 L633 408 C671 355 705 304 707 235 C713 65 508 -47 360 150Z'
]
export const cuts=path.map(s=>new Path2D(s))
export const masks=path.map(s=>'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 720"><path d="'+s+'"/></svg>')+'")')
const centres=[369,399,420,324]
const grid=180
function raster(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=grid
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 ctx.scale(.25,.25)
 return ctx
}
const inside=cuts.map((path,j)=>{
 const mask=raster()
 mask.translate(360,centres[j]);mask.scale(.975,.975);mask.translate(-360,-centres[j])
 mask.fill(path)
 return mask.getImageData(0,0,grid,grid).data
})
export function fitInk(ops,sheet,redraw){
 if(!ops.length)return ops
 const preview=raster();redraw(preview,ops)
 const pixels=preview.getImageData(0,0,grid,grid).data,outline=inside[sheet],points=[]
 let xMin=720,yMin=720,xMax=0,yMax=0
 for(let y=0;y<grid;y++)for(let x=0;x<grid;x++)if(pixels[4*(y*grid+x)+3]>16){
  const a=x*4+2,b=y*4+2
  points.push(a,b)
  xMin=Math.min(xMin,a);xMax=Math.max(xMax,a);yMin=Math.min(yMin,b);yMax=Math.max(yMax,b)
 }
 if(!points.length)return ops
 function fits(s,dx,dy){
  for(let k=0;k<points.length;k+=2){
   const x=Math.floor((points[k]*s+dx)/4),y=Math.floor((points[k+1]*s+dy)/4)
   if(x<0||x>=grid||y<0||y>=grid||outline[4*(y*grid+x)+3]!==255)return false
  }
  return true
 }
 if(fits(1,0,0))return ops
 const cx=(xMin+xMax)*.5,cy=(yMin+yMax)*.5
 let scale=1,dx=0,dy=0
 for(;scale>.3;scale-=.02){
  dx=360-cx*scale;dy=centres[sheet]-cy*scale
  if(fits(scale,dx,dy))break
 }
 return ops.map(op=>({...op,p:op.p.map((x,k)=>Math.round(x*scale+(k%2?dy:dx))),w:op.w*scale,
  ...(op.text?{max:(op.max||1.91*Math.min(op.p[0],720-op.p[0]))*scale}:{})}))
}
export function lineBox(sheet,count){
 const y=[200,237,261,218][sheet]+Math.min(count,4)*[91,86,83,76][sheet]
 const mask=inside[sheet]
 let w=630
 for(let a=y-34;a<y+44;a+=4){
  let span=0
  for(let x=90;x<grid&&mask[(Math.floor(a/4)*grid+x)*4+3]===255;x++)span++
  w=Math.min(w,span*8)
 }
 return {y,max:Math.max(110,w-32)}
}
export function adapt(n,redraw){
 if(n.shape===1)return n
 const paper=[2,3,0,1,0][n.paper]??0
 return {...n,paper,shape:1,ops:fitInk(n.ops,paper,redraw)}
}
