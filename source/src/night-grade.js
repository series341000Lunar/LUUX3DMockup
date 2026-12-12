// DSC06960 only. Positions use the same 3000 x 2000 plane as the LED mesh.
// The first segment follows the curved soffit; it straightens to the right.
const edge=[[1216,1267],[1224,1262],[1234,1258],[1260,1252],[1290,1251],
 [1330,1251.55],[1360,1253.37],[1380,1255.53],[1420,1260.45],[1701,1297.37]]
function soffit(u){
 if(u<=edge[0][0])return edge[0][1]
 for(let i=1;i<edge.length;i++){
  const [x,y]=edge[i]
  if(u<=x){
   const [a,b]=edge[i-1]
   return b+(y-b)*(u-a)/(x-a)
  }
 }
 return edge[edge.length-1][1]
}
function smooth(t){
 return t<=0?0:t>=1?1:t*t*(3-2*t)
}
// Apply once immediately after drawing the plate, before either LED layer.
export function gradeNight(ctx,{x,y,w,h,strength=1}){
 const amount=Math.min(1.5,strength)
 if(!(amount>0&&w>0&&h>0))return
 const dx=3000/w,dy=2000/h
 const left=Math.max(0,Math.floor(x+990/dx)),top=Math.max(0,Math.floor(y+850/dy))
 const right=Math.min(ctx.canvas.width,Math.ceil(x+1850/dx))
 const bottom=Math.min(ctx.canvas.height,Math.ceil(y+1470/dy))
 const width=right-left
 if(width<=0||bottom<=top)return
 const rim=new Float32Array(width)
 for(let i=0;i<width;i++)rim[i]=soffit((left+i+.5-x)*dx)
 // Keep readbacks small even on zoomed 6K exports.
 const rows=Math.max(1,Math.floor(1200000/width))
 for(let start=top;start<bottom;start+=rows){
  const end=Math.min(bottom,start+rows)
  const pixels=ctx.getImageData(left,start,width,end-start),p=pixels.data
  let k=0
  for(let j=start;j<end;j++){
   const v=(j+.5-y)*dy
   const side=smooth((v-850)/265)*smooth((1360-v)/115)
   const glass=smooth((v-1140)/85)*smooth((1410-v)/95)
   const sign=smooth((v-1140)/77)*smooth((1470-v)/105)
   for(let i=0;i<width;i++,k+=4){
    const u=(left+i+.5-x)*dx
    // Broad spill along the side walls, with a narrower hot strip at the rim.
    const d=v-rim[i]
    const wall=side*Math.max(smooth(1-Math.abs(u-(1327-.087*v))/145),
     smooth(1-Math.abs(u-(1724-.018*v))/125))
    const trim=smooth((u-1218)/37)*smooth((1612-u)/25)*
     smooth((d+48)/39)*(.36*smooth((135-d)/105)+.32*smooth((37-d)/36))
    const windows=glass*smooth((u-990)/130)*smooth((1330-u)/120)
    const traffic=sign*smooth((u-1510)/92)*smooth((1850-u)/126)
    const mask=Math.max(.46*wall,trim,.44*windows,.52*traffic)
    if(!mask)continue
    // Suppress veiling glare more in the midtones. Keep real light sources
    // luminous and scale RGB together to preserve the traffic signal hues.
    const lum=.213*p[k]+.715*p[k+1]+.072*p[k+2]
    const light=smooth((lum-148)/106)
    const attenuation=mask*(1.08-(.26+.39*traffic+.24*windows)*light)
    const gain=amount<=1?1-amount*attenuation:
     (1-attenuation)*(1-(amount-1)*attenuation)
    p[k]*=gain;p[k+1]*=gain;p[k+2]*=gain
   }
  }
  ctx.putImageData(pixels,left,start)
 }
}
