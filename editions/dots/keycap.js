import {goods,logo} from './prizes.json' with {type:'json'}

// A self-contained souvenir illustration. Render once on demand, with
// the alternate pressed state, so opening the machine needs no second GL.
const assets=new Map(),art=new Map()
function load(url){
 if(!assets.has(url)){
  const item=new Image();item.src=url
  assets.set(url,item.decode().then(()=>item))
 }
 return assets.get(url)
}
export function renderKey(id,lit=false){
 const key=id+':'+lit
 if(!art.has(key))art.set(key,draw(id,lit))
 return art.get(key)
}
async function draw(id,lit){
 const data=goods[id],[face,flower]=await Promise.all([load(data.url),load(logo)])
 const c=document.createElement('canvas')
 c.width=960;c.height=800
 const x=c.getContext('2d')
 x.scale(2,2);x.lineWidth=1
 const shade=(x0,y0,x1,y1,...colors)=>{
  const g=x.createLinearGradient(x0,y0,x1,y1)
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
  return g
 }
 function shape(points,col,stroke,l=1){
  x.beginPath();points.forEach(([u,v],i)=>i?x.lineTo(u,v):x.moveTo(u,v))
  x.closePath()
  if(col){x.fillStyle=col;x.fill()}
  if(stroke){x.lineWidth=l;x.strokeStyle=stroke;x.stroke()}
 }
 function rect(u,v,w,h,r,col){
  x.fillStyle=col;x.beginPath();x.roundRect(u,v,w,h,r);x.fill()
 }
 function fog(u,v,w,h,col){
  x.save();x.translate(u,v);x.scale(w,h)
  const g=x.createRadialGradient(0,0,.03,0,0,1)
  g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');x.fillStyle=g
  x.fillRect(-1,-1,2,2);x.restore()
 }
 function loop(u,v,w,h,r,width=6){
  x.save();x.translate(u,v);x.rotate(r)
  x.beginPath();x.ellipse(0,0,w,h,0,0,2*Math.PI)
  x.strokeStyle='#596175';x.lineWidth=width+1.2;x.stroke()
  x.strokeStyle=shade(-w,-h,w,h,'#f6ffff','#c5cbd3','#8993a5','#fafcff','#a4a7ae','#faffff','#a0a5b7')
  x.lineWidth=width;x.stroke()
  x.strokeStyle='#ffffffeb';x.lineWidth=1.2;x.beginPath();x.ellipse(0,-1,w-1,h-1,0,.1,2.8);x.stroke()
  x.restore()
 }
 fog(237,349,174,27,'#23304a45')
 x.translate(240,200);x.rotate(-.108);x.translate(-240,-200)
 // Clear presentation sleeve, paper back and brushed split ring.
 shape([[139,24],[369,24],[369,289],[139,289]],shade(140,80,323,270,'#fffefa',data.soft,'#fbfcff'),'#a5aec4')
 shape([[91,66],[139,24],[139,300],[91,339]],shade(90,118,140,118,'#b3c1dbac','#f7fcffbc'),'#ffffffcc')
 shape([[91,66],[139,24],[369,24],[322,66]],shade(140,73,140,114,'#ffffff','#d6dcea'),'#c4ccdd')
 shape([[322,66],[369,24],[369,300],[322,340]],shade(320,100,371,255,'#e1eaf590','#ffffff90','#8f9db87a'),'#bac6dc')
 shape([[91,66],[322,66],[322,95],[91,95]],shade(90,112,320,144,'#e8edf6','#fff','#e8edf7'),'#c1cce0')
 shape([[322,66],[369,24],[369,55],[322,95]],'#c2cddf')
 shape([[91,271],[139,234],[369,234],[322,271]],shade(190,238,190,266,'#c7cfdd','#fbfdff'),'#cbd2df')
 fog(217,246,87,14,'#26304970')
 // Five free links connect the switch base to the split ring.
 loop(371,79,42,40,-.3,8)
 loop(372,81,38.5,36,-.3,3)
 for(let i=0;i<5;i++)loop(338-i*7.4,108+i*20,7+(i%2)*2,14,.34+(i%2)*.7,4)
 loop(299,217,14,10,-.28,4)
 loop(283,229,14,10,.7,4)
 // The switch and illuminated key stem.
 shape([[168,238],[179,225],[273,225],[285,238],[273,257],[160,257]],'#b8bfce')
 rect(164,233,112,23,5,'#404656')
 rect(175,213,94,37,5,shade(174,222,272,222,'#a9bacd','#f8fbff','#b9c8df'))
 rect(191,196,64,39,6,lit?data.colour:'#8996a9')
 rect(198,203,50,28,3,lit?'#fffffc':'#bbcadc')
 if(lit){
  fog(220,225,123,88,data.colour+'d9')
  fog(220,219,63,36,'#ffffffef')
 }
 const offset=lit?11:0
 x.save();x.translate(0,offset)
 x.shadowColor=lit?data.colour:'#13214431';x.shadowBlur=lit?46:18;x.shadowOffsetY=lit?1:10
 if(lit)x.filter="brightness(1.25) saturate(1.13)"
 const size=[180,173,181,177][id]
 x.drawImage(face,221-size/2,156-size/2,size,size)
 x.restore()
 // Keycap projects through the transparent front panel.
 shape([[91,95],[322,95],[322,271],[91,271]],shade(85,140,305,262,'#ffffff39','#ffffff03','#ffffff11','#ffffff30'),'#ffffffb0',1.5)
 shape([[94,96],[139,96],[107,265],[94,270]],'#ffffff45')
 shape([[282,96],[306,96],[269,269],[261,269]],'#ffffff24')
 shape([[91,270],[322,270],[322,340],[91,340]],shade(98,290,321,321,'#f1f4fb','#ffffff','#fafcff'),'#b6c0d5')
 shape([[322,270],[369,234],[369,299],[322,340]],shade(330,238,363,337,'#dfe6f0','#a6b3c8'),'#94a1b9')
 rect(92,270,229,2,1,'#fff')
 x.drawImage(flower,173,271,68,68)
 rect(93,68,2,270,1,'#ffffffd4')
 rect(317,71,2,263,1,'#ffffffc0')
 if(lit){
  fog(220,254,130,42,data.colour+'7f')
  for(let i=0;i<5;i++){
   const [u,v,s]=[[94,91,14],[330,187,15],[380,204,9],[132,224,8],[289,58,13]][i]
   shape([[u-s,v],[u-2,v-2],[u,v-s*1.48],[u+2,v-2],[u+s,v],[u+2,v+2],[u,v+s*1.48],[u-2,v+2]],'#fff')
  }
 }
 return c
}

export async function souvenir(id,lit){
 const key=await renderKey(id,lit),g=goods[id]
 const c=document.createElement('canvas');c.width=1080;c.height=1350
 const q=c.getContext('2d'),gradient=q.createLinearGradient(0,80,840,980)
 gradient.addColorStop(0,'#fffefa');gradient.addColorStop(1,g.soft)
 q.fillStyle=gradient;q.fillRect(0,0,1080,1350)
 const text=(s,x,y,size,weight=750,align='left')=>{
  q.font=weight+' '+size+'px "Noto Sans KR", "Malgun Gothic",system-ui,sans-serif'
  q.textAlign=align;q.fillStyle='#161821';q.fillText(s,x,y)
 }
 text('닷생본부',74,109,48,900)
 text('CHEONGGYE  PLAZA',1006,103,24,750,'right')
 q.fillStyle='#131723';q.fillRect(74,148,932,3)
 for(let i=0;i<4;i++){
  q.fillStyle=goods[i].colour
  q.beginPath();q.arc(106+43*i,217,12,0,Math.PI*2);q.fill()
 }
 text('0'+(1+id)+'   /   04',1006,223,27,750,'right')
 q.drawImage(key,0,194,1080,900)
 text(g.name+' 키캡 키링',540,1133,78,940,'center')
 text('청계광장에서 만난 나의 닷',540,1210,35,560,'center')
 q.fillStyle='#131723';q.fillRect(74,1263,932,2)
 text('LUUX   /   VIRTUAL SOUVENIR',74,1315,23,750)
 text('가상 기념품',1006,1315,23,680,'right')
 return c
}
